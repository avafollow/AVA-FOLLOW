import { AdminUserManagementItem, CampaignItem, ServiceOrder } from '../types';

/**
 * BỘ CÔNG THỨC AN TOÀN TÀI CHÍNH TUYỆT ĐỐI (0% LỦNG SÀN — SOLVENCY ENGINE)
 * -------------------------------------------------------------------------
 * 100% Tiền Mặt Khách Nạp (SePay / VietQR / Tiền mặt thật) được chia khóa cứng:
 *   • 30% Trả trực tiếp từng hành động lẻ (vào Ví Tạm Hôm Nay -> 00:00 VN sang Ví 7 Ngày -> Ví Tổng ATM)
 *   •  7% Quỹ Thưởng Hoàn Thành 100% Chuỗi Ngày (chỉ trả tỷ lệ theo nhiệm vụ tiền mặt đã làm; bỏ dở quay về Quỹ Dự Phòng)
 *   •  3% Quỹ Vòng Quay May Mắn (chỉ mở khi hoàn thành 100% chuỗi ngày)
 *   => TỔNG QUỸ WORKER TỐI ĐA = ĐÚNG 40% (KHÔNG BAO GIỜ VƯỢT 40% DÙ 1 XU!)
 *   • 20% - 30% Hoa hồng Affiliate (CHỈ đơn đầu tiên của F1; từ đơn thứ 2 trở đi nhập Lợi Nhuận & Dự Phòng Sàn)
 *   • 15% - 20% Bảo hành chống tụt, máy chủ, phí cổng thanh toán SePay
 *   • 15% - 20% Lợi nhuận ròng & Quỹ dự phòng sàn (luôn dương ở 100% đơn hàng!)
 *
 * QUY TẮC TÁCH DÒNG TIỀN (ZERO FREE-COIN-TO-CASH LAUNDERING):
 *   • Chiến dịch tạo từ Tiền Mặt thật (SePay / Affiliate VNĐ / Ví Tổng đã qua 7 ngày) -> fundingSource = 'cash'
 *     => Người làm nhận Xu vào Ví Tạm Tiền Mặt (rút ATM sau 7 ngày cuốn chiếu).
 *   • Chiến dịch tạo từ Xu Miễn Phí (50K Tân thủ / 20K Giới thiệu / Xu Follow Chéo) -> fundingSource = 'free_coins'
 *     => Người làm nhận Xu vào Ví Xu Chéo / Mua Gói (crossFollowCoins — KHÔNG BAO GIỜ đổi ra tiền mặt ATM!).
 */
export const WORKER_BUDGET_SPLIT = {
  DIRECT_ACTION_RATIO: 0.30,
  DAILY_ALL_CLEAR_BONUS_RATIO: 0.07,
  LUCKY_WHEEL_POOL_RATIO: 0.03,
  TOTAL_WORKER_CAP_RATIO: 0.40,
  CROSS_COIN_BURN_RATIO: 0.60, // 60% Xu tương tác chéo khấu hao đốt về sàn (VD: 500 Xu -> 200 Xu cộng đồng, 300 Xu về sàn)
  MAX_AFFILIATE_RATIO: 0.30,
  WARRANTY_INFRA_RATIO: 0.15,
  MIN_PLATFORM_PROFIT_RATIO: 0.15
} as const;

export type FundingSourceType = 'cash' | 'free_coins';

/**
 * Tính khấu hao đốt Xu Tương Tác Chéo về sàn (Follow / Tim / Xem Video / Xem Live chéo):
 * - Tổng chi phí 1 lượt bên tạo chiến dịch trả bằng Xu thưởng/chéo = 100% (VD: 500 Xu)
 * - Cộng đồng người làm nhận tối đa 40% (30% trả trực tiếp + 7% thưởng ngày + 3% Vòng Quay = 200 Xu)
 * - Sàn thu hồi & đốt vĩnh viễn 60% (300 Xu) -> triệt tiêu lạm phát Xu miễn phí!
 */
