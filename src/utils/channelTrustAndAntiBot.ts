import type {
  CampaignItem,
  LinkedSocialAccount,
  SocialPlatformType,
  UserProfileWallet
} from '../types';
import { getPersistentDeviceId } from '../services/antiFraudEngine';
import { normalizePlatformHandle } from './accountWallets';

export type ChannelAuthenticityTier = 'verified_real' | 'standard' | 'unverified_clone_risk';

export interface ChannelAuthenticityReport {
  platform: SocialPlatformType;
  handle: string;
  connected: boolean;
  score: number;
  tier: ChannelAuthenticityTier;
  label: string;
  dailyTaskCap: number;
  canWithdrawCash: boolean;
  reasons: string[];
}

const VELOCITY_GUARD_KEY = 'ava_task_velocity_guard_v1';
const BANK_OWNER_REGISTRY_KEY = 'ava_global_bank_owner_registry_v1';
const CHANNEL_ROTATION_KEY_PREFIX = 'ava_channel_rotation_guard_v1_';
const FOURTEEN_DAYS_MS = 14 * 24 * 60 * 60 * 1000;

/**
 * Đánh giá độ thật & điểm uy tín của kênh MXH đang dùng đi làm nhiệm vụ.
 * KHÔNG làm thay đổi mức thưởng Xu/nhiệm vụ — chỉ kiểm soát tốc độ cày (chống clone trắng)
 * và điều kiện mở rút tiền mặt.
 */
