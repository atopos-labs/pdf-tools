import PdfEditorWorkspace from '@/components/PdfEditorWorkspace';

export default async function SignPdf({ searchParams }: { searchParams: Promise<{ request?: string }> }) {
    const { request } = await searchParams;
    return <PdfEditorWorkspace signing request={request === 'failed' ? 'failed' : request === '1' ? '1' : ''} />;
}
