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
        description: 'Easily convert your PDF files into easy to edit DOC and DOCX documents.',
        icon: FileText,
        href: '/pdf_to_word',
        color: '#4A90E2', // Blue for Word
        status: 'active'
    },
    {
        id: 'pdf_to_jpg',
        title: 'PDF to JPG',
        description: 'Convert each PDF page into a JPG or extract all images contained in a PDF.',
        icon: Image,
        href: '/pdf_to_jpg',
        color: '#E5322D',
        status: 'active'
    },
    {
        id: 'jpg_to_pdf',
        title: 'JPG to PDF',
        description: 'Convert JPG images to PDF in seconds. Easily adjust orientation and margins.',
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

    // --- Coming Soon Tools ---
    {
        id: 'pdf_to_powerpoint',
        title: 'PDF to Powerpoint',
        description: 'Turn your PDF files into easy to edit PPT and PPTX slideshows.',
        icon: FileText,
        href: '/pdf_to_powerpoint',
        color: '#D04423', // Orange for PPT
        status: 'coming_soon'
    },
    {
        id: 'pdf_to_excel',
        title: 'PDF to Excel',
        description: 'Pull data straight from PDFs into Excel spreadsheets in a few short seconds.',
        icon: FileText,
        href: '/pdf_to_excel',
        color: '#1D6F42', // Green for Excel
        status: 'coming_soon'
    },
    {
        id: 'word_to_pdf',
        title: 'Word to PDF',
        description: 'Make DOC and DOCX files easy to read by converting them to PDF.',
        icon: FileText,
        href: '/word_to_pdf',
        color: '#4A90E2',
        status: 'coming_soon'
    },
    {
        id: 'powerpoint_to_pdf',
        title: 'Powerpoint to PDF',
        description: 'Make PPT and PPTX slideshows easy to view by converting them to PDF.',
        icon: FileText,
        href: '/powerpoint_to_pdf',
        color: '#D04423',
        status: 'coming_soon'
    },
    {
        id: 'excel_to_pdf',
        title: 'Excel to PDF',
        description: 'Make EXCEL spreadsheets easy to read by converting them to PDF.',
        icon: FileText,
        href: '/excel_to_pdf',
        color: '#1D6F42',
        status: 'coming_soon'
    },
    {
        id: 'edit_pdf',
        title: 'Edit PDF',
        description: 'Add text, images, shapes or freehand annotations to a PDF document.',
        icon: Type,
        href: '/edit_pdf',
        color: '#E5322D',
        status: 'coming_soon'
    },
    {
        id: 'sign_pdf',
        title: 'Sign PDF',
        description: 'Sign yourself or request electronic signatures from others.',
        icon: FileCheck,
        href: '/sign_pdf',
        color: '#E5322D',
        status: 'coming_soon'
    },
    {
        id: 'watermark',
        title: 'Watermark',
        description: 'Stamp an image or text over your PDF in seconds. Choose the typography, transparency and position.',
        icon: Stamp,
        href: '/watermark',
        color: '#E5322D',
        status: 'coming_soon'
    },
    {
        id: 'rotate_pdf',
        title: 'Rotate PDF',
        description: 'Rotate your PDFs the way you need them. You can even rotate multiple PDFs at once!',
        icon: RotateCw,
        href: '/rotate_pdf',
        color: '#E5322D',
        status: 'coming_soon'
    }
];
