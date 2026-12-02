import React from 'react';
import { Coins, ArrowDownRight, ShoppingBag, RefreshCw, Sparkles, Lock } from 'lucide-react';
import { useTikTokApp } from '../../context/TikTokAppContext';
import { FeatureGuideTooltip } from './FeatureGuideTooltip';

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
  const { user, openWithdraw, dailyTempMissionCoins, pendingHoldCoins, isGrowthPackagesHidden } = useTikTokApp();

  const crossFollowCoins = user.crossFollowCoins ?? 0;
  const missionCoins = user.missionCoins ?? Math.max(0, (user.avaliveCoins || 0) - crossFollowCoins);
  const tempTodayCoins = dailyTempMissionCoins ?? user.dailyTempMissionCoins ?? 0;
  const hold7dCoins = pendingHoldCoins ?? user.pendingHoldCoins ?? 0;
  const MIN_MISSION_WITHDRAW = 500000; // 500.000đ = 500.000 Xu
  const withdrawProgress = Math.min(100, Math.round((missionCoins / MIN_MISSION_WITHDRAW) * 100));
  const canWithdrawNow = missionCoins >= MIN_MISSION_WITHDRAW;

  return (
    <div className={`grid grid-cols-1 md:grid-cols-2 ${compact ? 'gap-3' : 'gap-4'}`}>
      {/* Ô 1: VÍ XU LÀM NHIỆM VỤ & THƯỞNG (ĐƯỢC RÚT TIỀN MẶT TỪ 500.000đ + MUA GÓI) */}
      <div className="p-4 sm:p-5 rounded-3xl bg-gradient-to-br from-emerald-950/50 via-[#0C1324] to-[#080B14] border border-emerald-500/40 shadow-xl space-y-3 relative overflow-hidden">
        <div className="absolute -top-10 -right-10 w-36 h-36 bg-emerald-500/15 rounded-full blur-2xl pointer-events-none" />

        <div className="flex items-start justify-between gap-2 relative z-10">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-400 shrink-0">
              <Coins className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <h4 className="text-xs sm:text-sm font-black text-white font-display uppercase tracking-wide">
                  {isGrowthPackagesHidden ? 'Ví Tổng Xu Nhiệm Vụ' : 'Ví Tổng Nhiệm Vụ (Rút ATM)'}
                </h4>
                <FeatureGuideTooltip
                  title={
                    isGrowthPackagesHidden
                      ? 'Cơ Chế 3 Tầng Ví Xu Nhiệm Vụ (Chống Hủy Follow 7 Ngày)'
                      : 'Cơ Chế 3 Tầng Ví Nhiệm Vụ (Chống Hủy Follow Cuốn Chiếu 7 Ngày)'
                  }
                  description="Mọi nhiệm vụ làm trong ngày cộng ngay vào Ví Tạm Hôm Nay. Lúc 00:00 đêm giờ VN, Ví Tạm reset về 0 và chuyển trọn lô ngày đó vào Ví Tạm Giữ 7 Ngày Cuốn Chiếu. Đủ đúng 7 ngày (168h) từng ngày sẽ tự động giải ngân về Ví Tổng Nhiệm Vụ!"
                  steps={[
                    '1. Ví Tạm Hôm Nay: Ghi nhận Xu từng nhiệm vụ bạn làm hôm nay để tính chỉ tiêu ngày, nâng cấp & mở Vòng Quay.',
                    '2. Ví Tạm Giữ 7 Ngày Cuốn Chiếu: Ngày 1 trả vào Ngày 8, Ngày 2 trả vào Ngày 9... Các ngày còn lại giữ đối ứng trừ nếu hủy follow/like.',
                    isGrowthPackagesHidden
                      ? '3. Ví Tổng Xu Nhiệm Vụ: Tích lũy Xu chính thức sau đối soát 7 ngày để dùng chạy chiến dịch tăng trưởng kênh.'
                      : '3. Ví Tổng Nhiệm Vụ: Đủ 500.000 Xu (= 500.000đ) rút ATM định kỳ 10:00 Sáng Thứ Hai hàng tuần.'
                  ]}
                  tips="Làm đủ 100% nhiệm vụ ngày để mở khóa Thưởng Gói Ngày & Vòng Quay May Mắn!"
                  badge="CUỐN CHIẾU 7 NGÀY"
                  size="sm"
                />
              </div>
              <span className="text-[10px] font-mono text-emerald-300 font-bold">
                {isGrowthPackagesHidden
                  ? '✓ Tích lũy Xu nhiệm vụ thật • Tự động giải ngân sau 7 ngày'
                  : '✓ Quy đổi rút tiền mặt • Min 500.000đ (500.000 Xu)'}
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
                <>Quy đổi tiền Việt: <strong className="text-white">{missionCoins.toLocaleString()}đ</strong> (1 Xu = 1đ)</>
              )}
            </div>
          </div>
          {!isGrowthPackagesHidden ? (
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold border ${
              canWithdrawNow
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'
                : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
            }`}>
              {canWithdrawNow ? 'Đủ điều kiện rút ✓' : `${withdrawProgress}% / 500K`}
            </span>
          ) : (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/40">
              Xu Chính Thức ✓
            </span>
          )}
        </div>

        {/* 2 Ô phụ hiển thị minh bạch: Ví Tạm Hôm Nay & Ví Tạm Giữ 7 Ngày Cuốn Chiếu */}
        <div className="grid grid-cols-2 gap-2 relative z-10 text-[10px] font-mono">
          <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30">
            <div className="text-amber-300 font-bold">⏳ Ví Tạm Hôm Nay</div>
            <div className="text-sm font-black text-white mt-0.5">
              +{tempTodayCoins.toLocaleString()} Xu
            </div>
            <div className="text-[9px] text-slate-400">00:00 VN chuyển Ví 7 Ngày</div>
          </div>
          <div className="p-2.5 rounded-xl bg-blue-500/10 border border-blue-500/30">
            <div className="text-blue-300 font-bold">🛡️ Ví Giữ 7 Ngày</div>
            <div className="text-sm font-black text-white mt-0.5">
              {hold7dCoins.toLocaleString()} Xu
            </div>
            <div className="text-[9px] text-slate-400">Trả cuốn chiếu về Ví Tổng</div>
          </div>
        </div>

        {/* Progress Bar (Chỉ hiện tiến độ rút tiền 500K khi Admin mở chế độ Tài Chính) */}
        {!isGrowthPackagesHidden ? (
          <div className="space-y-1 relative z-10">
            <div className="h-2 w-full rounded-full bg-black/50 overflow-hidden border border-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-teal-400 to-cyan-400 transition-all duration-500"
                style={{ width: `${withdrawProgress}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
              <span>Chỉ tính Xu làm nhiệm vụ thật (Không gồm Xu tặng)</span>
              <span className="text-emerald-300">Trả 10:00 Sáng Thứ 2</span>
            </div>
          </div>
        ) : (
          <div className="p-2.5 rounded-xl bg-black/40 border border-white/5 text-[10px] text-emerald-300 font-mono flex items-center justify-between gap-2 relative z-10">
            <span>✓ Tự động trả Xu từ Ví 7 Ngày về Ví Tổng mỗi ngày</span>
          </div>
        )}
      </div>

      {/* Ô 2: VÍ XU FOLLOW CHÉO (CHỈ DÙNG MUA GÓI — KHÔNG QUY ĐỔI RÚT TIỀN) */}
      <div className="p-4 sm:p-5 rounded-3xl bg-gradient-to-br from-purple-950/50 via-[#0E1124] to-[#080B14] border border-purple-500/40 shadow-xl space-y-3 relative overflow-hidden">
        <div className="absolute -top-10 -right-10 w-36 h-36 bg-purple-500/15 rounded-full blur-2xl pointer-events-none" />

        <div className="flex items-start justify-between gap-2 relative z-10">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-purple-500/20 border border-purple-400/40 flex items-center justify-center text-purple-300 shrink-0">
              <RefreshCw className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <h4 className="text-xs sm:text-sm font-black text-white font-display uppercase tracking-wide">
                  Ô Thưởng Người Mới (+50K) &amp; Giới Thiệu (+20K)
                </h4>
                <FeatureGuideTooltip
                  title={
                    isGrowthPackagesHidden
                      ? 'Ô Thưởng Người Mới (+50.000 Xu), Giới Thiệu (+20.000 Xu) & Tương Tác Chéo (Không Rút Tiền)'
                      : 'Ô Thưởng Người Mới (+50.000 Xu), Giới Thiệu (+20.000 Xu) & Follow Chéo (Chỉ Mua Gói — Không Rút Tiền)'
                  }
                  description="Ô này chứa: (1) Quà chào mừng người mới +50.000 Xu (tối đa 1 lần/thiết bị), (2) Thưởng giới thiệu +20.000 Xu/người (cộng sau khi người mới kết nối MXH thật & hoàn thành 1 nhiệm vụ), và (3) Xu đi Follow / Tương tác chéo. Tách riêng 100% với Ô Nhiệm Vụ!"
                  steps={[
                    'Toàn bộ 50.000 Xu người mới và 20.000 Xu giới thiệu CHỈ nằm tại ô thưởng này — tuyệt đối KHÔNG rớt vào Ô Nhiệm Vụ và KHÔNG rút thành tiền mặt.',
                    isGrowthPackagesHidden
                      ? 'Dùng để tạo chiến dịch Tương Tác Chéo (Follow chéo, Thả tim chéo, Comment, Share, Xem video & Xem Live chéo) kéo kênh của bạn.'
                      : 'Chỉ được dùng để nâng cấp / mua gói chạy dịch vụ Follow, Thả Tim, Like, View cho kênh của bạn.',
                    'Người giới thiệu chỉ nhận +20.000 Xu khi người mới kết nối tài khoản MXH thật, hoàn thành 1 nhiệm vụ và không trùng thiết bị/IP.'
                  ]}
                  tips={
                    isGrowthPackagesHidden
                      ? 'Dùng Xu trong Ví Tương Tác Chéo để tạo chiến dịch Follow chéo, Thả tim chéo & Xem Live chéo cho kênh của bạn!'
                      : 'Muốn rút tiền mặt (min 500.000đ), hãy tự đi làm Nhiệm Vụ chính thức để tích lũy vào Ví Xu Làm Nhiệm Vụ.'
                  }
                  badge={isGrowthPackagesHidden ? 'CHỈ TƯƠNG TÁC CHÉO' : 'CHỈ NÂNG CẤP MUA GÓI'}
                  size="sm"
                />
              </div>
              <span className="text-[10px] font-mono text-purple-300 font-bold flex items-center gap-1">
                <Lock className="w-3 h-3 text-amber-400 shrink-0" />
                <span>
                  {isGrowthPackagesHidden
                    ? 'Dùng tạo chiến dịch Follow / Tim / Live chéo cộng đồng'
                    : 'Chỉ mua gói Follow / Tim / Like • Không rút tiền'}
                </span>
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
              <span>Mua Gói</span>
            </button>
          )}
        </div>

        <div className="flex items-baseline justify-between gap-2 relative z-10 pt-1">
          <div>
            <div className="text-2xl sm:text-3xl font-black text-purple-300 font-mono font-mono-numbers leading-none">
              {crossFollowCoins.toLocaleString()} <span className="text-sm text-pink-300">Xu</span>
            </div>
            <div className="text-[11px] text-slate-300 font-mono mt-1">
              Trạng thái:{' '}
              <strong className="text-amber-300">
                {isGrowthPackagesHidden
                  ? 'Sẵn sàng tạo chiến dịch Tương Tác Chéo'
                  : 'Mua được tất cả gói tăng trưởng'}
              </strong>
            </div>
          </div>
          <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-purple-500/20 text-purple-200 border border-purple-400/35">
            {isGrowthPackagesHidden ? 'Ví Tương Tác Chéo' : 'Không rút tiền'}
          </span>
        </div>

        <div className="p-2.5 rounded-xl bg-black/40 border border-white/5 text-[10px] text-slate-300 font-mono flex items-center justify-between gap-2 relative z-10">
          <span className="flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-purple-400 shrink-0" />
            <span>
              {isGrowthPackagesHidden
                ? 'Tự động ưu tiên dùng Xu Tương Tác Chéo khi tạo chiến dịch'
                : 'Tự động ưu tiên dùng Xu Follow Chéo khi mua gói'}
            </span>
          </span>
        </div>
      </div>
    </div>
  );
};
