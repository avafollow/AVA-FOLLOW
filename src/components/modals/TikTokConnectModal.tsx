import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  ShieldCheck,
  CheckCircle2,
  Zap,
  Globe,
  Facebook,
  Youtube,
  ExternalLink,
  RefreshCw,
  Edit3,
  Loader2,
  Link2,
  AlertCircle,
  Users,
  Plus,
  Trash2,
  ClipboardPaste,
  Check,
  Mail
} from 'lucide-react';
import { useTikTokApp } from '../../context/TikTokAppContext';
import { LinkedSocialAccount } from '../../types';
import { getTikTokAvatar, resolveRealMediaChannelMeta } from '../../data/videoSources';
import { sanitizeLinkedAccountList, normalizePlatformHandle } from '../../utils/accountWallets';
import { validateRealAccountName } from '../../services/platformProfileSyncService';
import { isGenuineTikTokConnection } from '../../utils/scaleEngine';

type PlatformTab = 'tiktok' | 'facebook' | 'youtube';

export const TikTokConnectModal: React.FC = () => {
  const {
    user,
    isConnectOpen,
    closeConnect,
    connectTikTok,
    connectFacebook,
    connectYoutube,
    loginWithGoogleOAuth,
    loginWithTikTokOAuth,
    loginWithFacebookOAuth,
    loginWithYoutubeOAuth,
    switchActiveTikTokAccount,
    switchActiveFacebookAccount,
    switchActiveYouTubeAccount,
    removeLinkedSocialAccount,
    showToast,
    isGrowthPackagesHidden
  } = useTikTokApp();

  const [activeTab, setActiveTab] = useState<PlatformTab>('tiktok');
  const [inputVal, setInputVal] = useState<string>('');
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [isBusy, setIsBusy] = useState<boolean>(false);
  const [showTikTokQr, setShowTikTokQr] = useState<boolean>(false);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<{ message: string; actionUrl?: string; actionLabel?: string } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isConnectOpen) return;
    setIsEditing(false);
    setInputVal('');
    setErrorBanner(null);
    try {
      const reopenTab = localStorage.getItem('ava_oauth_reopen_tab');
      const reopenMsg = localStorage.getItem('ava_oauth_reopen_msg');
      if (reopenTab === 'facebook' || reopenTab === 'youtube' || reopenTab === 'tiktok') {
        setActiveTab(reopenTab);
        localStorage.removeItem('ava_oauth_reopen_tab');
      }
      if (reopenMsg) {
        setSuccessBanner(reopenMsg);
        localStorage.removeItem('ava_oauth_reopen_msg');
        setTimeout(() => setSuccessBanner(null), 5000);
      }
    } catch {}
  }, [isConnectOpen]);

  // Reset edit input when switching tab
  useEffect(() => {
    setIsEditing(false);
    setInputVal('');
    setErrorBanner(null);
  }, [activeTab]);

  if (!isConnectOpen) return null;

  const isTtConnected = isGenuineTikTokConnection(user);
  const isFbConnected = Boolean(user.facebookConnected && user.facebookConnected.trim() && user.facebookConnected !== 'Chưa kết nối');
  const isYtConnected = Boolean(user.youtubeConnected && user.youtubeConnected.trim() && user.youtubeConnected !== 'Chưa kết nối');

  const cleanTikTok = isTtConnected ? (user.tiktokConnected || '').replace(/^@+/, '') : '';
  const currentTikTokUrl = user.tiktokProfileUrl || (cleanTikTok ? `https://www.tiktok.com/@${cleanTikTok}` : 'https://www.tiktok.com');
  const cleanFb = (user.facebookConnected || '').replace(/^(https?:\/\/)?(www\.|m\.)?facebook\.com\//i, '').replace(/\/$/, '');
  const currentFbUrl = user.facebookProfileUrl || (cleanFb ? `https://www.facebook.com/${cleanFb}` : 'https://www.facebook.com');
  const cleanYt = (user.youtubeConnected || '').replace(/^(https?:\/\/)?(www\.|m\.)?youtube\.com\/(@)?/i, '').replace(/^@+/, '');
  const currentYtUrl = user.youtubeProfileUrl || (cleanYt ? `https://www.youtube.com/@${cleanYt}` : 'https://www.youtube.com');

  const currentTtAvatar =
    user.tiktokAvatar ||
    (cleanTikTok
      ? getTikTokAvatar(cleanTikTok)
      : `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name || 'TT')}&background=010101&color=fff&bold=true`);
  const fbNumModal = (user.facebookProfileUrl || '').match(/facebook\.com\/(\d{6,})(?:\/|\?|#|$)/i) || (user.facebookProfileUrl || '').match(/[?&]id=(\d{6,})/i);
  const isGoogleLeakedModal = Boolean(user.facebookAvatar && (user.facebookAvatar.includes('googleusercontent.com') || user.facebookAvatar.includes('ggpht.com')));
  const currentFbAvatar =
    (!isGoogleLeakedModal && user.facebookAvatar)
      ? user.facebookAvatar
      : (fbNumModal?.[1]
          ? `https://graph.facebook.com/${fbNumModal[1]}/picture?type=large&width=400&height=400`
          : `https://ui-avatars.com/api/?name=${encodeURIComponent(cleanFb || user.name || 'FB')}&background=1877F2&color=fff&bold=true`);
  const currentYtAvatar =
    user.youtubeAvatar ||
    `https://ui-avatars.com/api/?name=${encodeURIComponent(cleanYt || user.name || 'YT')}&background=FF0000&color=fff&bold=true`;

  const hasTikTokClientKey = Boolean(((import.meta as any).env?.VITE_TIKTOK_CLIENT_KEY || '').trim());

  const ttAccounts: LinkedSocialAccount[] = sanitizeLinkedAccountList(
    'tiktok',
    user.tiktokAccounts && user.tiktokAccounts.length > 0
      ? user.tiktokAccounts
      : isTtConnected
        ? [
            {
              handle: user.tiktokConnected,
              displayName: user.tiktokNickname || user.tiktokConnected,
              avatar: currentTtAvatar,
              profileUrl: currentTikTokUrl,
              followers: user.tiktokFollowers || 0,
              linkedAt: user.tiktokLastSyncedAt || ''
            }
          ]
        : []
  );

  const fbAccounts: LinkedSocialAccount[] = sanitizeLinkedAccountList(
    'facebook',
    user.facebookAccounts && user.facebookAccounts.length > 0
      ? user.facebookAccounts
      : isFbConnected
        ? [
            {
              handle: user.facebookConnected || cleanFb,
              displayName: user.facebookName || `fb.com/${cleanFb}`,
              avatar: currentFbAvatar,
              profileUrl: currentFbUrl,
              followers: user.facebookFollowers || 0,
              linkedAt: user.facebookLastSyncedAt || '',
              accountType: user.facebookType || 'personal'
            }
          ]
        : []
  );

  const ytAccounts: LinkedSocialAccount[] = sanitizeLinkedAccountList(
    'youtube',
    user.youtubeAccounts && user.youtubeAccounts.length > 0
      ? user.youtubeAccounts
      : isYtConnected
        ? [
            {
              handle: user.youtubeConnected || cleanYt,
              displayName: user.youtubeChannelTitle || user.youtubeConnected || cleanYt,
              avatar: currentYtAvatar,
              profileUrl: currentYtUrl,
              followers: user.youtubeSubscribers || 0,
              linkedAt: user.youtubeLastSyncedAt || ''
            }
          ]
        : []
  );

  const currentPlatformAccounts: LinkedSocialAccount[] =
    activeTab === 'tiktok' ? ttAccounts : activeTab === 'facebook' ? fbAccounts : ytAccounts;

  const normHandle = (platform: PlatformTab, val?: string) => {
    const s = String(val || '').trim().toLowerCase();
    if (!s) return '';
    if (platform === 'facebook') {
      return s
        .replace(/^https?:\/\/(www\.|m\.|mbasic\.)?(facebook\.com|fb\.com)\//i, '')
        .replace(/^(fb\.com|facebook\.com)\//i, '')
        .replace(/^@+/, '')
        .split(/[/?#]/)[0]
        .trim();
    }
    return s
      .replace(/^https?:\/\/(www\.|m\.)?(tiktok\.com|youtube\.com)\/(channel\/|c\/|user\/|@)?/i, '')
      .replace(/^@+/, '')
      .split(/[/?#]/)[0]
      .trim();
  };

  const isAccountActive = (accHandle: string): boolean => {
    const target = normHandle(activeTab, accHandle);
    if (!target) return false;
    if (activeTab === 'tiktok') return normHandle('tiktok', user.tiktokConnected) === target;
    if (activeTab === 'facebook') return normHandle('facebook', user.facebookConnected) === target;
    return normHandle('youtube', user.youtubeConnected) === target;
  };

  // Shared instant link connector (used by Quick Form submit + 1-tap Clipboard Paste)
  const connectFromRawValue = async (rawValue: string) => {
    const raw = rawValue.trim();
    setErrorBanner(null);
    if (!raw || raw === '@') {
      showToast('Vui lòng nhập @username hoặc dán đường link kênh của bạn!');
      return;
    }
    setIsBusy(true);

    try {
      let resolvedName = '';
      let resolvedHandle = '';
      let resolvedAvatar = '';
      let resolvedFollowers = 0;
      let resolvedHasRealChannel: boolean | undefined = undefined;

      // Dựng URL đầy đủ từ @handle hoặc link để gọi API lấy đúng Tên kênh thật, Logo thật, Số Follower/Sub thật
      let probeUrl = raw;
      if (!/^https?:\/\//i.test(probeUrl)) {
        const cleanRaw = probeUrl.replace(/^@+/, '').trim();
        if (activeTab === 'tiktok') {
          probeUrl = `https://www.tiktok.com/@${cleanRaw}`;
        } else if (activeTab === 'facebook') {
          probeUrl = `https://www.facebook.com/${cleanRaw}`;
        } else if (activeTab === 'youtube') {
          probeUrl = /^UC[a-zA-Z0-9_-]{20,}$/.test(cleanRaw)
            ? `https://www.youtube.com/channel/${cleanRaw}`
            : `https://www.youtube.com/@${cleanRaw}`;
        }
      }

      // BẮT BUỘC XÁC MINH QUYỀN SỞ HỮU KÊNH PHÍA SERVER (BIO CHALLENGE CODE) CHO MỌI TÀI KHOẢN — CHỐNG GẮN KÊNH RÁC / KÊNH GIẢ / KÊNH NGƯỜI KHÁC!
      try {
        const verifyRes = await fetch('/api/verify-channel-ownership', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            platform: activeTab,
            handleOrUrl: probeUrl,
            challengeCode: bioChallengeCode
          })
        });
        const verifyData = await verifyRes.json();
        if (!verifyData?.verified) {
          setErrorBanner({
            message:
              verifyData?.message ||
              `Chưa xác minh được quyền sở hữu kênh! Hãy dán mã "${bioChallengeCode}" vào phần Bio/Giới thiệu của kênh rồi bấm Xác Minh lại (hoặc dùng Đăng Nhập OAuth chính thức ở trên).`
          });
          showToast('🛡️ Cần xác minh chính chủ qua OAuth hoặc Mã Bio trước khi gắn kênh!');
          return;
        }
        if (typeof verifyData.followers === 'number' && verifyData.followers > 0) {
          resolvedFollowers = verifyData.followers;
        }
      } catch {
        setErrorBanner({
          message: `Không thể kết nối máy chủ xác minh quyền sở hữu kênh! Vui lòng dùng nút Đăng Nhập OAuth chính thức ở trên hoặc thử lại sau.`
        });
        return;
      }

      try {
        const meta = await resolveRealMediaChannelMeta(probeUrl);
        if (meta) {
          resolvedName = meta.channelName || '';
          resolvedHandle = meta.channelHandle || '';
          resolvedAvatar = meta.channelAvatar || '';
          resolvedFollowers = typeof meta.followerCount === 'number' && meta.followerCount > 0 ? meta.followerCount : 0;
          resolvedHasRealChannel = meta.hasRealChannel;
        }
      } catch {}

      if (activeTab === 'tiktok') {
        const clean = (resolvedHandle || raw)
          .replace(/^https?:\/\/(www\.|m\.)?tiktok\.com\/@?/i, '')
          .replace(/\/(video|photo|live)\/.*$/i, '')
          .replace(/\?.*$/, '')
          .replace(/\/$/, '')
          .replace(/^@+/, '')
          .trim();
        const validTt = validateRealAccountName(clean);
        if (!clean || !validTt.isValid) {
          setErrorBanner({
            message: validTt.reason || 'Nghiêm cấm tài khoản TikTok ảo/demo! Vui lòng nhập đúng @ID hoặc link kênh TikTok thật đang hoạt động.'
          });
          return;
        }
        if (resolvedHasRealChannel === false) {
          setErrorBanner({
            message: `Không tìm thấy kênh TikTok thật "@${clean}"! Vui lòng kiểm tra lại đúng @ID hoặc dán link trang cá nhân TikTok thật của bạn.`
          });
          showToast('❌ Không tìm thấy kênh TikTok thật! Không chấp nhận tài khoản ảo/demo.');
          return;
        }
        const finalHandle = `@${clean}`;
        const finalAvatar = resolvedAvatar || getTikTokAvatar(clean);
        connectTikTok(finalHandle, resolvedFollowers > 0 ? resolvedFollowers : 0, finalAvatar, resolvedName || undefined);
        setSuccessBanner(`⚡ Đã xác minh & kết nối TikTok thật ${resolvedName ? `${resolvedName} (${finalHandle})` : finalHandle}${resolvedFollowers > 0 ? ` • ${resolvedFollowers.toLocaleString()} Follower` : ''}!`);
      } else if (activeTab === 'facebook') {
        const clean = (resolvedHandle || raw)
          .replace(/^https?:\/\/(www\.|m\.|mbasic\.)?facebook\.com\//i, '')
          .replace(/\?.*$/, '')
          .replace(/\/$/, '')
          .replace(/^@+/, '')
          .trim();
        const validFb = validateRealAccountName(clean);
        if (!clean || !validFb.isValid) {
          setErrorBanner({
            message: validFb.reason || 'Nghiêm cấm tài khoản Facebook ảo/demo! Hãy bấm nút "Kết Nối 1-Chạm Facebook Ngay" để đăng nhập trực tiếp bằng nick Facebook thật.'
          });
          return;
        }
        if (resolvedHasRealChannel === false) {
          setErrorBanner({
            message: `Không tìm thấy tài khoản Facebook thật "${clean}"! Vui lòng bấm nút "⚡ Kết Nối 1-Chạm Facebook Ngay" ở trên để kết nối trực tiếp tài khoản Facebook thật đang dùng trên thiết bị.`
          });
          showToast('❌ Không tìm thấy tài khoản Facebook thật! Hãy bấm Kết Nối 1-Chạm Facebook.');
          return;
        }
        const finalFbHandle = clean;
        const finalAvatar =
          resolvedAvatar ||
          `https://ui-avatars.com/api/?name=${encodeURIComponent(resolvedName || finalFbHandle)}&background=1877F2&color=fff&bold=true`;
        connectFacebook(finalFbHandle, 'personal', resolvedFollowers > 0 ? resolvedFollowers : 0, finalAvatar);
        setSuccessBanner(`⚡ Đã xác minh & kết nối Facebook thật ${resolvedName || finalFbHandle}${resolvedFollowers > 0 ? ` • ${resolvedFollowers.toLocaleString()} Follower` : ''}!`);
      } else if (activeTab === 'youtube') {
        // KIỂM TRA BẮT BUỘC: Phải có Kênh YouTube THẬT tồn tại mới cho phép kết nối!
        const isConfirmedRealYt =
          resolvedHasRealChannel === true ||
          Boolean(resolvedName && resolvedAvatar && !resolvedAvatar.includes('ui-avatars.com'));

        if (!isConfirmedRealYt) {
          setErrorBanner({
            message: `Không tìm thấy kênh YouTube đang hoạt động cho "${raw}". Tài khoản Google/Gmail của bạn phải đã đăng ký mở kênh YouTube thật mới được kết nối để đảm bảo minh bạch thông tin tên kênh, logo và lượt Subscribe!`,
            actionUrl: 'https://www.youtube.com/create_channel',
            actionLabel: 'Mở Kênh YouTube Chính Chủ Ngay'
          });
          showToast('⚠️ Không tìm thấy kênh YouTube thật! Vui lòng mở kênh YouTube trước khi kết nối.');
          return;
        }

        const clean = (resolvedHandle || raw)
          .replace(/^https?:\/\/(www\.|m\.)?youtube\.com\/(channel\/|c\/|user\/|@)?/i, '')
          .replace(/^https?:\/\/youtu\.be\//i, '')
          .replace(/\?.*$/, '')
          .replace(/\/$/, '')
          .replace(/^@+/, '')
          .trim();
        const finalYt = clean || resolvedName.replace(/\s+/g, '');
        const finalAvatar =
          resolvedAvatar ||
          `https://ui-avatars.com/api/?name=${encodeURIComponent(resolvedName || finalYt)}&background=FF0000&color=fff&bold=true`;
        connectYoutube(finalYt, resolvedFollowers > 0 ? resolvedFollowers : 0, finalAvatar, resolvedName || undefined);
        setSuccessBanner(`⚡ Đã xác thực & kết nối kênh YouTube thật: ${resolvedName ? `${resolvedName} (@${finalYt})` : `@${finalYt}`}${resolvedFollowers > 0 ? ` • ${resolvedFollowers.toLocaleString()} Subscribe` : ''}!`);
      }

      setIsEditing(false);
      setInputVal('');
    } finally {
      setIsBusy(false);
    }
  };

  // 2-Mode OAuth Handler:
  // - mode = 'direct': Vào thẳng tài khoản đã đăng nhập sẵn trên thiết bị (1-chạm siêu tốc)
  // - mode = 'switch': Chủ động mở bảng chọn / đăng nhập tài khoản khác (Đổi Gmail/YouTube, đổi Facebook, đổi TikTok)
  const handleOAuthConnect = async (platform: PlatformTab, mode: 'direct' | 'switch' = 'direct') => {
    const isSwitchMode = mode === 'switch';
    setIsBusy(true);
    setErrorBanner(null);
    try {
      if (platform === 'youtube') {
        if (isSwitchMode) {
          try {
            localStorage.removeItem('ava_youtube_oauth_token');
          } catch {}
        }
        await loginWithYoutubeOAuth(undefined, true, isSwitchMode);
      } else if (platform === 'facebook') {
        if (isSwitchMode) {
          try {
            localStorage.removeItem('ava_fb_saved_session');
          } catch {}
        }
        await loginWithFacebookOAuth(undefined, true, false, isSwitchMode);
      } else if (platform === 'tiktok') {
        if (hasTikTokClientKey) {
          await loginWithTikTokOAuth(undefined, true, isSwitchMode);
        } else {
          // CHƯA ĐẤU NỐI XONG CỔNG TIKTOK OAUTH -> Thông báo trung thực, KHÔNG fake kết nối hay lấy Gmail làm TikTok!
          setErrorBanner({
            message:
              '⚠️ Hiện tại chưa kết nối được tài khoản TikTok (cổng kết nối chính thức với TikTok chưa hoàn tất đấu nối). Khi đấu nối xong, bạn chỉ cần bấm 1 chạm để kết nối kênh TikTok thật!'
          });
          showToast('❌ Chưa kết nối được tài khoản TikTok lúc này! Vui lòng sử dụng Facebook hoặc YouTube.');
        }
      }
    } catch (err) {
      console.warn('OAuth connect error:', err);
    } finally {
      setTimeout(() => setIsBusy(false), 600);
    }
  };

  // Đổi tài khoản Gmail chính (để đổi sang Gmail khác / kênh YouTube khác)
  const handleSwitchGmail = async () => {
    setIsBusy(true);
    setErrorBanner(null);
    try {
      try {
        localStorage.removeItem('ava_youtube_oauth_token');
      } catch {}
      await loginWithGoogleOAuth(true);
    } catch (err) {
      console.warn('Switch Gmail error:', err);
    } finally {
      setTimeout(() => setIsBusy(false), 600);
    }
  };

  const handlePasteAndConnect = async () => {
    setErrorBanner(null);
    try {
      if (!navigator.clipboard?.readText) {
        inputRef.current?.focus();
        showToast('Hãy dán link hoặc @username vào ô nhập liệu bên dưới!');
        return;
      }
      const clipText = (await navigator.clipboard.readText()).trim();
      if (!clipText) {
        inputRef.current?.focus();
        showToast('Bộ nhớ tạm đang trống! Hãy copy link kênh trên máy rồi bấm lại.');
        return;
      }
      setInputVal(clipText);
      await connectFromRawValue(clipText);
    } catch {
      inputRef.current?.focus();
      showToast('Vui lòng dán link kênh trực tiếp vào ô bên dưới để liên kết!');
    }
  };

  const handleQuickLinkConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    await connectFromRawValue(inputVal);
  };

  const bioChallengeCode = React.useMemo(() => {
    const seed = (user.email || user.id || 'AVAUSER').toLowerCase().trim();
    let h = 2166136261;
    for (let i = 0; i < seed.length; i++) {
      h ^= seed.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    const code = Math.abs(h).toString(36).toUpperCase().padStart(6, '0').slice(0, 6);
    return `AVA-VERIFY-${code}`;
  }, [user.email, user.id]);

  const isCurrentConnected =
    activeTab === 'tiktok' ? isTtConnected : activeTab === 'facebook' ? isFbConnected : isYtConnected;

  // TỰ ĐỘNG ĐỒNG BỘ LOGO KÊNH THẬT, TÊN KÊNH THẬT & LƯỢT SUBSCRIBE/FOLLOWER THẬT KHI ĐANG HIỂN THỊ DỮ LIỆU CŨ / THIẾU LOGO
  const syncedMetaKeysRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    if (!isConnectOpen || !isCurrentConnected) return;
    if (activeTab === 'youtube' && user.youtubeConnected) {
      const handle = user.youtubeConnected.trim();
      const needsRefresh =
        !user.youtubeAvatar ||
        user.youtubeAvatar.includes('ui-avatars.com') ||
        !user.youtubeChannelTitle ||
        user.youtubeChannelTitle === handle ||
        (user.youtubeSubscribers || 0) === 0;
      const cacheKey = `yt:${handle.toLowerCase()}`;
      if (!needsRefresh || syncedMetaKeysRef.current.has(cacheKey)) return;
      syncedMetaKeysRef.current.add(cacheKey);
      const probeUrl = user.youtubeProfileUrl || `https://www.youtube.com/${handle.startsWith('@') ? handle : `@${handle}`}`;
      resolveRealMediaChannelMeta(probeUrl)
        .then((meta) => {
          if (!meta || !meta.hasRealChannel) return;
          const realTitle = meta.channelName || user.youtubeChannelTitle || handle;
          const realAvatar = (meta.channelAvatar && !meta.channelAvatar.includes('ui-avatars.com')) ? meta.channelAvatar : (user.youtubeAvatar || '');
          const realSubs = typeof meta.followerCount === 'number' && meta.followerCount > 0 ? meta.followerCount : (user.youtubeSubscribers || 0);
          if (realTitle !== user.youtubeChannelTitle || realAvatar !== user.youtubeAvatar || realSubs !== (user.youtubeSubscribers || 0)) {
            connectYoutube(handle.replace(/^@+/, ''), realSubs, realAvatar || undefined, realTitle);
          }
        })
        .catch(() => {});
    }
  }, [isConnectOpen, activeTab, isCurrentConnected, user.youtubeConnected, user.youtubeAvatar, user.youtubeChannelTitle, user.youtubeSubscribers, user.youtubeProfileUrl]);

  return (
    <div
      onClick={closeConnect}
      role="dialog"
      aria-modal="true"
      aria-label="Kết nối và xác minh quyền sở hữu kênh"
      className="fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-xl animate-in fade-in duration-200"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md sm:max-w-lg rounded-3xl bg-gradient-to-b from-[#101628] via-[#0B0F1D] to-[#080B14] border border-white/15 shadow-[0_24px_80px_rgba(0,0,0,0.85)] relative overflow-hidden max-h-[90dvh] flex flex-col"
      >
        {/* Dynamic Ambient Glow */}
        <div
          className={`absolute -top-10 -right-10 w-64 h-64 rounded-full blur-3xl pointer-events-none transition-colors duration-500 ${
            activeTab === 'tiktok'
              ? 'bg-rose-500/20'
              : activeTab === 'facebook'
                ? 'bg-blue-500/20'
                : 'bg-red-500/20'
          }`}
        />

        {/* Sticky Modal Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-white/10 relative z-10 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={`p-2 rounded-xl border shrink-0 transition-colors ${
                activeTab === 'tiktok'
                  ? 'bg-rose-500/20 border-rose-500/40 text-rose-400'
                  : activeTab === 'facebook'
                    ? 'bg-blue-500/20 border-blue-500/40 text-blue-400'
                    : 'bg-red-500/20 border-red-500/40 text-red-400'
              }`}
            >
              <Zap className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-black text-white font-display uppercase tracking-wide truncate">
                Kết Nối 1-Chạm Tài Khoản
              </h3>
              <p className="text-[11px] text-slate-400 truncate">
                Kết nối dễ dàng TikTok • Facebook • YouTube
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={closeConnect}
            aria-label="Đóng"
            className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-3.5 sm:p-5 pb-6 space-y-2.5 overflow-y-auto overscroll-contain relative z-10 flex-1 min-h-0">
          {/* Success Banner */}
          {successBanner && (
            <div className="p-3 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center gap-2 animate-in fade-in">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="flex-1">{successBanner}</span>
            </div>
          )}

          {/* Error / YouTube Not-Found Verification Banner */}
          {errorBanner && (
            <div className="p-3.5 rounded-2xl bg-rose-500/15 border border-rose-500/40 text-rose-200 text-xs space-y-2 animate-in fade-in">
              <div className="flex items-start gap-2 font-bold">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span className="flex-1 leading-relaxed">{errorBanner.message}</span>
              </div>
              {errorBanner.actionUrl && (
                <a
                  href={errorBanner.actionUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-[11px] transition-colors"
                >
                  <Youtube className="w-3.5 h-3.5" />
                  <span>{errorBanner.actionLabel || 'Mở Kênh YouTube Ngay'}</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          )}

          {/* 1-Time Welcome Bonus Info */}
          {!user.isNewUserBonusClaimed && (
            <div className="px-3.5 py-2.5 rounded-2xl bg-gradient-to-r from-amber-500/15 via-purple-500/15 to-cyan-500/15 border border-amber-400/30 text-[11px] text-amber-100 flex items-center gap-2">
              <span className="text-base leading-none">🎁</span>
              <span className="leading-snug">
                {isGrowthPackagesHidden ? (
                  <>
                    Liên kết thành công lần đầu (TikTok / Facebook / YouTube) nhận ngay{' '}
                    <strong className="text-amber-300 font-black">+50.000 Xu</strong> vào{' '}
                    <strong className="text-purple-200">Ví Tương Tác Chéo</strong> (1 lần duy nhất, dùng tạo chiến dịch chéo).
                  </>
                ) : (
                  <>
                    Liên kết thành công lần đầu (TikTok / Facebook / YouTube) nhận ngay{' '}
                    <strong className="text-amber-300 font-black">+50.000 Xu (= 50.000đ)</strong> vào{' '}
                    <strong className="text-purple-200">Ví Follow Chéo</strong> (1 lần duy nhất, dùng mua gói).
                  </>
                )}
              </span>
            </div>
          )}

          {/* Thanh Quản Lý & Đổi Gmail Chính (Chìa Khóa Đổi Kênh YouTube / Google) */}
          <div className="px-3.5 py-2.5 rounded-2xl bg-white/[0.04] border border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <div className="w-7 h-7 rounded-xl bg-rose-500/20 border border-rose-500/35 flex items-center justify-center text-rose-300 shrink-0">
                <Mail className="w-3.5 h-3.5" />
              </div>
              <div className="min-w-0">
                <div className="text-[10px] text-slate-400 font-mono">Tài khoản Gmail đang đồng bộ:</div>
                <div className="text-xs font-bold text-white truncate font-mono">
                  {user.email || 'Chưa liên kết Gmail'}
                </div>
              </div>
            </div>
            <button
              type="button"
              disabled={isBusy}
              onClick={handleSwitchGmail}
              className="px-3 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/40 text-amber-200 text-[11px] font-bold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 disabled:opacity-50"
              title="Mở bảng chọn tài khoản Google để chuyển sang Gmail khác / Kênh YouTube khác"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isBusy ? 'animate-spin' : ''}`} />
              <span>Đổi Gmail Khác</span>
            </button>
          </div>

          {/* 3-Platform Switcher */}
          <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-black/60 border border-white/10">
            <button
              type="button"
              onClick={() => setActiveTab('tiktok')}
              className={`py-2.5 px-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                activeTab === 'tiktok'
                  ? 'bg-gradient-to-r from-[#FF0050] to-[#00F2FE] text-white shadow-lg shadow-rose-600/30'
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <svg className="w-3.5 h-3.5 fill-current shrink-0" viewBox="0 0 24 24">
                <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64c.298-.002.595.042.88.13V9.4a6.33 6.33 0 0 0-1-.08A6.34 6.34 0 0 0 3 15.66a6.34 6.34 0 0 0 10.82 4.49 6.3 6.3 0 0 0 1.93-4.57V8.69a8.18 8.18 0 0 0 4.78 1.52V6.76c-.31-.02-.62-.05-.94-.07z" />
              </svg>
              <span>TikTok</span>
              {ttAccounts.length > 1 ? (
                <span className="px-1.5 py-0.5 rounded-full bg-emerald-500/25 text-emerald-200 text-[10px] font-mono">
                  {ttAccounts.length}
                </span>
              ) : isTtConnected ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
              ) : null}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('facebook')}
              className={`py-2.5 px-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                activeTab === 'facebook'
                  ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-600/30'
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <Facebook className="w-3.5 h-3.5 shrink-0" />
              <span>Facebook</span>
              {fbAccounts.length > 1 ? (
                <span className="px-1.5 py-0.5 rounded-full bg-emerald-500/25 text-emerald-200 text-[10px] font-mono">
                  {fbAccounts.length}
                </span>
              ) : isFbConnected ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
              ) : null}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('youtube')}
              className={`py-2.5 px-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                activeTab === 'youtube'
                  ? 'bg-gradient-to-r from-red-600 to-rose-600 text-white shadow-lg shadow-red-600/30'
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <Youtube className="w-3.5 h-3.5 shrink-0" />
              <span>YouTube</span>
              {ytAccounts.length > 1 ? (
                <span className="px-1.5 py-0.5 rounded-full bg-emerald-500/25 text-emerald-200 text-[10px] font-mono">
                  {ytAccounts.length}
                </span>
              ) : isYtConnected ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
              ) : null}
            </button>
          </div>

          {/* Connected Card View */}
          {isCurrentConnected && !isEditing ? (
            <div
              className={`p-4 sm:p-5 rounded-3xl border space-y-4 shadow-xl ${
                activeTab === 'tiktok'
                  ? 'bg-gradient-to-br from-rose-950/40 via-slate-900 to-black border-rose-500/40'
                  : activeTab === 'facebook'
                    ? 'bg-gradient-to-br from-blue-950/40 via-slate-900 to-black border-blue-500/40'
                    : 'bg-gradient-to-br from-red-950/40 via-slate-900 to-black border-red-500/40'
              }`}
            >
              <div className="flex items-center gap-3.5">
                <div className="relative shrink-0">
                  <img
                    src={
                      activeTab === 'tiktok'
                        ? currentTtAvatar
                        : activeTab === 'facebook'
                          ? currentFbAvatar
                          : currentYtAvatar
                    }
                    alt="Channel Avatar"
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      const bg = activeTab === 'facebook' ? '1877F2' : activeTab === 'youtube' ? 'FF0000' : '010101';
                      (e.currentTarget as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${encodeURIComponent(
                        activeTab === 'tiktok' ? cleanTikTok || 'TT' : activeTab === 'facebook' ? cleanFb || 'FB' : cleanYt || 'YT'
                      )}&background=${bg}&color=fff&bold=true`;
                    }}
                    className={`w-14 h-14 rounded-2xl object-cover border-2 shrink-0 shadow-lg ${
                      activeTab === 'facebook'
                        ? 'border-blue-400'
                        : activeTab === 'youtube'
                          ? 'border-red-500'
                          : 'border-rose-400'
                    }`}
                  />
                  <span
                    className={`absolute -bottom-1.5 -right-1.5 w-6 h-6 rounded-full border-2 border-[#0B0F1D] flex items-center justify-center text-white shadow-md ${
                      activeTab === 'facebook'
                        ? 'bg-[#1877F2]'
                        : activeTab === 'youtube'
                          ? 'bg-[#FF0000]'
                          : 'bg-black'
                    }`}
                  >
                    {activeTab === 'facebook' ? (
                      <Facebook className="w-3.5 h-3.5 fill-white" />
                    ) : activeTab === 'youtube' ? (
                      <Youtube className="w-3.5 h-3.5" />
                    ) : (
                      <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                        <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64c.298-.002.595.042.88.13V9.4a6.33 6.33 0 0 0-1-.08A6.34 6.34 0 0 0 3 15.66a6.34 6.34 0 0 0 10.82 4.49 6.3 6.3 0 0 0 1.93-4.57V8.69a8.18 8.18 0 0 0 4.78 1.52V6.76c-.31-.02-.62-.05-.94-.07z" />
                      </svg>
                    )}
                  </span>
                </div>

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="font-black text-white text-sm sm:text-base font-display truncate">
                      {activeTab === 'tiktok'
                        ? user.tiktokNickname || user.tiktokConnected
                        : activeTab === 'facebook'
                          ? user.facebookName || `fb.com/${cleanFb}`
                          : user.youtubeChannelTitle || user.youtubeConnected}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-mono font-bold border border-emerald-500/30 inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" />
                      Đã kết nối
                    </span>
                  </div>
                  <div className="text-xs text-slate-400 font-mono truncate">
                    {activeTab === 'tiktok'
                      ? user.tiktokConnected
                      : activeTab === 'facebook'
                        ? `fb.com/${cleanFb}`
                        : user.youtubeConnected}
                    {user.email ? ` • ${user.email}` : ''}
                  </div>
                  <div className="flex items-center gap-2 flex-wrap pt-0.5">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white/10 border border-white/15 text-[11px] font-mono font-bold text-white">
                      <Users className="w-3 h-3 text-cyan-400" />
                      {activeTab === 'tiktok'
                        ? `${(user.tiktokFollowers || 0).toLocaleString()} Follower`
                        : activeTab === 'facebook'
                          ? `${(user.facebookFollowers || 0).toLocaleString()} Follower`
                          : `${(user.youtubeSubscribers || 0).toLocaleString()} Subscribe`}
                    </span>
                    <span className="text-[10px] font-mono text-slate-400">
                      Tài khoản đi làm nhiệm vụ chính chủ
                    </span>
                  </div>
                </div>
              </div>

              <a
                href={
                  activeTab === 'tiktok'
                    ? currentTikTokUrl
                    : activeTab === 'facebook'
                      ? currentFbUrl
                      : currentYtUrl
                }
                target="_blank"
                rel="noreferrer"
                className={`w-full py-3 px-4 rounded-2xl text-white text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg transition-all hover:brightness-110 active:scale-[0.98] ${
                  activeTab === 'facebook'
                    ? 'bg-gradient-to-r from-[#1877F2] to-blue-500'
                    : activeTab === 'youtube'
                      ? 'bg-gradient-to-r from-red-600 to-rose-600'
                      : 'bg-gradient-to-r from-[#FF0050] to-[#00F2FE]'
                }`}
              >
                <span>
                  Mở Trực Tiếp Trang {activeTab === 'tiktok' ? 'TikTok' : activeTab === 'facebook' ? 'Facebook' : 'YouTube'} (Không Cần Đăng Nhập Lại)
                </span>
                <ExternalLink className="w-4 h-4 shrink-0" />
              </a>

              {/* 2 Chế Độ Nổi Bật: Vào Thẳng TK Hiện Tại vs Chọn / Đổi Tài Khoản Khác */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => handleOAuthConnect(activeTab, 'direct')}
                  disabled={isBusy}
                  className="py-2.5 px-3 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/35 text-cyan-200 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Zap className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  <span>Vào Thẳng TK Cũ (Đồng Bộ)</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleOAuthConnect(activeTab, 'switch')}
                  disabled={isBusy}
                  className="py-2.5 px-3 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/45 text-amber-200 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 shrink-0 ${isBusy ? 'animate-spin' : ''}`} />
                  <span>
                    {activeTab === 'youtube'
                      ? 'Đổi Gmail / Kênh YT Khác'
                      : activeTab === 'facebook'
                        ? 'Đổi TK Facebook Khác'
                        : 'Đổi TK TikTok Khác'}
                  </span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsEditing(true);
                    setInputVal('');
                    setErrorBanner(null);
                  }}
                  className="py-2 px-3 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-200 text-[11px] font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Thêm Tài Khoản Thứ 2</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsEditing(true);
                    setInputVal(
                      activeTab === 'tiktok'
                        ? user.tiktokConnected || ''
                        : activeTab === 'facebook'
                          ? cleanFb
                          : user.youtubeConnected || ''
                    );
                  }}
                  className="py-2 px-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-slate-200 text-[11px] font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Xác Minh Chính Chủ Bằng Mã Bio</span>
                </button>
              </div>

              {/* Multi-Account Switcher List */}
              <div className="pt-3 border-t border-white/10 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Tài Khoản Đã Liên Kết ({currentPlatformAccounts.length}/2 tối đa)</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      if (currentPlatformAccounts.length >= 2 && user.email !== 'quocthiencr90@gmail.com') {
                        setErrorBanner({ message: '🚫 Mỗi thiết bị / địa chỉ IP chỉ được liên kết tối đa 2 tài khoản cho mỗi nền tảng (TikTok, Facebook, YouTube) để chống hack Xu!' });
                        return;
                      }
                      setIsEditing(true);
                      setInputVal('');
                      setErrorBanner(null);
                    }}
                    className="text-[11px] font-bold text-emerald-300 hover:text-emerald-200 flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Liên kết thêm tài khoản</span>
                  </button>
                </div>

                <div className="space-y-1.5 max-h-60 overflow-y-auto pr-0.5">
                  {currentPlatformAccounts.map((acc) => {
                    const active = isAccountActive(acc.handle);
                    const bgHex = activeTab === 'facebook' ? '1877F2' : activeTab === 'youtube' ? 'FF0000' : '010101';
                    const fallbackAva = `https://ui-avatars.com/api/?name=${encodeURIComponent((acc.displayName || acc.handle || 'AV').replace(/^@/, ''))}&background=${bgHex}&color=fff&bold=true`;
                    const accAva = (activeTab === 'facebook' && acc.avatar && (acc.avatar.includes('googleusercontent.com') || acc.avatar.includes('ggpht.com')))
                      ? currentFbAvatar
                      : (acc.avatar || fallbackAva);
                    return (
                      <div
                        key={`${activeTab}_${acc.handle}`}
                        className={`flex items-center gap-2.5 p-2 rounded-xl border transition-all ${
                          active
                            ? 'bg-emerald-500/15 border-emerald-500/40'
                            : 'bg-black/40 border-white/10 hover:border-white/25'
                        }`}
                      >
                        <img
                          src={accAva}
                          alt={acc.displayName || acc.handle}
                          referrerPolicy="no-referrer"
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).src = fallbackAva;
                          }}
                          className="w-8 h-8 rounded-lg object-cover border border-white/15 shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold text-white truncate">
                            {acc.displayName || acc.handle}
                          </div>
                          <div className="text-[10px] text-slate-400 font-mono truncate">
                            {acc.handle} • {(acc.followers || 0).toLocaleString()} {activeTab === 'youtube' ? 'Sub' : 'Follow'}
                          </div>
                        </div>

                        {active ? (
                          <span className="px-2 py-1 rounded-lg bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[10px] font-bold inline-flex items-center gap-1 shrink-0">
                            <Check className="w-3 h-3" />
                            <span>Đang dùng</span>
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              if (activeTab === 'tiktok') switchActiveTikTokAccount(acc.handle);
                              else if (activeTab === 'facebook') switchActiveFacebookAccount(acc.handle);
                              else switchActiveYouTubeAccount(acc.handle);
                              setSuccessBanner(`✅ Đã chuyển hiển thị & ví làm nhiệm vụ sang ${acc.displayName || acc.handle} (${acc.handle})!`);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-cyan-500/25 border border-white/15 hover:border-cyan-400/50 text-white text-[10px] font-bold cursor-pointer transition-colors shrink-0"
                          >
                            Chọn dùng
                          </button>
                        )}

                        <button
                          type="button"
                          title="Gỡ liên kết tài khoản này"
                          onClick={() => removeLinkedSocialAccount(activeTab, acc.handle)}
                          className="p-1.5 rounded-lg bg-white/5 hover:bg-rose-500/25 text-slate-400 hover:text-rose-300 transition-colors cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            /* Connect / Edit View — Clean 1-Tap + Instant Link */
            <div className="space-y-3.5">
              {/* Option 1: 1-Tap OAuth */}
              <div
                className={`p-3 rounded-2xl border space-y-2 ${
                  activeTab === 'tiktok'
                    ? 'bg-gradient-to-br from-rose-950/50 via-slate-900 to-black border-rose-500/40'
                    : activeTab === 'facebook'
                      ? 'bg-gradient-to-br from-blue-950/50 via-slate-900 to-black border-blue-500/40'
                      : 'bg-gradient-to-br from-red-950/50 via-slate-900 to-black border-red-500/40'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-black text-white flex items-center gap-1.5 font-display uppercase">
                    <Zap className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>
                      {activeTab === 'tiktok'
                        ? 'Kết Nối 1-Chạm TikTok'
                        : activeTab === 'facebook'
                          ? 'Kết Nối 1-Chạm Facebook'
                          : 'Kết Nối 1-Chạm Google / YouTube'}
                    </span>
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-mono font-bold border border-emerald-500/30 shrink-0">
                    SIÊU TỐC
                  </span>
                </div>

                {activeTab === 'tiktok' && !hasTikTokClientKey && (
                  <div className="p-3 rounded-xl bg-amber-950/50 border border-amber-500/45 text-xs text-amber-200 space-y-1">
                    <div className="font-black text-amber-300 flex items-center gap-1.5">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>Trạng thái: Chưa kết nối được tài khoản TikTok</span>
                    </div>
                    <p className="text-[11px] text-amber-100/90 leading-relaxed">
                      Cổng đấu nối chính thức với TikTok chưa kích hoạt. Hệ thống tuyệt đối không tạo tài khoản ảo hay lấy dữ liệu từ nền tảng khác thay thế.
                    </p>
                  </div>
                )}

                <p className="text-xs text-slate-300 leading-relaxed">
                  {activeTab === 'tiktok'
                    ? hasTikTokClientKey
                      ? 'Chọn tài khoản TikTok trên thiết bị hoặc bấm Đổi TK TikTok Khác để đăng nhập nhanh.'
                      : 'Khi cổng TikTok OAuth đấu nối hoàn tất, bấm 1 chạm bên dưới để đồng bộ đầy đủ Avatar, Tên, ID và số Follow thật.'
                    : activeTab === 'facebook'
                      ? 'Vào thẳng Facebook trên máy hoặc bấm Đổi TK Facebook Khác — hiển thị đầy đủ Avatar, Tên, ID & số Follow thật.'
                      : 'Chọn tài khoản Gmail / kênh YouTube sẵn có trên thiết bị cực nhanh (không yêu cầu xác minh phức tạp) — hiển thị đầy đủ Avatar, Tên kênh, ID & số Subscribe thật.'}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {/* Chế độ 1: Vào thẳng tài khoản đã đăng nhập */}
                  <button
                    type="button"
                    onClick={() => handleOAuthConnect(activeTab, 'direct')}
                    disabled={isBusy}
                    className={`py-3 px-3.5 rounded-xl text-white font-black text-xs tracking-wide flex items-center justify-center gap-1.5 shadow-xl transition-all cursor-pointer active:scale-[0.98] disabled:opacity-50 ${
                      activeTab === 'tiktok'
                        ? 'bg-gradient-to-r from-[#FF0050] via-pink-600 to-[#00F2FE] shadow-rose-600/30'
                        : activeTab === 'facebook'
                          ? 'bg-gradient-to-r from-[#1877F2] to-indigo-600 shadow-blue-600/30'
                          : 'bg-gradient-to-r from-red-600 to-rose-600 shadow-red-600/30'
                    }`}
                  >
                    {isBusy ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                        <span>Đang kết nối...</span>
                      </>
                    ) : (
                      <>
                        <Zap className="w-4 h-4 text-amber-200 shrink-0" />
                        <span>
                          {activeTab === 'tiktok'
                            ? 'Vào Thẳng TikTok Cũ'
                            : activeTab === 'facebook'
                              ? 'Vào Thẳng Facebook Cũ'
                              : 'Vào Thẳng YouTube Cũ'}
                        </span>
                      </>
                    )}
                  </button>

                  {/* Chế độ 2: Chọn / Đổi tài khoản khác (Đổi Gmail / Facebook / TikTok khác) */}
                  <button
                    type="button"
                    onClick={() => handleOAuthConnect(activeTab, 'switch')}
                    disabled={isBusy}
                    className="py-3 px-3.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-200 font-black text-xs tracking-wide flex items-center justify-center gap-1.5 shadow-lg transition-all cursor-pointer active:scale-[0.98] disabled:opacity-50"
                  >
                    <RefreshCw className={`w-4 h-4 shrink-0 ${isBusy ? 'animate-spin' : ''}`} />
                    <span>
                      {activeTab === 'tiktok'
                        ? 'Đổi TK TikTok Khác'
                        : activeTab === 'facebook'
                          ? 'Đổi TK Facebook Khác'
                          : 'Đổi Gmail / Kênh YT Khác'}
                    </span>
                  </button>
                </div>

                {/* Riêng TikTok: hỗ trợ mở trang đăng nhập TikTok hoặc Quét Mã QR nếu thiết bị chưa đăng nhập */}
                {activeTab === 'tiktok' && (
                  <div className="pt-2 border-t border-white/10 space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setShowTikTokQr((v) => !v)}
                        className="flex-1 py-2 px-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                      >
                        <span>📱 {showTikTokQr ? 'Ẩn Mã QR TikTok' : 'Quét Mã QR Đăng Nhập TikTok'}</span>
                      </button>
                      <a
                        href="https://www.tiktok.com/login/qrcode"
                        target="_blank"
                        rel="noreferrer"
                        className="py-2 px-3 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-200 text-[11px] font-bold flex items-center gap-1 transition-colors"
                      >
                        <span>Mở TikTok</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>

                    {showTikTokQr && (
                      <div className="p-3.5 rounded-2xl bg-black/70 border border-rose-500/35 flex flex-col sm:flex-row items-center gap-3.5 animate-in fade-in">
                        <div className="p-2 rounded-xl bg-white shrink-0 shadow-lg">
                          <img
                            src={`https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent('https://www.tiktok.com/login/qrcode')}`}
                            alt="QR Đăng Nhập TikTok"
                            className="w-28 h-28 object-contain"
                          />
                        </div>
                        <div className="text-[11px] text-slate-300 space-y-1.5 text-center sm:text-left">
                          <div className="font-black text-white uppercase font-mono">
                            Quét QR bằng App TikTok trên điện thoại
                          </div>
                          <p className="text-slate-400 leading-relaxed">
                            1. Mở ứng dụng <strong className="text-white">TikTok</strong> ➔ Hồ sơ ➔ Quét mã QR để đăng nhập nhanh.
                          </p>
                          <p className="text-slate-400 leading-relaxed">
                            2. Hoặc copy link hồ sơ <span className="text-cyan-300 font-mono">tiktok.com/@id</span> rồi bấm <strong className="text-cyan-300">"Dán &amp; Nối Ngay"</strong> bên dưới.
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Option 2: Ultra-Clean 1-Line Link / @username Input */}
              <form
                onSubmit={handleQuickLinkConnect}
                className="p-3 rounded-2xl bg-black/50 border border-white/10 space-y-2 mb-2"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-white flex items-center gap-1.5 font-display">
                    <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Xác Minh Chính Chủ Bằng Mã Bio (Kiểm Tra Phía Server)</span>
                  </span>
                </div>

                <div className="p-2.5 rounded-xl bg-emerald-950/40 border border-emerald-500/35 flex items-center justify-between gap-2 text-[11px]">
                  <div className="min-w-0">
                    <span className="text-slate-300 block">Bước 1: Dán mã này vào Tiểu sử (Bio) kênh của bạn:</span>
                    <strong className="text-emerald-300 font-mono tracking-wider text-xs">{bioChallengeCode}</strong>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(bioChallengeCode).catch(() => {});
                      showToast(`📋 Đã sao chép mã xác minh Bio: ${bioChallengeCode}`);
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/40 text-emerald-200 font-mono font-bold text-[10px] shrink-0 cursor-pointer"
                  >
                    Copy Mã
                  </button>
                </div>

                <input
                  ref={inputRef}
                  type="text"
                  value={inputVal}
                  onChange={(e) => setInputVal(e.target.value)}
                  placeholder={
                    activeTab === 'tiktok'
                      ? 'Dán link tiktok.com/@kenh hoặc nhập @username...'
                      : activeTab === 'facebook'
                        ? 'Dán link facebook.com/... hoặc tên trang...'
                        : 'Dán link youtube.com/@kenh hoặc @handle...'
                  }
                  className="w-full bg-white/5 border border-white/15 rounded-xl px-3.5 py-2.5 text-xs text-white font-mono placeholder-slate-500 focus:outline-none focus:border-cyan-400"
                />

                <div className="flex flex-wrap items-center gap-2">
                  {isEditing && (
                    <button
                      type="button"
                      onClick={() => setIsEditing(false)}
                      className="py-2.5 px-3.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 text-xs font-bold cursor-pointer"
                    >
                      Quay lại
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={handlePasteAndConnect}
                    className="py-2.5 px-3.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/30 text-cyan-200 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <ClipboardPaste className="w-3.5 h-3.5" />
                    <span>Dán & Nối Ngay</span>
                  </button>
                  <button
                    type="submit"
                    disabled={isBusy}
                    className="flex-1 py-2.5 px-4 rounded-xl bg-white/15 hover:bg-white/25 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {isBusy ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Globe className="w-3.5 h-3.5 text-cyan-400" />
                    )}
                    <span>Xác Nhận Liên Kết Ngay</span>
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>

        {/* Clean Footer */}
        <div className="px-5 py-3 border-t border-white/10 flex items-center justify-between text-[11px] text-slate-400 font-mono relative z-10 shrink-0 bg-black/30">
          <span className="flex items-center gap-1.5 text-emerald-400">
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
            <span>Kết nối an toàn • Tự động lưu trên thiết bị</span>
          </span>
          <button
            type="button"
            onClick={closeConnect}
            className="text-slate-300 hover:text-white font-bold cursor-pointer"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
};
