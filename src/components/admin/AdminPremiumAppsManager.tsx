import React, { useState } from 'react';
import {
  Crown,
  Sparkles,
  Package,
  Eye,
  EyeOff,
  CheckCircle2,
  Search,
  Unlock,
  Lock,
  DollarSign,
  Users,
  Trash2
} from 'lucide-react';
import { useTikTokApp } from '../../context/TikTokAppContext';
import { MARKETPLACE_APPS } from '../../data/appMarketplaceData';

export const AdminPremiumAppsManager: React.FC = () => {
  const {
    adminUsers,
    isAppMarketplaceHidden,
    toggleAppMarketplaceHidden,
    isAppDaVuTruHidden,
    toggleAppDaVuTruHidden,
    hiddenPremiumAppIds,
    togglePremiumAppHidden,
    multiversePricingPlans,
    updateMultiversePricingPlan,
    adminGrantMultiversePackage,
    adminGrantPremiumApp,
    adminRevokePremiumApp,
    showToast
  } = useTikTokApp();

  const [grantMode, setGrantMode] = useState<'multiverse_pkg' | 'single_app' | 'all_apps'>('multiverse_pkg');
  const [targetEmail, setTargetEmail] = useState<string>('');
  const [selectedTier, setSelectedTier] = useState<'super_vip' | 'pro' | 'free'>('super_vip');
  const [selectedAppId, setSelectedAppId] = useState<string>(MARKETPLACE_APPS[0]?.id || '');
  const [appSearch, setAppSearch] = useState<string>('');
  const [editingPlanPrice, setEditingPlanPrice] = useState<Record<string, string>>({});

  const visiblePremiumCount = MARKETPLACE_APPS.filter(a => !hiddenPremiumAppIds.includes(a.id)).length;

  const filteredCatalog = MARKETPLACE_APPS.filter(app => {
    if (!appSearch.trim()) return true;
    const q = appSearch.toLowerCase().trim();
    return (
      app.name.toLowerCase().includes(q) ||
      app.category.toLowerCase().includes(q) ||
      app.id.toLowerCase().includes(q)
    );
  });

  const handleGrantSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetEmail.trim() || !targetEmail.includes('@')) {
      showToast('⚠️ Vui lòng nhập hoặc chọn Gmail khách hàng hợp lệ!');
      return;
    }
    if (grantMode === 'multiverse_pkg') {
      adminGrantMultiversePackage(targetEmail, selectedTier);
    } else if (grantMode === 'single_app') {
      adminGrantPremiumApp(targetEmail, selectedAppId);
    } else {
      adminGrantPremiumApp(targetEmail, 'ALL');
    }
  };

  const grantedUsers = adminUsers.filter(
    u =>
      (u.multiverseVipTier && u.multiverseVipTier !== 'free') ||
      (Array.isArray(u.purchasedPremiumAppIds) && u.purchasedPremiumAppIds.length > 0)
  );

  return (
    <div className="space-y-6">
      {/* HEADER + QUICK TOGGLES FOR BOTH STORES */}
      <div className="p-5 sm:p-6 rounded-3xl bg-gradient-to-br from-[#130d2e] via-[#0f1329] to-[#0a0f1f] border-2 border-fuchsia-500/40 shadow-2xl space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-fuchsia-500/20 border border-fuchsia-400/40 text-fuchsia-300 text-[10px] font-mono font-black uppercase tracking-wider mb-2">
              <Crown className="w-3.5 h-3.5 text-amber-400" />
              <span>QUẢN TRỊ ĐỒNG BỘ THIỆN VUA APP • CẤP GÓI &amp; CẤP QUYỀN</span>
            </div>
            <h3 className="text-lg sm:text-xl font-black text-white font-display">
              Quản Trị Kho App Cao Cấp ({MARKETPLACE_APPS.length} App) &amp; Siêu App Đa Vũ Trụ
            </h3>
            <p className="text-xs text-slate-300 mt-1">
              Bật/tắt toàn bộ hoặc từng app, chỉnh giá gói App Đa Vũ Trụ và cấp quyền VIP / mở khóa từng Siêu App AI cho thành viên — đồng bộ tức thì 100% lên Supabase.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                toggleAppMarketplaceHidden();
                showToast(
                  !isAppMarketplaceHidden
                    ? '🔒 Đã ĐÓNG & ẨN Kho App Kiếm Tiền (App Cao Cấp)'
                    : '🔓 Đã MỞ BÁN Kho App Kiếm Tiền (App Cao Cấp)'
                );
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-mono font-black border transition-all cursor-pointer flex items-center gap-1.5 ${
                isAppMarketplaceHidden
                  ? 'bg-rose-500/20 border-rose-500/50 text-rose-200 hover:bg-rose-500/30'
                  : 'bg-emerald-500/20 border-emerald-500/50 text-emerald-200 hover:bg-emerald-500/30'
              }`}
            >
              {isAppMarketplaceHidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              <span>App Cao Cấp: {isAppMarketplaceHidden ? 'ĐANG ẨN' : `ĐANG MỞ (${visiblePremiumCount}/${MARKETPLACE_APPS.length})`}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                toggleAppDaVuTruHidden();
                showToast(
                  !isAppDaVuTruHidden
                    ? '🔒 Đã ĐÓNG & ẨN tab App Đa Vũ Trụ khỏi Menu'
                    : '🔓 Đã MỞ tab App Đa Vũ Trụ ngay dưới Kho App Kiếm Tiền'
                );
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-mono font-black border transition-all cursor-pointer flex items-center gap-1.5 ${
                isAppDaVuTruHidden
                  ? 'bg-rose-500/20 border-rose-500/50 text-rose-200 hover:bg-rose-500/30'
                  : 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200 hover:bg-cyan-500/30'
              }`}
            >
              {isAppDaVuTruHidden ? <EyeOff className="w-3.5 h-3.5" /> : <Sparkles className="w-3.5 h-3.5" />}
              <span>App Đa Vũ Trụ: {isAppDaVuTruHidden ? 'ĐANG ẨN' : 'ĐANG MỞ'}</span>
            </button>
          </div>
        </div>

        {/* SECTION 1: GRANT VIP PACKAGE OR SPECIFIC PREMIUM APP */}
        <form onSubmit={handleGrantSubmit} className="space-y-4">
          <div className="text-xs font-mono font-bold text-indigo-200 uppercase tracking-wider">
            1. Chọn Hình Thức Cấp Quyền Cho Khách Hàng:
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <button
              type="button"
              onClick={() => setGrantMode('multiverse_pkg')}
              className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                grantMode === 'multiverse_pkg'
                  ? 'bg-gradient-to-br from-fuchsia-950/90 to-purple-950/90 border-fuchsia-400 text-white shadow-lg shadow-fuchsia-500/20'
                  : 'bg-white/5 border-white/10 text-slate-300 hover:border-white/25'
              }`}
            >
              <div className="flex items-center gap-2 font-black text-xs mb-1">
                <Crown className="w-4 h-4 text-amber-400" />
                <span>Cấp Gói App Đa Vũ Trụ</span>
              </div>
              <p className="text-[11px] text-slate-300">Siêu VIP Pro (Mở tất cả) hoặc Gói Pro</p>
            </button>

            <button
              type="button"
              onClick={() => setGrantMode('single_app')}
              className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                grantMode === 'single_app'
                  ? 'bg-gradient-to-br from-cyan-950/90 to-blue-950/90 border-cyan-400 text-white shadow-lg shadow-cyan-500/20'
                  : 'bg-white/5 border-white/10 text-slate-300 hover:border-white/25'
              }`}
            >
              <div className="flex items-center gap-2 font-black text-xs mb-1">
                <Package className="w-4 h-4 text-cyan-400" />
                <span>Cấp Từng App Cao Cấp</span>
              </div>
              <p className="text-[11px] text-slate-300">Mở khóa riêng lẻ 1 trong {MARKETPLACE_APPS.length} Siêu App AI</p>
            </button>

            <button
              type="button"
              onClick={() => setGrantMode('all_apps')}
              className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                grantMode === 'all_apps'
                  ? 'bg-gradient-to-br from-amber-950/90 to-orange-950/90 border-amber-400 text-white shadow-lg shadow-amber-500/20'
                  : 'bg-white/5 border-white/10 text-slate-300 hover:border-white/25'
              }`}
            >
              <div className="flex items-center gap-2 font-black text-xs mb-1">
                <Unlock className="w-4 h-4 text-amber-400" />
                <span>Mở Khóa Toàn Bộ Kho App</span>
              </div>
              <p className="text-[11px] text-slate-300">Cấp toàn bộ {MARKETPLACE_APPS.length} App Cao Cấp 1 chạm</p>
            </button>
          </div>

          {/* GMAIL INPUT + QUICK PICKER */}
          <div className="space-y-2">
            <label className="block text-xs font-mono font-bold text-indigo-200 uppercase">
              2. Nhập Hoặc Chọn Gmail Thành Viên:
            </label>
            <input
              type="email"
              required
              value={targetEmail}
              onChange={(e) => setTargetEmail(e.target.value)}
              placeholder="Ví dụ: khachhang@gmail.com..."
              className="w-full bg-black/50 border border-white/15 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-fuchsia-400"
            />
            {adminUsers.length > 0 && (
              <div className="flex items-center gap-1.5 flex-wrap pt-1">
                <span className="text-[10px] font-mono text-slate-400">Chọn nhanh:</span>
                {adminUsers.slice(0, 8).map(u => (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => setTargetEmail(u.email)}
                    className="px-2 py-0.5 rounded-lg bg-white/5 hover:bg-fuchsia-500/30 border border-white/10 text-[10px] font-mono text-slate-200 transition-colors cursor-pointer"
                  >
                    {u.email}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* PACKAGE OR APP SELECTOR */}
          {grantMode === 'multiverse_pkg' && (
            <div className="space-y-1.5">
              <label className="block text-xs font-mono font-bold text-indigo-200 uppercase">
                3. Chọn Gói App Đa Vũ Trụ:
              </label>
              <select
                value={selectedTier}
                onChange={(e) => setSelectedTier(e.target.value as 'super_vip' | 'pro' | 'free')}
                className="w-full bg-black/60 border border-white/15 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-fuchsia-400"
              >
                <option value="super_vip">🌟 GÓI SIÊU VIP PRO (Mở Khóa Toàn Bộ 3 Công Cụ Đa Vũ Trụ + Toàn Bộ {MARKETPLACE_APPS.length} App Cao Cấp) — 16.900.000đ</option>
                <option value="pro">⚡ GÓI PRO (Mở Khóa App Content AI &amp; App Ảnh AI 1 Chạm) — 12.900.000đ</option>
                <option value="free">❌ HỦY QUYỀN (Thu hồi gói Đa Vũ Trụ về Miễn Phí)</option>
              </select>
            </div>
          )}

          {grantMode === 'single_app' && (
            <div className="space-y-1.5">
              <label className="block text-xs font-mono font-bold text-indigo-200 uppercase">
                3. Chọn Siêu App Cao Cấp Muốn Cấp Quyền ({MARKETPLACE_APPS.length} Apps):
              </label>
              <select
                value={selectedAppId}
                onChange={(e) => setSelectedAppId(e.target.value)}
                className="w-full bg-black/60 border border-white/15 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-400"
              >
                {MARKETPLACE_APPS.map(app => (
                  <option key={app.id} value={app.id}>
                    [{app.category}] {app.name} • {app.formattedPrice}
                  </option>
                ))}
              </select>
            </div>
          )}

          <button
            type="submit"
            className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-gradient-to-r from-fuchsia-600 via-purple-600 to-cyan-500 hover:brightness-110 text-white font-black text-xs sm:text-sm font-mono uppercase tracking-wider shadow-xl shadow-fuchsia-600/30 transition-all active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>
              {grantMode === 'multiverse_pkg'
                ? 'KÍCH HOẠT GÓI APP ĐA VŨ TRỤ NGAY'
                : grantMode === 'single_app'
                ? 'MỞ KHÓA SIÊU APP NÀY CHO KHÁCH HÀNG'
                : `MỞ KHÓA TOÀN BỘ ${MARKETPLACE_APPS.length} APP CAO CẤP`}
            </span>
          </button>
        </form>

        {/* GRANTED USERS SUMMARY */}
        {grantedUsers.length > 0 && (
          <div className="pt-4 border-t border-white/10 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-mono font-bold text-emerald-300 uppercase">
              <Users className="w-4 h-4" />
              <span>Thành Viên Đang Sở Hữu Gói Đa Vũ Trụ / App Cao Cấp ({grantedUsers.length})</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {grantedUsers.map(u => (
                <div key={u.id} className="p-3 rounded-2xl bg-black/40 border border-white/10 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <div className="font-bold text-white truncate">{u.email}</div>
                    <div className="flex flex-wrap items-center gap-1.5 mt-1">
                      {u.multiverseVipTier && u.multiverseVipTier !== 'free' && (
                        <span className="px-2 py-0.5 rounded-md bg-fuchsia-500/20 border border-fuchsia-400/40 text-fuchsia-200 text-[10px] font-mono font-bold">
                          👑 {u.multiverseVipTier === 'super_vip' ? 'SIÊU VIP PRO' : 'GÓI PRO'}
                        </span>
                      )}
                      {Array.isArray(u.purchasedPremiumAppIds) && u.purchasedPremiumAppIds.length > 0 && (
                        <span className="px-2 py-0.5 rounded-md bg-cyan-500/20 border border-cyan-400/40 text-cyan-200 text-[10px] font-mono font-bold">
                          📦 {u.purchasedPremiumAppIds.length} App Cao Cấp
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (u.multiverseVipTier && u.multiverseVipTier !== 'free') {
                        adminGrantMultiversePackage(u.email, 'free');
                      } else if (u.purchasedPremiumAppIds?.[0]) {
                        adminRevokePremiumApp(u.email, u.purchasedPremiumAppIds[0]);
                      }
                    }}
                    title="Thu hồi quyền"
                    className="p-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/30 border border-rose-500/30 text-rose-300 cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* SECTION 2: PRICING EDITOR FOR APP ĐA VŨ TRỤ */}
      <div className="p-5 rounded-3xl bg-[#0D111E] border border-cyan-500/30 space-y-4">
        <div className="flex items-center gap-2 text-sm font-black text-white font-display">
          <DollarSign className="w-4 h-4 text-cyan-400" />
          <span>Bảng Giá Gói App Đa Vũ Trụ (Chỉnh Giá Đồng Bộ Tức Thì)</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {multiversePricingPlans.map(plan => (
            <div key={plan.id} className="p-4 rounded-2xl bg-black/50 border border-white/10 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-white text-sm">{plan.title}</span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300">{plan.formattedPrice}</span>
              </div>
              <p className="text-[11px] text-slate-400 line-clamp-2">{plan.subtitle}</p>
              {plan.price > 0 && (
                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="number"
                    placeholder={String(plan.price)}
                    value={editingPlanPrice[plan.id] ?? ''}
                    onChange={(e) => setEditingPlanPrice(prev => ({ ...prev, [plan.id]: e.target.value }))}
                    className="flex-1 bg-slate-900 border border-white/15 rounded-xl px-3 py-1.5 text-xs text-white font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const val = parseInt(editingPlanPrice[plan.id] || '', 10);
                      if (!isNaN(val) && val >= 0) {
                        updateMultiversePricingPlan(plan.id, { price: val });
                        setEditingPlanPrice(prev => ({ ...prev, [plan.id]: '' }));
                      }
                    }}
                    className="px-3 py-1.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold cursor-pointer"
                  >
                    Lưu Giá
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* SECTION 3: PER-APP VISIBILITY MANAGEMENT FOR ALL 20+ PREMIUM APPS */}
      <div className="p-5 rounded-3xl bg-[#0D111E] border border-violet-500/30 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h4 className="text-sm font-black text-white font-display flex items-center gap-2">
              <Package className="w-4 h-4 text-violet-400" />
              <span>Đóng / Mở Riêng Lẻ Từng App Cao Cấp ({visiblePremiumCount}/{MARKETPLACE_APPS.length} Đang Hiện)</span>
            </h4>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Ẩn hoặc mở bán từng Siêu App trong Kho App Kiếm Tiền mà không làm mất dữ liệu.
            </p>
          </div>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={appSearch}
              onChange={(e) => setAppSearch(e.target.value)}
              placeholder="Tìm tên App Cao Cấp..."
              className="bg-slate-900 border border-white/15 rounded-xl pl-8 pr-3 py-1.5 text-xs text-white w-56 focus:outline-none focus:border-violet-400"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 max-h-[480px] overflow-y-auto pr-1">
          {filteredCatalog.map(app => {
            const isHidden = hiddenPremiumAppIds.includes(app.id);
            return (
              <div
                key={app.id}
                className={`p-3 rounded-2xl border flex items-center gap-3 transition-all ${
                  isHidden
                    ? 'bg-slate-950/60 border-white/5 opacity-60'
                    : 'bg-black/50 border-violet-500/30'
                }`}
              >
                <img
                  src={app.imageUrl}
                  alt={app.name}
                  className="w-14 h-14 rounded-xl object-cover border border-white/10 shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-white truncate">{app.name}</div>
                  <div className="text-[10px] font-mono text-amber-300 mt-0.5">
                    {app.formattedPrice} • <span className="text-slate-400">{app.category}</span>
                  </div>
                  <div className="flex items-center gap-1.5 mt-1.5">
                    <button
                      type="button"
                      onClick={() => togglePremiumAppHidden(app.id)}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold border flex items-center gap-1 cursor-pointer transition-all ${
                        isHidden
                          ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/30'
                          : 'bg-rose-500/15 border-rose-500/40 text-rose-300 hover:bg-rose-500/25'
                      }`}
                    >
                      {isHidden ? <Unlock className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                      <span>{isHidden ? 'Mở Bán' : 'Đang Mở (Ẩn)'}</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
