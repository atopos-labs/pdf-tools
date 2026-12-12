import Link from 'next/link';
import { LucideIcon } from 'lucide-react';
import { clsx } from 'clsx';

interface ToolCardProps {
    title: string;
    description: string;
    href: string;
    icon: LucideIcon;
    color?: string;
    className?: string;
    status?: string;
}

export default function ToolCard({ title, description, href, icon: Icon, color = '#E5322D', className, status }: ToolCardProps) {
    return (
        <Link
            href={href}
            className={clsx(
                "bg-white dark:bg-slate-900 p-6 rounded-3xl shadow-xl hover:shadow-2xl transition-all duration-300 border-2 border-transparent hover:border-[#E5322D] dark:border-slate-800 dark:hover:border-[#E5322D] flex flex-col group h-full relative overflow-hidden transform hover:-translate-y-1 hover:scale-[1.02]",
                className
            )}
        >
            {(status === 'coming_soon' || status === 'setup_required') && (
                <div className="absolute top-4 right-4 z-10">
                    <span className="bg-[#FFD700] text-[#1F2937] text-xs font-black px-3 py-1.5 rounded-full uppercase tracking-wide shadow-sm transform rotate-3 inline-block">
                        {status === 'setup_required' ? 'Setup required' : 'Coming soon'}
                    </span>
                </div>
            )}

            <div className="flex items-start mb-6">
                <div className="p-4 rounded-2xl bg-gray-50 dark:bg-slate-800 group-hover:bg-[#E5322D]/10 transition-colors duration-300 border border-gray-100 dark:border-slate-700 group-hover:border-[#E5322D]/20">
                    <Icon size={36} className="text-gray-700 dark:text-gray-200 group-hover:text-[#E5322D] transition-colors" />
                </div>
            </div>

            <h3 className="text-2xl font-black text-gray-800 dark:text-gray-100 mb-3 group-hover:text-[#E5322D] transition-colors tracking-tight">
                {title}
            </h3>

            <p className="text-gray-500 dark:text-gray-400 text-sm leading-relaxed font-medium">
                {description}
            </p>

            <div className="mt-auto pt-6 flex items-center text-[#E5322D] font-bold text-sm opacity-0 group-hover:opacity-100 transition-opacity transform translate-y-2 group-hover:translate-y-0">
                Start Eating <span className="ml-2 group-hover:translate-x-1 transition-transform">🍽️</span>
            </div>
        </Link>
    );
}
