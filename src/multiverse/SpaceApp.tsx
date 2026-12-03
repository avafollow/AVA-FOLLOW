import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useTikTokApp } from '../context/TikTokAppContext';
import { ErrorModal } from './ErrorModal';
import { ErrorBoundary } from './ErrorBoundary';
import { BlueprintDisplay } from './BlueprintDisplay';
import { ArchitectInput } from './ArchitectInput';
import { UpgradeModal, UserTier } from './UpgradeModal';
import { generateBlueprint } from './geminiService';
import { AppBlueprint } from './types';
import {
  Crown,
  Sparkles,
  ShieldCheck,
  Zap,
  Palette,
  Sun,
  LogOut,
  Home
} from 'lucide-react';

export interface SpaceAppProps {
  initialTool?: 'APP_CONTENT' | 'APP_IMAGE' | 'APP_WEB';
  onNavigateHome?: () => void;
}

export const SpaceApp: React.FC<SpaceAppProps> = ({ initialTool, onNavigateHome }) => {
  const { user, logout, adminGrantMultiversePackage } = useTikTokApp();
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const [scrollY, setScrollY] = useState(0);
  const [themeMode, setThemeMode] = useState<'cyan' | 'amber' | 'prism'>(() => {
    try {
      const saved = localStorage.getItem('app_themeMode');
      return (saved as 'cyan' | 'amber' | 'prism') || 'prism';
    } catch {
      return 'prism';
    }
  });

  const currentUserEmail = (user?.email || 'user@gmail.com').trim().toLowerCase();
  const isOwnerAdmin =
    Boolean(user?.isAdmin) ||
    currentUserEmail === 'quocthiencr90@gmail.com' ||
    currentUserEmail === 'quocthiencr@gmail.com';

  // Đồng bộ hạng gói VIP Đa Vũ Trụ trực tiếp từ hồ sơ AVA FOLLOW (Admin cấp hoặc SePay tự động mở)
  const resolvedTier: UserTier = useMemo(() => {
    if (isOwnerAdmin) return 'super_vip';
    if (user?.multiverseVipTier === 'super_vip') return 'super_vip';
    if (user?.multiverseVipTier === 'pro') return 'pro';
    return 'free';
  }, [isOwnerAdmin, user?.multiverseVipTier]);

  const [userTier, setUserTier] = useState<UserTier>(resolvedTier);

  useEffect(() => {
    setUserTier(resolvedTier);
  }, [resolvedTier]);

  const [tabUsage, setTabUsage] = useState<{ content: number; image: number; website: number }>(() => {
    try {
      const userKey = `app_tab_usage_user_${currentUserEmail}`;
      const saved = localStorage.getItem(userKey);
      if (saved) return JSON.parse(saved);
    } catch {}
    return { content: 0, image: 0, website: 0 };
  });

  useEffect(() => {
    if (isOwnerAdmin || userTier === 'super_vip') {
      setTabUsage({ content: 0, image: 0, website: 0 });
      return;
    }
    try {
      const userKey = `app_tab_usage_user_${currentUserEmail}`;
      const saved = localStorage.getItem(userKey);
      if (saved) {
        setTabUsage(JSON.parse(saved));
      }
    } catch {}
  }, [currentUserEmail, isOwnerAdmin, userTier]);

  const [isUpgradeModalOpen, setIsUpgradeModalOpen] = useState(false);
  const [blockedTabForModal, setBlockedTabForModal] = useState<'content' | 'image' | 'website' | null>(null);

  const handleOpenUpgradeModal = (tab?: 'content' | 'image' | 'website') => {
    setBlockedTabForModal(tab || null);
    setIsUpgradeModalOpen(true);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const getDeviceUsage = () => {
    try {
      const raw = localStorage.getItem('app_tab_usage_device');
      if (raw) return JSON.parse(raw);
    } catch {}
    return { content: 0, image: 0, website: 0 };
  };

  // Tính toán giới hạn trải nghiệm: Tối đa 1 app content, 1 app ảnh, 1 app website cho tài khoản Miễn Phí
  const effectiveTabUsage = useMemo(() => {
    if (isOwnerAdmin || userTier === 'super_vip') {
      return { content: 0, image: 0, website: 0 };
    }
    if (userTier === 'pro') {
      return { ...tabUsage, content: 0, image: 0 };
    }
    const dev = getDeviceUsage();
    return {
      content: Math.max(tabUsage.content || 0, dev.content || 0),
      image: Math.max(tabUsage.image || 0, dev.image || 0),
      website: Math.max(tabUsage.website || 0, dev.website || 0)
    };
  }, [tabUsage, userTier, isOwnerAdmin]);

  const handleIncrementUsage = (tab: 'content' | 'image' | 'website') => {
    if (isOwnerAdmin || userTier === 'super_vip') return;
    setTabUsage(prev => {
      const next = { ...prev, [tab]: (prev[tab] || 0) + 1 };
      try {
        const storageKey = `app_tab_usage_user_${currentUserEmail}`;
        localStorage.setItem(storageKey, JSON.stringify(next));
        const devRaw = localStorage.getItem('app_tab_usage_device');
        const devUsage = devRaw ? JSON.parse(devRaw) : { content: 0, image: 0, website: 0 };
        devUsage[tab] = Math.max(devUsage[tab] || 0, next[tab]);
        localStorage.setItem('app_tab_usage_device', JSON.stringify(devUsage));
      } catch {}
      return next;
    });
  };

  const handleUpdateUserTier = (email: string, tier: UserTier) => {
    setUserTier(tier);
    if (email) {
      adminGrantMultiversePackage(email, tier);
    }
  };

  // CORE STATE — LƯU TRỮ BẢO LƯU DỮ LIỆU BLUEPRINT ĐÃ TẠO
  const [blueprint, setBlueprint] = useState<AppBlueprint | null>(() => {
    try {
      const saved = localStorage.getItem('app_blueprint');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showInput, setShowInput] = useState<boolean>(true);

  const [activeInputTab, setActiveInputTab] = useState<'content' | 'image' | 'website'>(() => {
    if (initialTool === 'APP_CONTENT') return 'content';
    if (initialTool === 'APP_IMAGE') return 'image';
    if (initialTool === 'APP_WEB') return 'website';
    try {
      const saved = localStorage.getItem('app_input_activeTab');
      return (saved as 'content' | 'image' | 'website') || 'website';
    } catch {
      return 'website';
    }
  });

  useEffect(() => {
    if (initialTool) {
      const mapped = initialTool === 'APP_CONTENT' ? 'content' : initialTool === 'APP_IMAGE' ? 'image' : 'website';
      setActiveInputTab(mapped);
      setShowInput(true);
      try { localStorage.setItem('app_input_activeTab', mapped); } catch {}
    }
  }, [initialTool]);

  useEffect(() => {
    try {
      if (blueprint) {
        localStorage.setItem('app_blueprint', JSON.stringify(blueprint));
      }
    } catch {}
  }, [blueprint]);

  useEffect(() => {
    try { localStorage.setItem('app_themeMode', themeMode); } catch {}
  }, [themeMode]);

  // PARALLAX & SCROLL REVEAL
  useEffect(() => {
    const handleScroll = () => setScrollY(window.scrollY);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) entry.target.classList.add('reveal-visible');
        });
      },
      { threshold: 0.1 }
    );
    document.querySelectorAll('.reveal-on-scroll').forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  });

  useEffect(() => {
    const handleMouseMove = (event: MouseEvent) => {
      setMousePosition({ x: event.clientX, y: event.clientY });
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  const handleGenerate = useCallback(async (idea: string) => {
    setIsLoading(true);
    try {
      const result = await generateBlueprint(idea);
      setBlueprint(result);
      setShowInput(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });

      // Lưu lịch sử tạo App Đa Vũ Trụ cục bộ để bảo lưu dữ liệu
      try {
        const mappedType = activeInputTab === 'content' ? 'APP_CONTENT' : activeInputTab === 'image' ? 'APP_IMAGE' : 'APP_WEB';
        const rawLogs = localStorage.getItem('ava_multiverse_app_logs');
        const logs = rawLogs ? JSON.parse(rawLogs) : [];
        logs.unshift({
          id: `LOG_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
          userEmail: currentUserEmail,
          toolType: mappedType,
          prompt: idea,
          appTitle: (result as any)?.overview?.title || (result as any)?.title || 'App Vũ Trụ AI',
          createdAt: new Date().toISOString()
        });
        localStorage.setItem('ava_multiverse_app_logs', JSON.stringify(logs.slice(0, 100)));
      } catch {}
    } catch (error) {
      setErrorMessage('Lỗi tạo App: ' + ((error as any)?.message || 'Vui lòng thử lại sau'));
    } finally {
      setIsLoading(false);
    }
  }, [activeInputTab, currentUserEmail]);

  const handleBackToIntro = useCallback(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (onNavigateHome) {
      onNavigateHome();
    } else {
      setShowInput(true);
    }
  }, [onNavigateHome]);

  const handleBackFromBlueprint = useCallback(() => {
    setShowInput(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-[#0a0118] text-slate-200 selection:bg-purple-500/30 selection:text-purple-200 overflow-x-hidden relative font-sans animate-fadeIn perspective-1000 rounded-2xl">

        {/* 3D GALAXY BACKGROUND */}
        <div className="galaxy-bg">
          <div className="stars"></div>
        </div>

        {/* 1. LIQUID NEON BACKGROUND */}
        <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none">
          <div className={`absolute top-[-20%] left-[-20%] w-[80vw] h-[80vw] bg-${themeMode === 'cyan' ? 'cyan' : themeMode === 'amber' ? 'amber' : 'purple'}-600/10 rounded-full blur-[120px] mix-blend-screen animate-blob`}></div>
          <div className={`absolute top-[-20%] right-[-20%] w-[80vw] h-[80vw] bg-${themeMode === 'cyan' ? 'blue' : themeMode === 'amber' ? 'red' : 'pink'}-600/10 rounded-full blur-[120px] mix-blend-screen animate-blob animation-delay-2000`}></div>
          <div className={`absolute bottom-[-40%] left-[20%] w-[80vw] h-[80vw] bg-${themeMode === 'cyan' ? 'indigo' : themeMode === 'amber' ? 'orange' : 'fuchsia'}-600/10 rounded-full blur-[120px] mix-blend-screen animate-blob animation-delay-4000`}></div>
          <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 brightness-100 contrast-150 mix-blend-overlay"></div>
          <div className="absolute inset-0 flex items-center justify-center opacity-15 pointer-events-none mix-blend-screen">
            <div className="absolute w-[800px] h-[800px] bg-purple-600 blur-[150px] opacity-30 rounded-full animate-pulse"></div>
            <img src="https://lh3.googleusercontent.com/d/18KPPmeaLcWyznHnwSPxzelVCxJJf5mrG" alt="Watermark" className="w-[800px] h-[800px] object-contain rounded-full animate-spin-slow blur-sm drop-shadow-[0_0_50px_rgba(168,85,247,0.8)]" />
          </div>
        </div>

        {/* 2. PARALLAX STARS */}
        <div className="fixed inset-0 pointer-events-none z-0" style={{ transform: `translateY(${scrollY * 0.5}px)` }}>
          <div className="absolute top-[10%] left-[20%] w-[2px] h-[100px] bg-gradient-to-b from-transparent via-cyan-400 to-transparent rotate-45 animate-shoot-delay-1 opacity-0"></div>
          <div className="absolute top-[30%] right-[10%] w-[2px] h-[150px] bg-gradient-to-b from-transparent via-purple-400 to-transparent -rotate-45 animate-shoot-delay-2 opacity-0"></div>
          <div className="absolute top-1/4 left-1/4 w-1 h-1 bg-white rounded-full shadow-[0_0_10px_white] animate-pulse"></div>
          <div className="absolute bottom-1/3 right-1/4 w-1.5 h-1.5 bg-cyan-200 rounded-full animate-pulse delay-1000"></div>
        </div>

        {/* MOUSE LIGHT */}
        <div className="pointer-events-none fixed z-50 w-8 h-8 rounded-full border border-white/20 -translate-x-1/2 -translate-y-1/2 mix-blend-difference transition-transform duration-100 ease-out hidden md:block" style={{ left: mousePosition.x, top: mousePosition.y }}>
          <div className="absolute inset-0 bg-white/50 rounded-full animate-ping opacity-20"></div>
        </div>

        {/* --- TOP BAR CONTROLS (STICKY INSIDE AVA FOLLOW) --- */}
        <div className="relative z-30 px-4 md:px-6 pt-4 md:pt-6 flex flex-wrap items-center justify-between gap-3">
          {/* SMALL LOGO TOP LEFT + VỀ TRANG CHỦ */}
          <div
            onClick={handleBackToIntro}
            title="Quay Về Trang Giới Thiệu App Đa Vũ Trụ"
            className="hover:scale-105 transition-all duration-300 ease-spring cursor-pointer flex items-center gap-2 md:gap-3 group"
          >
            <div className="relative cursor-pointer active:scale-95 transition-transform duration-200">
              <div className="absolute -inset-2 bg-purple-600 blur-[16px] opacity-80 group-hover:opacity-100 transition-opacity duration-500 rounded-full animate-spin-slow"></div>
              <div className="relative w-11 h-11 md:w-16 md:h-16 rounded-full p-[3px] bg-gradient-to-r from-purple-700 via-fuchsia-400 to-purple-900 animate-spin-slow shadow-[0_0_30px_rgba(168,85,247,0.8)]">
                <div className="absolute inset-[3px] bg-black rounded-full z-0"></div>
                <img src="https://lh3.googleusercontent.com/d/18KPPmeaLcWyznHnwSPxzelVCxJJf5mrG" alt="Logo" className="w-full h-full object-contain rounded-full animate-spin-slow bg-black z-10 relative p-0.5" />
              </div>
            </div>
            <button
              type="button"
              className="flex items-center gap-2 px-3 py-2 md:px-5 md:py-2.5 rounded-full bg-black/90 border-2 border-purple-500/80 shadow-[0_0_25px_rgba(168,85,247,0.6)] text-white font-black text-[11px] md:text-sm uppercase tracking-wider group-hover:bg-purple-950 group-hover:border-purple-400 transition-all duration-300 cursor-pointer"
            >
              <Home size={16} className="text-purple-400 animate-pulse group-hover:-rotate-12 transition-transform" />
              <span className="font-mono text-purple-200">VỀ TRANG CHỦ</span>
            </button>
          </div>

          {/* RIGHT CONTROLS: TIER + THEME + LOGOUT */}
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => handleOpenUpgradeModal()}
              className={`px-3 py-1.5 rounded-full border text-[10px] md:text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition-all shadow-lg hover:scale-105 active:scale-95 cursor-pointer ${
                userTier === 'super_vip'
                  ? 'bg-gradient-to-r from-red-600 via-amber-500 to-purple-600 text-white border-amber-400 shadow-[0_0_20px_gold] animate-pulse'
                  : userTier === 'pro'
                  ? 'bg-cyan-500 text-black border-cyan-400 shadow-[0_0_20px_cyan]'
                  : 'bg-black/90 text-amber-400 border-amber-500/50 hover:border-amber-400'
              }`}
              title="Nâng cấp gói tài khoản"
            >
              <Crown size={14} className={userTier === 'super_vip' ? 'text-amber-300' : 'text-amber-400'} />
              <span className="hidden sm:inline">{userTier === 'super_vip' ? 'GÓI SIÊU VIP PRO' : userTier === 'pro' ? 'GÓI PRO' : 'GÓI MIỄN PHÍ - NÂNG CẤP'}</span>
              <span className="sm:hidden">{userTier === 'super_vip' ? 'SUPER VIP' : userTier === 'pro' ? 'PRO' : 'NÂNG CẤP'}</span>
            </button>
            <button type="button" onClick={() => setThemeMode('cyan')} className={`p-2 rounded-full border transition-all cursor-pointer ${themeMode === 'cyan' ? 'bg-cyan-500 text-black border-cyan-400 shadow-[0_0_25px_cyan]' : 'bg-black/80 text-gray-500 border-white/10'}`} title="Cyan Theme"><Zap size={16} /></button>
            <button type="button" onClick={() => setThemeMode('amber')} className={`p-2 rounded-full border transition-all cursor-pointer ${themeMode === 'amber' ? 'bg-amber-500 text-black border-amber-400 shadow-[0_0_25px_orange]' : 'bg-black/80 text-gray-500 border-white/10'}`} title="Amber Theme"><Sun size={16} /></button>
            <button type="button" onClick={() => setThemeMode('prism')} className={`p-2 rounded-full border transition-all cursor-pointer ${themeMode === 'prism' ? 'bg-purple-500 text-black border-purple-400 shadow-[0_0_25px_purple]' : 'bg-black/80 text-gray-500 border-white/10'}`} title="Prism Theme"><Palette size={16} /></button>
            {user?.email && (
              <button
                type="button"
                onClick={() => logout()}
                className="px-2.5 py-1.5 rounded-full bg-rose-500/20 hover:bg-rose-500/35 border border-rose-500/50 text-rose-300 hover:text-white text-[10px] md:text-xs font-bold flex items-center gap-1.5 shadow-md active:scale-95 cursor-pointer transition-all"
                title="Đăng xuất"
              >
                <LogOut size={13} className="text-rose-400 shrink-0" />
                <span className="hidden sm:inline">Đăng Xuất</span>
              </button>
            )}
          </div>
        </div>

        {/* --- HERO HEADER (KIẾN TRÚC SƯ ĐA VŨ TRỤ — TẠO 1000 APP VÀ WEB 1 CHẠM) --- */}
        <header className="relative z-20 pt-4 md:pt-8 pb-6 md:pb-10 flex flex-col items-center justify-center text-center animate-fadeInDown transform-style-3d px-4">
          <div onClick={() => setShowInput(true)} title="Kiến Trúc Sư Đa Vũ Trụ" className="relative mb-2 md:mb-4 group cursor-pointer hover:scale-110 transition-transform duration-700 ease-spring">
            <div className="absolute inset-0 blur-[100px] opacity-80 group-hover:opacity-100 transition-opacity duration-1000 rounded-full animate-neon-bg"></div>
            <div className="relative z-10"><Crown className="animate-neon-color" size={88} strokeWidth={1.5} /></div>
          </div>

          <div className="relative z-10 space-y-3 md:space-y-5">
            <h3 className="text-[10px] md:text-sm font-bold tracking-[0.5em] md:tracking-[0.8em] text-gray-400 uppercase reveal-on-scroll">KIẾN TRÚC SƯ</h3>

            <div onClick={() => setShowInput(true)} className="relative group/title-container cursor-pointer">
              <div className="absolute -inset-10 bg-gradient-to-r from-cyan-500 via-purple-500 to-amber-500 blur-[60px] opacity-20 group-hover:opacity-40 transition-opacity duration-1000 animate-pulse"></div>
              <h1 className="text-5xl md:text-8xl lg:text-[9.5rem] font-black text-white uppercase tracking-tighter leading-none relative reveal-on-scroll hover:scale-[1.03] transition-transform duration-700 ease-spring neon-text-3d-billion">
                ĐA VŨ TRỤ
              </h1>
            </div>

            <div className="py-3 md:py-5 mt-2 relative flex justify-center reveal-on-scroll w-full max-w-[90vw] mx-auto">
              <div className="relative p-[2px] rounded-full overflow-hidden group hover:scale-105 transition-transform duration-300 ease-spring cursor-pointer active:scale-95 shadow-[0_0_50px_rgba(0,0,0,0.5)] w-full md:w-auto">
                <div className="absolute inset-0 bg-gradient-to-r from-cyan-500 via-purple-500 to-amber-500 animate-gradient-xy"></div>
                <div className="relative px-6 py-2.5 md:px-12 md:py-3.5 bg-black rounded-full flex items-center justify-center gap-2 md:gap-4">
                  <Sparkles size={16} className="animate-neon-color animate-spin-slow" />
                  <h2 className="text-xs md:text-2xl font-black uppercase tracking-[0.1em] md:tracking-[0.15em] truncate animate-neon-text-change">
                    TẠO 1000 APP VÀ WEB 1 CHẠM
                  </h2>
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* --- MAIN CONTENT: 3 ĐỘNG CƠ (CONTENT AI, HÌNH ẢNH 8K, WEBSITE 3D) & BLUEPRINT DISPLAY --- */}
        <main className="relative z-10 px-2 md:px-4 pb-20 flex flex-col items-center">
          <div className="w-full">
            {isUpgradeModalOpen ? (
              <div className="w-full max-w-6xl mx-auto pt-2 pb-6 animate-fadeIn">
                <UpgradeModal
                  isOpen={isUpgradeModalOpen}
                  onClose={() => setIsUpgradeModalOpen(false)}
                  currentTier={userTier}
                  userEmail={currentUserEmail}
                  onUpdateUser={handleUpdateUserTier}
                  blockedTab={blockedTabForModal}
                  inline={true}
                />
              </div>
            ) : showInput ? (
              <ArchitectInput
                onGenerate={handleGenerate}
                onPasteBlueprint={(p) => {
                  setBlueprint(p);
                  setShowInput(false);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                isLoading={isLoading}
                themeMode={themeMode}
                userTier={userTier}
                tabUsage={effectiveTabUsage}
                onOpenUpgradeModal={handleOpenUpgradeModal}
                onIncrementUsage={handleIncrementUsage}
                defaultTab={activeInputTab}
                onTabChange={setActiveInputTab}
                deviceAllowed={true}
              />
            ) : (
              blueprint && (
                <BlueprintDisplay
                  data={blueprint}
                  onRefresh={handleGenerate}
                  onBack={handleBackFromBlueprint}
                  onRestore={setBlueprint}
                />
              )
            )}
          </div>

          {isLoading && (
            <div className="fixed inset-0 z-[100] bg-black/95 backdrop-blur-3xl flex flex-col items-center justify-center animate-fadeIn">
              <div className="relative">
                <div className="w-24 h-24 md:w-40 md:h-40 border-[4px] border-transparent border-t-cyan-500 border-r-purple-500 border-b-amber-500 rounded-full animate-spin-slow blur-[2px]"></div>
                <div className="absolute top-0 left-0 w-24 h-24 md:w-40 md:h-40 border-[4px] border-transparent border-l-white rounded-full animate-spin"></div>
                <div className="absolute inset-0 flex items-center justify-center">
                  <Sparkles size={32} className="text-white animate-pulse drop-shadow-[0_0_15px_rgba(255,255,255,0.8)]" />
                </div>
              </div>
              <h3 className="mt-6 md:mt-10 text-xl md:text-3xl font-black text-white uppercase tracking-[0.2em] animate-pulse drop-shadow-[0_0_10px_rgba(255,255,255,0.5)]">ĐANG KHỞI TẠO VŨ TRỤ...</h3>
              <p className="mt-3 text-cyan-400 font-mono text-xs md:text-sm tracking-widest">DỮ LIỆU ĐANG ĐƯỢC TẢI XUỐNG TỪ KHÔNG GIAN SỐ</p>
            </div>
          )}

          {errorMessage && <ErrorModal message={errorMessage} onClose={() => setErrorMessage(null)} />}
        </main>

        <footer className="relative z-10 border-t border-white/5 py-10 text-center text-gray-500 bg-black/90 backdrop-blur-xl reveal-on-scroll">
          <div className="flex flex-col items-center gap-3 max-w-3xl mx-auto px-4">
            <div className="w-14 h-14 rounded-full p-[2px] bg-gradient-to-tr from-cyan-500 via-purple-500 to-amber-500 shadow-[0_0_40px_rgba(0,0,0,0.5)] animate-spin-slow">
              <div className="w-full h-full bg-black rounded-full flex items-center justify-center"><ShieldCheck className="text-white" size={22} /></div>
            </div>
            <p className="text-[10px] md:text-xs font-bold font-mono tracking-[0.3em] text-white/50 uppercase">HỆ THỐNG ĐA VŨ TRỤ OFFICIAL • AVA FOLLOW</p>
          </div>
        </footer>

        <style>{`
          .perspective-1000 { perspective: 1000px; }
          .transform-style-3d { transform-style: preserve-3d; }
          .scrollbar-hide::-webkit-scrollbar { display: none; }
          .scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }
          .animate-pulse-slow { animation: pulse 8s cubic-bezier(0.4, 0, 0.6, 1) infinite; }
          .animate-fadeInDown { animation: fadeInDown 1.2s cubic-bezier(0.22, 1, 0.36, 1) forwards; }
          .animate-spin-slow { animation: spin 15s linear infinite; }
          @keyframes shoot { 0% { transform: translateY(-100px) translateX(0); opacity: 0; } 10% { opacity: 1; } 100% { transform: translateY(100vh) translateX(100px); opacity: 0; } }
          .animate-shoot-delay-1 { animation: shoot 5s linear infinite; animation-delay: 0s; }
          .animate-shoot-delay-2 { animation: shoot 7s linear infinite; animation-delay: 2s; }
          @keyframes blob { 0% { transform: translate(0px, 0px) scale(1); } 33% { transform: translate(30px, -50px) scale(1.1); } 66% { transform: translate(-20px, 20px) scale(0.9); } 100% { transform: translate(0px, 0px) scale(1); } }
          .animate-blob { animation: blob 7s infinite; }
          .animation-delay-2000 { animation-delay: 2s; }
          .animation-delay-4000 { animation-delay: 4s; }
          @keyframes fadeInDown { from { opacity: 0; transform: translateY(-40px); filter: blur(10px); } to { opacity: 1; transform: translateY(0); filter: blur(0); } }
          @keyframes spin { to { transform: rotate(360deg); } }
          .ease-spring { transition-timing-function: cubic-bezier(0.34, 1.56, 0.64, 1); }
          .reveal-on-scroll { opacity: 0; transform: translateY(30px); transition: opacity 0.8s ease-out, transform 0.8s cubic-bezier(0.34, 1.56, 0.64, 1); }
          .reveal-visible { opacity: 1; transform: translateY(0); }
          .neon-text-3d-billion {
            color: #fff;
            text-shadow: 0 0 10px #fff, 0 0 20px #fff, 0 0 40px #06b6d4, 0 0 80px #a855f7, 0 0 120px #f59e0b;
            filter: drop-shadow(0 0 20px rgba(255,255,255,0.5));
            animation: neon-glow-billion 4s ease-in-out infinite alternate;
          }
          @keyframes neon-glow-billion {
            0% { text-shadow: 0 0 10px #fff, 0 0 20px #06b6d4, 0 0 40px #06b6d4, 0 0 80px #06b6d4; transform: scale(1); }
            33% { text-shadow: 0 0 10px #fff, 0 0 20px #a855f7, 0 0 40px #a855f7, 0 0 80px #a855f7; transform: scale(1.02) rotate(1deg); }
            66% { text-shadow: 0 0 10px #fff, 0 0 20px #f59e0b, 0 0 40px #f59e0b, 0 0 80px #f59e0b; transform: scale(1.01) rotate(-1deg); }
            100% { text-shadow: 0 0 10px #fff, 0 0 20px #06b6d4, 0 0 40px #06b6d4, 0 0 80px #06b6d4; transform: scale(1); }
          }
          .animate-gradient-xy { animation: gradient-xy 5s ease infinite; background-size: 200% 200%; }
          @keyframes gradient-xy { 0%, 100% { background-position: 0% 50%; } 50% { background-position: 100% 50%; } }
          @keyframes neon-color-change {
            0%, 100% { color: #a855f7; filter: drop-shadow(0 0 20px #a855f7) drop-shadow(0 0 40px #a855f7); }
            25% { color: #d946ef; filter: drop-shadow(0 0 20px #d946ef) drop-shadow(0 0 40px #d946ef); }
            50% { color: #7e22ce; filter: drop-shadow(0 0 20px #7e22ce) drop-shadow(0 0 40px #7e22ce); }
            75% { color: #c026d3; filter: drop-shadow(0 0 20px #c026d3) drop-shadow(0 0 40px #c026d3); }
          }
          .animate-neon-color { animation: neon-color-change 8s infinite; }
          @keyframes neon-bg-change {
            0%, 100% { background-color: #a855f7; box-shadow: 0 0 50px #a855f7, 0 0 100px #a855f7; }
            25% { background-color: #d946ef; box-shadow: 0 0 50px #d946ef, 0 0 100px #d946ef; }
            50% { background-color: #7e22ce; box-shadow: 0 0 50px #7e22ce, 0 0 100px #7e22ce; }
            75% { background-color: #c026d3; box-shadow: 0 0 50px #c026d3, 0 0 100px #c026d3; }
          }
          .animate-neon-bg { animation: neon-bg-change 8s infinite; }
          @keyframes neon-text-change {
            0%, 100% { color: #a855f7; text-shadow: 0 0 10px #a855f7, 0 0 20px #a855f7, 0 0 40px #a855f7; }
            25% { color: #d946ef; text-shadow: 0 0 10px #d946ef, 0 0 20px #d946ef, 0 0 40px #d946ef; }
            50% { color: #7e22ce; text-shadow: 0 0 10px #7e22ce, 0 0 20px #7e22ce, 0 0 40px #7e22ce; }
            75% { color: #c026d3; text-shadow: 0 0 10px #c026d3, 0 0 20px #c026d3, 0 0 40px #c026d3; }
          }
          .animate-neon-text-change { animation: neon-text-change 8s infinite; }
        `}</style>
      </div>
    </ErrorBoundary>
  );
};