export function evaluateChannelAuthenticity(
  platform: SocialPlatformType,
  user: UserProfileWallet,
  explicitAccount?: LinkedSocialAccount
): ChannelAuthenticityReport {
  let handle = '';
  let avatar = '';
  let followers = 0;
  let isVerifiedFlag = false;
  let profileUrl = '';
  let hasNumericOrChannelId = false;

  if (explicitAccount) {
    handle = normalizePlatformHandle(platform, explicitAccount.handle);
    avatar = explicitAccount.avatar || '';
    followers = Number(explicitAccount.followers || 0);
    profileUrl = explicitAccount.profileUrl || '';
    hasNumericOrChannelId = Boolean(explicitAccount.numericId);
    isVerifiedFlag = Boolean(
      (platform === 'tiktok' && user.isTikTokVerified) ||
      (platform === 'youtube' && user.isYoutubeVerified) ||
      (platform === 'facebook' && user.isFacebookVerified) ||
      hasNumericOrChannelId
    );
  } else if (platform === 'youtube') {
    handle = normalizePlatformHandle('youtube', user.youtubeConnected);
    avatar = user.youtubeAvatar || '';
    followers = Number(user.youtubeSubscribers || 0);
    isVerifiedFlag = Boolean(user.isYoutubeVerified);
    profileUrl = user.youtubeProfileUrl || '';
    hasNumericOrChannelId = /youtube\.com\/channel\/UC/i.test(profileUrl) || Boolean(user.youtubeAccounts?.some((a) => normalizePlatformHandle('youtube', a.handle) === handle && a.numericId));
  } else if (platform === 'facebook') {
    handle = normalizePlatformHandle('facebook', user.facebookConnected);
    avatar = user.facebookAvatar || '';
    followers = Number(user.facebookFollowers || 0);
    isVerifiedFlag = Boolean(user.isFacebookVerified);
    profileUrl = user.facebookProfileUrl || '';
    hasNumericOrChannelId =
      /facebook\.com\/(?:\d{6,}|profile\.php\?id=\d{6,})/i.test(profileUrl) ||
      /^\d{6,}$/.test(handle) ||
      Boolean(user.facebookAccounts?.some((a) => normalizePlatformHandle('facebook', a.handle) === handle && a.numericId));
  } else {
    handle = normalizePlatformHandle('tiktok', user.tiktokConnected || user.tiktokHandle);
    avatar = user.tiktokAvatar || '';
    followers = Number(user.tiktokFollowers || 0);
    isVerifiedFlag = Boolean(user.isTikTokVerified);
    profileUrl = user.tiktokProfileUrl || '';
    hasNumericOrChannelId = Boolean(user.tiktokLikes && user.tiktokLikes > 0);
  }

  if (!handle) {
    return {
      platform,
      handle: '',
      connected: false,
      score: 0,
      tier: 'unverified_clone_risk',
      label: 'Chưa nối kênh',
      dailyTaskCap: 0,
      canWithdrawCash: false,
      reasons: ['Chưa liên kết tài khoản']
    };
  }

  let score = 15; // Handle hợp lệ đã qua lọc rác
  const reasons: string[] = [];

  const hasRealAvatar = Boolean(
    avatar &&
    !avatar.includes('ui-avatars.com') &&
    !avatar.includes('data:image/svg')
  );
  if (hasRealAvatar) {
    score += 25;
  } else {
    reasons.push('Chưa có ảnh đại diện thật từ nền tảng');
  }

  if (isVerifiedFlag || hasNumericOrChannelId) {
    score += 30;
  } else {
    reasons.push('Chưa xác minh OAuth / ID chính chủ');
  }

  if (followers >= 20) {
    score += 25;
  } else if (followers >= 1) {
    score += 15;
  } else {
    reasons.push('Kênh mới 0 Follower / Sub (cảnh báo nick trắng)');
  }

  if (profileUrl && /^https?:\/\//i.test(profileUrl)) {
    score += 5;
  }

  score = Math.min(100, Math.max(0, score));

  if (user.isAdmin || user.hasAllPermissions || user.isWhitelisted) {
    return {
      platform,
      handle,
      connected: true,
      score: Math.max(score, 95),
      tier: 'verified_real',
      label: 'Kênh Chính Chủ Uy Tín',
      dailyTaskCap: 9999,
      canWithdrawCash: true,
      reasons: []
    };
  }

  if (score >= 70) {
    return {
      platform,
      handle,
      connected: true,
      score,
      tier: 'verified_real',
      label: 'Kênh Chính Chủ Uy Tín',
      dailyTaskCap: 150,
      canWithdrawCash: true,
      reasons
    };
  }

  if (score >= 45) {
    return {
      platform,
      handle,
      connected: true,
      score,
      tier: 'standard',
      label: 'Kênh Đạt Chuẩn',
      dailyTaskCap: 60,
      canWithdrawCash: true,
      reasons
    };
  }

  return {
    platform,
    handle,
    connected: true,
    score,
    tier: 'unverified_clone_risk',
    label: 'Nick Mới / Cần Xác Minh Thêm',
    dailyTaskCap: 15,
    canWithdrawCash: false,
    reasons
  };
}

/**
 * Kiểm tra user có ít nhất 1 kênh thật đạt chuẩn để mở khóa rút tiền mặt.
 */
export function hasAnyQualifiedRealChannelForWithdraw(user: UserProfileWallet): {
  qualified: boolean;
  bestReport: ChannelAuthenticityReport | null;
  allReports: ChannelAuthenticityReport[];
} {
  if (user.isAdmin || user.hasAllPermissions || user.isWhitelisted) {
    const tt = evaluateChannelAuthenticity('tiktok', user);
    return { qualified: true, bestReport: tt, allReports: [tt] };
  }
  const allReports: ChannelAuthenticityReport[] = [
    evaluateChannelAuthenticity('tiktok', user),
    evaluateChannelAuthenticity('youtube', user),
    evaluateChannelAuthenticity('facebook', user)
  ].filter((r) => r.connected);

  const sorted = [...allReports].sort((a, b) => b.score - a.score);
  const best = sorted[0] || null;
  const qualified = sorted.some((r) => r.canWithdrawCash);
  return { qualified, bestReport: best, allReports };
}

/**
 * Chống tự cày chiến dịch của chính mình (Self-farming) qua cùng Gmail, cùng Thiết bị,
 * hoặc nhắm vào chính kênh MXH nằm trong tài khoản của mình.
 */