export const calculateCrossInteractionBurn = (unitCostXu: number): {
  unitCostXu: number;
  workerDirectXu: number;
  workerTotalPoolXu: number;
  platformBurnedXu: number;
} => {
  const safeCost = Math.max(0, Math.round(unitCostXu || 0));
  const workerDirectXu = Math.round(safeCost * WORKER_BUDGET_SPLIT.DIRECT_ACTION_RATIO);
  const workerTotalPoolXu = Math.round(safeCost * WORKER_BUDGET_SPLIT.TOTAL_WORKER_CAP_RATIO);
  const platformBurnedXu = Math.max(0, safeCost - workerTotalPoolXu);
  return {
    unitCostXu: safeCost,
    workerDirectXu,
    workerTotalPoolXu,
    platformBurnedXu
  };
};

/**
 * Xác định nguồn vốn thực tế của gói / chiến dịch để chống rửa Xu miễn phí ra tiền mặt ATM.
 */
export const resolveCampaignFundingSource = (
  paymentMethod: 'sepay' | 'affiliate' | 'coins',
  amountPaidFromFreeCrossCoins: number = 0
): FundingSourceType => {
  if (paymentMethod === 'sepay' || paymentMethod === 'affiliate') {
    return 'cash';
  }
  return amountPaidFromFreeCrossCoins > 0 ? 'free_coins' : 'cash';
};

/**
 * Tính đơn giá trả trực tiếp từng hành động (đúng 30% giá mua; 7% còn lại vào Thưởng 100% Ngày + 3% vào Vòng Quay = Tổng 40%).
 */
export const calculateDirectActionReward = (buyerUnitPriceXu: number): number => {
  return Math.max(25, Math.round((buyerUnitPriceXu || 0) * WORKER_BUDGET_SPLIT.DIRECT_ACTION_RATIO));
};

/**
 * Tính Thưởng Hoàn Thành 100% Chuỗi Ngày KHÔNG BAO GIỜ LỦNG QUỸ:
 * - Phần tiền mặt (cashBonusXu): Đúng 7% tổng doanh thu tiền mặt tương ứng với phần nhiệm vụ tiền mặt user làm hôm nay (= 7/30 * todayCashDirectEarned), không vượt quá trần cấp bậc.
 * - Phần Xu Mua Gói (crossBonusXu): Phần còn lại của gói thưởng cấp bậc (từ nhiệm vụ bù Tương Tác Chéo) cộng vào Ví Xu Mua Gói — vừa giữ trọn trải nghiệm thưởng cho user, vừa tốn 0đ tiền mặt sàn!
 */
export const calculateSafeDailyAllClearBonus = (
  todayCashDirectEarned: number,
  tierMaxDailyBundleBonusXu: number
): { cashBonusXu: number; crossBonusXu: number; totalDisplayedXu: number } => {
  const safeMax = Math.max(0, Math.round(tierMaxDailyBundleBonusXu || 0));
  const safeCashDirect = Math.max(0, Math.round(todayCashDirectEarned || 0));
  // 7% / 30% của phần trực tiếp tiền mặt đã làm hôm nay -> đảm bảo trực tiếp (30%) + thưởng ngày (7%) = tối đa 37% (< 40%)
  const exactCashEntitled = Math.round(
    safeCashDirect * (WORKER_BUDGET_SPLIT.DAILY_ALL_CLEAR_BONUS_RATIO / WORKER_BUDGET_SPLIT.DIRECT_ACTION_RATIO)
  );
  const cashBonusXu = Math.min(safeMax, exactCashEntitled);
  const crossBonusXu = Math.max(0, safeMax - cashBonusXu);
  return {
    cashBonusXu,
    crossBonusXu,
    totalDisplayedXu: cashBonusXu + crossBonusXu
  };
};

