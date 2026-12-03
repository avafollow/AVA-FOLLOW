import React, { useState, useEffect } from 'react';
import { Crown, Zap, Check, Lock, Sparkles, X, ShieldAlert, ArrowRight, Star, Mail, Key, Gift, XCircle, Flame, Rocket, Globe, ShieldCheck, QrCode, Clock } from 'lucide-react';
import { useTikTokApp } from '../context/TikTokAppContext';

export type UserTier = 'free' | 'pro' | 'super_vip';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  currentTier: UserTier;
  userEmail: string;
  onUpdateUser: (email: string, tier: UserTier) => void;
  blockedTab?: 'content' | 'image' | 'website' | null;
  inline?: boolean;
}

export const UpgradeModal: React.FC<Props> = ({
  isOpen,
  onClose,
  currentTier,
  userEmail,
  onUpdateUser,
  blockedTab,
  inline = false
}) => {
  const { multiversePricingPlans: pricingPlans, openSepayModal } = useTikTokApp();
  const [countdownTo22h, setCountdownTo22h] = useState({ hours: 2, minutes: 30, seconds: 0 });
  useEffect(() => {
    const tick = () => {
      const now = new Date();
      const target = new Date(now);
      target.setHours(22, 0, 0, 0);
      if (now >= target) target.setDate(target.getDate() + 1);
      const diff = Math.max(0, Math.floor((target.getTime() - now.getTime()) / 1000));
      setCountdownTo22h({
        hours: Math.floor(diff / 3600),
        minutes: Math.floor((diff % 3600) / 60),
        seconds: diff % 60
      });
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);
  const [emailInput, setEmailInput] = useState(userEmail || '');

  const proPlan = pricingPlans.find(p => p.id === 'freelance-pro') || {
    id: 'freelance-pro',
    title: 'Gói Pro',
    price: 12900000,
    originalPrice: 38700000,
    formattedPrice: '12.900.000đ',
    formattedOriginalPrice: '38.700.000đ',
    discountPercentage: 67,
    promoGift: '🎁 QUÀ TẶNG SIÊU VIP: Đào tạo & Kèm 1:1 trực tiếp trị giá $1,000 trở thành Chuyên Gia Tạo App'
  };

  const superVipPlan = pricingPlans.find(p => p.id === 'freelance-ultimate') || {
    id: 'freelance-ultimate',
    title: 'Gói Siêu VIP Pro',
    price: 16900000,
    originalPrice: 50700000,
    formattedPrice: '16.900.000đ',
    formattedOriginalPrice: '50.700.000đ',
    discountPercentage: 67,
    promoGift: '🎁 QUÀ TẶNG SIÊU VIP: Đào tạo & Kèm 1:1 trực tiếp từ Chuyên gia (Trị giá $1,000) - Cam kết giúp bạn trở thành Chuyên Gia Tạo App & Web!'
  };
  const [activationCode, setActivationCode] = useState('');
  const [codeError, setCodeError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const setSepayPlan = (planType: 'pro' | 'super_vip' | null) => {
    if (!planType) return;
    const chosen = planType === 'super_vip' ? superVipPlan : proPlan;
    const orderCode = `AVAMV${Math.floor(100000 + Math.random() * 900000)}`;
    openSepayModal({
      id: orderCode,
      title: `App Đa Vũ Trụ — ${planType === 'super_vip' ? 'Gói Siêu VIP Pro' : 'Gói Pro'}`,
      category: 'software_app',
      amountVnd: chosen.price,
      xuEquivalent: chosen.price,
      badge: planType === 'super_vip' ? 'SIÊU VIP PRO' : 'GÓI PRO',
      metadata: {
        multiversePlanId: planType === 'super_vip' ? 'freelance-ultimate' : 'freelance-pro'
      }
    });
    onClose();
  };

  if (!isOpen) return null;

  const handleActivateCode = (e: React.FormEvent) => {
    e.preventDefault();
    setCodeError('');
    setSuccessMsg('');

    const cleanCode = activationCode.trim().toUpperCase();
    const cleanEmail = emailInput.trim().toLowerCase() || 'user@gmail.com';

    if (cleanCode === 'SUPERVIP' || cleanCode === 'SUPERVIP2026' || cleanCode === 'VIPPRO2026' || cleanCode === 'SIEU VIP PRO' || cleanCode === '16.900.000') {
      onUpdateUser(cleanEmail, 'super_vip');
      setSuccessMsg('🎉 Kích hoạt thành công GÓI SIÊU VIP PRO! Mở khóa trọn đời toàn bộ App & Website.');
      setTimeout(() => {
        onClose();
      }, 1500);
    } else if (cleanCode === 'PRO' || cleanCode === 'PRO2026' || cleanCode === 'GOIPRO' || cleanCode === '12.900.000') {
      onUpdateUser(cleanEmail, 'pro');
      setSuccessMsg('⚡ Kích hoạt thành công GÓI PRO! Mở khóa trọn đời App Content AI & AI Art.');
      setTimeout(() => {
        onClose();
      }, 1500);
    } else {
      setCodeError('Mã kích hoạt không hợp lệ. Sử dụng mã "PRO" hoặc "SUPERVIP" để kích hoạt tức thì.');
    }
  };

  const getTabName = (tab?: 'content' | 'image' | 'website' | null) => {
    if (tab === 'content') return 'App Content AI';
    if (tab === 'image') return 'App Tạo Hình Ảnh 8K';
    if (tab === 'website') return 'App Tạo Website 3D';
    return 'Chức năng này';
  };

  const modalContent = (
    <div className={`relative w-full max-w-6xl bg-[#0a0a16] border-2 border-amber-500/50 rounded-[2rem] md:rounded-[2.5rem] p-5 sm:p-8 md:p-12 shadow-[0_0_80px_rgba(245,158,11,0.25)] ${inline ? 'my-4 md:my-6' : 'my-6 md:my-10'}`}>
      
      {/* Ambient Top Glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[500px] h-40 bg-gradient-to-r from-amber-500 via-purple-600 to-cyan-500 blur-[100px] opacity-25 pointer-events-none"></div>

      {/* Close Button */}
      <button
        onClick={onClose}
        className="absolute top-5 right-5 sm:top-7 sm:right-7 p-2.5 sm:p-3 rounded-full bg-white/5 border border-white/10 text-gray-400 hover:text-white hover:bg-white/10 transition-all z-30 cursor-pointer shadow-lg"
        title="Đóng cửa sổ mua gói"
      >
        <X size={20} />
      </button>

        {/* NỘI DUNG MUA GÓI & THANH TOÁN (TÁCH BIỆT RÕ RÀNG, KHÔNG BỊ CHỒNG CHÉO) */}
        <div className="text-center space-y-3 relative z-10 mb-8 pt-1">
          {blockedTab && (
            <div className="max-w-2xl mx-auto mb-3 p-3.5 rounded-2xl bg-gradient-to-r from-rose-950/90 via-purple-950/90 to-amber-950/80 border border-amber-400/60 text-xs sm:text-sm text-amber-100 font-semibold leading-relaxed shadow-lg">
              🔥 Bạn đã trải nghiệm xong <strong className="text-amber-300">1 lượt miễn phí của {getTabName(blockedTab)}</strong>! Đừng để ý tưởng triệu đô bị gián đoạn — <strong className="text-cyan-300">nâng cấp ngay hôm nay</strong> để mở khóa tạo <strong>KHÔNG GIỚI HẠN 1.000+ App AI, Ảnh 8K &amp; Website 3D</strong>, thanh toán SePay tự động kích hoạt sau 3 giây!
            </div>
          )}
          <p className="text-amber-400 font-bold text-xs md:text-sm uppercase tracking-[0.3em]">
            CHỌN GÓI PHÙ HỢP VỚI BẠN
          </p>

          <h2 className="text-2xl md:text-5xl font-black text-white tracking-tight leading-tight">
            Đầu tư 1 lần – <span className="bg-gradient-to-r from-amber-300 via-amber-400 to-yellow-500 bg-clip-text text-transparent">Sở hữu trọn đời</span>
          </h2>

          {/* Policy Badges */}
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <span className="px-4 py-1.5 rounded-full bg-indigo-950/80 border border-indigo-500/40 text-indigo-300 text-xs font-semibold shadow-sm">
              Thanh toán 1 lần duy nhất
            </span>
            <span className="px-4 py-1.5 rounded-full bg-indigo-950/80 border border-indigo-500/40 text-indigo-300 text-xs font-semibold shadow-sm">
              Sở hữu trọn đời
            </span>
            <span className="px-4 py-1.5 rounded-full bg-indigo-950/80 border border-indigo-500/40 text-indigo-300 text-xs font-semibold shadow-sm">
              Không phí ẩn
            </span>
          </div>

          {/* COUNTDOWN TIMER FLASH SALE BANNER */}
          <div className="bg-gradient-to-r from-red-950/90 via-amber-950/90 to-red-950/90 border border-amber-500/60 rounded-2xl p-3.5 mt-4 max-w-2xl mx-auto flex items-center justify-between gap-3 shadow-[0_0_25px_rgba(245,158,11,0.2)]">
            <div className="flex items-center space-x-2.5 text-left">
              <Zap className="w-5 h-5 text-red-400 animate-pulse shrink-0" />
              <div>
                <span className="text-[10px] font-black text-red-300 uppercase tracking-wider bg-red-500/20 px-2 py-0.5 rounded border border-red-500/40">
                  GIẢM 67% + TẶNG KÈM KHOÁ HỌC $1,000
                </span>
                <p className="text-xs font-bold text-amber-200 mt-0.5">Thời gian ưu đãi mua ngay sắp kết thúc!</p>
              </div>
            </div>
            <div className="flex items-center space-x-1.5 bg-black/70 px-3 py-1.5 rounded-xl border border-amber-500/40 text-xs font-black text-amber-400 font-mono shrink-0">
              <Clock className="w-3.5 h-3.5 text-amber-400 animate-spin" style={{ animationDuration: '6s' }} />
              <span>
                {String(countdownTo22h.hours).padStart(2, '0')}:{String(countdownTo22h.minutes).padStart(2, '0')}:{String(countdownTo22h.seconds).padStart(2, '0')}
              </span>
            </div>
          </div>

          {blockedTab && (
            <div className="mt-4 p-4 rounded-2xl bg-red-950/60 border border-red-500/50 text-red-200 text-xs md:text-sm font-bold flex items-center justify-center gap-3 max-w-2xl mx-auto shadow-[0_0_30px_rgba(239,68,68,0.3)]">
              <ShieldAlert size={20} className="shrink-0 text-red-400 animate-pulse" />
              <span>
                Chính sách bảo mật: Bạn đã hết lượt tạo miễn phí bạn hãy năng cấp tài khoản để được sử dụng tạo nhiều công cụ hơn, Vui lòng đăng nhập lại tài khoản trước hoặc nâng cấp gói Pro/Siêu VIP Pro!
              </span>
            </div>
          )}
        </div>

        {/* Pricing Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 relative z-10 items-stretch mb-8">

          {/* 1. GÓI DÙNG THỬ */}
          <div className="p-6 md:p-7 rounded-3xl bg-[#0c0c16] border border-white/10 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div>
                <h3 className="text-xl font-bold text-white">Gói Dùng Thử</h3>
                <p className="text-xs text-gray-400 mt-1">Trải nghiệm sức mạnh tạo App & Web AI 1 chạm</p>
              </div>

              <div className="pt-2">
                <div className="text-3xl font-black text-white">Miễn phí</div>
                <p className="text-xs text-gray-400 mt-0.5">Dùng thử 10 App</p>
              </div>

              <div className="border-t border-white/10 pt-4 space-y-3 text-xs text-gray-300">
                <div className="flex items-start gap-2.5">
                  <Zap size={16} className="text-amber-400 shrink-0 mt-0.5" />
                  <span>Trải nghiệm tạo App 1 chạm thần tốc</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <Check size={16} className="text-green-400 shrink-0 mt-0.5" />
                  <span>Tạo 1 App Content (Tin tức/Blog/Ebook)</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <Check size={16} className="text-green-400 shrink-0 mt-0.5" />
                  <span>Tạo 1 App Hình ảnh & AI Art</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <Globe size={16} className="text-cyan-400 shrink-0 mt-0.5" />
                  <span>Trải nghiệm Tạo Website đơn giản</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <Check size={16} className="text-green-400 shrink-0 mt-0.5" />
                  <span>Công cụ No-Code kéo thả trực quan</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <Sparkles size={16} className="text-purple-400 shrink-0 mt-0.5" />
                  <span>Tự động tối ưu giao diện UX/UI</span>
                </div>
              </div>
            </div>

            <button
              onClick={() => {
                onUpdateUser(emailInput || 'user@gmail.com', 'free');
                onClose();
              }}
              className="w-full py-3.5 rounded-xl bg-indigo-900/40 hover:bg-indigo-900/60 border border-indigo-500/30 text-indigo-200 text-xs font-bold transition-all flex items-center justify-center gap-2"
            >
              <span>{currentTier === 'free' ? 'Đang Sử Dụng' : 'Trải nghiệm miễn phí'}</span>
              <ArrowRight size={14} />
            </button>
          </div>

          {/* 2. GÓI PRO (BEST SELLER) */}
          <div className="relative p-6 md:p-7 rounded-3xl bg-[#0c0d1c] border-2 border-amber-500 shadow-[0_0_40px_rgba(245,158,11,0.25)] flex flex-col justify-between space-y-6">
            
            {/* BEST SELLER BADGE */}
            <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-amber-500 text-black px-4 py-1 rounded-full font-black text-[10px] uppercase tracking-wider shadow-[0_0_15px_rgba(245,158,11,0.8)] shrink-0 whitespace-nowrap">
              BEST SELLER - NÊN CHỌN
            </div>

            <div className="space-y-4 pt-1">
              <div>
                <h3 className="text-xl font-bold text-amber-400">Gói Pro</h3>
                <p className="text-xs text-gray-400 mt-1">Sức mạnh bứt phá - Bán hàng & Tự động hóa</p>
              </div>

              <div className="pt-2">
                <div className="flex items-center space-x-2">
                  <span className="text-sm font-semibold text-gray-400 line-through">
                    {proPlan.formattedOriginalPrice || `${(proPlan.originalPrice || proPlan.price * 3).toLocaleString('vi-VN')}đ`}
                  </span>
                  <span className="bg-red-500/20 text-red-400 border border-red-500/40 text-[10px] font-black px-1.5 py-0.5 rounded">
                    -{proPlan.discountPercentage || 67}%
                  </span>
                </div>
                <div className="text-3xl font-black text-white">{proPlan.formattedPrice}</div>
                <p className="text-xs text-gray-400 mt-0.5">Sở hữu trọn đời</p>
              </div>

              <div className="border-t border-amber-500/20 pt-4 space-y-3 text-xs text-gray-200">
                <div className="flex items-start gap-2.5">
                  <Zap size={16} className="text-amber-400 shrink-0 mt-0.5" />
                  <span>Tạo App Content (Nội dung, Blog, Ebook, Tin tức, AI)</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <Check size={16} className="text-amber-400 shrink-0 mt-0.5" />
                  <span>Tạo App Hình Ảnh & AI Art (Thiết kế đồ họa, Ảnh AI)</span>
                </div>
                <div className="flex items-start gap-2.5 text-red-400">
                  <XCircle size={16} className="shrink-0 mt-0.5" />
                  <span>Không bao gồm tính năng tạo Website</span>
                </div>

                <div className="flex items-start gap-2.5">
                  <Check size={16} className="text-green-400 shrink-0 mt-0.5" />
                  <span>Giảm 90% chi phí Marketing, IT & Vận hành</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <Check size={16} className="text-green-400 shrink-0 mt-0.5" />
                  <span>Xây dựng cộng đồng hàng chục nghìn khách hàng tiềm năng MIỄN PHÍ</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <Check size={16} className="text-green-400 shrink-0 mt-0.5" />
                  <span>Phù hợp Doanh nghiệp, Cá nhân kinh doanh, Dân SEO, Startup & Dân văn phòng</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <Check size={16} className="text-green-400 shrink-0 mt-0.5" />
                  <span>Tạo bất kỳ App nào bạn thích hỗ trợ công việc & kinh doanh</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <ShieldCheck size={16} className="text-cyan-400 shrink-0 mt-0.5" />
                  <span>Tích hợp cổng thanh toán tự động MoMo, VCB, Visa 24/7</span>
                </div>
                <div className="flex items-start gap-2.5 p-2 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-300 font-medium">
                  <Gift size={16} className="text-amber-400 shrink-0 mt-0.5" />
                  <span>QUÀ TẶNG SIÊU VIP: Đào tạo & Kèm 1:1 trực tiếp trị giá $1,000 trở thành Chuyên Gia Tạo App</span>
                </div>
              </div>
            </div>

            <button
              onClick={() => {
                setSepayPlan('pro');
              }}
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 hover:brightness-110 text-black font-black text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(245,158,11,0.5)]"
            >
              <QrCode size={16} />
              <span>{currentTier === 'pro' ? 'Đã Sở Hữu Gói Pro' : 'Sở Hữu Ngay Gói Pro'}</span>
              <ArrowRight size={14} />
            </button>
          </div>

          {/* 3. GÓI SIÊU VIP PRO */}
          <div className="p-6 md:p-7 rounded-3xl bg-[#0c0c16] border border-white/10 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div>
                <h3 className="text-xl font-bold text-white">Gói Siêu VIP Pro</h3>
                <p className="text-xs text-gray-400 mt-1">Hệ sinh thái Toàn Năng - Đỉnh Cao App + Website Đa Ngành</p>
              </div>

              <div className="pt-2">
                <div className="flex items-center space-x-2">
                  <span className="text-sm font-semibold text-gray-400 line-through">
                    {superVipPlan.formattedOriginalPrice || `${(superVipPlan.originalPrice || superVipPlan.price * 3).toLocaleString('vi-VN')}đ`}
                  </span>
                  <span className="bg-red-500/20 text-red-400 border border-red-500/40 text-[10px] font-black px-1.5 py-0.5 rounded">
                    -{superVipPlan.discountPercentage || 67}%
                  </span>
                </div>
                <div className="text-3xl font-black text-white">{superVipPlan.formattedPrice}</div>
                <p className="text-xs text-gray-400 mt-0.5">Sở hữu trọn đời</p>
              </div>

              <div className="border-t border-white/10 pt-4 space-y-3 text-xs text-gray-200">
                <div className="flex items-start gap-2.5 text-amber-400 font-bold">
                  <Flame size={16} className="shrink-0 mt-0.5" />
                  <span>Bao gồm TOÀN BỘ quyền lợi đỉnh cao của Gói Pro</span>
                </div>
                <div className="flex items-start gap-2.5 text-cyan-300 font-semibold">
                  <Globe size={16} className="text-cyan-400 shrink-0 mt-0.5" />
                  <span>NẠP ĐẦY ĐỦ TÍNH NĂNG TẠO WEBSITE SIÊU VIP PRO (Tạo Web bán hàng, Landing Page, E-commerce 1 chạm)</span>
                </div>

                <div className="flex items-start gap-2.5">
                  <Check size={16} className="text-green-400 shrink-0 mt-0.5" />
                  <span>Giảm 90% chi phí Marketing, IT, Dev & Đốt tiền Quảng cáo</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <Rocket size={16} className="text-purple-400 shrink-0 mt-0.5" />
                  <span>Xây dựng cộng đồng hàng chục nghìn người đúng chuẩn khách hàng tiềm năng 100% MIỄN PHÍ</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <Check size={16} className="text-green-400 shrink-0 mt-0.5" />
                  <span>Giải pháp số 1 cho Doanh nghiệp, Cá nhân kinh doanh, Dân SEO, Startup & Dân văn phòng</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <Check size={16} className="text-green-400 shrink-0 mt-0.5" />
                  <span>Tự do sáng tạo & sở hữu bất kỳ App + Website đa ngành nghề nào bạn thích</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <Sparkles size={16} className="text-indigo-400 shrink-0 mt-0.5" />
                  <span>Tích hợp Trí tuệ nhân tạo AI cao cấp tự động làm việc & chốt đơn 24/7</span>
                </div>
                <div className="flex items-start gap-2.5 p-2 rounded-lg bg-purple-900/30 border border-purple-500/40 text-purple-200 font-medium">
                  <Gift size={16} className="text-amber-400 shrink-0 mt-0.5" />
                  <span>QUÀ TẶNG SIÊU VIP: Đào tạo & Kèm 1:1 trực tiếp từ Chuyên gia (Trị giá $1,000) - Cam kết giúp bạn trở thành Chuyên Gia Tạo App & Web thống lĩnh thị trường!</span>
                </div>
              </div>
            </div>

            <button
              onClick={() => {
                setSepayPlan('super_vip');
              }}
              className="w-full py-3.5 rounded-xl bg-indigo-900/60 hover:bg-indigo-800/80 border border-indigo-500/50 text-white font-bold text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 shadow-lg hover:border-amber-400/50"
            >
              <QrCode size={16} className="text-amber-400" />
              <span>{currentTier === 'super_vip' ? 'Đã Sở Hữu Siêu VIP Pro' : 'Sở Hữu Ngay Siêu VIP Pro'}</span>
              <ArrowRight size={14} />
            </button>
          </div>

        </div>



        {/* Footer Note */}
        <div className="mt-8 text-center text-xs font-mono text-gray-500">
          * Mọi giao dịch nâng cấp tài khoản đều được bảo hộ sở hữu trọn đời. Cổng Tự động quét VietQR & nâng cấp ngay lập tức.
        </div>
      </div>
  );

  const sepayModal = null;

  if (inline) {
    return (
      <div className="w-full flex flex-col items-center animate-fadeIn">
        {modalContent}
        {sepayModal}
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[99999] bg-[#040409]/95 backdrop-blur-3xl flex items-start justify-center p-3 sm:p-6 md:p-8 pt-10 md:pt-16 pb-16 overflow-y-auto animate-fadeIn">
      {modalContent}
      {sepayModal}
    </div>
  );
};

