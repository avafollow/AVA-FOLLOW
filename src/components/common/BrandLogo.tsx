import React from "react";
import { useTikTokApp } from "../../context/TikTokAppContext";

export interface BrandLogoProps {
  size?: "xs" | "sm" | "md" | "lg" | "xl" | "2xl";
  showText?: boolean;
  showSubtitle?: boolean;
  subtitleText?: string;
  className?: string;
  textClassName?: string;
  onClick?: () => void;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = "md",
  showText = true,
  showSubtitle = false,
  subtitleText = "KẾT NỐI • TĂNG TRƯỞNG • BỨT PHÁ",
  className = "",
  textClassName = "",
  onClick
}) => {
  let appRefresh: (() => void) | undefined;
  try {
    const app = useTikTokApp();
    appRefresh = app.refreshAllData;
  } catch {
    // fallback if outside provider
  }

  const handleLogoClick = () => {
    if (onClick) {
      onClick();
    } else {
      if (appRefresh) {
        appRefresh();
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };
  // Size config
  const sizeMap = {
    xs: {
      wrapper: "h-9 w-9",
      img: "h-8 w-8",
      title: "text-sm",
      sub: "text-[8px]",
      badge: "text-[8px] px-1 py-0.1"
    },
    sm: {
      wrapper: "h-10 w-10",
      img: "h-9 w-9",
      title: "text-base",
      sub: "text-[9px]",
      badge: "text-[9px] px-1.5 py-0.2"
    },
    md: {
      wrapper: "h-12 w-12",
      img: "h-11 w-11",
      title: "text-lg sm:text-xl",
      sub: "text-[10px]",
      badge: "text-[10px] px-2 py-0.5"
    },
    lg: {
      wrapper: "h-16 w-16",
      img: "h-15 w-15",
      title: "text-2xl sm:text-3xl",
      sub: "text-xs",
      badge: "text-xs px-2.5 py-0.5"
    },
    xl: {
      wrapper: "h-24 w-24",
      img: "h-22 w-22",
      title: "text-3xl sm:text-4xl",
      sub: "text-sm",
      badge: "text-xs px-3 py-1"
    },
    "2xl": {
      wrapper: "h-32 w-32",
      img: "h-30 w-30",
      title: "text-4xl sm:text-5xl",
      sub: "text-base",
      badge: "text-sm px-3.5 py-1"
    }
  };

  const currentSize = sizeMap[size] || sizeMap.md;

  return (
    <div
      onClick={handleLogoClick}
      className={`inline-flex items-center gap-2.5 sm:gap-3 select-none cursor-pointer group ${className}`}
    >
      {/* Ultra-Luxury 3D Circular Emblem with Metallic Gold & Neon Halo */}
      <div className="relative shrink-0 flex items-center justify-center">
        {/* Ambient Outer Gold-Cyan-Magenta Breathing Glow */}
        <div className="absolute -inset-1 rounded-full bg-gradient-to-tr from-[#FFD700] via-[#FF007A] to-[#00F2FE] blur-md opacity-70 group-hover:opacity-100 transition-opacity duration-300 animate-pulse pointer-events-none" />

        {/* Metallic Luxury Gradient Bezel Ring */}
        <div
          className={`relative ${currentSize.wrapper} rounded-full p-[2.5px] bg-gradient-to-tr from-[#FFE259] via-[#FF007A] to-[#00F2FE] shadow-[0_0_24px_rgba(0,242,254,0.55),0_0_14px_rgba(255,215,0,0.45)] ring-1 ring-amber-200/70 overflow-hidden flex items-center justify-center`}
        >
          {/* Inner Obsidian Framing Circle for Sharp Luxury Contrast */}
          <div className="relative w-full h-full rounded-full p-[1.5px] bg-[#070B14] overflow-hidden flex items-center justify-center">
            <img
              src="/ava-full-logo.png?v=20261205"
              alt="AVA FOLLOW Logo"
              className="w-full h-full object-cover object-center rounded-full scale-[1.03] group-hover:scale-110 transition-transform duration-300"
            />
            {/* Subtle Crystal Glass Sheen */}
            <div className="pointer-events-none absolute inset-0 rounded-full bg-gradient-to-br from-white/20 via-transparent to-transparent" />
          </div>
        </div>
      </div>

      {/* Brand Typography */}
      {showText && (
        <div className={`flex flex-col min-w-0 ${textClassName}`}>
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`${currentSize.title} font-black tracking-wider uppercase font-display leading-none flex items-center gap-1.5`}>
              <span className="bg-gradient-to-r from-[#FFE259] via-[#FFA751] to-[#FFD700] bg-clip-text text-transparent drop-shadow-[0_0_20px_rgba(255,215,0,0.55)]">
                AVA
              </span>
              <span className="bg-gradient-to-r from-[#00F2FE] via-[#38BDF8] to-[#818CF8] bg-clip-text text-transparent drop-shadow-[0_0_25px_rgba(0,242,254,0.7)] tracking-widest">
                FOLLOW
              </span>
            </span>
          </div>

          {showSubtitle && (
            <p className={`${currentSize.sub} font-mono tracking-tight text-slate-300 font-semibold mt-1 truncate max-w-xs sm:max-w-md`}>
              {subtitleText}
            </p>
          )}
        </div>
      )}
    </div>
  );
};