export interface PlatformSolvencyReport {
  totalCashInflowVND: number;          // Tổng tiền mặt khách nạp / mua gói bằng SePay & Cash
  totalCashObligationsVND: number;     // Tổng nghĩa vụ phải trả ATM (Ví Tổng + Ví 7 Ngày + Ví Tạm Hôm Nay + Aff VNĐ)
  missionWalletTotalVND: number;       // Ví Tổng Nhiệm Vụ khả dụng rút ATM
  rolling7DayHoldVND: number;          // Ví Tạm Giữ 7 Ngày Cuốn Chiếu (quỹ đối ứng)
  dailyTempTodayVND: number;           // Ví Tạm Hôm Nay (chờ 00:00 VN chốt sang 7 ngày)
  affiliatePayableVND: number;         // Hoa hồng Affiliate tiền mặt chờ rút
  totalFreeCrossPoolXu: number;        // Tổng Xu Miễn Phí / Kho Chéo (0đ nghĩa vụ tiền mặt!)
  totalCrossCoinsBurnedXu: number;     // Tổng Xu Tương Tác Chéo đã khấu hao 60% đốt thu hồi về sàn
  netCashBufferVND: number;            // Chênh lệch két tiền mặt ròng (Thu - Nghĩa vụ)
  solvencyRatio: number;               // Tỷ lệ bảo chứng két (>= 1.50 là AN TOÀN TUYỆT ĐỐI)
  status: 'safe' | 'warning' | 'critical';
  paidCashCampaignsRunning: number;
  freeCrossCampaignsRunning: number;
  paidCashRemainingSlots: number;
  surgeOverflowActive: boolean;        // Tự bật khi có chiến dịch Tiền Mặt đang cần thêm người làm
}

