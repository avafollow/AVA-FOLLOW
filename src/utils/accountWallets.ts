// Independent Per-Platform & Per-Account Wallet Isolation Engine
// Đảm bảo TikTok, YouTube, Facebook và từng tài khoản kết nối có sổ cái Xu ĐỘC LẬP 100%,
// KHÔNG BAO GIỜ CỘNG DỒN sang nền tảng khác hoặc sang tài khoản mới kết nối!

import type { AccountWalletLedger, LinkedSocialAccount, SocialPlatformType, UserProfileWallet } from '../types';

const JUNK_SOCIAL_HANDLES = new Set([
  '',
  'chua_ket_noi',
  'chưa_kết_nối',
  'chưa kết nối',
  'chưa nối',
  'creator',
  'creator_vietnam',
  'creator_tiktok',
  'creator_live',
  'tiktok',
  'tiktok_user',
  'youtube',
  'youtube_channel',
  'facebook',
  'facebookapp',
  'facebook user',
  'user',
  'vtv24news',
  'vtv24',
  'rickastleyyt',
  'rickastley',
  'google',
  'demo',
  'test',
  'sample',
  'fake',
  'admin',
  'null',
  'undefined',
  'unknown'
]);

export function isValidRealLinkedAccount(
  platform: SocialPlatformType,
  acc: Partial<LinkedSocialAccount> | null | undefined
): boolean {
  if (!acc) return false;
  const rawHandle = String(acc.handle || '').trim();
  const rawName = String(acc.displayName || '').trim();
  const cleanHandle = rawHandle.toLowerCase().replace(/^@+/, '').trim();
  const cleanName = rawName.toLowerCase().replace(/^@+/, '').trim();
  if (!cleanHandle && !cleanName) return false;

  if (
    JUNK_SOCIAL_HANDLES.has(cleanHandle) ||
    JUNK_SOCIAL_HANDLES.has(cleanName) ||
    cleanHandle.includes('chưa_kết_nối') ||
    cleanHandle.includes('chua_ket_noi') ||
    cleanHandle.startsWith('demo_') ||
    cleanHandle.startsWith('mock_') ||
    cleanHandle.startsWith('qa_') ||
    cleanHandle.startsWith('test_') ||
    cleanHandle.includes('@gmail.com') ||
    cleanHandle.includes('@avafollow')
  ) {
    return false;
  }

  const profileUrl = String(acc.profileUrl || '').trim();
  const avatar = String(acc.avatar || '').trim();
  const followers = Number(acc.followers || 0);

  if (platform === 'facebook') {
    const hasNumericFbId =
      /facebook\.com\/(?:\d{6,}|profile\.php\?id=\d{6,})/i.test(profileUrl) ||
      /^\d{6,}$/.test(cleanHandle);
    const hasCustomSlugUrl =
      /^https?:\/\/(www\.|m\.)?(facebook\.com|fb\.com)\/[a-zA-Z0-9._-]{3,}/i.test(profileUrl) &&
      !profileUrl.includes('%20');
    const isSyntheticGoogleNameLeak =
      !hasNumericFbId &&
      /\s/.test(rawHandle) &&
      (!avatar || avatar.includes('ui-avatars.com') || avatar.includes('googleusercontent.com')) &&
      followers === 0;
    if (isSyntheticGoogleNameLeak) return false;
    if (profileUrl && !hasNumericFbId && !hasCustomSlugUrl) return false;
    return hasNumericFbId || (!/\s/.test(cleanHandle) && cleanHandle.length >= 3);
  }

  if (platform === 'youtube') {
    if (/\s/.test(cleanHandle)) return false;
    // Chặn kênh nước ngoài bị đoán mò từ @AiPro trước đây ("Artificial Intelligence Fundas")
    if (
      cleanHandle === 'aipro' &&
      (cleanName.includes('artificial intelligence fundas') || !cleanName || cleanName === 'aipro')
    ) {
      return false;
    }
    return cleanHandle.length >= 2;
  }

  // TikTok
  if (/\s/.test(cleanHandle)) return false;
  return cleanHandle.length >= 2;
}

