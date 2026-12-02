import { WeeklyMissionDef, WeeklyMissionConfig, UserWeeklyMission, MissionRank, MissionType, RankTierConfig } from '../types';
import { getVietnamDateKey, getVietnamEndOfDayIso, getVietnamTimeParts } from '../utils/vnTime';

// Đơn giá chuẩn 40% ngân sách thực tế từ giá bán gói (1 Xu = 1 VNĐ)
export const MISSION_UNIT_RATES_XU = {
  watch: 200,        // +200 Xu / video xem đủ 15s
  follow: 200,       // +200 Xu / kênh follow hoặc sub giữ 30 ngày
  like: 100,         // +100 Xu / lượt thả tim / like
  comment: 200,      // +200 Xu / bình luận seeding hợp lệ
  share: 240,        // +240 Xu / lượt chia sẻ lan tỏa
  liveMinute: 300,   // +300 Xu / phút xem livestream giữ mắt thật
  liveSession: 400,  // +400 Xu / phiên live tương tác đủ 3 phút
};

export const STREAK_REWARDS = {
  dailyAllClearBonus: 2500,
  weeklyStreakBonus: 20000,
  monthlyStreakBonus: 100000,
};

// ===== CẤU HÌNH 10 CẤP BẬC CHỈ PHÂN BIỆT SỐ LƯỢNG NHIỆM VỤ NGÀY & TỔNG XU (10.000 -> MAX 300.000 XU) =====
// Không ép cố định thể loại nhiệm vụ; web có chiến dịch nào (Follow, View, Tim, Comment, Share, Live) thì chia đều cho tất cả!
// Thiếu chiến dịch trả phí -> tự động bù thêm Tương Tác Chéo cộng đồng để đủ 100% chỉ tiêu ngày.
export const TEN_TIER_CONFIG: Record<string, RankTierConfig & { dailyActionQuota: number }> = {
  'Cấp 1 - Tập Sự': {
    tierNumber: 1,
    name: 'Cấp 1 - Tập Sự',
    shortTitle: 'Tập Sự (Đồng I)',
    badge: '🥉 Cấp 1',
    color: 'border-orange-500/40 text-orange-300 bg-orange-950/20',
    dailyMissionsCount: 3,
    dailyActionQuota: 40,
    weeklyMissionsCount: 2,
    rewardMultiplier: 1.0,
    wheelSpinsBonus: 1,
    minCompletedTasksToUnlock: 0,
    dailyEstimatedEarningsXu: 10000,
    dailyTaskRewardTotal: 7500,
    dailyBundleRewardXu: 2500,
    dailyTasksSummary: 'Chỉ tiêu 40 lượt/ngày (tự lấy theo chiến dịch đang chạy trên web; thiếu sẽ tự bù Tương Tác Chéo).',
    description: 'Cấp Tập Sự — Làm đủ 40 lượt/ngày theo chiến dịch web, nhận tổng 10.000 Xu/ngày + 1 Vòng Quay.',
    subMissionRewardXu: 2500,
    subMissionCompleteBonusXu: 0
  },
  'Cấp 2 - Khởi Nghiệp': {
    tierNumber: 2,
    name: 'Cấp 2 - Khởi Nghiệp',
    shortTitle: 'Khởi Nghiệp (Đồng II)',
    badge: '🥉 Cấp 2',
    color: 'border-amber-600/40 text-amber-300 bg-amber-950/20',
    dailyMissionsCount: 3,
    dailyActionQuota: 70,
    weeklyMissionsCount: 2,
    rewardMultiplier: 1.1,
    wheelSpinsBonus: 1,
    minCompletedTasksToUnlock: 10,
    dailyEstimatedEarningsXu: 18000,
    dailyTaskRewardTotal: 13500,
    dailyBundleRewardXu: 4500,
    dailyTasksSummary: 'Chỉ tiêu 70 lượt/ngày (phân bổ đều mọi loại chiến dịch thật đang chạy + bù Tương Tác Chéo).',
    description: 'Cấp 2 — Làm đủ 70 lượt/ngày, nhận tổng 18.000 Xu/ngày + 1 Vòng Quay.',
    subMissionRewardXu: 3500,
    subMissionCompleteBonusXu: 0
  },
  'Cấp 3 - Năng Động': {
    tierNumber: 3,
    name: 'Cấp 3 - Năng Động',
    shortTitle: 'Năng Động (Bạc I)',
    badge: '🥈 Cấp 3',
    color: 'border-slate-400/40 text-slate-200 bg-slate-800/30',
    dailyMissionsCount: 4,
    dailyActionQuota: 120,
    weeklyMissionsCount: 3,
    rewardMultiplier: 1.2,
    wheelSpinsBonus: 1,
    minCompletedTasksToUnlock: 25,
    dailyEstimatedEarningsXu: 30000,
    dailyTaskRewardTotal: 22500,
    dailyBundleRewardXu: 7500,
    dailyTasksSummary: 'Chỉ tiêu 120 lượt/ngày (phân bổ đều mọi loại chiến dịch thật đang chạy + bù Tương Tác Chéo).',
    description: 'Cấp 3 — Làm đủ 120 lượt/ngày, nhận tổng 30.000 Xu/ngày + 1 Vòng Quay.',
    subMissionRewardXu: 4500,
    subMissionCompleteBonusXu: 0
  },
  'Cấp 4 - Tương Tác': {
    tierNumber: 4,
    name: 'Cấp 4 - Tương Tác',
    shortTitle: 'Tương Tác (Bạc II)',
    badge: '🥈 Cấp 4',
    color: 'border-cyan-500/40 text-cyan-300 bg-cyan-950/20',
    dailyMissionsCount: 4,
    dailyActionQuota: 180,
    weeklyMissionsCount: 3,
    rewardMultiplier: 1.3,
    wheelSpinsBonus: 1,
    minCompletedTasksToUnlock: 50,
    dailyEstimatedEarningsXu: 45000,
    dailyTaskRewardTotal: 34000,
    dailyBundleRewardXu: 11000,
    dailyTasksSummary: 'Chỉ tiêu 180 lượt/ngày (tự tùy biến theo toàn bộ chiến dịch web + bù Tương Tác Chéo).',
    description: 'Cấp 4 — Làm đủ 180 lượt/ngày, nhận tổng 45.000 Xu/ngày + 1 Vòng Quay.',
    subMissionRewardXu: 6000,
    subMissionCompleteBonusXu: 0
  },
  'Cấp 5 - Tiên Phong': {
    tierNumber: 5,
    name: 'Cấp 5 - Tiên Phong',
    shortTitle: 'Tiên Phong (Vàng I)',
    badge: '🥇 Cấp 5',
    color: 'border-yellow-500/40 text-yellow-300 bg-yellow-950/20',
    dailyMissionsCount: 4,
    dailyActionQuota: 280,
    weeklyMissionsCount: 4,
    rewardMultiplier: 1.5,
    wheelSpinsBonus: 2,
    minCompletedTasksToUnlock: 100,
    dailyEstimatedEarningsXu: 70000,
    dailyTaskRewardTotal: 52500,
    dailyBundleRewardXu: 17500,
    dailyTasksSummary: 'Chỉ tiêu 280 lượt/ngày (tự tùy biến theo toàn bộ chiến dịch web + bù Tương Tác Chéo).',
    description: 'Cấp 5 (Vàng) — Làm đủ 280 lượt/ngày, nhận tổng 70.000 Xu/ngày + 2 Vòng Quay.',
    subMissionRewardXu: 8500,
    subMissionCompleteBonusXu: 0
  },
  'Cấp 6 - Chuyên Nghiệp': {
    tierNumber: 6,
    name: 'Cấp 6 - Chuyên Nghiệp',
    shortTitle: 'Chuyên Nghiệp (Vàng II)',
    badge: '🥇 Cấp 6',
    color: 'border-amber-400/40 text-amber-300 bg-amber-950/30',
    dailyMissionsCount: 5,
    dailyActionQuota: 400,
    weeklyMissionsCount: 4,
    rewardMultiplier: 1.7,
    wheelSpinsBonus: 2,
    minCompletedTasksToUnlock: 200,
    dailyEstimatedEarningsXu: 100000,
    dailyTaskRewardTotal: 75000,
    dailyBundleRewardXu: 25000,
    dailyTasksSummary: 'Chỉ tiêu 400 lượt/ngày (tự tùy biến theo toàn bộ chiến dịch web + bù Tương Tác Chéo).',
    description: 'Cấp 6 (Chuyên Nghiệp) — Làm đủ 400 lượt/ngày, nhận tổng 100.000 Xu/ngày + 2 Vòng Quay.',
    subMissionRewardXu: 12000,
    subMissionCompleteBonusXu: 0
  },
  'Cấp 7 - Tinh Anh': {
    tierNumber: 7,
    name: 'Cấp 7 - Tinh Anh',
    shortTitle: 'Tinh Anh (Bạch Kim I)',
    badge: '💠 Cấp 7',
    color: 'border-blue-400/40 text-blue-300 bg-blue-950/30',
    dailyMissionsCount: 5,
    dailyActionQuota: 560,
    weeklyMissionsCount: 5,
    rewardMultiplier: 2.0,
    wheelSpinsBonus: 2,
    minCompletedTasksToUnlock: 400,
    dailyEstimatedEarningsXu: 140000,
    dailyTaskRewardTotal: 105000,
    dailyBundleRewardXu: 35000,
    dailyTasksSummary: 'Chỉ tiêu 560 lượt/ngày (tự tùy biến theo toàn bộ chiến dịch web + bù Tương Tác Chéo).',
    description: 'Cấp 7 (Bạch Kim) — Làm đủ 560 lượt/ngày, nhận tổng 140.000 Xu/ngày + 2 Vòng Quay.',
    subMissionRewardXu: 15000,
    subMissionCompleteBonusXu: 0
  },
  'Cấp 8 - Thủ Lĩnh': {
    tierNumber: 8,
    name: 'Cấp 8 - Thủ Lĩnh',
    shortTitle: 'Thủ Lĩnh (Bạch Kim II)',
    badge: '💠 Cấp 8',
    color: 'border-indigo-400/40 text-indigo-300 bg-indigo-950/30',
    dailyMissionsCount: 5,
    dailyActionQuota: 740,
    weeklyMissionsCount: 5,
    rewardMultiplier: 2.2,
    wheelSpinsBonus: 3,
    minCompletedTasksToUnlock: 700,
    dailyEstimatedEarningsXu: 185000,
    dailyTaskRewardTotal: 138000,
    dailyBundleRewardXu: 47000,
    dailyTasksSummary: 'Chỉ tiêu 740 lượt/ngày (tự tùy biến theo toàn bộ chiến dịch web + bù Tương Tác Chéo).',
    description: 'Cấp 8 (Thủ Lĩnh) — Làm đủ 740 lượt/ngày, nhận tổng 185.000 Xu/ngày + 3 Vòng Quay.',
    subMissionRewardXu: 20000,
    subMissionCompleteBonusXu: 0
  },
  'Cấp 9 - Cao Thủ': {
    tierNumber: 9,
    name: 'Cấp 9 - Cao Thủ',
    shortTitle: 'Cao Thủ (Kim Cương I)',
    badge: '💎 Cấp 9',
    color: 'border-purple-400/40 text-purple-300 bg-purple-950/30',
    dailyMissionsCount: 5,
    dailyActionQuota: 960,
    weeklyMissionsCount: 6,
    rewardMultiplier: 2.5,
    wheelSpinsBonus: 3,
    minCompletedTasksToUnlock: 1200,
    dailyEstimatedEarningsXu: 240000,
    dailyTaskRewardTotal: 180000,
    dailyBundleRewardXu: 60000,
    dailyTasksSummary: 'Chỉ tiêu 960 lượt/ngày (tự tùy biến theo toàn bộ chiến dịch web + bù Tương Tác Chéo).',
    description: 'Cấp 9 (Kim Cương) — Làm đủ 960 lượt/ngày, nhận tổng 240.000 Xu/ngày + 3 Vòng Quay.',
    subMissionRewardXu: 25000,
    subMissionCompleteBonusXu: 0
  },
  'Cấp 10 - Huyền Thoại': {
    tierNumber: 10,
    name: 'Cấp 10 - Huyền Thoại',
    shortTitle: 'Huyền Thoại (Kim Cương VIP)',
    badge: '👑 Cấp 10',
    color: 'border-pink-500/50 text-pink-300 bg-gradient-to-r from-pink-950/40 to-purple-950/40',
    dailyMissionsCount: 5,
    dailyActionQuota: 1200,
    weeklyMissionsCount: 7,
    rewardMultiplier: 3.0,
    wheelSpinsBonus: 5,
    minCompletedTasksToUnlock: 2000,
    dailyEstimatedEarningsXu: 300000,
    dailyTaskRewardTotal: 230000,
    dailyBundleRewardXu: 70000,
    dailyTasksSummary: 'Chỉ tiêu tối đa 1.200 lượt/ngày (tự tùy biến theo chiến dịch web + bù Tương Tác Chéo).',
    description: '👑 Cấp 10 (Tối Đa ≤ 300K) — Làm đủ 1.200 lượt/ngày, nhận tổng 300.000 Xu/ngày + 5 Vòng Quay.',
    subMissionRewardXu: 30000,
    subMissionCompleteBonusXu: 0
  }
};

