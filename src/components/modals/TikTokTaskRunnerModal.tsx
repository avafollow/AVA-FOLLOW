import React, { useState, useEffect, useRef } from 'react';
import { 
  X, 
  Heart, 
  MessageCircle, 
  MessageSquare,
  Share2, 
  UserPlus, 
  UserCheck, 
  Sparkles, 
  Clock, 
  CheckCircle2, 
  Flame, 
  ExternalLink,
  Coins,
  ShieldCheck,
  Play, 
  Pause,
  Zap,
  Music,
  Wifi,
  Battery,
  Check,
  Send,
  Volume2,
  VolumeX
} from 'lucide-react';
import { useTikTokApp } from '../../context/TikTokAppContext';
import { TASK_ACTION_REWARDS } from '../../types';
import {
  parseMediaUrl,
  getPlatformAvatar,
  resolveRealMediaChannelMeta,
  getCachedMediaChannelMeta,
  isGenericPlaceholderHandle,
  type ResolvedMediaChannelMeta
} from '../../data/videoSources';
import {
  TikTokVideoEmbedPlayer,
  YouTubeEmbedPlayer,
  FacebookEmbedPlayer,
  DirectVideoPlayer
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
  applyFraudPenalty,
  triggerCascadingTaskLockout,
  getFollowedChannelsByUser,
  createFollowCommitment,
  reportUnfollowViolation
} from '../../services/antiFraudEngine';
import {
  hasPermanentActionCompletion,
  inspectLiveTargetStatus,
  runDualAiAndBotVerification,
  runDualAiBatchVerification,
  type DualAiConsensusResult,
  type DualAiBatchResult,
  type LiveTargetActionStatus
} from '../../services/aiVerificationAgent';
import {
  StoppedTimerFrame,
  LiveChannelStatusPills,
  DualAiVerificationOverlay
} from '../common/TaskAiVerificationHud';
import type { PreparedEvidenceScreenshot } from '../../services/evidenceScreenshotService';
import { PlatformConnectGuardBanner } from '../common/PlatformConnectGuardBanner';
import { getContextualComments, validateRealCommentContent } from '../../utils/smartComments';
import { openDirectFacebookShareWindow } from '../../utils/facebookShareHelper';
import { launchPlatformExternalTab, resolvePlatformActionUrl } from '../../utils/platformNavigation';
import { resolveLockedPerformerIdentity } from '../../utils/accountWallets';