export function verifyNoSelfFarming(params: {
  user: UserProfileWallet;
  campaign?: Partial<CampaignItem> | null;
  targetHandle?: string;
  platform: SocialPlatformType;
}): { allowed: boolean; reason?: string } {
  const { user, campaign, targetHandle, platform } = params;
  const userEmail = (user.email || '').toLowerCase().trim();
  const cleanTarget = normalizePlatformHandle(platform, targetHandle);

  // 1. Không bao giờ cho 1 kênh tự đi follow chính nó
  const ownHandles = new Set<string>();
  const addHandle = (p: SocialPlatformType, h?: string) => {
    const n = normalizePlatformHandle(p, h);
    if (n) ownHandles.add(`${p}:${n}`);
  };
  addHandle('tiktok', user.tiktokConnected || user.tiktokHandle);
  (user.tiktokAccounts || []).forEach((a) => addHandle('tiktok', a.handle));
  addHandle('youtube', user.youtubeConnected);
  (user.youtubeAccounts || []).forEach((a) => addHandle('youtube', a.handle));
  addHandle('facebook', user.facebookConnected);
  (user.facebookAccounts || []).forEach((a) => addHandle('facebook', a.handle));

  if (cleanTarget && ownHandles.has(`${platform}:${cleanTarget}`)) {
    return {
      allowed: false,
      reason: '🛡️ CHỐNG TỰ CÀY: Không thể tự thực hiện nhiệm vụ cho chính kênh MXH đang liên kết trên tài khoản của bạn!'
    };
  }

  if (user.isAdmin || user.hasAllPermissions) {
    return { allowed: true };
  }

  // 2. Chặn tự làm chiến dịch do cùng Gmail tạo ra
  const campEmail = (campaign?.creatorEmail || '').toLowerCase().trim();
  if (userEmail && campEmail && userEmail === campEmail) {
    return {
      allowed: false,
      reason: '🛡️ CHỐNG RỬA XU & TỰ CÀY: Bạn không thể tự làm nhiệm vụ từ chiến dịch do chính Gmail của mình tạo ra!'
    };
  }

  // 3. Chặn tạo chiến dịch từ Gmail A rồi đổi sang Gmail B trên CÙNG 1 thiết bị để tự rút Xu
  const currentDeviceId = getPersistentDeviceId();
  if (campaign?.creatorDeviceId && currentDeviceId && campaign.creatorDeviceId === currentDeviceId) {
    return {
      allowed: false,
      reason: '🛡️ CHỐNG FARM CHÉO CÙNG THIẾT BỊ: Phát hiện chiến dịch được tạo từ chính thiết bị này — không thể tự nhận Xu thưởng!'
    };
  }

  return { allowed: true };
}

/**
 * Chống Bot / Auto-Click / Script gửi yêu cầu liên hoàn bất thường.
 * - Yêu cầu cách nhau >= 3 giây giữa 2 nhiệm vụ KHÁC NHAU (taskId khác nhau).
 * - Giới hạn tối đa 10 nhiệm vụ khác nhau / 60 giây và 35 nhiệm vụ / 10 phút.
 */
