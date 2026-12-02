import { FLEXIBLE_LIVESTREAM_TIERS, LivestreamTaskItem } from '../types';

/**
 * Công thức ăn chia doanh thu chuẩn toàn sàn AVA:
 * - Bên mua trả 100% đơn giá gói / mắt xem
 * - Quỹ Người Xem / Làm Nhiệm Vụ: ĐÚNG 40% (chia đều từng phút xem thực tế)
 * - Phần Sàn giữ lại: 60% (20% Tiếp thị liên kết Affiliate + 20% Hệ thống & Bảo hành + 20% Lợi nhuận & Dự phòng rủi ro)
 */
export const WORKER_REVENUE_SHARE_RATIO = 0.4;
export const PLATFORM_AFFILIATE_RATIO = 0.2;
export const PLATFORM_WARRANTY_RATIO = 0.2;

export interface LivestreamPayoutBreakdown {
  buyerPricePerEye: number;
  targetMinutes: number;
  totalSteps: number;
  workerTotalRewardPerEye: number; // Đúng 40% ngân sách bên mua trả
  platformTotalRetained: number;   // Đúng 60% sàn giữ (Aff + Bảo hành + Vận hành)
  affiliateShare: number;          // 20% Affiliate
  warrantyShare: number;           // 20% Hệ thống & Bảo hành
  platformNetShare: number;        // 20% Lợi nhuận sàn & Dự phòng rủi ro
  rewardPerMinute: number;         // Xu trả đều mỗi phút (làm tròn xuống phần nguyên)
  finalStepReward: number;         // Xu phút cuối (bao gồm phần bù làm tròn để tổng = đúng 40%)
  stepBreakdown: Array<{
    minute: number;
    label: string;
    stepCoins: number;
    cumulativeCoins: number;
    platformCumulativeCoins: number;
  }>;
}

/**
 * Xác định số phút chuẩn của gói Livestream từ tiêu đề hoặc đơn vị gói.
 */
export const getPackageLivestreamMinutes = (title: string = '', unit: string = ''): number => {
  const combined = `${title} ${unit}`.toLowerCase();
  if (combined.includes('30 giây') || combined.includes('30s') || combined.includes('0.5 phút')) return 0.5;
  if (combined.includes('1 phút') || combined.includes('1p')) return 1;
  if (combined.includes('60 phút') || combined.includes('60p')) return 60;
  if (combined.includes('30 phút') || combined.includes('30p')) return 30;
  if (combined.includes('10 phút') || combined.includes('10p')) return 10;
  return 3;
};

/**
 * Tìm đơn giá mua 1 mắt livestream tham chiếu theo số phút (nếu không truyền trực tiếp từ gói).
 */
export const getDefaultBuyerPriceForLiveMinutes = (targetMinutes: number): number => {
  const safeMins = Number(targetMinutes) || 3;
  const matched = FLEXIBLE_LIVESTREAM_TIERS.find(t => t.minutes === safeMins);
  if (matched) return matched.buyerPricePerEye;
  return Math.max(200, Math.round(safeMins * 300));
};

/**
 * Tính bảng ăn chia chuẩn 40% Người Xem / 60% Sàn và chia đều từng phút.
 * Đảm bảo tuyệt đối: Tổng Xu trả cho người xem đủ phút === đúng 40% số tiền người mua trả.
 */
