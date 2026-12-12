export function gotenbergUrl(route: string) {
    const origin = process.env.GOTENBERG_URL?.trim();
    if (!origin) return null;
    try {
        const base = new URL(origin.endsWith('/') ? origin : origin + '/');
        if (base.protocol !== 'http:' && base.protocol !== 'https:') return null;
        return new URL(route, base);
    } catch {
        return null;
    }
}