export const TEN_TIERS_LIST = Object.values(TEN_TIER_CONFIG);

export function getRankTierConfig(rank: string = 'Đồng'): RankTierConfig & { dailyActionQuota: number } {
  if (!rank) return TEN_TIER_CONFIG['Cấp 1 - Tập Sự'];
  if (rank.includes('10') || rank === 'Kim Cương') return TEN_TIER_CONFIG['Cấp 10 - Huyền Thoại'];
  if (rank.includes('9')) return TEN_TIER_CONFIG['Cấp 9 - Cao Thủ'];
  if (rank.includes('8')) return TEN_TIER_CONFIG['Cấp 8 - Thủ Lĩnh'];
  if (rank.includes('7')) return TEN_TIER_CONFIG['Cấp 7 - Tinh Anh'];
  if (rank.includes('6') || rank === 'Vàng') return TEN_TIER_CONFIG['Cấp 6 - Chuyên Nghiệp'];
  if (rank.includes('5')) return TEN_TIER_CONFIG['Cấp 5 - Tiên Phong'];
  if (rank.includes('4')) return TEN_TIER_CONFIG['Cấp 4 - Tương Tác'];
  if (rank.includes('3') || rank === 'Bạc') return TEN_TIER_CONFIG['Cấp 3 - Năng Động'];
  if (rank.includes('2')) return TEN_TIER_CONFIG['Cấp 2 - Khởi Nghiệp'];
  if (rank.includes('1') || rank === 'Đồng') return TEN_TIER_CONFIG['Cấp 1 - Tập Sự'];
  return TEN_TIER_CONFIG['Cấp 1 - Tập Sự'];
}

