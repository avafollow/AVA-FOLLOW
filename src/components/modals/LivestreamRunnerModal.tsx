import React, { useState, useEffect, useRef } from 'react';
import { 
  X, 
  Heart, 
  Users, 
  ShoppingBag, 
  Send, 
  Sparkles, 
  Clock, 
  Flame,
  CheckCircle2,
  ShieldCheck,
  AlertTriangle,
  Award,
  BarChart3,
  Share2,
  Coins,
  MessageSquare,
  Copy,
  TrendingUp,
  ThumbsUp,
  ExternalLink,
  Radio,
  RefreshCw,
  Volume2,
  VolumeX,
  Play,
  Pause,
  Tv,
  Check,
  Layers,
  ArrowUpRight,
  ChevronUp,
  ChevronDown
} from 'lucide-react';
import { useTikTokApp } from '../../context/TikTokAppContext';
import { TASK_ACTION_REWARDS, LivestreamTaskItem } from '../../types';
import {
  getLivestreamCumulativePayout,
  resolveLivestreamTaskBreakdown
} from '../../utils/livestreamPricing';
import { LIVE_MILESTONE_REWARDS } from '../../data/livePolicyData';
import { parseMediaUrl, getTikTokAvatar, getPlatformAvatar } from '../../data/videoSources';
import {
  syncTikTokFollow,
  syncTikTokLike,
  syncTikTokComment,
  syncShareToFacebook
} from '../../services/tiktokActionSync';
import {
  TikTokLiveEmbedPlayer,
  YouTubeLiveEmbedPlayer,
  FacebookLiveEmbedPlayer
} from '../common/players';
import { verifyPlatformAccountForTask } from '../../services/platformProfileSyncService';
import {
  startBotTaskSession,
  verifyBotTaskSession,
  type BotTaskPlatform,
  type BotTaskAction
} from '../../services/taskVerificationBot';
import {
  TabVisibilityTracker,
  TelemetryCollector,
  MIN_CONFIRM_SECONDS,
  MIN_TAB_TIME_MS,
  createFollowCommitment
} from '../../services/antiFraudEngine';
import {
  hasPermanentActionCompletion,
  inspectLiveTargetStatus,
  runDualAiAndBotVerification,
  runDualAiBatchVerification,
  type DualAiConsensusResult,
  type DualAiBatchResult
} from '../../services/aiVerificationAgent';
import {
  StoppedTimerFrame,
  DualAiVerificationOverlay
} from '../common/TaskAiVerificationHud';
import type { PreparedEvidenceScreenshot } from '../../services/evidenceScreenshotService';
import { PlatformConnectGuardBanner } from '../common/PlatformConnectGuardBanner';
import { getContextualComments, validateRealCommentContent } from '../../utils/smartComments';
import { openDirectFacebookShareWindow } from '../../utils/facebookShareHelper';
import { launchPlatformExternalTab, resolvePlatformActionUrl } from '../../utils/platformNavigation';

