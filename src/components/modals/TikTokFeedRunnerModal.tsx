import React, { useState, useEffect, useRef } from 'react';
import { 
  X, 
  Heart, 
  MessageCircle, 
  Share2, 
  Bookmark,
  UserPlus, 
  UserCheck, 
  Sparkles, 
  ChevronUp, 
  ChevronDown, 
  Music, 
  Flame, 
  CheckCircle2,
  Clock,
  Volume2,
  VolumeX,
  Play,
  Pause,
  ExternalLink,
  Radio,
  Eye,
  Send,
  Layers,
  Check,
  Plus,
  RefreshCw,
  ShoppingBag
} from 'lucide-react';
import { useTikTokApp } from '../../context/TikTokAppContext';
import { TASK_ACTION_REWARDS, TikTokTaskItem, LivestreamTaskItem } from '../../types';
import { INITIAL_CROSS_FOLLOW_ITEMS } from '../../data/crossFollowData';
import { allocateTasksFairlyForMember } from '../../data/weeklyMissions';
import {
  parseMediaUrl,
  getTikTokAvatar,
  getPlatformAvatar,
  resolveRealMediaChannelMeta,
  getCachedMediaChannelMeta,
  isGenericPlaceholderHandle,
  sanitizeMediaUrl,
  isLiveMediaUrl,
  type ResolvedMediaChannelMeta
} from '../../data/videoSources';
import {
  TikTokVideoEmbedPlayer,
  TikTokLiveEmbedPlayer,
  TikTokLiveStudioPlayer,
  YouTubeEmbedPlayer,
  YouTubeLiveEmbedPlayer,
  FacebookEmbedPlayer,
  FacebookLiveEmbedPlayer,
  DirectVideoPlayer
} from '../common/players';
import {
  syncTikTokFollow,
  syncTikTokLike,
  syncTikTokComment,
  syncShareToFacebook
} from '../../services/tiktokActionSync';
import {
  TabVisibilityTracker,
  TelemetryCollector,
  LiveWatchHeartbeat,
  checkFraudProof,
  applyFraudPenalty,
  applySuccessReward,
  isUserBlocked,
  createFollowCommitment,
  formatCountdown,
  getTrustScoreBadge,
  getTrustProfile,
  getFollowedChannelsByUser,
  reportUnfollowViolation,
  MIN_CONFIRM_SECONDS,
  MIN_TAB_TIME_MS,
  type FraudActionType
} from '../../services/antiFraudEngine';
import { verifyPlatformAccountForTask } from '../../services/platformProfileSyncService';
import {
  startBotTaskSession,
  verifyBotTaskSession,
  type BotTaskPlatform,
  type BotTaskAction
} from '../../services/taskVerificationBot';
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


interface UnifiedFeedItem {
  id: string;
  kind: 'video' | 'livestream';
  title: string;
  type: string;
  requiresWatch?: boolean;
  channelName: string;
  channelHandle: string;
  channelAvatar: string;
  targetUrl: string;
  rewardCoins: number;
  videoUrl?: string;
  sampleComments?: string[];
  guide?: string;
  currentViewers?: number;
  roomTitle?: string;
  targetMinutes?: number;
  campaignCategory?: 'community' | 'partner';
  partnerName?: string;
  partnerBadge?: string;
  totalSlots?: number;
  remainingSlots?: number;
  isUrgent?: boolean;
  isBoosted?: boolean;
  platform?: 'tiktok' | 'youtube' | 'facebook';
}

