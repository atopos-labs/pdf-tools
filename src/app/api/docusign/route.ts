import { randomBytes } from 'node:crypto';
import { EncryptJWT, jwtDecrypt } from 'jose';
import { NextRequest, NextResponse } from 'next/server';
import { readUpload, UploadError } from '@/lib/server/upload';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const stateCookie = 'pdf_tools_ds_state';
const sessionCookie = 'pdf_tools_ds_session';
const route = '/api/docusign';
const cookieOptions = { httpOnly: true, sameSite: 'lax' as const, path: route };
const claims = { issuer: 'pdf-tools', audience: 'docusign' };

function settings() {
    const clientId = process.env.DOCUSIGN_CLIENT_ID;
    const clientSecret = process.env.DOCUSIGN_CLIENT_SECRET;
    const key = Buffer.from(process.env.DOCUSIGN_SESSION_SECRET ?? '', 'base64url');
    if (!clientId || !clientSecret || key.length !== 32 || !process.env.DOCUSIGN_APP_URL) return null;
    try {
        const app = new URL(process.env.DOCUSIGN_APP_URL);
        if (app.protocol !== 'https:' && !(app.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(app.hostname))) return null;
        const auth = process.env.DOCUSIGN_ENVIRONMENT === 'production'
            ? 'https://account.docusign.com' : 'https://account-d.docusign.com';
        return { clientId, clientSecret, key, app, auth, redirectUri: new URL(route, app).href, secure: app.protocol === 'https:' };
    } catch {
        return null;
    }
}

function docusignUrl(value: unknown) {
    if (typeof value !== 'string') throw new Error('Invalid DocuSign URL.');
    const url = new URL(value);
    if (url.protocol !== 'https:' || !/(^|\.)docusign\.(net|com)$/.test(url.hostname)) {
        throw new Error('Invalid DocuSign URL.');
    }
    return url;
}

async function session(request: NextRequest, key: Uint8Array) {
    const cookie = request.cookies.get(sessionCookie)?.value;
    if (!cookie) return null;
    try {
        const { payload } = await jwtDecrypt(cookie, key, claims);
        if (typeof payload.token !== 'string' || typeof payload.account !== 'string') return null;
        return { token: payload.token, account: payload.account, base: docusignUrl(payload.base).origin };
    } catch {
        return null;
    }
}

async function providerJson(url: string, options: RequestInit) {
    const response = await fetch(url, { ...options, cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(30_000) });
    if (!response.ok) {
        await response.body?.cancel();
        throw new UploadError('DocuSign could not complete the request.', response.status === 401 ? 401 : 502);
    }
    return response.json();
}