export function getNextRankTier(rank: string): (RankTierConfig & { dailyActionQuota: number }) | null {
  const current = getRankTierConfig(rank);
  const nextNum = current.tierNumber + 1;
  const next = TEN_TIERS_LIST.find(t => t.tierNumber === nextNum);
  return next || null;
}

export function getRankByTaskCount(count: number): RankTierConfig & { dailyActionQuota: number } {
  for (let i = TEN_TIERS_LIST.length - 1; i >= 0; i--) {
    if (count >= TEN_TIERS_LIST[i].minCompletedTasksToUnlock) {
      return TEN_TIERS_LIST[i];
    }
  }
  return TEN_TIERS_LIST[0];
}

// Chia đều tiến độ từng nhiệm vụ thành các chặng nhỏ (tổng thưởng = exact mission.rewardXu)
export function buildMissionSubMilestones(
  type: MissionType,
  targetCount: number,
  completedCount: number,
  totalMissionRewardXu: number = 1000
): { step: number; label: string; targetCount: number; isDone: boolean; rewardXu: number; isClaimed: boolean }[] {
  if (targetCount <= 0) return [];

  if (targetCount <= 4) {
    const baseSub = Math.floor(totalMissionRewardXu / targetCount);
    const remainder = totalMissionRewardXu - baseSub * targetCount;
    const list = [];
    for (let i = 1; i <= targetCount; i++) {
      let label = `Lượt #${i}`;
      if (type === 'watch') label = `Video #${i}: Xem đủ 15s`;
      else if (type === 'follow') label = `Kênh #${i}: Follow giữ 30 ngày`;
      else if (type === 'like') label = `Thả tim #${i}`;
      else if (type === 'comment') label = `Bình luận #${i}`;
      else if (type === 'live') label = `Xem live #${i}`;
      else if (type === 'share') label = `Chia sẻ #${i}`;

      list.push({
        step: i,
        label,
        targetCount: i,
        isDone: completedCount >= i,
        rewardXu: baseSub + (i === targetCount ? remainder : 0),
        isClaimed: false
      });
    }
    return list;
  }

  const numSteps = targetCount <= 20 ? 3 : 4;
  const baseSub = Math.floor(totalMissionRewardXu / numSteps);
  const remainder = totalMissionRewardXu - baseSub * numSteps;
  const list = [];
  const stepInterval = Math.ceil(targetCount / numSteps);

  for (let s = 1; s <= numSteps; s++) {
    const stepTarget = s === numSteps ? targetCount : Math.min(targetCount, s * stepInterval);
    let unit = 'lượt';
    if (type === 'watch') unit = 'video';
    else if (type === 'follow') unit = 'kênh';
    else if (type === 'like') unit = 'tim';
    else if (type === 'comment') unit = 'bình luận';
    else if (type === 'live') unit = 'phút live';
    else if (type === 'share') unit = 'chia sẻ';

    const label = s === numSteps ? `Cán đích: Đủ ${targetCount} ${unit}` : `Chặng ${s}: Đạt ${stepTarget} ${unit}`;

    list.push({
      step: s,
      label,
      targetCount: stepTarget,
      isDone: completedCount >= stepTarget,
      rewardXu: baseSub + (s === numSteps ? remainder : 0),
      isClaimed: false
    });
  }

  return list;
}