export const TikTokFeedRunnerModal: React.FC = () => {
  const { 
    tasks, 
    livestreamTasks,
    campaigns,
    isFeedRunnerOpen, 
    feedRunnerIsPreview,
    closeFeedRunner, 
    completeTask, 
    deleteCampaign,
    user,
    userCompletedActions,
    connectTikTok,
    claimTaskAction,
    showToast,
    openShareModal,
    interactWithLiveBroadcast,
    feedRunnerFilter,
    feedRunnerPlatform,
    setFeedRunnerPlatform,
    feedRunnerTargetId,
    userMissions,
    openFraudAppealModal,
    openConnect,
    isChannelFollowed,
    syncDiscoveredFollowedChannel,
    followedSyncTick,
    triggerImmediateFraudAlert,
    autoActivatePlatformAccountForTask,
    refreshAiVerificationLedger,
    feedAutoLaunchIntent,
    clearFeedAutoLaunchIntent,
    revokeCanceledTaskAction
  } = useTikTokApp();

  const [filterMode, setFilterMode] = useState<'all' | 'missions' | 'cross_follow' | 'community' | 'partner' | 'live'>('all');
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [timeLeft, setTimeLeft] = useState<number>(15);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [isMuted, setIsMuted] = useState<boolean>(true); // Khởi động muted=true để autoplay 100% trên Safari/Chrome Mobile & Desktop
  const [autoAdvance, setAutoAdvance] = useState<boolean>(false); // GIỮ NGUYÊN VIDEO PHÁT HẾT ĐỘ DÀI, KHÔNG TỰ Ý CHUYỂN
  const [sessionCoinsEarned, setSessionCoinsEarned] = useState<number>(0);
  const [floatingHearts, setFloatingHearts] = useState<{ id: number; x: number; y: number }[]>([]);
  const [showCommentInput, setShowCommentInput] = useState<boolean>(false);
  const [customComment, setCustomComment] = useState<string>('');
  const [playerMode, setPlayerMode] = useState<'stream' | 'embed'>('stream'); // Mặc định stream siêu mượt kèm âm thanh
  const [syncingAction, setSyncingAction] = useState<string | null>(null);
  const [inModalAlert, setInModalAlert] = useState<{ message: string; sub?: string; icon?: string } | null>(null);
  const [resolvedMetaMap, setResolvedMetaMap] = useState<Record<string, ResolvedMediaChannelMeta>>({});
  const [pinnedSessionItemId, setPinnedSessionItemId] = useState<string | null>(null);
  useEffect(() => {
    if (!isFeedRunnerOpen) {
      setPinnedSessionItemId(null);
    }
  }, [isFeedRunnerOpen]);
  // Trạng thái chờ xác minh (hỗ trợ cả đơn nhiệm vụ lẫn Combo 3-4 nhiệm vụ cùng lúc)
  const [pendingVerification, setPendingVerification] = useState<{
    action: 'follow' | 'like' | 'comment' | 'share' | 'watch' | 'livestream' | 'combo';
    batchActions?: ('follow' | 'like' | 'comment' | 'share' | 'watch')[];
    itemId: string;
    tiktokUrl: string;
    commentText?: string;
    coinsToEarn: number;
    label: string;
    openedAt: number;               // Timestamp chuẩn khi bấm mở nền tảng
    minConfirmAt: number;           // Timestamp tham chiếu tối thiểu
    requiredPlatformMs: number;     // Thời gian bắt buộc ở trên tab YouTube / Facebook / TikTok (ms)
    platform?: 'tiktok' | 'youtube' | 'facebook';
    botToken?: string;              // Mã đối soát HMAC T0 của Bot chống gian lận
  } | null>(null);
  // Countdown cho nút Confirm & Bot Live Tab Telemetry
  const [confirmCountdown, setConfirmCountdown] = useState<number>(0);
  const [pendingElapsedSec, setPendingElapsedSec] = useState<number>(0);
  const [liveTabStats, setLiveTabStats] = useState<{ totalHiddenMs: number; tabLeftCount: number; externalLaunchCount: number }>({
    totalHiddenMs: 0,
    tabLeftCount: 0,
    externalLaunchCount: 0
  });
  const [evidenceProofImage, setEvidenceProofImage] = useState<string | null>(null);
  const [evidenceProofMeta, setEvidenceProofMeta] = useState<PreparedEvidenceScreenshot | null>(null);
  const [dualAiConsensus, setDualAiConsensus] = useState<DualAiConsensusResult | null>(null);
  const [dualAiBatchReport, setDualAiBatchReport] = useState<DualAiBatchResult | null>(null);
  const [isAiReconciling, setIsAiReconciling] = useState<boolean>(false);
  const [reconcileWaitSec, setReconcileWaitSec] = useState<number>(0);
  const [failedAtVisitCount, setFailedAtVisitCount] = useState<number | null>(null);
  const [liveTargetStatus, setLiveTargetStatus] = useState<LiveTargetActionStatus>({
    followed: false,
    liked: false,
    commented: false,
    shared: false,
    watched: false,
    sourceLabel: 'Đang kiểm tra...',
    checkedAt: ''
  });
  const [readyWatchClaim, setReadyWatchClaim] = useState<{
    itemId: string;
    coins: number;
    consensus: DualAiConsensusResult;
  } | null>(null);
  // Tab visibility tracking - theo dõi user có rời tab không
  const tabTrackerRef = useRef<TabVisibilityTracker>(new TabVisibilityTracker());
  const telemetryRef = useRef<TelemetryCollector>(new TelemetryCollector());
  // Live watch heartbeat - chỉ tính giờ khi tab đang active
  const liveHeartbeatRef = useRef<LiveWatchHeartbeat>(new LiveWatchHeartbeat());
  const [liveActiveSeconds, setLiveActiveSeconds] = useState<number>(0);
  const [liveIsTabActive, setLiveIsTabActive] = useState<boolean>(true);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  // Cảm ứng vuốt chạm (Touch Swipe) cho điện thoại di động & máy tính bảng (Tablet)
  const touchStartY = useRef<number>(0);
  const touchEndY = useRef<number>(0);


  // Kiểm tra hoàn thành nhiệm vụ ngày (Bắt buộc xong nhiệm vụ ngày mới mở Live & Follow chéo - Admin & Whitelisted được toàn quyền)
  const dailyMissions = userMissions?.filter(m => m.category === 'daily') || [];
  const isDailyMissionsCompleted = (user.isAdmin || user.hasAllPermissions || user.isWhitelisted || user.canFollowCrossUnrestricted)
    ? true
    : (dailyMissions.length > 0 && dailyMissions.every(m => m.status === 'claimed' || m.status === 'completed' || m.completedCount >= m.targetCount));

  // Per-task claimed actions tracking (Idempotent 1 time only)
  const [taskClaimedMap, setTaskClaimedMap] = useState<Record<string, {
    follow?: boolean;
    like?: boolean;
    comment?: boolean;
    share?: boolean;
    bookmark?: boolean;
    watch?: boolean;
  }>>({});

  // 1. Toàn bộ Chiến Dịch Thật Tạo Mới & Đang Chạy (Tự động ẩn khi hoàn thành đủ số lượng đã mua hoặc user đã làm xong vĩnh viễn)
  const activeCampaigns = (campaigns || []).filter(c => {
    if (c.status === 'completed' || (c.completedQuantity || 0) >= (c.targetQuantity || 100)) return false;
    if ((userCompletedActions?.[c.id] as any)?.completedFullTask) return false;
    const isMulti = c.type === 'multi_target' || (c.title || '').toLowerCase().includes('combo');
    if (!isMulti && userCompletedActions?.[c.id]) return false;
    if (!isMulti && c.type === 'follow' && isChannelFollowed(c.channelHandle)) return false;
    const cPlat = (c.platform || (c.targetUrl?.toLowerCase().includes('youtube') ? 'youtube' : c.targetUrl?.toLowerCase().includes('facebook') ? 'facebook' : 'tiktok')) as BotTaskPlatform;
    const perfHandle = cPlat === 'youtube' ? user?.youtubeConnected : cPlat === 'facebook' ? user?.facebookConnected : user?.tiktokConnected;
    if (isMulti) {
      const doneFollow = Boolean(isChannelFollowed(c.channelHandle) || hasPermanentActionCompletion({ userEmail: user?.email, performerHandle: perfHandle, taskId: c.id, platform: cPlat, action: 'follow', targetHandle: c.channelHandle, targetUrl: c.targetUrl, userCompletedActions }));
      const doneLike = hasPermanentActionCompletion({ userEmail: user?.email, performerHandle: perfHandle, taskId: c.id, platform: cPlat, action: 'like', targetHandle: c.channelHandle, targetUrl: c.targetUrl, userCompletedActions });
      const doneComment = hasPermanentActionCompletion({ userEmail: user?.email, performerHandle: perfHandle, taskId: c.id, platform: cPlat, action: 'comment', targetHandle: c.channelHandle, targetUrl: c.targetUrl, userCompletedActions });
      return !(doneFollow && doneLike && doneComment);
    }
    return !hasPermanentActionCompletion({
      userEmail: user?.email,
      performerHandle: perfHandle,
      taskId: c.id,
      platform: cPlat,
      action: c.type,
      targetHandle: c.channelHandle,
      targetUrl: c.targetUrl,
      userCompletedActions
    });
  });

  const createdCampaignFeedItems: UnifiedFeedItem[] = activeCampaigns.map((c) => {
    const titleLower = (c.title || '').toLowerCase();
    const targetUrlLower = (c.targetUrl || '').toLowerCase();

    const isMulti = c.type === 'multi_target' || titleLower.includes('combo');
    const isFollow = !isMulti && (c.type === 'follow' || titleLower.includes('follow') || titleLower.includes('follower'));
    const isLike = !isMulti && (c.type === 'like' || titleLower.includes('thả tim') || titleLower.includes('like'));
    const isComment = !isMulti && (c.type === 'comment' || titleLower.includes('bình luận') || titleLower.includes('comment'));
    const isShare = !isMulti && (c.type === 'share' || titleLower.includes('chia sẻ') || titleLower.includes('share'));
    const isPaidWatchOnly = !isMulti && (c.type === 'watch' || titleLower.includes('giữ chân') || titleLower.includes('lượt xem')) && !titleLower.includes('tặng');
    
    const parsedInfo = parseMediaUrl(c.targetUrl, c.channelHandle);
    
    // Livestream: Nhận diện toàn diện mọi định dạng link live (TikTok / YouTube / Facebook Live / Mắt xem live)
    const isLive = !isMulti && !isFollow && !isLike && !isComment && !isShare && (
      c.type === 'livestream' || 
      c.type === 'livestream_viewers' || 
      c.type === 'mega_live' || 
      Boolean(c.livestreamMinutes) ||
      targetUrlLower.includes('/live') ||
      targetUrlLower.includes('livestream') ||
      parsedInfo.isLive
    );
    
    const itemPlatformResolved = (c.platform || (parsedInfo.platform as any) || (targetUrlLower.includes('facebook.com') ? 'facebook' : (targetUrlLower.includes('youtube.com') || targetUrlLower.includes('youtu.be')) ? 'youtube' : 'tiktok')) as 'tiktok' | 'youtube' | 'facebook';
    const cachedMeta = getCachedMediaChannelMeta(c.targetUrl);
    const displayName = cachedMeta?.channelName || c.channelName || (!isGenericPlaceholderHandle(c.channelHandle) ? c.channelHandle : parsedInfo.channelName);
    const displayHandle = cachedMeta?.channelHandle || (!isGenericPlaceholderHandle(c.channelHandle) ? c.channelHandle : displayName);
    const avatar = cachedMeta?.channelAvatar || c.channelAvatar || getPlatformAvatar(itemPlatformResolved, displayHandle);
    const reward = isMulti
      ? (TASK_ACTION_REWARDS.FOLLOW + TASK_ACTION_REWARDS.LIKE + TASK_ACTION_REWARDS.COMMENT)
      : (isLive ? 400 : (isFollow ? 200 : (isLike ? 100 : (isComment ? 200 : (isShare ? 240 : 200)))));

    return {
      id: c.id,
      kind: isLive ? 'livestream' : 'video',
      title: c.title,
      type: isMulti ? 'combo' : c.type,
      requiresWatch: isLive || isPaidWatchOnly,
      channelName: displayName,
      channelHandle: displayHandle,
      channelAvatar: avatar,
      targetUrl: c.targetUrl,
      rewardCoins: reward,
      videoUrl: c.videoPreviewUrl || parseMediaUrl(c.targetUrl, c.channelHandle).streamUrl,
      sampleComments: [
        'Chiến dịch chất lượng quá!',
        'Ủng hộ kênh bạn nhé ❤️',
        'Đã tương tác đầy đủ cho kênh!'
      ],
      guide: c.instructions || 'Tương tác thật 100% để nhận Xu thưởng vào ví.',
      campaignCategory: 'partner',
      partnerName: 'Chiến Dịch Đang Chạy',
      partnerBadge: c.isBoosted ? '🔥 TOP 1 TOÀN SÀN' : (isMulti ? '⭐ Combo Đa Tương Tác' : (isLive ? '🔴 Live Thật' : 'Chiến Dịch Thật')),
      totalSlots: c.targetQuantity,
      remainingSlots: Math.max(1, c.targetQuantity - (c.completedQuantity || 0)),
      isUrgent: true,
      isBoosted: c.isBoosted,
      platform: itemPlatformResolved
    };
  });

  // Thứ tự ưu tiên sắp xếp nhiệm vụ theo chuỗi tuần tự chuẩn: follow -> like -> comment -> share -> watch -> livestream
  const TASK_TYPE_ORDER: Record<string, number> = {
    follow: 1,
    like: 2,
    comment: 3,
    share: 4,
    watch: 5,
    livestream: 6,
    livestream_viewers: 6
  };

  // Hàm loại bỏ hoàn toàn trùng lặp và phân nhóm tuần tự nghiêm ngặt theo loại nhiệm vụ
  const deduplicateAndSortFeed = (items: UnifiedFeedItem[]): UnifiedFeedItem[] => {
    const seen = new Set<string>();
    const unique: UnifiedFeedItem[] = [];

    for (const item of items) {
      const normUrl = (item.targetUrl || '').trim().toLowerCase().replace(/\/+$/, '');
      const normHandle = (item.channelHandle || '').trim().toLowerCase();
      const dedupKey = normUrl || normHandle || item.id;

      if (!seen.has(dedupKey)) {
        seen.add(dedupKey);
        unique.push(item);
      }
    }

    return unique.sort((a, b) => {
      // 0. Test item xem thử luôn đứng TOP #1
      if (a.id.startsWith('test_top1_') && !b.id.startsWith('test_top1_')) return -1;
      if (!a.id.startsWith('test_top1_') && b.id.startsWith('test_top1_')) return 1;

      // 1. Ưu tiên hàng đầu cho các chiến dịch được đẩy TOP (isBoosted)
      if (a.isBoosted && !b.isBoosted) return -1;
      if (!a.isBoosted && b.isBoosted) return 1;

      // 2. Sắp xếp tuần tự nghiêm ngặt theo nhóm chuỗi nhiệm vụ: Follow -> Like -> Comment -> Share -> Watch -> Live
      const orderA = TASK_TYPE_ORDER[a.type || (a.kind === 'livestream' ? 'livestream' : 'watch')] || 99;
      const orderB = TASK_TYPE_ORDER[b.type || (b.kind === 'livestream' ? 'livestream' : 'watch')] || 99;
      if (orderA !== orderB) return orderA - orderB;

      return 0;
    });
  };

  // Dynamic custom test feed item if targetUrl / handle is passed directly from CreateCampaign test
  const customTestItem: UnifiedFeedItem | null = (() => {
    if (!(feedRunnerTargetId && (typeof feedRunnerTargetId === 'string') && (feedRunnerTargetId.startsWith('http') || feedRunnerTargetId.startsWith('@')))) {
      return null;
    }
    const parsedTest = parseMediaUrl(feedRunnerTargetId);
    const cachedTestMeta = getCachedMediaChannelMeta(feedRunnerTargetId);
    const testPlatform = (parsedTest.platform === 'direct' ? 'tiktok' : parsedTest.platform) as 'tiktok' | 'youtube' | 'facebook';
    const testChannelName = cachedTestMeta?.channelName || (!isGenericPlaceholderHandle(parsedTest.channelName) ? parsedTest.channelName : (testPlatform === 'youtube' ? 'Kênh YouTube' : testPlatform === 'facebook' ? 'Fanpage Facebook' : 'Kênh TikTok'));
    const testChannelHandle = cachedTestMeta?.channelHandle || (!isGenericPlaceholderHandle(parsedTest.handle) ? parsedTest.handle : testChannelName);
    const testAvatar = cachedTestMeta?.channelAvatar || getPlatformAvatar(testPlatform, testChannelHandle);
    const testIsLive = isLiveMediaUrl(feedRunnerTargetId);
    return {
      id: `test_top1_${feedRunnerTargetId}`,
      kind: testIsLive ? 'livestream' : 'video',
      title: cachedTestMeta?.videoTitle ? `🔥 [ĐANG XEM THỬ #1] ${cachedTestMeta.videoTitle}` : `🔥 [ĐANG XEM THỬ #1] ${testChannelName}`,
      type: testIsLive ? 'livestream' : 'watch',
      requiresWatch: false,
      channelName: testChannelName,
      channelHandle: testChannelHandle,
      channelAvatar: testAvatar,
      targetUrl: feedRunnerTargetId,
      rewardCoins: 500,
      videoUrl: parsedTest.streamUrl,
      sampleComments: [
        'Nội dung rất hay và chất lượng ❤️',
        'Đã tương tác đầy đủ cho phiên live/video của bạn!',
        'Kênh phát trực tiếp siêu nét và uy tín!'
      ],
      guide: 'Xem trước phiên live / video thực tế trên Feed người dùng.',
      campaignCategory: 'partner',
      partnerName: 'Xem Thử Chiến Dịch',
      partnerBadge: '🔥 TOP 1 ĐANG TEST',
      totalSlots: 1000,
      remainingSlots: 999,
      isUrgent: true,
      isBoosted: true,
      platform: testPlatform
    };
  })();

  // 2. Toàn bộ Nhiệm Vụ Thật Từ Tasks & Livestream Tasks (Đồng bộ tức thì lên Feed, tự động ẩn khi đã làm)
  const tasksFeedItems: UnifiedFeedItem[] = (tasks || [])
    .filter(t => t.status === 'open' && (t.remainingSlots || 0) > 0 && !userCompletedActions?.[t.id] && !(t.type === 'follow' && isChannelFollowed(t.channelHandle)))
    .map(t => {
      const parsed = parseMediaUrl(t.targetUrl || t.videoPreviewUrl || '', t.channelHandle);
      const isLive = t.type === 'livestream' || parsed.isLive;
      const taskPlat = (t.platform || (parsed.platform === 'direct' ? 'tiktok' : parsed.platform)) as 'tiktok' | 'youtube' | 'facebook';
      const cachedTaskMeta = getCachedMediaChannelMeta(t.targetUrl || '');
      const taskChannelName = cachedTaskMeta?.channelName || t.channelName || t.channelHandle;
      const taskChannelHandle = cachedTaskMeta?.channelHandle || t.channelHandle;
      const validStoredAvatar = t.channelAvatar && !t.channelAvatar.includes('unsplash.com') ? t.channelAvatar : null;
      return {
        id: t.id,
        kind: isLive ? 'livestream' : 'video',
        title: t.title,
        type: t.type,
        requiresWatch: t.requiresWatch || isLive,
        channelName: taskChannelName,
        channelHandle: taskChannelHandle,
        channelAvatar: cachedTaskMeta?.channelAvatar || validStoredAvatar || getPlatformAvatar(taskPlat, taskChannelHandle),
        targetUrl: t.targetUrl,
        rewardCoins: t.rewardCoins,
        videoUrl: t.videoPreviewUrl || parsed.streamUrl,
        sampleComments: t.sampleComments || [
          'Ủng hộ kênh bạn nhé ❤️',
          'Nội dung rất hay và chất lượng!',
          'Đã tương tác đầy đủ cho kênh!'
        ],
        guide: t.guide || 'Tương tác thật 100% để nhận Xu thưởng vào ví.',
        campaignCategory: t.campaignCategory || 'partner',
        partnerName: t.partnerName || 'Chiến Dịch Đối Tác',
        partnerBadge: t.partnerBadge || (isLive ? '🔴 Live Thật' : 'Nhiệm Vụ Thật'),
        totalSlots: t.totalSlots,
        remainingSlots: t.remainingSlots,
        isUrgent: t.isUrgent,
        isBoosted: false,
        platform: taskPlat
      };
    });

  const liveTasksFeedItems: UnifiedFeedItem[] = (livestreamTasks || [])
    .filter(l => l.status === 'live' && !l.isLocked && !userCompletedActions?.[l.id])
    .map(l => {
      const parsedLive = parseMediaUrl(l.targetUrl || '', l.channelHandle);
      const livePlat = ((l as any).platform || (parsedLive.platform === 'direct' ? 'tiktok' : parsedLive.platform)) as 'tiktok' | 'youtube' | 'facebook';
      const cachedLiveMeta = getCachedMediaChannelMeta(l.targetUrl || '');
      const validLiveAvatar = l.channelAvatar && !l.channelAvatar.includes('unsplash.com') ? l.channelAvatar : null;
      return {
        id: l.id,
        kind: 'livestream',
        title: l.roomTitle || `🔴 LIVE STREAM: ${cachedLiveMeta?.channelName || l.channelName || l.channelHandle}`,
        type: 'livestream',
        requiresWatch: true,
        channelName: cachedLiveMeta?.channelName || l.channelName || l.channelHandle,
        channelHandle: cachedLiveMeta?.channelHandle || l.channelHandle,
        channelAvatar: cachedLiveMeta?.channelAvatar || validLiveAvatar || getPlatformAvatar(livePlat, l.channelHandle),
        targetUrl:
          l.targetUrl ||
          (livePlat === 'youtube'
            ? `https://www.youtube.com/@${(l.channelHandle || '').replace(/^@+/, '')}/live`
            : livePlat === 'facebook'
              ? `https://www.facebook.com/${(l.channelHandle || '').replace(/^@+/, '')}/live`
              : `https://www.tiktok.com/@${(l.channelHandle || '').replace(/^@+/, '')}/live`),
        rewardCoins: l.totalRewardCoins || 500,
        videoUrl: l.targetUrl,
        sampleComments: [
          'Livestream cuốn quá bạn ơi!',
          'Đã thả tim và ủng hộ phiên live ❤️',
          'Chúc phiên live bùng nổ doanh số!'
        ],
        guide: `Xem phiên live ${l.targetMinutes || 3} phút để nhận +${(l.totalRewardCoins || 500).toLocaleString()} Xu.`,
        currentViewers: l.currentViewers || 1420,
        roomTitle: l.roomTitle,
        targetMinutes: l.targetMinutes || 3,
        campaignCategory: 'partner',
        partnerName: cachedLiveMeta?.channelName || l.channelName || l.channelHandle,
        partnerBadge: '🔴 Live Thật 100%',
        totalSlots: 1000,
        remainingSlots: 999,
        isUrgent: true,
        isBoosted: true,
        platform: livePlat
      };
    });

  const paidBaseFeedItems: UnifiedFeedItem[] = [
    ...(customTestItem ? [customTestItem] : []),
    ...createdCampaignFeedItems,
    ...tasksFeedItems,
    ...liveTasksFeedItems
  ];

  // Nếu không có / quá ít chiến dịch mua gói -> Chỉ lấy Follow Chéo ĐÚNG NỀN TẢNG đang lọc (tuyệt đối không trộn chéo TikTok/FB vào YouTube!)
  const crossFallbackFeedItems: UnifiedFeedItem[] = paidBaseFeedItems.filter(p => !feedRunnerPlatform || feedRunnerPlatform === 'all' || (p.platform || 'tiktok') === feedRunnerPlatform).length >= 3
    ? []
    : INITIAL_CROSS_FOLLOW_ITEMS
        .map(cf => {
          const cfPlat = ((cf as any).platform || (cf.targetUrl?.toLowerCase().includes('youtube') ? 'youtube' : cf.targetUrl?.toLowerCase().includes('facebook') ? 'facebook' : 'tiktok')) as 'tiktok' | 'youtube' | 'facebook';
          return { cf, cfPlat };
        })
        .filter(({ cfPlat }) => !feedRunnerPlatform || feedRunnerPlatform === 'all' || cfPlat === feedRunnerPlatform)
        .map(({ cf, cfPlat }) => ({
          id: cf.id,
          kind: 'video' as const,
          title: cf.title,
          type: cf.type,
          requiresWatch: cf.type === 'watch',
          channelName: cf.channelName,
          channelHandle: cf.channelHandle,
          channelAvatar: cf.channelAvatar || getPlatformAvatar(cfPlat, cf.channelHandle),
          targetUrl: cf.targetUrl,
          rewardCoins: cf.rewardXu || 200,
          videoUrl: parseMediaUrl(cf.targetUrl || '', cf.channelHandle).streamUrl,
          sampleComments: [
            'Ủng hộ kênh bạn nhé ❤️',
            'Tương tác chéo uy tín 100%!',
            'Đã tương tác đầy đủ cho kênh!'
          ],
          guide: `Nhiệm vụ Follow chéo ${cfPlat === 'youtube' ? 'YouTube' : cfPlat === 'facebook' ? 'Facebook' : 'TikTok'} — Hoàn thành ngay để nhận Xu thưởng.`,
          campaignCategory: 'community' as const,
          partnerName: `Follow Chéo ${cfPlat === 'youtube' ? 'YouTube' : cfPlat === 'facebook' ? 'Facebook' : 'TikTok'}`,
          partnerBadge: '🤝 Follow Chéo',
          totalSlots: cf.followersCount || 1000,
          remainingSlots: Math.max(10, (cf.followersCount || 1000) - (cf.completedByUsersCount || 0)),
          isUrgent: false,
          isBoosted: false,
          platform: cfPlat
        }));

  const allRawFeedItems: UnifiedFeedItem[] = allocateTasksFairlyForMember(
    [...paidBaseFeedItems, ...crossFallbackFeedItems].filter(i => {
      const isPinned = pinnedSessionItemId && i.id === pinnedSessionItemId;
      const itemPlat = (i.platform || 'tiktok') as BotTaskPlatform;
      const isCombo = i.type === 'combo' || i.type === 'multi_target' || (i.title || '').toLowerCase().includes('combo');
      const perfHandle = itemPlat === 'youtube' ? user?.youtubeConnected : itemPlat === 'facebook' ? user?.facebookConnected : user?.tiktokConnected;
      if (!isPinned && (userCompletedActions?.[i.id] as any)?.completedFullTask) return false;
      if (!isPinned && !isCombo && userCompletedActions?.[i.id]) return false;
      if (!isPinned && (i.type === 'follow' || isCombo) && isChannelFollowed(i.channelHandle, i.targetUrl, itemPlat)) return false;
      if (!isPinned && isCombo) {
        const doneFollow = Boolean(isChannelFollowed(i.channelHandle, i.targetUrl, itemPlat) || hasPermanentActionCompletion({ userEmail: user?.email, performerHandle: perfHandle, taskId: i.id, platform: itemPlat, action: 'follow', targetHandle: i.channelHandle, targetUrl: i.targetUrl, userCompletedActions }));
        const doneLike = hasPermanentActionCompletion({ userEmail: user?.email, performerHandle: perfHandle, taskId: i.id, platform: itemPlat, action: 'like', targetHandle: i.channelHandle, targetUrl: i.targetUrl, userCompletedActions });
        const doneComment = hasPermanentActionCompletion({ userEmail: user?.email, performerHandle: perfHandle, taskId: i.id, platform: itemPlat, action: 'comment', targetHandle: i.channelHandle, targetUrl: i.targetUrl, userCompletedActions });
        if (doneFollow && doneLike && doneComment) return false;
      } else if (
        !isPinned &&
        hasPermanentActionCompletion({
          userEmail: user?.email,
          performerHandle: perfHandle,
          taskId: i.id,
          platform: itemPlat,
          action: i.type,
          targetHandle: i.channelHandle,
          targetUrl: i.targetUrl,
          userCompletedActions
        })
      ) {
        return false;
      }
      // Lọc nghiêm ngặt 100% đúng chủ đề nền tảng (YouTube chỉ hiện YouTube, Facebook chỉ hiện Facebook, TikTok chỉ hiện TikTok)
      if (feedRunnerPlatform && feedRunnerPlatform !== 'all') {
        if (itemPlat !== feedRunnerPlatform) return false;
      }
      return true;
    }),
    user?.email || user?.id || 'guest',
    undefined,
    { excludeTaskIds: pinnedSessionItemId ? undefined : userCompletedActions }
  );

  // CHỈ HIỂN THỊ 100% CHIẾN DỊCH & NHIỆM VỤ THẬT ĐANG CHẠY (ĐỒNG BỘ 100% TỪ MỌI NỀN TẢNG)
  const allFeedDeduplicated = deduplicateAndSortFeed(allRawFeedItems);

  const missionsFeedDeduplicated = deduplicateAndSortFeed(
    allRawFeedItems.filter(i => i.kind === 'video')
  );

  const liveFeedDeduplicated = deduplicateAndSortFeed(
    allRawFeedItems.filter(i => i.kind === 'livestream')
  );

  const partnerFeedDeduplicated = allFeedDeduplicated;
  const crossFeedDeduplicated = allFeedDeduplicated.filter(i => i.type === 'follow');

  // CHUỖI TOÀN BỘ VIDEO & CHIẾN DỊCH HỆ THỐNG LIÊN KẾT ĐỒNG BỘ
  const combinedFeed: UnifiedFeedItem[] = 
    filterMode === 'missions' ? missionsFeedDeduplicated :
    filterMode === 'live' ? liveFeedDeduplicated :
    filterMode === 'partner' ? partnerFeedDeduplicated :
    filterMode === 'cross_follow' ? crossFeedDeduplicated :
    allFeedDeduplicated;

  // Counts for each category
  const countAll = allFeedDeduplicated.length;
  const countMissions = missionsFeedDeduplicated.length;
  const countLive = liveFeedDeduplicated.length;
  const countPartner = partnerFeedDeduplicated.length;
  const countCross = crossFeedDeduplicated.length;

  const emptyPlat = (feedRunnerPlatform && feedRunnerPlatform !== 'all' ? feedRunnerPlatform : 'tiktok') as 'tiktok' | 'youtube' | 'facebook';
  const emptyPlatLabel = emptyPlat === 'youtube' ? 'YouTube' : emptyPlat === 'facebook' ? 'Facebook' : 'TikTok';
  const emptyPlaceholderItem: UnifiedFeedItem = {
    id: 'empty_campaign_placeholder',
    kind: 'video',
    platform: emptyPlat,
    title: `Chưa có chiến dịch ${emptyPlatLabel} nào đang chạy`,
    type: 'follow',
    requiresWatch: false,
    channelName: `Hệ Thống ${emptyPlatLabel} AVA FOLLOW`,
    channelHandle: `@avalive_${emptyPlat}`,
    channelAvatar: getPlatformAvatar(emptyPlat, `@avalive_${emptyPlat}`),
    targetUrl: emptyPlat === 'youtube' ? 'https://www.youtube.com' : emptyPlat === 'facebook' ? 'https://www.facebook.com' : 'https://www.tiktok.com',
    rewardCoins: 0,
    videoUrl: '',
    sampleComments: [],
    guide: `Tạo chiến dịch ${emptyPlatLabel} mới để xuất hiện trên Feed ${emptyPlatLabel}.`,
    campaignCategory: 'partner',
    partnerName: `AVA FOLLOW ${emptyPlatLabel}`,
    partnerBadge: `${emptyPlatLabel} • 100% Thật`,
    totalSlots: 0,
    remainingSlots: 0
  };

  const safeFeed = combinedFeed.length > 0 ? combinedFeed : allFeedDeduplicated;
  const currentItem = safeFeed[currentIndex] || safeFeed[0] || emptyPlaceholderItem;

  const currentMediaInfo = parseMediaUrl(currentItem?.targetUrl || currentItem?.videoUrl || '', currentItem?.channelHandle);
  const isLiveItem = currentItem?.kind === 'livestream' || currentItem?.type === 'livestream' || currentMediaInfo.isLive;
  const targetCampaignAction = currentItem?.type || 'follow';

  const isYouTubeItem = Boolean(currentItem?.type === 'youtube' || (currentItem as any)?.platform === 'youtube' || currentMediaInfo?.isYouTube);
  const isFacebookItem = Boolean(currentItem?.type === 'facebook' || (currentItem as any)?.platform === 'facebook' || currentMediaInfo?.isFacebook);
  const itemPlatform: 'youtube' | 'facebook' | 'tiktok' = isYouTubeItem ? 'youtube' : isFacebookItem ? 'facebook' : 'tiktok';
  const itemPlatformDisplayName = isYouTubeItem ? 'YouTube' : isFacebookItem ? 'Facebook' : 'TikTok';

  const currentPerformerForClaim = resolveLockedPerformerIdentity(
    user,
    itemPlatform as 'tiktok' | 'facebook' | 'youtube'
  ).handle;

  const currentItemBaseId = currentItem ? currentItem.id.replace(/^cross_/, '') : '';
  const persistedItemHistory = currentItem
    ? (userCompletedActions?.[currentItem.id] || userCompletedActions?.[currentItemBaseId] || userCompletedActions?.[`cross_${currentItemBaseId}`])
    : undefined;
  const hasRealPaidHistory = Boolean(
    persistedItemHistory &&
    ((persistedItemHistory as any).totalCoinsEarned > 0 || Boolean((persistedItemHistory as any).verifiedProofHash))
  );

  const currentClaimed: {
    follow?: boolean;
    like?: boolean;
    comment?: boolean;
    share?: boolean;
    bookmark?: boolean;
    watch?: boolean;
  } = currentItem && currentItem.id !== 'empty_campaign_placeholder'
    ? {
        follow: Boolean(
              taskClaimedMap[currentItem.id]?.follow ||
              (hasRealPaidHistory && (persistedItemHistory?.followed || Boolean((persistedItemHistory as any)?.revoked))) ||
              isChannelFollowed(currentItem.channelHandle, currentItem.targetUrl, itemPlatform) ||
              hasPermanentActionCompletion({
                userEmail: user?.email,
                performerHandle: currentPerformerForClaim,
                taskId: currentItem.id,
                platform: itemPlatform,
                action: 'follow',
                targetHandle: currentItem.channelHandle,
                targetUrl: currentItem.targetUrl,
                userCompletedActions
              })
            ),
        like: (liveTargetStatus.remoteLikeChecked && liveTargetStatus.remoteLiked === false && !taskClaimedMap[currentItem.id]?.like)
          ? false
          : Boolean(
              taskClaimedMap[currentItem.id]?.like ||
              (hasRealPaidHistory && persistedItemHistory?.liked) ||
              hasPermanentActionCompletion({
                userEmail: user?.email,
                performerHandle: currentPerformerForClaim,
                taskId: currentItem.id,
                platform: itemPlatform,
                action: 'like',
                targetHandle: currentItem.channelHandle,
                targetUrl: currentItem.targetUrl,
                userCompletedActions
              })
            ),
        comment: Boolean(
          taskClaimedMap[currentItem.id]?.comment ||
          (hasRealPaidHistory && persistedItemHistory?.commented) ||
          hasPermanentActionCompletion({
            userEmail: user?.email,
            performerHandle: currentPerformerForClaim,
            taskId: currentItem.id,
            platform: itemPlatform,
            action: 'comment',
            targetHandle: currentItem.channelHandle,
            targetUrl: currentItem.targetUrl,
            userCompletedActions
          })
        ),
        share: Boolean(
          taskClaimedMap[currentItem.id]?.share ||
          (hasRealPaidHistory && persistedItemHistory?.shared) ||
          hasPermanentActionCompletion({
            userEmail: user?.email,
            performerHandle: currentPerformerForClaim,
            taskId: currentItem.id,
            platform: itemPlatform,
            action: 'share',
            targetHandle: currentItem.channelHandle,
            targetUrl: currentItem.targetUrl,
            userCompletedActions
          })
        ),
        bookmark: Boolean(taskClaimedMap[currentItem.id]?.bookmark),
        watch: Boolean(
          taskClaimedMap[currentItem.id]?.watch ||
          (hasRealPaidHistory && persistedItemHistory?.viewed) ||
          hasPermanentActionCompletion({
            userEmail: user?.email,
            performerHandle: currentPerformerForClaim,
            taskId: currentItem.id,
            platform: itemPlatform,
            action: 'watch',
            targetHandle: currentItem.channelHandle,
            targetUrl: currentItem.targetUrl,
            userCompletedActions
          })
        )
      }
    : {};

  // Tự động tra cứu tên kênh thật & logo kênh thật cho item hiện tại trên Feed (YouTube / Facebook / TikTok)
  const cleanCurrentTargetUrl = sanitizeMediaUrl(currentItem?.targetUrl || currentItem?.videoUrl || '');
  useEffect(() => {
    if (!isFeedRunnerOpen || !cleanCurrentTargetUrl || (!cleanCurrentTargetUrl.startsWith('http://') && !cleanCurrentTargetUrl.startsWith('https://'))) return;
    if (resolvedMetaMap[cleanCurrentTargetUrl]) return;
    let active = true;
    resolveRealMediaChannelMeta(cleanCurrentTargetUrl)
      .then((meta) => {
        if (active && meta) {
          setResolvedMetaMap((prev) => ({ ...prev, [cleanCurrentTargetUrl]: meta }));
        }
      })
      .catch(() => {});
    return () => { active = false; };
  }, [isFeedRunnerOpen, cleanCurrentTargetUrl, resolvedMetaMap]);

  const activeResolvedMeta = resolvedMetaMap[cleanCurrentTargetUrl] || getCachedMediaChannelMeta(cleanCurrentTargetUrl);
  const effectiveChannelName =
    activeResolvedMeta?.channelName ||
    (!isGenericPlaceholderHandle(currentItem?.channelName) ? currentItem?.channelName : null) ||
    (!isGenericPlaceholderHandle(currentItem?.channelHandle) ? currentItem?.channelHandle : null) ||
    (isYouTubeItem ? 'Kênh YouTube' : isFacebookItem ? 'Fanpage Facebook' : 'Kênh TikTok');
  const effectiveChannelHandle =
    activeResolvedMeta?.channelHandle ||
    (!isGenericPlaceholderHandle(currentItem?.channelHandle) ? currentItem?.channelHandle : effectiveChannelName);
  const effectiveChannelAvatar =
    activeResolvedMeta?.channelAvatar ||
    (currentItem?.channelAvatar && !currentItem.channelAvatar.includes('unsplash.com') && !currentItem.channelAvatar.includes('creator_vietnam') ? currentItem.channelAvatar : null) ||
    getPlatformAvatar(itemPlatform, effectiveChannelHandle);
  const effectiveItemTitle = currentItem?.id?.startsWith('test_top1_')
    ? (activeResolvedMeta?.videoTitle
        ? `🔥 [ĐANG XEM THỬ #1] ${activeResolvedMeta.videoTitle}`
        : `🔥 [ĐANG XEM THỬ #1] ${effectiveChannelName}`)
    : currentItem?.title;
  const lockedPerformerIdentity = resolveLockedPerformerIdentity(user, itemPlatform as 'tiktok' | 'facebook' | 'youtube');
  const itemPerformerAccount = lockedPerformerIdentity.handle;
  const isItemAccountConnected = lockedPerformerIdentity.connected;

  useEffect(() => {
    if (!isFeedRunnerOpen || !currentItem || currentItem.id === 'empty_campaign_placeholder') return;
    if (isItemAccountConnected && user?.activeWalletPlatform !== itemPlatform) {
      autoActivatePlatformAccountForTask(itemPlatform, { silent: true });
    }
  }, [isFeedRunnerOpen, currentItem?.id, itemPlatform, isItemAccountConnected, user?.activeWalletPlatform]);

  // Kiểm tra xem chiến dịch hiện tại có bắt buộc xem video / live không (Chỉ phiên live hoặc gói thuần xem view)
  const isWatchRequired = currentItem 
    ? (isLiveItem || (currentItem.type === 'watch' && currentItem.requiresWatch === true))
    : false;

  const isComboItem = targetCampaignAction === 'combo' || targetCampaignAction === 'multi_target' || (currentItem?.title || '').toLowerCase().includes('combo');

  // Xác định danh sách hành động người dùng cần thực hiện cho chiến dịch này
  const requiredActions: ('follow' | 'like' | 'comment' | 'share' | 'watch')[] = [];
  if (isLiveItem || currentItem?.type === 'watch') {
    requiredActions.push('watch');
  }
  if (isComboItem) {
    requiredActions.push('follow', 'like', 'comment');
  } else if (targetCampaignAction === 'follow') {
    requiredActions.push('follow');
  } else if (targetCampaignAction === 'like') {
    requiredActions.push('like');
  } else if (targetCampaignAction === 'comment') {
    requiredActions.push('comment');
  } else if (targetCampaignAction === 'share') {
    requiredActions.push('share');
  }

  const completedActionsCount = requiredActions.filter(act => currentClaimed[act]).length;
  const isAllActionsCompleted = requiredActions.length > 0 && completedActionsCount === requiredActions.length;

  // Sync filterMode when feed runner opens with a specific filter
  useEffect(() => {
    if (isFeedRunnerOpen && feedRunnerFilter) {
      if (feedRunnerFilter === 'community') {
        setFilterMode('missions');
      } else {
        setFilterMode(feedRunnerFilter as any);
      }
    }
  }, [isFeedRunnerOpen, feedRunnerFilter]);

  // Sync with specific campaign ID if opened directly from campaign card or test preview
  useEffect(() => {
    if (isFeedRunnerOpen) {
      if (feedRunnerTargetId) {
        const isLiveTarget = typeof feedRunnerTargetId === 'string' && (
          feedRunnerTargetId.includes('/live') || 
          feedRunnerTargetId.toLowerCase().includes('live') ||
          feedRunnerTargetId.startsWith('live_')
        );
        if (isLiveTarget && filterMode !== 'all' && filterMode !== 'live') {
          setFilterMode('live');
        }

        let idx = combinedFeed.findIndex(item => 
          item.id === feedRunnerTargetId || 
          item.targetUrl === feedRunnerTargetId || 
          item.channelHandle === feedRunnerTargetId ||
          item.id === `test_top1_${feedRunnerTargetId}`
        );

        // Nếu chưa tìm thấy trong tab hiện tại, tìm trong toàn bộ feed và chuyển sang tab 'all'
        if (idx === -1) {
          const allIdx = allFeedDeduplicated.findIndex(item => 
            item.id === feedRunnerTargetId || 
            item.targetUrl === feedRunnerTargetId || 
            item.channelHandle === feedRunnerTargetId ||
            item.id === `test_top1_${feedRunnerTargetId}`
          );
          if (allIdx !== -1) {
            setFilterMode('all');
            setCurrentIndex(allIdx);
            return;
          }
        } else {
          setCurrentIndex(idx);
          return;
        }
      }
      setCurrentIndex(0);
    }
  }, [isFeedRunnerOpen, feedRunnerTargetId, combinedFeed.length]);

  const resolveRequiredWatchSeconds = (item: UnifiedFeedItem | undefined): number => {
    if (!item) return 0;
    if (item.kind === 'livestream') {
      return item.targetMinutes ? Math.max(10, Math.round(item.targetMinutes * 60)) : 180;
    }
    if (item.type === 'watch' && item.requiresWatch === true && !item.title?.toLowerCase().includes('tặng')) {
      return 45;
    }
    return 0;
  };

  // Reset timer on item change or open (đồng bộ 100% với Server Bot requiredSeconds)
  useEffect(() => {
    if (isFeedRunnerOpen && currentItem) {
      verifyingWatchIdRef.current = null;
      setReadyWatchClaim(null);
      setTimeLeft(resolveRequiredWatchSeconds(currentItem));
      setIsPlaying(true);
      setShowCommentInput(false);
      setCustomComment('');
      if (videoRef.current) {
        videoRef.current.defaultMuted = false;
        videoRef.current.muted = isMuted;
        videoRef.current.playsInline = true;
        videoRef.current.currentTime = 0;
        const playPromise = videoRef.current.play();
        if (playPromise !== undefined) {
          playPromise.catch(() => {
            if (videoRef.current) {
              videoRef.current.muted = true;
              videoRef.current.play().catch(() => {});
            }
          });
        }
      }
    }
  }, [isFeedRunnerOpen, currentIndex, filterMode, currentItem?.id]);

  // Tự động chuyển đổi chế độ phát video phù hợp từng loại chiến dịch
  useEffect(() => {
    if (currentItem) {
      const itemMedia = parseMediaUrl(currentItem.targetUrl || currentItem.videoUrl || '', currentItem.channelHandle);
      if (itemMedia.isTikTok && itemMedia.videoId && /^\d{18,21}$/.test(itemMedia.videoId)) {
        setPlayerMode('embed');
      } else {
        setPlayerMode('stream');
      }
    }
  }, [currentItem?.id, currentItem?.targetUrl]);

  const [isTabInactive, setIsTabInactive] = useState<boolean>(false);
  const botSnapshotPromiseRef = useRef<Promise<string | undefined> | null>(null);
  const prewarmedSnapRef = useRef<{ key: string; token: string; ts: number } | null>(null);
  const watchBotTokenRef = useRef<string | undefined>(undefined);
  const watchBotPromiseRef = useRef<Promise<string | undefined> | null>(null);
  const activeFeedWatchSecRef = useRef<number>(0);
  const feedHumanTapsRef = useRef<number>(0);
  const feedIdleSecRef = useRef<number>(0);
  const [isAfkPaused, setIsAfkPaused] = useState<boolean>(false);
  const verifyingWatchIdRef = useRef<string | null>(null);

  // Đồng bộ trạng thái Đã/Chưa Follow, Thả Tim, Bình Luận, Chia Sẻ trực tiếp từ AI Agent + Bot + Nền tảng
  useEffect(() => {
    if (!isFeedRunnerOpen || !currentItem || currentItem.id === 'empty_campaign_placeholder') return;
    let active = true;
    const baseClaimed = taskClaimedMap[currentItem.id] || {};
    const liveIdentity = resolveLockedPerformerIdentity(user, itemPlatform);
    inspectLiveTargetStatus({
      taskId: currentItem.id,
      platform: itemPlatform,
      targetHandle: currentItem.channelHandle,
      targetUrl: currentItem.targetUrl || '',
      userEmail: user?.email,
      performerHandle: liveIdentity.handle || itemPerformerAccount,
      performerAliases: liveIdentity.aliases,
      userCompletedActions,
      followedChannels: getFollowedChannelsByUser(itemPerformerAccount),
      queryRemoteApi: isItemAccountConnected
    }).then((status) => {
      if (!active) return;
      if (status.remoteFollowChecked && status.remoteFollowed === true) {
        syncDiscoveredFollowedChannel(itemPlatform, currentItem.channelHandle, currentItem.targetUrl);
      }
      if (status.followRevokedBreach && currentItem.channelHandle) {
        revokeCanceledTaskAction(
          currentItem.id || currentItem.channelHandle,
          'follow',
          `🚨 Phát hiện tài khoản [${itemPerformerAccount}] đã tự ý HỦY Follow/Đăng Ký kênh ${currentItem.channelHandle}! Thu hồi Xu và khóa vĩnh viễn kênh này (1 kênh = 1 lần duy nhất trọn đời).`
        );
        reportUnfollowViolation(itemPerformerAccount, currentItem.channelHandle, 'follow', user?.email);
      }
      const permanentFollowLock = Boolean(
        status.followed ||
        status.permanentFollowLocked ||
        status.followRevokedBreach ||
        baseClaimed.follow ||
        isChannelFollowed(currentItem.channelHandle, currentItem.targetUrl, itemPlatform)
      );
      const likeUnlockedByRemote = status.remoteLikeChecked && status.remoteLiked === false;
      setLiveTargetStatus({
        ...status,
        followed: permanentFollowLock,
        liked: likeUnlockedByRemote ? Boolean(baseClaimed.like) : Boolean(status.liked || baseClaimed.like),
        commented: Boolean(status.commented || baseClaimed.comment),
        shared: Boolean(status.shared || baseClaimed.share),
        watched: Boolean(status.watched || baseClaimed.watch)
      });
    });

    // Chụp sẵn snapshot T0 nền ngay khi mở video để không bao giờ dính race condition khi user bấm sang YouTube/Facebook quá nhanh
    const warmKey = `${currentItem.id}:${itemPlatform}:${itemPerformerAccount}`;
    if (
      isItemAccountConnected &&
      (!prewarmedSnapRef.current || prewarmedSnapRef.current.key !== warmKey || Date.now() - prewarmedSnapRef.current.ts > 240000)
    ) {
      startBotTaskSession({
        platform: itemPlatform as BotTaskPlatform,
        action: 'combo',
        taskId: currentItem.id,
        userHandle: itemPerformerAccount,
        userEmail: user?.email || '',
        targetHandle: (currentItem.channelHandle || '').replace(/^@+/, ''),
        targetUrl: currentItem.targetUrl || resolvePlatformActionUrl({ platform: itemPlatform, action: 'watch', targetUrl: currentItem.targetUrl, channelHandle: currentItem.channelHandle })
      }).then((snap) => {
        if (active && snap.ok && snap.verificationToken) {
          prewarmedSnapRef.current = { key: warmKey, token: snap.verificationToken, ts: Date.now() };
        }
      }).catch(() => {});
    }

    return () => {
      active = false;
    };
  }, [isFeedRunnerOpen, currentItem?.id, itemPlatform, itemPerformerAccount, user?.email, userCompletedActions, isItemAccountConnected, taskClaimedMap, followedSyncTick]);

  // Nếu user vừa bấm thẳng từ thẻ Video ngoài Danh sách khi ĐÃ KẾT NỐI -> tự động nối phiên Bot T0 + TabTracker cho video vừa mở
  useEffect(() => {
    if (!isFeedRunnerOpen || feedRunnerIsPreview || !currentItem || currentItem.id === 'empty_campaign_placeholder') return;
    if (!feedAutoLaunchIntent || feedAutoLaunchIntent.taskId !== currentItem.id) return;
    if (Date.now() - feedAutoLaunchIntent.ts > 10000 || !isItemAccountConnected) return;

    const launchSnapshot = { ...feedAutoLaunchIntent };
    clearFeedAutoLaunchIntent();

    const rawAct = launchSnapshot.action || currentItem.type || 'watch';
    const cleanHandle = (currentItem.channelHandle || '').replace(/^@+/, '');
    const openedAt = launchSnapshot.ts || Date.now();

    if (rawAct === 'combo' || rawAct === 'multi_target') {
      const candidateActs: ('follow' | 'like' | 'comment' | 'share')[] = [];
      if (!currentClaimed.follow) candidateActs.push('follow');
      if (!currentClaimed.like) candidateActs.push('like');
      if (!currentClaimed.comment) candidateActs.push('comment');
      if (!currentClaimed.share && itemPlatform !== 'youtube') candidateActs.push('share');
      if (candidateActs.length === 0) return;

      tabTrackerRef.current.reset();
      tabTrackerRef.current.start();
      try {
        const lastPop = (window as any).__avaLastLaunchedPopup;
        const popWin = lastPop && Date.now() - lastPop.ts < 8000 ? lastPop.window : null;
        tabTrackerRef.current.trackExternalPopup(popWin, true);
      } catch {
        tabTrackerRef.current.trackExternalPopup(null, true);
      }

      const expectedTotalCoins = candidateActs.reduce(
        (sum, cAct) =>
          sum +
          (cAct === 'follow'
            ? TASK_ACTION_REWARDS.FOLLOW
            : cAct === 'like'
              ? TASK_ACTION_REWARDS.LIKE
              : cAct === 'comment'
                ? TASK_ACTION_REWARDS.COMMENT
                : TASK_ACTION_REWARDS.SHARE),
        0
      );

      setFailedAtVisitCount(null);
      setDualAiConsensus(null);
      setDualAiBatchReport(null);
      setPendingVerification({
        action: 'combo',
        batchActions: candidateActs,
        itemId: currentItem.id,
        tiktokUrl: launchSnapshot.url,
        commentText: customComment.trim(),
        platform: itemPlatform,
        coinsToEarn: expectedTotalCoins,
        label: `Combo ${candidateActs.length} nhiệm vụ trên ${itemPlatformDisplayName} (@${cleanHandle})`,
        openedAt,
        minConfirmAt: openedAt + 3500,
        requiredPlatformMs: 3500
      });

      botSnapshotPromiseRef.current = startBotTaskSession({
        platform: itemPlatform as BotTaskPlatform,
        action: 'combo',
        taskId: currentItem.id,
        userHandle: itemPerformerAccount,
        userEmail: user?.email || '',
        targetHandle: cleanHandle,
        targetUrl: launchSnapshot.url,
        clientStartedAt: openedAt
      }).then((snap) => {
        if (snap.ok && snap.verificationToken) {
          setPendingVerification((prev) =>
            prev && prev.openedAt === openedAt ? { ...prev, botToken: snap.verificationToken } : prev
          );
          return snap.verificationToken;
        }
        return undefined;
      });
      return;
    }

    const act: 'follow' | 'like' | 'comment' | 'share' | 'watch' | 'livestream' =
      rawAct === 'follow' || rawAct === 'like' || rawAct === 'comment' || rawAct === 'share' || rawAct === 'livestream'
        ? rawAct
        : currentItem.kind === 'livestream'
          ? 'livestream'
          : 'watch';

    if (act === 'follow' && currentClaimed.follow) return;
    if (act === 'watch' && currentClaimed.watch) return;

    tabTrackerRef.current.reset();
    tabTrackerRef.current.start();
    try {
      const lastPop = (window as any).__avaLastLaunchedPopup;
      const popWin = lastPop && Date.now() - lastPop.ts < 8000 ? lastPop.window : null;
      tabTrackerRef.current.trackExternalPopup(popWin, true);
    } catch {
      tabTrackerRef.current.trackExternalPopup(null, true);
    }

    const reqSecs = act === 'watch' || act === 'livestream' ? Math.max(15, resolveRequiredWatchSeconds(currentItem)) : 0;
    const requiredPlatformMs =
      act === 'watch' || act === 'livestream'
        ? reqSecs * 1000
        : (MIN_TAB_TIME_MS[act] || 3000);
    const expectedCoins =
      act === 'follow'
        ? TASK_ACTION_REWARDS.FOLLOW
        : act === 'like'
          ? TASK_ACTION_REWARDS.LIKE
          : act === 'comment'
            ? TASK_ACTION_REWARDS.COMMENT
            : act === 'share'
              ? TASK_ACTION_REWARDS.SHARE
              : act === 'livestream'
                ? (currentItem.rewardCoins || TASK_ACTION_REWARDS.LIVE_EYE_SESSION)
                : (currentItem.rewardCoins || TASK_ACTION_REWARDS.WATCH_40S);

    setFailedAtVisitCount(null);
    setPendingVerification({
      action: act,
      itemId: currentItem.id,
      tiktokUrl: launchSnapshot.url,
      platform: itemPlatform,
      coinsToEarn: expectedCoins,
      label: `${act === 'follow' ? (itemPlatform === 'youtube' ? 'Đăng Ký Kênh' : 'Follow Kênh') : act === 'livestream' ? 'Xem Live' : 'Xem Video'} trên ${itemPlatformDisplayName} (@${cleanHandle})`,
      openedAt,
      minConfirmAt: openedAt + requiredPlatformMs,
      requiredPlatformMs
    });

    botSnapshotPromiseRef.current = startBotTaskSession({
      platform: itemPlatform as BotTaskPlatform,
      action: act,
      taskId: currentItem.id,
      userHandle: itemPerformerAccount,
      userEmail: user?.email || '',
      targetHandle: cleanHandle,
      targetUrl: launchSnapshot.url,
      requiredSeconds: reqSecs,
      clientStartedAt: openedAt
    }).then((snap) => {
      if (snap.ok && snap.verificationToken) {
        setPendingVerification((prev) =>
          prev && prev.openedAt === openedAt ? { ...prev, botToken: snap.verificationToken } : prev
        );
        return snap.verificationToken;
      }
      return undefined;
    });
  }, [isFeedRunnerOpen, feedRunnerIsPreview, currentItem?.id, feedAutoLaunchIntent, isItemAccountConnected]);

  const handleOpenNativeWatch = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    feedHumanTapsRef.current += 1;
    feedIdleSecRef.current = 0;
    setIsAfkPaused(false);
    if (!currentItem || currentItem.id === 'empty_campaign_placeholder') return;

    const platCheck = verifyPlatformAccountForTask(itemPlatform, user);
    if (!platCheck.canExecute) {
      autoActivatePlatformAccountForTask(itemPlatform);
      return;
    }

    const userHandle = itemPerformerAccount;
    const blockStatus = isUserBlocked(userHandle);
    if (blockStatus.blocked) {
      setInModalAlert({ message: `🚫 Tài khoản bị tạm khóa do gian lận.`, sub: blockStatus.reason });
      return;
    }

    if (currentClaimed.watch) {
      showToast(`✅ Bạn đã hoàn thành xem trên ${itemPlatformDisplayName} rồi!`);
      return;
    }

    const cleanHandle = (currentItem.channelHandle || '').replace(/^@+/, '');
    const url = resolvePlatformActionUrl({
      platform: itemPlatform,
      action: currentItem.kind === 'livestream' ? 'livestream' : 'watch',
      targetUrl: currentItem.targetUrl,
      channelHandle: currentItem.channelHandle
    });

    const reqSecs = Math.max(15, resolveRequiredWatchSeconds(currentItem));
    const requiredPlatformMs = reqSecs * 1000;

    tabTrackerRef.current.reset();
    tabTrackerRef.current.start();
    const pop = launchPlatformExternalTab(url);
    tabTrackerRef.current.trackExternalPopup(pop, true);

    const openedAt = Date.now();
    const actionType = currentItem.kind === 'livestream' ? 'livestream' : 'watch';
    const expectedCoins = currentItem.kind === 'livestream'
      ? (currentItem.rewardCoins || TASK_ACTION_REWARDS.LIVE_EYE_SESSION)
      : (currentItem.rewardCoins || TASK_ACTION_REWARDS.WATCH_40S);

    setFailedAtVisitCount(null);
    setPendingVerification({
      action: actionType,
      itemId: currentItem.id,
      tiktokUrl: url,
      platform: itemPlatform,
      coinsToEarn: expectedCoins,
      label: `${actionType === 'livestream' ? 'Xem Live' : 'Xem Video'} ${reqSecs}s trên ${itemPlatformDisplayName} (@${cleanHandle})`,
      openedAt,
      minConfirmAt: openedAt + requiredPlatformMs,
      requiredPlatformMs
    });

    botSnapshotPromiseRef.current = startBotTaskSession({
      platform: itemPlatform as BotTaskPlatform,
      action: actionType,
      taskId: currentItem.id,
      userHandle,
      userEmail: user?.email || '',
      targetHandle: cleanHandle,
      targetUrl: url,
      requiredSeconds: reqSecs,
      clientStartedAt: openedAt
    }).then((snap) => {
      if (snap.ok && snap.verificationToken) {
        setPendingVerification((prev) =>
          prev && prev.openedAt === openedAt ? { ...prev, botToken: snap.verificationToken } : prev
        );
        return snap.verificationToken;
      }
      return undefined;
    });

    showToast(`📺 Đã mở ${itemPlatformDisplayName}! Xem đủ ${reqSecs}s trực tiếp trên ${itemPlatformDisplayName} rồi quay lại bấm Xác Nhận.`);
  };

  // Theo dõi trạng thái tab (không đóng băng hay phạt khi người dùng chuyển sang nền tảng làm nhiệm vụ)
  useEffect(() => {
    if (!isFeedRunnerOpen) return;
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
  }, [isFeedRunnerOpen]);


  // ────────── ANTI-FRAUD: Countdown & Telemetry tính TỪ LÚC CHUYỂN TAB SANG NỀN TẢNG (WALL-CLOCK CHUẨN) ──────────
  useEffect(() => {
    if (!pendingVerification) {
      setConfirmCountdown(0);
      setPendingElapsedSec(0);
      setLiveTabStats({ totalHiddenMs: 0, tabLeftCount: 0, externalLaunchCount: 0 });
      setEvidenceProofImage(null);
      setDualAiConsensus(null);
      setDualAiBatchReport(null);
      setIsAiReconciling(false);
      setReconcileWaitSec(0);
      setFailedAtVisitCount(null);
      tabTrackerRef.current.setOnUpdate(null);
      telemetryRef.current.stop();
      return;
    }
    telemetryRef.current.start();
    const tick = () => {
      const now = Date.now();
      const stats = tabTrackerRef.current.getStats();
      const reqMs = pendingVerification.requiredPlatformMs || 3500;
      const remainingOnPlatform = stats.tabLeftCount >= 1
        ? Math.max(0, reqMs - stats.totalHiddenMs)
        : reqMs;
      setConfirmCountdown(remainingOnPlatform);
      setPendingElapsedSec(Math.max(0, Math.floor((now - pendingVerification.openedAt) / 1000)));
      setLiveTabStats({
        totalHiddenMs: stats.totalHiddenMs,
        tabLeftCount: stats.tabLeftCount,
        externalLaunchCount: stats.externalLaunchCount
      });
      if (pendingVerification.action === 'watch' || pendingVerification.action === 'livestream') {
        setTimeLeft(Math.ceil(remainingOnPlatform / 1000));
      }
    };
    tabTrackerRef.current.setOnUpdate(tick);
    tick();
    const id = setInterval(tick, 300);
    window.addEventListener('focus', tick);
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearInterval(id);
      window.removeEventListener('focus', tick);
      document.removeEventListener('visibilitychange', tick);
      tabTrackerRef.current.setOnUpdate(null);
      telemetryRef.current.stop();
    };
  }, [pendingVerification]);

  // ────────── ANTI-FRAUD: Live Watch Heartbeat ──────────
  useEffect(() => {
    if (!isFeedRunnerOpen) return;
    const isLiveItem = currentItem?.kind === 'livestream';
    if (!isLiveItem) {
      liveHeartbeatRef.current.stop();
      return;
    }

    liveHeartbeatRef.current = new LiveWatchHeartbeat();
    liveHeartbeatRef.current.start((activeSeconds, _total, isActive) => {
      setLiveActiveSeconds(activeSeconds);
      setLiveIsTabActive(isActive);
    });

    return () => {
      liveHeartbeatRef.current.stop();
    };
  }, [isFeedRunnerOpen, currentItem?.id, currentItem?.kind]);

  const handleClaimVerifiedWatchReward = () => {
    if (!readyWatchClaim || !currentItem || readyWatchClaim.itemId !== currentItem.id) return;
    setPinnedSessionItemId(currentItem.id);
    const reward = claimTaskAction(currentItem.id, 'watch');
    const finalCoins = reward || readyWatchClaim.coins;
    setSessionCoinsEarned(prev => prev + finalCoins);
    setTaskClaimedMap(prev => ({
      ...prev,
      [currentItem.id]: {
        ...(prev[currentItem.id] || {}),
        watch: true
      }
    }));
    setLiveTargetStatus(prev => ({ ...prev, watched: true }));
    applySuccessReward(itemPerformerAccount || user.email || '@user');
    setInModalAlert({
      message: `🎉 Chúc mừng! Đã nhận +${finalCoins} Xu xem thật!`,
      sub: `AI Agent #1 + #2 & Bot đã đối soát (${readyWatchClaim.consensus.consensusHash}) • Bấm "Chiến dịch tiếp theo" để làm tiếp!`
    });
    showToast(`🎉 Chúc mừng! Đã cộng +${finalCoins} Xu vào ví — tiếp tục nhiệm vụ mới nhé!`);
    setReadyWatchClaim(null);
  };


  const togglePlay = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    feedHumanTapsRef.current += 1;
    feedIdleSecRef.current = 0;
    setIsAfkPaused(false);
    if (!videoRef.current) {
      setIsPlaying(prev => !prev);
      return;
    }
    if (videoRef.current.paused) {
      const p = videoRef.current.play();
      if (p !== undefined) {
        p.then(() => setIsPlaying(true)).catch(() => {
          if (videoRef.current) {
            videoRef.current.muted = true;
            setIsMuted(true);
            videoRef.current.play().then(() => setIsPlaying(true)).catch(() => {});
          }
        });
      }
    } else {
      videoRef.current.pause();
      setIsPlaying(false);
    }
  };

  // Keyboard navigation (ArrowDown / ArrowUp)
  useEffect(() => {
    if (!isFeedRunnerOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        handleNextItem();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        handlePrevItem();
      } else if (e.key === ' ') {
        e.preventDefault();
        togglePlay();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isFeedRunnerOpen, currentIndex, combinedFeed.length]);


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
    if (Math.abs(deltaY) > 40) {
      if (deltaY > 0) {
        // Vuốt ngón tay lên trên -> chuyển sang video / phiên live tiếp theo
        handleNextItem();
      } else {
        // Vuốt ngón tay xuống dưới -> quay lại video / phiên live trước đó
        handlePrevItem();
      }
    }
  };

  const handleNextItem = () => {
    if (pendingVerification) {
      showToast('⏳ Bạn đang có thao tác chờ Bot xác nhận ở bên dưới! Hãy bấm Xác Nhận hoặc Huỷ trước khi chuyển video.');
      return;
    }

    setPinnedSessionItemId(null);
    if (currentIndex < combinedFeed.length - 1) {
      setCurrentIndex(prev => prev + 1);
    } else {
      setCurrentIndex(0);
      showToast('🔄 Đã lướt hết danh sách, quay lại chiến dịch đầu tiên!');
    }
  };

  const handlePrevItem = () => {
    setPinnedSessionItemId(null);
    if (currentIndex > 0) {
      setCurrentIndex(prev => prev - 1);
    } else {
      setCurrentIndex(combinedFeed.length - 1);
    }
  };

  const handleOpenTikTokApp = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (pendingVerification) {
      const pop = launchPlatformExternalTab(pendingVerification.tiktokUrl);
      tabTrackerRef.current.trackExternalPopup(pop, true);
      showToast(`🌐 Đang mở lại ${itemPlatformDisplayName}! Thao tác thật trên nền tảng rồi quay lại xác nhận.`);
      return;
    }
    if (targetCampaignAction === 'follow') {
      void handleFollowAction();
      return;
    }
    if (targetCampaignAction === 'like') {
      void handleLikeAction();
      return;
    }
    if (targetCampaignAction === 'comment') {
      setShowCommentInput(true);
      showToast(`💬 Nhập hoặc chọn bình luận bên dưới để mở ${itemPlatformDisplayName} & dán!`);
      return;
    }
    if (targetCampaignAction === 'share') {
      void handleShareAction();
      return;
    }
    if (targetCampaignAction === 'combo' || targetCampaignAction === 'multi_target') {
      if (!currentClaimed.follow) {
        void handleFollowAction();
        return;
      }
      if (!currentClaimed.like) {
        void handleLikeAction();
        return;
      }
      if (!currentClaimed.comment) {
        setShowCommentInput(true);
        showToast(`💬 Chọn hoặc nhập bình luận bên dưới để mở ${itemPlatformDisplayName}!`);
        return;
      }
      const fallbackUrl = resolvePlatformActionUrl({
        platform: itemPlatform,
        action: 'watch',
        targetUrl: currentItem?.targetUrl,
        channelHandle: currentItem?.channelHandle
      });
      launchPlatformExternalTab(fallbackUrl);
      return;
    }
    handleOpenNativeWatch();
  };

  // 1-CLICK FOLLOW TRỰC TIẾP TRÊN WEB APP & ĐỒNG BỘ NỀN TẢNG THẬT (CHUẨN ANTI-FRAUD)
  const handleFollowAction = async (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (syncingAction) return;

    const platCheck = verifyPlatformAccountForTask(itemPlatform, user);
    if (!platCheck.canExecute) {
      autoActivatePlatformAccountForTask(itemPlatform);
      return;
    }

    const userHandle = itemPerformerAccount;

    // ── Kiểm tra tài khoản có bị khóa không? ──
    const blockStatus = isUserBlocked(userHandle);
    if (blockStatus.blocked) {
      const unblockTime = blockStatus.unblockAt ? new Date(blockStatus.unblockAt).toLocaleTimeString('vi-VN') : 'sau 24h';
      setInModalAlert({ message: `🚫 Tài khoản bị tạm khóa do gian lận. Mở lại lúc ${unblockTime}.`, sub: blockStatus.reason });
      return;
    }

    if (currentClaimed.follow || isChannelFollowed(currentItem.channelHandle, currentItem.targetUrl, itemPlatform)) {
      showToast(`✅ Tài khoản này đã Follow / Đăng Ký kênh ${currentItem.channelHandle} rồi — không thể làm lại!`);
      return;
    }

    const cleanHandle = (currentItem.channelHandle || '').replace(/^@+/, '');
    const realChannelUrl = resolvePlatformActionUrl({
      platform: itemPlatform,
      action: 'follow',
      targetUrl: currentItem.targetUrl,
      channelHandle: currentItem.channelHandle
    });

    // ── Bắt đầu theo dõi tab & mở ngay trong sự kiện click (không bị popup blocker chặn) ──
    tabTrackerRef.current.reset();
    tabTrackerRef.current.start();

    const pop = launchPlatformExternalTab(realChannelUrl);
    tabTrackerRef.current.trackExternalPopup(pop, true);

    const openedAt = Date.now();
    const requiredPlatformMs = MIN_TAB_TIME_MS['follow'] || 3500;
    const minConfirmAt = openedAt + requiredPlatformMs;

    setFailedAtVisitCount(null);
    setPendingVerification({
      action: 'follow',
      itemId: currentItem.id,
      tiktokUrl: realChannelUrl,
      platform: itemPlatform,
      coinsToEarn: TASK_ACTION_REWARDS.FOLLOW,
      label: `${itemPlatform === 'youtube' ? 'Đăng Ký Kênh' : itemPlatform === 'facebook' ? 'Theo Dõi Kênh' : 'Follow Kênh'} @${cleanHandle} trên ${itemPlatformDisplayName}`,
      openedAt,
      minConfirmAt,
      requiredPlatformMs
    });

    // Chụp snapshot T0 từ Con Bot Kiểm Soát Thống Nhất (ưu tiên dùng snapshot đã pre-warm trước khi user bấm link)
    const warmKeyFollow = `${currentItem.id}:${itemPlatform}:${userHandle}`;
    const prewarmedFollow =
      prewarmedSnapRef.current &&
      prewarmedSnapRef.current.key === warmKeyFollow &&
      Date.now() - prewarmedSnapRef.current.ts < 240000
        ? prewarmedSnapRef.current.token
        : '';
    if (prewarmedFollow) {
      prewarmedSnapRef.current = null;
      setPendingVerification((prev) =>
        prev && prev.openedAt === openedAt ? { ...prev, botToken: prewarmedFollow } : prev
      );
      botSnapshotPromiseRef.current = Promise.resolve(prewarmedFollow);
    } else {
      botSnapshotPromiseRef.current = startBotTaskSession({
        platform: itemPlatform as BotTaskPlatform,
        action: 'follow',
        taskId: currentItem.id,
        userHandle,
        userEmail: user?.email || '',
        targetHandle: cleanHandle,
        targetUrl: realChannelUrl,
        clientStartedAt: openedAt
      }).then((snap) => {
        if (snap.ok && snap.verificationToken) {
          setPendingVerification((prev) =>
            prev && prev.openedAt === openedAt ? { ...prev, botToken: snap.verificationToken } : prev
          );
          return snap.verificationToken;
        }
        return undefined;
      });
    }

    showToast(`🌐 Đã mở ${itemPlatformDisplayName}! Chuyển sang tab ${itemPlatformDisplayName}, bấm ${itemPlatform === 'youtube' ? 'Đăng Ký' : itemPlatform === 'facebook' ? 'Theo Dõi' : 'Follow'} rồi quay lại bấm Xác Nhận.`);
  };


  // 1-CLICK LIKE / THẢ TIM THẬT - MỞ ỨNG DỤNG THẬT + XÁC MINH ANTI-FRAUD + CỘNG XU
  const handleLikeAction = async (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (syncingAction) return;

    const platCheck = verifyPlatformAccountForTask(itemPlatform, user);
    if (!platCheck.canExecute) {
      autoActivatePlatformAccountForTask(itemPlatform);
      return;
    }

    const userHandle = itemPerformerAccount;
    const blockStatus = isUserBlocked(userHandle);
    if (blockStatus.blocked) {
      setInModalAlert({ message: `🚫 Tài khoản bị tạm khóa do gian lận.`, sub: blockStatus.reason });
      return;
    }

    if (currentClaimed.like) {
      setInModalAlert({ message: '❤️ Bạn đã thả tim video này rồi!' });
      showToast('❤️ Bạn đã thả tim video này rồi!');
      return;
    }

    const cleanHandle = currentItem.channelHandle.replace(/^@+/, '');
    const videoTargetUrl = resolvePlatformActionUrl({
      platform: itemPlatform,
      action: 'like',
      targetUrl: currentItem.targetUrl,
      channelHandle: currentItem.channelHandle
    });

    // Bắt đầu Tab Tracker & mở ngay trong click event
    tabTrackerRef.current.reset();
    tabTrackerRef.current.start();

    const pop = launchPlatformExternalTab(videoTargetUrl);
    tabTrackerRef.current.trackExternalPopup(pop, true);

    const openedAt = Date.now();
    const requiredPlatformMs = MIN_TAB_TIME_MS['like'] || 2800;
    setFailedAtVisitCount(null);
    setPendingVerification({
      action: 'like',
      itemId: currentItem.id,
      tiktokUrl: videoTargetUrl,
      platform: itemPlatform,
      coinsToEarn: TASK_ACTION_REWARDS.LIKE,
      label: `Thích / Thả ❤️ video @${cleanHandle} trên ${itemPlatformDisplayName}`,
      openedAt,
      minConfirmAt: openedAt + requiredPlatformMs,
      requiredPlatformMs
    });

    botSnapshotPromiseRef.current = startBotTaskSession({
      platform: itemPlatform as BotTaskPlatform,
      action: 'like',
      taskId: currentItem.id,
      userHandle,
      userEmail: user?.email || '',
      targetHandle: cleanHandle,
      targetUrl: videoTargetUrl,
      clientStartedAt: openedAt
    }).then((snap) => {
      if (snap.ok && snap.verificationToken) {
        setPendingVerification((prev) =>
          prev && prev.openedAt === openedAt ? { ...prev, botToken: snap.verificationToken } : prev
        );
        return snap.verificationToken;
      }
      return undefined;
    });

    showToast(`❤️ Đã mở video ${itemPlatformDisplayName}! Chuyển sang tab ${itemPlatformDisplayName} bấm Thả tim/Like thật rồi quay lại bấm Xác Nhận.`);
  };


  // MỞ NỀN TẢNG LÀM CÙNG LÚC 3-4 NHIỆM VỤ (COMBO: FOLLOW + TIM + BÌNH LUẬN + CHIA SẺ) → QUAY LẠI 1 CHẠM ĐỐI SOÁT TẤT CẢ
  const handleOpenBatchComboAction = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (!currentItem || currentItem.id === 'empty_campaign_placeholder' || syncingAction) return;

    const platCheck = verifyPlatformAccountForTask(itemPlatform, user);
    if (!platCheck.canExecute) {
      autoActivatePlatformAccountForTask(itemPlatform);
      return;
    }

    const userHandle = itemPerformerAccount;
    const blockStatus = isUserBlocked(userHandle);
    if (blockStatus.blocked) {
      setInModalAlert({ message: '🚫 Tài khoản bị tạm khóa do gian lận.', sub: blockStatus.reason });
      return;
    }

    const candidateActs: ('follow' | 'like' | 'comment' | 'share')[] = [];
    if (!currentClaimed.follow) candidateActs.push('follow');
    if (!currentClaimed.like) candidateActs.push('like');
    if (!currentClaimed.comment) candidateActs.push('comment');
    if (!currentClaimed.share && itemPlatform !== 'youtube') candidateActs.push('share');

    if (candidateActs.length === 0) {
      showToast('✅ Tất cả hành động trên chiến dịch này bạn đã hoàn thành và nhận Xu!');
      return;
    }

    const cleanHandle = currentItem.channelHandle.replace(/^@+/, '');
    const targetUrl = resolvePlatformActionUrl({
      platform: itemPlatform,
      action: isLiveItem ? 'livestream' : 'watch',
      targetUrl: currentItem.targetUrl,
      channelHandle: currentItem.channelHandle
    });

    if (!pendingVerification || pendingVerification.itemId !== currentItem.id) {
      tabTrackerRef.current.reset();
      tabTrackerRef.current.start();
    } else {
      tabTrackerRef.current.start();
    }
    const pop = launchPlatformExternalTab(targetUrl);
    tabTrackerRef.current.trackExternalPopup(pop, true);

    const openedAt = Date.now();
    const expectedTotalCoins = candidateActs.reduce(
      (sum, act) =>
        sum +
        (act === 'follow'
          ? TASK_ACTION_REWARDS.FOLLOW
          : act === 'like'
            ? TASK_ACTION_REWARDS.LIKE
            : act === 'comment'
              ? TASK_ACTION_REWARDS.COMMENT
              : TASK_ACTION_REWARDS.SHARE),
      0
    );

    setFailedAtVisitCount(null);
    setDualAiConsensus(null);
    setDualAiBatchReport(null);
    setPendingVerification({
      action: 'combo',
      batchActions: candidateActs,
      itemId: currentItem.id,
      tiktokUrl: targetUrl,
      commentText: customComment.trim(),
      platform: itemPlatform,
      coinsToEarn: expectedTotalCoins,
      label: `Combo ${candidateActs.length} nhiệm vụ trên ${itemPlatformDisplayName} (@${cleanHandle})`,
      openedAt,
      minConfirmAt: openedAt + 3500,
      requiredPlatformMs: 3500
    });

    const warmKeyCombo = `${currentItem.id}:${itemPlatform}:${userHandle}`;
    const prewarmedCombo =
      prewarmedSnapRef.current &&
      prewarmedSnapRef.current.key === warmKeyCombo &&
      Date.now() - prewarmedSnapRef.current.ts < 240000
        ? prewarmedSnapRef.current.token
        : '';
    if (prewarmedCombo) {
      prewarmedSnapRef.current = null;
      setPendingVerification((prev) =>
        prev && prev.openedAt === openedAt ? { ...prev, botToken: prewarmedCombo } : prev
      );
      botSnapshotPromiseRef.current = Promise.resolve(prewarmedCombo);
    } else {
      botSnapshotPromiseRef.current = startBotTaskSession({
        platform: itemPlatform as BotTaskPlatform,
        action: 'combo',
        taskId: currentItem.id,
        userHandle,
        userEmail: user?.email || '',
        targetHandle: cleanHandle,
        targetUrl,
        clientStartedAt: openedAt
      }).then((snap) => {
        if (snap.ok && snap.verificationToken) {
          setPendingVerification((prev) =>
            prev && prev.openedAt === openedAt ? { ...prev, botToken: snap.verificationToken } : prev
          );
          return snap.verificationToken;
        }
        return undefined;
      });
    }

    showToast(`🚀 Đã mở ${itemPlatformDisplayName}! Hãy Đăng Ký, Thả Tim/Thích, Bình Luận trên kênh/video rồi quay lại bấm 1 nút Xác Nhận!`);
  };

  // ĐỐI SOÁT ĐỒNG BỘ 3-4 NHIỆM VỤ CÙNG LÚC (BƯỚC 1: CHUYỂN TAB -> BƯỚC 2: KIỂM CHỨNG TỪNG HÀNH ĐỘNG)
  const runPendingDualAiBatchReconcile = async () => {
    if (!pendingVerification || isAiReconciling) return;
    const pv = pendingVerification;
    const actionsToAudit = (pv.batchActions && pv.batchActions.length > 0 ? pv.batchActions : ['follow', 'like', 'comment']) as BotTaskAction[];

    const tabStatsNow = tabTrackerRef.current.getStats();
    if (tabStatsNow.tabLeftCount < 1) {
      showToast(`⚠️ Bước 1: Bạn chưa chuyển sang tab ${itemPlatformDisplayName}! Hãy bấm mở ${itemPlatformDisplayName} để làm nhiệm vụ.`);
      return;
    }
    const remainingMs = Math.max(0, (pv.requiredPlatformMs || 3500) - tabStatsNow.totalHiddenMs);
    if (remainingMs > 0) {
      showToast(`⏳ Thời gian trên ${itemPlatformDisplayName} mới đạt ${Math.round(tabStatsNow.totalHiddenMs / 1000)}s — cần thêm ${formatCountdown(remainingMs)} trên nền tảng!`);
      return;
    }

    const currentPlatform = pv.platform || itemPlatform;
    const userHandle = itemPerformerAccount;

    setIsAiReconciling(true);
    setSyncingAction('combo');
    setReconcileWaitSec(2);
    const countdownTimer = setInterval(() => {
      setReconcileWaitSec((prev) => (prev > 1 ? prev - 1 : 0));
    }, 800);

    try {
      const tabStats = tabTrackerRef.current.getStats();
      if (!pv.botToken && botSnapshotPromiseRef.current) {
        pv.botToken = await botSnapshotPromiseRef.current;
      }

      const performerAliases = resolveLockedPerformerIdentity(user, currentPlatform as 'tiktok' | 'facebook' | 'youtube').aliases;

      const [batchRes] = await Promise.all([
        runDualAiBatchVerification({
          taskId: pv.itemId,
          platform: currentPlatform as BotTaskPlatform,
          actions: actionsToAudit,
          coinsByAction: {
            follow: TASK_ACTION_REWARDS.FOLLOW,
            like: TASK_ACTION_REWARDS.LIKE,
            comment: TASK_ACTION_REWARDS.COMMENT,
            share: TASK_ACTION_REWARDS.SHARE,
            watch: TASK_ACTION_REWARDS.WATCH_15S
          },
          userEmail: user?.email || '',
          performerHandle: userHandle,
          performerAliases,
          targetHandle: currentItem.channelHandle,
          targetUrl: pv.tiktokUrl,
          openedAt: pv.openedAt,
          verificationToken: pv.botToken,
          commentText: pv.commentText || customComment.trim(),
          facebookHandle: user.facebookConnected || '',
          tabLeftCount: tabStats.tabLeftCount,
          tabTimeSpentMs: tabStats.totalHiddenMs,
          externalLaunchCount: tabStats.externalLaunchCount,
          evidenceProofImage: evidenceProofImage || undefined,
          evidenceMeta: evidenceProofMeta || undefined,
          actionTelemetry: {
            buttonClicked: pv.label || 'Combo nhiệm vụ',
            requestedActions: actionsToAudit,
            openedChannelVideo: tabStats.externalLaunchCount >= 1 || tabStats.tabLeftCount >= 1,
            targetPlatform: currentPlatform,
            performerAccount: userHandle,
            watchSeconds: Math.round((tabStats.totalHiddenMs || 0) / 1000)
          }
        }),
        new Promise((r) => setTimeout(r, 1500))
      ]);

      setDualAiBatchReport(batchRes);
      if (batchRes.nextBotToken) {
        setPendingVerification((prev) => (prev ? { ...prev, botToken: batchRes.nextBotToken } : prev));
      }

      if (batchRes.verifiedAny) {
        setFailedAtVisitCount(null);
        refreshAiVerificationLedger();
        setLiveTargetStatus((prev) => ({
          ...prev,
          followed: batchRes.verifiedActions.includes('follow') ? true : prev.followed,
          liked: batchRes.verifiedActions.includes('like') ? true : prev.liked,
          commented: batchRes.verifiedActions.includes('comment') ? true : prev.commented,
          shared: batchRes.verifiedActions.includes('share') ? true : prev.shared,
          watched: batchRes.verifiedActions.includes('watch') ? true : prev.watched
        }));
        showToast(batchRes.reason);
      } else {
        setFailedAtVisitCount(tabStats.tabLeftCount);
        setInModalAlert({
          message: batchRes.reason,
          sub: `🔄 Vào lại ${itemPlatformDisplayName} hoàn thành nhiệm vụ rồi quay lại bấm Đối Soát Lại!`
        });
        showToast(batchRes.reason);
      }
    } finally {
      clearInterval(countdownTimer);
      setReconcileWaitSec(0);
      setIsAiReconciling(false);
      setSyncingAction(null);
    }
  };

  const handleClaimBatchVerifiedRewards = async () => {
    if (!pendingVerification || !dualAiBatchReport?.verifiedAny) return;
    const pv = pendingVerification;
    const verifiedActs = dualAiBatchReport.verifiedActions;
    const currentPlatform = pv.platform || itemPlatform;
    const userHandle = resolveLockedPerformerIdentity(user, currentPlatform as 'tiktok' | 'facebook' | 'youtube').handle;

    let totalCredited = 0;
    const newlyDoneMap: Record<string, boolean> = {};
    for (const act of verifiedActs) {
      const outcome = dualAiBatchReport.actionOutcomes?.[act];
      const actKey = act as 'follow' | 'like' | 'comment' | 'share' | 'watch';
      if (taskClaimedMap[pv.itemId]?.[actKey]) continue;
      if (pv.itemId.startsWith('test_top1_') || feedRunnerIsPreview) {
        newlyDoneMap[actKey] = true;
        continue;
      }
      const reward = claimTaskAction(pv.itemId, actKey, {
        verifiedByBot: true,
        consensusHash: outcome?.consensusHash
      });
      if (reward > 0) {
        totalCredited += reward;
        newlyDoneMap[actKey] = true;
        if (act === 'follow' || act === 'like') {
          createFollowCommitment(
            userHandle,
            currentItem.channelHandle.replace(/^@+/, ''),
            reward,
            outcome?.consensusHash || `AI2_BATCH_${act.toUpperCase()}`,
            {
              platform: currentPlatform,
              action: act,
              taskId: pv.itemId,
              targetUrl: pv.tiktokUrl
            }
          );
        }
      }
    }

    if (Object.keys(newlyDoneMap).length > 0) {
      setPinnedSessionItemId(pv.itemId);
      setTaskClaimedMap((prev) => ({
        ...prev,
        [pv.itemId]: { ...(prev[pv.itemId] || {}), ...newlyDoneMap }
      }));
    }
    if (totalCredited > 0) {
      setSessionCoinsEarned((prev) => prev + totalCredited);
      applySuccessReward(userHandle);
      setInModalAlert({
        message: `🎉 Đã nhận +${totalCredited.toLocaleString()} Xu (${verifiedActs.join(' + ').toUpperCase()})!`,
        sub: dualAiBatchReport.allVerified
          ? 'Hoàn tất 100% nhiệm vụ!'
          : `Còn ${dualAiBatchReport.failedActions.join(', ')} chưa xác nhận — bạn có thể làm tiếp.`
      });
      showToast(`🎉 Chúc mừng! AI Agent & Bot đã cộng +${totalCredited.toLocaleString()} Xu vào ví!`);
    }

    if (dualAiBatchReport.allVerified) {
      tabTrackerRef.current.stop();
      setEvidenceProofImage(null);
      setDualAiBatchReport(null);
      setDualAiConsensus(null);
      setFailedAtVisitCount(null);
      setPendingVerification(null);
    } else {
      const remaining = dualAiBatchReport.failedActions.filter((a) => !newlyDoneMap[a]) as ('follow' | 'like' | 'comment' | 'share' | 'watch')[];
      setPendingVerification((prev) =>
        prev
          ? {
              ...prev,
              batchActions: remaining,
              coinsToEarn: remaining.reduce(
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
            }
          : null
      );
      setDualAiBatchReport(null);
    }
  };

  // ═══════════════════════════════════════════════════════════════
  // ĐỐI SOÁT 2 AI AGENT + BOT: Chờ người dùng bấm Xác Nhận -> Chờ ~2s đối soát siêu tốc -> Mở Xu nếu OK!
  // ═══════════════════════════════════════════════════════════════
  const runPendingDualAiReconcile = async () => {
    if (!pendingVerification || isAiReconciling) return;
    const tabStatsNow = tabTrackerRef.current.getStats();
    if (tabStatsNow.tabLeftCount < 1) {
      showToast(`⚠️ Bạn chưa chuyển sang tab ${itemPlatformDisplayName}! Hãy bấm mở & chuyển sang tab ${itemPlatformDisplayName} để làm nhiệm vụ.`);
      return;
    }
    const remainingMs = Math.max(0, (pendingVerification.requiredPlatformMs || 3000) - tabStatsNow.totalHiddenMs);
    if (remainingMs > 0) {
      showToast(`⏳ Thời gian trên ${itemPlatformDisplayName} mới đạt ${Math.round(tabStatsNow.totalHiddenMs / 1000)}s — cần thêm ${formatCountdown(remainingMs)} trên nền tảng!`);
      return;
    }

    const pv = pendingVerification;
    const currentPlatform = pv.platform || itemPlatform;
    const userHandle = itemPerformerAccount;

    setIsAiReconciling(true);
    setSyncingAction(pv.action);
    setReconcileWaitSec(2);
    const countdownTimer = setInterval(() => {
      setReconcileWaitSec((prev) => (prev > 1 ? prev - 1 : 0));
    }, 800);

    try {
      const tabStats = tabTrackerRef.current.getStats();
      if (!pv.botToken && botSnapshotPromiseRef.current) {
        pv.botToken = await botSnapshotPromiseRef.current;
      }

      const reqWatchSecs =
        pv.action === 'watch' || pv.action === 'livestream'
          ? Math.max(10, Math.round((pv.requiredPlatformMs || 15000) / 1000))
          : undefined;

      const performerAliases = resolveLockedPerformerIdentity(user, currentPlatform as 'tiktok' | 'facebook' | 'youtube').aliases;

      // Chạy Bot + AI Agent #1 + AI Agent #2 + Nền tảng song song tốc độ ánh sáng, đồng bộ đếm chờ ~1.6s minh bạch
      const [result] = await Promise.all([
        runDualAiAndBotVerification({
          taskId: pv.itemId,
          platform: currentPlatform as BotTaskPlatform,
          action: pv.action as BotTaskAction,
          userEmail: user?.email || '',
          performerHandle: userHandle,
          performerAliases,
          targetHandle: currentItem.channelHandle,
          targetUrl: pv.tiktokUrl,
          coinsToEarn: pv.coinsToEarn,
          openedAt: pv.openedAt,
          verificationToken: pv.botToken,
          commentText: pv.commentText,
          facebookHandle: user.facebookConnected || '',
          tabLeftCount: tabStats.tabLeftCount,
          tabTimeSpentMs: tabStats.totalHiddenMs,
          externalLaunchCount: tabStats.externalLaunchCount,
          requiredWatchSeconds: reqWatchSecs,
          evidenceProofImage: evidenceProofImage || undefined,
          evidenceMeta: evidenceProofMeta || undefined,
          telemetryCollector: telemetryRef.current,
          actionTelemetry: {
            buttonClicked: pv.label || pv.action,
            actionIntent: pv.action,
            openedChannelVideo: tabStats.externalLaunchCount >= 1 || tabStats.tabLeftCount >= 1,
            targetPlatform: currentPlatform,
            performerAccount: userHandle,
            watchSeconds: Math.round((tabStats.totalHiddenMs || 0) / 1000)
          }
        }),
        new Promise((r) => setTimeout(r, 1600))
      ]);

      setDualAiConsensus(result);
      if (result.consensusApproved) {
        setFailedAtVisitCount(null);
        botSnapshotPromiseRef.current = null;
        refreshAiVerificationLedger();
        setLiveTargetStatus(prev => ({
          ...prev,
          followed: pv.action === 'follow' ? true : prev.followed,
          liked: pv.action === 'like' ? true : prev.liked,
          commented: pv.action === 'comment' ? true : prev.commented,
          shared: pv.action === 'share' ? true : prev.shared,
          watched: (pv.action === 'watch' || pv.action === 'livestream') ? true : prev.watched
        }));
        showToast(`✅ Bot & AI Agent #1 + #2 đã đối soát OK! Số Xu (+${pv.coinsToEarn} Xu) đã được mở khóa!`);
      } else {
        setFailedAtVisitCount(tabStats.tabLeftCount);
        setInModalAlert({
          message: result.reason,
          sub: `🔄 Vui lòng bấm "Vào ${itemPlatformDisplayName} Làm Lại Nhiệm Vụ" thao tác đúng kênh/video rồi bấm xác nhận lại!`
        });
        showToast(`⚠️ Chưa ghi nhận hoàn thành! Hãy vào ${itemPlatformDisplayName} làm lại nhiệm vụ rồi bấm xác nhận lại.`);
      }
    } finally {
      clearInterval(countdownTimer);
      setReconcileWaitSec(0);
      setIsAiReconciling(false);
      setSyncingAction(null);
    }
  };

  const handleConfirmVerification = async () => {
    if (!pendingVerification) return;
    if (!dualAiConsensus?.consensusApproved) {
      await runPendingDualAiReconcile();
      return;
    }

    const pv = pendingVerification;
    const currentPlatform = pv.platform || itemPlatform;
    const userHandle = resolveLockedPerformerIdentity(user, currentPlatform as 'tiktok' | 'facebook' | 'youtube').handle;

    setSyncingAction(pv.action);
    try {
      if (currentPlatform === 'tiktok') {
        if (pv.action === 'follow') {
          await syncTikTokFollow(currentItem.channelHandle, userHandle);
        } else if (pv.action === 'like') {
          await syncTikTokLike(pv.itemId, userHandle);
        } else if (pv.action === 'comment') {
          await syncTikTokComment(pv.itemId, pv.commentText || '', userHandle);
        } else if (pv.action === 'share') {
          syncShareToFacebook(pv.tiktokUrl, currentItem.channelHandle, userHandle);
        }
      }

      tabTrackerRef.current.stop();
      setEvidenceProofImage(null);
      setDualAiConsensus(null);
      setFailedAtVisitCount(null);
      setPendingVerification(null);

      const actionKey: 'follow' | 'like' | 'comment' | 'share' | 'watch' =
        pv.action === 'livestream' || pv.action === 'combo' ? 'watch' : pv.action;
      const alreadyClaimed = taskClaimedMap[pv.itemId]?.[actionKey];
      if (pv.itemId.startsWith('test_top1_') || feedRunnerIsPreview) {
        setPinnedSessionItemId(pv.itemId);
        setTaskClaimedMap(prev => ({
          ...prev,
          [pv.itemId]: { ...(prev[pv.itemId] || {}), [actionKey]: true }
        }));
        setInModalAlert({
          message: '👁️ Mô phỏng tương tác thành công (Chế độ Xem Thử)!',
          sub: `${pv.label} • Chưa cộng/trừ Xu thật. Quay lại form để kích hoạt chiến dịch chính thức.`
        });
        showToast('👁️ Xem thử tương tác thành công (Chưa cộng/trừ Xu thật)!');
      } else if (!alreadyClaimed) {
        setPinnedSessionItemId(pv.itemId);
        const reward = claimTaskAction(pv.itemId, actionKey, {
          verifiedByBot: true,
          consensusHash: dualAiConsensus?.consensusHash
        });
        const earned = reward || pv.coinsToEarn;
        setSessionCoinsEarned(prev => prev + earned);
        setTaskClaimedMap(prev => ({
          ...prev,
          [pv.itemId]: { ...(prev[pv.itemId] || {}), [actionKey]: true }
        }));
        if (pv.action === 'follow' || pv.action === 'like') {
          const cleanChannel = currentItem.channelHandle.replace(/^@+/, '');
          createFollowCommitment(
            userHandle,
            cleanChannel,
            earned,
            dualAiConsensus.consensusHash || `${currentPlatform.toUpperCase()}_${pv.action.toUpperCase()}`,
            {
              platform: currentPlatform,
              action: pv.action,
              taskId: pv.itemId,
              targetUrl: pv.tiktokUrl
            }
          );
        }
        applySuccessReward(userHandle);
        const trustProfile = getTrustProfile(userHandle);
        const badge = getTrustScoreBadge(trustProfile.trustScore);
        const actionEmoji = pv.action === 'follow' ? '👤' : pv.action === 'like' ? '❤️' : pv.action === 'comment' ? '💬' : pv.action === 'share' ? '🔗' : '📺';
        setInModalAlert({
          message: `🎉 Chúc mừng! Đã cộng +${earned} Xu (${actionEmoji})!`,
          sub: `${pv.label} • AI Agent #1 + #2 & Bot (${dualAiConsensus.consensusHash}) • ${badge.emoji} Tin cậy: ${trustProfile.trustScore}/100`
        });
        showToast(`🎉 Chúc mừng! +${earned} Xu đã vào ví — qua nhiệm vụ tiếp theo ngay!`);
      } else {
        showToast('✅ Đã xác minh! (Bạn đã nhận thưởng trước đó rồi)');
      }
    } finally {
      setSyncingAction(null);
    }
  };

  // MỞ TRỰC TIẾP PHIÊN LIVE TRÊN TIKTOK (TUYỆT ĐỐI KHÔNG CỘNG XU MIỄN PHÍ CHỐNG GIAN LẬN)
  const handleCompensateLiveTask = () => {
    if (!currentItem) return;
    const cleanHandle = currentItem.channelHandle.replace(/^@+/, '');
    const liveUrl = currentItem.targetUrl && currentItem.targetUrl.startsWith('http')
      ? currentItem.targetUrl
      : `https://www.tiktok.com/@${cleanHandle}/live`;
    showToast('🔴 Đang mở trực tiếp phòng Live trên TikTok. Xem đủ thời gian quy định để nhận Xu!');
    if (typeof window !== 'undefined') {
      window.open(liveUrl, '_blank', 'noopener,noreferrer');
    }
  };

  const handleCancelVerification = () => {
    tabTrackerRef.current.stop();
    setEvidenceProofImage(null);
    setEvidenceProofMeta(null);
    setPendingVerification(null);
    showToast('❌ Đã huỷ xác minh. Bạn cần thực hiện thao tác thật trên nền tảng trước.');
  };


  const handleDoubleTap = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    handleLikeAction();
    setFloatingHearts(prev => [...prev, { id: Date.now(), x, y }]);
    setTimeout(() => {
      setFloatingHearts(prev => prev.filter(h => Date.now() - h.id < 1200));
    }, 1200);
  };

  // 1-CLICK BÌNH LUẬN THẬT - COPY VÀO CLIPBOARD + MỞ ỨNG DỤNG THẬT + XÁC MINH ANTI-FRAUD
  const handleCommentAction = async (commentText: string) => {
    const text = commentText.trim();
    if (!text) return;
    if (currentClaimed.comment) {
      setShowCommentInput(false);
      showToast('🔒 Bạn đã hoàn thành bình luận nhiệm vụ này rồi!');
      return;
    }
    const cmtValid = validateRealCommentContent(text);
    if (!cmtValid.valid) {
      showToast(`⚠️ ${cmtValid.reason}`);
      return;
    }
    if (syncingAction) return;

    const platCheck = verifyPlatformAccountForTask(itemPlatform, user);
    if (!platCheck.canExecute) {
      autoActivatePlatformAccountForTask(itemPlatform);
      return;
    }

    const userHandle = itemPerformerAccount;
    const blockStatus = isUserBlocked(userHandle);
    if (blockStatus.blocked) {
      setInModalAlert({ message: `🚫 Tài khoản bị tạm khóa do gian lận.`, sub: blockStatus.reason });
      return;
    }

    setCustomComment('');
    setShowCommentInput(false);

    const cleanHandle = currentItem.channelHandle.replace(/^@+/, '');
    const videoTargetUrl = resolvePlatformActionUrl({
      platform: itemPlatform,
      action: 'comment',
      targetUrl: currentItem.targetUrl,
      channelHandle: currentItem.channelHandle
    });

    // 1. Tự động đính kèm Hashtag Sàn #AVALIVE + Hashtag Chiến Dịch để xác thực nguồn tương tác thật
    const cleanHandleTag = cleanHandle.replace(/[^a-zA-Z0-9_]/g, '');
    const requiredHashtags = `#AVALIVE #${cleanHandleTag}`;
    const fullCommentText = text.includes('#AVALIVE') ? text : `${text} ${requiredHashtags}`;

    // 2. Mở nền tảng ĐỒNG BỘ TRƯỚC mọi lệnh async để KHÔNG bị trình duyệt/Safari chặn popup!
    tabTrackerRef.current.reset();
    tabTrackerRef.current.start();
    const pop = launchPlatformExternalTab(videoTargetUrl);
    tabTrackerRef.current.trackExternalPopup(pop, true);

    // 3. Copy bình luận hoàn chỉnh vào clipboard nền (fire-and-forget)
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(fullCommentText)
        .then(() => showToast(`📋 Đã sao chép bình luận & mở ${itemPlatformDisplayName} để dán!`))
        .catch(() => showToast('📋 Hãy dán bình luận: "' + fullCommentText.slice(0, 30) + '..."'));
    } else {
      showToast(`🌐 Đã mở ${itemPlatformDisplayName}! Vui lòng bình luận rồi quay lại xác nhận.`);
    }

    const openedAt = Date.now();
    const requiredPlatformMs = MIN_TAB_TIME_MS['comment'] || 4500;
    setFailedAtVisitCount(null);
    setPendingVerification({
      action: 'comment',
      itemId: currentItem.id,
      tiktokUrl: videoTargetUrl,
      commentText: text,
      platform: itemPlatform,
      coinsToEarn: TASK_ACTION_REWARDS.COMMENT,
      label: `Bình luận thật trên ${itemPlatformDisplayName} @${cleanHandle}`,
      openedAt,
      minConfirmAt: openedAt + requiredPlatformMs,
      requiredPlatformMs
    });

    botSnapshotPromiseRef.current = startBotTaskSession({
      platform: itemPlatform as BotTaskPlatform,
      action: 'comment',
      taskId: currentItem.id,
      userHandle,
      userEmail: user?.email || '',
      targetHandle: cleanHandle,
      targetUrl: videoTargetUrl,
      clientStartedAt: openedAt
    }).then((snap) => {
      if (snap.ok && snap.verificationToken) {
        setPendingVerification((prev) =>
          prev && prev.openedAt === openedAt ? { ...prev, botToken: snap.verificationToken } : prev
        );
        return snap.verificationToken;
      }
      return undefined;
    });
  };


  // 1-CLICK CHIA SẺ THẬT - ĐẨY THẲNG SANG TRANG FACEBOOK CÁ NHÂN / HỘI NHÓM CHO MỌI NỀN TẢNG (TIKTOK • YOUTUBE • FACEBOOK)
  const handleShareAction = async (e?: React.MouseEvent) => {
    e?.stopPropagation();

    if (itemPlatform === 'facebook') {
      const fbCheck = verifyPlatformAccountForTask('facebook', user);
      if (!fbCheck.canExecute) {
        showToast('📘 Vui lòng kết nối tài khoản Facebook cá nhân để thực hiện nhiệm vụ Facebook!');
        autoActivatePlatformAccountForTask('facebook');
        return;
      }
    }

    const platCheck = verifyPlatformAccountForTask(itemPlatform, user);
    if (!platCheck.canExecute) {
      autoActivatePlatformAccountForTask(itemPlatform);
      return;
    }

    const userHandle = itemPerformerAccount;
    const blockStatus = isUserBlocked(userHandle);
    if (blockStatus.blocked) {
      setInModalAlert({ message: `🚫 Tài khoản bị tạm khóa do gian lận.`, sub: blockStatus.reason });
      return;
    }

    if (currentClaimed.share) {
      showToast('🔒 Bạn đã hoàn thành chia sẻ nhiệm vụ này rồi!');
      return;
    }

    const cleanHandle = currentItem.channelHandle.replace(/^@+/, '');
    const targetUrl = currentItem.targetUrl || `https://www.tiktok.com/@${cleanHandle}`;

    // 1. Bắt đầu Tab Tracker
    tabTrackerRef.current.reset();
    tabTrackerRef.current.start();

    // 2. Đẩy thẳng sang trang chia sẻ Facebook cá nhân / đội nhóm (hỗ trợ cả link TikTok, YouTube & Facebook)
    openDirectFacebookShareWindow({
      targetUrl,
      platform: itemPlatform,
      channelHandle: cleanHandle,
      title: currentItem.title,
      isLive: isLiveItem,
      scope: 'profile',
      facebookProfileUrl: user.facebookConnected
    });
    tabTrackerRef.current.trackExternalPopup(null, true);
    showToast(`📘 Đã đẩy thẳng sang Facebook của bạn (${user.facebookConnected}) để chia sẻ ${isLiveItem ? 'phiên Live' : 'Video'} ${itemPlatformDisplayName}!`);

    const openedAt = Date.now();
    const requiredPlatformMs = MIN_TAB_TIME_MS['share'] || 3500;
    setFailedAtVisitCount(null);
    setPendingVerification({
      action: 'share',
      itemId: currentItem.id,
      tiktokUrl: targetUrl,
      platform: itemPlatform,
      coinsToEarn: TASK_ACTION_REWARDS.SHARE,
      label: `Chia sẻ nội dung ${itemPlatformDisplayName} @${cleanHandle}`,
      openedAt,
      minConfirmAt: openedAt + requiredPlatformMs,
      requiredPlatformMs
    });

    botSnapshotPromiseRef.current = startBotTaskSession({
      platform: itemPlatform as BotTaskPlatform,
      action: 'share',
      taskId: currentItem.id,
      userHandle,
      userEmail: user?.email || '',
      targetHandle: cleanHandle,
      targetUrl,
      clientStartedAt: openedAt
    }).then((snap) => {
      if (snap.ok && snap.verificationToken) {
        setPendingVerification((prev) =>
          prev && prev.openedAt === openedAt ? { ...prev, botToken: snap.verificationToken } : prev
        );
        return snap.verificationToken;
      }
      return undefined;
    });

    showToast(`🔗 Đã mở chia sẻ ${itemPlatformDisplayName}! Chuyển tab đăng bài rồi quay lại bấm Xác Nhận.`);
  };


  const handleBookmarkAction = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (!currentClaimed.bookmark) {
      claimTaskAction(currentItem.id, 'bookmark');
      setTaskClaimedMap(prev => ({
        ...prev,
        [currentItem.id]: { ...(prev[currentItem.id] || {}), bookmark: true }
      }));
      showToast(`⭐ Đã lưu video vào danh sách yêu thích!`);
    }
  };


  const defaultFeedComments: Record<string, string[]> = {
    youtube: [
      'Nội dung video YouTube rất bổ ích và chất lượng! Đã Đăng ký kênh và Like ủng hộ bạn ❤️',
      'Video làm rất chỉn chu, âm thanh hình ảnh sắc nét. Chúc kênh YouTube sớm đạt Nút Vàng!',
      'Đã xem trọn vẹn và ủng hộ kênh! Mong bạn ra thêm nhiều video hay như này nhé.'
    ],
    facebook: [
      'Bài viết / Video rất ý nghĩa và giá trị! Đã Thích và Theo dõi Fanpage để cập nhật bài mới ❤️',
      'Nội dung chia sẻ rất thực tế và hữu ích. Chúc Trang ngày càng phát triển và nhiều tương tác!',
      'Đã like và chia sẻ bài viết! Fanpage đầu tư nội dung chất lượng quá.'
    ],
    tiktok: [
      'Nội dung chia sẻ cuốn thực sự, mong bạn ra thêm nhiều clip nữa nhé ❤️',
      'Đã theo dõi kênh và ủng hộ, chúc bạn sớm đạt 100k follow!',
      'Sản phẩm này dùng êm ru luôn ạ, cho mình xin link bio với shop ơi!'
    ]
  };

  const sampleComments = getContextualComments({
    platform: itemPlatform,
    title: currentItem.title,
    isLive: isLiveItem,
    channelHandle: currentItem.channelHandle,
    customSamples: currentItem.sampleComments
  });

  if (!isFeedRunnerOpen) return null;

  return (
    <div 
      role="dialog"
      aria-modal="true"
      aria-label="Trình phát Feed nhiệm vụ tương tác"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 backdrop-blur-2xl animate-in fade-in duration-200 select-none"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Phone Simulation Container: Vừa vặn chuẩn xác tỷ lệ điện thoại di động & tablet */}
      <div 
        className="relative w-full h-[100dvh] sm:h-[92vh] sm:max-h-[820px] sm:max-w-[390px] sm:aspect-[9/16] sm:rounded-3xl bg-black border-0 sm:border border-white/20 shadow-2xl overflow-hidden flex flex-col mx-auto pb-[max(env(safe-area-inset-bottom,0px),0.75rem)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Realtime TikTok Safe Sync Floating Badge */}
        {syncingAction && (
          <div className="absolute top-[max(env(safe-area-inset-top,0px),4rem)] left-1/2 -translate-x-1/2 z-50 px-3.5 py-1.5 rounded-full bg-black/90 border border-cyan-400 text-cyan-300 text-[11px] font-mono font-bold flex items-center gap-2 shadow-2xl backdrop-blur-md animate-in fade-in zoom-in duration-150">
            <RefreshCw className="w-3.5 h-3.5 animate-spin text-cyan-400 shrink-0" />
            <span>Đang đồng bộ {syncingAction === 'follow' ? (itemPlatform === 'youtube' ? 'Đăng Ký kênh' : itemPlatform === 'facebook' ? 'Theo Dõi trang' : 'Follow kênh') : syncingAction === 'like' ? (itemPlatform === 'tiktok' ? 'Thả tim' : 'Thích') : syncingAction === 'comment' ? 'Bình luận' : 'Chia sẻ'} {itemPlatformDisplayName}...</span>
          </div>
        )}

        {/* In-Modal Alert Notification (Hiển thị to rõ ngay trên điện thoại) */}
        {inModalAlert && (
          <div className="absolute top-[max(env(safe-area-inset-top,0px),3.5rem)] inset-x-3 z-50 p-3 rounded-2xl bg-black/95 border border-emerald-500/80 shadow-2xl backdrop-blur-xl flex items-center justify-between gap-2.5 animate-in slide-in-from-top-3 duration-200 pointer-events-auto">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="p-1.5 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 shrink-0">
                <CheckCircle2 className="w-4 h-4" />
              </div>
              <div className="text-left min-w-0">
                <div className="text-xs font-bold text-white leading-tight truncate">{inModalAlert.message}</div>
                {inModalAlert.sub && <div className="text-[10px] text-slate-400 font-mono mt-0.5">{inModalAlert.sub}</div>}
              </div>
            </div>
            <button
              onClick={() => setInModalAlert(null)}
              className="p-1.5 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white shrink-0 active:scale-90 transition-transform"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* ===== DUAL AI AGENT + BOT VERIFICATION OVERLAY ===== */}
        {pendingVerification && (
          <div className="absolute inset-x-0 bottom-0 z-[60] pointer-events-auto pb-[max(env(safe-area-inset-bottom,0px),0.5rem)]">
            <DualAiVerificationOverlay
              platformDisplayName={itemPlatformDisplayName}
              actionLabel={pendingVerification.label}
              coinsToEarn={pendingVerification.coinsToEarn}
              targetUrl={pendingVerification.tiktokUrl}
              countdownMs={confirmCountdown}
              elapsedSec={pendingElapsedSec}
              awaySec={Math.round(liveTabStats.totalHiddenMs / 1000)}
              visitCount={liveTabStats.tabLeftCount}
              tabSwitchCount={liveTabStats.tabLeftCount}
              needsRedoTabSwitch={failedAtVisitCount !== null && liveTabStats.tabLeftCount <= failedAtVisitCount}
              reconcileWaitSec={reconcileWaitSec}
              isVerifying={isAiReconciling || Boolean(syncingAction)}
              consensus={dualAiConsensus}
              batchReport={dualAiBatchReport}
              batchActions={
                pendingVerification.action === 'combo' && pendingVerification.batchActions
                  ? pendingVerification.batchActions.map((act) => ({
                      key: act,
                      label:
                        act === 'follow'
                          ? (itemPlatform === 'youtube' ? 'Đăng Ký' : itemPlatform === 'facebook' ? 'Theo Dõi' : 'Follow')
                          : act === 'like'
                            ? (itemPlatform === 'tiktok' ? 'Thả Tim' : 'Thích')
                            : act === 'comment'
                              ? 'Bình Luận'
                              : act === 'share'
                                ? 'Chia Sẻ'
                                : 'Xem Video',
                      reward:
                        act === 'follow'
                          ? TASK_ACTION_REWARDS.FOLLOW
                          : act === 'like'
                            ? TASK_ACTION_REWARDS.LIKE
                            : act === 'comment'
                              ? TASK_ACTION_REWARDS.COMMENT
                              : act === 'share'
                                ? TASK_ACTION_REWARDS.SHARE
                                : TASK_ACTION_REWARDS.WATCH_15S,
                      done: Boolean(currentClaimed[act])
                    }))
                  : undefined
              }
              statusHint={
                (dualAiConsensus && !dualAiConsensus.consensusApproved)
                  ? dualAiConsensus.reason
                  : (dualAiBatchReport && !dualAiBatchReport.allVerified)
                    ? dualAiBatchReport.reason
                    : pendingVerification.action === 'combo'
                      ? `Thực hiện Follow, Thả Tim/Thích, Bình Luận trên ${itemPlatformDisplayName} cùng lúc rồi quay lại bấm Xác Nhận Tất Cả!`
                      : `Thực hiện ${pendingVerification.action === 'follow' ? (itemPlatform === 'youtube' ? 'Đăng Ký Kênh' : itemPlatform === 'facebook' ? 'Theo Dõi' : 'Follow') : pendingVerification.action === 'watch' ? 'Xem Video' : pendingVerification.action === 'livestream' ? 'Xem Live' : pendingVerification.action} trực tiếp trên ${itemPlatformDisplayName} rồi quay lại bấm Xác Nhận Đã Làm Nhiệm Vụ!`
              }
              isAccountConnected={isItemAccountConnected}
              performerAccountLabel={itemPerformerAccount}
              performerEmail={user.email}
              evidenceProofImage={evidenceProofImage}
              onAttachEvidence={(dataUrl, meta) => {
                setEvidenceProofImage(dataUrl);
                setEvidenceProofMeta(meta || null);
              }}
              onClearEvidence={() => {
                setEvidenceProofImage(null);
                setEvidenceProofMeta(null);
              }}
              onReopenTarget={(openedByLink) => {
                const pop = openedByLink ? null : launchPlatformExternalTab(pendingVerification.tiktokUrl);
                tabTrackerRef.current.trackExternalPopup(pop, true);
              }}
              onRunReconcile={() => void runPendingDualAiReconcile()}
              onRunBatchReconcile={pendingVerification.action === 'combo' ? () => void runPendingDualAiBatchReconcile() : undefined}
              onClaimVerifiedReward={() => void handleConfirmVerification()}
              onClaimBatchRewards={pendingVerification.action === 'combo' ? () => void handleClaimBatchVerifiedRewards() : undefined}
              onReconnectPlatform={() => openConnect(itemPlatform)}
              onCancel={() => {
                setDualAiConsensus(null);
                setDualAiBatchReport(null);
                setFailedAtVisitCount(null);
                handleCancelVerification();
              }}
            />
          </div>
        )}

        {/* Top Header Floating Controls — SIÊU GỌN, ZERO CHỒNG LẤP (Tài khoản + Loa + Bộ lọc gọn + Đóng) */}
        <div className="absolute top-0 inset-x-0 z-30 pt-[max(env(safe-area-inset-top,0px),0.75rem)] px-3 pb-2.5 bg-gradient-to-b from-black/95 via-black/75 to-transparent space-y-2">
          {/* Row 1: Nền tảng + Tài khoản làm nhiệm vụ | Loa Có Tiếng/Bật Tiếng + Đóng */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0 px-2.5 py-1.5 rounded-full bg-black/75 border border-white/15 backdrop-blur-md">
              <span className={`px-2 py-0.5 rounded-full text-[9px] font-mono font-black uppercase shrink-0 ${
                itemPlatform === 'youtube' ? 'bg-red-600 text-white' :
                itemPlatform === 'facebook' ? 'bg-blue-600 text-white' :
                'bg-rose-600 text-white'
              }`}>
                {itemPlatformDisplayName}
              </span>
              <span className="text-[11px] font-mono truncate text-slate-200 max-w-[125px] sm:max-w-[165px]">
                <strong className={isItemAccountConnected ? 'text-emerald-400' : 'text-rose-400'}>
                  {itemPerformerAccount}
                </strong>
              </span>
              {!isItemAccountConnected ? (
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); openConnect(itemPlatform); }}
                  className="px-2 py-0.5 rounded-full bg-rose-600 hover:bg-rose-500 text-white text-[9px] font-bold shrink-0 cursor-pointer animate-pulse"
                >
                  Kết nối
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleOpenNativeWatch}
                  className="px-2 py-0.5 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[9px] font-black shrink-0 cursor-pointer flex items-center gap-1"
                  title={`Mở xem trực tiếp trên ${itemPlatformDisplayName} để tính 100% view thật rồi quay lại`}
                >
                  <span>Xem {itemPlatformDisplayName}</span>
                  <ExternalLink className="w-2.5 h-2.5" />
                </button>
              )}
            </div>

            {/* Right: Loa Bật/Tắt Tiếng rõ ràng & Đóng */}
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  try {
                    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
                    if (AudioCtx) {
                      const ctx = new AudioCtx();
                      if (ctx.state === 'suspended') ctx.resume();
                    }
                  } catch {}
                  const nextMuted = !isMuted;
                  setIsMuted(nextMuted);
                  if (videoRef.current) {
                    videoRef.current.muted = nextMuted;
                    if (!nextMuted) videoRef.current.volume = 1.0;
                  }
                  showToast(nextMuted ? '🔇 Đã tắt âm thanh' : '🔊 Đã bật âm thanh');
                }}
                className={`px-2.5 py-1.5 rounded-full backdrop-blur-md transition-all cursor-pointer border active:scale-95 flex items-center gap-1.5 shadow-lg shrink-0 ${
                  isMuted
                    ? 'bg-rose-600/85 hover:bg-rose-500 text-white border-rose-300/40 animate-pulse'
                    : 'bg-emerald-600/85 hover:bg-emerald-500 text-white border-emerald-300/40'
                }`}
                title={isMuted ? 'Bấm để bật âm thanh' : 'Bấm để tắt tiếng'}
              >
                {isMuted ? <VolumeX className="h-3.5 w-3.5 text-white" /> : <Volume2 className="h-3.5 w-3.5 text-white" />}
                <span className="text-[10px] font-mono font-bold">
                  {isMuted ? 'Bật Tiếng' : 'Có Tiếng'}
                </span>
              </button>
              <button
                type="button"
                onClick={closeFeedRunner}
                className="w-8 h-8 rounded-full bg-black/80 hover:bg-rose-600 text-white backdrop-blur-md transition-all cursor-pointer border border-white/20 active:scale-90 flex items-center justify-center shadow-lg shrink-0"
                title="Đóng trình phát"
              >
                <X className="h-4 w-4 stroke-[2.5]" />
              </button>
            </div>
          </div>

          {/* Row 1.5: Preview badge when testing/previewing a campaign */}
          {(feedRunnerIsPreview || currentItem?.id?.startsWith('test_top1_')) && (
            <div className="px-2.5 py-1 rounded-xl bg-amber-500/20 border border-amber-400/50 text-amber-200 text-[10px] font-mono font-bold flex items-center justify-between gap-2">
              <span>👁️ CHẾ ĐỘ XEM THỬ CHIẾN DỊCH (CHƯA TRỪ XU)</span>
              <span className="text-[9px] text-amber-300/90 shrink-0">Mô phỏng hiển thị Feed</span>
            </div>
          )}

          {/* Row 2: Khóa nền tảng hiện tại + Bộ lọc gọn (Tất Cả / Nhiệm Vụ / Live) */}
          <div className="flex items-center gap-1.5 text-[10px] font-mono overflow-x-auto no-scrollbar">
            {feedRunnerPlatform && feedRunnerPlatform !== 'all' ? (
              <span className={`px-2 py-1 rounded-full font-black whitespace-nowrap shrink-0 border ${
                feedRunnerPlatform === 'youtube'
                  ? 'bg-red-600/90 text-white border-red-400/60'
                  : feedRunnerPlatform === 'facebook'
                    ? 'bg-blue-600/90 text-white border-blue-400/60'
                    : 'bg-rose-600/90 text-white border-rose-400/60'
              }`}>
                🔒 100% {feedRunnerPlatform === 'youtube' ? 'YOUTUBE' : feedRunnerPlatform === 'facebook' ? 'FACEBOOK' : 'TIKTOK'}
              </span>
            ) : (
              <span className="px-2 py-1 rounded-full font-bold whitespace-nowrap shrink-0 bg-white/10 text-slate-200 border border-white/15">
                🌐 {itemPlatformDisplayName}
              </span>
            )}
            <button
              onClick={() => { setFilterMode('all'); setCurrentIndex(0); }}
              className={`px-2.5 py-1 rounded-full font-bold whitespace-nowrap transition-all cursor-pointer shrink-0 ${
                filterMode === 'all'
                  ? 'bg-cyan-600 text-white shadow'
                  : 'bg-black/60 text-slate-300 hover:text-white border border-white/10'
              }`}
            >
              Tất Cả ({countAll})
            </button>
            <button
              onClick={() => { setFilterMode('missions'); setCurrentIndex(0); }}
              className={`px-2.5 py-1 rounded-full font-bold whitespace-nowrap transition-all cursor-pointer shrink-0 ${
                filterMode === 'missions'
                  ? 'bg-rose-600 text-white shadow'
                  : 'bg-black/60 text-slate-300 hover:text-white border border-white/10'
              }`}
            >
              Nhiệm Vụ ({countMissions})
            </button>
            <button
              onClick={() => { setFilterMode('live'); setCurrentIndex(0); }}
              className={`px-2.5 py-1 rounded-full font-bold whitespace-nowrap transition-all cursor-pointer shrink-0 ${
                filterMode === 'live'
                  ? 'bg-red-600 text-white shadow'
                  : 'bg-black/60 text-slate-300 hover:text-white border border-white/10'
              }`}
            >
              🔴 Live ({countLive})
            </button>
            <span className="ml-auto px-2 py-0.5 rounded-full bg-black/50 text-slate-400 text-[9px] shrink-0">
              {combinedFeed.length > 0 ? currentIndex + 1 : 0}/{combinedFeed.length}
            </span>
          </div>

          {/* Row 3: Thanh hiển thị đúng tài khoản nền tảng đang kích hoạt & ví nhận Xu */}
          <div className="flex items-center justify-between gap-2 px-2.5 py-1 rounded-xl bg-black/70 border border-white/10 text-[10px] font-mono">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className={`px-1.5 py-0.5 rounded font-bold shrink-0 ${
                itemPlatform === 'youtube' ? 'bg-red-500/25 text-red-300' : itemPlatform === 'facebook' ? 'bg-blue-500/25 text-blue-300' : 'bg-rose-500/25 text-rose-300'
              }`}>
                {itemPlatformDisplayName}
              </span>
              {isItemAccountConnected ? (
                <span className="text-emerald-300 font-semibold truncate">
                  ✓ {itemPerformerAccount}
                </span>
              ) : (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    autoActivatePlatformAccountForTask(itemPlatform);
                  }}
                  className="text-amber-300 font-bold underline cursor-pointer truncate"
                >
                  ⚠️ Kết nối {itemPlatformDisplayName} ngay
                </button>
              )}
            </div>
            <span className="text-cyan-300 truncate max-w-[140px]" title={`Cộng Xu vào tài khoản ${user.email || 'hiện tại'}`}>
              Ví: {user.email || 'Chưa đăng nhập'}
            </span>
          </div>
        </div>

        {/* Thông báo hướng dẫn làm nhiệm vụ trực tiếp trên nền tảng (KHÔNG tính giờ trên Feed) */}

        {/* Video / Live Stream Stage */}
        <div 
          className="relative flex-1 bg-black flex items-center justify-center select-none overflow-hidden cursor-pointer"
          onDoubleClick={handleDoubleTap}
          onClick={(e) => {
            if (
              isItemAccountConnected &&
              !feedRunnerIsPreview &&
              !pendingVerification &&
              currentItem?.id !== 'empty_campaign_placeholder' &&
              (currentItem?.type === 'watch' || isLiveItem)
            ) {
              handleOpenNativeWatch(e);
              return;
            }
            togglePlay(e);
          }}
        >
          {/* TÁCH BIỆT CÁC TAB CODE PLAYER THEO YÊU CẦU: LIVE THẬT 100% & VIDEO THƯỜNG */}
          {(() => {
            if (safeFeed.length === 0) {
              return (
                <div className="flex flex-col items-center justify-center p-6 text-center space-y-4 max-w-sm select-none">
                  <div className="w-16 h-16 rounded-3xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-rose-400 shadow-xl">
                    <Sparkles className="w-8 h-8" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-base font-black text-white font-display">Chưa Có Chiến Dịch Nào Đang Chạy</h3>
                    <p className="text-xs text-slate-400 leading-relaxed font-sans">
                      Toàn bộ video &amp; phiên live demo đã được làm sạch. Bạn có thể tạo chiến dịch mới để phát trên Feed hoặc quay lại sau!
                    </p>
                  </div>
                </div>
              );
            }

            const itemMedia = parseMediaUrl(currentItem.targetUrl || currentItem.videoUrl || '', currentItem.channelHandle);
            const isLiveItem = currentItem.kind === 'livestream' || itemMedia.isLive;

            // 1. CÁC TRÌNH PHÁT LIVE STREAM THẬT (3 TAB RIÊNG BIỆT)
            if (isLiveItem) {
              if (itemMedia.isYouTube && itemMedia.youtubeId) {
                return (
                  <YouTubeLiveEmbedPlayer
                    key={currentItem.id + '_yt_live_' + itemMedia.youtubeId}
                    youtubeId={itemMedia.youtubeId}
                    title={currentItem.title}
                    isMuted={isMuted}
                    onToggleMute={() => setIsMuted(!isMuted)}
                  />
                );
              }

              if (itemMedia.isFacebook) {
                return (
                  <FacebookLiveEmbedPlayer
                    key={currentItem.id + '_fb_live_' + encodeURIComponent(currentItem.targetUrl)}
                    url={currentItem.targetUrl}
                    title={currentItem.title}
                    isMuted={isMuted}
                    onToggleMute={() => setIsMuted(!isMuted)}
                  />
                );
              }

              // TikTok Live Stream Thật 100%
              return (
                <TikTokLiveEmbedPlayer
                  key={currentItem.id + '_tt_live_' + currentItem.channelHandle}
                  channelHandle={currentItem.channelHandle}
                  targetUrl={currentItem.targetUrl}
                  channelName={currentItem.title}
                  viewersCount={currentItem.currentViewers || 1580}
                  isMuted={isMuted}
                  onToggleMute={() => setIsMuted(!isMuted)}
                  mode="feed"
                  hideHud={true}
                  onCompensate={handleCompensateLiveTask}
                />
              );
            }

            // 2. CÁC TRÌNH PHÁT VIDEO THƯỜNG
            if (itemMedia.isYouTube && itemMedia.youtubeId) {
              return (
                <YouTubeEmbedPlayer
                  key={currentItem.id + '_yt_' + itemMedia.youtubeId}
                  youtubeId={itemMedia.youtubeId}
                  title={currentItem.title}
                  isMuted={isMuted}
                  isPlaying={isPlaying}
                  onPlaybackStateChange={setIsPlaying}
                />
              );
            }

            if (itemMedia.isFacebook) {
              return (
                <FacebookEmbedPlayer
                  key={currentItem.id + '_fb_' + encodeURIComponent(currentItem.targetUrl)}
                  url={currentItem.targetUrl}
                  title={currentItem.title}
                  isMuted={isMuted}
                  onToggleMute={() => setIsMuted(!isMuted)}
                  hideHud={true}
                />
              );
            }

            // A. Ưu tiên phát video trực tiếp (MP4 / WebM / Stream) - Chạy mượt tức thì kèm âm thanh
            const directVideoSource = (currentItem.videoUrl && !currentItem.videoUrl.includes('tiktok.com')) 
              ? currentItem.videoUrl 
              : (itemMedia.isDirectVideo ? itemMedia.streamUrl : null) || (currentItem.targetUrl?.match(/\.(mp4|webm|ogg|mov)(\?.*)?$/i) ? currentItem.targetUrl : null);

            if (directVideoSource) {
              return (
                <DirectVideoPlayer
                  key={currentItem.id + '_' + directVideoSource}
                  src={directVideoSource}
                  poster={currentItem.channelAvatar}
                  autoPlay
                  isMuted={isMuted}
                  isPlaying={isPlaying}
                  onTogglePlay={togglePlay}
                />
              );
            }

            // B. Kênh TikTok & Video TikTok: Phát video TikTok chính thức thật 100% (hideHud=true tránh chồng thanh)
            if (itemMedia.isTikTok) {
              return (
                <TikTokVideoEmbedPlayer
                  key={currentItem.id + '_tt_' + (itemMedia.videoId || currentItem.channelHandle || currentItem.id)}
                  videoId={itemMedia.videoId}
                  directUrl={currentItem.targetUrl || currentItem.videoUrl}
                  title={currentItem.title}
                  isMuted={isMuted}
                  onToggleMute={() => setIsMuted(!isMuted)}
                  hideHud={true}
                />
              );
            }

            // C. Fallback cuối cùng: Trình phát TikTok thật hoặc Direct
            if (currentItem.targetUrl?.match(/\.(mp4|webm|ogg|mov)(\?.*)?$/i) || currentItem.videoUrl?.match(/\.(mp4|webm|ogg|mov)(\?.*)?$/i)) {
              return (
                <DirectVideoPlayer
                  key={currentItem.id + '_fallback_direct'}
                  src={currentItem.videoUrl || currentItem.targetUrl}
                  poster={currentItem.channelAvatar}
                  autoPlay
                  isMuted={isMuted}
                  isPlaying={isPlaying}
                  onTogglePlay={togglePlay}
                />
              );
            }

            return (
              <TikTokVideoEmbedPlayer
                key={currentItem.id + '_fallback_tt'}
                videoId={itemMedia.videoId}
                directUrl={currentItem.targetUrl || currentItem.videoUrl}
                title={currentItem.title}
                isMuted={isMuted}
                onToggleMute={() => setIsMuted(!isMuted)}
                hideHud={true}
              />
            );
          })()}

          {/* Overlay Gradient for readability */}
          <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-transparent to-black/85 pointer-events-none" />

          {/* Floating Hearts from double taps */}
          {floatingHearts.map((heart) => (
            <div
              key={heart.id}
              className="absolute pointer-events-none z-40 text-rose-500 animate-out fade-out zoom-out duration-1000 -translate-x-1/2 -translate-y-1/2"
              style={{ left: heart.x, top: heart.y }}
            >
              <Heart className="h-16 w-16 fill-rose-500 drop-shadow-lg" />
            </div>
          ))}

          {/* CẢNH BÁO TO & RÕ KHI CHƯA KẾT NỐI TÀI KHOẢN NỀN TẢNG NÀY */}
          {!isItemAccountConnected && (
            <PlatformConnectGuardBanner
              platform={itemPlatform}
              onConnect={(plat) => openConnect(plat)}
              otherConnectedLabels={[
                itemPlatform !== 'tiktok' && resolveLockedPerformerIdentity(user, 'tiktok').connected ? 'TikTok' : '',
                itemPlatform !== 'facebook' && resolveLockedPerformerIdentity(user, 'facebook').connected ? 'Facebook' : '',
                itemPlatform !== 'youtube' && resolveLockedPerformerIdentity(user, 'youtube').connected ? 'YouTube' : ''
              ].filter(Boolean)}
            />
          )}

          {/* Play/Pause Center Interactive Button cho video thường không đếm giờ (Watch/Live đã dùng StoppedTimerFrame phía trên) */}
          {!isPlaying && isItemAccountConnected && !(isWatchRequired && timeLeft > 0) && (
            <div 
              onClick={togglePlay}
              className="absolute z-30 flex flex-col items-center justify-center p-4 cursor-pointer pointer-events-auto bg-black/70 backdrop-blur-sm rounded-3xl border-2 border-amber-400/70 shadow-2xl"
            >
              <div className="p-4 rounded-full bg-rose-600/95 hover:bg-rose-500 text-white backdrop-blur-md animate-in zoom-in-50 duration-150 shadow-2xl border-2 border-white/40 hover:scale-110 active:scale-95 transition-all">
                <Play className="h-10 w-10 fill-white ml-1" />
              </div>
              <span className="mt-2.5 px-3 py-1 rounded-full bg-amber-500/25 text-amber-200 text-[10px] font-mono font-black tracking-wide border border-amber-400/50 shadow-lg">
                ⏸️ ĐANG TẠM DỪNG PHÁT
              </span>
            </div>
          )}

          {/* Bottom-Left: Clean TikTok v2 Creator & Caption Info (ẩn khi Feed trống 0/0) */}
          {currentItem.id !== 'empty_campaign_placeholder' && (
          <div className="absolute left-3 bottom-14 z-30 space-y-2 max-w-[72%] pointer-events-auto text-left">
            {/* TASK ACTION BADGE - Hiển thị rõ ràng nhiệm vụ cần làm */}
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/85 backdrop-blur-md border border-neonGold/60 shadow-lg animate-in fade-in">
              {currentItem.type === 'multi_target' || currentItem.type === 'combo' || (currentItem.title || '').toLowerCase().includes('combo') ? (
                <>
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  <span className="text-[10px] font-mono font-black text-amber-300 uppercase">Nhiệm vụ: Combo Đa Tương Tác (+500 Xu)</span>
                </>
              ) : currentItem.type === 'follow' ? (
                <>
                  <UserPlus className="w-3.5 h-3.5 text-rose-400" />
                  <span className="text-[10px] font-mono font-black text-neonGold uppercase">Nhiệm vụ: {itemPlatform === 'youtube' ? 'Đăng Ký Kênh' : itemPlatform === 'facebook' ? 'Theo Dõi Kênh' : 'Follow Kênh'}</span>
                </>
              ) : currentItem.type === 'watch' ? (
                <>
                  <Clock className="w-3.5 h-3.5 text-cyan-400" />
                  <span className="text-[10px] font-mono font-black text-cyan-300 uppercase">Nhiệm vụ: {itemPlatform === 'youtube' ? 'Xem Video YouTube' : itemPlatform === 'facebook' ? 'Xem Video Facebook' : 'Xem Đủ Thời Lượng'}</span>
                </>
              ) : currentItem.type === 'like' ? (
                <>
                  <Heart className="w-3.5 h-3.5 text-pink-400 fill-pink-400" />
                  <span className="text-[10px] font-mono font-black text-pink-300 uppercase">Nhiệm vụ: {itemPlatform === 'youtube' ? 'Thích Video' : itemPlatform === 'facebook' ? 'Thích Bài Viết' : 'Thả Tim Video'}</span>
                </>
              ) : currentItem.type === 'comment' ? (
                <>
                  <MessageCircle className="w-3.5 h-3.5 text-purple-400" />
                  <span className="text-[10px] font-mono font-black text-purple-300 uppercase">Nhiệm vụ: {itemPlatform === 'youtube' ? 'Bình Luận YouTube' : itemPlatform === 'facebook' ? 'Bình Luận Facebook' : 'Viết Bình Luận'}</span>
                </>
              ) : currentItem.type === 'share' ? (
                <>
                  <Share2 className="w-3.5 h-3.5 text-blue-400" />
                  <span className="text-[10px] font-mono font-black text-blue-300 uppercase">Nhiệm vụ: {itemPlatform === 'youtube' ? 'Chia Sẻ YouTube' : itemPlatform === 'facebook' ? 'Chia Sẻ Facebook' : 'Chia Sẻ Video'}</span>
                </>
              ) : isLiveItem ? (
                <>
                  <Radio className="w-3.5 h-3.5 text-rose-400 animate-pulse" />
                  <span className="text-[10px] font-mono font-black text-rose-300 uppercase">Nhiệm vụ: Xem Live Giữ Mắt</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5 text-neonGold" />
                  <span className="text-[10px] font-mono font-black text-neonGold uppercase">Nhiệm vụ: Tương Tác Thật</span>
                </>
              )}
            </div>

            {/* Creator Logo + Real Channel Name + Quick Open Link (Siêu gọn, lọc bỏ toàn bộ badge thừa) */}
            <div className="flex items-center gap-2 flex-wrap">
              <div 
                onClick={handleOpenTikTokApp}
                className="flex items-center gap-2 cursor-pointer group"
                title={`Mở kênh ${effectiveChannelName} trên ${itemPlatformDisplayName}`}
              >
                <div className="relative shrink-0">
                  <img
                    src={effectiveChannelAvatar}
                    alt={effectiveChannelName}
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      const bg = itemPlatform === 'youtube' ? 'FF0000' : itemPlatform === 'facebook' ? '1877F2' : '010101';
                      (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${encodeURIComponent(effectiveChannelName || 'Kenh')}&background=${bg}&color=fff&bold=true&size=128`;
                    }}
                    className="w-8 h-8 rounded-full object-cover border-2 border-white/80 shadow-lg bg-slate-900"
                  />
                  <span className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full flex items-center justify-center text-[7px] font-black text-white border border-black ${
                    itemPlatform === 'youtube' ? 'bg-red-600' : itemPlatform === 'facebook' ? 'bg-blue-600' : 'bg-black text-rose-400'
                  }`}>
                    {itemPlatform === 'youtube' ? '▶' : itemPlatform === 'facebook' ? 'f' : '♪'}
                  </span>
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1">
                    <span className="text-white font-black text-sm drop-shadow-md tracking-wide group-hover:text-cyan-300 transition-colors truncate max-w-[165px] sm:max-w-[210px]">
                      {effectiveChannelName}
                    </span>
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#20D5EC] fill-[#20D5EC]/20 shrink-0" />
                  </div>
                  {effectiveChannelHandle && effectiveChannelHandle !== effectiveChannelName && (
                    <div className="text-[10px] text-cyan-200/90 font-mono truncate max-w-[165px]">
                      {effectiveChannelHandle}
                    </div>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={handleOpenTikTokApp}
                className="px-2 py-0.5 rounded-full bg-white/15 hover:bg-rose-600 text-white text-[10px] font-mono font-bold flex items-center gap-1 backdrop-blur-md border border-white/20 transition-all active:scale-95 cursor-pointer"
                title={`Mở ${itemPlatformDisplayName}`}
              >
                <ExternalLink className="w-2.5 h-2.5" />
                <span>Mở {itemPlatformDisplayName}</span>
              </button>
            </div>

            {/* Campaign Caption gọn 1 dòng + Trạng thái AI Agent đối soát Đã/Chưa Follow, Tim, Comment, Share */}
            <p className="text-white/90 text-xs font-medium leading-snug drop-shadow-md line-clamp-1">
              {effectiveItemTitle}
            </p>
            <LiveChannelStatusPills
              platform={itemPlatform}
              status={{
                ...liveTargetStatus,
                followed: Boolean(liveTargetStatus.followed || currentClaimed.follow),
                liked: Boolean(liveTargetStatus.liked || currentClaimed.like),
                commented: Boolean(liveTargetStatus.commented || currentClaimed.comment),
                shared: Boolean(liveTargetStatus.shared || currentClaimed.share)
              }}
              compact
            />
          </div>
          )}

          {/* Right Action Bar (Hiển thị đầy đủ nút tương tác mở khóa: Follow, Tim, Bình Luận, Chia Sẻ trên mọi Video/Live) */}
          {playerMode !== 'embed' && !isLiveItem && currentItem.id !== 'empty_campaign_placeholder' && (
            <div className="absolute right-3 bottom-14 z-30 flex flex-col items-center gap-3.5 pointer-events-auto animate-in fade-in duration-300">
              {/* Creator Avatar with Follow Plus Badge */}
              <div 
                onClick={(e) => {
                  e.stopPropagation();
                  handleFollowAction();
                }}
                className="relative mb-2 cursor-pointer group"
                title={`Bấm avatar để ${itemPlatform === 'youtube' ? 'Đăng Ký' : itemPlatform === 'facebook' ? 'Theo Dõi' : 'Follow'} & nhận +200 Xu`}
              >
                <img 
                  src={effectiveChannelAvatar} 
                  alt={effectiveChannelName}
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    const bg = itemPlatform === 'youtube' ? 'FF0000' : itemPlatform === 'facebook' ? '1877F2' : '010101';
                    (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${encodeURIComponent(effectiveChannelName || 'Kenh')}&background=${bg}&color=fff&bold=true&size=128`;
                  }}
                  className="w-12 h-12 rounded-full object-cover border-2 border-white group-hover:border-rose-500 transition-all shadow-xl bg-slate-900"
                />
                <button
                  disabled={Boolean(currentClaimed.follow)}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleFollowAction();
                  }}
                  className={`absolute -bottom-1 left-1/2 -translate-x-1/2 w-[22px] h-[22px] rounded-full flex items-center justify-center text-white transition-all shadow-lg ${
                    currentClaimed.follow 
                      ? 'bg-emerald-500 ring-2 ring-emerald-400/60 scale-100 cursor-not-allowed' 
                      : 'bg-[#FE2C55] hover:scale-110 active:scale-95 shadow-red-500/50 cursor-pointer'
                  }`}
                  title={currentClaimed.follow ? `Đã ${itemPlatform === 'youtube' ? 'Đăng ký' : itemPlatform === 'facebook' ? 'Theo dõi' : 'Follow'} trên hệ thống` : `Bấm ${itemPlatform === 'youtube' ? 'Đăng Ký' : itemPlatform === 'facebook' ? 'Theo Dõi' : 'Follow'} & nhận +200 Xu`}
                >
                  {currentClaimed.follow ? (
                    <Check className="w-3.5 h-3.5 stroke-[3.5] text-white" />
                  ) : (
                    <Plus className="w-4 h-4 stroke-[3] text-white" />
                  )}
                </button>
              </div>

              {/* Like Button */}
              <button
                disabled={Boolean(currentClaimed.like)}
                onClick={(e) => {
                  e.stopPropagation();
                  handleLikeAction();
                }}
                className={`flex flex-col items-center gap-0.5 group ${currentClaimed.like ? 'cursor-not-allowed opacity-75' : 'cursor-pointer'}`}
                title={`${itemPlatform === 'youtube' ? 'Thích video' : itemPlatform === 'facebook' ? 'Thích bài viết' : 'Thả tim video'} nhận +100 Xu`}
              >
                <div className={`p-2 rounded-full transition-transform duration-200 active:scale-125 ${
                  currentClaimed.like ? 'text-[#FE2C55]' : 'text-white/90 hover:text-white'
                }`}>
                  <Heart className={`h-7 w-7 drop-shadow-lg ${currentClaimed.like ? 'fill-[#FE2C55]' : ''}`} />
                </div>
                <span className="text-[10px] font-mono font-bold text-white/90 drop-shadow-md">
                  {currentClaimed.like ? (itemPlatform === 'tiktok' ? 'Đã Tim' : 'Đã Thích') : '+100'}
                </span>
              </button>

              {/* Comment Button */}
              <button
                disabled={Boolean(currentClaimed.comment)}
                onClick={(e) => {
                  e.stopPropagation();
                  if (!currentClaimed.comment) setShowCommentInput(!showCommentInput);
                }}
                className={`flex flex-col items-center gap-0.5 group ${currentClaimed.comment ? 'cursor-not-allowed opacity-75' : 'cursor-pointer'}`}
                title={`Bình luận ${itemPlatform === 'youtube' ? 'video YouTube' : itemPlatform === 'facebook' ? 'bài viết Facebook' : 'video TikTok'} nhận +200 Xu`}
              >
                <div className="p-2 rounded-full text-white/90 hover:text-white transition-transform duration-200 active:scale-125">
                  <MessageCircle className={`h-7 w-7 drop-shadow-lg ${currentClaimed.comment ? 'fill-cyan-400 text-cyan-400' : ''}`} />
                </div>
                <span className="text-[10px] font-mono font-bold text-white/90 drop-shadow-md">
                  {currentClaimed.comment ? 'Đã Cmt' : '+200'}
                </span>
              </button>

              {/* Share Button */}
              <button
                disabled={Boolean(currentClaimed.share)}
                onClick={(e) => {
                  e.stopPropagation();
                  handleShareAction();
                }}
                className={`flex flex-col items-center gap-0.5 group ${currentClaimed.share ? 'cursor-not-allowed opacity-75' : 'cursor-pointer'}`}
                title={`Chia sẻ nội dung ${itemPlatformDisplayName} nhận +240 Xu`}
              >
                <div className="p-2 rounded-full text-white/90 hover:text-white transition-transform duration-200 active:scale-125">
                  <Share2 className="h-7 w-7 drop-shadow-lg" />
                </div>
                <span className="text-[10px] font-mono font-bold text-white/90 drop-shadow-md">
                  {currentClaimed.share ? 'Đã Share' : '+240'}
                </span>
              </button>
            </div>
          )}

          {/* Quick Comment Input Drawer */}
          {showCommentInput && (
            <div 
              className="absolute inset-x-0 bottom-0 z-40 p-4 bg-black/95 border-t border-cyan-500/40 backdrop-blur-2xl space-y-3 animate-in slide-in-from-bottom-5 duration-200"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-bold text-cyan-400 flex items-center gap-1.5">
                  <MessageCircle className="w-3.5 h-3.5" /> Gửi Bình Luận {itemPlatform === 'youtube' ? 'YouTube' : itemPlatform === 'facebook' ? 'Facebook' : 'TikTok'} Thật (+200 Xu)
                </span>
                <button 
                  type="button" 
                  onClick={() => setShowCommentInput(false)}
                  className="p-1 rounded-full text-slate-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={customComment}
                  onChange={(e) => setCustomComment(e.target.value)}
                  placeholder="Nhập nội dung bình luận..."
                  className="flex-1 px-3 py-2 bg-white/10 border border-white/20 rounded-xl text-xs text-white placeholder-slate-400 focus:outline-none focus:border-cyan-400"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleCommentAction(customComment);
                    }
                  }}
                />
                <button
                  type="button"
                  onClick={() => handleCommentAction(customComment)}
                  className="px-4 py-2 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white text-xs font-mono font-bold rounded-xl flex items-center gap-1 shadow-lg active:scale-95 transition-all"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Gửi</span>
                </button>
              </div>

              {/* Gợi ý bình luận nhanh */}
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1">
                {sampleComments.map((cmt, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setCustomComment(cmt);
                      handleCommentAction(cmt);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-cyan-500/20 text-slate-300 hover:text-cyan-300 border border-white/10 hover:border-cyan-400/40 text-[10px] font-mono whitespace-nowrap transition-all"
                  >
                    "{cmt}"
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* QUICK IN-APP TASK INTERACTION DECK — MỞ KHÓA ĐẦY ĐỦ & ĐỒNG BỘ COMBO 3-4 NHIỆM VỤ CÙNG LÚC */}
        <div className="p-2.5 bg-[#080B14] border-t border-white/10 text-xs font-mono shrink-0 space-y-1.5">
          {currentItem.id === 'empty_campaign_placeholder' ? (
            <div className="w-full py-2.5 px-3 rounded-2xl bg-white/5 border border-white/10 text-slate-400 text-center font-bold text-xs">
              ⏸ Chưa có chiến dịch thật nào đang chạy — Vui lòng tạo hoặc bật chiến dịch mới
            </div>
          ) : (
            <>
              {/* Nút Làm Nhiều Nhiệm Vụ Cùng Lúc (Follow + Tim + Bình Luận + Share) → Quay lại bấm 1 nút Xác Nhận */}
              {([!currentClaimed.follow, !currentClaimed.like, !currentClaimed.comment, !currentClaimed.share && itemPlatform !== 'youtube'].filter(Boolean).length >= 2) && (
                <button
                  type="button"
                  onClick={handleOpenBatchComboAction}
                  className="w-full py-2 px-3 rounded-2xl bg-gradient-to-r from-amber-500 via-rose-500 to-cyan-500 hover:brightness-110 text-white font-black text-[11px] flex items-center justify-center gap-1.5 shadow-lg cursor-pointer active:scale-[0.98]"
                >
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    ⚡ MỞ {itemPlatformDisplayName.toUpperCase()} LÀM COMBO (TIM • FOLLOW • CMT{itemPlatform !== 'youtube' ? ' • SHARE' : ''}) → 1 CHẠM ĐỐI SOÁT AI
                  </span>
                </button>
              )}

              {/* Cụm 4 nút hành động luôn hiển thị & mở khóa rõ ràng cho mọi Video / Livestream */}
              <div className={`grid ${itemPlatform !== 'youtube' ? 'grid-cols-4' : 'grid-cols-3'} gap-1.5`}>
                <button
                  type="button"
                  disabled={Boolean(currentClaimed.follow)}
                  onClick={handleFollowAction}
                  className={`py-2 px-1 rounded-xl flex flex-col items-center justify-center gap-0.5 font-bold text-[10px] transition-all shadow-md ${
                    currentClaimed.follow
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/50 cursor-not-allowed'
                      : 'bg-gradient-to-r from-rose-600 to-pink-600 text-white hover:opacity-90 active:scale-95 cursor-pointer'
                  }`}
                >
                  <span className="flex items-center gap-1">
                    {currentClaimed.follow ? <Check className="w-3 h-3 stroke-[3]" /> : <Plus className="w-3 h-3 stroke-[3]" />}
                    <span>{currentClaimed.follow ? (itemPlatform === 'youtube' ? '✓ Đã ĐK' : '✓ Đã Fl') : (itemPlatform === 'youtube' ? 'Đăng Ký' : itemPlatform === 'facebook' ? 'Theo Dõi' : 'Follow')}</span>
                  </span>
                  <span className="text-[8.5px] opacity-90">{currentClaimed.follow ? '+200 ✓' : '+200 Xu'}</span>
                </button>

                <button
                  type="button"
                  disabled={Boolean(currentClaimed.like)}
                  onClick={handleLikeAction}
                  className={`py-2 px-1 rounded-xl flex flex-col items-center justify-center gap-0.5 font-bold text-[10px] transition-all shadow-md ${
                    currentClaimed.like
                      ? 'bg-pink-500/20 text-pink-300 border border-pink-500/50 cursor-not-allowed'
                      : 'bg-gradient-to-r from-pink-600 to-rose-600 text-white hover:opacity-90 active:scale-95 cursor-pointer'
                  }`}
                >
                  <span className="flex items-center gap-1">
                    <Heart className={`w-3 h-3 ${currentClaimed.like ? 'fill-pink-400' : ''}`} />
                    <span>{currentClaimed.like ? (itemPlatform === 'tiktok' ? '✓ Đã Tim' : '✓ Thích') : (itemPlatform === 'tiktok' ? 'Thả Tim' : 'Thích')}</span>
                  </span>
                  <span className="text-[8.5px] opacity-90">{currentClaimed.like ? '+100 ✓' : '+100 Xu'}</span>
                </button>

                <button
                  type="button"
                  disabled={Boolean(currentClaimed.comment)}
                  onClick={() => !currentClaimed.comment && setShowCommentInput(!showCommentInput)}
                  className={`py-2 px-1 rounded-xl flex flex-col items-center justify-center gap-0.5 font-bold text-[10px] transition-all shadow-md ${
                    currentClaimed.comment
                      ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/50 cursor-not-allowed'
                      : 'bg-gradient-to-r from-cyan-600 to-blue-600 text-white hover:opacity-90 active:scale-95 cursor-pointer'
                  }`}
                >
                  <span className="flex items-center gap-1">
                    <MessageCircle className="w-3 h-3" />
                    <span>{currentClaimed.comment ? '✓ Đã Cmt' : 'Bình Luận'}</span>
                  </span>
                  <span className="text-[8.5px] opacity-90">{currentClaimed.comment ? '+200 ✓' : '+200 Xu'}</span>
                </button>

                {itemPlatform !== 'youtube' && (
                  <button
                    type="button"
                    disabled={Boolean(currentClaimed.share)}
                    onClick={handleShareAction}
                    className={`py-2 px-1 rounded-xl flex flex-col items-center justify-center gap-0.5 font-bold text-[10px] transition-all shadow-md ${
                      currentClaimed.share
                        ? 'bg-blue-500/20 text-blue-300 border border-blue-500/50 cursor-not-allowed'
                        : 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white hover:opacity-90 active:scale-95 cursor-pointer'
                    }`}
                  >
                    <span className="flex items-center gap-1">
                      <Share2 className="w-3 h-3" />
                      <span>{currentClaimed.share ? '✓ Share' : 'Chia Sẻ'}</span>
                    </span>
                    <span className="text-[8.5px] opacity-90">{currentClaimed.share ? '+240 ✓' : '+240 Xu'}</span>
                  </button>
                )}
              </div>

              {(targetCampaignAction === 'watch' || isLiveItem) && (
                <button
                  type="button"
                  disabled={Boolean(currentClaimed.watch)}
                  onClick={handleOpenNativeWatch}
                  className={`w-full py-2 px-3 rounded-2xl flex items-center justify-center gap-2 font-bold transition-all select-none text-[11px] shadow-lg ${
                    currentClaimed.watch
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 cursor-not-allowed'
                      : 'bg-gradient-to-r from-purple-600 via-fuchsia-600 to-rose-600 hover:opacity-95 text-white active:scale-98 cursor-pointer'
                  }`}
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>
                    {currentClaimed.watch
                      ? `✓ ĐÃ XEM ĐỦ TRÊN ${itemPlatformDisplayName.toUpperCase()}`
                      : isLiveItem
                        ? `MỞ ${itemPlatformDisplayName.toUpperCase()} XEM LIVE (${Math.max(15, resolveRequiredWatchSeconds(currentItem))}s) → ĐỐI SOÁT AI`
                        : `MỞ ${itemPlatformDisplayName.toUpperCase()} XEM VIDEO (${Math.max(15, resolveRequiredWatchSeconds(currentItem))}s) → ĐỐI SOÁT AI`}
                  </span>
                </button>
              )}
            </>
          )}
        </div>

        {/* Bottom Progress Bar & Compact Next Button */}
        <div className="p-2.5 bg-[#0B0E17] border-t border-white/10 space-y-2">
          {/* Progress Timer Row */}
          <div className="flex items-center justify-between text-xs font-mono">
            <div className="flex items-center gap-1.5 text-slate-300">
              <Clock className="h-3.5 w-3.5 text-rose-500" />
              {pendingVerification ? (
                <span className="text-amber-300 font-bold flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5 text-amber-400 animate-spin" />
                  {liveTabStats.tabLeftCount < 1
                    ? `⚠️ Chưa chuyển sang tab ${itemPlatformDisplayName} (0s)`
                    : confirmCountdown > 0
                      ? `⏱️ Trên ${itemPlatformDisplayName}: ${Math.round(liveTabStats.totalHiddenMs / 1000)}s (còn ${formatCountdown(confirmCountdown)})`
                      : `✅ Đủ thời gian trên ${itemPlatformDisplayName} (${Math.round(liveTabStats.totalHiddenMs / 1000)}s) — Bấm Xác Nhận!`}
                </span>
              ) : isWatchRequired ? (
                currentClaimed.watch ? (
                  <span className="text-emerald-400 font-bold flex items-center gap-1">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Đã xem đủ trên {itemPlatformDisplayName}!
                  </span>
                ) : (
                  <span className="text-amber-300 font-bold flex items-center gap-1">
                    <ExternalLink className="h-3.5 w-3.5 text-cyan-400" /> Chỉ tính giờ khi mở &amp; xem trên {itemPlatformDisplayName}
                  </span>
                )
              ) : isAllActionsCompleted ? (
                <span className="text-emerald-400 font-bold flex items-center gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" /> Đã nghiệm thu &amp; hoàn thành nhiệm vụ!
                </span>
              ) : completedActionsCount > 0 ? (
                <span className="text-amber-400 font-bold flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5 text-amber-400" /> Đã nghiệm thu {completedActionsCount}/{requiredActions.length} bước - Tiếp tục để nhận đủ Xu
                </span>
              ) : (
                <span className="text-rose-400 font-bold flex items-center gap-1">
                  <Sparkles className="h-3.5 w-3.5 text-neonGold" /> ⚠️ Mở {itemPlatformDisplayName} làm nhiệm vụ &amp; bấm Xác Nhận
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              {isWatchRequired && (
                <label className="flex items-center gap-1 text-[10px] text-slate-400 cursor-pointer">
                  <input 
                    type="checkbox" 
                    checked={autoAdvance} 
                    onChange={(e) => setAutoAdvance(e.target.checked)}
                    className="rounded accent-rose-500 w-3 h-3"
                  />
                  <span>Tự lướt</span>
                </label>
              )}

              <span className="text-neonGold font-bold text-[11px]">
                +{sessionCoinsEarned.toLocaleString()} Xu
              </span>
            </div>
          </div>

          {/* Progress line */}
          <div className="w-full h-1 bg-white/10 rounded-full overflow-hidden">
            <div 
              className="h-full bg-gradient-to-r from-rose-500 via-purple-500 to-emerald-400 transition-all duration-1000"
              style={{ 
                width: isWatchRequired 
                  ? `${((Math.max(0, (isLiveItem ? (currentItem?.targetMinutes ? Math.round(currentItem.targetMinutes * 60) : 180) : 40) - timeLeft)) / Math.max(1, (isLiveItem ? (currentItem?.targetMinutes ? Math.round(currentItem.targetMinutes * 60) : 180) : 40))) * 100}%` 
                  : `${requiredActions.length > 0 ? (completedActionsCount / requiredActions.length) * 100 : 0}%` 
              }}
            />
          </div>

          {/* Sleek Compact Next Button */}
          <button
            onClick={handleNextItem}
            className={`w-full py-2 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all shadow-md border cursor-pointer active:scale-98 font-mono ${
              isAllActionsCompleted || (isWatchRequired && timeLeft === 0)
                ? 'bg-gradient-to-r from-emerald-800 to-teal-900 border-emerald-500/40 text-emerald-200 hover:brightness-110'
                : 'bg-gradient-to-r from-slate-800 hover:from-slate-700 to-slate-900 border-white/15 text-white'
            }`}
          >
            <span>Chiến dịch tiếp theo</span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
          </button>
        </div>
      </div>
    </div>
  );
};