export async function GET(request: NextRequest) {
    const config = settings();
    if (!config) return Response.json({ available: false, connected: false });
    const query = request.nextUrl.searchParams;
    if (query.get('action') === 'connect') {
        const state = randomBytes(24).toString('base64url');
        const authorize = new URL('/oauth/auth', config.auth);
        authorize.search = new URLSearchParams({
            response_type: 'code', scope: 'signature', client_id: config.clientId, redirect_uri: config.redirectUri, state,
        }).toString();
        const response = NextResponse.redirect(authorize);
        response.cookies.set(stateCookie, state, { ...cookieOptions, secure: config.secure, maxAge: 600 });
        return response;
    }

    if (!query.has('code') && !query.has('error')) {
        return Response.json({ available: true, connected: Boolean(await session(request, config.key)) }, {
            headers: { 'Cache-Control': 'no-store' },
        });
    }

    const fail = NextResponse.redirect(new URL('/sign_pdf?request=failed', config.app));
    const code = query.get('code');
    const state = query.get('state');
    fail.cookies.set(stateCookie, '', { ...cookieOptions, secure: config.secure, maxAge: 0 });
    if (!code || !state || state !== request.cookies.get(stateCookie)?.value) return fail;

    try {
        const credentials = Buffer.from(config.clientId + ':' + config.clientSecret).toString('base64');
        const token = await providerJson(config.auth + '/oauth/token', {
            method: 'POST',
            headers: { Authorization: 'Basic ' + credentials, 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({ grant_type: 'authorization_code', code, redirect_uri: config.redirectUri }),
        });
        if (typeof token.access_token !== 'string') return fail;
        const user = await providerJson(config.auth + '/oauth/userinfo', {
            headers: { Authorization: 'Bearer ' + token.access_token },
        });
        const accounts = user.accounts as { is_default?: boolean; account_id: string; base_uri: string }[] | undefined;
        const account = accounts?.find(entry => entry.is_default) ?? accounts?.[0];
        if (!account?.account_id) return fail;
        const base = docusignUrl(account.base_uri).origin;
        const seconds = Math.min(3600, Number(token.expires_in) || 3600);
        if (seconds < 1) return fail;

        const encrypted = await new EncryptJWT({ token: token.access_token, base, account: account.account_id })
            .setProtectedHeader({ alg: 'dir', enc: 'A256GCM' })
            .setIssuer(claims.issuer).setAudience(claims.audience)
            .setExpirationTime(Math.floor(Date.now() / 1000) + seconds)
            .encrypt(config.key);
        const response = NextResponse.redirect(new URL('/sign_pdf?request=1', config.app));
        response.cookies.set(stateCookie, '', { ...cookieOptions, secure: config.secure, maxAge: 0 });
        response.cookies.set(sessionCookie, encrypted, { ...cookieOptions, secure: config.secure, maxAge: seconds });
        return response;
    } catch {
        return fail;
    }
}

export async function POST(request: NextRequest) {
    const config = settings();
    if (!config) return Response.json({ error: 'DocuSign is unavailable on this server.' }, { status: 503 });
    if (request.headers.get('origin') !== config.app.origin) return Response.json({ error: 'Invalid request origin.' }, { status: 403 });
    const connected = await session(request, config.key);
    if (!connected) return Response.json({ error: 'Connect to DocuSign first.' }, { status: 401 });

    try {
        const { bytes } = await readUpload(request, ['pdf'], 20 * 1024 * 1024);
        if (!bytes.subarray(0, 1024).includes('%PDF-')) throw new UploadError('Choose a valid PDF.', 415);
        const name = (request.nextUrl.searchParams.get('name') ?? 'Document.pdf').replace(/[\\/\u0000-\u001f]/g, '_').slice(0, 128);
        const endpoint = connected.base + '/restapi/v2.1/accounts/' + encodeURIComponent(connected.account) + '/envelopes';
        const headers = { Authorization: 'Bearer ' + connected.token, 'Content-Type': 'application/json' };
        const envelope = await providerJson(endpoint, {
            method: 'POST', headers,
            body: JSON.stringify({
                status: 'created', emailSubject: 'Signature request',
                documents: [{ documentBase64: bytes.toString('base64'), name, fileExtension: 'pdf', documentId: '1' }],
            }),
        });
        if (typeof envelope.envelopeId !== 'string' || !envelope.envelopeId) throw new Error('Missing envelope.');
        const view = await providerJson(endpoint + '/' + encodeURIComponent(envelope.envelopeId) + '/views/sender', {
            method: 'POST', headers,
            body: JSON.stringify({ viewAccess: 'envelope', returnUrl: new URL('/sign_pdf?request=1', config.app).href }),
        });
        return Response.json({ url: docusignUrl(view.url).href }, { headers: { 'Cache-Control': 'no-store' } });
    } catch (error) {
        const status = error instanceof UploadError ? error.status : 502;
        const response = NextResponse.json({
            error: status === 401 ? 'Your DocuSign connection expired. Connect again.'
                : error instanceof UploadError ? error.message : 'DocuSign could not open a draft.',
        }, { status });
        if (status === 401) response.cookies.set(sessionCookie, '', { ...cookieOptions, secure: config.secure, maxAge: 0 });
        return response;
    }
}