export interface LiveCampaignSupplyInput {
  type: MissionType;
  remainingSlots?: number;
}

/**
 * SINH NHIỆM VỤ NGÀY ĐỘNG THEO CHIẾN DỊCH THẬT TRÊN WEB (+ BÙ TƯƠNG TÁC CHÉO NẾU THIẾU)
 * - Không bắt buộc ngày nào cũng phải có đủ Live/Share/Comment.
 * - Website có chiến dịch loại nào -> phân bổ đúng loại đó cho mọi cấp bậc.
 * - Chỉ khác nhau tổng số lượng lượt làm mỗi ngày theo từng cấp bậc (Cấp 1: 40 lượt = 10.000 Xu -> Cấp 10: 1.200 lượt = 300.000 Xu).
 */
export function buildDynamicDailyMissionsForRank(
  rank: MissionRank | string = 'Đồng',
  livePool: LiveCampaignSupplyInput[] = [],
  crossPoolCount: number = 0
): UserWeeklyMission[] {
  const tierCfg = getRankTierConfig(rank);
  const quota = tierCfg.dailyActionQuota;
  const totalTaskBudget = tierCfg.dailyTaskRewardTotal;
  const todayEndIso = getVietnamEndOfDayIso();

  // Gom nguồn cung thật theo từng loại nhiệm vụ đang mở trên web (bỏ giỏ hàng/chuỗi/đối soát)
  const allowedTypes: MissionType[] = ['follow', 'watch', 'like', 'comment', 'share', 'live'];
  const supplyByType: Partial<Record<MissionType, number>> = {};
  let totalLiveSupply = 0;

  for (const item of livePool) {
    if (!allowedTypes.includes(item.type)) continue;
    const slots = Math.max(1, item.remainingSlots || 1);
    supplyByType[item.type] = (supplyByType[item.type] || 0) + slots;
    totalLiveSupply += slots;
  }

  const activeTypes = allowedTypes.filter((t) => (supplyByType[t] || 0) > 0);

  // Nếu chưa có chiến dịch trả phí hoặc chiến dịch trả phí chưa đủ -> Tự bù bằng Tương Tác Chéo cộng đồng
  const allocations: { type: MissionType; targetCount: number; sourceLabel: string }[] = [];

  if (activeTypes.length === 0) {
    // Web chưa có chiến dịch mua -> Bù toàn bộ chỉ tiêu ngày từ Kho Tương Tác Chéo (Follow/View/Tim/Share chéo)
    const watchPart = Math.round(quota * 0.5);
    const followPart = Math.round(quota * 0.3);
    const likePart = Math.max(1, quota - watchPart - followPart);
    allocations.push(
      { type: 'watch', targetCount: watchPart, sourceLabel: 'Chiến dịch & Xem video chéo cộng đồng' },
      { type: 'follow', targetCount: followPart, sourceLabel: 'Chiến dịch & Follow chéo cộng đồng' },
      { type: 'like', targetCount: likePart, sourceLabel: 'Chiến dịch & Thả tim chéo cộng đồng' }
    );
  } else {
    // Chia theo tỷ lệ thực tế của các chiến dịch đang có trên web
    let assigned = 0;
    const paidPortion = totalLiveSupply >= quota ? quota : Math.max(activeTypes.length, Math.min(quota, totalLiveSupply));

    activeTypes.forEach((t, idx) => {
      const share =
        idx === activeTypes.length - 1
          ? Math.max(1, paidPortion - assigned)
          : Math.max(1, Math.round(((supplyByType[t] || 1) / Math.max(1, totalLiveSupply)) * paidPortion));
      assigned += share;
      allocations.push({
        type: t,
        targetCount: share,
        sourceLabel: 'Phân bổ từ chiến dịch đang chạy trên web'
      });
    });

    // Nếu tổng lượt từ chiến dịch web vẫn thiếu so với chỉ tiêu ngày -> Bù phần thiếu từ Tương Tác Chéo
    const missingQuota = Math.max(0, quota - assigned);
    if (missingQuota > 0) {
      const existingFollow = allocations.find((a) => a.type === 'follow');
      if (existingFollow) {
        existingFollow.targetCount += missingQuota;
        existingFollow.sourceLabel = `Chiến dịch web + Bù ${missingQuota} lượt Tương Tác Chéo${crossPoolCount > 0 ? ' cộng đồng' : ''}`;
      } else {
        allocations.push({
          type: 'follow',
          targetCount: missingQuota,
          sourceLabel: 'Tự động bù từ Tương Tác Chéo để đủ chỉ tiêu ngày'
        });
      }
    }
  }

  const metaByType: Record<MissionType, { verb: string; unit: string; icon: string; desc: string }> = {
    watch:   { verb: 'Xem video đề xuất (15s)', unit: 'video', icon: '🎬', desc: 'Xem đủ 15 giây mỗi video từ chiến dịch web & cộng đồng.' },
    follow:  { verb: 'Follow / Sub kênh chỉ định', unit: 'kênh', icon: '👥', desc: 'Follow / Đăng ký kênh từ chiến dịch web (tự bù chéo khi thiếu).' },
    like:    { verb: 'Thả tim / Like bài & video', unit: 'lượt', icon: '❤️', desc: 'Thả tim / Like các bài đăng trong kho chiến dịch.' },
    comment: { verb: 'Bình luận seeding hợp lệ', unit: 'bình luận', icon: '💬', desc: 'Bình luận tích cực cho video chiến dịch trên web.' },
    share:   { verb: 'Chia sẻ video lan tỏa', unit: 'lượt chia sẻ', icon: '📣', desc: 'Chia sẻ chiến dịch ra mạng xã hội / hội nhóm.' },
    live:    { verb: 'Xem livestream giữ mắt thật', unit: 'phút live', icon: '🎙️', desc: 'Xem livestream thật của đối tác đang phát sóng.' },
    invite:  { verb: 'Giới thiệu thành viên', unit: 'người', icon: '🤝', desc: 'Mời người mới kết nối & làm nhiệm vụ.' },
    profile: { verb: 'Cập nhật hồ sơ', unit: 'lần', icon: '⭐', desc: 'Cập nhật hồ sơ.' },
    post:    { verb: 'Tương tác', unit: 'lượt', icon: '✨', desc: 'Tương tác cộng đồng.' },
    streak:  { verb: 'Tương tác', unit: 'lượt', icon: '🔥', desc: 'Tương tác đều.' }
  };

  // Chia đúng totalTaskBudget (từ Cấp 1 = 7.500 -> Cấp 10 = 230.000) theo trọng số số lượng để tổng = exact dailyTaskRewardTotal
  const totalAllocCount = allocations.reduce((s, a) => s + a.targetCount, 0) || 1;
  let distributedXu = 0;

  return allocations.map((alloc, idx) => {
    const meta = metaByType[alloc.type];
    const rewardXu =
      idx === allocations.length - 1
        ? Math.max(200, totalTaskBudget - distributedXu)
        : Math.max(200, Math.round((alloc.targetCount / totalAllocCount) * totalTaskBudget));
    distributedXu += rewardXu;

    return {
      defId: `dyn_daily_t${tierCfg.tierNumber}_${alloc.type}_${idx}`,
      title: `${meta.verb}: ${alloc.targetCount} ${meta.unit}`,
      description: `${meta.desc} (${alloc.sourceLabel}).`,
      type: alloc.type,
      category: 'daily',
      difficulty: tierCfg.tierNumber >= 7 ? 'hard' : tierCfg.tierNumber >= 4 ? 'medium' : 'easy',
      source: 'platform',
      rewardXu,
      targetCount: alloc.targetCount,
      completedCount: 0,
      status: 'active',
      expiresAt: todayEndIso,
      icon: meta.icon,
      tags: ['tự động theo chiến dịch', tierCfg.badge],
      subMilestones: buildMissionSubMilestones(alloc.type, alloc.targetCount, 0, rewardXu)
    };
  });
}

