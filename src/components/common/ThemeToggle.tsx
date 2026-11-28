import React, { useEffect, useState } from 'react';
import { Sun, Moon, Droplets } from 'lucide-react';

export type AppTheme = 'liquid' | 'dark' | 'light';

interface ThemeToggleProps {
  className?: string;
  showLabel?: boolean;
}

export const ThemeToggle: React.FC<ThemeToggleProps> = ({ className = '', showLabel = false }) => {
  const [theme, setTheme] = useState<AppTheme>(() => {
    if (typeof window !== 'undefined') {
      const savedTheme = localStorage.getItem('ahc_theme') as AppTheme | null;
      if (savedTheme === 'liquid' || savedTheme === 'dark' || savedTheme === 'light') {
        return savedTheme;
      }
      // Default to Windows 11 Liquid Theme
      return 'liquid';
    }
    return 'liquid';
  });

  useEffect(() => {
    const applyTheme = (t: AppTheme) => {
      const root = document.documentElement;
      if (t === 'liquid') {
        root.classList.add('liquid', 'theme-liquid');
        root.classList.remove('dark');
        localStorage.setItem('ahc_theme', 'liquid');
      } else if (t === 'dark') {
        root.classList.add('dark');
        root.classList.remove('liquid', 'theme-liquid');
        localStorage.setItem('ahc_theme', 'dark');
      } else {
        root.classList.remove('dark', 'liquid', 'theme-liquid');
        localStorage.setItem('ahc_theme', 'light');
      }
    };

    applyTheme(theme);

    const handleExternalThemeChange = (e: any) => {
      if (e.detail?.theme) {
        setTheme(e.detail.theme);
      }
    };

    window.addEventListener('ahc_set_theme', handleExternalThemeChange);
    return () => window.removeEventListener('ahc_set_theme', handleExternalThemeChange);
  }, [theme]);

  const cycleTheme = () => {
    setTheme((prev) => {
      let next: AppTheme = 'liquid';
      if (prev === 'liquid') next = 'dark';
      else if (prev === 'dark') next = 'light';
      else next = 'liquid';

      window.dispatchEvent(new CustomEvent('ahc_set_theme', { detail: { theme: next } }));
      return next;
    });
  };

  return (
    <div className={`relative inline-flex items-center ${className}`}>
      <button
        onClick={cycleTheme}
        type="button"
        className={`relative inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all border shadow-2xs cursor-pointer ${
          theme === 'liquid'
            ? 'bg-gradient-to-r from-teal-500/20 via-sky-500/20 to-indigo-500/20 text-teal-800 dark:text-teal-200 border-teal-300/60 dark:border-teal-700/60 hover:border-teal-400 backdrop-blur-md shadow-[0_4px_16px_rgba(45,212,191,0.2)]'
            : theme === 'dark'
            ? 'bg-slate-800 text-amber-300 border-slate-700 hover:bg-slate-700'
            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100 hover:text-teal-800'
        }`}
        title={`Current Theme: ${
          theme === 'liquid' ? 'Windows 11 Liquid Glass' : theme === 'dark' ? 'Night Shift Dark' : 'Day Shift Light'
        } (Click to switch)`}
      >
        {theme === 'liquid' ? (
          <>
            <Droplets className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 animate-pulse shrink-0" />
            {showLabel && <span className="hidden lg:inline whitespace-nowrap">Windows 11 Liquid</span>}
          </>
        ) : theme === 'dark' ? (
          <>
            <Moon className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            {showLabel && <span className="hidden lg:inline whitespace-nowrap">Night Mode</span>}
          </>
        ) : (
          <>
            <Sun className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            {showLabel && <span className="hidden lg:inline whitespace-nowrap">Day Mode</span>}
          </>
        )}
      </button>
    </div>
  );
};
