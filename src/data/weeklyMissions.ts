import { WeeklyMissionDef, WeeklyMissionConfig, UserWeeklyMission, MissionRank, MissionType, RankTierConfig } from '../types';
import { getVietnamDateKey, getVietnamEndOfDayIso, getVietnamTimeParts } from '../utils/vnTime';

// Đơn giá chuẩn minh bạch cho từng hành động thực tế (1 Xu = 1 VNĐ)
// Bảo đảm công bằng cho người làm và bền vững tài chính 100% cho chủ gói/chiến dịch
export const MISSION_UNIT_RATES_XU = {
  watch: 200,        // +200 Xu / video xem đủ 15s
  follow: 200,       // +200 Xu / kênh follow hoặc sub giữ 30 ngày
  like: 100,         // +100 Xu / lượt thả tim / like
  comment: 200,      // +200 Xu / bình luận seeding hợp lệ
  share: 250,        // +250 Xu / lượt chia sẻ lan tỏa
  liveMinute: 300,   // +300 Xu / phút xem livestream giữ mắt thật
  liveSession: 500,  // +500 Xu / phiên live VIP tương tác đủ điều kiện
  post: 250,         // +250 Xu / lượt tương tác giỏ hàng / shop
  streak: 500,       // +500 Xu / mốc duy trì chuỗi tương tác liên tục
};

// Phần thưởng rương chuỗi mặc định ở Cấp 1 (được đồng bộ động theo cấp bậc thực tế)
export const STREAK_REWARDS = {
  dailyAllClearBonus: 1200,
  weeklyStreakBonus: 4000,
  monthlyStreakBonus: 20000,
};