// Danh sách nhiệm vụ tuần gọn gàng (loại bỏ giỏ hàng, đối soát, chuỗi mốc và đặc biệt quỹ)
export const MISSION_POOL: WeeklyMissionDef[] = [
  { id: 'weekly_watch_100',  title: 'Xem 100 Video Trong Tuần',   description: 'Xem đủ 15s 100 video trong tuần (100 × 200 = 20.000 Xu).',         category: 'weekly', type: 'watch',   difficulty: 'medium', source: 'platform', minRank: 'Cấp 1 - Tập Sự',       baseRewardXu: 20000, targetCount: 100, icon: '🎯', tags: ['video', 'tuần'] },
  { id: 'weekly_follow_50',  title: 'Follow 50 Kênh Trong Tuần',  description: 'Follow 50 kênh từ chiến dịch web & chéo (50 × 200 = 10.000 Xu).',    category: 'weekly', type: 'follow',  difficulty: 'medium', source: 'platform', minRank: 'Cấp 1 - Tập Sự',       baseRewardXu: 10000, targetCount: 50,  icon: '🏆', tags: ['follow', 'tuần'] },
  { id: 'weekly_like_100',   title: 'Thả Tim 100 Video Tuần',     description: 'Thả tim 100 video trong tuần (100 × 100 = 10.000 Xu).',             category: 'weekly', type: 'like',    difficulty: 'medium', source: 'platform', minRank: 'Cấp 2 - Khởi Nghiệp', baseRewardXu: 10000, targetCount: 100, icon: '❤️‍🔥', tags: ['tim', 'tuần'] },
  { id: 'weekly_comment_30', title: 'Bình Luận 30 Video Tuần',    description: 'Seeding 30 bình luận hợp lệ trong tuần (30 × 200 = 6.000 Xu).',     category: 'weekly', type: 'comment', difficulty: 'medium', source: 'platform', minRank: 'Cấp 3 - Năng Động',   baseRewardXu: 6000,  targetCount: 30,  icon: '✍️', tags: ['comment', 'tuần'] },
  { id: 'weekly_share_40',   title: 'Chia Sẻ 40 Video Tuần',      description: 'Chia sẻ 40 video ra ngoài trong tuần (40 × 240 = 9.600 Xu).',       category: 'weekly', type: 'share',   difficulty: 'hard',   source: 'platform', minRank: 'Cấp 4 - Tương Tác',   baseRewardXu: 9600,  targetCount: 40,  icon: '📣', tags: ['share', 'tuần'] },
  { id: 'weekly_live_60m',   title: 'Xem Live 60 Phút Tuần',      description: 'Xem tổng 60 phút livestream trong tuần (60 × 300 = 18.000 Xu).',    category: 'weekly', type: 'live',    difficulty: 'hard',   source: 'platform', minRank: 'Cấp 5 - Tiên Phong',  baseRewardXu: 18000, targetCount: 60,  icon: '🎙️', tags: ['live', 'tuần'] },
  { id: 'weekly_follow_150', title: 'Follow 150 Kênh Tuần',       description: 'Follow 150 kênh trong tuần (150 × 200 = 30.000 Xu).',               category: 'weekly', type: 'follow',  difficulty: 'expert', source: 'platform', minRank: 'Cấp 7 - Tinh Anh',    baseRewardXu: 30000, targetCount: 150, icon: '💎', tags: ['follow', 'tuần'] },
  { id: 'weekly_watch_300',  title: 'Xem 300 Video Tuần',         description: 'Xem đủ 300 video chiến dịch web trong tuần (300 × 200 = 60.000 Xu).',category: 'weekly', type: 'watch',   difficulty: 'expert', source: 'platform', minRank: 'Cấp 8 - Thủ Lĩnh',    baseRewardXu: 60000, targetCount: 300, icon: '👑', tags: ['video', 'tuần'] },
];

