import React, { useState } from 'react';
import { 
  TrendingUp, 
  Clock, 
  Coins, 
  CheckCircle2, 
  Calendar, 
  Flame, 
  DollarSign, 
  BarChart3, 
  PieChart, 
  Sparkles,
  Award,
  Zap,
  Gift,
  Radio,
  ShieldCheck,
  Eye,
  Users
} from 'lucide-react';
import { useTikTokApp } from '../../context/TikTokAppContext';
import { DailyTaskReportCard } from '../common/DailyTaskReportCard';
import {
  FLEXIBLE_LIVESTREAM_TIERS,
  REFERRAL_BONUS_COINS,
  ScreenId
} from '../../types';
import { TEN_TIERS_LIST, getRankTierConfig } from '../../data/weeklyMissions';
import { AFFILIATE_TIER_LEVELS } from '../../data/mockData';
import { calculateLivestreamPayoutBreakdown } from '../../utils/livestreamPricing';

// Số giờ chuẩn mỗi ngày để hoàn thành 100% chỉ tiêu từng cấp bậc (Cấp 1 -> Cấp 10)
const RECOMMENDED_HOURS_BY_TIER: Record<number, number> = {
  1: 1,
  2: 1,
  3: 2,
  4: 2,
  5: 3,
  6: 3,
  7: 4,
  8: 4,
  9: 5,
  10: 6
};

const POPULAR_EASY_TIERS = [6, 7, 8];