export const TikTokTaskRunnerModal: React.FC = () => {
  const { 
    runnerTask, 
    isRunnerOpen, 
    closeRunner, 
    completeTask, 
    claimTaskAction, 
    openShareModal, 
    openFeedRunner,
    user,
    openConnect,
    userCompletedActions,
    showToast,
    isChannelFollowed,
    syncDiscoveredFollowedChannel,
    triggerImmediateFraudAlert,
    refreshAiVerificationLedger,
    autoActivatePlatformAccountForTask,
    revokeCanceledTaskAction
  } = useTikTokApp();

  const previousCompletion = runnerTask ? userCompletedActions[runnerTask.id] : undefined;

  const [timeLeft, setTimeLeft] = useState<number>(15);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [isMuted, setIsMuted] = useState<boolean>(true);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const mediaInfo = runnerTask ? parseMediaUrl(runnerTask.targetUrl || runnerTask.videoPreviewUrl || '', runnerTask.channelHandle) : null;
  const isYouTube = Boolean(runnerTask?.platform === 'youtube' || (mediaInfo?.isYouTube && mediaInfo?.youtubeId));
  const isFacebook = Boolean(runnerTask?.platform === 'facebook' || mediaInfo?.isFacebook);
  const taskPlatform = runnerTask?.platform || (isYouTube ? 'youtube' : isFacebook ? 'facebook' : 'tiktok');
  const platformDisplayName = isYouTube ? 'YouTube' : isFacebook ? 'Facebook' : 'TikTok';

  // Tự động tra cứu Tên Kênh THẬT & Logo Kênh THẬT cho task hiện tại
  const [resolvedTaskMeta, setResolvedTaskMeta] = useState<ResolvedMediaChannelMeta | null>(null);
  useEffect(() => {
    let active = true;
    setResolvedTaskMeta(null);
    const rawLink = runnerTask?.targetUrl || runnerTask?.videoPreviewUrl || '';
    if (!isRunnerOpen || !rawLink || (!rawLink.startsWith('http://') && !rawLink.startsWith('https://'))) return;
    const cached = getCachedMediaChannelMeta(rawLink);
    if (cached) {
      setResolvedTaskMeta(cached);
      return;
    }
    resolveRealMediaChannelMeta(rawLink)
      .then((meta) => {
        if (active && meta) setResolvedTaskMeta(meta);
      })
      .catch(() => {});
    return () => { active = false; };
  }, [isRunnerOpen, runnerTask?.id, runnerTask?.targetUrl, runnerTask?.videoPreviewUrl]);

  const effectiveTaskChannelName =
    resolvedTaskMeta?.channelName ||
    (!isGenericPlaceholderHandle(runnerTask?.channelName) ? runnerTask?.channelName : null) ||
    (!isGenericPlaceholderHandle(runnerTask?.channelHandle) ? runnerTask?.channelHandle : null) ||
    (isYouTube ? 'Kênh YouTube' : isFacebook ? 'Fanpage Facebook' : 'Kênh TikTok');
  const effectiveTaskChannelHandle =
    resolvedTaskMeta?.channelHandle ||
    (!isGenericPlaceholderHandle(runnerTask?.channelHandle) ? runnerTask?.channelHandle : effectiveTaskChannelName);
  const effectiveTaskAvatar =
    resolvedTaskMeta?.channelAvatar ||
    (runnerTask?.channelAvatar && !runnerTask.channelAvatar.includes('unsplash.com') && !runnerTask.channelAvatar.includes('creator_vietnam') ? runnerTask.channelAvatar : null) ||
    getPlatformAvatar(taskPlatform, effectiveTaskChannelHandle);
  const actionFollowName = isYouTube ? 'Đăng ký Kênh' : isFacebook ? 'Theo dõi Trang' : 'Follow Kênh';
  const actionLikeName = isYouTube ? 'Thích Video' : isFacebook ? 'Thích Bài Viết' : 'Thả Tim Video';
  const actionCommentName = isYouTube ? 'Bình luận Video' : isFacebook ? 'Bình luận Bài Viết' : 'Bình luận Video';
  const isTikTokEmbed = Boolean(mediaInfo?.isTikTok && mediaInfo?.videoId);

  const togglePlay = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (!videoRef.current) {
      setIsPlaying(prev => !prev);
      return;
    }
    if (videoRef.current.paused) {
      videoRef.current.play().then(() => setIsPlaying(true)).catch(() => {
        if (videoRef.current) {
          videoRef.current.muted = true;
          setIsMuted(true);
          videoRef.current.play().then(() => setIsPlaying(true)).catch(() => {});
        }
      });
    } else {
      videoRef.current.pause();
      setIsPlaying(false);
    }
  };
  
  // Track claimed actions for this specific video session (Idempotent 1 time only)
  const [claimedActions, setClaimedActions] = useState<{
    follow: boolean;
    like: boolean;
    comment: boolean;
    share: boolean;
    watch: boolean;
  }>({
    follow: false,
    like: false,
    comment: false,
    share: false,
    watch: false
  });

  const [selectedComment, setSelectedComment] = useState<string>('');
  const [customComment, setCustomComment] = useState<string>('');
  const [showCommentSheet, setShowCommentSheet] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [floatingHearts, setFloatingHearts] = useState<{ id: number; x: number; y: number }[]>([]);
  
  const lastTapRef = useRef<number>(0);

  useEffect(() => {
    if (isRunnerOpen && runnerTask) {
      const baseTaskId = runnerTask.id.replace(/^cross_/, '');
      const prev =
        userCompletedActions[runnerTask.id] ||
        userCompletedActions[baseTaskId] ||
        userCompletedActions[`cross_${baseTaskId}`];
      const permParams = {
        userEmail: user?.email || '',
        performerHandle: performerAccount,
        taskId: runnerTask.id,
        platform: taskPlatform as BotTaskPlatform,
        targetHandle: runnerTask.channelHandle,
        targetUrl: runnerTask.targetUrl || '',
        userCompletedActions
      };
      const hasPaidPrev = Boolean(
        prev && ((prev as any).totalCoinsEarned > 0 || Boolean((prev as any).verifiedProofHash))
      );
      const isFollowedPerm = Boolean(
        (hasPaidPrev && prev?.followed) ||
        isChannelFollowed(runnerTask.channelHandle) ||
        hasPermanentActionCompletion({ ...permParams, action: 'follow' })
      );
      const isLikedPerm = Boolean((hasPaidPrev && prev?.liked) || hasPermanentActionCompletion({ ...permParams, action: 'like' }));
      const isCommentedPerm = Boolean((hasPaidPrev && prev?.commented) || hasPermanentActionCompletion({ ...permParams, action: 'comment' }));
      const isSharedPerm = Boolean((hasPaidPrev && prev?.shared) || hasPermanentActionCompletion({ ...permParams, action: 'share' }));
      const isWatchedPerm = Boolean((hasPaidPrev && prev?.viewed) || hasPermanentActionCompletion({ ...permParams, action: 'watch' }));
      setTimeLeft(isWatchedPerm ? 0 : 15);
      setIsPlaying(true);
      setClaimedActions({
        follow: isFollowedPerm,
        like: isLikedPerm,
        comment: isCommentedPerm,
        share: isSharedPerm,
        watch: isWatchedPerm
      });
      setSelectedComment('');
      setCustomComment('');
      setShowCommentSheet(false);
      setIsSubmitting(false);
      setFloatingHearts([]);

      if (videoRef.current && !isYouTube) {
        videoRef.current.defaultMuted = true;
        videoRef.current.muted = isMuted;
        videoRef.current.playsInline = true;
        videoRef.current.currentTime = 0;
        const p = videoRef.current.play();
        if (p !== undefined) {
          p.then(() => setIsPlaying(true)).catch(() => {
            if (videoRef.current) {
              videoRef.current.muted = true;
              setIsMuted(true);
              videoRef.current.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
            } else {
              setIsPlaying(false);
            }
          });
        }
      }
    }
  }, [isRunnerOpen, runnerTask, userCompletedActions, isMuted, isYouTube]);

  const [isTabInactive, setIsTabInactive] = useState<boolean>(false);
  const [pendingFraudAction, setPendingFraudAction] = useState<'watch' | 'follow' | 'like' | 'comment' | 'share' | 'combo' | null>(null);
  const [pendingBatchActions, setPendingBatchActions] = useState<('follow' | 'like' | 'comment' | 'share')[]>([]);
  const [pendingActionStartTime, setPendingActionStartTime] = useState<number>(0);
  const [pendingRequiredPlatformMs, setPendingRequiredPlatformMs] = useState<number>(3500);
  const [pendingCommentText, setPendingCommentText] = useState<string>('');
  const [pendingCountdownMs, setPendingCountdownMs] = useState<number>(0);
  const [pendingAwaySec, setPendingAwaySec] = useState<number>(0);
  const [pendingTabLeftCount, setPendingTabLeftCount] = useState<number>(0);
  const [pendingVisitCount, setPendingVisitCount] = useState<number>(0);
  const [isPendingVerifying, setIsPendingVerifying] = useState<boolean>(false);
  const [reconcileWaitSec, setReconcileWaitSec] = useState<number>(0);
  const [failedAtVisitCount, setFailedAtVisitCount] = useState<number | null>(null);
  const [dualAiConsensus, setDualAiConsensus] = useState<DualAiConsensusResult | null>(null);
  const [dualAiBatchReport, setDualAiBatchReport] = useState<DualAiBatchResult | null>(null);
  const [evidenceProofImage, setEvidenceProofImage] = useState<string | null>(null);
  const [evidenceProofMeta, setEvidenceProofMeta] = useState<PreparedEvidenceScreenshot | null>(null);
  const [liveTargetStatus, setLiveTargetStatus] = useState<LiveTargetActionStatus>({
    followed: false,
    liked: false,
    commented: false,
    shared: false,
    watched: false,
    sourceLabel: 'Đang kiểm tra...',
    checkedAt: ''
  });
  const pendingBotTokenRef = useRef<string | undefined>(undefined);
  const botSnapshotPromiseRef = useRef<Promise<string | undefined> | null>(null);
  const actionTabTrackerRef = useRef<TabVisibilityTracker>(new TabVisibilityTracker());
  const taskTelemetryRef = useRef<TelemetryCollector>(new TelemetryCollector());
  const watchBotTokenRef = useRef<string | undefined>(undefined);
  const prewarmedTaskSnapRef = useRef<{ key: string; token: string; ts: number } | null>(null);
  const watchBotPromiseRef = useRef<Promise<string | undefined> | null>(null);
  const activeWatchSecondsRef = useRef<number>(0);
  const watchTapsCountRef = useRef<number>(0);
  const idleWatchSecondsRef = useRef<number>(0);

  // Lấy chính xác DUY NHẤT tài khoản đang làm nhiệm vụ đã kết nối cho Gmail hiện tại
  const lockedPerformerIdentity = resolveLockedPerformerIdentity(user, taskPlatform as 'tiktok' | 'facebook' | 'youtube');
  const performerAccount = lockedPerformerIdentity.handle;
  const isAccountConnected = lockedPerformerIdentity.connected;

  // Khởi tạo Bot kiểm soát phiên Xem 15s khi mở task & tự đồng bộ tài khoản phần mềm với đúng nền tảng nhiệm vụ
  useEffect(() => {
    if (!isRunnerOpen || !runnerTask) return;
    if (isAccountConnected && user?.activeWalletPlatform !== taskPlatform) {
      autoActivatePlatformAccountForTask(taskPlatform as 'tiktok' | 'facebook' | 'youtube', { silent: true });
    }
    if (!isAccountConnected) return;
    activeWatchSecondsRef.current = 0;
    watchTapsCountRef.current = 0;
    idleWatchSecondsRef.current = 0;
    watchBotTokenRef.current = undefined;
    prewarmedTaskSnapRef.current = null;
    startBotTaskSession({
      platform: taskPlatform as BotTaskPlatform,
      action: 'combo',
      taskId: runnerTask.id,
      userHandle: performerAccount,
      userEmail: user?.email || '',
      targetHandle: runnerTask.channelHandle,
      targetUrl: runnerTask.targetUrl || '',
      requiredSeconds: 15
    }).then((s) => {
      if (s.ok && s.verificationToken) {
        prewarmedTaskSnapRef.current = { key: `${runnerTask.id}:${taskPlatform}:${performerAccount}`, token: s.verificationToken, ts: Date.now() };
      }
    }).catch(() => {});
    watchBotPromiseRef.current = startBotTaskSession({
      platform: taskPlatform as BotTaskPlatform,
      action: 'watch',
      taskId: runnerTask.id,
      userHandle: performerAccount,
      userEmail: user?.email || '',
      targetHandle: runnerTask.channelHandle,
      targetUrl: runnerTask.targetUrl || '',
      requiredSeconds: 15
    }).then((s) => {
      if (s.ok && s.verificationToken) {
        watchBotTokenRef.current = s.verificationToken;
        return s.verificationToken;
      }
      return undefined;
    });
  }, [isRunnerOpen, runnerTask?.id, isAccountConnected, taskPlatform, performerAccount]);

  // Lắng nghe trạng thái Tab (chỉ đóng băng khi document.hidden, KHÔNG đóng băng khi chạm vào iframe video)
  useEffect(() => {
    if (!isRunnerOpen) return;
    const handleVisibilityChange = () => {
      const isHidden = typeof document !== 'undefined' && document.hidden;
      setIsTabInactive(isHidden);
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', handleVisibilityChange);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleVisibilityChange);
    };
  }, [isRunnerOpen]);

  // Kiểm tra trạng thái Đã/Chưa Follow, Thả Tim, Bình Luận, Chia Sẻ trực tiếp từ AI Agent + Bot + Nền tảng
  useEffect(() => {
    if (!isRunnerOpen || !runnerTask) return;
    let active = true;
    inspectLiveTargetStatus({
      taskId: runnerTask.id,
      platform: taskPlatform as BotTaskPlatform,
      targetHandle: runnerTask.channelHandle,
      targetUrl: runnerTask.targetUrl || '',
      userEmail: user?.email,
      performerHandle: performerAccount,
      performerAliases: lockedPerformerIdentity.aliases,
      userCompletedActions,
      followedChannels: getFollowedChannelsByUser(performerAccount),
      queryRemoteApi: isAccountConnected
    }).then((st) => {
      if (!active) return;
      if (st.remoteFollowChecked && st.remoteFollowed === true) {
        syncDiscoveredFollowedChannel(taskPlatform as any, runnerTask.channelHandle, runnerTask.targetUrl);
      }
      if (st.followRevokedBreach && runnerTask.channelHandle) {
        revokeCanceledTaskAction(
          runnerTask.id || runnerTask.channelHandle,
          'follow',
          `🚨 Phát hiện tài khoản [${performerAccount}] đã tự ý HỦY Follow/Đăng Ký kênh ${runnerTask.channelHandle}! Thu hồi Xu và khóa vĩnh viễn kênh này trên tài khoản.`
        );
        reportUnfollowViolation(performerAccount, runnerTask.channelHandle, 'follow', user?.email);
      }
      const keepFollowLocked = Boolean(st.followed || st.permanentFollowLocked || st.followRevokedBreach || claimedActions.follow || isChannelFollowed(runnerTask.channelHandle, runnerTask.targetUrl, taskPlatform as any));
      const unlockLike = st.remoteLikeChecked && st.remoteLiked === false;
      if (unlockLike) {
        setClaimedActions(prev => ({
          ...prev,
          like: false
        }));
      }
      setLiveTargetStatus({
        ...st,
        followed: keepFollowLocked,
        liked: unlockLike ? false : Boolean(st.liked || claimedActions.like),
        commented: Boolean(st.commented || claimedActions.comment),
        shared: Boolean(st.shared || claimedActions.share),
        watched: Boolean(st.watched || claimedActions.watch)
      });
    });
    return () => { active = false; };
  }, [isRunnerOpen, runnerTask?.id, taskPlatform, user?.email, userCompletedActions, isAccountConnected, claimedActions]);

  // Đồng hồ tính thời gian TỪ LÚC CHUYỂN TAB sang nền tảng (Wall-clock chuẩn, KHÔNG tính khi ngồi trên Feed/Modal)
  useEffect(() => {
    if (!pendingFraudAction || !pendingActionStartTime) {
      setPendingCountdownMs(0);
      setPendingAwaySec(0);
      setPendingTabLeftCount(0);
      setPendingVisitCount(0);
      setDualAiConsensus(null);
      setReconcileWaitSec(0);
      setFailedAtVisitCount(null);
      actionTabTrackerRef.current.setOnUpdate(null);
      taskTelemetryRef.current.stop();
      return;
    }
    taskTelemetryRef.current.start();
    const tick = () => {
      const stats = actionTabTrackerRef.current.getStats();
      const remainingMs = stats.tabLeftCount >= 1
        ? Math.max(0, pendingRequiredPlatformMs - stats.totalHiddenMs)
        : pendingRequiredPlatformMs;
      setPendingCountdownMs(remainingMs);
      setPendingAwaySec(Math.round(stats.totalHiddenMs / 1000));
      setPendingTabLeftCount(stats.tabLeftCount);
      setPendingVisitCount(stats.tabLeftCount);
      if (pendingFraudAction === 'watch') {
        setTimeLeft(Math.ceil(remainingMs / 1000));
      }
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
      taskTelemetryRef.current.stop();
    };
  }, [pendingFraudAction, pendingActionStartTime, pendingRequiredPlatformMs]);

  const runTaskDualAiReconcile = async () => {
    if (!pendingFraudAction || pendingFraudAction === 'combo' || !runnerTask || isPendingVerifying) return;
    const currentAction = pendingFraudAction;
    const tabStatsNow = actionTabTrackerRef.current.getStats();
    if (tabStatsNow.tabLeftCount < 1) {
      showToast(`⚠️ Bạn chưa chuyển sang tab ${platformDisplayName}! Hãy bấm mở & chuyển sang tab ${platformDisplayName} để làm nhiệm vụ.`);
      return;
    }
    if (tabStatsNow.totalHiddenMs < pendingRequiredPlatformMs) {
      const waitMoreSec = Math.ceil((pendingRequiredPlatformMs - tabStatsNow.totalHiddenMs) / 1000);
      showToast(`⏳ Thời gian trên ${platformDisplayName} mới đạt ${Math.round(tabStatsNow.totalHiddenMs / 1000)}s — cần thêm ${waitMoreSec}s trên nền tảng!`);
      return;
    }

    setIsPendingVerifying(true);
    setReconcileWaitSec(2);
    const waitTimer = setInterval(() => {
      setReconcileWaitSec((prev) => (prev > 1 ? prev - 1 : 0));
    }, 800);

    try {
      const tabStats = actionTabTrackerRef.current.getStats();
      if (!pendingBotTokenRef.current && botSnapshotPromiseRef.current) {
        pendingBotTokenRef.current = await botSnapshotPromiseRef.current;
      }

      const coinVal =
        currentAction === 'watch'
          ? TASK_ACTION_REWARDS.WATCH_15S
          : currentAction === 'follow'
            ? TASK_ACTION_REWARDS.FOLLOW
            : currentAction === 'like'
              ? TASK_ACTION_REWARDS.LIKE
              : currentAction === 'share'
                ? TASK_ACTION_REWARDS.SHARE
                : TASK_ACTION_REWARDS.COMMENT;

      const performerAliases = lockedPerformerIdentity.aliases;

      const [consensus] = await Promise.all([
        runDualAiAndBotVerification({
          taskId: runnerTask.id,
          platform: taskPlatform as BotTaskPlatform,
          action: currentAction as BotTaskAction,
          userEmail: user?.email || '',
          performerHandle: performerAccount,
          performerAliases,
          targetHandle: runnerTask.channelHandle,
          targetUrl: runnerTask.targetUrl || getDestinationUrl(),
          coinsToEarn: coinVal,
          openedAt: pendingActionStartTime,
          verificationToken: pendingBotTokenRef.current,
          commentText: pendingCommentText,
          facebookHandle: user.facebookConnected || '',
          tabLeftCount: tabStats.tabLeftCount,
          tabTimeSpentMs: tabStats.totalHiddenMs,
          externalLaunchCount: tabStats.externalLaunchCount,
          humanTaps: Math.max(1, watchTapsCountRef.current || 1),
          requiredWatchSeconds: currentAction === 'watch' ? 15 : undefined,
          evidenceProofImage: evidenceProofImage || undefined,
          evidenceMeta: evidenceProofMeta || undefined,
          telemetryCollector: taskTelemetryRef.current,
          actionTelemetry: {
            buttonClicked: currentAction,
            actionIntent: currentAction,
            openedChannelVideo: tabStats.externalLaunchCount >= 1 || tabStats.tabLeftCount >= 1,
            targetPlatform: taskPlatform,
            performerAccount,
            watchSeconds: Math.round((tabStats.totalHiddenMs || 0) / 1000)
          }
        }),
        new Promise((r) => setTimeout(r, 1600))
      ]);

      setDualAiConsensus(consensus);
      if (consensus.consensusApproved) {
        setFailedAtVisitCount(null);
        refreshAiVerificationLedger();
        setLiveTargetStatus(prev => ({
          ...prev,
          followed: currentAction === 'follow' ? true : prev.followed,
          liked: currentAction === 'like' ? true : prev.liked,
          commented: currentAction === 'comment' ? true : prev.commented,
          shared: currentAction === 'share' ? true : prev.shared,
          watched: currentAction === 'watch' ? true : prev.watched
        }));
        showToast(`✅ Bot & AI Agent #1 + #2 đã đối soát OK! Số Xu (+${coinVal} Xu) đã được mở khóa!`);
      } else {
        setFailedAtVisitCount(tabStats.tabLeftCount);
        showToast(consensus.reason);
      }
    } finally {
      clearInterval(waitTimer);
      setReconcileWaitSec(0);
      setIsPendingVerifying(false);
    }
  };

  const runTaskBatchReconcile = async () => {
    if (!runnerTask || isPendingVerifying) return;
    const actionsToRun = (pendingBatchActions.length > 0 ? pendingBatchActions : ['follow', 'like', 'comment']) as BotTaskAction[];
    const tabStatsNow = actionTabTrackerRef.current.getStats();
    if (tabStatsNow.tabLeftCount < 1) {
      showToast(`⚠️ Bước 1: Bạn chưa chuyển sang tab ${platformDisplayName}! Hãy bấm mở & chuyển sang tab ${platformDisplayName} để làm nhiệm vụ.`);
      return;
    }
    if (tabStatsNow.totalHiddenMs < pendingRequiredPlatformMs) {
      const waitMoreSec = Math.ceil((pendingRequiredPlatformMs - tabStatsNow.totalHiddenMs) / 1000);
      showToast(`⏳ Thời gian trên ${platformDisplayName} mới đạt ${Math.round(tabStatsNow.totalHiddenMs / 1000)}s — cần thêm ${waitMoreSec}s trên nền tảng!`);
      return;
    }

    setIsPendingVerifying(true);
    setReconcileWaitSec(2);
    const waitTimer = setInterval(() => {
      setReconcileWaitSec((prev) => (prev > 1 ? prev - 1 : 0));
    }, 800);

    try {
      const tabStats = actionTabTrackerRef.current.getStats();
      if (!pendingBotTokenRef.current && botSnapshotPromiseRef.current) {
        pendingBotTokenRef.current = await botSnapshotPromiseRef.current;
      }

      const performerAliases = lockedPerformerIdentity.aliases;

      const [batchRes] = await Promise.all([
        runDualAiBatchVerification({
          taskId: runnerTask.id,
          platform: taskPlatform as BotTaskPlatform,
          actions: actionsToRun,
          coinsByAction: {
            follow: TASK_ACTION_REWARDS.FOLLOW,
            like: TASK_ACTION_REWARDS.LIKE,
            comment: TASK_ACTION_REWARDS.COMMENT,
            share: TASK_ACTION_REWARDS.SHARE
          },
          userEmail: user?.email || '',
          performerHandle: performerAccount,
          performerAliases,
          targetHandle: runnerTask.channelHandle,
          targetUrl: runnerTask.targetUrl || getDestinationUrl(),
          openedAt: pendingActionStartTime,
          verificationToken: pendingBotTokenRef.current,
          commentText: pendingCommentText || customComment.trim(),
          facebookHandle: user.facebookConnected || '',
          tabLeftCount: tabStats.tabLeftCount,
          tabTimeSpentMs: tabStats.totalHiddenMs,
          externalLaunchCount: tabStats.externalLaunchCount,
          humanTaps: Math.max(1, watchTapsCountRef.current || 1),
          evidenceProofImage: evidenceProofImage || undefined,
          evidenceMeta: evidenceProofMeta || undefined,
          actionTelemetry: {
            buttonClicked: 'Combo nhiệm vụ',
            requestedActions: actionsToRun,
            openedChannelVideo: tabStats.externalLaunchCount >= 1 || tabStats.tabLeftCount >= 1,
            targetPlatform: taskPlatform,
            performerAccount,
            watchSeconds: Math.round((tabStats.totalHiddenMs || 0) / 1000)
          }
        }),
        new Promise((r) => setTimeout(r, 1500))
      ]);

      setDualAiBatchReport(batchRes);
      if (batchRes.nextBotToken) {
        pendingBotTokenRef.current = batchRes.nextBotToken;
      }
      if (batchRes.verifiedAny) {
        setFailedAtVisitCount(null);
        refreshAiVerificationLedger();
        setLiveTargetStatus(prev => ({
          ...prev,
          followed: batchRes.verifiedActions.includes('follow') ? true : prev.followed,
          liked: batchRes.verifiedActions.includes('like') ? true : prev.liked,
          commented: batchRes.verifiedActions.includes('comment') ? true : prev.commented,
          shared: batchRes.verifiedActions.includes('share') ? true : prev.shared
        }));
        showToast(batchRes.reason);
      } else {
        setFailedAtVisitCount(tabStats.tabLeftCount);
        showToast(batchRes.reason);
      }
    } finally {
      clearInterval(waitTimer);
      setReconcileWaitSec(0);
      setIsPendingVerifying(false);
    }
  };

  const handleClaimBatchVerifiedRewards = () => {
    if (!runnerTask || !dualAiBatchReport?.verifiedAny) return;
    let totalCredited = 0;
    const newlyClaimed: Record<string, boolean> = {};
    for (const act of dualAiBatchReport.verifiedActions) {
      const k = act as 'follow' | 'like' | 'comment' | 'share';
      if ((claimedActions as any)[k]) continue;
      const out = dualAiBatchReport.actionOutcomes?.[act];
      const reward = claimTaskAction(runnerTask.id, k, {
        verifiedByBot: true,
        consensusHash: out?.consensusHash
      });
      if (reward > 0) {
        totalCredited += reward;
        newlyClaimed[k] = true;
        if (k === 'follow' || k === 'like') {
          createFollowCommitment(
            performerAccount || user?.email || '@user',
            (runnerTask.channelHandle || '').replace(/^@+/, ''),
            reward,
            out?.consensusHash || `TASK_BATCH_${k.toUpperCase()}`,
            {
              platform: taskPlatform,
              action: k,
              taskId: runnerTask.id,
              targetUrl: runnerTask.targetUrl || getDestinationUrl(k)
            }
          );
        }
      }
    }
    if (Object.keys(newlyClaimed).length > 0) {
      setClaimedActions(prev => ({ ...prev, ...newlyClaimed }));
    }
    if (totalCredited > 0) {
      showToast(`🎉 Chúc mừng! AI Agent & Bot đã xác thực & cộng +${totalCredited.toLocaleString()} Xu → Ví!`);
    }
    if (dualAiBatchReport.allVerified) {
      actionTabTrackerRef.current.stop();
      pendingBotTokenRef.current = undefined;
      botSnapshotPromiseRef.current = null;
      setDualAiBatchReport(null);
      setDualAiConsensus(null);
      setFailedAtVisitCount(null);
      setPendingFraudAction(null);
    } else {
      const rem = dualAiBatchReport.failedActions.filter((a) => !newlyClaimed[a]) as ('follow' | 'like' | 'comment' | 'share')[];
      setPendingBatchActions(rem);
      setDualAiBatchReport(null);
    }
  };

  const handleConfirmPendingTaskAction = async () => {
    if (!pendingFraudAction || !runnerTask) return;
    if (pendingFraudAction === 'combo') {
      if (!dualAiBatchReport?.verifiedAny) {
        await runTaskBatchReconcile();
        return;
      }
      handleClaimBatchVerifiedRewards();
      return;
    }
    if (!dualAiConsensus?.consensusApproved) {
      await runTaskDualAiReconcile();
      return;
    }
    const currentAction = pendingFraudAction;
    actionTabTrackerRef.current.stop();
    pendingBotTokenRef.current = undefined;
    botSnapshotPromiseRef.current = null;
    const earned = claimTaskAction(runnerTask.id, currentAction, {
      verifiedByBot: true,
      consensusHash: dualAiConsensus?.consensusHash
    });
    if (earned > 0) {
      setClaimedActions(prev => ({ ...prev, [currentAction]: true }));
      if (currentAction === 'follow' || currentAction === 'like') {
        createFollowCommitment(
          performerAccount || user?.email || '@user',
          (runnerTask.channelHandle || '').replace(/^@+/, ''),
          earned,
          dualAiConsensus?.consensusHash || `TASK_${currentAction.toUpperCase()}`,
          {
            platform: taskPlatform,
            action: currentAction,
            taskId: runnerTask.id,
            targetUrl: runnerTask.targetUrl || getDestinationUrl(currentAction)
          }
        );
      }
      showToast(`🎉 Chúc mừng! AI Agent & Bot đã xác thực & cộng +${earned} Xu → Ví!`);
    }
    setDualAiConsensus(null);
    setDualAiBatchReport(null);
    setFailedAtVisitCount(null);
    setPendingFraudAction(null);
  };

  if (!isRunnerOpen || !runnerTask) return null;

  // Helper resolve destination URL
  const getDestinationUrl = (actionOverride?: string) =>
    resolvePlatformActionUrl({
      platform: (isYouTube ? 'youtube' : isFacebook ? 'facebook' : 'tiktok'),
      action: actionOverride || runnerTask.type,
      targetUrl: runnerTask.targetUrl,
      channelHandle: runnerTask.channelHandle
    });

  // Visual hearts effect on screen (Không cộng Xu trực tiếp để chống auto click/macro)
  const triggerLikeEffect = (clientX?: number, clientY?: number) => {
    const id = Date.now() + Math.random();
    const x = clientX ?? (180 + (Math.random() * 60 - 30));
    const y = clientY ?? (300 + (Math.random() * 60 - 30));
    setFloatingHearts(prev => [...prev.slice(-8), { id, x, y }]);
    setTimeout(() => {
      setFloatingHearts(prev => prev.filter(h => h.id !== id));
    }, 1200);
  };

  // Double tap video stage to show hearts / single tap to play/pause (+ đếm tương tác người thật chống AFK)
  const handleStageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    watchTapsCountRef.current += 1;
    idleWatchSecondsRef.current = 0;
    const now = Date.now();
    const DOUBLE_TAP_THRESHOLD = 300;
    if (now - lastTapRef.current < DOUBLE_TAP_THRESHOLD) {
      const rect = e.currentTarget.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      triggerLikeEffect(x, y);
    } else {
      togglePlay();
    }
    lastTapRef.current = now;
  };

  // Helper chụp snapshot T0 từ Con Bot Thống Nhất (TikTok / YouTube / Facebook) trước khi mở app
  const startUnifiedBotMonitor = (action: 'watch' | 'follow' | 'like' | 'comment' | 'share' | 'combo', startedAt: number, requiredSecs?: number) => {
    pendingBotTokenRef.current = undefined;
    actionTabTrackerRef.current.reset();
    actionTabTrackerRef.current.start();
    const warmKeyTask = `${runnerTask.id}:${taskPlatform}:${performerAccount}`;
    const preToken =
      (action === 'follow' || action === 'combo' || action === 'like' || action === 'comment') &&
      prewarmedTaskSnapRef.current &&
      prewarmedTaskSnapRef.current.key === warmKeyTask &&
      Date.now() - prewarmedTaskSnapRef.current.ts < 240000
        ? prewarmedTaskSnapRef.current.token
        : '';
    if (preToken) {
      prewarmedTaskSnapRef.current = null;
      pendingBotTokenRef.current = preToken;
      botSnapshotPromiseRef.current = Promise.resolve(preToken);
      return;
    }
    botSnapshotPromiseRef.current = startBotTaskSession({
      platform: taskPlatform as BotTaskPlatform,
      action,
      taskId: runnerTask.id,
      userHandle: performerAccount,
      userEmail: user?.email || '',
      targetHandle: runnerTask.channelHandle,
      targetUrl: runnerTask.targetUrl || getDestinationUrl(),
      requiredSeconds: requiredSecs,
      clientStartedAt: startedAt
    }).then((snap) => {
      if (snap.ok && snap.verificationToken) {
        pendingBotTokenRef.current = snap.verificationToken;
        return snap.verificationToken;
      }
      return undefined;
    });
  };

  // Mở nền tảng làm cùng lúc 3-4 nhiệm vụ (Follow + Like + Comment + Share)
  const handleOpenBatchComboTask = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    const platCheck = verifyPlatformAccountForTask(taskPlatform, user);
    if (!platCheck.canExecute) {
      const act = autoActivatePlatformAccountForTask(taskPlatform);
      if (!act.ready) return;
    }
    const candidates: ('follow' | 'like' | 'comment' | 'share')[] = [];
    if (!claimedActions.follow) candidates.push('follow');
    if (!claimedActions.like) candidates.push('like');
    if (!claimedActions.comment) candidates.push('comment');
    if (!claimedActions.share && !isYouTube) candidates.push('share');
    if (candidates.length === 0) {
      showToast('✅ Tất cả hành động trên nhiệm vụ này bạn đã hoàn thành!');
      return;
    }
    const openedAt = Date.now();
    const destUrl = getDestinationUrl('watch');
    setFailedAtVisitCount(null);
    setDualAiConsensus(null);
    setDualAiBatchReport(null);
    setPendingBatchActions(candidates);
    setPendingRequiredPlatformMs(3500);
    startUnifiedBotMonitor('combo', openedAt);
    setPendingFraudAction('combo');
    setPendingActionStartTime(openedAt);
    const pop = launchPlatformExternalTab(destUrl);
    actionTabTrackerRef.current.trackExternalPopup(pop, true);
    showToast(`🚀 Đã mở ${platformDisplayName}! Hãy làm cùng lúc ${candidates.length} nhiệm vụ rồi quay lại bấm Xác Nhận Tất Cả.`);
  };

  // 0. Xem Video 15s TRÊN CHÍNH NỀN TẢNG (YouTube / Facebook / TikTok) — KHÔNG tính giờ trên Feed!
  const handleWatchAction = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    watchTapsCountRef.current += 1;

    const platCheck = verifyPlatformAccountForTask(taskPlatform, user);
    if (!platCheck.canExecute) {
      const act = autoActivatePlatformAccountForTask(taskPlatform);
      if (!act.ready) return;
    }

    if (!claimedActions.watch) {
      const openedAt = Date.now();
      const destUrl = getDestinationUrl('watch');
      setFailedAtVisitCount(null);
      setPendingRequiredPlatformMs(15000);
      startUnifiedBotMonitor('watch', openedAt, 15);
      setPendingFraudAction('watch');
      setPendingActionStartTime(openedAt);
      const pop = launchPlatformExternalTab(destUrl);
      actionTabTrackerRef.current.trackExternalPopup(pop, true);
      showToast(`📺 Đang mở ${platformDisplayName}! Hãy xem đủ 15s trực tiếp trên ${platformDisplayName} rồi quay lại bấm Xác Nhận.`);
    }
  };

  // 1. Follow / Subscribe Kênh (Bắt buộc kết nối tài khoản thật + mở app thật + Bot giám sát)
  const handleFollowAction = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    watchTapsCountRef.current += 1;

    const platCheck = verifyPlatformAccountForTask(taskPlatform, user);
    if (!platCheck.canExecute) {
      const act = autoActivatePlatformAccountForTask(taskPlatform);
      if (!act.ready) return;
    }

    const isFollowedAlready = isChannelFollowed(runnerTask.channelHandle, runnerTask.targetUrl, taskPlatform as any);
    if (!claimedActions.follow && !isFollowedAlready) {
      const openedAt = Date.now();
      const destUrl = getDestinationUrl('follow');
      setFailedAtVisitCount(null);
      setPendingRequiredPlatformMs(MIN_TAB_TIME_MS['follow'] || 3500);
      startUnifiedBotMonitor('follow', openedAt);
      setPendingFraudAction('follow');
      setPendingActionStartTime(openedAt);
      const pop = launchPlatformExternalTab(destUrl);
      actionTabTrackerRef.current.trackExternalPopup(pop, true);
    }
  };

  // 2. Thả Tim / Thích Video (Bắt buộc kết nối tài khoản thật + mở app thật + Bot giám sát)
  const handleLikeAction = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    watchTapsCountRef.current += 1;

    const platCheck = verifyPlatformAccountForTask(taskPlatform, user);
    if (!platCheck.canExecute) {
      const act = autoActivatePlatformAccountForTask(taskPlatform);
      if (!act.ready) return;
    }

    if (!claimedActions.like) {
      const openedAt = Date.now();
      const destUrl = getDestinationUrl('like');
      setFailedAtVisitCount(null);
      setPendingRequiredPlatformMs(MIN_TAB_TIME_MS['like'] || 2800);
      startUnifiedBotMonitor('like', openedAt);
      setPendingFraudAction('like');
      setPendingActionStartTime(openedAt);
      const pop = launchPlatformExternalTab(destUrl);
      actionTabTrackerRef.current.trackExternalPopup(pop, true);
    }
  };

  // 3. Bình luận Video (Kiểm tra bình luận thật + Copy text + mở app thật để Paste + Bot giám sát)
  const handleCommentAction = (commentText: string) => {
    const cleanText = commentText.trim();
    if (!cleanText) return;
    if (claimedActions.comment) {
      setShowCommentSheet(false);
      showToast('🔒 Bạn đã hoàn thành bình luận nhiệm vụ này rồi!');
      return;
    }
    const cmtCheck = validateRealCommentContent(cleanText);
    if (!cmtCheck.valid) {
      showToast(`⚠️ ${cmtCheck.reason}`);
      return;
    }
    watchTapsCountRef.current += 1;

    const platCheck = verifyPlatformAccountForTask(taskPlatform, user);
    if (!platCheck.canExecute) {
      const act = autoActivatePlatformAccountForTask(taskPlatform);
      if (!act.ready) return;
    }
    
    // Mở nền tảng NGAY TRONG CLICK EVENT rồi copy clipboard (tránh popup blocker)
    const destUrl = getDestinationUrl('comment');
    const openedAt = Date.now();
    setFailedAtVisitCount(null);
    setPendingRequiredPlatformMs(MIN_TAB_TIME_MS['comment'] || 4500);
    startUnifiedBotMonitor('comment', openedAt);
    const pop = launchPlatformExternalTab(destUrl);
    actionTabTrackerRef.current.trackExternalPopup(pop, true);
    if (navigator.clipboard) {
      navigator.clipboard.writeText(cleanText).catch(() => {});
    }
    
    setShowCommentSheet(false);
    setPendingCommentText(cleanText);
    setPendingFraudAction('comment');
    setPendingActionStartTime(openedAt);
    showToast(`Đã Copy bình luận! Đang mở ${platformDisplayName}, vui lòng DÁN (Paste) bình luận vào video rồi quay lại bấm Xác Nhận.`);
  };

  // 4. Chia sẻ Video (Bắt buộc nối tài khoản đúng nền tảng + hỗ trợ đẩy sang Facebook + Bot giám sát)
  const handleShareAction = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    watchTapsCountRef.current += 1;

    if (taskPlatform === 'facebook') {
      const fbCheck = verifyPlatformAccountForTask('facebook', user);
      if (!fbCheck.canExecute) {
        showToast('📘 Vui lòng kết nối tài khoản Facebook cá nhân để làm nhiệm vụ Facebook!');
        openConnect('facebook');
        return;
      }
    }

    const platCheck = verifyPlatformAccountForTask(taskPlatform, user);
    if (!platCheck.canExecute) {
      const act = autoActivatePlatformAccountForTask(taskPlatform);
      if (!act.ready) return;
    }

    const destUrl = getDestinationUrl();
    if (!claimedActions.share) {
      const openedAt = Date.now();
      setFailedAtVisitCount(null);
      setPendingRequiredPlatformMs(MIN_TAB_TIME_MS['share'] || 3500);
      startUnifiedBotMonitor('share', openedAt);
      setPendingFraudAction('share');
      setPendingActionStartTime(openedAt);
      actionTabTrackerRef.current.trackExternalPopup(null, true);
      openDirectFacebookShareWindow({
        targetUrl: destUrl,
        platform: taskPlatform as 'tiktok' | 'youtube' | 'facebook',
        channelHandle: runnerTask.channelHandle,
        title: runnerTask.title,
        isLive: runnerTask.type === 'livestream',
        scope: 'profile',
        facebookProfileUrl: user.facebookConnected
      });
      showToast(`📘 Đang mở thẳng trang chia sẻ Facebook cá nhân / hội nhóm cho link ${platformDisplayName}!`);
    }

    openShareModal({
      targetUrl: destUrl,
      title: runnerTask.title
    });
  };

  const sampleComments = getContextualComments({
    platform: taskPlatform as 'tiktok' | 'youtube' | 'facebook',
    title: runnerTask.title,
    isLive: runnerTask.type === 'livestream',
    channelHandle: runnerTask.channelHandle,
    customSamples: runnerTask.sampleComments
  });

  // Calculate session total earned
  const totalEarnedInSession = 
    (claimedActions.follow ? TASK_ACTION_REWARDS.FOLLOW : 0) +
    (claimedActions.like ? TASK_ACTION_REWARDS.LIKE : 0) +
    (claimedActions.comment ? TASK_ACTION_REWARDS.COMMENT : 0) +
    (claimedActions.share ? TASK_ACTION_REWARDS.SHARE : 0) +
    (claimedActions.watch ? TASK_ACTION_REWARDS.WATCH_15S : 0);

  const handleCompleteAndClose = async () => {
    if ((runnerTask.type === 'watch' || !runnerTask.type) && !claimedActions.watch) {
      showToast(`📺 Vui lòng bấm ô "Xem 15s" để mở & xem đủ 15s trực tiếp trên ${platformDisplayName}, sau đó bấm Xác Nhận trước khi hoàn thành!`);
      handleWatchAction();
      return;
    }
    setIsSubmitting(true);

    const result = completeTask(runnerTask.id, {
      followed: claimedActions.follow,
      liked: claimedActions.like,
      commented: claimedActions.comment,
      shared: claimedActions.share,
      commentText: selectedComment || customComment
    });
    setIsSubmitting(false);
    if (result && (result.coinsEarned > 0 || claimedActions.follow || claimedActions.like || claimedActions.comment || claimedActions.share || claimedActions.watch)) {
      closeRunner();
    }
  };

  const handleOpenTikTok = () => {
    if (runnerTask.type === 'like') {
      handleLikeAction();
      return;
    }
    if (runnerTask.type === 'comment') {
      setShowCommentSheet(true);
      return;
    }
    if (runnerTask.type === 'share') {
      handleShareAction();
      return;
    }
    if (runnerTask.type === 'watch' || !runnerTask.type) {
      handleWatchAction();
      return;
    }
    handleFollowAction();
    showToast(`🔗 Đã mở kênh ${runnerTask.channelHandle} trên ${platformDisplayName} — làm nhiệm vụ rồi quay lại bấm Xác Nhận!`);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/90 backdrop-blur-xl animate-in fade-in duration-200">
      {/* SMARTPHONE FRAME CONTAINER (CHÂN THỰC 100% GIAO DIỆN TIKTOK) */}
      <div 
        className="relative w-full max-w-[420px] h-[96vh] max-h-[860px] rounded-[36px] sm:rounded-[42px] bg-black border-2 border-white/20 shadow-[0_0_60px_rgba(255,0,80,0.35)] overflow-hidden flex flex-col pb-[max(env(safe-area-inset-bottom,0px),0.75rem)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* IPHONE DYNAMIC ISLAND / STATUS BAR NOTCH */}
        <div className="absolute top-0 inset-x-0 z-40 pt-[max(env(safe-area-inset-top,0px),0.25rem)] px-6 flex items-center justify-between text-[11px] font-mono text-white/80 select-none pointer-events-none">
          <span className="font-bold">21:30</span>
          <div className="w-20 h-4 rounded-full bg-black/90 border border-white/10 shadow-inner flex items-center justify-center">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse mr-1.5" />
            <span className="text-[8px] font-mono text-rose-400 font-black">{isYouTube ? 'YOUTUBE' : isFacebook ? 'FACEBOOK' : 'FYP LIVE'}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Wifi className="w-3 h-3" />
            <Battery className="w-3.5 h-3.5" />
          </div>
        </div>

        {/* HEADER BAR THEO ĐÚNG NỀN TẢNG NHIỆM VỤ */}
        <div className="absolute top-[max(env(safe-area-inset-top,0px),1.75rem)] inset-x-0 z-30 px-4 py-2 flex items-center justify-between select-none bg-gradient-to-b from-black/80 via-black/40 to-transparent">
          {/* Left: Lướt Feed */}
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => {
                closeRunner();
                openFeedRunner('all', taskPlatform as 'tiktok' | 'facebook' | 'youtube');
              }}
              className="px-2 py-0.5 rounded-full bg-black/60 border border-rose-500/40 text-[10px] font-mono text-rose-300 font-bold hover:bg-rose-600 hover:text-white transition-colors flex items-center gap-1 cursor-pointer"
              title={`Chuyển sang chế độ lướt feed 100% ${platformDisplayName}`}
            >
              <Zap className="w-3 h-3 text-yellow-300 fill-current" />
              <span>Feed {platformDisplayName}</span>
            </button>
          </div>

          {/* Center Tabs */}
          <div className="flex items-center gap-4 text-xs font-bold font-display">
            <span className="text-white/60 hover:text-white cursor-pointer transition-colors">
              {isYouTube ? 'Kênh Đích' : isFacebook ? 'Fanpage Đích' : 'Bạn bè'}
            </span>
            <span className="text-white relative pb-0.5 cursor-pointer font-black">
              {isYouTube ? 'Video YouTube' : isFacebook ? 'Bài Facebook' : 'Dành cho bạn'}
              <span className="absolute bottom-0 inset-x-0 h-0.5 bg-white rounded-full" />
            </span>
          </div>

          {/* Right Controls: Âm thanh, Phát/Dừng, Mở App & Đóng */}
          <div className="flex items-center gap-1.5">
            {!isYouTube && (
              <button
                onClick={togglePlay}
                className="p-1.5 rounded-full bg-black/60 hover:bg-white/20 text-white transition-colors cursor-pointer"
                title={isPlaying ? 'Tạm dừng video' : 'Tiếp tục phát video'}
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 text-emerald-400 fill-emerald-400" />}
              </button>
            )}
            <button
              onClick={() => setIsMuted(!isMuted)}
              className="p-1.5 rounded-full bg-black/60 hover:bg-white/20 text-white transition-colors cursor-pointer"
              title={isMuted ? 'Bật âm thanh' : 'Tắt tiếng'}
            >
              {isMuted ? <VolumeX className="w-3.5 h-3.5 text-slate-300" /> : <Volume2 className="w-3.5 h-3.5 text-emerald-400" />}
            </button>
            <button
              onClick={handleOpenTikTok}
              className="p-1.5 rounded-full bg-black/60 hover:bg-white/20 text-white transition-colors cursor-pointer"
              title={`Mở trên ứng dụng ${platformDisplayName}`}
            >
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={closeRunner}
              className="p-1.5 rounded-full bg-black/60 hover:bg-white/20 text-white transition-colors cursor-pointer"
              title="Đóng"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Chỉ tính thời gian khi user chuyển sang nền tảng đích (không hiện khung dừng đồng hồ khi rời tab) */}

        {/* THÔNG BÁO NHIỆM VỤ NHẬN XU ĐANG CHẠY */}
        <div className="absolute top-18 inset-x-3 z-30 px-3 py-1.5 rounded-2xl bg-black/75 border border-rose-500/50 backdrop-blur-md flex items-center justify-between text-xs shadow-lg">
          <div className="flex items-center gap-1.5 text-white font-bold truncate">
            <Flame className="w-4 h-4 text-rose-500 shrink-0 animate-pulse" />
            <span className="truncate text-[11px] sm:text-xs">{runnerTask.title}</span>
          </div>
          <span className="px-2 py-0.5 rounded-full bg-gradient-to-r from-amber-500 to-rose-500 text-black font-mono font-black text-[10px] shrink-0 shadow">
            +{runnerTask.rewardCoins.toLocaleString()} Xu
          </span>
        </div>

        {/* BADGE TÀI KHOẢN THỰC HIỆN NHIỆM VỤ THEO NỀN TẢNG (CHỐNG DÙNG SAI TÀI KHOẢN) */}
        <div className="absolute top-27 inset-x-3 z-30 px-3 py-1.5 rounded-2xl bg-black/85 border border-cyan-500/40 backdrop-blur-md flex items-center justify-between text-xs shadow-lg">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold tracking-wider uppercase ${
              taskPlatform === 'youtube' ? 'bg-red-600 text-white' :
              taskPlatform === 'facebook' ? 'bg-blue-600 text-white' :
              'bg-zinc-800 text-pink-400 border border-pink-500/40'
            }`}>
              {platformDisplayName}
            </span>
            <span className="text-[11px] text-zinc-300 truncate">
              Tài khoản: <strong className={isAccountConnected ? "text-emerald-400 font-mono font-bold" : "text-rose-400 font-mono font-bold"}>{performerAccount}</strong>
            </span>
          </div>
          {!isAccountConnected ? (
            <button
              onClick={(e) => { e.stopPropagation(); openConnect(taskPlatform); }}
              className="px-2 py-0.5 rounded-full bg-rose-600 hover:bg-rose-500 text-white text-[10px] font-bold shrink-0 animate-pulse cursor-pointer shadow"
            >
              Kết nối ngay
            </button>
          ) : (
            <span className="flex items-center gap-1 text-[10px] text-emerald-400 shrink-0 font-bold">
              <CheckCircle2 className="w-3 h-3 text-emerald-400" /> Chính chủ
            </span>
          )}
        </div>

        {/* CẢNH BÁO TO & RÕ KHI CHƯA KẾT NỐI TÀI KHOẢN NỀN TẢNG CỦA NHIỆM VỤ NÀY */}
        {!isAccountConnected && (
          <PlatformConnectGuardBanner
            platform={taskPlatform}
            onConnect={(plat) => openConnect(plat)}
            otherConnectedLabels={[
              user.tiktokConnected && user.tiktokConnected !== 'Chưa kết nối' && user.tiktokConnected !== '@chưa_kết_nối' && taskPlatform !== 'tiktok' ? 'TikTok' : '',
              user.facebookConnected && user.facebookConnected !== 'Chưa kết nối' && taskPlatform !== 'facebook' ? 'Facebook' : '',
              user.youtubeConnected && user.youtubeConnected !== 'Chưa kết nối' && taskPlatform !== 'youtube' ? 'YouTube' : ''
            ].filter(Boolean)}
          />
        )}

        {/* THÔNG BÁO BẢO VỆ QUYỀN LỢI KHÁCH HÀNG (ANTI-DUPLICATION) NẾU ĐÃ TỪNG LÀM */}
        {previousCompletion && (
          <div className="absolute top-37 inset-x-3 z-30 px-3 py-2 rounded-2xl bg-amber-950/90 border border-amber-500/60 backdrop-blur-md flex items-center gap-2 shadow-xl animate-in slide-in-from-top-1">
            <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
            <div className="text-[10px] text-amber-200 leading-tight">
              <strong>Bảo vệ khách hàng:</strong> Bạn đã từng hoàn thành kênh này (+{previousCompletion.totalCoinsEarned.toLocaleString()} Xu). Lượt tương tác lại sẽ không tính thêm Xu.
            </div>
          </div>
        )}

        {/* MAIN VIDEO PLAYER STAGE (MÔ PHỎNG VIDEO TIKTOK THỰC TẾ SIÊU MƯỢT) */}
        <div 
          className="relative flex-1 bg-black flex items-center justify-center overflow-hidden cursor-pointer select-none"
          onClick={handleStageClick}
        >
          {/* Vignette Gradients for authentic TikTok viewability */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/60 pointer-events-none z-[1]" />

          {/* Real Multi-Platform Video Player */}
          {(() => {
            if (isYouTube && mediaInfo?.youtubeId) {
              return (
                <YouTubeEmbedPlayer
                  key={runnerTask.id + '_yt_' + mediaInfo.youtubeId}
                  youtubeId={mediaInfo.youtubeId}
                  title={runnerTask.title}
                  isMuted={isMuted}
                  isPlaying={isPlaying}
                  onPlaybackStateChange={setIsPlaying}
                />
              );
            }

            if (mediaInfo?.isFacebook) {
              return (
                <FacebookEmbedPlayer
                  key={runnerTask.id + '_fb_' + encodeURIComponent(runnerTask.targetUrl)}
                  url={runnerTask.targetUrl}
                  title={runnerTask.title}
                  isMuted={isMuted}
                  onToggleMute={() => setIsMuted(!isMuted)}
                  hideHud={true}
                />
              );
            }

            if (mediaInfo?.isTikTok) {
              return (
                <TikTokVideoEmbedPlayer
                  key={runnerTask.id + '_tt_' + (mediaInfo.videoId || runnerTask.channelHandle || runnerTask.id)}
                  videoId={mediaInfo.videoId}
                  directUrl={runnerTask.targetUrl || runnerTask.videoPreviewUrl}
                  title={runnerTask.title}
                  isMuted={isMuted}
                  onToggleMute={() => setIsMuted(!isMuted)}
                  hideHud={true}
                />
              );
            }

            if (runnerTask.targetUrl?.match(/\.(mp4|webm|ogg|mov)(\?.*)?$/i) || runnerTask.videoPreviewUrl?.match(/\.(mp4|webm|ogg|mov)(\?.*)?$/i)) {
              return (
                <DirectVideoPlayer
                  key={runnerTask.id + '_direct'}
                  src={runnerTask.videoPreviewUrl || runnerTask.targetUrl}
                  poster={runnerTask.channelAvatar}
                  autoPlay
                  isMuted={isMuted}
                  isPlaying={isPlaying}
                  onTogglePlay={togglePlay}
                />
              );
            }

            return (
              <TikTokVideoEmbedPlayer
                key={runnerTask.id + '_fallback_tt'}
                videoId={mediaInfo?.videoId}
                directUrl={runnerTask.targetUrl || runnerTask.videoPreviewUrl}
                title={runnerTask.title}
                isMuted={isMuted}
                onToggleMute={() => setIsMuted(!isMuted)}
                hideHud={true}
              />
            );
          })()}

          {/* Floating Hearts Animation when double-tapping */}
          {floatingHearts.map(heart => (
            <div
              key={heart.id}
              style={{ left: heart.x, top: heart.y }}
              className="absolute z-40 pointer-events-none -translate-x-1/2 -translate-y-1/2 animate-ping text-rose-500"
            >
              <Heart className="w-16 h-16 fill-[#FE2C55] stroke-white stroke-[2] drop-shadow-[0_0_20px_rgba(254,44,85,0.8)]" />
            </div>
          ))}

          {/* Central Play/Pause Bubble Indicator when paused (Dừng phát -> Dừng đồng hồ!) */}
          {!isPlaying && isAccountConnected && (
            <div 
              onClick={togglePlay}
              className="relative z-20 flex flex-col items-center justify-center p-4 bg-black/80 backdrop-blur-md rounded-3xl animate-in zoom-in-50 duration-150 cursor-pointer shadow-2xl border-2 border-amber-400/70"
            >
              <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-[#FE2C55] to-amber-500 flex items-center justify-center text-white shadow-xl hover:scale-110 active:scale-95 transition-transform animate-pulse">
                <Play className="w-8 h-8 fill-current ml-1 text-white" />
              </div>
              <span className="mt-2 px-3 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/50 text-amber-200 font-mono font-black text-[10px] uppercase tracking-wide">
                ⏸️ ĐANG TẠM DỪNG — ĐỒNG HỒ ĐÃ DỪNG
              </span>
              <span className="mt-1 text-slate-300 font-mono text-[10px]">
                ▶ Bấm để tiếp tục phát video
              </span>
            </div>
          )}

          {/* RIGHT FLOATING TIKTOK ACTION COLUMN (100% CHUẨN NÚT TIKTOK) */}
          <div className="absolute right-3.5 bottom-6 z-30 flex flex-col items-center gap-3.5 select-none">
            {/* 1. Creator Avatar & Red Plus (+) Follow Button */}
            <div className="relative group flex flex-col items-center">
              <div 
                onClick={handleFollowAction}
                className="w-12 h-12 rounded-full p-0.5 bg-gradient-to-tr from-[#FE2C55] via-white to-[#25F4EE] shadow-lg cursor-pointer hover:scale-105 transition-transform"
              >
                <img
                  src={effectiveTaskAvatar}
                  alt={effectiveTaskChannelName}
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    const bg = isYouTube ? 'FF0000' : isFacebook ? '1877F2' : '010101';
                    (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${encodeURIComponent(effectiveTaskChannelName || 'Kenh')}&background=${bg}&color=fff&bold=true&size=128`;
                  }}
                  className="w-full h-full rounded-full object-cover bg-slate-900"
                />
              </div>

              {/* TikTok Iconic Red Plus Button (+) */}
              <button
                onClick={handleFollowAction}
                className={`absolute -bottom-2 w-5 h-5 rounded-full flex items-center justify-center transition-all cursor-pointer shadow-md ${
                  claimedActions.follow
                    ? 'bg-emerald-500 text-white ring-2 ring-black scale-90'
                    : 'bg-[#FE2C55] text-white hover:bg-rose-500 hover:scale-110 ring-2 ring-black'
                }`}
                title={claimedActions.follow ? 'Đã Follow (+200 Xu)' : 'Follow Kênh (+200 Xu)'}
              >
                {claimedActions.follow ? (
                  <Check className="w-3 h-3 text-white stroke-[3]" />
                ) : (
                  <span className="text-xs font-black leading-none mb-0.5">+</span>
                )}
              </button>
            </div>

            {/* 2. TikTok Like Action */}
            <button
              onClick={handleLikeAction}
              className="flex flex-col items-center gap-0.5 cursor-pointer group mt-2"
            >
              <div className={`p-2 rounded-full transition-all duration-200 ${
                claimedActions.like
                  ? 'text-[#FE2C55] scale-110'
                  : 'text-white/90 hover:text-white hover:scale-105'
              }`}>
                <Heart className={`w-7 h-7 drop-shadow-md transition-transform ${claimedActions.like ? 'fill-[#FE2C55] stroke-[#FE2C55] animate-bounce' : 'stroke-white stroke-[2.2]'}`} />
              </div>
              <span className="text-[10.5px] font-bold text-white drop-shadow font-mono">
                {claimedActions.like ? '88.6K' : '88.5K'}
              </span>
              <span className={`text-[8.5px] font-mono font-black px-1.5 py-0.2 rounded-full ${
                claimedActions.like ? 'bg-rose-500/30 text-rose-300 border border-rose-500/50' : 'bg-black/60 text-slate-300'
              }`}>
                {claimedActions.like ? '✓ +100' : '+100 Xu'}
              </span>
            </button>

            {/* 3. TikTok Comment Action */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                setShowCommentSheet(true);
              }}
              className="flex flex-col items-center gap-0.5 cursor-pointer group"
            >
              <div className={`p-2 rounded-full transition-all duration-200 ${
                claimedActions.comment
                  ? 'text-[#25F4EE] scale-110'
                  : 'text-white/90 hover:text-white hover:scale-105'
              }`}>
                <MessageCircle className={`w-7 h-7 drop-shadow-md ${claimedActions.comment ? 'fill-[#25F4EE]/20 stroke-[#25F4EE]' : 'stroke-white stroke-[2.2]'}`} />
              </div>
              <span className="text-[10.5px] font-bold text-white drop-shadow font-mono">
                1,420
              </span>
              <span className={`text-[8.5px] font-mono font-black px-1.5 py-0.2 rounded-full ${
                claimedActions.comment ? 'bg-cyan-500/30 text-cyan-300 border border-cyan-500/50' : 'bg-black/60 text-slate-300'
              }`}>
                {claimedActions.comment ? '✓ +200' : '+200 Xu'}
              </span>
            </button>

            {/* 4. Share Action (YouTube Data API v3 không hỗ trợ xác minh Share nên ẩn trên YouTube) */}
            {!isYouTube && (
              <button
                onClick={handleShareAction}
                className="flex flex-col items-center gap-0.5 cursor-pointer group"
              >
                <div className={`p-2 rounded-full transition-all duration-200 ${
                  claimedActions.share
                    ? 'text-[#38bdf8] scale-110'
                    : 'text-white/90 hover:text-white hover:scale-105'
                }`}>
                  <Share2 className={`w-7 h-7 drop-shadow-md ${claimedActions.share ? 'stroke-[#38bdf8]' : 'stroke-white stroke-[2.2]'}`} />
                </div>
                <span className="text-[10.5px] font-bold text-white drop-shadow font-mono">
                  580
                </span>
                <span className={`text-[8.5px] font-mono font-black px-1.5 py-0.2 rounded-full ${
                  claimedActions.share ? 'bg-blue-500/30 text-blue-300 border border-blue-500/50' : 'bg-black/60 text-slate-300'
                }`}>
                  {claimedActions.share ? '✓ +240' : '+240 Xu'}
                </span>
              </button>
            )}

            {/* 5. TikTok Spinning Vinyl Record */}
            <div className="relative flex items-center justify-center mt-1">
              <div className={`w-10 h-10 rounded-full bg-gradient-to-tr from-zinc-900 via-black to-zinc-800 p-1.5 border border-white/20 shadow-xl ${isPlaying ? 'animate-spin-slow' : ''}`}>
                <div className="w-full h-full rounded-full overflow-hidden border border-white/30">
                  <img
                    src={effectiveTaskAvatar}
                    alt={effectiveTaskChannelName}
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      const bg = isYouTube ? 'FF0000' : isFacebook ? '1877F2' : '010101';
                      (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${encodeURIComponent(effectiveTaskChannelName || 'Kenh')}&background=${bg}&color=fff&bold=true&size=128`;
                    }}
                    className="w-full h-full object-cover bg-slate-900"
                  />
                </div>
              </div>
              {isPlaying && (
                <>
                  <span className="absolute -top-3 -left-1 text-[10px] text-white/90 animate-bounce pointer-events-none">🎵</span>
                  <span className="absolute -top-5 right-0 text-[9px] text-rose-300 animate-pulse pointer-events-none">🎶</span>
                </>
              )}
            </div>
          </div>

          {/* LEFT-BOTTOM OVERLAY: CREATOR NAME, CAPTION & MUSIC TICKER */}
          <div className="absolute left-3.5 bottom-4 z-20 max-w-[240px] sm:max-w-[270px] space-y-1.5 text-left pointer-events-none">
            {/* Channel Name & Verified Badge */}
            <div className="flex items-center gap-1.5 font-display font-black text-white text-sm drop-shadow">
              <span className="truncate">{effectiveTaskChannelName}</span>
              <CheckCircle2 className="w-3.5 h-3.5 text-[#25F4EE] fill-[#25F4EE]/20 shrink-0" />
            </div>

            {/* Video Caption & Hashtags */}
            <p className="text-xs text-white/90 line-clamp-2 leading-relaxed drop-shadow">
              {runnerTask.title} <strong className="text-rose-400">#{platformDisplayName.toLowerCase()} #viral #trending</strong>
            </p>
            <LiveChannelStatusPills
              platform={taskPlatform}
              status={{
                ...liveTargetStatus,
                followed: Boolean(liveTargetStatus.followed || claimedActions.follow),
                liked: Boolean(liveTargetStatus.liked || claimedActions.like),
                commented: Boolean(liveTargetStatus.commented || claimedActions.comment),
                shared: Boolean(liveTargetStatus.shared || claimedActions.share)
              }}
              compact
            />

            {/* Music Ticker Marquee */}
            <div className="flex items-center gap-2 text-[10.5px] font-mono text-white/80 drop-shadow">
              <Music className="w-3 h-3 text-rose-400 animate-spin-slow shrink-0" />
              <div className="overflow-hidden whitespace-nowrap">
                <span className="inline-block animate-marquee">
                  ♫ Âm thanh gốc - {effectiveTaskChannelName} • {platformDisplayName}
                </span>
              </div>
            </div>
          </div>

          {/* COMMENT SHEET DRAWER (CHUẨN TIKTOK BOTTOM SHEET) */}
          {showCommentSheet && (
            <div 
              className="absolute inset-x-0 bottom-0 z-40 p-4 rounded-t-3xl bg-[#12141E]/95 border-t border-white/20 shadow-2xl space-y-3 animate-in slide-in-from-bottom duration-200 backdrop-blur-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-2">
                <span className="text-xs font-bold text-white flex items-center gap-1.5 font-display">
                  <MessageSquare className="h-4 w-4 text-[#25F4EE]" />
                  <span>Chọn bình luận seeding (+200 Xu)</span>
                </span>
                <button 
                  onClick={() => setShowCommentSheet(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-1.5 max-h-44 overflow-y-auto">
                {sampleComments.map((comment, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleCommentAction(comment)}
                    className={`w-full text-left p-2.5 rounded-xl text-xs transition-all border cursor-pointer ${
                      selectedComment === comment
                        ? 'bg-[#25F4EE]/20 border-[#25F4EE] text-[#25F4EE] font-medium'
                        : 'bg-white/5 border-white/5 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    "{comment}"
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2 pt-2 border-t border-white/10">
                <input
                  type="text"
                  value={customComment}
                  onChange={(e) => setCustomComment(e.target.value)}
                  placeholder="Gõ bình luận chân thực..."
                  className="flex-1 bg-black/50 border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#25F4EE]"
                />
                <button
                  onClick={() => {
                    if (customComment.trim()) {
                      handleCommentAction(customComment);
                    }
                  }}
                  className="px-3 py-2 rounded-xl bg-[#25F4EE] text-black text-xs font-black hover:opacity-90 flex items-center gap-1 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Gửi</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* BOTTOM SECTION: 5 Ô VUÔNG HIỂN THỊ CHỨC NĂNG DẠNG LƯỚI & TIẾN TRÌNH XU */}
        <div className="relative z-30 p-3 sm:p-4 bg-[#0B0E17] border-t border-white/10 space-y-2.5">
          {/* Active Platform Account & Wallet Binding Banner */}
          <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-white/[0.04] border border-white/10 text-[10px] font-mono">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className={`px-1.5 py-0.5 rounded font-bold shrink-0 ${
                isYouTube ? 'bg-red-500/25 text-red-300' : isFacebook ? 'bg-blue-500/25 text-blue-300' : 'bg-rose-500/25 text-rose-300'
              }`}>
                {platformDisplayName}
              </span>
              <span className="text-emerald-300 font-semibold truncate">
                {performerAccount}
              </span>
            </div>
            <span className="text-cyan-300 truncate max-w-[155px]" title="Xu thưởng chỉ cộng vào đúng tài khoản đang sử dụng">
              Ví: {user.email || 'hiện tại'}
            </span>
          </div>

          {/* Nút Làm Nhiều Nhiệm Vụ Cùng Lúc (Combo 3-4 NV) */}
          {([!claimedActions.follow, !claimedActions.like, !claimedActions.comment, !claimedActions.share && !isYouTube].filter(Boolean).length >= 2) && (
            <button
              type="button"
              onClick={handleOpenBatchComboTask}
              className="w-full py-2 px-3 rounded-2xl bg-gradient-to-r from-amber-500 via-rose-500 to-cyan-500 hover:brightness-110 text-white font-black text-[11px] font-mono flex items-center justify-center gap-1.5 shadow-lg cursor-pointer active:scale-[0.98]"
            >
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>
                ⚡ MỞ {platformDisplayName.toUpperCase()} LÀM CÙNG LÚC ({isYouTube ? 'ĐĂNG KÝ • THÍCH • CMT' : 'FOLLOW • TIM • CMT • SHARE'}) → ĐỐI SOÁT AI
              </span>
            </button>
          )}

          {/* 5 Ô VUÔNG CHỨC NĂNG SIÊU ĐẸP (ASPECT-SQUARE - ĐỒNG BỘ 100%) */}
          <div className="grid grid-cols-5 gap-1.5 text-center">
            {/* Ô 1: Xem 15s trên chính nền tảng */}
            <button
              type="button"
              disabled={claimedActions.watch}
              onClick={handleWatchAction}
              className={`aspect-square rounded-2xl p-1.5 sm:p-2 border flex flex-col items-center justify-between transition-all group ${
                claimedActions.watch
                  ? 'bg-gradient-to-b from-blue-600/30 to-emerald-600/20 border-emerald-500/60 shadow-lg shadow-emerald-950/40 cursor-not-allowed'
                  : 'bg-white/[0.04] border-white/10 hover:border-white/30 hover:bg-white/[0.08] cursor-pointer'
              }`}
              title={`Mở ${platformDisplayName} xem 15s rồi quay lại xác nhận`}
            >
              <span className="text-[9px] font-mono font-bold text-slate-400">Xem 15s</span>
              <div className={`w-7 h-7 sm:w-8 sm:h-8 rounded-xl flex items-center justify-center transition-transform group-hover:scale-110 ${
                claimedActions.watch ? 'bg-emerald-500 text-white shadow-md' : 'bg-white/10 text-cyan-400'
              }`}>
                {claimedActions.watch ? <CheckCircle2 className="w-4 h-4" /> : <ExternalLink className="w-4 h-4" />}
              </div>
              <span className={`text-[9px] font-mono font-black ${claimedActions.watch ? 'text-emerald-300' : 'text-slate-300'}`}>
                {claimedActions.watch ? '✓ Đã xong' : `${timeLeft}s`}
              </span>
            </button>

            {/* Ô 2: Follow / Đăng Ký Kênh */}
            <button
              type="button"
              disabled={claimedActions.follow}
              onClick={handleFollowAction}
              className={`aspect-square rounded-2xl p-1.5 sm:p-2 border flex flex-col items-center justify-between transition-all group ${
                claimedActions.follow
                  ? 'bg-gradient-to-b from-emerald-600/30 to-teal-600/20 border-emerald-500/60 shadow-lg shadow-emerald-950/40 cursor-not-allowed'
                  : 'bg-white/[0.04] border-white/10 hover:border-white/30 hover:bg-white/[0.08] cursor-pointer'
              }`}
            >
              <span className="text-[9px] font-mono font-bold text-slate-400 truncate w-full px-0.5">
                {isYouTube ? 'Đăng Ký' : isFacebook ? 'Theo Dõi' : 'Follow'}
              </span>
              <div className={`w-7 h-7 sm:w-8 sm:h-8 rounded-xl flex items-center justify-center transition-transform group-hover:scale-110 ${
                claimedActions.follow ? 'bg-emerald-500 text-white shadow-md' : 'bg-white/10 text-purple-400'
              }`}>
                {claimedActions.follow ? <CheckCircle2 className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
              </div>
              <span className={`text-[9px] font-mono font-black ${claimedActions.follow ? 'text-emerald-300' : 'text-slate-300'}`}>
                {claimedActions.follow ? '✓ Đã xong' : '+200 Xu'}
              </span>
            </button>

            {/* Ô 3: Thả Tim / Thích Video */}
            <button
              type="button"
              disabled={claimedActions.like}
              onClick={(e) => {
                e.stopPropagation();
                triggerLikeEffect();
                handleLikeAction(e);
              }}
              className={`aspect-square rounded-2xl p-1.5 sm:p-2 border flex flex-col items-center justify-between transition-all group ${
                claimedActions.like
                  ? 'bg-gradient-to-b from-rose-600/30 to-red-600/20 border-rose-500/60 shadow-lg shadow-rose-950/40 cursor-not-allowed'
                  : 'bg-white/[0.04] border-white/10 hover:border-white/30 hover:bg-white/[0.08] cursor-pointer'
              }`}
            >
              <span className="text-[9px] font-mono font-bold text-slate-400 truncate w-full px-0.5">
                {isYouTube ? 'Thích' : isFacebook ? 'Thích' : 'Thả Tim'}
              </span>
              <div className={`w-7 h-7 sm:w-8 sm:h-8 rounded-xl flex items-center justify-center transition-transform group-hover:scale-110 ${
                claimedActions.like ? 'bg-rose-600 text-white shadow-md' : 'bg-white/10 text-rose-400'
              }`}>
                <Heart className={`w-4 h-4 ${claimedActions.like ? 'fill-white' : ''}`} />
              </div>
              <span className={`text-[9px] font-mono font-black ${claimedActions.like ? 'text-rose-300' : 'text-slate-300'}`}>
                {claimedActions.like ? '✓ Đã xong' : '+100 Xu'}
              </span>
            </button>

            {/* Ô 4: Bình Luận */}
            <button
              type="button"
              disabled={claimedActions.comment}
              onClick={(e) => {
                e.stopPropagation();
                if (!claimedActions.comment) setShowCommentSheet(true);
              }}
              className={`aspect-square rounded-2xl p-1.5 sm:p-2 border flex flex-col items-center justify-between transition-all group ${
                claimedActions.comment
                  ? 'bg-gradient-to-b from-cyan-600/30 to-blue-600/20 border-cyan-500/60 shadow-lg shadow-cyan-950/40 cursor-not-allowed'
                  : 'bg-white/[0.04] border-white/10 hover:border-white/30 hover:bg-white/[0.08] cursor-pointer'
              }`}
            >
              <span className="text-[9px] font-mono font-bold text-slate-400 truncate w-full px-0.5">Bình Luận</span>
              <div className={`w-7 h-7 sm:w-8 sm:h-8 rounded-xl flex items-center justify-center transition-transform group-hover:scale-110 ${
                claimedActions.comment ? 'bg-cyan-600 text-white shadow-md' : 'bg-white/10 text-cyan-400'
              }`}>
                {claimedActions.comment ? <CheckCircle2 className="w-4 h-4" /> : <MessageSquare className="w-4 h-4" />}
              </div>
              <span className={`text-[9px] font-mono font-black ${claimedActions.comment ? 'text-cyan-300' : 'text-slate-300'}`}>
                {claimedActions.comment ? '✓ Đã xong' : '+200 Xu'}
              </span>
            </button>

            {/* Ô 5: Chia Sẻ */}
            <button
              type="button"
              disabled={claimedActions.share}
              onClick={handleShareAction}
              className={`aspect-square rounded-2xl p-1.5 sm:p-2 border flex flex-col items-center justify-between transition-all group ${
                claimedActions.share
                  ? 'bg-gradient-to-b from-blue-600/30 to-indigo-600/20 border-blue-500/60 shadow-lg shadow-blue-950/40 cursor-not-allowed'
                  : 'bg-white/[0.04] border-white/10 hover:border-white/30 hover:bg-white/[0.08] cursor-pointer'
              }`}
            >
              <span className="text-[9px] font-mono font-bold text-slate-400 truncate w-full px-0.5">Chia Sẻ</span>
              <div className={`w-7 h-7 sm:w-8 sm:h-8 rounded-xl flex items-center justify-center transition-transform group-hover:scale-110 ${
                claimedActions.share ? 'bg-blue-600 text-white shadow-md' : 'bg-white/10 text-blue-400'
              }`}>
                {claimedActions.share ? <CheckCircle2 className="w-4 h-4" /> : <Share2 className="w-4 h-4" />}
              </div>
              <span className={`text-[9px] font-mono font-black ${claimedActions.share ? 'text-blue-300' : 'text-slate-300'}`}>
                {claimedActions.share ? '✓ Đã xong' : '+240 Xu'}
              </span>
            </button>
          </div>

          {/* 15-SECOND PLATFORM WATCH PROGRESS BAR */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-mono">
              <span className="text-slate-300 flex items-center gap-1">
                <Clock className="h-3.5 w-3.5 text-rose-400" />
                {claimedActions.watch ? (
                  <span className="text-emerald-400 font-bold flex items-center gap-1">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Đã xem đủ 15s trên {platformDisplayName} (+200 Xu)!
                  </span>
                ) : (
                  <span>Xem trên {platformDisplayName}: <strong className="text-rose-400 font-bold">{timeLeft}s</strong> còn lại</span>
                )}
              </span>
              <span className="font-black text-neonGold font-mono-numbers">
                Đã thu: +{totalEarnedInSession.toLocaleString()} Xu / Tối đa 940 Xu
              </span>
            </div>

            <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden relative">
              <div 
                className="h-full bg-gradient-to-r from-[#FE2C55] via-purple-500 to-[#25F4EE] transition-all duration-500 shadow-[0_0_12px_rgba(254,44,85,0.6)]"
                style={{ width: `${((15 - (claimedActions.watch ? 0 : timeLeft)) / 15) * 100}%` }}
              />
            </div>
          </div>

          {/* DUAL AI AGENT + BOT VERIFICATION PANEL WITH CONDITIONAL CLAIM GATE */}
          {pendingFraudAction && (
            <div className="-mx-2">
              <DualAiVerificationOverlay
                platformDisplayName={platformDisplayName}
                actionLabel={
                  pendingFraudAction === 'combo'
                    ? `Combo ${pendingBatchActions.length} nhiệm vụ trên ${platformDisplayName} (${runnerTask.channelHandle})`
                    : `Xác nhận ${pendingFraudAction === 'watch' ? 'XEM VIDEO 15s' : pendingFraudAction.toUpperCase()} trên ${platformDisplayName} (${runnerTask.channelHandle})`
                }
                coinsToEarn={
                  pendingFraudAction === 'combo'
                    ? pendingBatchActions.reduce(
                        (s, a) =>
                          s +
                          (a === 'follow'
                            ? TASK_ACTION_REWARDS.FOLLOW
                            : a === 'like'
                              ? TASK_ACTION_REWARDS.LIKE
                              : a === 'comment'
                                ? TASK_ACTION_REWARDS.COMMENT
                                : TASK_ACTION_REWARDS.SHARE),
                        0
                      )
                    : pendingFraudAction === 'watch'
                      ? TASK_ACTION_REWARDS.WATCH_15S
                      : pendingFraudAction === 'follow'
                        ? TASK_ACTION_REWARDS.FOLLOW
                        : pendingFraudAction === 'like'
                          ? TASK_ACTION_REWARDS.LIKE
                          : pendingFraudAction === 'share'
                            ? TASK_ACTION_REWARDS.SHARE
                            : TASK_ACTION_REWARDS.COMMENT
                }
                targetUrl={getDestinationUrl()}
                countdownMs={pendingCountdownMs}
                elapsedSec={Math.max(0, Math.floor((Date.now() - pendingActionStartTime) / 1000))}
                awaySec={pendingAwaySec}
                visitCount={pendingTabLeftCount}
                tabSwitchCount={pendingTabLeftCount}
                needsRedoTabSwitch={failedAtVisitCount !== null && pendingTabLeftCount <= failedAtVisitCount}
                reconcileWaitSec={reconcileWaitSec}
                isVerifying={isPendingVerifying}
                consensus={dualAiConsensus}
                batchReport={dualAiBatchReport}
                batchActions={
                  pendingFraudAction === 'combo'
                    ? pendingBatchActions.map((act) => ({
                        key: act,
                        label:
                          act === 'follow'
                            ? actionFollowName
                            : act === 'like'
                              ? actionLikeName
                              : act === 'comment'
                                ? actionCommentName
                                : 'Chia Sẻ',
                        reward:
                          act === 'follow'
                            ? TASK_ACTION_REWARDS.FOLLOW
                            : act === 'like'
                              ? TASK_ACTION_REWARDS.LIKE
                              : act === 'comment'
                                ? TASK_ACTION_REWARDS.COMMENT
                                : TASK_ACTION_REWARDS.SHARE,
                        done: Boolean(claimedActions[act])
                      }))
                    : undefined
                }
                statusHint={
                  pendingFraudAction === 'combo'
                    ? `Hãy làm cùng lúc Follow, Thích/Tim, Bình Luận trên ${platformDisplayName} rồi quay lại bấm Xác Nhận Tất Cả!`
                    : `Hãy thao tác trực tiếp trên ${platformDisplayName} vừa mở rồi quay lại — bấm Xác Nhận Đã Làm Nhiệm Vụ để AI Agent #1 + #2 & Bot đối soát!`
                }
                onReopenTarget={(openedByLink) => {
                  const pop = openedByLink ? null : launchPlatformExternalTab(getDestinationUrl(pendingFraudAction === 'combo' ? 'watch' : (pendingFraudAction || undefined)));
                  actionTabTrackerRef.current.trackExternalPopup(pop, true);
                }}
                onRunReconcile={() => void runTaskDualAiReconcile()}
                onRunBatchReconcile={pendingFraudAction === 'combo' ? () => void runTaskBatchReconcile() : undefined}
                onClaimVerifiedReward={() => void handleConfirmPendingTaskAction()}
                onClaimBatchRewards={pendingFraudAction === 'combo' ? handleClaimBatchVerifiedRewards : undefined}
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
                  setDualAiConsensus(null);
                  setDualAiBatchReport(null);
                  setFailedAtVisitCount(null);
                  setPendingFraudAction(null);
                }}
              />
            </div>
          )}

          {/* FINISH & NEXT TASK BUTTON (CHUẨN NÚT ĐỎ HỒNG TIKTOK) */}
          <div className="flex items-center justify-between gap-2 pt-0.5">
            <button
              onClick={handleCompleteAndClose}
              disabled={isSubmitting}
              className="w-full py-3.5 px-5 rounded-2xl font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all shadow-xl shadow-rose-950/40 bg-gradient-to-r from-[#FE2C55] via-[#FF0050] to-[#E00045] hover:opacity-95 text-white cursor-pointer active:scale-98 font-display"
            >
              {isSubmitting ? (
                <span>Đang lưu tiến trình...</span>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  <span>HOÀN THÀNH & CHUYỂN SANG NHIỆM VỤ TIẾP THEO</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
