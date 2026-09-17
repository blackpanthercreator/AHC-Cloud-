import React, { useEffect, useState } from 'react';
import { Sun, Moon } from 'lucide-react';

interface ThemeToggleProps {
  className?: string;
  showLabel?: boolean;
}

export const ThemeToggle: React.FC<ThemeToggleProps> = ({ className = '', showLabel = false }) => {
  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('ahc_theme');
      if (saved) return saved === 'dark';
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    return false;
  });

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
      localStorage.setItem('ahc_theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('ahc_theme', 'light');
    }
  }, [isDark]);

  const toggleTheme = () => {
    setIsDark((prev) => !prev);
  };

  return (
    <button
      onClick={toggleTheme}
      type="button"
      className={`relative inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold transition-all border shadow-2xs ${
        isDark
          ? 'bg-slate-800 text-amber-300 border-slate-700 hover:bg-slate-700'
          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100 hover:text-teal-800'
      } ${className}`}
      title={isDark ? 'Switch to Day Shift Mode (Light)' : 'Switch to Night Shift Mode (Dark)'}
    >
      {isDark ? (
        <>
          <Moon className="w-4 h-4 text-amber-300 animate-pulse shrink-0" />
          {showLabel && <span>Night Mode</span>}
        </>
      ) : (
        <>
          <Sun className="w-4 h-4 text-amber-500 shrink-0" />
          {showLabel && <span>Day Mode</span>}
        </>
      )}
    </button>
  );
};
