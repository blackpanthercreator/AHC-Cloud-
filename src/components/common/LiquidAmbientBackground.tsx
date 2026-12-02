import React, { useEffect, useState } from 'react';

export const LiquidAmbientBackground: React.FC = () => {
  const [isLiquidTheme, setIsLiquidTheme] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('ahc_theme');
      return !saved || saved === 'liquid';
    }
    return true;
  });

  useEffect(() => {
    const checkTheme = () => {
      const root = document.documentElement;
      setIsLiquidTheme(root.classList.contains('liquid') || root.classList.contains('theme-liquid'));
    };

    checkTheme();

    const handleThemeChange = () => {
      setTimeout(checkTheme, 50);
    };

    window.addEventListener('ahc_set_theme', handleThemeChange);
    const observer = new MutationObserver(checkTheme);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

    return () => {
      window.removeEventListener('ahc_set_theme', handleThemeChange);
      observer.disconnect();
    };
  }, []);

  if (!isLiquidTheme) return null;

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none -z-10 overflow-hidden transition-opacity duration-1000 ease-out"
    >
      {/* Primary Clinical Teal Ambient Glow */}
      <div className="absolute top-[-12%] left-[-6%] w-[45vw] h-[45vw] max-w-[620px] max-h-[620px] rounded-full bg-gradient-to-br from-teal-400/12 via-cyan-400/8 to-transparent blur-3xl animate-liquid-orb-1" />

      {/* Upper Right Ocean Mist Glow */}
      <div className="absolute top-[4%] right-[-8%] w-[46vw] h-[46vw] max-w-[660px] max-h-[660px] rounded-full bg-gradient-to-bl from-sky-400/12 via-teal-500/8 to-transparent blur-3xl animate-liquid-orb-2" />

      {/* Center Subtle Slate Glow */}
      <div className="absolute top-[42%] left-[28%] w-[36vw] h-[36vw] max-w-[520px] max-h-[520px] rounded-full bg-gradient-to-tr from-sky-300/10 via-emerald-300/6 to-transparent blur-3xl animate-liquid-orb-3" />

      {/* Lower Right Emerald Glow */}
      <div className="absolute bottom-[-14%] right-[14%] w-[48vw] h-[48vw] max-w-[700px] max-h-[700px] rounded-full bg-gradient-to-t from-emerald-400/10 via-teal-400/8 to-transparent blur-3xl animate-liquid-orb-1" />

      {/* Subtle Micro-Dot Grid Texture */}
      <div className="absolute inset-0 bg-[radial-gradient(#0d9488_1px,transparent_1px)] [background-size:32px_32px] opacity-[0.025] dark:opacity-[0.04]" />
    </div>
  );
};