export const RANK_MISSION_CONFIG: WeeklyMissionConfig = {
  weekNumber: Math.floor(Date.now() / (7 * 24 * 60 * 60 * 1000)),
  rankSlots: {
    ...TEN_TIER_CONFIG,
    'Đồng':      TEN_TIER_CONFIG['Cấp 1 - Tập Sự'],
    'Bạc':       TEN_TIER_CONFIG['Cấp 3 - Năng Động'],
    'Vàng':      TEN_TIER_CONFIG['Cấp 6 - Chuyên Nghiệp'],
    'Kim Cương': TEN_TIER_CONFIG['Cấp 10 - Huyền Thoại'],
  },
  packageBonusSlots: {
    'none':         0,
    'follow':       2,
    'engagement':   2,
    'watch':        2,
    'comment':      2,
    'share':        2,
    'combo':        4,
    'livestream':   5,
    'full_channel': 6,
  },
};

function seededRandom(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) & 0xffffffff;
    return (s >>> 0) / 0xffffffff;
  };
}

function shuffleWithSeed<T>(arr: T[], seed: number): T[] {
  const rng = seededRandom(seed);
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function generateWeeklyMissions(
  rank: MissionRank | string = 'Đồng',
  userId: string = 'user_default',
  hasPaidPackage: boolean = false,
  packageCategory?: string,
  livePool: LiveCampaignSupplyInput[] = [],
  crossPoolCount: number = 0
): UserWeeklyMission[] {
  const tierCfg = getRankTierConfig(rank);
  const userTierNum = tierCfg.tierNumber;

  const pkgKey = packageCategory || 'none';
  const bonusSlots = hasPaidPackage ? (RANK_MISSION_CONFIG.packageBonusSlots[pkgKey] ?? 2) : 0;
  const totalWeeklySlots = tierCfg.weeklyMissionsCount + Math.floor(bonusSlots / 2);

  const eligibleWeekly = MISSION_POOL.filter((m) => {
    const minTier = getRankTierConfig(m.minRank);
    return minTier.tierNumber <= userTierNum && m.category === 'weekly';
  });

  const now = new Date();
  const weekNum = Math.floor(Date.now() / (7 * 24 * 60 * 60 * 1000));
  const userHash = userId.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0);
  const weeklySeed = (weekNum * 997 + userHash) >>> 0;

  const shuffledWeekly = shuffleWithSeed(
    eligibleWeekly.length > 0 ? eligibleWeekly : MISSION_POOL,
    weeklySeed
  );
  const pickedWeekly = shuffledWeekly.slice(0, totalWeeklySlots);

  const { year, month, day } = getVietnamTimeParts(now);
  const vnToday = new Date(Date.UTC(year, month - 1, day));
  const dayOfWeek = vnToday.getUTCDay() || 7;
  const daysToMonday = 8 - dayOfWeek;
  const weekEnd = new Date(Date.UTC(year, month - 1, day + daysToMonday, -7, 0, 0, 0));
  const weekEndIso = weekEnd.toISOString();

  const dailyMissions = buildDynamicDailyMissionsForRank(rank, livePool, crossPoolCount);

  const weeklyMissions: UserWeeklyMission[] = pickedWeekly.map((def) => ({
    defId: def.id,
    title: def.title,
    description: def.description,
    type: def.type,
    category: 'weekly',
    difficulty: def.difficulty,
    source: 'platform',
    rewardXu: def.baseRewardXu,
    targetCount: def.targetCount,
    completedCount: 0,
    status: 'active',
    expiresAt: weekEndIso,
    icon: def.icon,
    tags: def.tags,
    subMilestones: buildMissionSubMilestones(def.type, def.targetCount, 0, def.baseRewardXu)
  }));

  return [...dailyMissions, ...weeklyMissions];
}

