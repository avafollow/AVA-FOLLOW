import React, { useState, useRef, useEffect } from 'react';
import { 
  Sparkles, 
  Crown, 
  CheckCircle, 
  Clock, 
  ArrowRight, 
  Gift, 
  ArrowLeft,
  FileText,
  Image as ImageIcon,
  Globe,
  Zap,
  Check,
  ShieldCheck,
  HelpCircle,
  ChevronDown,
  Layers,
  Infinity,
  Play,
  Volume2,
  VolumeX,
  Star,
  DollarSign,
  Coins,
  Code,
  CheckCircle2,
  Rocket,
  Film,
  BookOpen
} from 'lucide-react';
import { useTikTokApp } from '../../context/TikTokAppContext';
import { TutorialVideo } from '../common/TutorialVideo';
import { Futuristic3DStyles, HorizontalElectricCircuitRail, NeonCircuitConnector } from '../common/NeonCircuitEffects';
import type { MultiversePricingPlan } from '../../data/multiversePricingPlans';

export const AppDaVuTruScreen: React.FC<{ darkMode?: boolean; onNavigate?: (screen: any) => void }> = ({ onNavigate }) => {
  const {
    multiversePricingPlans: pricingPlans,
    openSepayModal,
    user,
    showToast
  } = useTikTokApp();
  const navigateToScreen = (scr: any) => { if (onNavigate) onNavigate(scr); };

  const [countdownTo22h, setCountdownTo22h] = useState({ hours: 2, minutes: 45, seconds: 18 });

  useEffect(() => {
    const updateCountdown = () => {
      const now = new Date();
      const target = new Date(now);
      target.setHours(22, 0, 0, 0);
      if (now >= target) {
        target.setDate(target.getDate() + 1);
      }
      const diff = Math.max(0, Math.floor((target.getTime() - now.getTime()) / 1000));
      setCountdownTo22h({
        hours: Math.floor(diff / 3600),
        minutes: Math.floor((diff % 3600) / 60),
        seconds: diff % 60
      });
    };
    updateCountdown();
    const t = setInterval(updateCountdown, 1000);
    return () => clearInterval(t);
  }, []);

  const handleCheckout = (plan: MultiversePricingPlan) => {
    if (!plan || plan.price <= 0) {
      openAITool('APP_WEB');
      return;
    }
    const orderCode = `AVAMV${Math.floor(100000 + Math.random() * 900000)}`;
    openSepayModal({
      id: orderCode,
      title: `App Đa Vũ Trụ — ${plan.title}`,
      category: 'software_app',
      amountVnd: plan.price,
      xuEquivalent: plan.price,
      badge: plan.badge || 'APP ĐA VŨ TRỤ',
      metadata: {
        multiversePlanId: plan.id
      }
    });
  };

  const openAITool = (toolType: 'APP_CONTENT' | 'APP_IMAGE' | 'APP_WEB') => {
    const isUnlocked =
      Boolean(user?.isAdmin) ||
      user?.multiverseVipTier === 'super_vip' ||
      (user?.multiverseVipTier === 'pro' && toolType !== 'APP_WEB') ||
      Boolean(user?.multiverseUnlockedTools?.includes(toolType));

    const toolLabel =
      toolType === 'APP_CONTENT'
        ? 'App Content 1 Chạm'
        : toolType === 'APP_IMAGE'
        ? 'App Ảnh & AI Art 1 Chạm'
        : 'Tạo Trang Web 1 Chạm';

    if (isUnlocked) {
      showToast(`🚀 Đang mở ${toolLabel} (Quyền ${user?.isAdmin ? 'Admin' : user?.multiverseVipTier?.toUpperCase()})!`);
      const mappedTab = toolType === 'APP_CONTENT' ? 'content' : toolType === 'APP_IMAGE' ? 'image' : 'website';
      window.open(`https://thienvuaapp.vercel.app/?tool=${mappedTab}`, '_blank', 'noopener,noreferrer');
      return;
    }

    showToast(`⚡ Bạn đang ở Gói Miễn Phí — Hãy chọn Gói Pro / Siêu VIP Pro bên dưới hoặc liên hệ Admin để mở khóa ${toolLabel}!`);
    const pricingEl = document.getElementById('pricing');
    if (pricingEl) {
      pricingEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // Video State for Demo Video Player
  const [isHeroVideoMuted, setIsHeroVideoMuted] = useState(true);
  const [isPlaying, setIsPlaying] = useState(true);
  const [heroVideoError, setHeroVideoError] = useState(false);
  const heroVideoRef = useRef<HTMLVideoElement>(null);

  // Tự động phát video ngay lập tức khi mở tab trên điện thoại và máy tính
  useEffect(() => {
    if (heroVideoRef.current) {
      heroVideoRef.current.defaultMuted = true;
      heroVideoRef.current.muted = true;
      const playPromise = heroVideoRef.current.play();
      if (playPromise !== undefined) {
        playPromise.then(() => {
          setIsPlaying(true);
        }).catch(() => {
          const onFirstInteraction = () => {
            if (heroVideoRef.current) {
              heroVideoRef.current.play().then(() => setIsPlaying(true)).catch(() => {});
            }
            window.removeEventListener('touchstart', onFirstInteraction);
            window.removeEventListener('click', onFirstInteraction);
          };
          window.addEventListener('touchstart', onFirstInteraction, { once: true, passive: true });
          window.addEventListener('click', onFirstInteraction, { once: true, passive: true });
        });
      }
    }
  }, []);

  // FAQ Accordion State
  const [expandedFaq, setExpandedFaq] = useState<number | null>(null);

  // State cho Quả Địa Cầu Thiên Hà Đa Vũ Trụ 3D (Ảnh số 4 – Phong cách Quả Địa Cầu Đa Trục Đẳng Cấp)
  const [multiverseGlobeAngle, setMultiverseGlobeAngle] = useState<number>(0);
  const [activeMultiverseIdx, setActiveMultiverseIdx] = useState<number | null>(null);
  const multiverseSelectTimeRef = useRef<number>(0);

  const MULTIVERSE_GLOBE_ITEMS = [
    {
      tag: 'APP WEB 1 CHẠM',
      title: 'Landing Page Chốt Sale Bất Động Sản 3D',
      desc: 'Khởi tạo trang web dự án BĐS sang trọng kèm form đăng ký nhận bảng giá tự động trong 5 giây.',
      img: 'https://images.unsplash.com/photo-1560518883-ce09059eeffa?auto=format&fit=crop&w=600&q=80',
      toolType: 'APP_WEB' as const,
      color: '#00C8FF',
      latTilt: -18
    },
    {
      tag: 'APP IMAGE 8K',
      title: 'Studio Ghép Mẫu Thời Trang Luxury AI',
      desc: 'Tạo bộ ảnh Lookbook thời trang cao cấp chuẩn 8K không cần thuê mẫu hay studio chụp ảnh.',
      img: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=600&q=80',
      toolType: 'APP_IMAGE' as const,
      color: '#FFC857',
      latTilt: 18
    },
    {
      tag: 'APP CONTENT SEO',
      title: 'Hệ Thống Viết 100 Bài Quảng Cáo Tự Động',
      desc: 'Tự động lên kịch bản video TikTok, bài đăng Facebook chốt đơn và bài SEO Google lên Top.',
      img: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=600&q=80',
      toolType: 'APP_CONTENT' as const,
      color: '#A855F7',
      latTilt: -18
    },
    {
      tag: 'APP WEB SAAS',
      title: 'Phần Mềm Quản Lý Đơn Hàng & CRM 1 Chạm',
      desc: 'Tự động tạo phần mềm quản lý khách hàng, doanh thu và tích hợp mã QR thanh toán tức thì.',
      img: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=600&q=80',
      toolType: 'APP_WEB' as const,
      color: '#10B981',
      latTilt: 18
    },
    {
      tag: 'APP IMAGE 8K',
      title: 'Thiết Kế Poster Mỹ Phẩm & Spa Chuẩn Quốc Tế',
      desc: 'Biến ảnh chụp điện thoại thành poster quảng cáo mỹ phẩm, nước hoa, spa lung linh chuẩn 8K.',
      img: 'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&w=600&q=80',
      toolType: 'APP_IMAGE' as const,
      color: '#F43F5E',
      latTilt: -18
    },
    {
      tag: 'APP CONTENT VIP',
      title: 'Tạo Ebook Đào Tạo & Khóa Học Online 1 Chạm',
      desc: 'Biến kiến thức chuyên môn thành bộ Ebook và giáo trình khóa học chuyên nghiệp chỉ trong 30 giây.',
      img: 'https://images.unsplash.com/photo-1620712943543-bcc4688e7485?auto=format&fit=crop&w=600&q=80',
      toolType: 'APP_CONTENT' as const,
      color: '#38BDF8',
      latTilt: 18
    }
  ];

  useEffect(() => {
    let raf: number;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      if (activeMultiverseIdx === null) {
        setMultiverseGlobeAngle((prev) => (prev + dt * 9.5) % 360);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [activeMultiverseIdx]);

  useEffect(() => {
    if (activeMultiverseIdx === null) return;
    const onScrollResume = () => {
      if (performance.now() - multiverseSelectTimeRef.current > 450) {
        setActiveMultiverseIdx(null);
      }
    };
    window.addEventListener('scroll', onScrollResume, { passive: true });
    return () => window.removeEventListener('scroll', onScrollResume);
  }, [activeMultiverseIdx]);

  const togglePlayPause = () => {
    if (heroVideoRef.current) {
      if (heroVideoRef.current.paused) {
        heroVideoRef.current.muted = false;
        setIsHeroVideoMuted(false);
        heroVideoRef.current.play().catch(() => {});
      } else {
        heroVideoRef.current.pause();
      }
    }
  };

  const toggleMute = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (heroVideoRef.current) {
      const nextMuted = !isHeroVideoMuted;
      heroVideoRef.current.muted = nextMuted;
      setIsHeroVideoMuted(nextMuted);
    }
  };

  const scrollToPricing = () => {
    const el = document.getElementById('pricing-section');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  // Chỉ phát khi người dùng lướt tới video, lướt qua sẽ tự động dừng (không tự mở lung tung)
  useEffect(() => {
    const videoEl = heroVideoRef.current;
    if (!videoEl) return;

    videoEl.defaultMuted = true;
    videoEl.muted = isHeroVideoMuted;

    let observer: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            const vid = heroVideoRef.current;
            if (!vid) return;
            if (entry.isIntersecting) {
              if (vid.paused) {
                vid.play().then(() => setIsPlaying(true)).catch(() => {});
              }
            } else {
              if (!vid.paused) {
                vid.pause();
                setIsPlaying(false);
              }
            }
          });
        },
        { threshold: 0.35 }
      );
      observer.observe(videoEl);
    }

    return () => {
      if (observer && videoEl) {
        observer.unobserve(videoEl);
        observer.disconnect();
      }
    };
  }, [isHeroVideoMuted]);

  const faqs = [
    {
      q: 'Tôi không biết lập trình (code) có sử dụng được Siêu App Đa Vũ Trụ không?',
      a: 'Hoàn toàn 100% được! Toàn bộ hệ thống được thiết kế theo chuẩn "1 Chạm". Bạn chỉ cần chọn mẫu, nhập ý tưởng bằng tiếng Việt thông thường, AI của Thiện Vua App sẽ tự động làm hết mọi việc từ viết code, thiết kế giao diện cho đến xuất bản.'
    },
    {
      q: 'Tôi mua gói một lần là được sở hữu trọn đời đúng không?',
      a: 'Chính xác! Tất cả các gói bản quyền tại Thiện Vua App chỉ thanh toán 1 lần duy nhất, bạn được quyền sử dụng vĩnh viễn trọn đời, không phải đóng thêm bất kỳ khoản phí duy trì hàng tháng hay hàng năm nào.'
    },
    {
      q: 'Tôi có thể dùng Siêu App để tạo sản phẩm bán cho khách hàng kiếm tiền không?',
      a: 'Bạn có toàn quyền thương mại 100%! Bạn có thể tự do tạo ra hàng nghìn App, Website, bài viết, ảnh 4K cho chính mình hoặc bán lại cho khách hàng thu phí từ 990.000đ đến vài chục triệu mỗi sản phẩm.'
    },
    {
      q: 'Sau khi thanh toán tôi sẽ nhận được sản phẩm như thế nào?',
      a: 'Hệ thống tích hợp cổng thanh toán VietQR tự động 24/7. Ngay khi chuyển khoản thành công, tài khoản của bạn sẽ được kích hoạt quyền VIP tức thì trong vòng 3 giây và bạn có thể bắt đầu sử dụng ngay lập tức.'
    },
    {
      q: 'Trong quá trình sử dụng nếu gặp khó khăn tôi có được hỗ trợ không?',
      a: 'Bạn sẽ được hỗ trợ kỹ thuật trọn đời từ đội ngũ của Thiện Vua App. Đặc biệt với các gói Pro & VIP, bạn còn được tham gia nhóm kín và được Founder Nguyễn Quốc Thiện trực tiếp giải đáp, tặng phiên Zoom 1-kèm-1 trị giá $1.000.'
    }
  ];

  return (
    <div className="min-h-screen bg-[#070B18] text-slate-100 font-sans selection:bg-amber-500 selection:text-slate-950 pb-24 text-left relative overflow-hidden">
      <Futuristic3DStyles />
      <div className="bg-aurora-3d pointer-events-none" />
      <div className="fixed inset-x-0 bottom-0 h-[50vh] cyber-grid-3d pointer-events-none z-0 opacity-30" />
      
      {/* ========================================================================= */}
      {/* SIÊU NÚT MEGA NEON 3D: TẠO APP 1 CHẠM (NẰM NGAY TRÊN ĐẦU, DÀI & TO, SIÊU CAO CẤP) */}
      {/* ========================================================================= */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-2 relative z-20">
        <button
          onClick={() => openAITool('APP_WEB')}
          className="w-full relative group p-[3px] rounded-3xl transition-all duration-300 transform hover:scale-[1.015] active:scale-[0.985] cursor-pointer overflow-hidden shadow-[0_0_50px_rgba(255,0,122,0.8),0_0_90px_rgba(0,200,255,0.6)]"
        >
          {/* Lớp nền Neon chớp nháy đa sắc cực mạnh */}
          <div className="absolute -inset-2 bg-gradient-to-r from-[#FF007A] via-[#FFD700] via-[#00F0FF] via-[#FF007A] to-[#8B5CF6] rounded-[2rem] blur-lg opacity-90 group-hover:opacity-100 transition duration-500 animate-pulse" />
          
          {/* Thân nút bấm 3D siêu dài và to */}
          <div className="relative py-4 sm:py-5 px-6 sm:px-10 rounded-[1.4rem] bg-gradient-to-r from-[#1a0526]/95 via-[#0b102b]/95 to-[#061e38]/95 border-2 border-yellow-300/80 flex flex-col md:flex-row items-center justify-between gap-4 text-white">
            
            {/* Cột trái: Đèn chớp cảnh báo + Lời kêu gọi */}
            <div className="flex items-center gap-3.5 text-left">
              <span className="relative flex h-6 w-6 shrink-0">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-yellow-400 opacity-90"></span>
                <span className="relative inline-flex rounded-full h-6 w-6 bg-yellow-500 items-center justify-center text-xs text-black font-black shadow-[0_0_15px_gold]">⚡</span>
              </span>
              <div>
                <div className="text-[11px] sm:text-xs font-black uppercase tracking-widest text-yellow-300 flex items-center gap-1.5 drop-shadow">
                  <Sparkles className="w-4 h-4 text-yellow-300 animate-spin" style={{ animationDuration: '3s' }} />
                  <span>CÔNG NGHỆ BẬC THẦY 2026 • BẤM VÀO ĐÂY TRẢI NGHIỆM NGAY</span>
                </div>
                <div className="text-xs sm:text-sm text-slate-200 font-semibold mt-0.5">
                  Tự Động Hóa 100% Tạo Ứng Dụng, Website, Kịch Bản & Video 4K Chỉ Trong 30 Giây
                </div>
              </div>
            </div>

            {/* Cột giữa: Chữ TẠO APP 1 CHẠM To Khổng Lồ, 3D Neon */}
            <div className="flex items-center gap-3 bg-gradient-to-r from-[#FF007A]/40 via-purple-900/60 to-[#00C8FF]/40 px-6 sm:px-8 py-2.5 sm:py-3 rounded-2xl border-2 border-yellow-300/80 shadow-[0_0_30px_rgba(255,215,0,0.5),inset_0_0_20px_rgba(255,0,122,0.4)] group-hover:border-white transition-all">
              <Sparkles className="w-6 h-6 sm:w-8 sm:h-8 text-yellow-300 fill-yellow-300 animate-bounce" />
              <span className="text-xl sm:text-3xl lg:text-4xl font-black uppercase tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-yellow-300 via-white to-cyan-300 drop-shadow-[0_2px_18px_rgba(255,255,255,0.9)] font-display">
                TẠO APP 1 CHẠM
              </span>
              <Rocket className="w-6 h-6 sm:w-7 sm:h-7 text-cyan-300 animate-pulse" />
            </div>

            {/* Cột phải: Nút Kêu Gọi Bấm Vào Em Đi Nổi Bật Chớp Nháy */}
            <div className="flex items-center gap-2 bg-gradient-to-r from-yellow-400 via-amber-400 to-orange-500 text-slate-950 px-5 py-2.5 rounded-xl font-black text-xs sm:text-sm uppercase tracking-wider shadow-[0_0_25px_rgba(255,200,87,0.7)] shrink-0 group-hover:scale-105 group-hover:brightness-110 active:scale-95 transition-all">
              <span>BẤM VÀO ĐÂY NGAY</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1.5 transition-transform stroke-[3]" />
            </div>
          </div>
        </button>
      </div>

      {/* ======================================================== */}
      {/* TOP NAVIGATION ROW (THANH ĐIỀU HƯỚNG BÊN DƯỚI NÚT MEGA)  */}
      {/* ======================================================== */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-2 pb-2 flex flex-wrap items-center justify-between gap-3 relative z-10">
        <button
          onClick={() => {
            navigateToScreen('home');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="inline-flex items-center space-x-2 text-xs font-black text-indigo-300 hover:text-white bg-indigo-950/70 hover:bg-indigo-900 border border-indigo-700/60 px-4 py-2 rounded-xl transition-all cursor-pointer shadow-md group"
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
          <span>Về Trang Chủ Giới Thiệu</span>
        </button>

        <div className="inline-flex items-center space-x-2 text-xs font-black text-amber-300 bg-amber-500/10 border border-amber-500/40 px-3.5 py-1.5 rounded-xl shadow-inner">
          <Infinity className="w-4 h-4 text-amber-400 animate-spin" style={{ animationDuration: '6s' }} />
          <span>HỆ THỐNG SIÊU APP ĐA VŨ TRỤ 1 CHẠM • ALL IN ONE</span>
        </div>
      </div>


      {/* ======================================================== */}
      {/* HERO SECTION: INTRO + DEMO VIDEO (TẠO 1000 APP & WEB 1 CHẠM) */}
      {/* ======================================================== */}
      <section className="relative pt-6 pb-14 px-4 sm:px-6 lg:px-8 overflow-hidden">
        {/* Glow Effects Background */}
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[850px] h-[450px] bg-gradient-to-r from-purple-600/25 via-amber-500/20 to-fuchsia-600/25 blur-[180px] pointer-events-none rounded-full" />

        <div className="max-w-7xl mx-auto relative z-10">
          
          {/* Header Title Badge */}
          <div className="text-center max-w-4xl mx-auto mb-10 space-y-3">
            <div className="inline-flex items-center space-x-2 bg-gradient-to-r from-purple-500/20 via-fuchsia-500/20 to-amber-500/20 border border-fuchsia-400/50 px-4 py-1.5 rounded-full text-xs font-black text-fuchsia-300 shadow-md">
              <Sparkles className="w-4 h-4 text-amber-300 animate-spin" style={{ animationDuration: '4s' }} />
              <span className="uppercase tracking-wider">CÔNG NGHỆ ĐỘT PHÁ 2026 • TỰ ĐỘNG HÓA VÔ HẠN</span>
            </div>

            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black text-white tracking-tight leading-tight">
              SIÊU APP ĐA VŨ TRỤ <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-fuchsia-400 via-pink-400 to-amber-300 drop-shadow-[0_0_25px_rgba(217,70,239,0.5)]">
                CHỈ VỚI 1 CHẠM DUY NHẤT!
              </span>
            </h1>

            <p className="text-xs sm:text-base text-slate-300 max-w-3xl mx-auto leading-relaxed">
              Lập trình vua app – Nền tảng AI thế hệ mới giúp bạn tạo bất kỳ ứng dụng, website hoặc hình ảnh 4K chỉ trong vài giây mà không cần bất kỳ kiến thức công nghệ nào.
            </p>
          </div>

          {/* 2-Column Balanced Split: Left = Key Specs & CTA, Right = Interactive Video */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            
            {/* LEFT COLUMN: Features & Quick CTAs */}
            <div className="lg:col-span-5 text-left space-y-5">
              
              <div className="p-5 rounded-2xl bg-[#120d2f]/90 border border-indigo-700/50 shadow-xl space-y-4">
                <div className="flex items-center space-x-2 text-amber-400 font-black text-sm uppercase tracking-wider">
                  <Crown className="w-4 h-4" />
                  <span>SỨC MẠNH VƯỢT TRỘI 1 CHẠM</span>
                </div>

                <div className="space-y-3">
                  <div className="flex items-start space-x-3">
                    <div className="w-7 h-7 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0 mt-0.5 border border-amber-500/30">
                      <Zap className="w-4 h-4" />
                    </div>
                    <div>
                      <strong className="text-white text-xs sm:text-sm block">1 Chạm Tạo Mọi Thứ</strong>
                      <span className="text-[11px] sm:text-xs text-indigo-200">Giao diện thông minh, bấm 1 nút là AI tự động tạo app, web, ảnh & bài viết.</span>
                    </div>
                  </div>

                  <div className="flex items-start space-x-3">
                    <div className="w-7 h-7 rounded-lg bg-purple-500/20 text-purple-400 flex items-center justify-center shrink-0 mt-0.5 border border-purple-500/30">
                      <Code className="w-4 h-4" />
                    </div>
                    <div>
                      <strong className="text-white text-xs sm:text-sm block">100% Không Cần Biết Code</strong>
                      <span className="text-[11px] sm:text-xs text-indigo-200">Không cần IT, không cần lập trình, AI tự động viết mã và thiết kế UI/UX chuẩn Apple.</span>
                    </div>
                  </div>

                  <div className="flex items-start space-x-3">
                    <div className="w-7 h-7 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 mt-0.5 border border-emerald-500/30">
                      <Globe className="w-4 h-4" />
                    </div>
                    <div>
                      <strong className="text-white text-xs sm:text-sm block">Xuất Bản & Bán Ngay Tức Thì</strong>
                      <span className="text-[11px] sm:text-xs text-indigo-200">Sẵn sàng thương mại hóa, có tên miền riêng và tích hợp VietQR thu tiền ngay.</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  onClick={scrollToPricing}
                  className="flex-1 py-3.5 px-6 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 text-slate-950 font-black text-xs sm:text-sm uppercase tracking-wider shadow-[0_0_25px_rgba(245,158,11,0.5)] transition-all transform hover:scale-105 active:scale-95 cursor-pointer text-center flex items-center justify-center space-x-2"
                >
                  <span>Xem Bảng Giá & Ưu Đãi ↓</span>
                </button>

                <button
                  onClick={() => openAITool('APP_WEB')}
                  className="flex-1 py-4 px-6 rounded-xl bg-gradient-to-r from-[#FF007A] via-[#EF4444] to-[#00C8FF] text-white font-black text-sm sm:text-base tracking-wider shadow-[0_0_30px_rgba(255,0,122,0.6)] hover:scale-105 active:scale-95 transition-all cursor-pointer text-center flex items-center justify-center space-x-2 border border-white/30"
                >
                  <Sparkles className="w-5 h-5 text-yellow-300" />
                  <span>Tạo App 1 Chạm</span>
                </button>
              </div>

            </div>

            {/* RIGHT COLUMN: INTERACTIVE PROMOTIONAL DEMO VIDEO PLAYER */}
            <div className="lg:col-span-7">
              <div className="relative group w-full max-w-2xl mx-auto lg:max-w-none">
                
                {/* Outer Neon Glow Layer */}
                <div className="absolute -inset-1.5 bg-gradient-to-r from-cyan-400 via-fuchsia-500 to-amber-400 rounded-[2.5rem] blur-lg opacity-85 group-hover:opacity-100 transition duration-500 animate-pulse"></div>

                {/* Video Player Container */}
                <div className="relative rounded-[2rem] overflow-hidden border-2 border-cyan-400/50 shadow-[0_0_40px_rgba(34,211,238,0.35)] bg-slate-950 aspect-video flex items-center justify-center">
                  {!heroVideoError ? (
                    <>
                      {/* Ambient Blurred Backdrop */}
                      <img 
                        src="/images/poster_tao_app_30s.png" 
                        alt="" 
                        className="absolute inset-0 w-full h-full object-cover blur-xl opacity-40 scale-110 pointer-events-none"
                      />

                      <video
                        ref={heroVideoRef}
                        src="/videos/video_tao_app_30s.mp4"
                        loop
                        muted={isHeroVideoMuted}
                        playsInline
                        preload="metadata"
                        poster="/images/poster_tao_app_30s.png"
                        onClick={togglePlayPause}
                        onPlay={() => setIsPlaying(true)}
                        onPause={() => setIsPlaying(false)}
                        className="relative z-10 w-full h-full object-contain rounded-[2rem] cursor-pointer contrast-[1.04] brightness-[1.02] saturate-[1.05]"
                      />

                      {/* Sound Toggle Button (Bottom-Right) */}
                      <button
                        onClick={toggleMute}
                        className="absolute bottom-4 right-4 z-30 p-2.5 rounded-full bg-slate-950/80 hover:bg-slate-900 border border-cyan-400/60 text-cyan-300 shadow-lg backdrop-blur-md transition-all cursor-pointer hover:scale-110"
                        title={isHeroVideoMuted ? 'Bật âm thanh' : 'Tắt âm thanh'}
                      >
                        {isHeroVideoMuted ? <VolumeX className="w-5 h-5 text-rose-400" /> : <Volume2 className="w-5 h-5 text-emerald-400" />}
                      </button>

                      {/* Play/Pause Button Overlay in the Center - chỉ hiển thị khi người dùng chủ động bấm tạm dừng */}
                      {!isPlaying && (
                        <div 
                          onClick={togglePlayPause}
                          className="absolute inset-0 z-20 flex items-center justify-center cursor-pointer rounded-[2rem] overflow-hidden"
                        >
                          <img 
                            src="/images/poster_tao_app_30s.png" 
                            alt="Thumbnail" 
                            className="absolute inset-0 w-full h-full object-contain z-0"
                          />
                          <div className="absolute inset-0 bg-black/30 backdrop-blur-[2px] z-10"></div>
                          <div className="relative z-20 bg-black/60 p-4 sm:p-6 rounded-full backdrop-blur-md border border-amber-400/60 shadow-[0_0_40px_rgba(245,158,11,0.6)] transition-all duration-300 transform scale-100 animate-pulse">
                            <Play className="w-12 h-12 sm:w-16 sm:h-16 text-amber-300 translate-x-1 fill-amber-300" />
                          </div>
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="absolute inset-0 w-full h-full overflow-hidden rounded-[2rem]">
                      <video
                        src="/videos/video_tao_app_30s.mp4"
                        autoPlay
                        loop
                        muted={isHeroVideoMuted}
                        playsInline
                        preload="auto"
                        poster="/images/poster_tao_app_30s.png"
                        className="w-full h-full object-contain"
                      />
                    </div>
                  )}
                </div>

                <div className="text-center mt-3">
                  <span className="text-[11px] font-bold text-cyan-300 bg-cyan-950/80 px-3 py-1 rounded-full border border-cyan-500/40 shadow-sm inline-block">
                    Video Trực Tiếp: Hệ Thống Tự Động Tạo App 1 Chạm Trong 30 Giây
                  </span>
                </div>
              </div>
            </div>

          </div>

        </div>
      </section>

      {/* ======================================================== */}
      {/* VIDEO HƯỚNG DẪN SỬ DỤNG HỆ THỐNG A-Z (DI CHUYỂN TỪ TRANG CHỦ) */}
      {/* ======================================================== */}
      <div className="my-8">
        <TutorialVideo 
          onScrollToPricing={scrollToPricing} 
          onOpenApp={() => openAITool('APP_WEB')} 
        />
      </div>

      {/* ======================================================== */}
      {/* 3 CÔNG CỤ AI ĐA VŨ TRỤ (NỘI DUNG - HÌNH ẢNH - WEB) */}
      {/* ======================================================== */}
      <section className="py-14 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto relative z-10">
        <div className="text-center mb-8 space-y-3">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-gradient-to-r from-[#00C8FF]/20 via-[#8B5CFF]/25 to-[#FFC857]/20 border border-[#00C8FF]/50 text-[#FFC857] text-xs font-black uppercase tracking-widest shadow-[0_0_25px_rgba(0,200,255,0.25)]">
            <Sparkles className="w-4 h-4 text-[#00C8FF] animate-spin" style={{ animationDuration: '6s' }} />
            <span>3 CÔNG CỤ AI ĐA VŨ TRỤ – VÔ HẠN KHẢ NĂNG</span>
          </div>
          <h2 className="text-2xl sm:text-4xl lg:text-5xl font-black text-white font-display">
            Trải Nghiệm Khả Năng{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#00C8FF] via-[#FFC857] to-[#8B5CFF]">
              Sáng Tạo 3D Thần Tốc
            </span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 max-w-2xl mx-auto">
            Hệ thống 3 lõi AI Đa Vũ Trụ kết nối đồng bộ qua mạng lưới vi mạch điện tử 3D — Bấm vào bất kỳ công cụ nào để khởi tạo ngay lập tức:
          </p>
        </div>

        <HorizontalElectricCircuitRail color="cyan" />

        <div className="relative pt-6">
          {/* Vòng dây điện chạy cuộn tròn 3D phía sau 3 Công Cụ Đa Vũ Trụ */}
          <svg
            className="hidden lg:block absolute inset-0 w-full h-full pointer-events-none z-0"
            viewBox="0 0 1200 500"
            preserveAspectRatio="xMidYMid slice"
          >
            <ellipse
              cx="600"
              cy="250"
              rx="540"
              ry="180"
              fill="none"
              stroke="#00C8FF"
              strokeWidth="2"
              strokeDasharray="35 120"
              opacity="0.45"
            >
              <animate
                attributeName="stroke-dashoffset"
                from="0"
                to="-620"
                dur="4s"
                repeatCount="indefinite"
              />
            </ellipse>
            <ellipse
              cx="600"
              cy="250"
              rx="460"
              ry="140"
              fill="none"
              stroke="#FFC857"
              strokeWidth="2.5"
              strokeDasharray="45 160"
              opacity="0.5"
            >
              <animate
                attributeName="stroke-dashoffset"
                from="0"
                to="680"
                dur="3.5s"
                repeatCount="indefinite"
              />
            </ellipse>
          </svg>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8 relative z-10">
            {/* Card 1: App Content */}
            <div
              onClick={() => openAITool('APP_CONTENT')}
              style={{ animationDelay: '0s' }}
              className="oppo-card-3d oppo-beam-overlay animate-wave-horizontal-3d bg-gradient-to-b from-[#141031]/95 via-[#0F1734]/95 to-[#070B18] rounded-3xl p-6 sm:p-7 border-2 border-purple-500/50 hover:border-purple-400 shadow-[0_20px_50px_rgba(0,0,0,0.85),0_0_35px_rgba(168,85,247,0.28)] transition-all flex flex-col justify-between group cursor-pointer relative overflow-hidden"
            >
              <div>
                {/* Hình minh họa App Content 1 Chạm - Hiển thị 100% full ảnh, không bị cắt sáng hay che mờ */}
                <div className="relative w-full aspect-square rounded-2xl overflow-hidden mb-5 border-2 border-purple-500/50 bg-[#0A0D1E] shadow-[0_10px_30px_rgba(168,85,247,0.3)]">
                  <img
                    src="/images/da-vu-tru/app-content-1-cham.png"
                    alt="App Content 1 Chạm"
                    className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-500"
                    loading="lazy"
                    decoding="async"
                  />
                </div>

                <h3 className="text-xl sm:text-2xl font-black text-white mb-2.5 group-hover:text-purple-300 transition-colors">
                  APP CONTENT 1 CHẠM
                </h3>
                <p className="text-xs sm:text-sm text-indigo-100/90 leading-relaxed mb-5">
                  Tạo bất kỳ ứng dụng nội dung nào: tin tức, blog, kịch bản video viral, bài chốt sale, ebook chuyên sâu, khóa học online... Chuẩn SEO Google tự động 100%.
                </p>

                <div className="space-y-2 mb-5">
                  <div className="flex items-center gap-2 text-xs text-slate-200 font-semibold">
                    <CheckCircle2 className="w-4 h-4 text-purple-400 shrink-0" />
                    <span>Tự động viết bài bán hàng & kịch bản chốt đơn</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-200 font-semibold">
                    <CheckCircle2 className="w-4 h-4 text-purple-400 shrink-0" />
                    <span>Xuất bản Ebook & Blog chuẩn SEO chỉ 1 chạm</span>
                  </div>
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between text-xs text-indigo-300 border-t border-indigo-900/60 pt-4 mb-4">
                  <span className="font-bold">1000+ Mẫu có sẵn</span>
                  <span className="text-purple-300 font-black px-2.5 py-0.5 rounded-md bg-purple-500/20 border border-purple-400/40">
                    Auto SEO 3D
                  </span>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    openAITool('APP_CONTENT');
                  }}
                  className="w-full py-3.5 bg-gradient-to-r from-purple-600 via-fuchsia-600 to-indigo-600 hover:brightness-110 text-white font-black text-xs uppercase tracking-wider rounded-xl shadow-[0_10px_25px_rgba(168,85,247,0.45)] transition-all cursor-pointer flex items-center justify-center gap-2"
                >
                  <span>Tạo 1000 App Nội Dung</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Card 2: App Image */}
            <div
              onClick={() => openAITool('APP_IMAGE')}
              style={{ animationDelay: '0.6s' }}
              className="oppo-card-3d oppo-beam-overlay animate-wave-horizontal-3d bg-gradient-to-b from-[#141031]/95 via-[#0F1734]/95 to-[#070B18] rounded-3xl p-6 sm:p-7 border-2 border-amber-500/50 hover:border-amber-400 shadow-[0_20px_50px_rgba(0,0,0,0.85),0_0_35px_rgba(245,158,11,0.28)] transition-all flex flex-col justify-between group cursor-pointer relative overflow-hidden"
            >
              <div>
                {/* Hình minh họa App Hình Ảnh 1 Chạm - Hiển thị 100% full ảnh, không bị cắt sáng hay che mờ */}
                <div className="relative w-full aspect-square rounded-2xl overflow-hidden mb-5 border-2 border-amber-500/50 bg-[#0A0D1E] shadow-[0_10px_30px_rgba(245,158,11,0.3)]">
                  <img
                    src="/images/da-vu-tru/app-anh-1-cham.png"
                    alt="App Hình Ảnh 1 Chạm"
                    className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-500"
                    loading="lazy"
                    decoding="async"
                  />
                </div>

                <h3 className="text-xl sm:text-2xl font-black text-white mb-2.5 group-hover:text-amber-300 transition-colors">
                  APP HÌNH ẢNH 1 CHẠM
                </h3>
                <p className="text-xs sm:text-sm text-indigo-100/90 leading-relaxed mb-5">
                  Tạo app ảnh chuyên nghiệp: ảnh chân dung nghệ thuật, poster quảng cáo, ảnh sản phẩm thương mại điện tử, tranh vẽ 3D, banner viral 8K Ultra HD.
                </p>

                <div className="space-y-2 mb-5">
                  <div className="flex items-center gap-2 text-xs text-slate-200 font-semibold">
                    <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>Thiết kế ảnh mẫu sản phẩm & Lookbook 8K tức thì</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-200 font-semibold">
                    <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>Đồng nhất khuôn mặt nhân vật & bối cảnh 3D</span>
                  </div>
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between text-xs text-indigo-300 border-t border-indigo-900/60 pt-4 mb-4">
                  <span className="font-bold">500+ Mẫu có sẵn</span>
                  <span className="text-amber-300 font-black px-2.5 py-0.5 rounded-md bg-amber-500/20 border border-amber-400/40">
                    Ảnh 8K Ultra HD
                  </span>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    openAITool('APP_IMAGE');
                  }}
                  className="w-full py-3.5 bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 hover:brightness-110 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl shadow-[0_10px_25px_rgba(245,158,11,0.45)] transition-all cursor-pointer flex items-center justify-center gap-2"
                >
                  <span>Tạo App Hình Ảnh AI</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Card 3: App Web */}
            <div
              onClick={() => openAITool('APP_WEB')}
              style={{ animationDelay: '1.2s' }}
              className="oppo-card-3d oppo-beam-overlay animate-wave-horizontal-3d bg-gradient-to-b from-[#141031]/95 via-[#0F1734]/95 to-[#070B18] rounded-3xl p-6 sm:p-7 border-2 border-pink-500/50 hover:border-pink-400 shadow-[0_20px_50px_rgba(0,0,0,0.85),0_0_35px_rgba(236,72,153,0.28)] transition-all flex flex-col justify-between group cursor-pointer relative overflow-hidden"
            >
              <div>
                {/* Hình minh họa App Web 1 Chạm - Hiển thị 100% full ảnh, không bị cắt sáng hay che mờ */}
                <div className="relative w-full aspect-square rounded-2xl overflow-hidden mb-5 border-2 border-pink-500/50 bg-[#0A0D1E] shadow-[0_10px_30px_rgba(236,72,153,0.3)]">
                  <img
                    src="/images/da-vu-tru/trang-web-1-cham.png"
                    alt="App Web 1 Chạm"
                    className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-500"
                    loading="lazy"
                    decoding="async"
                  />
                </div>

                <h3 className="text-xl sm:text-2xl font-black text-white mb-2.5 group-hover:text-pink-300 transition-colors">
                  APP WEB 1 CHẠM
                </h3>
                <p className="text-xs sm:text-sm text-indigo-100/90 leading-relaxed mb-5">
                  Tạo website 3D, landing page bán hàng, ứng dụng web SaaS full mã nguồn và xuất bản online ngay lập tức với tên miền riêng tùy chọn.
                </p>

                <div className="space-y-2 mb-5">
                  <div className="flex items-center gap-2 text-xs text-slate-200 font-semibold">
                    <CheckCircle2 className="w-4 h-4 text-pink-400 shrink-0" />
                    <span>Tự động lập trình giao diện UI/UX chuẩn Apple</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-200 font-semibold">
                    <CheckCircle2 className="w-4 h-4 text-pink-400 shrink-0" />
                    <span>Tích hợp sẵn cổng thanh toán & form chốt sale</span>
                  </div>
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between text-xs text-indigo-300 border-t border-indigo-900/60 pt-4 mb-4">
                  <span className="font-bold">Xuất bản tức thì</span>
                  <span className="text-pink-300 font-black px-2.5 py-0.5 rounded-md bg-pink-500/20 border border-pink-400/40">
                    Full Source Code
                  </span>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    openAITool('APP_WEB');
                  }}
                  className="w-full py-3.5 bg-gradient-to-r from-pink-500 via-rose-500 to-purple-600 hover:brightness-110 text-white font-black text-xs uppercase tracking-wider rounded-xl shadow-[0_10px_25px_rgba(236,72,153,0.45)] transition-all cursor-pointer flex items-center justify-center gap-2"
                >
                  <span>Tạo 1000 App Web Ngay</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* ================================================================= */}
        {/* QUẢ ĐỊA CẦU THIÊN HÀ ĐA VŨ TRỤ 3D – PHONG CÁCH VÀNH ĐAI KÉP       */}
        {/* XOAY TỪ TỪ CHỈN CHU, ĐẲNG CẤP (ẢNH SỐ 4)                          */}
        {/* ================================================================= */}
        <div
          onMouseLeave={() => {
            if (activeMultiverseIdx !== null) {
              setActiveMultiverseIdx(null);
            }
          }}
          className="mt-14 rounded-[2.5rem] p-6 sm:p-8 bg-gradient-to-br from-[#0B0F26] via-[#0E1638] to-[#060918] border-2 border-[#8B5CFF]/45 shadow-[0_30px_90px_rgba(0,0,0,0.95),inset_0_0_80px_rgba(139,92,255,0.16)] overflow-hidden relative"
        >
          <div className="text-center max-w-3xl mx-auto mb-5 space-y-2 relative z-20">
            <div className="inline-flex items-center gap-2 px-4 py-1 rounded-full bg-gradient-to-r from-[#8B5CFF]/25 via-[#00C8FF]/20 to-[#FFC857]/25 border border-[#FFC857]/50 text-[#FFC857] text-[11px] font-black uppercase tracking-widest shadow-md">
              <Infinity className="w-4 h-4 text-[#00C8FF] animate-spin" style={{ animationDuration: '12s' }} />
              <span>QUẢ ĐỊA CẦU THIÊN HÀ ĐA VŨ TRỤ 3D • 1000+ MẪU APP 1 CHẠM</span>
            </div>
            <h3 className="text-lg sm:text-2xl font-black text-white">
              Hệ Quỹ Đạo Thiên Hà Kép 3D — Bấm Vào Mẫu Bất Kỳ Để Trải Nghiệm Tạo Ngay 1 Chạm
            </h3>
          </div>

          {/* Bảng thông tin nổi bật khi người dùng bấm chọn 1 mẫu trên Quả Địa Cầu Thiên Hà */}
          {activeMultiverseIdx !== null && (() => {
            const activeItem = MULTIVERSE_GLOBE_ITEMS[activeMultiverseIdx];
            return (
              <div className="relative z-40 mb-6 rounded-3xl p-[2px] bg-gradient-to-r from-[#8B5CFF] via-[#FFC857] to-[#00C8FF] shadow-[0_20px_60px_rgba(0,0,0,0.95)] animate-fadeIn">
                <div className="rounded-[calc(1.5rem-2px)] bg-[#080C1F] p-5 sm:p-6 grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
                  <div className="md:col-span-4">
                    <div className="relative h-44 w-full rounded-2xl overflow-hidden border border-white/20">
                      <img
                        src={activeItem.img}
                        alt={activeItem.title}
                        className="w-full h-full object-cover"
                      />
                      <span
                        className="absolute top-2.5 left-2.5 px-3 py-1 rounded-full bg-black/85 text-[10px] font-black uppercase border"
                        style={{ color: activeItem.color, borderColor: activeItem.color }}
                      >
                        {activeItem.tag}
                      </span>
                    </div>
                  </div>
                  <div className="md:col-span-8 space-y-3 text-left">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-black text-emerald-400 uppercase">
                        ● MẪU SIÊU APP ĐA VŨ TRỤ 1 CHẠM
                      </span>
                      <button
                        onClick={() => setActiveMultiverseIdx(null)}
                        className="px-3 py-1 rounded-lg bg-white/10 hover:bg-rose-500 text-xs font-bold text-white cursor-pointer"
                      >
                        Đóng & Xoay Tiếp 3D
                      </button>
                    </div>
                    <h4 className="text-xl sm:text-2xl font-black text-white">{activeItem.title}</h4>
                    <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                      {activeItem.desc}
                    </p>
                    <div className="flex flex-wrap gap-3 pt-2">
                      <button
                        onClick={() => openAITool(activeItem.toolType)}
                        className="px-5 py-3 rounded-xl bg-gradient-to-r from-[#FFC857] via-amber-400 to-yellow-500 text-[#070B18] font-black text-xs uppercase tracking-wider shadow-lg cursor-pointer flex items-center gap-2"
                      >
                        <Sparkles className="w-4 h-4" />
                        <span>Mở Công Cụ Tạo Mẫu Này Ngay (1 Chạm)</span>
                      </button>
                      <button
                        onClick={() => setActiveMultiverseIdx(null)}
                        className="px-4 py-3 rounded-xl bg-white/10 hover:bg-white/15 text-slate-200 font-bold text-xs uppercase cursor-pointer"
                      >
                        Tiếp Tục Xoay Thiên Hà 3D
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* SÂN KHẤU QUẢ ĐỊA CẦU THIÊN HÀ VÀNH ĐAI KÉP 3D */}
          <div
            className="relative h-[480px] sm:h-[550px] w-full flex items-center justify-center select-none"
            style={{ perspective: '1600px' }}
          >
            {/* Hệ vành đai thiên hà kép (Armillary Twin-Axis Rings) */}
            <svg
              className="absolute inset-0 w-full h-full pointer-events-none z-0"
              viewBox="0 0 1000 550"
              preserveAspectRatio="xMidYMid slice"
            >
              <g transform="rotate(-18 500 275)">
                <ellipse
                  cx="500"
                  cy="275"
                  rx="420"
                  ry="145"
                  fill="none"
                  stroke="#8B5CFF"
                  strokeWidth="2"
                  strokeDasharray="12 10"
                  opacity="0.55"
                />
                <ellipse
                  cx="500"
                  cy="275"
                  rx="420"
                  ry="145"
                  fill="none"
                  stroke="#00C8FF"
                  strokeWidth="3.5"
                  strokeDasharray="65 210"
                >
                  <animate
                    attributeName="stroke-dashoffset"
                    from="0"
                    to="-825"
                    dur="6.5s"
                    repeatCount="indefinite"
                  />
                </ellipse>
              </g>

              <g transform="rotate(18 500 275)">
                <ellipse
                  cx="500"
                  cy="275"
                  rx="420"
                  ry="145"
                  fill="none"
                  stroke="#FFC857"
                  strokeWidth="2"
                  strokeDasharray="12 10"
                  opacity="0.5"
                />
                <ellipse
                  cx="500"
                  cy="275"
                  rx="420"
                  ry="145"
                  fill="none"
                  stroke="#FFC857"
                  strokeWidth="3.5"
                  strokeDasharray="65 210"
                >
                  <animate
                    attributeName="stroke-dashoffset"
                    from="0"
                    to="825"
                    dur="6.5s"
                    repeatCount="indefinite"
                  />
                </ellipse>
              </g>
            </svg>

            {/* QUẢ CẦU NĂNG LƯỢNG ĐA VŨ TRỤ PHONG CÁCH THIÊN HÀ HOÀNG KIM Ở TÂM */}
            <div
              className="relative w-48 h-48 sm:w-60 sm:h-60 rounded-full flex items-center justify-center pointer-events-none"
              style={{ zIndex: 20 }}
            >
              <div className="absolute -inset-4 rounded-full bg-gradient-to-r from-[#8B5CFF]/35 via-[#FFC857]/30 to-[#00C8FF]/35 blur-2xl animate-pulse" />

              {/* Vành Đai Sao Thổ 3D xoay quanh quả cầu */}
              <div
                className="absolute -inset-6 rounded-full border-2 border-[#FFC857]/60 shadow-[0_0_30px_rgba(255,200,87,0.4)]"
                style={{
                  transform: `rotateX(72deg) rotateY(-16deg) rotateZ(${multiverseGlobeAngle * 1.5}deg)`
                }}
              />
              <div
                className="absolute -inset-6 rounded-full border-2 border-[#00C8FF]/60 shadow-[0_0_30px_rgba(0,200,255,0.4)]"
                style={{
                  transform: `rotateX(72deg) rotateY(16deg) rotateZ(${-multiverseGlobeAngle * 1.5}deg)`
                }}
              />

              <div
                className="relative w-full h-full rounded-full border-2 border-[#FFC857]/70 shadow-[0_0_60px_rgba(139,92,255,0.5),inset_0_0_45px_rgba(255,200,87,0.35)] flex flex-col items-center justify-center p-4 text-center overflow-hidden"
                style={{
                  background:
                    'radial-gradient(circle at 30% 28%, rgba(255,200,87,0.38), rgba(46,16,101,0.92) 62%, rgba(7,11,24,0.98) 100%)'
                }}
              >
                <img
                  src="/images/thien-vua-app-logo-3d.png"
                  alt="Thiện Vua App Multiverse Core"
                  className="relative z-10 w-40 sm:w-48 h-auto object-contain drop-shadow-[0_12px_24px_rgba(0,0,0,0.85)]"
                />
              </div>
            </div>

            {/* 6 THẺ MẪU ĐA VŨ TRỤ BAY QUANH QUỸ ĐẠO THIÊN HÀ KÉP 3D */}
            {MULTIVERSE_GLOBE_ITEMS.map((item, idx) => {
              const count = MULTIVERSE_GLOBE_ITEMS.length;
              const deg = ((360 / count) * idx + multiverseGlobeAngle) % 360;
              const rad = (deg * Math.PI) / 180;

              const isMobile = typeof window !== 'undefined' && window.innerWidth < 640;
              const rx = isMobile ? 132 : 365;
              const rz = isMobile ? 140 : 235;
              // Quỹ đạo thiên hà kép đan chéo lên xuống theo vĩ độ 3D (khác biệt hẳn với quỹ đạo phẳng)
              const tiltSign = idx % 2 === 0 ? 1 : -1;
              const x = Math.sin(rad) * rx;
              const z = Math.cos(rad) * rz;
              const y = Math.sin(rad) * (isMobile ? 65 : 92) * tiltSign;

              const normDepth = (z + rz) / (2 * rz);
              const scale = 0.68 + normDepth * 0.36;
              const opacity = 0.48 + normDepth * 0.52;
              const zIndex = z >= 0 ? Math.round(25 + normDepth * 30) : Math.round(5 + normDepth * 12);
              const isSelected = activeMultiverseIdx === idx;

              return (
                <div
                  key={idx}
                  onClick={() => {
                    multiverseSelectTimeRef.current = performance.now();
                    setActiveMultiverseIdx(idx);
                    setMultiverseGlobeAngle((360 - (360 / count) * idx) % 360);
                  }}
                  style={{
                    transform: `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0px) scale(${
                      isSelected ? 1.08 : scale.toFixed(3)
                    })`,
                    opacity: isSelected ? 1 : opacity,
                    zIndex: isSelected ? 70 : zIndex,
                    borderColor: isSelected ? '#FFFFFF' : item.color,
                    boxShadow: isSelected
                      ? `0 25px 60px rgba(0,0,0,0.95), 0 0 40px ${item.color}`
                      : `0 16px 36px rgba(0,0,0,0.85), 0 0 24px ${item.color}45`
                  }}
                  className="absolute w-[215px] sm:w-[265px] rounded-2xl p-3 bg-gradient-to-b from-[#16113A]/95 to-[#090D20]/95 backdrop-blur-xl border-2 cursor-pointer transition-shadow duration-300 group"
                >
                  <div className="relative h-32 sm:h-36 w-full rounded-xl overflow-hidden mb-2.5">
                    <img
                      src={item.img}
                      alt={item.title}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#070B18] via-transparent to-transparent" />
                    <span
                      className="absolute top-2 left-2 px-2.5 py-0.5 rounded-full bg-black/85 text-[9px] font-black uppercase border"
                      style={{ color: item.color, borderColor: item.color }}
                    >
                      {item.tag}
                    </span>
                  </div>
                  <h4 className="text-xs sm:text-sm font-black text-white line-clamp-1 group-hover:text-[#FFC857] transition-colors">
                    {item.title}
                  </h4>
                  <div className="mt-1 flex items-center justify-between text-[10px] font-bold text-slate-300">
                    <span style={{ color: item.color }}>Khởi tạo 1 chạm</span>
                    <ArrowRight className="w-3.5 h-3.5" style={{ color: item.color }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ======================================================== */}
      {/* CHÍNH SÁCH ĐỐI TÁC TIẾP THỊ LIÊN KẾT & BẢO HÀNH CÔNG NGHỆ */}
      {/* ======================================================== */}
      {/* =================================================================== */}
      {/* ẢNH 7: CHÍNH SÁCH ĐỐI TÁC AFFILIATE 30% • 3D ANIMATION SIÊU CAO CẤP */}
      {/* ẢNH 5: NHẬN TIỀN LÚC 10:00 SÁNG THỨ 2 HÀNG TUẦN ĐỒNG BỘ CHUẨN XÁC  */}
      {/* =================================================================== */}
      <section className="py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto relative select-none">
        {/* Dynamic 3D Neon Background Glows */}
        <div className="absolute top-1/2 left-1/4 -translate-y-1/2 w-96 h-96 bg-[#8B5CFF]/25 blur-[120px] rounded-full pointer-events-none -z-10" />
        <div className="absolute top-1/2 right-1/4 -translate-y-1/2 w-96 h-96 bg-[#00C8FF]/25 blur-[120px] rounded-full pointer-events-none -z-10" />
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-3/4 h-32 bg-[#FFC857]/15 blur-[90px] rounded-full pointer-events-none -z-10" />

        {/* Master 3D Animated Card with Neon Gradient Border */}
        <div className="relative rounded-3xl p-[2px] bg-gradient-to-r from-[#FFC857] via-[#8B5CFF] to-[#00C8FF] shadow-[0_25px_80px_rgba(0,0,0,0.9),0_0_50px_rgba(139,92,255,0.35)] transition-all duration-500 hover:shadow-[0_30px_90px_rgba(0,0,0,0.95),0_0_60px_rgba(0,200,255,0.45)] group">
          
          <div className="relative rounded-[calc(1.5rem-2px)] bg-gradient-to-br from-[#0c1328]/98 via-[#070B18]/98 to-[#110e24]/98 p-6 sm:p-10 lg:p-12 overflow-hidden backdrop-blur-2xl">
            {/* 3D Moving Light Line on Top Border */}
            <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-[#FFC857] to-transparent animate-pulse" />
            <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-[#00C8FF] to-transparent" />
            
            {/* Futuristic Corner HUD Markers */}
            <div className="absolute top-3 left-3 w-3 h-3 border-t-2 border-l-2 border-[#FFC857]" />
            <div className="absolute top-3 right-3 w-3 h-3 border-t-2 border-r-2 border-[#00C8FF]" />
            <div className="absolute bottom-3 left-3 w-3 h-3 border-b-2 border-l-2 border-[#8B5CFF]" />
            <div className="absolute bottom-3 right-3 w-3 h-3 border-b-2 border-r-2 border-[#EF4444]" />

            <div className="relative z-10 flex flex-col lg:flex-row items-center justify-between gap-8 lg:gap-10">
              
              {/* Left Column: Policy & Warranty Details */}
              <div className="lg:w-2/3 space-y-5 text-left">
                {/* 3D Floating Pill Badge */}
                <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-gradient-to-r from-[#FFC857]/20 via-[#8B5CFF]/20 to-[#00C8FF]/20 border border-[#FFC857]/60 text-white text-xs font-black uppercase tracking-widest shadow-[0_0_25px_rgba(255,200,87,0.3)]">
                  <DollarSign className="w-4 h-4 text-[#FFC857] animate-bounce" />
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#FFC857] via-white to-[#00C8FF]">
                    CHÍNH SÁCH ĐỐI TÁC AFFILIATE 30% • BẢO HÀNH NỀN TẢNG
                  </span>
                </div>

                {/* Main Headline */}
                <h3 className="text-2xl sm:text-3xl lg:text-4xl font-black text-white leading-tight font-display">
                  Phát Triển Kinh Doanh Hợp Pháp{' '}
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#FFC857] via-[#00C8FF] to-[#8B5CFF] drop-shadow-[0_0_25px_rgba(0,200,255,0.4)]">
                    Hoa Hồng 30% - Nhận Tiền Lúc 10:00 Sáng Thứ 2 Hàng Tuần!
                  </span>
                </h3>

                <p className="text-sm sm:text-base text-slate-200 leading-relaxed font-medium">
                  <strong className="text-[#FFC857]">Hợp Tác Kinh Doanh Chuẩn Mực & Bền Vững:</strong> Toàn bộ thành viên phát triển thu nhập thông qua chính sách Đối Tác Tiếp Thị Liên Kết (Affiliate) chính thức. Tự động đối soát và nhận thanh toán <strong className="text-[#00C8FF]">lúc 10:00 Sáng Thứ 2 Hàng Tuần</strong> về tài khoản ngân hàng của bạn!
                </p>
                
                {/* 2 Feature Cards with 3D Depth */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                  
                  {/* Card 1: Affiliate 30% */}
                  <div className="relative rounded-2xl p-5 bg-gradient-to-br from-[#101A35]/90 to-[#070B18]/90 border border-[#FFC857]/45 shadow-[0_10px_30px_rgba(0,0,0,0.6)] backdrop-blur-md hover:border-[#FFC857] transition-all hover:-translate-y-1">
                    <div className="flex items-center gap-2.5 text-[#FFC857] font-black text-sm mb-2">
                      <div className="p-2 rounded-xl bg-[#FFC857]/20 border border-[#FFC857]/40 shadow-inner">
                        <Coins className="w-4 h-4 text-[#FFC857]" />
                      </div>
                      <span className="tracking-wide">Đối Tác Tiếp Thị Liên Kết Affiliate 30%</span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed font-medium">
                      Hưởng trọn <strong className="text-white">30% hoa hồng trực tiếp duy nhất 1 lần</strong> trên đơn hàng đầu tiên của khách hàng được giới thiệu thành công (lần thứ 2 khách mua lại áp dụng 0%). Hệ thống theo dõi minh bạch qua Cookie 30 ngày cho đơn đầu, bảo mật nhiều lớp chống gian lận và tự động chuyển khoản về ngân hàng <strong className="text-[#FFC857]">lúc 10:00 sáng Thứ 2 hàng tuần</strong>!
                    </p>
                  </div>

                  {/* Card 2: Bảo Hành Nền Tảng */}
                  <div className="relative rounded-2xl p-5 bg-gradient-to-br from-[#101A35]/90 to-[#070B18]/90 border border-[#00C8FF]/45 shadow-[0_10px_30px_rgba(0,0,0,0.6)] backdrop-blur-md hover:border-[#00C8FF] transition-all hover:-translate-y-1">
                    <div className="flex items-center gap-2.5 text-[#00C8FF] font-black text-sm mb-2">
                      <div className="p-2 rounded-xl bg-[#00C8FF]/20 border border-[#00C8FF]/40 shadow-inner">
                        <ShieldCheck className="w-4 h-4 text-[#00C8FF]" />
                      </div>
                      <span className="tracking-wide">Bảo Hành Theo Nền Tảng Công Nghệ AI</span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed font-medium">
                      Hệ thống <strong className="text-white">chỉ bảo hành sử dụng theo tất cả các nền tảng công nghệ như Gemini, Flow, và các nền tảng khác dựa theo nền tảng</strong>. Nghiêm cấm đem bán lại phần mềm vi phạm chính sách bản quyền khi chưa cho phép — chỉ làm đối tác AFF chính thức.
                    </p>
                  </div>

                </div>
              </div>

              {/* Right Column: 3D High-Tech Checkout Box */}
              <div className="lg:w-1/3 w-full flex flex-col items-center justify-center bg-gradient-to-br from-[#121c38]/95 via-[#0b1226]/95 to-[#070B18]/95 border-2 border-[#FFC857]/60 rounded-3xl p-7 text-center shadow-[0_20px_50px_rgba(0,0,0,0.8),0_0_40px_rgba(255,200,87,0.25)] relative group/cta hover:border-[#00C8FF] transition-all">
                {/* Pulsing Circuit Node */}
                <div className="absolute top-3 right-3 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-[10px] font-mono text-emerald-300">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                  <span>24/7 ONLINE</span>
                </div>

                <div className="text-xs font-black text-[#FFC857] uppercase tracking-widest mb-1 mt-2">
                  CHỐT SALE NHANH CHÓNG
                </div>
                <div className="text-2xl font-black text-white mb-1">
                  KÍCH HOẠT TỨC THÌ
                </div>
                <div className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-[#FFC857] via-[#00C8FF] to-[#8B5CFF] mb-3 tracking-wider">
                  VIETQR 24/7
                </div>
                <p className="text-xs text-slate-300 mb-6 leading-relaxed font-medium">
                  Bấm vào là hiển thị ngay mã QR thanh toán để mở khóa bản quyền và video hướng dẫn chi tiết!
                </p>
                <button 
                  onClick={() => handleCheckout(pricingPlans[1] || pricingPlans[0])}
                  className="w-full py-4 bg-gradient-to-r from-[#FFC857] via-amber-400 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 text-[#070B18] font-black text-xs sm:text-sm uppercase tracking-wider rounded-2xl shadow-[0_0_35px_rgba(255,200,87,0.65)] transition-all transform hover:scale-105 active:scale-95 cursor-pointer border border-amber-200"
                >
                  MUA GÓI BẢN QUYỀN NGAY
                </button>
              </div>

            </div>
          </div>
        </div>
      </section>

      {/* ======================================================== */}
      {/* BẢNG GIÁ CÁC GÓI BẢN QUYỀN TRỌN ĐỜI (PRICING SECTION) */}
      {/* ======================================================== */}
      <section id="pricing-section" className="py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto scroll-mt-20">
        
        {/* Flash Sale Banner with Countdown */}
        <div className="max-w-4xl mx-auto mb-12 p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-amber-500/20 via-rose-500/20 to-purple-500/20 border-2 border-amber-400/60 shadow-[0_0_50px_rgba(245,158,11,0.3)] text-center relative overflow-hidden">
          <div className="inline-flex items-center space-x-2 bg-gradient-to-r from-amber-400 to-rose-500 text-slate-950 px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-wider shadow-lg mb-4 animate-bounce">
            <Clock className="w-4 h-4" />
            <span>ƯU ĐÃI FLASH SALE GIẢM 67% TRONG NGÀY</span>
          </div>

          <h2 className="text-2xl sm:text-4xl font-black text-white mb-3">
            BẢNG GIÁ SỞ HỮU BẢN QUYỀN TRỌN ĐỜI
          </h2>
          <p className="text-xs sm:text-sm text-indigo-200 max-w-2xl mx-auto mb-6">
            Chỉ thanh toán 1 lần duy nhất – Sở hữu vĩnh viễn không thu phí hàng tháng. Ưu đãi sẽ tự động kết thúc lúc <strong className="text-amber-400 font-mono">22:00 Tối Nay</strong>!
          </p>

          <div className="inline-flex items-center justify-center space-x-2 sm:space-x-3 bg-black/60 border border-amber-400/50 px-6 py-3 rounded-2xl shadow-inner font-mono">
            <span className="text-xs sm:text-sm text-slate-300 font-sans">Thời gian còn lại:</span>
            <span className="text-xl sm:text-3xl font-black text-amber-400 tracking-wider">
              {String(countdownTo22h.hours).padStart(2, '0')}:{String(countdownTo22h.minutes).padStart(2, '0')}:{String(countdownTo22h.seconds).padStart(2, '0')}
            </span>
          </div>
        </div>

        <HorizontalElectricCircuitRail color="gold" />

        {/* 3 Pricing Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-stretch pt-6">
          {pricingPlans.map((plan, pIdx) => {
            const isPopular = plan.popular;
            return (
              <div
                key={plan.id}
                style={{ animationDelay: `${pIdx * 0.5}s` }}
                className={`oppo-card-3d oppo-beam-overlay animate-pendulum-3d rounded-3xl p-6 sm:p-8 flex flex-col justify-between transition-all duration-300 relative ${
                  isPopular
                    ? 'bg-gradient-to-b from-[#1e1344] via-[#150d32] to-[#0d0722] border-2 border-amber-400 shadow-[0_0_50px_rgba(245,158,11,0.35)] lg:-translate-y-2'
                    : 'bg-gradient-to-b from-[#130d2d] to-[#090518] border border-indigo-900/60 hover:border-indigo-600/60 shadow-xl'
                }`}
              >
                {/* Popular Badge */}
                {isPopular && (
                  <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-gradient-to-r from-amber-400 via-rose-500 to-amber-500 text-slate-950 font-black text-xs uppercase px-4 py-1.5 rounded-full shadow-lg flex items-center space-x-1.5 border border-amber-200">
                    <Crown className="w-3.5 h-3.5 text-slate-950" />
                    <span>GÓI ĐƯỢC CHỌN NHIỀU NHẤT</span>
                  </div>
                )}

                <div>
                  <div className="mb-4">
                    <h3 className="text-xl sm:text-2xl font-black text-white mb-2">{plan.title}</h3>
                    <p className="text-xs text-indigo-300 leading-relaxed min-h-[36px]">{plan.subtitle}</p>
                  </div>

                  {/* Price */}
                  <div className="py-4 border-y border-indigo-900/40 my-4">
                    <div className="flex items-baseline space-x-2">
                      <span className="text-3xl sm:text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-300 to-yellow-500">
                        {plan.formattedPrice}
                      </span>
                      {plan.formattedOriginalPrice && (
                        <span className="text-sm text-slate-500 line-through">
                          {plan.formattedOriginalPrice}
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] font-bold text-emerald-400 mt-1 block">
                      ✓ Thanh toán 1 lần • Sở hữu vĩnh viễn trọn đời
                    </span>
                  </div>

                  {/* Features List */}
                  <ul className="space-y-3 mb-8">
                    {plan.features.map((feat, fIdx) => (
                      <li key={fIdx} className="flex items-start space-x-2.5 text-xs sm:text-sm text-slate-200">
                        <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Checkout Button */}
                <button
                  onClick={() => {
                    if (plan.price === 0 || plan.id === 'freelance') {
                      openAITool('APP_WEB');
                    } else {
                      handleCheckout(plan);
                    }
                  }}
                  className={`w-full py-4 rounded-xl font-black text-xs sm:text-sm uppercase tracking-wider transition-all transform hover:scale-[1.02] active:scale-95 shadow-lg cursor-pointer flex items-center justify-center space-x-2 ${
                    isPopular
                      ? 'bg-gradient-to-r from-amber-400 via-amber-500 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 text-slate-950 shadow-[0_0_25px_rgba(245,158,11,0.6)]'
                      : 'bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white border border-indigo-400/30'
                  }`}
                >
                  <span>MUA GÓI NÀY NGAY</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* ======================================================== */}
      {/* QUÀ TẶNG ĐỘC QUYỀN $1.000 – THIẾT KẾ 3D SIÊU CAO CẤP (ẢNH 1) */}
      {/* ======================================================== */}
      <section className="py-14 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto relative z-10">
        <div className="rounded-[2.5rem] p-[2.5px] bg-gradient-to-r from-[#FFC857] via-[#00C8FF] to-[#8B5CFF] shadow-[0_30px_95px_rgba(0,0,0,0.95),0_0_65px_rgba(255,200,87,0.32)] relative overflow-hidden">
          <div className="rounded-[calc(2.5rem-2.5px)] bg-gradient-to-br from-[#0E1535] via-[#090F26] to-[#050814] p-6 sm:p-10 lg:p-12 relative overflow-hidden">
            {/* Ambient 3D Lighting & Perspective Grid */}
            <div className="absolute -top-24 -right-24 w-96 h-96 bg-[#FFC857]/20 rounded-full blur-[110px] pointer-events-none" />
            <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-[#00C8FF]/20 rounded-full blur-[110px] pointer-events-none" />
            <div className="absolute inset-x-0 bottom-0 h-56 cyber-grid-3d opacity-25 pointer-events-none" />

            {/* Đường dây điện chạy cuộn vòng tròn 3D phía sau */}
            <svg
              className="hidden lg:block absolute inset-0 w-full h-full pointer-events-none z-0"
              viewBox="0 0 1200 600"
              preserveAspectRatio="xMidYMid slice"
            >
              <ellipse
                cx="300"
                cy="300"
                rx="250"
                ry="210"
                fill="none"
                stroke="#FFC857"
                strokeWidth="2"
                strokeDasharray="35 120"
                opacity="0.45"
              >
                <animate
                  attributeName="stroke-dashoffset"
                  from="0"
                  to="-620"
                  dur="5s"
                  repeatCount="indefinite"
                />
              </ellipse>
              <ellipse
                cx="300"
                cy="300"
                rx="210"
                ry="165"
                fill="none"
                stroke="#00C8FF"
                strokeWidth="2.5"
                strokeDasharray="45 150"
                opacity="0.5"
              >
                <animate
                  attributeName="stroke-dashoffset"
                  from="0"
                  to="650"
                  dur="4.2s"
                  repeatCount="indefinite"
                />
              </ellipse>
            </svg>

            <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
              {/* CỘT TRÁI (5/12): KHỐI QUẢ CẦU HOLOGRAM 3D & HUY HIỆU COACHING $1.000 */}
              <div className="lg:col-span-5 flex flex-col items-center justify-center space-y-5">
                <div
                  className="relative w-64 h-64 sm:w-72 sm:h-72 flex items-center justify-center"
                  style={{ perspective: '1200px' }}
                >
                  {/* Hào quang đa tầng */}
                  <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-[#FFC857]/35 via-[#8B5CFF]/30 to-[#00C8FF]/35 blur-2xl animate-pulse" />

                  {/* Vòng quỹ đạo 3D ngoài cùng */}
                  <div className="absolute inset-0 rounded-full border-2 border-dashed border-[#FFC857]/65 animate-[spin_16s_linear_infinite]" />
                  <div className="absolute inset-3 rounded-full border-2 border-[#00C8FF]/55 animate-[spin_12s_linear_infinite_reverse]" />
                  <div
                    className="absolute inset-6 rounded-full border border-[#8B5CFF]/60"
                    style={{ transform: 'rotateX(60deg) rotateY(20deg)' }}
                  />

                  {/* Quả cầu lõi 3D Luxury chứa Logo xóa nền & Biểu tượng Quà Tặng Hoàng Kim */}
                  <div
                    className="relative w-48 h-48 sm:w-56 sm:h-56 rounded-full border-2 border-[#FFC857] shadow-[0_0_55px_rgba(255,200,87,0.45),inset_0_0_40px_rgba(0,200,255,0.3)] flex flex-col items-center justify-center p-4 text-center overflow-hidden"
                    style={{
                      background:
                        'radial-gradient(circle at 32% 28%, rgba(255,200,87,0.32), rgba(16,26,53,0.94) 64%, rgba(7,11,24,0.98) 100%)'
                    }}
                  >
                    <div className="px-2.5 py-0.5 rounded-full bg-[#FFC857] text-[#070B18] text-[9px] font-black uppercase tracking-wider shadow-md mb-1.5">
                      VIP COACHING 1:1
                    </div>
                    <img
                      src="/images/thien-vua-app-logo-3d.png"
                      alt="Quà Tặng $1.000 Huấn Luyện 1:1"
                      className="w-36 sm:w-44 h-auto object-contain drop-shadow-[0_12px_24px_rgba(0,0,0,0.9)] animate-float-3d"
                    />
                    <div className="mt-1.5 text-sm sm:text-base font-black text-transparent bg-clip-text bg-gradient-to-r from-[#FFC857] via-white to-[#00C8FF]">
                      TRỊ GIÁ $1.000
                    </div>
                  </div>

                  {/* Huy hiệu nổi 3D góc trên */}
                  <div className="absolute -top-2 right-0 px-3.5 py-1.5 rounded-2xl bg-gradient-to-r from-[#FFC857] to-amber-500 text-[#070B18] font-black text-[10px] uppercase tracking-wider shadow-[0_10px_25px_rgba(255,200,87,0.5)] flex items-center gap-1.5 animate-float-3d">
                    <Gift className="w-3.5 h-3.5" />
                    <span>QUÀ TẶNG ĐỘC QUYỀN</span>
                  </div>

                  {/* Huy hiệu nổi 3D góc dưới */}
                  <div className="absolute -bottom-2 left-0 px-3.5 py-1.5 rounded-2xl bg-[#101A35] border border-[#00C8FF]/60 text-[#00C8FF] font-black text-[10px] uppercase tracking-wider shadow-[0_10px_25px_rgba(0,200,255,0.35)] flex items-center gap-1.5">
                    <Crown className="w-3.5 h-3.5 text-[#FFC857]" />
                    <span>TRỰC TIẾP TỪ FOUNDER</span>
                  </div>
                </div>

                {/* 3 Thẻ Thông Số Bảo Chứng Huấn Luyện 1:1 */}
                <div className="grid grid-cols-3 gap-2.5 w-full">
                  <div className="p-3 rounded-2xl bg-[#101A35]/90 border border-[#FFC857]/40 text-center">
                    <div className="text-sm sm:text-base font-black text-[#FFC857]">$1.000</div>
                    <div className="text-[10px] text-slate-300 font-bold uppercase">Giá Trị Thật</div>
                  </div>
                  <div className="p-3 rounded-2xl bg-[#101A35]/90 border border-[#00C8FF]/40 text-center">
                    <div className="text-sm sm:text-base font-black text-[#00C8FF]">ZOOM 1:1</div>
                    <div className="text-[10px] text-slate-300 font-bold uppercase">Cầm Tay Chỉ Việc</div>
                  </div>
                  <div className="p-3 rounded-2xl bg-[#101A35]/90 border border-emerald-400/40 text-center">
                    <div className="text-sm sm:text-base font-black text-emerald-400">100%</div>
                    <div className="text-[10px] text-slate-300 font-bold uppercase">Làm Chủ 1 Chạm</div>
                  </div>
                </div>
              </div>

              {/* CỘT PHẢI (7/12): NỘI DUNG HUẤN LUYỆN 3D SIÊU ĐẲNG CẤP */}
              <div className="lg:col-span-7 text-left space-y-5">
                <div className="inline-flex items-center space-x-2 bg-gradient-to-r from-[#FFC857]/20 via-amber-500/15 to-[#00C8FF]/20 text-[#FFC857] px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-widest border border-[#FFC857]/50 shadow-[0_0_20px_rgba(255,200,87,0.25)]">
                  <Star className="w-4 h-4 text-[#FFC857] fill-[#FFC857]" />
                  <span>QUÀ TẶNG ĐỘC QUYỀN TRỊ GIÁ $1.000 (~25.000.000Đ)</span>
                </div>

                <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-white leading-tight font-display">
                  Tặng Phiên Zoom Huấn Luyện 1-Kèm-1 <br />
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#FFC857] via-[#00C8FF] to-[#8B5CFF]">
                    Trở Thành Chuyên Gia App "Một Chạm"
                  </span>
                </h2>

                <HorizontalElectricCircuitRail color="gold" />

                <div className="space-y-3.5">
                  <div
                    style={{ animationDelay: '0s' }}
                    className="oppo-card-3d oppo-beam-overlay animate-wave-horizontal-3d p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-[#101A35]/95 via-[#0C142B]/95 to-[#080E1F] border border-[#00C8FF]/45 hover:border-[#FFC857] flex items-start gap-3.5 shadow-lg"
                  >
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#00C8FF] to-blue-600 text-[#070B18] font-black text-xs flex items-center justify-center shrink-0 shadow-[0_0_15px_rgba(0,200,255,0.5)]">
                      01
                    </div>
                    <div>
                      <strong className="text-white text-xs sm:text-base font-black block mb-1">
                        Huấn Luyện Trực Tiếp Từ A-Z Cùng Founder:
                      </strong>
                      <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                        Hướng dẫn chi tiết cách tạo ra những siêu ứng dụng kinh doanh, làm quà tặng thu hút hàng chục nghìn khách hàng. Bạn sẽ làm chủ hoàn toàn công nghệ dù không biết 1 dòng code!
                      </p>
                    </div>
                  </div>

                  <div
                    style={{ animationDelay: '0.5s' }}
                    className="oppo-card-3d oppo-beam-overlay animate-wave-horizontal-3d p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-[#101A35]/95 via-[#0C142B]/95 to-[#080E1F] border border-[#FFC857]/45 hover:border-[#FFC857] flex items-start gap-3.5 shadow-lg"
                  >
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#FFC857] to-amber-500 text-[#070B18] font-black text-xs flex items-center justify-center shrink-0 shadow-[0_0_15px_rgba(255,200,87,0.5)]">
                      02
                    </div>
                    <div>
                      <strong className="text-white text-xs sm:text-base font-black block mb-1">
                        Công Thức Xây Phễu Tự Động 0 Đồng:
                      </strong>
                      <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                        Bí quyết đúc kết thực chiến từ anh Thiện — Xây dựng cộng đồng khổng lồ hoàn toàn tự động mà không tốn bất kỳ chi phí Marketing nào.
                      </p>
                    </div>
                  </div>

                  <div
                    style={{ animationDelay: '1s' }}
                    className="oppo-card-3d oppo-beam-overlay animate-wave-horizontal-3d p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-[#101A35]/95 via-[#0C142B]/95 to-[#080E1F] border border-emerald-400/45 hover:border-emerald-400 flex items-start gap-3.5 shadow-lg"
                  >
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-500 text-[#070B18] font-black text-xs flex items-center justify-center shrink-0 shadow-[0_0_15px_rgba(16,185,129,0.5)]">
                      03
                    </div>
                    <div>
                      <strong className="text-white text-xs sm:text-base font-black block mb-1">
                        Tiết Kiệm Hàng Tỷ Đồng Chi Phí Quảng Cáo:
                      </strong>
                      <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                        Chấm dứt việc đốt tiền vô ích vào Ads. Sở hữu ngay cỗ máy in tiền tự động với hàng nghìn App "Một Chạm" vô cùng cao cấp và giá trị.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Khung Đặc Quyền Áp Dụng & Nút Đăng Ký Ngay */}
                <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-[#FFC857]/15 via-[#8B5CFF]/15 to-[#00C8FF]/15 border-2 border-[#FFC857]/60 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-lg">
                  <div className="text-xs sm:text-sm text-amber-200 leading-snug">
                    <strong className="text-[#FFC857] uppercase block mb-0.5">
                      ★ ĐẶC QUYỀN ÁP DỤNG HÔM NAY:
                    </strong>
                    Dành riêng cho khách hàng đăng ký <strong className="text-white">Gói Pro</strong> &{' '}
                    <strong className="text-white">Gói Siêu VIP Pro</strong>!
                  </div>
                  <button
                    onClick={() => handleCheckout(pricingPlans[1] || pricingPlans[0])}
                    className="px-5 py-3 rounded-xl bg-gradient-to-r from-[#FFC857] via-amber-400 to-yellow-500 text-[#070B18] font-black text-xs uppercase tracking-wider shadow-[0_0_25px_rgba(255,200,87,0.5)] hover:scale-105 transition-all cursor-pointer shrink-0 flex items-center gap-1.5"
                  >
                    <span>Nhận Đặc Quyền Ngay</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ======================================================== */}
      {/* CAM KẾT BẢO HÀNH NỀN TẢNG CÔNG NGHỆ & ĐỐI TÁC AFFILIATE */}
      {/* ======================================================== */}
      <section className="py-10 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto">
        <div className="p-8 sm:p-10 rounded-3xl bg-gradient-to-r from-emerald-950/60 via-[#0d1f1a] to-teal-950/60 border border-emerald-500/40 shadow-2xl flex flex-col md:flex-row items-center gap-6">
          <div className="w-16 h-16 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-400/40 shadow-lg">
            <ShieldCheck className="w-10 h-10" />
          </div>
          <div className="space-y-2 text-left">
            <h4 className="text-xl font-black text-white">Chính Sách Bảo Hành Kỹ Thuật & Bản Quyền Hệ Thống</h4>
            <p className="text-xs sm:text-sm text-emerald-100/90 leading-relaxed">
              Hệ thống <strong>chỉ bảo hành sử dụng theo tất cả các nền tảng công nghệ như Gemini, Flow, và các nền tảng khác dựa theo nền tảng</strong>. Nghiêm cấm không dùng câu từ sử dụng đem bán lại vi phạm chính sách bản quyền khi chưa cho phép — Người dùng chỉ làm đối tác Tiếp Thị Liên Kết (Affiliate 30%) chính thức.
            </p>
            <div className="flex flex-wrap gap-4 pt-2 text-xs font-bold text-emerald-300">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Không phí thuê bao ẩn
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Bảo hành theo nền tảng AI (Gemini, Flow)
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Kích hoạt tự động VietQR 3s
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Đối tác Affiliate 30% hợp pháp
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ======================================================== */}
      {/* FAQ SECTION */}
      {/* ======================================================== */}
      <section className="py-12 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto">
        <div className="text-center mb-8">
          <HelpCircle className="w-8 h-8 text-amber-400 mx-auto mb-2" />
          <h3 className="text-2xl font-black text-white">Câu Hỏi Thường Gặp Về Siêu App Đa Vũ Trụ</h3>
        </div>

        <div className="space-y-3">
          {faqs.map((faq, idx) => (
            <div
              key={idx}
              className="bg-[#120d2d] border border-indigo-900/60 rounded-2xl overflow-hidden transition-all"
            >
              <button
                onClick={() => setExpandedFaq(expandedFaq === idx ? null : idx)}
                className="w-full p-4 sm:p-5 flex items-center justify-between text-left cursor-pointer"
              >
                <span className="text-xs sm:text-sm font-bold text-white pr-4">{faq.q}</span>
                <ChevronDown className={`w-4 h-4 text-amber-400 shrink-0 transition-transform ${expandedFaq === idx ? 'rotate-180' : ''}`} />
              </button>
              {expandedFaq === idx && (
                <div className="px-4 sm:px-5 pb-5 text-xs text-indigo-200 leading-relaxed border-t border-indigo-900/40 pt-3">
                  {faq.a}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

    </div>
  );
};