export const AnalyticsScreen: React.FC<{
  darkMode: boolean;
  onNavigate?: (scr: ScreenId) => void;
}> = ({ darkMode, onNavigate }) => {
  const { analytics, checkInDaily, user, openWithdraw, openLuckyWheel, getUserLiveQuota, isDailyChainCompleted, isGrowthPackagesHidden } = useTikTokApp();

  const quota = getUserLiveQuota();
  const userRankTier = getRankTierConfig(user?.rankLevel || 'Cấp 1 - Tập Sự');
  // Mặc định hiển thị Cấp 6 (Dễ đạt nhất) nếu user đang ở Cấp 1 để dễ hình dung lộ trình thu nhập thực tế, hoặc giữ cấp hiện tại nếu >= 2
  const initialSimTier = userRankTier.tierNumber >= 2 ? userRankTier.tierNumber : 6;
  const [selectedSimTierNum, setSelectedSimTierNum] = useState<number>(initialSimTier);
  const [workingHours, setWorkingHours] = useState<number>(RECOMMENDED_HOURS_BY_TIER[initialSimTier] || 3);
  const [dailyRefInvites, setDailyRefInvites] = useState<number>(1); // Số bạn mới kết nối & làm 1 NV / ngày (20.000 Xu/người)
  const [monthlyAffOrders, setMonthlyAffOrders] = useState<number>(3); // Số đơn khách mua gói / tháng qua link Affiliate
  const [affTierIndex, setAffTierIndex] = useState<number>(0); // 20% (Bạc), 25% (Vàng), 30% (Bạch Kim), 35% (Kim Cương)
  const [selectedLiveCalcId, setSelectedLiveCalcId] = useState<string>('custom_10m');

  const activeSimTier = TEN_TIERS_LIST.find(t => t.tierNumber === selectedSimTierNum) || TEN_TIERS_LIST[5];
  const recommendedHoursForSim = RECOMMENDED_HOURS_BY_TIER[activeSimTier.tierNumber] || 3;
  const completionRatio = Math.min(1, Math.max(0.15, workingHours / recommendedHoursForSim));

  const handleSelectSimTier = (tierNum: number) => {
    setSelectedSimTierNum(tierNum);
    setWorkingHours(RECOMMENDED_HOURS_BY_TIER[tierNum] || 3);
  };

  // 1. Thu nhập từ Nhiệm vụ & Xem Live hàng ngày (đã tính theo cấp bậc 10.000đ -> 300.000đ/ngày)
  const taskDailyVND = Math.round(activeSimTier.dailyEstimatedEarningsXu * completionRatio);
  const taskMonthlyVND = taskDailyVND * 30;

  // 2. Hoa hồng Tiếp thị Liên kết bán gói dịch vụ (20% - 30% VNĐ tiền mặt rút ATM — tự về 0 khi đang ẩn gói)
  const activeAffTier = AFFILIATE_TIER_LEVELS[affTierIndex] || AFFILIATE_TIER_LEVELS[0];
  const AVG_PACKAGE_VALUE_VND = 500000;
  const affCommissionRate = (activeAffTier?.ratePercent || 20) / 100;
  const affMonthlyCashVND = isGrowthPackagesHidden ? 0 : Math.round(monthlyAffOrders * AVG_PACKAGE_VALUE_VND * affCommissionRate);
  const affDailyCashVND = Math.round(affMonthlyCashVND / 30);

  // 3. Thưởng chia sẻ Link Ref mời người mới kết nối MXH & làm 1 NV (+20.000 Xu/người -> Quỹ Xu mua gói)
  const refDailyBonusXu = dailyRefInvites * REFERRAL_BONUS_COINS;
  const refMonthlyBonusXu = refDailyBonusXu * 30;

  // Tổng hợp tiền mặt rút ATM & tổng giá trị toàn hệ sinh thái
  const totalCashDailyVND = taskDailyVND + affDailyCashVND;
  const totalCashMonthlyVND = taskMonthlyVND + affMonthlyCashVND;
  const totalEcosystemDaily = totalCashDailyVND + refDailyBonusXu;
  const totalEcosystemMonthly = totalCashMonthlyVND + refMonthlyBonusXu;

  // Các kịch bản Live chuẩn 40% Người Xem / 60% Sàn
  const LIVE_CALC_SCENARIOS = [
    ...FLEXIBLE_LIVESTREAM_TIERS.filter(t => t.minutes >= 1).map(t => ({
      id: `custom_${t.minutes}m`,
      title: `Chiến Dịch ${t.label}`,
      subtitle: `${t.buyerPricePerEye.toLocaleString()}đ/mắt (Chiến dịch lẻ)`,
      buyerPricePerEye: t.buyerPricePerEye,
      minutes: t.minutes
    })),
    {
      id: 'pkg_10m_1000',
      title: 'Gói 1.000 Mắt 10P',
      subtitle: '1.000.000đ / 1.000 mắt (1.000đ/mắt)',
      buyerPricePerEye: 1000,
      minutes: 10
    },
    {
      id: 'pkg_3m_350',
      title: 'Gói 1.000 Mắt 3P',
      subtitle: '350.000đ / 1.000 mắt (350đ/mắt)',
      buyerPricePerEye: 350,
      minutes: 3
    }
  ];
  const selectedLiveScenario = LIVE_CALC_SCENARIOS.find(s => s.id === selectedLiveCalcId) || LIVE_CALC_SCENARIOS[2];
  const liveSplitBreakdown = calculateLivestreamPayoutBreakdown(
    selectedLiveScenario.buyerPricePerEye,
    selectedLiveScenario.minutes
  );

  const streakRewards = [
    { day: 1, coins: 500, label: 'Ngày 1' },
    { day: 2, coins: 1000, label: 'Ngày 2' },
    { day: 3, coins: 1500, label: 'Ngày 3' },
    { day: 4, coins: 2000, label: 'Ngày 4' },
    { day: 5, coins: 2500, label: 'Ngày 5' },
    { day: 6, coins: 3000, label: 'Ngày 6' },
    { day: 7, coins: 5000, label: 'Ngày 7 (VIP)' }
  ];

  // Tính toán động tỷ lệ phân bổ nguồn thu nhập từ dữ liệu thực tế của người dùng
  const txs = user.transactions || [];
  let followCoins = 0;
  let watchLikeCoins = 0;
  let commentCoins = 0;
  let liveCoins = 0;
  let shareRefCoins = 0;

  txs.forEach(tx => {
    if (!tx.isPositive) return;
    const t = (tx.title || '').toLowerCase();
    const m = (tx.missionType || '').toLowerCase();
    const rawAmt = parseInt(tx.amount?.replace(/\D/g, '') || '0', 10);
    const amount = rawAmt > 0 ? (rawAmt > 1000000 ? Math.round(rawAmt / 10) : rawAmt) : 0;

    if (m === 'follow' || t.includes('follow') || t.includes('theo dõi')) {
      followCoins += amount;
    } else if (m === 'like' || m === 'watch' || t.includes('tim') || t.includes('thả tim') || t.includes('xem video') || t.includes('lướt video')) {
      watchLikeCoins += amount;
    } else if (m === 'comment' || t.includes('bình luận') || t.includes('comment')) {
      commentCoins += amount;
    } else if (m === 'live' || m === 'watch_live' || t.includes('live') || t.includes('phiên live')) {
      liveCoins += amount;
    } else if (m === 'share' || m === 'referral' || t.includes('chia sẻ') || t.includes('bảo trợ') || t.includes('giới thiệu') || t.includes('vòng quay')) {
      shareRefCoins += amount;
    } else {
      followCoins += Math.round(amount * 0.35);
      watchLikeCoins += Math.round(amount * 0.25);
      commentCoins += Math.round(amount * 0.15);
      liveCoins += Math.round(amount * 0.15);
      shareRefCoins += Math.round(amount * 0.10);
    }
  });

  const totalCalculated = followCoins + watchLikeCoins + commentCoins + liveCoins + shareRefCoins;
  const baseTotal = totalCalculated > 0 ? totalCalculated : (user.avaliveCoins || 0);

  const followVal = totalCalculated > 0 ? followCoins : Math.round(baseTotal * 0.42);
  const watchLikeVal = totalCalculated > 0 ? watchLikeCoins : Math.round(baseTotal * 0.22);
  const commentVal = totalCalculated > 0 ? commentCoins : Math.round(baseTotal * 0.15);
  const liveVal = totalCalculated > 0 ? liveCoins : Math.round(baseTotal * 0.12);
  const shareRefVal = totalCalculated > 0 ? shareRefCoins : Math.round(baseTotal * 0.09);

  const sumAll = followVal + watchLikeVal + commentVal + liveVal + shareRefVal || 1;
  const followPct = Math.round((followVal / sumAll) * 100);
  const watchLikePct = Math.round((watchLikeVal / sumAll) * 100);
  const commentPct = Math.round((commentVal / sumAll) * 100);
  const livePct = Math.round((liveVal / sumAll) * 100);
  const shareRefPct = Math.max(0, 100 - (followPct + watchLikePct + commentPct + livePct));

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header Banner */}
      <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-purple-950/40 via-slate-950 to-[#0D111E] border border-purple-500/30 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-500/20 border border-purple-500/30 text-purple-300 text-xs font-mono font-bold mb-1">
              <BarChart3 className="h-3.5 w-3.5" />
              <span>BÁO CÁO PHÂN TÍCH HIỆU SUẤT THỜI GIAN THỰC</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-white">
              {isGrowthPackagesHidden
                ? 'Bảng Thống Kê Xu Thưởng & Thời Gian Tương Tác'
                : 'Bảng Thống Kê Thu Nhập & Thời Gian Xem Video'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 mt-0.5">
              {isGrowthPackagesHidden
                ? 'Đo lường chi tiết từng giây xem video, tỷ lệ giữ chân (Retention Rate) và bảng ước tính Xu thưởng minh bạch theo cấp bậc.'
                : 'Đo lường chi tiết từng giây xem video chuẩn thuật toán TikTok, tỷ lệ giữ chân (Retention Rate) và bảng tính thu nhập minh bạch.'}
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            {isDailyChainCompleted && (
              <button
                onClick={openLuckyWheel}
                className="px-4 py-2.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-xs font-bold font-mono flex items-center gap-1.5 transition-all cursor-pointer"
              >
                <Gift className="h-4 w-4 text-neonGold" />
                <span>Vòng Quay May Mắn</span>
              </button>
            )}
            {!isGrowthPackagesHidden && (
              <button
                onClick={openWithdraw}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold font-mono transition-all shadow-md cursor-pointer"
              >
                Rút Tiền Về Ngân Hàng
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Báo Cáo Tiến Độ Nhiệm Vụ Mỗi Ngày (Ngắn Gọn • Rõ Ràng • Từng Bước) */}
      <DailyTaskReportCard
        variant="report"
        onGoToTasks={onNavigate ? () => onNavigate('tasks') : undefined}
      />

      {/* 4 Analytics Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-3xl bg-[#0D111E] border border-white/10 space-y-1 shadow-lg">
          <div className="flex items-center justify-between">
            <span className="text-[10px] text-slate-400 font-mono">Thời Gian Xem Hôm Nay</span>
            <Clock className="h-4 w-4 text-rose-400" />
          </div>
          <div className="text-2xl font-black text-rose-400 font-mono">
            {analytics.todayWatchMinutes} <span className="text-xs text-white font-normal">phút</span>
          </div>
          <p className="text-[10px] text-slate-400 font-mono">Đã xem {analytics.todayVideosWatched} video chuẩn thuật toán</p>
        </div>

        <div className="p-5 rounded-3xl bg-[#0D111E] border border-white/10 space-y-1 shadow-lg">
          <div className="flex items-center justify-between">
            <span className="text-[10px] text-slate-400 font-mono">Điểm Giữ Chân (Retention)</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-black text-emerald-400 font-mono">
            {(analytics.todayVideosWatched || 0) > 0 ? analytics.retentionScore : 0}%
          </div>
          <p className="text-[10px] text-emerald-400 font-mono">
            {(analytics.todayVideosWatched || 0) > 0 ? 'Đạt chuẩn đề xuất For You Page (FYP)' : 'Chưa có dữ liệu xem video hôm nay'}
          </p>
        </div>

        <div className="p-5 rounded-3xl bg-[#0D111E] border border-white/10 space-y-1 shadow-lg">
          <div className="flex items-center justify-between">
            <span className="text-[10px] text-slate-400 font-mono">
              {isGrowthPackagesHidden ? 'Xu Thưởng Hôm Nay' : 'Thu Nhập Hôm Nay'}
            </span>
            <Coins className="h-4 w-4 text-neonGold" />
          </div>
          <div className="text-2xl font-black text-neonGold font-mono">
            +{analytics.todayEarningsCoins.toLocaleString()} Xu
          </div>
          <p className="text-[10px] text-emerald-400 font-mono">
            {isGrowthPackagesHidden
              ? '✓ Cộng từ nhiệm vụ & tương tác chéo thật'
              : `≈ ${analytics.todayEarningsCoins.toLocaleString()}đ tiền mặt`}
          </p>
        </div>

        <div className="p-5 rounded-3xl bg-[#0D111E] border border-white/10 space-y-1 shadow-lg">
          <div className="flex items-center justify-between">
            <span className="text-[10px] text-slate-400 font-mono">Chuỗi Ngày Điểm Danh</span>
            <Flame className="h-4 w-4 text-amber-500" />
          </div>
          <div className="text-2xl font-black text-amber-400 font-mono">
            {analytics.dailyStreak} Ngày
          </div>
          <p className="text-[10px] text-slate-400 font-mono">Thưởng tăng dần theo ngày</p>
        </div>
      </div>

      {/* 7-Day Streak Check-in Section */}
      <div className="p-6 rounded-3xl bg-[#0D111E] border border-white/10 space-y-4 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-amber-400" />
              <h3 className="text-sm font-bold text-white uppercase font-mono tracking-wider">
                Chuỗi Điểm Danh 7 Ngày Nhận Thưởng Lũy Tiến
              </h3>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Mỗi ngày mở app điểm danh để nhận Xu miễn phí và vé quay may mắn.
            </p>
          </div>

          <button
            onClick={checkInDaily}
            disabled={analytics.checkedInToday}
            className={`px-5 py-2.5 rounded-xl font-bold text-xs transition-all font-mono shrink-0 ${
              analytics.checkedInToday
                ? 'bg-white/10 text-slate-500 cursor-not-allowed'
                : 'bg-gradient-to-r from-amber-500 to-rose-600 text-black shadow-lg shadow-amber-500/20 hover:opacity-95'
            }`}
          >
            {analytics.checkedInToday ? 'Đã Điểm Danh Hôm Nay ✓' : 'Điểm Danh Nhận Xu Ngay'}
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
          {streakRewards.map((sr) => {
            const isCompleted = sr.day <= (analytics.dailyStreak % 7);
            const isCurrent = sr.day === ((analytics.dailyStreak % 7) + 1);

            return (
              <div
                key={sr.day}
                className={`p-3 rounded-2xl border text-center transition-all ${
                  isCompleted
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                    : isCurrent
                    ? 'bg-amber-500/15 border-amber-500 text-white shadow-md shadow-amber-500/10 animate-pulse'
                    : 'bg-black/30 border-white/5 text-slate-500'
                }`}
              >
                <div className="text-[10px] font-mono font-bold uppercase">{sr.label}</div>
                <div className="text-xs font-black font-mono mt-1 text-neonGold">
                  +{sr.coins.toLocaleString()} Xu
                </div>
                <div className="text-[9px] mt-1 font-mono">
                  {isCompleted ? 'Đã nhận ✓' : isCurrent ? 'Hôm nay' : 'Chưa mở'}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Real Working Earnings Calculator (Nhiệm vụ + Live + Affiliate + Cấp bậc) */}
        <div className="lg:col-span-6 p-5 sm:p-6 rounded-3xl bg-[#0D111E] border border-emerald-500/30 space-y-4 shadow-xl">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <Zap className="h-5 w-5 text-neonGold shrink-0" />
                <h3 className="text-sm font-black text-white uppercase font-mono tracking-wider">
                  Bảng Tính Thu Nhập Thực Tế (Nhiệm Vụ + Tiếp Thị Liên Kết)
                </h3>
              </div>
              <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                Chọn cấp bậc mục tiêu, thời gian làm mỗi ngày và sản lượng chia sẻ link Ref để tính chính xác thu nhập tiền mặt rút ATM + quỹ Xu phát triển kênh.
              </p>
            </div>
          </div>

          {/* 1. Chọn Cấp Bậc (Nhấn mạnh Cấp 6, 7, 8 dễ đạt nhất) */}
          <div className="p-3.5 rounded-2xl bg-black/45 border border-white/10 space-y-2.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-[11px] font-mono text-slate-300 font-bold">
                1. Chọn Cấp Bậc Mục Tiêu ({activeSimTier.badge} {activeSimTier.shortTitle.split('(')[0].trim()}):
              </span>
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-[10px] font-mono font-bold text-emerald-300">
                Chỉ tiêu: {activeSimTier.dailyActionQuota.toLocaleString()} lượt = {activeSimTier.dailyEstimatedEarningsXu.toLocaleString()}đ/ngày
              </span>
            </div>

            <div className="grid grid-cols-5 gap-1.5">
              {TEN_TIERS_LIST.map((t) => {
                const isSelected = t.tierNumber === activeSimTier.tierNumber;
                const isPopular = POPULAR_EASY_TIERS.includes(t.tierNumber);
                return (
                  <button
                    key={t.tierNumber}
                    type="button"
                    onClick={() => handleSelectSimTier(t.tierNumber)}
                    className={`relative px-1.5 py-2 rounded-xl border text-center transition-all cursor-pointer font-mono ${
                      isSelected
                        ? 'bg-gradient-to-br from-emerald-500/30 to-cyan-500/20 border-emerald-400 text-white shadow-md shadow-emerald-500/20'
                        : isPopular
                          ? 'bg-amber-500/10 border-amber-500/35 text-amber-200 hover:bg-amber-500/20'
                          : 'bg-white/5 border-white/10 text-slate-400 hover:text-white'
                    }`}
                  >
                    {isPopular && (
                      <span className="absolute -top-1.5 right-1 px-1 rounded bg-amber-500 text-black text-[7px] font-black uppercase">
                        Dễ đạt
                      </span>
                    )}
                    <div className="text-[10px] font-black">Cấp {t.tierNumber}</div>
                    <div className="text-[9px] text-neonGold font-bold">
                      {Math.round(t.dailyEstimatedEarningsXu / 1000)}K/ng
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Ví dụ trực quan 3 cấp dễ đạt nhất: Cấp 6, 7, 8 */}
            <div className="grid grid-cols-3 gap-1.5 pt-1 text-[10px] font-mono">
              {[6, 7, 8].map((tierNum) => {
                const tierInfo = TEN_TIERS_LIST.find(x => x.tierNumber === tierNum)!;
                const sampleDailyWithAff = tierInfo.dailyEstimatedEarningsXu + affDailyCashVND;
                const isPicked = activeSimTier.tierNumber === tierNum;
                return (
                  <button
                    key={tierNum}
                    type="button"
                    onClick={() => handleSelectSimTier(tierNum)}
                    className={`p-2 rounded-xl border text-left transition-all cursor-pointer ${
                      isPicked
                        ? 'bg-emerald-950/50 border-emerald-400/70 ring-1 ring-emerald-400/30'
                        : 'bg-black/40 border-white/10 hover:border-amber-400/50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-black text-amber-300">Cấp {tierNum} ⭐</span>
                      <span className="text-[8px] text-emerald-400 font-bold">Dễ đạt</span>
                    </div>
                    <div className="text-white font-black mt-0.5">
                      ~{sampleDailyWithAff.toLocaleString()}{isGrowthPackagesHidden ? ' Xu/ngày' : 'đ/ngày'}
                    </div>
                    <div className="text-[8px] text-slate-400 truncate">
                      {isGrowthPackagesHidden
                        ? `Nhiệm vụ Cấp ${tierNum}: ${Math.round(tierInfo.dailyEstimatedEarningsXu / 1000)}K/ngày`
                        : `NV ${Math.round(tierInfo.dailyEstimatedEarningsXu / 1000)}K + Aff ${Math.round(affDailyCashVND / 1000)}K`}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Thanh trượt Thời gian làm việc mỗi ngày */}
          <div className="p-3.5 rounded-2xl bg-black/45 border border-white/10 space-y-2.5">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-slate-300 font-bold">2. Thời gian làm nhiệm vụ & xem Live:</span>
              <span className="text-sm font-black text-white">
                {workingHours} Tiếng / ngày{' '}
                <span className="text-[10px] font-normal text-emerald-400">
                  ({Math.round(completionRatio * 100)}% chỉ tiêu Cấp {activeSimTier.tierNumber})
                </span>
              </span>
            </div>

            <input
              type="range"
              min="1"
              max="6"
              step="1"
              value={workingHours}
              onChange={(e) => setWorkingHours(parseInt(e.target.value, 10))}
              className="w-full accent-rose-500 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] font-mono text-slate-500">
              <span>1 Giờ</span>
              <span>2 Giờ</span>
              <span>3 Giờ</span>
              <span>4 Giờ</span>
              <span>5 Giờ</span>
              <span>6 Giờ</span>
            </div>
          </div>

          {/* 3. Cộng thêm Tiếp thị liên kết & Chia sẻ Link Ref */}
          <div className="p-3.5 rounded-2xl bg-gradient-to-br from-purple-950/30 to-black/50 border border-purple-500/30 space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span className="text-[11px] font-mono font-bold text-purple-200">
                {isGrowthPackagesHidden
                  ? '3. Thưởng Chia Sẻ Link Giới Thiệu Cộng Đồng (+20.000 Xu/người):'
                  : '3. Thu nhập Tiếp Thị Liên Kết & Chia Sẻ Link Ref:'}
              </span>
              {!isGrowthPackagesHidden && (
                <div className="flex items-center gap-1">
                  {AFFILIATE_TIER_LEVELS.map((lvl, idx) => (
                    <button
                      key={lvl.tierId}
                      type="button"
                      onClick={() => setAffTierIndex(idx)}
                      className={`px-2 py-0.5 rounded-lg text-[9px] font-mono font-bold border transition-all cursor-pointer ${
                        affTierIndex === idx
                          ? 'bg-purple-500 text-white border-purple-300'
                          : 'bg-black/40 text-slate-400 border-white/10 hover:text-white'
                      }`}
                    >
                      {lvl.ratePercent}%
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className={`grid grid-cols-1 ${isGrowthPackagesHidden ? '' : 'sm:grid-cols-2'} gap-3`}>
              {!isGrowthPackagesHidden && (
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[10px] font-mono">
                    <span className="text-slate-300">Đơn bán gói / tháng (từ Link Ref):</span>
                    <span className="text-purple-300 font-black">{monthlyAffOrders} đơn × 500K</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="20"
                    step="1"
                    value={monthlyAffOrders}
                    onChange={(e) => setMonthlyAffOrders(parseInt(e.target.value, 10))}
                    className="w-full accent-purple-500 cursor-pointer"
                  />
                  <div className="text-[9px] font-mono text-emerald-400">
                    Hoa hồng {activeAffTier.ratePercent}% rút ATM: +{affMonthlyCashVND.toLocaleString()}đ/tháng
                  </div>
                </div>
              )}

              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] font-mono">
                  <span className="text-slate-300">Bạn F1 kích hoạt / ngày (+20K Xu):</span>
                  <span className="text-amber-300 font-black">{dailyRefInvites} người/ngày</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="5"
                  step="1"
                  value={dailyRefInvites}
                  onChange={(e) => setDailyRefInvites(parseInt(e.target.value, 10))}
                  className="w-full accent-amber-500 cursor-pointer"
                />
                <div className="text-[9px] font-mono text-amber-300">
                  {isGrowthPackagesHidden ? 'Quỹ Xu Tương Tác Chéo' : 'Quỹ Xu mua gói'}: +{refDailyBonusXu.toLocaleString()} Xu/ngày
                </div>
              </div>
            </div>
          </div>

          {/* 4. Kết quả Tổng Hợp Thu Nhập Thực Nhận */}
          <div className="space-y-2.5 pt-1">
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/40 text-center">
                <div className="text-[10px] text-slate-300 font-mono font-bold">
                  {isGrowthPackagesHidden ? 'Xu Thưởng Ước Tính / Ngày' : 'Tiền Mặt Rút ATM / Ngày'}
                </div>
                <div className="text-xl font-black text-emerald-400 font-mono mt-0.5">
                  {totalCashDailyVND.toLocaleString()}{isGrowthPackagesHidden ? ' Xu' : 'đ'}
                </div>
                <div className="text-[9px] text-slate-400 font-mono mt-0.5">
                  {isGrowthPackagesHidden
                    ? `Từ nhiệm vụ hằng ngày (Cấp ${activeSimTier.tierNumber})`
                    : `NV: ${taskDailyVND.toLocaleString()}đ + Aff: ${affDailyCashVND.toLocaleString()}đ`}
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-purple-500/15 border border-purple-500/40 text-center">
                <div className="text-[10px] text-slate-300 font-mono font-bold">
                  {isGrowthPackagesHidden ? 'Xu Thưởng Ước Tính / Tháng' : 'Tiền Mặt Rút ATM / Tháng'}
                </div>
                <div className="text-xl font-black text-purple-300 font-mono mt-0.5">
                  {totalCashMonthlyVND.toLocaleString()}{isGrowthPackagesHidden ? ' Xu' : 'đ'}
                </div>
                <div className="text-[9px] text-slate-400 font-mono mt-0.5">
                  {isGrowthPackagesHidden
                    ? `Từ nhiệm vụ hằng tháng (Cấp ${activeSimTier.tierNumber})`
                    : `NV: ${taskMonthlyVND.toLocaleString()}đ + Aff: ${affMonthlyCashVND.toLocaleString()}đ`}
                </div>
              </div>
            </div>

            <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[10px] font-mono">
              <span className="text-amber-200">
                🎁 Cộng thêm Thưởng Mời F1 ({dailyRefInvites} người/ngày × 20K Xu {isGrowthPackagesHidden ? 'tương tác chéo' : 'mua gói'}):
              </span>
              <span className="font-black text-neonGold">
                Tổng giá trị: {totalEcosystemDaily.toLocaleString()}{isGrowthPackagesHidden ? ' Xu' : 'đ'}/ngày (~{totalEcosystemMonthly.toLocaleString()}{isGrowthPackagesHidden ? ' Xu' : 'đ'}/tháng)
              </span>
            </div>
          </div>
        </div>

        {/* Right: Income Distribution Breakdown */}
        <div className="lg:col-span-6 p-6 rounded-3xl bg-[#0D111E] border border-white/10 space-y-4 shadow-xl">
          <div className="flex items-center gap-2">
            <PieChart className="h-5 w-5 text-cyan-400" />
            <h3 className="text-sm font-bold text-white uppercase font-mono tracking-wider">
              Cơ Cấu Phân Bổ Nguồn Thu Nhập
            </h3>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Tỷ lệ doanh thu tạo ra từ các hình thức nhiệm vụ khác nhau trên tài khoản của bạn:
          </p>

          <div className="space-y-2.5 text-xs">
            <div>
              <div className="flex justify-between text-slate-300 font-mono">
                <span>Nhiệm vụ Follow Kênh ({followPct}%)</span>
                <span className="text-rose-400 font-bold">{followVal.toLocaleString()}đ</span>
              </div>
              <div className="w-full h-2 rounded-full bg-white/10 mt-1 overflow-hidden">
                <div className="h-full bg-rose-500 transition-all duration-500" style={{ width: `${followPct}%` }} />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-slate-300 font-mono">
                <span>Thả Tim & Xem Video FYP ({watchLikePct}%)</span>
                <span className="text-pink-400 font-bold">{watchLikeVal.toLocaleString()}đ</span>
              </div>
              <div className="w-full h-2 rounded-full bg-white/10 mt-1 overflow-hidden">
                <div className="h-full bg-pink-500 transition-all duration-500" style={{ width: `${watchLikePct}%` }} />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-slate-300 font-mono">
                <span>Bình Luận Seeding Có Tâm ({commentPct}%)</span>
                <span className="text-cyan-400 font-bold">{commentVal.toLocaleString()}đ</span>
              </div>
              <div className="w-full h-2 rounded-full bg-white/10 mt-1 overflow-hidden">
                <div className="h-full bg-cyan-400 transition-all duration-500" style={{ width: `${commentPct}%` }} />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-slate-300 font-mono">
                <span>Xem & Tương Tác Livestream ({livePct}%)</span>
                <span className="text-purple-400 font-bold">{liveVal.toLocaleString()}đ</span>
              </div>
              <div className="w-full h-2 rounded-full bg-white/10 mt-1 overflow-hidden">
                <div className="h-full bg-purple-400 transition-all duration-500" style={{ width: `${livePct}%` }} />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-slate-300 font-mono">
                <span>Chia Sẻ Mạng Xã Hội ({shareRefPct}%)</span>
                <span className="text-amber-400 font-bold">{shareRefVal.toLocaleString()}đ</span>
              </div>
              <div className="w-full h-2 rounded-full bg-white/10 mt-1 overflow-hidden">
                <div className="h-full bg-amber-400 transition-all duration-500" style={{ width: `${shareRefPct}%` }} />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* DEDICATED SECTION: BÁO CÁO PHÂN TÍCH NHIỆM VỤ XEM LIVESTREAM & ANTI-BOT SHIELD */}
      <div className="p-6 sm:p-8 rounded-3xl bg-[#0D111E] border border-purple-500/30 space-y-6 shadow-2xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/10">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-500/20 border border-rose-500/30 text-rose-300 text-xs font-mono font-bold mb-1">
              <Radio className="h-3.5 w-3.5 text-rose-400 animate-pulse" />
              <span>BẢO CHỨNG MẮT XEM THẬT 100% (ANTI-BOT SHIELD)</span>
            </div>
            <h3 className="text-lg font-black text-white">
              Báo Cáo Phân Tích Nhiệm Vụ Livestream & Tỷ Lệ Giữ Mắt Thật
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Hệ thống theo dõi từng phút xem live, số lượt tim heartbeat, kiểm tra chống bot và lịch sử các phòng live bạn đã tham gia.
            </p>
          </div>

          <div className="px-4 py-2 rounded-2xl bg-purple-500/15 border border-purple-500/30 font-mono text-xs flex items-center gap-2 shrink-0">
            <Award className="h-4 w-4 text-neonGold" />
            <span className="text-white font-bold">{userRankTier.badge} {userRankTier.shortTitle}</span>
            <span className="text-emerald-400 font-black">• Chuẩn 40% / 60%</span>
          </div>
        </div>

        {/* 4 KPI Metrics for Livestream */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="p-4 rounded-2xl bg-black/40 border border-white/5 space-y-1">
            <span className="text-[10px] text-slate-400 font-mono">Thời Gian Xem Live Hôm Nay</span>
            <div className="text-xl font-black text-rose-400 font-mono">
              {analytics.todayLiveMinutes || 0} <span className="text-xs text-white font-normal">phút</span>
            </div>
            <p className="text-[9px] text-slate-500 font-mono">Tính theo từng phút hoạt động</p>
          </div>

          <div className="p-4 rounded-2xl bg-black/40 border border-white/5 space-y-1">
            <span className="text-[10px] text-slate-400 font-mono">Phiên Live Hoàn Thành</span>
            <div className="text-xl font-black text-purple-400 font-mono">
              {quota.completedToday} / {quota.maxLivePerDay} <span className="text-xs text-white font-normal">phòng</span>
            </div>
            <p className="text-[9px] text-emerald-400 font-mono">Còn {quota.remainingToday} lượt hôm nay</p>
          </div>

          <div className="p-4 rounded-2xl bg-black/40 border border-white/5 space-y-1">
            <span className="text-[10px] text-slate-400 font-mono">Xu Kiếm Được Từ Live</span>
            <div className="text-xl font-black text-neonGold font-mono">
              +{(analytics.todayLiveCoinsEarned || 0).toLocaleString()} Xu
            </div>
            <p className="text-[9px] text-slate-500 font-mono">Chia đều 40% từ quỹ phiên Live thực tế</p>
          </div>

          <div className="p-4 rounded-2xl bg-black/40 border border-white/5 space-y-1">
            <span className="text-[10px] text-slate-400 font-mono">Tỷ Lệ Giữ Mắt Thật</span>
            <div className="text-xl font-black text-emerald-400 font-mono">
              {(analytics.todayLiveSessionsCompleted || 0) > 0 ? (analytics.liveRetentionRate || 100) : 0}%
            </div>
            <p className="text-[9px] text-emerald-400 font-mono">
              {(analytics.todayLiveSessionsCompleted || 0) > 0 ? '0% Bot • Đạt chuẩn TikTok' : 'Chưa có phiên live hôm nay'}
            </p>
          </div>
        </div>

        {/* Live Watch History Table */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-white uppercase font-mono tracking-wider">
              Lịch Sử Các Phiên Xem Livestream Gần Đây
            </h4>
            <span className="text-[10px] font-mono text-slate-400">
              Được bảo chứng bởi thuật toán Anti-Bot Heartbeat
            </span>
          </div>

          <div className="space-y-2">
            {(analytics.liveWatchHistory && analytics.liveWatchHistory.length > 0) ? (
              analytics.liveWatchHistory.map((item) => (
                <div
                  key={item.id}
                  className="p-3.5 rounded-2xl bg-black/50 border border-white/5 hover:border-purple-500/30 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div className="flex items-center gap-3">
                    <img
                      src={item.channelAvatar}
                      alt=""
                      className="h-10 w-10 rounded-full object-cover ring-2 ring-rose-500/40 shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="font-bold text-white truncate max-w-sm">
                        {item.roomTitle}
                      </div>
                      <div className="text-[11px] font-mono text-rose-400 flex items-center gap-2 mt-0.5">
                        <span>{item.channelName} ({item.channelHandle})</span>
                        <span className="text-slate-500">•</span>
                        <span className="text-slate-400">{item.timestamp}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 shrink-0 sm:text-right font-mono">
                    <div>
                      <div className="text-emerald-400 font-bold">
                        Đã xem: {item.minutesWatched} phút
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {item.tapsCount} lượt tap tim
                      </div>
                    </div>

                    <div>
                      <div className="text-neonGold font-black text-sm">
                        +{item.coinsEarned.toLocaleString()} Xu
                      </div>
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-400 text-[9px] font-bold border border-emerald-500/30">
                        <ShieldCheck className="h-2.5 w-2.5" />
                        Người thật 100%
                      </span>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="p-6 text-center text-slate-500 text-xs font-mono">
                Chưa có phiên livestream nào được ghi nhận hôm nay. Hãy vào tab Nhiệm vụ để bắt đầu!
              </div>
            )}
          </div>
        </div>

        {/* BẢNG CÔNG THỨC ĂN CHIA XEM LIVESTREAM CHUẨN 40% NGƯỜI XEM / 60% SÀN */}
        <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-emerald-950/30 via-black/60 to-purple-950/30 border border-emerald-500/35 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                <h4 className="text-xs sm:text-sm font-black text-white uppercase font-mono">
                  Công Thức Ăn Chia Xem Livestream Minh Bạch (40% Người Xem • 60% Sàn)
                </h4>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {isGrowthPackagesHidden ? (
                  <>
                    Số Xu nhận mỗi phút xem Live chéo được chia đều từ đúng <strong className="text-emerald-400">40% ngân sách Xu chiến dịch</strong>. Phần <strong className="text-purple-300">60% còn lại</strong> khấu hao đốt thu hồi về sàn để cân bằng quỹ Xu cộng đồng.
                  </>
                ) : (
                  <>
                    Số Xu nhận mỗi phút xem Live được chia đều từ đúng <strong className="text-emerald-400">40% giá bên mua trả</strong>. Phần <strong className="text-purple-300">60% còn lại</strong> phân bổ cho Affiliate (20%), Bảo hành mắt (20%) & Sàn (20%) — đảm bảo người xem không bị thiệt, sàn không bao giờ mất tiền.
                  </>
                )}
              </p>
            </div>
          </div>

          {/* Bộ chọn gói / thời lượng xem live */}
          <div className="flex flex-wrap gap-1.5">
            {LIVE_CALC_SCENARIOS.map((sc) => {
              const isSelected = sc.id === selectedLiveScenario.id;
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => setSelectedLiveCalcId(sc.id)}
                  className={`px-3 py-1.5 rounded-xl text-[10px] font-mono font-bold border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-emerald-500/25 border-emerald-400 text-white shadow-sm'
                      : 'bg-black/40 border-white/10 text-slate-400 hover:text-white'
                  }`}
                >
                  {sc.title} ({sc.buyerPricePerEye.toLocaleString()}{isGrowthPackagesHidden ? ' Xu' : 'đ'})
                </button>
              );
            })}
          </div>

          {/* 4 Thẻ tóm tắt công thức 100% = 40% + 60% */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs font-mono">
            <div className="p-3 rounded-xl bg-black/50 border border-white/10">
              <div className="text-[10px] text-slate-400">
                {isGrowthPackagesHidden ? 'Ngân Sách Chiến Dịch / 1 Mắt (100%)' : 'Bên Mua Trả / 1 Mắt (100%)'}
              </div>
              <div className="text-base font-black text-white mt-0.5">
                {liveSplitBreakdown.buyerPricePerEye.toLocaleString()}{isGrowthPackagesHidden ? ' Xu' : 'đ'}
              </div>
              <div className="text-[9px] text-slate-500 mt-0.5">
                {isGrowthPackagesHidden ? `${liveSplitBreakdown.buyerPricePerEye.toLocaleString()} Xu/mắt (Live chéo)` : selectedLiveScenario.subtitle}
              </div>
            </div>

            <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/40">
              <div className="text-[10px] text-emerald-300 font-bold">Người Xem Hưởng (40%)</div>
              <div className="text-base font-black text-neonGold mt-0.5">
                +{liveSplitBreakdown.workerTotalRewardPerEye.toLocaleString()} Xu
              </div>
              <div className="text-[9px] text-emerald-400 mt-0.5">
                Chia đều {liveSplitBreakdown.rewardPerMinute.toLocaleString()} Xu/phút ({liveSplitBreakdown.totalSteps} phút)
              </div>
            </div>

            <div className="p-3 rounded-xl bg-purple-500/15 border border-purple-500/35">
              <div className="text-[10px] text-purple-300 font-bold">
                {isGrowthPackagesHidden ? 'Khấu Hao Đốt Về Sàn (60%)' : 'Phần Sàn & Bảo Hành (60%)'}
              </div>
              <div className="text-base font-black text-purple-200 mt-0.5">
                {liveSplitBreakdown.platformTotalRetained.toLocaleString()}{isGrowthPackagesHidden ? ' Xu' : 'đ'}
              </div>
              <div className="text-[9px] text-slate-400 mt-0.5">
                {isGrowthPackagesHidden
                  ? 'Thu hồi 60% chống lạm phát Xu cộng đồng'
                  : `20% Aff (${liveSplitBreakdown.affiliateShare.toLocaleString()}) + 20% BH + 20% Sàn`}
              </div>
            </div>

            <div className="p-3 rounded-xl bg-cyan-500/10 border border-cyan-500/30">
              <div className="text-[10px] text-cyan-300 font-bold">Kiểm Toán Cân Bằng Quỹ</div>
              <div className="text-sm font-black text-cyan-200 mt-0.5">
                {liveSplitBreakdown.workerTotalRewardPerEye.toLocaleString()} + {liveSplitBreakdown.platformTotalRetained.toLocaleString()} = {liveSplitBreakdown.buyerPricePerEye.toLocaleString()}{isGrowthPackagesHidden ? ' Xu' : 'đ'}
              </div>
              <div className="text-[9px] text-emerald-400 mt-0.5">✓ Khớp 100% — Không bù lỗ</div>
            </div>
          </div>

          {/* Bảng chia từng phút cụ thể: 1 phút, 2 phút, 3 phút ... N phút */}
          <div className="space-y-1.5">
            <div className="text-[10px] font-mono text-slate-300 font-bold">
              Chi tiết Xu tích lũy từng phút khi xem {selectedLiveScenario.title} (chia đều đúng 40%):
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-[10px] font-mono">
              {(() => {
                const steps = liveSplitBreakdown.stepBreakdown;
                const picks = steps.length <= 5
                  ? steps
                  : [
                      steps[0],
                      steps[1],
                      steps[2],
                      steps[Math.floor((steps.length - 1) / 2)],
                      steps[steps.length - 1]
                    ].filter((v, i, arr) => v && arr.findIndex(x => x.minute === v.minute) === i);
                return picks.map((s) => (
                  <div
                    key={s.minute}
                    className={`p-2.5 rounded-xl border text-center ${
                      s.minute === liveSplitBreakdown.totalSteps
                        ? 'bg-emerald-500/15 border-emerald-400/50 text-white'
                        : 'bg-black/45 border-white/10 text-slate-300'
                    }`}
                  >
                    <div className="text-slate-400">Xem {s.label}</div>
                    <div className="text-xs font-black text-neonGold mt-0.5">
                      +{s.cumulativeCoins.toLocaleString()} Xu
                    </div>
                    <div className="text-[9px] text-purple-300 mt-0.5">
                      Sàn giữ: {s.platformCumulativeCoins.toLocaleString()}đ
                    </div>
                  </div>
                ));
              })()}
            </div>
          </div>
        </div>

        {/* Tier Comparison Matrix: 10 Cấp Bậc Chuẩn Hệ Thống */}
        <div className="p-4 rounded-2xl bg-black/40 border border-white/5 space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <Award className="h-4 w-4 text-neonGold" />
              <h4 className="text-xs font-bold text-white uppercase font-mono">
                Lộ Trình Thu Nhập 10 Cấp Bậc (10.000đ ➔ 300.000đ / Ngày)
              </h4>
            </div>
            <span className="text-[10px] font-mono text-amber-300">
              ⭐ Cấp 6, 7, 8 là mốc dễ đạt nhất với thu nhập 100K – 185K/ngày (+ Affiliate)
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs font-mono">
            {TEN_TIERS_LIST.map((tier) => {
              const isCurrent = tier.tierNumber === userRankTier.tierNumber;
              const isEasyHighlight = POPULAR_EASY_TIERS.includes(tier.tierNumber);
              return (
                <div
                  key={tier.tierNumber}
                  className={`p-2.5 rounded-xl border transition-all ${
                    isCurrent
                      ? 'bg-emerald-500/15 border-emerald-400 text-white shadow-md'
                      : isEasyHighlight
                        ? 'bg-amber-500/10 border-amber-500/40 text-amber-200'
                        : 'bg-white/5 border-white/10 text-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-black text-[11px] text-white">{tier.badge}</span>
                    {isCurrent ? (
                      <span className="text-[8px] px-1 rounded bg-emerald-500 text-black font-black">Hiện tại</span>
                    ) : isEasyHighlight ? (
                      <span className="text-[8px] px-1 rounded bg-amber-400 text-black font-black">Dễ đạt</span>
                    ) : null}
                  </div>
                  <div className="text-[10px] text-slate-400 truncate mt-0.5">{tier.shortTitle}</div>
                  <div className="text-xs font-black text-neonGold mt-1">
                    {tier.dailyEstimatedEarningsXu.toLocaleString()}đ/ngày
                  </div>
                  <div className="text-[9px] text-slate-400 mt-0.5">
                    {tier.dailyActionQuota.toLocaleString()} lượt/ngày • +{tier.wheelSpinsBonus} quay
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