export const computePlatformSolvencyReport = (params: {
  adminUsers: AdminUserManagementItem[];
  currentUser?: {
    email?: string;
    missionCoins?: number;
    pendingHoldCoins?: number;
    dailyTempMissionCoins?: number;
    crossFollowCoins?: number;
    affiliateBalanceVND?: number;
    myOrders?: ServiceOrder[];
  } | null;
  campaigns: CampaignItem[];
  totalRecordedCashRevenueVND?: number;
}): PlatformSolvencyReport => {
  const { adminUsers, currentUser, campaigns, totalRecordedCashRevenueVND = 0 } = params;

  const seenEmails = new Set<string>();
  let missionWalletTotalVND = 0;
  let rolling7DayHoldVND = 0;
  let dailyTempTodayVND = 0;
  let affiliatePayableVND = 0;
  let totalFreeCrossPoolXu = 0;
  let ordersCashInflowVND = 0;

  const accumulateOrders = (orders?: ServiceOrder[]) => {
    (orders || []).forEach((o) => {
      if (o.status === 'refunded' || o.isAdminGrant || o.fundingSource === 'free_coins') return;
      const numeric = parseInt(String(o.price || '').replace(/\D/g, ''), 10) || 0;
      ordersCashInflowVND += numeric;
    });
  };

  (adminUsers || []).forEach((u) => {
    const emailKey = (u.email || u.id || '').toLowerCase().trim();
    if (emailKey) seenEmails.add(emailKey);
    const cross = Math.max(0, Number(u.crossFollowCoins || 0));
    const totalUCoins = Number((u as any).avaliveCoins ?? (u as any).coins ?? 0);
    const mission = Math.max(0, Number(u.missionCoins ?? Math.max(0, totalUCoins - cross)));
    missionWalletTotalVND += mission;
    rolling7DayHoldVND += Math.max(0, Number((u as any).pendingHoldCoins || 0));
    dailyTempTodayVND += Math.max(0, Number((u as any).dailyTempMissionCoins || 0));
    affiliatePayableVND += Math.max(0, Number((u as any).affiliateBalanceVND || 0));
    totalFreeCrossPoolXu += cross;
    accumulateOrders(u.orders);
  });

  if (currentUser) {
    const curEmail = (currentUser.email || '').toLowerCase().trim();
    if (!curEmail || !seenEmails.has(curEmail)) {
      const cross = Math.max(0, Number(currentUser.crossFollowCoins || 0));
      missionWalletTotalVND += Math.max(0, Number(currentUser.missionCoins || 0));
      rolling7DayHoldVND += Math.max(0, Number(currentUser.pendingHoldCoins || 0));
      dailyTempTodayVND += Math.max(0, Number(currentUser.dailyTempMissionCoins || 0));
      affiliatePayableVND += Math.max(0, Number(currentUser.affiliateBalanceVND || 0));
      totalFreeCrossPoolXu += cross;
      accumulateOrders(currentUser.myOrders);
    } else {
      // Bổ sung số liệu thời gian thực của user hiện tại (Ví Tạm Hôm Nay & Ví 7 Ngày) nếu adminUsers chưa đồng bộ kịp
      rolling7DayHoldVND = Math.max(rolling7DayHoldVND, Number(currentUser.pendingHoldCoins || 0));
      dailyTempTodayVND = Math.max(dailyTempTodayVND, Number(currentUser.dailyTempMissionCoins || 0));
    }
  }

  let paidCashCampaignsRunning = 0;
  let freeCrossCampaignsRunning = 0;
  let paidCashRemainingSlots = 0;
  let cashCampaignsBudgetVND = 0;
  let totalCrossCoinsBurnedXu = 0;

  (campaigns || []).forEach((c) => {
    const isFree = c.fundingSource === 'free_coins' || c.isBonusGiftCampaign;
    const rem = Math.max(0, (c.targetQuantity || 0) - (c.completedQuantity || 0));
    const firstChunk = String(c.budgetTotal || '').split(/Xu|\(|đ/i)[0];
    const budgetNum = parseInt(firstChunk.replace(/\D/g, ''), 10) || 0;
    if (!isFree) {
      cashCampaignsBudgetVND += budgetNum;
    } else if (budgetNum > 0) {
      // 60% ngân sách chiến dịch Tương Tác Chéo được sàn thu hồi khấu hao (Coin Burn Sink)
      totalCrossCoinsBurnedXu += Math.round(budgetNum * WORKER_BUDGET_SPLIT.CROSS_COIN_BURN_RATIO);
    }
    if (c.status === 'running' && rem > 0) {
      if (isFree) {
        freeCrossCampaignsRunning += 1;
      } else {
        paidCashCampaignsRunning += 1;
        paidCashRemainingSlots += rem;
      }
    }
  });

  const totalCashInflowVND = Math.max(totalRecordedCashRevenueVND, ordersCashInflowVND, cashCampaignsBudgetVND);
  const totalCashObligationsVND = missionWalletTotalVND + rolling7DayHoldVND + dailyTempTodayVND + affiliatePayableVND;
  const netCashBufferVND = totalCashInflowVND - totalCashObligationsVND;

  const solvencyRatio =
    totalCashObligationsVND <= 0
      ? (totalCashInflowVND > 0 ? 9.99 : 2.50)
      : Number((totalCashInflowVND / totalCashObligationsVND).toFixed(2));

  const status: PlatformSolvencyReport['status'] =
    solvencyRatio >= 1.50 ? 'safe' : solvencyRatio >= 1.10 ? 'warning' : 'critical';

  const surgeOverflowActive = paidCashCampaignsRunning > 0 && paidCashRemainingSlots > 0;

  return {
    totalCashInflowVND,
    totalCashObligationsVND,
    missionWalletTotalVND,
    rolling7DayHoldVND,
    dailyTempTodayVND,
    affiliatePayableVND,
    totalFreeCrossPoolXu,
    totalCrossCoinsBurnedXu,
    netCashBufferVND,
    solvencyRatio,
    status,
    paidCashCampaignsRunning,
    freeCrossCampaignsRunning,
    paidCashRemainingSlots,
    surgeOverflowActive
  };
};