export const LivestreamRunnerModal: React.FC = () => {
  const { 
    activeLiveTask, 
    livestreamTasks,
    openLiveRunner,
    isLiveRunnerOpen, 
    liveRunnerIsPreview,
    closeLiveRunner, 
    watchLivestreamMinute, 
    completeLivestreamSession,
    getUserLiveQuota,
    interactWithLiveBroadcast,
    showToast,
    openConnect,
    user,
    userCompletedActions,
    isChannelFollowed,
    syncDiscoveredFollowedChannel,
    triggerImmediateFraudAlert,
    claimTaskAction,
    refreshAiVerificationLedger
  } = useTikTokApp();

  const quota = getUserLiveQuota();

  const [secondsInMinute, setSecondsInMinute] = useState<number>(60);
  const [totalMinutesWatched, setTotalMinutesWatched] = useState<number>(0);
  const [tapsCount, setTapsCount] = useState<number>(0);
  const [idleSeconds, setIdleSeconds] = useState<number>(0);
  const [passedCaptcha, setPassedCaptcha] = useState<boolean>(false);
  const [showCaptcha, setShowCaptcha] = useState<boolean>(false);
  const [captchaSecondsLeft, setCaptchaSecondsLeft] = useState<number>(15);
  const [targetCaptchaIcon, setTargetCaptchaIcon] = useState<{ id: string; name: string; icon: string }>({ id: 'gift', name: 'Hộp Quà', icon: '🎁' });
  const [isCompletedMission, setIsCompletedMission] = useState<boolean>(false);
  const [showStatsDrawer, setShowStatsDrawer] = useState<boolean>(false);
  const [isOpenedOnTikTok, setIsOpenedOnTikTok] = useState<boolean>(false);
  const [showRoomSwitcher, setShowRoomSwitcher] = useState<boolean>(false);
  const [showShopProduct, setShowShopProduct] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(true);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [evidenceProofImage, setEvidenceProofImage] = useState<string | null>(null);
  const [evidenceProofMeta, setEvidenceProofMeta] = useState<PreparedEvidenceScreenshot | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const mediaInfo = activeLiveTask ? parseMediaUrl(activeLiveTask.targetUrl, activeLiveTask.channelHandle) : null;
  const isYouTube = Boolean(activeLiveTask?.platform === 'youtube' || (mediaInfo?.isYouTube && mediaInfo?.youtubeId));
  const isFacebook = Boolean(activeLiveTask?.platform === 'facebook' || mediaInfo?.isFacebook);
  const taskPlatform = activeLiveTask?.platform || (isYouTube ? 'youtube' : isFacebook ? 'facebook' : 'tiktok');
  const platformDisplayName = isYouTube ? 'YouTube' : isFacebook ? 'Facebook' : 'TikTok';
  const actionFollowName = isYouTube ? 'Đăng ký Kênh' : isFacebook ? 'Theo dõi Kênh' : 'Follow Kênh';
  const performerAccount = taskPlatform === 'youtube'
    ? (user.youtubeConnected || 'Chưa kết nối')
    : taskPlatform === 'facebook'
      ? (user.facebookConnected || 'Chưa kết nối')
      : (user.tiktokConnected || 'Chưa kết nối');
  const isAccountConnected = Boolean(performerAccount && performerAccount !== 'Chưa kết nối' && !performerAccount.includes('chưa_kết_nối'));
  const otherConnectedLabels = [
    user.tiktokConnected && user.tiktokConnected !== 'Chưa kết nối' && user.tiktokConnected !== '@chưa_kết_nối' && taskPlatform !== 'tiktok' ? 'TikTok' : '',
    user.facebookConnected && user.facebookConnected !== 'Chưa kết nối' && taskPlatform !== 'facebook' ? 'Facebook' : '',
    user.youtubeConnected && user.youtubeConnected !== 'Chưa kết nối' && taskPlatform !== 'youtube' ? 'YouTube' : ''
  ].filter(Boolean);

  const [isNativeWatching, setIsNativeWatching] = useState<boolean>(false);
  const nativeWatchStartedAtRef = useRef<number | null>(null);
  const nativeCarrySecondsRef = useRef<number>(0);

  const togglePlayLive = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (!videoRef.current) {
      setIsPlaying(p => !p);
      return;
    }
    if (videoRef.current.paused) {
      videoRef.current.play().then(() => setIsPlaying(true)).catch(() => {});
    } else {
      videoRef.current.pause();
      setIsPlaying(false);
    }
  };

  // Idempotent rewards for live actions
  const [claimedFollowReward, setClaimedFollowReward] = useState<boolean>(false);
  const [claimedHeartReward, setClaimedHeartReward] = useState<boolean>(false);
  const [claimedCommentReward, setClaimedCommentReward] = useState<boolean>(false);
  const [claimedShareReward, setClaimedShareReward] = useState<boolean>(false);

  const handleLiveFollow = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setIdleSeconds(0);
    setTapsCount((prev) => prev + 1);
    if (!activeLiveTask?.channelHandle) return;

    const platCheck = verifyPlatformAccountForTask(taskPlatform, user);
    if (!platCheck.canExecute) {
      showToast(platCheck.reason || `⚠️ BẮT BUỘC KẾT NỐI ${platformDisplayName.toUpperCase()}: Vui lòng kết nối tài khoản thật trước khi nhận thưởng!`);
      openConnect(taskPlatform);
      return;
    }

    if (claimedFollowReward) {
      showToast(`ℹ️ Bạn đã hoàn thành ${actionFollowName} kênh ${activeLiveTask.channelHandle} rồi.`);
      return;
    }

    // MỞ KÊNH GỐC + KHỞI TẠO BOT ĐỐI SOÁT T0 -> T1 THẬT (KHÔNG CỘNG XU NẾU KHÔNG MỞ & BẤM THẬT)
    const openedAt = Date.now();
    setLiveFailedAtVisitCount(null);
    setLiveDualAiConsensus(null);
    setLiveDualAiBatchReport(null);
    actionTabTrackerRef.current.reset();
    actionTabTrackerRef.current.start();
    pendingActionBotPromiseRef.current = startBotTaskSession({
      platform: taskPlatform as BotTaskPlatform,
      action: 'follow',
      taskId: activeLiveTask.id,
      userHandle: performerAccount,
      userEmail: user?.email || '',
      targetHandle: activeLiveTask.channelHandle,
      targetUrl: getLiveTargetUrl(),
      clientStartedAt: openedAt
    }).then((s) => {
      if (s.ok && s.verificationToken) {
        pendingActionBotTokenRef.current = s.verificationToken;
        return s.verificationToken;
      }
      return undefined;
    });
    setPendingFraudAction('follow');
    setPendingActionStartTime(openedAt);
    const pop = launchPlatformExternalTab(getLiveTargetUrl());
    actionTabTrackerRef.current.trackExternalPopup(pop, true);
    showToast(`🌐 Đã mở ${platformDisplayName}! Hãy bấm ${actionFollowName} thật trên kênh rồi quay lại bấm Xác Nhận!`);
  };

  const handleLiveHeartAction = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    setIdleSeconds(0);
    setTapsCount((prev) => prev + 1);
    if (!activeLiveTask) return;

    const platCheck = verifyPlatformAccountForTask(taskPlatform, user);
    if (!platCheck.canExecute) {
      showToast(platCheck.reason || `⚠️ BẮT BUỘC KẾT NỐI ${platformDisplayName.toUpperCase()}: Vui lòng kết nối tài khoản thật!`);
      openConnect(taskPlatform);
      return;
    }
    if (claimedHeartReward) {
      showToast(`✅ Bạn đã hoàn thành ${isYouTube || isFacebook ? 'Thích' : 'Thả Tim'} phiên Live này rồi!`);
      return;
    }

    const openedAt = Date.now();
    setLiveFailedAtVisitCount(null);
    setLiveDualAiConsensus(null);
    setLiveDualAiBatchReport(null);
    actionTabTrackerRef.current.reset();
    actionTabTrackerRef.current.start();
    pendingActionBotPromiseRef.current = startBotTaskSession({
      platform: taskPlatform as BotTaskPlatform,
      action: 'like',
      taskId: activeLiveTask.id,
      userHandle: performerAccount,
      userEmail: user?.email || '',
      targetHandle: activeLiveTask.channelHandle,
      targetUrl: getLiveTargetUrl(),
      clientStartedAt: openedAt
    }).then((s) => {
      if (s.ok && s.verificationToken) {
        pendingActionBotTokenRef.current = s.verificationToken;
        return s.verificationToken;
      }
      return undefined;
    });
    setPendingFraudAction('like');
    setPendingActionStartTime(openedAt);
    const pop = launchPlatformExternalTab(getLiveTargetUrl());
    actionTabTrackerRef.current.trackExternalPopup(pop, true);
    showToast(`❤️ Đã mở ${platformDisplayName}! Hãy bấm Thả Tim/Thích phiên Live rồi quay lại bấm Xác Nhận.`);
  };

  const handleOpenLiveBatchCombo = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    setIdleSeconds(0);
    setTapsCount((prev) => prev + 1);
    if (!activeLiveTask) return;

    const platCheck = verifyPlatformAccountForTask(taskPlatform, user);
    if (!platCheck.canExecute) {
      showToast(platCheck.reason || `⚠️ BẮT BUỘC KẾT NỐI ${platformDisplayName.toUpperCase()}: Vui lòng kết nối tài khoản thật!`);
      openConnect(taskPlatform);
      return;
    }

    const candidates: ('follow' | 'like' | 'comment' | 'share')[] = [];
    if (!claimedFollowReward) candidates.push('follow');
    if (!claimedHeartReward) candidates.push('like');
    if (!claimedCommentReward) candidates.push('comment');
    if (!claimedShareReward && !isYouTube) candidates.push('share');
    if (candidates.length === 0) {
      showToast('✅ Tất cả tương tác trong phiên Live này bạn đã hoàn thành!');
      return;
    }

    const openedAt = Date.now();
    setLiveFailedAtVisitCount(null);
    setLiveDualAiConsensus(null);
    setLiveDualAiBatchReport(null);
    setPendingLiveBatchActions(candidates);
    actionTabTrackerRef.current.reset();
    actionTabTrackerRef.current.start();
    pendingActionBotPromiseRef.current = startBotTaskSession({
      platform: taskPlatform as BotTaskPlatform,
      action: 'combo',
      taskId: activeLiveTask.id,
      userHandle: performerAccount,
      userEmail: user?.email || '',
      targetHandle: activeLiveTask.channelHandle,
      targetUrl: getLiveTargetUrl(),
      clientStartedAt: openedAt
    }).then((s) => {
      if (s.ok && s.verificationToken) {
        pendingActionBotTokenRef.current = s.verificationToken;
        return s.verificationToken;
      }
      return undefined;
    });
    setPendingFraudAction('combo');
    setPendingActionStartTime(openedAt);
    const pop = launchPlatformExternalTab(getLiveTargetUrl());
    actionTabTrackerRef.current.trackExternalPopup(pop, true);
    showToast(`🚀 Đã mở Live trên ${platformDisplayName}! Làm Follow + Tim + Bình Luận cùng lúc rồi quay lại bấm 1 nút Xác Nhận!`);
  };

  // MỞ PHÒNG LIVE TRỰC TIẾP TRÊN ỨNG DỤNG / TAB GỐC (TÍNH THỜI GIAN XEM LIVE TRÊN CHÍNH NỀN TẢNG YOUTUBE / FACEBOOK / TIKTOK)
  const handleCompensateLive = () => {
    if (!activeLiveTask) return;
    setIdleSeconds(0);
    setTapsCount((prev) => prev + 1);
    if (!isAccountConnected) {
      showToast(`⚠️ Vui lòng đăng nhập & kết nối tài khoản ${platformDisplayName} trước khi xem Live!`);
      openConnect(taskPlatform);
      return;
    }
    setIsOpenedOnTikTok(true);
    setIsNativeWatching(true);
    nativeWatchStartedAtRef.current = Date.now();
    const liveUrl = getLiveTargetUrl();
    launchPlatformExternalTab(liveUrl);
    showToast(`🔴 Đã mở Live trên ${platformDisplayName}! Thời gian xem trên ${platformDisplayName} được tính chuẩn theo đồng hồ thực.`);
  };

  const [heartsBurst, setHeartsBurst] = useState<{ id: number; x: number; color: string }[]>([]);
  const [chatMessages, setChatMessages] = useState<string[]>([]);
  const [inputMsg, setInputMsg] = useState<string>('');

  const liveBreakdown = activeLiveTask ? resolveLivestreamTaskBreakdown(activeLiveTask) : null;
  const targetMinutes = liveBreakdown?.targetMinutes || activeLiveTask?.targetMinutes || 3;
  const totalStepsRequired = liveBreakdown?.totalSteps || (targetMinutes < 1 ? 1 : Math.max(1, Math.round(targetMinutes)));
  const stepSecondsLength = targetMinutes < 1 ? Math.max(10, Math.round(targetMinutes * 60)) : 60;
  const isTargetReached = totalMinutesWatched >= totalStepsRequired;
  const watchedStepsRef = useRef<number>(0);

  // Calculate live earnings so far (chính xác 40% chia đều từng phút)
  const baseRewardPerMinute = liveBreakdown?.rewardPerMinute ?? (activeLiveTask?.rewardPerMinute || 120);
  const minuteEarnedCoins = liveBreakdown
    ? getLivestreamCumulativePayout(liveBreakdown.workerTotalRewardPerEye, targetMinutes, totalMinutesWatched)
    : 0;
  const currentEarnedCoins = Math.round(
    (minuteEarnedCoins +
      (claimedHeartReward ? TASK_ACTION_REWARDS.LIVE_HEART_TAP : 0) +
      (claimedCommentReward ? TASK_ACTION_REWARDS.LIVE_COMMENT : 0) +
      (claimedShareReward ? TASK_ACTION_REWARDS.LIVE_SHARE : 0)) * quota.multiplier
  );

  // Reset state on open and auto-play
  useEffect(() => {
    if (isLiveRunnerOpen && activeLiveTask) {
      watchedStepsRef.current = 0;
      nativeWatchStartedAtRef.current = null;
      nativeCarrySecondsRef.current = 0;
      setIsNativeWatching(false);
      setSecondsInMinute(stepSecondsLength);
      setTotalMinutesWatched(0);
      setTapsCount(0);
      setIdleSeconds(0);
      setPassedCaptcha(false);
      setShowCaptcha(false);
      setIsCompletedMission(false);
      setShowStatsDrawer(false);
      setShowRoomSwitcher(false);
      setShowShopProduct(false);
      setIsOpenedOnTikTok(false);
      setIsPlaying(true);

      if (videoRef.current && !isYouTube) {
        videoRef.current.defaultMuted = false;
        videoRef.current.muted = isMuted;
        videoRef.current.playsInline = true;
        const playPromise = videoRef.current.play();
        if (playPromise !== undefined) {
          playPromise
            .then(() => setIsPlaying(true))
            .catch(() => {
              if (videoRef.current) {
                videoRef.current.muted = true;
                videoRef.current.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
              } else {
                setIsPlaying(false);
              }
            });
        }
      }
    }
  }, [isLiveRunnerOpen, activeLiveTask?.id, isMuted, isYouTube]);

  // Đồng bộ trạng thái đã hoàn thành vĩnh viễn theo tài khoản (không reset khi reload/thoát ra vào lại)
  useEffect(() => {
    if (!isLiveRunnerOpen || !activeLiveTask) return;
    const prev = userCompletedActions?.[activeLiveTask.id];
    const permBase = {
      userEmail: user?.email || '',
      performerHandle: performerAccount,
      taskId: activeLiveTask.id,
      platform: taskPlatform as BotTaskPlatform,
      targetHandle: activeLiveTask.channelHandle,
      targetUrl: activeLiveTask.targetUrl || '',
      userCompletedActions
    };
    const hasPaidPrevLive = Boolean(
      prev && ((prev as any).totalCoinsEarned > 0 || Boolean((prev as any).verifiedProofHash))
    );
    const isFollowDone = Boolean(
      (hasPaidPrevLive && prev?.followed) ||
      isChannelFollowed(activeLiveTask.channelHandle) ||
      hasPermanentActionCompletion({ ...permBase, action: 'follow' })
    );
    const isHeartDone = Boolean((hasPaidPrevLive && prev?.liked) || hasPermanentActionCompletion({ ...permBase, action: 'like' }));
    const isCommentDone = Boolean((hasPaidPrevLive && prev?.commented) || hasPermanentActionCompletion({ ...permBase, action: 'comment' }));
    const isShareDone = Boolean((hasPaidPrevLive && prev?.shared) || hasPermanentActionCompletion({ ...permBase, action: 'share' }));
    const isLiveDone = Boolean((hasPaidPrevLive && (prev as any)?.completedFullTask) || hasPermanentActionCompletion({ ...permBase, action: 'livestream' }));
    setClaimedFollowReward(isFollowDone);
    setClaimedHeartReward(isHeartDone);
    setClaimedCommentReward(isCommentDone);
    setClaimedShareReward(isShareDone);
    setIsCompletedMission(isLiveDone);

    let active = true;
    inspectLiveTargetStatus({
      taskId: activeLiveTask.id,
      platform: taskPlatform as BotTaskPlatform,
      targetHandle: activeLiveTask.channelHandle,
      targetUrl: activeLiveTask.targetUrl || '',
      userEmail: user?.email,
      userCompletedActions: userCompletedActions || {},
      followedChannels: [],
      queryRemoteApi: isAccountConnected
    }).then((st) => {
      if (!active) return;
      if (st.remoteFollowChecked && st.remoteFollowed === true) {
        syncDiscoveredFollowedChannel(taskPlatform as any, activeLiveTask.channelHandle, activeLiveTask.targetUrl);
        setClaimedFollowReward(true);
      }
      if (st.remoteFollowChecked && st.remoteFollowed === false) {
        setClaimedFollowReward(false);
      }
    }).catch(() => {});
    return () => { active = false; };
  }, [isLiveRunnerOpen, activeLiveTask?.id, user?.email, performerAccount, taskPlatform, userCompletedActions, isAccountConnected]);

  const handleOpenTikTokApp = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (!activeLiveTask?.channelHandle) return;
    setIsOpenedOnTikTok(true);
    showToast(`🔴 Đang xem phiên live của ${activeLiveTask.channelHandle}. Hệ thống tự động đếm phút và cộng Xu.`);
  };

  const handleSwitchRoom = (task: LivestreamTaskItem) => {
    openLiveRunner(task);
    setShowRoomSwitcher(false);
    setIsOpenedOnTikTok(false);
    showToast(`🔴 Đã chuyển sang phòng live: ${task.channelName}`);
  };

  const activeLiveRooms = (livestreamTasks || []).filter(t => t.status === 'live' && (t.remainingSlots === undefined || t.remainingSlots > 0));

  const handleNextLiveRoom = () => {
    if (!activeLiveTask || activeLiveRooms.length === 0) return;
    const currentIdx = activeLiveRooms.findIndex(t => t.id === activeLiveTask.id);
    const nextIdx = currentIdx < activeLiveRooms.length - 1 ? currentIdx + 1 : 0;
    handleSwitchRoom(activeLiveRooms[nextIdx]);
  };

  const handlePrevLiveRoom = () => {
    if (!activeLiveTask || activeLiveRooms.length === 0) return;
    const currentIdx = activeLiveRooms.findIndex(t => t.id === activeLiveTask.id);
    const prevIdx = currentIdx > 0 ? currentIdx - 1 : activeLiveRooms.length - 1;
    handleSwitchRoom(activeLiveRooms[prevIdx]);
  };

  // Cảm ứng vuốt chạm (Touch Swipe) chuyển phòng Live trên Mobile & Tablet
  const touchStartY = useRef<number>(0);
  const touchEndY = useRef<number>(0);

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.targetTouches && e.targetTouches.length > 0) {
      touchStartY.current = e.targetTouches[0].clientY;
      touchEndY.current = e.targetTouches[0].clientY;
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.targetTouches && e.targetTouches.length > 0) {
      touchEndY.current = e.targetTouches[0].clientY;
    }
  };

  const handleTouchEnd = () => {
    const deltaY = touchStartY.current - touchEndY.current;
    if (Math.abs(deltaY) > 50) {
      if (deltaY > 0) {
        handleNextLiveRoom();
      } else {
        handlePrevLiveRoom();
      }
    }
  };

  const [isTabInactive, setIsTabInactive] = useState<boolean>(false);
  const [pendingFraudAction, setPendingFraudAction] = useState<'follow' | 'like' | 'comment' | 'share' | 'eye' | 'combo' | null>(null);
  const [pendingLiveBatchActions, setPendingLiveBatchActions] = useState<('follow' | 'like' | 'comment' | 'share')[]>([]);
  const [pendingActionStartTime, setPendingActionStartTime] = useState<number>(0);
  const [pendingCommentText, setPendingCommentText] = useState<string>('');
  const [liveActionCountdownMs, setLiveActionCountdownMs] = useState<number>(0);
  const [liveActionAwaySec, setLiveActionAwaySec] = useState<number>(0);
  const [liveActionVisits, setLiveActionVisits] = useState<number>(0);
  const [isLiveActionVerifying, setIsLiveActionVerifying] = useState<boolean>(false);
  const [liveReconcileWaitSec, setLiveReconcileWaitSec] = useState<number>(0);
  const [liveFailedAtVisitCount, setLiveFailedAtVisitCount] = useState<number | null>(null);
  const [liveDualAiConsensus, setLiveDualAiConsensus] = useState<DualAiConsensusResult | null>(null);
  const [liveDualAiBatchReport, setLiveDualAiBatchReport] = useState<DualAiBatchResult | null>(null);
  const pendingActionBotTokenRef = useRef<string | undefined>(undefined);
  const pendingActionBotPromiseRef = useRef<Promise<string | undefined> | null>(null);
  const actionTabTrackerRef = useRef<TabVisibilityTracker>(new TabVisibilityTracker());
  const liveTelemetryRef = useRef<TelemetryCollector>(new TelemetryCollector());
  const liveSessionBotTokenRef = useRef<string | undefined>(undefined);
  const liveSessionBotPromiseRef = useRef<Promise<string | undefined> | null>(null);
  const activeLiveSecondsRef = useRef<number>(0);

  // Khởi tạo Bot kiểm soát T0 cho phiên xem Livestream
  useEffect(() => {
    if (!isLiveRunnerOpen || !activeLiveTask || !isAccountConnected) return;
    activeLiveSecondsRef.current = 0;
    liveSessionBotTokenRef.current = undefined;
    liveSessionBotPromiseRef.current = startBotTaskSession({
      platform: taskPlatform as BotTaskPlatform,
      action: 'livestream',
      taskId: activeLiveTask.id,
      userHandle: performerAccount,
      userEmail: user?.email || '',
      targetHandle: activeLiveTask.channelHandle,
      targetUrl: activeLiveTask.targetUrl || '',
      requiredSeconds: totalStepsRequired * stepSecondsLength
    }).then((snap) => {
      if (snap.ok && snap.verificationToken) {
        liveSessionBotTokenRef.current = snap.verificationToken;
        return snap.verificationToken;
      }
      return undefined;
    });
  }, [isLiveRunnerOpen, activeLiveTask?.id, isAccountConnected, taskPlatform, performerAccount, totalStepsRequired, stepSecondsLength]);

  // Đồng hồ đếm chờ xác nhận Follow / Comment / Share trong phiên Live + Telemetry (TÍNH TỪ LÚC CHUYỂN TAB SANG NỀN TẢNG)
  useEffect(() => {
    if (!pendingFraudAction || !pendingActionStartTime) {
      setLiveActionCountdownMs(0);
      setLiveActionAwaySec(0);
      setLiveActionVisits(0);
      setLiveDualAiConsensus(null);
      setLiveReconcileWaitSec(0);
      setLiveFailedAtVisitCount(null);
      actionTabTrackerRef.current.setOnUpdate(null);
      liveTelemetryRef.current.stop();
      return;
    }
    liveTelemetryRef.current.start();
    const minPlatformMs =
      pendingFraudAction === 'comment'
        ? MIN_TAB_TIME_MS.comment
        : pendingFraudAction === 'share'
          ? MIN_TAB_TIME_MS.share
          : pendingFraudAction === 'like'
            ? MIN_TAB_TIME_MS.like
            : MIN_TAB_TIME_MS.follow;
    const tick = () => {
      const stats = actionTabTrackerRef.current.getStats();
      const remaining = stats.tabLeftCount >= 1
        ? Math.max(0, minPlatformMs - stats.totalHiddenMs)
        : minPlatformMs;
      setLiveActionCountdownMs(remaining);
      setLiveActionAwaySec(Math.round(stats.totalHiddenMs / 1000));
      setLiveActionVisits(stats.tabLeftCount);
    };
    actionTabTrackerRef.current.setOnUpdate(tick);
    tick();
    const id = setInterval(tick, 300);
    window.addEventListener('focus', tick);
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearInterval(id);
      window.removeEventListener('focus', tick);
      document.removeEventListener('visibilitychange', tick);
      actionTabTrackerRef.current.setOnUpdate(null);
      liveTelemetryRef.current.stop();
    };
  }, [pendingFraudAction, pendingActionStartTime]);

  const runLiveActionDualAiReconcile = async () => {
    if (!pendingFraudAction || !activeLiveTask || isLiveActionVerifying) return;
    const tabStatsNow = actionTabTrackerRef.current.getStats();
    if (tabStatsNow.tabLeftCount < 1) {
      showToast(`⚠️ Bạn chưa chuyển sang tab ${platformDisplayName}! Hãy bấm mở & chuyển sang tab ${platformDisplayName} để làm nhiệm vụ.`);
      return;
    }
    if (liveActionCountdownMs > 0) {
      showToast(`⏳ Thời gian trên ${platformDisplayName} mới đạt ${Math.round(tabStatsNow.totalHiddenMs / 1000)}s — cần thêm ${Math.ceil(liveActionCountdownMs / 1000)}s trên nền tảng!`);
      return;
    }

    const currentAct = pendingFraudAction;
    if (currentAct === 'eye' || currentAct === 'combo') return;

    setIsLiveActionVerifying(true);
    setLiveReconcileWaitSec(2);
    const waitTimer = setInterval(() => {
      setLiveReconcileWaitSec((prev) => (prev > 1 ? prev - 1 : 0));
    }, 800);

    try {
      const tabStats = actionTabTrackerRef.current.getStats();
      if (!pendingActionBotTokenRef.current && pendingActionBotPromiseRef.current) {
        pendingActionBotTokenRef.current = await pendingActionBotPromiseRef.current;
      }

      const coinAmt =
        currentAct === 'follow'
          ? TASK_ACTION_REWARDS.FOLLOW
          : currentAct === 'like'
            ? TASK_ACTION_REWARDS.LIVE_HEART_TAP
            : currentAct === 'comment'
              ? TASK_ACTION_REWARDS.LIVE_COMMENT
              : TASK_ACTION_REWARDS.LIVE_SHARE;

      const performerAliases = taskPlatform === 'youtube'
        ? [user.youtubeChannelTitle || '', user.youtubeProfileUrl || '', user.youtubeConnected || '', user.name || ''].filter(Boolean)
        : taskPlatform === 'facebook'
          ? [user.facebookConnected || '', user.facebookProfileUrl || '', user.name || ''].filter(Boolean)
          : [user.tiktokConnected || '', user.tiktokHandle || '', user.name || ''].filter(Boolean);

      const [consensus] = await Promise.all([
        runDualAiAndBotVerification({
          taskId: activeLiveTask.id,
          platform: taskPlatform as BotTaskPlatform,
          action: currentAct as BotTaskAction,
          userEmail: user?.email || '',
          performerHandle: performerAccount,
          performerAliases,
          targetHandle: activeLiveTask.channelHandle,
          targetUrl: getLiveTargetUrl(),
          coinsToEarn: coinAmt,
          openedAt: pendingActionStartTime,
          verificationToken: pendingActionBotTokenRef.current,
          commentText: pendingCommentText,
          facebookHandle: user.facebookConnected || '',
          tabLeftCount: tabStats.tabLeftCount,
          tabTimeSpentMs: tabStats.totalHiddenMs,
          externalLaunchCount: tabStats.externalLaunchCount,
          evidenceProofImage: evidenceProofImage || undefined,
          evidenceMeta: evidenceProofMeta || undefined,
          telemetryCollector: liveTelemetryRef.current,
          actionTelemetry: {
            buttonClicked: `Live ${currentAct}`,
            watchSeconds: Math.round((tabStats.totalHiddenMs || 0) / 1000)
          }
        }),
        new Promise((r) => setTimeout(r, 1600))
      ]);

      setLiveDualAiConsensus(consensus);
      if (consensus.consensusApproved) {
        setLiveFailedAtVisitCount(null);
        refreshAiVerificationLedger();
        showToast(`✅ Bot & AI Agent #1 + #2 đã đối soát OK — bấm "XÁC NHẬN NHẬN XU"!`);
      } else {
        setLiveFailedAtVisitCount(tabStats.tabLeftCount);
        showToast(consensus.reason);
      }
    } finally {
      clearInterval(waitTimer);
      setLiveReconcileWaitSec(0);
      setIsLiveActionVerifying(false);
    }
  };

  const runLiveActionBatchReconcile = async () => {
    if (!activeLiveTask || isLiveActionVerifying || pendingLiveBatchActions.length === 0) return;
    const tabStatsNow = actionTabTrackerRef.current.getStats();
    if (tabStatsNow.tabLeftCount < 1) {
      showToast(`⚠️ Bạn chưa chuyển sang tab ${platformDisplayName}! Hãy bấm mở sang ${platformDisplayName} và thực hiện combo tác vụ trước.`);
      return;
    }

    setIsLiveActionVerifying(true);
    setLiveReconcileWaitSec(2);
    const waitTimer = setInterval(() => {
      setLiveReconcileWaitSec((prev) => (prev > 1 ? prev - 1 : 0));
    }, 800);

    try {
      const tabStats = actionTabTrackerRef.current.getStats();
      if (!pendingActionBotTokenRef.current && pendingActionBotPromiseRef.current) {
        pendingActionBotTokenRef.current = await pendingActionBotPromiseRef.current;
      }

      const performerAliases = taskPlatform === 'youtube'
        ? [user.youtubeChannelTitle || '', user.youtubeProfileUrl || '', user.youtubeConnected || '', user.name || ''].filter(Boolean)
        : taskPlatform === 'facebook'
          ? [user.facebookConnected || '', user.facebookProfileUrl || '', user.name || ''].filter(Boolean)
          : [user.tiktokConnected || '', user.tiktokHandle || '', user.name || ''].filter(Boolean);

      const batchResult = await runDualAiBatchVerification({
        taskId: activeLiveTask.id,
        platform: taskPlatform as BotTaskPlatform,
        actions: pendingLiveBatchActions as BotTaskAction[],
        coinsByAction: {
          follow: TASK_ACTION_REWARDS.FOLLOW,
          like: TASK_ACTION_REWARDS.LIVE_HEART_TAP,
          comment: TASK_ACTION_REWARDS.LIVE_COMMENT,
          share: TASK_ACTION_REWARDS.LIVE_SHARE
        },
        userEmail: user?.email || '',
        performerHandle: performerAccount,
        performerAliases,
        targetHandle: activeLiveTask.channelHandle,
        targetUrl: getLiveTargetUrl(),
        openedAt: pendingActionStartTime,
        verificationToken: pendingActionBotTokenRef.current,
        commentText: pendingCommentText || inputMsg.trim(),
        facebookHandle: user.facebookConnected || '',
        tabLeftCount: tabStats.tabLeftCount,
        tabTimeSpentMs: tabStats.totalHiddenMs,
        externalLaunchCount: tabStats.externalLaunchCount,
        evidenceProofImage: evidenceProofImage || undefined,
        evidenceMeta: evidenceProofMeta || undefined,
        actionTelemetry: {
          buttonClicked: 'Combo Live',
          watchSeconds: Math.round((tabStats.totalHiddenMs || 0) / 1000)
        }
      });

      setLiveDualAiBatchReport(batchResult);
      if (batchResult.verifiedAny) {
        setLiveFailedAtVisitCount(null);
        refreshAiVerificationLedger();
        showToast(`✅ Đã đối soát xong ${batchResult.verifiedActions.length}/${pendingLiveBatchActions.length} tác vụ Live (+${batchResult.totalCoinsUnlocked} Xu)!`);
      } else {
        setLiveFailedAtVisitCount(tabStats.tabLeftCount);
        showToast(batchResult.reason);
      }
    } finally {
      clearInterval(waitTimer);
      setLiveReconcileWaitSec(0);
      setIsLiveActionVerifying(false);
    }
  };

  const handleClaimLiveVerifiedAction = () => {
    if (!pendingFraudAction || !activeLiveTask || !liveDualAiConsensus?.consensusApproved) return;
    const currentAct = pendingFraudAction;
    actionTabTrackerRef.current.stop();
    pendingActionBotTokenRef.current = undefined;
    pendingActionBotPromiseRef.current = null;

    if (currentAct === 'follow' && !claimedFollowReward) {
      const reward = claimTaskAction(activeLiveTask.id, 'follow', {
        verifiedByBot: true,
        consensusHash: liveDualAiConsensus.consensusHash
      });
      setClaimedFollowReward(true);
      createFollowCommitment(
        performerAccount || user?.email || '@user',
        (activeLiveTask.channelHandle || '').replace(/^@+/, ''),
        reward || TASK_ACTION_REWARDS.FOLLOW,
        liveDualAiConsensus.consensusHash || `LIVE_FOLLOW`,
        { platform: taskPlatform, action: 'follow', taskId: activeLiveTask.id, targetUrl: getLiveTargetUrl() }
      );
      showToast(`🎉 Chúc mừng! Đã cộng +${reward || TASK_ACTION_REWARDS.FOLLOW} Xu ${actionFollowName}!`);
    } else if (currentAct === 'like' && !claimedHeartReward) {
      setClaimedHeartReward(true);
      interactWithLiveBroadcast(activeLiveTask.id, 'heart');
      createFollowCommitment(
        performerAccount || user?.email || '@user',
        (activeLiveTask.channelHandle || '').replace(/^@+/, ''),
        TASK_ACTION_REWARDS.LIVE_HEART_TAP,
        liveDualAiConsensus.consensusHash || `LIVE_LIKE`,
        { platform: taskPlatform, action: 'like', taskId: activeLiveTask.id, targetUrl: getLiveTargetUrl() }
      );
      showToast(`🎉 Chúc mừng! Đã cộng +${TASK_ACTION_REWARDS.LIVE_HEART_TAP} Xu ${isYouTube || isFacebook ? 'Thích' : 'Thả Tim'} Live!`);
    } else if (currentAct === 'comment' && !claimedCommentReward) {
      setClaimedCommentReward(true);
      interactWithLiveBroadcast(activeLiveTask.id, 'comment');
      showToast(`🎉 Chúc mừng! Đã cộng +${TASK_ACTION_REWARDS.LIVE_COMMENT} Xu Bình luận Live!`);
    } else if (currentAct === 'share' && !claimedShareReward) {
      setClaimedShareReward(true);
      interactWithLiveBroadcast(activeLiveTask.id, 'share');
      showToast(`🎉 Chúc mừng! Đã cộng +${TASK_ACTION_REWARDS.LIVE_SHARE} Xu Chia sẻ Live!`);
    }
    setLiveDualAiConsensus(null);
    setLiveFailedAtVisitCount(null);
    setPendingFraudAction(null);
  };

  const handleClaimLiveBatchRewards = () => {
    if (!activeLiveTask || !liveDualAiBatchReport?.verifiedAny) return;
    actionTabTrackerRef.current.stop();
    pendingActionBotTokenRef.current = undefined;
    pendingActionBotPromiseRef.current = null;

    let earned = 0;
    for (const act of liveDualAiBatchReport.verifiedActions) {
      if (act === 'follow' && !claimedFollowReward) {
        const reward = claimTaskAction(activeLiveTask.id, 'follow', {
          verifiedByBot: true,
          consensusHash: liveDualAiBatchReport.actionOutcomes?.follow?.consensusHash
        });
        const amt = reward || TASK_ACTION_REWARDS.FOLLOW;
        earned += amt;
        setClaimedFollowReward(true);
        createFollowCommitment(
          performerAccount || user?.email || '@user',
          (activeLiveTask.channelHandle || '').replace(/^@+/, ''),
          amt,
          liveDualAiBatchReport.actionOutcomes?.follow?.consensusHash || 'LIVE_BATCH_FOLLOW',
          { platform: taskPlatform, action: 'follow', taskId: activeLiveTask.id, targetUrl: getLiveTargetUrl() }
        );
      } else if (act === 'like' && !claimedHeartReward) {
        setClaimedHeartReward(true);
        interactWithLiveBroadcast(activeLiveTask.id, 'heart');
        earned += TASK_ACTION_REWARDS.LIVE_HEART_TAP;
        createFollowCommitment(
          performerAccount || user?.email || '@user',
          (activeLiveTask.channelHandle || '').replace(/^@+/, ''),
          TASK_ACTION_REWARDS.LIVE_HEART_TAP,
          liveDualAiBatchReport.actionOutcomes?.like?.consensusHash || 'LIVE_BATCH_LIKE',
          { platform: taskPlatform, action: 'like', taskId: activeLiveTask.id, targetUrl: getLiveTargetUrl() }
        );
      } else if (act === 'comment' && !claimedCommentReward) {
        setClaimedCommentReward(true);
        interactWithLiveBroadcast(activeLiveTask.id, 'comment');
        earned += TASK_ACTION_REWARDS.LIVE_COMMENT;
      } else if (act === 'share' && !claimedShareReward) {
        setClaimedShareReward(true);
        interactWithLiveBroadcast(activeLiveTask.id, 'share');
        earned += TASK_ACTION_REWARDS.LIVE_SHARE;
      }
    }

    refreshAiVerificationLedger();
    showToast(`🎉 Tuyệt vời! Đã nghiệm thu Combo Live & cộng +${earned.toLocaleString()} Xu thật!`);
    setLiveDualAiBatchReport(null);
    setPendingLiveBatchActions([]);
    setLiveDualAiConsensus(null);
    setLiveFailedAtVisitCount(null);
    setPendingFraudAction(null);
  };

  // Theo dõi rời tab & cộng dồn thời gian xem Live thật nếu user chuyển sang xem trên chính nền tảng
  useEffect(() => {
    if (!isLiveRunnerOpen || !activeLiveTask) return;
    const handleVisibilityChange = () => {
      const isHidden = typeof document !== 'undefined' && document.hidden;
      setIsTabInactive(isHidden && !isNativeWatching);
      if (!isHidden && isNativeWatching && nativeWatchStartedAtRef.current) {
        const awaySecs = Math.floor((Date.now() - nativeWatchStartedAtRef.current) / 1000);
        nativeWatchStartedAtRef.current = null;
        setIsNativeWatching(false);
        if (awaySecs >= 3) {
          activeLiveSecondsRef.current += awaySecs;
          const totalCarried = nativeCarrySecondsRef.current + awaySecs;
          const completedSteps = Math.floor(totalCarried / stepSecondsLength);
          nativeCarrySecondsRef.current = totalCarried % stepSecondsLength;
          if (completedSteps > 0) {
            const targetStep = Math.min(totalStepsRequired, watchedStepsRef.current + completedSteps);
            for (let s = watchedStepsRef.current + 1; s <= targetStep; s++) {
              watchedStepsRef.current = s;
              if (!liveRunnerIsPreview && !activeLiveTask.id.startsWith('preview_live_')) {
                watchLivestreamMinute(activeLiveTask.id, s);
              }
            }
            setTotalMinutesWatched(targetStep);
            if (targetStep >= totalStepsRequired) {
              setIsCompletedMission(true);
            }
          }
          setSecondsInMinute(Math.max(1, stepSecondsLength - nativeCarrySecondsRef.current));
          showToast(`📺 Đã ghi nhận +${awaySecs}s xem Live trực tiếp trên ${platformDisplayName}!`);
        }
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleVisibilityChange);
    };
  }, [isLiveRunnerOpen, activeLiveTask, isNativeWatching, stepSecondsLength, totalStepsRequired, liveRunnerIsPreview, platformDisplayName]);


  // Main tick loop (ĐÓNG BĂNG 100% KHI BẤM TẠM DỪNG, CHƯA KẾT NỐI TÀI KHOẢN, HOẶC RỜI TAB)
  useEffect(() => {
    if (!isLiveRunnerOpen || !activeLiveTask || isCompletedMission || !isPlaying || !isAccountConnected) return;

    const timer = setInterval(() => {
      // Đóng băng đồng hồ live khi người dùng bấm tạm dừng hoặc thực sự rời tab/app (document.hidden)
      const isHidden = typeof document !== 'undefined' && document.hidden;
      if (isHidden) {
        setIsTabInactive(true);
        return;
      }
      setIsTabInactive(false);

      if (showCaptcha) {
        setCaptchaSecondsLeft(prev => {
          if (prev <= 1) {
            // Hết 15s không giải Captcha chống Bot -> Tạm dừng đếm phút & reset bộ đếm phút hiện tại!
            setShowCaptcha(false);
            setIsPlaying(false);
            setSecondsInMinute(stepSecondsLength);
            showToast('⚠️ Bạn chưa xác thực Captcha chống Bot trong 15 giây! Đã tạm dừng tính phút xem Live.');
            return 15;
          }
          return prev - 1;
        });
        return;
      }

      setIdleSeconds((prev) => {
        const nextIdle = prev + 1;
        if (nextIdle >= 45) {
          setIsPlaying(false);
          showToast('⏸️ Đã tạm dừng đồng hồ xem Live do không có tương tác trong 45s (Chống treo máy AFK). Chạm màn hình hoặc bấm Tiếp để tiếp tục!');
        }
        return nextIdle;
      });
      activeLiveSecondsRef.current += 1;

      // Bảo đảm 100% người xem Live phải vượt qua Captcha người thật ít nhất 1 lần (kích hoạt ở giây thứ 8 nếu chưa xác thực)
      if (!passedCaptcha && !showCaptcha && (activeLiveSecondsRef.current === 8 || Math.random() < 0.04)) {
        const icons = [
          { id: 'gift', name: 'Hộp Quà', icon: '🎁' },
          { id: 'gem', name: 'Kim Cương', icon: '💎' },
          { id: 'fire', name: 'Ngọn Lửa', icon: '🔥' },
          { id: 'rocket', name: 'Tên Lửa', icon: '🚀' }
        ];
        const selected = icons[Math.floor(Math.random() * icons.length)];
        setTargetCaptchaIcon(selected);
        setCaptchaSecondsLeft(15);
        setShowCaptcha(true);
      }

      setSecondsInMinute(prev => {
        if (prev <= 1) {
          if (!passedCaptcha) {
            showToast('🛡️ Vui lòng xác thực Captcha người thật trước khi nhận Xu phút xem Live!');
            return 5;
          }
          const nextStep = watchedStepsRef.current + 1;
          if (nextStep <= totalStepsRequired) {
            watchedStepsRef.current = nextStep;
            if (!liveRunnerIsPreview && !activeLiveTask.id.startsWith('preview_live_')) {
              watchLivestreamMinute(activeLiveTask.id, nextStep);
            }
            setTotalMinutesWatched(nextStep);
            if (nextStep >= totalStepsRequired) {
              setIsCompletedMission(true);
            }
          }
          return stepSecondsLength;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isLiveRunnerOpen, activeLiveTask, isCompletedMission, isPlaying, isAccountConnected, showCaptcha, passedCaptcha, targetMinutes, totalStepsRequired, stepSecondsLength]);

  if (!isLiveRunnerOpen || !activeLiveTask) return null;

  // Tap-tap Heartbeat Handler (Hiệu ứng tim bay trực quan)
  const handleScreenTap = (e: React.MouseEvent<HTMLDivElement>) => {
    setIdleSeconds(0);
    const nextTaps = tapsCount + 1;
    setTapsCount(nextTaps);

    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const colors = ['#FF0050', '#00F2FE', '#FFD700', '#FF69B4', '#A855F7', '#10B981'];
    const randomColor = colors[Math.floor(Math.random() * colors.length)];

    setHeartsBurst(prev => [...prev, { id: Date.now(), x, color: randomColor }]);
    setTimeout(() => {
      setHeartsBurst(prev => prev.filter(h => Date.now() - h.id < 1500));
    }, 1500);
  };

  const getLiveTargetUrl = () =>
    resolvePlatformActionUrl({
      platform: (isYouTube ? 'youtube' : isFacebook ? 'facebook' : 'tiktok'),
      action: 'livestream',
      targetUrl: activeLiveTask?.targetUrl,
      channelHandle: activeLiveTask?.channelHandle
    });

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputMsg.trim() || !activeLiveTask) return;
    const msg = inputMsg.trim();
    const cmtCheck = validateRealCommentContent(msg);
    if (!cmtCheck.valid) {
      showToast(`⚠️ ${cmtCheck.reason}`);
      return;
    }

    const platCheck = verifyPlatformAccountForTask(taskPlatform, user);
    if (!platCheck.canExecute) {
      showToast(platCheck.reason || `⚠️ BẮT BUỘC KẾT NỐI ${platformDisplayName.toUpperCase()}: Vui lòng kết nối tài khoản thật trước khi bình luận!`);
      openConnect();
      return;
    }
    
    // ĐÓNG BĂNG 60 LỚP: BẮT BUỘC COPY VÀ MỞ ỨNG DỤNG ĐỂ DÁN
    navigator.clipboard.writeText(msg).catch(() => {});
    
    setChatMessages(prev => [...prev, `${user.name}: ${msg}`]);
    setInputMsg('');
    setIdleSeconds(0);
    setPendingCommentText(msg);

    if (!claimedCommentReward) {
      const openedAt = Date.now();
      setLiveFailedAtVisitCount(null);
      setLiveDualAiConsensus(null);
      setLiveDualAiBatchReport(null);
      actionTabTrackerRef.current.reset();
      actionTabTrackerRef.current.start();
      pendingActionBotPromiseRef.current = startBotTaskSession({
        platform: taskPlatform as BotTaskPlatform,
        action: 'comment',
        taskId: activeLiveTask.id,
        userHandle: performerAccount,
        userEmail: user?.email || '',
        targetHandle: activeLiveTask.channelHandle,
        targetUrl: getLiveTargetUrl(),
        clientStartedAt: openedAt
      }).then((s) => {
        if (s.ok && s.verificationToken) {
          pendingActionBotTokenRef.current = s.verificationToken;
          return s.verificationToken;
        }
        return undefined;
      });
      setPendingFraudAction('comment');
      setPendingActionStartTime(openedAt);
      const pop = launchPlatformExternalTab(getLiveTargetUrl());
      actionTabTrackerRef.current.trackExternalPopup(pop, true);
      showToast(`Đã Copy bình luận! Đang mở ${platformDisplayName}, vui lòng DÁN (Paste) bình luận vào phiên LIVE rồi quay lại bấm Xác Nhận.`);
    }
  };

  const handleShareLive = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIdleSeconds(0);
    setTapsCount((prev) => prev + 1);

    if (taskPlatform === 'facebook') {
      const fbCheck = verifyPlatformAccountForTask('facebook', user);
      if (!fbCheck.canExecute) {
        showToast('📘 Vui lòng kết nối tài khoản Facebook cá nhân để thực hiện nhiệm vụ Facebook!');
        openConnect('facebook');
        return;
      }
    }

    const platCheck = verifyPlatformAccountForTask(taskPlatform, user);
    if (!platCheck.canExecute) {
      showToast(platCheck.reason || `⚠️ BẮT BUỘC KẾT NỐI ${platformDisplayName.toUpperCase()}: Vui lòng kết nối tài khoản thật trước khi chia sẻ!`);
      openConnect();
      return;
    }

    if (claimedShareReward) {
      showToast('🔒 Bạn đã hoàn thành chia sẻ và nhận thưởng phiên Live này rồi!');
      return;
    }

    const liveUrl = getLiveTargetUrl();
    if (activeLiveTask) {
      const openedAt = Date.now();
      setLiveFailedAtVisitCount(null);
      setLiveDualAiConsensus(null);
      setLiveDualAiBatchReport(null);
      actionTabTrackerRef.current.reset();
      actionTabTrackerRef.current.start();
      pendingActionBotPromiseRef.current = startBotTaskSession({
        platform: taskPlatform as BotTaskPlatform,
        action: 'share',
        taskId: activeLiveTask.id,
        userHandle: performerAccount,
        userEmail: user?.email || '',
        targetHandle: activeLiveTask.channelHandle,
        targetUrl: liveUrl,
        clientStartedAt: openedAt
      }).then((s) => {
        if (s.ok && s.verificationToken) {
          pendingActionBotTokenRef.current = s.verificationToken;
          return s.verificationToken;
        }
        return undefined;
      });
      setPendingFraudAction('share');
      setPendingActionStartTime(openedAt);
      actionTabTrackerRef.current.trackExternalPopup(null, true);
      openDirectFacebookShareWindow({
        targetUrl: liveUrl,
        platform: taskPlatform as 'tiktok' | 'youtube' | 'facebook',
        channelHandle: activeLiveTask.channelHandle,
        title: activeLiveTask.roomTitle,
        isLive: true,
        scope: 'profile',
        facebookProfileUrl: user.facebookConnected
      });
      showToast(`📘 Đang đẩy thẳng phiên Live ${platformDisplayName} sang Facebook cá nhân / hội nhóm của bạn để chia sẻ!`);
    } else {
      openDirectFacebookShareWindow({
        targetUrl: liveUrl,
        platform: taskPlatform as 'tiktok' | 'youtube' | 'facebook',
        channelHandle: undefined,
        title: undefined,
        isLive: true,
        scope: 'profile',
        facebookProfileUrl: user.facebookConnected
      });
      showToast('🚀 Đã mở chia sẻ phòng Live trực tiếp lên Facebook!');
    }
  };

  const handleSolveCaptcha = (iconId: string) => {
    if (iconId === targetCaptchaIcon.id) {
      setPassedCaptcha(true);
      setShowCaptcha(false);
      setIdleSeconds(0);
      setTapsCount((prev) => prev + 1);
      showToast('🛡️ Xác minh người thật thành công! Bảo chứng 100% mắt xem thật.');
    } else {
      setShowCaptcha(false);
      setIsPlaying(false);
      setSecondsInMinute(stepSecondsLength);
      triggerImmediateFraudAlert({
        title: '🤖 CẢNH BÁO SAI CAPTCHA CHỐNG BOT',
        reason: 'Bạn đã chọn sai biểu tượng xác thực người thật! Đồng hồ phút xem Live bị reset và trừ điểm uy tín.',
        anomalyType: 'BOT_SPEED_DETECTED',
        channelHandle: activeLiveTask?.channelHandle || 'live',
        penaltyPoints: 15
      });
    }
  };

  const handleFinishMission = async () => {
    const platCheck = verifyPlatformAccountForTask(taskPlatform, user);
    if (!platCheck.canExecute) {
      showToast(platCheck.reason || `⚠️ BẮT BUỘC KẾT NỐI ${platformDisplayName.toUpperCase()}: Vui lòng kết nối tài khoản thật trước khi hoàn thành phiên live!`);
      openConnect();
      return;
    }

    if (totalMinutesWatched < 1 || !passedCaptcha) {
      showToast('🤖 Bot Kiểm Soát: Bạn chưa hoàn thành tối thiểu 1 mốc xem Live & xác thực Captcha người thật!');
      return;
    }

    if (!liveSessionBotTokenRef.current && liveSessionBotPromiseRef.current) {
      liveSessionBotTokenRef.current = await liveSessionBotPromiseRef.current;
    }
    const consensus = await runDualAiAndBotVerification({
      taskId: activeLiveTask.id,
      platform: taskPlatform as BotTaskPlatform,
      action: 'livestream',
      userEmail: user?.email || '',
      performerHandle: performerAccount,
      targetHandle: activeLiveTask.channelHandle,
      targetUrl: getLiveTargetUrl(),
      coinsToEarn: currentEarnedCoins || minuteEarnedCoins || baseRewardPerMinute,
      openedAt: Date.now() - Math.max(15000, activeLiveSecondsRef.current * 1000),
      verificationToken: liveSessionBotTokenRef.current,
      tabLeftCount: 1,
      tabTimeSpentMs: activeLiveSecondsRef.current * 1000,
      activeFocusSeconds: activeLiveSecondsRef.current,
      requiredWatchSeconds: totalStepsRequired * stepSecondsLength,
      humanTaps: Math.max(tapsCount, passedCaptcha ? 1 : 0),
      captchaPassed: passedCaptcha,
      allowInAppWatch: true,
      telemetryCollector: liveTelemetryRef.current,
      actionTelemetry: {
        buttonClicked: 'Xem Live',
        watchSeconds: activeLiveSecondsRef.current,
        humanTaps: tapsCount
      }
    });
    if (!consensus.consensusApproved) {
      showToast(`❌ ${consensus.reason}`);
      return;
    }
    refreshAiVerificationLedger();

    if (liveRunnerIsPreview || activeLiveTask.id.startsWith('preview_live_')) {
      showToast('👁️ Hoàn tất mô phỏng Xem Thử Livestream (Chưa cộng/trừ Xu thật)!');
      closeLiveRunner();
      return;
    }

    interactWithLiveBroadcast(activeLiveTask.id, 'eye');
    completeLivestreamSession(activeLiveTask.id, totalMinutesWatched, tapsCount, passedCaptcha);
    closeLiveRunner();
  };

  // Phiên xem thật của người dùng hiện tại
  const activeWatchers = [
    { 
      id: user.id || '#USR-CURRENT', 
      name: user.name || (user.email ? user.email.split('@')[0] : 'Bạn'), 
      device: typeof navigator !== 'undefined' && /iPhone|iPad|iPod/i.test(navigator.userAgent) ? 'iOS Device' : (typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent) ? 'Android' : 'Web Browser'), 
      watchMins: `${totalMinutesWatched} phút`, 
      status: isTabInactive ? 'Tạm Dừng' : 'Đang Xem' 
    }
  ];


  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-4 bg-black/90 backdrop-blur-xl animate-in fade-in duration-200 font-sans select-none"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      <div 
        className="relative w-full h-[100dvh] sm:h-[90vh] sm:max-h-[780px] sm:max-w-[380px] sm:aspect-[9/16] sm:rounded-3xl bg-[#090C16] border-0 sm:border-2 border-rose-500/40 shadow-2xl overflow-hidden select-none pb-safe"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Floating Up/Down Live Room Navigation Controls */}
        <div className="absolute left-3 top-1/2 -translate-y-1/2 z-30 flex flex-col gap-2 pointer-events-auto">
          <button
            onClick={(e) => { e.stopPropagation(); handlePrevLiveRoom(); }}
            className="p-2.5 rounded-full bg-black/70 hover:bg-white/25 text-white backdrop-blur-md shadow-xl transition-all cursor-pointer hover:scale-110 active:scale-90 border border-white/10"
            title="Phòng Live trước (Vuốt xuống)"
          >
            <ChevronUp className="h-5 w-5" />
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); handleNextLiveRoom(); }}
            className="p-2.5 rounded-full bg-black/70 hover:bg-white/25 text-white backdrop-blur-md shadow-xl transition-all cursor-pointer hover:scale-110 active:scale-90 border border-white/10"
            title="Phòng Live kế tiếp (Vuốt lên)"
          >
            <ChevronDown className="h-5 w-5" />
          </button>
        </div>

        {/* CẢNH BÁO TO & RÕ KHI CHƯA ĐĂNG NHẬP TÀI KHOẢN NỀN TẢNG CỦA PHIÊN LIVE NÀY */}
        {!isAccountConnected && (
          <PlatformConnectGuardBanner
            platform={taskPlatform}
            onConnect={(plat) => openConnect(plat)}
            otherConnectedLabels={otherConnectedLabels}
          />
        )}

        {/* KHUNG THỜI GIAN ĐANG DỪNG (hiển thị nổi bật ngay khi Tạm Dừng, Rời Tab hoặc Chờ Captcha) */}
        {((!isPlaying || (isTabInactive && !isNativeWatching) || showCaptcha) && isAccountConnected && !isCompletedMission) && (
          <div className="absolute inset-x-0 top-20 z-40 pointer-events-auto">
            <StoppedTimerFrame
              visible={true}
              frozenSecondsLeft={secondsInMinute}
              elapsedActiveSeconds={activeLiveSecondsRef.current}
              pauseReason={
                showCaptcha
                  ? 'Đang tạm dừng đồng hồ để chờ xác thực Captcha người thật'
                  : isTabInactive
                    ? `Rời tab khi chưa bấm "Xem Trên ${platformDisplayName}" — quay lại để đếm tiếp`
                    : 'Bạn đã bấm Dừng phiên Live — đồng hồ đã dừng'
              }
              onResume={showCaptcha ? undefined : (e?: React.MouseEvent) => {
                setIdleSeconds(0);
                setIsTabInactive(false);
                if (!isPlaying) togglePlayLive(e as any);
              }}
              actionLabel="Tiếp tục xem Live & chạy đồng hồ"
            />
          </div>
        )}

        {/* DUAL AI AGENT + BOT VERIFICATION OVERLAY CHO FOLLOW / LIKE / COMMENT / SHARE / COMBO TRONG LIVE */}
        {pendingFraudAction && (
          <div className="absolute inset-x-0 bottom-20 z-50 pointer-events-auto">
            <DualAiVerificationOverlay
              platformDisplayName={platformDisplayName}
              actionLabel={
                pendingFraudAction === 'combo'
                  ? `Combo Live ${pendingLiveBatchActions.length} tác vụ (${activeLiveTask.channelHandle})`
                  : `Xác nhận ${
                      pendingFraudAction === 'follow'
                        ? actionFollowName
                        : pendingFraudAction === 'like'
                          ? (isYouTube || isFacebook ? 'Thích Live' : 'Thả Tim Live')
                          : pendingFraudAction === 'comment'
                            ? 'Bình luận Live'
                            : 'Chia sẻ Live'
                    } (${activeLiveTask.channelHandle})`
              }
              coinsToEarn={
                pendingFraudAction === 'combo'
                  ? pendingLiveBatchActions.reduce(
                      (sum, a) =>
                        sum +
                        (a === 'follow'
                          ? TASK_ACTION_REWARDS.FOLLOW
                          : a === 'like'
                            ? TASK_ACTION_REWARDS.LIVE_HEART_TAP
                            : a === 'comment'
                              ? TASK_ACTION_REWARDS.LIVE_COMMENT
                              : TASK_ACTION_REWARDS.LIVE_SHARE),
                      0
                    )
                  : pendingFraudAction === 'follow'
                    ? TASK_ACTION_REWARDS.FOLLOW
                    : pendingFraudAction === 'like'
                      ? TASK_ACTION_REWARDS.LIVE_HEART_TAP
                      : pendingFraudAction === 'comment'
                        ? TASK_ACTION_REWARDS.LIVE_COMMENT
                        : TASK_ACTION_REWARDS.LIVE_SHARE
              }
              targetUrl={getLiveTargetUrl()}
              countdownMs={liveActionCountdownMs}
              elapsedSec={Math.max(0, Math.floor((Date.now() - pendingActionStartTime) / 1000))}
              awaySec={liveActionAwaySec}
              visitCount={liveActionVisits}
              tabSwitchCount={liveActionVisits}
              needsRedoTabSwitch={liveFailedAtVisitCount !== null && liveActionVisits <= liveFailedAtVisitCount}
              reconcileWaitSec={liveReconcileWaitSec}
              isVerifying={isLiveActionVerifying}
              consensus={liveDualAiConsensus}
              batchReport={liveDualAiBatchReport}
              batchActions={
                pendingFraudAction === 'combo'
                  ? pendingLiveBatchActions.map((a) => ({
                      key: a,
                      label:
                        a === 'follow'
                          ? actionFollowName
                          : a === 'like'
                            ? (isYouTube || isFacebook ? 'Thích Live' : 'Thả Tim Live')
                            : a === 'comment'
                              ? 'Bình Luận Live'
                              : 'Chia Sẻ Live',
                      reward:
                        a === 'follow'
                          ? TASK_ACTION_REWARDS.FOLLOW
                          : a === 'like'
                            ? TASK_ACTION_REWARDS.LIVE_HEART_TAP
                            : a === 'comment'
                              ? TASK_ACTION_REWARDS.LIVE_COMMENT
                              : TASK_ACTION_REWARDS.LIVE_SHARE,
                      done:
                        a === 'follow'
                          ? claimedFollowReward
                          : a === 'like'
                            ? claimedHeartReward
                            : a === 'comment'
                              ? claimedCommentReward
                              : claimedShareReward
                    }))
                  : undefined
              }
              statusHint={`Hãy thao tác trên ${platformDisplayName} rồi quay lại — bấm Xác Nhận Đã Làm Nhiệm Vụ để AI Agent #1 + #2 & Bot đối soát!`}
              onReopenTarget={(openedByLink) => {
                const pop = openedByLink ? null : launchPlatformExternalTab(getLiveTargetUrl());
                actionTabTrackerRef.current.trackExternalPopup(pop, true);
              }}
              onRunReconcile={() => void runLiveActionDualAiReconcile()}
              onRunBatchReconcile={() => void runLiveActionBatchReconcile()}
              onClaimVerifiedReward={handleClaimLiveVerifiedAction}
              onClaimBatchRewards={handleClaimLiveBatchRewards}
              isAccountConnected={isAccountConnected}
              performerAccountLabel={performerAccount}
              performerEmail={user?.email || ''}
              evidenceProofImage={evidenceProofImage}
              onAttachEvidence={(dataUrl, meta) => {
                setEvidenceProofImage(dataUrl);
                setEvidenceProofMeta(meta || null);
              }}
              onClearEvidence={() => {
                setEvidenceProofImage(null);
                setEvidenceProofMeta(null);
              }}
              onReconnectPlatform={() => openConnect(taskPlatform)}
              onCancel={() => {
                actionTabTrackerRef.current.stop();
                setEvidenceProofImage(null);
                setEvidenceProofMeta(null);
                setLiveDualAiConsensus(null);
                setLiveDualAiBatchReport(null);
                setPendingLiveBatchActions([]);
                setLiveFailedAtVisitCount(null);
                setPendingFraudAction(null);
              }}
            />
          </div>
        )}

        {/* FULL-BLEED REAL LIVE VIDEO STREAM (CHẠY FULL TOÀN BỘ KHUNG 9:16 NHƯ ẢNH 2) */}
        <div 
          className="absolute inset-0 w-full h-full bg-black overflow-hidden flex flex-col justify-end"
          onClick={handleScreenTap}
        >
          {/* 3 TRÌNH PHÁT LIVE THẬT 100% (TAB CODE RIÊNG BIỆT CHO YOUTUBE, FACEBOOK, TIKTOK) */}
          {isYouTube ? (
            <YouTubeLiveEmbedPlayer
              key={activeLiveTask.id + '_yt_live_' + (mediaInfo?.youtubeId || activeLiveTask.channelHandle)}
              youtubeId={mediaInfo?.youtubeId}
              targetUrl={activeLiveTask.targetUrl}
              channelHandle={activeLiveTask.channelHandle}
              title={activeLiveTask.roomTitle}
              isMuted={isMuted}
              isPlaying={isPlaying}
              onPlaybackStateChange={setIsPlaying}
              onToggleMute={() => setIsMuted(!isMuted)}
            />
          ) : isFacebook ? (
            <FacebookLiveEmbedPlayer
              key={activeLiveTask.id + '_fb_live_' + encodeURIComponent(activeLiveTask.targetUrl || activeLiveTask.channelHandle)}
              url={activeLiveTask.targetUrl}
              channelHandle={activeLiveTask.channelHandle}
              title={activeLiveTask.roomTitle}
              isMuted={isMuted}
              onToggleMute={() => setIsMuted(!isMuted)}
            />
          ) : (
            <TikTokLiveEmbedPlayer
              key={activeLiveTask.id + '_tt_live_' + activeLiveTask.channelHandle}
              channelHandle={activeLiveTask.channelHandle}
              targetUrl={activeLiveTask.targetUrl}
              channelName={activeLiveTask.roomTitle || activeLiveTask.channelName}
              viewersCount={activeLiveTask.currentViewers || 1420}
              isMuted={isMuted}
              onToggleMute={() => setIsMuted(!isMuted)}
              mode="feed"
              hideHud={true}
              onCompensate={handleCompensateLive}
            />
          )}

          {/* Floating Tap Hearts */}
          {heartsBurst.map(h => (
            <div
              key={h.id}
              className="absolute pointer-events-none animate-bounce"
              style={{
                left: `${h.x}px`,
                bottom: '160px',
                color: h.color,
                transition: 'all 1.2s ease-out',
                transform: 'translateY(-100px) scale(1.4)',
                opacity: 0
              }}
            >
              <Heart className="w-8 h-8 fill-current drop-shadow-lg" />
            </div>
          ))}

          {/* Pinned TikTok Shop Cart Bag Button */}
          <div 
            onClick={(e) => { e.stopPropagation(); setShowShopProduct(!showShopProduct); }}
            className="absolute bottom-36 left-3 z-20 flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-amber-400 hover:bg-amber-300 text-black shadow-xl cursor-pointer hover:scale-105 active:scale-95 transition-all font-display"
          >
            <ShoppingBag className="h-4 w-4 text-black" />
            <div className="text-left leading-tight font-bold">
              <div className="text-[7px] uppercase tracking-wider text-black/70 font-mono">
                {isYouTube ? 'YouTube Store' : isFacebook ? 'Facebook Shop' : 'TikTok Shop'}
              </div>
              <div className="text-[9px] font-extrabold">Deal Ghim 🔥</div>
            </div>
          </div>

          {/* Pinned Product Modal Popover */}
          {showShopProduct && (
            <div 
              className="absolute inset-x-3 bottom-24 z-30 p-3.5 rounded-2xl bg-[#090C16]/95 backdrop-blur-xl border border-amber-500/40 text-left shadow-2xl space-y-2.5 animate-in slide-in-from-bottom duration-200"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between pb-1.5 border-b border-white/10">
                <span className="text-[11px] font-bold text-amber-300 flex items-center gap-1.5 font-display">
                  <ShoppingBag className="h-3.5 w-3.5" />
                  <span>SẢN PHẨM ĐANG GHIM TRONG PHIÊN LIVE</span>
                </span>
                <button 
                  type="button" 
                  onClick={() => setShowShopProduct(false)} 
                  className="p-1 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="flex items-center gap-3">
                <img 
                  src={activeLiveTask.channelAvatar || getPlatformAvatar(parseMediaUrl(activeLiveTask.targetUrl || '').platform, activeLiveTask.channelHandle)} 
                  alt={activeLiveTask.channelName}
                  referrerPolicy="no-referrer"
                  className="w-12 h-12 rounded-xl object-cover ring-1 ring-amber-500/40 shrink-0 bg-slate-900" 
                />
                <div className="min-w-0 flex-1">
                  <h5 className="text-xs font-bold text-white line-clamp-1">{activeLiveTask.roomTitle}</h5>
                  <div className="flex items-center gap-2 mt-0.5 font-mono">
                    <span className="text-rose-400 font-black text-xs">89,000đ</span>
                    <span className="text-[10px] text-slate-500 line-through">189,000đ</span>
                    <span className="px-1.5 py-0.2 rounded bg-rose-500/20 text-rose-300 text-[9px] font-bold">-52%</span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={handleOpenTikTokApp}
                className="w-full py-2 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 hover:opacity-95 text-black font-black text-[11px] font-mono flex items-center justify-center gap-1.5 cursor-pointer shadow-md"
              >
                <span>Vào Mua Giỏ Hàng Trên TikTok Live</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* ROOM SWITCHER DRAWER */}
          {showRoomSwitcher && (
            <div 
              className="absolute inset-0 z-40 bg-[#090C16]/98 backdrop-blur-xl p-4 overflow-y-auto space-y-3 text-left animate-in fade-in duration-200"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between pb-2 border-b border-white/10">
                <div className="flex items-center gap-2">
                  <RefreshCw className="h-4 w-4 text-purple-400" />
                  <span className="font-bold text-white text-xs font-mono uppercase">
                    CHỌN PHÒNG LIVE ĐANG PHÁT SÓNG ({activeLiveRooms.length})
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowRoomSwitcher(false)}
                  className="p-1 rounded-lg bg-white/10 text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-2">
                {activeLiveRooms.map((t) => {
                  const isCurrent = t.id === activeLiveTask.id;
                  const isBuyerBroadcast = t.id.startsWith('live_bcast_') || t.tags?.includes('Gói Đang Chạy');
                  return (
                    <div
                      key={t.id}
                      onClick={() => handleSwitchRoom(t)}
                      className={`p-3 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                        isCurrent 
                          ? 'bg-purple-600/20 border-purple-500 text-white ring-1 ring-purple-500/50' 
                          : isBuyerBroadcast
                          ? 'bg-rose-500/10 border-rose-500/40 text-slate-300 hover:border-rose-500'
                          : 'bg-white/5 border-white/10 text-slate-300 hover:border-white/20'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="relative shrink-0">
                          <img 
                            src={getTikTokAvatar(t.channelHandle, t.channelAvatar)} 
                            alt="" 
                            className="w-10 h-10 rounded-full object-cover ring-1 ring-white/20" 
                          />
                          <span className="absolute -bottom-0.5 -right-0.5 px-1 py-0.2 rounded-full bg-rose-600 text-white text-[7px] font-black font-mono">
                            LIVE
                          </span>
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-xs text-white truncate max-w-[140px]">{t.channelName}</span>
                            {isBuyerBroadcast && (
                              <span className="px-1.5 py-0.2 rounded bg-rose-600/30 text-rose-300 text-[8px] font-mono font-bold border border-rose-500/40">
                                GÓI ĐANG CHẠY
                              </span>
                            )}
                          </div>
                          <p className="text-[10px] text-slate-400 truncate max-w-[180px]">{t.roomTitle}</p>
                          <div className="text-[9px] text-slate-500 font-mono mt-0.5 flex items-center gap-2">
                            <span className="text-rose-400 font-bold">{t.currentViewers.toLocaleString()} mắt xem</span>
                            <span>•</span>
                            <span className="text-neonGold font-bold">+{resolveLivestreamTaskBreakdown(t).rewardPerMinute.toLocaleString()} Xu/p</span>
                          </div>
                        </div>
                      </div>

                      <div className="shrink-0">
                        {isCurrent ? (
                          <span className="px-2.5 py-1 rounded-lg bg-purple-500 text-white font-mono font-bold text-[10px]">
                            Đang Xem
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-slate-300 font-mono text-[10px]">
                            Vào Xem
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ANTI-BOT CAPTCHA POPUP MODAL (Chỉ hiện khi cần xác thực) */}

          {/* ANTI-BOT CAPTCHA POPUP MODAL */}
          {showCaptcha && (
            <div 
              className="absolute inset-x-4 top-24 z-40 p-4 rounded-3xl bg-black/95 backdrop-blur-xl border border-rose-500/50 shadow-2xl text-center space-y-3 animate-in zoom-in-95 duration-200"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="inline-flex p-2 rounded-2xl bg-rose-500/20 text-rose-400">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <div>
                <h4 className="font-bold text-white text-sm">Xác Thực Người Thật Xem Live</h4>
                <p className="text-xs text-slate-300 mt-0.5">
                  Vui lòng chạm vào biểu tượng: <strong className="text-neonGold text-base">"{targetCaptchaIcon.name}" {targetCaptchaIcon.icon}</strong>
                </p>
              </div>

              <div className="text-[11px] text-slate-400 font-mono">
                Thời gian còn lại: <span className="text-rose-400 font-bold">{captchaSecondsLeft}s</span>
              </div>

              <div className="grid grid-cols-4 gap-2 pt-1">
                {[
                  { id: 'gift', name: 'Hộp Quà', icon: '🎁' },
                  { id: 'gem', name: 'Kim Cương', icon: '💎' },
                  { id: 'fire', name: 'Ngọn Lửa', icon: '🔥' },
                  { id: 'rocket', name: 'Tên Lửa', icon: '🚀' }
                ].map((btn) => (
                  <button
                    key={btn.id}
                    onClick={() => handleSolveCaptcha(btn.id)}
                    className="p-3 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/10 text-xl font-bold transition-all active:scale-90 flex flex-col items-center gap-1 cursor-pointer"
                  >
                    <span>{btn.icon}</span>
                    <span className="text-[9px] text-slate-300 font-mono">{btn.name}</span>
                  </button>
                ))}
              </div>

              <p className="text-[9px] text-slate-400">
                Bảo vệ người mua gói 0% bot • Xác thực tương tác thật để giữ quyền nhận đủ 40% Xu!
              </p>
            </div>
          )}



          {/* REAL-TIME AUDIENCE ANALYTICS DRAWER */}
          {showStatsDrawer && (
            <div 
              className="absolute inset-x-0 top-0 bottom-16 z-30 bg-[#090C16]/95 backdrop-blur-xl p-4 overflow-y-auto border-b border-white/10 space-y-3.5 text-left"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between pb-2 border-b border-white/10">
                <div className="flex items-center gap-2">
                  <BarChart3 className="h-4 w-4 text-cyan-400" />
                  <span className="font-bold text-white text-xs font-mono">BÁO CÁO MẮT XEM THỜI GIAN THỰC</span>
                </div>
                <button
                  onClick={() => setShowStatsDrawer(false)}
                  className="p-1 rounded-lg bg-white/10 text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* 3 Metric Cards */}
              <div className="grid grid-cols-3 gap-2 text-center text-[10px] font-mono">
                <div className="p-2 rounded-xl bg-white/5 border border-white/10">
                  <div className="text-slate-400">Mắt Xem Thật</div>
                  <div className="text-sm font-black text-rose-400 mt-0.5">
                    {(activeLiveTask.currentViewers + totalMinutesWatched * 14).toLocaleString()}
                  </div>
                </div>

                <div className="p-2 rounded-xl bg-white/5 border border-white/10">
                  <div className="text-slate-400">Tỷ Lệ Giữ Chân</div>
                  <div className="text-sm font-black text-emerald-400 mt-0.5">99.6%</div>
                </div>

                <div className="p-2 rounded-xl bg-white/5 border border-white/10">
                  <div className="text-slate-400">Tổng Lượt Tim</div>
                  <div className="text-sm font-black text-amber-400 mt-0.5">
                    {(tapsCount * 25 + 4200).toLocaleString()}
                  </div>
                </div>
              </div>

              {/* Verified Audience List */}
              <div className="space-y-1.5">
                <div className="text-[10px] font-mono text-slate-400 uppercase">
                  Danh sách người xem thật đang kết nối:
                </div>
                <div className="space-y-1">
                  {activeWatchers.map((w) => (
                    <div key={w.id} className="p-2 rounded-xl bg-black/40 border border-white/5 flex items-center justify-between text-[10px] font-mono">
                      <div className="flex items-center gap-2">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                        <span className="text-white font-bold">{w.name}</span>
                        <span className="text-slate-500">({w.device})</span>
                      </div>
                      <div className="flex items-center gap-2 text-slate-400">
                        <span>Đã xem {w.watchMins}</span>
                        <span className="px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-400 text-[9px]">
                          {w.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* UNIFIED SINGLE TOP HEADER OVERLAY: Safe Area Notch / Dynamic Island */}
        <div className="absolute top-0 inset-x-0 z-30 bg-gradient-to-b from-black/90 via-black/40 to-transparent pt-[max(env(safe-area-inset-top,0px),0.75rem)] px-2 pb-2 flex items-center justify-between gap-1.5 pointer-events-none">
          {/* Avatar & Channel Info */}
          <div className="flex items-center gap-1.5 min-w-0 bg-black/75 backdrop-blur-md px-2 py-1 rounded-full border border-white/15 pointer-events-auto">
            <img
              src={getTikTokAvatar(activeLiveTask.channelHandle, activeLiveTask.channelAvatar)}
              alt=""
              onError={(e) => {
                const clean = (activeLiveTask.channelHandle || '').replace(/^@+/, '');
                e.currentTarget.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(clean || 'Live')}&background=E11D48&color=fff&bold=true`;
              }}
              className="h-6 w-6 rounded-full object-cover ring-1 ring-rose-500 shrink-0"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1">
                <span className="font-bold text-white text-[10px] truncate max-w-[90px] sm:max-w-[110px]">
                  {activeLiveTask.channelHandle || activeLiveTask.channelName}
                </span>
                <span className="px-1 py-0.2 rounded bg-rose-600 text-white text-[7px] font-black font-mono animate-pulse">
                  LIVE
                </span>
              </div>
            </div>
            {/* Nút Follow Kênh Live (Mở khóa mặc định tới khi đối soát & cộng Xu thật) */}
            <button
              type="button"
              disabled={claimedFollowReward}
              onClick={handleLiveFollow}
              className={`px-2 py-0.5 rounded-full text-[9px] font-mono font-bold transition-all shadow ${
                claimedFollowReward
                  ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 cursor-not-allowed'
                  : 'bg-rose-600 hover:bg-rose-500 text-white animate-pulse cursor-pointer'
              }`}
            >
              {claimedFollowReward ? `✓ Đã ${actionFollowName}` : `+ ${actionFollowName} (+${TASK_ACTION_REWARDS.FOLLOW})`}
            </button>
          </div>

          {/* Unified Controls: Tạm Dừng/Phát Tiếp, Bật/Tắt Âm Thanh & Nút Đóng */}
          <div className="flex items-center gap-1 shrink-0 pointer-events-auto">
            {/* Nút Tạm Dừng / Tiếp Tục (Dừng phát -> Dừng đồng hồ ngay!) */}
            <button
              type="button"
              onClick={togglePlayLive}
              className={`py-1 px-2 rounded-full backdrop-blur-md border transition-transform active:scale-95 cursor-pointer shadow-lg flex items-center gap-1 ${
                isPlaying
                  ? 'bg-black/75 text-white border-white/20 hover:bg-white/20'
                  : 'bg-amber-500/35 text-amber-200 border-amber-400 animate-pulse'
              }`}
              title={isPlaying ? 'Tạm dừng phát (Đồng hồ sẽ dừng)' : 'Tiếp tục xem Live'}
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-amber-200" />}
              <span className="text-[10px] font-mono font-bold whitespace-nowrap">
                {isPlaying ? 'Dừng' : 'Tiếp'}
              </span>
            </button>
            {/* Nút Bật/Tắt Âm Thanh */}
            <button
              type="button"
              onClick={() => {
                const next = !isMuted;
                setIsMuted(next);
                showToast(next ? '🔇 Đã tắt tiếng phiên live' : '🔊 Đã bật âm thanh livestream sống động');
              }}
              className={`py-1 px-2.5 rounded-full backdrop-blur-md border transition-transform active:scale-95 cursor-pointer shadow-lg flex items-center gap-1.5 ${
                isMuted 
                  ? 'bg-rose-500/30 text-rose-300 border-rose-500/50 hover:bg-rose-500/40' 
                  : 'bg-emerald-500/25 text-emerald-300 border-emerald-500/50 hover:bg-emerald-500/35'
              }`}
              title={isMuted ? 'Bấm để Bật Âm Thanh Live' : 'Bấm để Tắt Tiếng'}
            >
              {isMuted ? <VolumeX className="w-3.5 h-3.5 text-rose-300" /> : <Volume2 className="w-3.5 h-3.5 text-emerald-300 animate-pulse" />}
              <span className="text-[10px] font-mono font-bold whitespace-nowrap">
                {isMuted ? 'Bật tiếng' : 'Tắt tiếng'}
              </span>
            </button>

            {/* Nút Đóng */}
            <button
              onClick={closeLiveRunner}
              className="p-1 rounded-full bg-black/75 hover:bg-white/20 backdrop-blur-md border border-white/15 text-slate-400 hover:text-white transition-colors cursor-pointer"
              title="Đóng phiên live"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* BADGE TÀI KHOẢN THỰC HIỆN NHIỆM VỤ THEO NỀN TẢNG (CHỐNG DÙNG SAI TÀI KHOẢN) */}
        <div className="absolute top-[max(env(safe-area-inset-top,0px),3rem)] inset-x-2 z-30 px-3 py-1 rounded-2xl bg-black/85 border border-cyan-500/40 backdrop-blur-md flex items-center justify-between text-xs shadow-lg pointer-events-auto">
          {(liveRunnerIsPreview || activeLiveTask.id.startsWith('preview_live_')) && (
            <span className="mr-2 px-2 py-0.5 rounded-full bg-amber-500/25 border border-amber-400/50 text-amber-200 text-[9px] font-mono font-black shrink-0">
              👁️ XEM THỬ LIVE
            </span>
          )}
          <div className="flex items-center gap-1.5 min-w-0">
            <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold tracking-wider uppercase ${
              taskPlatform === 'youtube' ? 'bg-red-600 text-white' :
              taskPlatform === 'facebook' ? 'bg-blue-600 text-white' :
              'bg-zinc-800 text-pink-400 border border-pink-500/40'
            }`}>
              {platformDisplayName}
            </span>
            <span className="text-[10px] text-zinc-300 truncate">
              Tài khoản: <strong className={isAccountConnected ? "text-emerald-400 font-mono font-bold" : "text-rose-400 font-mono font-bold"}>{performerAccount}</strong>
            </span>
          </div>
          {!isAccountConnected ? (
            <button
              onClick={(e) => { e.stopPropagation(); openConnect(taskPlatform); }}
              className="px-2 py-0.5 rounded-full bg-rose-600 hover:bg-rose-500 text-white text-[9px] font-bold shrink-0 animate-pulse cursor-pointer shadow"
            >
              Kết nối ngay
            </button>
          ) : (
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); handleCompensateLive(); }}
              className="px-2.5 py-0.5 rounded-full bg-gradient-to-r from-emerald-500 to-cyan-500 text-slate-950 text-[9px] font-black shrink-0 cursor-pointer shadow flex items-center gap-1 hover:brightness-110 active:scale-95"
              title={`Mở thẳng sang ${platformDisplayName} để tính 100% mắt xem thật — xong quay lại tab AVA Follow là tự cộng phút!`}
            >
              <span>Xem Trên {platformDisplayName}</span>
              <ExternalLink className="w-2.5 h-2.5" />
            </button>
          )}
        </div>

        {/* MISSION COMPLETE BANNER OR BOTTOM WATCH PROGRESS & CHAT BAR (OVERLAY TRÊN VIDEO) */}
        <div className="absolute bottom-0 inset-x-0 z-30 pointer-events-auto">
          {isTargetReached ? (
            <div className="p-3.5 bg-gradient-to-r from-emerald-950/95 via-slate-900/95 to-purple-950/95 backdrop-blur-md border-t border-emerald-500/40 flex items-center justify-between gap-3 animate-in slide-in-from-bottom duration-300">
              <div className="text-left">
                <div className="text-xs font-black text-emerald-400 flex items-center gap-1.5 font-display">
                  <Sparkles className="h-4 w-4 text-neonGold" />
                  <span>ĐÃ ĐẠT ĐỊNH MỨC {targetMinutes < 1 ? `${Math.round(targetMinutes * 60)} GIÂY` : `${targetMinutes} PHÚT`}!</span>
                </div>
                <div className="text-[10px] text-slate-300 font-mono">
                  Tổng nhận: +{minuteEarnedCoins.toLocaleString()} Xu (đúng 40% quỹ gói) • Mở khóa Live mới
                </div>
              </div>

              <button
                onClick={handleFinishMission}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:opacity-95 text-black font-black text-xs font-mono shadow-lg shadow-emerald-500/20 shrink-0 cursor-pointer"
              >
                Hoàn Tất Phiên Live
              </button>
            </div>
          ) : (
            <div className="p-2.5 bg-[#0B0E17]/95 backdrop-blur-md border-t border-white/10 space-y-2">
              {/* WATCH PROGRESS BAR AT THE BOTTOM (GỌN GÀNG, ĐẸP MẮT) */}
              <div className="px-1 py-1 space-y-1">
                <div className="flex items-center justify-between text-[10px] font-mono">
                  <span className="text-slate-300 flex items-center gap-1">
                    <Clock className="h-3 w-3 text-rose-400" />
                    <span>
                      Tiến độ:{' '}
                      <strong className="text-white">
                        {targetMinutes < 1
                          ? `${Math.max(0, stepSecondsLength - secondsInMinute)}/${stepSecondsLength}s`
                          : `${totalMinutesWatched}/${totalStepsRequired} phút`}
                      </strong>
                    </span>
                  </span>
                  <span className="text-neonGold font-bold">
                    +{baseRewardPerMinute.toLocaleString()} Xu/{targetMinutes < 1 ? 'lượt' : 'phút'} • Còn {secondsInMinute}s
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-rose-500 via-purple-500 to-emerald-400 transition-all duration-300"
                    style={{ width: `${Math.min(100, ((totalMinutesWatched * stepSecondsLength + (stepSecondsLength - secondsInMinute)) / (totalStepsRequired * stepSecondsLength)) * 100)}%` }}
                  />
                </div>
              </div>

              {/* THANH TƯƠNG TÁC LIVE ĐÃ MỞ KHÓA + COMBO 3-4 NHIỆM VỤ CÙNG LÚC */}
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                <button
                  type="button"
                  disabled={claimedFollowReward}
                  onClick={handleLiveFollow}
                  className={`px-2.5 py-1.5 rounded-xl text-[10px] font-mono font-bold border transition-all whitespace-nowrap shrink-0 flex items-center gap-1 ${
                    claimedFollowReward
                      ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300 cursor-not-allowed'
                      : 'bg-rose-600/25 hover:bg-rose-600/40 border-rose-500/50 text-rose-200 cursor-pointer'
                  }`}
                >
                  {claimedFollowReward ? `✓ Đã ${actionFollowName}` : `👥 ${actionFollowName} (+${TASK_ACTION_REWARDS.FOLLOW})`}
                </button>
                <button
                  type="button"
                  disabled={claimedHeartReward}
                  onClick={handleLiveHeartAction}
                  className={`px-2.5 py-1.5 rounded-xl text-[10px] font-mono font-bold border transition-all whitespace-nowrap shrink-0 flex items-center gap-1 ${
                    claimedHeartReward
                      ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300 cursor-not-allowed'
                      : 'bg-pink-600/25 hover:bg-pink-600/40 border-pink-500/50 text-pink-200 cursor-pointer'
                  }`}
                >
                  <Heart className="w-3 h-3" />
                  <span>{claimedHeartReward ? '✓ Đã Thích' : `${isYouTube || isFacebook ? 'Thích' : 'Thả Tim'} (+${TASK_ACTION_REWARDS.LIVE_HEART_TAP})`}</span>
                </button>
                <button
                  type="button"
                  disabled={claimedShareReward}
                  onClick={handleShareLive}
                  className={`px-2.5 py-1.5 rounded-xl text-[10px] font-mono font-bold border transition-all whitespace-nowrap shrink-0 flex items-center gap-1 ${
                    claimedShareReward
                      ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300 cursor-not-allowed'
                      : 'bg-cyan-600/25 hover:bg-cyan-600/40 border-cyan-500/50 text-cyan-200 cursor-pointer'
                  }`}
                >
                  <Share2 className="w-3 h-3" />
                  <span>{claimedShareReward ? '✓ Đã Chia Sẻ' : `Chia Sẻ (+${TASK_ACTION_REWARDS.LIVE_SHARE})`}</span>
                </button>
                {(!claimedFollowReward || !claimedHeartReward || !claimedCommentReward || (!claimedShareReward && !isYouTube)) && (
                  <button
                    type="button"
                    onClick={handleOpenLiveBatchCombo}
                    className="px-2.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-500/30 to-orange-500/30 hover:from-amber-500/45 hover:to-orange-500/45 border border-amber-400/60 text-amber-200 text-[10px] font-mono font-black whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1 shadow"
                    title="Làm nhiều nhiệm vụ Follow + Tim + Bình luận cùng 1 lần mở tab và đối soát 1 nút"
                  >
                    <Sparkles className="w-3 h-3 text-amber-300" />
                    <span>Combo Live 3-4 NV</span>
                  </button>
                )}
              </div>

              {/* Gợi ý bình luận mẫu theo ngữ cảnh phiên Live (Bán hàng / Tương tác) */}
              {activeLiveTask && (
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                  {getContextualComments({
                    platform: taskPlatform as 'tiktok' | 'youtube' | 'facebook',
                    title: activeLiveTask.roomTitle,
                    isLive: true,
                    channelHandle: activeLiveTask.channelHandle
                  }).map((cmt, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setInputMsg(cmt)}
                      className="px-2 py-1 rounded-lg bg-white/5 hover:bg-cyan-500/20 text-slate-300 hover:text-cyan-300 border border-white/10 text-[10px] font-mono whitespace-nowrap transition-all cursor-pointer shrink-0"
                    >
                      💬 {cmt.length > 42 ? cmt.slice(0, 42) + '…' : cmt}
                    </button>
                  ))}
                </div>
              )}

              {/* Custom Input Chat Form */}
              <form onSubmit={handleSendChat} className="flex items-center gap-2">
                <input
                  type="text"
                  value={inputMsg}
                  onChange={(e) => setInputMsg(e.target.value)}
                  placeholder="Nhập bình luận gửi vào phiên live..."
                  className="flex-1 bg-black/50 border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 font-sans"
                />
                <button
                  type="submit"
                  className="p-2 rounded-xl bg-cyan-600 text-white hover:bg-cyan-500 transition-all shrink-0 cursor-pointer"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
