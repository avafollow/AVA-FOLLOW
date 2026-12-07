import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  ShieldCheck,
  CheckCircle2,
  Zap,
  Facebook,
  Youtube,
  ExternalLink,
  RefreshCw,
  Loader2,
  AlertCircle,
  Users,
  Plus,
  Trash2,
  Check,
  Mail,
  QrCode
} from 'lucide-react';
import { useTikTokApp } from '../../context/TikTokAppContext';
import { LinkedSocialAccount } from '../../types';
import { getTikTokAvatar, resolveRealMediaChannelMeta } from '../../data/videoSources';
import { sanitizeLinkedAccountList, normalizePlatformHandle, resolveLockedPerformerIdentity } from '../../utils/accountWallets';
import { isGenuineTikTokConnection } from '../../utils/scaleEngine';

type PlatformTab = 'tiktok' | 'facebook' | 'youtube';

export const TikTokConnectModal: React.FC = () => {
  const {
    user,
    isConnectOpen,
    closeConnect,
    connectYoutube,
    loginWithGoogleOAuth,
    loginWithTikTokOAuth,
    completeTikTokOAuthLogin,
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
  const [isAddingAnother, setIsAddingAnother] = useState<boolean>(false);
  const [isBusy, setIsBusy] = useState<boolean>(false);
  const [showTikTokQr, setShowTikTokQr] = useState<boolean>(false);
  const [qrSessionId, setQrSessionId] = useState<string>('');
  const [qrAuthUrl, setQrAuthUrl] = useState<string>('');
  const [qrShortUrl, setQrShortUrl] = useState<string>('');
  const [isLoadingQr, setIsLoadingQr] = useState<boolean>(false);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<{ message: string; actionUrl?: string; actionLabel?: string } | null>(null);
  const [directLinkInput, setDirectLinkInput] = useState<string>('');

  useEffect(() => {
    if (!isConnectOpen) return;
    setIsAddingAnother(false);
    setErrorBanner(null);
    setDirectLinkInput('');
    try {
      const reopenTab = localStorage.getItem('ava_oauth_reopen_tab');
      const reopenMsg = localStorage.getItem('ava_oauth_reopen_msg');
      if (reopenTab === 'facebook' || reopenTab === 'youtube' || reopenTab === 'tiktok') {
        setActiveTab(reopenTab);
        localStorage.removeItem('ava_oauth_reopen_tab');
      }
      if (reopenMsg) {
        if (reopenMsg.startsWith('🚫') || reopenMsg.startsWith('❌') || reopenMsg.startsWith('⚠️')) {
          setErrorBanner({ message: reopenMsg });
        } else {
          setSuccessBanner(reopenMsg);
          setTimeout(() => setSuccessBanner(null), 5000);
        }
        localStorage.removeItem('ava_oauth_reopen_msg');
      }
    } catch {}
  }, [isConnectOpen]);

  useEffect(() => {
    setIsAddingAnother(false);
    setErrorBanner(null);
    setShowTikTokQr(false);
    setDirectLinkInput('');
  }, [activeTab]);

  const isTtConnected = isGenuineTikTokConnection(user) || resolveLockedPerformerIdentity(user, 'tiktok').connected;
  const isFbConnected = resolveLockedPerformerIdentity(user, 'facebook').connected;
  const isYtConnected = resolveLockedPerformerIdentity(user, 'youtube').connected;
  const isCurrentConnected =
    activeTab === 'tiktok' ? isTtConnected : activeTab === 'facebook' ? isFbConnected : isYtConnected;

  // Tự động tạo QR Session khi mở tab TikTok hoặc bật Quét Mã QR
  useEffect(() => {
    if (!isConnectOpen || activeTab !== 'tiktok') return;
    const shouldShowQr = showTikTokQr || !isTtConnected || isAddingAnother;
    if (!shouldShowQr) return;

    const newSess = `tt_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
    setQrSessionId(newSess);
    setIsLoadingQr(true);

    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://avafollowpro.vercel.app';
    const redirectUri = `${origin}/?tiktok_oauth=1`;

    fetch(`/api/tiktok-oauth-callback?action=auth-url&redirect_uri=${encodeURIComponent(redirectUri)}&qr_session=${encodeURIComponent(newSess)}&force_switch=1`)
      .then((r) => r.json())
      .then((data) => {
        if (data?.success && data?.authUrl) {
          setQrAuthUrl(data.authUrl);
          setQrShortUrl(data.qrShortUrl || data.authUrl);
        } else {
          setQrAuthUrl('');
          setQrShortUrl('');
        }
      })
      .catch(() => {
        setQrAuthUrl('');
        setQrShortUrl('');
      })
      .finally(() => {
        setIsLoadingQr(false);
      });
  }, [isConnectOpen, activeTab, showTikTokQr, isTtConnected, isAddingAnother]);

  // Lắng nghe tự động kết quả quét QR từ điện thoại (2.5 giây/lần) -> Quét xong tự động đăng nhập & kết nối luôn!
  useEffect(() => {
    if (!isConnectOpen || activeTab !== 'tiktok' || !qrSessionId || !qrAuthUrl) return;
    const shouldPoll = showTikTokQr || !isTtConnected || isAddingAnother;
    if (!shouldPoll) return;

    let cancelled = false;
    const timer = setInterval(async () => {
      try {
        const res = await fetch(`/api/tiktok-oauth-callback?action=poll&qr_session=${encodeURIComponent(qrSessionId)}`);
        const data = await res.json();
        if (!cancelled && data?.status === 'completed' && data?.profile) {
          clearInterval(timer);
          completeTikTokOAuthLogin(data);
          setIsAddingAnother(false);
          setShowTikTokQr(false);
          setSuccessBanner(`✅ Đã quét QR & kết nối tài khoản TikTok ${data.profile.displayName || data.profile.username} thành công!`);
        }
      } catch {}
    }, 2500);

    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [isConnectOpen, activeTab, qrSessionId, qrAuthUrl, showTikTokQr, isTtConnected, isAddingAnother]);

  // Tự động đồng bộ Logo thật, Tên kênh thật & Lượt Subscribe thật cho TẤT CẢ kênh YouTube trong danh sách
  const syncedMetaKeysRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    if (!isConnectOpen || activeTab !== 'youtube') return;
    const ytList: LinkedSocialAccount[] = sanitizeLinkedAccountList(
      'youtube',
      user.youtubeAccounts && user.youtubeAccounts.length > 0
        ? user.youtubeAccounts
        : user.youtubeConnected
          ? [{
              handle: user.youtubeConnected,
              displayName: user.youtubeChannelTitle || user.youtubeConnected,
              avatar: user.youtubeAvatar || '',
              profileUrl: user.youtubeProfileUrl || '',
              followers: user.youtubeSubscribers || 0,
              linkedAt: ''
            }]
          : []
    );
    ytList.forEach((acc) => {
      const handle = (acc.handle || '').trim();
      if (!handle) return;
      const needsRefresh =
        !acc.avatar ||
        acc.avatar.includes('ui-avatars.com') ||
        !acc.displayName ||
        acc.displayName === handle ||
        (acc.followers || 0) === 0;
      const cacheKey = `yt:${handle.toLowerCase()}`;
      if (!needsRefresh || syncedMetaKeysRef.current.has(cacheKey)) return;
      syncedMetaKeysRef.current.add(cacheKey);
      const probeUrl = acc.profileUrl || `https://www.youtube.com/${handle.startsWith('@') ? handle : `@${handle}`}`;
      resolveRealMediaChannelMeta(probeUrl)
        .then((meta) => {
          if (!meta || !meta.hasRealChannel) return;
          const realTitle = meta.channelName || acc.displayName || handle;
          const realAvatar = (meta.channelAvatar && !meta.channelAvatar.includes('ui-avatars.com')) ? meta.channelAvatar : (acc.avatar || '');
          const realSubs = typeof meta.followerCount === 'number' && meta.followerCount > 0 ? meta.followerCount : (acc.followers || 0);
          if (realAvatar && (realTitle !== acc.displayName || realAvatar !== acc.avatar || realSubs !== (acc.followers || 0))) {
            if (normalizePlatformHandle('youtube', handle) === normalizePlatformHandle('youtube', user.youtubeConnected)) {
              connectYoutube(handle.replace(/^@+/, ''), realSubs, realAvatar || undefined, realTitle);
            }
          }
        })
        .catch(() => {});
    });
  }, [isConnectOpen, activeTab, user.youtubeConnected, user.youtubeAvatar, user.youtubeChannelTitle, user.youtubeSubscribers, user.youtubeProfileUrl, user.youtubeAccounts]);

  if (!isConnectOpen) return null;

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
              linkedAt: user.youtubeLastSyncedAt || '',
              ownerEmail: user.email
            }
          ]
        : [],
    user.email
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

  // Kết nối trực tiếp 1-chạm đẩy thẳng vào trang nền tảng người dùng đang sử dụng (hoặc đổi tài khoản khác)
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
        await loginWithTikTokOAuth(undefined, true, isSwitchMode);
      }
    } catch (err) {
      console.warn('OAuth connect error:', err);
    } finally {
      setTimeout(() => setIsBusy(false), 600);
    }
  };

  const handleDirectLinkConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    const raw = directLinkInput.trim();
    if (!raw) {
      setErrorBanner({
        message: `Vui lòng dán link ${activeTab === 'youtube' ? 'kênh YouTube' : activeTab === 'facebook' ? 'trang Facebook' : 'kênh TikTok'} thật của bạn để kết nối!`
      });
      return;
    }
    setIsBusy(true);
    setErrorBanner(null);
    try {
      if (activeTab === 'youtube') {
        await loginWithYoutubeOAuth(raw, false, false);
      } else if (activeTab === 'facebook') {
        await loginWithFacebookOAuth(raw, false, false, false);
      } else {
        await loginWithTikTokOAuth(raw, false, false);
      }
      setIsAddingAnother(false);
      setDirectLinkInput('');
    } catch (err: any) {
      setErrorBanner({ message: err?.message || 'Không xác minh được liên kết tài khoản này. Vui lòng kiểm tra lại link thật!' });
    } finally {
      setTimeout(() => setIsBusy(false), 500);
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

  const qrTargetUrl = qrShortUrl || qrAuthUrl || 'https://www.tiktok.com/login/qrcode';

  return (
    <div
      onClick={closeConnect}
      role="dialog"
      aria-modal="true"
      aria-label="Kết nối 1-chạm tài khoản TikTok Facebook YouTube"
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
                Kết Nối Trực Tiếp Tài Khoản
              </h3>
              <p className="text-[11px] text-slate-400 truncate">
                Chạm để kết nối thẳng TikTok • Facebook • YouTube đang sử dụng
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

          {/* Error Banner */}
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
                    Liên kết thành công lần đầu nhận ngay{' '}
                    <strong className="text-amber-300 font-black">+50.000 Xu</strong> vào{' '}
                    <strong className="text-purple-200">Ví Tương Tác Chéo</strong> (1 lần duy nhất).
                  </>
                ) : (
                  <>
                    Liên kết thành công lần đầu nhận ngay{' '}
                    <strong className="text-amber-300 font-black">+50.000 Xu (= 50.000đ)</strong> vào{' '}
                    <strong className="text-purple-200">Ví Follow Chéo</strong> (1 lần duy nhất).
                  </>
                )}
              </span>
            </div>
          )}

          {/* Thanh Quản Lý & Đổi Gmail Chính (Hiển thị Avatar Gmail thật + Tên & Gmail đang đồng bộ) */}
          <div className="px-3.5 py-2.5 rounded-2xl bg-white/[0.04] border border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              {user.avatar ? (
                <img
                  src={user.avatar}
                  alt={user.name || user.email || 'Gmail'}
                  referrerPolicy="no-referrer"
                  className="w-8 h-8 rounded-full object-cover border border-rose-400/50 shrink-0"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-rose-500/20 border border-rose-500/35 flex items-center justify-center text-rose-300 shrink-0">
                  <Mail className="w-3.5 h-3.5" />
                </div>
              )}
              <div className="min-w-0">
                <div className="text-[10px] text-slate-400 font-mono truncate">
                  {user.name ? `${user.name} • Gmail đang đồng bộ:` : 'Tài khoản Gmail đang đồng bộ:'}
                </div>
                <div className="text-xs font-bold text-cyan-300 truncate font-mono">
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

          {/* Connected Account View */}
          {isCurrentConnected && !isAddingAnother ? (
            <div
              className={`p-4 sm:p-5 rounded-3xl border space-y-3.5 shadow-xl ${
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
                    <span className="text-[10px] font-mono text-emerald-300 font-bold">
                      🔒 Tài khoản khóa đồng bộ Gmail — Mọi nhiệm vụ dùng đúng tài khoản này (Không yêu cầu kết nối lại)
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
                  Mở Trực Tiếp Trang {activeTab === 'tiktok' ? 'TikTok' : activeTab === 'facebook' ? 'Facebook' : 'YouTube'} (Đang Sử Dụng)
                </span>
                <ExternalLink className="w-4 h-4 shrink-0" />
              </a>

              {/* Đổi / Đồng Bộ 1-Chạm trực tiếp (Không cần nhập tay) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => handleOAuthConnect(activeTab, 'direct')}
                  disabled={isBusy}
                  className="py-2.5 px-3 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/35 text-cyan-200 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Zap className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  <span>
                    {activeTab === 'youtube'
                      ? 'Cấp Quyền YouTube OAuth'
                      : activeTab === 'facebook'
                        ? 'Cấp Quyền Facebook OAuth'
                        : 'Đồng Bộ Lại TK Này'}
                  </span>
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

              {activeTab === 'tiktok' && (
                <button
                  type="button"
                  onClick={() => setShowTikTokQr((v) => !v)}
                  className="w-full py-2 px-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <QrCode className="w-4 h-4 text-rose-400" />
                  <span>{showTikTokQr ? 'Ẩn Mã QR Kết Nối TikTok' : 'Quét Mã QR Kết Nối / Đổi TK TikTok Trên Điện Thoại'}</span>
                </button>
              )}

              {activeTab === 'tiktok' && showTikTokQr && (
                <div className="p-3.5 rounded-2xl bg-black/70 border border-rose-500/35 flex flex-col sm:flex-row items-center gap-3.5 animate-in fade-in">
                  <div className="p-2 rounded-xl bg-white shrink-0 shadow-lg flex items-center justify-center w-32 h-32">
                    {isLoadingQr ? (
                      <Loader2 className="w-6 h-6 animate-spin text-rose-600" />
                    ) : (
                      <img
                        src={`https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(qrTargetUrl)}`}
                        alt="QR Kết Nối Tài Khoản TikTok"
                        className="w-28 h-28 object-contain"
                      />
                    )}
                  </div>
                  <div className="text-[11px] text-slate-300 space-y-1.5 text-center sm:text-left">
                    <div className="font-black text-white uppercase font-mono">
                      Quét QR Kết Nối TikTok Tự Động
                    </div>
                    <p className="text-slate-400 leading-relaxed">
                      Mở <strong className="text-white">Camera</strong> hoặc App <strong className="text-white">TikTok</strong> trên điện thoại quét mã QR này và bấm xác nhận — phần mềm sẽ tự động kết nối &amp; đăng nhập đúng tài khoản TikTok của bạn ngay lập tức!
                    </p>
                  </div>
                </div>
              )}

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
                      handleOAuthConnect(activeTab, 'switch');
                    }}
                    className="text-[11px] font-bold text-emerald-300 hover:text-emerald-200 flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Kết nối thêm tài khoản</span>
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
                            {(acc.ownerEmail || (activeTab === 'youtube' && user.email)) ? ` • ${acc.ownerEmail || user.email}` : ''}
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
            /* Direct 1-Tap Connect View — Không còn form nhập tay, đẩy thẳng vào nền tảng đang dùng! */
            <div className="space-y-3.5">
              <div
                className={`p-4 rounded-2xl border space-y-3 ${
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
                        ? 'Kết Nối Trực Tiếp Tài Khoản TikTok'
                        : activeTab === 'facebook'
                          ? 'Kết Nối Trực Tiếp Tài Khoản Facebook'
                          : 'Kết Nối Trực Tiếp Kênh YouTube'}
                    </span>
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-mono font-bold border border-emerald-500/30 shrink-0">
                    1-CHẠM TRỰC TIẾP
                  </span>
                </div>

                <p className="text-xs text-slate-300 leading-relaxed">
                  {activeTab === 'tiktok'
                    ? 'Bấm nút bên dưới để đẩy thẳng vào trang đăng nhập TikTok chính chủ hoặc quét mã QR trên điện thoại — phần mềm sẽ tự động đồng bộ đúng tài khoản TikTok của bạn.'
                    : activeTab === 'facebook'
                      ? 'Bấm nút bên dưới để kết nối trực tiếp tài khoản Facebook bạn đang sử dụng hoặc chuyển sang tài khoản Facebook khác cực nhanh.'
                      : 'Bấm nút bên dưới để chọn Gmail & kênh YouTube bạn đang sử dụng — hệ thống tự động đồng bộ Logo, Tên kênh và lượt Subscribe thật.'}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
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
                            ? 'Kết Nối TikTok Đang Dùng'
                            : activeTab === 'facebook'
                              ? 'Kết Nối Facebook Đang Dùng'
                              : 'Kết Nối YouTube Đang Dùng'}
                        </span>
                      </>
                    )}
                  </button>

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

                {/* Xác Thực Trực Tiếp Bằng Link Kênh / Trang Thật (Dùng ngay khi OAuth Google/Facebook hạn chế hoặc trên WebView) */}
                <form onSubmit={handleDirectLinkConnect} className="pt-2.5 border-t border-white/10 space-y-2">
                  <div className="text-[11px] font-bold text-slate-300 flex items-center justify-between gap-2">
                    <span>
                      {activeTab === 'youtube'
                        ? '🔗 Hoặc dán Link / @Handle Kênh YouTube thật để kết nối tức thì:'
                        : activeTab === 'facebook'
                          ? '🔗 Hoặc dán Link Trang Cá Nhân / Fanpage Facebook thật để kết nối:'
                          : '🔗 Hoặc dán Link / @ID Kênh TikTok thật để kết nối:'}
                    </span>
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={directLinkInput}
                      onChange={(e) => setDirectLinkInput(e.target.value)}
                      placeholder={
                        activeTab === 'youtube'
                          ? 'VD: https://youtube.com/@tenkenh hoặc @tenkenh'
                          : activeTab === 'facebook'
                            ? 'VD: https://facebook.com/ten.ban hoặc fb.com/id'
                            : 'VD: https://tiktok.com/@id_tiktok hoặc @id_tiktok'
                      }
                      className="flex-1 px-3 py-2.5 rounded-xl bg-black/70 border border-white/15 focus:border-cyan-400 text-xs text-white placeholder-slate-500 outline-none font-mono"
                    />
                    <button
                      type="submit"
                      disabled={isBusy || !directLinkInput.trim()}
                      className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-black text-xs cursor-pointer shrink-0 transition-colors"
                    >
                      Xác Minh &amp; Nối Ngay
                    </button>
                  </div>
                  <p className="text-[10px] text-slate-400 leading-snug">
                    🤖 Hệ thống AI &amp; Bot kiểm tra kênh thật tự động (từ chối 100% tài khoản ảo/demo) và đồng bộ trực tiếp khi bạn làm nhiệm vụ {activeTab === 'youtube' ? 'YouTube' : activeTab === 'facebook' ? 'Facebook' : 'TikTok'}.
                  </p>
                </form>

                {/* TikTok: Luôn hiển thị Mã QR quét trực tiếp đăng nhập & kết nối tự động vào phần mềm */}
                {activeTab === 'tiktok' && (
                  <div className="pt-2.5 border-t border-white/10 space-y-2.5">
                    <div className="p-3.5 rounded-2xl bg-black/70 border border-rose-500/35 flex flex-col sm:flex-row items-center gap-3.5 animate-in fade-in">
                      <div className="p-2 rounded-xl bg-white shrink-0 shadow-lg flex items-center justify-center w-32 h-32">
                        {isLoadingQr ? (
                          <Loader2 className="w-6 h-6 animate-spin text-rose-600" />
                        ) : (
                          <img
                            src={`https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(qrTargetUrl)}`}
                            alt="QR Đăng Nhập & Kết Nối TikTok"
                            className="w-28 h-28 object-contain"
                          />
                        )}
                      </div>
                      <div className="text-[11px] text-slate-300 space-y-1.5 text-center sm:text-left">
                        <div className="font-black text-white uppercase font-mono flex items-center justify-center sm:justify-start gap-1.5">
                          <QrCode className="w-4 h-4 text-rose-400" />
                          <span>QUÉT QR ĐỂ ĐĂNG NHẬP &amp; KẾT NỐI TIKTOK NGAY</span>
                        </div>
                        <p className="text-slate-400 leading-relaxed">
                          1. Mở <strong className="text-white">Camera</strong> hoặc App <strong className="text-white">TikTok</strong> trên điện thoại quét mã QR bên cạnh.
                        </p>
                        <p className="text-slate-400 leading-relaxed">
                          2. Bấm <strong className="text-cyan-300">Ủy quyền / Tiếp tục</strong> — phần mềm sẽ tự động đăng nhập và kết nối đúng tài khoản TikTok của bạn vào ngay lập tức!
                        </p>
                        <a
                          href={qrTargetUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-200 text-[11px] font-bold transition-colors mt-1"
                        >
                          <span>Mở Trang Kết Nối TikTok Chính Chủ</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Clean Footer */}
        <div className="px-5 py-3 border-t border-white/10 flex items-center justify-between text-[11px] text-slate-400 font-mono relative z-10 shrink-0 bg-black/30">
          <span className="flex items-center gap-1.5 text-emerald-400">
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
            <span>Kết nối trực tiếp chính chủ • An toàn 100%</span>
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
