import {
    Files,
    Scissors,
    Minimize2,
    FileText,
    Image,
    Lock,
    Unlock,
    RotateCw,
    Type,
    Stamp,
    FileCheck
} from 'lucide-react';

export const tools = [
    {
        id: 'organize_pages',
        title: 'Organize Pages',
        description: 'Reorder, duplicate, insert, delete, or individually rotate pages.',
        icon: Files,
        href: '/organize_pages',
        color: '#E5322D',
        status: 'active'
    },
    {
        id: 'searchable_pdf',
        title: 'Searchable PDF',
        description: 'Add an English OCR text layer to scans or export plain text.',
        icon: FileText,
        href: '/searchable_pdf',
        color: '#E5322D',
        status: 'active'
    },
    {
        id: 'target_compression',
        title: 'Target-Size Compression',
        description: 'Compress toward an upload limit and preview the result.',
        icon: Minimize2,
        href: '/target_compression',
        color: '#E5322D',
        status: 'active'
    },
    {
        id: 'redact_pdf',
        title: 'Redact & Sanitize',
        description: 'Apply redactions and export a copy with its metadata removed.',
        icon: Lock,
        href: '/redact_pdf',
        color: '#E5322D',
        status: 'active'
    },
    {
        id: 'crop_resize_pdf',
        title: 'Crop & Resize PDF',
        description: 'Trim page margins or scale pages and their content.',
        icon: Scissors,
        href: '/crop_resize_pdf',
        color: '#E5322D',
        status: 'active'
    },
    {
        id: 'page_numbers',
        title: 'Page Numbers, Headers & Footers',
        description: 'Add running page numbers, headers, and footers.',
        icon: Type,
        href: '/page_numbers',
        color: '#E5322D',
        status: 'active'
    },
    {
        id: 'batch_pdf',
        title: 'Batch Process PDFs',
        description: 'Compress, watermark, or password-protect files in one ZIP.',
        icon: Files,
        href: '/batch_pdf',
        color: '#E5322D',
        status: 'active'
    },
    {
        id: 'compare_pdfs',
        title: 'Compare PDFs',
        description: 'Review visual and text differences page by page.',
        icon: Files,
        href: '/compare_pdfs',
        color: '#E5322D',
        status: 'active'
    },
    {
        id: 'pdf_forms',
        title: 'PDF Forms',
        description: 'Fill, create, and flatten interactive PDF forms.',
        icon: FileCheck,
        href: '/pdf_forms',
        color: '#E5322D',
        status: 'active'
    },
    {
        id: 'pdf_archive',
        title: 'PDF/A Convert & Validate',
        description: 'Convert an archival PDF copy or validate an existing PDF.',
        icon: FileCheck,
        href: '/pdf_archive',
        color: '#E5322D',
        status: 'active'
    },
    {
        id: 'repair_pdf',
        title: 'Repair PDF',
        description: 'Try recovering pages from a damaged PDF.',
        icon: FileText,
        href: '/repair_pdf',
        color: '#E5322D',
        status: 'active'
    },
    {
        id: 'pdf_bookmarks',
        title: 'PDF Bookmarks',
        description: 'Create and edit the document outline.',
        icon: Type,
        href: '/pdf_bookmarks',
        color: '#E5322D',
        status: 'active'
    },
    // --- Active Tools ---
    {
        id: 'merge_pdf',
        title: 'Merge PDF',
        description: 'Combine PDFs in the order you want with the easiest PDF merger available.',
        icon: Files,
        href: '/merge_pdf',
        color: '#E5322D',
        status: 'active'
    },
    {
        id: 'split_pdf',
        title: 'Split PDF',
        description: 'Separate one page or a whole set for easy conversion into independent PDF files.',
        icon: Scissors,
        href: '/split_pdf',
        color: '#E5322D',
        status: 'active'
    },
    {
        id: 'compress_pdf',
        title: 'Compress PDF',
        description: 'Reduce file size while optimizing for maximal PDF quality.',
        icon: Minimize2,
        href: '/compress_pdf',
        color: '#E5322D',
        status: 'active'
    },
    {
        id: 'pdf_to_word',
        title: 'PDF to Word',
        description: 'Export text in your browser or convert the document with server-side layout recovery.',
        icon: FileText,
        href: '/pdf_to_word',
        color: '#4A90E2', // Blue for Word
        status: 'active'
    },
    {
        id: 'pdf_to_jpg',
        title: 'PDF to Images',
        description: 'Render pages as JPG, PNG, WebP, or TIFF.',
        icon: Image,
        href: '/pdf_to_jpg',
        color: '#E5322D',
        status: 'active'
    },
    {
        id: 'jpg_to_pdf',
        title: 'Images to PDF',
        description: 'Combine JPG, PNG, WebP, and TIFF files with adjustable orientation and margins.',
        icon: Image,
        href: '/jpg_to_pdf',
        color: '#E5322D',
        status: 'active'
    },
    {
        id: 'unlock_pdf',
        title: 'Unlock PDF',
        description: 'Remove PDF password security, giving you the freedom to use your PDFs as you want.',
        icon: Unlock,
        href: '/unlock_pdf',
        color: '#E5322D',
        status: 'active'
    },
    {
        id: 'protect_pdf',
        title: 'Protect PDF',
        description: 'Protect PDF files with a password. Encrypt PDF documents to prevent unauthorized access.',
        icon: Lock,
        href: '/protect_pdf',
        color: '#E5322D',
        status: 'active'
    },

    {
        id: 'pdf_to_powerpoint',
        title: 'PDF to PowerPoint',
        description: 'Convert your PDF to an editable PowerPoint presentation on the server.',
        icon: FileText,
        href: '/pdf_to_powerpoint',
        color: '#D04423', // Orange for PPT
        status: 'active'
    },
    {
        id: 'pdf_to_excel',
        title: 'PDF to Excel',
        description: 'Convert your PDF to an editable Excel workbook on the server.',
        icon: FileText,
        href: '/pdf_to_excel',
        color: '#1D6F42', // Green for Excel
        status: 'active'
    },
    {
        id: 'word_to_pdf',
        title: 'Word to PDF',
        description: 'Make DOC and DOCX files easy to read by converting them to PDF.',
        icon: FileText,
        href: '/word_to_pdf',
        color: '#4A90E2',
        status: 'active'
    },
    {
        id: 'powerpoint_to_pdf',
        title: 'Powerpoint to PDF',
        description: 'Make PPT and PPTX slideshows easy to view by converting them to PDF.',
        icon: FileText,
        href: '/powerpoint_to_pdf',
        color: '#D04423',
        status: 'active'
    },
    {
        id: 'excel_to_pdf',
        title: 'Excel to PDF',
        description: 'Make EXCEL spreadsheets easy to read by converting them to PDF.',
        icon: FileText,
        href: '/excel_to_pdf',
        color: '#1D6F42',
        status: 'active'
    },
    {
        id: 'edit_pdf',
        title: 'Edit PDF',
        description: 'Add text, images, shapes or freehand annotations to a PDF document.',
        icon: Type,
        href: '/edit_pdf',
        color: '#E5322D',
        status: 'active'
    },
    {
        id: 'sign_pdf',
        title: 'Sign PDF',
        description: 'Sign yourself or request electronic signatures from others.',
        icon: FileCheck,
        href: '/sign_pdf',
        color: '#E5322D',
        status: 'active'
    },
    {
        id: 'watermark',
        title: 'Watermark',
        description: 'Stamp an image or text over your PDF in seconds. Choose the typography, transparency and position.',
        icon: Stamp,
        href: '/watermark',
        color: '#E5322D',
        status: 'active'
    },
    {
        id: 'rotate_pdf',
        title: 'Rotate PDF',
        description: 'Rotate your PDFs the way you need them. You can even rotate multiple PDFs at once!',
        icon: RotateCw,
        href: '/rotate_pdf',
        color: '#E5322D',
        status: 'active'
    }
];