export function checkAndRecordTaskVelocity(params: {
  email?: string;
  taskId: string;
  actionType?: string;
  isAdmin?: boolean;
}): { allowed: boolean; reason?: string } {
  if (typeof window === 'undefined' || params.isAdmin) {
    return { allowed: true };
  }

  const now = Date.now();
  const actorKey = `${(params.email || 'guest').toLowerCase().trim()}::${getPersistentDeviceId()}`;

  try {
    const raw = localStorage.getItem(VELOCITY_GUARD_KEY);
    const store: Record<string, Array<{ taskId: string; actionType: string; ts: number }>> = raw ? JSON.parse(raw) : {};
    const list = (Array.isArray(store[actorKey]) ? store[actorKey] : []).filter((e) => now - e.ts < 10 * 60 * 1000);

    // Cho phép các bước liên tiếp trong CÙNG 1 taskId (ví dụ xem video 15s xong bấm thả tim + comment cùng lúc)
    const lastDifferentTask = list.find((e) => e.taskId !== params.taskId);
    if (lastDifferentTask && now - lastDifferentTask.ts < 3000) {
      return {
        allowed: false,
        reason: '🤖 CHỐNG BOT TỰ ĐỘNG: Thao tác chuyển nhiệm vụ quá nhanh dưới 3 giây! Vui lòng thao tác tự nhiên như người thật.'
      };
    }

    const distinctIn60s = new Set(list.filter((e) => now - e.ts < 60 * 1000).map((e) => e.taskId));
    if (!distinctIn60s.has(params.taskId) && distinctIn60s.size >= 10) {
      return {
        allowed: false,
        reason: '🤖 CHỐNG AUTO-CLICK: Đã đạt giới hạn an toàn 10 nhiệm vụ/phút. Vui lòng nghỉ 60 giây để bảo vệ kênh khỏi khóa tương tác!'
      };
    }

    const distinctIn10m = new Set(list.map((e) => e.taskId));
    if (!distinctIn10m.has(params.taskId) && distinctIn10m.size >= 35) {
      return {
        allowed: false,
        reason: '🛡️ BẢO VỆ TÀI KHOẢN MXH: Tần suất vượt 35 nhiệm vụ trong 10 phút dễ bị quét spam. Vui lòng tạm nghỉ ít phút!'
      };
    }

    const updatedList = [{ taskId: params.taskId, actionType: params.actionType || 'task', ts: now }, ...list].slice(0, 60);
    store[actorKey] = updatedList;
    localStorage.setItem(VELOCITY_GUARD_KEY, JSON.stringify(store));
    return { allowed: true };
  } catch {
    return { allowed: true };
  }
}

/**
 * Khóa ngõ ra tài chính: 1 Số tài khoản ngân hàng chỉ được liên kết rút tiền với DUY NHẤT 1 Gmail.
 * Ngăn chặn việc tạo nhiều Gmail + nhiều nick clone để cày dồn về cùng 1 thẻ ngân hàng.
 */
export function verifyAndBindUniqueBankAccount(params: {
  email: string;
  accountNumber: string;
  existingWithdrawRequests?: Array<{ userEmail?: string; accountNumber?: string }>;
  existingAdminUsers?: Array<{ email?: string; bankInfo?: { accountNumber?: string } }>;
}): { allowed: boolean; reason?: string } {
  const cleanEmail = (params.email || '').toLowerCase().trim();
  const cleanDigits = (params.accountNumber || '').replace(/\D/g, '').trim();
  if (!cleanDigits || cleanDigits.length < 6) {
    return { allowed: false, reason: '❌ Số tài khoản ngân hàng không hợp lệ!' };
  }
  if (!cleanEmail) return { allowed: true };

  // Kiểm tra trong dữ liệu yêu cầu rút tiền hiện có
  const conflictWd = (params.existingWithdrawRequests || []).find((req) => {
    const reqDigits = String(req?.accountNumber || '').replace(/\D/g, '').trim();
    const reqEmail = String(req?.userEmail || '').toLowerCase().trim();
    return reqDigits === cleanDigits && reqEmail && reqEmail !== cleanEmail;
  });
  if (conflictWd) {
    return {
      allowed: false,
      reason: `🚫 CHỐNG RÚT ĐA TÀI KHOẢN: Số tài khoản ${cleanDigits} đã được gắn với một Gmail khác trên hệ thống! Quy định an toàn: 1 STK ngân hàng chỉ rút tiền cho 1 Gmail duy nhất.`
    };
  }

  // Kiểm tra trong danh sách người dùng toàn sàn
  const conflictUser = (params.existingAdminUsers || []).find((u) => {
    const uDigits = String(u?.bankInfo?.accountNumber || '').replace(/\D/g, '').trim();
    const uEmail = String(u?.email || '').toLowerCase().trim();
    return uDigits === cleanDigits && uEmail && uEmail !== cleanEmail;
  });
  if (conflictUser) {
    return {
      allowed: false,
      reason: `🚫 CHỐNG RÚT ĐA TÀI KHOẢN: Số tài khoản ${cleanDigits} đã thuộc quyền sở hữu của tài khoản khác! Vui lòng dùng STK chính chủ riêng của Gmail này.`
    };
  }

  if (typeof window !== 'undefined') {
    try {
      const raw = localStorage.getItem(BANK_OWNER_REGISTRY_KEY);
      const reg: Record<string, { email: string; boundAt: string }> = raw ? JSON.parse(raw) : {};
      const existing = reg[cleanDigits];
      if (existing && existing.email && existing.email !== cleanEmail) {
        return {
          allowed: false,
          reason: `🚫 CHỐNG RÚT ĐA TÀI KHOẢN: Số tài khoản ${cleanDigits} đã được khóa cố định cho Gmail khác (${existing.email.replace(/(.{2}).+(@.+)/, '$1***$2')}).`
        };
      }
      reg[cleanDigits] = { email: cleanEmail, boundAt: new Date().toISOString() };
      localStorage.setItem(BANK_OWNER_REGISTRY_KEY, JSON.stringify(reg));
    } catch {}
  }

  return { allowed: true };
}