// ===== CẤU HÌNH 10 CẤP BẬC THĂNG TIẾN TOÀN DIỆN (CHUẨN XÁC ĐẾN TỪNG XU) =====
// Công thức bất biến mọi cấp bậc:
// dailyTaskRewardTotal + dailyBundleRewardXu === dailyEstimatedEarningsXu
// Và dailyTaskRewardTotal === tổng thưởng từng nhiệm vụ trong TIER_DAILY_MISSIONS_MAP[tierNumber]
export const TEN_TIER_CONFIG: Record<string, RankTierConfig> = {
  'Cấp 1 - Tập Sự': {
    tierNumber: 1,
    name: 'Cấp 1 - Tập Sự',
    shortTitle: 'Tập Sự (Đồng I)',
    badge: '🥉 Cấp 1',
    color: 'border-orange-500/40 text-orange-300 bg-orange-950/20',
    dailyMissionsCount: 2,
    weeklyMissionsCount: 2,
    rewardMultiplier: 1.0,
    wheelSpinsBonus: 1,
    minCompletedTasksToUnlock: 0,
    dailyEstimatedEarningsXu: 2000,
    dailyTaskRewardTotal: 800,
    dailyBundleRewardXu: 1200,
    dailyTasksSummary: '2 NV ngày: Xem 3 video (600 Xu) + Follow 1 kênh (200 Xu) + Thưởng gói 1.200 Xu = 2.000 Xu.',
    description: 'Cấp khởi đầu — 2 nhiệm vụ đơn giản (5-10 phút), tổng 2.000 Xu/ngày + 1 Vòng Quay.',
    subMissionRewardXu: 200,
    subMissionCompleteBonusXu: 100
  },
  'Cấp 2 - Khởi Nghiệp': {
    tierNumber: 2,
    name: 'Cấp 2 - Khởi Nghiệp',
    shortTitle: 'Khởi Nghiệp (Đồng II)',
    badge: '🥉 Cấp 2',
    color: 'border-amber-600/40 text-amber-300 bg-amber-950/20',
    dailyMissionsCount: 3,
    weeklyMissionsCount: 2,
    rewardMultiplier: 1.1,
    wheelSpinsBonus: 1,
    minCompletedTasksToUnlock: 10,
    dailyEstimatedEarningsXu: 3500,
    dailyTaskRewardTotal: 1900,
    dailyBundleRewardXu: 1600,
    dailyTasksSummary: '3 NV ngày: Xem 5 video (1.000) + Follow 2 kênh (400) + Thả tim 5 video (500) + Thưởng gói 1.600 = 3.500 Xu.',
    description: 'Cấp 2 — 3 nhiệm vụ dễ (15-20 phút), tổng 3.500 Xu/ngày + 1 Vòng Quay.',
    subMissionRewardXu: 300,
    subMissionCompleteBonusXu: 200
  },
  'Cấp 3 - Năng Động': {
    tierNumber: 3,
    name: 'Cấp 3 - Năng Động',
    shortTitle: 'Năng Động (Bạc I)',
    badge: '🥈 Cấp 3',
    color: 'border-slate-400/40 text-slate-200 bg-slate-800/30',
    dailyMissionsCount: 4,
    weeklyMissionsCount: 3,
    rewardMultiplier: 1.2,
    wheelSpinsBonus: 1,
    minCompletedTasksToUnlock: 25,
    dailyEstimatedEarningsXu: 6000,
    dailyTaskRewardTotal: 3600,
    dailyBundleRewardXu: 2400,
    dailyTasksSummary: '4 NV ngày: Xem 8 video (1.600) + Follow 4 kênh (800) + Tim 8 video (800) + Cmt 2 video (400) + Gói 2.400 = 6.000 Xu.',
    description: 'Cấp 3 — 4 nhiệm vụ vừa (~30 phút), tổng 6.000 Xu/ngày + 1 Vòng Quay.',
    subMissionRewardXu: 400,
    subMissionCompleteBonusXu: 300
  },
  'Cấp 4 - Tương Tác': {
    tierNumber: 4,
    name: 'Cấp 4 - Tương Tác',
    shortTitle: 'Tương Tác (Bạc II)',
    badge: '🥈 Cấp 4',
    color: 'border-cyan-500/40 text-cyan-300 bg-cyan-950/20',
    dailyMissionsCount: 5,
    weeklyMissionsCount: 3,
    rewardMultiplier: 1.3,
    wheelSpinsBonus: 1,
    minCompletedTasksToUnlock: 50,
    dailyEstimatedEarningsXu: 10000,
    dailyTaskRewardTotal: 6700,
    dailyBundleRewardXu: 3300,
    dailyTasksSummary: '5 NV ngày: Xem 12 video (2.400) + Follow 6 kênh (1.200) + Tim 10 video (1.000) + Cmt 3 video (600) + Live 5p (1.500) + Gói 3.300 = 10.000 Xu.',
    description: 'Cấp 4 — 5 nhiệm vụ (~45 phút), tổng 10.000 Xu/ngày + 1 Vòng Quay.',
    subMissionRewardXu: 500,
    subMissionCompleteBonusXu: 400
  },
  'Cấp 5 - Tiên Phong': {
    tierNumber: 5,
    name: 'Cấp 5 - Tiên Phong',
    shortTitle: 'Tiên Phong (Vàng I)',
    badge: '🥇 Cấp 5',
    color: 'border-yellow-500/40 text-yellow-300 bg-yellow-950/20',
    dailyMissionsCount: 6,
    weeklyMissionsCount: 4,
    rewardMultiplier: 1.5,
    wheelSpinsBonus: 2,
    minCompletedTasksToUnlock: 100,
    dailyEstimatedEarningsXu: 16000,
    dailyTaskRewardTotal: 11800,
    dailyBundleRewardXu: 4200,
    dailyTasksSummary: '6 NV ngày: Xem 20 video (4.000) + Follow 10 kênh (2.000) + Tim 15 video (1.500) + Cmt 4 video (800) + Live 10p (3.000) + Share 2 video (500) + Gói 4.200 = 16.000 Xu.',
    description: 'Cấp 5 (Vàng) — 6 nhiệm vụ (~1.5 giờ), tổng 16.000 Xu/ngày + 2 Vòng Quay.',
    subMissionRewardXu: 600,
    subMissionCompleteBonusXu: 500
  },
  'Cấp 6 - Chuyên Nghiệp': {
    tierNumber: 6,
    name: 'Cấp 6 - Chuyên Nghiệp',
    shortTitle: 'Chuyên Nghiệp (Vàng II)',
    badge: '🥇 Cấp 6',
    color: 'border-amber-400/40 text-amber-300 bg-amber-950/30',
    dailyMissionsCount: 7,
    weeklyMissionsCount: 4,
    rewardMultiplier: 1.7,
    wheelSpinsBonus: 2,
    minCompletedTasksToUnlock: 200,
    dailyEstimatedEarningsXu: 24000,
    dailyTaskRewardTotal: 18250,
    dailyBundleRewardXu: 5750,
    dailyTasksSummary: '7 NV ngày: Xem 25 video (5.000) + Follow 15 kênh (3.000) + Tim 20 (2.000) + Cmt 5 (1.000) + Live 15p (4.500) + Share 5 (1.250) + Chuỗi 3 mốc (1.500) + Gói 5.750 = 24.000 Xu.',
    description: 'Cấp 6 (Chuyên Nghiệp) — 7 nhiệm vụ (~2-3 giờ), tổng 24.000 Xu/ngày + 2 Vòng Quay.',
    subMissionRewardXu: 800,
    subMissionCompleteBonusXu: 600
  },
  'Cấp 7 - Tinh Anh': {
    tierNumber: 7,
    name: 'Cấp 7 - Tinh Anh',
    shortTitle: 'Tinh Anh (Bạch Kim I)',
    badge: '💠 Cấp 7',
    color: 'border-blue-400/40 text-blue-300 bg-blue-950/30',
    dailyMissionsCount: 8,
    weeklyMissionsCount: 5,
    rewardMultiplier: 2.0,
    wheelSpinsBonus: 2,
    minCompletedTasksToUnlock: 400,
    dailyEstimatedEarningsXu: 34000,
    dailyTaskRewardTotal: 26100,
    dailyBundleRewardXu: 7900,
    dailyTasksSummary: '8 NV ngày: Xem 30 video (6.000) + Follow 20 kênh (4.000) + Tim 30 (3.000) + Cmt 8 (1.600) + Live 20p (6.000) + Share 8 (2.000) + Giỏ hàng 4 (1.000) + Chuỗi 5 mốc (2.500) + Gói 7.900 = 34.000 Xu.',
    description: 'Cấp 7 (Bạch Kim) — 8 nhiệm vụ (~3-4 giờ), tổng 34.000 Xu/ngày + 2 Vòng Quay.',
    subMissionRewardXu: 1000,
    subMissionCompleteBonusXu: 800
  },
  'Cấp 8 - Thủ Lĩnh': {
    tierNumber: 8,
    name: 'Cấp 8 - Thủ Lĩnh',
    shortTitle: 'Thủ Lĩnh (Bạch Kim II)',
    badge: '💠 Cấp 8',
    color: 'border-indigo-400/40 text-indigo-300 bg-indigo-950/30',
    dailyMissionsCount: 9,
    weeklyMissionsCount: 5,
    rewardMultiplier: 2.2,
    wheelSpinsBonus: 3,
    minCompletedTasksToUnlock: 700,
    dailyEstimatedEarningsXu: 48000,
    dailyTaskRewardTotal: 37000,
    dailyBundleRewardXu: 11000,
    dailyTasksSummary: '9 NV ngày: Xem 40 video (8.000) + Follow 25 (5.000) + Tim 40 (4.000) + Cmt 10 (2.000) + Live 30p (9.000) + Share 12 (3.000) + 3 Phiên live (1.500) + Giỏ hàng 6 (1.500) + Chuỗi 6 mốc (3.000) + Gói 11.000 = 48.000 Xu.',
    description: 'Cấp 8 (Thủ Lĩnh) — 9 nhiệm vụ (~4-5 giờ), tổng 48.000 Xu/ngày + 3 Vòng Quay.',
    subMissionRewardXu: 1200,
    subMissionCompleteBonusXu: 1000
  },
  'Cấp 9 - Cao Thủ': {
    tierNumber: 9,
    name: 'Cấp 9 - Cao Thủ',
    shortTitle: 'Cao Thủ (Kim Cương I)',
    badge: '💎 Cấp 9',
    color: 'border-purple-400/40 text-purple-300 bg-purple-950/30',
    dailyMissionsCount: 10,
    weeklyMissionsCount: 6,
    rewardMultiplier: 2.5,
    wheelSpinsBonus: 3,
    minCompletedTasksToUnlock: 1200,
    dailyEstimatedEarningsXu: 65000,
    dailyTaskRewardTotal: 50400,
    dailyBundleRewardXu: 14600,
    dailyTasksSummary: '10 NV ngày: Xem 50 video (10.000) + Follow 30 (6.000) + Tim 50 (5.000) + Cmt 12 (2.400) + Live 45p (13.500) + Share 15 (3.750) + 5 Live VIP (2.500) + Giỏ hàng 8 (2.000) + Share 5 live (1.250) + Chuỗi 8 mốc (4.000) + Gói 14.600 = 65.000 Xu.',
    description: 'Cấp 9 (Kim Cương) — 10 nhiệm vụ (~6-7 giờ), tổng 65.000 Xu/ngày + 3 Vòng Quay.',
    subMissionRewardXu: 1500,
    subMissionCompleteBonusXu: 1200
  },
  'Cấp 10 - Huyền Thoại': {
    tierNumber: 10,
    name: 'Cấp 10 - Huyền Thoại',
    shortTitle: 'Huyền Thoại (Kim Cương VIP)',
    badge: '👑 Cấp 10',
    color: 'border-pink-500/50 text-pink-300 bg-gradient-to-r from-pink-950/40 to-purple-950/40',
    dailyMissionsCount: 12,
    weeklyMissionsCount: 7,
    rewardMultiplier: 3.0,
    wheelSpinsBonus: 5,
    minCompletedTasksToUnlock: 2000,
    dailyEstimatedEarningsXu: 100000,
    dailyTaskRewardTotal: 78400,
    dailyBundleRewardXu: 21600,
    dailyTasksSummary: '12 NV ngày: Xem 60 video (12.000) + Follow 50 (10.000) + Tim 100 (10.000) + Cmt 20 (4.000) + Live 60p (18.000) + Share 20 (5.000) + 8 Live VIP (4.000) + Giỏ hàng 10 (2.500) + Share 10 live (2.500) + Cmt live 12 (2.400) + Đối soát 15 kênh (3.000) + Chuỗi 10 mốc (5.000) + Gói 21.600 = 100.000 Xu.',
    description: '⚡ CẤP BẬC TỐI THƯỢNG — 12 nhiệm vụ chuyên sâu cả ngày, tổng 100.000 Xu/ngày + 5 Vòng Quay.',
    subMissionRewardXu: 2000,
    subMissionCompleteBonusXu: 1500
  }
};

export const TEN_TIERS_LIST: RankTierConfig[] = Object.values(TEN_TIER_CONFIG);