export const calculateLivestreamPayoutBreakdown = (
  buyerPricePerEye: number,
  targetMinutes: number
): LivestreamPayoutBreakdown => {
  const safeBuyerPrice = Math.max(0, Math.round(buyerPricePerEye || 0));
  const safeMinutes = Math.max(0.5, Number(targetMinutes) || 1);
  const workerTotalRewardPerEye = Math.round(safeBuyerPrice * WORKER_REVENUE_SHARE_RATIO);
  const platformTotalRetained = Math.max(0, safeBuyerPrice - workerTotalRewardPerEye);
  const affiliateShare = Math.round(safeBuyerPrice * PLATFORM_AFFILIATE_RATIO);
  const warrantyShare = Math.round(safeBuyerPrice * PLATFORM_WARRANTY_RATIO);
  const platformNetShare = Math.max(0, platformTotalRetained - affiliateShare - warrantyShare);

  const totalSteps = safeMinutes < 1 ? 1 : Math.max(1, Math.round(safeMinutes));
  const rewardPerMinute = Math.floor(workerTotalRewardPerEye / totalSteps);
  const finalStepReward = Math.max(0, workerTotalRewardPerEye - rewardPerMinute * (totalSteps - 1));

  const stepBreakdown: LivestreamPayoutBreakdown['stepBreakdown'] = [];
  let cumulative = 0;
  for (let m = 1; m <= totalSteps; m++) {
    const stepCoins = m === totalSteps ? finalStepReward : rewardPerMinute;
    cumulative += stepCoins;
    const proportionalBuyer = totalSteps === 1
      ? safeBuyerPrice
      : Math.round((safeBuyerPrice * m) / totalSteps);
    stepBreakdown.push({
      minute: m,
      label: safeMinutes < 1 ? `${Math.round(safeMinutes * 60)} giây` : `${m} phút`,
      stepCoins,
      cumulativeCoins: cumulative,
      platformCumulativeCoins: Math.max(0, proportionalBuyer - cumulative)
    });
  }

  return {
    buyerPricePerEye: safeBuyerPrice,
    targetMinutes: safeMinutes,
    totalSteps,
    workerTotalRewardPerEye,
    platformTotalRetained,
    affiliateShare,
    warrantyShare,
    platformNetShare,
    rewardPerMinute,
    finalStepReward,
    stepBreakdown
  };
};

/**
 * Lấy đúng số Xu nhận được ở phút thứ `nextStepIndex` (1-based) sao cho không bao giờ vượt quá tổng quỹ 40%.
 */
export const getLivestreamStepPayout = (
  workerTotalRewardPerEye: number,
  targetMinutes: number,
  nextStepIndex: number
): number => {
  const safeTotal = Math.max(0, Math.round(workerTotalRewardPerEye || 0));
  const safeMinutes = Math.max(0.5, Number(targetMinutes) || 1);
  const totalSteps = safeMinutes < 1 ? 1 : Math.max(1, Math.round(safeMinutes));
  const stepIdx = Math.max(1, Math.round(nextStepIndex || 1));

  if (stepIdx > totalSteps) return 0;
  const basePerStep = Math.floor(safeTotal / totalSteps);
  if (stepIdx === totalSteps) {
    return Math.max(0, safeTotal - basePerStep * (totalSteps - 1));
  }
  return basePerStep;
};

/**
 * Tổng Xu tích lũy người xem đã nhận sau `completedSteps` phút (từ phút 1 -> completedSteps).
 */
export const getLivestreamCumulativePayout = (
  workerTotalRewardPerEye: number,
  targetMinutes: number,
  completedSteps: number
): number => {
  const safeMinutes = Math.max(0.5, Number(targetMinutes) || 1);
  const totalSteps = safeMinutes < 1 ? 1 : Math.max(1, Math.round(safeMinutes));
  const done = Math.min(totalSteps, Math.max(0, Math.round(completedSteps || 0)));
  let total = 0;
  for (let i = 1; i <= done; i++) {
    total += getLivestreamStepPayout(workerTotalRewardPerEye, safeMinutes, i);
  }
  return total;
};

/**
 * Chuẩn hóa lại thông số chia Xu cho một `LivestreamTaskItem` (hỗ trợ cả task mới lẫn dữ liệu cũ trong localStorage).
 */
export const resolveLivestreamTaskBreakdown = (
  task: Pick<LivestreamTaskItem, 'targetMinutes' | 'totalRewardCoins' | 'rewardPerMinute' | 'buyerPricePerEye'>
): LivestreamPayoutBreakdown => {
  const targetMinutes = Math.max(0.5, Number(task.targetMinutes) || 3);
  const defaultBuyerPrice = getDefaultBuyerPriceForLiveMinutes(targetMinutes);
  const buyerPrice = task.buyerPricePerEye && task.buyerPricePerEye > 0
    ? task.buyerPricePerEye
    : task.totalRewardCoins && task.totalRewardCoins > 0
      ? Math.min(defaultBuyerPrice, Math.round(task.totalRewardCoins / WORKER_REVENUE_SHARE_RATIO))
      : defaultBuyerPrice;

  return calculateLivestreamPayoutBreakdown(buyerPrice, targetMinutes);
};