export function sanitizeLinkedAccountList(
  platform: SocialPlatformType,
  list: LinkedSocialAccount[] | undefined,
  expectedOwnerEmail?: string
): LinkedSocialAccount[] {
  if (!Array.isArray(list)) return [];
  const cleanExpectedEmail = (expectedOwnerEmail || '').toLowerCase().trim();
  const deduped = new Map<string, LinkedSocialAccount>();
  for (const item of list) {
    if (!isValidRealLinkedAccount(platform, item)) continue;
    if (platform === 'youtube' && cleanExpectedEmail && item.ownerEmail) {
      if (item.ownerEmail.toLowerCase().trim() !== cleanExpectedEmail) continue;
    }
    const fbIdMatch = platform === 'facebook' ? String(item.profileUrl || '').match(/facebook\.com\/(\d{6,})/i)?.[1] : undefined;
    const key =
      item.numericId ||
      fbIdMatch ||
      normalizePlatformHandle(platform, item.handle) ||
      normalizePlatformHandle(platform, item.profileUrl);
    if (!key) continue;
    const existing = deduped.get(key);
    if (!existing) {
      deduped.set(key, item);
      continue;
    }
    const itemHasRealAv = Boolean(item.avatar && !item.avatar.includes('ui-avatars.com'));
    const existingHasRealAv = Boolean(existing.avatar && !existing.avatar.includes('ui-avatars.com'));
    if ((itemHasRealAv && !existingHasRealAv) || (item.followers || 0) > (existing.followers || 0)) {
      deduped.set(key, {
        ...existing,
        ...item,
        avatar: itemHasRealAv ? item.avatar : existing.avatar,
        followers: Math.max(item.followers || 0, existing.followers || 0)
      });
    }
  }
  return Array.from(deduped.values());
}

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
    rankLevel: 'Cấp 1 - Tập Sự',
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

  const cross = Math.max(0, user.crossFollowCoins ?? 0);
  const dep = Math.max(0, user.depositCoins ?? 0);
  const mis = Math.max(
    0,
    user.missionCoins ?? Math.max(0, (user.avaliveCoins || 0) - cross - dep)
  );

  // Bảo lưu tuyệt đối ngay cả khi chưa liên kết handle MXH (tránh mất Xu Admin cấp / Xu làm nhiệm vụ khi chuyển tab hoặc tải lại)
  if (!handle) {
    if (mis > 0 || dep > 0 || cross > 0) {
      const fallbackKey = `${plat}:__unconnected__`;
      const existingFallback = map[fallbackKey] || createZeroWalletLedger(plat, '');
      map[fallbackKey] = {
        ...existingFallback,
        key: fallbackKey,
        platform: plat,
        handle: '',
        missionCoins: Math.max(mis, existingFallback.missionCoins || 0),
        depositCoins: Math.max(dep, existingFallback.depositCoins || 0),
        crossFollowCoins: Math.max(cross, existingFallback.crossFollowCoins || 0),
        dailyTempMissionCoins: Math.max(0, user.dailyTempMissionCoins ?? existingFallback.dailyTempMissionCoins ?? 0),
        pendingHoldCoins: Math.max(0, user.pendingHoldCoins ?? existingFallback.pendingHoldCoins ?? 0),
        pendingHoldEntries: user.pendingHoldEntries ?? existingFallback.pendingHoldEntries ?? [],
        totalEarnedCoins: Math.max(user.totalEarnedCoins || 0, existingFallback.totalEarnedCoins || 0),
        completedTasksCount: Math.max(user.completedTasksCount || 0, existingFallback.completedTasksCount || 0),
        purchasedPackagesCount: Math.max(user.purchasedPackagesCount || 0, existingFallback.purchasedPackagesCount || 0),
        rankLevel: user.rankLevel || existingFallback.rankLevel || 'Cấp 1 - Tập Sự',
        updatedAt: new Date().toISOString()
      };
    }
    return map;
  }

  const key = getAccountWalletKey(plat, handle);
  const existing = map[key] || createZeroWalletLedger(plat, handle);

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
    totalEarnedCoins: Math.max(user.totalEarnedCoins ?? 0, existing.totalEarnedCoins ?? 0),
    completedTasksCount: Math.max(user.completedTasksCount ?? 0, existing.completedTasksCount ?? 0),
    purchasedPackagesCount: Math.max(user.purchasedPackagesCount ?? 0, existing.purchasedPackagesCount ?? 0),
    rankLevel: user.rankLevel || existing.rankLevel || 'Cấp 1 - Tập Sự',
    updatedAt: new Date().toISOString()
  };
  return map;
}

/**
 * Load an isolated wallet ledger for `(targetPlatform, targetHandle)` into top-level `user` fields.
 * MỌI TÀI KHOẢN ĐỀU ĐỘC LẬP 100% (Xu nạp, Xu nhiệm vụ, Xu follow chéo, Cấp bậc, Quyền lợi) —
 * Khi đổi sang tài khoản khác: bảo lưu nguyên vẹn dữ liệu tài khoản cũ vào `platformAccountWallets[oldKey]`
 * và nạp ĐÚNG dữ liệu độc lập của tài khoản mới (KHÔNG kế thừa Xu hay cấp bậc từ tài khoản cũ!).
 */
