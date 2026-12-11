export type OfficeKind = 'word' | 'excel' | 'powerpoint';

type OfficeFormat = {
    title: string;
    extensions: string[];
    accept: Record<string, string[]>;
};

export const officeFormats: Record<OfficeKind, OfficeFormat> = {
    word: {
        title: 'Word to PDF',
        extensions: ['doc', 'docx'],
        accept: {
            'application/msword': ['.doc'],
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
        },
    },
    excel: {
        title: 'Excel to PDF',
        extensions: ['xls', 'xlsx'],
        accept: {
            'application/vnd.ms-excel': ['.xls'],
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
        },
    },
    powerpoint: {
        title: 'PowerPoint to PDF',
        extensions: ['ppt', 'pptx'],
        accept: {
            'application/vnd.ms-powerpoint': ['.ppt'],
            'application/vnd.openxmlformats-officedocument.presentationml.presentation': ['.pptx'],
        },
    },
};
