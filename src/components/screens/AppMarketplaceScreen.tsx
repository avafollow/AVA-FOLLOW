import React, { useState } from 'react';
import {
  ShoppingBag,
  Sparkles,
  Star,
  Download,
  Check,
  Coins,
  Key,
  Layers,
  Cpu,
  Video,
  TrendingUp,
  Search,
  Copy,
  CheckCircle2,
  X,
  QrCode,
  FileText,
  Wallet,
  ShieldCheck,
  ExternalLink
} from 'lucide-react';
import { useTikTokApp } from '../../context/TikTokAppContext';
import { SoftwareAppItem, AppLicensePurchase } from '../../types';
import { FeatureGuideTooltip } from '../common/FeatureGuideTooltip';

export const AppMarketplaceScreen: React.FC<{ darkMode: boolean }> = ({ darkMode }) => {
  const {
    user,
    affiliateData,
    softwareApps,
    buySoftwareApp,
    myAppLicenses,
    openDeposit,
    openSepayModal
  } = useTikTokApp();

  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedAppForDetail, setSelectedAppForDetail] = useState<SoftwareAppItem | null>(null);
  const [selectedAppForPurchase, setSelectedAppForPurchase] = useState<SoftwareAppItem | null>(null);
  const [checkoutMethod, setCheckoutMethod] = useState<'sepay' | 'coins' | 'affiliate'>('sepay');
  const [purchasedLicenseResult, setPurchasedLicenseResult] = useState<AppLicensePurchase | null>(null);
  const [copiedKey, setCopiedKey] = useState(false);
  const [activeTab, setActiveTab] = useState<'catalog' | 'my_licenses'>('catalog');

  // Chỉ hiển thị các App đang được Admin MỞ BÁN (ẩn các app có isHidden === true)
  const visibleApps = softwareApps.filter((a) => !a.isHidden);
  const affBalanceVnd = user.affiliateBalanceVND ?? (affiliateData.availableCommissionVND ?? 0);

  const CATEGORIES = [
    { id: 'all', label: `Tất Cả (${visibleApps.length})`, icon: Sparkles },
    { id: 'ai_script', label: 'AI Kịch Bản & Giọng Đọc', icon: Cpu },
    { id: 'video_tools', label: 'Xử Lý Video 4K & Audio', icon: Video },
    { id: 'analytics', label: 'Soi Đối Thủ & Trend', icon: TrendingUp },
    { id: 'tiktok_shop', label: 'TikTok Shop & Live', icon: ShoppingBag },
    { id: 'growth_auto', label: 'Tự Động Hóa & Đa Kênh', icon: Layers }
  ];

  const filteredApps = visibleApps.filter((app) => {
    if (activeCategory !== 'all' && app.category !== activeCategory) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        app.title.toLowerCase().includes(q) ||
        app.description.toLowerCase().includes(q) ||
        (app.articleContent || '').toLowerCase().includes(q) ||
        app.tag.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const openUnifiedCheckout = (app: SoftwareAppItem, defaultMethod: 'sepay' | 'coins' | 'affiliate' = 'sepay') => {
    setCheckoutMethod(defaultMethod);
    setSelectedAppForPurchase(app);
  };

  const handleProceedCheckout = (app: SoftwareAppItem) => {
    if (checkoutMethod === 'sepay') {
      setSelectedAppForPurchase(null);
      openSepayModal({
        id: `AVAAPP_${app.id}`,
        title: `Bản Quyền Trọn Đời: ${app.title} (${app.version})`,
        category: 'software_app',
        amountVnd: app.priceXu,
        badge: 'BẢN QUYỀN TRỌN ĐỜI • CẤP KEY NGAY',
        metadata: { appId: app.id }
      });
      return;
    }

    if (checkoutMethod === 'affiliate') {
      const license = buySoftwareApp(app.id, 'affiliate');
      if (license) {
        setSelectedAppForPurchase(null);
        setPurchasedLicenseResult(license);
      }
      return;
    }

    const license = buySoftwareApp(app.id, 'coins');
    if (license) {
      setSelectedAppForPurchase(null);
      setPurchasedLicenseResult(license);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedKey(true);
    setTimeout(() => setCopiedKey(false), 2000);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12 animate-in fade-in duration-300">
      {/* Top Banner Hero */}
      <div className="relative overflow-hidden rounded-3xl p-6 sm:p-8 bg-gradient-to-br from-indigo-950/90 via-slate-900 to-purple-950/90 border border-purple-500/30 shadow-2xl">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-3 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30 text-xs font-bold font-mono">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                KHO APP KIẾM TIỀN & PHẦN MỀM XÂY KÊNH AVA FOLLOW
              </span>
              <FeatureGuideTooltip
                title="Kho App Kiếm Tiền & Thanh Toán Đa Kênh"
                description="Sở hữu trọn đời các phần mềm AI, công cụ video 4K, tự động hóa đa kênh. Thanh toán linh hoạt qua SePay VietQR 24/7, Ví Xu AVA hoặc Số dư Hoa hồng Affiliate."
                steps={[
                  'Bước 1: Xem Banner, Bài viết chi tiết & Tính năng nổi bật của từng App theo hàng ngang',
                  'Bước 2: Chọn Thanh toán SePay VietQR 24/7, Ví Xu hoặc Hoa hồng Affiliate',
                  'Bước 3: Nhận ngay License Key bản quyền trọn đời và link tải trực tiếp'
                ]}
                tips="1 Xu = 1 VNĐ. Khi thành viên bạn giới thiệu mua App qua SePay, bạn nhận ngay 20% - 35% hoa hồng Affiliate!"
                badge="Bản Quyền Trọn Đời"
                placement="bottom"
              />
            </div>

            <h1 className="text-2xl sm:text-4xl font-black text-white leading-tight font-display">
              Kho App Kiếm Tiền & Phần Mềm Xây Kênh Chuyên Nghiệp
            </h1>

            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed font-sans">
              Mỗi phần mềm đi kèm Banner giới thiệu, bài viết hướng dẫn chuyên sâu và cổng thanh toán tự động (SePay VietQR 24/7, Ví Xu AVA & Hoa hồng Affiliate). Kích hoạt License Key ngay lập tức.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                onClick={openDeposit}
                className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 text-white text-xs font-bold flex items-center gap-2 shadow-lg shadow-emerald-900/30 active:scale-95 transition-all cursor-pointer"
              >
                <QrCode className="w-4 h-4" />
                <span>Nạp Xu Qua SePay VietQR (Tự Động 24/7)</span>
              </button>
            </div>
          </div>

          {/* User Wallet Summary Box (Hiển thị tổng Xu mua App = Ví Xu Nạp + Ví Làm Nhiệm Vụ) */}
          <div className="p-5 rounded-2xl bg-black/60 border border-cyan-500/45 space-y-2 text-center shrink-0 min-w-[250px]">
            <span className="text-[10px] text-cyan-300 font-mono uppercase tracking-wider font-bold block">
              Xu Khả Dụng Mua App (1 Xu = 1đ)
            </span>
            <div className="text-2xl sm:text-3xl font-black text-cyan-300 font-mono">
              {((user.depositCoins ?? 0) + (user.missionCoins ?? 0)).toLocaleString()} <span className="text-sm text-amber-300 font-sans">Xu</span>
            </div>
            <p className="text-[10px] text-slate-300 font-mono">
              Ví Xu Nạp: <strong className="text-cyan-300">{(user.depositCoins ?? 0).toLocaleString()}</strong> • Ví NV: <strong className="text-emerald-300">{(user.missionCoins ?? 0).toLocaleString()}</strong>
            </p>
            <p className="text-[11px] text-slate-300 font-mono">
              Hoa hồng Affiliate: <strong className="text-emerald-400">{affBalanceVnd.toLocaleString()}đ</strong>
            </p>
            <p className="text-[10px] text-amber-300/90 font-mono">
              ✓ Ưu tiên trừ Ví Xu Nạp (không rút) trước • Tái dùng Xu NV
            </p>
            <div className="pt-2 border-t border-white/10 flex flex-col gap-1.5">
              <button
                onClick={openDeposit}
                className="w-full py-1.5 px-3 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/30 text-[11px] font-bold transition-all flex items-center justify-center gap-1 cursor-pointer"
              >
                <Coins className="w-3.5 h-3.5 text-emerald-400" />
                <span>Nạp Thêm Vào Ví Xu Nạp</span>
              </button>
              <span className="text-[9px] text-slate-400 font-mono">Tỷ giá chuẩn: 1 Xu = 1 VNĐ</span>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Tabs: Catalog vs My Licenses */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveTab('catalog')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'catalog'
                ? 'bg-purple-600 text-white shadow-lg shadow-purple-900/40'
                : 'bg-slate-900 text-slate-400 hover:text-white'
            }`}
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Kho App Đang Mở Bán ({visibleApps.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('my_licenses')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'my_licenses'
                ? 'bg-purple-600 text-white shadow-lg shadow-purple-900/40'
                : 'bg-slate-900 text-slate-400 hover:text-white'
            }`}
          >
            <Key className="w-4 h-4" />
            <span>Bản Quyền Đã Mua ({myAppLicenses.length})</span>
          </button>
        </div>
      </div>

      {activeTab === 'catalog' ? (
        <div className="space-y-6">
          {/* Categories Bar & Search */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar text-xs">
              {CATEGORIES.map((cat) => {
                const Icon = cat.icon;
                const isActive = activeCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    onClick={() => setActiveCategory(cat.id)}
                    className={`px-3.5 py-2 rounded-xl font-bold whitespace-nowrap transition-all flex items-center gap-2 cursor-pointer ${
                      isActive
                        ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md'
                        : 'bg-slate-900/80 text-slate-400 hover:text-white border border-slate-800'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{cat.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="w-full md:w-72 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Tìm phần mềm, bài viết, tiện ích..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-9 pr-4 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-purple-500"
              />
            </div>
          </div>

          {/* HORIZONTAL SHOWCASE APP CARDS (Sắp xếp theo HÀNG NGANG: Banner + Bài Viết + Cổng Thanh Toán) */}
          {filteredApps.length === 0 ? (
            <div className="p-12 text-center rounded-3xl bg-slate-900/80 border border-white/10 space-y-2">
              <Cpu className="w-10 h-10 text-slate-500 mx-auto" />
              <div className="text-sm font-bold text-white">Hiện chưa có ứng dụng nào đang mở bán trong mục này</div>
              <p className="text-xs text-slate-400">Admin có thể mở bán hoặc thêm ứng dụng mới trong trang Quản Trị Kho App Kiếm Tiền.</p>
            </div>
          ) : (
            <div className="space-y-5">
              {filteredApps.map((app) => {
                const isOwned = myAppLicenses.some((lic) => lic.appId === app.id);
                const ownedLicense = myAppLicenses.find((lic) => lic.appId === app.id);
                const bannerSrc = app.bannerImage || app.thumbnail;

                return (
                  <article
                    key={app.id}
                    className={`rounded-3xl border overflow-hidden shadow-2xl transition-all duration-200 hover:border-purple-500/55 flex flex-col lg:flex-row ${
                      darkMode ? 'bg-[#0D111E] border-white/10' : 'bg-white border-slate-200'
                    }`}
                  >
                    {/* CỘT 1 (TRÁI): ẢNH BANNER NGANG LỚN */}
                    <div className="relative lg:w-[340px] xl:w-[380px] h-52 lg:h-auto shrink-0 overflow-hidden bg-slate-950">
                      <img
                        src={bannerSrc}
                        alt={app.title}
                        className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src =
                            'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&auto=format&fit=crop&q=80';
                        }}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-black/35" />

                      <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 flex-wrap">
                        <span className="px-2.5 py-1 rounded-full bg-black/80 backdrop-blur-md text-[10px] font-mono font-bold text-amber-400 border border-amber-500/40">
                          {app.tag}
                        </span>
                        <div className="flex items-center gap-1.5">
                          {app.badge && (
                            <span className="px-2.5 py-1 rounded-full bg-rose-600/95 text-[10px] font-mono font-black text-white shadow">
                              {app.badge}
                            </span>
                          )}
                          <span className="px-2 py-1 rounded-full bg-purple-600/90 text-[10px] font-mono font-bold text-white">
                            {app.version}
                          </span>
                        </div>
                      </div>

                      <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-xs font-mono text-slate-200">
                        <span className="flex items-center gap-1 text-amber-400 font-bold bg-black/60 px-2 py-1 rounded-lg">
                          <Star className="w-3.5 h-3.5 fill-amber-400" /> {app.rating} ({app.reviewCount})
                        </span>
                        <span className="flex items-center gap-1 text-cyan-300 bg-black/60 px-2 py-1 rounded-lg">
                          <Download className="w-3.5 h-3.5" /> {(app.downloadsCount || 0).toLocaleString()} lượt tải
                        </span>
                      </div>
                    </div>

                    {/* CỘT 2 (GIỮA): BÀI VIẾT GIỚI THIỆU & TÍNH NĂNG CHI TIẾT */}
                    <div className="flex-1 p-5 sm:p-6 flex flex-col justify-between gap-4 min-w-0">
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[11px] text-purple-400 font-mono font-bold uppercase tracking-wider">
                            {app.developer}
                          </span>
                          <div className="flex flex-wrap gap-1">
                            {(app.platformCompatibility || ['Windows', 'macOS', 'Web']).map((os, idx) => (
                              <span
                                key={idx}
                                className="px-2 py-0.5 rounded-md bg-white/5 border border-white/10 text-[10px] font-mono text-slate-300"
                              >
                                {os}
                              </span>
                            ))}
                          </div>
                        </div>

                        <h2 className="text-lg sm:text-xl font-black text-white font-display leading-snug">
                          {app.title}
                        </h2>

                        {/* Bài viết chi tiết sản phẩm */}
                        <div className="p-3.5 rounded-2xl bg-black/30 border border-white/5 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] font-mono font-bold text-cyan-300 uppercase flex items-center gap-1.5">
                              <FileText className="w-3.5 h-3.5" /> Bài Viết Giới Thiệu Phần Mềm
                            </span>
                            <button
                              type="button"
                              onClick={() => setSelectedAppForDetail(app)}
                              className="text-[11px] font-bold text-purple-300 hover:text-purple-200 underline cursor-pointer"
                            >
                              Đọc toàn bộ bài viết →
                            </button>
                          </div>
                          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed whitespace-pre-line line-clamp-3">
                            {app.articleContent || app.description}
                          </p>
                        </div>

                        {/* Danh sách tính năng nổi bật theo hàng ngang 2 cột */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                          {(app.highlights || app.features || []).slice(0, 4).map((h, i) => (
                            <div key={i} className="flex items-start gap-2 text-xs text-slate-200">
                              <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                              <span className="leading-snug">{h}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* CỘT 3 (PHẢI): KHỐI GIÁ BÁN & THANH TOÁN ĐA CỔNG */}
                    <div className="lg:w-[270px] xl:w-[290px] shrink-0 p-5 sm:p-6 bg-gradient-to-b from-purple-950/35 to-slate-950/85 border-t lg:border-t-0 lg:border-l border-white/10 flex flex-col justify-between gap-4">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-mono uppercase text-slate-400">Giá Bản Quyền</span>
                          <span className="text-[10px] text-emerald-300 font-bold bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 rounded-full">
                            Trọn đời
                          </span>
                        </div>
                        <div className="text-2xl font-black text-amber-400 font-mono leading-none">
                          {app.priceXu.toLocaleString()} <span className="text-sm">Xu</span>
                        </div>
                        <div className="text-xs text-slate-300 font-mono">
                          ≈ <strong className="text-emerald-400">{app.fiatPriceVND || `${app.priceXu.toLocaleString()}đ`}</strong>
                        </div>
                        <div className="flex items-center gap-1.5 text-[10px] text-cyan-300 font-mono pt-1">
                          <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                          <span>Cấp License Key & Link tải ngay lập tức</span>
                        </div>
                      </div>

                      {isOwned && ownedLicense ? (
                        <div className="space-y-2.5">
                          <div className="py-2 px-3 rounded-xl bg-emerald-500/15 text-emerald-300 border border-emerald-500/35 text-xs font-bold text-center flex items-center justify-center gap-1.5">
                            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                            <span>Đã Sở Hữu Bản Quyền</span>
                          </div>
                          <div className="p-2 rounded-xl bg-black/50 border border-cyan-500/30 text-center font-mono text-[11px] text-cyan-300 break-all">
                            {ownedLicense.licenseKey}
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => copyToClipboard(ownedLicense.licenseKey)}
                              className="py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                            >
                              <Copy className="w-3.5 h-3.5" />
                              <span>Copy Key</span>
                            </button>
                            <a
                              href={ownedLicense.downloadUrl || app.downloadUrl || '#'}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold flex items-center justify-center gap-1"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>Tải App</span>
                            </a>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <button
                            type="button"
                            onClick={() => openUnifiedCheckout(app, 'sepay')}
                            className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-red-600 via-rose-600 to-amber-500 hover:from-red-500 hover:to-amber-400 text-white font-black text-xs shadow-lg shadow-rose-950/50 flex items-center justify-center gap-1.5 transition-all cursor-pointer font-mono"
                          >
                            <QrCode className="w-4 h-4" />
                            <span>MUA NGAY • SEPAY VIETQR</span>
                          </button>

                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => openUnifiedCheckout(app, 'coins')}
                              className="py-2 px-2 rounded-xl bg-purple-600/25 hover:bg-purple-600/45 text-purple-200 border border-purple-500/40 font-bold text-[11px] flex items-center justify-center gap-1 transition-all cursor-pointer"
                            >
                              <Coins className="w-3.5 h-3.5" />
                              <span>Ví Xu</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => openUnifiedCheckout(app, 'affiliate')}
                              className="py-2 px-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/35 font-bold text-[11px] flex items-center justify-center gap-1 transition-all cursor-pointer"
                            >
                              <Wallet className="w-3.5 h-3.5" />
                              <span>Hoa Hồng</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* My Licenses Tab */
        <div className="p-6 rounded-3xl bg-[#0D111E] border border-white/10 space-y-4 shadow-xl">
          <h3 className="text-base font-bold text-white font-display flex items-center gap-2">
            <Key className="w-5 h-5 text-purple-400" />
            Danh Sách License Key Bản Quyền Của Bạn ({myAppLicenses.length} Phần Mềm)
          </h3>

          {myAppLicenses.length === 0 ? (
            <div className="p-12 text-center bg-slate-900/50 rounded-2xl border border-slate-800">
              <Key className="w-12 h-12 text-slate-600 mx-auto mb-3" />
              <h4 className="text-sm font-bold text-white">Bạn chưa mua bản quyền phần mềm nào</h4>
              <p className="text-xs text-slate-400 mt-1">
                Khám phá kho phần mềm ở tab bên cạnh và thanh toán nhanh bằng SePay VietQR, Ví Xu hoặc Hoa hồng Affiliate.
              </p>
              <button
                onClick={() => setActiveTab('catalog')}
                className="mt-4 px-4 py-2 rounded-xl bg-purple-600 text-white text-xs font-bold cursor-pointer"
              >
                Khám Phá Kho Phần Mềm
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {myAppLicenses.map((lic) => (
                <div
                  key={lic.id}
                  className="p-4 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <span className="text-sm font-bold text-white font-display">{lic.appTitle}</span>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs font-bold text-cyan-400 bg-cyan-500/10 px-2.5 py-1 rounded-lg border border-cyan-500/20">
                        {lic.licenseKey}
                      </span>
                      <button
                        onClick={() => copyToClipboard(lic.licenseKey)}
                        className="text-[11px] text-slate-300 hover:text-white flex items-center gap-1 cursor-pointer"
                      >
                        <Copy className="w-3 h-3" />
                        <span>{copiedKey ? 'Đã sao chép' : 'Sao chép Key'}</span>
                      </button>
                    </div>
                    <div className="text-[10px] text-slate-500 font-mono">Ngày kích hoạt: {lic.purchasedAt}</div>
                  </div>

                  <div className="flex items-center gap-3 self-end sm:self-auto">
                    <div className="text-right text-[11px] font-mono text-slate-400">
                      <div>
                        Thời hạn: <strong className="text-emerald-400">{lic.expiryDate}</strong>
                      </div>
                      <div>Đã thanh toán: {(lic.xuPaid || 0).toLocaleString()}đ</div>
                    </div>
                    <a
                      href={lic.downloadUrl || '#'}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Tải Bộ Cài</span>
                    </a>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* MODAL ĐỌC BÀI VIẾT CHI TIẾT SẢN PHẨM */}
      {selectedAppForDetail && (
        <div className="fixed inset-0 z-[9998] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto modal-scroll-container rounded-3xl bg-[#0D111E] border border-purple-500/40 shadow-2xl">
            <div className="relative h-56 sm:h-64 overflow-hidden">
              <img
                src={selectedAppForDetail.bannerImage || selectedAppForDetail.thumbnail}
                alt={selectedAppForDetail.title}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0D111E] via-black/40 to-transparent" />
              <button
                onClick={() => setSelectedAppForDetail(null)}
                className="absolute top-4 right-4 p-2 rounded-full bg-black/70 text-white hover:bg-black cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
              <div className="absolute bottom-4 left-6 right-6">
                <span className="text-xs font-mono text-purple-300 font-bold uppercase">{selectedAppForDetail.developer} • {selectedAppForDetail.version}</span>
                <h2 className="text-xl sm:text-2xl font-black text-white font-display mt-1">{selectedAppForDetail.title}</h2>
              </div>
            </div>

            <div className="p-6 space-y-5">
              <div className="prose prose-invert max-w-none text-sm text-slate-200 leading-relaxed whitespace-pre-line">
                {selectedAppForDetail.articleContent || selectedAppForDetail.description}
              </div>

              {(selectedAppForDetail.highlights?.length || selectedAppForDetail.features?.length) > 0 && (
                <div className="p-4 rounded-2xl bg-slate-900/80 border border-white/10 space-y-2.5">
                  <div className="text-xs font-bold text-cyan-300 uppercase font-mono">Tính Năng Nổi Bật & Quyền Lợi</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {[...(selectedAppForDetail.highlights || []), ...(selectedAppForDetail.features || [])]
                      .filter((v, i, arr) => v && arr.indexOf(v) === i)
                      .map((f, idx) => (
                        <div key={idx} className="flex items-start gap-2 text-xs text-slate-200">
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                          <span>{f}</span>
                        </div>
                      ))}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-white/10">
                <div>
                  <div className="text-[11px] text-slate-400 font-mono">Giá bản quyền trọn đời</div>
                  <div className="text-xl font-black text-amber-400 font-mono">
                    {selectedAppForDetail.priceXu.toLocaleString()} Xu ({selectedAppForDetail.fiatPriceVND || `${selectedAppForDetail.priceXu.toLocaleString()}đ`})
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const target = selectedAppForDetail;
                    setSelectedAppForDetail(null);
                    openUnifiedCheckout(target, 'sepay');
                  }}
                  className="px-6 py-3 rounded-2xl bg-gradient-to-r from-red-600 via-rose-600 to-amber-500 text-white font-black text-xs font-mono shadow-lg cursor-pointer"
                >
                  Tiến Hành Thanh Toán Ngay →
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL THANH TOÁN ĐA PHƯƠNG THỨC (CHUẨN ĐỒNG BỘ NHƯ GÓI TĂNG TRƯỞNG) */}
      {selectedAppForPurchase && (
        <div className="fixed inset-0 z-[9998] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-3xl bg-[#0D111E] border border-purple-500/40 p-6 space-y-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[10px] font-mono text-purple-300 uppercase font-bold">Thanh Toán Bản Quyền Phần Mềm</span>
                <h3 className="text-lg font-black text-white font-display mt-0.5">{selectedAppForPurchase.title}</h3>
              </div>
              <button
                onClick={() => setSelectedAppForPurchase(null)}
                className="p-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 rounded-2xl bg-slate-900/90 border border-white/10 flex items-center justify-between">
              <div className="text-xs text-slate-300">
                <div>Bản quyền: <strong className="text-emerald-400">Trọn đời ({selectedAppForPurchase.version})</strong></div>
                <div className="text-[11px] text-slate-400 mt-0.5">Nhận ngay License Key & link tải sau khi thanh toán</div>
              </div>
              <div className="text-right font-mono">
                <div className="text-lg font-black text-amber-400">{selectedAppForPurchase.priceXu.toLocaleString()}đ</div>
                <div className="text-[10px] text-slate-400">{selectedAppForPurchase.priceXu.toLocaleString()} Xu</div>
              </div>
            </div>

            {/* Chọn phương thức thanh toán */}
            <div className="space-y-2">
              <div className="text-xs font-bold text-slate-300">Chọn phương thức thanh toán:</div>

              <button
                type="button"
                onClick={() => setCheckoutMethod('sepay')}
                className={`w-full p-3.5 rounded-2xl border text-left flex items-center justify-between transition-all cursor-pointer ${
                  checkoutMethod === 'sepay'
                    ? 'bg-rose-500/15 border-rose-500/60 ring-1 ring-rose-500/40'
                    : 'bg-slate-900/70 border-white/10 hover:border-white/25'
                }`}
              >
                <div className="flex items-center gap-3">
                  <QrCode className="w-5 h-5 text-rose-400 shrink-0" />
                  <div>
                    <div className="text-xs font-black text-white">Chuyển Khoản Ngân Hàng SePay VietQR 24/7</div>
                    <div className="text-[11px] text-slate-400">Tự động cấp Key sau 3–10 giây • Không trừ Xu trong ví</div>
                  </div>
                </div>
                <span className="text-[10px] font-mono font-bold text-rose-300 bg-rose-500/20 px-2 py-0.5 rounded">Khuyên dùng</span>
              </button>

              <button
                type="button"
                onClick={() => setCheckoutMethod('coins')}
                className={`w-full p-3.5 rounded-2xl border text-left flex items-center justify-between transition-all cursor-pointer ${
                  checkoutMethod === 'coins'
                    ? 'bg-purple-500/15 border-purple-500/60 ring-1 ring-purple-500/40'
                    : 'bg-slate-900/70 border-white/10 hover:border-white/25'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Coins className="w-5 h-5 text-cyan-400 shrink-0" />
                  <div>
                    <div className="text-xs font-black text-white">Thanh Toán Bằng Xu (Ví Xu Nạp + Ví Làm Nhiệm Vụ)</div>
                    <div className="text-[11px] text-slate-400">
                      Khả dụng: <strong className="text-cyan-300">{((user.depositCoins ?? 0) + (user.missionCoins ?? 0)).toLocaleString()} Xu</strong> (Ưu tiên trừ Ví Xu Nạp trước)
                    </div>
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setCheckoutMethod('affiliate')}
                className={`w-full p-3.5 rounded-2xl border text-left flex items-center justify-between transition-all cursor-pointer ${
                  checkoutMethod === 'affiliate'
                    ? 'bg-emerald-500/15 border-emerald-500/60 ring-1 ring-emerald-500/40'
                    : 'bg-slate-900/70 border-white/10 hover:border-white/25'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Wallet className="w-5 h-5 text-emerald-400 shrink-0" />
                  <div>
                    <div className="text-xs font-black text-white">Thanh Toán Bằng Số Dư Hoa Hồng Affiliate</div>
                    <div className="text-[11px] text-slate-400">
                      Hoa hồng khả dụng: <strong className="text-emerald-300">{affBalanceVnd.toLocaleString()}đ</strong>
                    </div>
                  </div>
                </div>
              </button>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSelectedAppForPurchase(null)}
                className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 text-xs font-bold cursor-pointer"
              >
                Đóng
              </button>
              <button
                type="button"
                onClick={() => handleProceedCheckout(selectedAppForPurchase)}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-rose-600 hover:from-purple-500 hover:to-rose-500 text-white text-xs font-black shadow-lg cursor-pointer"
              >
                {checkoutMethod === 'sepay' ? 'Mở Mã QR SePay Thanh Toán →' : 'Xác Nhận Mua Bản Quyền Ngay'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL CẤP LICENSE KEY THÀNH CÔNG */}
      {purchasedLicenseResult && (
        <div className="fixed inset-0 z-[9999] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl bg-[#0D111E] border border-emerald-500/50 p-6 space-y-4 text-center shadow-2xl">
            <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto" />
            <h3 className="text-lg font-black text-white font-display">Kích Hoạt Bản Quyền Thành Công!</h3>
            <p className="text-xs text-slate-300">{purchasedLicenseResult.appTitle}</p>

            <div className="p-3.5 rounded-2xl bg-black/60 border border-cyan-500/40 font-mono text-sm font-black text-cyan-300 break-all">
              {purchasedLicenseResult.licenseKey}
            </div>

            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => copyToClipboard(purchasedLicenseResult.licenseKey)}
                className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>{copiedKey ? 'Đã Copy' : 'Copy Key'}</span>
              </button>
              <a
                href={purchasedLicenseResult.downloadUrl || '#'}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Tải Phần Mềm</span>
              </a>
            </div>

            <button
              type="button"
              onClick={() => setPurchasedLicenseResult(null)}
              className="w-full py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold cursor-pointer"
            >
              Hoàn Tất
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