export function loadPlatformAccountIntoUser(
  user: UserProfileWallet,
  targetPlatform: SocialPlatformType,
  explicitHandle?: string,
  sourceMap?: Record<string, AccountWalletLedger>,
  preserveHigherBalances: boolean = false
): UserProfileWallet {
  const map = sourceMap ? { ...sourceMap } : snapshotActiveWalletIntoMap(user);
  const handle =
    explicitHandle !== undefined
      ? normalizePlatformHandle(targetPlatform, explicitHandle)
      : getActiveHandleForPlatform(user, targetPlatform);

  if (!handle) {
    const fallbackLedger = map[`${targetPlatform}:__unconnected__`];
    const effDeposit = preserveHigherBalances
      ? Math.max(0, user.depositCoins ?? 0, fallbackLedger?.depositCoins || 0)
      : Math.max(0, fallbackLedger?.depositCoins || 0);
    const effMission = preserveHigherBalances
      ? Math.max(0, user.missionCoins ?? 0, fallbackLedger?.missionCoins || 0)
      : Math.max(0, fallbackLedger?.missionCoins || 0);
    const effCross = preserveHigherBalances
      ? Math.max(0, user.crossFollowCoins ?? 0, fallbackLedger?.crossFollowCoins || 0)
      : Math.max(0, fallbackLedger?.crossFollowCoins || 0);
    const total = effDeposit + effMission + effCross;
    return {
      ...user,
      activeWalletPlatform: targetPlatform,
      platformAccountWallets: map,
      missionCoins: effMission,
      depositCoins: effDeposit,
      crossFollowCoins: effCross,
      dailyTempMissionCoins: fallbackLedger?.dailyTempMissionCoins || 0,
      pendingHoldCoins: fallbackLedger?.pendingHoldCoins || 0,
      pendingHoldEntries: fallbackLedger?.pendingHoldEntries || [],
      totalEarnedCoins: fallbackLedger?.totalEarnedCoins || 0,
      completedTasksCount: fallbackLedger?.completedTasksCount || 0,
      purchasedPackagesCount: fallbackLedger?.purchasedPackagesCount || 0,
      rankLevel: fallbackLedger?.rankLevel || (preserveHigherBalances ? user.rankLevel : 'Cấp 1 - Tập Sự'),
      avaliveCoins: total,
      tokenBalance: total,
      coinsValueVND: `${effMission.toLocaleString()}đ`
    };
  }

  const key = getAccountWalletKey(targetPlatform, handle);
  const ledger = map[key] || createZeroWalletLedger(targetPlatform, handle);
  const effDeposit = preserveHigherBalances
    ? Math.max(ledger.depositCoins || 0, user.depositCoins || 0)
    : Math.max(0, ledger.depositCoins || 0);
  const effMission = preserveHigherBalances
    ? Math.max(ledger.missionCoins || 0, user.missionCoins || 0)
    : Math.max(0, ledger.missionCoins || 0);
  const effCross = preserveHigherBalances
    ? Math.max(ledger.crossFollowCoins || 0, user.crossFollowCoins || 0)
    : Math.max(0, ledger.crossFollowCoins || 0);
  const effRank = ledger.rankLevel || (preserveHigherBalances ? user.rankLevel : 'Cấp 1 - Tập Sự');

  map[key] = {
    ...ledger,
    depositCoins: effDeposit,
    missionCoins: effMission,
    crossFollowCoins: effCross,
    rankLevel: effRank,
    updatedAt: new Date().toISOString()
  };

  const total = Math.max(0, effMission + effDeposit + effCross);

  return {
    ...user,
    activeWalletPlatform: targetPlatform,
    platformAccountWallets: map,
    missionCoins: effMission,
    depositCoins: effDeposit,
    crossFollowCoins: effCross,
    dailyTempMissionCoins: preserveHigherBalances
      ? Math.max(ledger.dailyTempMissionCoins || 0, user.dailyTempMissionCoins || 0)
      : (ledger.dailyTempMissionCoins || 0),
    pendingHoldCoins: preserveHigherBalances
      ? Math.max(ledger.pendingHoldCoins || 0, user.pendingHoldCoins || 0)
      : (ledger.pendingHoldCoins || 0),
    pendingHoldEntries: ledger.pendingHoldEntries || [],
    totalEarnedCoins: preserveHigherBalances
      ? Math.max(ledger.totalEarnedCoins || 0, user.totalEarnedCoins || 0)
      : (ledger.totalEarnedCoins || 0),
    completedTasksCount: preserveHigherBalances
      ? Math.max(ledger.completedTasksCount || 0, user.completedTasksCount || 0)
      : (ledger.completedTasksCount || 0),
    purchasedPackagesCount: preserveHigherBalances
      ? Math.max(ledger.purchasedPackagesCount || 0, user.purchasedPackagesCount || 0)
      : (ledger.purchasedPackagesCount || 0),
    rankLevel: effRank,
    avaliveCoins: total,
    tokenBalance: total,
    coinsValueVND: `${effMission.toLocaleString()}đ`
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