/**
 * Phân bổ đồng đều danh sách nhiệm vụ đa nền tảng (TikTok ↔ Facebook ↔ YouTube) cho toàn hệ thống theo ngày Việt Nam:
 * - Pass toàn bộ chiến dịch đang chạy trên web cho mọi thành viên (không phân biệt cấp bậc được làm loại nào).
 * - Lọc bỏ tuyệt đối 100% nhiệm vụ/kênh mà tài khoản đó ĐÃ từng làm (1 tài khoản chỉ làm 1 lần cho 1 kênh/mục tiêu).
 * - Ưu tiên chiến dịch trả phí còn slot trống lên đầu để người mua gói hoàn thành nhanh nhất.
 */
export function allocateTasksFairlyForMember<
  T extends {
    id: string;
    platform?: string;
    channelHandle?: string;
    remainingSlots?: number;
    status?: string;
    isBoosted?: boolean;
    isUrgent?: boolean;
    isRealCampaign?: boolean;
  }
>(
  items: T[],
  memberKey: string,
  dateKey: string = getVietnamDateKey(),
  options?: {
    excludeTaskIds?: Set<string> | Record<string, any>;
    excludeHandles?: Set<string>;
  }
): T[] {
  if (!items || items.length === 0) return [];

  const excludedMap = options?.excludeTaskIds;
  const excludedHandles = options?.excludeHandles;

  const eligible = items.filter((item) => {
    if (!item || !item.id) return false;
    if (item.status === 'completed' || item.status === 'ended') return false;
    if (typeof item.remainingSlots === 'number' && item.remainingSlots <= 0) return false;

    if (excludedMap) {
      if (excludedMap instanceof Set ? excludedMap.has(item.id) : Boolean(excludedMap[item.id])) {
        return false;
      }
    }
    if (excludedHandles && item.channelHandle) {
      const normHandle = item.channelHandle.toLowerCase().replace(/^@+/, '').trim();
      if (normHandle && excludedHandles.has(normHandle)) return false;
    }
    return true;
  });

  if (eligible.length <= 1) return eligible;

  const seedStr = `${dateKey}__${(memberKey || 'guest').toLowerCase().trim()}`;
  let seed = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    seed ^= seedStr.charCodeAt(i);
    seed = Math.imul(seed, 16777619);
  }

  const interleaveBalancedPlatforms = (list: T[], salt: number): T[] => {
    if (list.length <= 1) return list;
    const byPlat: Record<'tiktok' | 'facebook' | 'youtube', T[]> = {
      tiktok: [],
      facebook: [],
      youtube: []
    };
    list.forEach((item) => {
      const p = ((item.platform || 'tiktok').toLowerCase()) as 'tiktok' | 'facebook' | 'youtube';
      if (p === 'facebook') byPlat.facebook.push(item);
      else if (p === 'youtube') byPlat.youtube.push(item);
      else byPlat.tiktok.push(item);
    });

    const tt = shuffleWithSeed(byPlat.tiktok, (seed ^ salt ^ 0x11111111) >>> 0);
    const fb = shuffleWithSeed(byPlat.facebook, (seed ^ salt ^ 0x22222222) >>> 0);
    const yt = shuffleWithSeed(byPlat.youtube, (seed ^ salt ^ 0x33333333) >>> 0);

    const queues = [tt, fb, yt];
    const startOffset = Math.abs(seed) % 3;
    const rotatedQueues = [...queues.slice(startOffset), ...queues.slice(0, startOffset)];

    const result: T[] = [];
    const maxLen = Math.max(tt.length, fb.length, yt.length);
    for (let i = 0; i < maxLen; i++) {
      for (const q of rotatedQueues) {
        if (i < q.length) result.push(q[i]);
      }
    }
    return result;
  };

  const boosted = eligible.filter(t => t.isBoosted || t.isUrgent);
  const paidCampaigns = eligible.filter(t => !t.isBoosted && !t.isUrgent && t.isRealCampaign);
  const regular = eligible.filter(t => !t.isBoosted && !t.isUrgent && !t.isRealCampaign);
  return [
    ...interleaveBalancedPlatforms(boosted, 0x13579bdf),
    ...interleaveBalancedPlatforms(paidCampaigns, 0x5a5a5a5a),
    ...interleaveBalancedPlatforms(regular, 0x9e3779b9)
  ];
}
