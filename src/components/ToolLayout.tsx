import Link from 'next/link';
import { LucideIcon } from 'lucide-react';

interface ToolLayoutProps {
    title: string;
    description: string;
    children: React.ReactNode;
    icon?: LucideIcon; // Optional icon for the header if we want it
}

export default function ToolLayout({ title, description, children }: ToolLayoutProps) {
    return (
        <div className="flex-1 w-full min-h-[calc(100vh-64px)] py-12 px-4 sm:px-6 lg:px-8 flex flex-col items-center justify-center relative overflow-hidden">
            {/* Background Floating Emojis */}
            <div className="absolute top-10 left-10 animate-bounce delay-100 opacity-20 hidden lg:block pointer-events-none">
                <span className="text-8xl">🍽️</span>
            </div>
            <div className="absolute top-20 right-20 animate-bounce delay-700 opacity-20 hidden lg:block pointer-events-none">
                <span className="text-8xl">📄</span>
            </div>
            <div className="absolute bottom-10 left-20 animate-pulse delay-300 opacity-20 hidden lg:block pointer-events-none">
                <span className="text-8xl">🧂</span>
            </div>

            {/* Light background for the tool area, matching the I EAT PDF theme */}
            <div className="text-center mb-8 animate-in fade-in slide-in-from-bottom-4 duration-500 relative z-10">
                <h1 className="text-3xl sm:text-5xl font-black text-gray-900 dark:text-white mb-4 tracking-tight drop-shadow-sm">{title}</h1>
                <p className="text-xl text-gray-600 dark:text-gray-300 max-w-2xl mx-auto font-medium leading-relaxed">
                    {description}
                </p>
            </div>

            <div className="w-full max-w-7xl bg-transparent flex justify-center items-center relative z-10">
                {children}
            </div>
        </div>
    );
}
