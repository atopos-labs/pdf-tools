import Link from 'next/link';

export default function Footer() {
    return (
        <footer className="border-t border-gray-800 bg-gray-900 text-gray-300 dark:bg-[#05080f]">
            <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-6 sm:px-6 lg:px-8">
                <Link href="/" className="font-bold hover:text-white">I EAT PDF</Link>
                <span className="text-sm">PDF Tools</span>
            </div>
        </footer>
    );
}
