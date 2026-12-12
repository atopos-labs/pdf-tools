This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

### Embedded image extraction

Install Poppler's `pdfimages` executable on the app server and set `POPPLER_PDFIMAGES_PATH` to its path in `.env.local`.
Restart the app. PDF to JPG then offers embedded image extraction alongside browser-local page rendering.

### Office to PDF

Run the LibreOffice variant of Gotenberg on your own server. For local development, start it on port 3001.

```bash
docker run --rm -p 127.0.0.1:3001:3000 gotenberg/gotenberg:9-libreoffice
```

Set `GOTENBERG_URL=http://127.0.0.1:3001` in `.env.local` and restart the app.
The Word, Excel, and PowerPoint tools accept both legacy and current formats.
The PDF/A tool also uses this Gotenberg 9 service to convert and validate archival PDFs.

### Searchable PDFs

The Searchable PDF tool runs English OCR in the browser and preserves the existing page content.
Start the app with `npm run dev` or build with `npm run build` to prepare the locally served OCR assets.

### DocuSign signature requests

Create a DocuSign confidential authorization-code integration and register `<app URL>/api/docusign` as its redirect URI.
Set `DOCUSIGN_APP_URL`, `DOCUSIGN_CLIENT_ID`, and `DOCUSIGN_CLIENT_SECRET` in `.env.local`.
Set `DOCUSIGN_SESSION_SECRET` to a random 32-byte base64url value and set `DOCUSIGN_ENVIRONMENT=production` for live accounts.
The default environment is the DocuSign developer sandbox. Senders connect their own accounts and send from the DocuSign draft editor.

### PDF to Word, Excel, or PowerPoint

Install Apryse DocPub and its matching Structured Output module on the app server.
Set `APRYSE_DOCPUB_PATH` to the executable and `APRYSE_LICENSE_KEY` to a key with Structured Output enabled.
The server routes offer DOCX, XLSX, and PPTX downloads.

Set `OCRMYPDF_PATH` to an OCRmyPDF executable to enable OCR on scanned pages.
Set `SOFFICE_PATH` to LibreOffice's `soffice` executable (`soffice.com` on Windows) to enable legacy DOC and PPT downloads.
PDF to Word also has a text-only browser mode that works without these services.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
