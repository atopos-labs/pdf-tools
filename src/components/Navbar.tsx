'use client';

import Link from 'next/link';
import { Menu, X, ChevronDown, UtensilsCrossed, Sun, Moon } from 'lucide-react';
import { useState, useEffect } from 'react';
import { tools } from '@/lib/tools';
import { useTheme } from 'next-themes';

export default function Navbar() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  // Avoid hydration mismatch
  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <div className="fixed w-full z-50 top-4 px-4 flex justify-center">
      <nav className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-md shadow-xl border border-white/50 dark:border-slate-800 rounded-full max-w-7xl w-full px-4 sm:px-8 transition-all duration-300">
        <div className="flex justify-between items-center h-16 sm:h-20">
          {/* Logo */}
          <div className="flex-shrink-0 flex items-center gap-2">
            <Link href="/" className="flex items-center gap-2 group">
              <div className="w-10 h-10 sm:w-12 sm:h-12 bg-[#E5322D] rounded-full rotate-12 group-hover:rotate-0 transition-transform duration-300 flex items-center justify-center shadow-lg border-2 border-white dark:border-slate-700">
                <UtensilsCrossed className="text-white w-5 h-5 sm:w-6 sm:h-6" />
              </div>
              <div className="flex flex-col">
                <span className="font-black text-xl sm:text-2xl tracking-tight text-gray-800 dark:text-gray-100 group-hover:text-[#E5322D] transition-colors leading-none">
                  I EAT PDF
                </span>
                <span className="text-[10px] sm:text-xs font-bold text-gray-500 dark:text-gray-400 group-hover:text-red-400 transition-colors leading-tight">
                  All-in-One PDF Tools for Free
                </span>
              </div>
            </Link>
          </div>

          {/* Desktop Menu */}
          <div className="hidden md:flex space-x-2 items-center h-full">
            <Link href="/merge_pdf" className="text-gray-600 dark:text-gray-300 hover:text-[#E5322D] hover:bg-red-50 dark:hover:bg-red-900/20 px-6 py-3 rounded-full font-bold text-lg transition-all duration-200">Merge</Link>
            <Link href="/split_pdf" className="text-gray-600 dark:text-gray-300 hover:text-[#E5322D] hover:bg-red-50 dark:hover:bg-red-900/20 px-6 py-3 rounded-full font-bold text-lg transition-all duration-200">Split</Link>
            <Link href="/compress_pdf" className="text-gray-600 dark:text-gray-300 hover:text-[#E5322D] hover:bg-red-50 dark:hover:bg-red-900/20 px-6 py-3 rounded-full font-bold text-lg transition-all duration-200">Compress</Link>

            {/* Mega Menu Dropdown */}
            <div className="relative group h-full flex items-center cursor-pointer px-2">
              <div className="flex items-center text-gray-700 dark:text-gray-200 group-hover:text-[#E5322D] font-bold text-lg gap-1 bg-gray-100/50 dark:bg-slate-800/50 hover:bg-red-50 dark:hover:bg-red-900/20 px-6 py-3 rounded-full transition-all">
                The Menu <ChevronDown size={20} className="group-hover:rotate-180 transition-transform" />
              </div>

              {/* Dropdown Content */}
              <div className="absolute top-full right-0 mt-4 w-[850px] bg-white dark:bg-slate-900 shadow-2xl rounded-3xl border border-gray-100 dark:border-slate-800 p-8 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-300 translate-y-4 group-hover:translate-y-0 grid grid-cols-4 gap-4 z-50 before:content-[''] before:absolute before:top-[-10px] before:right-10 before:w-0 before:h-0 before:border-l-[10px] before:border-l-transparent before:border-r-[10px] before:border-r-transparent before:border-b-[10px] before:border-b-white dark:before:border-b-slate-900">
                {tools.map((tool) => (
                  <Link
                    key={tool.id}
                    href={tool.href}
                    className="flex flex-col items-start p-4 rounded-xl hover:bg-gray-50 dark:hover:bg-slate-800 transition-colors group/item relative overflow-hidden border border-transparent hover:border-gray-200 dark:hover:border-slate-700"
                  >
                    <div className="flex items-center gap-3 mb-2 w-full justify-between">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-gray-100 dark:bg-slate-800 rounded-lg group-hover/item:bg-white dark:group-hover/item:bg-slate-700 group-hover/item:shadow-sm transition-all">
                          <tool.icon size={20} color={tool.color} className="group-hover/item:scale-110 transition-transform duration-300" />
                        </div>
                        <span className="font-bold text-gray-700 dark:text-gray-200 group-hover/item:text-[#E5322D] text-sm">{tool.title}</span>
                      </div>
                      {/* @ts-ignore */}
                      {tool.status === 'coming_soon' && (
                        <span className="text-[10px] font-bold bg-[#FFD700] text-[#1F2937] px-2 py-0.5 rounded-full uppercase tracking-wider shadow-sm transform -rotate-3">
                          Soon 🚧
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 line-clamp-2 leading-relaxed font-medium">{tool.description}</p>
                  </Link>
                ))}
              </div>
            </div>

            {/* Theme Toggle */}
            <button
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="ml-2 p-3 rounded-full hover:bg-gray-100 dark:hover:bg-slate-800 text-gray-600 dark:text-gray-300 transition-all"
            >
              {mounted && theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
            </button>
          </div>

          {/* Mobile Menu Button */}
          <div className="md:hidden flex items-center gap-2">
            <button
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="p-2 text-gray-600 dark:text-gray-300 hover:text-[#E5322D] bg-gray-100 dark:bg-slate-800 rounded-full transition-colors"
            >
              {mounted && theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
            </button>
            <button onClick={() => setIsMenuOpen(!isMenuOpen)} className="p-2 text-gray-600 dark:text-gray-300 hover:text-[#E5322D] bg-gray-100 dark:bg-slate-800 rounded-full hover:bg-red-50 dark:hover:bg-slate-700 transition-colors">
              {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>
      </nav>

      {/* Mobile Menu Overlay */}
      {isMenuOpen && (
        <div className="md:hidden fixed inset-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl top-[80px] rounded-t-[2rem] shadow-[0_-10px_40px_rgba(0,0,0,0.1)] overflow-y-auto pb-32 animate-in slide-in-from-bottom duration-300">
          <div className="flex flex-col p-6 gap-3">
            <div className="text-center mb-6">
              <h3 className="font-black text-2xl text-gray-800 dark:text-gray-100">The Menu 🍽️</h3>
            </div>
            {tools.map((tool) => (
              <Link
                key={tool.id}
                href={tool.href}
                onClick={() => setIsMenuOpen(false)}
                className="flex items-center gap-4 p-4 rounded-2xl bg-white dark:bg-slate-800 border border-gray-100 dark:border-slate-700 hover:border-red-200 hover:shadow-lg hover:scale-[1.02] transition-all duration-300 group"
              >
                <div className="p-3 bg-gray-50 dark:bg-slate-700 rounded-xl group-hover:bg-[#E5322D]/10 transition-colors">
                  <tool.icon size={24} color={tool.color} />
                </div>
                <div>
                  <div className="font-bold text-gray-800 dark:text-gray-100 mb-1 group-hover:text-[#E5322D] transition-colors">{tool.title}</div>
                  <div className="text-xs text-gray-500 dark:text-gray-400 font-medium">{tool.description}</div>
                </div>
                {/* @ts-ignore */}
                {tool.status === 'coming_soon' && (
                  <span className="ml-auto text-[10px] font-bold bg-[#FFD700] text-[#1F2937] px-2 py-1 rounded-full uppercase tracking-wide transform rotate-3">
                    Soon 🚧
                  </span>
                )}
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