export function getRankTierConfig(rank: string = 'Đồng'): RankTierConfig {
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

export function getNextRankTier(rank: string): RankTierConfig | null {
  const current = getRankTierConfig(rank);
  const nextNum = current.tierNumber + 1;
  const next = TEN_TIERS_LIST.find(t => t.tierNumber === nextNum);
  return next || null;
}

export function getRankByTaskCount(count: number): RankTierConfig {
  for (let i = TEN_TIERS_LIST.length - 1; i >= 0; i--) {
    if (count >= TEN_TIERS_LIST[i].minCompletedTasksToUnlock) {
      return TEN_TIERS_LIST[i];
    }
  }
  return TEN_TIERS_LIST[0];
}

// ===== HÀM SINH CÁC TIỂU NHIỆM VỤ CON (CHIA TỶ LỆ ĐÚNG TRÊN TỔNG THÙ LAO NHIỆM VỤ) =====
export function buildMissionSubMilestones(
  type: MissionType,
  targetCount: number,
  completedCount: number,
  totalMissionRewardXu: number = 600
): { step: number; label: string; targetCount: number; isDone: boolean; rewardXu: number; isClaimed: boolean }[] {
  if (targetCount <= 0) return [];

  if (targetCount <= 5) {
    const baseSub = Math.floor(totalMissionRewardXu / targetCount);
    const remainder = totalMissionRewardXu - baseSub * targetCount;
    const list = [];
    for (let i = 1; i <= targetCount; i++) {
      let label = `Tiểu nhiệm vụ #${i}`;
      if (type === 'watch') label = `Video #${i}: Xem đủ 15s`;
      else if (type === 'follow') label = `Kênh #${i}: Follow giữ 30 ngày`;
      else if (type === 'like') label = `Thả tim #${i}: Video chiến dịch`;
      else if (type === 'comment') label = `Bình luận #${i}: Seeding hợp lệ`;
      else if (type === 'live') label = `Mốc #${i}: Giữ mắt live 1 phút`;
      else if (type === 'share') label = `Chia sẻ #${i}: Lan tỏa ra ngoài`;
      else if (type === 'invite') label = `Mời #${i}: Bạn bè kết nối`;
      else if (type === 'streak') label = `Mốc #${i}: Chuỗi tương tác`;
      else if (type === 'post') label = `Sản phẩm #${i}: Khám phá giỏ hàng`;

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

  const numSteps = targetCount <= 10 ? 3 : 4;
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
    else if (type === 'share') unit = 'lượt chia sẻ';
    else if (type === 'post') unit = 'sản phẩm';
    else if (type === 'streak') unit = 'mốc';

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

// ===== BẢNG NHIỆM VỤ NGÀY CHUẨN ĐƠN GIÁ CHO TỪNG CẤP BẬC (10 CẤP BẬC) =====
export const TIER_DAILY_MISSIONS_MAP: Record<number, WeeklyMissionDef[]> = {
  // 🥉 CẤP 1 (2 NV = 600 + 200 = 800 Xu | + Gói 1.200 = 2.000 Xu/ngày)
  1: [
    { id: 't1_w3', title: 'Xem 3 video đề xuất (200 Xu/video)', description: 'Xem đủ 15 giây 3 video TikTok / Facebook Reels / YouTube (3 × 200 = 600 Xu).', category: 'daily', type: 'watch', difficulty: 'easy', source: 'platform', minRank: 'Cấp 1 - Tập Sự', baseRewardXu: 600, targetCount: 3, icon: '🎬', tags: ['video', '200 Xu/lượt'] },
    { id: 't1_f1', title: 'Follow / Sub 1 kênh chỉ định (200 Xu/kênh)', description: 'Theo dõi 1 kênh từ chiến dịch sàn và giữ follow tối thiểu 30 ngày (1 × 200 = 200 Xu).', category: 'daily', type: 'follow', difficulty: 'easy', source: 'platform', minRank: 'Cấp 1 - Tập Sự', baseRewardXu: 200, targetCount: 1, icon: '👤', tags: ['follow', '200 Xu/lượt'] }
  ],

  // 🥉 CẤP 2 (3 NV = 1.000 + 400 + 500 = 1.900 Xu | + Gói 1.600 = 3.500 Xu/ngày)
  2: [
    { id: 't2_w5',  title: 'Xem 5 video đa nền tảng (200 Xu/video)', description: 'Xem đủ 15 giây 5 video trên dòng phân phối sàn (5 × 200 = 1.000 Xu).', category: 'daily', type: 'watch', difficulty: 'easy', source: 'platform', minRank: 'Cấp 2 - Khởi Nghiệp', baseRewardXu: 1000, targetCount: 5, icon: '🎬', tags: ['video', '1.000 Xu'] },
    { id: 't2_f2',  title: 'Follow / Sub 2 kênh (200 Xu/kênh)', description: 'Theo dõi 2 kênh được hệ thống phân bổ đều hôm nay (2 × 200 = 400 Xu).', category: 'daily', type: 'follow', difficulty: 'easy', source: 'platform', minRank: 'Cấp 2 - Khởi Nghiệp', baseRewardXu: 400, targetCount: 2, icon: '👥', tags: ['follow', '400 Xu'] },
    { id: 't2_l5',  title: 'Thả Tim / Like 5 video (100 Xu/lượt)', description: 'Thả tim / Like tương tác 5 video trên dòng tin hiện tại (5 × 100 = 500 Xu).', category: 'daily', type: 'like', difficulty: 'easy', source: 'platform', minRank: 'Cấp 2 - Khởi Nghiệp', baseRewardXu: 500, targetCount: 5, icon: '❤️', tags: ['tim', '500 Xu'] }
  ],

  // 🥈 CẤP 3 (4 NV = 1.600 + 800 + 800 + 400 = 3.600 Xu | + Gói 2.400 = 6.000 Xu/ngày)
  3: [
    { id: 't3_w8',  title: 'Xem 8 video sàn (200 Xu/video)', description: 'Xem đủ 15 giây 8 video chiến dịch sàn (8 × 200 = 1.600 Xu).', category: 'daily', type: 'watch', difficulty: 'easy', source: 'platform', minRank: 'Cấp 3 - Năng Động', baseRewardXu: 1600, targetCount: 8, icon: '📺', tags: ['video'] },
    { id: 't3_f4',  title: 'Follow / Sub 4 kênh (200 Xu/kênh)', description: 'Theo dõi 4 kênh được phân công đồng đều hôm nay (4 × 200 = 800 Xu).', category: 'daily', type: 'follow', difficulty: 'easy', source: 'platform', minRank: 'Cấp 3 - Năng Động', baseRewardXu: 800, targetCount: 4, icon: '🌟', tags: ['follow'] },
    { id: 't3_l8',  title: 'Thả Tim / Like 8 video (100 Xu/lượt)', description: 'Thả tim / Like 8 video trên bảng tin hôm nay (8 × 100 = 800 Xu).', category: 'daily', type: 'like', difficulty: 'easy', source: 'platform', minRank: 'Cấp 3 - Năng Động', baseRewardXu: 800, targetCount: 8, icon: '💖', tags: ['tim'] },
    { id: 't3_c2',  title: 'Bình luận 2 video (200 Xu/lượt)', description: 'Để lại 2 bình luận có nội dung tốt trên video (2 × 200 = 400 Xu).', category: 'daily', type: 'comment', difficulty: 'medium', source: 'platform', minRank: 'Cấp 3 - Năng Động', baseRewardXu: 400, targetCount: 2, icon: '💬', tags: ['comment'] }
  ],

  // 🥈 CẤP 4 (5 NV = 2.400 + 1.200 + 1.000 + 600 + 1.500 = 6.700 Xu | + Gói 3.300 = 10.000 Xu/ngày)
  4: [
    { id: 't4_w12', title: 'Xem 12 video chiến dịch (200 Xu/video)', description: 'Xem đủ 15 giây 12 video chiến dịch sàn (12 × 200 = 2.400 Xu).', category: 'daily', type: 'watch', difficulty: 'easy', source: 'platform', minRank: 'Cấp 4 - Tương Tác', baseRewardXu: 2400, targetCount: 12, icon: '🔥', tags: ['video'] },
    { id: 't4_f6',  title: 'Follow / Sub 6 kênh (200 Xu/kênh)', description: 'Theo dõi 6 kênh đối soát sàn chỉ định hôm nay (6 × 200 = 1.200 Xu).', category: 'daily', type: 'follow', difficulty: 'easy', source: 'platform', minRank: 'Cấp 4 - Tương Tác', baseRewardXu: 1200, targetCount: 6, icon: '🌟', tags: ['follow'] },
    { id: 't4_l10', title: 'Thả Tim / Like 10 video (100 Xu/lượt)', description: 'Thả tim / Like 10 video trên luồng phân phối (10 × 100 = 1.000 Xu).', category: 'daily', type: 'like', difficulty: 'easy', source: 'platform', minRank: 'Cấp 4 - Tương Tác', baseRewardXu: 1000, targetCount: 10, icon: '❤️‍🔥', tags: ['tim'] },
    { id: 't4_c3',  title: 'Bình luận 3 video (200 Xu/lượt)', description: 'Để lại 3 bình luận ý nghĩa trên video sàn (3 × 200 = 600 Xu).', category: 'daily', type: 'comment', difficulty: 'easy', source: 'platform', minRank: 'Cấp 4 - Tương Tác', baseRewardXu: 600, targetCount: 3, icon: '💬', tags: ['comment'] },
    { id: 't4_v5',  title: 'Xem live 5 phút (300 Xu/phút)', description: 'Xem ít nhất 1 phiên livestream liên tục 5 phút (5 × 300 = 1.500 Xu).', category: 'daily', type: 'live', difficulty: 'medium', source: 'platform', minRank: 'Cấp 4 - Tương Tác', baseRewardXu: 1500, targetCount: 5, icon: '🔴', tags: ['live'] }
  ],

  // 🥇 CẤP 5 (6 NV = 4.000 + 2.000 + 1.500 + 800 + 3.000 + 500 = 11.800 Xu | + Gói 4.200 = 16.000 Xu/ngày)
  5: [
    { id: 't5_w20', title: 'Xem 20 video đề xuất (200 Xu/video)', description: 'Xem 20 video chiến dịch đủ 15s (20 × 200 = 4.000 Xu).', category: 'daily', type: 'watch', difficulty: 'medium', source: 'platform', minRank: 'Cấp 5 - Tiên Phong', baseRewardXu: 4000, targetCount: 20, icon: '🎬', tags: ['video'] },
    { id: 't5_f10', title: 'Follow 10 kênh đối tác (200 Xu/kênh)', description: 'Theo dõi 10 kênh đối tác của hệ thống hôm nay (10 × 200 = 2.000 Xu).', category: 'daily', type: 'follow', difficulty: 'medium', source: 'platform', minRank: 'Cấp 5 - Tiên Phong', baseRewardXu: 2000, targetCount: 10, icon: '👑', tags: ['follow'] },
    { id: 't5_l15', title: 'Thả tim 15 video (100 Xu/lượt)', description: 'Thả tim tương tác 15 video chiến dịch (15 × 100 = 1.500 Xu).', category: 'daily', type: 'like', difficulty: 'medium', source: 'platform', minRank: 'Cấp 5 - Tiên Phong', baseRewardXu: 1500, targetCount: 15, icon: '❤️‍🔥', tags: ['tim'] },
    { id: 't5_c4',  title: 'Bình luận 4 video (200 Xu/lượt)', description: 'Để lại 4 bình luận tích cực trên video chiến dịch (4 × 200 = 800 Xu).', category: 'daily', type: 'comment', difficulty: 'medium', source: 'platform', minRank: 'Cấp 5 - Tiên Phong', baseRewardXu: 800, targetCount: 4, icon: '✍️', tags: ['comment'] },
    { id: 't5_v10', title: 'Xem live 10 phút (300 Xu/phút)', description: 'Xem livestream liên tục đủ 10 phút (10 × 300 = 3.000 Xu).', category: 'daily', type: 'live', difficulty: 'medium', source: 'platform', minRank: 'Cấp 5 - Tiên Phong', baseRewardXu: 3000, targetCount: 10, icon: '🎙️', tags: ['live'] },
    { id: 't5_s2',  title: 'Chia sẻ 2 video (250 Xu/lượt)', description: 'Chia sẻ 2 video ra mạng xã hội/hội nhóm (2 × 250 = 500 Xu).', category: 'daily', type: 'share', difficulty: 'medium', source: 'platform', minRank: 'Cấp 5 - Tiên Phong', baseRewardXu: 500, targetCount: 2, icon: '📤', tags: ['share'] }
  ],

  // 🥇 CẤP 6 (7 NV = 5.000 + 3.000 + 2.000 + 1.000 + 4.500 + 1.250 + 1.500 = 18.250 Xu | + Gói 5.750 = 24.000 Xu/ngày)
  6: [
    { id: 't6_w25', title: 'Xem 25 video (200 Xu/video)', description: 'Xem 25 video đủ 15 giây từ luồng sàn (25 × 200 = 5.000 Xu).', category: 'daily', type: 'watch', difficulty: 'medium', source: 'platform', minRank: 'Cấp 6 - Chuyên Nghiệp', baseRewardXu: 5000, targetCount: 25, icon: '🎬', tags: ['video'] },
    { id: 't6_f15', title: 'Follow 15 kênh Creator (200 Xu/kênh)', description: 'Theo dõi 15 kênh Creator trong kho nhiệm vụ (15 × 200 = 3.000 Xu).', category: 'daily', type: 'follow', difficulty: 'medium', source: 'platform', minRank: 'Cấp 6 - Chuyên Nghiệp', baseRewardXu: 3000, targetCount: 15, icon: '👑', tags: ['follow'] },
    { id: 't6_l20', title: 'Thả tim 20 video (100 Xu/lượt)', description: 'Thả tim 20 video cộng đồng sáng tạo (20 × 100 = 2.000 Xu).', category: 'daily', type: 'like', difficulty: 'medium', source: 'platform', minRank: 'Cấp 6 - Chuyên Nghiệp', baseRewardXu: 2000, targetCount: 20, icon: '💖', tags: ['tim'] },
    { id: 't6_c5',  title: 'Bình luận 5 video (200 Xu/lượt)', description: 'Để lại 5 bình luận chất lượng chuyên sâu (5 × 200 = 1.000 Xu).', category: 'daily', type: 'comment', difficulty: 'hard', source: 'platform', minRank: 'Cấp 6 - Chuyên Nghiệp', baseRewardXu: 1000, targetCount: 5, icon: '✍️', tags: ['comment'] },
    { id: 't6_v15', title: 'Xem live 15 phút (300 Xu/phút)', description: 'Xem phiên livestream giữ mắt đủ 15 phút (15 × 300 = 4.500 Xu).', category: 'daily', type: 'live', difficulty: 'hard', source: 'platform', minRank: 'Cấp 6 - Chuyên Nghiệp', baseRewardXu: 4500, targetCount: 15, icon: '🎙️', tags: ['live'] },
    { id: 't6_s5',  title: 'Chia sẻ 5 video (250 Xu/lượt)', description: 'Lan tỏa 5 video chiến dịch tới cộng đồng (5 × 250 = 1.250 Xu).', category: 'daily', type: 'share', difficulty: 'medium', source: 'platform', minRank: 'Cấp 6 - Chuyên Nghiệp', baseRewardXu: 1250, targetCount: 5, icon: '📣', tags: ['share'] },
    { id: 't6_k3',  title: 'Chuỗi tương tác 3 mốc (500 Xu/mốc)', description: 'Tương tác liên tục không ngắt quãng 3 mốc ngày (3 × 500 = 1.500 Xu).', category: 'daily', type: 'streak', difficulty: 'hard', source: 'platform', minRank: 'Cấp 6 - Chuyên Nghiệp', baseRewardXu: 1500, targetCount: 3, icon: '⚡', tags: ['streak'] }
  ],

  // 💠 CẤP 7 (8 NV = 6.000 + 4.000 + 3.000 + 1.600 + 6.000 + 2.000 + 1.000 + 2.500 = 26.100 Xu | + Gói 7.900 = 34.000 Xu/ngày)
  7: [
    { id: 't7_w30', title: 'Xem 30 video chiến dịch (200 Xu/video)', description: 'Xem đủ 15 giây 30 video chiến dịch (30 × 200 = 6.000 Xu).', category: 'daily', type: 'watch', difficulty: 'hard', source: 'platform', minRank: 'Cấp 7 - Tinh Anh', baseRewardXu: 6000, targetCount: 30, icon: '🎬', tags: ['video'] },
    { id: 't7_f20', title: 'Follow 20 kênh đối tác (200 Xu/kênh)', description: 'Theo dõi 20 kênh đối tác (20 × 200 = 4.000 Xu).', category: 'daily', type: 'follow', difficulty: 'hard', source: 'platform', minRank: 'Cấp 7 - Tinh Anh', baseRewardXu: 4000, targetCount: 20, icon: '💎', tags: ['follow'] },
    { id: 't7_l30', title: 'Thả tim 30 video (100 Xu/lượt)', description: 'Thả tim 30 video được phân bổ trong ngày (30 × 100 = 3.000 Xu).', category: 'daily', type: 'like', difficulty: 'hard', source: 'platform', minRank: 'Cấp 7 - Tinh Anh', baseRewardXu: 3000, targetCount: 30, icon: '❤️‍🔥', tags: ['tim'] },
    { id: 't7_c8',  title: 'Bình luận 8 video (200 Xu/lượt)', description: 'Để lại 8 bình luận tích cực và đánh giá cao (8 × 200 = 1.600 Xu).', category: 'daily', type: 'comment', difficulty: 'hard', source: 'platform', minRank: 'Cấp 7 - Tinh Anh', baseRewardXu: 1600, targetCount: 8, icon: '✍️', tags: ['comment'] },
    { id: 't7_v20', title: 'Giữ mắt live 20 phút (300 Xu/phút)', description: 'Giữ mắt phiên livestream TikTok Shop 20 phút (20 × 300 = 6.000 Xu).', category: 'daily', type: 'live', difficulty: 'hard', source: 'platform', minRank: 'Cấp 7 - Tinh Anh', baseRewardXu: 6000, targetCount: 20, icon: '🎙️', tags: ['live'] },
    { id: 't7_s8',  title: 'Chia sẻ 8 video (250 Xu/lượt)', description: 'Lan tỏa 8 video chiến dịch ra hội nhóm (8 × 250 = 2.000 Xu).', category: 'daily', type: 'share', difficulty: 'hard', source: 'platform', minRank: 'Cấp 7 - Tinh Anh', baseRewardXu: 2000, targetCount: 8, icon: '📣', tags: ['share'] },
    { id: 't7_g4',  title: 'Tương tác 4 giỏ hàng live (250 Xu/SP)', description: 'Khám phá sản phẩm giỏ hàng trên phiên live (4 × 250 = 1.000 Xu).', category: 'daily', type: 'post', difficulty: 'hard', source: 'platform', minRank: 'Cấp 7 - Tinh Anh', baseRewardXu: 1000, targetCount: 4, icon: '🛍️', tags: ['shop'] },
    { id: 't7_k5',  title: 'Chuỗi tương tác 5 mốc (500 Xu/mốc)', description: 'Duy trì luồng tương tác liên tục 5 mốc ngày (5 × 500 = 2.500 Xu).', category: 'daily', type: 'streak', difficulty: 'expert', source: 'platform', minRank: 'Cấp 7 - Tinh Anh', baseRewardXu: 2500, targetCount: 5, icon: '⚡', tags: ['streak'] }
  ],

  // 💠 CẤP 8 (9 NV = 8.000 + 5.000 + 4.000 + 2.000 + 9.000 + 3.000 + 1.500 + 1.500 + 3.000 = 37.000 Xu | + Gói 11.000 = 48.000 Xu/ngày)
  8: [
    { id: 't8_w40', title: 'Xem 40 video chiến dịch (200 Xu/video)', description: 'Xem trọn vẹn 40 video từ các đối tác sàn (40 × 200 = 8.000 Xu).', category: 'daily', type: 'watch', difficulty: 'hard', source: 'platform', minRank: 'Cấp 8 - Thủ Lĩnh', baseRewardXu: 8000, targetCount: 40, icon: '🎬', tags: ['video'] },
    { id: 't8_f25', title: 'Follow 25 kênh Creator (200 Xu/kênh)', description: 'Theo dõi 25 kênh Creator uy tín (25 × 200 = 5.000 Xu).', category: 'daily', type: 'follow', difficulty: 'expert', source: 'platform', minRank: 'Cấp 8 - Thủ Lĩnh', baseRewardXu: 5000, targetCount: 25, icon: '👑', tags: ['follow'] },
    { id: 't8_l40', title: 'Thả tim 40 video (100 Xu/lượt)', description: 'Thả tim 40 video cộng đồng (40 × 100 = 4.000 Xu).', category: 'daily', type: 'like', difficulty: 'hard', source: 'platform', minRank: 'Cấp 8 - Thủ Lĩnh', baseRewardXu: 4000, targetCount: 40, icon: '❤️‍🔥', tags: ['tim'] },
    { id: 't8_c10', title: 'Bình luận 10 video (200 Xu/lượt)', description: 'Seeding 10 bình luận giá trị thảo luận cao (10 × 200 = 2.000 Xu).', category: 'daily', type: 'comment', difficulty: 'hard', source: 'platform', minRank: 'Cấp 8 - Thủ Lĩnh', baseRewardXu: 2000, targetCount: 10, icon: '✍️', tags: ['comment'] },
    { id: 't8_v30', title: 'Giữ mắt live 30 phút (300 Xu/phút)', description: 'Xem và giữ mắt phiên livestream liên tục 30 phút (30 × 300 = 9.000 Xu).', category: 'daily', type: 'live', difficulty: 'expert', source: 'platform', minRank: 'Cấp 8 - Thủ Lĩnh', baseRewardXu: 9000, targetCount: 30, icon: '🎙️', tags: ['live'] },
    { id: 't8_s12', title: 'Chia sẻ 12 video (250 Xu/lượt)', description: 'Chia sẻ 12 video chiến dịch tới các hội nhóm (12 × 250 = 3.000 Xu).', category: 'daily', type: 'share', difficulty: 'hard', source: 'platform', minRank: 'Cấp 8 - Thủ Lĩnh', baseRewardXu: 3000, targetCount: 12, icon: '📣', tags: ['share'] },
    { id: 't8_lv3', title: 'Tương tác 3 phiên live shop (500 Xu/phiên)', description: 'Tham gia tương tác trên 3 phiên live trọng điểm (3 × 500 = 1.500 Xu).', category: 'daily', type: 'live', difficulty: 'hard', source: 'platform', minRank: 'Cấp 8 - Thủ Lĩnh', baseRewardXu: 1500, targetCount: 3, icon: '👁️', tags: ['live'] },
    { id: 't8_g6',  title: 'Tương tác 6 sản phẩm giỏ hàng (250 Xu/SP)', description: 'Xem chi tiết 6 sản phẩm live shop (6 × 250 = 1.500 Xu).', category: 'daily', type: 'post', difficulty: 'hard', source: 'platform', minRank: 'Cấp 8 - Thủ Lĩnh', baseRewardXu: 1500, targetCount: 6, icon: '🛍️', tags: ['shop'] },
    { id: 't8_k6',  title: 'Chuỗi tương tác 6 mốc (500 Xu/mốc)', description: 'Duy trì chuỗi xem và tương tác 6 mốc liên tục (6 × 500 = 3.000 Xu).', category: 'daily', type: 'streak', difficulty: 'expert', source: 'platform', minRank: 'Cấp 8 - Thủ Lĩnh', baseRewardXu: 3000, targetCount: 6, icon: '⚡', tags: ['streak'] }
  ],

  // 💎 CẤP 9 (10 NV = 10.000 + 6.000 + 5.000 + 2.400 + 13.500 + 3.750 + 2.500 + 2.000 + 1.250 + 4.000 = 50.400 Xu | + Gói 14.600 = 65.000 Xu/ngày)
  9: [
    { id: 't9_w50',  title: 'Marathon xem 50 video (200 Xu/video)', description: 'Xem 50 video chiến dịch sàn (50 × 200 = 10.000 Xu).', category: 'daily', type: 'watch', difficulty: 'expert', source: 'platform', minRank: 'Cấp 9 - Cao Thủ', baseRewardXu: 10000, targetCount: 50, icon: '🎬', tags: ['video'] },
    { id: 't9_f30',  title: 'Follow 30 kênh đối tác (200 Xu/kênh)', description: 'Theo dõi 30 kênh đối tác chiến lược (30 × 200 = 6.000 Xu).', category: 'daily', type: 'follow', difficulty: 'expert', source: 'platform', minRank: 'Cấp 9 - Cao Thủ', baseRewardXu: 6000, targetCount: 30, icon: '💎', tags: ['follow'] },
    { id: 't9_l50',  title: 'Thả tim 50 video (100 Xu/lượt)', description: 'Thả tim 50 video trên hệ thống đối soát (50 × 100 = 5.000 Xu).', category: 'daily', type: 'like', difficulty: 'expert', source: 'platform', minRank: 'Cấp 9 - Cao Thủ', baseRewardXu: 5000, targetCount: 50, icon: '❤️‍🔥', tags: ['tim'] },
    { id: 't9_c12',  title: 'Bình luận 12 video (200 Xu/lượt)', description: 'Để lại 12 bình luận đánh giá chuyên sâu (12 × 200 = 2.400 Xu).', category: 'daily', type: 'comment', difficulty: 'expert', source: 'platform', minRank: 'Cấp 9 - Cao Thủ', baseRewardXu: 2400, targetCount: 12, icon: '✍️', tags: ['comment'] },
    { id: 't9_v45',  title: 'Giữ mắt live 45 phút (300 Xu/phút)', description: 'Xem liên tục livestream giữ mắt 45 phút (45 × 300 = 13.500 Xu).', category: 'daily', type: 'live', difficulty: 'expert', source: 'platform', minRank: 'Cấp 9 - Cao Thủ', baseRewardXu: 13500, targetCount: 45, icon: '🎙️', tags: ['live'] },
    { id: 't9_s15',  title: 'Chia sẻ 15 video (250 Xu/lượt)', description: 'Lan tỏa 15 video ra các nền tảng (15 × 250 = 3.750 Xu).', category: 'daily', type: 'share', difficulty: 'expert', source: 'platform', minRank: 'Cấp 9 - Cao Thủ', baseRewardXu: 3750, targetCount: 15, icon: '📣', tags: ['share'] },
    { id: 't9_lv5',  title: 'Tương tác 5 phiên live VIP (500 Xu/phiên)', description: 'Tương tác trên 5 phiên livestream VIP (5 × 500 = 2.500 Xu).', category: 'daily', type: 'live', difficulty: 'expert', source: 'platform', minRank: 'Cấp 9 - Cao Thủ', baseRewardXu: 2500, targetCount: 5, icon: '👁️', tags: ['live'] },
    { id: 't9_g8',   title: 'Tương tác 8 giỏ hàng live (250 Xu/SP)', description: 'Khám phá gian hàng tại 8 phiên live (8 × 250 = 2.000 Xu).', category: 'daily', type: 'post', difficulty: 'expert', source: 'platform', minRank: 'Cấp 9 - Cao Thủ', baseRewardXu: 2000, targetCount: 8, icon: '🛍️', tags: ['shop'] },
    { id: 't9_sh5',  title: 'Chia sẻ 5 phiên live (250 Xu/lượt)', description: 'Chia sẻ 5 luồng livestream tới hội nhóm (5 × 250 = 1.250 Xu).', category: 'daily', type: 'share', difficulty: 'expert', source: 'platform', minRank: 'Cấp 9 - Cao Thủ', baseRewardXu: 1250, targetCount: 5, icon: '📢', tags: ['share'] },
    { id: 't9_k8',   title: 'Chuỗi tương tác 8 mốc (500 Xu/mốc)', description: 'Đạt chuỗi tương tác liên tục 8 mốc (8 × 500 = 4.000 Xu).', category: 'daily', type: 'streak', difficulty: 'expert', source: 'platform', minRank: 'Cấp 9 - Cao Thủ', baseRewardXu: 4000, targetCount: 8, icon: '👑', tags: ['streak'] }
  ],

  // 👑 CẤP 10 (12 NV = 12.000 + 10.000 + 10.000 + 4.000 + 18.000 + 5.000 + 4.000 + 2.500 + 2.500 + 2.400 + 3.000 + 5.000 = 78.400 Xu | + Gói 21.600 = 100.000 Xu/ngày)
  10: [
    { id: 't10_w60',  title: 'Xem 60 video FYP (200 Xu/video)', description: 'Xem 60 video từ kho chiến dịch sàn (60 × 200 = 12.000 Xu).', category: 'daily', type: 'watch', difficulty: 'expert', source: 'platform', minRank: 'Cấp 10 - Huyền Thoại', baseRewardXu: 12000, targetCount: 60, icon: '🎬', tags: ['video', 'legend'] },
    { id: 't10_f50',  title: 'Follow 50 kênh đối tác (200 Xu/kênh)', description: 'Theo dõi 50 kênh đối tác VIP (50 × 200 = 10.000 Xu).', category: 'daily', type: 'follow', difficulty: 'expert', source: 'platform', minRank: 'Cấp 10 - Huyền Thoại', baseRewardXu: 10000, targetCount: 50, icon: '👑', tags: ['follow', 'legend'] },
    { id: 't10_l100', title: 'Thả tim 100 video (100 Xu/lượt)', description: 'Thả tim 100 video chiến dịch (100 × 100 = 10.000 Xu).', category: 'daily', type: 'like', difficulty: 'expert', source: 'platform', minRank: 'Cấp 10 - Huyền Thoại', baseRewardXu: 10000, targetCount: 100, icon: '❤️‍🔥', tags: ['tim'] },
    { id: 't10_c20',  title: 'Bình luận 20 video (200 Xu/lượt)', description: 'Viết 20 bình luận chất lượng cao (20 × 200 = 4.000 Xu).', category: 'daily', type: 'comment', difficulty: 'expert', source: 'platform', minRank: 'Cấp 10 - Huyền Thoại', baseRewardXu: 4000, targetCount: 20, icon: '✍️', tags: ['comment'] },
    { id: 't10_v60',  title: 'Giữ mắt live 60 phút (300 Xu/phút)', description: 'Xem livestream giữ mắt liên tục 60 phút (60 × 300 = 18.000 Xu).', category: 'daily', type: 'live', difficulty: 'expert', source: 'platform', minRank: 'Cấp 10 - Huyền Thoại', baseRewardXu: 18000, targetCount: 60, icon: '🎙️', tags: ['live', 'legend'] },
    { id: 't10_s20',  title: 'Chia sẻ 20 video (250 Xu/lượt)', description: 'Lan tỏa 20 video chiến dịch ra cộng đồng (20 × 250 = 5.000 Xu).', category: 'daily', type: 'share', difficulty: 'expert', source: 'platform', minRank: 'Cấp 10 - Huyền Thoại', baseRewardXu: 5000, targetCount: 20, icon: '📣', tags: ['share'] },
    { id: 't10_lv8',  title: 'Giữ mắt 8 phiên live VIP (500 Xu/phiên)', description: 'Tham gia tương tác 8 phiên live VIP (8 × 500 = 4.000 Xu).', category: 'daily', type: 'live', difficulty: 'expert', source: 'platform', minRank: 'Cấp 10 - Huyền Thoại', baseRewardXu: 4000, targetCount: 8, icon: '👁️', tags: ['live'] },
    { id: 't10_g10',  title: 'Tương tác 10 sản phẩm live (250 Xu/SP)', description: 'Khám phá và quan tâm 10 sản phẩm giỏ hàng (10 × 250 = 2.500 Xu).', category: 'daily', type: 'post', difficulty: 'expert', source: 'platform', minRank: 'Cấp 10 - Huyền Thoại', baseRewardXu: 2500, targetCount: 10, icon: '🛍️', tags: ['shop'] },
    { id: 't10_sh10', title: 'Chia sẻ 10 phiên live (250 Xu/lượt)', description: 'Chia sẻ 10 luồng livestream tới group (10 × 250 = 2.500 Xu).', category: 'daily', type: 'share', difficulty: 'expert', source: 'platform', minRank: 'Cấp 10 - Huyền Thoại', baseRewardXu: 2500, targetCount: 10, icon: '📢', tags: ['share'] },
    { id: 't10_c12',  title: 'Bình luận 12 video live (200 Xu/lượt)', description: 'Để lại 12 bình luận tư vấn trên live (12 × 200 = 2.400 Xu).', category: 'daily', type: 'comment', difficulty: 'expert', source: 'platform', minRank: 'Cấp 10 - Huyền Thoại', baseRewardXu: 2400, targetCount: 12, icon: '💬', tags: ['comment'] },
    { id: 't10_ds15', title: 'Đối soát 15 kênh cộng đồng (200 Xu/kênh)', description: 'Hỗ trợ đối soát 15 kênh cộng đồng (15 × 200 = 3.000 Xu).', category: 'daily', type: 'follow', difficulty: 'expert', source: 'platform', minRank: 'Cấp 10 - Huyền Thoại', baseRewardXu: 3000, targetCount: 15, icon: '⚔️', tags: ['follow'] },
    { id: 't10_k10',  title: 'Chuỗi tương tác 10 mốc (500 Xu/mốc)', description: 'Chuỗi tương tác liên tục 10 mốc cả ngày (10 × 500 = 5.000 Xu).', category: 'daily', type: 'streak', difficulty: 'expert', source: 'platform', minRank: 'Cấp 10 - Huyền Thoại', baseRewardXu: 5000, targetCount: 10, icon: '💎', tags: ['legend'] }
  ]
};

export const MISSION_POOL: WeeklyMissionDef[] = [
  // ---- WEEKLY MISSIONS (CHUẨN ĐƠN GIÁ THỰC TẾ) ----
  { id: 'weekly_follow_30',  title: 'Theo Dõi 30 Kênh Tuần',     description: 'Follow 30 kênh trong tuần (30 × 200 = 6.000 Xu).',             category: 'weekly', type: 'follow',  difficulty: 'medium', source: 'platform', minRank: 'Cấp 1 - Tập Sự',       baseRewardXu: 6000,  targetCount: 30,  icon: '🏆', tags: ['follow', 'tuần'] },
  { id: 'weekly_watch_50',   title: 'Xem 50 Video Trong Tuần',    description: 'Xem đủ 15s 50 video trong tuần (50 × 200 = 10.000 Xu).',          category: 'weekly', type: 'watch',   difficulty: 'medium', source: 'platform', minRank: 'Cấp 1 - Tập Sự',       baseRewardXu: 10000, targetCount: 50,  icon: '🎯', tags: ['video', 'tuần'] },
  { id: 'weekly_like_50',    title: 'Thả Tim 50 Video Tuần',     description: 'Thả tim 50 video trong tuần (50 × 100 = 5.000 Xu).',              category: 'weekly', type: 'like',    difficulty: 'medium', source: 'platform', minRank: 'Cấp 2 - Khởi Nghiệp',   baseRewardXu: 5000,  targetCount: 50,  icon: '❤️‍🔥', tags: ['tim', 'tuần'] },
  { id: 'weekly_comment_20', title: 'Seeding 20 Bình Luận',      description: 'Để lại 20 bình luận trong tuần (20 × 200 = 4.000 Xu).',           category: 'weekly', type: 'comment', difficulty: 'medium', source: 'platform', minRank: 'Cấp 2 - Khởi Nghiệp',   baseRewardXu: 4000,  targetCount: 20,  icon: '✍️', tags: ['comment', 'tuần'] },
  { id: 'weekly_follow_50',  title: 'Theo Dõi 50 Kênh Tuần',     description: 'Follow 50 kênh trong tuần (50 × 200 = 10.000 Xu).',               category: 'weekly', type: 'follow',  difficulty: 'hard',   source: 'platform', minRank: 'Cấp 3 - Năng Động',     baseRewardXu: 10000, targetCount: 50,  icon: '🥈', tags: ['follow', 'tuần'] },
  { id: 'weekly_watch_100',  title: 'Xem 100 Video Tuần',         description: 'Xem đủ 15s 100 video trong tuần (100 × 200 = 20.000 Xu).',        category: 'weekly', type: 'watch',   difficulty: 'medium', source: 'platform', minRank: 'Cấp 3 - Năng Động',     baseRewardXu: 20000, targetCount: 100, icon: '🎯', tags: ['video', 'tuần'] },
  { id: 'weekly_share_20',   title: 'Lan Tỏa 20 Video',          description: 'Chia sẻ 20 video trong tuần (20 × 250 = 5.000 Xu).',              category: 'weekly', type: 'share',   difficulty: 'medium', source: 'platform', minRank: 'Cấp 4 - Tương Tác',   baseRewardXu: 5000,  targetCount: 20,  icon: '📣', tags: ['share', 'tuần'] },
  { id: 'weekly_live_60m',   title: 'Xem Live 60 Phút Tuần',     description: 'Xem tổng 60 phút live trong tuần (60 × 300 = 18.000 Xu).',        category: 'weekly', type: 'live',    difficulty: 'medium', source: 'platform', minRank: 'Cấp 4 - Tương Tác',   baseRewardXu: 18000, targetCount: 60,  icon: '🎙️', tags: ['live', 'tuần'] },
  { id: 'weekly_like_100',   title: 'Vua Thả Tim 100 Tim',       description: 'Thả tim 100 video trong tuần (100 × 100 = 10.000 Xu).',           category: 'weekly', type: 'like',    difficulty: 'hard',   source: 'platform', minRank: 'Cấp 5 - Tiên Phong',   baseRewardXu: 10000, targetCount: 100, icon: '👑', tags: ['tim', 'tuần'] },
  { id: 'weekly_comment_50', title: 'Chuyên Gia Seeding 50',     description: 'Để lại 50 bình luận trong tuần (50 × 200 = 10.000 Xu).',         category: 'weekly', type: 'comment', difficulty: 'hard',   source: 'platform', minRank: 'Cấp 5 - Tiên Phong',   baseRewardXu: 10000, targetCount: 50,  icon: '🎖️', tags: ['comment', 'tuần'] },
  { id: 'weekly_follow_100', title: 'Follow Huyền Thoại 100',    description: 'Follow 100 kênh trong tuần (100 × 200 = 20.000 Xu).',             category: 'weekly', type: 'follow',  difficulty: 'expert', source: 'platform', minRank: 'Cấp 6 - Chuyên Nghiệp', baseRewardXu: 20000, targetCount: 100, icon: '💎', tags: ['follow', 'khó'] },
  { id: 'weekly_watch_200',  title: 'Marathon Xem 200 Video',    description: 'Xem 200 video trong tuần (200 × 200 = 40.000 Xu).',               category: 'weekly', type: 'watch',   difficulty: 'hard',   source: 'platform', minRank: 'Cấp 6 - Chuyên Nghiệp', baseRewardXu: 40000, targetCount: 200, icon: '🏅', tags: ['video', 'tuần', 'khó'] },
  { id: 'weekly_share_50',   title: 'Đại Sứ Lan Tỏa 50 Share',   description: 'Chia sẻ 50 video trong tuần (50 × 250 = 12.500 Xu).',             category: 'weekly', type: 'share',   difficulty: 'hard',   source: 'platform', minRank: 'Cấp 7 - Tinh Anh',     baseRewardXu: 12500, targetCount: 50,  icon: '🦅', tags: ['share', 'tuần'] },
  { id: 'weekly_live_180m',  title: 'Giữ Mắt 3 Giờ Live',        description: 'Xem tổng 180 phút live trong tuần (180 × 300 = 54.000 Xu).',      category: 'weekly', type: 'live',    difficulty: 'hard',   source: 'platform', minRank: 'Cấp 8 - Thủ Lĩnh',     baseRewardXu: 54000, targetCount: 180, icon: '🌐', tags: ['live', 'tuần'] },
  { id: 'weekly_follow_200', title: 'Đại Chiến Follow 200',      description: 'Follow 200 kênh trong tuần (200 × 200 = 40.000 Xu).',             category: 'weekly', type: 'follow',  difficulty: 'expert', source: 'platform', minRank: 'Cấp 9 - Cao Thủ',      baseRewardXu: 40000, targetCount: 200, icon: '⚔️', tags: ['follow', 'khó'] },
  { id: 'weekly_watch_300',  title: 'Bất Khả Chiến Bại 300 Video', description: 'Xem đủ 300 video trong tuần (300 × 200 = 60.000 Xu).',          category: 'weekly', type: 'watch',   difficulty: 'expert', source: 'platform', minRank: 'Cấp 10 - Huyền Thoại', baseRewardXu: 60000, targetCount: 300, icon: '👑', tags: ['video', 'legend'] },

  // ---- SPECIAL & VIP MISSIONS (CHUẨN ĐƠN GIÁ THỰC TẾ) ----
  { id: 'special_follow_250',  title: 'Siêu Chiến Dịch 250 Follow', description: 'Theo dõi 250 kênh đối tác trong tuần (250 × 200 = 50.000 Xu).', category: 'special', type: 'follow',  difficulty: 'expert', source: 'platform', minRank: 'Cấp 7 - Tinh Anh',     baseRewardXu: 50000,  targetCount: 250, icon: '⚔️', tags: ['follow', 'vip'] },
  { id: 'special_watch_500',   title: 'Huyền Thoại 500 Video',      description: 'Xem 500 video trong tuần (500 × 200 = 100.000 Xu).',             category: 'special', type: 'watch',   difficulty: 'expert', source: 'platform', minRank: 'Cấp 9 - Cao Thủ',      baseRewardXu: 100000, targetCount: 500, icon: '💎', tags: ['video', 'kim cương'] },
  { id: 'special_live_300m',   title: 'Vua Livestream 5 Giờ',       description: 'Xem 300 phút live trong tuần (300 × 300 = 90.000 Xu).',          category: 'special', type: 'live',    difficulty: 'expert', source: 'platform', minRank: 'Cấp 10 - Huyền Thoại', baseRewardXu: 90000,  targetCount: 300, icon: '👁️', tags: ['live', 'kim cương'] },
  { id: 'special_comment_100', title: 'Seeding Chuyên Nghiệp 100',  description: 'Để lại 100 bình luận chất lượng (100 × 200 = 20.000 Xu).',       category: 'special', type: 'comment', difficulty: 'hard',   source: 'platform', minRank: 'Cấp 8 - Thủ Lĩnh',     baseRewardXu: 20000,  targetCount: 100, icon: '🎙️', tags: ['comment', 'vip'] },
  { id: 'special_invite_10',   title: 'Đại Lý Chiêu Mộ 10 Người',   description: 'Mời 10 người đăng ký kết nối & hoàn thành nhiệm vụ.',             category: 'special', type: 'invite',  difficulty: 'expert', source: 'platform', minRank: 'Cấp 7 - Tinh Anh',     baseRewardXu: 50000,  targetCount: 10,  icon: '🌟', tags: ['invite', 'vip'] },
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
  packageCategory?: string
): UserWeeklyMission[] {
  const tierCfg = getRankTierConfig(rank);
  const userTierNum = tierCfg.tierNumber;

  const pkgKey = packageCategory || 'none';
  const bonusSlots = hasPaidPackage ? (RANK_MISSION_CONFIG.packageBonusSlots[pkgKey] ?? 2) : 0;
  const totalWeeklySlots = tierCfg.weeklyMissionsCount + Math.floor(bonusSlots / 2);

  const eligibleWeekly = MISSION_POOL.filter((m) => {
    const minTier = getRankTierConfig(m.minRank);
    return minTier.tierNumber <= userTierNum;
  });

  const weeklyPool  = eligibleWeekly.filter(m => m.category === 'weekly');
  const specialPool = eligibleWeekly.filter(m => m.category === 'special');

  const now = new Date();
  const weekNum = Math.floor(Date.now() / (7 * 24 * 60 * 60 * 1000));
  const userHash = userId.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0);
  const weeklySeed = (weekNum * 997 + userHash) >>> 0;

  const shuffledWeekly  = shuffleWithSeed(weeklyPool.length > 0 ? weeklyPool : MISSION_POOL.filter(m => m.category === 'weekly'), weeklySeed);
  const shuffledSpecial = shuffleWithSeed(specialPool, weeklySeed + 7);

  const pickedWeekly  = shuffledWeekly.slice(0, totalWeeklySlots);
  const pickedSpecial = (userTierNum >= 7 || hasPaidPackage) ? shuffledSpecial.slice(0, Math.max(1, Math.floor(bonusSlots / 2))) : [];

  const tierDailyDefs = TIER_DAILY_MISSIONS_MAP[userTierNum] || TIER_DAILY_MISSIONS_MAP[1];

  const { year, month, day } = getVietnamTimeParts(now);
  const vnToday = new Date(Date.UTC(year, month - 1, day));
  const dayOfWeek = vnToday.getUTCDay() || 7;
  const daysToMonday = 8 - dayOfWeek;
  const weekEnd = new Date(Date.UTC(year, month - 1, day + daysToMonday, -7, 0, 0, 0));
  const weekEndIso = weekEnd.toISOString();

  // Mốc reset ngày chuẩn 00:00 đêm giờ Việt Nam (UTC+7)
  const todayEndIso = getVietnamEndOfDayIso(now);

  const toUserMission = (def: WeeklyMissionDef, isDaily: boolean = false): UserWeeklyMission => {
    const rewardXu = def.baseRewardXu;
    return {
      defId: def.id,
      title: def.title,
      description: def.description,
      type: def.type,
      category: def.category,
      difficulty: def.difficulty,
      source: 'platform',
      rewardXu,
      targetCount: def.targetCount,
      completedCount: 0,
      status: 'active',
      expiresAt: isDaily ? todayEndIso : weekEndIso,
      icon: def.icon,
      tags: def.tags,
      subMilestones: buildMissionSubMilestones(def.type, def.targetCount, 0, rewardXu)
    };
  };

  return [
    ...tierDailyDefs.map(d => toUserMission(d, true)),
    ...pickedWeekly.map(w => toUserMission(w, false)),
    ...pickedSpecial.map(s => toUserMission(s, false)),
  ];
}

/**
 * Phân bổ đồng đều danh sách nhiệm vụ đa nền tảng (TikTok ↔ Facebook ↔ YouTube) cho toàn hệ thống theo ngày Việt Nam:
 * - Lọc bỏ tuyệt đối 100% nhiệm vụ/kênh mà tài khoản đó ĐÃ từng làm (1 tài khoản chỉ làm 1 lần cho 1 kênh/mục tiêu).
 * - Ưu tiên các gói chiến dịch mua trả phí còn slot trống (ít tiến độ hơn lên trước) để chủ gói hoàn thành nhanh nhất ngay cả khi một số user vắng mặt.
 * - Xoay đều TikTok / Facebook / YouTube theo seed để mọi thành viên nhận lượng nhiệm vụ đồng đều, kể cả khi mới kết nối 1 nền tảng (sẽ nhắc nối nền tảng còn thiếu khi bấm làm).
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

  // Nhóm ưu tiên: Chiến dịch mua gói/đẩy top chạy nhanh nhất -> Gói chiến dịch đang còn slot -> Nhiệm vụ nền
  const boosted = eligible.filter(t => t.isBoosted || t.isUrgent);
  const paidCampaigns = eligible.filter(t => !t.isBoosted && !t.isUrgent && t.isRealCampaign);
  const regular = eligible.filter(t => !t.isBoosted && !t.isUrgent && !t.isRealCampaign);
  return [
    ...interleaveBalancedPlatforms(boosted, 0x13579bdf),
    ...interleaveBalancedPlatforms(paidCampaigns, 0x5a5a5a5a),
    ...interleaveBalancedPlatforms(regular, 0x9e3779b9)
  ];
}
