import React from 'react';
import { Coins, ArrowDownRight, ShoppingBag, RefreshCw, Sparkles, Lock, CreditCard, ShieldCheck } from 'lucide-react';
import { useTikTokApp } from '../../context/TikTokAppContext';
import { FeatureGuideTooltip } from './FeatureGuideTooltip';
import { getAllPlatformWalletSummaries } from '../../utils/accountWallets';
import { evaluateChannelAuthenticity } from '../../utils/channelTrustAndAntiBot';

interface DualWalletCardsProps {
  onOpenWithdraw?: () => void;
  onNavigateToMarketplace?: () => void;
  compact?: boolean;
}

export const DualWalletCards: React.FC<DualWalletCardsProps> = ({
  onOpenWithdraw,
  onNavigateToMarketplace,
  compact = false
}) => {
  const {
    user,
    openWithdraw,
    openDeposit,
    openConnect,
    switchActiveWalletPlatform,
    dailyTempMissionCoins,
    pendingHoldCoins,
    isGrowthPackagesHidden,
    isAppMarketplaceHidden
  } = useTikTokApp();

  const platformSummaries = getAllPlatformWalletSummaries(user);
  const activeSummary = platformSummaries.find((s) => s.isActive) || platformSummaries[0];

  const depositCoins = user.depositCoins ?? 0;
  const crossFollowCoins = user.crossFollowCoins ?? 0;
  const missionCoins = user.missionCoins ?? Math.max(0, (user.avaliveCoins || 0) - crossFollowCoins - depositCoins);
  const tempTodayCoins = user.dailyTempMissionCoins ?? 0;
  const hold7dCoins = pendingHoldCoins ?? user.pendingHoldCoins ?? 0;
  const MIN_MISSION_WITHDRAW = 500000;
  const withdrawProgress = Math.min(100, Math.round((missionCoins / MIN_MISSION_WITHDRAW) * 100));
  const canWithdrawNow = missionCoins >= MIN_MISSION_WITHDRAW;

  // Hiển thị 3 ví rõ ràng khi mở bán Gói/App hoặc khi tài khoản đang có số dư Ví Xu Nạp
  const showDepositWallet = !isGrowthPackagesHidden || !isAppMarketplaceHidden || depositCoins > 0;

  return (
    <div className="space-y-3">
      {/* MÔ HÌNH HYBRID 2-TẦNG: VÍ TỔNG HỢP NHẤT THEO GMAIL + KIỂM SOÁT KÊNH THẬT & GIỮ 7 NGÀY THEO KÊNH */}
      <div className="p-3 rounded-2xl bg-[#090E1B]/95 border border-emerald-500/25 space-y-2.5 shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-black text-white font-display">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>VÍ TỔNG GMAIL HỢP NHẤT • ĐỐI SOÁT KÊNH THẬT 2 TẦNG</span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/40 text-amber-300 text-[10px] font-mono font-black">
              Tổng Tài Sản: {(missionCoins + depositCoins + crossFollowCoins).toLocaleString()} Xu
              <span className="text-slate-300 font-normal ml-1">
                (NV {missionCoins.toLocaleString()} + Nạp {depositCoins.toLocaleString()} + Chéo {crossFollowCoins.toLocaleString()})
              </span>
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-[10px] font-mono font-bold">
              ⚡ 1 Ví Dùng Chung TikTok • YouTube • Facebook
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {platformSummaries.map((item) => {
            const authReport = evaluateChannelAuthenticity(item.platform, user);
            const trustPillClass =
              authReport.tier === 'verified_real'
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/35'
                : authReport.tier === 'standard'
                  ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/35'
                  : 'bg-amber-500/20 text-amber-300 border-amber-500/35';

            const colorStyles =
              item.platform === 'youtube'
                ? item.isActive
                  ? 'border-red-500 bg-red-500/15 text-white shadow-red-500/20'
                  : 'border-white/10 bg-black/40 text-slate-300 hover:border-red-500/40'
                : item.platform === 'facebook'
                  ? item.isActive
                    ? 'border-blue-500 bg-blue-500/15 text-white shadow-blue-500/20'
                    : 'border-white/10 bg-black/40 text-slate-300 hover:border-blue-500/40'
                  : item.isActive
                    ? 'border-cyan-400 bg-cyan-500/15 text-white shadow-cyan-500/20'
                    : 'border-white/10 bg-black/40 text-slate-300 hover:border-cyan-500/40';

            return (
              <button
                key={item.platform}
                type="button"
                onClick={() => switchActiveWalletPlatform(item.platform)}
                className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer shadow-sm flex items-center justify-between gap-2 ${colorStyles}`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 text-[11px] font-black font-display flex-wrap">
                    <span>{item.platform === 'youtube' ? '▶️' : item.platform === 'facebook' ? '📘' : '🎵'}</span>
                    <span>{item.label}</span>
                    {item.isActive && (
                      <span className="px-1.5 py-0.5 rounded bg-emerald-500/25 text-emerald-300 text-[9px] font-mono whitespace-nowrap shrink-0">
                        Đang chạy
                      </span>
                    )}
                    {item.connected && (
                      <span className={`px-1.5 py-0.5 rounded border text-[8px] font-mono font-bold whitespace-nowrap shrink-0 ${trustPillClass}`}>
                        {authReport.tier === 'verified_real'
                          ? `✓ Chính Chủ (${authReport.score}đ)`
                          : authReport.tier === 'standard'
                            ? `● Chuẩn (${authReport.score}đ)`
                            : `⚠ Nick Mới (${authReport.dailyTaskCap}/ngày)`}
                      </span>
                    )}
                  </div>
                  <div className="text-[10px] font-bold text-white/95 truncate mt-0.5">
                    {item.connected
                      ? (item.platform === 'youtube'
                          ? (user.youtubeChannelTitle || item.handle)
                          : item.platform === 'facebook'
                            ? (user.facebookName || item.handle)
                            : (user.tiktokNickname || item.handle))
                      : 'Chưa nối kênh thật'}
                  </div>
                  {item.connected ? (
                    <div className="text-[9px] font-mono text-slate-400 truncate">
                      {item.handle} • {item.platform === 'youtube'
                        ? `${(user.youtubeSubscribers || 0).toLocaleString()} Sub`
                        : item.platform === 'facebook'
                          ? `${(user.facebookFollowers || 0).toLocaleString()} FL`
                          : `${(user.tiktokFollowers || 0).toLocaleString()} FL`}
                    </div>
                  ) : (
                    <div className="text-[9px] font-mono text-slate-500 truncate">
                      Nối kênh thật để làm nhiệm vụ {item.label}
                    </div>
                  )}
                </div>
                <div className="text-right shrink-0">
                  <div className="text-[10px] font-black font-mono text-blue-300">
                    Giữ 7N: {item.channelPendingHoldCoins.toLocaleString()} Xu
                  </div>
                  <div className="text-[9px] font-mono text-amber-300">
                    Tạm: +{item.channelDailyTempCoins.toLocaleString()} • {item.channelCompletedTasks} NV
                  </div>
                  <span
                    onClick={(e) => {
                      e.stopPropagation();
                      try { localStorage.setItem('ava_oauth_reopen_tab', item.platform); } catch {}
                      openConnect(item.platform);
                    }}
                    className="text-[9px] font-mono text-cyan-400 underline"
                  >
                    {item.connected ? 'Đổi / Xác minh' : 'Kết nối ngay'}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {activeSummary && (
          <div className="text-[10px] font-mono text-slate-400 flex flex-wrap items-center justify-between gap-2 pt-0.5">
            <span>
              Kênh thực thi hiện tại:{' '}
              <strong className="text-white">
                {activeSummary.label} {activeSummary.connected ? `(${activeSummary.handle})` : '(Chưa nối kênh)'}
              </strong>
              {' '}• Ví tổng Gmail dùng chung cho cả 3 nền tảng!
            </span>
            <span className="text-emerald-300">
              🛡️ Chỉ kênh chính chủ vượt kiểm duyệt 7 ngày mới cộng vào Ví Rút ATM
            </span>
          </div>
        )}
      </div>

    <div className={`grid grid-cols-1 ${showDepositWallet ? 'md:grid-cols-2 2xl:grid-cols-3' : 'md:grid-cols-2'} ${compact ? 'gap-3' : 'gap-4'}`}>
      {/* Ô 1: VÍ XU LÀM NHIỆM VỤ (RÚT ATM MIN 500K + TÁI SỬ DỤNG 1:1 MUA MỌI GÓI/APP/CHIẾN DỊCH) */}
      <div className="p-4 sm:p-5 rounded-3xl bg-gradient-to-br from-emerald-950/50 via-[#0C1324] to-[#080B14] border border-emerald-500/40 shadow-xl space-y-3 relative overflow-hidden flex flex-col justify-between">
        <div className="absolute -top-10 -right-10 w-36 h-36 bg-emerald-500/15 rounded-full blur-2xl pointer-events-none" />

        <div className="flex flex-wrap items-start justify-between gap-2.5 relative z-10">
          <div className="flex items-start gap-2.5 min-w-[180px] flex-1">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-400 shrink-0">
              <Coins className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 flex-wrap">
                <h4 className="text-xs sm:text-sm font-black text-white font-display uppercase tracking-wide leading-snug">
                  {isGrowthPackagesHidden ? '1. Ví Tổng Xu Nhiệm Vụ' : '1. Ví Xu Làm Nhiệm Vụ'}
                </h4>
                <FeatureGuideTooltip
                  title="Ví Xu Làm Nhiệm Vụ (Rút ATM & Tái Sử Dụng 1:1)"
                  description="Mọi nhiệm vụ làm trong ngày cộng vào Ví Tạm Hôm Nay -> 00:00 đêm chuyển sang Ví Tạm Giữ 7 Ngày -> Đủ 7 ngày giải ngân về Ví Tổng Nhiệm Vụ. Số Xu này vừa rút được tiền mặt ATM (min 500K), vừa tái sử dụng 1:1 để mua mọi Gói Chiến Dịch & App Kiếm Tiền!"
                  steps={[
                    '1. Ví Tạm Hôm Nay -> 00:00 VN chốt sang Ví Giữ 7 Ngày Cuốn Chiếu.',
                    '2. Đủ 7 ngày tự động về Ví Tổng Nhiệm Vụ.',
                    '3. Dùng để rút ATM (min 500.000đ) HOẶC mua mọi Gói Tăng Trưởng, App Kiếm Tiền & Lên Chiến Dịch (1 Xu = 1đ).'
                  ]}
                  tips="Tái sử dụng Xu Nhiệm Vụ để mua Gói/App giúp xây kênh nhanh không cần chờ đủ 500K rút tiền!"
                  badge="RÚT ATM + MUA GÓI/APP"
                  size="sm"
                />
              </div>
              <span className="text-[10px] font-mono text-emerald-300 font-bold block">
                {isGrowthPackagesHidden
                  ? '✓ Tích lũy Xu nhiệm vụ thật • Giải ngân sau 7 ngày'
                  : '✓ Rút ATM (Min 500K) • Mua được mọi Gói & App 1:1'}
              </span>
            </div>
          </div>

          {!isGrowthPackagesHidden && (
            <button
              type="button"
              onClick={onOpenWithdraw || openWithdraw}
              className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-[11px] font-mono flex items-center gap-1 shadow-md transition-all cursor-pointer shrink-0 active:scale-95"
            >
              <ArrowDownRight className="w-3.5 h-3.5" />
              <span>Rút Tiền</span>
            </button>
          )}
        </div>

        <div className="flex items-baseline justify-between gap-2 relative z-10 pt-1">
          <div>
            <div className="text-2xl sm:text-3xl font-black text-emerald-400 font-mono font-mono-numbers leading-none">
              {missionCoins.toLocaleString()} <span className="text-sm text-amber-300">Xu</span>
            </div>
            <div className="text-[11px] text-slate-300 font-mono mt-1">
              {isGrowthPackagesHidden ? (
                <>Trạng thái: <strong className="text-emerald-300">Xu nhiệm vụ đã xác thực 100%</strong></>
              ) : (
                <>Quy đổi rút ATM: <strong className="text-white">{missionCoins.toLocaleString()}đ</strong> (1 Xu = 1đ)</>
              )}
            </div>
          </div>
          {!isGrowthPackagesHidden ? (
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold border ${
              canWithdrawNow
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'
                : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
            }`}>
              {canWithdrawNow ? 'Đủ rút ATM ✓' : `${withdrawProgress}% / 500K`}
            </span>
          ) : (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/40">
              Xu Chính Thức ✓
            </span>
          )}
        </div>

        {/* 2 Ô phụ hiển thị minh bạch: Ví Tạm Hôm Nay & Ví Tạm Giữ 7 Ngày Cuốn Chiếu — GỘP THEO GMAIL, ĐỐI SOÁT THEO TỪNG KÊNH */}
        <div className="grid grid-cols-2 gap-2 relative z-10 text-[10px] font-mono">
          <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30">
            <div className="text-amber-300 font-bold">⏳ Ví Tạm Hôm Nay (Toàn Gmail)</div>
            <div className="text-sm font-black text-white mt-0.5">
              +{tempTodayCoins.toLocaleString()} Xu
            </div>
            <div className="text-[9px] text-slate-400">00:00 VN chốt vào Ví Giữ 7 Ngày</div>
          </div>
          <div className="p-2.5 rounded-xl bg-blue-500/10 border border-blue-500/30">
            <div className="text-blue-300 font-bold">🛡️ Ví Giữ 7 Ngày (Chống Hủy FL)</div>
            <div className="text-sm font-black text-white mt-0.5">
              {hold7dCoins.toLocaleString()} Xu
            </div>
            <div className="text-[9px] text-slate-400">Đạt chuẩn 7 ngày tự về Ví Tổng Gmail</div>
          </div>
        </div>

        {!isGrowthPackagesHidden ? (
          <div className="space-y-1 relative z-10">
            <div className="h-2 w-full rounded-full bg-black/50 overflow-hidden border border-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-teal-400 to-cyan-400 transition-all duration-500"
                style={{ width: `${withdrawProgress}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
              <span>Rút ATM hoặc tái đầu tư mua mọi Gói/App</span>
              <span className="text-emerald-300">Trả 10:00 T2</span>
            </div>
          </div>
        ) : (
          <div className="p-2.5 rounded-xl bg-black/40 border border-white/5 text-[10px] text-emerald-300 font-mono flex items-center justify-between gap-2 relative z-10">
            <span>✓ Tự động trả Xu từ Ví 7 Ngày về Ví Tổng mỗi ngày</span>
          </div>
        )}
      </div>

      {/* Ô 2: VÍ XU NẠP RIÊNG BIỆT (CHỈ LÊN CHIẾN DỊCH • MUA GÓI • MUA APP — KHÔNG THỂ RÚT LẠI TIỀN VIỆT!) */}
      {showDepositWallet && (
        <div className="p-4 sm:p-5 rounded-3xl bg-gradient-to-br from-cyan-950/55 via-[#0B1528] to-[#080B14] border border-cyan-500/45 shadow-xl space-y-3 relative overflow-hidden flex flex-col justify-between">
          <div className="absolute -top-10 -right-10 w-36 h-36 bg-cyan-500/15 rounded-full blur-2xl pointer-events-none" />

          <div className="space-y-3 relative z-10">
            <div className="flex flex-wrap items-start justify-between gap-2.5">
              <div className="flex items-start gap-2.5 min-w-[180px] flex-1">
                <div className="w-10 h-10 rounded-2xl bg-cyan-500/20 border border-cyan-400/45 flex items-center justify-center text-cyan-300 shrink-0">
                  <CreditCard className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <h4 className="text-xs sm:text-sm font-black text-white font-display uppercase tracking-wide leading-snug">
                      2. Ví Xu Nạp (Mua Gói &amp; App)
                    </h4>
                    <FeatureGuideTooltip
                      title="Ví Xu Nạp Riêng Biệt (Không Rút Tiền Việt)"
                      description="Toàn bộ tiền nạp mua Xu qua SePay VietQR được ghi nhận vào Ví Xu Nạp riêng biệt này. Tiền đã nạp mua Xu KHÔNG THỂ rút lại thành tiền Việt — CHỈ dùng để Lên Chiến Dịch, Mua Gói Tăng Trưởng, Mua App Kiếm Tiền và Ký Quỹ KOC."
                      steps={[
                        '1. Nạp Xu qua SePay VietQR 24/7 -> cộng thẳng vào Ví Xu Nạp.',
                        '2. Mọi lệnh Mua Gói Tăng Trưởng, Mua App Kiếm Tiền & Lên Chiến Dịch trả phí đều dùng Ví Xu Nạp này.',
                        '3. Tách bạch 100% với Ví Xu Làm Nhiệm Vụ (không thể rút lại thành tiền mặt VNĐ).'
                      ]}
                      badge="KHÔNG RÚT TIỀN VIỆT"
                      size="sm"
                    />
                  </div>
                  <span className="text-[10px] font-mono text-rose-300 font-bold flex items-center gap-1">
                    <Lock className="w-3 h-3 text-rose-400 shrink-0" />
                    <span>Không rút lại tiền Việt • Chỉ Mua Gói / App / Chiến Dịch</span>
                  </span>
                </div>
              </div>

              {!isGrowthPackagesHidden && (
                <button
                  type="button"
                  onClick={openDeposit}
                  className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:brightness-110 text-white font-black text-[11px] font-mono flex items-center gap-1 shadow-md transition-all cursor-pointer shrink-0 active:scale-95"
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  <span>Nạp Xu</span>
                </button>
              )}
            </div>

            <div className="flex items-baseline justify-between gap-2 pt-1">
              <div>
                <div className="text-2xl sm:text-3xl font-black text-cyan-300 font-mono font-mono-numbers leading-none">
                  {depositCoins.toLocaleString()} <span className="text-sm text-sky-300">Xu</span>
                </div>
                <div className="text-[11px] text-slate-300 font-mono mt-1">
                  Công dụng: <strong className="text-cyan-300">Lên Chiến Dịch • Mua Gói • Mua App</strong>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-rose-500/15 text-rose-300 border border-rose-500/35 shrink-0">
                Không rút tiền
              </span>
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-black/45 border border-cyan-500/20 text-[10px] text-slate-300 font-mono flex items-center justify-between gap-2 relative z-10">
            <span className="flex items-center gap-1.5">
              <ShoppingBag className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
              <span>Ưu tiên trừ Ví Xu Nạp trước • Thiếu tự động bù từ Ví Xu Nhiệm Vụ (1:1)</span>
            </span>
          </div>
        </div>
      )}

      {/* Ô 3: VÍ XU THƯỞNG (+50K/+20K) & TƯƠNG TÁC CHÉO (CHỈ LÊN KÈO CHÉO — KHÔNG RÚT TIỀN, KHÔNG MUA GÓI/APP) */}
      <div className={`p-4 sm:p-5 rounded-3xl bg-gradient-to-br from-purple-950/50 via-[#0E1124] to-[#080B14] border border-purple-500/40 shadow-xl space-y-3 relative overflow-hidden flex flex-col justify-between ${showDepositWallet ? 'md:col-span-2 2xl:col-span-1' : ''}`}>
        <div className="absolute -top-10 -right-10 w-36 h-36 bg-purple-500/15 rounded-full blur-2xl pointer-events-none" />

        <div className="space-y-3 relative z-10">
          <div className="flex flex-wrap items-start justify-between gap-2.5">
            <div className="flex items-start gap-2.5 min-w-[180px] flex-1">
              <div className="w-10 h-10 rounded-2xl bg-purple-500/20 border border-purple-400/40 flex items-center justify-center text-purple-300 shrink-0">
                <RefreshCw className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <h4 className="text-xs sm:text-sm font-black text-white font-display uppercase tracking-wide leading-snug">
                    {showDepositWallet ? '3. Ví Thưởng & Tương Tác Chéo' : '2. Ví Thưởng (+50K/+20K) & Chéo'}
                  </h4>
                  <FeatureGuideTooltip
                    title="Ví Thưởng Người Mới (+50K), Giới Thiệu (+20K) & Tương Tác Chéo"
                    description="Chứa Quà chào mừng (+50.000 Xu), Thưởng giới thiệu (+20.000 Xu/người sau khi F1 nối MXH & làm 1 nhiệm vụ) và Xu đi Tương Tác Chéo. Tách riêng 100%: CHỈ dùng lên chiến dịch Tương Tác Chéo cộng đồng — KHÔNG rút tiền mặt và KHÔNG mua Gói/App."
                    steps={[
                      'Dùng lên chiến dịch Follow chéo, Thả tim chéo, Xem video & Xem Live chéo cho kênh của bạn.',
                      'Tách riêng hoàn toàn với Ví Xu Làm Nhiệm Vụ (Rút ATM) và Ví Xu Nạp (Mua Gói & App).'
                    ]}
                    badge="CHỈ TƯƠNG TÁC CHÉO"
                    size="sm"
                  />
                </div>
                <span className="text-[10px] font-mono text-purple-300 font-bold flex items-center gap-1">
                  <Lock className="w-3 h-3 text-amber-400 shrink-0" />
                  <span>Chỉ lên kèo chéo cộng đồng • Không rút tiền</span>
                </span>
              </div>
            </div>

            {onNavigateToMarketplace && !isGrowthPackagesHidden && (
              <button
                type="button"
                onClick={onNavigateToMarketplace}
                className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-purple-500 to-pink-600 hover:brightness-110 text-white font-black text-[11px] font-mono flex items-center gap-1 shadow-md transition-all cursor-pointer shrink-0 active:scale-95"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>Xem Gói</span>
              </button>
            )}
          </div>

          <div className="flex items-baseline justify-between gap-2 pt-1">
            <div>
              <div className="text-2xl sm:text-3xl font-black text-purple-300 font-mono font-mono-numbers leading-none">
                {crossFollowCoins.toLocaleString()} <span className="text-sm text-pink-300">Xu</span>
              </div>
              <div className="text-[11px] text-slate-300 font-mono mt-1">
                Trạng thái: <strong className="text-amber-300">Sẵn sàng tạo chiến dịch Tương Tác Chéo</strong>
              </div>
            </div>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-purple-500/20 text-purple-200 border border-purple-400/35 shrink-0">
              Không rút tiền
            </span>
          </div>
        </div>

        <div className="p-2.5 rounded-xl bg-black/40 border border-white/5 text-[10px] text-slate-300 font-mono flex items-center justify-between gap-2 relative z-10">
          <span className="flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-purple-400 shrink-0" />
            <span>Tự động dùng tạo chiến dịch Follow / Tim / Live chéo</span>
          </span>
        </div>
      </div>
    </div>
    </div>
  );
};
