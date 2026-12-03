// Independent Per-Platform & Per-Account Wallet Isolation Engine
// Đảm bảo TikTok, YouTube, Facebook và từng tài khoản kết nối có sổ cái Xu ĐỘC LẬP 100%,
// KHÔNG BAO GIỜ CỘNG DỒN sang nền tảng khác hoặc sang tài khoản mới kết nối!

import type { AccountWalletLedger, SocialPlatformType, UserProfileWallet } from '../types';

export function normalizePlatformHandle(platform: SocialPlatformType, rawHandle?: string): string {
  const s = String(rawHandle || '').trim();
  if (!s) return '';
  if (s === 'Chưa kết nối' || s === '@chưa_kết_nối' || s === 'Chưa nối') return '';
  if (platform === 'facebook') {
    return s
      .toLowerCase()
      .replace(/^https?:\/\/(www\.|m\.|mbasic\.)?(facebook\.com|fb\.com)\//i, '')
      .replace(/^(fb\.com|facebook\.com)\//i, '')
      .split(/\s+[-|·]\s+/)[0]
      .replace(/^@+/, '')
      .split(/[/?#]/)[0]
      .trim();
  }
  return s.toLowerCase().replace(/^@+/, '').split(/[/?#\s]/)[0].trim();
}

export function getActiveHandleForPlatform(
  user: Pick<UserProfileWallet, 'tiktokConnected' | 'tiktokHandle' | 'youtubeConnected' | 'facebookConnected'>,
  platform: SocialPlatformType
): string {
  if (platform === 'tiktok') return normalizePlatformHandle('tiktok', user.tiktokConnected || user.tiktokHandle);
  if (platform === 'youtube') return normalizePlatformHandle('youtube', user.youtubeConnected);
  return normalizePlatformHandle('facebook', user.facebookConnected);
}

export function getAccountWalletKey(platform: SocialPlatformType, handle?: string): string {
  const clean = normalizePlatformHandle(platform, handle);
  return clean ? `${platform}:${clean}` : `${platform}:__unconnected__`;
}

export function createZeroWalletLedger(platform: SocialPlatformType, handle: string): AccountWalletLedger {
  const clean = normalizePlatformHandle(platform, handle);
  return {
    key: getAccountWalletKey(platform, clean),
    platform,
    handle: clean,
    missionCoins: 0,
    depositCoins: 0,
    crossFollowCoins: 0,
    dailyTempMissionCoins: 0,
    pendingHoldCoins: 0,
    pendingHoldEntries: [],
    totalEarnedCoins: 0,
    completedTasksCount: 0,
    purchasedPackagesCount: 0,
    followingBaseline: null,
    expectedFollowingCount: null,
    updatedAt: new Date().toISOString()
  };
}

/**
 * Snapshot currently displayed top-level wallet numbers into the active `(platform, handle)` ledger,
 * OR initialize the ledger cleanly if none existed yet.
 */
export function snapshotActiveWalletIntoMap(
  user: UserProfileWallet,
  platformOverride?: SocialPlatformType
): Record<string, AccountWalletLedger> {
  const map: Record<string, AccountWalletLedger> = { ...(user.platformAccountWallets || {}) };
  const plat: SocialPlatformType = platformOverride || user.activeWalletPlatform || 'tiktok';
  const handle = getActiveHandleForPlatform(user, plat);
  if (!handle) return map;

  const key = getAccountWalletKey(plat, handle);
  const existing = map[key] || createZeroWalletLedger(plat, handle);
  const cross = Math.max(0, user.crossFollowCoins ?? existing.crossFollowCoins ?? 0);
  const dep = Math.max(0, user.depositCoins ?? existing.depositCoins ?? 0);
  const mis = Math.max(
    0,
    user.missionCoins ?? existing.missionCoins ?? Math.max(0, (user.avaliveCoins || 0) - cross - dep)
  );

  map[key] = {
    ...existing,
    key,
    platform: plat,
    handle,
    missionCoins: mis,
    depositCoins: dep,
    crossFollowCoins: cross,
    dailyTempMissionCoins: Math.max(0, user.dailyTempMissionCoins ?? existing.dailyTempMissionCoins ?? 0),
    pendingHoldCoins: Math.max(0, user.pendingHoldCoins ?? existing.pendingHoldCoins ?? 0),
    pendingHoldEntries: user.pendingHoldEntries ?? existing.pendingHoldEntries ?? [],
    totalEarnedCoins: user.totalEarnedCoins ?? existing.totalEarnedCoins ?? 0,
    completedTasksCount: user.completedTasksCount ?? existing.completedTasksCount ?? 0,
    purchasedPackagesCount: user.purchasedPackagesCount ?? existing.purchasedPackagesCount ?? 0,
    updatedAt: new Date().toISOString()
  };
  return map;
}

/**
 * Load an isolated wallet ledger for `(targetPlatform, targetHandle)` into top-level `user` fields.
 * If the target account has never earned/deposited before, returns `0 Xu` across all sub-wallets!
 */
export function loadPlatformAccountIntoUser(
  user: UserProfileWallet,
  targetPlatform: SocialPlatformType,
  explicitHandle?: string,
  sourceMap?: Record<string, AccountWalletLedger>
): UserProfileWallet {
  const map = sourceMap ? { ...sourceMap } : snapshotActiveWalletIntoMap(user);
  const handle =
    explicitHandle !== undefined
      ? normalizePlatformHandle(targetPlatform, explicitHandle)
      : getActiveHandleForPlatform(user, targetPlatform);

  if (!handle) {
    // Platform chưa kết nối -> luôn hiển thị 0 Xu độc lập, không lấy Xu từ nền tảng khác!
    return {
      ...user,
      activeWalletPlatform: targetPlatform,
      platformAccountWallets: map,
      missionCoins: 0,
      depositCoins: 0,
      crossFollowCoins: 0,
      dailyTempMissionCoins: 0,
      pendingHoldCoins: 0,
      pendingHoldEntries: [],
      avaliveCoins: 0,
      tokenBalance: 0,
      coinsValueVND: '0đ'
    };
  }

  const key = getAccountWalletKey(targetPlatform, handle);
  const ledger = map[key] || createZeroWalletLedger(targetPlatform, handle);
  map[key] = ledger;

  const total = Math.max(0, ledger.missionCoins + ledger.depositCoins + ledger.crossFollowCoins);

  return {
    ...user,
    activeWalletPlatform: targetPlatform,
    platformAccountWallets: map,
    missionCoins: ledger.missionCoins,
    depositCoins: ledger.depositCoins,
    crossFollowCoins: ledger.crossFollowCoins,
    dailyTempMissionCoins: ledger.dailyTempMissionCoins,
    pendingHoldCoins: ledger.pendingHoldCoins,
    pendingHoldEntries: ledger.pendingHoldEntries || [],
    totalEarnedCoins: ledger.totalEarnedCoins || 0,
    completedTasksCount: ledger.completedTasksCount || 0,
    purchasedPackagesCount: ledger.purchasedPackagesCount || 0,
    avaliveCoins: total,
    tokenBalance: total,
    coinsValueVND: `${ledger.missionCoins.toLocaleString()}đ`
  };
}

/**
 * Compute all 3 platform active account wallet summaries (for UI tabs & selectors).
 */
export function getAllPlatformWalletSummaries(user: UserProfileWallet): Array<{
  platform: SocialPlatformType;
  label: string;
  handle: string;
  connected: boolean;
  missionCoins: number;
  depositCoins: number;
  crossFollowCoins: number;
  totalCoins: number;
  isActive: boolean;
}> {
  const currentPlat: SocialPlatformType = user.activeWalletPlatform || 'tiktok';
  const latestMap = snapshotActiveWalletIntoMap(user, currentPlat);

  const platforms: Array<{ platform: SocialPlatformType; label: string }> = [
    { platform: 'tiktok', label: 'TikTok' },
    { platform: 'youtube', label: 'YouTube' },
    { platform: 'facebook', label: 'Facebook' }
  ];

  return platforms.map(({ platform, label }) => {
    const handle = getActiveHandleForPlatform(user, platform);
    const connected = Boolean(handle);
    if (!connected) {
      return {
        platform,
        label,
        handle: '',
        connected: false,
        missionCoins: 0,
        depositCoins: 0,
        crossFollowCoins: 0,
        totalCoins: 0,
        isActive: platform === currentPlat
      };
    }

    const key = getAccountWalletKey(platform, handle);
    const isActive = platform === currentPlat;
    const ledger = isActive
      ? {
          missionCoins: Math.max(0, user.missionCoins ?? 0),
          depositCoins: Math.max(0, user.depositCoins ?? 0),
          crossFollowCoins: Math.max(0, user.crossFollowCoins ?? 0)
        }
      : latestMap[key] || createZeroWalletLedger(platform, handle);

    const totalCoins = ledger.missionCoins + ledger.depositCoins + ledger.crossFollowCoins;
    return {
      platform,
      label,
      handle: platform === 'facebook' ? `fb.com/${handle}` : `@${handle}`,
      connected: true,
      missionCoins: ledger.missionCoins,
      depositCoins: ledger.depositCoins,
      crossFollowCoins: ledger.crossFollowCoins,
      totalCoins,
      isActive
    };
  });
}
