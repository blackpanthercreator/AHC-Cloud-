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
      {/* Primary Cyan / Teal Fluid Orb */}
      <div className="absolute top-[-10%] left-[-5%] w-[45vw] h-[45vw] max-w-[650px] max-h-[650px] rounded-full bg-gradient-to-br from-teal-400/20 via-cyan-400/15 to-transparent blur-3xl animate-liquid-orb-1" />

      {/* Royal Indigo / Violet Windows 11 Bloom Orb */}
      <div className="absolute top-[5%] right-[-8%] w-[48vw] h-[48vw] max-w-[700px] max-h-[700px] rounded-full bg-gradient-to-bl from-indigo-500/18 via-purple-500/12 to-transparent blur-3xl animate-liquid-orb-2" />

      {/* Center Subtle Sky / Azure Glow */}
      <div className="absolute top-[40%] left-[30%] w-[38vw] h-[38vw] max-w-[550px] max-h-[550px] rounded-full bg-gradient-to-tr from-sky-400/15 via-emerald-400/10 to-transparent blur-3xl animate-liquid-orb-3" />

      {/* Bottom Amber / Emerald Radiant Orb */}
      <div className="absolute bottom-[-15%] right-[15%] w-[50vw] h-[50vw] max-w-[750px] max-h-[750px] rounded-full bg-gradient-to-t from-emerald-500/15 via-teal-400/12 to-transparent blur-3xl animate-liquid-orb-1" />

      {/* Ethereal Micro-Grain Glass Texture Overlay */}
      <div className="absolute inset-0 bg-[radial-gradient(#38bdf8_1px,transparent_1px)] [background-size:32px_32px] opacity-[0.035] dark:opacity-[0.05]" />
    </div>
  );
};
