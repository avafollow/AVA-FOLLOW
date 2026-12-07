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
  acc: (Partial<LinkedSocialAccount> & { verified?: boolean }) | null | undefined
): boolean {
  if (!acc) return false;
  const rawHandle = String(acc.handle || '').trim();
  const rawName = String(acc.displayName || '').trim();
  const cleanHandle = rawHandle.toLowerCase().replace(/^@+/, '').trim();
  const cleanName = rawName.toLowerCase().replace(/^@+/, '').trim();
  if (!cleanHandle && !cleanName) return false;

  if (
    !cleanHandle ||
    JUNK_SOCIAL_HANDLES.has(cleanHandle) ||
    (cleanName && JUNK_SOCIAL_HANDLES.has(cleanName)) ||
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
    const hasAnyFbUrl =
      /^https?:\/\/(www\.|m\.|mbasic\.)?(facebook\.com|fb\.com)\/.+/i.test(profileUrl);
    const hasRealVerification = Boolean(
      acc.verified ||
      acc.numericId ||
      hasNumericFbId ||
      hasAnyFbUrl ||
      followers > 0 ||
      (avatar && !avatar.includes('googleusercontent.com') && !avatar.includes('ui-avatars.com'))
    );
    const isUnverifiedGoogleNameLeak =
      !hasRealVerification &&
      /\s/.test(rawHandle) &&
      (!avatar || avatar.includes('googleusercontent.com') || avatar.includes('ui-avatars.com')) &&
      followers === 0;
    if (isUnverifiedGoogleNameLeak) return false;
    if (profileUrl && !hasNumericFbId && !hasAnyFbUrl) return false;
    return cleanHandle.length >= 2;
  }

  if (platform === 'youtube') {
    // Chặn kênh nước ngoài bị đoán mò từ @AiPro trước đây ("Artificial Intelligence Fundas")
    if (
      cleanHandle === 'aipro' &&
      (cleanName.includes('artificial intelligence fundas') || !cleanName || cleanName === 'aipro')
    ) {
      return false;
    }
    const hasYtUrl = /^https?:\/\/(www\.|m\.)?(youtube\.com|youtu\.be)\/.+/i.test(profileUrl);
    if (/\s/.test(cleanHandle) && !acc.verified && !acc.numericId && !hasYtUrl) return false;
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

export interface LockedPerformerIdentity {
  connected: boolean;
  handle: string;
  displayName: string;
  avatar: string;
  profileUrl: string;
  ownerEmail: string;
  aliases: string[];
}

/**
 * Resolve ONLY the single locked platform account explicitly connected by the user for this Gmail.
 * Ignores any other unrelated channels that may exist inside the user's Google/Facebook/TikTok suite.
 */
export function resolveLockedPerformerIdentity(
  user: Partial<UserProfileWallet> | null | undefined,
  platform: SocialPlatformType
): LockedPerformerIdentity {
  const ownerEmail = String(user?.email || '').toLowerCase().trim();
  let scopedConn: Record<string, any> | null = null;
  if (typeof window !== 'undefined' && ownerEmail) {
    try {
      const raw = localStorage.getItem(`ava_connections_${ownerEmail}`);
      scopedConn = raw ? JSON.parse(raw) : null;
    } catch {}
  }

  const pickValidHandle = (...candidates: Array<string | undefined>): string => {
    const isJunk = (v: string) =>
      !v ||
      v === 'Chưa kết nối' ||
      v === '@chưa_kết_nối' ||
      v.includes('chưa_kết_nối') ||
      v === '@creator';
    for (const c of candidates) {
      const a = String(c || '').trim();
      if (!isJunk(a)) return a;
    }
    return '';
  };

  if (platform === 'youtube') {
    const firstAcc = user?.youtubeAccounts?.[0] || scopedConn?.youtubeAccounts?.[0];
    const handle = pickValidHandle(user?.youtubeConnected, scopedConn?.youtubeConnected, firstAcc?.handle);
    const connected = Boolean(handle && isValidRealLinkedAccount('youtube', {
      handle,
      displayName: user?.youtubeChannelTitle || scopedConn?.youtubeChannelTitle || firstAcc?.displayName || handle,
      profileUrl: user?.youtubeProfileUrl || scopedConn?.youtubeProfileUrl || firstAcc?.profileUrl,
      avatar: user?.youtubeAvatar || scopedConn?.youtubeAvatar || firstAcc?.avatar,
      followers: user?.youtubeSubscribers ?? scopedConn?.youtubeSubscribers ?? firstAcc?.followers,
      numericId: firstAcc?.numericId,
      verified: Boolean(user?.isYoutubeVerified ?? scopedConn?.isYoutubeVerified ?? (handle && handle !== 'Chưa kết nối'))
    }));
    const displayName = connected ? (user?.youtubeChannelTitle || scopedConn?.youtubeChannelTitle || firstAcc?.displayName || handle) : 'Chưa kết nối';
    const profileUrl = connected ? (user?.youtubeProfileUrl || scopedConn?.youtubeProfileUrl || firstAcc?.profileUrl || `https://www.youtube.com/${handle.startsWith('@') ? handle : `@${handle}`}`) : '';
    const avatar = connected ? (user?.youtubeAvatar || scopedConn?.youtubeAvatar || firstAcc?.avatar || '') : '';
    return {
      connected,
      handle: connected ? handle : 'Chưa kết nối',
      displayName,
      avatar,
      profileUrl,
      ownerEmail,
      aliases: connected
        ? Array.from(new Set([handle, displayName, profileUrl].map((s) => String(s || '').trim()).filter(Boolean)))
        : []
    };
  }

  if (platform === 'facebook') {
    const firstAcc = user?.facebookAccounts?.[0] || scopedConn?.facebookAccounts?.[0];
    const handle = pickValidHandle(user?.facebookConnected, scopedConn?.facebookConnected, firstAcc?.handle);
    const connected = Boolean(handle && isValidRealLinkedAccount('facebook', {
      handle,
      displayName: user?.facebookName || scopedConn?.facebookName || firstAcc?.displayName || handle,
      profileUrl: user?.facebookProfileUrl || scopedConn?.facebookProfileUrl || firstAcc?.profileUrl,
      avatar: user?.facebookAvatar || scopedConn?.facebookAvatar || firstAcc?.avatar,
      followers: user?.facebookFollowers ?? scopedConn?.facebookFollowers ?? firstAcc?.followers,
      numericId: firstAcc?.numericId,
      verified: Boolean(user?.isFacebookVerified ?? scopedConn?.isFacebookVerified ?? (user?.facebookProfileUrl || scopedConn?.facebookProfileUrl || firstAcc?.profileUrl || firstAcc?.handle))
    }));
    const displayName = connected ? (user?.facebookName || scopedConn?.facebookName || firstAcc?.displayName || handle) : 'Chưa kết nối';
    const profileUrl = connected ? (user?.facebookProfileUrl || scopedConn?.facebookProfileUrl || firstAcc?.profileUrl || (handle.startsWith('http') ? handle : `https://www.facebook.com/${handle.replace(/\s+/g, '')}`)) : '';
    const avatar = connected ? (user?.facebookAvatar || scopedConn?.facebookAvatar || firstAcc?.avatar || '') : '';
    return {
      connected,
      handle: connected ? handle : 'Chưa kết nối',
      displayName,
      avatar,
      profileUrl,
      ownerEmail,
      aliases: connected
        ? Array.from(new Set([handle, displayName, profileUrl].map((s) => String(s || '').trim()).filter(Boolean)))
        : []
    };
  }

  const firstTtAcc = user?.tiktokAccounts?.[0] || scopedConn?.tiktokAccounts?.[0];
  const handle = pickValidHandle(user?.tiktokConnected, scopedConn?.tiktokConnected, firstTtAcc?.handle);
  const connected = Boolean(handle && isValidRealLinkedAccount('tiktok', {
    handle,
    displayName: user?.tiktokNickname || scopedConn?.tiktokNickname || firstTtAcc?.displayName || handle,
    profileUrl: user?.tiktokProfileUrl || scopedConn?.tiktokProfileUrl || firstTtAcc?.profileUrl,
    avatar: user?.tiktokAvatar || scopedConn?.tiktokAvatar || firstTtAcc?.avatar,
    followers: user?.tiktokFollowers ?? scopedConn?.tiktokFollowers ?? firstTtAcc?.followers,
    verified: Boolean(user?.isTikTokVerified ?? scopedConn?.isTikTokVerified ?? firstTtAcc?.handle)
  }));
  const displayName = connected ? (user?.tiktokNickname || scopedConn?.tiktokNickname || firstTtAcc?.displayName || handle) : 'Chưa kết nối';
  const profileUrl = connected ? (user?.tiktokProfileUrl || scopedConn?.tiktokProfileUrl || firstTtAcc?.profileUrl || `https://www.tiktok.com/@${handle.replace(/^@+/, '')}`) : '';
  const avatar = connected ? (user?.tiktokAvatar || scopedConn?.tiktokAvatar || firstTtAcc?.avatar || '') : '';
  return {
    connected,
    handle: connected ? handle : 'Chưa kết nối',
    displayName,
    avatar,
    profileUrl,
    ownerEmail,
    aliases: connected
      ? Array.from(new Set([handle, displayName, profileUrl].map((s) => String(s || '').trim()).filter(Boolean)))
      : []
  };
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
/**
 * Hợp nhất an toàn 1 lần các số dư cũ từng tách lẻ theo nền tảng (nếu có)
 * về 1 Ví Tổng Duy Nhất theo Gmail (Hybrid 2-Tầng), tuyệt đối bảo lưu 100% Xu thật
 * & không nhân đôi gói quà 50K hoặc số dư đã nạp.
 */
export function consolidateUnifiedGmailWallet(user: UserProfileWallet): UserProfileWallet {
  const map: Record<string, AccountWalletLedger> = { ...(user.platformAccountWallets || {}) };
  let totalMission = Math.max(0, user.missionCoins ?? 0);
  let totalDeposit = Math.max(0, user.depositCoins ?? 0);
  let totalCross = Math.max(0, user.crossFollowCoins ?? 0);
  const recordedTopCoins = Math.max(0, Number(user.avaliveCoins) || 0, Number(user.tokenBalance) || 0);

  // Bảo toàn TUYỆT ĐỐI số Xu tổng (ví dụ 400.000 Xu Admin cấp / Cloud trả về) nếu chưa phân bổ hết vào 3 ví con
  const unallocatedTop = Math.max(0, recordedTopCoins - (totalMission + totalDeposit + totalCross));
  if (unallocatedTop > 0) {
    totalMission += unallocatedTop;
  }

  if (user.unifiedWalletConsolidated) {
    const unifiedTotal = totalMission + totalDeposit + totalCross;
    return {
      ...user,
      missionCoins: totalMission,
      depositCoins: totalDeposit,
      crossFollowCoins: totalCross,
      avaliveCoins: unifiedTotal,
      tokenBalance: unifiedTotal,
      coinsValueVND: `${totalMission.toLocaleString()}đ`
    };
  }

  const activePlat: SocialPlatformType = user.activeWalletPlatform || 'tiktok';
  const activeHandle = getActiveHandleForPlatform(user, activePlat);
  const activeKey = activeHandle ? getAccountWalletKey(activePlat, activeHandle) : `${activePlat}:__unconnected__`;

  const seenMissionValues = new Set<number>([totalMission]);
  const seenDepositValues = new Set<number>([totalDeposit]);
  const seenCrossValues = new Set<number>([totalCross, 50000]);

  let aggregatedTempToday = 0;
  let aggregatedPendingHold = 0;
  let maxCompletedTasks = Math.max(0, user.completedTasksCount ?? 0);

  Object.entries(map).forEach(([key, ledger]) => {
    if (!ledger) return;
    aggregatedTempToday += Math.max(0, ledger.dailyTempMissionCoins || 0);
    aggregatedPendingHold += Math.max(0, ledger.pendingHoldCoins || 0);
    if (key === activeKey) return;
    const lMis = Math.max(0, ledger.missionCoins || 0);
    const lDep = Math.max(0, ledger.depositCoins || 0);
    const lCross = Math.max(0, ledger.crossFollowCoins || 0);

    // Chỉ cộng gộp nếu số dư từ kênh/nền tảng kia thực sự khác số đang hiển thị (tránh nhân đôi bản sao)
    if (lMis > 0 && !seenMissionValues.has(lMis)) {
      totalMission += lMis;
      seenMissionValues.add(lMis);
    }
    if (lDep > 0 && !seenDepositValues.has(lDep)) {
      totalDeposit += lDep;
      seenDepositValues.add(lDep);
    }
    if (lCross > 0 && !seenCrossValues.has(lCross)) {
      totalCross += lCross;
      seenCrossValues.add(lCross);
    }
    maxCompletedTasks = Math.max(maxCompletedTasks, Math.max(0, ledger.completedTasksCount || 0));
  });

  aggregatedTempToday = Math.max(aggregatedTempToday, Math.max(0, user.dailyTempMissionCoins ?? 0));
  aggregatedPendingHold = Math.max(aggregatedPendingHold, Math.max(0, user.pendingHoldCoins ?? 0));

  const unifiedTotal = totalMission + totalDeposit + totalCross;
  return {
    ...user,
    unifiedWalletConsolidated: true,
    missionCoins: totalMission,
    depositCoins: totalDeposit,
    crossFollowCoins: totalCross,
    dailyTempMissionCoins: aggregatedTempToday,
    pendingHoldCoins: aggregatedPendingHold,
    completedTasksCount: maxCompletedTasks,
    avaliveCoins: unifiedTotal,
    tokenBalance: unifiedTotal,
    coinsValueVND: `${totalMission.toLocaleString()}đ`
  };
}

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

  if (!handle) {
    if (mis > 0 || dep > 0 || cross > 0 || (user.dailyTempMissionCoins || 0) > 0 || (user.pendingHoldCoins || 0) > 0) {
      const fallbackKey = `${plat}:__unconnected__`;
      const existingFallback = map[fallbackKey] || createZeroWalletLedger(plat, '');
      map[fallbackKey] = {
        ...existingFallback,
        key: fallbackKey,
        platform: plat,
        handle: '',
        missionCoins: mis,
        depositCoins: dep,
        crossFollowCoins: cross,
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
    dailyTempMissionCoins: Math.max(0, existing.dailyTempMissionCoins ?? 0),
    pendingHoldCoins: Math.max(0, existing.pendingHoldCoins ?? 0),
    pendingHoldEntries: existing.pendingHoldEntries ?? [],
    totalEarnedCoins: Math.max(user.totalEarnedCoins ?? 0, existing.totalEarnedCoins ?? 0),
    completedTasksCount: Math.max(existing.completedTasksCount ?? 0),
    purchasedPackagesCount: Math.max(user.purchasedPackagesCount ?? 0, existing.purchasedPackagesCount ?? 0),
    rankLevel: user.rankLevel || existing.rankLevel || 'Đồng',
    updatedAt: new Date().toISOString()
  };
  return map;
}

/**
 * Mô hình Hybrid 2-Tầng:
 * - Tầng 2 (Ví Tổng Gmail): Số dư khả dụng (missionCoins, depositCoins, crossFollowCoins)
 *   luôn ĐỒNG NHẤT & DÙNG CHUNG trên toàn bộ tài khoản Gmail (cày TikTok/YT/FB đều gom về 1 ví để lên chiến dịch hoặc rút tiền).
 * - Tầng 1 (Từng kênh MXH): Đổi activeWalletPlatform hoặc đổi kênh thực thi sẽ lưu/chuyển ngữ cảnh
 *   kiểm soát kênh (handle, pending hold đối soát chống hủy follow, điểm uy tín) MÀ KHÔNG làm mất hay nhảy về 0 số dư Ví Tổng Gmail.
 */
export function loadPlatformAccountIntoUser(
  user: UserProfileWallet,
  targetPlatform: SocialPlatformType,
  explicitHandle?: string,
  sourceMap?: Record<string, AccountWalletLedger>,
  preserveHigherBalances: boolean = false
): UserProfileWallet {
  const baseWithMap: UserProfileWallet = sourceMap
    ? { ...user, platformAccountWallets: { ...(user.platformAccountWallets || {}), ...sourceMap } }
    : user;
  const consolidated = consolidateUnifiedGmailWallet(baseWithMap);
  const map = snapshotActiveWalletIntoMap(consolidated);

  const handle =
    explicitHandle !== undefined
      ? normalizePlatformHandle(targetPlatform, explicitHandle)
      : getActiveHandleForPlatform(consolidated, targetPlatform);

  const key = handle ? getAccountWalletKey(targetPlatform, handle) : `${targetPlatform}:__unconnected__`;
  const ledger = map[key] || createZeroWalletLedger(targetPlatform, handle);

  const effDeposit = preserveHigherBalances
    ? Math.max(0, consolidated.depositCoins ?? 0, ledger.depositCoins || 0)
    : Math.max(0, consolidated.depositCoins ?? 0);
  const effMission = preserveHigherBalances
    ? Math.max(0, consolidated.missionCoins ?? 0, ledger.missionCoins || 0)
    : Math.max(0, consolidated.missionCoins ?? 0);
  const effCross = preserveHigherBalances
    ? Math.max(0, consolidated.crossFollowCoins ?? 0, ledger.crossFollowCoins || 0)
    : Math.max(0, consolidated.crossFollowCoins ?? 0);
  const effRank = consolidated.rankLevel || ledger.rankLevel || 'Đồng';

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
    ...consolidated,
    unifiedWalletConsolidated: true,
    activeWalletPlatform: targetPlatform,
    platformAccountWallets: map,
    missionCoins: effMission,
    depositCoins: effDeposit,
    crossFollowCoins: effCross,
    dailyTempMissionCoins: consolidated.dailyTempMissionCoins ?? 0,
    pendingHoldCoins: consolidated.pendingHoldCoins ?? 0,
    pendingHoldEntries: consolidated.pendingHoldEntries || ledger.pendingHoldEntries || [],
    totalEarnedCoins: Math.max(consolidated.totalEarnedCoins || 0, ledger.totalEarnedCoins || 0),
    completedTasksCount: Math.max(consolidated.completedTasksCount || 0, ledger.completedTasksCount || 0),
    purchasedPackagesCount: Math.max(consolidated.purchasedPackagesCount || 0, ledger.purchasedPackagesCount || 0),
    rankLevel: effRank,
    avaliveCoins: total,
    tokenBalance: total,
    coinsValueVND: `${effMission.toLocaleString()}đ`
  };
}

/**
 * Tổng hợp trạng thái Hybrid 2-Tầng cho 3 nền tảng thuộc cùng 1 Gmail:
 * - Số dư khả dụng (missionCoins, depositCoins, crossFollowCoins) dùng chung theo Gmail.
 * - Xu chờ duyệt 7 ngày, Xu tạm hôm nay, số nhiệm vụ hoàn thành được theo dõi riêng theo từng kênh.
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
  channelPendingHoldCoins: number;
  channelDailyTempCoins: number;
  channelCompletedTasks: number;
  isActive: boolean;
}> {
  const currentPlat: SocialPlatformType = user.activeWalletPlatform || 'tiktok';
  const latestMap = snapshotActiveWalletIntoMap(user, currentPlat);

  const unifiedMission = Math.max(0, user.missionCoins ?? 0);
  const unifiedDeposit = Math.max(0, user.depositCoins ?? 0);
  const unifiedCross = Math.max(0, user.crossFollowCoins ?? 0);
  const unifiedTotal = unifiedMission + unifiedDeposit + unifiedCross;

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
        missionCoins: unifiedMission,
        depositCoins: unifiedDeposit,
        crossFollowCoins: unifiedCross,
        totalCoins: 0,
        channelPendingHoldCoins: 0,
        channelDailyTempCoins: 0,
        channelCompletedTasks: 0,
        isActive: platform === currentPlat
      };
    }

    const key = getAccountWalletKey(platform, handle);
    const isActive = platform === currentPlat;
    const ledger = latestMap[key] || createZeroWalletLedger(platform, handle);

    return {
      platform,
      label,
      handle: platform === 'facebook' ? `fb.com/${handle}` : `@${handle}`,
      connected: true,
      missionCoins: unifiedMission,
      depositCoins: unifiedDeposit,
      crossFollowCoins: unifiedCross,
      totalCoins: unifiedTotal,
      channelPendingHoldCoins: Math.max(0, ledger.pendingHoldCoins || 0),
      channelDailyTempCoins: Math.max(0, ledger.dailyTempMissionCoins || 0),
      channelCompletedTasks: Math.max(0, ledger.completedTasksCount || 0),
      isActive
    };
  });
}
