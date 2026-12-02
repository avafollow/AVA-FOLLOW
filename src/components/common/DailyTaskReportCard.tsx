import React from 'react';
import {
  CheckCircle2,
  Clock,
  AlertCircle,
  Sparkles,
  Calendar,
  Gift,
  Zap,
  ArrowRight,
  Link2,
  Play,
  Award,
} from 'lucide-react';
import { useTikTokApp } from '../../context/TikTokAppContext';
import { getRankTierConfig } from '../../data/weeklyMissions';
import { getTimeUntilVietnamMidnight } from '../../utils/vnTime';

interface DailyTaskReportCardProps {
  variant?: 'tasks' | 'report';
  onGoToTasks?: () => void;
  onStartAutoFeed?: () => void;
}

const isPlaceholderConnection = (val?: string | null) => {
  if (!val) return true;
  const trimmed = val.trim().toLowerCase();
  return (
    !trimmed ||
    trimmed === '@chưa_kết_nối' ||
    trimmed === 'chưa kết nối' ||
    trimmed.includes('chưa kết nối')
  );
};

export const DailyTaskReportCard: React.FC<DailyTaskReportCardProps> = ({
  variant = 'report',
  onGoToTasks,
  onStartAutoFeed,
}) => {
  const {
    user,
    userMissions,
    analytics,
    checkInDaily,
    claimMissionReward,
    claimAllCategoryMissions,
    openLuckyWheel,
    isDailyChainCompleted,
    isGrowthPackagesHidden,
  } = useTikTokApp();

  const tierCfg = getRankTierConfig(user.rankLevel);
  const dailyMissions = React.useMemo(
    () => (userMissions || []).filter((m) => m.category === 'daily'),
    [userMissions]
  );

  const doneMissions = dailyMissions.filter(
    (m) => m.completedCount >= m.targetCount || m.status === 'completed' || m.status === 'claimed'
  );
  const pendingMissions = dailyMissions.filter(
    (m) => m.completedCount < m.targetCount && m.status === 'active'
  );
  const unclaimedDoneMissions = dailyMissions.filter((m) => m.status === 'completed');

  const totalDaily = dailyMissions.length;
  const doneCount = doneMissions.length;
  const remainingCount = Math.max(0, totalDaily - doneCount);
  const totalTargetActions = dailyMissions.reduce((s, m) => s + (m.targetCount || 0), 0);
  const totalDoneActions = dailyMissions.reduce((s, m) => s + Math.min(m.completedCount || 0, m.targetCount || 0), 0);
  const remainingActions = Math.max(0, totalTargetActions - totalDoneActions);
  const progressPct = totalTargetActions > 0
    ? Math.min(100, Math.round((totalDoneActions / totalTargetActions) * 100))
    : totalDaily > 0
      ? Math.min(100, Math.round((doneCount / totalDaily) * 100))
      : 0;

  const isAllDone = totalDaily > 0 && remainingCount === 0;
  const isAllClaimed = totalDaily > 0 && dailyMissions.every((m) => m.status === 'claimed');

  const vnReset = getTimeUntilVietnamMidnight();
  const hoursLeft = vnReset.hours;
  const minutesLeft = vnReset.minutes;

  const connectedPlatforms: string[] = [];
  if (!isPlaceholderConnection(user.tiktokConnected)) connectedPlatforms.push('TikTok');
  if (!isPlaceholderConnection(user.facebookConnected)) connectedPlatforms.push('Facebook');
  if (!isPlaceholderConnection(user.youtubeConnected)) connectedPlatforms.push('YouTube');

  const missingPlatforms = ['TikTok', 'Facebook', 'YouTube'].filter(
    (p) => !connectedPlatforms.includes(p)
  );

  const totalTaskRewardXu = dailyMissions.reduce((sum, m) => sum + (m.rewardXu || 0), 0);

  return (
    <div className="p-4 sm:p-6 rounded-3xl bg-gradient-to-br from-[#0D111E] via-[#101528] to-[#0A0D18] border border-cyan-500/30 shadow-2xl space-y-5">
      {/* Header: Lịch Trình & Tổng Quan Hôm Nay */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 text-[11px] font-mono font-bold">
              <Calendar className="w-3.5 h-3.5" />
              <span>LỊCH TRÌNH &amp; BÁO CÁO NHIỆM VỤ HÔM NAY</span>
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 text-[10px] font-mono font-bold">
              {tierCfg.badge} • {tierCfg.shortTitle}
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/5 border border-white/10 text-slate-300 text-[10px] font-mono">
              <Clock className="w-3 h-3 text-rose-400" />
              <span>Reset 00:00 (VN) — Còn {hoursLeft}g {minutesLeft}p</span>
            </span>
          </div>

          <h3 className="text-base sm:text-lg font-black text-white font-display">
            Chỉ tiêu hôm nay: <span className="text-cyan-400">{tierCfg.dailyActionQuota.toLocaleString()} lượt</span> ({totalDaily} nhóm NV từ chiến dịch web) — Nhận{' '}
            <span className="text-neonGold">+{tierCfg.dailyEstimatedEarningsXu.toLocaleString()} Xu</span> +{' '}
            <span className="text-pink-300">{tierCfg.wheelSpinsBonus} Vòng Quay</span>
          </h3>
          <p className="text-xs text-slate-300 leading-relaxed">
            Hệ thống tự lấy mọi chiến dịch thật đang chạy trên web (thiếu sẽ tự bù Tương Tác Chéo). Xong từng mục nhận <strong>+{totalTaskRewardXu.toLocaleString()} Xu</strong>, đủ 100% nhận thêm <strong>+{tierCfg.dailyBundleRewardXu.toLocaleString()} Xu</strong> (lưu Ví Tạm Giữ 7 Ngày, hết 7 ngày tự động trả về ví).
          </p>
        </div>

        {/* Tiến Độ Tổng Hôm Nay */}
        <div className="p-3.5 rounded-2xl bg-black/50 border border-white/10 min-w-[230px] space-y-2 shrink-0">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-slate-400">Tiến độ hôm nay:</span>
            <span className={`font-black ${isAllDone ? 'text-emerald-400' : 'text-amber-300'}`}>
              {totalDoneActions}/{totalTargetActions} lượt ({progressPct}%)
            </span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-white/10 overflow-hidden">
            <div
              className={`h-full transition-all duration-500 ${
                isAllDone
                  ? 'bg-gradient-to-r from-emerald-500 to-green-400'
                  : 'bg-gradient-to-r from-rose-500 via-amber-500 to-cyan-400'
              }`}
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <div className="text-[11px] font-mono">
            {isAllDone ? (
              <span className="text-emerald-400 font-bold">✅ Đã xong đủ 100% chỉ tiêu hôm nay!</span>
            ) : (
              <span className="text-rose-300 font-bold">
                ⏳ Còn thiếu {remainingActions} lượt ({remainingCount} nhóm NV)
              </span>
            )}
          </div>
        </div>
      </div>

      {/* 2 Cột Rõ Ràng: Đã Làm Được vs Chưa Làm / Còn Thiếu Gì */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Cột Trái: ĐÃ LÀM ĐƯỢC HÔM NAY */}
        <div className="p-4 rounded-2xl bg-emerald-950/20 border border-emerald-500/30 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-emerald-300 font-black text-xs sm:text-sm uppercase font-mono">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Đã Làm Được Hôm Nay ({doneCount}/{totalDaily} NV)</span>
            </div>
            <span className="px-2 py-0.5 rounded-lg bg-emerald-500/15 text-emerald-300 text-[10px] font-mono font-bold">
              +{(analytics.todayEarningsCoins || 0).toLocaleString()} Xu hôm nay
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center text-[11px] font-mono">
            <div className="p-2 rounded-xl bg-black/40 border border-white/5">
              <div className="text-slate-400 text-[10px]">Video đã xem</div>
              <div className="font-black text-cyan-300">{analytics.todayVideosWatched || 0} video</div>
            </div>
            <div className="p-2 rounded-xl bg-black/40 border border-white/5">
              <div className="text-slate-400 text-[10px]">Điểm danh</div>
              <div className={`font-black ${analytics.checkedInToday ? 'text-emerald-400' : 'text-amber-300'}`}>
                {analytics.checkedInToday ? 'Đã xong ✓' : 'Chưa điểm danh'}
              </div>
            </div>
            <div className="p-2 rounded-xl bg-black/40 border border-white/5">
              <div className="text-slate-400 text-[10px]">Tài khoản MXH</div>
              <div className="font-black text-white">{connectedPlatforms.length}/3 kênh</div>
            </div>
          </div>

          {doneMissions.length === 0 ? (
            <div className="p-3 rounded-xl bg-black/30 border border-white/5 text-xs text-slate-400">
              Bạn chưa hoàn thành nhiệm vụ nào hôm nay. Hãy làm theo <strong>Bước 1 → Bước 2</strong> bên dưới để nhận Xu ngay!
            </div>
          ) : (
            <div className="space-y-1.5">
              {doneMissions.map((m) => (
                <div
                  key={m.defId}
                  className="p-2.5 rounded-xl bg-black/40 border border-emerald-500/20 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-white truncate">
                      ✓ {m.title}
                    </div>
                    <div className="text-[10px] text-emerald-300 font-mono">
                      Hoàn thành {m.completedCount}/{m.targetCount} • +{m.rewardXu.toLocaleString()} Xu
                    </div>
                  </div>
                  {m.status === 'completed' ? (
                    <button
                      type="button"
                      onClick={() => claimMissionReward(m.defId)}
                      className="px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-black font-black text-[10px] font-mono shrink-0 cursor-pointer"
                    >
                      Nhận Xu Ngay
                    </button>
                  ) : (
                    <span className="px-2 py-0.5 rounded-lg bg-emerald-500/15 text-emerald-300 text-[10px] font-mono font-bold shrink-0">
                      Đã nhận ✓
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Cột Phải: CHƯA LÀM & CÒN THIẾU BAO NHIÊU */}
        <div className="p-4 rounded-2xl bg-amber-950/15 border border-amber-500/30 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-amber-300 font-black text-xs sm:text-sm uppercase font-mono">
              <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
              <span>Chưa Làm &amp; Còn Thiếu ({remainingCount} NV)</span>
            </div>
            {unclaimedDoneMissions.length > 0 && (
              <span className="px-2 py-0.5 rounded-lg bg-amber-500/20 text-amber-200 text-[10px] font-mono font-bold animate-pulse">
                Có {unclaimedDoneMissions.length} thưởng chờ nhận
              </span>
            )}
          </div>

          {pendingMissions.length === 0 ? (
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 space-y-2 text-xs text-emerald-200">
              <div className="font-bold">🎉 Tuyệt vời! Không còn nhiệm vụ ngày nào bị thiếu hôm nay.</div>
              {!isAllClaimed ? (
                <button
                  type="button"
                  onClick={() => claimAllCategoryMissions('daily')}
                  className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-green-500 text-black font-black text-xs font-mono cursor-pointer inline-flex items-center gap-1.5 shadow-md"
                >
                  <Gift className="w-4 h-4" />
                  <span>Nhận Thưởng Gói Ngày (+{tierCfg.dailyBundleRewardXu.toLocaleString()} Xu)</span>
                </button>
              ) : isDailyChainCompleted ? (
                <button
                  type="button"
                  onClick={openLuckyWheel}
                  className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-rose-500 text-black font-black text-xs font-mono cursor-pointer inline-flex items-center gap-1.5 shadow-md"
                >
                  <Gift className="w-4 h-4" />
                  <span>Mở Vòng Quay May Mắn</span>
                </button>
              ) : null}
            </div>
          ) : (
            <div className="space-y-2">
              {pendingMissions.map((m) => {
                const missingCount = Math.max(0, m.targetCount - m.completedCount);
                return (
                  <div
                    key={m.defId}
                    className="p-2.5 rounded-xl bg-black/40 border border-amber-500/20 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-white truncate">{m.title}</div>
                      <div className="text-[10px] text-slate-400 font-mono">
                        Đã làm {m.completedCount}/{m.targetCount} • Xong nhận +{m.rewardXu.toLocaleString()} Xu
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-rose-500/20 border border-rose-500/40 text-rose-300 font-black text-[10px] font-mono shrink-0">
                      Còn thiếu {missingCount} lượt
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          {/* Việc phụ còn thiếu trong ngày */}
          <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] font-mono">
            {!analytics.checkedInToday && (
              <button
                type="button"
                onClick={checkInDaily}
                className="px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-200 font-bold cursor-pointer transition-colors"
              >
                📅 Chưa điểm danh hôm nay — Bấm nhận Xu ngay
              </button>
            )}
            {missingPlatforms.length > 0 && (
              <span className="px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-slate-300">
                <Link2 className="w-3 h-3 inline mr-1 text-cyan-400" />
                Chưa kết nối: {missingPlatforms.join(', ')}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* LỘ TRÌNH 3 BƯỚC ĐƠN GIẢN NHẤT */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-black text-white uppercase font-mono">
            <Sparkles className="w-4 h-4 text-neonGold" />
            <span>Hướng Dẫn Từng Bước (Dễ Hiểu • Làm Là Có Xu)</span>
          </div>
          <span className="text-[10px] text-slate-400 font-mono hidden sm:inline">
            {isGrowthPackagesHidden
              ? 'Làm đúng 3 bước để nhận đủ Xu thưởng & mở Vòng Quay May Mắn'
              : 'Làm đúng 3 bước để nhận đủ thưởng & mở khóa rút tiền'}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          {/* Bước 1 */}
          <div className="p-3.5 rounded-2xl bg-black/45 border border-cyan-500/30 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="px-2 py-0.5 rounded-lg bg-cyan-500/20 text-cyan-300 font-black font-mono text-[10px]">
                BƯỚC 1
              </span>
              <span className={`text-[10px] font-mono font-bold ${connectedPlatforms.length > 0 ? 'text-emerald-400' : 'text-amber-300'}`}>
                {connectedPlatforms.length > 0 ? `✓ Đã nối ${connectedPlatforms.join(', ')}` : 'Cần nối nick'}
              </span>
            </div>
            <div className="font-bold text-white">Kết nối tài khoản MXH</div>
            <p className="text-[11px] text-slate-300 leading-relaxed">
              Liên kết TikTok, Facebook hoặc YouTube ở trên. Làm nhiệm vụ kênh nào hệ thống tự dùng đúng nick đó.
            </p>
          </div>

          {/* Bước 2 */}
          <div className="p-3.5 rounded-2xl bg-black/45 border border-rose-500/30 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="px-2 py-0.5 rounded-lg bg-rose-500/20 text-rose-300 font-black font-mono text-[10px]">
                BƯỚC 2
              </span>
              <span className={`text-[10px] font-mono font-bold ${isAllDone ? 'text-emerald-400' : 'text-rose-300'}`}>
                {isAllDone ? `✓ Đã đủ ${totalTargetActions}/${totalTargetActions} lượt` : `Còn thiếu ${remainingActions} lượt`}
              </span>
            </div>
            <div className="font-bold text-white">Làm đủ {totalTargetActions} lượt nhiệm vụ ngày</div>
            <p className="text-[11px] text-slate-300 leading-relaxed">
              Mở trình lướt để xem video 15s, follow, thả tim hoặc bình luận. Làm 1 video được cộng dồn nhiều nhiệm vụ!
            </p>
          </div>

          {/* Bước 3 */}
          <div className="p-3.5 rounded-2xl bg-black/45 border border-amber-500/30 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="px-2 py-0.5 rounded-lg bg-amber-500/20 text-amber-300 font-black font-mono text-[10px]">
                BƯỚC 3
              </span>
              <span className={`text-[10px] font-mono font-bold ${isAllClaimed ? 'text-emerald-400' : 'text-amber-300'}`}>
                {isAllClaimed ? '✓ Đã mở trọn gói' : `Thưởng +${tierCfg.dailyBundleRewardXu.toLocaleString()} Xu`}
              </span>
            </div>
            <div className="font-bold text-white">Nhận Xu &amp; Vòng Quay</div>
            <p className="text-[11px] text-slate-300 leading-relaxed">
              {isGrowthPackagesHidden
                ? `Bấm nhận Xu từng nhiệm vụ, xong 100% nhận thêm +${tierCfg.dailyBundleRewardXu.toLocaleString()} Xu, +${tierCfg.wheelSpinsBonus} Vòng Quay và thăng cấp bậc mới.`
                : `Bấm nhận Xu từng nhiệm vụ, xong 100% nhận thêm +${tierCfg.dailyBundleRewardXu.toLocaleString()} Xu, +${tierCfg.wheelSpinsBonus} Vòng Quay và mở khóa Xem Live / Rút ATM.`}
            </p>
          </div>
        </div>
      </div>

      {/* Footer CTA + Mẹo đạt kết quả tốt nhất */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-white/10">
        <div className="text-[11px] text-slate-300 flex items-center gap-2">
          <Award className="w-4 h-4 text-amber-400 shrink-0" />
          <span>
            <strong>Mẹo đạt kết quả tốt nhất:</strong> Giữ nick thật, không hủy follow sau khi làm và hoàn thành đủ ngày để lên cấp bậc (nhân thưởng tới ×3.0).
          </span>
        </div>

        {variant === 'tasks' && onStartAutoFeed && (
          <button
            type="button"
            onClick={onStartAutoFeed}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-rose-600 to-pink-600 hover:opacity-95 text-white font-bold text-xs font-mono flex items-center justify-center gap-1.5 shadow-lg cursor-pointer shrink-0"
          >
            <Zap className="w-3.5 h-3.5 text-yellow-300 fill-current" />
            <span>{isAllDone ? 'Tiếp Tục Lướt Kiếm Thêm Xu' : `Làm Ngay (${remainingCount} NV Còn Thiếu)`}</span>
          </button>
        )}

        {variant === 'report' && onGoToTasks && (
          <button
            type="button"
            onClick={onGoToTasks}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 hover:opacity-95 text-white font-bold text-xs font-mono flex items-center justify-center gap-1.5 shadow-lg cursor-pointer shrink-0"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>{isAllDone ? 'Vào Trang Nhiệm Vụ' : `Vào Làm Ngay (Thiếu ${remainingCount} NV)`}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
};
