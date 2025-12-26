'use client';

import { Construction, ChefHat, Bug } from 'lucide-react';
import Link from 'next/link';
import { useState, useEffect } from 'react';

export default function WorkInProgress({ title }: { title: string }) {
    return (
        <div className="min-h-[60vh] flex flex-col items-center justify-center p-8 text-center bg-[#F3F0EC] dark:bg-[#0B0F19]">
            <div className="relative mb-8">
                <div className="w-32 h-32 bg-[#FFD9D8] dark:bg-red-900/20 rounded-full flex items-center justify-center animate-bounce">
                    <ChefHat size={64} className="text-[#E5322D]" />
                </div>
                <div className="absolute -bottom-2 -right-2 bg-yellow-400 p-2 rounded-full rotate-12">
                    <Bug size={32} className="text-gray-800" />
                </div>
            </div>

            <h1 className="text-4xl font-black text-gray-900 dark:text-white mb-4">{title} is Cooking!</h1>

            <p className="text-xl text-gray-600 dark:text-gray-300 max-w-lg mb-8 leading-relaxed">
                Oops! This feature is still cooking in our digital oven.
                The chef is currently chasing bugs with a giant spatula. 🍳🐛
            </p>

            <Link
                href="/"
                className="bg-[#E5322D] hover:bg-[#d42c27] text-white px-8 py-3 rounded-xl font-bold text-lg shadow-lg hover:-translate-y-1 transition-all"
            >
                Back to Dashboard
            </Link>
        </div>
    );
}
