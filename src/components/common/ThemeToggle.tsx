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
        className={`relative inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-semibold transition-all duration-150 border shadow-2xs cursor-pointer ${
          theme === 'liquid'
            ? 'bg-teal-50/80 dark:bg-teal-950/60 text-teal-800 dark:text-teal-200 border-teal-200/80 dark:border-teal-700/70 hover:bg-teal-100/80 backdrop-blur-md'
            : theme === 'dark'
            ? 'bg-slate-800 text-amber-300 border-slate-700 hover:bg-slate-700'
            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100 hover:text-teal-800'
        }`}
        title={`Current Theme: ${
          theme === 'liquid' ? 'Liquid Glass' : theme === 'dark' ? 'Night Shift Dark' : 'Day Shift Light'
        } (Click to switch)`}
      >
        {theme === 'liquid' ? (
          <>
            <Droplets className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
            {showLabel && <span className="hidden lg:inline whitespace-nowrap">Liquid Glass</span>}
          </>
        ) : theme === 'dark' ? (
          <>
            <Moon className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            {showLabel && <span className="hidden lg:inline whitespace-nowrap">Night Shift</span>}
          </>
        ) : (
          <>
            <Sun className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            {showLabel && <span className="hidden lg:inline whitespace-nowrap">Day Light</span>}
          </>
        )}
      </button>
    </div>
  );
};