/**
 * Chống xoay vòng nick rác (kết nối A -> cày hết nhiệm vụ -> xóa A -> nối B cày lại).
 * - Nếu kênh chưa từng làm nhiệm vụ (0 nhiệm vụ, 0 xu chờ duyệt): cho phép xóa/đổi thoải mái.
 * - Nếu kênh đã làm nhiệm vụ: chỉ cho xoay tối đa 2 kênh/nền tảng trong chu kỳ 14 ngày.
 */
export function checkChannelRemovalCooldown(params: {
  email?: string;
  platform: SocialPlatformType;
  handle: string;
  ledgerCompletedCount: number;
  ledgerPendingCoins: number;
  isAdmin?: boolean;
}): { allowed: boolean; reason?: string } {
  if (typeof window === 'undefined' || params.isAdmin) return { allowed: true };
  if (params.ledgerCompletedCount <= 0 && params.ledgerPendingCoins <= 0) {
    return { allowed: true };
  }

  const cleanEmail = (params.email || 'guest').toLowerCase().trim();
  const normHandle = normalizePlatformHandle(params.platform, params.handle);
  if (!normHandle) return { allowed: true };

  try {
    const key = `${CHANNEL_ROTATION_KEY_PREFIX}${cleanEmail}`;
    const raw = localStorage.getItem(key);
    const store: Record<string, Array<{ handle: string; removedAt: number }>> = raw ? JSON.parse(raw) : {};
    const now = Date.now();
    const recentRemovals = (store[params.platform] || []).filter((r) => now - r.removedAt < FOURTEEN_DAYS_MS);

    if (recentRemovals.length >= 2) {
      const oldestTs = Math.min(...recentRemovals.map((r) => r.removedAt));
      const unlockDate = new Date(oldestTs + FOURTEEN_DAYS_MS).toLocaleDateString('vi-VN');
      return {
        allowed: false,
        reason: `🛡️ CHỐNG XOAY VÒNG NICK CLONE: Trong 14 ngày bạn đã gỡ 2 kênh ${params.platform.toUpperCase()} đã phát sinh nhiệm vụ. Để bảo vệ hệ thống chống cày lại nhiệm vụ cũ, vui lòng chờ tới ${unlockDate} hoặc giữ kênh hiện tại để làm nhiệm vụ.`
      };
    }

    store[params.platform] = [...recentRemovals, { handle: normHandle, removedAt: now }];
    localStorage.setItem(key, JSON.stringify(store));
    return { allowed: true };
  } catch {
    return { allowed: true };
  }
}
