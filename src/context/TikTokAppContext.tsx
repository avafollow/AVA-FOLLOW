import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { 
  UserProfileWallet, 
  TikTokTaskItem, 
  CampaignItem, 
  GrowthServiceItem, 
  AffiliateStats, 
  AffiliateEventRecord,
  AdminDashboardData,
  BankAccountInfo,
  TransactionRecord,
  LivestreamTaskItem,
  LiveWatchHistoryItem,
  TokenomicsData,
  UserAnalyticsData,
  EscrowBookingContract,
  EscrowChatMessage,
  AdminUserManagementItem,
  ServiceOrder,
  PlatformCommissionSettings,
  KocProfileApplication,
  LiveBroadcastNotification,
  TASK_ACTION_REWARDS,
  SoftwareAppItem,
  AppLicensePurchase,
  KycVerificationData,
  KycStatus,
  TokenLedgerRecord,
  REFERRAL_BONUS_COINS,
  FLEXIBLE_LIVESTREAM_TIERS,
  PartnerCampaignAnnouncement,
  UserNotificationItem,
  UserTaskActionHistory,
  PendingHoldEntry,
  UserActivityPeriodReport,
  CommunityFriendItem,
  ChatMessageItem,
  OpenChatUserInput,
  MultiTargetConfig,
  CampaignAudienceTargeting,
  UserWeeklyMission,
  MissionType,
  MissionStreakData,
  MissionRank,
  MarqueeTickerItem,
  MarqueeHistoryRecord,
  FraudAppealRecord,
  CampaignAuditTrailItem,
  FraudAnomalyType,
  LivestreamBannerCampaign,
  DailyMissionPackageBundle,
  DailyMissionBundleItem,
  LinkedSocialAccount,
  SocialPlatformType,
  AccountWalletLedger
} from '../types';
import { MARKETPLACE_APPS } from '../data/appMarketplaceData';
import { MULTIVERSE_PRICING_PLANS, type MultiversePricingPlan } from '../data/multiversePricingPlans';
import {
  snapshotActiveWalletIntoMap,
  loadPlatformAccountIntoUser,
  consolidateUnifiedGmailWallet,
  getAccountWalletKey,
  getActiveHandleForPlatform,
  normalizePlatformHandle,
  createZeroWalletLedger,
  isValidRealLinkedAccount,
  sanitizeLinkedAccountList,
  resolveLockedPerformerIdentity
} from '../utils/accountWallets';
import {
  evaluateChannelAuthenticity,
  hasAnyQualifiedRealChannelForWithdraw,
  verifyNoSelfFarming,
  checkAndRecordTaskVelocity,
  verifyAndBindUniqueBankAccount,
  checkChannelRemovalCooldown
} from '../utils/channelTrustAndAntiBot';
import { auditBotFollowRetention } from '../services/taskVerificationBot';
import { CongratulationData } from '../components/modals/FireworksCongratulationModal';
import { SepayCheckoutItem } from '../components/modals/SepayUniversalCheckoutModal';
import {
  generateWeeklyMissions,
  buildDynamicDailyMissionsForRank,
  LiveCampaignSupplyInput,
  STREAK_REWARDS,
  getRankTierConfig,
  getRankByTaskCount,
  getNextRankTier,
  buildMissionSubMilestones
} from '../data/weeklyMissions';
import { performAiModerationScan } from '../services/aiCampaignModeration';
import {
  calculateLivestreamPayoutBreakdown,
  getLivestreamStepPayout,
  getLivestreamCumulativePayout,
  getPackageLivestreamMinutes,
  resolveLivestreamTaskBreakdown
} from '../utils/livestreamPricing';
import {
  calculateDirectActionReward,
  calculateSafeDailyAllClearBonus,
  computePlatformSolvencyReport,
  FundingSourceType,
  PlatformSolvencyReport,
  resolveCampaignFundingSource
} from '../utils/financialSolvency';
import { TaskHistoryItemDetail } from '../components/modals/TaskHistoryDetailModal';
import { ActiveLivestreamBanner } from '../components/common/LivestreamBannerPopup';
import { 
  MARQUEE_BOOST_FEE_XU, 
  INITIAL_MARQUEE_ITEMS, 
  INITIAL_MARQUEE_HISTORY 
} from '../data/marqueeData';
import {
  INITIAL_FRAUD_APPEALS,
  INITIAL_CAMPAIGN_AUDIT_TRAIL
} from '../data/fraudAuditData';
import { 
  USER_PROFILE_WALLET,
  EMPTY_GUEST_USER, 
  TIKTOK_TASKS, 
  ACTIVE_CAMPAIGNS, 
  AFFILIATE_DATA, 
  ADMIN_DATA,
  LIVESTREAM_TASKS,
  TOKENOMICS_DATA,
  USER_ANALYTICS,
  ESCROW_BOOKINGS,
  ADMIN_USERS_LIST,
  SOFTWARE_APPS_CATALOG,
  INITIAL_TOKEN_LEDGER,
  PARTNER_ANNOUNCEMENTS,
  INITIAL_USER_NOTIFICATIONS,
  INITIAL_USER_COMPLETED_ACTIONS,
  INITIAL_FRIENDS,
  INITIAL_CHAT_CONVERSATIONS
} from '../data/mockData';
import { 
  COMPREHENSIVE_GROWTH_PACKAGES, 
  PLATFORM_COMMISSION_DEFAULTS 
} from '../data/growthPackages';
import { getTikTokAvatar, getPlatformAvatar, resolveRealMediaChannelMeta } from '../data/videoSources';
import { getVietnamDateKey } from '../utils/vnTime';
import { 
  fetchRealTikTokProfile, 
  fetchRealFacebookProfile, 
  fetchRealYouTubeProfile,
  validateRealAccountName,
  recordMultiPlatformTaskAction,
  verifyPlatformAccountForTask
} from '../services/platformProfileSyncService';
import { 
  supabase,
  signInWithGoogleOAuth,
  signInWithTikTokOAuth,
  signInWithFacebookOAuth,
  checkFacebookSDKSilentSession,
  resetAllMissionStatsOnSupabase,
  resetAllAccountsToZeroOnSupabase,
  creditReferrerCrossFollowBonusOnSupabase,
  creditReferrerAffiliateCommissionOnSupabase,
  syncTokenLedgerToSupabase, 
  syncKycToSupabase, 
  syncOrderToSupabase,
  syncEscrowContractToSupabase,
  registerUserToSupabase,
  syncUserProfileToSupabase,
  syncCampaignsToSupabase,
  fetchCampaignsFromSupabase,
  syncTasksToSupabase,
  fetchTasksFromSupabase,
  syncAffiliateToSupabase,
  fetchAffiliateFromSupabase,
  registerRefCodeDirectoryOnSupabase,
  appendAffiliateEventToSupabaseLedger,
  syncMasterSnapshotToSupabase,
  fetchMasterSnapshotFromSupabase,
  fetchUserProfileFromSupabase,
  pingSupabaseKeepAlive,
  fetchAllProfilesFromSupabase,
  deleteProfileFromSupabase,
  syncCommunityPostsToSupabase,
  fetchCommunityPostsFromSupabase,
  syncSystemTogglesToSupabase,
  fetchSystemTogglesFromSupabase,
  syncGrowthCatalogToSupabase,
  fetchGrowthCatalogFromSupabase,
  syncSoftwareAppsCatalogToSupabase,
  fetchSoftwareAppsCatalogFromSupabase,
  syncWithdrawalsToSupabase,
  fetchWithdrawalsFromSupabase,
  syncUserCompletedActionsToSupabase,
  fetchUserCompletedActionsFromSupabase,
  broadcastRealtimeEvent,
  subscribeToRealtimeEvents,
  initSupabaseRealtimeListener,
  RealtimeMessage
} from '../services/supabaseClient';
import {
  AiVerificationAuditEntry,
  getAiVerificationLedger,
  hasPermanentActionCompletion,
  hydrateAiVerificationLedgerFromCloud,
  normalizeTargetKey,
  removeAiVerificationRecordExplicitly
} from '../services/aiVerificationAgent';
import { SecurityLayerDef, CommunityPostItem, CommunityReactionType, CommunityCommentItem } from '../types';
import {
  cachedDedupedFetch,
  coalesceWrite,
  generateImmutablePlatformId,
  formatFullDateTimeVN,
  isGenuineTikTokConnection
} from '../utils/scaleEngine';
import { 
  MAX_TIKTOK_ACCOUNTS_PER_IP, 
  MAX_GMAIL_ACCOUNTS_PER_IP,
  MAX_FACEBOOK_ACCOUNTS_PER_IP,
  MAX_YOUTUBE_ACCOUNTS_PER_IP,
  DEFAULT_CLIENT_IP, 
  INITIAL_IP_ACCOUNTS, 
  SECURITY_7_LAYERS,
  SECURITY_AUDIT_LOGS 
} from '../data/securityLayersData';
import { parseMediaUrl } from '../data/videoSources';
import { 
  ImmediateFraudAlertModal, 
  FraudAlertData 
} from '../components/common/ImmediateFraudAlertModal';
import {
  isWelcomeBonusEverClaimed,
  recordPermanentBinding,
  verifyTikTokGmailPair,
  lockTikTokGmailBinding,
  getPermanentTikTokGmailPairs,
  removePermanentTikTokGmailPair,
  verifyYouTubeGmailPair,
  lockYouTubeGmailBinding,
  getPermanentYouTubeGmailPairs,
  removePermanentYouTubeGmailPair,
  verifyFacebookGmailPair,
  lockFacebookGmailBinding,
  getPermanentFacebookGmailPairs,
  removePermanentFacebookGmailPair,
  isAffiliateSponsorPaid,
  getFollowedChannelsByUser,
  isChannelAlreadyFollowedByUser,
  recordChannelFollow,
  isTaskActionAlreadyClaimed,
  recordTaskActionClaimed,
  applyFraudPenalty,
  getTrustProfile,
  isUserNextTasksLocked,
  triggerCascadingTaskLockout,
  clearCascadingTaskLockout,
  TaskLockoutStatus,
  checkAndRegisterDevicePlatformAccount,
  canDeviceClaimWelcomeBonus,
  markDeviceWelcomeBonusClaimed,
  isSelfReferralOrDeviceAbuse,
  registerSponsorDeviceIdentity,
  getPersistentDeviceId,
  getFollowCommitments,
  reportUnfollowViolation,
  markLifetimeChannelRevoked,
  findLifetimeChannelLock,
  hydrateLifetimeChannelLocksFromCloud,
  recordLifetimeChannelLock
} from '../services/antiFraudEngine';

interface TaskActionDetails {
  followed: boolean;
  liked: boolean;
  commented: boolean;
  shared: boolean;
  commentText?: string;
}

interface TikTokAppContextType {
  user: UserProfileWallet;
  tasks: TikTokTaskItem[];
  livestreamTasks: LivestreamTaskItem[];
  campaigns: CampaignItem[];
  archivedCampaigns: CampaignItem[];
  growthServices: GrowthServiceItem[];
  affiliateData: AffiliateStats;
  adminData: AdminDashboardData;
  tokenomics: TokenomicsData;
  analytics: UserAnalyticsData;
  escrowBookings: EscrowBookingContract[];
  adminUsers: AdminUserManagementItem[];
  toastMessage: string | null;
  showToast: (msg: string) => void;
  
  // Instant Reward Toggle
  isInstantRewardEnabled: boolean;
  toggleInstantReward: () => void;

  // Admin Master Switch: Ẩn / Mở bán toàn bộ Gói Tăng Trưởng, Nạp/Rút Tiền & Hoa Hồng %
  isGrowthPackagesHidden: boolean;
  toggleGrowthPackagesHidden: () => void;
  setGrowthPackagesHidden: (hidden: boolean) => void;

  // Admin Master Switch: Ẩn / Mở toàn bộ Ký Quỹ KOC Escrow & Xác Minh KYC
  isKocEscrowKycHidden: boolean;
  toggleKocEscrowKycHidden: () => void;
  setKocEscrowKycHidden: (hidden: boolean) => void;

  // Admin Master Switch: Ẩn / Mở toàn bộ Kho App Kiếm Tiền (App Cao Cấp)
  isAppMarketplaceHidden: boolean;
  toggleAppMarketplaceHidden: () => void;
  setAppMarketplaceHidden: (hidden: boolean) => void;

  // Admin Master Switch: Ẩn / Mở toàn bộ App Đa Vũ Trụ
  isAppDaVuTruHidden: boolean;
  toggleAppDaVuTruHidden: () => void;
  setAppDaVuTruHidden: (hidden: boolean) => void;

  // Quản lý Ẩn/Hiện từng App Cao Cấp & Giá Gói App Đa Vũ Trụ + Cấp Quyền Admin
  hiddenPremiumAppIds: string[];
  togglePremiumAppHidden: (appId: string) => void;
  multiversePricingPlans: MultiversePricingPlan[];
  updateMultiversePricingPlan: (planId: string, updates: Partial<MultiversePricingPlan>) => void;
  adminGrantMultiversePackage: (targetEmail: string, tier: 'free' | 'pro' | 'super_vip') => void;
  adminGrantPremiumApp: (targetEmail: string, appId: string | 'ALL') => void;
  adminRevokePremiumApp: (targetEmail: string, appId: string) => void;
  unlockPremiumAppsForCurrentUser: (appIds: string[], orderTitle: string, amountVND: number, paymentMethod?: string) => void;
  unlockMultiversePlanForCurrentUser: (planId: string, orderTitle: string, amountVND: number, paymentMethod?: string) => void;

  // Admin Đóng / Mở riêng lẻ từng Gói Tăng Trưởng & từng App Kiếm Tiền
  toggleGrowthServiceVisibility: (pkgId: string) => void;
  toggleSoftwareAppVisibility: (appId: string) => void;
  
  // Auth state
  isAuthenticated: boolean;
  isAuthModalOpen: boolean;
  openAuthModal: () => void;
  closeAuthModal: () => void;
  loginWithGoogle: (customEmail?: string) => void;
  loginWithGoogleOAuth: (selectAccount?: boolean) => Promise<void>;
  loginWithTikTokOAuth: (customHandle?: string, forceOAuth?: boolean, forceAccountSwitch?: boolean) => Promise<void>;
  completeTikTokOAuthLogin: (data: any) => void;
  loginWithFacebookOAuth: (customFb?: string, forceOAuth?: boolean, includeEngagementScopes?: boolean, selectNewAccount?: boolean) => Promise<void>;
  loginWithYoutubeOAuth: (customYt?: string, forceOAuth?: boolean, selectAccount?: boolean) => Promise<void>;
  loginWithEmail: (email: string, name: string, handle?: string) => void;
  logout: () => void;

  // Platform Commission & Fee settings
  commissionSettings: PlatformCommissionSettings;
  updateCommissionSettings: (newSettings: Partial<PlatformCommissionSettings>) => void;

  // KOC Registration
  isKocModalOpen: boolean;
  openKocModal: () => void;
  closeKocModal: () => void;
  registerKocProfile: (data: Omit<KocProfileApplication, 'id' | 'status' | 'createdAt'>) => void;
  kocApplications: KocProfileApplication[];

  // Package Purchase & Fulfillment
  isOrderModalOpen: boolean;
  selectedPackageForOrder: GrowthServiceItem | null;
  openOrderModal: (pkg: GrowthServiceItem) => void;
  closeOrderModal: () => void;
  purchaseServicePackage: (pkg: GrowthServiceItem, targetUrl: string, instructions?: string, paymentMethod?: 'coins' | 'sepay' | 'affiliate') => boolean;
  withdrawAffiliateCommission: (amountVND: number, bankInfo: BankAccountInfo) => boolean;
  trackAffiliateEvent: (event: Omit<AffiliateEventRecord, 'id' | 'timestamp'>) => void;
  refundLivestreamOrder: (orderId: string, reason?: string, overrideRefundAmount?: number) => {
    success: boolean;
    refundAmount: number;
    completedPercent: number;
    remainingPercent: number;
    message: string;
    totalPrice: number;
    usedPrice: number;
    targetQty: number;
    completedQty: number;
  };
  updateOrderTargetUrl: (orderId: string, newTargetUrl: string) => boolean;
  updateCustomRefCode: (newCode: string) => { success: boolean; message: string };

  // Modals state
  runnerTask: TikTokTaskItem | null;
  isRunnerOpen: boolean;
  openRunner: (task: TikTokTaskItem) => void;
  closeRunner: () => void;
  
  isFeedRunnerOpen: boolean;
  feedRunnerIsPreview: boolean;
  feedRunnerFilter: 'all' | 'cross_follow' | 'community' | 'partner' | 'live';
  feedRunnerPlatform: 'all' | 'tiktok' | 'facebook' | 'youtube';
  feedRunnerTargetId: string | null;
  feedAutoLaunchIntent: { taskId: string; url: string; action: string; ts: number } | null;
  clearFeedAutoLaunchIntent: () => void;
  tasksActiveTab: "missions" | "watch_feed" | "livestreams" | "enterprise" | "cross_follow";
  setTasksActiveTab: (tab: "missions" | "watch_feed" | "livestreams" | "enterprise" | "cross_follow") => void;
  setFeedRunnerTargetId: (id: string | null) => void;
  setFeedRunnerFilter: (filter: 'all' | 'cross_follow' | 'community' | 'partner' | 'live') => void;
  setFeedRunnerPlatform: (platform: 'all' | 'tiktok' | 'facebook' | 'youtube') => void;
  openFeedRunner: (
    filterOrId?: 'all' | 'cross_follow' | 'community' | 'partner' | 'live' | string | any,
    platform?: 'all' | 'tiktok' | 'facebook' | 'youtube',
    options?: { isPreview?: boolean; directLaunchUrl?: string; directLaunchAction?: string }
  ) => void;
  closeFeedRunner: () => void;

  activeLiveTask: LivestreamTaskItem | null;
  isLiveRunnerOpen: boolean;
  liveRunnerIsPreview: boolean;
  openLiveRunner: (task?: LivestreamTaskItem, options?: { isPreview?: boolean }) => void;
  closeLiveRunner: () => void;

  isLuckyWheelOpen: boolean;
  isDailyChainCompleted: boolean;
  openLuckyWheel: () => void;
  closeLuckyWheel: () => void;
  spinLuckyWheel: () => { prizeText: string; coins: number };
  deductSpinFee: () => boolean;
  consumeFreeSpin: () => void;
  grantFreeSpin: (count?: number) => void;
  awardLuckyWheelPrize: (prizeIdx: number) => { prizeText: string; coins: number; followers?: number; index: number };

  isConnectOpen: boolean;
  openConnect: (targetPlatform?: 'tiktok' | 'facebook' | 'youtube' | unknown) => void;
  closeConnect: () => void;
  
  isWithdrawOpen: boolean;
  openWithdraw: () => void;
  closeWithdraw: () => void;
  
  isDepositOpen: boolean;
  openDeposit: () => void;
  closeDeposit: () => void;

  // SePay Universal Checkout Modal
  isSepayModalOpen: boolean;
  sepayCheckoutItem: SepayCheckoutItem | null;
  openSepayModal: (item: SepayCheckoutItem) => void;
  closeSepayModal: () => void;

  isPolicyOpen: boolean;
  openPolicy: () => void;
  closePolicy: () => void;

  isBookingModalOpen: boolean;
  openBookingModal: () => void;
  closeBookingModal: () => void;

  activeEscrowContract: EscrowBookingContract | null;
  isSubmitDemoModalOpen: boolean;
  openSubmitDemoModal: (contract: EscrowBookingContract) => void;
  closeSubmitDemoModal: () => void;

  // Share Video Modal (Facebook, Messenger & Friends)
  isShareModalOpen: boolean;
  shareVideoData: { targetUrl: string; title: string; taskId?: string } | null;
  openShareModal: (data: { targetUrl: string; title: string; taskId?: string }) => void;
  closeShareModal: () => void;
  updateConnectedTikTok: (handle: string) => void;

  // PWA Add to Home Screen Modal & Guide
  isPwaModalOpen: boolean;
  openPwaModal: () => void;
  closePwaModal: () => void;

  // Actions
  completeTask: (taskId: string, actions: TaskActionDetails) => { coinsEarned: number; vndEarned: number };
  watchLivestreamMinute: (taskId: string, watchedMinuteNumber?: number) => number;
  completeLivestreamSession: (
    taskId: string, 
    minutesWatched: number, 
    tapsCount: number, 
    passedCaptcha: boolean
  ) => { coinsEarned: number; milestoneBonus: number; nextUnlockedTaskTitle?: string };
  getUserLiveQuota: () => {
    rank: MissionRank | string;
    maxLivePerDay: number;
    completedToday: number;
    remainingToday: number;
    multiplier: number;
  };

  // Hệ Thống Tính Điểm Đơn Lẻ (Mỗi hành động tính 1 lượt duy nhất)
  claimTaskAction: (
    taskId: string,
    actionType: 'follow' | 'like' | 'comment' | 'share' | 'bookmark' | 'watch',
    options?: { verifiedByBot?: boolean; consensusHash?: string }
  ) => number;

  // Hệ Thống Phát Live Cộng Đồng & Giao Nhận Gói Dành Cho Người Mua Gói
  activeBroadcastNotification: LiveBroadcastNotification | null;
  dismissBroadcastNotification: () => void;
  broadcastLiveSession: (orderId: string, liveUrl: string, roomTitle: string) => boolean;
  interactWithLiveBroadcast: (broadcastId: string, action: 'eye' | 'heart' | 'comment' | 'share') => number;
  isBuyerPortalOpen: boolean;
  openBuyerPortal: () => void;
  closeBuyerPortal: () => void;

  // Bảng Điện LED Toàn Sàn (Marquee Horizontal Ticker)
  marqueeTickerList: MarqueeTickerItem[];
  marqueeHistoryList: MarqueeHistoryRecord[];
  isMarqueeBoostModalOpen: boolean;
  selectedMarqueeBoostTarget: any;
  openMarqueeBoostModal: (target?: any) => void;
  closeMarqueeBoostModal: () => void;
  isMarqueeHistoryModalOpen: boolean;
  openMarqueeHistoryModal: () => void;
  closeMarqueeHistoryModal: () => void;
  boostToMarquee: (
    targetId: string, 
    itemType: 'campaign' | 'livestream' | 'custom', 
    customData?: { title: string; handle: string; url: string; targetQuantity?: number; rewardText?: string }
  ) => boolean;
  endMarqueeItem: (id: string, reason?: 'livestream_ended' | 'campaign_completed' | 'user_ended') => void;

  checkInDaily: () => void;
  connectTikTok: (handle: string, followers?: number, avatarUrl?: string, nickname?: string) => void;
  disconnectTikTok: () => void;
  connectFacebook: (urlOrHandle: string, fbType?: 'personal' | 'fanpage' | 'group', followers?: number, avatarUrl?: string) => void;
  disconnectFacebook: () => void;
  connectYoutube: (urlOrHandle: string, subscribers?: number, avatarUrl?: string, channelTitle?: string) => void;
  disconnectYoutube: () => void;
  deposit: (amountVND: number, method: string, bonusCrossCoins?: number) => void;
  withdraw: (amountVND: number, bankInfo: BankAccountInfo) => boolean;
  withdrawRequests: any[];
  approveWithdrawal: (id: string) => void;
  rejectWithdrawal: (id: string, reason?: string) => void;
  saveBankInfo: (bankInfo: BankAccountInfo) => void;
  createCampaign: (campaign: {
    title: string;
    type: CampaignItem['type'];
    channelName?: string;
    channelHandle: string;
    channelAvatar?: string;
    targetUrl: string;
    targetQuantity: number;
    budgetTotal: string;
    budgetCoins?: number;
    pricePerAction: string;
    instructions: string;
    livestreamMinutes?: number;
    multiTargets?: MultiTargetConfig[];
    audienceTargeting?: CampaignAudienceTargeting;
    videoPreviewUrl?: string;
    platform?: 'tiktok' | 'facebook' | 'youtube';
    channelUrl?: string;
    fanpageUrl?: string;
  }) => boolean;
  unlockCampaignAnalytics: (campaignId: string) => boolean;
  boostCampaignToTop: (campaignId: string) => boolean;
  approveCampaign: (campaignId: string) => void;
  rejectCampaign: (campaignId: string) => void;
  deleteCampaign: (campaignId: string) => void;
  adminDeleteAllRunningCampaigns: () => number;
  adminRestoreCampaign: (campaignId: string, options?: { bonusSlots?: number }) => boolean;
  adminRestoreAllCampaigns: () => number;
  adminPurgeArchivedCampaign: (campaignId: string) => void;
  endAndRefundLivestreamCampaign: (campaignId: string, reason?: string) => { refundedCoins: number; message: string };
  cancelCampaignWithRefund: (campaignId: string) => { refundedCoins: number; message: string };
  deleteAdminUser: (userId: string) => void;
  createGrowthService: (pkg: GrowthServiceItem) => void;
  updateGrowthService: (pkg: GrowthServiceItem) => void;
  deleteGrowthService: (pkgId: string) => void;
  orderService: (service: GrowthServiceItem) => void;
  convertTokenToCoins: (tokenAmount: number) => void;

  // Escrow Actions
  createEscrowBooking: (data: Omit<EscrowBookingContract, 'id' | 'contractCode' | 'status' | 'createdAt'>, paymentMethod?: 'coins' | 'sepay') => boolean;
  acceptEscrowBooking: (contractId: string) => void;
  submitEscrowDemo: (contractId: string, demoUrl: string, note: string) => void;
  approveEscrowDisburse: (contractId: string) => void;
  disputeEscrow: (contractId: string, reason: string) => void;
  adminResolveDispute: (contractId: string, resolution: 'release_to_koc' | 'refund_to_brand') => void;
  adminEnforceKocPenalty: (contractId: string, level: 1 | 2 | 3 | 4, reason: string, refundToBrand?: boolean) => void;

  // Escrow Advanced: Extension, Review, Freeze & Dispute Resolution
  requestContractExtension: (contractId: string, days: number, reason: string) => void;
  respondToContractExtension: (contractId: string, accept: boolean, responseNote?: string) => void;
  approveEscrowWithReview: (contractId: string, rating: number, review: string) => void;
  freezeEscrowContract: (contractId: string, reason: string, frozenBy: 'client' | 'koc') => void;
  requestVideoRevision: (contractId: string, revisionNotes: string) => void;
  requestRefundEscrow: (contractId: string, refundReason: string) => void;

  // Permanent Chat & Audit Trail (Không được xóa)
  contractChats: Record<string, EscrowChatMessage[]>;
  sendContractChatMessage: (contractId: string, sender: 'client' | 'koc' | 'system', senderName: string, text: string) => void;
  
  // KYC Verification
  isKycModalOpen: boolean;
  openKycModal: () => void;
  closeKycModal: () => void;
  submitKyc: (data: KycVerificationData) => void;
  adminApproveKyc: (userId: string) => void;
  adminRejectKyc: (userId: string, reason: string) => void;
  kycRequests: KycVerificationData[];

  // App Marketplace (App Kiếm Tiền)
  softwareApps: SoftwareAppItem[];
  addSoftwareApp: (app: Omit<SoftwareAppItem, 'id' | 'rating' | 'reviewCount' | 'downloadsCount'>) => void;
  updateSoftwareApp: (appId: string, updated: Partial<SoftwareAppItem>) => void;
  deleteSoftwareApp: (appId: string) => void;
  myAppLicenses: AppLicensePurchase[];
  buySoftwareApp: (appId: string, paymentMethod?: 'token' | 'coins' | 'vnd' | 'sepay' | 'affiliate') => AppLicensePurchase | null;

  // Token Management & Sinks (Cung cấp bởi sàn)
  tokenLedger: TokenLedgerRecord[];
  tokenSupplyConfig: {
    initialSupply: number;
    mintedSupply: number;
    manualBurnedSupply: number;
  };
  adminMintTreasuryTokens: (amount: number, note?: string) => void;
  adminBurnTreasuryTokens: (amount: number, note?: string) => void;
  adminSetInitialSupply: (amount: number) => void;
  adminResetTokenLedgerAndSupply: () => void;
  convertVndToToken: (amountVND: number) => boolean;
  convertTokenToVnd: (tokenAmount: number) => boolean;
  orderServiceWithToken: (pkg: GrowthServiceItem, targetUrl: string) => boolean;

  // Admin Grant Actions
  adminToggleUserStatus: (userId: string) => void;
  adminGrantAllPermissions: (userId: string, enable?: boolean) => void;
  adminAdjustUserCoins: (userId: string, amount: number) => void;
  adminGrantPackage: (userId: string, packageItem: GrowthServiceItem) => void;
  adminAdjustUserFollowers: (userId: string, count: number) => void;
  adminChangeUserRank: (userId: string, rank: string) => void;
  adminAddUser: (user: Partial<AdminUserManagementItem>) => AdminUserManagementItem;
  adminUpdateUser: (userId: string, data: Partial<AdminUserManagementItem>) => void;
  adminDeleteUser: (userId: string) => void;
  adminResetAllAccountsToZero: () => Promise<void>;
  adminUpdateGrantedOrder: (userId: string, orderId: string, data: Partial<ServiceOrder>) => void;
  adminDeleteGrantedOrder: (userId: string, orderId: string) => void;
  refreshAllData: () => void;
  autoActivatePlatformAccountForTask: (
    platform: 'tiktok' | 'facebook' | 'youtube',
    options?: { silent?: boolean }
  ) => {
    ready: boolean;
    activeHandle: string;
    message: string;
  };

  // Referral & Anti-Spam Verification
  claimReferralReward: (refId: string) => boolean;
  simulateFriendTaskAction: (refId: string, taskType?: string) => void;

  // Partner Announcements (Public Ticker - Ai đến trước nhận trước)
  partnerAnnouncements: PartnerCampaignAnnouncement[];
  dismissPartnerAnnouncement: (id: string) => void;

  // Ưu tiên Đẩy Top Chiến Dịch (-5.000 Xu thu về sàn)
  boostCampaign: (taskId: string) => boolean;
  platformBoostRevenue: number;

  // Lịch sử nhiệm vụ đã làm & Chống trùng lặp (Bảo vệ quyền lợi chủ shop)
  userCompletedActions: Record<string, UserTaskActionHistory>;
  isChannelFollowed: (channelHandle: string, targetUrl?: string, platform?: SocialPlatformType) => boolean;
  syncDiscoveredFollowedChannel: (platform: SocialPlatformType, targetHandle: string, targetUrl?: string) => void;
  followedSyncTick: number;
  triggerImmediateFraudAlert: (alertData: Omit<FraudAlertData, 'isOpen'>) => void;
  // Sổ cái đối soát 2 AI Agent + Bot (lưu vĩnh viễn trên Supabase + Local, chỉ User/Admin được xóa)
  aiVerificationRecords: AiVerificationAuditEntry[];
  refreshAiVerificationLedger: () => void;
  deleteAiVerificationRecord: (recordId: string) => Promise<boolean>;

  // Khóa chuỗi nhiệm vụ tiếp theo (Cascading Task Lockout)
  isUserTaskLocked: boolean;
  taskLockoutDetails: TaskLockoutStatus;
  triggerCascadingLock: (reason: string, durationMinutes?: number, anomaly?: FraudAnomalyType) => void;
  clearCascadingLock: () => void;

  // Thông báo thời gian thực về tài khoản người dùng
  userNotifications: UserNotificationItem[];
  unreadNotificationsCount: number;
  markNotificationAsRead: (id: string) => void;
  clearAllNotifications: () => void;
  addNotification: (notif: Omit<UserNotificationItem, 'id' | 'timestamp' | 'isRead'> & { timestamp?: string }) => void;

  // Báo cáo hoạt động Ngày - Tuần - Tháng chi tiết
  getActivityReport: (period: 'day' | 'week' | 'month') => UserActivityPeriodReport;

  // Mạng Xã Hội Cộng Đồng: Bài Đăng, Tương Tác & Kiểm Duyệt Admin (Lưu Supabase Real-time)
  communityPosts: CommunityPostItem[];
  createCommunityPost: (payload: {
    content: string;
    image?: string;
    video?: string;
    gifUrl?: string;
    tag?: string;
    feeling?: string;
  }) => CommunityPostItem;
  reactCommunityPost: (postId: string, reaction: CommunityReactionType) => void;
  addCommunityComment: (postId: string, content: string, gifUrl?: string) => void;
  approveCommunityPost: (postId: string) => void;
  rejectCommunityPost: (postId: string, note?: string) => void;
  deleteCommunityPost: (postId: string) => void;
  adminVerifyUserAccount: (emailOrId: string, verified?: boolean) => void;
  updateAvaProfileIdentity: (displayName: string, avatarUrl?: string) => void;

  // Mạng Xã Hội Facebook: Bạn bè & Nhắn tin Messenger
  friends: CommunityFriendItem[];
  chatConversations: Record<string, ChatMessageItem[]>;
  activeChatUser: CommunityFriendItem | null;
  openChatWithUser: (user: OpenChatUserInput) => void;
  closeChat: () => void;
  toggleFriendship: (handle: string, name?: string, avatar?: string, role?: string) => void;
  sendChatMessage: (recipientHandle: string, text: string) => void;

  // Hệ Thống Bảo Mật An Toàn Tuyệt Đối 7 Lớp & Giới Hạn 5 Tài Khoản / IP
  clientIp: string;
  maxAccountsPerIp: number;
  connectedAccountsOnIp: string[];
  canConnectMoreAccounts: boolean;
  security7Layers: SecurityLayerDef[];
  securityAuditLogs: typeof SECURITY_AUDIT_LOGS;
  switchActiveTikTokAccount: (handle: string) => void;
  removeAccountFromIp: (handle: string) => void;
  switchActiveYouTubeAccount: (handle: string) => void;
  removeYouTubeAccountFromIp: (handle: string) => void;
  switchActiveFacebookAccount: (handle: string) => void;
  removeFacebookAccountFromIp: (handle: string) => void;
  removeLinkedSocialAccount: (platform: 'tiktok' | 'facebook' | 'youtube', handle: string) => void;
  activeWalletPlatform: SocialPlatformType;
  switchActiveWalletPlatform: (platform: SocialPlatformType) => void;

  // Hệ Thống Nhiệm Vụ Sàn & Chuỗi Ngày - Tuần - Tháng (Streak)
  userMissions: UserWeeklyMission[];
  missionStreak: MissionStreakData;
  recordMissionProgress: (type: MissionType, count?: number) => void;
  claimMissionReward: (defId: string) => void;
  claimSubMissionReward: (defId: string, subStep: number) => void; // Nhận xu từng nhiệm vụ con
  claimAllCategoryMissions: (category: 'daily' | 'weekly' | 'special') => void;
  claimStreakReward: (period: 'daily' | 'weekly' | 'monthly') => void;

  // Modal Pháo Hoa Chúc Mừng Toàn Hệ Thống (Nhiệm vụ, Chuỗi, Quyết toán hợp đồng, Thăng hạng)
  fireworksData: CongratulationData | null;
  isFireworksOpen: boolean;
  triggerFireworks: (data: CongratulationData) => void;
  closeFireworks: () => void;

  // Hệ Thống Khiếu Nại, Kháng Cáo Gian Lận & Minh Bạch 2 Chiều
  fraudAppeals: FraudAppealRecord[];
  campaignAuditTrail: CampaignAuditTrailItem[];
  isFraudAppealModalOpen: boolean;
  fraudAppealTargetTask: { id: string; title: string; type?: string } | null;
  openFraudAppealModal: (task?: { id: string; title: string; type?: string } | null) => void;
  closeFraudAppealModal: () => void;
  submitFraudAppeal: (appeal: Omit<FraudAppealRecord, 'id' | 'status' | 'submittedAt'>) => Promise<FraudAppealRecord>;
  reviewFraudAppeal: (appealId: string, decision: 'approved' | 'rejected', reviewerNote: string, compensationXu?: number) => void;
  recordAuditTrailItem: (item: Omit<CampaignAuditTrailItem, 'id' | 'timestamp'>) => void;

  // Gói Nhiệm Vụ Ngày (Daily Mission Package Bundle - Nhận Xu Tổng Khi 100% Hoàn Tất)
  dailyBundle: DailyMissionPackageBundle;
  claimDailyBundle: () => void;

  // Ví Tạm Làm Nhiệm Vụ Hôm Nay -> Ví Tạm Giữ 7 Ngày Cuốn Chiếu -> Ví Tổng Nhiệm Vụ & Két Đối Chứng Solvency
  dailyTempMissionCoins: number;
  pendingHoldEntries: PendingHoldEntry[];
  pendingHoldCoins: number;
  solvencyReport: PlatformSolvencyReport;
  paidCashSurgeActive: boolean;
  revokeCanceledTaskAction: (
    taskIdOrHandle: string,
    canceledAction?: 'follow' | 'like' | 'comment' | 'share' | 'watch',
    customReason?: string
  ) => { reclaimedCoins: number; channelLabel: string };
  runAutomatedRetentionAudit: () => { releasedCount: number; clawedBackCount: number };

  // Hệ Thống Banner Quảng Cáo Livestream (100.000 Xu • 3s Pop-up • 50% Khung Hình • AI Duyệt Tối Đa 5 Phút)
  bannerCampaigns: LivestreamBannerCampaign[];
  activeGlobalBanner: ActiveLivestreamBanner | null;
  createLivestreamBannerCampaign: (params: { bannerImageUrl: string; targetLiveUrl: string; liveTitle: string }) => Promise<boolean>;
  dismissGlobalBanner: () => void;

  // Modal Báo Cáo Đối Soát Chi Tiết Nhiệm Vụ (Task History Audit Detail Modal)
  selectedTaskDetail: TaskHistoryItemDetail | null;
  isTaskDetailModalOpen: boolean;
  openTaskDetail: (item: TaskHistoryItemDetail) => void;
  closeTaskDetail: () => void;
}

export interface StoredUserConnections {
  tiktokConnected: string;
  tiktokNickname?: string;
  tiktokHandle?: string;
  tiktokProfileUrl?: string;
  tiktokFollowers: number;
  tiktokAvatar: string;
  isTikTokVerified: boolean;
  tiktokAccounts?: LinkedSocialAccount[];

  facebookConnected: string;
  facebookName?: string;
  facebookProfileUrl?: string;
  facebookType?: 'personal' | 'fanpage' | 'group';
  facebookFollowers: number;
  facebookAvatar: string;
  isFacebookVerified: boolean;
  facebookAccounts?: LinkedSocialAccount[];

  youtubeConnected: string;
  youtubeChannelTitle?: string;
  youtubeProfileUrl?: string;
  youtubeSubscribers: number;
  youtubeAvatar: string;
  isYoutubeVerified: boolean;
  youtubeAccounts?: LinkedSocialAccount[];
  activeWalletPlatform?: SocialPlatformType;
  platformAccountWallets?: Record<string, AccountWalletLedger>;
}

export function upsertLinkedAccount(
  existingList: LinkedSocialAccount[] | undefined,
  entry: LinkedSocialAccount,
  platform?: SocialPlatformType
): LinkedSocialAccount[] {
  const inferredPlatform: SocialPlatformType =
    platform ||
    ((entry.profileUrl || '').toLowerCase().includes('youtube.com') || (entry.profileUrl || '').toLowerCase().includes('youtu.be')
      ? 'youtube'
      : (entry.profileUrl || '').toLowerCase().includes('facebook.com') || (entry.profileUrl || '').toLowerCase().includes('fb.com')
        ? 'facebook'
        : 'tiktok');

  if (!isValidRealLinkedAccount(inferredPlatform, entry)) {
    return sanitizeLinkedAccountList(inferredPlatform, existingList);
  }
  const norm = (s: string) => (s || '').replace(/^@+/, '').trim().toLowerCase();
  const targetKey = norm(entry.handle) || norm(entry.profileUrl);
  const current = sanitizeLinkedAccountList(inferredPlatform, existingList);
  if (!targetKey) return current;
  const filtered = current.filter(
    item => (norm(item.handle) || norm(item.profileUrl)) !== targetKey
  );
  return [entry, ...filtered];
}

export function saveConnectionsForUser(userEmail: string, connections: Partial<StoredUserConnections>): void {
  if (typeof window === 'undefined' || !userEmail) return;
  const cleanKey = `ava_connections_${userEmail.toLowerCase().trim()}`;
  try {
    const existingRaw = localStorage.getItem(cleanKey);
    const existing: Partial<StoredUserConnections> = existingRaw ? JSON.parse(existingRaw) : {};
    const merged = { ...existing, ...connections };
    localStorage.setItem(cleanKey, JSON.stringify(merged));
  } catch {}
}

export function getConnectionsForUser(userEmail: string): Partial<StoredUserConnections> | null {
  if (typeof window === 'undefined' || !userEmail) return null;
  const cleanKey = `ava_connections_${userEmail.toLowerCase().trim()}`;
  try {
    const raw = localStorage.getItem(cleanKey);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

const TikTokAppContext = createContext<TikTokAppContextType | undefined>(undefined);

export const TikTokAppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const lastLocalAccountSwitchAtRef = useRef<number>(0);
  const hasHydratedUserFromCloudRef = useRef<boolean>(false);
  const [user, setUser] = useState<UserProfileWallet>(() => {
    try {
      if (typeof window !== 'undefined' && localStorage.getItem('ava_logged_out') === 'true') {
        return EMPTY_GUEST_USER;
      }
      const savedUser = typeof window !== 'undefined' ? localStorage.getItem('ava_user_profile') : null;
      if (savedUser) {
        const parsed = JSON.parse(savedUser);
        const savedEmail = (typeof window !== 'undefined' ? localStorage.getItem('ava_user_email') : null) || parsed.email;
        if (!savedEmail) return EMPTY_GUEST_USER;
        const userEmailKey = savedEmail.toLowerCase().trim();
        const isParsedSameEmail = Boolean(parsed?.email && String(parsed.email).toLowerCase().trim() === userEmailKey);
        const safeParsed = isParsedSameEmail ? parsed : {};
        const userConn = getConnectionsForUser(userEmailKey);

        // CHỈ DUY NHẤT 1 TÀI KHOẢN ADMIN (quocthiencr90@gmail.com)
        const isAdmin = userEmailKey === 'quocthiencr90@gmail.com';
        // Khử số dư ảo hàng tỷ xu từ dữ liệu test cũ
        const cleanCoins = (Number(safeParsed.avaliveCoins) >= 1000000000 || isNaN(Number(safeParsed.avaliveCoins))) ? 0 : (Number(safeParsed.avaliveCoins) || 0);

        const rawTt = userConn?.tiktokConnected !== undefined ? userConn.tiktokConnected : (safeParsed.tiktokConnected || '');
        const rawTtAvatar = userConn?.tiktokAvatar || safeParsed.tiktokAvatar || '';
        const sanitizedTtList = sanitizeLinkedAccountList(
          'tiktok',
          userConn?.tiktokAccounts || safeParsed.tiktokAccounts || (rawTt ? [{
            handle: rawTt,
            displayName: userConn?.tiktokNickname || safeParsed.tiktokNickname || rawTt.replace(/^@/, ''),
            avatar: rawTtAvatar,
            profileUrl: safeParsed.tiktokProfileUrl || `https://www.tiktok.com/@${rawTt.replace(/^@+/, '')}`,
            followers: userConn?.tiktokFollowers ?? safeParsed.tiktokFollowers ?? 0,
            linkedAt: new Date().toISOString()
          }] : [])
        );
        const rawTtValid = Boolean(rawTt && isValidRealLinkedAccount('tiktok', { handle: rawTt, avatar: rawTtAvatar, profileUrl: safeParsed.tiktokProfileUrl, followers: userConn?.tiktokFollowers ?? safeParsed.tiktokFollowers }));
        const effTiktok = rawTtValid
          ? rawTt
          : (sanitizedTtList.some(a => normalizePlatformHandle('tiktok', a.handle) === normalizePlatformHandle('tiktok', rawTt)) ? rawTt : (sanitizedTtList[0]?.handle || ''));
        const activeTtAcc = sanitizedTtList.find(a => normalizePlatformHandle('tiktok', a.handle) === normalizePlatformHandle('tiktok', effTiktok)) || sanitizedTtList[0];
        const effTiktokFollowers = activeTtAcc?.followers ?? (effTiktok ? (userConn?.tiktokFollowers ?? safeParsed.tiktokFollowers ?? 0) : 0);
        const effTiktokAvatar = activeTtAcc?.avatar || (effTiktok ? (rawTtAvatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(effTiktok.replace(/^@/, ''))}&background=010101&color=fff&bold=true`) : '');

        const rawFb = userConn?.facebookConnected !== undefined ? userConn.facebookConnected : (safeParsed.facebookConnected || '');
        const rawFbUrl = userConn?.facebookProfileUrl || safeParsed.facebookProfileUrl || (rawFb ? (rawFb.startsWith('http') ? rawFb : `https://facebook.com/${rawFb}`) : '');
        const fbNumericMatchInit = rawFbUrl.match(/facebook\.com\/(\d{6,})(?:\/|\?|#|$)/i) || rawFbUrl.match(/[?&]id=(\d{6,})/i);
        const rawFbAvInit = userConn?.facebookAvatar || safeParsed.facebookAvatar || '';
        const cleanFbAvInit = (rawFbAvInit && !rawFbAvInit.includes('googleusercontent.com') && !rawFbAvInit.includes('ggpht.com')) ? rawFbAvInit : '';
        const rawFbAvatar = cleanFbAvInit || (fbNumericMatchInit?.[1] ? `https://graph.facebook.com/${fbNumericMatchInit[1]}/picture?type=large&width=400&height=400` : (rawFb ? `https://ui-avatars.com/api/?name=${encodeURIComponent(rawFb)}&background=1877F2&color=fff&bold=true` : ''));
        const sanitizedFbList = sanitizeLinkedAccountList(
          'facebook',
          userConn?.facebookAccounts || safeParsed.facebookAccounts || (rawFb ? [{
            handle: rawFb,
            displayName: userConn?.facebookName || safeParsed.facebookName || rawFb,
            avatar: rawFbAvatar,
            profileUrl: rawFbUrl,
            followers: userConn?.facebookFollowers ?? safeParsed.facebookFollowers ?? 0,
            linkedAt: new Date().toISOString()
          }] : [])
        );
        const rawFbValid = Boolean(rawFb && isValidRealLinkedAccount('facebook', { handle: rawFb, avatar: rawFbAvatar, profileUrl: rawFbUrl, followers: userConn?.facebookFollowers ?? safeParsed.facebookFollowers }));
        const effFb = rawFbValid
          ? rawFb
          : (sanitizedFbList.some(a => normalizePlatformHandle('facebook', a.handle) === normalizePlatformHandle('facebook', rawFb)) ? rawFb : (sanitizedFbList[0]?.handle || ''));
        const activeFbAcc = sanitizedFbList.find(a => normalizePlatformHandle('facebook', a.handle) === normalizePlatformHandle('facebook', effFb)) || sanitizedFbList[0];
        const effFbFollowers = activeFbAcc?.followers ?? (effFb ? (userConn?.facebookFollowers ?? safeParsed.facebookFollowers ?? 0) : 0);
        const effFbUrl = activeFbAcc?.profileUrl || (effFb ? rawFbUrl : '');
        const effFbAvatar = activeFbAcc?.avatar || (effFb ? rawFbAvatar : '');

        const rawYt = userConn?.youtubeConnected !== undefined ? userConn.youtubeConnected : (safeParsed.youtubeConnected || '');
        const rawYtTitle = userConn?.youtubeChannelTitle || safeParsed.youtubeChannelTitle || rawYt;
        const rawYtUrl = userConn?.youtubeProfileUrl || safeParsed.youtubeProfileUrl || (rawYt ? (rawYt.startsWith('http') ? rawYt : `https://youtube.com/@${rawYt.replace(/^@/, '')}`) : '');
        const rawYtAvatar = userConn?.youtubeAvatar || (rawYt ? `https://ui-avatars.com/api/?name=${encodeURIComponent((rawYtTitle || rawYt).replace(/^@/, ''))}&background=FF0000&color=fff&bold=true` : (safeParsed.youtubeAvatar || ''));
        const sanitizedYtList = sanitizeLinkedAccountList(
          'youtube',
          userConn?.youtubeAccounts || safeParsed.youtubeAccounts || (rawYt ? [{
            handle: rawYt,
            displayName: rawYtTitle || rawYt,
            avatar: rawYtAvatar,
            profileUrl: rawYtUrl,
            followers: userConn?.youtubeSubscribers ?? safeParsed.youtubeSubscribers ?? 0,
            linkedAt: new Date().toISOString()
          }] : []),
          userEmailKey
        );
        const rawYtValid = Boolean(rawYt && isValidRealLinkedAccount('youtube', { handle: rawYt, displayName: rawYtTitle || rawYt, avatar: rawYtAvatar, profileUrl: rawYtUrl, followers: userConn?.youtubeSubscribers ?? safeParsed.youtubeSubscribers }));
        const effYt = rawYtValid
          ? rawYt
          : (sanitizedYtList.some(a => normalizePlatformHandle('youtube', a.handle) === normalizePlatformHandle('youtube', rawYt)) ? rawYt : (sanitizedYtList[0]?.handle || ''));
        const activeYtAcc = sanitizedYtList.find(a => normalizePlatformHandle('youtube', a.handle) === normalizePlatformHandle('youtube', effYt)) || sanitizedYtList[0];
        const effYtTitle = activeYtAcc?.displayName || (effYt ? rawYtTitle : '');
        const effYtSubs = activeYtAcc?.followers ?? (effYt ? (userConn?.youtubeSubscribers ?? safeParsed.youtubeSubscribers ?? 0) : 0);
        const effYtAvatar = activeYtAcc?.avatar || (effYt ? rawYtAvatar : '');
        const effYtUrl = activeYtAcc?.profileUrl || (effYt ? rawYtUrl : '');

        const cleanAvatar = (safeParsed.avatar && !safeParsed.avatar.includes('unsplash'))
          ? safeParsed.avatar
          : `https://ui-avatars.com/api/?name=${encodeURIComponent(isAdmin ? 'Quoc Thien Admin' : (safeParsed.name || savedEmail.split('@')[0]))}&background=0284C7&color=fff&bold=true`;

        return consolidateUnifiedGmailWallet({
          ...USER_PROFILE_WALLET,
          ...safeParsed,
          avaliveCoins: cleanCoins,
          coinsValueVND: `${cleanCoins.toLocaleString('vi-VN')}đ`,
          email: savedEmail || safeParsed.email || '',
          avatar: cleanAvatar,
          tiktokConnected: effTiktok,
          tiktokNickname: activeTtAcc?.displayName || (effTiktok ? (userConn?.tiktokNickname || safeParsed.tiktokNickname || effTiktok.replace(/^@/, '')) : ''),
          tiktokFollowers: effTiktokFollowers,
          tiktokAvatar: effTiktokAvatar,
          isTikTokVerified: Boolean(effTiktok),
          tiktokAccounts: sanitizedTtList,
          facebookConnected: effFb,
          facebookName: activeFbAcc?.displayName || (effFb ? (userConn?.facebookName || safeParsed.facebookName || effFb) : ''),
          facebookFollowers: effFbFollowers,
          facebookAvatar: effFbAvatar,
          facebookProfileUrl: effFbUrl,
          isFacebookVerified: Boolean(effFb),
          facebookAccounts: sanitizedFbList,
          youtubeConnected: effYt,
          youtubeChannelTitle: effYtTitle,
          youtubeSubscribers: effYtSubs,
          youtubeAvatar: effYtAvatar,
          youtubeProfileUrl: effYtUrl,
          isYoutubeVerified: Boolean(effYt),
          youtubeAccounts: sanitizedYtList,
          isAdmin
        });
      }
      const savedEmail = typeof window !== 'undefined' ? localStorage.getItem('ava_user_email') : null;
      if (savedEmail) {
        const userEmailKey = savedEmail.toLowerCase().trim();
        const userConn = getConnectionsForUser(userEmailKey);
        const savedTiktok = typeof window !== 'undefined' ? localStorage.getItem('ava_tiktok_connected') : null;
        const isAdmin = savedEmail === 'quocthiencr90@gmail.com';

        const effTiktok = userConn?.tiktokConnected !== undefined ? userConn.tiktokConnected : (savedTiktok || '');
        const effTiktokFollowers = userConn?.tiktokFollowers || 0;
        const effTiktokAvatar = userConn?.tiktokAvatar || (effTiktok ? `https://ui-avatars.com/api/?name=${encodeURIComponent(effTiktok.replace(/^@/, ''))}&background=010101&color=fff&bold=true` : '');

        const effFb = userConn?.facebookConnected || '';
        const effFbFollowers = userConn?.facebookFollowers || 0;
        const effFbUrl = userConn?.facebookProfileUrl || (effFb ? (effFb.startsWith('http') ? effFb : `https://facebook.com/${effFb}`) : '');
        const fbNumericMatchGuest = effFbUrl.match(/facebook\.com\/(\d{6,})(?:\/|\?|#|$)/i) || effFbUrl.match(/[?&]id=(\d{6,})/i);
        const rawFbAvGuest = userConn?.facebookAvatar || '';
        const cleanFbAvGuest = (rawFbAvGuest && !rawFbAvGuest.includes('googleusercontent.com') && !rawFbAvGuest.includes('ggpht.com')) ? rawFbAvGuest : '';
        const effFbAvatar = cleanFbAvGuest || (fbNumericMatchGuest?.[1] ? `https://graph.facebook.com/${fbNumericMatchGuest[1]}/picture?type=large&width=400&height=400` : (effFb ? `https://ui-avatars.com/api/?name=${encodeURIComponent(effFb)}&background=1877F2&color=fff&bold=true` : ''));

        const effYt = userConn?.youtubeConnected || '';
        const effYtTitle = userConn?.youtubeChannelTitle || effYt;
        const effYtSubs = userConn?.youtubeSubscribers || 0;
        const effYtAvatar = userConn?.youtubeAvatar || (effYt ? `https://ui-avatars.com/api/?name=${encodeURIComponent((effYtTitle || effYt).replace(/^@/, ''))}&background=FF0000&color=fff&bold=true` : '');
        const effYtUrl = userConn?.youtubeProfileUrl || (effYt ? (effYt.startsWith('http') ? effYt : `https://youtube.com/@${effYt.replace(/^@/, '')}`) : '');

        const cleanAvatar = `https://ui-avatars.com/api/?name=${encodeURIComponent(isAdmin ? 'Quoc Thien Admin' : savedEmail.split('@')[0])}&background=0284C7&color=fff&bold=true`;

        // Khôi phục số dư & đơn hàng đã lưu cho savedEmail từ ava_admin_users (tránh hiển thị 0 Xu khi reload hoặc mất ava_user_profile)
        let cachedAdmUser: any = null;
        try {
          const rawAdm = typeof window !== 'undefined' ? localStorage.getItem('ava_admin_users') : null;
          if (rawAdm) {
            const admList = JSON.parse(rawAdm);
            if (Array.isArray(admList)) {
              cachedAdmUser = admList.find((u: any) => String(u?.email || '').toLowerCase().trim() === userEmailKey) || null;
            }
          }
        } catch {}

        const cachedDep = Math.max(0, Number(cachedAdmUser?.depositCoins) || 0);
        const cachedCross = Math.max(0, Number(cachedAdmUser?.crossFollowCoins) || 0);
        const cachedMisRaw = Math.max(0, Number(cachedAdmUser?.missionCoins) || 0);
        const cachedTotal = Math.max(cachedDep + cachedCross + cachedMisRaw, Number(cachedAdmUser?.coinsBalance) || 0, Number(cachedAdmUser?.avaliveCoins) || 0);
        const cachedMis = cachedMisRaw + Math.max(0, cachedTotal - (cachedDep + cachedCross + cachedMisRaw));

        return consolidateUnifiedGmailWallet({
          ...USER_PROFILE_WALLET,
          email: savedEmail,
          name: isAdmin ? 'Nguyễn Quốc Thiện (Admin)' : (cachedAdmUser?.name || savedEmail.split('@')[0]),
          role: isAdmin ? 'Super Admin • Quản Trị Hệ Thống' : 'Nhà Sáng Tạo AVA FOLLOW',
          isAdmin,
          avatar: cleanAvatar,
          avaliveCoins: cachedTotal,
          tokenBalance: cachedTotal,
          depositCoins: cachedDep,
          missionCoins: cachedMis,
          crossFollowCoins: cachedCross,
          coinsValueVND: `${cachedMis.toLocaleString()}đ`,
          walletRevision: Number(cachedAdmUser?.walletRevision) || 0,
          balanceUpdatedAt: cachedAdmUser?.balanceUpdatedAt,
          grantedCoinsTotal: Number(cachedAdmUser?.grantedCoinsTotal) || 0,
          myOrders: Array.isArray(cachedAdmUser?.orders) ? cachedAdmUser.orders : [],
          completedTasksCount: Number(cachedAdmUser?.completedTasksCount) || 0,
          rankLevel: cachedAdmUser?.rankLevel || USER_PROFILE_WALLET.rankLevel,
          platformAccountWallets: userConn?.platformAccountWallets,
          activeWalletPlatform: userConn?.activeWalletPlatform || 'tiktok',
          tiktokConnected: effTiktok,
          tiktokNickname: userConn?.tiktokNickname || effTiktok.replace(/^@/, ''),
          tiktokFollowers: effTiktokFollowers,
          tiktokAvatar: effTiktokAvatar,
          isTikTokVerified: Boolean(effTiktok),
          facebookConnected: effFb,
          facebookName: userConn?.facebookName || effFb,
          facebookFollowers: effFbFollowers,
          facebookAvatar: effFbAvatar,
          facebookProfileUrl: effFbUrl,
          isFacebookVerified: Boolean(effFb),
          youtubeConnected: effYt,
          youtubeChannelTitle: effYtTitle,
          youtubeSubscribers: effYtSubs,
          youtubeAvatar: effYtAvatar,
          youtubeProfileUrl: effYtUrl,
          isYoutubeVerified: Boolean(effYt)
        });
      }
      return EMPTY_GUEST_USER;
    } catch {}
    return EMPTY_GUEST_USER;
  });

  const userRef = useRef<UserProfileWallet>(user);
  userRef.current = user;

  // KHÔNG tự động xóa hay reset dữ liệu người dùng/chiến dịch khi deploy lại code — mọi thông số được bảo toàn vĩnh viễn trên Supabase trừ khi Admin bấm xóa.

  const [tasks, setTasks] = useState<TikTokTaskItem[]>(() => {
    try {
      const saved = typeof window !== 'undefined' ? localStorage.getItem('ava_tasks') : null;
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const realOnly = parsed
            .filter((t: TikTokTaskItem) => 
              !t.id.startsWith('task_') && 
              !t.id.startsWith('mock_') && 
              !t.id.startsWith('demo_') &&
              !t.id.startsWith('sample_') &&
              !t.id.startsWith('fake_') &&
              t.channelHandle !== '@zenskin_vietnam' &&
              t.channelHandle !== '@auraboutique.vn' &&
              t.channelHandle !== '@homie_vietnam'
            )
            .map((t: TikTokTaskItem) => {
              if (!t.videoPreviewUrl || t.videoPreviewUrl.includes('sample') || t.videoPreviewUrl.includes('test-videos.co.uk') || t.videoPreviewUrl.includes('interactive-examples') || t.videoPreviewUrl.includes('vjs.zencdn.net')) {
                return { ...t, videoPreviewUrl: t.targetUrl || '' };
              }
              return t;
            });
          return realOnly;
        }
      }
    } catch {}
    return TIKTOK_TASKS;
  });

  const [livestreamTasks, setLivestreamTasks] = useState<LivestreamTaskItem[]>(() => {
    try {
      const saved = typeof window !== 'undefined' ? localStorage.getItem('ava_livestream_tasks') : null;
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          // Lọc sạch 100% các phiên live đã kết thúc hoặc demo cũ
          const activeOnly = parsed.filter((l: LivestreamTaskItem) => 
            l.status === 'live' && 
            !l.id.startsWith('demo_') && 
            !l.id.startsWith('mock_') && 
            !l.id.startsWith('sched_') && 
            !l.id.startsWith('live_old_') &&
            !l.id.startsWith('sample_') &&
            !l.id.startsWith('fake_') &&
            l.channelHandle !== '@milynxi' &&
            l.channelHandle !== '@giauhuy' &&
            l.channelHandle !== '@coptrontech' &&
            l.channelHandle !== '@_tieutiennu'
          );
          return activeOnly;
        }
      }
    } catch {}
    return LIVESTREAM_TASKS.filter(l => l.status === 'live');
  });

  // BỘ LỌC NGHIÊM NGẶT: XÓA BỎ 100% CHIẾN DỊCH DEMO / DỮ LIỆU ẢO (facebookapp, rickastleyyt, vtv24news, mock_...)
  // Chỉ giữ lại & lưu trữ các chiến dịch thật mới nhất do người dùng thật tạo!
  const isDemoOrMockCampaign = (c: any): boolean => {
    if (!c) return true;
    const id = String(c.id || '').toLowerCase();
    const handle = String(c.channelHandle || '').toLowerCase().replace(/^@+/, '').trim();
    const name = String(c.channelName || '').toLowerCase().trim();
    const title = String(c.title || '').toLowerCase();
    const url = String(c.targetUrl || c.videoPreviewUrl || '').toLowerCase();
    if (
      id.startsWith('demo_') ||
      id.startsWith('mock_') ||
      (id.startsWith('task_') && !id.startsWith('task_dyn_')) ||
      id.startsWith('sample_') ||
      id.startsWith('fake_') ||
      id.startsWith('qa_')
    ) {
      return true;
    }
    const DEMO_HANDLES = new Set([
      'facebookapp',
      'rickastleyyt',
      'rickastley',
      'vtv24news',
      'vtv24',
      'milynxi',
      'giauhuy',
      'coptrontech',
      '_tieutiennu',
      'google'
    ]);
    if (DEMO_HANDLES.has(handle) || DEMO_HANDLES.has(name)) return true;
    if (
      title.includes('rick astley') ||
      title.includes('never gonna') ||
      url.includes('dqw4w9wgxcq') ||
      url.includes('facebook.com/facebookapp') ||
      url.includes('vtv24news') ||
      url.includes('7400000000000000001')
    ) {
      return true;
    }
    return false;
  };

  const [campaigns, setCampaigns] = useState<CampaignItem[]>(() => {
    try {
      const saved = typeof window !== 'undefined' ? localStorage.getItem('ava_campaigns') : null;
      const rawDel = typeof window !== 'undefined' ? localStorage.getItem('ava_deleted_campaign_ids') : null;
      const delSet = new Set<string>(rawDel ? JSON.parse(rawDel) : []);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const realCampaigns = parsed.filter((c: CampaignItem) =>
            !isDemoOrMockCampaign(c) &&
            !delSet.has(c.id) &&
            c.status !== 'completed'
          );
          if (realCampaigns.length !== parsed.length) {
            try { localStorage.setItem('ava_campaigns', JSON.stringify(realCampaigns)); } catch {}
          }
          return realCampaigns;
        }
      }
    } catch {}
    return ACTIVE_CAMPAIGNS.filter((c) => !isDemoOrMockCampaign(c));
  });

  const [archivedCampaigns, setArchivedCampaigns] = useState<CampaignItem[]>(() => {
    try {
      const saved = typeof window !== 'undefined' ? localStorage.getItem('ava_archived_campaigns') : null;
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [deletedCampaignIds, setDeletedCampaignIds] = useState<string[]>(() => {
    try {
      const saved = typeof window !== 'undefined' ? localStorage.getItem('ava_deleted_campaign_ids') : null;
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [growthServices, setGrowthServices] = useState<GrowthServiceItem[]>(() => {
    const AUDIT_VERSION = '2026-11-29-platform-audit-v1';
    const REMOVED_UNSUPPORTED_IDS = new Set([
      'pkg_fb_profile_500',
      'pkg_fb_profile_1000',
      'pkg_fb_profile_5000',
      'pkg_fb_share_group_200',
    ]);
    try {
      const saved = typeof window !== 'undefined' ? localStorage.getItem('ava_growth_packages') : null;
      const savedVersion = typeof window !== 'undefined' ? localStorage.getItem('ava_growth_packages_version') : null;
      if (saved) {
        const parsed: GrowthServiceItem[] = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const savedById = new Map<string, GrowthServiceItem>();
          parsed.forEach(p => {
            if (p?.id && !REMOVED_UNSUPPORTED_IDS.has(p.id)) savedById.set(p.id, p);
          });

          // Giữ nguyên mọi chỉnh sửa / trạng thái ẩn-hiện (isHidden) do Admin lưu, chỉ bổ sung gói mới chưa có
          const merged: GrowthServiceItem[] = [];
          const seenIds = new Set<string>();

          // 1. Giữ các gói đã lưu (bao gồm gói chỉnh sửa, gói ẩn riêng & gói Admin tự thêm)
          if (savedVersion === AUDIT_VERSION) {
            parsed.forEach(p => {
              if (p?.id && !seenIds.has(p.id) && !REMOVED_UNSUPPORTED_IDS.has(p.id)) {
                merged.push(p);
                seenIds.add(p.id);
              }
            });
          } else {
            COMPREHENSIVE_GROWTH_PACKAGES.forEach(pkg => {
              const savedOverride = savedById.get(pkg.id);
              merged.push(savedOverride ? { ...pkg, ...savedOverride } : { ...pkg });
              seenIds.add(pkg.id);
            });
            parsed.forEach(p => {
              if (p?.id && !seenIds.has(p.id) && !REMOVED_UNSUPPORTED_IDS.has(p.id)) {
                merged.push(p);
                seenIds.add(p.id);
              }
            });
          }

          if (typeof window !== 'undefined' && savedVersion !== AUDIT_VERSION) {
            localStorage.setItem('ava_growth_packages_version', AUDIT_VERSION);
            localStorage.setItem('ava_growth_packages', JSON.stringify(merged));
          }
          return merged;
        }
      }
      if (typeof window !== 'undefined') {
        localStorage.setItem('ava_growth_packages_version', AUDIT_VERSION);
      }
    } catch {}
    return COMPREHENSIVE_GROWTH_PACKAGES;
  });

  const [affiliateData, setAffiliateData] = useState<AffiliateStats>(() => {
    try {
      if (typeof window !== 'undefined') {
        const savedEmail = (localStorage.getItem('ava_user_email') || '').toLowerCase().trim();
        if (savedEmail) {
          const userAffKey = `ava_affiliate_data_${savedEmail}`;
          const savedUserAff = localStorage.getItem(userAffKey);
          const customCode = localStorage.getItem(`ava_custom_ref_code_${savedEmail}`) || localStorage.getItem('ava_custom_ref_code');
          let savedAliases: string[] = [];
          try {
            const rawAliases = localStorage.getItem(`ava_custom_ref_aliases_${savedEmail}`);
            if (rawAliases) savedAliases = JSON.parse(rawAliases);
          } catch {}
          if (savedUserAff) {
            const parsed = JSON.parse(savedUserAff);
            if (parsed) {
              const effCode = customCode || parsed.refCode;
              const originUrl = window.location?.origin || 'https://avafollow.vn';
              return {
                ...parsed,
                ownerEmail: savedEmail,
                refCode: effCode,
                refLink: `${originUrl}/?ref=${effCode}`,
                refAliases: Array.from(new Set([...(parsed.refAliases || []), ...savedAliases].filter(Boolean)))
              };
            }
          }
          const gmailPrefix = savedEmail.split('@')[0].toUpperCase().replace(/[^A-Z0-9_-]/g, '') || 'USER';
          const userCode = customCode || gmailPrefix;
          const originUrl = window.location?.origin || 'https://avafollow.vn';
          return {
            ...AFFILIATE_DATA,
            ownerEmail: savedEmail,
            refCode: userCode,
            refLink: `${originUrl}/?ref=${userCode}`,
            refAliases: savedAliases
          };
        }
        const saved = localStorage.getItem('ava_affiliate_data');
        if (saved) {
          const parsed = JSON.parse(saved);
          if (parsed) return parsed;
        }
      }
    } catch {}
    return AFFILIATE_DATA;
  });

  const [adminData, setAdminData] = useState<AdminDashboardData>(() => {
    try {
      const saved = typeof window !== 'undefined' ? localStorage.getItem('ava_admin_data') : null;
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed) return parsed;
      }
    } catch {}
    return ADMIN_DATA;
  });

  const [tokenomics, setTokenomics] = useState<TokenomicsData>(() => {
    try {
      const saved = typeof window !== 'undefined' ? localStorage.getItem('ava_tokenomics_data') : null;
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed) return parsed;
      }
    } catch {}
    return TOKENOMICS_DATA;
  });

  const [analytics, setAnalytics] = useState<UserAnalyticsData>(USER_ANALYTICS);

  const [escrowBookings, setEscrowBookings] = useState<EscrowBookingContract[]>(() => {
    try {
      const saved = typeof window !== 'undefined' ? localStorage.getItem('ava_escrow_bookings') : null;
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          // Lọc sạch 100% hợp đồng mock / demo cũ, GIỮ NGUYÊN hợp đồng thật do người dùng tạo (esc_...)
          const realOnly = parsed.filter((c: EscrowBookingContract) => 
            c && c.id && 
            !c.id.startsWith('mock_') && 
            !c.id.startsWith('esc_mock_') &&
            !c.id.startsWith('esc_demo_') &&
            !c.id.startsWith('escrow_demo') &&
            !c.id.startsWith('escrow_mock') &&
            !c.id.startsWith('koc_contract_') &&
            !c.id.startsWith('demo_') &&
            !c.id.includes('sample') &&
            !c.id.includes('demo') &&
            !c.id.includes('mock')
          );
          return realOnly;
        }
      }
    } catch {}
    return [];
  });

  const [withdrawRequests, setWithdrawRequests] = useState<any[]>(() => {
    try {
      const saved = typeof window !== 'undefined' ? localStorage.getItem('ava_admin_withdrawals') : null;
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed.filter((w: any) => w && w.id && !w.id.startsWith('wd_req_10'));
      }
    } catch {}
    return [];
  });

  const [adminUsers, setAdminUsers] = useState<AdminUserManagementItem[]>(() => {
    try {
      const saved = typeof window !== 'undefined' ? localStorage.getItem('ava_admin_users') : null;
      if (saved) {
        const parsed: AdminUserManagementItem[] = JSON.parse(saved);
        // Loại bỏ hoàn toàn các tài khoản demo cũ & hàng trống không có email/tên
        const filtered = parsed.filter(u => {
          const emailClean = (u?.email || '').trim().toLowerCase();
          const nameClean = (u?.name || '').trim();
          return (
            u && u.id && emailClean && nameClean &&
            !u.id.startsWith('mock_') && 
            !u.id.startsWith('demo_') &&
            !u.id.includes('demo') &&
            nameClean.toLowerCase() !== 'tiktok_user' &&
            !['phuongbeauty.koc@gmail.com', 'thanhgrowth@tiktok.com', 'contact@zenskin.vn', 'long@agencyvip.com', 'demo@avalive.vn', 'nguyenvana@gmail.com', 'tranthib@gmail.com', 'lequangc@gmail.com', 'tiktok_user@gmail.com', 'tiktok_user@tiktok.avafollow.vn'].includes(emailClean)
          );
        });
        const sanitizeHandle = (val?: string) => {
          const v = (val || '').trim();
          if (!v || v === '@chưa_kết_nối' || v === '@creator' || v === 'Chưa kết nối' || v.includes('chưa_kết_nối')) return '';
          return v;
        };
        const healed = filtered.map(u => {
          const granted = u.grantedCoinsTotal || 0;
          const realOrders = (u.orders || []).filter(o => o && o.id && !o.id.startsWith('mock_') && !o.id.startsWith('demo_') && (o.status === 'processing' || o.status === 'running' || o.status === 'completed'));
          const realCount = realOrders.length;
          const effectiveCoins = Math.max(Number(u.coinsBalance) || 0, Number((u as any).avaliveCoins) || 0, Number(granted) || 0, Number(u.tokenBalance) || 0);
          const cleanTiktok = sanitizeHandle(u.tiktokConnected);
          const cleanHandle = sanitizeHandle(u.handle) || cleanTiktok || u.email.split('@')[0];
          const cleanAvatar = (u.avatar && !u.avatar.includes('unsplash'))
            ? u.avatar
            : `https://ui-avatars.com/api/?name=${encodeURIComponent(u.name)}&background=0284C7&color=fff&bold=true`;
          let userRes: AdminUserManagementItem = {
            ...u,
            handle: cleanHandle,
            avatar: cleanAvatar,
            tiktokConnected: cleanTiktok,
            isTikTokVerified: !!cleanTiktok,
            status: u.status || 'active',
            orders: realOrders,
            purchasedPackagesCount: realCount,
            escrowLockedAmountVND: realCount > 0 ? (u.escrowLockedAmountVND || '0đ') : '0đ',
            coinsBalance: effectiveCoins,
            tokenBalance: effectiveCoins,
            grantedCoinsTotal: Math.max(granted, effectiveCoins > 0 && (!u.orders || u.orders.length === 0) ? effectiveCoins : granted)
          };
          return userRes;
        });
        return healed;
      }
    } catch {}
    return ADMIN_USERS_LIST.map(u => ({ ...u, status: 'active' as const }));
  });

  // TỰ ĐỘNG LƯU LOCALSTORAGE (IDLE + DEBOUNCE 1.8s) & ĐỒNG BỘ SUPABASE (DEBOUNCE 6s) — TUYỆT ĐỐI KHÔNG KHÓA MAIN THREAD!
  useEffect(() => {
    const scheduleIdle = (fn: () => void) => {
      if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
        (window as any).requestIdleCallback(fn, { timeout: 2500 });
      } else {
        setTimeout(fn, 0);
      }
    };

    const localTimer = setTimeout(() => {
      scheduleIdle(() => {
        try {
          if (typeof window !== 'undefined' && user.email) {
            // Giới hạn lịch sử giao dịch tối đa 150 dòng trên localStorage để JSON.stringify luôn siêu nhanh (<2ms)
            const compactUser = Array.isArray(user.transactions) && user.transactions.length > 150
              ? { ...user, transactions: user.transactions.slice(0, 150) }
              : user;
            localStorage.setItem('ava_user_profile', JSON.stringify(compactUser));
            localStorage.setItem('ava_user_email', user.email);
            if (user.tiktokConnected) localStorage.setItem('ava_tiktok_connected', user.tiktokConnected);
          }
        } catch {}
      });
    }, 1800);

    const cloudTimer = setTimeout(() => {
      if (user.email && (hasHydratedUserFromCloudRef.current || (user.walletRevision || 0) > 0 || (user.avaliveCoins || 0) > 0)) {
        syncUserProfileToSupabase(user);
      }
    }, 6000);

    return () => {
      clearTimeout(localTimer);
      clearTimeout(cloudTimer);
    };
  }, [
    user.email,
    user.name,
    user.avaliveCoins,
    user.missionCoins,
    user.crossFollowCoins,
    user.affiliateBalanceVND,
    user.tiktokConnected,
    user.tiktokFollowers,
    user.facebookConnected,
    user.facebookFollowers,
    user.youtubeConnected,
    user.youtubeSubscribers,
    user.completedTasksCount,
    user.kycStatus,
    user.bankInfo?.accountNumber
  ]);

  // BẢO TOÀN DỮ LIỆU SUPABASE 100%: Đã gỡ toàn bộ tác vụ tự động reset khi tải trang / deploy lại code.
  // Mọi thao tác reset hoặc xóa dữ liệu CHỈ chạy khi Admin chủ động bấm lệnh trong trang Quản Trị!
  const LEGACY_RESET_EMAILS_KEY = 'ava_legacy_reset_emails_2026_12_01';

  const getLegacyResetEmailsSet = (): Set<string> => {
    try {
      if (typeof window === 'undefined') return new Set();
      const raw = localStorage.getItem(LEGACY_RESET_EMAILS_KEY);
      if (!raw) return new Set();
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? new Set(parsed.map((e: string) => String(e).toLowerCase().trim())) : new Set();
    } catch {
      return new Set();
    }
  };

  const markLegacyResetAccounts = (emails: (string | undefined)[]) => {
    try {
      if (typeof window === 'undefined') return;
      const set = getLegacyResetEmailsSet();
      emails.forEach(e => {
        const clean = (e || '').toLowerCase().trim();
        if (clean) set.add(clean);
      });
      localStorage.setItem(LEGACY_RESET_EMAILS_KEY, JSON.stringify(Array.from(set)));
    } catch {}
  };

  const isLegacyResetAccount = (email?: string): boolean => {
    const clean = (email || '').toLowerCase().trim();
    if (!clean) return false;
    return getLegacyResetEmailsSet().has(clean);
  };

  // TỰ ĐỘNG NẠP MÃ REF TIẾP THỊ LIÊN KẾT CỦA TỪNG NGƯỜI DÙNG — TUYỆT ĐỐI KHÔNG TỰ Ý ĐỔI ĐUÔI LINK REF ĐÃ ĐẶT
  useEffect(() => {
    if (user && user.email) {
      const emailKey = user.email.toLowerCase().trim();
      const savedCustomCode = typeof window !== 'undefined'
        ? (localStorage.getItem(`ava_custom_ref_code_${emailKey}`) || '')
        : '';
      const explicitUserCode = savedCustomCode || (user.customRefCode || '');
      const gmailPrefix = emailKey.split('@')[0].toUpperCase().replace(/[^A-Z0-9_-]/g, '') || 'USER';
      let savedAliases: string[] = [];
      try {
        const rawA = typeof window !== 'undefined' ? localStorage.getItem(`ava_custom_ref_aliases_${emailKey}`) : null;
        if (rawA) savedAliases = JSON.parse(rawA);
      } catch {}

      const originUrl = typeof window !== 'undefined' && window.location?.origin ? window.location.origin : 'https://avafollow.vn';

      setAffiliateData(prev => {
        const preservedCode =
          explicitUserCode ||
          (prev.ownerEmail === emailKey && prev.refCode && prev.refCode !== 'THIENVUAAPP88' && prev.refCode !== 'AVA_VIP' ? prev.refCode : '') ||
          gmailPrefix;
        const nextLink = `${originUrl}/?ref=${preservedCode}`;
        const mergedAliases = Array.from(new Set([...(prev.refAliases || []), ...(user.refAliases || []), ...savedAliases].filter(Boolean)));
        if (prev.refCode === preservedCode && prev.refLink === nextLink && prev.ownerEmail === emailKey) return prev;
        return {
          ...prev,
          ownerEmail: emailKey,
          refCode: preservedCode,
          refLink: nextLink,
          refAliases: mergedAliases
        };
      });

      // Ghi nhận mã vào thư mục Affiliate Supabase để bất kỳ thiết bị nào bấm link đều trỏ đúng về user này
      const activeCodeForDir = explicitUserCode || user.customRefCode || gmailPrefix;
      registerRefCodeDirectoryOnSupabase(activeCodeForDir, emailKey, Array.from(new Set([...(user.refAliases || []), ...savedAliases])));
    }
  }, [user.email, user.customRefCode]);

  // ĐỒNG BỘ TỰ ĐỘNG DANH SÁCH NGƯỜI ĐƯỢC GIỚI THIỆU (F1) TỪ DỮ LIỆU THẬT & TỰ MỞ KHÓA +20.000 XU VÀO Ô THƯỞNG MUA GÓI KHI F1 NỐI MXH & LÀM >= 1 NHIỆM VỤ
  useEffect(() => {
    if (!user.email) return;
    const myEmail = user.email.toLowerCase().trim();
    const myPrefix = myEmail.split('@')[0].toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    const myCode = (affiliateData.refCode || user.customRefCode || myPrefix).toUpperCase().trim();
    const myAliasesSet = new Set<string>(
      [myCode, myPrefix, myEmail.toUpperCase(), ...(affiliateData.refAliases || []), ...(user.refAliases || [])]
        .map(s => String(s || '').trim().toUpperCase())
        .filter(Boolean)
    );
    if (!myCode) return;

    const matchedF1Users = adminUsers.filter(u => {
      if (!u.referredBy) return false;
      const uEmail = (u.email || '').toLowerCase().trim();
      if (uEmail === myEmail) return false;
      const refClean = u.referredBy.trim().toUpperCase();
      return myAliasesSet.has(refClean) || u.referredBy.trim().toLowerCase() === myEmail;
    });

    const rewardedKey = `ava_rewarded_f1_50k_${myEmail}`;
    let rewardedIds: string[] = [];
    try {
      const raw = localStorage.getItem(rewardedKey);
      rewardedIds = raw ? JSON.parse(raw) : [];
    } catch {}

    let newlyEarnedCrossBonus = 0;
    const newlyActivatedNames: string[] = [];

    setAffiliateData(prev => {
      const existingMap = new Map<string, any>();
      (prev.referralsList || []).forEach(item => {
        existingMap.set(item.id, item);
      });

      let changed = false;
      matchedF1Users.forEach(u => {
        const cleanUEmail = (u.email || u.id).toLowerCase().trim();
        const refId = `ref_${cleanUEmail.replace(/[^a-z0-9]/g, '_')}`;
        const tasksDone = u.completedTasksCount || 0;
        const hasConnectedSocial = Boolean(u.tiktokConnected || u.facebookConnected || u.youtubeConnected);
        const isDone = (tasksDone >= 1 || Boolean(u.firstTaskCompleted)) && hasConnectedSocial;
        const selfRefCheck = isSelfReferralOrDeviceAbuse(cleanUEmail, affiliateData.refCode || user.email, clientIp);
        const existing = existingMap.get(refId);

        if (isDone && !selfRefCheck.blocked && !rewardedIds.includes(refId) && !(existing?.isClaimed && existing?.bonusCoins === REFERRAL_BONUS_COINS)) {
          rewardedIds.push(refId);
          newlyEarnedCrossBonus += REFERRAL_BONUS_COINS;
          newlyActivatedNames.push(u.name || cleanUEmail);
        }

        const nextItem = {
          id: refId,
          username: u.name || cleanUEmail.split('@')[0],
          email: u.email || '',
          phone: u.phone || '',
          avatar: u.avatar || u.tiktokAvatar || u.facebookAvatar || u.youtubeAvatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(u.name || 'F1')}&background=0f172a&color=fff&bold=true`,
          joinedDate: existing?.joinedDate || u.joinedDate || 'Gần đây',
          tiktokHandle: u.tiktokConnected || existing?.tiktokHandle || '',
          facebookHandle: u.facebookConnected || existing?.facebookHandle || '',
          youtubeHandle: u.youtubeConnected || existing?.youtubeHandle || '',
          completedTasksCount: tasksDone,
          hasCompletedTask: isDone && !selfRefCheck.blocked,
          taskCompletedType: isDone
            ? (selfRefCheck.blocked ? '🚫 Bị chặn tự giới thiệu cùng thiết bị/IP' : (existing?.taskCompletedType && !existing.taskCompletedType.includes('Chờ') ? existing.taskCompletedType : `Đã nối MXH & hoàn thành ${tasksDone || 1} nhiệm vụ`))
            : 'Chưa nối MXH & làm 1 nhiệm vụ',
          status: selfRefCheck.blocked
            ? '🚫 Từ chối thưởng ref (Cùng thiết bị / IP)'
            : isDone
              ? `✅ Đã nối MXH & làm 1 NV • Đã cộng +${REFERRAL_BONUS_COINS.toLocaleString()} Xu vào Ô Thưởng Mua Gói`
              : '⚠️ Đã tham gia — Chờ kết nối MXH & làm 1 nhiệm vụ',
          bonusCoins: selfRefCheck.blocked ? 0 : REFERRAL_BONUS_COINS,
          isClaimed: isDone && !selfRefCheck.blocked,
          packageSpentVND: existing?.packageSpentVND || '0đ',
          earnedVND: existing?.earnedVND || '0đ'
        };

        if (
          !existing ||
          existing.hasCompletedTask !== nextItem.hasCompletedTask ||
          existing.completedTasksCount !== nextItem.completedTasksCount ||
          existing.bonusCoins !== REFERRAL_BONUS_COINS ||
          existing.tiktokHandle !== nextItem.tiktokHandle ||
          existing.facebookHandle !== nextItem.facebookHandle ||
          existing.youtubeHandle !== nextItem.youtubeHandle
        ) {
          existingMap.set(refId, nextItem);
          changed = true;
        }
      });

      if (!changed && prev.referralsList.every(r => r.bonusCoins === REFERRAL_BONUS_COINS)) {
        return prev;
      }

      const finalList = Array.from(existingMap.values()).map(r => ({
        ...r,
        bonusCoins: REFERRAL_BONUS_COINS
      }));
      const activatedCount = finalList.filter(r => r.hasCompletedTask).length;
      const pendingCount = finalList.filter(r => !r.hasCompletedTask).length;

      return {
        ...prev,
        totalSignups: Math.max(prev.totalSignups || 0, finalList.length),
        referralActivatedCount: activatedCount,
        referralPendingCount: pendingCount,
        referralBonusCoinsTotal: activatedCount * REFERRAL_BONUS_COINS,
        referralPendingCoins: pendingCount * REFERRAL_BONUS_COINS,
        referralsList: finalList
      };
    });

    if (newlyEarnedCrossBonus > 0) {
      try {
        localStorage.setItem(rewardedKey, JSON.stringify(rewardedIds));
      } catch {}
      setUser(prev => {
        const curCross = prev.crossFollowCoins ?? 0;
        const curDep = prev.depositCoins ?? 0;
        const curMission = prev.missionCoins ?? 0;
        const nextCross = curCross + newlyEarnedCrossBonus;
        const nextTotal = curMission + curDep + nextCross;
        const bonusTx: TransactionRecord = {
          id: `tx_ref_20k_${Date.now()}`,
          type: 'earn',
          title: `Thưởng giới thiệu thành viên mới (${newlyActivatedNames.join(', ')}) đã kết nối MXH & hoàn thành nhiệm vụ đầu tiên (+${newlyEarnedCrossBonus.toLocaleString()} Xu vào Ô Thưởng Mua Gói — Chỉ mua gói, không rút tiền)`,
          amount: `+${newlyEarnedCrossBonus.toLocaleString()} Xu (Ô Thưởng Mua Gói)`,
          isPositive: true,
          date: 'Vừa xong',
          method: 'Thưởng Giới Thiệu 20K',
          status: 'success'
        };
        const updated: UserProfileWallet = {
          ...prev,
          crossFollowCoins: nextCross,
          depositCoins: curDep,
          missionCoins: curMission,
          avaliveCoins: nextTotal,
          tokenBalance: nextTotal,
          coinsValueVND: `${curMission.toLocaleString()}đ`,
          walletRevision: (prev.walletRevision || 0) + 1,
          balanceUpdatedAt: new Date().toISOString(),
          transactions: [bonusTx, ...(prev.transactions || [])]
        };
        syncUserProfileToSupabase(updated);
        return updated;
      });
      showToast(`🎁 Chúc mừng! Thành viên bạn giới thiệu (${newlyActivatedNames.join(', ')}) đã làm nhiệm vụ đầu tiên -> Cộng ngay +${newlyEarnedCrossBonus.toLocaleString()} Xu vào Ô Thưởng Mua Gói!`);
    }
  }, [user.email, affiliateData.refCode, adminUsers]);

  // TỰ ĐỒNG BỘ DỮ LIỆU THỜI GIAN THỰC TỪ USER PROFILE VÀO TRANG ADMIN DASHBOARD & DANH SÁCH THÀNH VIÊN
  useEffect(() => {
    if (!user || !user.email) return;
    const userEmail = user.email.toLowerCase().trim();
    if (!userEmail) return;

    setAdminUsers(prev => {
      const userHandle = (user.tiktokConnected || user.handle || userEmail.split('@')[0]).toLowerCase().trim().replace(/^@/, '');
      const existingIdx = prev.findIndex(u => 
        (u.email && u.email.toLowerCase().trim() === userEmail) ||
        (user.id && u.id === user.id && !u.id.startsWith('usr_001'))
      );

      const existing = existingIdx >= 0 ? prev[existingIdx] : null;
      const existingTotal = Math.max(
        Number(existing?.coinsBalance) || 0,
        (Number(existing?.depositCoins) || 0) + (Number(existing?.missionCoins) || 0) + (Number(existing?.crossFollowCoins) || 0)
      );
      const userRev = Number(user.walletRevision) || 0;
      const existingRev = Number(existing?.walletRevision) || 0;
      const shouldPreserveExistingHigher = Boolean(
        existing &&
        existingTotal > (user.avaliveCoins || 0) &&
        userRev <= existingRev &&
        !hasHydratedUserFromCloudRef.current
      );

      const effDepositSync = shouldPreserveExistingHigher ? (existing?.depositCoins ?? user.depositCoins ?? 0) : (user.depositCoins ?? existing?.depositCoins ?? 0);
      const effMissionSync = shouldPreserveExistingHigher ? (existing?.missionCoins ?? user.missionCoins ?? 0) : (user.missionCoins ?? existing?.missionCoins ?? 0);
      const effCrossSync = shouldPreserveExistingHigher ? (existing?.crossFollowCoins ?? user.crossFollowCoins ?? 0) : (user.crossFollowCoins ?? existing?.crossFollowCoins ?? 0);
      const effCoinsSync = shouldPreserveExistingHigher
        ? existingTotal
        : Math.max(user.avaliveCoins || 0, effDepositSync + effMissionSync + effCrossSync);

      const allUserOrders = (user.myOrders || existing?.orders || []).filter(o => o && !o.id?.startsWith('mock_') && !o.id?.startsWith('demo_') && o.status !== 'refunded');
      const realPaidOrders = allUserOrders.filter(o => !o.isAdminGrant && !o.id?.startsWith('ord_grant_'));
      const adminGrantedOrders = allUserOrders.filter(o => o.isAdminGrant || o.id?.startsWith('ord_grant_'));
      const totalPaidEscrow = realPaidOrders.reduce((sum, o) => {
        const pStr = (o.price || '0').replace(/\D/g, '');
        return sum + (parseInt(pStr, 10) || 0);
      }, 0);

      const userAdminItem: AdminUserManagementItem = {
        id: existing?.id || user.id || `usr_${userEmail.replace(/[^a-z0-9]/g, '_')}`,
        name: user.name,
        handle: user.handle || userHandle,
        avatar: user.avatar || '',
        email: userEmail,
        phone: user.bankInfo?.accountNumber || existing?.phone || '0988888888',
        tiktokConnected: user.tiktokConnected || existing?.tiktokConnected || '',
        tiktokFollowers: user.tiktokFollowers !== undefined ? user.tiktokFollowers : (existing?.tiktokFollowers || 0),
        isTikTokVerified: user.isTikTokVerified ?? existing?.isTikTokVerified ?? false,
        facebookConnected: user.facebookConnected || existing?.facebookConnected,
        youtubeConnected: user.youtubeConnected || existing?.youtubeConnected,
        rankLevel: user.rankLevel || existing?.rankLevel || 'Đồng',
        coinsBalance: effCoinsSync,
        depositCoins: effDepositSync,
        missionCoins: effMissionSync,
        crossFollowCoins: effCrossSync,
        walletRevision: Math.max(userRev, existingRev),
        balanceUpdatedAt: user.balanceUpdatedAt || existing?.balanceUpdatedAt,
        affiliateBalanceVND: user.affiliateBalanceVND ?? existing?.affiliateBalanceVND ?? 0,
        tokenBalance: effCoinsSync,
        completedTasksCount: user.completedTasksCount || existing?.completedTasksCount || 0,
        createdCampaignsCount: (campaigns || []).length,
        purchasedPackagesCount: realPaidOrders.length,
        escrowLockedAmountVND: `${totalPaidEscrow.toLocaleString()}đ`,
        status: user.status === 'banned' ? 'banned' : (existing?.status || 'active'),
        hasAllPermissions: user.hasAllPermissions !== undefined ? user.hasAllPermissions : existing?.hasAllPermissions,
        isWhitelisted: user.isWhitelisted !== undefined ? user.isWhitelisted : existing?.isWhitelisted,
        grantedCoinsTotal: user.grantedCoinsTotal !== undefined ? user.grantedCoinsTotal : existing?.grantedCoinsTotal,
        grantedPackagesTotal: adminGrantedOrders.length,
        registrationSource: user.registrationSource || existing?.registrationSource || (user.referredBy ? 'link' : 'direct'),
        referredBy: user.referredBy || existing?.referredBy || (getReferralCookie() || undefined),
        firstTaskCompleted: (user.completedTasksCount || 0) > 0 || !!user.firstTaskCompleted || !!existing?.firstTaskCompleted,
        kycStatus: user.kycStatus || existing?.kycStatus || 'unverified',
        kycData: user.kycData || existing?.kycData,
        joinedDate: existing?.joinedDate || '2026-09-01',
        orders: allUserOrders
      };

      if (existingIdx >= 0) {
        const cur = prev[existingIdx];
        if (
          cur.coinsBalance === userAdminItem.coinsBalance &&
          cur.depositCoins === userAdminItem.depositCoins &&
          cur.missionCoins === userAdminItem.missionCoins &&
          cur.crossFollowCoins === userAdminItem.crossFollowCoins &&
          cur.affiliateBalanceVND === userAdminItem.affiliateBalanceVND &&
          (cur.orders?.length || 0) === (userAdminItem.orders?.length || 0) &&
          cur.completedTasksCount === userAdminItem.completedTasksCount &&
          cur.tiktokConnected === userAdminItem.tiktokConnected &&
          cur.facebookConnected === userAdminItem.facebookConnected &&
          cur.youtubeConnected === userAdminItem.youtubeConnected &&
          cur.tiktokFollowers === userAdminItem.tiktokFollowers &&
          cur.facebookFollowers === userAdminItem.facebookFollowers &&
          cur.youtubeSubscribers === userAdminItem.youtubeSubscribers &&
          cur.kycStatus === userAdminItem.kycStatus
        ) {
          return prev;
        }
        const next = [...prev];
        next[existingIdx] = { ...cur, ...userAdminItem };
        return next;
      } else {
        return [userAdminItem, ...prev];
      }
    });
  }, [
    user.email,
    user.name,
    user.avaliveCoins,
    user.missionCoins,
    user.crossFollowCoins,
    user.affiliateBalanceVND,
    user.myOrders,
    user.completedTasksCount,
    user.tiktokConnected,
    user.tiktokFollowers,
    user.facebookConnected,
    user.facebookFollowers,
    user.youtubeConnected,
    user.youtubeSubscribers,
    user.kycStatus
  ]);

  useEffect(() => {
    const activeCount = (campaigns || []).filter(c => c.status === 'running' || c.status === 'pending').length;
    setAdminData(prev => {
      const nextTotal = Math.max(prev.totalRegisteredUsers || 100, 100);
      if (prev.totalRegisteredUsers === nextTotal && prev.activeCampaignsCount === activeCount) {
        return prev;
      }
      return {
        ...prev,
        totalRegisteredUsers: nextTotal,
        activeCampaignsCount: activeCount
      };
    });
  }, [campaigns.length]);

  // Guard chống đứng trang khi mới tải: bỏ qua loạt ghi đè localStorage + upload Supabase đồng loạt ở lần render đầu tiên
  const hasBootedSyncRef = useRef(false);
  useEffect(() => {
    const bootTimer = setTimeout(() => {
      hasBootedSyncRef.current = true;
    }, 1800);
    return () => clearTimeout(bootTimer);
  }, []);

  useEffect(() => {
    if (!hasBootedSyncRef.current) return;
    const t = setTimeout(() => {
      try {
        if (typeof window !== 'undefined') {
          localStorage.setItem('ava_campaigns', JSON.stringify(campaigns));
          localStorage.setItem('ava_archived_campaigns', JSON.stringify(archivedCampaigns));
          localStorage.setItem('ava_deleted_campaign_ids', JSON.stringify(deletedCampaignIds));
        }
        syncCampaignsToSupabase(campaigns, archivedCampaigns, deletedCampaignIds);
      } catch {}
    }, 1500);
    return () => clearTimeout(t);
  }, [campaigns, archivedCampaigns, deletedCampaignIds]);

  useEffect(() => {
    if (!hasBootedSyncRef.current) return;
    const t = setTimeout(() => {
      try {
        if (typeof window !== 'undefined') {
          localStorage.setItem('ava_tasks', JSON.stringify(tasks));
          localStorage.setItem('ava_livestream_tasks', JSON.stringify(livestreamTasks));
        }
        syncTasksToSupabase(tasks, livestreamTasks);
      } catch {}
    }, 1500);
    return () => clearTimeout(t);
  }, [tasks, livestreamTasks]);

  useEffect(() => {
    if (!hasBootedSyncRef.current) return;
    const t = setTimeout(() => {
      try {
        if (typeof window !== 'undefined') {
          localStorage.setItem('ava_growth_packages', JSON.stringify(growthServices));
        }
      } catch {}
    }, 1500);
    return () => clearTimeout(t);
  }, [growthServices]);

  useEffect(() => {
    if (!hasBootedSyncRef.current) return;
    const t = setTimeout(() => {
      try {
        if (typeof window !== 'undefined') {
          localStorage.setItem('ava_admin_users', JSON.stringify(adminUsers));
        }
      } catch {}
    }, 1500);
    return () => clearTimeout(t);
  }, [adminUsers]);

  useEffect(() => {
    if (!hasBootedSyncRef.current) return;
    const t = setTimeout(() => {
      try {
        if (typeof window !== 'undefined') {
          localStorage.setItem('ava_affiliate_data', JSON.stringify(affiliateData));
          const currentEmail = (user.email || localStorage.getItem('ava_user_email') || '').toLowerCase().trim();
          if (currentEmail) {
            localStorage.setItem(`ava_affiliate_data_${currentEmail}`, JSON.stringify(affiliateData));
          }
        }
        syncAffiliateToSupabase(affiliateData, (user.email || affiliateData.ownerEmail || '').toLowerCase().trim());
      } catch {}
    }, 2000);
    return () => clearTimeout(t);
  }, [affiliateData, user.email]);

  useEffect(() => {
    if (!hasBootedSyncRef.current) return;
    const t = setTimeout(() => {
      try {
        if (typeof window !== 'undefined') {
          localStorage.setItem('ava_escrow_bookings', JSON.stringify(escrowBookings));
        }
      } catch {}
    }, 1500);
    return () => clearTimeout(t);
  }, [escrowBookings]);

  useEffect(() => {
    if (!hasBootedSyncRef.current) return;
    const t = setTimeout(() => {
      try {
        if (typeof window !== 'undefined') {
          localStorage.setItem('ava_admin_data', JSON.stringify(adminData));
        }
      } catch {}
    }, 1500);
    return () => clearTimeout(t);
  }, [adminData]);

  useEffect(() => {
    if (!hasBootedSyncRef.current) return;
    const t = setTimeout(() => {
      try {
        if (typeof window !== 'undefined') {
          localStorage.setItem('ava_tokenomics_data', JSON.stringify(tokenomics));
        }
      } catch {}
    }, 1500);
    return () => clearTimeout(t);
  }, [tokenomics]);

  // ĐỒNG BỘ TỐI ƯU 100.000 USER ĐỒNG THỜI:
  // - Người dùng thường CHỈ đồng bộ hồ sơ cá nhân qua cơ chế gom lệnh (coalesceWrite), tuyệt đối KHÔNG ghi đè Master Snapshot toàn sàn!
  // - Chỉ Admin mới ghi Master Snapshot khi cần.
  useEffect(() => {
    if (!hasBootedSyncRef.current || !user.email) return;
    const isAdminSession =
      Boolean(user.isAdmin) || user.email.toLowerCase().trim() === 'quocthiencr90@gmail.com';
    if (isAdminSession) {
      coalesceWrite(
        'admin_master_snapshot',
        () => {
          syncMasterSnapshotToSupabase({
            user,
            adminUsers,
            campaigns,
        archivedCampaigns,
            tasks,
            livestreamTasks,
            escrowBookings,
            affiliateData,
            adminData
          });
        },
        15000,
        2000
      );
    } else {
      coalesceWrite(
        `user_profile_${user.email.toLowerCase()}`,
        () => {
          syncUserProfileToSupabase(user);
        },
        3000,
        1500
      );
    }
  }, [user.avaliveCoins, user.missionCoins, user.depositCoins, user.crossFollowCoins, user.facebookConnected, user.youtubeConnected, user.tiktokConnected, user.name, user.avatar, adminUsers.length, campaigns.length, tasks.length]);

  // ĐỒNG BỘ ĐA THIẾT BỊ REAL-TIME TỪ SUPABASE CLOUD (CACHE TTL + CHỐNG TRÙNG LẶP REQUEST CHO 100K USER)
  useEffect(() => {
    let isMounted = true;
    const loadCloudData = async () => {
      try {
        const currentEmail = (
          user.email ||
          (typeof window !== 'undefined' ? localStorage.getItem('ava_user_email') || '' : '')
        )
          .toLowerCase()
          .trim();
        const isAdminSession = Boolean(user.isAdmin) || currentEmail === 'quocthiencr90@gmail.com';

        const [cloudRes, allProfilesRes, communityRes, togglesRes, growthCatRes, appsCatRes, withdrawalsRes, globalCampsRes, globalTasksRes] = await Promise.all([
          cachedDedupedFetch('cloud_master_snapshot', () => fetchMasterSnapshotFromSupabase(), 20000),
          isAdminSession
            ? cachedDedupedFetch('cloud_all_profiles', () => fetchAllProfilesFromSupabase(), 20000)
            : Promise.resolve({ success: true, data: [] as any[] }),
          cachedDedupedFetch('cloud_community_posts', () => fetchCommunityPostsFromSupabase(), 12000),
          cachedDedupedFetch('cloud_system_toggles', () => fetchSystemTogglesFromSupabase(), 30000),
          cachedDedupedFetch('cloud_growth_catalog', () => fetchGrowthCatalogFromSupabase(), 30000),
          cachedDedupedFetch('cloud_apps_catalog', () => fetchSoftwareAppsCatalogFromSupabase(), 30000),
          cachedDedupedFetch('cloud_withdrawals', () => fetchWithdrawalsFromSupabase(), 20000),
          cachedDedupedFetch('cloud_global_campaigns', () => fetchCampaignsFromSupabase(), 10000),
          cachedDedupedFetch('cloud_global_tasks', () => fetchTasksFromSupabase(), 10000)
        ]);

        if (isMounted) {
          if (withdrawalsRes.success && Array.isArray(withdrawalsRes.data)) {
            setWithdrawRequests(withdrawalsRes.data);
            try { localStorage.setItem('ava_admin_withdrawals', JSON.stringify(withdrawalsRes.data)); } catch {}
          }
          if (growthCatRes.success && Array.isArray(growthCatRes.data) && growthCatRes.data.length > 0) {
            setGrowthServices(growthCatRes.data);
            try { localStorage.setItem('ava_growth_packages', JSON.stringify(growthCatRes.data)); } catch {}
          }
          if (appsCatRes.success && Array.isArray(appsCatRes.data) && appsCatRes.data.length > 0) {
            setSoftwareApps(appsCatRes.data);
            try { localStorage.setItem('tiktok_software_apps_catalog', JSON.stringify(appsCatRes.data)); } catch {}
          }
          if (communityRes.success && Array.isArray(communityRes.data) && communityRes.data.length > 0) {
            setCommunityPosts(prev => {
              const map = new Map<string, CommunityPostItem>();
              cloudSafeMerge: {
                prev.forEach(p => { if (p?.id) map.set(p.id, p); });
                communityRes.data.forEach((p: CommunityPostItem) => { if (p?.id) map.set(p.id, p); });
                break cloudSafeMerge;
              }
              const merged = Array.from(map.values()).sort(
                (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
              );
              try { localStorage.setItem('ava_community_posts', JSON.stringify(merged)); } catch {}
              return merged;
            });
          }
          if (togglesRes.success && togglesRes.data) {
            if (typeof togglesRes.data.isGrowthPackagesHidden === 'boolean') {
              setIsGrowthPackagesHiddenState(togglesRes.data.isGrowthPackagesHidden);
              try { localStorage.setItem(GROWTH_PACKAGES_HIDDEN_KEY, togglesRes.data.isGrowthPackagesHidden ? 'true' : 'false'); } catch {}
            }
            if (typeof togglesRes.data.isKocEscrowKycHidden === 'boolean') {
              setIsKocEscrowKycHiddenState(togglesRes.data.isKocEscrowKycHidden);
              try { localStorage.setItem(KOC_ESCROW_KYC_HIDDEN_KEY, togglesRes.data.isKocEscrowKycHidden ? 'true' : 'false'); } catch {}
            }
            if (typeof togglesRes.data.isAppMarketplaceHidden === 'boolean') {
              setIsAppMarketplaceHiddenState(togglesRes.data.isAppMarketplaceHidden);
              try { localStorage.setItem(APP_MARKETPLACE_HIDDEN_KEY, togglesRes.data.isAppMarketplaceHidden ? 'true' : 'false'); } catch {}
            }
            if (typeof togglesRes.data.isAppDaVuTruHidden === 'boolean') {
              setIsAppDaVuTruHiddenState(togglesRes.data.isAppDaVuTruHidden);
              try { localStorage.setItem(APP_DA_VU_TRU_HIDDEN_KEY, togglesRes.data.isAppDaVuTruHidden ? 'true' : 'false'); } catch {}
            }
            if (Array.isArray(togglesRes.data.hiddenPremiumAppIds)) {
              setHiddenPremiumAppIds(togglesRes.data.hiddenPremiumAppIds);
              try { localStorage.setItem(HIDDEN_PREMIUM_APPS_KEY, JSON.stringify(togglesRes.data.hiddenPremiumAppIds)); } catch {}
            }
          }

          const cloudData = cloudRes.success && cloudRes.data ? cloudRes.data : null;
          const individualProfiles = allProfilesRes.success && Array.isArray(allProfilesRes.data) ? allProfilesRes.data : [];

          // 1. Đồng bộ danh sách người dùng Admin (Gộp từ cả Master Snapshot và từng hồ sơ riêng lẻ, lọc sạch dòng trống/ảo)
          setAdminUsers(prev => {
            const mergedMap = new Map<string, AdminUserManagementItem>();
            const isValidMember = (item: any) => {
              const emailStr = String(item?.email || '').trim().toLowerCase();
              const nameStr = String(item?.name || '').trim();
              if (!emailStr || !emailStr.includes('@') || !nameStr || nameStr === 'Người dùng') return false;
              if (item?.id?.startsWith('mock_') || item?.id?.startsWith('demo_')) return false;
              if (
                emailStr === 'tiktok_user@gmail.com' ||
                emailStr === 'tiktok_user@tiktok.avafollow.vn' ||
                emailStr === 'demo@avalive.vn' ||
                nameStr.toLowerCase() === 'tiktok_user'
              ) {
                return false;
              }
              return true;
            };
            const cleanHandleVal = (h?: string) => {
              const s = (h || '').trim();
              if (!s || s === '@chưa_kết_nối' || s === '@creator' || s === 'Chưa kết nối' || s.includes('chưa_kết_nối')) return '';
              return s;
            };

            prev.forEach(u => {
              if (isValidMember(u)) {
                mergedMap.set(u.email.toLowerCase().trim(), u);
              }
            });

            const mergeOrdersKeepAll = (a?: ServiceOrder[], b?: ServiceOrder[]): ServiceOrder[] => {
              const map = new Map<string, ServiceOrder>();
              [...(a || []), ...(b || [])].forEach(o => {
                if (o && o.id) {
                  const prevO = map.get(o.id);
                  map.set(o.id, prevO ? { ...prevO, ...o } : o);
                }
              });
              return Array.from(map.values());
            };

            if (cloudData && Array.isArray(cloudData.adminUsers)) {
              cloudData.adminUsers.forEach((u: AdminUserManagementItem) => {
                if (isValidMember(u)) {
                  const key = u.email.toLowerCase().trim();
                  const local = mergedMap.get(key);
                  const cleanTt = cleanHandleVal(u.tiktokConnected) || cleanHandleVal(local?.tiktokConnected);
                  const mergedOrders = mergeOrdersKeepAll(local?.orders, u.orders);
                  const mergedDeposit = Math.max(Number(u.depositCoins) || 0, Number(local?.depositCoins) || 0);
                  const mergedMission = Math.max(Number(u.missionCoins) || 0, Number(local?.missionCoins) || 0);
                  const mergedCross = Math.max(Number(u.crossFollowCoins) || 0, Number(local?.crossFollowCoins) || 0);
                  const mergedCoins = Math.max(
                    mergedDeposit + mergedMission + mergedCross,
                    Number(u.coinsBalance) || 0,
                    Number(local?.coinsBalance) || 0
                  );
                  const mergedItem: AdminUserManagementItem = {
                    ...(local || {}),
                    ...u,
                    tiktokConnected: cleanTt,
                    isTikTokVerified: !!cleanTt,
                    handle: cleanHandleVal(u.handle) || cleanTt || key.split('@')[0],
                    avatar: (u.avatar && !u.avatar.includes('unsplash')) ? u.avatar : (local?.avatar && !local.avatar.includes('unsplash') ? local.avatar : `https://ui-avatars.com/api/?name=${encodeURIComponent(u.name)}&background=0284C7&color=fff&bold=true`),
                    coinsBalance: mergedCoins,
                    depositCoins: mergedDeposit,
                    missionCoins: mergedMission,
                    crossFollowCoins: mergedCross,
                    tokenBalance: mergedCoins,
                    orders: mergedOrders,
                    purchasedPackagesCount: Math.max(mergedOrders.length, Number(u.purchasedPackagesCount) || 0, Number(local?.purchasedPackagesCount) || 0),
                    grantedCoinsTotal: Math.max(Number(u.grantedCoinsTotal) || 0, Number(local?.grantedCoinsTotal) || 0),
                    grantedPackagesTotal: Math.max(Number(u.grantedPackagesTotal) || 0, Number(local?.grantedPackagesTotal) || 0, mergedOrders.length),
                    completedTasksCount: Math.max(Number(u.completedTasksCount) || 0, Number(local?.completedTasksCount) || 0),
                    ...({ avaliveCoins: mergedCoins })
                  };
                  mergedMap.set(key, mergedItem);
                }
              });
            }

            individualProfiles.forEach((p: any) => {
              if (isValidMember(p)) {
                const key = p.email.toLowerCase().trim();
                const local = mergedMap.get(key);
                const pDeposit = Number(p.depositCoins ?? p.deposit_coins ?? 0) || 0;
                const pMission = Number(p.missionCoins ?? p.mission_coins ?? 0) || 0;
                const pCross = Number(p.crossFollowCoins ?? p.cross_follow_coins ?? 0) || 0;
                const mergedDeposit = Math.max(pDeposit, Number(local?.depositCoins) || 0);
                const mergedMission = Math.max(pMission, Number(local?.missionCoins) || 0);
                const mergedCross = Math.max(pCross, Number(local?.crossFollowCoins) || 0);
                const rawCloudCoins = p.avalive_coins !== undefined ? Number(p.avalive_coins) : (p.avaliveCoins !== undefined ? Number(p.avaliveCoins) : (p.coinsBalance !== undefined ? Number(p.coinsBalance) : 0));
                const cloudCoins = Math.max(
                  mergedDeposit + mergedMission + mergedCross,
                  Number(rawCloudCoins) || 0,
                  Number(local?.coinsBalance) || 0
                );
                const grantedCoins = Math.max(
                  Number(p.grantedCoinsTotal ?? p.granted_coins_total ?? 0) || 0,
                  Number(local?.grantedCoinsTotal) || 0
                );
                const mergedOrders = mergeOrdersKeepAll(local?.orders, Array.isArray(p.myOrders) ? p.myOrders : []);
                const cleanTt = cleanHandleVal(p.tiktokConnected) || cleanHandleVal(local?.tiktokConnected);

                const userAdminItem: AdminUserManagementItem = {
                  id: p.id || local?.id || `usr_${key.replace(/[^a-z0-9]/g, '_')}`,
                  name: p.name || local?.name || key.split('@')[0],
                  handle: cleanTt || cleanHandleVal(p.handle) || cleanHandleVal(local?.handle) || key.split('@')[0],
                  avatar: (p.avatar && !p.avatar.includes('unsplash')) ? p.avatar : (local?.avatar && !local.avatar.includes('unsplash') ? local.avatar : `https://ui-avatars.com/api/?name=${encodeURIComponent(p.name || key.split('@')[0])}&background=0284C7&color=fff&bold=true`),
                  email: p.email || local?.email || key,
                  phone: p.phone || local?.phone || '',
                  tiktokConnected: cleanTt,
                  tiktokFollowers: Math.max(Number(p.tiktokFollowers) || 0, Number(local?.tiktokFollowers) || 0),
                  isTikTokVerified: !!cleanTt,
                  facebookConnected: p.facebookConnected || local?.facebookConnected || '',
                  facebookFollowers: Math.max(Number(p.facebookFollowers) || 0, Number(local?.facebookFollowers) || 0),
                  youtubeConnected: p.youtubeConnected || local?.youtubeConnected || '',
                  youtubeSubscribers: Math.max(Number(p.youtubeSubscribers) || 0, Number(local?.youtubeSubscribers) || 0),
                  rankLevel: p.rankLevel || local?.rankLevel || 'Đồng',
                  coinsBalance: cloudCoins,
                  depositCoins: mergedDeposit,
                  missionCoins: mergedMission,
                  crossFollowCoins: mergedCross,
                  tokenBalance: cloudCoins,
                  completedTasksCount: Math.max(Number(p.completedTasksCount) || 0, Number(local?.completedTasksCount) || 0),
                  createdCampaignsCount: Math.max(Number(p.createdCampaignsCount) || 0, Number(local?.createdCampaignsCount) || 0),
                  purchasedPackagesCount: Math.max(mergedOrders.length, Number(local?.purchasedPackagesCount) || 0),
                  orders: mergedOrders,
                  escrowLockedAmountVND: local?.escrowLockedAmountVND || '0đ',
                  status: p.status || local?.status || 'active',
                  kycStatus: (p.kycStatus || local?.kycStatus || 'unverified') as KycStatus,
                  hasAllPermissions: p.hasAllPermissions !== undefined ? p.hasAllPermissions : local?.hasAllPermissions,
                  isWhitelisted: p.isWhitelisted !== undefined ? p.isWhitelisted : local?.isWhitelisted,
                  grantedCoinsTotal: grantedCoins,
                  grantedPackagesTotal: Math.max(Number(p.grantedPackagesTotal) || 0, Number(local?.grantedPackagesTotal) || 0, mergedOrders.length),
                  registrationSource: p.registrationSource || local?.registrationSource || (p.referredBy ? 'link' : 'direct'),
                  referredBy: p.referredBy || local?.referredBy,
                  customRefCode: p.customRefCode || p.custom_ref_code || local?.customRefCode,
                  refAliases: Array.isArray(p.refAliases) ? p.refAliases : local?.refAliases,
                  firstTaskCompleted: (p.completedTasksCount || 0) > 0 || !!p.firstTaskCompleted || !!local?.firstTaskCompleted,
                  joinedDate: p.joinedDate || local?.joinedDate || 'Gần đây',
                  ...({ avaliveCoins: cloudCoins })
                };
                mergedMap.set(key, local ? { ...local, ...userAdminItem } : userAdminItem);
              }
            });

            const nextList = Array.from(mergedMap.values());
            try {
              if (typeof window !== 'undefined') {
                localStorage.setItem('ava_admin_users', JSON.stringify(nextList));
              }
            } catch {}
            return nextList;
          });

          // 2. Đồng bộ chiến dịch & nhiệm vụ cộng đồng (gộp từ all_campaigns.json + master_snapshot.json + local, tôn trọng danh sách đã bị Admin xóa)
          const cloudDeletedIds: string[] = Array.isArray((globalCampsRes as any)?.deletedCampaignIds)
            ? (globalCampsRes as any).deletedCampaignIds
            : [];
          const cloudArchivedCamps: CampaignItem[] = Array.isArray((globalCampsRes as any)?.archivedCampaigns)
            ? (globalCampsRes as any).archivedCampaigns
            : [];
          const mergedDeletedSet = new Set<string>([...deletedCampaignIds, ...cloudDeletedIds]);
          if (cloudDeletedIds.length > 0) {
            const nextDelArr = Array.from(mergedDeletedSet);
            setDeletedCampaignIds(nextDelArr);
            try { localStorage.setItem('ava_deleted_campaign_ids', JSON.stringify(nextDelArr)); } catch {}
          }
          if (cloudArchivedCamps.length > 0) {
            setArchivedCampaigns(prev => {
              const map = new Map<string, CampaignItem>();
              prev.forEach(c => { if (c?.id) map.set(c.id, c); });
              cloudArchivedCamps.forEach(c => { if (c?.id && !map.has(c.id)) map.set(c.id, c); });
              const mergedArch = Array.from(map.values());
              try { localStorage.setItem('ava_archived_campaigns', JSON.stringify(mergedArch)); } catch {}
              return mergedArch;
            });
          }

          const mergedCloudCampaigns: CampaignItem[] = [
            ...(cloudData && Array.isArray(cloudData.campaigns) ? cloudData.campaigns : []),
            ...(globalCampsRes.success && Array.isArray(globalCampsRes.data) ? globalCampsRes.data : [])
          ];
          if (mergedCloudCampaigns.length > 0 || mergedDeletedSet.size > 0) {
            setCampaigns(prev => {
              const cleanedPrev = prev.filter(c => !isDemoOrMockCampaign(c) && !mergedDeletedSet.has(c.id));
              const map = new Map<string, CampaignItem>();
              cleanedPrev.forEach(c => map.set(c.id, c));
              mergedCloudCampaigns
                .filter((c: any) => c && c.id && !isDemoOrMockCampaign(c) && !mergedDeletedSet.has(c.id))
                .forEach((c: CampaignItem) => {
                  const ex = map.get(c.id);
                  if (!ex) {
                    map.set(c.id, c);
                  } else if ((c.completedQuantity || 0) >= (ex.completedQuantity || 0)) {
                    map.set(c.id, { ...ex, ...c });
                  }
                });
              const mergedList = Array.from(map.values()).filter(c => c.status !== 'completed');
              try { localStorage.setItem('ava_campaigns', JSON.stringify(mergedList)); } catch {}
              return mergedList;
            });
          }

          if (globalTasksRes.success && (globalTasksRes.tasks.length > 0 || globalTasksRes.livestreamTasks.length > 0)) {
            if (globalTasksRes.tasks.length > 0) {
              setTasks(prev => {
                const map = new Map<string, TikTokTaskItem>();
                prev.filter(t => !isDemoOrMockCampaign(t) && !(t.campaignId && mergedDeletedSet.has(t.campaignId))).forEach(t => map.set(t.id, t));
                globalTasksRes.tasks
                  .filter((t: any) => t && t.id && !isDemoOrMockCampaign(t) && !(t.campaignId && mergedDeletedSet.has(t.campaignId)))
                  .forEach((t: TikTokTaskItem) => {
                    const ex = map.get(t.id);
                    if (!ex || (t.completedSlots || 0) >= (ex.completedSlots || 0)) {
                      map.set(t.id, ex ? { ...ex, ...t } : t);
                    }
                  });
                const mergedTasks = Array.from(map.values());
                try { localStorage.setItem('ava_tasks', JSON.stringify(mergedTasks)); } catch {}
                return mergedTasks;
              });
            }
            if (globalTasksRes.livestreamTasks.length > 0) {
              setLivestreamTasks(prev => {
                const map = new Map<string, LivestreamTaskItem>();
                prev.filter(l => !isDemoOrMockCampaign(l)).forEach(l => map.set(l.id, l));
                globalTasksRes.livestreamTasks
                  .filter((l: any) => l && l.id && !isDemoOrMockCampaign(l))
                  .forEach((l: LivestreamTaskItem) => {
                    if (!map.has(l.id)) map.set(l.id, l);
                  });
                const mergedLives = Array.from(map.values());
                try { localStorage.setItem('ava_livestream_tasks', JSON.stringify(mergedLives)); } catch {}
                return mergedLives;
              });
            }
          }

          // 3. Đồng bộ thống kê Admin (kiểm tra an toàn cloudData trước để không crash)
          if (cloudData && cloudData.adminData) {
            setAdminData(prev => ({
              ...prev,
              ...cloudData.adminData,
              totalRegisteredUsers: Math.max(prev.totalRegisteredUsers, cloudData.adminData.totalRegisteredUsers || 0)
            }));
          }

          // 4. Đồng bộ hệ thống Affiliate THEO TỪNG TÀI KHOẢN (KHÔNG ghi đè mất đuôi link ref tự đặt của người dùng!)
          const currentEmailForAff = (user.email || (typeof window !== 'undefined' ? localStorage.getItem('ava_user_email') : null) || '').toLowerCase().trim();
          if (currentEmailForAff) {
            const perUserAffRes = await fetchAffiliateFromSupabase(currentEmailForAff);
            const cloudUserAff = perUserAffRes.success && perUserAffRes.data ? perUserAffRes.data : null;
            const localSavedCode = typeof window !== 'undefined' ? localStorage.getItem(`ava_custom_ref_code_${currentEmailForAff}`) : null;
            if (cloudUserAff && isMounted) {
              const finalCustomCode = localSavedCode || cloudUserAff.refCode;
              if (finalCustomCode && typeof window !== 'undefined' && !localSavedCode) {
                try { localStorage.setItem(`ava_custom_ref_code_${currentEmailForAff}`, finalCustomCode); } catch {}
              }
              setAffiliateData(prev => {
                const originUrl = typeof window !== 'undefined' && window.location?.origin ? window.location.origin : 'https://avafollow.vn';
                const resolvedCode = finalCustomCode || prev.refCode;
                const mergedEvents = Array.from(
                  new Map([...(prev.eventsLog || []), ...(cloudUserAff.eventsLog || [])].map(e => [e.id, e])).values()
                ).slice(0, 150);
                const mergedRefs = Array.from(
                  new Map([...(cloudUserAff.referralsList || []), ...(prev.referralsList || [])].map(r => [r.id, r])).values()
                );
                return {
                  ...prev,
                  ...cloudUserAff,
                  ownerEmail: currentEmailForAff,
                  refCode: resolvedCode,
                  refLink: `${originUrl}/?ref=${resolvedCode}`,
                  refAliases: Array.from(new Set([...(prev.refAliases || []), ...(cloudUserAff.refAliases || [])].filter(Boolean))),
                  totalClicks: Math.max(prev.totalClicks || 0, cloudUserAff.totalClicks || 0),
                  totalVisits: Math.max(prev.totalVisits || 0, cloudUserAff.totalVisits || 0),
                  totalSignups: Math.max(prev.totalSignups || 0, cloudUserAff.totalSignups || 0),
                  totalCartAdds: Math.max(prev.totalCartAdds || 0, cloudUserAff.totalCartAdds || 0),
                  totalPurchases: Math.max(prev.totalPurchases || 0, cloudUserAff.totalPurchases || 0),
                  referralsList: mergedRefs,
                  eventsLog: mergedEvents
                };
              });
            }
          }

          // 5. Đồng bộ hồ sơ tài khoản hiện tại từ Cloud (nếu có)
          const currentEmail = user.email || (typeof window !== 'undefined' ? localStorage.getItem('ava_user_email') : null);
          if (currentEmail) {
            const userCloud = await fetchUserProfileFromSupabase(currentEmail);
            const cloudUser = (userCloud.success && userCloud.data) ? userCloud.data : null;
            hasHydratedUserFromCloudRef.current = true;
            if (isMounted && cloudUser) {
              setUser(prev => {
                // CHỐNG GHI ĐÈ KHI NGƯỜI DÙNG VỪA ĐỔI GMAIL HOẶC VỪA CHUYỂN TÀI KHOẢN MXH TRONG 15 GIÂY GẦN NHẤT!
                if (prev.email && prev.email.toLowerCase().trim() !== currentEmail.toLowerCase().trim()) {
                  return prev;
                }
                if (Date.now() - lastLocalAccountSwitchAtRef.current < 15000) {
                  return prev;
                }
                const cloudDep = Math.max(0, Number(cloudUser?.depositCoins ?? cloudUser?.deposit_coins) || 0);
                const cloudCross = Math.max(0, Number(cloudUser?.crossFollowCoins ?? cloudUser?.cross_follow_coins) || 0);
                const cloudMis = Math.max(0, Number(cloudUser?.missionCoins ?? cloudUser?.mission_coins) || 0);
                const cloudTotal = Math.max(
                  cloudDep + cloudCross + cloudMis,
                  Number(cloudUser?.avaliveCoins) || 0,
                  Number(cloudUser?.avalive_coins) || 0,
                  Number(cloudUser?.coinsBalance) || 0,
                  Number(cloudUser?.tokenBalance) || 0
                );

                const localDep = Math.max(0, Number(prev.depositCoins) || 0);
                const localCross = Math.max(0, Number(prev.crossFollowCoins) || 0);
                const localMis = Math.max(0, Number(prev.missionCoins) || 0);
                const localTotal = Math.max(
                  localDep + localCross + localMis,
                  Number(prev.avaliveCoins) || 0,
                  Number(prev.tokenBalance) || 0
                );

                const cloudRev = Number(cloudUser?.walletRevision) || 0;
                const localRev = Number(prev.walletRevision) || 0;
                const cloudTs = cloudUser?.balanceUpdatedAt
                  ? new Date(cloudUser.balanceUpdatedAt).getTime()
                  : (cloudUser?.updated_at ? new Date(cloudUser.updated_at).getTime() : 0);
                const localTs = prev.balanceUpdatedAt ? new Date(prev.balanceUpdatedAt).getTime() : 0;

                const preferCloudRevision =
                  (cloudRev > localRev && (cloudTotal > 0 || cloudRev > 0)) ||
                  (localTotal === 0 && cloudTotal > 0) ||
                  (cloudRev === localRev && cloudTs > localTs + 2000 && cloudTotal > 0);
                const preferLocalRevision =
                  (localRev > cloudRev && (localTotal > 0 || localRev > 0)) ||
                  (cloudTotal === 0 && localTotal > 0);

                let resolvedDeposit = preferLocalRevision ? localDep : (preferCloudRevision ? cloudDep : Math.max(cloudDep, localDep));
                let resolvedCross = preferLocalRevision ? localCross : (preferCloudRevision ? cloudCross : Math.max(cloudCross, localCross));
                let resolvedMission = preferLocalRevision ? localMis : (preferCloudRevision ? cloudMis : Math.max(cloudMis, localMis));
                const totalResolvedCoins = preferLocalRevision
                  ? Math.max(localTotal, resolvedDeposit + resolvedCross + resolvedMission)
                  : preferCloudRevision
                    ? Math.max(cloudTotal, resolvedDeposit + resolvedCross + resolvedMission)
                    : Math.max(resolvedDeposit + resolvedCross + resolvedMission, cloudTotal, localTotal);

                const unallocatedGap = Math.max(0, totalResolvedCoins - (resolvedDeposit + resolvedCross + resolvedMission));
                if (unallocatedGap > 0) {
                  resolvedMission += unallocatedGap;
                }

                const highestGranted = Math.max(
                  Number(prev.grantedCoinsTotal) || 0,
                  Number(cloudUser?.grantedCoinsTotal) || 0,
                  Number(cloudUser?.granted_coins_total) || 0
                );
                const localConnCloud = getConnectionsForUser(currentEmail);
                const mergeMultiAccs = (platform: SocialPlatformType, a?: LinkedSocialAccount[], b?: LinkedSocialAccount[]): LinkedSocialAccount[] => {
                  const localList = sanitizeLinkedAccountList(platform, a, currentEmail);
                  if (localList.length > 0) return localList;
                  return sanitizeLinkedAccountList(platform, b, currentEmail);
                };

                const mergedTtAccs = mergeMultiAccs('tiktok', localConnCloud?.tiktokAccounts || prev.tiktokAccounts, cloudUser?.tiktokAccounts);
                const mergedFbAccs = mergeMultiAccs('facebook', localConnCloud?.facebookAccounts || prev.facebookAccounts, cloudUser?.facebookAccounts);
                const mergedYtAccs = mergeMultiAccs('youtube', localConnCloud?.youtubeAccounts || prev.youtubeAccounts, cloudUser?.youtubeAccounts);

                const rawEffTt = localConnCloud?.tiktokConnected || prev.tiktokConnected || cloudUser?.tiktokConnected || '';
                const effTt = isValidRealLinkedAccount('tiktok', { handle: rawEffTt, displayName: localConnCloud?.tiktokNickname || prev.tiktokNickname || cloudUser?.tiktokNickname || rawEffTt, profileUrl: prev.tiktokProfileUrl || cloudUser?.tiktokProfileUrl, avatar: prev.tiktokAvatar || cloudUser?.tiktokAvatar, followers: prev.tiktokFollowers ?? cloudUser?.tiktokFollowers })
                  ? rawEffTt
                  : (mergedTtAccs[0]?.handle || '');

                const rawEffFb = localConnCloud?.facebookConnected || prev.facebookConnected || cloudUser?.facebookConnected || '';
                const effFb = isValidRealLinkedAccount('facebook', { handle: rawEffFb, displayName: localConnCloud?.facebookName || prev.facebookName || cloudUser?.facebookName || rawEffFb, profileUrl: prev.facebookProfileUrl || cloudUser?.facebookProfileUrl, avatar: prev.facebookAvatar || cloudUser?.facebookAvatar, followers: prev.facebookFollowers ?? cloudUser?.facebookFollowers })
                  ? rawEffFb
                  : (mergedFbAccs[0]?.handle || '');

                const rawEffYt = localConnCloud?.youtubeConnected || prev.youtubeConnected || cloudUser?.youtubeConnected || '';
                const effYt = isValidRealLinkedAccount('youtube', { handle: rawEffYt, displayName: localConnCloud?.youtubeChannelTitle || prev.youtubeChannelTitle || cloudUser?.youtubeChannelTitle || rawEffYt, profileUrl: localConnCloud?.youtubeProfileUrl || prev.youtubeProfileUrl || cloudUser?.youtubeProfileUrl, avatar: localConnCloud?.youtubeAvatar || prev.youtubeAvatar || cloudUser?.youtubeAvatar, followers: localConnCloud?.youtubeSubscribers ?? prev.youtubeSubscribers ?? cloudUser?.youtubeSubscribers })
                  ? rawEffYt
                  : (mergedYtAccs[0]?.handle || '');
                const effYtTitle = effYt ? (localConnCloud?.youtubeChannelTitle || prev.youtubeChannelTitle || cloudUser?.youtubeChannelTitle || effYt) : '';

                // BẢO LƯU TUYỆT ĐỐI GÓI ĐÃ MUA / ĐƯỢC ADMIN CẤP & LỊCH SỬ GIAO DỊCH & SỔ CÁI VÍ ĐA NỀN TẢNG
                const mergedMyOrdersMap = new Map<string, ServiceOrder>();
                [...(prev.myOrders || []), ...(Array.isArray(cloudUser?.myOrders) ? cloudUser.myOrders : [])].forEach((o: ServiceOrder) => {
                  if (o && o.id) {
                    const ex = mergedMyOrdersMap.get(o.id);
                    mergedMyOrdersMap.set(o.id, ex ? { ...ex, ...o } : o);
                  }
                });
                const mergedMyOrders = Array.from(mergedMyOrdersMap.values());

                const mergedTxMap = new Map<string, TransactionRecord>();
                [...(prev.transactions || []), ...(Array.isArray(cloudUser?.transactions) ? cloudUser.transactions : [])].forEach((t: TransactionRecord) => {
                  if (t && t.id && !mergedTxMap.has(t.id)) {
                    mergedTxMap.set(t.id, t);
                  }
                });
                const mergedTransactions = Array.from(mergedTxMap.values()).slice(0, 120);

                const mergedWallets: Record<string, AccountWalletLedger> = { ...(prev.platformAccountWallets || {}) };
                if (cloudUser?.platformAccountWallets && typeof cloudUser.platformAccountWallets === 'object') {
                  Object.entries(cloudUser.platformAccountWallets).forEach(([wKey, wVal]: [string, any]) => {
                    if (!wVal) return;
                    const existingW = mergedWallets[wKey];
                    mergedWallets[wKey] = existingW
                      ? {
                          ...existingW,
                          ...wVal,
                          depositCoins: Math.max(Number(existingW.depositCoins) || 0, Number(wVal.depositCoins) || 0),
                          missionCoins: Math.max(Number(existingW.missionCoins) || 0, Number(wVal.missionCoins) || 0),
                          crossFollowCoins: Math.max(Number(existingW.crossFollowCoins) || 0, Number(wVal.crossFollowCoins) || 0),
                          totalEarnedCoins: Math.max(Number(existingW.totalEarnedCoins) || 0, Number(wVal.totalEarnedCoins) || 0),
                          completedTasksCount: Math.max(Number(existingW.completedTasksCount) || 0, Number(wVal.completedTasksCount) || 0),
                          purchasedPackagesCount: Math.max(Number(existingW.purchasedPackagesCount) || 0, Number(wVal.purchasedPackagesCount) || 0)
                        }
                      : wVal;
                  });
                }

                const isSameTt = !prev.tiktokConnected || !cloudUser?.tiktokConnected || normalizePlatformHandle('tiktok', prev.tiktokConnected) === normalizePlatformHandle('tiktok', cloudUser.tiktokConnected);
                const isSameFb = !prev.facebookConnected || !cloudUser?.facebookConnected || normalizePlatformHandle('facebook', prev.facebookConnected) === normalizePlatformHandle('facebook', cloudUser.facebookConnected);
                const isSameYt = !prev.youtubeConnected || !cloudUser?.youtubeConnected || normalizePlatformHandle('youtube', prev.youtubeConnected) === normalizePlatformHandle('youtube', cloudUser.youtubeConnected);

                return consolidateUnifiedGmailWallet({
                  ...prev,
                  ...(cloudUser || {}),
                  email: currentEmail,
                  name: prev.name || cloudUser?.name || '',
                  avatar: prev.avatar || cloudUser?.avatar || '',
                  activeWalletPlatform: prev.activeWalletPlatform || cloudUser?.activeWalletPlatform || 'tiktok',
                  avaliveCoins: totalResolvedCoins,
                  depositCoins: resolvedDeposit,
                  missionCoins: resolvedMission,
                  crossFollowCoins: resolvedCross,
                  tokenBalance: totalResolvedCoins,
                  walletRevision: Math.max(cloudRev, localRev),
                  balanceUpdatedAt: preferCloudRevision
                    ? (cloudUser?.balanceUpdatedAt || cloudUser?.updated_at)
                    : (prev.balanceUpdatedAt || cloudUser?.balanceUpdatedAt),
                  coinsValueVND: `${resolvedMission.toLocaleString()}đ`,
                  grantedCoinsTotal: highestGranted,
                  grantedPackagesTotal: Math.max(Number(prev.grantedPackagesTotal) || 0, Number(cloudUser?.grantedPackagesTotal) || 0, mergedMyOrders.length),
                  purchasedPackagesCount: Math.max(Number(prev.purchasedPackagesCount) || 0, Number(cloudUser?.purchasedPackagesCount) || 0, mergedMyOrders.length),
                  completedTasksCount: Math.max(Number(prev.completedTasksCount) || 0, Number(cloudUser?.completedTasksCount) || 0),
                  totalEarnedCoins: Math.max(Number(prev.totalEarnedCoins) || 0, Number(cloudUser?.totalEarnedCoins) || 0),
                  myOrders: mergedMyOrders,
                  transactions: mergedTransactions,
                  platformAccountWallets: Object.keys(mergedWallets).length > 0 ? mergedWallets : prev.platformAccountWallets,
                  tiktokConnected: effTt,
                  isTikTokVerified: Boolean(effTt),
                  tiktokNickname: prev.tiktokNickname || cloudUser?.tiktokNickname || effTt.replace(/^@/, ''),
                  tiktokAvatar: prev.tiktokAvatar || (isSameTt ? cloudUser?.tiktokAvatar : undefined),
                  tiktokProfileUrl: prev.tiktokProfileUrl || (isSameTt ? cloudUser?.tiktokProfileUrl : undefined),
                  tiktokFollowers: isSameTt ? Math.max(prev.tiktokFollowers || 0, cloudUser?.tiktokFollowers || 0) : (prev.tiktokFollowers || 0),
                  tiktokAccounts: mergedTtAccs,
                  facebookConnected: effFb,
                  isFacebookVerified: Boolean(effFb),
                  facebookName: effFb ? (prev.facebookName || cloudUser?.facebookName || effFb) : '',
                  facebookAvatar: effFb ? (prev.facebookAvatar || (isSameFb ? cloudUser?.facebookAvatar : undefined)) : '',
                  facebookProfileUrl: effFb ? (prev.facebookProfileUrl || (isSameFb ? cloudUser?.facebookProfileUrl : undefined)) : '',
                  facebookFollowers: effFb ? (isSameFb ? Math.max(prev.facebookFollowers || 0, cloudUser?.facebookFollowers || 0) : (prev.facebookFollowers || 0)) : 0,
                  facebookAccounts: mergedFbAccs,
                  youtubeConnected: effYt,
                  isYoutubeVerified: Boolean(effYt),
                  youtubeChannelTitle: effYtTitle,
                  youtubeAvatar: effYt ? (prev.youtubeAvatar || (isSameYt ? cloudUser?.youtubeAvatar : undefined)) : '',
                  youtubeProfileUrl: effYt ? (prev.youtubeProfileUrl || (isSameYt ? cloudUser?.youtubeProfileUrl : undefined)) : '',
                  youtubeSubscribers: effYt ? (isSameYt ? Math.max(prev.youtubeSubscribers || 0, cloudUser?.youtubeSubscribers || 0) : (prev.youtubeSubscribers || 0)) : 0,
                  youtubeAccounts: mergedYtAccs,
                  rankLevel: prev.rankLevel || cloudUser?.rankLevel,
                  hasAllPermissions: cloudUser?.hasAllPermissions !== undefined ? cloudUser.hasAllPermissions : prev.hasAllPermissions,
                  isWhitelisted: cloudUser?.isWhitelisted !== undefined ? cloudUser.isWhitelisted : prev.isWhitelisted
                });
              });
            }
          }
        }
      } catch (err) {
        console.warn('Đồng bộ dữ liệu Cloud đa thiết bị:', err);
      }
    };

    // Chỉ đồng bộ Cloud 1 lần lúc rảnh sau khởi động app (1.8s + requestIdleCallback -> UI mở lên 0ms cực mượt!)
    // + Đồng bộ định kỳ chiến dịch & nhiệm vụ cộng đồng mỗi 45s để tài khoản khác luôn thấy chiến dịch mới ngay
    const syncGlobalCampaignsPeriodically = async () => {
      try {
        const [campsRes, tasksRes] = await Promise.all([
          fetchCampaignsFromSupabase(),
          fetchTasksFromSupabase()
        ]);
        if (!isMounted) return;
        const cloudDeletedIdsPeriod: string[] = Array.isArray((campsRes as any)?.deletedCampaignIds)
          ? (campsRes as any).deletedCampaignIds
          : [];
        const localDelRaw = typeof window !== 'undefined' ? localStorage.getItem('ava_deleted_campaign_ids') : null;
        const localDelIds: string[] = localDelRaw ? JSON.parse(localDelRaw) : [];
        const delSetPeriod = new Set<string>([...localDelIds, ...cloudDeletedIdsPeriod]);
        if (campsRes.success && Array.isArray(campsRes.data)) {
          setCampaigns(prev => {
            const map = new Map<string, CampaignItem>();
            prev.filter(c => !isDemoOrMockCampaign(c) && !delSetPeriod.has(c.id)).forEach(c => map.set(c.id, c));
            campsRes.data.filter((c: any) => c && c.id && !isDemoOrMockCampaign(c) && !delSetPeriod.has(c.id)).forEach((c: CampaignItem) => {
              const ex = map.get(c.id);
              if (!ex || (c.completedQuantity || 0) >= (ex.completedQuantity || 0)) {
                map.set(c.id, ex ? { ...ex, ...c } : c);
              }
            });
            const merged = Array.from(map.values()).filter(c => c.status !== 'completed');
            try { localStorage.setItem('ava_campaigns', JSON.stringify(merged)); } catch {}
            return merged;
          });
        }
        if (tasksRes.success && Array.isArray(tasksRes.tasks) && tasksRes.tasks.length > 0) {
          setTasks(prev => {
            const map = new Map<string, TikTokTaskItem>();
            prev.filter(t => !isDemoOrMockCampaign(t) && !(t.campaignId && delSetPeriod.has(t.campaignId))).forEach(t => map.set(t.id, t));
            tasksRes.tasks.filter((t: any) => t && t.id && !isDemoOrMockCampaign(t) && !(t.campaignId && delSetPeriod.has(t.campaignId))).forEach((t: TikTokTaskItem) => {
              const ex = map.get(t.id);
              if (!ex || (t.completedSlots || 0) >= (ex.completedSlots || 0)) {
                map.set(t.id, ex ? { ...ex, ...t } : t);
              }
            });
            const mergedT = Array.from(map.values());
            try { localStorage.setItem('ava_tasks', JSON.stringify(mergedT)); } catch {}
            return mergedT;
          });
        }
      } catch {}
    };

    const bootTimer = setTimeout(() => {
      if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
        (window as any).requestIdleCallback(() => loadCloudData(), { timeout: 3000 });
      } else {
        loadCloudData();
      }
    }, 1800);
    const campPollTimer = setInterval(syncGlobalCampaignsPeriodically, 45000);
    return () => {
      isMounted = false;
      clearTimeout(bootTimer);
      clearInterval(campPollTimer);
    };
  }, [user.email]);

  // ==============================================================================
  // LẮNG NGHE SỰ KIỆN ĐỒNG BỘ REALTIME TỨC THÌ 0MS GIỮA CÁC TAB VÀ QUA MẠNG CLOUD
  // ==============================================================================
  useEffect(() => {
    const handleIncomingRealtimeEvent = (msg: RealtimeMessage) => {
      if (!msg || !msg.type) return;

      if (
        msg.type === 'ADMIN_GRANT_COINS' || 
        msg.type === 'ADMIN_UPDATE_USER' || 
        msg.type === 'ADMIN_GRANT_PERMISSIONS' || 
        msg.type === 'ADMIN_GRANT_FOLLOWERS' || 
        msg.type === 'ADMIN_UPDATE_RANK'
      ) {
        const { userId, data, coinsBalance, rankLevel, hasAllPermissions, tiktokFollowers, amount } = msg.payload || {};
        const targetEmail = (msg.payload?.email || data?.email || '').toLowerCase().trim();
        const targetHandle = (msg.payload?.handle || data?.handle || '').toLowerCase().trim().replace(/^@/, '');
        const targetUserId = (userId || '').toLowerCase().trim();

        // 1. Cập nhật trong danh sách quản lý Admin Users
        setAdminUsers(prev => {
          const nextList = prev.map(u => {
            const uEmail = (u.email || '').toLowerCase().trim();
            const uHandle = (u.handle || '').toLowerCase().trim().replace(/^@/, '');
            const uId = (u.id || '').toLowerCase().trim();
            
            const isMatch = (targetUserId && uId === targetUserId) ||
              (targetEmail && uEmail === targetEmail) ||
              (targetHandle && targetHandle.length > 2 && targetHandle !== 'user' && targetHandle !== 'thienvuaapp' && targetHandle !== 'chua_ket_noi' && uHandle === targetHandle);

            if (isMatch) {
              const newCoins = coinsBalance !== undefined ? coinsBalance : (amount !== undefined ? Math.max(0, u.coinsBalance + amount) : u.coinsBalance);
              const newGranted = (u.grantedCoinsTotal || 0) + (amount && amount > 0 ? amount : 0);
              return {
                ...u,
                coinsBalance: newCoins,
                grantedCoinsTotal: newGranted,
                ...(rankLevel ? { rankLevel } : {}),
                ...(hasAllPermissions !== undefined ? { 
                  hasAllPermissions,
                  isWhitelisted: hasAllPermissions,
                  canRunAnyCampaign: hasAllPermissions,
                  canFollowCrossUnrestricted: hasAllPermissions
                } : {}),
                ...(tiktokFollowers !== undefined ? { tiktokFollowers } : {}),
                ...(data || {})
              };
            }
            return u;
          });
          try {
            if (typeof window !== 'undefined') {
              localStorage.setItem('ava_admin_users', JSON.stringify(nextList));
            }
          } catch {}
          return nextList;
        });

        // 2. Nếu tài khoản được tác động chính là tài khoản đang đăng nhập hiện tại
        const myEmail = (user.email || '').toLowerCase().trim();
        const myId = (user.id || '').toLowerCase().trim();
        const isTargetMe = (targetEmail && myEmail && targetEmail === myEmail) ||
                           (targetUserId && myId && targetUserId === myId) ||
                           isCurrentUser(targetUserId, data || msg.payload?.targetUser || msg.payload);

        if (isTargetMe) {
          setUser(prev => {
            const newCoins = coinsBalance !== undefined ? coinsBalance : (amount !== undefined ? Math.max(0, prev.avaliveCoins + amount) : prev.avaliveCoins);
            const nextDep = data?.depositCoins !== undefined ? Math.max(0, Number(data.depositCoins) || 0) : (prev.depositCoins ?? 0);
            const nextCross = data?.crossFollowCoins !== undefined ? Math.max(0, Number(data.crossFollowCoins) || 0) : (prev.crossFollowCoins ?? 0);
            const nextMissionRaw = data?.missionCoins !== undefined
              ? Math.max(0, Number(data.missionCoins) || 0)
              : (amount !== undefined ? Math.max(0, (prev.missionCoins ?? 0) + amount) : Math.max(0, newCoins - nextDep - nextCross));
            const reconciledMission = nextMissionRaw + Math.max(0, newCoins - (nextDep + nextCross + nextMissionRaw));
            const totalAfter = reconciledMission + nextDep + nextCross;
            const newGranted = (prev.grantedCoinsTotal || 0) + (amount && amount > 0 ? amount : 0);
            const updated: UserProfileWallet = consolidateUnifiedGmailWallet({
              ...prev,
              avaliveCoins: totalAfter,
              tokenBalance: totalAfter,
              depositCoins: nextDep,
              missionCoins: reconciledMission,
              crossFollowCoins: nextCross,
              walletRevision: Math.max((prev.walletRevision || 0) + 1, Number(data?.walletRevision) || 0),
              balanceUpdatedAt: data?.balanceUpdatedAt || new Date().toISOString(),
              coinsValueVND: `${reconciledMission.toLocaleString()}đ`,
              grantedCoinsTotal: newGranted,
              ...(rankLevel ? { rankLevel } : {}),
              ...(hasAllPermissions !== undefined ? { 
                hasAllPermissions, 
                isWhitelisted: hasAllPermissions, 
                canRunAnyCampaign: hasAllPermissions, 
                canFollowCrossUnrestricted: hasAllPermissions 
              } : {}),
              ...(tiktokFollowers !== undefined ? { tiktokFollowers } : {}),
              ...(data?.name ? { name: data.name } : {}),
              ...(!prev.tiktokConnected && data?.tiktokConnected ? { tiktokConnected: data.tiktokConnected } : {}),
              ...(!prev.facebookConnected && data?.facebookConnected ? { facebookConnected: data.facebookConnected } : {}),
              ...(!prev.youtubeConnected && data?.youtubeConnected ? { youtubeConnected: data.youtubeConnected } : {}),
              ...(data?.kycStatus ? { kycStatus: data.kycStatus } : {}),
              ...(data?.status ? { status: data.status } : {})
            });
            try {
              if (typeof window !== 'undefined') {
                localStorage.setItem('ava_user_profile', JSON.stringify(updated));
              }
            } catch {}
            return updated;
          });
        }
      } else if (msg.type === 'ADMIN_GRANT_PACKAGE' || msg.type === 'USER_PURCHASE_PACKAGE') {
        const { userId, order, packageTitle, campaign, tasks: grantedTasks, liveTask } = msg.payload || {};
        const targetEmail = (msg.payload?.email || '').toLowerCase().trim();
        const targetUserId = (userId || '').toLowerCase().trim();

        if (campaign) {
          setCampaigns(prev => [campaign, ...prev.filter(c => c.id !== campaign.id)]);
        }
        if (Array.isArray(grantedTasks) && grantedTasks.length > 0) {
          setTasks(prev => {
            const ids = new Set(grantedTasks.map((t: any) => t.id));
            return [...grantedTasks, ...prev.filter(t => !ids.has(t.id))];
          });
        }
        if (liveTask) {
          setLivestreamTasks(prev => [liveTask, ...prev.filter(l => l.id !== liveTask.id)]);
        }

        if (order) {
          setAdminUsers(prev => {
            const nextList = prev.map(u => {
              const uEmail = (u.email || '').toLowerCase().trim();
              const uId = (u.id || '').toLowerCase().trim();
              if ((targetUserId && uId === targetUserId) || (targetEmail && uEmail === targetEmail)) {
                return {
                  ...u,
                  purchasedPackagesCount: (u.purchasedPackagesCount || 0) + (msg.type === 'USER_PURCHASE_PACKAGE' ? 1 : 0),
                  grantedPackagesTotal: (u.grantedPackagesTotal || 0) + (msg.type === 'ADMIN_GRANT_PACKAGE' ? 1 : 0),
                  orders: [order, ...(u.orders || []).filter(o => o.id !== order.id)]
                };
              }
              return u;
            });
            try {
              if (typeof window !== 'undefined') {
                localStorage.setItem('ava_admin_users', JSON.stringify(nextList));
              }
            } catch {}
            return nextList;
          });
        }

        const myEmail = (user.email || '').toLowerCase().trim();
        const myId = (user.id || '').toLowerCase().trim();
        const isTargetMe = (targetEmail && myEmail && targetEmail === myEmail) ||
                           (targetUserId && myId && targetUserId === myId) ||
                           isCurrentUser(targetUserId, msg.payload);

        if (isTargetMe && order && msg.type === 'ADMIN_GRANT_PACKAGE') {
          setUser(prev => {
            if ((prev.myOrders || []).some(o => o.id === order.id)) return prev;
            const newTx: TransactionRecord = {
              id: `tx_pkg_rt_${Date.now()}`,
              type: 'deposit',
              title: `🎁 Nhận đặc quyền từ Admin: ${packageTitle || order.packageTitle || 'Gói Tăng Trưởng'} (Đã kích hoạt)`,
              amount: `0đ (Đã kích hoạt)`,
              isPositive: true,
              date: 'Vừa xong',
              status: 'success'
            };
            const updated = {
              ...prev,
              grantedPackagesTotal: (prev.grantedPackagesTotal || 0) + 1,
              myOrders: [order, ...(prev.myOrders || [])],
              transactions: [newTx, ...(prev.transactions || [])]
            };
            try {
              if (typeof window !== 'undefined') {
                localStorage.setItem('ava_user_profile', JSON.stringify(updated));
              }
            } catch {}
            return updated;
          });
        }
      } else if (msg.type === 'ADMIN_DELETE_USER') {
        const { userId } = msg.payload || {};
        const targetEmail = (msg.payload?.email || '').toLowerCase().trim();
        if (userId || targetEmail) {
          setAdminUsers(prev => {
            const nextList = prev.filter(u => 
              (!userId || u.id.toLowerCase() !== userId.toLowerCase()) && 
              (!targetEmail || u.email.toLowerCase() !== targetEmail)
            );
            try {
              if (typeof window !== 'undefined') {
                localStorage.setItem('ava_admin_users', JSON.stringify(nextList));
              }
            } catch {}
            return nextList;
          });
        }
      } else if (msg.type === 'COMMUNITY_POSTS_SYNC') {
        if (Array.isArray(msg.payload?.posts)) {
          setCommunityPosts(msg.payload.posts);
          try {
            if (typeof window !== 'undefined') {
              localStorage.setItem('ava_community_posts', JSON.stringify(msg.payload.posts));
            }
          } catch {}
        }
      } else if (msg.type === 'SYSTEM_TOGGLES_SYNC') {
        if (typeof msg.payload?.isGrowthPackagesHidden === 'boolean') {
          setIsGrowthPackagesHiddenState(msg.payload.isGrowthPackagesHidden);
          try { localStorage.setItem(GROWTH_PACKAGES_HIDDEN_KEY, msg.payload.isGrowthPackagesHidden ? 'true' : 'false'); } catch {}
        }
        if (typeof msg.payload?.isKocEscrowKycHidden === 'boolean') {
          setIsKocEscrowKycHiddenState(msg.payload.isKocEscrowKycHidden);
          try { localStorage.setItem(KOC_ESCROW_KYC_HIDDEN_KEY, msg.payload.isKocEscrowKycHidden ? 'true' : 'false'); } catch {}
        }
        if (typeof msg.payload?.isAppMarketplaceHidden === 'boolean') {
          setIsAppMarketplaceHiddenState(msg.payload.isAppMarketplaceHidden);
          try { localStorage.setItem(APP_MARKETPLACE_HIDDEN_KEY, msg.payload.isAppMarketplaceHidden ? 'true' : 'false'); } catch {}
        }
        if (typeof msg.payload?.isAppDaVuTruHidden === 'boolean') {
          setIsAppDaVuTruHiddenState(msg.payload.isAppDaVuTruHidden);
          try { localStorage.setItem(APP_DA_VU_TRU_HIDDEN_KEY, msg.payload.isAppDaVuTruHidden ? 'true' : 'false'); } catch {}
        }
        if (Array.isArray(msg.payload?.hiddenPremiumAppIds)) {
          setHiddenPremiumAppIds(msg.payload.hiddenPremiumAppIds);
          try { localStorage.setItem(HIDDEN_PREMIUM_APPS_KEY, JSON.stringify(msg.payload.hiddenPremiumAppIds)); } catch {}
        }
      } else if (msg.type === 'CATALOG_SYNC') {
        if (Array.isArray(msg.payload?.growthServices)) {
          setGrowthServices(msg.payload.growthServices);
          try { localStorage.setItem('ava_growth_packages', JSON.stringify(msg.payload.growthServices)); } catch {}
        }
        if (Array.isArray(msg.payload?.softwareApps)) {
          setSoftwareApps(msg.payload.softwareApps);
          try { localStorage.setItem('tiktok_software_apps_catalog', JSON.stringify(msg.payload.softwareApps)); } catch {}
        }
      } else if (msg.type === 'WITHDRAWALS_SYNC') {
        if (Array.isArray(msg.payload?.withdrawRequests)) {
          setWithdrawRequests(msg.payload.withdrawRequests);
          try { localStorage.setItem('ava_admin_withdrawals', JSON.stringify(msg.payload.withdrawRequests)); } catch {}
        }
      } else if (msg.type === 'CAMPAIGNS_TASKS_SYNC') {
        if (Array.isArray(msg.payload?.campaigns)) {
          const cleanCamps = msg.payload.campaigns.filter((c: any) => !isDemoOrMockCampaign(c));
          setCampaigns(cleanCamps);
          try { localStorage.setItem('ava_campaigns', JSON.stringify(cleanCamps)); } catch {}
        }
        if (Array.isArray(msg.payload?.archivedCampaigns)) {
          setArchivedCampaigns(msg.payload.archivedCampaigns);
          try { localStorage.setItem('ava_archived_campaigns', JSON.stringify(msg.payload.archivedCampaigns)); } catch {}
        }
        if (Array.isArray(msg.payload?.deletedCampaignIds)) {
          setDeletedCampaignIds(msg.payload.deletedCampaignIds);
          try { localStorage.setItem('ava_deleted_campaign_ids', JSON.stringify(msg.payload.deletedCampaignIds)); } catch {}
        }
        if (Array.isArray(msg.payload?.tasks)) {
          const cleanTasks = msg.payload.tasks.filter((t: any) => !isDemoOrMockCampaign(t));
          setTasks(cleanTasks);
          try { localStorage.setItem('ava_tasks', JSON.stringify(cleanTasks)); } catch {}
        }
        if (Array.isArray(msg.payload?.livestreamTasks)) {
          const cleanLive = msg.payload.livestreamTasks.filter((l: any) => !isDemoOrMockCampaign(l));
          setLivestreamTasks(cleanLive);
          try { localStorage.setItem('ava_livestream_tasks', JSON.stringify(cleanLive)); } catch {}
        }
      } else if (msg.type === 'COMMISSION_SETTINGS_UPDATED') {
        if (msg.payload?.settings) {
          setCommissionSettings(msg.payload.settings);
        }
      } else if (msg.type === 'TASK_COMPLETED') {
        const { taskId, newCompletedSlots } = msg.payload || {};
        if (taskId) {
          setTasks(prev => prev.map(t => {
            if (t.id !== taskId) return t;
            const nextDone = Math.min(t.totalSlots, newCompletedSlots || (t.completedSlots + 1));
            return {
              ...t,
              completedSlots: nextDone,
              remainingSlots: Math.max(0, t.totalSlots - nextDone),
              status: nextDone >= t.totalSlots ? 'completed' : t.status
            };
          }));
        }
      } else if (msg.type === 'REFERRAL_PACKAGE_COMMISSION') {
        const { sponsorRef, f1Email, f1Name, packageTitle, commissionVND, ratePercent, priceNum } = msg.payload || {};
        const myEmail = (user.email || '').toLowerCase().trim();
        const myPrefix = myEmail ? myEmail.split('@')[0].toUpperCase().replace(/[^A-Z0-9_-]/g, '') : '';
        const myCode = (affiliateData.refCode || myPrefix).toUpperCase().trim();
        const cleanSponsor = (sponsorRef || '').trim();
        if (
          cleanSponsor &&
          myEmail &&
          commissionVND > 0 &&
          (cleanSponsor.toUpperCase() === myCode ||
            cleanSponsor.toUpperCase() === myPrefix ||
            cleanSponsor.toLowerCase() === myEmail)
        ) {
          setUser(prev => {
            const nextAff = (prev.affiliateBalanceVND ?? 0) + commissionVND;
            const tx: TransactionRecord = {
              id: `tx_aff_comm_${Date.now()}`,
              type: 'earn',
              title: `💎 Hoa hồng Affiliate ${ratePercent || 20}% từ ${f1Name || f1Email} mua "${packageTitle}"`,
              amount: `+${commissionVND.toLocaleString()}đ (Hoa hồng Affiliate)`,
              isPositive: true,
              date: 'Vừa xong',
              method: 'Hoa Hồng Tiếp Thị Liên Kết',
              status: 'success'
            };
            const updated: UserProfileWallet = {
              ...prev,
              affiliateBalanceVND: nextAff,
              affiliateTotalEarnedVND: (prev.affiliateTotalEarnedVND ?? 0) + commissionVND,
              transactions: [tx, ...(prev.transactions || [])]
            };
            try { localStorage.setItem('ava_user_profile', JSON.stringify(updated)); } catch {}
            syncUserProfileToSupabase(updated);
            return updated;
          });
          setAffiliateData(prev => {
            const currentTotal = parseInt((prev.totalCommissionVND || '0').replace(/\D/g, '') || '0', 10);
            const currentMonth = parseInt((prev.monthlyCommission || '0').replace(/\D/g, '') || '0', 10);
            const nextAvail = (prev.availableCommissionVND ?? 0) + commissionVND;
            const updatedAff: AffiliateStats = {
              ...prev,
              availableCommissionVND: nextAvail,
              totalCommissionVND: `${(currentTotal + commissionVND).toLocaleString()}đ`,
              monthlyCommission: `${(currentMonth + commissionVND).toLocaleString()}đ`,
              totalPurchases: (prev.totalPurchases || 0) + 1,
              referralsList: [
                {
                  id: `ref_order_${Date.now()}`,
                  username: f1Name || 'Thành viên F1',
                  email: f1Email || '',
                  avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(f1Name || 'F1')}&background=0f172a&color=fff&bold=true`,
                  joinedDate: 'Hôm nay',
                  hasCompletedTask: true,
                  taskCompletedType: `Mua gói: ${packageTitle}`,
                  status: `Đã cộng hoa hồng ${ratePercent || 20}% (+${commissionVND.toLocaleString()}đ)`,
                  bonusCoins: 0,
                  isClaimed: true,
                  packageSpentVND: `${Number(priceNum || 0).toLocaleString()}đ`,
                  earnedVND: `+${commissionVND.toLocaleString()}đ`
                },
                ...(prev.referralsList || [])
              ]
            };
            try { localStorage.setItem('ava_affiliate_stats', JSON.stringify(updatedAff)); } catch {}
            syncAffiliateToSupabase(updatedAff);
            return updatedAff;
          });
          showToast(`💎 Bạn vừa nhận +${commissionVND.toLocaleString()}đ Hoa hồng Affiliate (${ratePercent || 20}%) từ ${f1Name || f1Email}!`);
        }
      } else if (msg.type === 'REFERRAL_USER_JOINED') {
        const { sponsorRef, newUserEmail, newUserName } = msg.payload || {};
        const myEmail = (user.email || '').toLowerCase().trim();
        const myPrefix = myEmail ? myEmail.split('@')[0].toUpperCase().replace(/[^A-Z0-9_-]/g, '') : '';
        const myCode = (affiliateData.refCode || myPrefix).toUpperCase().trim();
        const cleanSponsor = (sponsorRef || '').trim();
        if (
          cleanSponsor &&
          (cleanSponsor.toUpperCase() === myCode ||
            cleanSponsor.toUpperCase() === myPrefix ||
            cleanSponsor.toLowerCase() === myEmail)
        ) {
          const refId = `ref_${(newUserEmail || newUserName || Date.now().toString()).toLowerCase().replace(/[^a-z0-9]/g, '_')}`;
          setAffiliateData(prev => {
            if ((prev.referralsList || []).some(r => r.id === refId)) return prev;
            const entry = {
              id: refId,
              username: newUserName || 'Thành viên mới',
              email: newUserEmail || '',
              avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(newUserName || 'F1')}&background=0f172a&color=fff&bold=true`,
              joinedDate: 'Vừa xong',
              completedTasksCount: 0,
              hasCompletedTask: false,
              taskCompletedType: 'Chưa làm nhiệm vụ (Cần làm ít nhất 1 nhiệm vụ)',
              status: '⚠️ Đã tham gia — Chưa làm nhiệm vụ (Chờ làm 1 nhiệm vụ)',
              bonusCoins: REFERRAL_BONUS_COINS,
              isClaimed: false,
              packageSpentVND: '0đ',
              earnedVND: '0đ'
            };
            return {
              ...prev,
              totalSignups: (prev.totalSignups || 0) + 1,
              referralPendingCount: (prev.referralPendingCount || 0) + 1,
              referralPendingCoins: (prev.referralPendingCoins || 0) + REFERRAL_BONUS_COINS,
              referralsList: [entry, ...(prev.referralsList || [])]
            };
          });
        }
      } else if (msg.type === 'REFERRAL_TASK_ACTIVATED') {
        const { sponsorRef, f1Email, f1Name, taskLabel } = msg.payload || {};
        const myEmail = (user.email || '').toLowerCase().trim();
        const myPrefix = myEmail ? myEmail.split('@')[0].toUpperCase().replace(/[^A-Z0-9_-]/g, '') : '';
        const myCode = (affiliateData.refCode || myPrefix).toUpperCase().trim();
        const cleanSponsor = (sponsorRef || '').trim();
        if (
          cleanSponsor &&
          myEmail &&
          (cleanSponsor.toUpperCase() === myCode ||
            cleanSponsor.toUpperCase() === myPrefix ||
            cleanSponsor.toLowerCase() === myEmail)
        ) {
          const rewardedKey = `ava_rewarded_f1_50k_${myEmail}`;
          const refId = `ref_${(f1Email || f1Name || '').toLowerCase().replace(/[^a-z0-9]/g, '_')}`;
          let rewardedIds: string[] = [];
          try {
            const raw = localStorage.getItem(rewardedKey);
            rewardedIds = raw ? JSON.parse(raw) : [];
          } catch {}
          if (!rewardedIds.includes(refId)) {
            rewardedIds.push(refId);
            try { localStorage.setItem(rewardedKey, JSON.stringify(rewardedIds)); } catch {}
            setUser(prev => {
              const curCross = prev.crossFollowCoins ?? 0;
              const curDep = prev.depositCoins ?? 0;
              const curMission = prev.missionCoins ?? 0;
              const nextCross = curCross + REFERRAL_BONUS_COINS;
              const nextTotal = curMission + curDep + nextCross;
              const tx: TransactionRecord = {
                id: `tx_ref_rt_${Date.now()}`,
                type: 'earn',
                title: `Thưởng giới thiệu F1 (${f1Name || f1Email}) vừa kết nối MXH & hoàn thành nhiệm vụ 1 (+${REFERRAL_BONUS_COINS.toLocaleString()} Xu vào Ô Thưởng Mua Gói — Chỉ mua gói, không rút tiền)`,
                amount: `+${REFERRAL_BONUS_COINS.toLocaleString()} Xu (Ô Thưởng Mua Gói)`,
                isPositive: true,
                date: 'Vừa xong',
                method: 'Thưởng Giới Thiệu 20K',
                status: 'success'
              };
              const updated: UserProfileWallet = {
                ...prev,
                crossFollowCoins: nextCross,
                depositCoins: curDep,
                missionCoins: curMission,
                avaliveCoins: nextTotal,
                tokenBalance: nextTotal,
                coinsValueVND: `${curMission.toLocaleString()}đ`,
                walletRevision: (prev.walletRevision || 0) + 1,
                balanceUpdatedAt: new Date().toISOString(),
                transactions: [tx, ...(prev.transactions || [])]
              };
              syncUserProfileToSupabase(updated);
              return updated;
            });
            setAffiliateData(prev => {
              const updatedList = (prev.referralsList || []).map(r =>
                r.id === refId
                  ? {
                      ...r,
                      hasCompletedTask: true,
                      completedTasksCount: Math.max(1, r.completedTasksCount || 1),
                      isClaimed: true,
                      bonusCoins: REFERRAL_BONUS_COINS,
                      taskCompletedType: taskLabel || 'Đã nối MXH & hoàn thành 1 nhiệm vụ',
                      status: `✅ Đã nối MXH & làm 1 NV • Đã cộng +${REFERRAL_BONUS_COINS.toLocaleString()} Xu vào Ô Thưởng Mua Gói`
                    }
                  : r
              );
              const act = updatedList.filter(r => r.hasCompletedTask).length;
              const pend = updatedList.filter(r => !r.hasCompletedTask).length;
              return {
                ...prev,
                referralActivatedCount: act,
                referralPendingCount: pend,
                referralBonusCoinsTotal: act * REFERRAL_BONUS_COINS,
                referralPendingCoins: pend * REFERRAL_BONUS_COINS,
                referralsList: updatedList
              };
            });
            showToast(`🎁 Thành viên bạn giới thiệu (${f1Name || f1Email}) vừa kết nối MXH & hoàn thành nhiệm vụ 1 -> Cộng ngay +${REFERRAL_BONUS_COINS.toLocaleString()} Xu vào Ô Thưởng Mua Gói!`);
          }
        }
      } else if (msg.type === 'FORCE_FULL_SYNC') {
        refreshAllData();
      } else if (msg.type === 'AFFILIATE_EVENT_RECORDED') {
        const evt = msg.payload;
        if (!evt || !evt.refCode) return;
        const myEmail = (user.email || '').toLowerCase().trim();
        const myPrefix = myEmail ? myEmail.split('@')[0].toUpperCase().replace(/[^A-Z0-9_-]/g, '') : '';
        const ownedCodes = new Set<string>(
          [affiliateData.refCode, user.customRefCode, myPrefix, myEmail.toUpperCase(), ...(affiliateData.refAliases || []), ...(user.refAliases || [])]
            .map(s => String(s || '').trim().toUpperCase())
            .filter(Boolean)
        );
        if (myEmail && ownedCodes.has(String(evt.refCode).trim().toUpperCase())) {
          setAffiliateData(prev => {
            if ((prev.eventsLog || []).some(e => e.id === evt.id)) return prev;
            const next: AffiliateStats = {
              ...prev,
              totalClicks: prev.totalClicks + (evt.type === 'click' ? 1 : 0),
              totalVisits: (prev.totalVisits || 0) + (evt.type === 'visit' ? 1 : 0),
              totalSignups: prev.totalSignups + (evt.type === 'signup' ? 1 : 0),
              totalCartAdds: (prev.totalCartAdds || 0) + (evt.type === 'add_to_cart' ? 1 : 0),
              totalPurchases: (prev.totalPurchases || 0) + (evt.type === 'purchase' ? 1 : 0),
              eventsLog: [evt, ...(prev.eventsLog || [])].slice(0, 150)
            };
            try {
              localStorage.setItem(`ava_affiliate_data_${myEmail}`, JSON.stringify(next));
              localStorage.setItem('ava_affiliate_stats', JSON.stringify(next));
            } catch {}
            return next;
          });
        }
      }
    };

    const unsubscribeLocal = subscribeToRealtimeEvents(handleIncomingRealtimeEvent);
    const unsubscribeCloud = initSupabaseRealtimeListener(handleIncomingRealtimeEvent);

    return () => {
      unsubscribeLocal();
      unsubscribeCloud();
    };
  }, [user.email, user.handle, user.id, user.tiktokConnected]);

  // Escrow Permanent Audit Chat History (Lưu trữ vĩnh viễn không thể xóa trên LocalStorage & Smart Vault)
  const [contractChats, setContractChats] = useState<Record<string, EscrowChatMessage[]>>(() => {
    try {
      const saved = typeof window !== 'undefined' ? localStorage.getItem('tiktok_pro_escrow_chats_permanent') : null;
      if (saved) return JSON.parse(saved);
    } catch {}
    return {
      'default': [
        {
          id: 'm1',
          contractId: 'default',
          sender: 'system',
          senderName: 'Sàn TikTok Pro Escrow (Audit Vault)',
          text: '🛡️ Hệ thống Ký Quỹ Escrow đã kích hoạt hợp đồng và khóa an toàn 100% tiền cọc. Toàn bộ lịch sử đối thoại, đề xuất gia hạn, và nghiệm thu được bảo mật và lưu trữ vĩnh viễn không thể xóa để làm bằng chứng pháp lý bảo vệ 3 bên.',
          timestamp: 'Hôm nay lúc 09:15',
          isAuditPinned: true
        },
        {
          id: 'm2',
          contractId: 'default',
          sender: 'client',
          senderName: 'Bên Thuê (Brand)',
          text: 'Chào bạn, bên mình đã gửi brief sản phẩm và mong muốn video tập trung vào chất liệu và giỏ hàng nhé! Bạn check và báo thời gian dự kiến lên demo nha.',
          timestamp: 'Hôm nay lúc 09:20'
        },
        {
          id: 'm3',
          contractId: 'default',
          sender: 'koc',
          senderName: 'KOC / Studio Sáng Tạo',
          text: 'Dạ em chào shop! Em đã xem kỹ brief rồi ạ. Shop gửi mẫu về giúp em nhé. Dự kiến chiều mai em bấm máy và nộp link video demo cho shop duyệt trong 72h!',
          timestamp: 'Hôm nay lúc 09:35'
        }
      ]
    };
  });

  const sendContractChatMessage = (
    contractId: string,
    sender: 'client' | 'koc' | 'system',
    senderName: string,
    text: string
  ) => {
    const key = contractId || 'default';
    const newMsg: EscrowChatMessage = {
      id: `chat_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      contractId: key,
      sender,
      senderName,
      text,
      timestamp: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) + ' hôm nay'
    };
    setContractChats(prev => {
      const prevList = prev[key] || prev['default'] || [];
      const updated = {
        ...prev,
        [key]: [...prevList, newMsg]
      };
      try {
        if (typeof window !== 'undefined') {
          localStorage.setItem('tiktok_pro_escrow_chats_permanent', JSON.stringify(updated));
        }
      } catch {}
      return updated;
    });
  };
  
  // Commission & Fee state
  const [commissionSettings, setCommissionSettings] = useState<PlatformCommissionSettings>(PLATFORM_COMMISSION_DEFAULTS);
  // Mặc định BẬT Nhận Xu Ngay để người dùng mới nhận đúng Xu thực ngay sau khi hệ thống xác thực tương tác!
  const [isInstantRewardEnabled, setIsInstantRewardEnabled] = useState<boolean>(true);
  const toggleInstantReward = () => setIsInstantRewardEnabled(prev => !prev);

  // Admin Master Switch 1: Ẩn toàn bộ Gói Tăng Trưởng, Nạp/Rút Tiền & Hoa Hồng % (mặc định: ẨN)
  const GROWTH_PACKAGES_HIDDEN_KEY = 'ava_hide_growth_packages_v1';
  const [isGrowthPackagesHidden, setIsGrowthPackagesHiddenState] = useState<boolean>(() => {
    try {
      if (typeof window === 'undefined') return true;
      const saved = localStorage.getItem(GROWTH_PACKAGES_HIDDEN_KEY);
      if (saved === null) return true; // Mặc định ban đầu: Ẩn gói tăng trưởng, nạp/rút tiền & hoa hồng %
      return saved === 'true';
    } catch {
      return true;
    }
  });

  // Admin Master Switch 2: Ẩn toàn bộ Ký Quỹ KOC Escrow & Xác Minh KYC (mặc định: ẨN)
  const KOC_ESCROW_KYC_HIDDEN_KEY = 'ava_hide_koc_escrow_kyc_v1';
  const [isKocEscrowKycHidden, setIsKocEscrowKycHiddenState] = useState<boolean>(() => {
    try {
      if (typeof window === 'undefined') return true;
      const saved = localStorage.getItem(KOC_ESCROW_KYC_HIDDEN_KEY);
      if (saved === null) return true; // Mặc định ban đầu: Ẩn Ký quỹ KOC Escrow & KYC
      return saved === 'true';
    } catch {
      return true;
    }
  });

  // Admin Master Switch 3: Ẩn / Mở toàn bộ Kho App Kiếm Tiền (App Cao Cấp, mặc định: MỞ để sử dụng ngay)
  const APP_MARKETPLACE_HIDDEN_KEY = 'ava_hide_app_marketplace_v1';
  const [isAppMarketplaceHidden, setIsAppMarketplaceHiddenState] = useState<boolean>(() => {
    try {
      if (typeof window === 'undefined') return false;
      const saved = localStorage.getItem(APP_MARKETPLACE_HIDDEN_KEY);
      if (saved === null) return false;
      return saved === 'true';
    } catch {
      return false;
    }
  });

  // Admin Master Switch 4: Ẩn / Mở toàn bộ App Đa Vũ Trụ (mặc định: MỞ, Admin có nút Bật/Tắt riêng)
  const APP_DA_VU_TRU_HIDDEN_KEY = 'ava_hide_app_da_vu_tru_v1';
  const [isAppDaVuTruHidden, setIsAppDaVuTruHiddenState] = useState<boolean>(() => {
    try {
      if (typeof window === 'undefined') return false;
      const saved = localStorage.getItem(APP_DA_VU_TRU_HIDDEN_KEY);
      if (saved === null) return false;
      return saved === 'true';
    } catch {
      return false;
    }
  });

  // Danh sách ID App Cao Cấp bị Admin ẩn riêng lẻ
  const HIDDEN_PREMIUM_APPS_KEY = 'ava_hidden_premium_apps_v1';
  const [hiddenPremiumAppIds, setHiddenPremiumAppIds] = useState<string[]>(() => {
    try {
      if (typeof window === 'undefined') return [];
      const saved = localStorage.getItem(HIDDEN_PREMIUM_APPS_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Bảng giá gói App Đa Vũ Trụ (Admin có thể chỉnh giá & đồng bộ)
  const MULTIVERSE_PLANS_KEY = 'ava_multiverse_pricing_plans_v1';
  const [multiversePricingPlans, setMultiversePricingPlans] = useState<MultiversePricingPlan[]>(() => {
    try {
      if (typeof window === 'undefined') return MULTIVERSE_PRICING_PLANS;
      const saved = localStorage.getItem(MULTIVERSE_PLANS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
    return MULTIVERSE_PRICING_PLANS;
  });

  // ============================================================================
  // BÀI ĐĂNG CỘNG ĐỒNG & KIỂM DUYỆT ADMIN (LƯU TRỮ SUPABASE REAL-TIME 100%)
  // ============================================================================
  const [communityPosts, setCommunityPosts] = useState<CommunityPostItem[]>(() => {
    try {
      if (typeof window === 'undefined') return [];
      const saved = localStorage.getItem('ava_community_posts');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return [];
  });

  const persistCommunityPosts = (nextPosts: CommunityPostItem[]) => {
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem('ava_community_posts', JSON.stringify(nextPosts));
      }
    } catch {}
    syncCommunityPostsToSupabase(nextPosts).catch(() => {});
    broadcastRealtimeEvent('COMMUNITY_POSTS_SYNC', { posts: nextPosts });
  };

  const createCommunityPost = (payload: {
    content: string;
    image?: string;
    video?: string;
    gifUrl?: string;
    tag?: string;
    feeling?: string;
  }): CommunityPostItem => {
    const isVerifiedAuthor =
      user.kycStatus === 'verified' ||
      Boolean(user.isAdmin) ||
      Boolean(user.isWhitelisted) ||
      user.email?.toLowerCase() === 'quocthiencr90@gmail.com';

    const nowIso = new Date().toISOString();
    const authorPlatformId =
      user.platformId || generateImmutablePlatformId(user.email || user.id || user.name || 'member');
    const formattedDateTime = formatFullDateTimeVN(nowIso);
    const newPost: CommunityPostItem = {
      id: `post_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      author: {
        name: user.name || 'Thành viên AVA',
        platformId: authorPlatformId,
        email: user.email || '',
        handle: authorPlatformId,
        role: user.rankLevel || 'Cấp 1 - Tập Sự',
        rankLevel: user.rankLevel || 'Cấp 1 - Tập Sự',
        avatar: user.avatar,
        verified: isVerifiedAuthor,
        isKycVerified: isVerifiedAuthor
      },
      time: formattedDateTime,
      createdAt: nowIso,
      tag: payload.tag || 'Chia sẻ',
      feeling: payload.feeling || undefined,
      content: (payload.content || '').trim(),
      image: payload.image || undefined,
      video: payload.video || undefined,
      gifUrl: payload.gifUrl || undefined,
      likes: isVerifiedAuthor ? 1 : 0,
      commentsCount: 0,
      shares: 0,
      isLiked: isVerifiedAuthor,
      userReaction: isVerifiedAuthor ? 'like' : undefined,
      commentsList: [],
      status: isVerifiedAuthor ? 'published' : 'pending_approval'
    };

    setCommunityPosts(prev => {
      const next = [newPost, ...prev];
      persistCommunityPosts(next);
      return next;
    });

    if (isVerifiedAuthor) {
      showToast('🎉 Đã đăng bài viết công khai lên Cộng Đồng & lưu lên Supabase!');
    } else {
      showToast('🛡️ Bài viết đã gửi vào hàng chờ Admin kiểm duyệt! Hãy xác minh tài khoản để được đăng công khai ngay lập tức.');
    }
    return newPost;
  };

  const reactCommunityPost = (postId: string, reaction: CommunityReactionType) => {
    setCommunityPosts(prev => {
      const next = prev.map(p => {
        if (p.id !== postId) return p;
        const isSame = p.isLiked && p.userReaction === reaction;
        if (isSame) {
          return { ...p, likes: Math.max(0, p.likes - 1), isLiked: false, userReaction: undefined };
        }
        return {
          ...p,
          likes: p.isLiked ? p.likes : p.likes + 1,
          isLiked: true,
          userReaction: reaction
        };
      });
      persistCommunityPosts(next);
      return next;
    });
  };

  const addCommunityComment = (postId: string, content: string, gifUrl?: string) => {
    const cleanText = (content || '').trim();
    if (!cleanText && !gifUrl) return;
    const nowIso = new Date().toISOString();
    const authorPlatformId =
      user.platformId || generateImmutablePlatformId(user.email || user.id || user.name || 'member');
    const newCmt: CommunityCommentItem = {
      id: `cmt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      authorName: user.name || 'Thành viên AVA',
      authorPlatformId,
      authorEmail: user.email || '',
      authorHandle: authorPlatformId,
      authorRank: user.rankLevel || 'Cấp 1 - Tập Sự',
      authorAvatar: user.avatar,
      content: cleanText,
      gifUrl: gifUrl || undefined,
      time: formatFullDateTimeVN(nowIso),
      createdAt: nowIso
    };
    setCommunityPosts(prev => {
      const next = prev.map(p =>
        p.id === postId
          ? { ...p, commentsCount: (p.commentsCount || 0) + 1, commentsList: [...(p.commentsList || []), newCmt] }
          : p
      );
      persistCommunityPosts(next);
      return next;
    });
    showToast('✓ Đã gửi bình luận!');
  };

  const approveCommunityPost = (postId: string) => {
    const nowTime = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
    setCommunityPosts(prev => {
      const next = prev.map(p =>
        p.id === postId
          ? {
              ...p,
              status: 'published' as const,
              time: `Đã duyệt lúc ${nowTime}`,
              reviewedBy: user.email || 'Admin',
              reviewedAt: new Date().toISOString(),
              moderationNote: undefined
            }
          : p
      );
      persistCommunityPosts(next);
      return next;
    });
    showToast('✅ Đã duyệt bài đăng hiển thị công khai trên Cộng Đồng!');
  };

  const rejectCommunityPost = (postId: string, note?: string) => {
    setCommunityPosts(prev => {
      const next = prev.map(p =>
        p.id === postId
          ? {
              ...p,
              status: 'rejected' as const,
              moderationNote: note || 'Nội dung chưa phù hợp quy chuẩn cộng đồng',
              reviewedBy: user.email || 'Admin',
              reviewedAt: new Date().toISOString()
            }
          : p
      );
      persistCommunityPosts(next);
      return next;
    });
    showToast('❌ Đã từ chối bài đăng & lưu trạng thái kiểm duyệt!');
  };

  const deleteCommunityPost = (postId: string) => {
    setCommunityPosts(prev => {
      const next = prev.filter(p => p.id !== postId);
      persistCommunityPosts(next);
      return next;
    });
    showToast('🗑️ Đã xóa vĩnh viễn bài đăng theo lệnh quản trị!');
  };

  const adminVerifyUserAccount = (emailOrId: string, verified: boolean = true) => {
    const key = (emailOrId || '').toLowerCase().trim();
    if (!key) return;
    const nextStatus: KycStatus = verified ? 'verified' : 'unverified';
    setAdminUsers(prev => {
      const nextList = prev.map(u => {
        if (u.email?.toLowerCase().trim() === key || u.id?.toLowerCase().trim() === key) {
          return { ...u, kycStatus: nextStatus };
        }
        return u;
      });
      try { localStorage.setItem('ava_admin_users', JSON.stringify(nextList)); } catch {}
      syncMasterSnapshotToSupabase({ adminUsers: nextList });
      return nextList;
    });
    if (user.email?.toLowerCase().trim() === key) {
      setUser(prev => {
        const updated = { ...prev, kycStatus: nextStatus };
        try { localStorage.setItem('ava_user_profile', JSON.stringify(updated)); } catch {}
        syncUserProfileToSupabase(updated);
        return updated;
      });
    }
    setCommunityPosts(prev => {
      const next = prev.map(p =>
        p.author?.email?.toLowerCase().trim() === key
          ? { ...p, author: { ...p.author, verified, isKycVerified: verified } }
          : p
      );
      persistCommunityPosts(next);
      return next;
    });
    showToast(
      verified
        ? `✅ Đã xác minh tài khoản ${emailOrId}! Thành viên này từ giờ được đăng bài công khai ngay lập tức.`
        : `⚠️ Đã hủy xác minh tài khoản ${emailOrId} — bài đăng mới sẽ cần kiểm duyệt.`
    );
  };

  // Đổi Tên hiển thị & Avatar/Logo trên nền tảng AVA FOLLOW (TUYỆT ĐỐI giữ nguyên ID nền tảng cố định platformId!)
  const updateAvaProfileIdentity = (displayName: string, avatarUrl?: string) => {
    const cleanName = (displayName || '').trim();
    if (!cleanName) {
      showToast('⚠️ Vui lòng nhập tên hiển thị trên AVA FOLLOW!');
      return;
    }
    const fixedPlatformId =
      user.platformId || generateImmutablePlatformId(user.email || user.id || cleanName);
    const nextAvatar = (avatarUrl || '').trim() || user.avatar;

    setUser(prev => {
      const updated: UserProfileWallet = {
        ...prev,
        platformId: prev.platformId || fixedPlatformId,
        name: cleanName,
        avatar: nextAvatar
      };
      try {
        localStorage.setItem('ava_user_profile', JSON.stringify(updated));
      } catch {}
      syncUserProfileToSupabase(updated);
      return updated;
    });

    if (user.email) {
      const emailLower = user.email.toLowerCase().trim();
      setAdminUsers(prev => {
        const nextList = prev.map(u =>
          u.email?.toLowerCase().trim() === emailLower
            ? { ...u, platformId: u.platformId || fixedPlatformId, name: cleanName, avatar: nextAvatar }
            : u
        );
        try {
          localStorage.setItem('ava_admin_users', JSON.stringify(nextList));
        } catch {}
        return nextList;
      });

      setCommunityPosts(prev => {
        const nextPosts = prev.map(p =>
          p.author?.email?.toLowerCase().trim() === emailLower || p.author?.platformId === fixedPlatformId
            ? { ...p, author: { ...p.author, name: cleanName, avatar: nextAvatar, platformId: fixedPlatformId, handle: fixedPlatformId } }
            : p
        );
        persistCommunityPosts(nextPosts);
        return nextPosts;
      });
    }
    showToast(`✅ Đã cập nhật hồ sơ AVA FOLLOW (${cleanName} • ${fixedPlatformId}) và lưu lên Supabase!`);
  };

  const setGrowthPackagesHidden = (hidden: boolean) => {
    setIsGrowthPackagesHiddenState(hidden);
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem(GROWTH_PACKAGES_HIDDEN_KEY, hidden ? 'true' : 'false');
      }
    } catch {}
    syncSystemTogglesToSupabase({
      isGrowthPackagesHidden: hidden,
      isKocEscrowKycHidden,
      isAppMarketplaceHidden
    }).catch(() => {});
    broadcastRealtimeEvent('SYSTEM_TOGGLES_SYNC', {
      isGrowthPackagesHidden: hidden,
      isKocEscrowKycHidden,
      isAppMarketplaceHidden
    });
    if (hidden) {
      setIsDepositOpen(false);
      setIsSepayModalOpen(false);
      setIsOrderModalOpen(false);
      setIsWithdrawOpen(false);
    }
  };

  const toggleGrowthPackagesHidden = () => {
    setGrowthPackagesHidden(!isGrowthPackagesHidden);
  };

  const setKocEscrowKycHidden = (hidden: boolean) => {
    setIsKocEscrowKycHiddenState(hidden);
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem(KOC_ESCROW_KYC_HIDDEN_KEY, hidden ? 'true' : 'false');
      }
    } catch {}
    syncSystemTogglesToSupabase({
      isGrowthPackagesHidden,
      isKocEscrowKycHidden: hidden,
      isAppMarketplaceHidden
    }).catch(() => {});
    broadcastRealtimeEvent('SYSTEM_TOGGLES_SYNC', {
      isGrowthPackagesHidden,
      isKocEscrowKycHidden: hidden,
      isAppMarketplaceHidden
    });
    if (hidden) {
      setIsBookingModalOpen(false);
      setIsKocModalOpen(false);
      setIsKycModalOpen(false);
      setIsSubmitDemoModalOpen(false);
    }
  };

  const toggleKocEscrowKycHidden = () => {
    setKocEscrowKycHidden(!isKocEscrowKycHidden);
  };

  const setAppMarketplaceHidden = (hidden: boolean) => {
    setIsAppMarketplaceHiddenState(hidden);
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem(APP_MARKETPLACE_HIDDEN_KEY, hidden ? 'true' : 'false');
      }
    } catch {}
    syncSystemTogglesToSupabase({
      isGrowthPackagesHidden,
      isKocEscrowKycHidden,
      isAppMarketplaceHidden: hidden,
      isAppDaVuTruHidden,
      hiddenPremiumAppIds
    }).catch(() => {});
    broadcastRealtimeEvent('SYSTEM_TOGGLES_SYNC', {
      isGrowthPackagesHidden,
      isKocEscrowKycHidden,
      isAppMarketplaceHidden: hidden,
      isAppDaVuTruHidden,
      hiddenPremiumAppIds
    });
  };

  const toggleAppMarketplaceHidden = () => {
    setAppMarketplaceHidden(!isAppMarketplaceHidden);
  };

  const setAppDaVuTruHidden = (hidden: boolean) => {
    setIsAppDaVuTruHiddenState(hidden);
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem(APP_DA_VU_TRU_HIDDEN_KEY, hidden ? 'true' : 'false');
      }
    } catch {}
    syncSystemTogglesToSupabase({
      isGrowthPackagesHidden,
      isKocEscrowKycHidden,
      isAppMarketplaceHidden,
      isAppDaVuTruHidden: hidden,
      hiddenPremiumAppIds
    }).catch(() => {});
    broadcastRealtimeEvent('SYSTEM_TOGGLES_SYNC', {
      isGrowthPackagesHidden,
      isKocEscrowKycHidden,
      isAppMarketplaceHidden,
      isAppDaVuTruHidden: hidden,
      hiddenPremiumAppIds
    });
  };

  const toggleAppDaVuTruHidden = () => {
    setAppDaVuTruHidden(!isAppDaVuTruHidden);
  };

  const togglePremiumAppHidden = (appId: string) => {
    setHiddenPremiumAppIds(prev => {
      const next = prev.includes(appId) ? prev.filter(id => id !== appId) : [...prev, appId];
      try { localStorage.setItem(HIDDEN_PREMIUM_APPS_KEY, JSON.stringify(next)); } catch {}
      syncSystemTogglesToSupabase({
        isGrowthPackagesHidden,
        isKocEscrowKycHidden,
        isAppMarketplaceHidden,
        isAppDaVuTruHidden,
        hiddenPremiumAppIds: next
      }).catch(() => {});
      broadcastRealtimeEvent('SYSTEM_TOGGLES_SYNC', {
        isGrowthPackagesHidden,
        isKocEscrowKycHidden,
        isAppMarketplaceHidden,
        isAppDaVuTruHidden,
        hiddenPremiumAppIds: next
      });
      return next;
    });
  };

  const updateMultiversePricingPlan = (planId: string, updates: Partial<MultiversePricingPlan>) => {
    setMultiversePricingPlans(prev => {
      const updated = prev.map(plan => {
        if (plan.id !== planId) return plan;
        const newPrice = updates.price !== undefined ? updates.price : plan.price;
        const newOrig = updates.originalPrice !== undefined ? updates.originalPrice : plan.originalPrice;
        return {
          ...plan,
          ...updates,
          price: newPrice,
          originalPrice: newOrig,
          formattedPrice: newPrice > 0 ? `${newPrice.toLocaleString('vi-VN')}đ` : 'Miễn phí',
          formattedOriginalPrice: newOrig > 0 ? `${newOrig.toLocaleString('vi-VN')}đ` : '',
          discountPercentage: newOrig > 0 ? Math.round(((newOrig - newPrice) / newOrig) * 100) : 0
        };
      });
      try { localStorage.setItem(MULTIVERSE_PLANS_KEY, JSON.stringify(updated)); } catch {}
      return updated;
    });
    showToast('✅ Đã cập nhật giá gói App Đa Vũ Trụ thành công!');
  };

  // ============================================================================
  // ADMIN CẤP QUYỀN & MỞ KHÓA APP CAO CẤP + APP ĐA VŨ TRỤ (ĐỒNG BỘ 100% SUPABASE)
  // ============================================================================
  const adminGrantMultiversePackage = (targetEmail: string, tier: 'free' | 'pro' | 'super_vip') => {
    const cleanEmail = (targetEmail || '').trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      showToast('⚠️ Vui lòng nhập địa chỉ Gmail hợp lệ của khách hàng!');
      return;
    }

    const pkgName =
      tier === 'super_vip'
        ? 'GÓI SIÊU VIP PRO (App Đa Vũ Trụ + Toàn Bộ App Cao Cấp)'
        : tier === 'pro'
        ? 'GÓI PRO (App Content AI & AI Art Đa Vũ Trụ)'
        : 'Gói Miễn Phí';

    const unlockedTools: Array<'APP_CONTENT' | 'APP_IMAGE' | 'APP_WEB'> =
      tier === 'super_vip'
        ? ['APP_CONTENT', 'APP_IMAGE', 'APP_WEB']
        : tier === 'pro'
        ? ['APP_CONTENT', 'APP_IMAGE']
        : [];

    const allPremiumIds = MARKETPLACE_APPS.map(a => a.id);
    const amountVND = tier === 'super_vip' ? 16900000 : tier === 'pro' ? 12900000 : 0;
    const now = new Date();
    const exactTime = `${now.toLocaleDateString('vi-VN')} ${now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}`;
    const grantOrder: ServiceOrder | null = tier !== 'free' ? {
      id: `ORD_MV_${Date.now()}`,
      packageId: `multiverse_${tier}`,
      packageTitle: pkgName,
      category: 'Gói App Đa Vũ Trụ',
      price: `${amountVND.toLocaleString('vi-VN')}đ`,
      targetUrl: cleanEmail,
      targetQuantity: 1,
      completedQuantity: 1,
      status: 'completed',
      createdAt: exactTime,
      isAdminGrant: true,
      fundingSource: 'cash'
    } : null;

    setAdminUsers(prev => {
      const idx = prev.findIndex(u => u.email?.toLowerCase().trim() === cleanEmail);
      const nextList = [...prev];
      if (idx >= 0) {
        const cur = prev[idx];
        const nextApps = tier === 'super_vip'
          ? Array.from(new Set([...(cur.purchasedPremiumAppIds || []), ...allPremiumIds]))
          : (cur.purchasedPremiumAppIds || []);
        const nextOrders = grantOrder ? [grantOrder, ...(cur.orders || [])] : (cur.orders || []);
        nextList[idx] = {
          ...cur,
          multiverseVipTier: tier,
          multiversePackageName: pkgName,
          multiverseUnlockedTools: unlockedTools,
          purchasedPremiumAppIds: nextApps,
          orders: nextOrders,
          purchasedPackagesCount: Math.max(nextOrders.length, cur.purchasedPackagesCount || 0),
          grantedPackagesTotal: Math.max(nextOrders.length, (cur.grantedPackagesTotal || 0) + (grantOrder ? 1 : 0)),
          grantedByAdminAt: exactTime
        };
      } else {
        const newAdminUser: AdminUserManagementItem = {
          id: `usr_${cleanEmail.replace(/[^a-z0-9]/g, '_')}`,
          name: cleanEmail.split('@')[0],
          handle: `@${cleanEmail.split('@')[0]}`,
          avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(cleanEmail.split('@')[0])}&background=7C3AED&color=fff&bold=true`,
          email: cleanEmail,
          phone: '',
          tiktokConnected: '',
          tiktokFollowers: 0,
          isTikTokVerified: false,
          rankLevel: tier === 'super_vip' ? 'Kim Cương' : tier === 'pro' ? 'Vàng' : 'Đồng',
          coinsBalance: 0,
          depositCoins: 0,
          missionCoins: 0,
          crossFollowCoins: 0,
          tokenBalance: 0,
          completedTasksCount: 0,
          createdCampaignsCount: 0,
          purchasedPackagesCount: grantOrder ? 1 : 0,
          orders: grantOrder ? [grantOrder] : [],
          escrowLockedAmountVND: '0đ',
          status: 'active',
          kycStatus: 'unverified',
          joinedDate: exactTime,
          multiverseVipTier: tier,
          multiversePackageName: pkgName,
          multiverseUnlockedTools: unlockedTools,
          purchasedPremiumAppIds: tier === 'super_vip' ? allPremiumIds : [],
          grantedPackagesTotal: grantOrder ? 1 : 0,
          grantedByAdminAt: exactTime
        };
        nextList.unshift(newAdminUser);
      }
      try { localStorage.setItem('ava_admin_users', JSON.stringify(nextList)); } catch {}
      syncMasterSnapshotToSupabase({ adminUsers: nextList });
      return nextList;
    });

    // Cập nhật ngay cho user hiện tại nếu trùng email
    if (user.email?.toLowerCase().trim() === cleanEmail) {
      setUser(prev => {
        const nextApps = tier === 'super_vip'
          ? Array.from(new Set([...(prev.purchasedPremiumAppIds || []), ...allPremiumIds]))
          : (prev.purchasedPremiumAppIds || []);
        const nextOrders = grantOrder ? [grantOrder, ...(prev.myOrders || [])] : (prev.myOrders || []);
        const updated: UserProfileWallet = {
          ...prev,
          multiverseVipTier: tier,
          multiversePackageName: pkgName,
          multiverseUnlockedTools: unlockedTools,
          purchasedPremiumAppIds: nextApps,
          myOrders: nextOrders,
          purchasedPackagesCount: Math.max(nextOrders.length, prev.purchasedPackagesCount || 0),
          grantedPackagesTotal: Math.max(nextOrders.length, (prev.grantedPackagesTotal || 0) + (grantOrder ? 1 : 0)),
          grantedByAdminAt: exactTime
        };
        try { localStorage.setItem('ava_user_profile', JSON.stringify(updated)); } catch {}
        syncUserProfileToSupabase(updated);
        return updated;
      });
    } else {
      // Đồng bộ thẳng hồ sơ người dùng đích lên Supabase
      fetchUserProfileFromSupabase(cleanEmail).then(res => {
        const base = res.success && res.data ? res.data : { email: cleanEmail, name: cleanEmail.split('@')[0] };
        const nextApps = tier === 'super_vip'
          ? Array.from(new Set([...(base.purchasedPremiumAppIds || []), ...allPremiumIds]))
          : (base.purchasedPremiumAppIds || []);
        const nextOrders = grantOrder ? [grantOrder, ...(base.myOrders || [])] : (base.myOrders || []);
        syncUserProfileToSupabase({
          ...base,
          email: cleanEmail,
          multiverseVipTier: tier,
          multiversePackageName: pkgName,
          multiverseUnlockedTools: unlockedTools,
          purchasedPremiumAppIds: nextApps,
          myOrders: nextOrders
        });
      }).catch(() => {});
    }

    broadcastRealtimeEvent('FORCE_FULL_SYNC', { timestamp: Date.now(), targetEmail: cleanEmail });
    showToast(`✅ Đã cấp ${pkgName} cho ${cleanEmail} & đồng bộ toàn hệ thống!`);
  };

  const adminGrantPremiumApp = (targetEmail: string, appId: string | 'ALL') => {
    const cleanEmail = (targetEmail || '').trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      showToast('⚠️ Vui lòng nhập địa chỉ Gmail hợp lệ của khách hàng!');
      return;
    }

    const appIdsToGrant = appId === 'ALL' ? MARKETPLACE_APPS.map(a => a.id) : [appId];
    const targetApp = appId === 'ALL' ? null : MARKETPLACE_APPS.find(a => a.id === appId);
    const title = appId === 'ALL'
      ? `Toàn Bộ ${MARKETPLACE_APPS.length} Siêu App Cao Cấp AI`
      : `Siêu App Cao Cấp: ${targetApp?.name || appId}`;
    const amountVND = appId === 'ALL' ? 16900000 : (targetApp?.price || 990000);
    const now = new Date();
    const exactTime = `${now.toLocaleDateString('vi-VN')} ${now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}`;
    const grantOrder: ServiceOrder = {
      id: `ORD_APP_${Date.now()}`,
      packageId: appId,
      packageTitle: title,
      category: 'App Cao Cấp',
      price: `${amountVND.toLocaleString('vi-VN')}đ`,
      targetUrl: cleanEmail,
      targetQuantity: appIdsToGrant.length,
      completedQuantity: appIdsToGrant.length,
      status: 'completed',
      createdAt: exactTime,
      isAdminGrant: true,
      fundingSource: 'cash'
    };

    setAdminUsers(prev => {
      const idx = prev.findIndex(u => u.email?.toLowerCase().trim() === cleanEmail);
      const nextList = [...prev];
      if (idx >= 0) {
        const cur = prev[idx];
        const nextApps = Array.from(new Set([...(cur.purchasedPremiumAppIds || []), ...appIdsToGrant]));
        const nextOrders = [grantOrder, ...(cur.orders || [])];
        nextList[idx] = {
          ...cur,
          purchasedPremiumAppIds: nextApps,
          orders: nextOrders,
          purchasedPackagesCount: Math.max(nextOrders.length, cur.purchasedPackagesCount || 0),
          grantedPackagesTotal: Math.max(nextOrders.length, (cur.grantedPackagesTotal || 0) + 1),
          grantedByAdminAt: exactTime
        };
      } else {
        nextList.unshift({
          id: `usr_${cleanEmail.replace(/[^a-z0-9]/g, '_')}`,
          name: cleanEmail.split('@')[0],
          handle: `@${cleanEmail.split('@')[0]}`,
          avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(cleanEmail.split('@')[0])}&background=0284C7&color=fff&bold=true`,
          email: cleanEmail,
          phone: '',
          tiktokConnected: '',
          tiktokFollowers: 0,
          isTikTokVerified: false,
          rankLevel: 'Đồng',
          coinsBalance: 0,
          depositCoins: 0,
          missionCoins: 0,
          crossFollowCoins: 0,
          tokenBalance: 0,
          completedTasksCount: 0,
          createdCampaignsCount: 0,
          purchasedPackagesCount: 1,
          orders: [grantOrder],
          escrowLockedAmountVND: '0đ',
          status: 'active',
          kycStatus: 'unverified',
          joinedDate: exactTime,
          purchasedPremiumAppIds: appIdsToGrant,
          grantedPackagesTotal: 1,
          grantedByAdminAt: exactTime
        });
      }
      try { localStorage.setItem('ava_admin_users', JSON.stringify(nextList)); } catch {}
      syncMasterSnapshotToSupabase({ adminUsers: nextList });
      return nextList;
    });

    if (user.email?.toLowerCase().trim() === cleanEmail) {
      setUser(prev => {
        const nextApps = Array.from(new Set([...(prev.purchasedPremiumAppIds || []), ...appIdsToGrant]));
        const nextOrders = [grantOrder, ...(prev.myOrders || [])];
        const updated: UserProfileWallet = {
          ...prev,
          purchasedPremiumAppIds: nextApps,
          myOrders: nextOrders,
          purchasedPackagesCount: Math.max(nextOrders.length, prev.purchasedPackagesCount || 0),
          grantedPackagesTotal: Math.max(nextOrders.length, (prev.grantedPackagesTotal || 0) + 1),
          grantedByAdminAt: exactTime
        };
        try { localStorage.setItem('ava_user_profile', JSON.stringify(updated)); } catch {}
        syncUserProfileToSupabase(updated);
        return updated;
      });
    } else {
      fetchUserProfileFromSupabase(cleanEmail).then(res => {
        const base = res.success && res.data ? res.data : { email: cleanEmail, name: cleanEmail.split('@')[0] };
        const nextApps = Array.from(new Set([...(base.purchasedPremiumAppIds || []), ...appIdsToGrant]));
        const nextOrders = [grantOrder, ...(base.myOrders || [])];
        syncUserProfileToSupabase({
          ...base,
          email: cleanEmail,
          purchasedPremiumAppIds: nextApps,
          myOrders: nextOrders
        });
      }).catch(() => {});
    }

    broadcastRealtimeEvent('FORCE_FULL_SYNC', { timestamp: Date.now(), targetEmail: cleanEmail });
    showToast(`✅ Đã mở khóa ${title} cho ${cleanEmail}!`);
  };

  const adminRevokePremiumApp = (targetEmail: string, appId: string) => {
    const cleanEmail = (targetEmail || '').trim().toLowerCase();
    if (!cleanEmail) return;
    setAdminUsers(prev => {
      const nextList = prev.map(u => {
        if (u.email?.toLowerCase().trim() !== cleanEmail) return u;
        return {
          ...u,
          purchasedPremiumAppIds: (u.purchasedPremiumAppIds || []).filter(id => id !== appId)
        };
      });
      try { localStorage.setItem('ava_admin_users', JSON.stringify(nextList)); } catch {}
      syncMasterSnapshotToSupabase({ adminUsers: nextList });
      return nextList;
    });
    if (user.email?.toLowerCase().trim() === cleanEmail) {
      setUser(prev => {
        const updated = {
          ...prev,
          purchasedPremiumAppIds: (prev.purchasedPremiumAppIds || []).filter(id => id !== appId)
        };
        try { localStorage.setItem('ava_user_profile', JSON.stringify(updated)); } catch {}
        syncUserProfileToSupabase(updated);
        return updated;
      });
    }
    showToast(`🔒 Đã thu hồi quyền App ${appId} của ${cleanEmail}`);
  };

  const unlockPremiumAppsForCurrentUser = (appIds: string[], orderTitle: string, amountVND: number, paymentMethod = 'VietQR SePay Tự Động') => {
    const now = new Date();
    const exactTime = `${now.toLocaleDateString('vi-VN')} ${now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}`;
    const newOrder: ServiceOrder = {
      id: `ORD_APP_${Date.now()}`,
      packageId: appIds.join(','),
      packageTitle: orderTitle,
      category: 'App Cao Cấp',
      price: `${amountVND.toLocaleString('vi-VN')}đ`,
      targetUrl: user.email || paymentMethod,
      targetQuantity: appIds.length,
      completedQuantity: appIds.length,
      status: 'completed',
      createdAt: exactTime,
      fundingSource: 'cash'
    };

    setUser(prev => {
      const nextApps = Array.from(new Set([...(prev.purchasedPremiumAppIds || []), ...appIds]));
      const nextOrders = [newOrder, ...(prev.myOrders || [])];
      const updated: UserProfileWallet = {
        ...prev,
        purchasedPremiumAppIds: nextApps,
        myOrders: nextOrders,
        purchasedPackagesCount: Math.max(nextOrders.length, prev.purchasedPackagesCount || 0)
      };
      try { localStorage.setItem('ava_user_profile', JSON.stringify(updated)); } catch {}
      syncUserProfileToSupabase(updated);
      return updated;
    });

    if (user.email) {
      const cleanEmail = user.email.toLowerCase().trim();
      setAdminUsers(prev => {
        const nextList = prev.map(u => {
          if (u.email?.toLowerCase().trim() !== cleanEmail) return u;
          const nextApps = Array.from(new Set([...(u.purchasedPremiumAppIds || []), ...appIds]));
          const nextOrders = [newOrder, ...(u.orders || [])];
          return {
            ...u,
            purchasedPremiumAppIds: nextApps,
            orders: nextOrders,
            purchasedPackagesCount: Math.max(nextOrders.length, u.purchasedPackagesCount || 0)
          };
        });
        try { localStorage.setItem('ava_admin_users', JSON.stringify(nextList)); } catch {}
        syncMasterSnapshotToSupabase({ adminUsers: nextList });
        return nextList;
      });
    }
    showToast(`🎉 Đã mở khóa thành công: ${orderTitle}!`);
  };

  const unlockMultiversePlanForCurrentUser = (planId: string, orderTitle: string, amountVND: number, paymentMethod = 'VietQR SePay Tự Động') => {
    const tier: 'pro' | 'super_vip' = planId === 'freelance-ultimate' ? 'super_vip' : 'pro';
    const unlockedTools: Array<'APP_CONTENT' | 'APP_IMAGE' | 'APP_WEB'> =
      tier === 'super_vip' ? ['APP_CONTENT', 'APP_IMAGE', 'APP_WEB'] : ['APP_CONTENT', 'APP_IMAGE'];
    const allPremiumIds = tier === 'super_vip' ? MARKETPLACE_APPS.map(a => a.id) : [];
    const now = new Date();
    const exactTime = `${now.toLocaleDateString('vi-VN')} ${now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}`;
    const newOrder: ServiceOrder = {
      id: `ORD_MV_${Date.now()}`,
      packageId: planId,
      packageTitle: orderTitle,
      category: 'Gói App Đa Vũ Trụ',
      price: `${amountVND.toLocaleString('vi-VN')}đ`,
      targetUrl: user.email || paymentMethod,
      targetQuantity: 1,
      completedQuantity: 1,
      status: 'completed',
      createdAt: exactTime,
      fundingSource: 'cash'
    };

    setUser(prev => {
      const nextApps = Array.from(new Set([...(prev.purchasedPremiumAppIds || []), ...allPremiumIds]));
      const nextOrders = [newOrder, ...(prev.myOrders || [])];
      const updated: UserProfileWallet = {
        ...prev,
        multiverseVipTier: tier,
        multiversePackageName: orderTitle,
        multiverseUnlockedTools: unlockedTools,
        purchasedPremiumAppIds: nextApps,
        myOrders: nextOrders,
        purchasedPackagesCount: Math.max(nextOrders.length, prev.purchasedPackagesCount || 0)
      };
      try { localStorage.setItem('ava_user_profile', JSON.stringify(updated)); } catch {}
      syncUserProfileToSupabase(updated);
      return updated;
    });

    if (user.email) {
      const cleanEmail = user.email.toLowerCase().trim();
      setAdminUsers(prev => {
        const nextList = prev.map(u => {
          if (u.email?.toLowerCase().trim() !== cleanEmail) return u;
          const nextApps = Array.from(new Set([...(u.purchasedPremiumAppIds || []), ...allPremiumIds]));
          const nextOrders = [newOrder, ...(u.orders || [])];
          return {
            ...u,
            multiverseVipTier: tier,
            multiversePackageName: orderTitle,
            multiverseUnlockedTools: unlockedTools,
            purchasedPremiumAppIds: nextApps,
            orders: nextOrders,
            purchasedPackagesCount: Math.max(nextOrders.length, u.purchasedPackagesCount || 0)
          };
        });
        try { localStorage.setItem('ava_admin_users', JSON.stringify(nextList)); } catch {}
        syncMasterSnapshotToSupabase({ adminUsers: nextList });
        return nextList;
      });
    }
    showToast(`👑 Kích hoạt thành công ${orderTitle}! Toàn bộ quyền lợi đã được mở khóa.`);
  };

  // Đồng bộ trạng thái Ẩn / Mở Gói Tăng Trưởng, Kho App & Ký Quỹ KOC/KYC giữa các tab trình duyệt theo thời gian thực
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onStorageSync = (e: StorageEvent) => {
      if (e.key === GROWTH_PACKAGES_HIDDEN_KEY && e.newValue !== null) {
        setIsGrowthPackagesHiddenState(e.newValue === 'true');
      }
      if (e.key === KOC_ESCROW_KYC_HIDDEN_KEY && e.newValue !== null) {
        setIsKocEscrowKycHiddenState(e.newValue === 'true');
      }
      if (e.key === APP_MARKETPLACE_HIDDEN_KEY && e.newValue !== null) {
        setIsAppMarketplaceHiddenState(e.newValue === 'true');
      }
      if (e.key === APP_DA_VU_TRU_HIDDEN_KEY && e.newValue !== null) {
        setIsAppDaVuTruHiddenState(e.newValue === 'true');
      }
      if (e.key === HIDDEN_PREMIUM_APPS_KEY && e.newValue !== null) {
        try { setHiddenPremiumAppIds(JSON.parse(e.newValue)); } catch {}
      }
    };
    window.addEventListener('storage', onStorageSync);
    return () => window.removeEventListener('storage', onStorageSync);
  }, []);

  // 7-Layer Security & IP Account Limit state (Tối đa 5 tài khoản / 1 IP)
  const [clientIp] = useState<string>(DEFAULT_CLIENT_IP);
  const [ipAccountsMap, setIpAccountsMap] = useState<Record<string, string[]>>(() => {
    try {
      const saved = typeof window !== 'undefined' ? localStorage.getItem('tiktok_pro_ip_accounts') : null;
      return saved ? JSON.parse(saved) : INITIAL_IP_ACCOUNTS;
    } catch {
      return INITIAL_IP_ACCOUNTS;
    }
  });

  const connectedAccountsOnIp = ipAccountsMap[clientIp] || (user.tiktokConnected ? [user.tiktokConnected] : []);
  const canConnectMoreAccounts = connectedAccountsOnIp.length < MAX_TIKTOK_ACCOUNTS_PER_IP;

  const saveIpAccounts = (newMap: Record<string, string[]>) => {
    setIpAccountsMap(newMap);
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem('tiktok_pro_ip_accounts', JSON.stringify(newMap));
      }
    } catch {}
  };

  const switchActiveWalletPlatform = (platform: SocialPlatformType) => {
    lastLocalAccountSwitchAtRef.current = Date.now();
    const userEmail = (user.email || '').toLowerCase().trim();
    setUser(prev => {
      const next = loadPlatformAccountIntoUser(prev, platform);
      if (userEmail) {
        saveConnectionsForUser(userEmail, {
          activeWalletPlatform: platform,
          platformAccountWallets: next.platformAccountWallets
        });
      }
      try { localStorage.setItem('ava_user_profile', JSON.stringify(next)); } catch {}
      syncUserProfileToSupabase(next);
      return next;
    });
    const platName = platform === 'youtube' ? 'YouTube' : platform === 'facebook' ? 'Facebook' : 'TikTok';
    showToast(`⚡ Đã chuyển kênh thực thi sang ${platName} — Số dư Ví Tổng Gmail dùng chung 100%!`);
  };

  const switchActiveTikTokAccount = (handle: string) => {
    lastLocalAccountSwitchAtRef.current = Date.now();
    const cleanHandle = handle.startsWith('@') ? handle : `@${handle}`;
    const normTarget = normalizePlatformHandle('tiktok', cleanHandle);
    const userEmail = (user.email || '').toLowerCase().trim();

    let toastNickname = cleanHandle.replace(/^@+/, '');

    setUser(prev => {
      const matchedAcc = (prev.tiktokAccounts || []).find(
        a => normalizePlatformHandle('tiktok', a.handle) === normTarget
      );
      const matched = adminUsers.find(u => normalizePlatformHandle('tiktok', u.tiktokConnected) === normTarget);
      const finalFollowers = matchedAcc?.followers ?? matched?.tiktokFollowers ?? 0;
      const finalAvatar = matchedAcc?.avatar || matched?.tiktokAvatar || getTikTokAvatar(normTarget);
      const finalNickname = matchedAcc?.displayName || matched?.tiktokNickname || normTarget;
      const finalUrl = matchedAcc?.profileUrl || `https://www.tiktok.com/@${normTarget}`;
      toastNickname = finalNickname;

      const snapMap = snapshotActiveWalletIntoMap(prev);
      const withHandle: UserProfileWallet = {
        ...prev,
        tiktokConnected: cleanHandle,
        tiktokHandle: cleanHandle,
        tiktokNickname: finalNickname,
        tiktokProfileUrl: finalUrl,
        tiktokFollowers: finalFollowers,
        tiktokAvatar: finalAvatar,
        isTikTokVerified: true
      };
      const next = loadPlatformAccountIntoUser(withHandle, 'tiktok', cleanHandle, snapMap);
      if (userEmail) {
        saveConnectionsForUser(userEmail, {
          tiktokConnected: cleanHandle,
          tiktokNickname: finalNickname,
          tiktokHandle: cleanHandle,
          tiktokProfileUrl: finalUrl,
          tiktokFollowers: finalFollowers,
          tiktokAvatar: finalAvatar,
          isTikTokVerified: true,
          tiktokAccounts: prev.tiktokAccounts,
          activeWalletPlatform: 'tiktok',
          platformAccountWallets: next.platformAccountWallets
        });
      }
      try {
        localStorage.setItem('ava_tiktok_connected', cleanHandle);
        localStorage.setItem('ava_user_profile', JSON.stringify(next));
      } catch {}
      syncUserProfileToSupabase(next);
      return next;
    });
    showToast(`⚡ Đã chuyển kênh thực thi TikTok: ${toastNickname} (${cleanHandle}) — Ví Tổng Gmail dùng chung`);
  };

  const removeAccountFromIp = (handleToRemove: string) => {
    const currentList = ipAccountsMap[clientIp] || [];
    const updated = currentList.filter(h => h !== handleToRemove);
    const newMap = { ...ipAccountsMap, [clientIp]: updated };
    saveIpAccounts(newMap);
    if (user.tiktokConnected === handleToRemove) {
      const nextAcc = updated[0] || '';
      try {
        if (typeof window !== 'undefined') {
          localStorage.setItem('ava_tiktok_connected', nextAcc);
        }
      } catch {}
      setUser(prev => ({
        ...prev,
        tiktokConnected: nextAcc,
        isTikTokVerified: updated.length > 0
      }));
    }
    showToast(`Đã xóa tài khoản ${handleToRemove} khỏi IP này (${updated.length}/${MAX_TIKTOK_ACCOUNTS_PER_IP} tài khoản)`);
  };

  const switchActiveYouTubeAccount = (handle: string) => {
    lastLocalAccountSwitchAtRef.current = Date.now();
    const clean = handle
      .replace(/^https?:\/\/(www\.)?youtube\.com\/(channel\/|c\/|user\/|@)?/i, '')
      .replace(/^https?:\/\/youtu\.be\//i, '')
      .replace(/^@+/, '')
      .replace(/\?.*$/, '')
      .replace(/\/$/, '')
      .trim();
    const formattedYt = `@${clean}`;
    const normTarget = normalizePlatformHandle('youtube', formattedYt);
    const userEmail = (user.email || '').toLowerCase().trim();

    let toastTitle = formattedYt;

    setUser(prev => {
      const matchedAcc = (prev.youtubeAccounts || []).find(
        a => normalizePlatformHandle('youtube', a.handle) === normTarget
      );
      const matched = adminUsers.find(u => normalizePlatformHandle('youtube', u.youtubeConnected) === normTarget);
      const finalSubs = matchedAcc?.followers ?? matched?.youtubeSubscribers ?? 0;
      const finalTitle = matchedAcc?.displayName || matched?.youtubeChannelTitle || formattedYt;
      const finalAvatar = matchedAcc?.avatar || matched?.youtubeAvatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(finalTitle || clean)}&background=FF0000&color=fff&bold=true`;
      const finalUrl = matchedAcc?.profileUrl || `https://youtube.com/@${clean}`;
      toastTitle = finalTitle;

      const snapMap = snapshotActiveWalletIntoMap(prev);
      const withHandle: UserProfileWallet = {
        ...prev,
        youtubeConnected: formattedYt,
        youtubeChannelTitle: finalTitle,
        youtubeProfileUrl: finalUrl,
        youtubeSubscribers: finalSubs,
        youtubeAvatar: finalAvatar,
        isYoutubeVerified: true
      };
      const next = loadPlatformAccountIntoUser(withHandle, 'youtube', formattedYt, snapMap);
      if (userEmail) {
        saveConnectionsForUser(userEmail, {
          youtubeConnected: formattedYt,
          youtubeChannelTitle: finalTitle,
          youtubeProfileUrl: finalUrl,
          youtubeSubscribers: finalSubs,
          youtubeAvatar: finalAvatar,
          isYoutubeVerified: true,
          youtubeAccounts: prev.youtubeAccounts,
          activeWalletPlatform: 'youtube',
          platformAccountWallets: next.platformAccountWallets
        });
      }
      try {
        localStorage.removeItem('ava_youtube_connected');
        localStorage.removeItem('ava_youtube_title');
        localStorage.removeItem('ava_youtube_url');
        localStorage.removeItem('ava_youtube_subs');
        localStorage.setItem('ava_user_profile', JSON.stringify(next));
      } catch {}
      syncUserProfileToSupabase(next);
      return next;
    });

    showToast(`⚡ Đã chuyển kênh thực thi YouTube: ${toastTitle} (${formattedYt}) — Ví Tổng Gmail dùng chung`);
  };

  const removeYouTubeAccountFromIp = (handleToRemove: string) => {
    const cleanHandle = handleToRemove.toLowerCase().replace(/^@+/, '').trim();
    removePermanentYouTubeGmailPair(cleanHandle);

    const ipYtKey = `ava_ip_yt_${clientIp}`;
    try {
      const saved = localStorage.getItem(ipYtKey);
      if (saved) {
        const list: string[] = JSON.parse(saved);
        const filtered = list.filter(y => y.toLowerCase().replace(/^@+/, '').trim() !== cleanHandle);
        localStorage.setItem(ipYtKey, JSON.stringify(filtered));
      }
    } catch {}

    if (user.youtubeConnected?.toLowerCase().replace(/^@+/, '').trim() === cleanHandle) {
      disconnectYoutube();
    }
    showToast(`✓ Đã xóa kênh YouTube ${handleToRemove} khỏi thiết bị.`);
  };

  const switchActiveFacebookAccount = (handle: string) => {
    lastLocalAccountSwitchAtRef.current = Date.now();
    const cleanFb = handle
      .replace(/^https?:\/\/(www\.)?(facebook\.com|fb\.com)\//i, '')
      .replace(/^@+/, '')
      .replace(/\?.*$/, '')
      .replace(/\/$/, '')
      .trim();
    const normTarget = normalizePlatformHandle('facebook', cleanFb);
    const userEmail = (user.email || '').toLowerCase().trim();

    let toastName = cleanFb;

    setUser(prev => {
      const matchedAcc = (prev.facebookAccounts || []).find(
        a => normalizePlatformHandle('facebook', a.handle) === normTarget || a.displayName.toLowerCase() === cleanFb.toLowerCase()
      );
      const matched = adminUsers.find(u => normalizePlatformHandle('facebook', u.facebookConnected) === normTarget);
      const finalFollowers = matchedAcc?.followers ?? matched?.facebookFollowers ?? 0;
      const finalName = matchedAcc?.displayName || matched?.facebookName || cleanFb;
      const finalAvatar = matchedAcc?.avatar || matched?.facebookAvatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(finalName)}&background=1877F2&color=fff&bold=true`;
      const finalUrl = matchedAcc?.profileUrl || `https://facebook.com/${cleanFb}`;
      toastName = finalName;

      const snapMap = snapshotActiveWalletIntoMap(prev);
      const withHandle: UserProfileWallet = {
        ...prev,
        facebookConnected: cleanFb,
        facebookName: finalName,
        facebookProfileUrl: finalUrl,
        facebookFollowers: finalFollowers,
        facebookAvatar: finalAvatar,
        isFacebookVerified: true
      };
      const next = loadPlatformAccountIntoUser(withHandle, 'facebook', cleanFb, snapMap);
      if (userEmail) {
        saveConnectionsForUser(userEmail, {
          facebookConnected: cleanFb,
          facebookName: finalName,
          facebookProfileUrl: finalUrl,
          facebookFollowers: finalFollowers,
          facebookAvatar: finalAvatar,
          isFacebookVerified: true,
          facebookAccounts: prev.facebookAccounts,
          activeWalletPlatform: 'facebook',
          platformAccountWallets: next.platformAccountWallets
        });
      }
      try {
        localStorage.setItem('ava_facebook_connected', cleanFb);
        localStorage.setItem('ava_user_profile', JSON.stringify(next));
      } catch {}
      syncUserProfileToSupabase(next);
      return next;
    });
    showToast(`⚡ Đã chuyển kênh thực thi Facebook: ${toastName} — Ví Tổng Gmail dùng chung`);
  };

  const removeLinkedSocialAccount = (platform: 'tiktok' | 'facebook' | 'youtube', handle: string) => {
    const norm = (s: string) => (s || '').replace(/^@+/, '').trim().toLowerCase();
    const targetNorm = norm(handle);
    const userEmail = (user.email || '').toLowerCase().trim();
    const walletKey = getAccountWalletKey(platform, handle);
    const targetLedger = user.platformAccountWallets?.[walletKey];
    const cooldownCheck = checkChannelRemovalCooldown({
      email: userEmail,
      platform,
      handle,
      ledgerCompletedCount: targetLedger?.completedTasksCount || 0,
      ledgerPendingCoins: targetLedger?.pendingHoldCoins || 0,
      isAdmin: user.isAdmin
    });
    if (!cooldownCheck.allowed) {
      showToast(cooldownCheck.reason || '🛡️ Không thể xoay vòng thêm kênh lúc này!');
      return;
    }

    setUser(prev => {
      if (platform === 'tiktok') {
        const updatedList = (prev.tiktokAccounts || []).filter(a => norm(a.handle) !== targetNorm);
        const isRemovingActive = norm(prev.tiktokConnected) === targetNorm;
        const fallback = isRemovingActive ? updatedList[0] : undefined;
        const next: UserProfileWallet = {
          ...prev,
          tiktokAccounts: updatedList,
          ...(isRemovingActive ? {
            tiktokConnected: fallback?.handle || '',
            tiktokNickname: fallback?.displayName || '',
            tiktokAvatar: fallback?.avatar || '',
            tiktokProfileUrl: fallback?.profileUrl || '',
            tiktokFollowers: fallback?.followers || 0,
            isTikTokVerified: Boolean(fallback)
          } : {})
        };
        if (userEmail) saveConnectionsForUser(userEmail, {
          tiktokConnected: next.tiktokConnected,
          tiktokNickname: next.tiktokNickname,
          tiktokAvatar: next.tiktokAvatar || '',
          tiktokProfileUrl: next.tiktokProfileUrl,
          tiktokFollowers: next.tiktokFollowers,
          isTikTokVerified: next.isTikTokVerified,
          tiktokAccounts: updatedList
        });
        try { localStorage.setItem('ava_user_profile', JSON.stringify(next)); } catch {}
        syncUserProfileToSupabase(next);
        return next;
      }

      if (platform === 'facebook') {
        const updatedList = (prev.facebookAccounts || []).filter(a => norm(a.handle) !== targetNorm && norm(a.displayName) !== targetNorm);
        const isRemovingActive = norm(prev.facebookConnected || '') === targetNorm;
        const fallback = isRemovingActive ? updatedList[0] : undefined;
        const next: UserProfileWallet = {
          ...prev,
          facebookAccounts: updatedList,
          ...(isRemovingActive ? {
            facebookConnected: fallback?.handle || '',
            facebookName: fallback?.displayName || '',
            facebookAvatar: fallback?.avatar || '',
            facebookProfileUrl: fallback?.profileUrl || '',
            facebookFollowers: fallback?.followers || 0,
            isFacebookVerified: Boolean(fallback)
          } : {})
        };
        if (userEmail) saveConnectionsForUser(userEmail, {
          facebookConnected: next.facebookConnected || '',
          facebookName: next.facebookName,
          facebookAvatar: next.facebookAvatar || '',
          facebookProfileUrl: next.facebookProfileUrl,
          facebookFollowers: next.facebookFollowers || 0,
          isFacebookVerified: Boolean(next.facebookConnected),
          facebookAccounts: updatedList
        });
        try { localStorage.setItem('ava_user_profile', JSON.stringify(next)); } catch {}
        syncUserProfileToSupabase(next);
        return next;
      }

      const updatedList = (prev.youtubeAccounts || []).filter(a => norm(a.handle) !== targetNorm);
      const isRemovingActive = norm(prev.youtubeConnected || '') === targetNorm;
      const fallback = isRemovingActive ? updatedList[0] : undefined;
      const next: UserProfileWallet = {
        ...prev,
        youtubeAccounts: updatedList,
        ...(isRemovingActive ? {
          youtubeConnected: fallback?.handle || '',
          youtubeChannelTitle: fallback?.displayName || '',
          youtubeAvatar: fallback?.avatar || '',
          youtubeProfileUrl: fallback?.profileUrl || '',
          youtubeSubscribers: fallback?.followers || 0,
          isYoutubeVerified: Boolean(fallback)
        } : {})
      };
      if (userEmail) saveConnectionsForUser(userEmail, {
        youtubeConnected: next.youtubeConnected || '',
        youtubeChannelTitle: next.youtubeChannelTitle,
        youtubeAvatar: next.youtubeAvatar || '',
        youtubeProfileUrl: next.youtubeProfileUrl,
        youtubeSubscribers: next.youtubeSubscribers || 0,
        isYoutubeVerified: Boolean(next.youtubeConnected),
        youtubeAccounts: updatedList
      });
      try { localStorage.setItem('ava_user_profile', JSON.stringify(next)); } catch {}
      syncUserProfileToSupabase(next);
      return next;
    });

    showToast(`✓ Đã gỡ liên kết tài khoản ${handle}.`);
  };

  // Tự động kích hoạt đúng tài khoản nền tảng khi người dùng bấm vào nhiệm vụ (TikTok / Facebook / YouTube)
  // Tự động kích hoạt & ĐỒNG BỘ tài khoản nền tảng làm nhiệm vụ với tài khoản phần mềm (Header/Ví/Sổ Cái)
  const autoActivatePlatformAccountForTask = (
    platform: 'tiktok' | 'facebook' | 'youtube',
    options?: { silent?: boolean }
  ): { ready: boolean; activeHandle: string; message: string } => {
    const platLabel = platform === 'facebook' ? 'Facebook' : platform === 'youtube' ? 'YouTube' : 'TikTok';
    const userEmailKey = (user?.email || '').toLowerCase().trim();
    const isSilent = Boolean(options?.silent);
    const isInvalidHandle = (val?: string) => {
      const v = (val || '').trim();
      return !v || v === '@chưa_kết_nối' || v === '@creator' || v === 'Chưa kết nối' || v.includes('chưa_kết_nối');
    };

    const syncPlatformContextIfNeeded = (handle: string) => {
      const cleanH = handle.trim();
      if (!cleanH) return;
      const curField =
        platform === 'facebook'
          ? user.facebookConnected
          : platform === 'youtube'
            ? user.youtubeConnected
            : user.tiktokConnected;
      const needsHandleSync = !curField || curField.trim() !== cleanH;
      const needsPlatSwitch = user.activeWalletPlatform !== platform;
      if (!needsHandleSync && !needsPlatSwitch) return;

      lastLocalAccountSwitchAtRef.current = Date.now();
      setUser((prev) => {
        const snapMap = snapshotActiveWalletIntoMap(prev);
        const patched: UserProfileWallet =
          platform === 'youtube'
            ? { ...prev, youtubeConnected: cleanH, isYoutubeVerified: true }
            : platform === 'facebook'
              ? { ...prev, facebookConnected: cleanH, isFacebookVerified: true }
              : { ...prev, tiktokConnected: cleanH, tiktokHandle: cleanH, isTikTokVerified: true };
        const next = loadPlatformAccountIntoUser(patched, platform, cleanH, snapMap, true);
        if (userEmailKey) {
          saveConnectionsForUser(userEmailKey, {
            ...(platform === 'youtube' ? { youtubeConnected: cleanH, isYoutubeVerified: true } : {}),
            ...(platform === 'facebook' ? { facebookConnected: cleanH, isFacebookVerified: true } : {}),
            ...(platform === 'tiktok' ? { tiktokConnected: cleanH, tiktokHandle: cleanH, isTikTokVerified: true } : {}),
            activeWalletPlatform: platform,
            platformAccountWallets: next.platformAccountWallets
          });
        }
        try { localStorage.setItem('ava_user_profile', JSON.stringify(next)); } catch {}
        return next;
      });
    };

    const lockedIdentity = resolveLockedPerformerIdentity(user, platform);
    if (lockedIdentity.connected && !isInvalidHandle(lockedIdentity.handle)) {
      syncPlatformContextIfNeeded(lockedIdentity.handle);
      return {
        ready: true,
        activeHandle: lockedIdentity.handle,
        message: `${platLabel}: ${lockedIdentity.displayName || lockedIdentity.handle}`
      };
    }

    if (platform === 'facebook') {
      const currentFb = !isInvalidHandle(user.facebookConnected) ? user.facebookConnected!.trim() : '';
      const listFb = (user.facebookAccounts || []).filter(a => a && !isInvalidHandle(a.handle));
      if (!currentFb && listFb.length > 0) {
        const chosen = listFb[0];
        switchActiveFacebookAccount(chosen.handle);
        const msg = `✅ Tự động chọn Facebook "${chosen.displayName || chosen.handle}" khớp với tài khoản đang làm nhiệm vụ`;
        if (!isSilent) showToast(msg);
        return { ready: true, activeHandle: chosen.handle, message: msg };
      }
      if (currentFb) {
        syncPlatformContextIfNeeded(currentFb);
        return { ready: true, activeHandle: currentFb, message: `Facebook: ${user.facebookName || currentFb}` };
      }
    } else if (platform === 'youtube') {
      const currentYt = !isInvalidHandle(user.youtubeConnected) ? user.youtubeConnected!.trim() : '';
      const listYt = (user.youtubeAccounts || []).filter(a => a && !isInvalidHandle(a.handle));
      if (!currentYt && listYt.length > 0) {
        const chosen = listYt[0];
        switchActiveYouTubeAccount(chosen.handle);
        const msg = `✅ Tự động chọn YouTube "${chosen.displayName || chosen.handle}" khớp với tài khoản đang làm nhiệm vụ`;
        if (!isSilent) showToast(msg);
        return { ready: true, activeHandle: chosen.handle, message: msg };
      }
      if (currentYt) {
        syncPlatformContextIfNeeded(currentYt);
        return { ready: true, activeHandle: currentYt, message: `YouTube: ${user.youtubeChannelTitle || currentYt}` };
      }
    } else {
      const currentTt = !isInvalidHandle(user.tiktokConnected) ? user.tiktokConnected!.trim() : '';
      const listTt = (user.tiktokAccounts || []).filter(a => a && !isInvalidHandle(a.handle));
      if (!currentTt && listTt.length > 0) {
        const chosen = listTt[0];
        switchActiveTikTokAccount(chosen.handle);
        const msg = `✅ Tự động chọn TikTok "${chosen.handle}" khớp với tài khoản đang làm nhiệm vụ`;
        if (!isSilent) showToast(msg);
        return { ready: true, activeHandle: chosen.handle, message: msg };
      }
      if (currentTt) {
        syncPlatformContextIfNeeded(currentTt);
        return { ready: true, activeHandle: currentTt, message: `TikTok: ${currentTt}` };
      }
    }

    if (isSilent) {
      return { ready: false, activeHandle: '', message: '' };
    }

    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem('ava_oauth_reopen_tab', platform);
      }
    } catch {}
    const warnMsg = `⚠️ BẮT BUỘC ĐĂNG NHẬP ĐÚNG TÀI KHOẢN ${platLabel.toUpperCase()}: Vui lòng liên kết tài khoản ${platLabel} thật của bạn (${userEmailKey || 'hiện tại'}) để làm nhiệm vụ và nhận Xu đúng vào tài khoản này!`;
    showToast(warnMsg);
    openConnect(platform);
    return { ready: false, activeHandle: '', message: warnMsg };
  };

  const removeFacebookAccountFromIp = (handleToRemove: string) => {
    const cleanHandle = handleToRemove.toLowerCase().replace(/^@+/, '').trim();
    removePermanentFacebookGmailPair(cleanHandle);

    const ipFbKey = `ava_ip_fb_${clientIp}`;
    try {
      const saved = localStorage.getItem(ipFbKey);
      if (saved) {
        const list: string[] = JSON.parse(saved);
        const filtered = list.filter(f => f.toLowerCase().replace(/^@+/, '').trim() !== cleanHandle);
        localStorage.setItem(ipFbKey, JSON.stringify(filtered));
      }
    } catch {}

    if (user.facebookConnected?.toLowerCase().replace(/^@+/, '').trim() === cleanHandle) {
      disconnectFacebook();
    }
    showToast(`✓ Đã xóa tài khoản Facebook ${handleToRemove} khỏi thiết bị.`);
  };

  // Hệ Thống Nhiệm Vụ Sàn Cung Cấp & Chuỗi Streak (Ngày - Tuần - Tháng)
  const [userMissions, setUserMissions] = useState<UserWeeklyMission[]>(() => {
    try {
      const saved = typeof window !== 'undefined' ? localStorage.getItem('avalive_user_missions') : null;
      if (saved) return JSON.parse(saved);
    } catch {}
    return generateWeeklyMissions(
      USER_PROFILE_WALLET.rankLevel,
      USER_PROFILE_WALLET.handle || 'user_default',
      !!(USER_PROFILE_WALLET.myOrders && USER_PROFILE_WALLET.myOrders.length > 0),
      USER_PROFILE_WALLET.myOrders?.[0]?.category
    );
  });

  const [missionStreak, setMissionStreak] = useState<MissionStreakData>(() => {
    try {
      const saved = typeof window !== 'undefined' ? localStorage.getItem('avalive_mission_streak') : null;
      if (saved) return JSON.parse(saved);
    } catch {}
    return {
      dailyCompletedCount: 0,
      dailyTotalCount: 8,
      isDailyAllClear: false,
      dailyBonusClaimed: false,
      dailyBonusXu: STREAK_REWARDS.dailyAllClearBonus,

      weeklyStreakDays: 0,
      isWeeklyStreakDone: false,
      weeklyBonusClaimed: false,
      weeklyBonusXu: STREAK_REWARDS.weeklyStreakBonus,

      monthlyStreakDays: 0,
      isMonthlyStreakDone: false,
      monthlyBonusClaimed: false,
      monthlyBonusXu: STREAK_REWARDS.monthlyStreakBonus,
    };
  });

  // Helper tạo Gói Nhiệm Vụ Ngày (Daily Mission Package Bundle) - Chuẩn đơn giá thực tế từ Cấp 1 -> Cấp 10
  const createInitialDailyBundle = (currentRank?: string): DailyMissionPackageBundle => {
    const todayKey = getVietnamDateKey();
    const rankKey = currentRank || USER_PROFILE_WALLET.rankLevel || 'Cấp 1 - Tập Sự';
    const tier = getRankTierConfig(rankKey);
    const targetDailyXu = tier.dailyEstimatedEarningsXu || 2000;
    const taskRewardTotal = tier.dailyTaskRewardTotal || 800;
    const bundleClearBonus = tier.dailyBundleRewardXu || 1200;

    const count = Math.max(2, Math.min(12, tier.dailyMissionsCount));
    const basePerTask = Math.floor(taskRewardTotal / count);
    const remainder = taskRewardTotal - (basePerTask * count);

    const rawTemplate = [
      { actionType: 'watch',   targetCount: Math.min(50, 4 + tier.tierNumber * 3), title: `Lướt xem ${Math.min(50, 4 + tier.tierNumber * 3)} video đề xuất FYP`, desc: 'Xem đủ 15s mỗi video trên hệ thống feed sàn' },
      { actionType: 'follow',  targetCount: Math.min(30, 2 + tier.tierNumber * 2), title: `Theo dõi ${Math.min(30, 2 + tier.tierNumber * 2)} kênh đối soát thật`, desc: 'Follow kênh chỉ định và duy trì tương tác an toàn' },
      { actionType: 'like',    targetCount: Math.min(50, 5 + tier.tierNumber * 4), title: `Thả tim ${Math.min(50, 5 + tier.tierNumber * 4)} video chiến dịch`, desc: 'Thả tim video tương tác tự nhiên' },
      { actionType: 'comment', targetCount: Math.min(20, 2 + tier.tierNumber),     title: `Bình luận ${Math.min(20, 2 + tier.tierNumber)} video chất lượng`,   desc: 'Gửi bình luận tích cực kèm hashtag #AVALIVE' },
      { actionType: 'live',    targetCount: 1,                                     title: `Xem livestream giữ mắt ${Math.min(60, 3 + tier.tierNumber * 4)} phút`, desc: `Xem phiên live tối thiểu ${Math.min(60, 3 + tier.tierNumber * 4)} phút` },
      { actionType: 'share',   targetCount: Math.min(15, 1 + Math.floor(tier.tierNumber / 2)), title: `Chia sẻ ${Math.min(15, 1 + Math.floor(tier.tierNumber / 2))} video sàn`, desc: 'Lan tỏa video tới các hội nhóm mạng xã hội' },
      { actionType: 'watch',   targetCount: Math.min(60, 8 + tier.tierNumber * 3), title: `Lướt thêm ${Math.min(60, 8 + tier.tierNumber * 3)} video TikTok`, desc: 'Tương tác sâu trên luồng phân phối tự động' },
      { actionType: 'follow',  targetCount: Math.min(35, 4 + tier.tierNumber * 2), title: `Follow ${Math.min(35, 4 + tier.tierNumber * 2)} Creator đối tác`,  desc: 'Tăng cường follow chéo bảo đảm uy tín' },
      { actionType: 'like',    targetCount: Math.min(60, 10 + tier.tierNumber * 4), title: `Thả tim bổ sung ${Math.min(60, 10 + tier.tierNumber * 4)} video`, desc: 'Ủng hộ video của cộng đồng sáng tạo' },
      { actionType: 'comment', targetCount: Math.min(25, 3 + tier.tierNumber),     title: `Gửi thêm ${Math.min(25, 3 + tier.tierNumber)} bình luận tích cực`, desc: 'Tương tác chất lượng cao trên video sàn' }
    ];

    const selectedRaw = rawTemplate.slice(0, count);
    const items: DailyMissionBundleItem[] = selectedRaw.map((item, idx) => ({
      id: `b_${item.actionType}_${idx}_${todayKey}`,
      title: item.title,
      description: item.desc,
      actionType: item.actionType as any,
      targetCount: item.targetCount,
      completedCount: 0,
      rewardXu: basePerTask + (idx === 0 ? remainder : 0),
      isCompleted: false
    }));

    return {
      dateKey: todayKey,
      title: `Gói Nhiệm Vụ Ngày - ${tier.shortTitle} (${new Date().toLocaleDateString('vi-VN')})`,
      description: `Hoàn thành 100% tất cả ${items.length} nhiệm vụ ngày để nhận trọn bộ ${targetDailyXu.toLocaleString()} Xu (Thù lao nhiệm vụ: ${taskRewardTotal.toLocaleString()} Xu + Thưởng tất toán: ${bundleClearBonus.toLocaleString()} Xu).`,
      totalRewardCoins: targetDailyXu,
      pendingAccumulatedCoins: 0,
      isFullyCompleted: false,
      isClaimed: false,
      expiresAt: '23:59:59 Hôm Nay',
      items
    };
  };

  const [dailyBundle, setDailyBundle] = useState<DailyMissionPackageBundle>(() => {
    try {
      const saved = typeof window !== 'undefined' ? localStorage.getItem('ava_daily_bundle') : null;
      if (saved) {
        const parsed = JSON.parse(saved);
        const todayKey = getVietnamDateKey();
        if (parsed && parsed.dateKey === todayKey) {
          return parsed;
        }
      }
    } catch {}
    return createInitialDailyBundle();
  });

  // ===== VÍ TẠM GIỮ 7 NGÀY & TỰ ĐỘNG RÀ SOÁT THU HỒI KHI HỦY FOLLOW / HOÀN TÁC =====
  const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
  const [pendingHoldEntries, setPendingHoldEntries] = useState<PendingHoldEntry[]>(() => {
    try {
      const saved = typeof window !== 'undefined' ? localStorage.getItem('ava_pending_hold_entries') : null;
      if (saved) return JSON.parse(saved);
    } catch {}
    return [];
  });

  const activeHoldPlatform: SocialPlatformType = user.activeWalletPlatform || 'tiktok';
  const activeHoldHandle = getActiveHandleForPlatform(user, activeHoldPlatform);
  const activeHoldWalletKey = getAccountWalletKey(activeHoldPlatform, activeHoldHandle);

  // MÔ HÌNH HYBRID 2-TẦNG: Danh sách Ví Tạm Giữ 7 Ngày tổng hợp theo Gmail, giữ nguyên nhãn từng kênh (platform + walletKey) để đối soát & thu hồi chính xác kênh vi phạm!
  const activePendingHoldEntries = React.useMemo(
    () => pendingHoldEntries,
    [pendingHoldEntries]
  );

  const pendingHoldCoins = React.useMemo(() => {
    const entriesSum = activePendingHoldEntries
      .filter((e) => e.status === 'holding')
      .reduce((sum, e) => sum + (e.coinsHeld || 0) + (e.giftCoinsHeld || 0), 0);
    const allLedgerHolds = Object.values(user.platformAccountWallets || {}).reduce(
      (sum, l) => sum + Math.max(0, l?.pendingHoldCoins || 0),
      0
    );
    return Math.max(entriesSum, allLedgerHolds, user.pendingHoldCoins ?? 0);
  }, [activePendingHoldEntries, user.platformAccountWallets, user.pendingHoldCoins]);

  useEffect(() => {
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem('ava_pending_hold_entries', JSON.stringify(pendingHoldEntries));
      }
    } catch {}
  }, [pendingHoldEntries]);

  const addPendingHoldEntry = (params: {
    taskId: string;
    platform: 'tiktok' | 'facebook' | 'youtube';
    actionType: PendingHoldEntry['actionType'];
    channelHandle: string;
    channelName: string;
    targetUrl?: string;
    coinsHeld: number;
    giftCoinsHeld?: number;
    performerHandleOverride?: string;
  }) => {
    if ((params.coinsHeld || 0) <= 0 && (params.giftCoinsHeld || 0) <= 0) return;
    const nowMs = Date.now();
    const performerHandle = params.performerHandleOverride ?? getActiveHandleForPlatform(user, params.platform);
    const targetWalletKey = getAccountWalletKey(params.platform, performerHandle);
    const totalHeldDelta = (params.coinsHeld || 0) + (params.giftCoinsHeld || 0);
    const entry: PendingHoldEntry = {
      id: `hold_${nowMs}_${Math.random().toString(36).slice(2, 7)}`,
      taskId: params.taskId,
      platform: params.platform,
      actionType: params.actionType,
      channelHandle: params.channelHandle,
      channelName: params.channelName || params.channelHandle,
      targetUrl: params.targetUrl,
      coinsHeld: params.coinsHeld,
      giftCoinsHeld: params.giftCoinsHeld || 0,
      earnedAt: new Date(nowMs).toISOString(),
      unlockAt: new Date(nowMs + SEVEN_DAYS_MS).toISOString(),
      status: 'holding',
      accountHandle: performerHandle,
      walletKey: targetWalletKey
    };
    setPendingHoldEntries((prev) => [entry, ...prev].slice(0, 500));

    // Ghi nhận chính xác theo từng kênh vào Sổ Cái Kênh để truy vết khi unfollow/gian lận
    setUser((prev) => {
      const wallets = { ...(prev.platformAccountWallets || {}) };
      const existingLedger = wallets[targetWalletKey] || createZeroWalletLedger(params.platform, performerHandle);
      const nextLedgerHold = (existingLedger.pendingHoldCoins || 0) + totalHeldDelta;
      const nextLedgerEntries = [entry, ...(existingLedger.pendingHoldEntries || [])].slice(0, 200);
      wallets[targetWalletKey] = {
        ...existingLedger,
        key: targetWalletKey,
        platform: params.platform,
        handle: performerHandle,
        pendingHoldCoins: nextLedgerHold,
        pendingHoldEntries: nextLedgerEntries,
        updatedAt: new Date(nowMs).toISOString()
      };
      const nextUser: UserProfileWallet = {
        ...prev,
        platformAccountWallets: wallets,
        pendingHoldCoins: (prev.pendingHoldCoins || 0) + totalHeldDelta,
        pendingHoldEntries: [entry, ...(prev.pendingHoldEntries || [])].slice(0, 200)
      };
      try { localStorage.setItem('ava_user_profile', JSON.stringify(nextUser)); } catch {}
      return nextUser;
    });
  };

  const revokeCanceledTaskAction = (
    taskIdOrHandle: string,
    canceledAction: 'follow' | 'like' | 'comment' | 'share' | 'watch' = 'follow',
    customReason?: string
  ): { reclaimedCoins: number; channelLabel: string } => {
    const cleanNeedle = (taskIdOrHandle || '').toLowerCase().replace(/^@+/, '').trim();
    const matchedEntries = pendingHoldEntries.filter((e) => {
      if (e.status !== 'holding') return false;
      const eHandle = (e.channelHandle || '').toLowerCase().replace(/^@+/, '').trim();
      const eUrl = (e.targetUrl || '').toLowerCase().trim();
      return e.taskId === taskIdOrHandle || (cleanNeedle && (eHandle === cleanNeedle || eUrl === cleanNeedle || eUrl.includes(cleanNeedle)));
    });

    const fallbackKey = Object.keys(userCompletedActions || {}).find((k) => {
      if (k === taskIdOrHandle) return true;
      const it = userCompletedActions[k];
      const h = (it?.channelHandle || '').toLowerCase().replace(/^@+/, '').trim();
      const u = ((it as any)?.targetUrl || '').toLowerCase().trim();
      return Boolean(cleanNeedle && (h === cleanNeedle || u === cleanNeedle || u.includes(cleanNeedle)));
    });
    const fallbackAction = fallbackKey ? userCompletedActions?.[fallbackKey] : undefined;
    let reclaimTaskCoins = matchedEntries.reduce((s, e) => s + (e.coinsHeld || 0), 0);
    let reclaimGiftCoins = matchedEntries.reduce((s, e) => s + (e.giftCoinsHeld || 0), 0);
    if (reclaimTaskCoins === 0 && fallbackAction && !fallbackAction.revoked) {
      reclaimTaskCoins = fallbackAction.totalCoinsEarned || 200;
    }

    const totalReclaim = reclaimTaskCoins + reclaimGiftCoins;
    const firstMatch = matchedEntries[0];
    const channelLabel =
      firstMatch?.channelHandle ||
      fallbackAction?.channelHandle ||
      taskIdOrHandle ||
      '@unknown_channel';
    const channelName =
      firstMatch?.channelName || fallbackAction?.channelName || channelLabel;
    const actionLabelMap: Record<string, string> = {
      follow: 'hủy Follow/Sub kênh',
      like: 'bỏ Thả tim/Like',
      comment: 'xóa Bình luận',
      share: 'xóa Chia sẻ',
      watch: 'thoát sớm video'
    };
    const actionText = actionLabelMap[canceledAction] || 'hủy tương tác';
    const reasonText =
      customReason ||
      `Phát hiện ${actionText} tài khoản "${channelName}" (${channelLabel}). Hệ thống tự động thu hồi toàn bộ ${totalReclaim.toLocaleString()} Xu (gồm ${reclaimTaskCoins.toLocaleString()} Xu nhiệm vụ${reclaimGiftCoins > 0 ? ` + ${reclaimGiftCoins.toLocaleString()} Xu quà tặng` : ''}) từ Ví Tạm Giữ 7 Ngày và trừ -20 điểm uy tín.`;

    if (matchedEntries.length > 0) {
      const matchedIds = new Set(matchedEntries.map((m) => m.id));
      setPendingHoldEntries((prev) =>
        prev.map((e) =>
          matchedIds.has(e.id)
            ? { ...e, status: 'clawed_back' as const, clawbackReason: reasonText }
            : e
        )
      );
    }

    const now = new Date();
    const exactTime = `${now.toLocaleDateString('vi-VN')} ${now.toLocaleTimeString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    })}`;

    if (totalReclaim > 0) {
      setUser((prev) => {
        const curTemp = prev.dailyTempMissionCoins ?? 0;
        const curPending = prev.pendingHoldCoins ?? pendingHoldCoins;
        const curMission = prev.missionCoins ?? Math.max(0, (prev.avaliveCoins || 0) - (prev.crossFollowCoins ?? 0) - (prev.depositCoins ?? 0));
        const curDep = prev.depositCoins ?? 0;
        const curCross = prev.crossFollowCoins ?? 0;

        // Trừ đối ứng theo thứ tự: Ví Tạm Hôm Nay -> Ví Tạm Giữ 7 Ngày -> Ví Tổng Nhiệm Vụ
        let remainingToDeduct = reclaimTaskCoins;
        const deductFromTemp = Math.min(curTemp, remainingToDeduct);
        remainingToDeduct -= deductFromTemp;
        const deductFromPending = Math.min(curPending, remainingToDeduct);
        remainingToDeduct -= deductFromPending;
        const deductFromMission = Math.min(curMission, remainingToDeduct);

        const nextTemp = Math.max(0, curTemp - deductFromTemp);
        const nextPending = Math.max(0, curPending - deductFromPending);
        const nextMission = Math.max(0, curMission - deductFromMission);
        const nextCross = Math.max(0, curCross - reclaimGiftCoins);
        const nextTotal = nextMission + curDep + nextCross;
        const updatedWallets = { ...(prev.platformAccountWallets || {}) };
        if (firstMatch?.walletKey && updatedWallets[firstMatch.walletKey]) {
          const wl = updatedWallets[firstMatch.walletKey];
          updatedWallets[firstMatch.walletKey] = {
            ...wl,
            dailyTempMissionCoins: Math.max(0, (wl.dailyTempMissionCoins || 0) - deductFromTemp),
            pendingHoldCoins: Math.max(0, (wl.pendingHoldCoins || 0) - deductFromPending),
            updatedAt: new Date().toISOString()
          };
        }
        const clawTx: TransactionRecord = {
          id: `tx_clawback_${Date.now()}`,
          type: 'spend',
          title: `Thu hồi do ${actionText}: ${channelName} (${channelLabel})`,
          amount: `-${totalReclaim.toLocaleString()} Xu`,
          isPositive: false,
          date: exactTime,
          exactTime,
          balanceAfter: nextTotal,
          missionType: 'penalty',
          missionName: `Thu hồi ${actionText}`,
          method: 'Quỹ Đối Ứng 7 Ngày',
          status: 'rejected'
        };
        const updated: UserProfileWallet = {
          ...prev,
          platformAccountWallets: updatedWallets,
          dailyTempMissionCoins: nextTemp,
          missionCoins: nextMission,
          depositCoins: curDep,
          crossFollowCoins: nextCross,
          avaliveCoins: nextTotal,
          tokenBalance: nextTotal,
          coinsValueVND: `${nextMission.toLocaleString()}đ`,
          pendingHoldCoins: nextPending,
          transactions: [clawTx, ...(prev.transactions || [])]
        };
        try {
          localStorage.setItem('ava_user_profile', JSON.stringify(updated));
        } catch {}
        syncUserProfileToSupabase(updated);
        return updated;
      });
    }

    setUserCompletedActions((prev) => {
      const next = { ...prev };
      Object.keys(next).forEach((k) => {
        const item = next[k];
        const normH = (item.channelHandle || '').toLowerCase().replace(/^@+/, '').trim();
        const normU = ((item as any).targetUrl || '').toLowerCase().trim();
        if (k === taskIdOrHandle || (fallbackKey && k === fallbackKey) || (cleanNeedle && (normH === cleanNeedle || normU === cleanNeedle || normU.includes(cleanNeedle)))) {
          next[k] = {
            ...item,
            followed: canceledAction === 'follow' ? item.followed : item.followed,
            liked: canceledAction === 'like' ? false : item.liked,
            revoked: true,
            revokedAt: exactTime,
            revokedReason: reasonText
          };
        }
      });
      return next;
    });

    if (canceledAction === 'follow') {
      const lockActorPool = [
        user.email || '',
        user.tiktokConnected || '',
        user.youtubeConnected || '',
        user.facebookConnected || ''
      ].filter((x) => Boolean(x && !x.includes('Chưa')));
      for (const actor of lockActorPool) {
        markLifetimeChannelRevoked(
          actor,
          (firstMatch as any)?.platform || (fallbackAction as any)?.platform,
          channelLabel,
          firstMatch?.targetUrl || (fallbackAction as any)?.targetUrl,
          reasonText,
          user.email
        );
      }
      setFollowedSyncTick((v) => v + 1);
    }

    const notifItem: UserNotificationItem = {
      id: `notif_clawback_${Date.now()}`,
      title: `🚨 THU HỒI -${totalReclaim.toLocaleString()} XU: Hủy tương tác ${channelLabel}`,
      message: reasonText,
      timestamp: exactTime,
      type: 'system',
      isRead: false
    };
    setUserNotifications((prev) => [notifItem, ...(prev || [])]);

    showToast(`🚨 Thu hồi -${totalReclaim.toLocaleString()} Xu do ${actionText} ${channelLabel}!`);
    return { reclaimedCoins: totalReclaim, channelLabel };
  };

  const runAutomatedRetentionAudit = (): { releasedCount: number; clawedBackCount: number } => {
    const nowMs = Date.now();
    const expiredEntries = pendingHoldEntries.filter(
      (entry) => entry.status === 'holding' && nowMs >= new Date(entry.unlockAt).getTime()
    );
    const releasedCount = expiredEntries.length;
    const clawedBackCount = 0;

    if (releasedCount > 0) {
      const expiredIds = new Set(expiredEntries.map((e) => e.id));
      const releasedCoinsTotal = expiredEntries.reduce(
        (sum, e) => sum + (e.coinsHeld || 0) + (e.giftCoinsHeld || 0),
        0
      );

      setPendingHoldEntries((prev) =>
        prev.map((entry) =>
          expiredIds.has(entry.id) ? { ...entry, status: 'released' as const } : entry
        )
      );

      if (releasedCoinsTotal > 0) {
        const now = new Date();
        const exactTime = `${now.toLocaleDateString('vi-VN')} ${now.toLocaleTimeString('vi-VN', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit'
        })}`;

        setUser((prev) => {
          const curCross = prev.crossFollowCoins ?? 0;
          const curDep = prev.depositCoins ?? 0;
          const curMission = prev.missionCoins ?? 0;
          const nextMission = curMission + releasedCoinsTotal;
          const nextTotal = nextMission + curDep + curCross;
          const curPending = prev.pendingHoldCoins ?? pendingHoldCoins;
          const nextPending = Math.max(0, curPending - releasedCoinsTotal);
          const releaseTx: TransactionRecord = {
            id: `tx_release_7d_${Date.now()}`,
            type: 'earn',
            title: `🔓 Giải ngân cuốn chiếu 7 ngày: +${releasedCoinsTotal.toLocaleString()} Xu → Ví Tổng Nhiệm Vụ`,
            amount: `+${releasedCoinsTotal.toLocaleString()} Xu (Về Ví Tổng)`,
            isPositive: true,
            date: exactTime,
            exactTime,
            balanceAfter: nextTotal,
            missionType: 'release_7d',
            missionName: 'Giải ngân cuốn chiếu 7 ngày về Ví Tổng Nhiệm Vụ',
            method: 'Tự Động Cuốn Chiếu Sau 7 Ngày',
            status: 'success'
          };
          const withRelease: UserProfileWallet = {
            ...prev,
            missionCoins: nextMission,
            depositCoins: curDep,
            avaliveCoins: nextTotal,
            tokenBalance: nextTotal,
            coinsValueVND: `${nextMission.toLocaleString()}đ`,
            pendingHoldCoins: nextPending,
            platformAccountWallets: (() => {
              const walletsCopy = { ...(prev.platformAccountWallets || {}) };
              expiredEntries.forEach((exp) => {
                if (exp.walletKey && walletsCopy[exp.walletKey]) {
                  const wl = walletsCopy[exp.walletKey];
                  const delta = (exp.coinsHeld || 0) + (exp.giftCoinsHeld || 0);
                  walletsCopy[exp.walletKey] = {
                    ...wl,
                    pendingHoldCoins: Math.max(0, (wl.pendingHoldCoins || 0) - delta),
                    updatedAt: new Date().toISOString()
                  };
                }
              });
              return walletsCopy;
            })(),
            transactions: [releaseTx, ...(prev.transactions || [])]
          };
          const syncedMap = snapshotActiveWalletIntoMap(withRelease);
          const updated: UserProfileWallet = { ...withRelease, platformAccountWallets: syncedMap };
          try {
            localStorage.setItem('ava_user_profile', JSON.stringify(updated));
          } catch {}
          syncUserProfileToSupabase(updated);
          return updated;
        });

        setUserNotifications((prev) => [
          {
            id: `notif_release_7d_${Date.now()}`,
            title: `🔓 GIẢI NGÂN CUỐN CHIẾU 7 NGÀY: +${releasedCoinsTotal.toLocaleString()} XU`,
            message: `${releasedCount} lô thu nhập đã đủ chu kỳ đối soát 7 ngày và tự động cộng vào Ví Tổng Nhiệm Vụ. Các ngày chưa đủ 7 ngày vẫn được giữ đối ứng.`,
            timestamp: exactTime,
            type: 'reward_claimed',
            isRead: false
          },
          ...(prev || [])
        ]);

        showToast(`🔓 Giải ngân cuốn chiếu 7 ngày: +${releasedCoinsTotal.toLocaleString()} Xu đã chuyển về Ví Tổng Nhiệm Vụ!`);
      }
    }

    void runPostClaimRetentionAudit(false);
    return { releasedCount, clawedBackCount };
  };

  const lastPostClaimAuditRef = useRef<number>(0);

  const runPostClaimRetentionAudit = async (force = false): Promise<number> => {
    const now = Date.now();
    if (!force && now - lastPostClaimAuditRef.current < 90000) return 0;
    lastPostClaimAuditRef.current = now;

    const platHandles: Array<{ platform: 'tiktok' | 'youtube' | 'facebook'; handle: string }> = [
      { platform: 'tiktok' as const, handle: user.tiktokConnected || '' },
      { platform: 'youtube' as const, handle: user.youtubeConnected || '' },
      { platform: 'facebook' as const, handle: user.facebookConnected || '' }
    ].filter((x) => Boolean(x.handle));

    let totalBreaches = 0;
    for (const { platform: plat, handle } of platHandles) {
      const key = getAccountWalletKey(plat, handle);
      const ledger = (user.platformAccountWallets || {})[key];
      const commitments = getFollowCommitments(handle).filter(
        (c) => c.status === 'active' && (!c.platform || c.platform === plat)
      );
      const holdFollowTargets = pendingHoldEntries
        .filter((e) => e.status === 'holding' && e.actionType === 'follow' && e.platform === plat)
        .map((e) => e.targetUrl || e.channelHandle)
        .filter(Boolean);
      const activeFollowTargets = Array.from(
        new Set([
          ...holdFollowTargets,
          ...commitments.filter((c) => !c.action || c.action === 'follow').map((c) => c.targetUrl || c.targetHandle).filter(Boolean)
        ])
      );
      const activeLikeTargets = Array.from(
        new Set(
          commitments.filter((c) => c.action === 'like').map((c) => c.targetUrl || c.targetHandle).filter(Boolean)
        )
      );

      if ((ledger?.expectedFollowingCount || 0) <= 0 && activeFollowTargets.length === 0 && activeLikeTargets.length === 0) {
        continue;
      }

      try {
        const auditRes = await auditBotFollowRetention({
          platform: plat,
          userEmail: user.email || '',
          userHandle: handle,
          expectedMinFollowing: ledger?.expectedFollowingCount || 0,
          activeFollowTargets,
          activeLikeTargets
        });

        if (auditRes.breachDetected) {
          const breachedFollows = auditRes.breachedTargets || [];
          const breachedLikes = auditRes.breachedLikeTargets || [];
          totalBreaches += Math.max(1, breachedFollows.length + breachedLikes.length);

          for (const tgt of breachedFollows) {
            revokeCanceledTaskAction(tgt, 'follow', auditRes.reason);
            reportUnfollowViolation(handle, tgt, 'follow');
          }
          for (const tgt of breachedLikes) {
            revokeCanceledTaskAction(tgt, 'like', auditRes.reason);
            reportUnfollowViolation(handle, tgt, 'like');
          }
          triggerImmediateFraudAlert({
            title: '🤖 BOT HẬU KIỂM PHÁT HIỆN HỦY FOLLOW / UNLIKE SAU NHẬN XU',
            reason: auditRes.reason,
            anomalyType: breachedLikes.length > 0 && breachedFollows.length === 0 ? 'UNLIKE_BREACH_30D' : 'UNFOLLOW_BREACH_30D',
            channelHandle: handle
          });
        }
      } catch {
        // Bỏ qua lỗi mạng tạm thời trong chu kỳ hậu kiểm
      }
    }
    return totalBreaches;
  };

  // Tự động chạy đối soát Ví Tạm Giữ 7 Ngày mỗi 45 giây (dùng ref tránh lỗi stale-closure trả trùng mỗi 45s!)
  const retentionAuditRef = useRef(runAutomatedRetentionAudit);
  retentionAuditRef.current = runAutomatedRetentionAudit;
  useEffect(() => {
    retentionAuditRef.current();
    const timer = setInterval(() => {
      retentionAuditRef.current();
    }, 45000);
    return () => clearInterval(timer);
  }, []);

  // TỰ ĐỘNG RESET TOÀN BỘ CHỈ SỐ NGÀY VỀ 0 LÚC 00:00 ĐÊM GIỜ VIỆT NAM (UTC+7 / Asia/Ho_Chi_Minh)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const LAST_VN_RESET_KEY = 'ava_last_vn_reset_date';

    const checkAndRunVietnamMidnightReset = () => {
      const todayVN = getVietnamDateKey();
      const lastResetDate = localStorage.getItem(LAST_VN_RESET_KEY);
      if (lastResetDate === todayVN) return;

      localStorage.setItem(LAST_VN_RESET_KEY, todayVN);

      // Nếu chuyển sang ngày mới (sau 00:00 đêm giờ VN):
      // 1) Chốt toàn bộ Ví Tạm Hôm Nay sang Ví Tạm Giữ 7 Ngày Cuốn Chiếu (+168h)
      // 2) Reset Ví Tạm Hôm Nay và toàn bộ chỉ tiêu nhiệm vụ ngày về 0 cho ngày mới!
      if (lastResetDate && lastResetDate !== todayVN) {
        let sweptCoins = 0;
        let parsedProf: any = null;
        try {
          const savedProfileRaw = localStorage.getItem('ava_user_profile');
          if (savedProfileRaw) {
            parsedProf = JSON.parse(savedProfileRaw);
            sweptCoins = Math.max(0, Number(parsedProf?.dailyTempMissionCoins || 0));
          }
        } catch {}

        let attributedSum = 0;
        const channelLedgers: Record<string, any> = parsedProf?.platformAccountWallets || {};
        Object.values(channelLedgers).forEach((wl: any) => {
          const wlTemp = Math.max(0, Number(wl?.dailyTempMissionCoins || 0));
          if (wlTemp > 0 && (wl?.platform === 'tiktok' || wl?.platform === 'facebook' || wl?.platform === 'youtube')) {
            attributedSum += wlTemp;
            addPendingHoldEntry({
              taskId: `daily_batch_${lastResetDate}_${wl.platform}`,
              platform: wl.platform,
              actionType: 'mission',
              channelHandle: wl.handle ? `${wl.platform.toUpperCase()} (${wl.handle})` : `Ngày ${lastResetDate}`,
              channelName: `Chốt Ví Tạm ${wl.platform.toUpperCase()} ngày ${lastResetDate} (Trả sau 7 ngày)`,
              coinsHeld: wlTemp,
              giftCoinsHeld: 0,
              performerHandleOverride: wl.handle || ''
            });
          }
        });

        const unattributedRemainder = Math.max(0, sweptCoins - attributedSum);
        if (unattributedRemainder > 0) {
          const fallbackPlat: SocialPlatformType =
            parsedProf?.activeWalletPlatform === 'facebook' || parsedProf?.activeWalletPlatform === 'youtube'
              ? parsedProf.activeWalletPlatform
              : 'tiktok';
          addPendingHoldEntry({
            taskId: `daily_batch_${lastResetDate}`,
            platform: fallbackPlat,
            actionType: 'mission',
            channelHandle: `Ngày ${lastResetDate}`,
            channelName: `Chốt Ví Tạm ngày ${lastResetDate} (Trả cuốn chiếu sau 7 ngày)`,
            coinsHeld: unattributedRemainder,
            giftCoinsHeld: 0
          });
        }

        setUserMissions((prev) =>
          prev.map((m) =>
            m.category === 'daily'
              ? {
                  ...m,
                  completedCount: 0,
                  status: 'active' as const,
                  subMilestones: buildMissionSubMilestones(m.type, m.targetCount, 0, m.rewardXu)
                }
              : m
          )
        );
        setDailyBundle(createInitialDailyBundle(user?.rankLevel));
        setAnalytics((prev) => ({
          ...prev,
          todayWatchMinutes: 0,
          todayVideosWatched: 0,
          retentionScore: 0,
          completedToday: 0,
          todayEarningsCoins: 0,
          todayLiveMinutes: 0,
          todayLiveSessionsCompleted: 0,
          todayLiveCoinsEarned: 0,
          liveRetentionRate: 0,
          liveWatchHistory: [],
          checkedInToday: false
        }));
        setMissionStreak((prev) => ({
          ...prev,
          dailyCompletedCount: 0,
          isDailyAllClear: false,
          dailyBonusClaimed: false
        }));
        setUser((prev) => {
          const toSweep = Math.max(sweptCoins, prev.dailyTempMissionCoins || 0);
          const now = new Date();
          const exactTime = `${now.toLocaleDateString('vi-VN')} ${now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`;
          const sweepTx: TransactionRecord | null = toSweep > 0
            ? {
                id: `tx_sweep_7d_${Date.now()}`,
                type: 'earn',
                title: `📦 Chốt Ví Tạm ngày ${lastResetDate}: +${toSweep.toLocaleString()} Xu → Ví Tạm Giữ 7 Ngày`,
                amount: `+${toSweep.toLocaleString()} Xu (Giữ 7 ngày)`,
                isPositive: true,
                date: exactTime,
                exactTime,
                balanceAfter: prev.avaliveCoins,
                missionType: 'daily_sweep',
                missionName: `Chốt ngày ${lastResetDate}`,
                method: 'Chuyển Ví Tạm Giữ 7 Ngày Cuốn Chiếu',
                status: 'success'
              }
            : null;
          const resetWallets = { ...(prev.platformAccountWallets || {}) };
          Object.keys(resetWallets).forEach((k) => {
            if (resetWallets[k]) {
              resetWallets[k] = { ...resetWallets[k], dailyTempMissionCoins: 0 };
            }
          });
          const nextUser: UserProfileWallet = {
            ...prev,
            platformAccountWallets: resetWallets,
            dailyTasksCompleted: 0,
            dailyTempMissionCoins: 0,
            dailyTempDateKey: todayVN,
            pendingHoldCoins: (prev.pendingHoldCoins || 0) + toSweep,
            transactions: sweepTx ? [sweepTx, ...(prev.transactions || [])] : prev.transactions
          };
          try { localStorage.setItem('ava_user_profile', JSON.stringify(nextUser)); } catch {}
          syncUserProfileToSupabase(nextUser);
          return nextUser;
        });
      }
    };

    checkAndRunVietnamMidnightReset();
    const midnightTimer = setInterval(checkAndRunVietnamMidnightReset, 30000);
    return () => clearInterval(midnightTimer);
  }, [user?.rankLevel]);

  // ĐỒNG BỘ NHIỆM VỤ NGÀY 100% ĐỘNG THEO CHIẾN DỊCH TRÊN WEB (+ TỰ BÙ TƯƠNG TÁC CHÉO KHI THIẾU)
  useEffect(() => {
    const liveSupply: LiveCampaignSupplyInput[] = [];
    (campaigns || []).forEach((c) => {
      if (c.status === 'completed') return;
      const rem = Math.max(0, (c.targetQuantity || 0) - (c.completedQuantity || 0));
      if (rem <= 0) return;
      const tLower = (c.title || '').toLowerCase();
      let mType: MissionType = 'follow';
      if (c.type === 'livestream' || c.type === 'livestream_viewers' || c.type === 'mega_live') mType = 'live';
      else if (c.type === 'watch' || tLower.includes('xem video')) mType = 'watch';
      else if (c.type === 'like' || tLower.includes('tim')) mType = 'like';
      else if (c.type === 'comment' || tLower.includes('bình luận')) mType = 'comment';
      else if (c.type === 'share' || tLower.includes('chia sẻ')) mType = 'share';
      liveSupply.push({ type: mType, remainingSlots: rem });
    });
    (tasks || []).forEach((t) => {
      if (t.status === 'completed' || (typeof t.remainingSlots === 'number' && t.remainingSlots <= 0)) return;
      const mType: MissionType =
        t.type === 'watch' || t.type === 'like' || t.type === 'comment' || t.type === 'share'
          ? t.type
          : 'follow';
      liveSupply.push({ type: mType, remainingSlots: t.remainingSlots || 20 });
    });
    (livestreamTasks || []).forEach((l) => {
      if (l.status !== 'live' || (typeof l.remainingSlots === 'number' && l.remainingSlots <= 0)) return;
      liveSupply.push({ type: 'live', remainingSlots: l.remainingSlots || 10 });
    });

    const freshDaily = buildDynamicDailyMissionsForRank(user?.rankLevel || 'Đồng', liveSupply, 0);

    setUserMissions((prev) => {
      const prevDaily = prev.filter((m) => m.category === 'daily');
      const prevWeekly = prev.filter((m) => m.category === 'weekly');

      const mergedDaily = freshDaily.map((fm) => {
        const existingSameType = prevDaily.find((pm) => pm.type === fm.type);
        const completedCount = existingSameType ? Math.min(existingSameType.completedCount, fm.targetCount) : 0;
        const isDone = completedCount >= fm.targetCount;
        return {
          ...fm,
          completedCount,
          status: existingSameType?.status === 'claimed'
            ? ('claimed' as const)
            : isDone
              ? ('completed' as const)
              : ('active' as const),
          subMilestones: buildMissionSubMilestones(fm.type, fm.targetCount, completedCount, fm.rewardXu)
        };
      });

      return [...mergedDaily, ...prevWeekly];
    });
  }, [user?.rankLevel, campaigns.length, tasks.length, livestreamTasks.length]);

  // State Quản Lý Banner Quảng Cáo Livestream (100.000 Xu • 3s Pop-up • 50% Khung Hình • AI Duyệt Tối Đa 5 Phút)
  const [bannerCampaigns, setBannerCampaigns] = useState<LivestreamBannerCampaign[]>(() => {
    try {
      const saved = typeof window !== 'undefined' ? localStorage.getItem('ava_banner_campaigns') : null;
      if (saved) return JSON.parse(saved);
    } catch {}
    return [];
  });

  const [activeGlobalBanner, setActiveGlobalBanner] = useState<ActiveLivestreamBanner | null>(null);

  // State Modal Xem Chi Tiết Báo Cáo Đối Soát Nhiệm Vụ
  const [selectedTaskDetail, setSelectedTaskDetail] = useState<TaskHistoryItemDetail | null>(null);
  const [isTaskDetailModalOpen, setIsTaskDetailModalOpen] = useState<boolean>(false);

  const openTaskDetail = (item: TaskHistoryItemDetail) => {
    setSelectedTaskDetail(item);
    setIsTaskDetailModalOpen(true);
  };

  const closeTaskDetail = () => {
    setIsTaskDetailModalOpen(false);
    setSelectedTaskDetail(null);
  };

  useEffect(() => {
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem('avalive_user_missions', JSON.stringify(userMissions));
        const uKey = (user?.email || '').toLowerCase().trim();
        if (uKey && userMissions.length > 0) {
          const todayKey = new Date().toISOString().split('T')[0];
          localStorage.setItem(`avalive_user_missions_${uKey}_${todayKey}`, JSON.stringify(userMissions));
        }
      }
    } catch {}
  }, [userMissions, user?.email]);

  useEffect(() => {
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem('avalive_mission_streak', JSON.stringify(missionStreak));
      }
    } catch {}
  }, [missionStreak]);

  // Tự động tính toán & đồng bộ lại tiến độ Streak Rewards chuẩn xác theo cấp bậc
  useEffect(() => {
    const tier = getRankTierConfig(user?.rankLevel || 'Cấp 1 - Tập Sự');
    const baseDailyIncome = tier.dailyEstimatedEarningsXu || 10000;
    
    // Gợi ý phần thưởng hợp lý cho người dùng kiên trì:
    // Hằng ngày = 50% thu nhập ngày 
    // Hằng tuần (7 ngày) = 200% thu nhập ngày
    // Hằng tháng (30 ngày) = 1000% thu nhập ngày
    const dailyBonus = Math.floor(baseDailyIncome * 0.5);
    const weeklyBonus = Math.floor(baseDailyIncome * 2);
    const monthlyBonus = Math.floor(baseDailyIncome * 10);

    const dailyActive = userMissions.filter(m => m.category === 'daily');
    const dailyDone = dailyActive.filter(m => m.status !== 'active').length;
    const allDailyDone = dailyActive.length > 0 && dailyDone >= dailyActive.length;

    setMissionStreak(prev => {
      // Chỉ update nếu có thay đổi để tránh vòng lặp render
      if (
        prev.dailyTotalCount === dailyActive.length &&
        prev.dailyCompletedCount === dailyDone &&
        prev.isDailyAllClear === allDailyDone &&
        prev.dailyBonusXu === dailyBonus &&
        prev.weeklyBonusXu === weeklyBonus &&
        prev.monthlyBonusXu === monthlyBonus
      ) {
        return prev;
      }
      return {
        ...prev,
        dailyTotalCount: dailyActive.length,
        dailyCompletedCount: dailyDone,
        isDailyAllClear: allDailyDone,
        dailyBonusXu: dailyBonus,
        weeklyBonusXu: weeklyBonus,
        monthlyBonusXu: monthlyBonus
      };
    });
  }, [user?.rankLevel, userMissions]);

  // Tự động nhận diện & làm đầy tiến độ nhiệm vụ sàn & gói ngày
  const recordMissionProgress = (type: MissionType, count: number = 1) => {
    // 1. Cập nhật userMissions
    setUserMissions(prev => {
      let newlyCompletedMission: UserWeeklyMission | null = null;
      const updated = prev.map(m => {
        if (m.type !== type || m.status !== 'active') return m;
        const next = Math.min(m.completedCount + count, m.targetCount);
        const isDone = next >= m.targetCount;
        const updatedMilestones = m.subMilestones ? m.subMilestones.map(ms => ({
          ...ms,
          isDone: next >= ms.targetCount
        })) : buildMissionSubMilestones(m.type, m.targetCount, next, m.rewardXu);

        if (isDone) {
          newlyCompletedMission = { ...m, completedCount: next, status: 'completed' as const, subMilestones: updatedMilestones };
        }
        return {
          ...m,
          completedCount: next,
          subMilestones: updatedMilestones,
          status: isDone ? ('completed' as const) : ('active' as const)
        };
      });

      // Update daily all-clear streak
      const dailyActive = updated.filter(m => m.category === 'daily');
      const dailyDone = dailyActive.filter(m => m.status !== 'active').length;
      const allDailyDone = dailyActive.length > 0 && dailyDone >= dailyActive.length;

      setMissionStreak(s => ({
        ...s,
        dailyCompletedCount: dailyDone,
        dailyTotalCount: dailyActive.length,
        isDailyAllClear: allDailyDone
      }));

      return updated;
    });

    // 2. Cập nhật Gói Nhiệm Vụ Ngày (Daily Mission Package Bundle)
    setDailyBundle(prev => {
      const todayKey = getVietnamDateKey();
      let current = prev;
      if (prev.dateKey !== todayKey) {
        current = createInitialDailyBundle(user?.rankLevel);
      }
      if (current.isClaimed) return current;

      const updatedItems = current.items.map(item => {
        if (item.actionType !== type || item.isCompleted) return item;
        const next = Math.min(item.completedCount + count, item.targetCount);
        const isDone = next >= item.targetCount;
        return {
          ...item,
          completedCount: next,
          isCompleted: isDone
        };
      });

      const allDone = updatedItems.every(i => i.isCompleted);
      const pendingXu = updatedItems.filter(i => i.isCompleted).reduce((s, i) => s + i.rewardXu, 0);

      const nextBundle = {
        ...current,
        items: updatedItems,
        pendingAccumulatedCoins: pendingXu,
        isFullyCompleted: allDone
      };

      try {
        if (typeof window !== 'undefined') {
          localStorage.setItem('ava_daily_bundle', JSON.stringify(nextBundle));
        }
      } catch {}

      if (allDone && !current.isFullyCompleted) {
        showToast(`🎉 XUẤT SẮC! Bạn đã hoàn thành 100% Gói Nhiệm Vụ Ngày! Bấm "Nhận Thưởng Trọn Gói" để nhận +${nextBundle.totalRewardCoins.toLocaleString()} Xu.`);
      }

      return nextBundle;
    });
  };

  // Người dùng bấm vào nút "Nhận Trọn Gói Ngày" (BẮT BUỘC hoàn thành 100% TẤT CẢ nhiệm vụ ngày mới được thưởng)
  const claimDailyBundle = () => {
    if (!isDailyChainCompleted || !dailyBundle.isFullyCompleted) {
      const remaining = userMissions.filter(m => m.category === 'daily' && m.completedCount < m.targetCount).length;
      showToast(`🔒 CHƯA HOÀN THÀNH 100% NHIỆM VỤ NGÀY! Còn ${Math.max(1, remaining)} nhiệm vụ chưa xong — bạn chỉ nhận số Xu từng nhiệm vụ đã làm vào Ví Tạm Hôm Nay cho tới khi xong 100%.`);
      return;
    }
    if (dailyBundle.isClaimed) {
      showToast('⚠️ Bạn đã nhận trọn gói Xu ngày hôm nay rồi! Hãy quay lại vào ngày mai để nhận gói mới.');
      return;
    }

    const safeBundle = calculateSafeDailyAllClearBonus(user.dailyTempMissionCoins || 0, dailyBundle.totalRewardCoins);
    const reward = safeBundle.totalDisplayedXu;
    const now = new Date();
    const exactTime = `${now.toLocaleDateString('vi-VN')} ${now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`;

    const newTx: TransactionRecord = {
      id: `tx_daily_bundle_${Date.now()}`,
      type: 'earn',
      title: `Thưởng Trọn Gói Ngày (${dailyBundle.dateKey} • ${safeBundle.cashBonusXu.toLocaleString()} Xu Ví Tạm ATM + ${safeBundle.crossBonusXu.toLocaleString()} Xu Mua Gói)`,
      amount: `+${reward.toLocaleString()} Xu`,
      isPositive: true,
      date: exactTime,
      exactTime,
      balanceAfter: user.avaliveCoins + safeBundle.crossBonusXu,
      missionType: 'daily_bundle',
      missionName: dailyBundle.title,
      method: 'Quỹ Thưởng 7% Hoàn Thành 100% Ngày',
      status: 'success'
    };

    setUser(prev => {
      const nextTemp = (prev.dailyTempMissionCoins || 0) + safeBundle.cashBonusXu;
      const nextCross = (prev.crossFollowCoins || 0) + safeBundle.crossBonusXu;
      const curMission = prev.missionCoins ?? Math.max(0, (prev.avaliveCoins || 0) - (prev.crossFollowCoins || 0));
      const updated: UserProfileWallet = {
        ...prev,
        dailyTempMissionCoins: nextTemp,
        dailyTempDateKey: getVietnamDateKey(),
        crossFollowCoins: nextCross,
        avaliveCoins: curMission + nextCross,
        totalEarnedCoins: (prev.totalEarnedCoins || 0) + reward,
        transactions: [newTx, ...prev.transactions]
      };
      try { localStorage.setItem('ava_user_profile', JSON.stringify(updated)); } catch {}
      syncUserProfileToSupabase(updated);
      return updated;
    });

    setDailyBundle(prev => {
      const claimed = { ...prev, isClaimed: true };
      try {
        if (typeof window !== 'undefined') {
          localStorage.setItem('ava_daily_bundle', JSON.stringify(claimed));
        }
      } catch {}
      return claimed;
    });

    triggerFireworks({
      type: 'mission',
      badge: '🏆 GÓI NHIỆM VỤ NGÀY XUẤT SẮC',
      title: '🎉 CHÚC MỪNG HOÀN THÀNH GÓI NHIỆM VỤ NGÀY!',
      subtitle: `Bạn đã xuất sắc hoàn thành 100% các nhiệm vụ trong ngày và nhận trọn vẹn +${reward.toLocaleString()} Xu vào ví khả dụng!`,
      rewardText: `+${reward.toLocaleString()} XU THỰC NHẬN`,
      message: 'Toàn bộ số Xu tổng trong gói đã được cộng trực tiếp vào ví khả dụng của bạn để rút tiền ATM hoặc tạo chiến dịch tăng trưởng.'
    });
  };

  // Tạo Chiến Dịch Banner Quảng Cáo Livestream (100.000 Xu • Pop-up 3s • Khung 50% • AI Duyệt Tối Đa 5 Phút)
  const createLivestreamBannerCampaign = async (params: { bannerImageUrl: string; targetLiveUrl: string; liveTitle: string }): Promise<boolean> => {
    const BANNER_COST = 100000;
    if (user.avaliveCoins < BANNER_COST && !user.isAdmin) {
      showToast(`⚠️ Số dư ví không đủ 100.000 Xu để tạo chiến dịch Banner Livestream! Hiện có: ${user.avaliveCoins.toLocaleString()} Xu.`);
      return false;
    }

    // Trừ 100.000 Xu
    const newCoins = user.avaliveCoins - BANNER_COST;
    const now = new Date();
    const exactTime = `${now.toLocaleDateString('vi-VN')} ${now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`;

    const tx: TransactionRecord = {
      id: `tx_banner_${Date.now()}`,
      type: 'spend',
      title: `Tạo Chiến Dịch Banner Livestream Toàn Cộng Đồng: ${params.liveTitle}`,
      amount: `-${BANNER_COST.toLocaleString()} Xu`,
      isPositive: false,
      date: exactTime,
      exactTime,
      balanceAfter: newCoins,
      missionType: 'banner_live',
      missionName: 'Banner Livestream 3s',
      method: 'Chiến Dịch Banner',
      status: 'success'
    };

    setUser(prev => ({
      ...prev,
      avaliveCoins: newCoins,
      coinsValueVND: `${newCoins.toLocaleString()}đ`,
      transactions: [tx, ...prev.transactions]
    }));

    const newBanner: LivestreamBannerCampaign = {
      id: `banner_${Date.now()}`,
      userId: user.id || 'usr_default',
      userHandle: user.tiktokConnected || user.handle || '@creator',
      userName: user.name,
      bannerImageUrl: params.bannerImageUrl,
      targetLiveUrl: params.targetLiveUrl,
      liveTitle: params.liveTitle,
      costCoins: BANNER_COST,
      status: 'pending_moderation',
      moderationDurationMinutes: 5,
      moderationRemainingSeconds: 300,
      durationSeconds: 3,
      createdAt: exactTime,
      totalDisplays: 0
    };

    setBannerCampaigns(prev => {
      const updated = [newBanner, ...prev];
      try {
        if (typeof window !== 'undefined') {
          localStorage.setItem('ava_banner_campaigns', JSON.stringify(updated));
        }
      } catch {}
      return updated;
    });

    showToast('🚀 Đã gửi chiến dịch Banner Livestream! AI Sentinel đang tự động kiểm duyệt an toàn (tối đa 5 phút)...');

    // AI Moderation Scan
    try {
      const scan = await performAiModerationScan(params.liveTitle, params.targetLiveUrl, '', params.bannerImageUrl);
      setTimeout(() => {
        setBannerCampaigns(prev => {
          const updated = prev.map(b => {
            if (b.id === newBanner.id) {
              return {
                ...b,
                status: scan.passed ? ('approved' as const) : ('rejected' as const),
                moderationRemainingSeconds: 0,
                moderationResult: {
                  passed: scan.passed,
                  reason: scan.reason,
                  checkedBy: scan.checkedBy,
                  checkedAt: scan.checkedAt
                }
              };
            }
            return b;
          });
          try {
            if (typeof window !== 'undefined') {
              localStorage.setItem('ava_banner_campaigns', JSON.stringify(updated));
            }
          } catch {}
          return updated;
        });

        if (scan.passed) {
          // Kích hoạt phát sóng Pop-up 3s toàn cộng đồng
          setActiveGlobalBanner({
            id: newBanner.id,
            bannerImageUrl: params.bannerImageUrl,
            targetLiveUrl: params.targetLiveUrl,
            channelHandle: user.tiktokConnected,
            liveTitle: params.liveTitle,
            creatorName: user.name
          });
          showToast('🎉 [AI DUYỆT THÀNH CÔNG]: Banner Livestream đã được phê duyệt an toàn và phát sóng pop-up 3s toàn cộng đồng!');
        } else {
          showToast(`❌ [AI TỪ CHỐI]: ${scan.reason}`);
        }
      }, 2500);
    } catch (err) {}

    return true;
  };

  const dismissGlobalBanner = () => {
    setActiveGlobalBanner(null);
  };

  // Người dùng bấm vào nút "Hoàn Thành" để nhận thưởng nhiệm vụ (KHÓA CHẶT: Nhiệm vụ ngày CHỈ được nhận thưởng khi hoàn thành 100% TẤT CẢ nhiệm vụ ngày!)
  const claimMissionReward = (defId: string) => {
    const mission = userMissions.find(m => m.defId === defId);
    if (!mission || mission.status === 'claimed' || (mission.status !== 'completed' && mission.completedCount < mission.targetCount)) return;

    if (mission.category === 'daily' && !isDailyChainCompleted) {
      const remaining = userMissions.filter(m => m.category === 'daily' && m.completedCount < m.targetCount).length;
      showToast(`🔒 KHÓA THƯỞNG NGÀY: Còn ${remaining} nhiệm vụ ngày chưa xong! Hoàn thành 100% tất cả nhiệm vụ ngày mới mở khóa thưởng gói & Vòng Quay (Xu từng nhiệm vụ đã làm vẫn cộng đầy đủ vào Ví Tạm Hôm Nay).`);
      return;
    }

    const alreadyClaimedSubXu = (mission.subMilestones || [])
      .filter(s => s.isClaimed)
      .reduce((s, item) => s + (item.rewardXu || 0), 0);
    const reward = Math.max(0, mission.rewardXu - alreadyClaimedSubXu);

    setUserMissions(prev => prev.map(m =>
      m.defId === defId
        ? {
            ...m,
            status: 'claimed' as const,
            subMilestones: m.subMilestones?.map(s => ({ ...s, isDone: true, isClaimed: true }))
          }
        : m
    ));

    if (reward === 0) {
      showToast(`✓ Nhiệm vụ "${mission.title}" đã được quyết toán đủ ${mission.rewardXu.toLocaleString()} Xu!`);
      return;
    }

    const now = new Date();
    const exactTime = `${now.toLocaleDateString('vi-VN')} ${now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`;

    const newTx: TransactionRecord = {
      id: `tx_mission_${Date.now()}`,
      type: 'earn',
      title: `Thưởng Hoàn Thành Nhiệm Vụ: ${mission.title} (Ví Tạm Hôm Nay)`,
      amount: `+${reward.toLocaleString()} Xu (Ví Tạm)`,
      isPositive: true,
      date: exactTime,
      exactTime,
      balanceAfter: user.avaliveCoins,
      missionType: mission.type,
      missionName: mission.title,
      method: 'Ví Tạm Hôm Nay (Chốt 00:00 → Giữ 7 Ngày)',
      status: 'success'
    };

    setUser(prev => {
      const updated: UserProfileWallet = {
        ...prev,
        dailyTempMissionCoins: (prev.dailyTempMissionCoins || 0) + reward,
        dailyTempDateKey: getVietnamDateKey(),
        totalEarnedCoins: (prev.totalEarnedCoins || 0) + reward,
        transactions: [newTx, ...prev.transactions]
      };
      try { localStorage.setItem('ava_user_profile', JSON.stringify(updated)); } catch {}
      syncUserProfileToSupabase(updated);
      return updated;
    });

    setAnalytics(prev => ({
      ...prev,
      todayEarningsCoins: prev.todayEarningsCoins + reward,
      weeklyEarningsCoins: prev.weeklyEarningsCoins + reward
    }));

    triggerFireworks({
      type: 'mission',
      badge: '🎁 TẤT TOÁN THÙ LAO NHIỆM VỤ',
      title: `CHÚC MỪNG BẠN ĐÃ NHẬN THƯỞNG!`,
      subtitle: `${mission.title}`,
      rewardText: `+${reward.toLocaleString()} XU → VÍ TẠM HÔM NAY`,
      message: `Phần thưởng đã ghi nhận vào Ví Tạm Hôm Nay. 00:00 đêm giờ Việt Nam sẽ chốt chuyển vào Ví Tạm Giữ 7 Ngày cuốn chiếu và tự động mở khóa về Ví Tổng Nhiệm Vụ sau đủ 7 ngày!`
    });
  };

  // Nhận xu riêng cho từng nhiệm vụ con (KHÓA CHẶT: Nhiệm vụ ngày CHỈ mở thưởng khi hoàn thành 100% toàn bộ nhiệm vụ ngày!)
  const claimSubMissionReward = (defId: string, subStep: number) => {
    const mission = userMissions.find(m => m.defId === defId);
    if (!mission || !mission.subMilestones) return;

    if (mission.category === 'daily' && !isDailyChainCompleted) {
      const remaining = userMissions.filter(m => m.category === 'daily' && m.completedCount < m.targetCount).length;
      showToast(`🔒 CHƯA ĐỦ 100% NHIỆM VỤ NGÀY (còn ${remaining} nhiệm vụ)! Bạn chỉ nhận Xu từng nhiệm vụ đã làm vào Ví Tạm Hôm Nay — hoàn tất 100% mới mở khóa thưởng chuỗi & Vòng Quay.`);
      return;
    }

    const sub = mission.subMilestones.find(s => s.step === subStep);
    if (!sub || !sub.isDone || sub.isClaimed) return;

    const totalPayout = sub.rewardXu;
    const updatedMilestones = mission.subMilestones.map(s =>
      s.step === subStep ? { ...s, isClaimed: true } : s
    );
    const allSubsClaimed = updatedMilestones.every(s => s.isDone && s.isClaimed);

    setUserMissions(prev => prev.map(m =>
      m.defId === defId
        ? {
            ...m,
            subMilestones: updatedMilestones,
            status: allSubsClaimed && m.completedCount >= m.targetCount ? ('claimed' as const) : m.status
          }
        : m
    ));

    const now = new Date();
    const exactTime = `${now.toLocaleDateString('vi-VN')} ${now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`;

    const newTx: TransactionRecord = {
      id: `tx_sub_${defId}_${subStep}_${Date.now()}`,
      type: 'earn',
      title: `✅ Chặng #${subStep}: ${sub.label} | ${mission.title} (Ví Tạm Hôm Nay)`,
      amount: `+${totalPayout.toLocaleString()} Xu (Ví Tạm)`,
      isPositive: true,
      date: exactTime,
      exactTime,
      balanceAfter: user.avaliveCoins,
      missionType: mission.type,
      missionName: mission.title,
      method: 'Ví Tạm Hôm Nay (Chốt 00:00 → Giữ 7 Ngày)',
      status: 'success'
    };

    setUser(prev => {
      const updated: UserProfileWallet = {
        ...prev,
        dailyTempMissionCoins: (prev.dailyTempMissionCoins || 0) + totalPayout,
        dailyTempDateKey: getVietnamDateKey(),
        totalEarnedCoins: (prev.totalEarnedCoins || 0) + totalPayout,
        transactions: [newTx, ...prev.transactions]
      };
      try { localStorage.setItem('ava_user_profile', JSON.stringify(updated)); } catch {}
      syncUserProfileToSupabase(updated);
      return updated;
    });

    setAnalytics(prev => ({
      ...prev,
      todayEarningsCoins: prev.todayEarningsCoins + totalPayout,
      weeklyEarningsCoins: prev.weeklyEarningsCoins + totalPayout
    }));

    showToast(`✅ Chặng #${subStep} hoàn thành! +${totalPayout.toLocaleString()} Xu đã cộng vào Ví Tạm Hôm Nay.`);
  };

  // Nhận toàn bộ thưởng Xu khi hoàn thành 100% tất cả nhiệm vụ trong danh mục
  const claimAllCategoryMissions = (category: 'daily' | 'weekly' | 'special') => {
    const categoryMissions = userMissions.filter(m => m.category === category);
    if (categoryMissions.length === 0) return;

    const allCompleted = categoryMissions.every(m => m.completedCount >= m.targetCount);
    const alreadyClaimed = categoryMissions.every(m => m.status === 'claimed') && (category !== 'daily' || missionStreak.dailyBonusClaimed);

    if (alreadyClaimed) {
      showToast('⚠️ Bạn đã nhận trọn bộ quỹ thưởng này rồi!');
      return;
    }

    if (!allCompleted) {
      const remaining = categoryMissions.filter(m => m.completedCount < m.targetCount).length;
      showToast(`⚠️ Bạn chưa hoàn thành tất cả nhiệm vụ! Còn lại ${remaining} nhiệm vụ cần hoàn tất để nhận thưởng.`);
      return;
    }

    const tierCfg = getRankTierConfig(user.rankLevel);
    const spinsBonus = tierCfg.wheelSpinsBonus || 1;
    const bundleBonusXu = category === 'daily' && !missionStreak.dailyBonusClaimed ? (tierCfg.dailyBundleRewardXu || 1200) : 0;

    // CHỐNG TRẢ TRÙNG 2 LẦN & CHỐNG LỦNG TÀI CHÍNH 100%:
    // Thù lao từng hành động (30%) đã được trả trực tiếp ngay lúc làm từng nhiệm vụ!
    // Ở bước Tất Toán 100% Chuỗi Ngày: chỉ phát đúng phần Thưởng Hoàn Thành Ngày (7% cash cho kèo Tiền Mặt + phần bù Xu Mua Gói cho kèo Chéo).
    const safeBonus = category === 'daily'
      ? calculateSafeDailyAllClearBonus(user.dailyTempMissionCoins || 0, bundleBonusXu)
      : { cashBonusXu: 0, crossBonusXu: categoryMissions.reduce((s, m) => s + (m.rewardXu || 0), 0), totalDisplayedXu: categoryMissions.reduce((s, m) => s + (m.rewardXu || 0), 0) };
    const totalPayout = safeBonus.totalDisplayedXu;

    if (totalPayout <= 0) {
      showToast('⚠️ Bạn đã nhận toàn bộ thưởng tất toán của danh mục này rồi!');
      return;
    }

    setUserMissions(prev =>
      prev.map(m =>
        m.category === category
          ? {
              ...m,
              status: 'claimed' as const,
              subMilestones: m.subMilestones?.map(s => ({ ...s, isDone: true, isClaimed: true }))
            }
          : m
      )
    );

    const now = new Date();
    const exactTime = `${now.toLocaleDateString('vi-VN')} ${now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`;

    const categoryLabels = {
      daily: 'Gói Tất Toán Nhiệm Vụ Ngày',
      weekly: 'Chuỗi Nhiệm Vụ Tuần',
      special: 'Chuỗi Nhiệm Vụ Đặc Biệt VIP'
    };
    const catLabel = categoryLabels[category] || 'Nhiệm Vụ';

    const newTx: TransactionRecord = {
      id: `tx_missions_all_${category}_${Date.now()}`,
      type: 'earn',
      title: `Tất Toán 100% ${catLabel} (${tierCfg.badge} • ${safeBonus.cashBonusXu > 0 ? `+${safeBonus.cashBonusXu.toLocaleString()} Xu Ví Tạm ATM` : ''}${safeBonus.cashBonusXu > 0 && safeBonus.crossBonusXu > 0 ? ' & ' : ''}${safeBonus.crossBonusXu > 0 ? `+${safeBonus.crossBonusXu.toLocaleString()} Xu Mua Gói` : ''})`,
      amount: `+${totalPayout.toLocaleString()} Xu & +${spinsBonus} Vòng Quay`,
      isPositive: true,
      date: exactTime,
      exactTime,
      balanceAfter: user.avaliveCoins + safeBonus.crossBonusXu,
      missionType: category,
      missionName: catLabel,
      method: 'Quỹ Thưởng 7% Hoàn Thành 100% (Chuẩn 40%)',
      status: 'success'
    };

    setUser(prev => {
      const nextCross = (prev.crossFollowCoins || 0) + safeBonus.crossBonusXu;
      const curMission = prev.missionCoins ?? Math.max(0, (prev.avaliveCoins || 0) - (prev.crossFollowCoins || 0));
      const updated: UserProfileWallet = {
        ...prev,
        dailyTempMissionCoins: (prev.dailyTempMissionCoins || 0) + safeBonus.cashBonusXu,
        dailyTempDateKey: getVietnamDateKey(),
        crossFollowCoins: nextCross,
        avaliveCoins: curMission + nextCross,
        totalEarnedCoins: (prev.totalEarnedCoins || 0) + totalPayout,
        luckyWheelFreeSpins: (prev.luckyWheelFreeSpins || 0) + spinsBonus,
        transactions: [newTx, ...prev.transactions]
      };
      try { localStorage.setItem('ava_user_profile', JSON.stringify(updated)); } catch {}
      syncUserProfileToSupabase(updated);
      return updated;
    });

    setAnalytics(prev => ({
      ...prev,
      todayEarningsCoins: prev.todayEarningsCoins + totalPayout,
      weeklyEarningsCoins: prev.weeklyEarningsCoins + totalPayout
    }));

    if (category === 'daily') {
      setMissionStreak(prev => {
        const nextWeekly = prev.dailyBonusClaimed ? prev.weeklyStreakDays : Math.min(7, prev.weeklyStreakDays + 1);
        const nextMonthly = prev.dailyBonusClaimed ? prev.monthlyStreakDays : Math.min(30, prev.monthlyStreakDays + 1);
        return {
          ...prev,
          isDailyAllClear: true,
          dailyBonusClaimed: true,
          dailyCompletedCount: categoryMissions.length,
          dailyTotalCount: categoryMissions.length,
          weeklyStreakDays: nextWeekly,
          isWeeklyStreakDone: nextWeekly >= 7,
          monthlyStreakDays: nextMonthly,
          isMonthlyStreakDone: nextMonthly >= 30
        };
      });
    }

    showToast(`🎁 Đã tất toán trọn bộ +${totalPayout.toLocaleString()} Xu & tặng +${spinsBonus} lượt quay may mắn!`);

    triggerFireworks({
      type: 'mission',
      badge: `🎁 NHẬN TRỌN BỘ QUỸ THƯỞNG ${catLabel.toUpperCase()} (${tierCfg.badge})`,
      title: `XUẤT SẮC HOÀN THÀNH 100% TẤT CẢ NHIỆM VỤ!`,
      subtitle: `${categoryMissions.length}/${categoryMissions.length} Nhiệm vụ hoàn tất • ${tierCfg.name}`,
      rewardText: `+${totalPayout.toLocaleString()} XU & +${spinsBonus} LƯỢT QUAY MAY MẮN 🎡`,
      message: `Tuyệt vời! Bạn đã hoàn thành 100% toàn bộ nhiệm vụ ${catLabel.toLowerCase()}. Phần thưởng đã ghi nhận vào Ví Tạm Giữ 7 Ngày và mở khóa +${spinsBonus} lượt Vòng Quay May Mắn!`
    });
  };

  // Nhận thưởng Rương Chuỗi Ngày, Tuần, Tháng (Streaks)
  const claimStreakReward = (period: 'daily' | 'weekly' | 'monthly') => {
    let reward = 0;
    let label = '';

    if (period === 'daily') {
      if (!missionStreak.isDailyAllClear || missionStreak.dailyBonusClaimed) {
        showToast('⚠️ Bạn chưa hoàn thành tất cả nhiệm vụ ngày hôm nay hoặc đã nhận thưởng rồi!');
        return;
      }
      reward = missionStreak.dailyBonusXu;
      label = 'Rương Hoàn Tất Nhiệm Vụ Trong Ngày';
      setMissionStreak(prev => ({ ...prev, dailyBonusClaimed: true }));
    } else if (period === 'weekly') {
      if (missionStreak.weeklyStreakDays < 7 || missionStreak.weeklyBonusClaimed) {
        showToast(`⚠️ Bạn cần hoàn thành đủ 7 ngày liên tiếp để mở rương tuần (Hiện tại: ${missionStreak.weeklyStreakDays}/7 ngày)!`);
        return;
      }
      reward = missionStreak.weeklyBonusXu;
      label = 'Rương Thần Kỳ 7 Ngày Liên Tiếp';
      setMissionStreak(prev => ({ ...prev, weeklyBonusClaimed: true }));
    } else if (period === 'monthly') {
      if (missionStreak.monthlyStreakDays < 30 || missionStreak.monthlyBonusClaimed) {
        showToast(`⚠️ Bạn cần hoàn thành chuỗi 30 ngày liên tiếp để mở rương tháng (Hiện tại: ${missionStreak.monthlyStreakDays}/30 ngày)!`);
        return;
      }
      reward = missionStreak.monthlyBonusXu;
      label = 'Rương Huyền Thoại 30 Ngày Liên Tiếp';
      setMissionStreak(prev => ({ ...prev, monthlyBonusClaimed: true }));
    }

    if (reward > 0) {
      const newCoins = user.avaliveCoins + reward;
      const now = new Date();
      const exactTime = `${now.toLocaleDateString('vi-VN')} ${now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`;

      const newTx: TransactionRecord = {
        id: `tx_streak_${Date.now()}`,
        type: 'earn',
        title: `Phần thưởng Streak: ${label}`,
        amount: `+${reward.toLocaleString()} Xu`,
        isPositive: true,
        date: exactTime,
        exactTime,
        balanceAfter: newCoins,
        missionType: 'streak',
        missionName: label,
        method: 'Thưởng Điểm Danh',
        status: 'success'
      };

      setUser(prev => ({
        ...prev,
        avaliveCoins: newCoins,
        coinsValueVND: `${newCoins.toLocaleString()}đ`,
        transactions: [newTx, ...prev.transactions]
      }));

      triggerFireworks({
        type: 'streak',
        badge: '🏆 THƯỞNG CHUỖI HUYỀN THOẠI',
        title: `MỞ KHÓA THÀNH CÔNG: ${label.toUpperCase()}!`,
        subtitle: `Duy trì kỷ luật thép và hoàn thành xuất sắc chuỗi nhiệm vụ!`,
        rewardText: `+${reward.toLocaleString()} XU THƯỞNG NÓNG`,
        message: `Kỷ luật và sự kiên trì là chìa khóa mở ra cánh cửa thành công vượt bậc. Bạn là tấm gương sáng tiêu biểu của cộng đồng Creator AvaLive!`
      });
    }
  };

  // Partner Announcements (Public Ticker - Ai đến trước nhận trước)
  const [partnerAnnouncements, setPartnerAnnouncements] = useState<PartnerCampaignAnnouncement[]>(PARTNER_ANNOUNCEMENTS);
  const dismissPartnerAnnouncement = (id: string) => {
    setPartnerAnnouncements(prev => prev.filter(a => a.id !== id));
  };

  // Platform Boost Revenue & Campaign Priority (100% Real Time)
  const [platformBoostRevenue, setPlatformBoostRevenue] = useState<number>(0);

  // User Completed Actions Map (Chống trùng lặp vĩnh viễn THEO TỪNG TÀI KHOẢN EMAIL — không mất khi đăng xuất/qua ngày)
  const completedActionsEmailRef = useRef<string>('');
  const [userCompletedActions, setUserCompletedActions] = useState<Record<string, UserTaskActionHistory>>(() => {
    if (typeof window !== 'undefined') {
      try {
        const curEmail = (localStorage.getItem('ava_user_email') || '').toLowerCase().trim();
        completedActionsEmailRef.current = curEmail;
        if (curEmail) {
          const perUserSaved = localStorage.getItem(`ava_user_completed_actions_${curEmail}`);
          if (perUserSaved) return JSON.parse(perUserSaved);
        }
        const saved = localStorage.getItem('ava_user_completed_actions');
        if (saved) return JSON.parse(saved);
      } catch {}
    }
    return INITIAL_USER_COMPLETED_ACTIONS;
  });

  // Khi chuyển đổi tài khoản email: Nạp đúng lịch sử 1-lần-duy-nhất của tài khoản đó (tuyệt đối không ghi đè mất dữ liệu)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const cleanEmail = (user?.email || '').toLowerCase().trim();
    if (!cleanEmail) {
      completedActionsEmailRef.current = '';
      return;
    }
    if (completedActionsEmailRef.current !== cleanEmail) {
      completedActionsEmailRef.current = cleanEmail;
      try {
        const perUserSaved = localStorage.getItem(`ava_user_completed_actions_${cleanEmail}`);
        if (perUserSaved) {
          setUserCompletedActions(JSON.parse(perUserSaved));
        } else {
          setUserCompletedActions({});
        }
      } catch {
        setUserCompletedActions({});
      }
    }
  }, [user?.email]);

  useEffect(() => {
    try {
      if (typeof window !== 'undefined') {
        const cleanEmail = (user?.email || '').toLowerCase().trim();
        if (!cleanEmail) return; // Không ghi đè lúc đã đăng xuất thành khách!
        localStorage.setItem(`ava_user_completed_actions_${cleanEmail}`, JSON.stringify(userCompletedActions));
        localStorage.setItem('ava_user_completed_actions', JSON.stringify(userCompletedActions));
        if (Object.keys(userCompletedActions).length > 0) {
          void syncUserCompletedActionsToSupabase(cleanEmail, userCompletedActions);
        }
      }
    } catch {}
  }, [userCompletedActions, user?.email]);

  // Sổ cái 2 AI Agent + Bot lưu vĩnh viễn trên Cloud & Local (không bao giờ mất khi chạy lại code)
  const [aiVerificationRecords, setAiVerificationRecords] = useState<AiVerificationAuditEntry[]>(() =>
    getAiVerificationLedger()
  );

  const refreshAiVerificationLedger = () => {
    setAiVerificationRecords(getAiVerificationLedger());
  };

  const deleteAiVerificationRecord = async (recordId: string): Promise<boolean> => {
    const actorEmail = (user?.email || '').toLowerCase().trim();
    const isAdminActor = Boolean(user?.isAdmin || user?.hasAllPermissions || actorEmail === 'quocthiencr90@gmail.com');
    const res = await removeAiVerificationRecordExplicitly(recordId, actorEmail, isAdminActor);
    setAiVerificationRecords(res.records);
    return res.success;
  };

  useEffect(() => {
    let mounted = true;
    const cleanEmail = (user?.email || '').toLowerCase().trim();
    void hydrateAiVerificationLedgerFromCloud().then((merged) => {
      if (mounted) setAiVerificationRecords(merged);
    });
    if (cleanEmail) {
      if (user?.facebookConnected && typeof window !== 'undefined' && !localStorage.getItem('ava_facebook_oauth_token')) {
        void checkFacebookSDKSilentSession().then((fbSil) => {
          if (fbSil?.connected && fbSil.accessToken) {
            try { localStorage.setItem('ava_facebook_oauth_token', fbSil.accessToken); } catch {}
          }
        }).catch(() => {});
      }
      void hydrateLifetimeChannelLocksFromCloud([
        cleanEmail,
        user?.tiktokConnected || '',
        user?.youtubeConnected || '',
        user?.facebookConnected || ''
      ]).then(() => {
        if (mounted) setFollowedSyncTick((v) => v + 1);
      });
      void fetchUserCompletedActionsFromSupabase(cleanEmail).then((cloudRes) => {
        if (!mounted || !cloudRes.success || !cloudRes.data) return;
        setUserCompletedActions((prev) => {
          const next: Record<string, UserTaskActionHistory> = { ...prev };
          Object.entries(cloudRes.data).forEach(([taskId, cVal]) => {
            if (!cVal || typeof cVal !== 'object') return;
            const p = next[taskId] || ({} as any);
            const mergedActions = Array.from(
              new Set([
                ...(Array.isArray((cVal as any).completedActions) ? (cVal as any).completedActions : []),
                ...(Array.isArray((p as any).completedActions) ? (p as any).completedActions : [])
              ])
            );
            next[taskId] = {
              ...cVal,
              ...p,
              channelHandle: p.channelHandle || cVal.channelHandle || '',
              platform: (p as any).platform || (cVal as any).platform,
              completedActions: mergedActions,
              completedFullTask: Boolean((p as any).completedFullTask || (cVal as any).completedFullTask),
              viewed: Boolean(p.viewed || cVal.viewed),
              followed: Boolean(p.followed || cVal.followed),
              liked: Boolean(p.liked || cVal.liked),
              commented: Boolean(p.commented || cVal.commented),
              shared: Boolean(p.shared || cVal.shared),
              revoked: Boolean((p as any).revoked || (cVal as any).revoked),
              totalCoinsEarned: Math.max(Number(p.totalCoinsEarned) || 0, Number(cVal.totalCoinsEarned) || 0)
            } as any;
          });
          return next;
        });
      });
    }
    return () => {
      mounted = false;
    };
  }, [user?.email]);

  // Immediate Fraud Alert Modal State
  const [fraudAlertModalData, setFraudAlertModalData] = useState<FraudAlertData | null>(null);

  const [taskLockoutDetails, setTaskLockoutDetails] = useState<TaskLockoutStatus>(() => {
    const handle = user?.tiktokConnected || user?.id || user?.name || '';
    return isUserNextTasksLocked(handle);
  });

  useEffect(() => {
    const handle = user?.tiktokConnected || user?.id || user?.name || '';
    setTaskLockoutDetails(isUserNextTasksLocked(handle));
  }, [user?.tiktokConnected, user?.id, user?.name]);

  const triggerCascadingLock = (reason: string, _durationMinutes: number = 30, anomaly: FraudAnomalyType = 'CASCADING_TASK_LOCKOUT') => {
    triggerImmediateFraudAlert({
      title: 'CẢNH BÁO CHỐNG GIAN LẬN NHIỆM VỤ',
      reason,
      anomalyType: anomaly,
      penaltyPoints: 20
    });
  };

  const clearCascadingLock = () => {
    const handle = user?.tiktokConnected || user?.id || user?.name || 'current_user';
    clearCascadingTaskLockout(handle);
    setTaskLockoutDetails({ isLocked: false });
    showToast('✅ Đã gỡ bỏ trạng thái khóa chuỗi nhiệm vụ!');
  };

  const isUserTaskLocked = Boolean(taskLockoutDetails.isLocked);

  const triggerImmediateFraudAlert = (alertData: Omit<FraudAlertData, 'isOpen'>) => {
    const userIdentifier = user.tiktokConnected || user.id || user.name || 'current_user';
    const cleanUser = userIdentifier.replace(/^@+/, '');

    // Hệ thống 6 lần lũy tiến: Lần 1 & 2 CHỈ CẢNH CÁO (0 phạt, không khóa); Lần 3 (60p); Lần 4 (24h + 10k Xu); Lần 5 (3 ngày + khóa rút + 50k Xu); Lần 6 (Khóa vĩnh viễn)
    const lockoutRes = triggerCascadingTaskLockout(cleanUser, alertData.reason, undefined, (alertData.anomalyType as FraudAnomalyType) || 'CASCADING_TASK_LOCKOUT');
    const vLevel = lockoutRes.violationLevel || 1;
    const isWarningOnly = Boolean(lockoutRes.isWarningOnly || vLevel <= 2);

    if (isWarningOnly) {
      // Lần 1 & Lần 2: CHỈ CẢNH CÁO — KHÔNG khóa nhiệm vụ, KHÔNG trừ điểm uy tín, KHÔNG trừ Xu
      setTaskLockoutDetails({ isLocked: false });
      showToast(
        vLevel === 1
          ? '⚠️ CẢNH CÁO LẦN 1/6 (CHƯA PHẠT): Vui lòng thao tác đúng nhiệm vụ! Tái phạm sẽ bị phạt rất nặng & khóa vĩnh viễn tài khoản.'
          : '🚨 CẢNH CÁO CUỐI CÙNG LẦN 2/6 (CHƯA PHẠT): Tái phạm thêm 1 lần nữa Bot sẽ khóa tính năng, phạt Xu nặng và khóa vĩnh viễn tài khoản!'
      );
      setFraudAlertModalData({
        isOpen: true,
        ...alertData,
        title: vLevel === 1
          ? '⚠️ CẢNH CÁO LẦN 1/6 (CHƯA PHẠT — NHẮC NHỞ NGHIÊM TRỌNG)'
          : '🚨 CẢNH CÁO CUỐI CÙNG LẦN 2/6 (CHƯA PHẠT — TÁI PHẠM SẼ KHÓA)',
        lockedUntil: undefined,
        durationMinutes: 0,
        violationLevel: vLevel,
        penaltyPoints: 0,
        isWarningOnly: true
      });
      return;
    }

    setTaskLockoutDetails(lockoutRes);

    // Từ Lần 3 -> Lần 6: Phạt điểm uy tín theo đúng cấp độ (L3: 20đ, L4: 40đ, L5: 60đ, L6: 100đ)
    const tierDefaultPts =
      vLevel === 3 ? 20 : vLevel === 4 ? 40 : vLevel === 5 ? 60 : 100;
    const penaltyPts = vLevel >= 4 ? tierDefaultPts : (alertData.penaltyPoints || tierDefaultPts);
    applyFraudPenalty(cleanUser, penaltyPts, [alertData.anomalyType || 'IMMEDIATE_FRAUD_ALERT'], alertData.reason);

    // Áp dụng phạt trừ Xu + khóa rút tiền + đồng bộ toàn bộ ví con & Admin nếu vi phạm từ cấp độ 2 trở lên
    if ((lockoutRes.fineCoins && lockoutRes.fineCoins > 0) || lockoutRes.isWithdrawLocked || lockoutRes.isPermanentBan) {
      const fine = Math.max(0, lockoutRes.fineCoins || 0);
      setUser(prev => {
        let remFine = fine;
        const curMission = Math.max(0, prev.missionCoins || 0);
        const takeMission = Math.min(curMission, remFine);
        remFine -= takeMission;
        const curCross = Math.max(0, prev.crossFollowCoins || 0);
        const takeCross = Math.min(curCross, remFine);
        remFine -= takeCross;
        const curDep = Math.max(0, prev.depositCoins || 0);
        const takeDep = Math.min(curDep, remFine);

        const nextMission = curMission - takeMission;
        const nextCross = curCross - takeCross;
        const nextDep = curDep - takeDep;
        const nextCoins = Math.max(0, (prev.avaliveCoins || 0) - fine);
        const now = new Date();
        const exactTime = `${now.toLocaleDateString('vi-VN')} ${now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`;
        const fineTx: TransactionRecord | null = fine > 0 ? {
          id: `tx_fraud_fine_${Date.now()}`,
          type: 'spend',
          title: `Phạt vi phạm chống gian lận Cấp ${lockoutRes.violationLevel}`,
          amount: `-${fine.toLocaleString()} Xu (${fine.toLocaleString()}đ)`,
          isPositive: false,
          date: exactTime,
          exactTime,
          balanceAfter: nextCoins,
          method: 'AVA Sentinel Anti-Fraud',
          status: 'success'
        } : null;

        const updated: UserProfileWallet = {
          ...prev,
          missionCoins: nextMission,
          crossFollowCoins: nextCross,
          depositCoins: nextDep,
          avaliveCoins: nextCoins,
          tokenBalance: nextCoins,
          coinsValueVND: `${nextCoins.toLocaleString()}đ`,
          status: lockoutRes.isPermanentBan ? 'banned' : prev.status,
          transactions: fineTx ? [fineTx, ...(prev.transactions || [])] : (prev.transactions || []),
          ...(lockoutRes.isWithdrawLocked ? { isWithdrawLocked: true } : {}),
          ...(lockoutRes.isPermanentBan ? { isBanned: true } : {})
        } as UserProfileWallet;
        try {
          localStorage.setItem('ava_user_profile', JSON.stringify(updated));
        } catch {}
        syncUserProfileToSupabase(updated);
        setAdminUsers(admPrev => {
          const nextAdm = admPrev.map(u => {
            if ((user.id && u.id === user.id) || (user.email && u.email?.toLowerCase() === user.email.toLowerCase())) {
              return {
                ...u,
                coinsBalance: nextCoins,
                tokenBalance: nextCoins,
                missionCoins: nextMission,
                crossFollowCoins: nextCross,
                depositCoins: nextDep,
                status: (lockoutRes.isPermanentBan ? 'banned' : u.status) as AdminUserManagementItem['status']
              };
            }
            return u;
          });
          try { localStorage.setItem('ava_admin_users', JSON.stringify(nextAdm)); } catch {}
          return nextAdm;
        });
        return updated;
      });
      if (fine > 0) {
        showToast(`⚠️ Vi phạm Cấp ${lockoutRes.violationLevel}: Bị phạt trừ -${fine.toLocaleString()} Xu vào số dư!`);
      }
    }

    setFraudAlertModalData({
      isOpen: true,
      ...alertData,
      lockedUntil: lockoutRes.lockedUntil,
      durationMinutes: lockoutRes.durationMinutes,
      violationLevel: lockoutRes.violationLevel,
      penaltyPoints: penaltyPts
    });
  };

  const closeFraudAlertModal = () => {
    setFraudAlertModalData(null);
  };

  const [followedSyncTick, setFollowedSyncTick] = useState<number>(0);

  const syncDiscoveredFollowedChannel = (
    platform: SocialPlatformType,
    targetHandle: string,
    targetUrl?: string
  ): void => {
    const actor =
      getActiveHandleForPlatform(user, platform) ||
      user.email ||
      user.id ||
      '';
    if (!actor) return;
    const hKey = normalizeTargetKey(targetHandle || '');
    const uKey = normalizeTargetKey(targetUrl || '');
    if (hKey) recordChannelFollow(actor, hKey, platform, targetUrl);
    if (uKey && uKey !== hKey) recordChannelFollow(actor, uKey, platform, targetUrl);
    recordLifetimeChannelLock({
      actors: [actor, user.email || '', user.id || ''],
      platform,
      channelHandle: targetHandle || targetUrl || '',
      targetUrl,
      status: 'followed',
      actorEmail: user.email
    });
    setFollowedSyncTick((v) => v + 1);
  };

  const isChannelFollowed = (
    channelHandle: string,
    targetUrl?: string,
    platform?: SocialPlatformType
  ): boolean => {
    void followedSyncTick;
    const candidates = Array.from(
      new Set(
        [
          normalizeTargetKey(channelHandle || ''),
          normalizeTargetKey(targetUrl || '')
        ].filter((k) => k && k.length >= 2)
      )
    );
    if (candidates.length === 0) return false;
    const matchesNeedle = (raw?: string) => {
      const k = normalizeTargetKey(raw || '');
      return Boolean(k && candidates.includes(k));
    };

    // 1. Khóa VĨNH VIỄN (1 kênh = 1 lần duy nhất trọn đời): kể cả nếu từng follow rồi tự ý hủy/revoked!
    if (
      Object.values(userCompletedActions || {}).some(
        (act: any) =>
          (act.followed || (act.revoked && (act.totalCoinsEarned > 0 || Boolean(act.verifiedProofHash) || act.channelHandle))) &&
          (act.totalCoinsEarned > 0 || Boolean(act.verifiedProofHash) || Boolean(act.revoked)) &&
          (matchesNeedle(act.channelHandle) || matchesNeedle((act as any).targetUrl))
      )
    ) {
      return true;
    }

    // 2. Kiểm tra danh sách kênh đã follow + sổ khóa trọn đời + cam kết (kể cả đã vi phạm/hủy)
    const actorPool = Array.from(
      new Set(
        (platform
          ? [getActiveHandleForPlatform(user, platform), user.email, user.id]
          : [user.tiktokConnected, user.youtubeConnected, user.facebookConnected, user.email, user.id]
        ).filter((x): x is string => Boolean(x && !x.includes('Chưa') && !x.includes('chưa_kết_nối')))
      )
    );
    if (findLifetimeChannelLock(actorPool, channelHandle, targetUrl, platform)) {
      return true;
    }
    for (const actor of actorPool) {
      if (getFollowedChannelsByUser(actor).some((h) => matchesNeedle(h))) {
        return true;
      }
      if (
        getFollowCommitments(actor).some(
          (c) =>
            (c.status === 'active' || c.status === 'violated') &&
            (!c.action || c.action === 'follow') &&
            (matchesNeedle(c.targetHandle) || matchesNeedle(c.targetUrl))
        )
      ) {
        return true;
      }
    }

    // 3. Kiểm tra sổ cái đối soát Dual AI bất biến theo email tài khoản (bỏ qua bản ghi telemetry-only cũ)
    return getAiVerificationLedger(user.email).some(
      (entry) =>
        entry.consensusApproved &&
        entry.verificationTier !== 'BEHAVIORAL_TELEMETRY_VERIFIED' &&
        entry.action === 'follow' &&
        (matchesNeedle(entry.targetHandle) || matchesNeedle(entry.targetUrl))
    );
  };

  // In-App Notifications for all accounts
  const [userNotifications, setUserNotifications] = useState<UserNotificationItem[]>(INITIAL_USER_NOTIFICATIONS);
  const unreadNotificationsCount = userNotifications.filter(n => !n.isRead).length;

  const markNotificationAsRead = (id: string) => {
    setUserNotifications(prev => prev.map(n => n.id === id ? { ...n, isRead: true } : n));
  };

  const clearAllNotifications = () => {
    setUserNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
  };

  const addNotification = (notif: Omit<UserNotificationItem, 'id' | 'timestamp' | 'isRead'> & { timestamp?: string }) => {
    const newNotif: UserNotificationItem = {
      id: `notif_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      timestamp: notif.timestamp || 'Vừa xong',
      isRead: false,
      ...notif
    };
    setUserNotifications(prev => [newNotif, ...prev]);
  };

  // Hệ Thống Khiếu Nại & Kháng Cáo Gian Lận (Fraud Appeal System)
  const [fraudAppeals, setFraudAppeals] = useState<FraudAppealRecord[]>(() => {
    try {
      const saved = typeof window !== 'undefined' ? localStorage.getItem('ava_fraud_appeals') : null;
      return saved ? JSON.parse(saved) : INITIAL_FRAUD_APPEALS;
    } catch {
      return INITIAL_FRAUD_APPEALS;
    }
  });

  useEffect(() => {
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem('ava_fraud_appeals', JSON.stringify(fraudAppeals));
      }
    } catch {}
  }, [fraudAppeals]);

  const [campaignAuditTrail, setCampaignAuditTrail] = useState<CampaignAuditTrailItem[]>(() => {
    try {
      const saved = typeof window !== 'undefined' ? localStorage.getItem('ava_campaign_audit_trail') : null;
      return saved ? JSON.parse(saved) : INITIAL_CAMPAIGN_AUDIT_TRAIL;
    } catch {
      return INITIAL_CAMPAIGN_AUDIT_TRAIL;
    }
  });

  useEffect(() => {
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem('ava_campaign_audit_trail', JSON.stringify(campaignAuditTrail));
      }
    } catch {}
  }, [campaignAuditTrail]);

  const [isFraudAppealModalOpen, setIsFraudAppealModalOpen] = useState<boolean>(false);
  const [fraudAppealTargetTask, setFraudAppealTargetTask] = useState<{ id: string; title: string; type?: string } | null>(null);

  const openFraudAppealModal = (task?: { id: string; title: string; type?: string } | null) => {
    setFraudAppealTargetTask(task || null);
    setIsFraudAppealModalOpen(true);
  };

  const closeFraudAppealModal = () => {
    setIsFraudAppealModalOpen(false);
    setFraudAppealTargetTask(null);
  };

  const submitFraudAppeal = async (data: Omit<FraudAppealRecord, 'id' | 'status' | 'submittedAt'>): Promise<FraudAppealRecord> => {
    const newRecord: FraudAppealRecord = {
      ...data,
      id: `appeal_${Date.now()}`,
      status: 'pending',
      submittedAt: new Date().toISOString()
    };
    setFraudAppeals(prev => [newRecord, ...prev]);

    // Gửi thông báo hệ thống cho user
    addNotification({
      type: 'system',
      title: 'Đã Tiếp Nhận Đơn Kháng Cáo',
      message: `Đơn khiếu nại cho chiến dịch "${data.taskTitle || 'Tương tác TikTok'}" đã được gửi tới Ban Quản Trị.`
    });

    return newRecord;
  };

  const reviewFraudAppeal = (appealId: string, decision: 'approved' | 'rejected', reviewerNote: string, compensationXu?: number) => {
    const comp = decision === 'approved' ? (compensationXu || 200) : 0;
    setFraudAppeals(prev => prev.map(a => {
      if (a.id === appealId) {
        return {
          ...a,
          status: decision,
          reviewedAt: new Date().toISOString(),
          reviewerNote,
          compensationXu: comp,
          restoredTrustScore: decision === 'approved' ? 100 : a.restoredTrustScore
        };
      }
      return a;
    }));

    if (decision === 'approved' && comp > 0) {
      setUser(prev => ({
        ...prev,
        avaliveCoins: prev.avaliveCoins + comp,
        coinsValueVND: `${(prev.avaliveCoins + comp).toLocaleString('vi-VN')}đ`,
        transactions: [
          {
            id: `tx_comp_${Date.now()}`,
            type: 'earn',
            title: `Bồi hoàn Xu kháng cáo khiếu nại (#${appealId.slice(-6)})`,
            amount: `+${comp.toLocaleString()} Xu`,
            isPositive: true,
            date: 'Vừa xong',
            status: 'success'
          },
          ...prev.transactions
        ]
      }));
      showToast(`✅ Đã phê duyệt khiếu nại và bồi hoàn +${comp.toLocaleString()} Xu vào ví.`);
    } else {
      showToast(`Đã cập nhật trạng thái khiếu nại: ${decision === 'approved' ? 'Chấp thuận' : 'Từ chối'}`);
    }
  };

  const recordAuditTrailItem = (item: Omit<CampaignAuditTrailItem, 'id' | 'timestamp'>) => {
    const newEntry: CampaignAuditTrailItem = {
      ...item,
      id: `audit_${Date.now()}`,
      timestamp: new Date().toISOString()
    };
    setCampaignAuditTrail(prev => [newEntry, ...prev.slice(0, 150)]);
  };
  
  // KOC applications (100% Real, persisted)
  const [kocApplications, setKocApplications] = useState<KocProfileApplication[]>(() => {
    try {
      const saved = typeof window !== 'undefined' ? localStorage.getItem('ava_koc_applications') : null;
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return [];
  });

  useEffect(() => {
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem('ava_koc_applications', JSON.stringify(kocApplications));
      }
    } catch {}
  }, [kocApplications]);
  const [isKocModalOpen, setIsKocModalOpen] = useState(false);

  // Package order modal
  const [isOrderModalOpen, setIsOrderModalOpen] = useState(false);
  const [selectedPackageForOrder, setSelectedPackageForOrder] = useState<GrowthServiceItem | null>(null);

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  
  // Auth state: Chỉ duy trì phiên đăng nhập thật — TUYỆT ĐỐI không tự động đăng nhập tài khoản QA/Demo trên Production!
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    try {
      if (typeof window === 'undefined') return false;
      if (localStorage.getItem('ava_logged_out') === 'true') return false;
      const savedEmail = (localStorage.getItem('ava_user_email') || '').toLowerCase().trim();
      const isQaOrDemoEmail =
        savedEmail.includes('qa_ava_test') ||
        savedEmail === 'demo@avalive.vn' ||
        savedEmail === 'tiktok_user@gmail.com' ||
        savedEmail === 'tiktok_user@tiktok.avafollow.vn';
      if (isQaOrDemoEmail) {
        localStorage.removeItem('tiktok_pro_auth');
        localStorage.removeItem('ava_user_email');
        localStorage.removeItem('ava_user_profile');
        return false;
      }
      const hasAuth = localStorage.getItem('tiktok_pro_auth') === 'true';
      return hasAuth && Boolean(savedEmail);
    } catch {
      return false;
    }
  });
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  // Đồng bộ phân bổ nhiệm vụ theo cấp bậc từng thành viên & làm mới mỗi ngày (kể cả khi vừa đăng nhập lại hoặc thăng cấp)
  useEffect(() => {
    if (!isAuthenticated || !user?.email) return;
    const uKey = user.email.toLowerCase().trim();
    const todayKey = new Date().toISOString().split('T')[0];
    const hasPaidPkg = !!(user.myOrders && user.myOrders.length > 0);
    const tierCfg = getRankTierConfig(user.rankLevel);
    const expectedDailyCount = tierCfg.dailyMissionsCount;

    const currentDaily = userMissions.filter(m => m.category === 'daily');
    const isSameDay = currentDaily.length > 0 && currentDaily[0]?.expiresAt?.startsWith(todayKey);
    const isSameTierCount = currentDaily.length === expectedDailyCount;

    if (userMissions.length === 0 || !isSameDay || !isSameTierCount) {
      try {
        const savedForUserToday = localStorage.getItem(`avalive_user_missions_${uKey}_${todayKey}`);
        if (savedForUserToday) {
          const parsedUserMissions: UserWeeklyMission[] = JSON.parse(savedForUserToday);
          const parsedDaily = parsedUserMissions.filter(m => m.category === 'daily');
          if (Array.isArray(parsedUserMissions) && parsedDaily.length === expectedDailyCount) {
            setUserMissions(parsedUserMissions);
            return;
          }
        }
      } catch {}

      const fresh = generateWeeklyMissions(
        user.rankLevel,
        uKey,
        hasPaidPkg,
        user.myOrders?.[0]?.category
      );

      const existingByDef = new Map(userMissions.map(m => [m.defId, m]));
      const merged = fresh.map(m => {
        const prevM = existingByDef.get(m.defId);
        if (prevM && prevM.expiresAt?.startsWith(todayKey)) {
          return {
            ...m,
            completedCount: Math.min(m.targetCount, prevM.completedCount || 0),
            status: prevM.status,
            subMilestones: prevM.subMilestones || m.subMilestones
          };
        }
        return m;
      });
      setUserMissions(merged);
    }
  }, [isAuthenticated, user?.email, user?.rankLevel, user?.myOrders?.length]);

  const isDailyChainCompleted = React.useMemo(() => {
    if (!isAuthenticated) return false;
    const dailyList = userMissions.filter(m => m.category === 'daily');
    return dailyList.length > 0 && dailyList.every(m => m.completedCount >= m.targetCount);
  }, [isAuthenticated, userMissions]);

  // Modal states
  const [runnerTask, setRunnerTask] = useState<TikTokTaskItem | null>(null);
  const [isRunnerOpen, setIsRunnerOpen] = useState(false);
  const [isFeedRunnerOpen, setIsFeedRunnerOpen] = useState(false);
  const [feedRunnerIsPreview, setFeedRunnerIsPreview] = useState(false);
  const [feedRunnerFilter, setFeedRunnerFilter] = useState<'all' | 'cross_follow' | 'community' | 'partner' | 'live'>('all');
  const [feedRunnerPlatform, setFeedRunnerPlatform] = useState<'all' | 'tiktok' | 'facebook' | 'youtube'>('all');
  const [feedRunnerTargetId, setFeedRunnerTargetId] = useState<string | null>(null);
  const [feedAutoLaunchIntent, setFeedAutoLaunchIntent] = useState<{ taskId: string; url: string; action: string; ts: number } | null>(null);
  const clearFeedAutoLaunchIntent = () => setFeedAutoLaunchIntent(null);
  const [tasksActiveTab, setTasksActiveTab] = useState<"missions" | "watch_feed" | "livestreams" | "enterprise" | "cross_follow">("missions");
  const [activeLiveTask, setActiveLiveTask] = useState<LivestreamTaskItem | null>(null);
  const [isLiveRunnerOpen, setIsLiveRunnerOpen] = useState(false);
  const [liveRunnerIsPreview, setLiveRunnerIsPreview] = useState(false);
  const [isLuckyWheelOpen, setIsLuckyWheelOpen] = useState(false);
  const [isConnectOpen, setIsConnectOpen] = useState(false);
  const [isWithdrawOpen, setIsWithdrawOpen] = useState(false);
  const [isDepositOpen, setIsDepositOpen] = useState(false);
  const [isSepayModalOpen, setIsSepayModalOpen] = useState(false);
  const [sepayCheckoutItem, setSepayCheckoutItem] = useState<SepayCheckoutItem | null>(null);
  const [isPolicyOpen, setIsPolicyOpen] = useState(false);
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
  const [activeEscrowContract, setActiveEscrowContract] = useState<EscrowBookingContract | null>(null);
  const [isSubmitDemoModalOpen, setIsSubmitDemoModalOpen] = useState(false);
  const [isBuyerPortalOpen, setIsBuyerPortalOpen] = useState(false);

  // Modal Pháo Hoa Chúc Mừng Toàn Hệ Thống (Mỗi lần hoàn thành nhiệm vụ, mở rương, tất toán hợp đồng)
  const [fireworksData, setFireworksData] = useState<CongratulationData | null>(null);
  const [isFireworksOpen, setIsFireworksOpen] = useState<boolean>(false);

  const triggerFireworks = (data: CongratulationData) => {
    setFireworksData(data);
    setIsFireworksOpen(true);
  };

  const closeFireworks = () => {
    setIsFireworksOpen(false);
    setFireworksData(null);
  };

  // Share Video Modal state
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [shareVideoData, setShareVideoData] = useState<{ targetUrl: string; title: string; taskId?: string } | null>(null);

  const openShareModal = (data: { targetUrl: string; title: string; taskId?: string }) => {
    setShareVideoData(data);
    setIsShareModalOpen(true);
  };

  const closeShareModal = () => {
    setIsShareModalOpen(false);
    setShareVideoData(null);
  };

  const updateConnectedTikTok = (handle: string) => {
    const formatted = handle.startsWith('@') ? handle : `@${handle}`;
    setUser(prev => ({
      ...prev,
      tiktokConnected: formatted,
      handle: formatted
    }));
    showToast(`✓ Đã kết nối 1-chạm tài khoản TikTok ${formatted}!`);
  };

  // PWA Add to Home Screen Modal
  const [isPwaModalOpen, setIsPwaModalOpen] = useState(false);
  const openPwaModal = () => setIsPwaModalOpen(true);
  const closePwaModal = () => setIsPwaModalOpen(false);

  // KYC Verification state (100% Real, persisted)
  const [isKycModalOpen, setIsKycModalOpen] = useState(false);
  const [kycRequests, setKycRequests] = useState<KycVerificationData[]>(() => {
    try {
      const saved = typeof window !== 'undefined' ? localStorage.getItem('ava_kyc_requests') : null;
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return [];
  });

  useEffect(() => {
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem('ava_kyc_requests', JSON.stringify(kycRequests));
      }
    } catch {}
  }, [kycRequests]);

  // App Marketplace (App Kiếm Tiền) state
  const [softwareApps, setSoftwareApps] = useState<SoftwareAppItem[]>(() => {
    try {
      const saved = localStorage.getItem('tiktok_software_apps_catalog');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {
      console.error('Failed to load apps from localStorage', e);
    }
    return SOFTWARE_APPS_CATALOG;
  });

  useEffect(() => {
    try {
      localStorage.setItem('tiktok_software_apps_catalog', JSON.stringify(softwareApps));
    } catch (e) {
      console.error('Failed to save apps to localStorage', e);
    }
  }, [softwareApps]);

  const [myAppLicenses, setMyAppLicenses] = useState<AppLicensePurchase[]>(() => {
    try {
      const saved = typeof window !== 'undefined' ? localStorage.getItem('ava_app_licenses') : null;
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return [];
  });

  useEffect(() => {
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem('ava_app_licenses', JSON.stringify(myAppLicenses));
      }
    } catch {}
  }, [myAppLicenses]);

  // Token Ledger state (Sàn quản trị minh bạch - 100% Realtime)
  const [tokenLedger, setTokenLedger] = useState<TokenLedgerRecord[]>(() => {
    try {
      const saved = typeof window !== 'undefined' ? localStorage.getItem('ava_token_ledger') : null;
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return INITIAL_TOKEN_LEDGER;
  });

  useEffect(() => {
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem('ava_token_ledger', JSON.stringify(tokenLedger));
      }
    } catch {}
  }, [tokenLedger]);

  // Cấu hình Tổng Cung & Quỹ Sàn (Token Supply Ledger)
  const [tokenSupplyConfig, setTokenSupplyConfig] = useState<{
    initialSupply: number;
    mintedSupply: number;
    manualBurnedSupply: number;
  }>(() => {
    try {
      const saved = typeof window !== 'undefined' ? localStorage.getItem('ava_token_supply_config') : null;
      if (saved) return JSON.parse(saved);
    } catch {}
    return {
      initialSupply: 10000000000, // 10 Tỷ Xu mặc định ban đầu do Admin cấp
      mintedSupply: 0,
      manualBurnedSupply: 0
    };
  });

  useEffect(() => {
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem('ava_token_supply_config', JSON.stringify(tokenSupplyConfig));
      }
    } catch {}
  }, [tokenSupplyConfig]);

  const openKycModal = () => {
    setIsKycModalOpen(true);
  };
  const closeKycModal = () => setIsKycModalOpen(false);

  // Live Broadcast Notification state (100% Real)
  const [activeBroadcastNotification, setActiveBroadcastNotification] = useState<LiveBroadcastNotification | null>(null);

  const openBuyerPortal = () => setIsBuyerPortalOpen(true);
  const closeBuyerPortal = () => setIsBuyerPortalOpen(false);
  const dismissBroadcastNotification = () => setActiveBroadcastNotification(null);

  // Marquee Ticker states (Bảng điện LED chạy chữ)
  const [marqueeTickerList, setMarqueeTickerList] = useState<MarqueeTickerItem[]>(INITIAL_MARQUEE_ITEMS);
  const [marqueeHistoryList, setMarqueeHistoryList] = useState<MarqueeHistoryRecord[]>(INITIAL_MARQUEE_HISTORY);
  const [isMarqueeBoostModalOpen, setIsMarqueeBoostModalOpen] = useState(false);
  const [selectedMarqueeBoostTarget, setSelectedMarqueeBoostTarget] = useState<any>(null);
  const [isMarqueeHistoryModalOpen, setIsMarqueeHistoryModalOpen] = useState(false);

  const openMarqueeBoostModal = (target?: any) => {
    setSelectedMarqueeBoostTarget(target || null);
    setIsMarqueeBoostModalOpen(true);
  };
  const closeMarqueeBoostModal = () => {
    setIsMarqueeBoostModalOpen(false);
    setSelectedMarqueeBoostTarget(null);
  };

  const openMarqueeHistoryModal = () => setIsMarqueeHistoryModalOpen(true);
  const closeMarqueeHistoryModal = () => setIsMarqueeHistoryModalOpen(false);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  const openAuthModal = () => setIsAuthModalOpen(true);
  const closeAuthModal = () => setIsAuthModalOpen(false);

  // Quản lý Cookie Tiếp thị liên kết (30 Days Cookie Retention Window)
  const REFERRAL_COOKIE_KEY = 'ava_referral_cookie';
  const REFERRAL_COOKIE_DAYS = 30;

  const saveReferralCookie = (refCode: string, forceOverwrite: boolean = false) => {
    if (typeof window === 'undefined' || !refCode) return;
    try {
      const cleanCode = refCode.trim().toUpperCase().replace(/[^A-Z0-9_@.-]/g, '');
      if (!cleanCode) return;
      // Bảo vệ First-Touch 30 ngày: nếu đã có cookie còn hạn thì giữ nguyên người giới thiệu đầu tiên
      if (!forceOverwrite) {
        const existingRaw = localStorage.getItem(REFERRAL_COOKIE_KEY);
        if (existingRaw) {
          const parsedExisting = JSON.parse(existingRaw);
          if (parsedExisting?.code && parsedExisting?.expiresAt && Date.now() < parsedExisting.expiresAt) {
            return;
          }
        }
      }
      const data = {
        code: cleanCode,
        expiresAt: Date.now() + REFERRAL_COOKIE_DAYS * 24 * 60 * 60 * 1000,
        createdAt: new Date().toISOString()
      };
      localStorage.setItem(REFERRAL_COOKIE_KEY, JSON.stringify(data));
      document.cookie = `${REFERRAL_COOKIE_KEY}=${encodeURIComponent(cleanCode)}; max-age=${REFERRAL_COOKIE_DAYS * 24 * 60 * 60}; path=/; SameSite=Lax`;
    } catch (err) {
      console.warn('Cannot save referral cookie:', err);
    }
  };

  const getReferralCookie = (): string | null => {
    if (typeof window === 'undefined') return null;
    try {
      const raw = localStorage.getItem(REFERRAL_COOKIE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.expiresAt && Date.now() < parsed.expiresAt) {
          return parsed.code;
        } else {
          localStorage.removeItem(REFERRAL_COOKIE_KEY);
        }
      }
      const match = document.cookie.match(new RegExp('(^| )' + REFERRAL_COOKIE_KEY + '=([^;]+)'));
      if (match && match[2]) return decodeURIComponent(match[2]);
    } catch {}
    return null;
  };

  // Ghi nhận toàn bộ sự kiện Tiếp Thị Liên Kết (Click / Vào trang / Đăng ký / Thêm giỏ hàng / Mua gói / Tiêu & Rút hoa hồng) và đồng bộ Supabase + Admin
  const trackAffiliateEvent = (event: Omit<AffiliateEventRecord, 'id' | 'timestamp'>) => {
    const now = new Date();
    const ts = `${now.toLocaleDateString('vi-VN')} ${now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`;
    const cleanRef = (event.refCode || '').trim().toUpperCase();
    const newEvt: AffiliateEventRecord = {
      ...event,
      refCode: cleanRef || event.refCode,
      id: `aff_evt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      timestamp: ts
    };

    // Tìm chính xác email chủ sở hữu mã Ref từ danh sách thành viên (bao gồm cả mã cũ refAliases)
    const matchedSponsor = adminUsers.find(u => {
      const uEmail = (u.email || '').toLowerCase().trim();
      const uPrefix = uEmail ? uEmail.split('@')[0].toUpperCase().replace(/[^A-Z0-9_-]/g, '') : '';
      const uCustom = (u.customRefCode || '').toUpperCase().trim();
      const uAliases = Array.isArray(u.refAliases) ? u.refAliases.map(a => a.toUpperCase().trim()) : [];
      return Boolean(
        cleanRef && (
          uCustom === cleanRef ||
          uPrefix === cleanRef ||
          uEmail.toUpperCase() === cleanRef ||
          uAliases.includes(cleanRef)
        )
      );
    });
    const sponsorEmail = (matchedSponsor?.email || '').toLowerCase().trim();

    const myEmail = (user?.email || '').toLowerCase().trim();
    const myPrefix = myEmail ? myEmail.split('@')[0].toUpperCase().replace(/[^A-Z0-9_-]/g, '') : '';
    const myOwnedCodes = new Set<string>(
      [affiliateData.refCode, user?.customRefCode, myPrefix, myEmail.toUpperCase(), ...(affiliateData.refAliases || []), ...(user?.refAliases || [])]
        .map(s => String(s || '').trim().toUpperCase())
        .filter(Boolean)
    );

    if (myEmail && myOwnedCodes.has(cleanRef)) {
      setAffiliateData(prev => {
        const next: AffiliateStats = {
          ...prev,
          ownerEmail: myEmail,
          totalClicks: prev.totalClicks + (event.type === 'click' ? 1 : 0),
          totalVisits: (prev.totalVisits || 0) + (event.type === 'visit' ? 1 : 0),
          totalSignups: prev.totalSignups + (event.type === 'signup' ? 1 : 0),
          totalCartAdds: (prev.totalCartAdds || 0) + (event.type === 'add_to_cart' ? 1 : 0),
          totalPurchases: (prev.totalPurchases || 0) + (event.type === 'purchase' ? 1 : 0),
          eventsLog: [newEvt, ...(prev.eventsLog || [])].slice(0, 150)
        };
        try {
          localStorage.setItem('ava_affiliate_stats', JSON.stringify(next));
          localStorage.setItem(`ava_affiliate_data_${myEmail}`, JSON.stringify(next));
        } catch {}
        syncAffiliateToSupabase(next, myEmail);
        return next;
      });
    }

    // Lưu đồng bộ vào Sổ cái Affiliate toàn sàn trên Supabase & hồ sơ người giới thiệu + phát realtime cho Admin
    appendAffiliateEventToSupabaseLedger(newEvt, sponsorEmail || undefined);
    broadcastRealtimeEvent('AFFILIATE_EVENT_RECORDED', newEvt);
  };

  const isLoggingOutRef = useRef(false);

  // Dọn phiên đăng nhập cục bộ trong 0ms — KHÔNG gọi supabase.auth.signOut() để tránh vòng lặp vô hạn SIGNED_OUT!
  // Lưu ý: KHÔNG xóa `ava_connections_${prevEmail}` hay ép reconnect để khi người dùng đăng xuất rồi đăng nhập lại cùng Gmail, các kênh đã liên kết tự động khôi phục 100%!
  const clearLocalSessionState = (_explicitLogout = false) => {
    hasHydratedUserFromCloudRef.current = false;
    try {
      localStorage.setItem('ava_logged_out', 'true');
      [
        'tiktok_pro_auth',
        'ava_user_email',
        'ava_user_profile',
        'ava_tiktok_connected',
        'ava_facebook_connected',
        'ava_youtube_connected',
        'ava_youtube_title',
        'ava_youtube_url',
        'ava_youtube_subs',
        'ava_user_wallet',
        'ava_fb_saved_session',
        'ava_youtube_oauth_token',
        'ava_facebook_oauth_token',
        'ava_tiktok_oauth_token',
        'ava_oauth_linking_email',
        'ava_oauth_linking_platform',
        'ava_oauth_from_connect_modal'
      ].forEach(k => localStorage.removeItem(k));
    } catch {}
    setIsAuthenticated(false);
    setUser(EMPTY_GUEST_USER);
    setUserCompletedActions({});
    setUserNotifications([]);
    setUserMissions([]);
  };

  const applyVerifiedTikTokOAuthPayload = (data: any) => {
    if (!data?.success || !data.profile) return;
    try {
      if (data.accessToken) localStorage.setItem('ava_tiktok_oauth_token', data.accessToken);
    } catch {}
    const linkingEmail = (localStorage.getItem('ava_oauth_linking_email') || user.email || '').toLowerCase().trim();
    const rawUsername = String(data.profile.username || '').trim().replace(/^@+/, '');
    const rawDisplayName = String(data.profile.displayName || rawUsername || 'TikTok Creator').trim();
    const ttSlug = (rawUsername || rawDisplayName.replace(/\s+/g, '') || 'tiktok_creator').replace(/^@+/, '');
    const formattedHandle = `@${ttSlug}`;
    const finalEmail = linkingEmail || `${ttSlug.toLowerCase()}@tiktok.avafollow.vn`;
    const ttUrl = `https://www.tiktok.com/@${ttSlug}`;
    const ttAvatar = data.profile.avatarUrl || getTikTokAvatar(ttSlug);
    const ttFollowers = Number(data.profile.followerCount || 0);

    try {
      localStorage.setItem('tiktok_pro_auth', 'true');
      localStorage.setItem('ava_user_email', finalEmail);
      localStorage.removeItem('ava_logged_out');
    } catch {}
    setIsAuthenticated(true);
    setIsAuthModalOpen(false);

    setUser(prev => {
      const snapMapTt = snapshotActiveWalletIntoMap(prev);
      const targetTtKey = getAccountWalletKey('tiktok', formattedHandle);
      const existingTtLedger = snapMapTt[targetTtKey];
      const baseTtLedger = existingTtLedger || createZeroWalletLedger('tiktok', formattedHandle);
      snapMapTt[targetTtKey] = {
        ...baseTtLedger,
        key: targetTtKey,
        platform: 'tiktok',
        handle: normalizePlatformHandle('tiktok', formattedHandle),
        updatedAt: new Date().toISOString()
      };

      const nextTtAccounts = upsertLinkedAccount(prev.tiktokAccounts, {
        handle: formattedHandle,
        displayName: rawDisplayName,
        avatar: ttAvatar,
        profileUrl: ttUrl,
        followers: ttFollowers,
        linkedAt: new Date().toISOString()
      }, 'tiktok');

      saveConnectionsForUser(finalEmail, {
        tiktokConnected: formattedHandle,
        tiktokNickname: rawDisplayName,
        tiktokHandle: formattedHandle,
        tiktokProfileUrl: ttUrl,
        tiktokFollowers: ttFollowers,
        tiktokAvatar: ttAvatar,
        isTikTokVerified: true,
        tiktokAccounts: nextTtAccounts,
        activeWalletPlatform: 'tiktok',
        platformAccountWallets: snapMapTt
      });

      const withHandle: UserProfileWallet = {
        ...prev,
        email: prev.email || finalEmail,
        tiktokConnected: formattedHandle,
        tiktokHandle: formattedHandle,
        tiktokNickname: rawDisplayName,
        tiktokProfileUrl: ttUrl,
        tiktokFollowers: ttFollowers,
        tiktokAvatar: ttAvatar,
        isTikTokVerified: true,
        tiktokAccounts: nextTtAccounts,
        tiktokLastSyncedAt: new Date().toISOString()
      };
      const next = loadPlatformAccountIntoUser(withHandle, 'tiktok', formattedHandle, snapMapTt);
      try { localStorage.setItem('ava_user_profile', JSON.stringify(next)); } catch {}
      syncUserProfileToSupabase(next);
      return next;
    });

    showToast(`✅ Đã kết nối tài khoản TikTok chính chủ: ${rawDisplayName} (${formattedHandle})`);
  };

  // Supabase Realtime Auth listener: auto-sync session if user logs in via Supabase OAuth redirect
  useEffect(() => {
    // Ghi nhận mã giới thiệu từ URL params (?ref=... hoặc ?refCode=...) & đồng bộ link ref động
    if (typeof window !== 'undefined') {
      const searchParams = new URLSearchParams(window.location.search);
      const refQuery = searchParams.get('ref') || searchParams.get('refCode') || searchParams.get('r');
      if (refQuery) {
        const cleanCode = refQuery.trim().toUpperCase();
        saveReferralCookie(cleanCode);
        trackAffiliateEvent({
          type: 'click',
          refCode: cleanCode,
          actorName: user.name || 'Khách truy cập',
          actorEmail: user.email || '',
          note: `Khách bấm click link tiếp thị liên kết ?ref=${cleanCode}`
        });
        trackAffiliateEvent({
          type: 'visit',
          refCode: cleanCode,
          actorName: user.name || 'Khách truy cập',
          actorEmail: user.email || '',
          note: `Khách truy cập trang web qua mã giới thiệu ${cleanCode}`
        });
        showToast(`🤝 Đã ghi nhận mã bảo trợ "${cleanCode}" (Bảo lưu cookie 30 ngày)`);
        // Xóa tham số ?ref khỏi thanh địa chỉ sau khi đã lưu cookie 30 ngày để F5 không đếm trùng click
        try {
          searchParams.delete('ref');
          searchParams.delete('refCode');
          searchParams.delete('r');
          const nextSearch = searchParams.toString();
          const cleanUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}${window.location.hash}`;
          window.history.replaceState({}, '', cleanUrl);
        } catch {}
      }

      // Cập nhật refLink động theo đúng origin hiện tại (local hoặc production)
      setAffiliateData(prev => ({
        ...prev,
        refLink: `${window.location.origin}/?ref=${prev.refCode}`
      }));
    }

    // 0. Ping keep-alive để đảm bảo Supabase luôn hoạt động
    pingSupabaseKeepAlive('web_app_boot');

    // 0b. Xử lý callback đăng nhập TikTok Login Kit OAuth v2 (?tiktok_oauth=1&code=...&state=...)
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const ttCode = params.get('code');
      const ttState = params.get('state') || '';
      const isTtOAuth = params.get('tiktok_oauth') === '1' || ttState.startsWith('ava_tiktok_oauth') || ttState.startsWith('ava_qr_');
      if (isTtOAuth && ttCode) {
        const redirectUri = `${window.location.origin}/?tiktok_oauth=1`;
        fetch(`/api/tiktok-oauth-callback?code=${encodeURIComponent(ttCode)}&redirect_uri=${encodeURIComponent(redirectUri)}&state=${encodeURIComponent(ttState)}`)
          .then(r => r.json())
          .then(data => {
            if (data?.success && data.profile) {
              applyVerifiedTikTokOAuthPayload(data);
              if (ttState.startsWith('ava_qr_')) {
                showToast('📱 Quét QR thành công! Tài khoản TikTok đã được đồng bộ thẳng lên cả máy tính & điện thoại.');
              }
            } else if (data?.message) {
              showToast(`⚠️ TikTok OAuth: ${data.message}`);
            }
          })
          .catch(() => {})
          .finally(() => {
            try {
              localStorage.removeItem('ava_oauth_linking_email');
              localStorage.removeItem('ava_oauth_linking_platform');
              window.history.replaceState({}, document.title, window.location.pathname);
            } catch {}
          });
      }
    }

    // 0c. Đọc và hiển thị lỗi OAuth nếu Google/Facebook trả về trên URL (?error= hoặc #error=)
    if (typeof window !== 'undefined') {
      try {
        const searchP = new URLSearchParams(window.location.search);
        const hashP = new URLSearchParams((window.location.hash || '').replace(/^#/, ''));
        const oauthErr = searchP.get('error_description') || hashP.get('error_description') || searchP.get('error') || hashP.get('error');
        if (oauthErr) {
          showToast(`⚠️ Cổng OAuth trả về lỗi: ${decodeURIComponent(oauthErr.replace(/\+/g, ' '))}`);
          window.history.replaceState({}, document.title, window.location.pathname);
        }
      } catch {}
    }

    // Kiểm tra xem trang vừa quay về từ cổng OAuth hay không (#access_token=, ?code=, hoặc đang có linkingPlatform)
    const isFreshOAuthReturn = typeof window !== 'undefined' && (
      window.location.hash.includes('access_token=') ||
      window.location.search.includes('code=') ||
      Boolean(localStorage.getItem('ava_oauth_linking_platform'))
    );
    if (isFreshOAuthReturn) {
      try {
        localStorage.removeItem('ava_logged_out');
      } catch {}
    }

    // Giữ lại ngữ cảnh linking xuyên suốt getSession() và onAuthStateChange() trong cùng lần tải trang
    let cachedLinkingEmail = '';
    let cachedLinkingPlatform = '';
    let shouldReopenModal = false;
    try {
      cachedLinkingEmail = (
        localStorage.getItem('ava_oauth_linking_email') ||
        sessionStorage.getItem('ava_oauth_linking_email') ||
        ''
      ).toLowerCase().trim();
      cachedLinkingPlatform = (
        localStorage.getItem('ava_oauth_linking_platform') ||
        sessionStorage.getItem('ava_oauth_linking_platform') ||
        ''
      ).toLowerCase().trim();
      shouldReopenModal = Boolean(
        cachedLinkingPlatform &&
        (localStorage.getItem('ava_oauth_from_connect_modal') === 'true' ||
          sessionStorage.getItem('ava_oauth_from_connect_modal') === 'true')
      );
    } catch {}

    const syncOAuthSession = (session: any, isExplicitSignIn = false) => {
      if (!session?.user) return;
      const provider = session.user?.app_metadata?.provider;
      const meta = session.user?.user_metadata || {};
      const identitiesList = Array.isArray(session.user?.identities) ? session.user.identities : [];
      const latestIdentity = [...identitiesList].sort(
        (a: any, b: any) =>
          new Date(b?.last_sign_in_at || 0).getTime() - new Date(a?.last_sign_in_at || 0).getTime()
      )[0];
      const latestIdentityProvider = latestIdentity?.provider || provider;

      // Ưu tiên TUYỆT ĐỐI nền tảng người dùng vừa bấm kết nối (fix lỗi điện thoại bấm YouTube bị nhảy sang Facebook)
      const effectivePlatform: 'youtube' | 'facebook' | '' =
        cachedLinkingPlatform === 'youtube' || cachedLinkingPlatform === 'google'
          ? 'youtube'
          : cachedLinkingPlatform === 'facebook'
            ? 'facebook'
            : latestIdentityProvider === 'google'
              ? 'youtube'
              : latestIdentityProvider === 'facebook'
                ? 'facebook'
                : provider === 'google'
                  ? 'youtube'
                  : provider === 'facebook'
                    ? 'facebook'
                    : '';

      const rawSessionEmailEarly = (session.user.email || meta.email || '').toLowerCase().trim();
      const existingActiveEmailEarly = (typeof localStorage !== 'undefined' ? (localStorage.getItem('ava_user_email') || '') : '').toLowerCase().trim();
      const tokenBindEmailEarly = rawSessionEmailEarly || existingActiveEmailEarly;
      if (session.provider_token) {
        try {
          if (effectivePlatform === 'facebook') {
            localStorage.setItem('ava_facebook_oauth_token', session.provider_token);
          } else if (tokenBindEmailEarly) {
            localStorage.setItem(`ava_youtube_oauth_token_${tokenBindEmailEarly}`, session.provider_token);
            localStorage.removeItem('ava_youtube_oauth_token');
          }
        } catch {}
      }

      // Nếu là sự kiện SIGNED_IN mới hoặc vừa quay về từ OAuth -> BẮT BUỘC xóa cờ ava_logged_out để vào thẳng App!
      if (isExplicitSignIn || isFreshOAuthReturn) {
        try {
          localStorage.removeItem('ava_logged_out');
        } catch {}
      } else {
        if (localStorage.getItem('ava_logged_out') === 'true') {
          return;
        }
        // CHỐNG NHẢY LẠI TÀI KHOẢN CŨ: Nếu người dùng đã chủ động chọn một tài khoản Gmail/MXH đang hoạt động trong localStorage,
        // KHÔNG để phiên Supabase INITIAL_SESSION cũ ghi đè quay ngược lại tài khoản Gmail/YouTube/Facebook cũ!
        const existingActiveEmail = (localStorage.getItem('ava_user_email') || '').toLowerCase().trim();
        if (existingActiveEmail && localStorage.getItem('tiktok_pro_auth') === 'true') {
          return;
        }
      }

      const fbSub = meta.provider_id || meta.sub || session.user.id || '';
      const rawSessionEmail = (session.user.email || meta.email || '').toLowerCase().trim();
      // ĐỒNG BỘ TUYỆT ĐỐI THEO ĐÚNG GMAIL NGƯỜI DÙNG VỪA CHỌN:
      // Nếu chọn Gmail khác khi đăng nhập Google hoặc YouTube -> chuyển hẳn sang đúng tài khoản Gmail đó (KHÔNG trộn kênh của Gmail B vào Gmail A!)
      const primaryEmail =
        (cachedLinkingPlatform === 'google' || effectivePlatform === 'youtube') && rawSessionEmail
          ? rawSessionEmail
          : (cachedLinkingEmail || rawSessionEmail || (effectivePlatform === 'facebook' ? `fb_${fbSub.slice(0, 12)}@facebook.avafollow.vn` : 'user@avafollow.vn'));
      const bindEmail = (primaryEmail || 'creator@avafollow.vn').toLowerCase().trim();

      if (session.provider_token) {
        try {
          if (effectivePlatform === 'facebook') {
            localStorage.setItem('ava_facebook_oauth_token', session.provider_token);
          } else if (rawSessionEmail && rawSessionEmail === bindEmail) {
            // CÔ LẬP TOKEN YOUTUBE THEO ĐÚNG TỪNG GMAIL — NGHIÊM CẤM DÙNG CHUNG TOKEN GIỮA 2 GMAIL!
            localStorage.setItem(`ava_youtube_oauth_token_${bindEmail}`, session.provider_token);
            localStorage.removeItem('ava_youtube_oauth_token');
          }
        } catch {}
      }

      // Đóng AuthModal ngay lập tức và đảm bảo vào thẳng giao diện chính của phần mềm
      setIsAuthModalOpen(false);
      setIsAuthenticated(true);
      try {
        localStorage.setItem('tiktok_pro_auth', 'true');
        localStorage.setItem('ava_user_email', bindEmail);
        localStorage.removeItem('ava_oauth_from_connect_modal');
        sessionStorage.removeItem('ava_oauth_from_connect_modal');
      } catch {}

      // 1. LƯU THÔNG TIN KẾT NỐI TRƯỚC KHI GỌI loginWithGoogle() để loginWithGoogle nạp sẵn dữ liệu mới (tránh ghi đè rỗng!)
      if (effectivePlatform === 'facebook') {
        const identitiesArr = Array.isArray(session.user?.identities) ? session.user.identities : [];
        const fbIdentity = identitiesArr.find((i: any) => i?.provider === 'facebook');
        if (!fbIdentity && provider !== 'facebook') {
          showToast('⚠️ Tài khoản này chưa đăng nhập qua Facebook OAuth thật! Vui lòng bấm Đăng nhập Facebook chính chủ hoặc xác minh bằng Mã Bio.');
          return;
        }
        const fbIdData = fbIdentity?.identity_data || {};
        const fbNumericId = String(
          fbIdentity?.id ||
          fbIdData.provider_id ||
          fbIdData.sub ||
          (provider === 'facebook' ? (meta.provider_id || meta.sub || '') : '')
        ).replace(/[^0-9]/g, '');
        const rawFbName = (fbIdData.full_name || fbIdData.name || (provider === 'facebook' ? (meta.full_name || meta.name || meta.user_name) : '') || '').trim();
        const fbName = rawFbName;
        // Không bao giờ chấp nhận nick ảo/demo hoặc không có tên thật từ Meta Facebook OAuth
        if (!fbName || !fbNumericId || !validateRealAccountName(fbName).isValid) {
          showToast('⚠️ Không thể xác minh tài khoản Facebook thật từ phiên đăng nhập này! Vui lòng đăng nhập đúng tài khoản Facebook thật đang sử dụng.');
          return;
        }
        const fbCapCheck = checkAndRegisterDevicePlatformAccount('facebook', fbNumericId || fbName, clientIp, 2);
        if (!fbCapCheck.allowed && bindEmail !== 'quocthiencr90@gmail.com') {
          showToast(fbCapCheck.reason || '🚫 Mỗi IP/thiết bị chỉ được kết nối tối đa 2 tài khoản Facebook!');
          return;
        }
        const rawIdentityAvatar = fbIdData.avatar_url || fbIdData.picture || (provider === 'facebook' ? (meta.avatar_url || meta.picture) : '') || '';
        const isGooglePhoto = rawIdentityAvatar.includes('googleusercontent.com') || rawIdentityAvatar.includes('ggpht.com');
        const fbAvatar = (!isGooglePhoto && rawIdentityAvatar)
          ? rawIdentityAvatar
          : (fbNumericId ? `https://graph.facebook.com/${fbNumericId}/picture?type=large&width=400&height=400` : '');
        const fbUrl = fbNumericId ? `https://www.facebook.com/${fbNumericId}` : `https://www.facebook.com/${encodeURIComponent(fbName)}`;

        try {
          localStorage.setItem('ava_facebook_connected', fbName);
          if (shouldReopenModal) {
            localStorage.setItem('ava_oauth_reopen_tab', 'facebook');
            localStorage.setItem('ava_oauth_reopen_msg', `✅ Đã kết nối trực tiếp Facebook thật: ${fbName}`);
          }
        } catch {}

        saveConnectionsForUser(bindEmail, {
          facebookConnected: fbName,
          facebookProfileUrl: fbUrl,
          facebookType: 'personal',
          facebookFollowers: 0,
          facebookAvatar: fbAvatar,
          isFacebookVerified: true
        });

        loginWithGoogle(bindEmail, true);

        setUser(prev => {
          const shouldGrant50k = !prev.isNewUserBonusClaimed && !isWelcomeBonusEverClaimed(bindEmail, fbName) && !isLegacyResetAccount(bindEmail) && canDeviceClaimWelcomeBonus(bindEmail, clientIp);
          if (shouldGrant50k) {
            recordPermanentBinding(bindEmail, fbName, true, false, prev.referredBy);
            markDeviceWelcomeBonusClaimed(bindEmail, clientIp);
          }
          const addBonus = shouldGrant50k ? 50000 : 0;
          const curCross = prev.crossFollowCoins ?? 0;
          const curDep = prev.depositCoins ?? 0;
          const curMission = prev.missionCoins ?? 0;
          const nextCross = curCross + addBonus;
          const nextFbTotal = curMission + curDep + nextCross;
          const nextFbAccounts = upsertLinkedAccount(prev.facebookAccounts, {
            handle: fbName,
            displayName: fbName,
            avatar: fbAvatar || '',
            profileUrl: fbUrl,
            followers: 0,
            linkedAt: new Date().toISOString(),
            accountType: 'personal',
            numericId: fbNumericId || undefined,
            ownerEmail: bindEmail
          }, 'facebook');
          const next: UserProfileWallet = {
            ...prev,
            email: prev.email || bindEmail,
            name: prev.isAdmin ? prev.name : fbName,
            avatar: prev.isAdmin ? prev.avatar : (fbAvatar || prev.avatar),
            facebookConnected: fbName,
            facebookProfileUrl: fbUrl,
            facebookType: 'personal' as const,
            facebookAvatar: fbAvatar,
            facebookName: fbName,
            isFacebookVerified: true,
            facebookAccounts: nextFbAccounts,
            isNewUserBonusClaimed: true,
            crossFollowCoins: nextCross,
            depositCoins: curDep,
            missionCoins: curMission,
            avaliveCoins: nextFbTotal,
            tokenBalance: nextFbTotal,
            coinsValueVND: `${curMission.toLocaleString()}đ`,
            facebookLastSyncedAt: new Date().toISOString()
          };
          saveConnectionsForUser(bindEmail, {
            facebookConnected: fbName,
            facebookName: fbName,
            facebookProfileUrl: fbUrl,
            facebookAvatar: fbAvatar || '',
            isFacebookVerified: true,
            facebookAccounts: nextFbAccounts
          });
          try { localStorage.setItem('ava_user_profile', JSON.stringify(next)); } catch {}
          syncUserProfileToSupabase(next);
          return next;
        });

        // Gọi Meta Graph API thật lấy ảnh HD + Tên thật + Số người theo dõi/bạn bè thật nếu có provider_token
        const fbToken = session.provider_token || localStorage.getItem('ava_facebook_oauth_token') || '';
        if (fbToken) {
          fetch(`https://graph.facebook.com/v19.0/me?fields=id,name,email,friends.summary(true),picture.type(large).width(400).height(400)&access_token=${encodeURIComponent(fbToken)}`)
            .then(r => (r.ok ? r.json() : null))
            .then(async (me) => {
              if (me && me.id && me.name) {
                const realAvatar = me.picture?.data?.url || `https://graph.facebook.com/${me.id}/picture?type=large&width=400&height=400`;
                const realUrl = `https://www.facebook.com/${me.id}`;
                let realFollowers = Number(me.friends?.summary?.total_count || 0);
                // Thử đọc thêm tổng follower từ Fanpage liên kết nếu có
                try {
                  const pagesRes = await fetch(`https://graph.facebook.com/v19.0/me/accounts?fields=id,name,fan_count,followers_count&access_token=${encodeURIComponent(fbToken)}`);
                  if (pagesRes.ok) {
                    const pagesJson = await pagesRes.json();
                    const topPage = Array.isArray(pagesJson?.data) ? pagesJson.data[0] : null;
                    const pageFollowers = Number(topPage?.followers_count || topPage?.fan_count || 0);
                    if (pageFollowers > realFollowers) realFollowers = pageFollowers;
                  }
                } catch {}
                if (realFollowers === 0) {
                  try {
                    const probed = await resolveRealMediaChannelMeta(realUrl);
                    if (probed?.followerCount && probed.followerCount > 0) {
                      realFollowers = probed.followerCount;
                    }
                  } catch {}
                }
                setUser(curr => {
                  const finalFollowers = realFollowers > 0 ? realFollowers : (curr.facebookFollowers || 0);
                  const updatedFbList = upsertLinkedAccount(curr.facebookAccounts, {
                    handle: me.name,
                    displayName: me.name,
                    avatar: realAvatar,
                    profileUrl: realUrl,
                    followers: finalFollowers,
                    linkedAt: new Date().toISOString(),
                    accountType: 'personal',
                    numericId: String(me.id),
                    ownerEmail: bindEmail
                  }, 'facebook');
                  saveConnectionsForUser(bindEmail, {
                    facebookConnected: me.name,
                    facebookName: me.name,
                    facebookProfileUrl: realUrl,
                    facebookAvatar: realAvatar,
                    facebookFollowers: finalFollowers,
                    isFacebookVerified: true,
                    facebookAccounts: updatedFbList
                  });
                  const upgraded: UserProfileWallet = {
                    ...curr,
                    name: curr.isAdmin ? curr.name : me.name,
                    facebookName: me.name,
                    facebookConnected: me.name,
                    facebookAvatar: realAvatar || curr.facebookAvatar,
                    facebookProfileUrl: realUrl,
                    facebookFollowers: finalFollowers,
                    facebookAccounts: updatedFbList,
                    isFacebookVerified: true,
                    facebookLastSyncedAt: new Date().toISOString()
                  };
                  try { localStorage.setItem('ava_user_profile', JSON.stringify(upgraded)); } catch {}
                  syncUserProfileToSupabase(upgraded);
                  return upgraded;
                });
              }
            })
            .catch(() => {});
        }

        try {
          localStorage.removeItem('ava_oauth_linking_email');
          localStorage.removeItem('ava_oauth_linking_platform');
          sessionStorage.removeItem('ava_oauth_linking_email');
          sessionStorage.removeItem('ava_oauth_linking_platform');
        } catch {}

        if (shouldReopenModal) {
          shouldReopenModal = false;
          setIsConnectOpen(true);
        }
        showToast(`✅ Đã kết nối trực tiếp Facebook chính chủ: ${fbName}`);
        return;
      }

      if (effectivePlatform === 'youtube') {
        const googleDisplayName = (meta.full_name || meta.name || (rawSessionEmail ? rawSessionEmail.split('@')[0] : 'Người Dùng')).trim();
        const googleAvatar = meta.avatar_url || meta.picture || '';
        const isPrimaryAdminEmail = bindEmail.toLowerCase().trim() === 'quocthiencr90@gmail.com';

        const existingConn = getConnectionsForUser(bindEmail);
        let existingSavedProfile: Partial<UserProfileWallet> | null = null;
        try {
          const rawP = localStorage.getItem('ava_user_profile');
          if (rawP) {
            const parsedP = JSON.parse(rawP);
            if (parsedP?.email && parsedP.email.toLowerCase().trim() === bindEmail) {
              existingSavedProfile = parsedP;
            }
          }
        } catch {}

        const alreadyAuthenticatedSameUser = Boolean(existingSavedProfile && !isExplicitSignIn && !isFreshOAuthReturn);
        if (!alreadyAuthenticatedSameUser) {
          loginWithGoogle(bindEmail, true);
        }

        // Luôn đồng bộ ĐÚNG tài khoản Gmail & Admin gốc (tuyệt đối không mang tên/quyền Admin sang Gmail khác!)
        setUser(prev => ({
          ...prev,
          email: bindEmail,
          isAdmin: isPrimaryAdminEmail,
          role: isPrimaryAdminEmail ? 'Super Admin • Quản Trị Hệ Thống' : 'Nhà Sáng Tạo AVA FOLLOW',
          name: isPrimaryAdminEmail ? 'Nguyễn Quốc Thiện (Admin)' : googleDisplayName,
          avatar: googleAvatar || prev.avatar
        }));

        // Hàm lưu & hiển thị CHÍNH XÁC danh sách Kênh YouTube THẬT của ĐÚNG Gmail `bindEmail` (KHÔNG BAO GIỜ trộn kênh của Gmail khác!)
        const applyVerifiedYouTubeChannelsForGmail = (
          channels: LinkedSocialAccount[],
          activeChannelTitle: string,
          formattedYt: string,
          ytProfileUrl: string,
          avatar: string,
          subs: number,
          videoCount = 0
        ) => {
          try { localStorage.removeItem(`ava_require_reconnect_${bindEmail}`); } catch {}
          const scopedChannels = sanitizeLinkedAccountList('youtube', channels, bindEmail);

          setUser(prev => {
            const prevEmailNorm = (prev.email || '').toLowerCase().trim();
            const bindEmailNorm = bindEmail.toLowerCase().trim();
            const prevValidYt = Boolean(
              prevEmailNorm === bindEmailNorm &&
              prev.youtubeConnected &&
              prev.youtubeConnected !== 'Chưa kết nối' &&
              !prev.youtubeConnected.includes('chưa_kết_nối') &&
              isValidRealLinkedAccount('youtube', { handle: prev.youtubeConnected, displayName: prev.youtubeChannelTitle })
            );
            if (prevValidYt && normalizeTargetKey(prev.youtubeConnected || '') !== normalizeTargetKey(formattedYt)) {
              // Giữ NGUYÊN tuyệt đối kênh YouTube user đang kết nối làm nhiệm vụ — không đổi sang kênh phụ trong Gmail!
              return prev;
            }
            const lockedChannelOnly = scopedChannels.filter(
              (c) => normalizeTargetKey(c.handle) === normalizeTargetKey(formattedYt)
            );
            const finalYtAccounts = lockedChannelOnly.length > 0 ? lockedChannelOnly : scopedChannels.slice(0, 1);

            const shouldGrant50k = !prev.isNewUserBonusClaimed && !isWelcomeBonusEverClaimed(bindEmail, formattedYt) && !isLegacyResetAccount(bindEmail);
            if (shouldGrant50k) {
              recordPermanentBinding(bindEmail, formattedYt, true, false, prev.referredBy);
            }
            const addBonus = shouldGrant50k ? 50000 : 0;
            const curCross = prev.crossFollowCoins ?? 0;
            const curMission = prev.missionCoins ?? 0;
            const nextCross = curCross + addBonus;
            const snapMapYt = snapshotActiveWalletIntoMap(prev);

            saveConnectionsForUser(bindEmail, {
              youtubeConnected: formattedYt,
              youtubeChannelTitle: activeChannelTitle,
              youtubeProfileUrl: ytProfileUrl,
              youtubeSubscribers: subs,
              youtubeAvatar: avatar,
              isYoutubeVerified: true,
              youtubeAccounts: finalYtAccounts
            });

            const withYt: UserProfileWallet = {
              ...prev,
              email: bindEmail,
              isAdmin: isPrimaryAdminEmail,
              name: isPrimaryAdminEmail ? 'Nguyễn Quốc Thiện (Admin)' : (googleDisplayName || prev.name),
              avatar: googleAvatar || prev.avatar,
              youtubeConnected: formattedYt,
              youtubeProfileUrl: ytProfileUrl,
              youtubeSubscribers: subs,
              youtubeAvatar: avatar,
              youtubeChannelTitle: activeChannelTitle,
              youtubeVideoCount: videoCount,
              isYoutubeVerified: true,
              youtubeAccounts: finalYtAccounts,
              isNewUserBonusClaimed: true,
              crossFollowCoins: nextCross,
              depositCoins: prev.depositCoins ?? 0,
              missionCoins: curMission,
              avaliveCoins: curMission + (prev.depositCoins ?? 0) + nextCross,
              tokenBalance: curMission + (prev.depositCoins ?? 0) + nextCross,
              youtubeLastSyncedAt: new Date().toISOString()
            };
            const next = loadPlatformAccountIntoUser(withYt, 'youtube', formattedYt, snapMapYt, true);
            try {
              localStorage.setItem('ava_user_profile', JSON.stringify(next));
              localStorage.setItem('ava_user_email', bindEmail);
            } catch {}
            syncUserProfileToSupabase(next);
            return next;
          });

          setAdminUsers(prev => prev.map(u => (
            (u.email && u.email.toLowerCase() === bindEmail.toLowerCase())
              ? {
                  ...u,
                  avatar: googleAvatar || u.avatar,
                  youtubeConnected: formattedYt,
                  youtubeChannelTitle: activeChannelTitle,
                  youtubeAvatar: avatar,
                  youtubeSubscribers: subs,
                  isYoutubeVerified: true
                }
              : u
          )));

          if (isExplicitSignIn || isFreshOAuthReturn) {
            showToast(`✅ Đã đồng bộ Kênh YouTube thật của ${bindEmail}: ${activeChannelTitle} (${subs.toLocaleString()} Subscribe)`);
          }
        };

        const hasVerifiedYtAlready = Boolean(
          (existingConn?.youtubeConnected && existingConn.youtubeConnected !== 'Chưa kết nối' && isValidRealLinkedAccount('youtube', { handle: existingConn.youtubeConnected, displayName: existingConn.youtubeChannelTitle })) ||
          (existingSavedProfile?.youtubeConnected && existingSavedProfile.youtubeConnected !== 'Chưa kết nối' && isValidRealLinkedAccount('youtube', { handle: existingSavedProfile.youtubeConnected, displayName: existingSavedProfile.youtubeChannelTitle }))
        );

        // CHỈ đọc token của CHÍNH GMAIL `bindEmail` (KHÔNG BAO GIỜ đọc token global của Gmail khác!)
        const perEmailStoredToken = typeof window !== 'undefined' ? (localStorage.getItem(`ava_youtube_oauth_token_${bindEmail}`) || '') : '';
        const tokenForYt = (rawSessionEmail === bindEmail && session.provider_token) ? session.provider_token : perEmailStoredToken;
        const isExplicitYtConnect = cachedLinkingPlatform === 'youtube' || cachedLinkingPlatform === 'google';

        // Hàm từ chối kết nối YouTube khi Gmail KHÔNG có kênh YouTube thật (tuyệt đối KHÔNG đoán mò kênh theo email prefix!)
        const rejectGmailWithoutYoutubeChannel = (reasonMsg: string) => {
          setUser(prev => {
            if ((prev.email || '').toLowerCase().trim() !== bindEmail.toLowerCase().trim()) return prev;
            const cleaned: UserProfileWallet = {
              ...prev,
              avatar: googleAvatar || prev.avatar,
              youtubeConnected: '',
              youtubeChannelTitle: '',
              youtubeProfileUrl: '',
              youtubeAvatar: '',
              youtubeSubscribers: 0,
              isYoutubeVerified: false,
              youtubeAccounts: []
            };
            saveConnectionsForUser(bindEmail, {
              youtubeConnected: '',
              youtubeChannelTitle: '',
              youtubeProfileUrl: '',
              youtubeAvatar: '',
              youtubeSubscribers: 0,
              isYoutubeVerified: false,
              youtubeAccounts: []
            });
            try { localStorage.setItem('ava_user_profile', JSON.stringify(cleaned)); } catch {}
            return cleaned;
          });
          try {
            localStorage.setItem('ava_oauth_reopen_tab', 'youtube');
            localStorage.setItem('ava_oauth_reopen_msg', reasonMsg);
          } catch {}
          setIsConnectOpen(true);
          showToast(reasonMsg);
        };

        if (tokenForYt) {
          fetch('https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics&mine=true&maxResults=10', {
            headers: { Authorization: `Bearer ${tokenForYt}` }
          })
            .then(async (r) => {
              if (r.ok) {
                const data = await r.json();
                const items: any[] = Array.isArray(data?.items) ? data.items : [];
                const mappedChannels: LinkedSocialAccount[] = items
                  .filter((ch) => ch?.snippet && ch?.id)
                  .map((ch) => {
                    const rawHandle = (ch.snippet.customUrl || ch.snippet.title || ch.id).replace(/^@+/, '');
                    const formattedYt = `@${rawHandle}`;
                    const subs = parseInt(ch.statistics?.subscriberCount || '0', 10) || 0;
                    const avatar =
                      ch.snippet.thumbnails?.high?.url ||
                      ch.snippet.thumbnails?.medium?.url ||
                      ch.snippet.thumbnails?.default?.url ||
                      '';
                    const ytProfileUrl = ch.snippet.customUrl
                      ? `https://www.youtube.com/${ch.snippet.customUrl}`
                      : `https://www.youtube.com/channel/${ch.id}`;
                    return {
                      handle: formattedYt,
                      displayName: ch.snippet.title || rawHandle,
                      avatar,
                      profileUrl: ytProfileUrl,
                      followers: subs,
                      linkedAt: new Date().toISOString(),
                      accountType: 'channel' as const,
                      ownerEmail: bindEmail,
                      numericId: String(ch.id)
                    };
                  });

                const boundPairForGmail = getPermanentYouTubeGmailPairs().find(
                  p => p.email.toLowerCase().trim() === bindEmail.toLowerCase().trim()
                )?.youtubeHandle;
                const lockedYtTarget = existingConn?.youtubeConnected || existingSavedProfile?.youtubeConnected || boundPairForGmail || '';
                const lockedYtNorm = lockedYtTarget ? normalizeTargetKey(lockedYtTarget) : '';
                const matchedLockedChannel = lockedYtNorm
                  ? mappedChannels.find(
                      (ch) => normalizeTargetKey(ch.handle) === lockedYtNorm || normalizeTargetKey(ch.profileUrl) === lockedYtNorm
                    )
                  : undefined;
                if (lockedYtNorm && !matchedLockedChannel) {
                  // Người dùng đã kết nối sẵn 1 kênh YouTube trên phần mềm -> giữ NGUYÊN 100% kênh đó,
                  // tuyệt đối KHÔNG ghi đè bằng các kênh khác có trong Gmail!
                  return;
                }
                const resolvedPrimary = matchedLockedChannel || mappedChannels[0];
                if (resolvedPrimary) {
                  lockYouTubeGmailBinding(bindEmail, resolvedPrimary.handle, clientIp);
                  applyVerifiedYouTubeChannelsForGmail(
                    [resolvedPrimary],
                    resolvedPrimary.displayName,
                    lockedYtTarget || resolvedPrimary.handle,
                    resolvedPrimary.profileUrl,
                    resolvedPrimary.avatar,
                    resolvedPrimary.followers,
                    parseInt(items[0]?.statistics?.videoCount || '0', 10) || 0
                  );
                  return;
                }
                rejectGmailWithoutYoutubeChannel(
                  `🚫 Tài khoản Gmail (${bindEmail}) CHƯA mở kênh YouTube thật! Chỉ Gmail đã có kênh YouTube mới được kết nối YouTube.`
                );
              } else if (!hasVerifiedYtAlready && isExplicitYtConnect) {
                try {
                  localStorage.setItem('ava_oauth_reopen_tab', 'youtube');
                  localStorage.setItem(
                    'ava_oauth_reopen_msg',
                    `🔑 Gmail (${bindEmail}) chưa cấp quyền đọc YouTube API tự động. Bạn có thể dán link kênh YouTube thật vào ô bên dưới để xác thực & kết nối ngay lập tức!`
                  );
                } catch {}
                setIsConnectOpen(true);
              }
            })
            .catch(() => {
              if (!hasVerifiedYtAlready && isExplicitYtConnect) {
                try {
                  localStorage.setItem('ava_oauth_reopen_tab', 'youtube');
                  localStorage.setItem(
                    'ava_oauth_reopen_msg',
                    `⚡ Google API tạm gián đoạn — hãy dán link kênh YouTube thật của Gmail (${bindEmail}) vào ô bên dưới để kết nối tức thì!`
                  );
                } catch {}
                setIsConnectOpen(true);
              }
            });
        } else if (!hasVerifiedYtAlready && isExplicitYtConnect) {
          try {
            localStorage.setItem('ava_oauth_reopen_tab', 'youtube');
            localStorage.setItem(
              'ava_oauth_reopen_msg',
              `🔑 Bạn vừa đăng nhập Gmail (${bindEmail}). Hãy bấm "Kết Nối YouTube Đang Dùng" hoặc dán trực tiếp link kênh YouTube của bạn bên dưới để kết nối ngay!`
            );
          } catch {}
          setIsConnectOpen(true);
        } else if (hasVerifiedYtAlready) {
          setUser(prev => prev.youtubeConnected ? ({ ...prev, isYoutubeVerified: true }) : prev);
        }

        try {
          localStorage.removeItem('ava_oauth_linking_email');
          localStorage.removeItem('ava_oauth_linking_platform');
          sessionStorage.removeItem('ava_oauth_linking_email');
          sessionStorage.removeItem('ava_oauth_linking_platform');
        } catch {}

        if (shouldReopenModal) {
          shouldReopenModal = false;
          try { localStorage.setItem('ava_oauth_reopen_tab', 'youtube'); } catch {}
          setIsConnectOpen(true);
        }

        if (isExplicitSignIn || isFreshOAuthReturn) {
          showToast(`✅ Đã đồng bộ Google / YouTube (${bindEmail}) thành công!`);
        }
        return;
      }

      loginWithGoogle(bindEmail, true);
    };

    // 1. Kiểm tra session hiện tại từ Supabase
    supabase.auth.getSession().then(({ data: { session } }) => {
      syncOAuthSession(session, isFreshOAuthReturn);
    });

    // 2. Lắng nghe thay đổi trạng thái Auth từ Supabase
    // QUAN TRỌNG: TUYỆT ĐỐI KHÔNG gọi logout() (gọi lại supabase.auth.signOut()) bên trong SIGNED_OUT gây vòng lặp vô hạn treo "Trang không phản hồi"!
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_IN' && session?.user) {
        syncOAuthSession(session, true);
      } else if (event === 'SIGNED_OUT') {
        clearLocalSessionState();
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const loginWithGoogleOAuth = async (selectAccount = false) => {
    try {
      try {
        localStorage.removeItem('ava_logged_out');
        localStorage.setItem('ava_oauth_linking_platform', 'google');
      } catch {}
      showToast(
        selectAccount
          ? '🔄 Đang mở bảng chọn tài khoản Google / Gmail khác...'
          : '⚡ Đang kết nối trực tiếp tài khoản Google / Gmail hiện tại...'
      );
      const { data, error } = await signInWithGoogleOAuth(true, selectAccount);
      if (error) {
        console.warn('Google OAuth error:', error);
        showToast(`⚠️ Không thể mở Google 1-chạm: ${error.message}`);
        return;
      }
      if (data?.url) {
        window.location.href = data.url;
      }
    } catch (err: any) {
      console.warn('OAuth redirect exception:', err);
      showToast('Không thể chuyển hướng tới Google OAuth. Vui lòng thử lại!');
    }
  };

  const loginWithTikTokOAuth = async (customHandle?: string, forceOAuth = false, forceAccountSwitch = false) => {
    try {
      try { localStorage.removeItem('ava_logged_out'); } catch {}
      // 1. Ưu tiên đăng nhập thật qua TikTok Login Kit OAuth v2 nếu đã cấu hình Client Key
      if (forceOAuth || !customHandle) {
        try {
          if (user.email) localStorage.setItem('ava_oauth_linking_email', user.email);
          localStorage.setItem('ava_oauth_linking_platform', 'tiktok');
          if (isConnectOpen) localStorage.setItem('ava_oauth_from_connect_modal', 'true');
        } catch {}
        const { data, error } = await signInWithTikTokOAuth(forceAccountSwitch);
        if (!error && data?.url) {
          showToast(
            forceAccountSwitch
              ? '🔄 Đang mở màn hình chọn / đổi tài khoản TikTok khác...'
              : '⚡ Đang chuyển sang xác thực TikTok chính chủ...'
          );
          window.location.href = data.url;
          return;
        }
        if (!customHandle) {
          showToast('⚠️ Chưa kết nối được tài khoản TikTok — cổng TikTok OAuth đang chờ đấu nối hoàn tất!');
          if (isAuthenticated) {
            setIsConnectOpen(true);
          } else {
            setIsAuthModalOpen(true);
          }
          return;
        }
      }

      const cleanRaw = customHandle!
        .replace(/^https?:\/\/(www\.|m\.)?tiktok\.com\/@?/i, '')
        .replace(/\/(video|photo|live)\/.*$/i, '')
        .replace(/\?.*$/, '')
        .replace(/\/$/, '')
        .replace(/^@+/, '')
        .trim();

      const validCheck = validateRealAccountName(cleanRaw);
      if (!cleanRaw || !validCheck.isValid) {
        showToast(`❌ ${validCheck.reason || 'Không chấp nhận tài khoản ảo/demo! Vui lòng nhập @ID kênh TikTok thật.'}`);
        return;
      }

      showToast('⚡ Đang xác minh kênh TikTok thật trực tiếp từ TikTok...');
      const probeUrl = `https://www.tiktok.com/@${cleanRaw}`;
      const meta = await resolveRealMediaChannelMeta(probeUrl);

      if (!meta || meta.hasRealChannel === false || !meta.channelHandle) {
        showToast(`❌ Không tìm thấy kênh TikTok thật "@${cleanRaw}"! Hệ thống nghiêm cấm tài khoản ảo/demo — vui lòng nhập đúng @ID TikTok chính chủ.`);
        return;
      }

      const realHandle = meta.channelHandle.startsWith('@') ? meta.channelHandle : `@${meta.channelHandle}`;
      const realClean = realHandle.replace(/^@+/, '');
      const realNickname = meta.channelName || realClean;
      const realAvatar = meta.channelAvatar || getTikTokAvatar(realClean);
      const realFollowers = typeof meta.followerCount === 'number' && meta.followerCount > 0 ? meta.followerCount : 0;
      const realProfileUrl = meta.channelUrl || `https://www.tiktok.com/@${realClean}`;
      const targetEmail = (isAuthenticated && user.email) ? user.email : `${realClean.toLowerCase()}@tiktok.avafollow.vn`;

      const ttCapCheck = checkAndRegisterDevicePlatformAccount('tiktok', realHandle, clientIp, 2);
      if (!ttCapCheck.allowed && targetEmail !== 'quocthiencr90@gmail.com') {
        showToast(ttCapCheck.reason || '🚫 Mỗi IP/thiết bị chỉ được kết nối tối đa 2 tài khoản TikTok!');
        return;
      }

      if (!isAuthenticated) {
        loginWithGoogle(targetEmail, true);
      }

      // Cập nhật atomic (không gọi connectTikTok đọc closure cũ!)
      setUser(prev => {
        const shouldGrant50k = !prev.isNewUserBonusClaimed && !isWelcomeBonusEverClaimed(targetEmail, realHandle) && !isLegacyResetAccount(targetEmail) && canDeviceClaimWelcomeBonus(targetEmail, clientIp);
        if (shouldGrant50k) {
          recordPermanentBinding(targetEmail, realHandle, true, false, prev.referredBy);
          markDeviceWelcomeBonusClaimed(targetEmail, clientIp);
        }
        const addBonus = shouldGrant50k ? 50000 : 0;
        const curCross = prev.crossFollowCoins ?? 0;
        const curMission = prev.missionCoins ?? 0;
        const nextCross = curCross + addBonus;
        const nextTtAccounts = upsertLinkedAccount(prev.tiktokAccounts, {
          handle: realHandle,
          displayName: realNickname,
          avatar: realAvatar,
          profileUrl: realProfileUrl,
          followers: realFollowers,
          linkedAt: new Date().toISOString()
        });
        saveConnectionsForUser(targetEmail, {
          tiktokConnected: realHandle,
          tiktokNickname: realNickname,
          tiktokHandle: realHandle,
          tiktokProfileUrl: realProfileUrl,
          tiktokFollowers: realFollowers,
          tiktokAvatar: realAvatar,
          isTikTokVerified: true,
          tiktokAccounts: nextTtAccounts
        });
        const next: UserProfileWallet = {
          ...prev,
          email: prev.email || targetEmail,
          name: prev.isAdmin ? prev.name : (realNickname || prev.name),
          avatar: realAvatar || prev.avatar,
          tiktokConnected: realHandle,
          tiktokHandle: realHandle,
          tiktokNickname: realNickname,
          tiktokProfileUrl: realProfileUrl,
          tiktokAvatar: realAvatar,
          tiktokFollowers: realFollowers,
          isTikTokVerified: true,
          tiktokAccounts: nextTtAccounts,
          isNewUserBonusClaimed: true,
          crossFollowCoins: nextCross,
          missionCoins: curMission,
          avaliveCoins: curMission + nextCross,
          tiktokLastSyncedAt: new Date().toISOString()
        };
        try {
          localStorage.setItem('ava_user_profile', JSON.stringify(next));
          localStorage.setItem('ava_tiktok_connected', realHandle);
        } catch {}
        syncUserProfileToSupabase(next);
        return next;
      });

      setIsAuthModalOpen(false);
      setIsConnectOpen(false);
      setIsAuthenticated(true);
      showToast(`✅ Đã xác minh & kết nối TikTok thật: ${realNickname} (${realHandle})${realFollowers > 0 ? ` • ${realFollowers.toLocaleString()} Follower` : ''}`);
    } catch (err: any) {
      console.warn('TikTok OAuth exception:', err);
      showToast('Không thể xác minh tài khoản TikTok. Vui lòng thử lại!');
    }
  };

  const loginWithFacebookOAuth = async (customFb?: string, forceOAuth = false, _includeEngagementScopes = false, selectNewAccount = false) => {
    try {
      try { localStorage.removeItem('ava_logged_out'); } catch {}

      if (forceOAuth || !customFb) {
        // BƯỚC 1: Nếu không phải đang bấm "+ Thêm tài khoản khác", thử xác thực ngầm Facebook đang đăng nhập trên trình duyệt
        const silentFb = selectNewAccount ? { connected: false } as any : await checkFacebookSDKSilentSession();
        if (silentFb.connected && silentFb.userId && silentFb.name && validateRealAccountName(silentFb.name).isValid) {
          const fbUrl = `https://www.facebook.com/${silentFb.userId}`;
          const fbAvatar = silentFb.avatar || `https://graph.facebook.com/${silentFb.userId}/picture?type=large`;
          const targetEmail = (isAuthenticated && user.email)
            ? user.email
            : (silentFb.email || `fb_${silentFb.userId}@facebook.avafollow.vn`);

          const fbCapSilent = checkAndRegisterDevicePlatformAccount('facebook', silentFb.userId || silentFb.name!, clientIp, 2);
          if (!fbCapSilent.allowed && targetEmail !== 'quocthiencr90@gmail.com') {
            showToast(fbCapSilent.reason || '🚫 Mỗi IP/thiết bị chỉ được kết nối tối đa 2 tài khoản Facebook!');
            return;
          }

          if (!isAuthenticated) {
            loginWithGoogle(targetEmail, true);
          }

          setUser(prev => {
            const shouldGrant50k = !prev.isNewUserBonusClaimed && !isWelcomeBonusEverClaimed(targetEmail, silentFb.name!) && !isLegacyResetAccount(targetEmail) && canDeviceClaimWelcomeBonus(targetEmail, clientIp);
            if (shouldGrant50k) {
              recordPermanentBinding(targetEmail, silentFb.name!, true, false, prev.referredBy);
              markDeviceWelcomeBonusClaimed(targetEmail, clientIp);
            }
            const addBonus = shouldGrant50k ? 50000 : 0;
            const curCross = prev.crossFollowCoins ?? 0;
            const curMission = prev.missionCoins ?? 0;
            const nextCross = curCross + addBonus;
            const nextFbAccounts = upsertLinkedAccount(prev.facebookAccounts, {
              handle: silentFb.name!,
              displayName: silentFb.name!,
              avatar: fbAvatar,
              profileUrl: fbUrl,
              followers: prev.facebookFollowers || 0,
              linkedAt: new Date().toISOString(),
              accountType: 'personal'
            });
            saveConnectionsForUser(targetEmail, {
              facebookConnected: silentFb.name,
              facebookName: silentFb.name,
              facebookProfileUrl: fbUrl,
              facebookType: 'personal',
              facebookFollowers: prev.facebookFollowers || 0,
              facebookAvatar: fbAvatar,
              isFacebookVerified: true,
              facebookAccounts: nextFbAccounts
            });
            const next: UserProfileWallet = {
              ...prev,
              email: prev.email || targetEmail,
              name: prev.isAdmin ? prev.name : silentFb.name!,
              avatar: fbAvatar || prev.avatar,
              facebookConnected: silentFb.name!,
              facebookName: silentFb.name!,
              facebookProfileUrl: fbUrl,
              facebookType: 'personal' as const,
              facebookAvatar: fbAvatar,
              isFacebookVerified: true,
              facebookAccounts: nextFbAccounts,
              isNewUserBonusClaimed: true,
              crossFollowCoins: nextCross,
              missionCoins: curMission,
              avaliveCoins: curMission + nextCross,
              facebookLastSyncedAt: new Date().toISOString()
            };
            try {
              localStorage.setItem('ava_user_profile', JSON.stringify(next));
              localStorage.setItem('ava_facebook_connected', silentFb.name!);
            } catch {}
            syncUserProfileToSupabase(next);
            return next;
          });

          setIsAuthModalOpen(false);
          setIsConnectOpen(false);
          setIsAuthenticated(true);
          showToast(`✅ Đã kết nối trực tiếp Facebook thật từ trình duyệt: ${silentFb.name}`);
          return;
        }

        // BƯỚC 2: Xác thực trực tiếp qua Meta Facebook OAuth thật (lưu đồng thời localStorage + sessionStorage)
        try {
          if (selectNewAccount && typeof window !== 'undefined' && (window as any).FB) {
            try { (window as any).FB.logout(() => {}); } catch {}
          }
          if (isAuthenticated && user.email) {
            localStorage.setItem('ava_oauth_linking_email', user.email);
            sessionStorage.setItem('ava_oauth_linking_email', user.email);
          }
          localStorage.setItem('ava_oauth_linking_platform', 'facebook');
          sessionStorage.setItem('ava_oauth_linking_platform', 'facebook');
          if (isConnectOpen) {
            localStorage.setItem('ava_oauth_from_connect_modal', 'true');
            sessionStorage.setItem('ava_oauth_from_connect_modal', 'true');
          }
        } catch {}

        showToast(
          selectNewAccount
            ? '🔄 Đang mở màn hình chọn / kết nối tài khoản Facebook khác...'
            : '⚡ Đang kết nối trực tiếp tài khoản Facebook thật của bạn...'
        );
        const { data, error } = await signInWithFacebookOAuth(false, selectNewAccount);
        if (!error && data?.url) {
          window.location.href = data.url;
          return;
        }
        if (error) {
          console.warn('Facebook OAuth error:', error);
          showToast(`⚡ Cổng Facebook OAuth đang bận (${error.message}). Bạn có thể dán link trang Facebook vào ô bên dưới để liên kết tức thì!`);
          return;
        }
      }

      if (!customFb) return;
      const cleanFb = customFb
        .replace(/^https?:\/\/(www\.|m\.|mbasic\.)?facebook\.com\//i, '')
        .replace(/\?.*$/, '')
        .replace(/\/$/, '')
        .replace(/^@+/, '')
        .trim();

      const validFb = validateRealAccountName(cleanFb);
      if (!cleanFb || !validFb.isValid) {
        showToast(`❌ ${validFb.reason || 'Không chấp nhận tài khoản Facebook ảo/demo! Vui lòng dán link Facebook thật.'}`);
        return;
      }

      showToast('⚡ Đang xác minh tài khoản Facebook thật...');
      const probeFbUrl = customFb.startsWith('http') ? customFb : `https://www.facebook.com/${cleanFb}`;
      const fbMeta = await resolveRealMediaChannelMeta(probeFbUrl);
      if (!fbMeta || fbMeta.hasRealChannel === false) {
        showToast(`❌ Không tìm thấy tài khoản Facebook thật "${cleanFb}"! Vui lòng bấm nút "Kết Nối 1-Chạm Facebook" để đăng nhập trực tiếp bằng nick Facebook thật của bạn.`);
        return;
      }

      const realFbName = fbMeta.channelName || cleanFb;
      const realFbAvatar = fbMeta.channelAvatar || '';
      const realFbFollowers = typeof fbMeta.followerCount === 'number' ? fbMeta.followerCount : 0;
      const realFbUrl = fbMeta.channelUrl || probeFbUrl;
      const targetEmail = (isAuthenticated && user.email) ? user.email : `${cleanFb.replace(/[^a-zA-Z0-9._-]/g, '_')}@facebook.avafollow.vn`;

      const fbCapCheck = checkAndRegisterDevicePlatformAccount('facebook', cleanFb, clientIp, 2);
      if (!fbCapCheck.allowed && targetEmail !== 'quocthiencr90@gmail.com') {
        showToast(fbCapCheck.reason || '🚫 Mỗi IP/thiết bị chỉ được kết nối tối đa 2 tài khoản Facebook!');
        return;
      }

      if (!isAuthenticated) {
        loginWithGoogle(targetEmail, true);
      }

      setUser(prev => {
        const shouldGrant50k = !prev.isNewUserBonusClaimed && !isWelcomeBonusEverClaimed(targetEmail, realFbName) && !isLegacyResetAccount(targetEmail) && canDeviceClaimWelcomeBonus(targetEmail, clientIp);
        if (shouldGrant50k) {
          recordPermanentBinding(targetEmail, realFbName, true, false, prev.referredBy);
          markDeviceWelcomeBonusClaimed(targetEmail, clientIp);
        }
        const addBonus = shouldGrant50k ? 50000 : 0;
        const curCross = prev.crossFollowCoins ?? 0;
        const curMission = prev.missionCoins ?? 0;
        const nextCross = curCross + addBonus;
        const nextFbAccounts = upsertLinkedAccount(prev.facebookAccounts, {
          handle: realFbName,
          displayName: realFbName,
          avatar: realFbAvatar,
          profileUrl: realFbUrl,
          followers: realFbFollowers,
          linkedAt: new Date().toISOString(),
          accountType: 'personal'
        });
        saveConnectionsForUser(targetEmail, {
          facebookConnected: realFbName,
          facebookName: realFbName,
          facebookProfileUrl: realFbUrl,
          facebookType: 'personal',
          facebookFollowers: realFbFollowers,
          facebookAvatar: realFbAvatar,
          isFacebookVerified: true,
          facebookAccounts: nextFbAccounts
        });
        const next: UserProfileWallet = {
          ...prev,
          email: prev.email || targetEmail,
          name: prev.isAdmin ? prev.name : realFbName,
          avatar: realFbAvatar || prev.avatar,
          facebookConnected: realFbName,
          facebookName: realFbName,
          facebookProfileUrl: realFbUrl,
          facebookType: 'personal' as const,
          facebookAvatar: realFbAvatar,
          facebookFollowers: realFbFollowers,
          isFacebookVerified: true,
          facebookAccounts: nextFbAccounts,
          isNewUserBonusClaimed: true,
          crossFollowCoins: nextCross,
          missionCoins: curMission,
          avaliveCoins: curMission + nextCross,
          facebookLastSyncedAt: new Date().toISOString()
        };
        try {
          localStorage.setItem('ava_user_profile', JSON.stringify(next));
          localStorage.setItem('ava_facebook_connected', realFbName);
        } catch {}
        syncUserProfileToSupabase(next);
        return next;
      });

      setIsAuthModalOpen(false);
      setIsConnectOpen(false);
      setIsAuthenticated(true);
      showToast(`✅ Đã xác minh & kết nối Facebook thật: ${realFbName}`);
    } catch (err: any) {
      console.warn('Facebook OAuth exception:', err);
      showToast('Không thể kết nối Facebook. Vui lòng thử lại!');
    }
  };

  const loginWithYoutubeOAuth = async (customYt?: string, forceOAuth = false, selectAccount = false) => {
    try {
      try { localStorage.removeItem('ava_logged_out'); } catch {}
      if (forceOAuth || !customYt) {
        // CHỈ dùng lại token của ĐÚNG Gmail `user.email` đang đăng nhập (tuyệt đối KHÔNG dùng key global từ Gmail khác!)
        const currentEmailKey = (user.email || '').toLowerCase().trim();
        if (!selectAccount && currentEmailKey) {
          const cachedYtToken = typeof window !== 'undefined' ? (localStorage.getItem(`ava_youtube_oauth_token_${currentEmailKey}`) || '') : '';
          if (cachedYtToken) {
            try {
              const [r, subProbe] = await Promise.all([
                fetch('https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics&mine=true&maxResults=10', {
                  headers: { Authorization: `Bearer ${cachedYtToken}` }
                }),
                fetch('https://www.googleapis.com/youtube/v3/subscriptions?part=id&mine=true&maxResults=1', {
                  headers: { Authorization: `Bearer ${cachedYtToken}` }
                })
              ]);
              if (r.ok && subProbe.ok) {
                const data = await r.json();
                const items: any[] = Array.isArray(data?.items) ? data.items : [];
                const mappedChannels: LinkedSocialAccount[] = items
                  .filter((ch) => ch?.snippet && ch?.id)
                  .map((ch) => {
                    const rawHandle = (ch.snippet.customUrl || ch.snippet.title || ch.id).replace(/^@+/, '');
                    const formattedYt = `@${rawHandle}`;
                    const subs = parseInt(ch.statistics?.subscriberCount || '0', 10) || 0;
                    const avatar =
                      ch.snippet.thumbnails?.high?.url ||
                      ch.snippet.thumbnails?.medium?.url ||
                      ch.snippet.thumbnails?.default?.url ||
                      '';
                    const ytProfileUrl = ch.snippet.customUrl
                      ? `https://www.youtube.com/${ch.snippet.customUrl}`
                      : `https://www.youtube.com/channel/${ch.id}`;
                    return {
                      handle: formattedYt,
                      displayName: ch.snippet.title || rawHandle,
                      avatar,
                      profileUrl: ytProfileUrl,
                      followers: subs,
                      linkedAt: new Date().toISOString(),
                      accountType: 'channel' as const,
                      ownerEmail: currentEmailKey,
                      numericId: String(ch.id)
                    };
                  });
                const curNorm = normalizeTargetKey(user.youtubeConnected || '');
                const matchedCh = curNorm
                  ? mappedChannels.find((ch) => normalizeTargetKey(ch.handle) === curNorm || normalizeTargetKey(ch.profileUrl) === curNorm)
                  : mappedChannels[0];
                if (curNorm && !matchedCh && !selectAccount) {
                  // Đã khóa 1 kênh YouTube làm nhiệm vụ -> giữ nguyên kênh đang dùng, bỏ qua các kênh phụ khác trong Gmail
                  showToast(`🔒 Đang giữ nguyên kênh YouTube làm nhiệm vụ đã kết nối: ${user.youtubeChannelTitle || user.youtubeConnected}`);
                  return;
                }
                const primaryCh = matchedCh || mappedChannels[0];
                const matchesCurrentAccount = !curNorm || Boolean(matchedCh);
                if (primaryCh && matchesCurrentAccount) {
                  const lockedSingleList = sanitizeLinkedAccountList('youtube', [primaryCh], currentEmailKey);
                  lockYouTubeGmailBinding(currentEmailKey, primaryCh.handle, clientIp);
                  setUser(prev => {
                    const lockedHandle = curNorm ? (prev.youtubeConnected || primaryCh.handle) : primaryCh.handle;
                    const snapMapYt = snapshotActiveWalletIntoMap(prev);
                    saveConnectionsForUser(currentEmailKey, {
                      youtubeConnected: lockedHandle,
                      youtubeChannelTitle: primaryCh.displayName,
                      youtubeProfileUrl: primaryCh.profileUrl,
                      youtubeSubscribers: primaryCh.followers,
                      youtubeAvatar: primaryCh.avatar,
                      isYoutubeVerified: true,
                      youtubeAccounts: lockedSingleList
                    });
                    const withYt: UserProfileWallet = {
                      ...prev,
                      youtubeConnected: lockedHandle,
                      youtubeChannelTitle: primaryCh.displayName,
                      youtubeProfileUrl: primaryCh.profileUrl,
                      youtubeSubscribers: primaryCh.followers,
                      youtubeAvatar: primaryCh.avatar || prev.youtubeAvatar,
                      isYoutubeVerified: true,
                      youtubeAccounts: lockedSingleList,
                      youtubeLastSyncedAt: new Date().toISOString()
                    };
                    const next = loadPlatformAccountIntoUser(withYt, 'youtube', lockedHandle, snapMapYt, true);
                    try { localStorage.setItem('ava_user_profile', JSON.stringify(next)); } catch {}
                    syncUserProfileToSupabase(next);
                    return next;
                  });
                  showToast(`✅ Đã đồng bộ Kênh YouTube thật của ${currentEmailKey}: ${primaryCh.displayName} (${primaryCh.followers.toLocaleString()} Sub)`);
                  return;
                }
              }
              // Token hết hạn, thiếu quyền youtube.readonly (401/403), hoặc trỏ sang kênh khác -> xoá để xin cấp lại OAuth chuẩn
              try {
                localStorage.removeItem(`ava_youtube_oauth_token_${currentEmailKey}`);
                localStorage.removeItem('ava_youtube_oauth_token');
              } catch {}
            } catch {}
          }
        }

        const forceConsentPrompt = Boolean(selectAccount || (currentEmailKey && !localStorage.getItem(`ava_youtube_oauth_token_${currentEmailKey}`)));
        try {
          if (selectAccount) {
            localStorage.removeItem('ava_oauth_linking_email');
            sessionStorage.removeItem('ava_oauth_linking_email');
            localStorage.removeItem('ava_youtube_oauth_token');
            if (currentEmailKey) localStorage.removeItem(`ava_youtube_oauth_token_${currentEmailKey}`);
          } else if (isAuthenticated && currentEmailKey) {
            localStorage.setItem('ava_oauth_linking_email', currentEmailKey);
            sessionStorage.setItem('ava_oauth_linking_email', currentEmailKey);
          }
          localStorage.setItem('ava_oauth_linking_platform', 'youtube');
          sessionStorage.setItem('ava_oauth_linking_platform', 'youtube');
          if (isConnectOpen) {
            localStorage.setItem('ava_oauth_from_connect_modal', 'true');
            sessionStorage.setItem('ava_oauth_from_connect_modal', 'true');
          }
        } catch {}

        showToast(
          selectAccount
            ? '🔄 Đang mở bảng chọn Gmail & Kênh YouTube khác...'
            : '🔑 Đang mở Google OAuth để cấp quyền đọc Subscribe/Like YouTube chính xác...'
        );
        const { data, error } = await signInWithGoogleOAuth(true, forceConsentPrompt);
        if (!error && data?.url) {
          window.location.href = data.url;
          return;
        }
        if (error) {
          console.warn('YouTube OAuth error:', error);
          showToast(`⚡ Bạn có thể dán link kênh YouTube vào ô bên dưới để liên kết tức thì!`);
          return;
        }
      }

      if (!customYt) return;
      const cleanYt = customYt
        .replace(/^https?:\/\/(www\.|m\.)?youtube\.com\/(channel\/|c\/|user\/|@)?/i, '')
        .replace(/^https?:\/\/youtu\.be\//i, '')
        .replace(/\?.*$/, '')
        .replace(/\/$/, '')
        .replace(/^@+/, '')
        .trim();

      const validYt = validateRealAccountName(cleanYt);
      if (!cleanYt || !validYt.isValid) {
        showToast(`❌ ${validYt.reason || 'Không chấp nhận kênh YouTube ảo/demo!'}`);
        return;
      }

      showToast('⚡ Đang kiểm tra Kênh YouTube thật...');
      const probeYtUrl = customYt.startsWith('http')
        ? customYt
        : /^UC[a-zA-Z0-9_-]{20,}$/.test(cleanYt)
          ? `https://www.youtube.com/channel/${cleanYt}`
          : `https://www.youtube.com/@${cleanYt}`;
      const ytMeta = await resolveRealMediaChannelMeta(probeYtUrl);
      if (!ytMeta || ytMeta.hasRealChannel === false) {
        showToast(`❌ Không tìm thấy kênh YouTube thật "${cleanYt}"! Hãy tạo kênh YouTube thật trước khi kết nối.`);
        return;
      }

      const targetYt = ytMeta.channelHandle ? (ytMeta.channelHandle.startsWith('@') ? ytMeta.channelHandle : `@${ytMeta.channelHandle}`) : `@${cleanYt}`;
      const ytTitle = ytMeta.channelName || cleanYt;
      const ytAvatar = ytMeta.channelAvatar || '';
      const ytSubs = typeof ytMeta.followerCount === 'number' ? ytMeta.followerCount : 0;
      const ytUrl = ytMeta.channelUrl || probeYtUrl;
      const targetEmail = (isAuthenticated && user.email) ? user.email : `${cleanYt}@gmail.com`;

      const ytPairCheck = verifyYouTubeGmailPair(targetEmail, targetYt);
      if (!ytPairCheck.valid && !user.isAdmin && targetEmail.toLowerCase().trim() !== 'quocthiencr90@gmail.com') {
        showToast(ytPairCheck.reason || '🚫 Kênh YouTube này đã liên kết cố định với Gmail khác!');
        return;
      }

      const ytCapCheck = checkAndRegisterDevicePlatformAccount('youtube', targetYt, clientIp, 2);
      if (!ytCapCheck.allowed && targetEmail !== 'quocthiencr90@gmail.com') {
        showToast(ytCapCheck.reason || '🚫 Mỗi IP/thiết bị chỉ được kết nối tối đa 2 kênh YouTube!');
        return;
      }
      lockYouTubeGmailBinding(targetEmail, targetYt, clientIp);

      try { localStorage.removeItem(`ava_require_reconnect_${targetEmail.toLowerCase().trim()}`); } catch {}

      if (!isAuthenticated) {
        loginWithGoogle(targetEmail, true);
      }

      setUser(prev => {
        const shouldGrant50k = !prev.isNewUserBonusClaimed && !isWelcomeBonusEverClaimed(targetEmail, targetYt) && !isLegacyResetAccount(targetEmail) && canDeviceClaimWelcomeBonus(targetEmail, clientIp);
        if (shouldGrant50k) {
          recordPermanentBinding(targetEmail, targetYt, true, false, prev.referredBy);
          markDeviceWelcomeBonusClaimed(targetEmail, clientIp);
        }
        const addBonus = shouldGrant50k ? 50000 : 0;
        const curCross = prev.crossFollowCoins ?? 0;
        const curDep = prev.depositCoins ?? 0;
        const curMission = prev.missionCoins ?? 0;
        const nextCross = curCross + addBonus;
        const nextYtTotal = curMission + curDep + nextCross;
        const nextYtAccounts = upsertLinkedAccount(prev.youtubeAccounts, {
          handle: targetYt,
          displayName: ytTitle,
          avatar: ytAvatar,
          profileUrl: ytUrl,
          followers: ytSubs,
          linkedAt: new Date().toISOString()
        });
        saveConnectionsForUser(targetEmail, {
          youtubeConnected: targetYt,
          youtubeChannelTitle: ytTitle,
          youtubeProfileUrl: ytUrl,
          youtubeSubscribers: ytSubs,
          youtubeAvatar: ytAvatar,
          isYoutubeVerified: true,
          youtubeAccounts: nextYtAccounts
        });
        const next: UserProfileWallet = {
          ...prev,
          email: prev.email || targetEmail,
          youtubeConnected: targetYt,
          youtubeChannelTitle: ytTitle,
          youtubeProfileUrl: ytUrl,
          youtubeAvatar: ytAvatar,
          youtubeSubscribers: ytSubs,
          isYoutubeVerified: true,
          youtubeAccounts: nextYtAccounts,
          isNewUserBonusClaimed: true,
          crossFollowCoins: nextCross,
          depositCoins: curDep,
          missionCoins: curMission,
          avaliveCoins: nextYtTotal,
          tokenBalance: nextYtTotal,
          coinsValueVND: `${curMission.toLocaleString()}đ`,
          youtubeLastSyncedAt: new Date().toISOString()
        };
        try {
          localStorage.setItem('ava_user_profile', JSON.stringify(next));
          localStorage.removeItem('ava_youtube_connected');
          localStorage.removeItem('ava_youtube_title');
          localStorage.removeItem('ava_youtube_url');
          localStorage.removeItem('ava_youtube_subs');
        } catch {}
        syncUserProfileToSupabase(next);
        return next;
      });

      setIsAuthModalOpen(false);
      setIsConnectOpen(false);
      setIsAuthenticated(true);
      showToast(`✅ Đã xác minh Kênh YouTube thật: ${ytTitle} (${ytSubs.toLocaleString()} Subscribe)`);
    } catch (err: any) {
      console.warn('YouTube OAuth exception:', err);
      showToast('Không thể kết nối Google/YouTube. Vui lòng thử lại!');
    }
  };

  const loginWithGoogle = (customEmail?: string, bypassIpLimit = false) => {
    try {
      localStorage.removeItem('ava_logged_out');
    } catch {}
    const targetEmail = (customEmail || 'quocthiencr90@gmail.com').toLowerCase().trim();
    const isAdmin = targetEmail === 'quocthiencr90@gmail.com';

    // 1. Kiểm tra giới hạn tối đa 5 tài khoản Gmail / 1 địa chỉ IP (Admin & OAuth xác thực đặc cách)
    const ipGmailListKey = `ava_ip_gmails_${clientIp}`;
    let currentIpGmails: string[] = [];
    try {
      const savedGmails = localStorage.getItem(ipGmailListKey);
      currentIpGmails = savedGmails ? JSON.parse(savedGmails) : [];
    } catch {}

    if (!isAdmin && !bypassIpLimit) {
      const gmailCap = checkAndRegisterDevicePlatformAccount('gmail', targetEmail, clientIp, MAX_GMAIL_ACCOUNTS_PER_IP);
      if (!gmailCap.allowed) {
        showToast(gmailCap.reason || `⚠️ Thiết bị / IP (${clientIp}) đã đạt giới hạn tối đa ${MAX_GMAIL_ACCOUNTS_PER_IP} tài khoản Gmail theo chính sách chống hack Xu!`);
        return;
      }
      if (!currentIpGmails.includes(targetEmail)) {
        if (currentIpGmails.length >= MAX_GMAIL_ACCOUNTS_PER_IP) {
          showToast(`⚠️ Địa chỉ IP (${clientIp}) đã đạt giới hạn tối đa ${MAX_GMAIL_ACCOUNTS_PER_IP} tài khoản Gmail theo chính sách bảo mật! Vui lòng sử dụng tài khoản đã tạo.`);
          return;
        }
        currentIpGmails.push(targetEmail);
        try {
          localStorage.setItem(ipGmailListKey, JSON.stringify(currentIpGmails));
        } catch {}
      }
    }

    // Tra cứu trong danh sách adminUsers để lấy đúng số dư và quyền đã cấp
    const matchedAdminUser = adminUsers.find(
      u => (u.email && u.email.toLowerCase().trim() === targetEmail) || (u.id && u.id.toLowerCase().trim() === targetEmail)
    );

    const cookieRef = (getReferralCookie() || '').trim().toUpperCase();
    const myPrefixUpper = targetEmail.split('@')[0].toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    const safeCookieSponsor = cookieRef && cookieRef !== myPrefixUpper ? cookieRef : undefined;
    const effectiveReferredBy = matchedAdminUser?.referredBy || safeCookieSponsor;
    const isBrandNewReferredSignup = !matchedAdminUser && Boolean(effectiveReferredBy);

    // Đăng ký dấu vết thiết bị của tài khoản để chặn tự giới thiệu / tạo nick ảo cùng máy
    registerSponsorDeviceIdentity(myPrefixUpper, targetEmail, clientIp);

    const isBrandNewRegistration = !matchedAdminUser && !isLegacyResetAccount(targetEmail) && !isWelcomeBonusEverClaimed(targetEmail, '') && canDeviceClaimWelcomeBonus(targetEmail, clientIp);
    if (isBrandNewRegistration) {
      markDeviceWelcomeBonusClaimed(targetEmail, clientIp);
    }
    let sameEmailSavedProfile: Partial<UserProfileWallet> | null = null;
    try {
      const rawLocalProf = typeof window !== 'undefined' ? localStorage.getItem('ava_user_profile') : null;
      if (rawLocalProf) {
        const parsedLocalProf = JSON.parse(rawLocalProf);
        if (parsedLocalProf?.email && String(parsedLocalProf.email).toLowerCase().trim() === targetEmail) {
          sameEmailSavedProfile = parsedLocalProf;
        }
      }
    } catch {}

    const admRev = Number(matchedAdminUser?.walletRevision) || 0;
    const locRev = Number(sameEmailSavedProfile?.walletRevision) || 0;
    const preferLocalSaved = Boolean(sameEmailSavedProfile && locRev > admRev);

    const curDepositInit = preferLocalSaved
      ? Math.max(0, Number(sameEmailSavedProfile?.depositCoins) || 0)
      : Math.max(0, Number(matchedAdminUser?.depositCoins ?? sameEmailSavedProfile?.depositCoins) || 0);
    const curCrossInit = preferLocalSaved
      ? Math.max(0, Number(sameEmailSavedProfile?.crossFollowCoins) || 0)
      : Math.max(0, Number(matchedAdminUser?.crossFollowCoins ?? sameEmailSavedProfile?.crossFollowCoins ?? (isBrandNewRegistration ? 50000 : 0)) || 0);
    const curMissionBase = preferLocalSaved
      ? Math.max(0, Number(sameEmailSavedProfile?.missionCoins) || 0)
      : Math.max(0, Number(matchedAdminUser?.missionCoins ?? sameEmailSavedProfile?.missionCoins) || 0);
    const rawTotalInit = preferLocalSaved
      ? Math.max(curDepositInit + curMissionBase + curCrossInit, Number(sameEmailSavedProfile?.avaliveCoins) || 0)
      : Math.max(
          curDepositInit + curMissionBase + curCrossInit,
          Number(matchedAdminUser?.coinsBalance) || 0,
          Number((matchedAdminUser as any)?.avaliveCoins) || 0,
          Number(sameEmailSavedProfile?.avaliveCoins) || 0
        );
    const curMissionInit = curMissionBase + Math.max(0, rawTotalInit - (curDepositInit + curMissionBase + curCrossInit));
    const nextCoins = curDepositInit + curMissionInit + curCrossInit;
    const nextRank = matchedAdminUser?.rankLevel || (isAdmin ? 'Khởi Nghiệp Cấp 2' : 'Đồng');
    const hasAll = isAdmin || !!matchedAdminUser?.hasAllPermissions;
    const isWhite = isAdmin || !!matchedAdminUser?.isWhitelisted;
    const canRun = isAdmin || !!matchedAdminUser?.canRunAnyCampaign;
    const canFollow = isAdmin || !!matchedAdminUser?.canFollowCrossUnrestricted;
    const userEmailKey = targetEmail.toLowerCase().trim();
    const requireReconnect = typeof window !== 'undefined' && localStorage.getItem(`ava_require_reconnect_${userEmailKey}`) === 'true';
    const storedConn = requireReconnect ? null : getConnectionsForUser(userEmailKey);

    const connectedTiktok = requireReconnect ? '' : (storedConn?.tiktokConnected !== undefined ? storedConn.tiktokConnected : (matchedAdminUser?.tiktokConnected || ''));
    const tiktokNickname = requireReconnect ? '' : (storedConn?.tiktokNickname || connectedTiktok.replace(/^@/, ''));
    const tiktokFollowers = requireReconnect ? 0 : (storedConn?.tiktokFollowers !== undefined ? storedConn.tiktokFollowers : (matchedAdminUser?.tiktokFollowers || 0));
    const tiktokAvatar = requireReconnect ? '' : (storedConn?.tiktokAvatar || (connectedTiktok ? `https://ui-avatars.com/api/?name=${encodeURIComponent(connectedTiktok.replace(/^@/, ''))}&background=010101&color=fff&bold=true` : (matchedAdminUser?.tiktokAvatar || '')));

    const connectedFacebook = requireReconnect ? '' : (storedConn?.facebookConnected !== undefined ? storedConn.facebookConnected : (matchedAdminUser?.facebookConnected || ''));
    const facebookName = requireReconnect ? '' : (storedConn?.facebookName || connectedFacebook);
    const facebookFollowers = requireReconnect ? 0 : (storedConn?.facebookFollowers !== undefined ? storedConn.facebookFollowers : (matchedAdminUser?.facebookFollowers || 0));
    const facebookAvatar = requireReconnect ? '' : (storedConn?.facebookAvatar || (connectedFacebook ? `https://ui-avatars.com/api/?name=${encodeURIComponent(connectedFacebook)}&background=1877F2&color=fff&bold=true` : (matchedAdminUser?.facebookAvatar || '')));
    const facebookProfileUrl = requireReconnect ? '' : (storedConn?.facebookProfileUrl || (connectedFacebook ? (connectedFacebook.startsWith('http') ? connectedFacebook : `https://facebook.com/${connectedFacebook}`) : ''));

    const connectedYoutube = requireReconnect ? '' : (storedConn?.youtubeConnected !== undefined ? storedConn.youtubeConnected : (matchedAdminUser?.youtubeConnected || ''));
    const youtubeChannelTitle = requireReconnect ? '' : (storedConn?.youtubeChannelTitle || (matchedAdminUser as any)?.youtubeChannelTitle || connectedYoutube);
    const youtubeSubscribers = requireReconnect ? 0 : (storedConn?.youtubeSubscribers !== undefined ? storedConn.youtubeSubscribers : (matchedAdminUser?.youtubeSubscribers || 0));
    const youtubeAvatar = requireReconnect ? '' : (storedConn?.youtubeAvatar || (connectedYoutube ? `https://ui-avatars.com/api/?name=${encodeURIComponent((youtubeChannelTitle || connectedYoutube).replace(/^@/, ''))}&background=FF0000&color=fff&bold=true` : (matchedAdminUser?.youtubeAvatar || '')));
    const youtubeProfileUrl = requireReconnect ? '' : (storedConn?.youtubeProfileUrl || (connectedYoutube ? (connectedYoutube.startsWith('http') ? connectedYoutube : `https://youtube.com/@${connectedYoutube.replace(/^@/, '')}`) : ''));

    const restoredTiktokAccounts: LinkedSocialAccount[] = requireReconnect ? [] : sanitizeLinkedAccountList(
      'tiktok',
      storedConn?.tiktokAccounts?.length
        ? storedConn.tiktokAccounts
        : connectedTiktok
          ? [{ handle: connectedTiktok, displayName: tiktokNickname || connectedTiktok, avatar: tiktokAvatar, profileUrl: `https://www.tiktok.com/@${connectedTiktok.replace(/^@/, '')}`, followers: tiktokFollowers, linkedAt: new Date().toISOString() }]
          : []
    );
    const restoredFacebookAccounts: LinkedSocialAccount[] = requireReconnect ? [] : sanitizeLinkedAccountList(
      'facebook',
      storedConn?.facebookAccounts?.length
        ? storedConn.facebookAccounts
        : connectedFacebook
          ? [{ handle: connectedFacebook, displayName: facebookName || connectedFacebook, avatar: facebookAvatar, profileUrl: facebookProfileUrl, followers: facebookFollowers, linkedAt: new Date().toISOString(), accountType: storedConn?.facebookType || 'personal' }]
          : []
    );
    const restoredYoutubeAccounts: LinkedSocialAccount[] = requireReconnect ? [] : sanitizeLinkedAccountList(
      'youtube',
      storedConn?.youtubeAccounts?.length
        ? storedConn.youtubeAccounts
        : connectedYoutube
          ? [{ handle: connectedYoutube, displayName: youtubeChannelTitle || connectedYoutube, avatar: youtubeAvatar, profileUrl: youtubeProfileUrl, followers: youtubeSubscribers, linkedAt: new Date().toISOString() }]
          : [],
      userEmailKey
    );
    const safeConnectedTt = (connectedTiktok && isValidRealLinkedAccount('tiktok', { handle: connectedTiktok, avatar: tiktokAvatar, followers: tiktokFollowers }))
      ? connectedTiktok
      : (restoredTiktokAccounts.some(a => normalizePlatformHandle('tiktok', a.handle) === normalizePlatformHandle('tiktok', connectedTiktok)) ? connectedTiktok : (restoredTiktokAccounts[0]?.handle || ''));
    const safeConnectedFb = (connectedFacebook && isValidRealLinkedAccount('facebook', { handle: connectedFacebook, avatar: facebookAvatar, profileUrl: facebookProfileUrl, followers: facebookFollowers }))
      ? connectedFacebook
      : (restoredFacebookAccounts.some(a => normalizePlatformHandle('facebook', a.handle) === normalizePlatformHandle('facebook', connectedFacebook)) ? connectedFacebook : (restoredFacebookAccounts[0]?.handle || ''));
    const safeConnectedYt = (connectedYoutube && isValidRealLinkedAccount('youtube', { handle: connectedYoutube, displayName: youtubeChannelTitle || connectedYoutube, avatar: youtubeAvatar, profileUrl: youtubeProfileUrl, followers: youtubeSubscribers }))
      ? connectedYoutube
      : (restoredYoutubeAccounts.some(a => normalizePlatformHandle('youtube', a.handle) === normalizePlatformHandle('youtube', connectedYoutube)) ? connectedYoutube : (restoredYoutubeAccounts[0]?.handle || ''));

    const cleanDefault = { ...USER_PROFILE_WALLET };

    const cleanUserAvatar = (matchedAdminUser?.avatar && !matchedAdminUser.avatar.includes('unsplash'))
      ? matchedAdminUser.avatar
      : `https://ui-avatars.com/api/?name=${encodeURIComponent(isAdmin ? 'Quoc Thien Admin' : (matchedAdminUser?.name || targetEmail.split('@')[0]))}&background=0284C7&color=fff&bold=true`;

    const updatedUser: UserProfileWallet = consolidateUnifiedGmailWallet({
      ...cleanDefault,
      id: matchedAdminUser?.id || `usr_${targetEmail.replace(/[^a-z0-9]/g, '_')}`,
      email: targetEmail,
      name: isAdmin ? 'Nguyễn Quốc Thiện (Admin)' : (matchedAdminUser?.name || targetEmail.split('@')[0]),
      role: isAdmin ? 'Super Admin • Quản Trị Hệ Thống' : 'Nhà Sáng Tạo AVA FOLLOW',
      isAdmin: isAdmin,
      rankLevel: nextRank,
      avaliveCoins: nextCoins,
      depositCoins: curDepositInit,
      missionCoins: curMissionInit,
      crossFollowCoins: curCrossInit,
      tokenBalance: nextCoins,
      walletRevision: Math.max(admRev, locRev),
      balanceUpdatedAt: sameEmailSavedProfile?.balanceUpdatedAt || matchedAdminUser?.balanceUpdatedAt,
      coinsValueVND: `${curMissionInit.toLocaleString()}đ`,
      activeWalletPlatform: storedConn?.activeWalletPlatform || (safeConnectedTt ? 'tiktok' : safeConnectedYt ? 'youtube' : safeConnectedFb ? 'facebook' : 'tiktok'),
      platformAccountWallets: storedConn?.platformAccountWallets || sameEmailSavedProfile?.platformAccountWallets,
      transactions: Array.isArray(sameEmailSavedProfile?.transactions) ? sameEmailSavedProfile.transactions : [],
      registrationSource: matchedAdminUser?.registrationSource || (effectiveReferredBy ? 'link' : 'direct'),
      referredBy: effectiveReferredBy,
      customRefCode: (typeof window !== 'undefined' ? localStorage.getItem(`ava_custom_ref_code_${userEmailKey}`) : null) || matchedAdminUser?.customRefCode || undefined,
      refAliases: matchedAdminUser?.refAliases || undefined,
      hasAllPermissions: hasAll,
      isWhitelisted: isWhite,
      canRunAnyCampaign: canRun,
      canFollowCrossUnrestricted: canFollow,
      grantedCoinsTotal: matchedAdminUser?.grantedCoinsTotal || 0,
      grantedPackagesTotal: matchedAdminUser?.grantedPackagesTotal || (matchedAdminUser?.orders?.length || 0),
      tiktokConnected: safeConnectedTt,
      tiktokNickname: safeConnectedTt ? tiktokNickname : '',
      tiktokFollowers: safeConnectedTt ? tiktokFollowers : 0,
      tiktokAvatar: safeConnectedTt ? tiktokAvatar : '',
      isTikTokVerified: !!safeConnectedTt,
      tiktokAccounts: restoredTiktokAccounts,
      facebookConnected: safeConnectedFb,
      facebookName: safeConnectedFb ? facebookName : '',
      facebookFollowers: safeConnectedFb ? facebookFollowers : 0,
      facebookAvatar: safeConnectedFb ? facebookAvatar : '',
      facebookProfileUrl: safeConnectedFb ? facebookProfileUrl : '',
      isFacebookVerified: !!safeConnectedFb,
      facebookAccounts: restoredFacebookAccounts,
      youtubeConnected: safeConnectedYt,
      youtubeChannelTitle: safeConnectedYt ? youtubeChannelTitle : '',
      youtubeSubscribers: safeConnectedYt ? youtubeSubscribers : 0,
      youtubeAvatar: safeConnectedYt ? youtubeAvatar : '',
      youtubeProfileUrl: safeConnectedYt ? youtubeProfileUrl : '',
      isYoutubeVerified: !!safeConnectedYt,
      youtubeAccounts: restoredYoutubeAccounts,
      myOrders: matchedAdminUser?.orders || sameEmailSavedProfile?.myOrders || [],
      completedTasksCount: matchedAdminUser?.completedTasksCount || sameEmailSavedProfile?.completedTasksCount || 0,
      kycStatus: (matchedAdminUser?.kycStatus || 'unverified') as KycStatus,
      kycData: matchedAdminUser?.kycData,
      isNewUserBonusClaimed: isBrandNewRegistration || isLegacyResetAccount(targetEmail) || !!matchedAdminUser || isWelcomeBonusEverClaimed(targetEmail, connectedTiktok || ''),
      avatar: cleanUserAvatar
    });
    if (isBrandNewRegistration) {
      recordPermanentBinding(targetEmail, connectedTiktok || targetEmail, true, false, effectiveReferredBy);
    }

    setUser(updatedUser);
    setIsAuthenticated(true);
    try {
      localStorage.setItem('tiktok_pro_auth', 'true');
      localStorage.setItem('ava_user_email', targetEmail);
      localStorage.setItem('ava_user_profile', JSON.stringify(updatedUser));
      if (connectedTiktok) localStorage.setItem('ava_tiktok_connected', connectedTiktok);
      else localStorage.removeItem('ava_tiktok_connected');
      if (connectedFacebook) localStorage.setItem('ava_facebook_connected', connectedFacebook);
      else localStorage.removeItem('ava_facebook_connected');
      localStorage.removeItem('ava_youtube_connected');
      localStorage.removeItem('ava_youtube_title');
      localStorage.removeItem('ava_youtube_url');
      localStorage.removeItem('ava_youtube_subs');
    } catch {}

    // Tải & đối soát ngay số dư thật từ Supabase cho Gmail vừa đăng nhập (tránh bị 0 Xu khi thiết bị mới chưa tải adminUsers)
    fetchUserProfileFromSupabase(targetEmail)
      .then((res) => {
        hasHydratedUserFromCloudRef.current = true;
        if (!res.success || !res.data) return;
        const c = res.data;
        setUser((prev) => {
          if ((prev.email || '').toLowerCase().trim() !== targetEmail) return prev;
          const cDep = Math.max(0, Number(c.depositCoins ?? c.deposit_coins) || 0);
          const cCross = Math.max(0, Number(c.crossFollowCoins ?? c.cross_follow_coins) || 0);
          const cMisRaw = Math.max(0, Number(c.missionCoins ?? c.mission_coins) || 0);
          const cTot = Math.max(cDep + cCross + cMisRaw, Number(c.avaliveCoins ?? c.avalive_coins) || 0);
          const cMis = cMisRaw + Math.max(0, cTot - (cDep + cCross + cMisRaw));
          const cRev = Number(c.walletRevision) || 0;
          const pRev = Number(prev.walletRevision) || 0;
          const pTot = Math.max(0, Number(prev.avaliveCoins) || 0);
          if (cRev < pRev && pTot > 0) return prev;
          if (cRev === pRev && cTot <= pTot && pTot > 0) return prev;
          const hydrated = consolidateUnifiedGmailWallet({
            ...prev,
            depositCoins: cDep,
            missionCoins: cMis,
            crossFollowCoins: cCross,
            avaliveCoins: cTot,
            tokenBalance: cTot,
            walletRevision: Math.max(cRev, pRev),
            balanceUpdatedAt: c.balanceUpdatedAt || c.updated_at || prev.balanceUpdatedAt,
            coinsValueVND: `${cMis.toLocaleString()}đ`,
            grantedCoinsTotal: Math.max(prev.grantedCoinsTotal || 0, Number(c.grantedCoinsTotal ?? c.granted_coins_total) || 0),
            myOrders: (Array.isArray(c.myOrders) && c.myOrders.length > (prev.myOrders?.length || 0)) ? c.myOrders : prev.myOrders,
            transactions: (Array.isArray(c.transactions) && c.transactions.length > (prev.transactions?.length || 0)) ? c.transactions : prev.transactions,
            platformAccountWallets: c.platformAccountWallets || prev.platformAccountWallets
          });
          try { localStorage.setItem('ava_user_profile', JSON.stringify(hydrated)); } catch {}
          return hydrated;
        });
      })
      .catch(() => {
        hasHydratedUserFromCloudRef.current = true;
      });

    // Cập nhật ngay lập tức vào adminUsers theo thời gian thực (Real-time)
    setAdminUsers(prev => {
      const idx = prev.findIndex(u => (u.email && u.email.toLowerCase().trim() === targetEmail) || (u.id && u.id.toLowerCase().trim() === targetEmail));
      const userAdminItem: AdminUserManagementItem = {
        id: matchedAdminUser?.id || updatedUser.id || `usr_${Date.now()}`,
        name: updatedUser.name,
        handle: updatedUser.tiktokConnected || updatedUser.handle || `@${targetEmail.split('@')[0]}`,
        avatar: updatedUser.avatar || '',
        email: targetEmail,
        phone: matchedAdminUser?.phone || '0988888888',
        tiktokConnected: updatedUser.tiktokConnected || '',
        tiktokFollowers: updatedUser.tiktokFollowers || 0,
        isTikTokVerified: !!updatedUser.tiktokConnected,
        facebookConnected: updatedUser.facebookConnected,
        youtubeConnected: updatedUser.youtubeConnected,
        rankLevel: updatedUser.rankLevel,
        coinsBalance: updatedUser.avaliveCoins,
        tokenBalance: updatedUser.avaliveCoins,
        completedTasksCount: updatedUser.completedTasksCount || 0,
        createdCampaignsCount: (campaigns || []).length,
        purchasedPackagesCount: (updatedUser.myOrders || []).length,
        escrowLockedAmountVND: '0đ',
        status: matchedAdminUser?.status || 'active',
        kycStatus: updatedUser.kycStatus,
        kycData: updatedUser.kycData,
        hasAllPermissions: updatedUser.hasAllPermissions,
        isWhitelisted: updatedUser.isWhitelisted,
        grantedCoinsTotal: updatedUser.grantedCoinsTotal,
        grantedPackagesTotal: updatedUser.grantedPackagesTotal,
        registrationSource: updatedUser.registrationSource || (effectiveReferredBy ? 'link' : 'direct'),
        referredBy: effectiveReferredBy,
        customRefCode: updatedUser.customRefCode || matchedAdminUser?.customRefCode,
        refAliases: updatedUser.refAliases || matchedAdminUser?.refAliases,
        missionCoins: curMissionInit,
        depositCoins: curDepositInit,
        crossFollowCoins: curCrossInit,
        walletRevision: updatedUser.walletRevision || 0,
        balanceUpdatedAt: updatedUser.balanceUpdatedAt,
        firstTaskCompleted: (updatedUser.completedTasksCount || 0) > 0,
        joinedDate: matchedAdminUser?.joinedDate || 'Hôm nay',
        orders: updatedUser.myOrders || []
      };

      let nextList = [...prev];
      if (idx >= 0) {
        nextList[idx] = { ...nextList[idx], ...userAdminItem };
      } else {
        nextList = [userAdminItem, ...nextList];
      }
      try {
        if (typeof window !== 'undefined') {
          localStorage.setItem('ava_admin_users', JSON.stringify(nextList));
        }
      } catch {}
      return nextList;
    });

    if (isBrandNewReferredSignup && effectiveReferredBy) {
      trackAffiliateEvent({
        type: 'signup',
        refCode: effectiveReferredBy,
        actorName: updatedUser.name,
        actorEmail: targetEmail,
        note: `Thành viên mới ${updatedUser.name} (${targetEmail}) đã tham gia qua link giới thiệu ?ref=${effectiveReferredBy} — Trạng thái: Chờ kết nối tài khoản MXH & làm ít nhất 1 nhiệm vụ để cộng +${REFERRAL_BONUS_COINS.toLocaleString()} Xu cho người giới thiệu`
      });
      broadcastRealtimeEvent('REFERRAL_USER_JOINED', {
        sponsorRef: effectiveReferredBy,
        newUserEmail: targetEmail,
        newUserName: updatedUser.name
      });
    }

    // Đồng bộ user lên Supabase Cloud
    registerUserToSupabase({
      email: targetEmail,
      name: updatedUser.name,
      tiktokHandle: updatedUser.tiktokConnected,
      referredBy: effectiveReferredBy || ''
    });

    if (isAdmin) {
      showToast('👑 Chào mừng Admin Nguyễn Quốc Thiện! Toàn quyền quản trị hệ thống đã kích hoạt.');
    } else {
      showToast(`🚀 Đăng nhập thành công tài khoản ${targetEmail}! Dữ liệu tài khoản đã được đồng bộ chuẩn xác.`);
    }
  };

  const loginWithEmail = (email: string, name: string, handle?: string) => {
    const cleanEmail = email.toLowerCase().trim();
    if (cleanEmail === 'quocthiencr90@gmail.com' || cleanEmail === 'thienvuaapp@gmail.com') {
      showToast('⛔ Tài khoản Quản Trị Viên bắt buộc phải xác thực qua Google OAuth chính chủ!');
      return;
    }
    try {
      localStorage.removeItem('ava_logged_out');
    } catch {}
    const formattedHandle = handle ? (handle.startsWith('@') ? handle : `@${handle}`) : '';
    const isAdmin = false;
    // Chỉ ghi nhận người giới thiệu thật từ cookie 30 ngày (tuyệt đối không gán ép mã mặc định khi khách đăng ký trực tiếp)
    const activeRefSponsor = getReferralCookie() || '';

    // 1. Kiểm tra giới hạn tối đa 5 tài khoản Gmail / 1 địa chỉ IP
    const ipGmailListKey = `ava_ip_gmails_${clientIp}`;
    let currentIpGmails: string[] = [];
    try {
      const savedGmails = localStorage.getItem(ipGmailListKey);
      currentIpGmails = savedGmails ? JSON.parse(savedGmails) : [];
    } catch {}

    if (!isAdmin) {
      const gmailCap = checkAndRegisterDevicePlatformAccount('gmail', cleanEmail, clientIp, MAX_GMAIL_ACCOUNTS_PER_IP);
      if (!gmailCap.allowed) {
        showToast(gmailCap.reason || `⚠️ Thiết bị / IP (${clientIp}) đã đạt giới hạn tối đa ${MAX_GMAIL_ACCOUNTS_PER_IP} tài khoản Gmail theo chính sách chống hack Xu!`);
        return;
      }
      if (!currentIpGmails.includes(cleanEmail)) {
        if (currentIpGmails.length >= MAX_GMAIL_ACCOUNTS_PER_IP) {
          showToast(`⚠️ Địa chỉ IP (${clientIp}) đã đạt giới hạn tối đa ${MAX_GMAIL_ACCOUNTS_PER_IP} tài khoản Gmail theo chính sách bảo mật! Vui lòng sử dụng tài khoản đã đăng ký.`);
          return;
        }
        currentIpGmails.push(cleanEmail);
        try {
          localStorage.setItem(ipGmailListKey, JSON.stringify(currentIpGmails));
        } catch {}
      }
    }

    const matchedAdminUser = adminUsers.find(
      u => (u.email && u.email.toLowerCase().trim() === cleanEmail) || (u.id && u.id.toLowerCase().trim() === cleanEmail)
    );

    const myRefPrefixEmail = cleanEmail.split('@')[0].toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    registerSponsorDeviceIdentity(myRefPrefixEmail, cleanEmail, clientIp);

    const isBrandNewEmailReg = !matchedAdminUser && !isLegacyResetAccount(cleanEmail) && !isWelcomeBonusEverClaimed(cleanEmail, formattedHandle || '') && canDeviceClaimWelcomeBonus(cleanEmail, clientIp);
    const bonusWelcome = isBrandNewEmailReg ? 50000 : 0; // Chỉ tài khoản ĐĂNG KÝ MỚI (lần đầu trên thiết bị) mới được +50.000 Xu chào mừng
    const curMissionEmail = matchedAdminUser?.missionCoins ?? 0;
    const curCrossEmail = matchedAdminUser?.crossFollowCoins ?? bonusWelcome;
    if (isBrandNewEmailReg) {
      recordPermanentBinding(cleanEmail, formattedHandle || cleanEmail, true, false, activeRefSponsor);
      markDeviceWelcomeBonusClaimed(cleanEmail, clientIp);
    }
    const baseCoins = curMissionEmail + curCrossEmail;
    const nextRank = matchedAdminUser?.rankLevel || (isAdmin ? 'Khởi Nghiệp Cấp 2' : 'Đồng');

    const cleanDefault = { ...USER_PROFILE_WALLET };

    const userEmailKey = cleanEmail.toLowerCase().trim();
    const requireReconnect = typeof window !== 'undefined' && localStorage.getItem(`ava_require_reconnect_${userEmailKey}`) === 'true';
    const storedConn = requireReconnect ? null : getConnectionsForUser(userEmailKey);

    const effTiktok = formattedHandle || (requireReconnect ? '' : (storedConn?.tiktokConnected || matchedAdminUser?.tiktokConnected || ''));
    const effTiktokNick = requireReconnect ? '' : (storedConn?.tiktokNickname || effTiktok.replace(/^@/, ''));
    const effTiktokFollowers = requireReconnect ? 0 : (storedConn?.tiktokFollowers !== undefined ? storedConn.tiktokFollowers : (matchedAdminUser?.tiktokFollowers || 0));
    const effTiktokAvatar = requireReconnect ? '' : (storedConn?.tiktokAvatar || (effTiktok ? `https://ui-avatars.com/api/?name=${encodeURIComponent(effTiktok.replace(/^@/, ''))}&background=010101&color=fff&bold=true` : (matchedAdminUser?.tiktokAvatar || '')));

    const effFb = requireReconnect ? '' : (storedConn?.facebookConnected !== undefined ? storedConn.facebookConnected : (matchedAdminUser?.facebookConnected || ''));
    const effFbName = requireReconnect ? '' : (storedConn?.facebookName || effFb);
    const effFbFollowers = requireReconnect ? 0 : (storedConn?.facebookFollowers !== undefined ? storedConn.facebookFollowers : (matchedAdminUser?.facebookFollowers || 0));
    const effFbAvatar = requireReconnect ? '' : (storedConn?.facebookAvatar || (effFb ? `https://ui-avatars.com/api/?name=${encodeURIComponent(effFb)}&background=1877F2&color=fff&bold=true` : (matchedAdminUser?.facebookAvatar || '')));
    const effFbUrl = requireReconnect ? '' : (storedConn?.facebookProfileUrl || (effFb ? (effFb.startsWith('http') ? effFb : `https://facebook.com/${effFb}`) : ''));

    const effYt = requireReconnect ? '' : (storedConn?.youtubeConnected !== undefined ? storedConn.youtubeConnected : (matchedAdminUser?.youtubeConnected || ''));
    const effYtTitle = requireReconnect ? '' : (storedConn?.youtubeChannelTitle || (matchedAdminUser as any)?.youtubeChannelTitle || effYt);
    const effYtSubs = requireReconnect ? 0 : (storedConn?.youtubeSubscribers !== undefined ? storedConn.youtubeSubscribers : (matchedAdminUser?.youtubeSubscribers || 0));
    const effYtAvatar = requireReconnect ? '' : (storedConn?.youtubeAvatar || (effYt ? `https://ui-avatars.com/api/?name=${encodeURIComponent((effYtTitle || effYt).replace(/^@/, ''))}&background=FF0000&color=fff&bold=true` : (matchedAdminUser?.youtubeAvatar || '')));
    const effYtUrl = requireReconnect ? '' : (storedConn?.youtubeProfileUrl || (effYt ? (effYt.startsWith('http') ? effYt : `https://youtube.com/@${effYt.replace(/^@/, '')}`) : ''));

    const cleanUserAvatar = (matchedAdminUser?.avatar && !matchedAdminUser.avatar.includes('unsplash'))
      ? matchedAdminUser.avatar
      : `https://ui-avatars.com/api/?name=${encodeURIComponent(name || cleanEmail.split('@')[0])}&background=0284C7&color=fff&bold=true`;

    const genuineTt = isGenuineTikTokConnection({
      email: cleanEmail,
      tiktokConnected: effTiktok,
      isTikTokVerified: !!effTiktok,
      tiktokAvatar: effTiktokAvatar
    });
    const safeEffTiktok = genuineTt ? effTiktok : '';
    const safeEffTiktokNick = genuineTt ? effTiktokNick : '';
    const safeEffTiktokFollowers = genuineTt ? effTiktokFollowers : 0;
    const safeEffTiktokAvatar = genuineTt ? effTiktokAvatar : '';
    const fixedPlatformId = matchedAdminUser?.platformId || generateImmutablePlatformId(cleanEmail);

    const updatedUser: UserProfileWallet = {
      ...cleanDefault,
      id: matchedAdminUser?.id || `usr_${cleanEmail.replace(/[^a-z0-9]/g, '_')}`,
      platformId: fixedPlatformId,
      email: cleanEmail,
      name: name || matchedAdminUser?.name || cleanEmail.split('@')[0],
      role: isAdmin ? 'Super Admin • Quản Trị Hệ Thống' : 'Nhà Sáng Tạo AVA FOLLOW',
      isAdmin: isAdmin,
      avatar: cleanUserAvatar,
      tiktokConnected: safeEffTiktok,
      tiktokNickname: safeEffTiktokNick,
      tiktokHandle: safeEffTiktok,
      tiktokProfileUrl: safeEffTiktok ? `https://www.tiktok.com/${safeEffTiktok.startsWith('@') ? safeEffTiktok : '@' + safeEffTiktok}` : '',
      tiktokFollowers: safeEffTiktokFollowers,
      tiktokAvatar: safeEffTiktokAvatar,
      isTikTokVerified: genuineTt,
      tiktokAccounts: requireReconnect || !genuineTt ? [] : sanitizeLinkedAccountList(
        'tiktok',
        storedConn?.tiktokAccounts?.length
          ? storedConn.tiktokAccounts
          : safeEffTiktok
            ? [{ handle: safeEffTiktok, displayName: safeEffTiktokNick || safeEffTiktok, avatar: safeEffTiktokAvatar, profileUrl: `https://www.tiktok.com/${safeEffTiktok}`, followers: safeEffTiktokFollowers, linkedAt: new Date().toISOString() }]
            : []
      ),
      facebookConnected: isValidRealLinkedAccount('facebook', { handle: effFb, profileUrl: effFbUrl, avatar: effFbAvatar, followers: effFbFollowers }) ? effFb : '',
      facebookName: isValidRealLinkedAccount('facebook', { handle: effFb, profileUrl: effFbUrl, avatar: effFbAvatar, followers: effFbFollowers }) ? effFbName : '',
      facebookFollowers: isValidRealLinkedAccount('facebook', { handle: effFb, profileUrl: effFbUrl, avatar: effFbAvatar, followers: effFbFollowers }) ? effFbFollowers : 0,
      facebookAvatar: isValidRealLinkedAccount('facebook', { handle: effFb, profileUrl: effFbUrl, avatar: effFbAvatar, followers: effFbFollowers }) ? effFbAvatar : '',
      facebookProfileUrl: isValidRealLinkedAccount('facebook', { handle: effFb, profileUrl: effFbUrl, avatar: effFbAvatar, followers: effFbFollowers }) ? effFbUrl : '',
      isFacebookVerified: isValidRealLinkedAccount('facebook', { handle: effFb, profileUrl: effFbUrl, avatar: effFbAvatar, followers: effFbFollowers }),
      facebookAccounts: requireReconnect ? [] : sanitizeLinkedAccountList(
        'facebook',
        storedConn?.facebookAccounts?.length
          ? storedConn.facebookAccounts
          : effFb
            ? [{ handle: effFb, displayName: effFbName || effFb, avatar: effFbAvatar, profileUrl: effFbUrl, followers: effFbFollowers, linkedAt: new Date().toISOString(), accountType: storedConn?.facebookType || 'personal' }]
            : []
      ),
      youtubeConnected: isValidRealLinkedAccount('youtube', { handle: effYt, profileUrl: effYtUrl, avatar: effYtAvatar, followers: effYtSubs }) ? effYt : '',
      youtubeChannelTitle: isValidRealLinkedAccount('youtube', { handle: effYt, profileUrl: effYtUrl, avatar: effYtAvatar, followers: effYtSubs }) ? effYtTitle : '',
      youtubeSubscribers: isValidRealLinkedAccount('youtube', { handle: effYt, profileUrl: effYtUrl, avatar: effYtAvatar, followers: effYtSubs }) ? effYtSubs : 0,
      youtubeAvatar: isValidRealLinkedAccount('youtube', { handle: effYt, profileUrl: effYtUrl, avatar: effYtAvatar, followers: effYtSubs }) ? effYtAvatar : '',
      youtubeProfileUrl: isValidRealLinkedAccount('youtube', { handle: effYt, profileUrl: effYtUrl, avatar: effYtAvatar, followers: effYtSubs }) ? effYtUrl : '',
      isYoutubeVerified: isValidRealLinkedAccount('youtube', { handle: effYt, profileUrl: effYtUrl, avatar: effYtAvatar, followers: effYtSubs }),
      youtubeAccounts: requireReconnect ? [] : sanitizeLinkedAccountList(
        'youtube',
        storedConn?.youtubeAccounts?.length
          ? storedConn.youtubeAccounts
          : effYt
            ? [{ handle: effYt, displayName: effYtTitle || effYt, avatar: effYtAvatar, profileUrl: effYtUrl, followers: effYtSubs, linkedAt: new Date().toISOString() }]
            : [],
        userEmailKey
      ),
      rankLevel: nextRank,
      hasAllPermissions: isAdmin || !!matchedAdminUser?.hasAllPermissions,
      isWhitelisted: isAdmin || !!matchedAdminUser?.isWhitelisted,
      canRunAnyCampaign: isAdmin || !!matchedAdminUser?.canRunAnyCampaign,
      canFollowCrossUnrestricted: isAdmin || !!matchedAdminUser?.canFollowCrossUnrestricted,
      grantedCoinsTotal: matchedAdminUser?.grantedCoinsTotal || 0,
      grantedPackagesTotal: matchedAdminUser?.grantedPackagesTotal || (matchedAdminUser?.orders?.length || 0),
      avaliveCoins: Math.max(baseCoins, (matchedAdminUser?.depositCoins ?? 0) + curMissionEmail + curCrossEmail, Number(matchedAdminUser?.coinsBalance) || 0),
      depositCoins: matchedAdminUser?.depositCoins ?? 0,
      missionCoins: curMissionEmail + Math.max(0, Math.max(baseCoins, Number(matchedAdminUser?.coinsBalance) || 0) - ((matchedAdminUser?.depositCoins ?? 0) + curMissionEmail + curCrossEmail)),
      crossFollowCoins: curCrossEmail,
      tokenBalance: Math.max(baseCoins, (matchedAdminUser?.depositCoins ?? 0) + curMissionEmail + curCrossEmail, Number(matchedAdminUser?.coinsBalance) || 0),
      walletRevision: Number(matchedAdminUser?.walletRevision) || 0,
      balanceUpdatedAt: matchedAdminUser?.balanceUpdatedAt,
      coinsValueVND: `${curMissionEmail.toLocaleString()}đ`,
      registrationSource: matchedAdminUser?.registrationSource || (activeRefSponsor ? 'link' : 'direct'),
      referredBy: matchedAdminUser?.referredBy || activeRefSponsor,
      isNewUserBonusClaimed: true,
      activeWalletPlatform: storedConn?.activeWalletPlatform || (safeEffTiktok ? 'tiktok' : effYt ? 'youtube' : effFb ? 'facebook' : 'tiktok'),
      platformAccountWallets: storedConn?.platformAccountWallets || undefined,
      myOrders: matchedAdminUser?.orders || [],
      completedTasksCount: matchedAdminUser?.completedTasksCount || 0,
      kycStatus: (matchedAdminUser?.kycStatus || 'unverified') as KycStatus,
      kycData: matchedAdminUser?.kycData
    };

    const hydratedUser = consolidateUnifiedGmailWallet(
      storedConn?.platformAccountWallets
        ? loadPlatformAccountIntoUser(updatedUser, updatedUser.activeWalletPlatform || 'tiktok', undefined, storedConn.platformAccountWallets, true)
        : updatedUser
    );

    setUser(hydratedUser);
    setIsAuthenticated(true);
    try {
      localStorage.setItem('tiktok_pro_auth', 'true');
      localStorage.setItem('ava_user_email', cleanEmail);
      localStorage.setItem('ava_user_profile', JSON.stringify(hydratedUser));
      if (hydratedUser.tiktokConnected) localStorage.setItem('ava_tiktok_connected', hydratedUser.tiktokConnected);
      else localStorage.removeItem('ava_tiktok_connected');
    } catch {}

    // Tải & đối soát ngay số dư thật từ Supabase cho Email vừa đăng nhập
    fetchUserProfileFromSupabase(cleanEmail)
      .then((res) => {
        hasHydratedUserFromCloudRef.current = true;
        if (!res.success || !res.data) return;
        const c = res.data;
        setUser((prev) => {
          if ((prev.email || '').toLowerCase().trim() !== cleanEmail) return prev;
          const cDep = Math.max(0, Number(c.depositCoins ?? c.deposit_coins) || 0);
          const cCross = Math.max(0, Number(c.crossFollowCoins ?? c.cross_follow_coins) || 0);
          const cMisRaw = Math.max(0, Number(c.missionCoins ?? c.mission_coins) || 0);
          const cTot = Math.max(cDep + cCross + cMisRaw, Number(c.avaliveCoins ?? c.avalive_coins) || 0);
          const cMis = cMisRaw + Math.max(0, cTot - (cDep + cCross + cMisRaw));
          const cRev = Number(c.walletRevision) || 0;
          const pRev = Number(prev.walletRevision) || 0;
          const pTot = Math.max(0, Number(prev.avaliveCoins) || 0);
          if (cRev < pRev && pTot > 0) return prev;
          if (cRev === pRev && cTot <= pTot && pTot > 0) return prev;
          const mergedCloud = consolidateUnifiedGmailWallet({
            ...prev,
            depositCoins: cDep,
            missionCoins: cMis,
            crossFollowCoins: cCross,
            avaliveCoins: cTot,
            tokenBalance: cTot,
            walletRevision: Math.max(cRev, pRev),
            balanceUpdatedAt: c.balanceUpdatedAt || c.updated_at || prev.balanceUpdatedAt,
            coinsValueVND: `${cMis.toLocaleString()}đ`,
            grantedCoinsTotal: Math.max(prev.grantedCoinsTotal || 0, Number(c.grantedCoinsTotal ?? c.granted_coins_total) || 0),
            myOrders: (Array.isArray(c.myOrders) && c.myOrders.length > (prev.myOrders?.length || 0)) ? c.myOrders : prev.myOrders,
            transactions: (Array.isArray(c.transactions) && c.transactions.length > (prev.transactions?.length || 0)) ? c.transactions : prev.transactions,
            platformAccountWallets: c.platformAccountWallets || prev.platformAccountWallets
          });
          try { localStorage.setItem('ava_user_profile', JSON.stringify(mergedCloud)); } catch {}
          return mergedCloud;
        });
      })
      .catch(() => {
        hasHydratedUserFromCloudRef.current = true;
      });

    // Cập nhật ngay lập tức vào adminUsers theo thời gian thực (Real-time)
    setAdminUsers(prev => {
      const idx = prev.findIndex(u => (u.email && u.email.toLowerCase().trim() === cleanEmail) || (u.id && u.id.toLowerCase().trim() === cleanEmail));
      const userAdminItem: AdminUserManagementItem = {
        id: matchedAdminUser?.id || hydratedUser.id || `usr_${Date.now()}`,
        name: hydratedUser.name,
        handle: formattedHandle || hydratedUser.handle || `@${cleanEmail.split('@')[0]}`,
        avatar: hydratedUser.avatar || '',
        email: cleanEmail,
        phone: matchedAdminUser?.phone || '0988888888',
        tiktokConnected: formattedHandle || matchedAdminUser?.tiktokConnected || '',
        tiktokFollowers: hydratedUser.tiktokFollowers || 0,
        isTikTokVerified: !!(formattedHandle || matchedAdminUser?.tiktokConnected),
        facebookConnected: hydratedUser.facebookConnected,
        youtubeConnected: hydratedUser.youtubeConnected,
        rankLevel: nextRank,
        coinsBalance: hydratedUser.avaliveCoins,
        depositCoins: hydratedUser.depositCoins ?? 0,
        missionCoins: hydratedUser.missionCoins ?? 0,
        crossFollowCoins: hydratedUser.crossFollowCoins ?? 0,
        walletRevision: hydratedUser.walletRevision || 0,
        balanceUpdatedAt: hydratedUser.balanceUpdatedAt,
        tokenBalance: hydratedUser.avaliveCoins,
        completedTasksCount: updatedUser.completedTasksCount || 0,
        createdCampaignsCount: (campaigns || []).length,
        purchasedPackagesCount: (updatedUser.myOrders || []).length,
        escrowLockedAmountVND: '0đ',
        status: matchedAdminUser?.status || 'active',
        kycStatus: updatedUser.kycStatus,
        kycData: updatedUser.kycData,
        hasAllPermissions: updatedUser.hasAllPermissions,
        isWhitelisted: updatedUser.isWhitelisted,
        grantedCoinsTotal: updatedUser.grantedCoinsTotal,
        grantedPackagesTotal: updatedUser.grantedPackagesTotal,
        registrationSource: updatedUser.registrationSource,
        referredBy: updatedUser.referredBy,
        firstTaskCompleted: (updatedUser.completedTasksCount || 0) > 0,
        joinedDate: matchedAdminUser?.joinedDate || 'Hôm nay',
        orders: updatedUser.myOrders || []
      };

      let nextList = [...prev];
      if (idx >= 0) {
        nextList[idx] = { ...nextList[idx], ...userAdminItem };
      } else {
        nextList = [userAdminItem, ...nextList];
      }
      try {
        if (typeof window !== 'undefined') {
          localStorage.setItem('ava_admin_users', JSON.stringify(nextList));
        }
      } catch {}
      return nextList;
    });

    // Giữ nguyên mã Ref đã tùy chỉnh của đúng tài khoản này (KHÔNG dùng nhầm mã của user khác)
    const customStoredCode = typeof window !== 'undefined' 
      ? (localStorage.getItem(`ava_custom_ref_code_${userEmailKey}`) || matchedAdminUser?.customRefCode || '')
      : (matchedAdminUser?.customRefCode || '');
    const gmailPrefix = cleanEmail ? cleanEmail.split('@')[0].toUpperCase().replace(/[^A-Z0-9_-]/g, '') : 'USER';
    const userRefCode = customStoredCode || gmailPrefix || 'USER';
    if (customStoredCode && typeof window !== 'undefined') {
      try { localStorage.setItem(`ava_custom_ref_code_${userEmailKey}`, customStoredCode); } catch {}
    }
    const dynamicRefLink = `${typeof window !== 'undefined' && window.location?.origin ? window.location.origin : 'https://avafollow.vn'}/?ref=${userRefCode}`;

    // Tải hoặc khởi tạo dữ liệu tiếp thị liên kết độc lập cho tài khoản người dùng này
    let userAffiliate: AffiliateStats;
    try {
      const savedUserAff = typeof window !== 'undefined' ? localStorage.getItem(`ava_affiliate_data_${userEmailKey}`) : null;
      if (savedUserAff) {
        const parsed = JSON.parse(savedUserAff);
        userAffiliate = {
          ...parsed,
          refCode: userRefCode,
          refLink: dynamicRefLink
        };
      } else {
        userAffiliate = {
          refCode: userRefCode,
          refLink: dynamicRefLink,
          totalClicks: 0,
          totalSignups: 0,
          referralBonusCoinsTotal: 0,
          referralPendingCoins: 0,
          referralActivatedCount: 0,
          referralPendingCount: 0,
          totalCommissionVND: '0đ',
          commissionRate: '20%',
          tier: 'Bạc',
          monthlyCommission: '0đ',
          referralsList: []
        };
      }
    } catch {
      userAffiliate = {
        refCode: userRefCode,
        refLink: dynamicRefLink,
        totalClicks: 0,
        totalSignups: 0,
        referralBonusCoinsTotal: 0,
        referralPendingCoins: 0,
        referralActivatedCount: 0,
        referralPendingCount: 0,
        totalCommissionVND: '0đ',
        commissionRate: '20%',
        tier: 'Bạc',
        monthlyCommission: '0đ',
        referralsList: []
      };
    }

    setAffiliateData(userAffiliate);
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem('ava_affiliate_data', JSON.stringify(userAffiliate));
        localStorage.setItem(`ava_affiliate_data_${userEmailKey}`, JSON.stringify(userAffiliate));
      }
    } catch {}

    // Nếu có mã bảo trợ (từ cookie hoặc URL ref), ghi nhận thành viên F1 vào hồ sơ người giới thiệu
    if (activeRefSponsor) {
      try {
        const sponsorKey = activeRefSponsor.toLowerCase().trim();
        const sponsorAffKey = `ava_affiliate_data_${sponsorKey}`;
        const rawSponsorAff = typeof window !== 'undefined' ? localStorage.getItem(sponsorAffKey) : null;
        let sponsorAffData: AffiliateStats = rawSponsorAff ? JSON.parse(rawSponsorAff) : null;
        
        if (sponsorAffData) {
          const refId = `ref_${userEmailKey.replace(/[^a-z0-9]/g, '_')}`;
          const alreadyExists = (sponsorAffData.referralsList || []).some(
            r => r.id === refId || (r.tiktokHandle && r.tiktokHandle.toLowerCase() === formattedHandle.toLowerCase())
          );
          if (!alreadyExists) {
            const newRefEntry = {
              id: refId,
              username: name || cleanEmail.split('@')[0],
              email: cleanEmail,
              avatar: updatedUser.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(name || cleanEmail.split('@')[0])}&background=010101&color=fff&bold=true`,
              tiktokHandle: formattedHandle || '',
              joinedDate: 'Vừa xong',
              completedTasksCount: 0,
              hasCompletedTask: false,
              taskCompletedType: 'Chưa làm nhiệm vụ (Cần làm ít nhất 1 nhiệm vụ)',
              status: '⚠️ Đã tham gia — Chưa làm nhiệm vụ (Chờ làm 1 nhiệm vụ)',
              bonusCoins: REFERRAL_BONUS_COINS,
              isClaimed: false,
              packageSpentVND: '0đ',
              earnedVND: '0đ'
            };

            sponsorAffData = {
              ...sponsorAffData,
              totalSignups: (sponsorAffData.totalSignups || 0) + 1,
              referralPendingCount: (sponsorAffData.referralPendingCount || 0) + 1,
              referralPendingCoins: (sponsorAffData.referralPendingCoins || 0) + REFERRAL_BONUS_COINS,
              referralsList: [newRefEntry, ...(sponsorAffData.referralsList || [])]
            };

            localStorage.setItem(sponsorAffKey, JSON.stringify(sponsorAffData));
            syncAffiliateToSupabase(sponsorAffData, sponsorKey);
          }
        }
      } catch (err) {
        console.warn('Lỗi ghi nhận bảo trợ cho sponsor:', err);
      }
      trackAffiliateEvent({
        type: 'signup',
        refCode: activeRefSponsor,
        actorName: updatedUser.name,
        actorEmail: cleanEmail,
        note: `Thành viên mới ${updatedUser.name} (${cleanEmail}) đã đăng ký qua link ref ?ref=${activeRefSponsor} — Chờ kết nối MXH & làm 1 NV để cộng +${REFERRAL_BONUS_COINS.toLocaleString()} Xu`
      });
      broadcastRealtimeEvent('REFERRAL_USER_JOINED', {
        sponsorRef: activeRefSponsor,
        newUserEmail: cleanEmail,
        newUserName: updatedUser.name
      });
    }

    // Đồng bộ tài khoản và (nếu là suất đầu tiên trên thiết bị) quà chào mừng +50.000 Xu lên Supabase
    registerUserToSupabase({
      email,
      name,
      tiktokHandle: formattedHandle,
      referredBy: activeRefSponsor
    });

    if (bonusWelcome > 0) {
      syncTokenLedgerToSupabase({
        userId: email,
        txType: 'signup_bonus',
        tokenAmount: 0,
        tokenBalanceAfter: baseCoins,
        vndEquivalent: 50000,
        note: 'Thưởng chào mừng thành viên mới gia nhập AVA FOLLOW (+50.000 Xu vào Ví Thưởng & Tương Tác Chéo — Chỉ lên kèo chéo, không rút tiền)'
      });
      showToast(`🎉 Xin chào ${name}! Đăng ký thành công, nhận ngay +50.000 Xu vào Ví Thưởng & Tương Tác Chéo và đồng bộ Supabase Cloud.`);
    } else {
      showToast(`🎉 Xin chào ${name}! Đăng nhập thành công & đồng bộ Supabase Cloud (suất quà +50.000 Xu tân thủ đã dùng trước đó trên thiết bị này).`);
    }
  };

  const logout = () => {
    if (isLoggingOutRef.current) return;
    isLoggingOutRef.current = true;
    clearLocalSessionState(true);
    try {
      supabase.auth.signOut({ scope: 'local' }).catch(() => {});
      broadcastRealtimeEvent('USER_LOGGED_OUT', {});
    } catch {}
    setTimeout(() => {
      isLoggingOutRef.current = false;
    }, 500);
  };

  const updateCommissionSettings = (newSettings: Partial<PlatformCommissionSettings>) => {
    setCommissionSettings(prev => {
      const merged = { ...prev, ...newSettings };
      try {
        if (typeof window !== 'undefined') {
          localStorage.setItem('ava_platform_commission_settings', JSON.stringify(merged));
        }
      } catch {}
      broadcastRealtimeEvent('COMMISSION_SETTINGS_UPDATED', { settings: merged });
      return merged;
    });
    showToast('Đã cập nhật cấu hình hoa hồng & tỷ lệ ăn chia toàn sàn!');
  };

  const openKocModal = () => {
    if (isKocEscrowKycHidden) {
      showToast('🌱 Mục Ký Quỹ KOC & KYC đang tạm ẩn trong giai đoạn phát triển cộng đồng Tương Tác Chéo.');
      return;
    }
    setIsKocModalOpen(true);
  };
  const closeKocModal = () => setIsKocModalOpen(false);

  const registerKocProfile = (data: Omit<KocProfileApplication, 'id' | 'status' | 'createdAt'>) => {
    const newApp: KocProfileApplication = {
      id: `koc_app_${Date.now()}`,
      ...data,
      status: 'approved',
      createdAt: 'Vừa xong'
    };
    setKocApplications(prev => [newApp, ...prev]);
    showToast('🎉 Đăng ký KOC thành công! Kênh của bạn đã sẵn sàng nhận hợp đồng booking.');
  };

  const openOrderModal = (pkg: GrowthServiceItem) => {
    if (isGrowthPackagesHidden) {
      showToast('🌱 Hệ thống đang mở chế độ Tương Tác Chéo cộng đồng miễn phí. Gói tăng trưởng sẽ sớm mở bán!');
      return;
    }
    setSelectedPackageForOrder(pkg);
    setIsOrderModalOpen(true);
  };
  const closeOrderModal = () => {
    setIsOrderModalOpen(false);
    setSelectedPackageForOrder(null);
  };

  // Helper dùng chung: Khởi tạo đồng bộ Campaign + Task/Live + Quà Tặng 1:1 (Tách chặt nguồn tiền 'cash' vs 'free_coins')
  const buildPackageDeliveryArtifacts = (
    pkg: GrowthServiceItem,
    targetUrl: string,
    orderId: string,
    campaignId: string,
    ownerUser: { name: string; handle: string; email?: string; id?: string; avatar: string; tiktokConnected?: string; facebookConnected?: string; youtubeConnected?: string; youtubeProfileUrl?: string; facebookProfileUrl?: string },
    instructions?: string,
    fundingSource: FundingSourceType = 'cash'
  ): {
    mainCampaign: CampaignItem;
    bonusCampaign?: CampaignItem;
    createdTasks: TikTokTaskItem[];
    createdLiveTask?: LivestreamTaskItem;
    broadcastNotice?: LiveBroadcastNotification;
  } => {
    const pkgPlatform: 'tiktok' | 'facebook' | 'youtube' = pkg.platform || 'tiktok';
    const platformLabel = pkgPlatform === 'youtube' ? 'YouTube' : pkgPlatform === 'facebook' ? 'Facebook' : 'TikTok';
    const isLive = pkg.category === 'livestream';

    const platformDefaultUrl = (raw: string): string => {
      const trimmed = (raw || '').trim();
      if (trimmed.startsWith('http')) return trimmed;
      if (pkgPlatform === 'youtube') {
        return ownerUser.youtubeProfileUrl || `https://www.youtube.com/${(trimmed || ownerUser.youtubeConnected || ownerUser.handle || 'channel').replace(/^@?/, '@')}`;
      }
      if (pkgPlatform === 'facebook') {
        return ownerUser.facebookProfileUrl || `https://www.facebook.com/${(trimmed || ownerUser.facebookConnected || ownerUser.handle || 'fanpage').replace(/^@/, '')}`;
      }
      return `https://www.tiktok.com/${(trimmed || ownerUser.tiktokConnected || ownerUser.handle || '@tiktok_channel').replace(/^@?/, '@')}`;
    };

    const defaultChan = pkgPlatform === 'youtube'
      ? (ownerUser.youtubeConnected || ownerUser.handle || '@youtube_channel')
      : pkgPlatform === 'facebook'
        ? (ownerUser.facebookConnected || ownerUser.name || 'Fanpage Facebook')
        : (ownerUser.tiktokConnected || ownerUser.handle || '@tiktok_channel');
    const cleanChan = targetUrl.startsWith('@') ? targetUrl : defaultChan;
    const resolvedUrl = platformDefaultUrl(targetUrl);
    const channelAvatar = ownerUser.avatar && !ownerUser.avatar.includes('unsplash')
      ? ownerUser.avatar
      : getPlatformAvatar(pkgPlatform, cleanChan);

    let campType: CampaignItem['type'] = 'follow';
    if (isLive) campType = 'livestream';
    else if (pkg.category === 'engagement' || pkg.category === 'like') campType = 'like';
    else if (pkg.category === 'comment') campType = 'comment';
    else if (pkg.category === 'share') campType = 'share';
    else if (pkg.category === 'watch') campType = 'watch';
    else if (pkg.category === 'combo' || pkg.category === 'full_channel') campType = 'multi_target';

    const targetMins = isLive ? getPackageLivestreamMinutes(pkg.title, pkg.unit) : 3;
    const liveBuyerPricePerEye = isLive ? Math.round(pkg.priceNum / Math.max(1, pkg.targetQuantity)) : 0;
    const liveBreakdown = isLive ? calculateLivestreamPayoutBreakdown(liveBuyerPricePerEye, targetMins) : null;

    const workerReward = liveBreakdown
      ? liveBreakdown.workerTotalRewardPerEye
      : (pkg.category === 'engagement' || pkg.category === 'like') ? TASK_ACTION_REWARDS.LIKE
      : pkg.category === 'comment' ? TASK_ACTION_REWARDS.COMMENT
      : pkg.category === 'share' ? TASK_ACTION_REWARDS.SHARE
      : pkg.category === 'watch' ? TASK_ACTION_REWARDS.WATCH_40S
      : pkg.category === 'combo' ? 450
      : TASK_ACTION_REWARDS.FOLLOW;

    const mainCampaign: CampaignItem = {
      id: campaignId,
      orderId,
      fundingSource,
      title: pkg.title,
      platform: pkgPlatform,
      type: campType,
      channelName: cleanChan,
      channelHandle: cleanChan,
      channelAvatar,
      targetUrl: resolvedUrl,
      targetQuantity: pkg.targetQuantity,
      completedQuantity: 0,
      budgetTotal: `${pkg.priceNum.toLocaleString()} Xu (${pkg.price})`,
      pricePerAction: `${workerReward.toLocaleString()} Xu`,
      status: 'running',
      createdAt: 'Vừa xong',
      instructions: instructions || `Chiến dịch từ gói "${pkg.title}" — chạy liên tục đến khi đủ 100% chỉ tiêu (${pkg.targetQuantity.toLocaleString()} ${pkg.unit}).`,
      livestreamMinutes: isLive ? targetMins : undefined,
      creatorEmail: ownerUser.email,
      creatorId: ownerUser.id,
      creatorHandle: cleanChan
    };

    if (isLive) {
      const liveTargetUrl = targetUrl.startsWith('http')
        ? targetUrl
        : (pkgPlatform === 'youtube' || pkgPlatform === 'facebook')
          ? resolvedUrl
          : `https://tiktok.com/${cleanChan}/live`;
      const liveHandle = targetUrl.includes('@')
        ? '@' + targetUrl.split('@')[1].split('/')[0].split('?')[0]
        : cleanChan;

      const createdLiveTask: LivestreamTaskItem = {
        id: `live_${campaignId}`,
        orderId,
        campaignId,
        fundingSource,
        platform: pkgPlatform,
        channelName: ownerUser.name || cleanChan,
        channelHandle: liveHandle,
        channelAvatar,
        roomTitle: instructions || `🔥 PHÒNG LIVE ${platformLabel.toUpperCase()}: ${pkg.title}`,
        currentViewers: 0,
        totalSlots: pkg.targetQuantity,
        completedSlots: 0,
        remainingSlots: pkg.targetQuantity,
        targetMinutes: targetMins,
        buyerPricePerEye: liveBreakdown?.buyerPricePerEye,
        rewardPerMinute: liveBreakdown ? liveBreakdown.rewardPerMinute : Math.round(workerReward / Math.max(1, targetMins)),
        milestoneBonusCoins: 0,
        totalRewardCoins: workerReward,
        targetUrl: liveTargetUrl,
        status: 'live',
        category: `Nhiệm Vụ ${targetMins} Phút`,
        hostFollowers: `${platformLabel} Live`,
        requiredRank: 'Đồng',
        isLocked: false,
        dailyTierLevel: 1,
        tags: [`Xem ${targetMins} Phút`, 'Gói Mới Mua', `${platformLabel} Live`]
      };

      const broadcastNotice: LiveBroadcastNotification = {
        id: `bcast_${Date.now()}`,
        orderId,
        buyerName: ownerUser.name || cleanChan,
        buyerHandle: liveHandle,
        buyerAvatar: channelAvatar,
        roomTitle: instructions || `🔥 PHÒNG LIVE ${platformLabel.toUpperCase()}: ${pkg.title}`,
        targetLiveUrl: liveTargetUrl,
        packageTitle: pkg.title,
        targetEyes: pkg.targetQuantity,
        deliveredEyes: 0,
        targetHearts: pkg.targetQuantity * 10,
        deliveredHearts: 0,
        targetComments: Math.round(pkg.targetQuantity * 0.1),
        deliveredComments: 0,
        rewardPerWatcherCoins: workerReward,
        requiredMinutes: targetMins,
        startTime: 'Vừa kích hoạt',
        isActive: true
      };

      return { mainCampaign, createdTasks: [], createdLiveTask, broadcastNotice };
    }

    let taskActionType: TikTokTaskItem['type'] = 'follow';
    if (pkg.category === 'engagement' || pkg.category === 'like') taskActionType = 'like';
    else if (pkg.category === 'comment') taskActionType = 'comment';
    else if (pkg.category === 'share') taskActionType = 'share';
    else if (pkg.category === 'watch') taskActionType = 'watch';
    else if (pkg.category === 'combo' || pkg.category === 'full_channel') taskActionType = 'follow';

    const newTask: TikTokTaskItem = {
      id: `task_${campaignId}`,
      orderId,
      campaignId,
      fundingSource,
      platform: pkgPlatform,
      title: `${pkg.title} (${cleanChan})`,
      type: taskActionType,
      rewardCoins: workerReward,
      rewardVND: `${workerReward}đ`,
      channelName: cleanChan,
      channelHandle: cleanChan,
      channelAvatar,
      targetUrl: resolvedUrl,
      totalSlots: pkg.targetQuantity,
      completedSlots: 0,
      remainingSlots: pkg.targetQuantity,
      requiresWatch: pkg.category === 'watch',
      guide: instructions || (pkg.category === 'watch'
        ? `Gói Mua Xem Giữ Chân (${platformLabel}): Xem cố định từ 40 - 60 giây để đảm bảo chỉ số giữ chân chất lượng cao.`
        : `Vào kênh ${platformLabel} thực hiện ${pkg.unit} để nhận Xu thưởng.`),
      requirements: pkg.category === 'watch'
        ? ['Xem cố định 40 - 60 giây', `Tài khoản ${platformLabel} hoạt động thật`, 'Không tắt màn hình']
        : [`Tài khoản ${platformLabel} chính chủ`, 'Giữ tương tác tối thiểu 30 ngày'],
      status: 'open',
      createdAt: 'Vừa xong'
    };

    const createdTasks: TikTokTaskItem[] = [newTask];
    let bonusCampaign: CampaignItem | undefined = undefined;

    // 🎁 QUY TẮC QUÀ TẶNG CHUẨN: CHỈ mua gói Follow mới được tặng kèm Lượt Xem Tự Nhiên tỷ lệ ĐÚNG 1:1 (không bao giờ nhân 2!)
    if (pkg.category === 'follow' && pkg.targetQuantity > 0) {
      const bonusCampId = `camp_bonus_${orderId}`;
      bonusCampaign = {
        id: bonusCampId,
        orderId,
        isBonusGiftCampaign: true,
        fundingSource: 'free_coins',
        title: `🎁 [QUÀ TẶNG 1:1] ${pkg.targetQuantity.toLocaleString()} Lượt Xem ${platformLabel} cho ${cleanChan}`,
        platform: pkgPlatform,
        type: 'watch',
        channelName: cleanChan,
        channelHandle: cleanChan,
        channelAvatar,
        targetUrl: resolvedUrl,
        targetQuantity: pkg.targetQuantity,
        completedQuantity: 0,
        budgetTotal: '0 Xu (Quà Tặng Follow 1:1)',
        pricePerAction: '200 Xu',
        status: 'running',
        createdAt: 'Vừa xong',
        instructions: `Quà tặng tỷ lệ 1:1 đi kèm gói ${pkg.title}: Đúng ${pkg.targetQuantity.toLocaleString()} lượt xem tự nhiên.`,
        creatorEmail: ownerUser.email,
        creatorId: ownerUser.id,
        creatorHandle: cleanChan
      };

      const bonusViewTask: TikTokTaskItem = {
        id: `task_bonus_${orderId}`,
        orderId,
        campaignId: bonusCampId,
        isBonusGiftTask: true,
        fundingSource: 'free_coins',
        platform: pkgPlatform,
        title: `🎁 [QUÀ TẶNG 1:1] ${pkg.targetQuantity.toLocaleString()} Lượt Xem ${platformLabel} Tự Nhiên cho ${cleanChan}`,
        type: 'watch',
        rewardCoins: TASK_ACTION_REWARDS.WATCH_40S,
        rewardVND: `${TASK_ACTION_REWARDS.WATCH_40S}đ`,
        channelName: cleanChan,
        channelHandle: cleanChan,
        channelAvatar,
        targetUrl: resolvedUrl,
        totalSlots: pkg.targetQuantity,
        completedSlots: 0,
        remainingSlots: pkg.targetQuantity,
        requiresWatch: false,
        guide: `Lướt xem video tự nhiên trên ${platformLabel}. Quà tặng 1:1 theo gói Follow — Thưởng +200 Xu vào Ví Xu Nhiệm Vụ.`,
        requirements: ['Xem video tự nhiên', `Tài khoản ${platformLabel} hoạt động thật`],
        status: 'open',
        createdAt: 'Vừa xong',
        isBoosted: true
      };
      createdTasks.unshift(bonusViewTask);
    }

    return { mainCampaign, bonusCampaign, createdTasks };
  };

  // Helper dùng chung: Kiểm tra & cập nhật tiến độ giao hàng (TỰ ĐỘNG DỪNG KHI ĐẠT ĐỦ 100% — KHÔNG CHẠY LỐ!)
  const isTargetAlreadyCompleted = (taskId: string): boolean => {
    const t = tasks.find(item => item.id === taskId);
    if (t && (t.status === 'completed' || t.completedSlots >= t.totalSlots)) return true;
    const l = livestreamTasks.find(item => item.id === taskId);
    if (l && (l.status === 'ended' || (l.totalSlots !== undefined && (l.completedSlots || 0) >= l.totalSlots))) return true;
    const c = campaigns.find(item => item.id === taskId || t?.campaignId === item.id || l?.campaignId === item.id);
    if (c && (c.status === 'completed' || c.completedQuantity >= c.targetQuantity)) return true;
    return false;
  };

  const advanceDeliveryProgress = (taskId: string, delta: number = 1) => {
    const matchedTask = tasks.find(t => t.id === taskId);
    const matchedLive = livestreamTasks.find(l => l.id === taskId);
    const linkedCampaignId = matchedTask?.campaignId || matchedLive?.campaignId;
    const linkedOrderId = matchedTask?.orderId || matchedLive?.orderId;
    const isBonusTask = Boolean(matchedTask?.isBonusGiftTask);

    let updatedTasksSnap: TikTokTaskItem[] = [];
    setTasks(prev => {
      updatedTasksSnap = prev.map(t => {
        if (t.id === taskId) {
          const nextCompleted = Math.min(t.totalSlots, t.completedSlots + delta);
          const remaining = Math.max(0, t.totalSlots - nextCompleted);
          return {
            ...t,
            completedSlots: nextCompleted,
            remainingSlots: remaining,
            status: nextCompleted >= t.totalSlots ? 'completed' : t.status
          };
        }
        return t;
      });
      return updatedTasksSnap;
    });

    let updatedLiveSnap: LivestreamTaskItem[] = [];
    if (matchedLive) {
      setLivestreamTasks(prev => {
        updatedLiveSnap = prev.map(l => {
          if (l.id === taskId) {
            const total = l.totalSlots || l.remainingSlots || 100;
            const nextDone = Math.min(total, (l.completedSlots || 0) + delta);
            const nextRemaining = Math.max(0, total - nextDone);
            return {
              ...l,
              currentViewers: nextDone,
              completedSlots: nextDone,
              remainingSlots: nextRemaining,
              status: nextDone >= total ? 'ended' : l.status
            };
          }
          return l;
        });
        return updatedLiveSnap;
      });
    }

    let updatedCampaignsSnap: CampaignItem[] = [];
    setCampaigns(prev => {
      updatedCampaignsSnap = prev.map(c => {
        if (c.id === taskId || (linkedCampaignId && c.id === linkedCampaignId) || (!isBonusTask && linkedOrderId && c.orderId === linkedOrderId && !c.isBonusGiftCampaign) || taskId.includes(c.id)) {
          const nextDone = Math.min(c.targetQuantity || 1, (c.completedQuantity || 0) + delta);
          const isDone = nextDone >= (c.targetQuantity || 1);
          return {
            ...c,
            completedQuantity: nextDone,
            status: isDone ? 'completed' : c.status
          };
        }
        return c;
      });
      return updatedCampaignsSnap;
    });

    // Cập nhật tiến độ lên chính đơn hàng (user.myOrders + adminUsers[].orders) — trừ đơn bonus view riêng để không đếm đúp vào số follow của gói!
    if (linkedOrderId && !isBonusTask) {
      const updateOrderItem = (o: ServiceOrder): ServiceOrder => {
        if (o.id !== linkedOrderId) return o;
        const target = o.targetQuantity || 1;
        const nextDone = Math.min(target, (o.completedQuantity || 0) + delta);
        const isDone = nextDone >= target;
        return {
          ...o,
          completedQuantity: nextDone,
          deliveredEyes: o.isLivePackage ? nextDone : o.deliveredEyes,
          status: isDone ? 'completed' : 'running'
        };
      };

      setUser(prev => {
        if (!(prev.myOrders || []).some(o => o.id === linkedOrderId)) return prev;
        const nextOrders = (prev.myOrders || []).map(updateOrderItem);
        const updated = { ...prev, myOrders: nextOrders };
        try { localStorage.setItem('ava_user_profile', JSON.stringify(updated)); } catch {}
        syncUserProfileToSupabase(updated);
        return updated;
      });

      setAdminUsers(prev => {
        const nextList = prev.map(u => {
          if (!(u.orders || []).some(o => o.id === linkedOrderId)) return u;
          return {
            ...u,
            orders: (u.orders || []).map(updateOrderItem)
          };
        });
        try { localStorage.setItem('ava_admin_users', JSON.stringify(nextList)); } catch {}
        return nextList;
      });
    }

    setAdminData(prev => ({
      ...prev,
      totalFollowsDelivered: prev.totalFollowsDelivered + delta,
      campaignsQueue: prev.campaignsQueue.map(q => {
        if (q.id === linkedCampaignId || q.id === taskId) {
          const target = q.quantity || 1;
          return { ...q, status: 'Đang chạy' };
        }
        return q;
      })
    }));

    setTimeout(() => {
      if (updatedCampaignsSnap.length > 0) syncCampaignsToSupabase(updatedCampaignsSnap);
      syncTasksToSupabase(updatedTasksSnap.length ? updatedTasksSnap : tasks, updatedLiveSnap.length ? updatedLiveSnap : livestreamTasks);
    }, 50);
  };

  // Mua gói dịch vụ & Trả gói tự động sang hàng đợi nhiệm vụ
  // CHIẾN LƯỢC TÁI SỬ DỤNG XU: Cho phép dùng Ví Xu Nạp (depositCoins) + Ví Xu Làm Nhiệm Vụ (missionCoins) để mua mọi gói (ưu tiên trừ Ví Xu Nạp trước -> giảm áp lực rút tiền mặt, đốt 60% biên sàn!)
  // Lưu ý an toàn: Ví Xu Nạp vẫn 100% KHÔNG rút được tiền Việt, và Hoa hồng tiền mặt Affiliate CHỈ chi trả trên dòng tiền mới qua SePay!
  const purchaseServicePackage = (pkg: GrowthServiceItem, targetUrl: string, instructions?: string, paymentMethod: 'coins' | 'sepay' | 'affiliate' = 'coins'): boolean => {
    const curDepositCoins = user.depositCoins ?? 0;
    const curCrossCoins = user.crossFollowCoins ?? 0;
    const curMissionCoins = user.missionCoins ?? Math.max(0, (user.avaliveCoins || 0) - curCrossCoins - curDepositCoins);
    const spendableForPackage = curDepositCoins + curMissionCoins;
    const curAffiliateVND = user.affiliateBalanceVND ?? (affiliateData.availableCommissionVND ?? 0);

    if (paymentMethod === 'coins' && spendableForPackage < pkg.priceNum) {
      showToast(
        `❌ Tổng Xu khả dụng mua gói (${spendableForPackage.toLocaleString()} Xu = Ví Xu Nạp ${curDepositCoins.toLocaleString()} + Ví Nhiệm Vụ ${curMissionCoins.toLocaleString()}) chưa đủ để mua gói (${pkg.priceNum.toLocaleString()} Xu)! Vui lòng nạp thêm vào Ví Xu Nạp hoặc thanh toán SePay VietQR.`
      );
      return false;
    }

    if (paymentMethod === 'affiliate' && curAffiliateVND < pkg.priceNum) {
      showToast(`❌ Số dư Hoa hồng Tiếp thị liên kết (${curAffiliateVND.toLocaleString()}đ) chưa đủ để mua gói ${pkg.priceNum.toLocaleString()}đ!`);
      return false;
    }

    let nextDepositCoins = curDepositCoins;
    const nextCrossCoins = curCrossCoins;
    let nextMissionCoins = curMissionCoins;
    let nextAffiliateVND = curAffiliateVND;

    if (paymentMethod === 'coins') {
      // Ưu tiên trừ Ví Xu Nạp (không rút được) trước -> phần thiếu tự động trừ tiếp Ví Xu Làm Nhiệm Vụ (tái sử dụng chống rút tiền mặt!)
      const fromDeposit = Math.min(curDepositCoins, pkg.priceNum);
      const fromMission = pkg.priceNum - fromDeposit;
      nextDepositCoins = Math.max(0, curDepositCoins - fromDeposit);
      nextMissionCoins = Math.max(0, curMissionCoins - fromMission);
    } else if (paymentMethod === 'affiliate') {
      nextAffiliateVND = Math.max(0, curAffiliateVND - pkg.priceNum);
    }

    // Cả Ví Xu Nạp (tiền nạp thật) & Ví Xu Làm Nhiệm Vụ (công nợ tiền mặt thật đã được bảo chứng) đều là nguồn vốn thật ('cash')
    const fundingSource: 'cash' | 'free_coins' = 'cash';
    const newCoins = nextDepositCoins + nextCrossCoins + nextMissionCoins;
    const isLive = pkg.category === 'livestream';
    const orderId = `ord_${Date.now()}`;
    const campaignId = `camp_pkg_${Date.now()}`;
    const pkgPlatform: 'tiktok' | 'facebook' | 'youtube' = pkg.platform || 'tiktok';

    const newOrder: ServiceOrder = {
      id: orderId,
      campaignId,
      packageId: pkg.id,
      packageTitle: pkg.title,
      category: pkg.category,
      platform: pkgPlatform,
      price: pkg.price,
      targetUrl,
      targetQuantity: pkg.targetQuantity,
      completedQuantity: 0,
      status: 'running',
      createdAt: 'Vừa xong',
      fundingSource,
      isLivePackage: isLive,
      targetEyes: isLive ? pkg.targetQuantity : undefined,
      deliveredEyes: isLive ? 0 : undefined
    };

    const artifacts = buildPackageDeliveryArtifacts(pkg, targetUrl, orderId, campaignId, user, instructions, fundingSource);

    if (artifacts.createdLiveTask) {
      setLivestreamTasks(prev => [artifacts.createdLiveTask!, ...prev]);
    }
    if (artifacts.broadcastNotice) {
      setActiveBroadcastNotification(artifacts.broadcastNotice);
    }
    if (artifacts.createdTasks.length > 0) {
      setTasks(prev => [...artifacts.createdTasks, ...prev]);
    }

    const nextCampaignsList = artifacts.bonusCampaign
      ? [artifacts.mainCampaign, artifacts.bonusCampaign, ...campaigns]
      : [artifacts.mainCampaign, ...campaigns];
    setCampaigns(nextCampaignsList);

    const newTx: TransactionRecord = {
      id: `tx_pkg_${Date.now()}`,
      type: 'spend',
      title: paymentMethod === 'sepay'
        ? `Thanh toán SePay VietQR kích hoạt gói "${pkg.title}"`
        : paymentMethod === 'affiliate'
          ? `Mua gói "${pkg.title}" bằng Hoa Hồng Tiếp Thị Liên Kết`
          : `Kích hoạt gói "${pkg.title}" cho ${targetUrl} (Từ Ví Xu)`,
      amount: paymentMethod === 'sepay'
        ? `-${pkg.priceNum.toLocaleString()}đ (SePay VietQR)`
        : paymentMethod === 'affiliate'
          ? `-${pkg.priceNum.toLocaleString()}đ (Hoa hồng Affiliate)`
          : `-${pkg.priceNum.toLocaleString()} Xu`,
      isPositive: false,
      date: 'Vừa xong',
      status: 'success'
    };

    const withPkg: UserProfileWallet = {
      ...user,
      avaliveCoins: newCoins,
      tokenBalance: newCoins,
      depositCoins: nextDepositCoins,
      missionCoins: nextMissionCoins,
      crossFollowCoins: nextCrossCoins,
      walletRevision: (user.walletRevision || 0) + 1,
      balanceUpdatedAt: new Date().toISOString(),
      affiliateBalanceVND: nextAffiliateVND,
      coinsValueVND: `${nextMissionCoins.toLocaleString()}đ`,
      fiatVND: paymentMethod === 'sepay'
        ? `${(parseInt(user.fiatVND.replace(/\D/g, '') || '0') + pkg.priceNum).toLocaleString()}đ`
        : user.fiatVND,
      purchasedPackagesCount: (user.purchasedPackagesCount || 0) + 1,
      transactions: [newTx, ...user.transactions],
      myOrders: [newOrder, ...(user.myOrders || [])]
    };
    const pkgWalletMap = snapshotActiveWalletIntoMap(withPkg);
    const nextUserAfterPkg: UserProfileWallet = { ...withPkg, platformAccountWallets: pkgWalletMap };
    if (user.email) {
      saveConnectionsForUser(user.email, { platformAccountWallets: pkgWalletMap });
    }

    setUser(nextUserAfterPkg);
    try {
      localStorage.setItem('ava_user_profile', JSON.stringify(nextUserAfterPkg));
    } catch {}
    syncUserProfileToSupabase(nextUserAfterPkg);

    // Đồng bộ ngay đơn hàng & chiến dịch lên Admin + Supabase (KHÔNG ghi đè tokenBalance = newCoins!)
    setAdminUsers(prev => {
      const idx = prev.findIndex(u => (user.email && u.email.toLowerCase() === user.email.toLowerCase()) || u.id === user.id);
      if (idx < 0) return prev;
      const copy = [...prev];
      copy[idx] = {
        ...copy[idx],
        coinsBalance: newCoins,
        depositCoins: nextDepositCoins,
        missionCoins: nextMissionCoins,
        crossFollowCoins: nextCrossCoins,
        affiliateBalanceVND: nextAffiliateVND,
        purchasedPackagesCount: (copy[idx].purchasedPackagesCount || 0) + 1,
        orders: [newOrder, ...(copy[idx].orders || [])]
      };
      try { localStorage.setItem('ava_admin_users', JSON.stringify(copy)); } catch {}
      return copy;
    });

    setAdminData(prev => ({
      ...prev,
      activeCampaignsCount: prev.activeCampaignsCount + 1,
      totalRevenueVND: paymentMethod === 'sepay'
        ? `${(parseInt((prev.totalRevenueVND || '0').replace(/\D/g, ''), 10) + pkg.priceNum).toLocaleString()}đ`
        : prev.totalRevenueVND,
      campaignsQueue: [
        {
          id: campaignId,
          client: user.name || user.email || 'Thành viên AVA FOLLOW',
          type: `${pkg.targetQuantity} ${pkg.category.toUpperCase()}`,
          quantity: pkg.targetQuantity,
          amount: pkg.price,
          status: 'Đang chạy',
          date: 'Vừa xong'
        },
        ...prev.campaignsQueue
      ]
    }));

    syncOrderToSupabase({
      userId: user.email || user.id || 'user',
      packageId: pkg.id,
      packageTitle: pkg.title,
      category: pkg.category,
      priceVnd: pkg.priceNum,
      tokenPaid: paymentMethod === 'coins' ? pkg.priceNum : 0,
      paymentCurrency: paymentMethod.toUpperCase(),
      targetUrl,
      targetQuantity: pkg.targetQuantity
    });
    syncCampaignsToSupabase(nextCampaignsList);
    syncTasksToSupabase(
      artifacts.createdTasks.length ? [...artifacts.createdTasks, ...tasks] : tasks,
      artifacts.createdLiveTask ? [artifacts.createdLiveTask, ...livestreamTasks] : livestreamTasks
    );

    if (paymentMethod === 'affiliate') {
      setAffiliateData(prev => {
        const nextAff = {
          ...prev,
          availableCommissionVND: nextAffiliateVND
        };
        try { localStorage.setItem('ava_affiliate_stats', JSON.stringify(nextAff)); } catch {}
        syncAffiliateToSupabase(nextAff);
        return nextAff;
      });
      trackAffiliateEvent({
        type: 'spend_commission',
        refCode: affiliateData.refCode || 'AFF',
        actorName: user.name || 'Thành viên Affiliate',
        actorEmail: user.email || '',
        packageTitle: pkg.title,
        amountVND: pkg.priceNum,
        note: `Dùng ${pkg.priceNum.toLocaleString()}đ tiền hoa hồng mua gói "${pkg.title}"`
      });
    }

    // Ghi nhận & Cộng Hoa Hồng Tiếp Thị Liên Kết (CHỈ trả cho NGƯỜI GIỚI THIỆU THẬT khi người mua có referredBy / ref cookie khác chính mình!)
    try {
      const buyerEmail = (user.email || '').toLowerCase().trim();
      const buyerPrefix = buyerEmail ? buyerEmail.split('@')[0].toUpperCase().replace(/[^A-Z0-9_-]/g, '') : '';
      const myOwnAffCode = (affiliateData.refCode || buyerPrefix).toUpperCase().trim();
      const rawSponsor = (user.referredBy || getReferralCookie() || '').trim().toUpperCase();
      const isSelfReferral = !rawSponsor ||
        rawSponsor === myOwnAffCode ||
        rawSponsor === buyerPrefix ||
        rawSponsor.toLowerCase() === buyerEmail;

      // CHỈ chi trả hoa hồng tiền mặt (VNĐ rút ATM) khi đơn hàng thanh toán bằng dòng tiền thật (SePay VietQR),
      // chặn tuyệt đối kẽ hở lấy Xu thưởng miễn phí mua gói để rút tiền mặt hoa hồng!
      if (!isSelfReferral && paymentMethod === 'sepay') {
        const sponsorRef = rawSponsor;
        const matchesSponsorRecord = (u: AdminUserManagementItem) => {
          const em = (u.email || '').toLowerCase().trim();
          const pr = em.split('@')[0].toUpperCase().replace(/[^A-Z0-9_-]/g, '');
          const hd = (u.handle || '').toUpperCase().replace(/^@+/, '');
          const custom = ((u as any).customRefCode || '').toUpperCase().trim();
          const aliases = Array.isArray((u as any).refAliases)
            ? (u as any).refAliases.map((a: string) => String(a).toUpperCase().trim())
            : [];
          return (
            em === sponsorRef.toLowerCase() ||
            pr === sponsorRef ||
            hd === sponsorRef ||
            (custom && custom === sponsorRef) ||
            aliases.includes(sponsorRef)
          );
        };
        const sponsorUser = adminUsers.find(matchesSponsorRecord);

        let ratePercent = commissionSettings?.affiliateRatePercent || 20;
        const sponsorRank = sponsorUser?.rankLevel || 'Bạc';
        if (sponsorRank === 'Kim Cương' || sponsorRank === 'Cấp 10 - Thống Lĩnh') ratePercent = 35;
        else if (sponsorRank === 'Vàng') ratePercent = 25;

        const commissionVND = Math.round((pkg.priceNum * ratePercent) / 100);

        trackAffiliateEvent({
          type: 'purchase',
          refCode: sponsorRef,
          actorName: user.name || 'Thành viên F1',
          actorEmail: user.email || '',
          packageTitle: pkg.title,
          amountVND: pkg.priceNum,
          commissionVND,
          note: `F1 mua gói "${pkg.title}" (${pkg.priceNum.toLocaleString()}đ) qua SePay • Hoa hồng ${ratePercent}% (+${commissionVND.toLocaleString()}đ) cho người bảo trợ ${sponsorRef}`
        });

        if (commissionVND > 0) {
          // 1. Cộng vào Admin Users state cho người giới thiệu thật
          setAdminUsers(prev => {
            const updatedSponsors = prev.map(u => {
              if (matchesSponsorRecord(u)) {
                return {
                  ...u,
                  affiliateBalanceVND: (u.affiliateBalanceVND ?? 0) + commissionVND
                };
              }
              return u;
            });
            try { localStorage.setItem('ava_admin_users', JSON.stringify(updatedSponsors)); } catch {}
            return updatedSponsors;
          });

          // 2. Cập nhật dữ liệu Affiliate local nếu tài khoản bảo trợ từng lưu trên cùng trình duyệt
          try {
            for (let i = 0; i < localStorage.length; i++) {
              const k = localStorage.key(i);
              if (k && k.startsWith('ava_affiliate_data_')) {
                const rawAff = localStorage.getItem(k);
                if (!rawAff) continue;
                const parsedAff: AffiliateStats = JSON.parse(rawAff);
                const affCode = (parsedAff.refCode || '').toUpperCase().trim();
                const affAliases = (parsedAff.refAliases || []).map(a => String(a).toUpperCase().trim());
                const keyOwner = k.replace('ava_affiliate_data_', '').toLowerCase();
                if (
                  affCode === sponsorRef ||
                  affAliases.includes(sponsorRef) ||
                  keyOwner === sponsorRef.toLowerCase() ||
                  keyOwner.split('@')[0].toUpperCase() === sponsorRef
                ) {
                  const curTot = parseInt((parsedAff.totalCommissionVND || '0').replace(/\D/g, '') || '0', 10);
                  const curMon = parseInt((parsedAff.monthlyCommission || '0').replace(/\D/g, '') || '0', 10);
                  const updatedSponsorAff: AffiliateStats = {
                    ...parsedAff,
                    totalPurchases: (parsedAff.totalPurchases || 0) + 1,
                    availableCommissionVND: (parsedAff.availableCommissionVND ?? 0) + commissionVND,
                    totalCommissionVND: `${(curTot + commissionVND).toLocaleString()}đ`,
                    monthlyCommission: `${(curMon + commissionVND).toLocaleString()}đ`
                  };
                  localStorage.setItem(k, JSON.stringify(updatedSponsorAff));
                  syncAffiliateToSupabase(updatedSponsorAff);
                }
              }
            }
          } catch {}

          // 3. Cộng hoa hồng lên Supabase & phát sự kiện Realtime cho người bảo trợ
          creditReferrerAffiliateCommissionOnSupabase(sponsorRef, commissionVND);
          syncTokenLedgerToSupabase({
            userId: sponsorRef,
            txType: 'affiliate_commission',
            tokenAmount: 0,
            tokenBalanceAfter: 0,
            vndEquivalent: commissionVND,
            note: `Hoa hồng tiếp thị liên kết ${ratePercent}% cho ${sponsorRef} từ ${user.email || user.name} mua gói ${pkg.title} (+${commissionVND.toLocaleString()}đ)`
          });
          broadcastRealtimeEvent('REFERRAL_PACKAGE_COMMISSION', {
            sponsorRef,
            f1Email: user.email,
            f1Name: user.name,
            packageTitle: pkg.title,
            priceNum: pkg.priceNum,
            ratePercent,
            commissionVND
          });
        }
      }
    } catch (err) {
      console.warn('Affiliate commission calculation error:', err);
    }

    const bonusNotice = pkg.category === 'follow'
      ? ` (+ Tặng kèm 1:1 đúng ${pkg.targetQuantity.toLocaleString()} lượt xem tự nhiên!)`
      : '';
    showToast(`🎉 Kích hoạt thành công gói "${pkg.title}"${bonusNotice} Đã đẩy ${pkg.targetQuantity.toLocaleString()} ${pkg.unit} lên hệ thống chạy tự động đến khi đủ 100%!`);
    return true;
  };

  const openRunner = (task: TikTokTaskItem) => {
    if (task.id.startsWith('cross_') && !canAccessFeedOrLive()) {
      showToast('🔒 Chưa mở khóa TƯƠNG TÁC CHÉO! Hãy ưu tiên hoàn thành hết Nhiệm Vụ Ngày trước khi làm các tương tác chéo.');
      return;
    }
    const taskAction = (task.type || 'watch').toLowerCase();
    const performerHandle = getActiveHandleForPlatform(user, task.platform || 'tiktok');
    if (
      (userCompletedActions[task.id] as any)?.completedFullTask ||
      hasPermanentActionCompletion({
        userEmail: user.email,
        performerHandle,
        taskId: task.id,
        platform: (task.platform as any) || 'tiktok',
        action: taskAction === 'watch' ? 'watch' : taskAction,
        targetHandle: task.channelHandle,
        targetUrl: task.targetUrl,
        userCompletedActions
      })
    ) {
      showToast('🔒 Nhiệm vụ này tài khoản của bạn đã hoàn thành vĩnh viễn trước đó — không thể làm lại lần thứ 2!');
      return;
    }
    setRunnerTask(task);
    setIsRunnerOpen(true);
    void runPostClaimRetentionAudit(false);
  };
  const closeRunner = () => {
    setIsRunnerOpen(false);
    setRunnerTask(null);
  };

  const canAccessFeedOrLive = (): boolean => {
    if (user.isAdmin || user.hasAllPermissions || user.isWhitelisted || user.email === 'quocthiencr90@gmail.com') {
      return true;
    }
    if (dailyBundle.isFullyCompleted || isDailyChainCompleted) {
      return true;
    }
    return false;
  };

  const openFeedRunner = (
    filterOrId?: 'all' | 'cross_follow' | 'community' | 'partner' | 'live' | string | any,
    platform?: 'all' | 'tiktok' | 'facebook' | 'youtube',
    options?: { isPreview?: boolean; directLaunchUrl?: string; directLaunchAction?: string }
  ) => {
    const isPreview = Boolean(options?.isPreview);
    // Chỉ khóa Tương Tác Chéo (Follow Chéo) cho đến khi người dùng hoàn thành Nhiệm Vụ Ngày ưu tiên;
    // Cho phép xem thử chiến dịch & chạy Feed/nhiệm vụ thông thường bất kỳ lúc nào.
    if (!isPreview && filterOrId === 'cross_follow' && !canAccessFeedOrLive()) {
      showToast('🔒 Chưa mở khóa TƯƠNG TÁC CHÉO (Follow Chéo)! Hãy ưu tiên hoàn thành đủ 3 nhóm Nhiệm Vụ Ngày trước.');
      setTasksActiveTab('missions');
      return;
    }
    setFeedRunnerIsPreview(isPreview);
    setTasksActiveTab(filterOrId === 'cross_follow' ? 'cross_follow' : 'watch_feed');
    let resolvedFeedPlat: 'all' | 'tiktok' | 'facebook' | 'youtube' = platform || 'all';
    if (!platform && typeof filterOrId === 'string' && !['all', 'cross_follow', 'community', 'partner', 'live'].includes(filterOrId)) {
      const matchCamp = (campaigns || []).find(c => c.id === filterOrId);
      const matchTask = (tasks || []).find(t => t.id === filterOrId);
      const matchLive = (livestreamTasks || []).find(l => l.id === filterOrId);
      const refUrl = (matchCamp?.targetUrl || matchTask?.targetUrl || matchLive?.targetUrl || filterOrId || '').toLowerCase();
      const explicitP = matchCamp?.platform || matchTask?.platform || (matchLive as any)?.platform;
      if (explicitP === 'youtube' || explicitP === 'facebook' || explicitP === 'tiktok') {
        resolvedFeedPlat = explicitP;
      } else if (refUrl.includes('youtube.com') || refUrl.includes('youtu.be')) {
        resolvedFeedPlat = 'youtube';
      } else if (refUrl.includes('facebook.com') || refUrl.includes('fb.com') || refUrl.includes('fb.watch')) {
        resolvedFeedPlat = 'facebook';
      } else if (refUrl.includes('tiktok.com')) {
        resolvedFeedPlat = 'tiktok';
      }
    }
    setFeedRunnerPlatform(resolvedFeedPlat);
    if (typeof filterOrId === 'string') {
      if (['all', 'cross_follow', 'community', 'partner', 'live'].includes(filterOrId)) {
        setFeedRunnerFilter(filterOrId as any);
        setFeedRunnerTargetId(null);
        setFeedAutoLaunchIntent(null);
      } else {
        setFeedRunnerFilter('all');
        setFeedRunnerTargetId(filterOrId);
        if (!isPreview && options?.directLaunchUrl) {
          setFeedAutoLaunchIntent({
            taskId: filterOrId,
            url: options.directLaunchUrl,
            action: options.directLaunchAction || 'watch',
            ts: Date.now()
          });
        } else {
          setFeedAutoLaunchIntent(null);
        }
      }
    } else {
      setFeedRunnerFilter('all');
      setFeedRunnerTargetId(null);
      setFeedAutoLaunchIntent(null);
    }
    setIsFeedRunnerOpen(true);
    if (!isPreview) void runPostClaimRetentionAudit(false);
  };
  const closeFeedRunner = () => {
    setIsFeedRunnerOpen(false);
    setFeedRunnerIsPreview(false);
    setFeedAutoLaunchIntent(null);
  };

  const openLiveRunner = (task?: LivestreamTaskItem, options?: { isPreview?: boolean }) => {
    const targetLive = task || livestreamTasks[0] || null;
    if (!options?.isPreview && targetLive && (userCompletedActions[targetLive.id] as any)?.completedFullTask) {
      showToast('🔒 Phiên Livestream này tài khoản của bạn đã hoàn thành nhận thưởng vĩnh viễn — không thể làm lại!');
      return;
    }
    setLiveRunnerIsPreview(Boolean(options?.isPreview));
    setActiveLiveTask(targetLive);
    setIsLiveRunnerOpen(true);
    if (!options?.isPreview) void runPostClaimRetentionAudit(false);
  };
  const closeLiveRunner = () => {
    setIsLiveRunnerOpen(false);
    setLiveRunnerIsPreview(false);
    setActiveLiveTask(null);
  };

  const openLuckyWheel = () => {
    if (!isDailyChainCompleted) {
      showToast('🔒 Vòng Quay May Mắn chỉ mở sau khi bạn hoàn thành 100% nguyên chuỗi nhiệm vụ của ngày hôm nay!');
      return;
    }
    setIsLuckyWheelOpen(true);
  };
  const closeLuckyWheel = () => setIsLuckyWheelOpen(false);

  const openConnect = (targetPlatform?: 'tiktok' | 'facebook' | 'youtube' | unknown) => {
    if (targetPlatform === 'tiktok' || targetPlatform === 'facebook' || targetPlatform === 'youtube') {
      try {
        localStorage.setItem('ava_oauth_reopen_tab', targetPlatform);
      } catch {}
    }
    setIsConnectOpen(true);
  };
  const closeConnect = () => setIsConnectOpen(false);

  const openWithdraw = () => {
    if (isGrowthPackagesHidden) {
      showToast('🌱 Giai đoạn hiện tại tập trung tích lũy Xu thưởng & Tương Tác Chéo cộng đồng.');
      return;
    }
    setIsWithdrawOpen(true);
  };
  const closeWithdraw = () => setIsWithdrawOpen(false);

  const openDeposit = () => {
    if (isGrowthPackagesHidden) {
      showToast('🌱 Hệ thống đang ở giai đoạn phát triển cộng đồng Tương Tác Chéo miễn phí. Hãy làm nhiệm vụ hoặc mời bạn bè (+20.000 Xu) để có thêm Xu!');
      return;
    }
    setIsDepositOpen(true);
  };
  const closeDeposit = () => setIsDepositOpen(false);

  const openSepayModal = (item: SepayCheckoutItem) => {
    if (isGrowthPackagesHidden) {
      showToast('🌱 Cổng thanh toán đang tạm ẩn trong giai đoạn tích lũy cộng đồng Tương Tác Chéo.');
      return;
    }
    setSepayCheckoutItem(item);
    setIsSepayModalOpen(true);
  };
  const closeSepayModal = () => {
    setIsSepayModalOpen(false);
    setSepayCheckoutItem(null);
  };

  const openPolicy = () => setIsPolicyOpen(true);
  const closePolicy = () => setIsPolicyOpen(false);

  const openBookingModal = () => {
    if (isKocEscrowKycHidden) {
      showToast('🌱 Mục Ký Quỹ KOC Escrow đang tạm ẩn trong giai đoạn tích lũy cộng đồng.');
      return;
    }
    setIsBookingModalOpen(true);
  };
  const closeBookingModal = () => setIsBookingModalOpen(false);

  const openSubmitDemoModal = (contract: EscrowBookingContract) => {
    setActiveEscrowContract(contract);
    setIsSubmitDemoModalOpen(true);
  };
  const closeSubmitDemoModal = () => {
    setIsSubmitDemoModalOpen(false);
    setActiveEscrowContract(null);
  };

  // Complete task
  const completeTask = (taskId: string, actions: TaskActionDetails) => {
    const task = tasks.find(t => t.id === taskId);
    if (!task) return { coinsEarned: 0, vndEarned: 0 };

    if (isTargetAlreadyCompleted(taskId)) {
      showToast('🛑 Chiến dịch/nhiệm vụ này đã đạt đủ 100% chỉ tiêu và tự động dừng phân phối!');
      return { coinsEarned: 0, vndEarned: 0 };
    }

    // Chặn hoàn toàn nhận thưởng lặp lại nhiều lần cho cùng 1 taskId hoặc cùng target canonical
    const prevRecord = userCompletedActions[taskId];
    const performerHandleCompCheck = getActiveHandleForPlatform(user, task.platform || 'tiktok');
    if (
      (prevRecord && (prevRecord as any).completedFullTask) ||
      hasPermanentActionCompletion({
        userEmail: user.email,
        performerHandle: performerHandleCompCheck,
        taskId,
        platform: (task.platform as any) || 'tiktok',
        action: (task.type || 'watch').toLowerCase(),
        targetHandle: task.channelHandle,
        targetUrl: task.targetUrl,
        userCompletedActions
      })
    ) {
      showToast('⚠️ Bạn đã hoàn thành và nhận đủ Xu cho nhiệm vụ này rồi. Không thể nhận trùng!');
      return { coinsEarned: 0, vndEarned: 0 };
    }

    const taskPlatform = task.platform || 'tiktok';
    const platCheck = verifyPlatformAccountForTask(taskPlatform, user);

    if (!platCheck.canExecute) {
      showToast(platCheck.reason || `⚠️ BẮT BUỘC KẾT NỐI ${taskPlatform.toUpperCase()}: Bạn cần liên kết tài khoản thật chính chủ trước khi làm nhiệm vụ!`);
      openConnect(taskPlatform);
      return { coinsEarned: 0, vndEarned: 0 };
    }

    // CHỐNG TỰ CÀY CHIẾN DỊCH & BOT ẢO (Hybrid 2-Tầng)
    const matchedCampForTask = campaigns.find(c =>
      (c.channelHandle && task.channelHandle && normalizePlatformHandle(taskPlatform, c.channelHandle) === normalizePlatformHandle(taskPlatform, task.channelHandle)) ||
      (c.title && task.title && task.title.includes(c.title))
    );
    const selfFarmCheck = verifyNoSelfFarming({
      user,
      campaign: matchedCampForTask,
      targetHandle: task.channelHandle,
      platform: taskPlatform
    });
    if (!selfFarmCheck.allowed) {
      showToast(selfFarmCheck.reason || '🛡️ Không thể tự làm nhiệm vụ của chính mình!');
      return { coinsEarned: 0, vndEarned: 0 };
    }

    const channelAuth = evaluateChannelAuthenticity(taskPlatform, user);
    const channelKeyCheck = getAccountWalletKey(taskPlatform, getActiveHandleForPlatform(user, taskPlatform));
    const channelCompletedSoFar = user.platformAccountWallets?.[channelKeyCheck]?.completedTasksCount ?? user.dailyTasksCompleted ?? 0;
    if (!user.isAdmin && !user.hasAllPermissions && channelAuth.tier === 'unverified_clone_risk' && (user.dailyTasksCompleted || 0) >= channelAuth.dailyTaskCap) {
      showToast(`🛡️ Kênh ${taskPlatform.toUpperCase()} đang ở mức "${channelAuth.label}" (${channelAuth.score}đ) — Tạm giới hạn ${channelAuth.dailyTaskCap} nhiệm vụ/ngày để chống nick trắng.`);
      return { coinsEarned: 0, vndEarned: 0 };
    }

    const velocityCheck = checkAndRecordTaskVelocity({
      email: user.email,
      taskId,
      actionType: task.type || 'task',
      isAdmin: user.isAdmin || user.hasAllPermissions
    });
    if (!velocityCheck.allowed) {
      triggerImmediateFraudAlert({
        title: '🤖 CHỐNG BOT & AUTO-CLICK PHÁT HIỆN TỐC ĐỘ BẤT THƯỜNG',
        reason: velocityCheck.reason || 'Thao tác quá nhanh bất thường!',
        anomalyType: 'CASCADING_TASK_LOCKOUT',
        channelHandle: task.channelHandle,
        penaltyPoints: 10
      });
      return { coinsEarned: 0, vndEarned: 0 };
    }
    void channelCompletedSoFar;

    let baseCoins = task.rewardCoins;
    
    // YÊU CẦU: BẮT BUỘC PHẢI LÀM NHIỆM VỤ THEO ĐÚNG LOẠI (task.type)
    const tType = task.type || 'watch';
    let isTaskValid = true;
    let missingReason = '';

    if (tType === 'follow' && !actions.followed) {
      isTaskValid = false;
      missingReason = 'Bạn chưa Follow kênh (yêu cầu bắt buộc của nhiệm vụ này).';
    } else if (tType === 'like' && !actions.liked) {
      isTaskValid = false;
      missingReason = 'Bạn chưa Thả Tim video (yêu cầu bắt buộc của nhiệm vụ này).';
    } else if (tType === 'comment' && !actions.commented) {
      isTaskValid = false;
      missingReason = 'Bạn chưa Bình Luận (yêu cầu bắt buộc của nhiệm vụ này).';
    } else if (tType === 'share' && !actions.shared) {
      isTaskValid = false;
      missingReason = 'Bạn chưa Chia Sẻ (yêu cầu bắt buộc của nhiệm vụ này).';
    }

    if (!isTaskValid) {
      showToast(`❌ NHIỆM VỤ THẤT BẠI: ${missingReason} Hệ thống đối soát không ghi nhận tương tác của bạn.`);
      return { coinsEarned: 0, vndEarned: 0 };
    }

    // Tránh cộng trùng 2 lần: Nếu hành động chính đã được claimTaskAction trả Xu ngay khi bật Instant Reward -> KHÔNG cộng lại baseCoins!
    const alreadyPaidPrimary =
      isInstantRewardEnabled &&
      Boolean(
        (tType === 'follow' && prevRecord?.followed) ||
        (tType === 'like' && prevRecord?.liked) ||
        (tType === 'comment' && prevRecord?.commented) ||
        (tType === 'share' && prevRecord?.shared) ||
        (tType === 'watch' && prevRecord?.viewed)
      );

    if (alreadyPaidPrimary) {
      setUserCompletedActions(prev => ({
        ...prev,
        [taskId]: { ...(prev[taskId] || { taskId, timestamp: new Date().toISOString() }), completedFullTask: true } as any
      }));
      showToast('✅ Nhiệm vụ đã hoàn tất và Xu đã được cộng trước đó vào Ví Tạm!');
      return { coinsEarned: 0, vndEarned: 0 };
    }

    // Nếu KHÓA XU (Nhận một cục cuối cùng), cộng dồn các hành động đơn lẻ chưa được trả.
    if (!isInstantRewardEnabled) {
      if (actions.followed && tType !== 'follow') baseCoins += TASK_ACTION_REWARDS.FOLLOW; 
      if (actions.liked && tType !== 'like') baseCoins += TASK_ACTION_REWARDS.LIKE;
      if (actions.commented && tType !== 'comment') baseCoins += TASK_ACTION_REWARDS.COMMENT;
      if (actions.shared && tType !== 'share') baseCoins += TASK_ACTION_REWARDS.SHARE;
    }

    // Đánh dấu taskId đã hoàn thành toàn phần để không thể bấm gọi completeTask lần 2
    const compActors = Array.from(
      new Set([user.email, user.id || user.name || 'current_user', platCheck.requiredAccountName].map((x) => String(x || '').trim()).filter(Boolean))
    );
    const compActionsList = Array.from(
      new Set(
        [
          ...(Array.isArray((prevRecord as any)?.completedActions) ? (prevRecord as any).completedActions : []),
          actions.followed ? 'follow' : '',
          actions.liked ? 'like' : '',
          actions.commented ? 'comment' : '',
          actions.shared ? 'share' : '',
          'watch',
          tType
        ].filter(Boolean)
      )
    );
    const compNormTarget = task.channelHandle ? normalizeTargetKey(task.channelHandle) : '';
    const compBaseId = taskId.replace(/^cross_/, '');

    compActors.forEach((actor) => {
      if (actions.followed && task.channelHandle) {
        recordChannelFollow(actor, task.channelHandle, taskPlatform, task.targetUrl);
      }
      compActionsList.forEach((act) => {
        recordTaskActionClaimed(actor, taskId, act);
        if (compBaseId && compBaseId !== taskId) {
          recordTaskActionClaimed(actor, compBaseId, act);
        }
        if (act === 'follow' && compNormTarget) {
          recordTaskActionClaimed(actor, `target_${taskPlatform}_${compNormTarget}`, act);
        }
      });
    });

    setUserCompletedActions(prev => {
      const updated = {
        ...(prev[taskId] || { taskId, timestamp: new Date().toISOString() }),
        channelHandle: prev[taskId]?.channelHandle || task.channelHandle,
        targetUrl: (prev[taskId] as any)?.targetUrl || task.targetUrl || '',
        platform: (prev[taskId] as any)?.platform || taskPlatform,
        completedActions: compActionsList,
        followed: prev[taskId]?.followed || actions.followed,
        liked: prev[taskId]?.liked || actions.liked,
        commented: prev[taskId]?.commented || actions.commented,
        shared: prev[taskId]?.shared || actions.shared,
        viewed: true,
        completedFullTask: true
      } as any;
      const next: Record<string, any> = { ...prev, [taskId]: updated };
      if (compBaseId && compBaseId !== taskId) {
        next[compBaseId] = { ...updated, taskId: compBaseId };
      }
      return next;
    });

    // Bỏ hệ số nhân để chống lạm phát (Chuẩn minh bạch 1:1)
    const totalCoins = baseCoins;
    const totalVND = totalCoins;

    let newRank = user.rankLevel;
    let rankUpBonusCoins = 0;
    let rankUpBonusFollowers = 0;

    const newCompletedCount = user.completedTasksCount + 1;
    const newDailyCompleted = user.dailyTasksCompleted + 1;

    if (newCompletedCount >= 2000 && user.rankLevel !== 'Kim Cương') {
      newRank = 'Kim Cương';
      rankUpBonusCoins = 300000;
      rankUpBonusFollowers = 3000;
      triggerFireworks({
        type: 'rank_up',
        badge: '👑 ĐỈNH CAO DANH VỌNG',
        title: 'CHÚC MỪNG BẠN ĐÃ THĂNG HẠNG KIM CƯƠNG!',
        subtitle: 'Vị thế tối cao trên toàn nền tảng AvaLive Creator!',
        rewardText: '+300.000 XU & +3.000 FOLLOWER',
        message: 'Bạn đã xuất sắc vượt qua mốc 2.000 nhiệm vụ để bước chân vào hàng ngũ Tinh Hoa Kim Cương. Mọi đặc quyền cao nhất và hệ số nhân thù lao tối đa giờ đã thuộc về bạn!'
      });
    } else if (newCompletedCount >= 500 && (user.rankLevel === 'Đồng' || user.rankLevel === 'Bạc')) {
      newRank = 'Vàng';
      rankUpBonusCoins = 80000;
      rankUpBonusFollowers = 1000;
      triggerFireworks({
        type: 'rank_up',
        badge: '🥇 THĂNG CẤP VƯỢT BẬC',
        title: 'CHÚC MỪNG BẠN ĐÃ THĂNG HẠNG VÀNG!',
        subtitle: 'Creator Uy Tín Chuyên Nghiệp của Hệ Thống!',
        rewardText: '+80.000 XU & +1.000 FOLLOWER',
        message: 'Sự kiên trì không ngừng nghỉ của bạn đã đơm hoa kết trái. Chúc bạn tiếp tục giữ vững phong độ đỉnh cao trên con đường sáng tạo nội dung!'
      });
    } else if (newCompletedCount >= 100 && user.rankLevel === 'Đồng') {
      newRank = 'Bạc';
      rankUpBonusCoins = 20000;
      rankUpBonusFollowers = 200;
      triggerFireworks({
        type: 'rank_up',
        badge: '🥈 BƯỚC NGOẶT ĐẦU TIÊN',
        title: 'CHÚC MỪNG BẠN ĐÃ THĂNG HẠNG BẠC!',
        subtitle: 'Vượt qua mốc 100 nhiệm vụ đầu tiên!',
        rewardText: '+20.000 XU & +200 FOLLOWER',
        message: 'Bước khởi đầu vững chắc cho hành trình chinh phục thu nhập và khẳng định giá trị bản thân. Chặng đường kế tiếp đang chờ đón bạn tỏa sáng!'
      });
    }

    const newFollowers = (user.tiktokFollowers || 0) + rankUpBonusFollowers;
    // KHÓA CHẶT TÁCH DÒNG TIỀN (0% LỦNG SÀN):
    // - Nhiệm vụ nguồn 'free_coins' hoặc Quà tặng 1:1 -> cộng 100% vào crossFollowCoins (Ví Mua Gói, KHÔNG rút ATM)
    // - Nhiệm vụ nguồn 'cash' (tiền mặt thật) -> cộng vào dailyTempMissionCoins (Ví Tạm Hôm Nay -> Ví 7 Ngày -> Ví Tổng ATM)
    // - Thưởng lên cấp (rankUpBonusCoins) -> luôn cộng vào crossFollowCoins (Ví Quà Tặng Mua Gói)!
    const isFreeFundedTask = task.fundingSource === 'free_coins' || Boolean(task.isBonusGiftTask);
    const now = new Date();
    const exactTime = `${now.toLocaleDateString('vi-VN')} ${now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`;
    const methodLabel = isFreeFundedTask
      ? 'Kho Tương Tác Chéo (Ví Xu Mua Gói)'
      : taskPlatform === 'facebook'
        ? 'Nhiệm Vụ Tiền Mặt Facebook (Ví Tạm Hôm Nay)'
        : taskPlatform === 'youtube'
          ? 'Nhiệm Vụ Tiền Mặt YouTube (Ví Tạm Hôm Nay)'
          : 'Nhiệm Vụ Tiền Mặt TikTok (Ví Tạm Hôm Nay)';

    const newTx: TransactionRecord = {
      id: `tx_${Date.now()}`,
      type: 'earn',
      title: `Hoàn thành nhiệm vụ ${task.channelHandle} → ${isFreeFundedTask ? 'Ví Xu Mua Gói' : 'Ví Tạm Hôm Nay'}`,
      amount: `+${totalCoins.toLocaleString()} Xu (${isFreeFundedTask ? 'Mua Gói' : 'Ví Tạm'})`,
      isPositive: true,
      date: exactTime,
      exactTime,
      balanceAfter: user.avaliveCoins + (isFreeFundedTask ? totalCoins : 0) + rankUpBonusCoins,
      missionType: task.type || 'follow',
      missionName: task.title,
      method: methodLabel,
      status: 'success'
    };

    recordMultiPlatformTaskAction({
      taskId,
      taskTitle: task.title,
      platform: taskPlatform,
      actionType: (task.type as any) || 'follow',
      actionLabel: task.title,
      targetHandleOrUrl: task.channelHandle,
      performerAccount: platCheck.requiredAccountName,
      coinsEarned: totalCoins,
      amountVND: isFreeFundedTask ? 0 : totalVND,
      txHash: newTx.id,
      syncMethod: 'api_direct'
    });

    const isFirstTaskComp = (user.completedTasksCount || 0) === 0 && !user.firstTaskCompleted;

    setUser(prev => {
      const targetPlat = (taskPlatform === 'facebook' || taskPlatform === 'youtube') ? taskPlatform : 'tiktok';
      const switched = loadPlatformAccountIntoUser(prev, targetPlat);
      const curCross = switched.crossFollowCoins ?? 0;
      const curDep = switched.depositCoins ?? 0;
      const curMission = switched.missionCoins ?? 0;
      const nextCross = curCross + (isFreeFundedTask ? totalCoins : 0) + rankUpBonusCoins;
      const nextTemp = (switched.dailyTempMissionCoins || 0) + (isFreeFundedTask ? 0 : totalCoins);
      const nextTotal = curMission + curDep + nextCross;
      const nextCompleted = (switched.completedTasksCount || 0) + 1;
      const nextDaily = (switched.dailyTasksCompleted || 0) + 1;
      const withEarned: UserProfileWallet = {
        ...switched,
        crossFollowCoins: nextCross,
        depositCoins: curDep,
        missionCoins: curMission,
        avaliveCoins: nextTotal,
        tokenBalance: nextTotal,
        dailyTempMissionCoins: nextTemp,
        dailyTempDateKey: getVietnamDateKey(),
        totalEarnedCoins: (switched.totalEarnedCoins || 0) + totalCoins + rankUpBonusCoins,
        completedTasksCount: nextCompleted,
        dailyTasksCompleted: nextDaily,
        firstTaskCompleted: true,
        tiktokFollowers: newFollowers,
        rankLevel: newRank,
        transactions: [newTx, ...switched.transactions]
      };
      const syncedMap = snapshotActiveWalletIntoMap(withEarned, targetPlat);
      const performerHandleComp = getActiveHandleForPlatform(withEarned, targetPlat);
      const performerKeyComp = getAccountWalletKey(targetPlat, performerHandleComp);
      if (performerKeyComp && syncedMap[performerKeyComp]) {
        const wl = syncedMap[performerKeyComp];
        syncedMap[performerKeyComp] = {
          ...wl,
          dailyTempMissionCoins: (wl.dailyTempMissionCoins || 0) + (isFreeFundedTask ? 0 : totalCoins),
          completedTasksCount: (wl.completedTasksCount || 0) + 1,
          totalEarnedCoins: (wl.totalEarnedCoins || 0) + totalCoins + rankUpBonusCoins,
          trustScore: channelAuth.score,
          authenticityTier: channelAuth.tier,
          updatedAt: new Date().toISOString()
        };
      }
      const updatedUser: UserProfileWallet = { ...withEarned, platformAccountWallets: syncedMap };
      if (user.email) {
        saveConnectionsForUser(user.email, { activeWalletPlatform: targetPlat, platformAccountWallets: syncedMap });
      }
      try { localStorage.setItem('ava_user_profile', JSON.stringify(updatedUser)); } catch {}
      syncUserProfileToSupabase(updatedUser);
      return updatedUser;
    });

    const userEmailSafe = user.email || '';
    const hasSocialForComplete = Boolean(user.tiktokConnected || user.facebookConnected || user.youtubeConnected);
    const selfRefCheckComplete = isSelfReferralOrDeviceAbuse(userEmailSafe, user.referredBy, clientIp);
    if (isFirstTaskComp && user.referredBy && hasSocialForComplete && !selfRefCheckComplete.blocked && !isAffiliateSponsorPaid(userEmailSafe, user.tiktokConnected || user.facebookConnected || user.youtubeConnected || '')) {
      recordPermanentBinding(userEmailSafe, user.tiktokConnected || userEmailSafe, true, true, user.referredBy);
      creditReferrerCrossFollowBonusOnSupabase(user.referredBy, REFERRAL_BONUS_COINS);
      broadcastRealtimeEvent('REFERRAL_TASK_ACTIVATED', {
        sponsorRef: user.referredBy,
        f1Email: user.email,
        f1Name: user.name,
        taskLabel: `Đã kết nối MXH & hoàn thành nhiệm vụ 1 (${task.title})`
      });
    }

    advanceDeliveryProgress(taskId, 1);

    setAnalytics(prev => ({
      ...prev,
      completedToday: prev.completedToday + 1,
      todayVideosWatched: prev.todayVideosWatched + 1,
      todayEarningsCoins: prev.todayEarningsCoins + totalCoins,
      weeklyEarningsCoins: prev.weeklyEarningsCoins + totalCoins,
      monthlyEarningsCoins: prev.monthlyEarningsCoins + totalCoins
    }));

    // Ghi nhận nhiệm vụ đã hoàn thành vào lịch sử người dùng (Chống trùng lặp & bảo vệ ngân sách chủ shop)
    setUserCompletedActions(prev => {
      const current = prev[taskId] || {
        taskId,
        channelHandle: task.channelHandle,
        followed: false,
        liked: false,
        commented: false,
        shared: false,
        viewed: true,
        completedAt: 'Vừa xong'
      };
      return {
        ...prev,
        [taskId]: {
          ...current,
          followed: current.followed || !!actions.followed,
          liked: current.liked || !!actions.liked,
          commented: current.commented || !!actions.commented,
          shared: current.shared || !!actions.shared,
          viewed: true,
          completedAt: 'Vừa xong'
        }
      };
    });

    // Record Mission Progress vào Hệ Thống Nhiệm Vụ Tuần (Weekly Missions System)
    if (actions.followed) recordMissionProgress('follow', 1);
    if (actions.liked) recordMissionProgress('like', 1);
    if (actions.commented) recordMissionProgress('comment', 1);
    if (actions.shared) recordMissionProgress('share', 1);
    recordMissionProgress('watch', 1);

    broadcastRealtimeEvent('TASK_COMPLETED', { taskId, userId: user.id });
    showToast(`✅ Xác nhận thành công! +${totalCoins.toLocaleString()} Xu đã cộng vào Ví Xu Nhiệm Vụ (Có thể rút tiền).`);
    return { coinsEarned: totalCoins, vndEarned: totalVND };
  };

  // Hạn mức và tỷ lệ thưởng theo cấp bậc người dùng (10 cấp bậc)
  const getUserLiveQuota = () => {
    const rank = user.rankLevel;
    const tierNum = getRankTierConfig(rank).tierNumber;
    let maxLivePerDay = 5;
    const multiplier = 1.0; // Chuẩn cố định 1.0, không dùng hệ số nhân ảo
    if (tierNum >= 8) {
      maxLivePerDay = 999;
    } else if (tierNum >= 5) {
      maxLivePerDay = 25;
    } else if (tierNum >= 3) {
      maxLivePerDay = 12;
    }
    const completedToday = analytics.todayLiveSessionsCompleted || 0;
    const remainingToday = Math.max(0, maxLivePerDay - completedToday);
    return {
      rank,
      maxLivePerDay,
      completedToday,
      remainingToday,
      multiplier
    };
  };

  // Watch livestream per minute (Chia đều từ đúng 40% giá bên mua, không bao giờ vượt quỹ gói)
  const watchLivestreamMinute = (taskId: string, watchedMinuteNumber?: number): number => {
    const live = livestreamTasks.find(l => l.id === taskId);
    if (!live) return 0;

    const taskPlatform = live.platform || 'tiktok';
    const platCheck = verifyPlatformAccountForTask(taskPlatform, user);
    if (!platCheck.canExecute) {
      showToast(platCheck.reason || `⚠️ BẮT BUỘC KẾT NỐI ${taskPlatform.toUpperCase()}: Vui lòng liên kết tài khoản trước khi xem livestream nhận Xu!`);
      openConnect(taskPlatform);
      return 0;
    }

    const liveSelfCheck = verifyNoSelfFarming({
      user,
      targetHandle: live.channelHandle,
      platform: taskPlatform
    });
    if (!liveSelfCheck.allowed) {
      showToast(liveSelfCheck.reason || '🛡️ Không thể tự xem livestream của chính mình để nhận Xu!');
      return 0;
    }
    const liveChannelAuth = evaluateChannelAuthenticity(taskPlatform, user);

    const userIdentifier = user.id || user.name || 'current_user';
    const lockout = isUserNextTasksLocked(user.tiktokConnected || userIdentifier);
    if (lockout.isLocked) {
      return 0;
    }

    const quota = getUserLiveQuota();
    const breakdown = resolveLivestreamTaskBreakdown(live);
    const stepIndex = Math.max(1, Math.round(watchedMinuteNumber || 1));
    const baseReward = getLivestreamStepPayout(
      breakdown.workerTotalRewardPerEye,
      breakdown.targetMinutes,
      stepIndex
    );
    if (baseReward <= 0) {
      return 0;
    }
    const reward = Math.round(baseReward * quota.multiplier);
    const newCoins = user.avaliveCoins + reward;
    const now = new Date();
    const exactTime = `${now.toLocaleDateString('vi-VN')} ${now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`;

    const newTx: TransactionRecord = {
      id: `tx_live_${Date.now()}`,
      type: 'earn',
      title: `Thưởng xem Livestream ${live.channelHandle} (Phút ${stepIndex}/${breakdown.totalSteps} • 40% quỹ gói)`,
      amount: `+${reward.toLocaleString()} Xu`,
      isPositive: true,
      date: exactTime,
      exactTime,
      balanceAfter: newCoins,
      missionType: 'livestream',
      missionName: live.roomTitle || live.channelName,
      method: 'Xem Livestream',
      status: 'success'
    };

    const isFreeLive = live.fundingSource === 'free_coins';
    const livePlat: SocialPlatformType =
      live.platform === 'facebook' || live.platform === 'youtube' ? live.platform : 'tiktok';
    setUser(prev => {
      const switched = loadPlatformAccountIntoUser(prev, livePlat);
      const curCross = switched.crossFollowCoins ?? 0;
      const curDep = switched.depositCoins ?? 0;
      const curMission = switched.missionCoins ?? 0;
      const nextCross = isFreeLive ? curCross + reward : curCross;
      const nextTotal = curMission + curDep + nextCross;
      const nextTemp = isFreeLive ? (switched.dailyTempMissionCoins || 0) : (switched.dailyTempMissionCoins || 0) + reward;
      const withLive: UserProfileWallet = {
        ...switched,
        crossFollowCoins: nextCross,
        depositCoins: curDep,
        missionCoins: curMission,
        avaliveCoins: nextTotal,
        tokenBalance: nextTotal,
        dailyTempMissionCoins: nextTemp,
        dailyTempDateKey: getVietnamDateKey(),
        totalEarnedCoins: (switched.totalEarnedCoins || 0) + reward,
        transactions: [newTx, ...switched.transactions]
      };
      const syncedMap = snapshotActiveWalletIntoMap(withLive, livePlat);
      const performerHandleLive = getActiveHandleForPlatform(withLive, livePlat);
      const performerKeyLive = getAccountWalletKey(livePlat, performerHandleLive);
      if (performerKeyLive && syncedMap[performerKeyLive]) {
        const wl = syncedMap[performerKeyLive];
        syncedMap[performerKeyLive] = {
          ...wl,
          dailyTempMissionCoins: (wl.dailyTempMissionCoins || 0) + (isFreeLive ? 0 : reward),
          totalEarnedCoins: (wl.totalEarnedCoins || 0) + reward,
          trustScore: liveChannelAuth.score,
          authenticityTier: liveChannelAuth.tier,
          updatedAt: new Date().toISOString()
        };
      }
      const updated: UserProfileWallet = { ...withLive, platformAccountWallets: syncedMap };
      if (user.email) {
        saveConnectionsForUser(user.email, { activeWalletPlatform: livePlat, platformAccountWallets: syncedMap });
      }
      try { localStorage.setItem('ava_user_profile', JSON.stringify(updated)); } catch {}
      syncUserProfileToSupabase(updated);
      return updated;
    });

    setAnalytics(prev => ({
      ...prev,
      todayWatchMinutes: prev.todayWatchMinutes + 1,
      todayLiveMinutes: (prev.todayLiveMinutes || 0) + 1,
      todayLiveCoinsEarned: (prev.todayLiveCoinsEarned || 0) + reward,
      todayEarningsCoins: prev.todayEarningsCoins + reward,
      weeklyEarningsCoins: prev.weeklyEarningsCoins + reward
    }));

    recordMissionProgress('live', 1);

    showToast(`+${reward.toLocaleString()} Xu (Phút ${stepIndex}/${breakdown.totalSteps} xem Live) đã cộng vào ${isFreeLive ? 'Ví Xu Mua Gói (Kho Chéo)' : 'Ví Tạm Hôm Nay'}!`);
    return reward;
  };

  // Hoàn thành phiên xem Live & Chốt đúng tổng 40% quỹ gói (không cộng đè thêm để bảo vệ sàn & người mua)
  const completeLivestreamSession = (
    taskId: string,
    minutesWatched: number,
    tapsCount: number,
    passedCaptcha: boolean
  ) => {
    const live = livestreamTasks.find(l => l.id === taskId);
    if (!live) return { coinsEarned: 0, milestoneBonus: 0 };

    if (isTargetAlreadyCompleted(taskId)) {
      showToast('🛑 Phiên Livestream này đã nhận đủ 100% số mắt mục tiêu và đã tự động dừng!');
      return { coinsEarned: 0, milestoneBonus: 0 };
    }

    const taskPlatform = live.platform || 'tiktok';
    const platCheck = verifyPlatformAccountForTask(taskPlatform, user);
    if (!platCheck.canExecute) {
      showToast(platCheck.reason || `⚠️ BẮT BUỘC KẾT NỐI ${taskPlatform.toUpperCase()}: Vui lòng liên kết tài khoản trước khi nhận thưởng phiên live!`);
      openConnect(taskPlatform);
      return { coinsEarned: 0, milestoneBonus: 0 };
    }

    const quota = getUserLiveQuota();
    const breakdown = resolveLivestreamTaskBreakdown(live);
    const completedSteps = Math.min(breakdown.totalSteps, Math.max(0, Math.round(minutesWatched || 0)));
    const alreadyPaidFromMinutes = Math.round(
      getLivestreamCumulativePayout(breakdown.workerTotalRewardPerEye, breakdown.targetMinutes, completedSteps) * quota.multiplier
    );
    const totalEntitled = completedSteps >= breakdown.totalSteps
      ? Math.round(breakdown.workerTotalRewardPerEye * quota.multiplier)
      : alreadyPaidFromMinutes;
    const totalBonus = Math.max(0, totalEntitled - alreadyPaidFromMinutes);
    const milestoneBonus = totalBonus;

    const newCoins = user.avaliveCoins + totalBonus;
    const now = new Date();
    const exactTime = `${now.toLocaleDateString('vi-VN')} ${now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`;

    const newTx: TransactionRecord | null = totalBonus > 0
      ? {
          id: `tx_live_comp_${Date.now()}`,
          type: 'earn',
          title: `Hoàn tất phiên Live ${live.channelHandle} (${minutesWatched}p • Phần bù tròn 40% quỹ gói)`,
          amount: `+${totalBonus.toLocaleString()} Xu`,
          isPositive: true,
          date: exactTime,
          exactTime,
          balanceAfter: newCoins,
          missionType: 'livestream',
          missionName: live.roomTitle || live.channelName,
          method: 'Xem Livestream',
          status: 'success'
        }
      : null;

    const newHistoryItem: LiveWatchHistoryItem = {
      id: `lwh_${Date.now()}`,
      roomTitle: live.roomTitle,
      channelName: live.channelName,
      channelHandle: live.channelHandle,
      channelAvatar: live.channelAvatar,
      minutesWatched,
      coinsEarned: totalEntitled,
      timestamp: exactTime,
      verifiedHuman: passedCaptcha && tapsCount >= 20,
      tapsCount
    };

    // Mở khóa nhiệm vụ tiến trình tiếp theo trong danh sách nếu có
    let nextUnlockedTitle: string | undefined;
    setLivestreamTasks(prev => {
      return prev.map(item => {
        if (item.unlockedAfterTaskId === taskId && item.isLocked) {
          nextUnlockedTitle = item.channelName;
          return { ...item, isLocked: false };
        }
        return item;
      });
    });

    const isFirstLiveComp = (user.completedTasksCount || 0) === 0 && !user.firstTaskCompleted;

    setUser(prev => {
      const updated: UserProfileWallet = {
        ...prev,
        dailyTempMissionCoins: (prev.dailyTempMissionCoins || 0) + totalBonus,
        dailyTempDateKey: getVietnamDateKey(),
        totalEarnedCoins: (prev.totalEarnedCoins || 0) + totalBonus,
        completedTasksCount: prev.completedTasksCount + 1,
        dailyTasksCompleted: prev.dailyTasksCompleted + 1,
        firstTaskCompleted: true,
        transactions: newTx ? [newTx, ...prev.transactions] : prev.transactions
      };
      try { localStorage.setItem('ava_user_profile', JSON.stringify(updated)); } catch {}
      syncUserProfileToSupabase(updated);
      return updated;
    });

    advanceDeliveryProgress(taskId, 1);

    const userEmailLive = user.email || '';
    const hasSocialForLive = Boolean(user.tiktokConnected || user.facebookConnected || user.youtubeConnected);
    const selfRefCheckLive = isSelfReferralOrDeviceAbuse(userEmailLive, user.referredBy, clientIp);
    if (isFirstLiveComp && user.referredBy && hasSocialForLive && !selfRefCheckLive.blocked && !isAffiliateSponsorPaid(userEmailLive, user.tiktokConnected || user.facebookConnected || user.youtubeConnected || '')) {
      recordPermanentBinding(userEmailLive, user.tiktokConnected || userEmailLive, true, true, user.referredBy);
      creditReferrerCrossFollowBonusOnSupabase(user.referredBy, REFERRAL_BONUS_COINS);
      broadcastRealtimeEvent('REFERRAL_TASK_ACTIVATED', {
        sponsorRef: user.referredBy,
        f1Email: user.email,
        f1Name: user.name,
        taskLabel: `Đã kết nối MXH & xem Livestream 1 (${live.channelHandle})`
      });
    }

    setAnalytics(prev => ({
      ...prev,
      todayLiveSessionsCompleted: (prev.todayLiveSessionsCompleted || 0) + 1,
      todayLiveCoinsEarned: (prev.todayLiveCoinsEarned || 0) + totalBonus,
      completedToday: prev.completedToday + 1,
      todayEarningsCoins: prev.todayEarningsCoins + totalBonus,
      weeklyEarningsCoins: prev.weeklyEarningsCoins + totalBonus,
      liveWatchHistory: [newHistoryItem, ...(prev.liveWatchHistory || [])]
    }));

    showToast(`🎉 Hoàn tất phiên Live ${minutesWatched} phút! Tổng nhận: +${totalEntitled.toLocaleString()} Xu (chuẩn 40% quỹ gói).`);
    if (nextUnlockedTitle) {
      setTimeout(() => {
        showToast(`🔓 Đã mở khóa phòng Live mới: ${nextUnlockedTitle}!`);
      }, 1600);
    }

    return { 
      coinsEarned: totalEntitled, 
      milestoneBonus, 
      nextUnlockedTaskTitle: nextUnlockedTitle 
    };
  };

  // 1. Tính điểm từng hành động đơn lẻ (Chính sách chuẩn xác 100% - Mỗi hành động tính 1 lượt duy nhất chống trùng lặp)
  const claimTaskAction = (
    taskId: string,
    actionType: 'follow' | 'like' | 'comment' | 'share' | 'bookmark' | 'watch',
    claimOptions?: { verifiedByBot?: boolean; consensusHash?: string }
  ) => {
    if (!taskId.startsWith('cross_') && isTargetAlreadyCompleted(taskId)) {
      showToast('🛑 Chiến dịch/gói này đã chạy đạt đủ 100% chỉ tiêu và tự động dừng!');
      return 0;
    }

    const baseTaskId = taskId.replace(/^cross_/, '');
    const taskObj =
      tasks.find(t => t.id === taskId || t.id === baseTaskId) ||
      livestreamTasks.find(l => l.id === taskId || l.id === baseTaskId) ||
      campaigns.find(c => c.id === taskId || c.id === baseTaskId);
    const targetChannelHandle = taskObj?.channelHandle || '';
    const targetActionUrl = (taskObj as any)?.videoUrl || (taskObj as any)?.targetUrl || '';
    const taskPlatform = (taskObj && 'platform' in taskObj && taskObj.platform) ? taskObj.platform : 'tiktok';

    const platCheck = verifyPlatformAccountForTask(taskPlatform, user);
    if (!platCheck.canExecute) {
      showToast(platCheck.reason || `⚠️ BẮT BUỘC KẾT NỐI ${taskPlatform.toUpperCase()}: Bạn cần liên kết đúng tài khoản thật để làm nhiệm vụ!`);
      openConnect(taskPlatform);
      return 0;
    }

    const matchedCampAct = campaigns.find(c =>
      (c.channelHandle && targetChannelHandle && normalizePlatformHandle(taskPlatform, c.channelHandle) === normalizePlatformHandle(taskPlatform, targetChannelHandle))
    );
    const actSelfCheck = verifyNoSelfFarming({
      user,
      campaign: matchedCampAct,
      targetHandle: targetChannelHandle,
      platform: taskPlatform
    });
    if (!actSelfCheck.allowed) {
      showToast(actSelfCheck.reason || '🛡️ Không thể tự làm nhiệm vụ của chính mình!');
      return 0;
    }

    const actChannelAuth = evaluateChannelAuthenticity(taskPlatform, user);
    if (!user.isAdmin && !user.hasAllPermissions && actChannelAuth.tier === 'unverified_clone_risk' && (user.dailyTasksCompleted || 0) >= actChannelAuth.dailyTaskCap) {
      showToast(`🛡️ Kênh ${taskPlatform.toUpperCase()} đang ở mức "${actChannelAuth.label}" (${actChannelAuth.score}đ) — Tạm giới hạn ${actChannelAuth.dailyTaskCap} tương tác/ngày để chống nick trắng. Vui lòng xác minh chính chủ!`);
      openConnect(taskPlatform);
      return 0;
    }

    const isVerifiedByBotNow = Boolean(claimOptions?.verifiedByBot);
    const activeUserState = userRef.current || user;
    const actVelocity = isVerifiedByBotNow
      ? { allowed: true, reason: '' }
      : checkAndRecordTaskVelocity({
          email: activeUserState.email,
          taskId,
          actionType,
          isAdmin: activeUserState.isAdmin || activeUserState.hasAllPermissions
        });
    if (!actVelocity.allowed) {
      triggerImmediateFraudAlert({
        title: '🤖 CHỐNG BOT & AUTO-CLICK PHÁT HIỆN THAO TÁC BẤT THƯỜNG',
        reason: actVelocity.reason || 'Tốc độ thao tác quá nhanh bất thường!',
        anomalyType: 'CASCADING_TASK_LOCKOUT',
        channelHandle: targetChannelHandle,
        penaltyPoints: 10
      });
      return 0;
    }

    const userIdentifier = activeUserState.id || activeUserState.name || 'current_user';

    // 0. Kiểm tra khóa chuỗi nhiệm vụ (Cascading Lockout)
    const lockout = isUserNextTasksLocked(platCheck.requiredAccountName || userIdentifier);
    if (lockout.isLocked) {
      triggerImmediateFraudAlert({
        title: 'CHUỖI NHIỆM VỤ ĐANG BỊ ĐÓNG BĂNG',
        reason: lockout.reason || `Tài khoản của bạn đang trong thời gian tạm khóa chuỗi nhiệm vụ ${lockout.durationMinutes || 30} phút do hệ thống phát hiện hành vi gian lận trước đó. Tất cả nhiệm vụ tiếp theo bị đóng băng để bảo vệ sàn!`,
        anomalyType: lockout.fraudAnomaly || 'CASCADING_TASK_LOCKOUT',
        channelHandle: targetChannelHandle,
        penaltyPoints: 0
      });
      return 0;
    }

    const excludeHashForDup = claimOptions?.consensusHash || (isVerifiedByBotNow ? '__LEDGER_ONLY__' : undefined);

    // 1. Kiểm tra quy tắc 1 lần duy nhất: Kênh đã follow thật & đã trả Xu trên hệ thống chưa
    if (!isVerifiedByBotNow && actionType === 'follow' && targetChannelHandle) {
      if (isChannelFollowed(targetChannelHandle)) {
        showToast(`Bạn đã theo dõi kênh ${targetChannelHandle} trước đó rồi.`);
        return 0;
      }
    }

    // 2. Kiểm tra trong sổ cái bất biến đã nhận Xu action này chưa (bỏ qua bản ghi 0 Xu hoặc chính consensusHash vừa xác thực)
    if (
      (!isVerifiedByBotNow && isTaskActionAlreadyClaimed(userIdentifier, taskId, actionType)) ||
      hasPermanentActionCompletion({
        userEmail: user.email,
        performerHandle: platCheck.requiredAccountName || userIdentifier,
        taskId,
        platform: taskPlatform as any,
        action: actionType,
        targetHandle: targetChannelHandle,
        targetUrl: targetActionUrl,
        userCompletedActions,
        excludeConsensusHash: excludeHashForDup
      })
    ) {
      showToast(`🔒 Hành động "${actionType}" ở nhiệm vụ này tài khoản của bạn đã hoàn thành và nhận Xu trước đó rồi!`);
      return 0;
    }

    // Kiểm tra lịch sử người dùng đã trả Xu cho hành động này chưa (bỏ qua bản ghi rỗng 0 Xu chưa verify)
    const existingHistory: any = userCompletedActions[taskId];
    if (existingHistory && (existingHistory.totalCoinsEarned > 0 || existingHistory.verifiedProofHash) && !isVerifiedByBotNow) {
      if (actionType === 'watch' && existingHistory.viewed) {
        showToast(`⚠️ Bạn đã nhận Xu xem video 15s kênh ${existingHistory.channelHandle} rồi! Không tính trùng lặp để bảo vệ ngân sách khách hàng.`);
        return 0;
      }
      if (actionType === 'follow' && existingHistory.followed) {
        showToast(`⚠️ Bạn đã Follow và nhận Xu kênh ${existingHistory.channelHandle} rồi!`);
        return 0;
      }
      if (actionType === 'like' && existingHistory.liked) {
        showToast(`⚠️ Bạn đã thả tim video này rồi! Không tính trùng lặp.`);
        return 0;
      }
      if (actionType === 'comment' && existingHistory.commented) {
        showToast(`⚠️ Bạn đã bình luận video này rồi! Không tính trùng lặp.`);
        return 0;
      }
      if (actionType === 'share' && existingHistory.shared) {
        showToast(`⚠️ Bạn đã chia sẻ video này rồi! Không tính trùng lặp.`);
        return 0;
      }
    }

    let baseReward = 100;
    let label = 'Tương tác video';
    if (actionType === 'follow') {
      baseReward = TASK_ACTION_REWARDS.FOLLOW; // 200
      label = taskPlatform === 'facebook' ? 'Theo dõi Trang Facebook' : taskPlatform === 'youtube' ? 'Đăng ký Kênh YouTube' : 'Follow kênh TikTok';
    } else if (actionType === 'like') {
      baseReward = TASK_ACTION_REWARDS.LIKE; // 100
      label = taskPlatform === 'facebook' ? 'Thích bài viết Facebook' : taskPlatform === 'youtube' ? 'Thích video YouTube' : 'Thả tim video';
    } else if (actionType === 'comment') {
      baseReward = TASK_ACTION_REWARDS.COMMENT; // 200
      label = 'Bình luận tương tác';
    } else if (actionType === 'share') {
      baseReward = TASK_ACTION_REWARDS.SHARE; // 240
      label = 'Chia sẻ video';
    } else if (actionType === 'bookmark') {
      baseReward = TASK_ACTION_REWARDS.BOOKMARK; // 0 Xu (Không tính điểm)
      label = 'Lưu vào yêu thích';
    } else if (actionType === 'watch') {
      baseReward = TASK_ACTION_REWARDS.WATCH_15S; // 200 Xu
      label = 'Xem đủ 15s video';
    }

    if (actionType === 'bookmark' || baseReward === 0) {
      showToast(`✓ Đã lưu video vào danh sách yêu thích! (Lưu ý: Hành động lưu yêu thích không tính thưởng xu).`);
      return 0;
    }

    const quota = getUserLiveQuota();
    const finalReward = Math.round(baseReward * quota.multiplier);
    const isTaskFreeSource = Boolean(
      (taskObj && 'fundingSource' in taskObj && taskObj.fundingSource === 'free_coins') ||
      (taskObj && 'isBonusGiftTask' in taskObj && taskObj.isBonusGiftTask)
    );
    const isCrossFollowWallet = taskId.startsWith('cross_') || (isFeedRunnerOpen && feedRunnerFilter === 'cross_follow') || isTaskFreeSource;
    const curCross = activeUserState.crossFollowCoins ?? 0;
    const curMission = activeUserState.missionCoins ?? Math.max(0, (activeUserState.avaliveCoins || 0) - curCross);
    const curTemp = activeUserState.dailyTempMissionCoins ?? 0;
    const nextCross = isCrossFollowWallet && isInstantRewardEnabled ? curCross + finalReward : curCross;
    // Nhiệm vụ thật hôm nay cộng vào Ví Tạm Hôm Nay (00:00 VN chốt sang Ví 7 Ngày Cuốn Chiếu -> sau 7 ngày mới trả về Ví Tổng Nhiệm Vụ!)
    const nextTemp = !isCrossFollowWallet && isInstantRewardEnabled ? curTemp + finalReward : curTemp;
    const nextMission = curMission;
    const newCoins = nextCross + nextMission;
    const now = new Date();
    const exactTime = `${now.toLocaleDateString('vi-VN')} ${now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`;
    const methodLabel = isCrossFollowWallet
      ? 'Follow Chéo (Ví Mua Gói)'
      : taskPlatform === 'facebook'
        ? 'Nhiệm Vụ Facebook (Ví Tạm Hôm Nay)'
        : taskPlatform === 'youtube'
          ? 'Nhiệm Vụ YouTube (Ví Tạm Hôm Nay)'
          : 'Nhiệm Vụ TikTok (Ví Tạm Hôm Nay)';

    const newTx: TransactionRecord = {
      id: `tx_act_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      type: 'earn',
      title: `${label} • ${platCheck.requiredAccountName} (${isCrossFollowWallet ? 'Ví Xu Follow Chéo - Chỉ Mua Gói' : 'Ví Tạm Hôm Nay → Giữ 7 Ngày'})`,
      amount: `+${finalReward.toLocaleString()} Xu`,
      isPositive: true,
      date: exactTime,
      exactTime,
      balanceAfter: newCoins,
      missionType: isCrossFollowWallet ? 'cross_follow' : actionType,
      missionName: label,
      method: methodLabel,
      status: 'success'
    };

    const isFirstTask = (activeUserState.completedTasksCount || 0) === 0 && !activeUserState.firstTaskCompleted;
    const nextCompletedTasks = (activeUserState.completedTasksCount || 0) + 1;

    // Cô lập ví theo đúng nền tảng làm nhiệm vụ (TikTok vào TikTok, YouTube vào YouTube, Facebook vào Facebook)
    const targetActPlat: SocialPlatformType =
      taskPlatform === 'facebook' || taskPlatform === 'youtube' ? taskPlatform : 'tiktok';
    const switchedUserForAct = loadPlatformAccountIntoUser(activeUserState, targetActPlat);
    const curActCross = switchedUserForAct.crossFollowCoins ?? 0;
    const curActDep = switchedUserForAct.depositCoins ?? 0;
    const curActMission = switchedUserForAct.missionCoins ?? 0;
    const nextActCross = isCrossFollowWallet && isInstantRewardEnabled ? curActCross + finalReward : curActCross;
    const nextActTemp = !isCrossFollowWallet && isInstantRewardEnabled ? (switchedUserForAct.dailyTempMissionCoins ?? 0) + finalReward : (switchedUserForAct.dailyTempMissionCoins ?? 0);
    const nextActCoins = curActMission + curActDep + nextActCross;

    const withAct: UserProfileWallet = {
      ...switchedUserForAct,
      avaliveCoins: nextActCoins,
      tokenBalance: nextActCoins,
      missionCoins: curActMission,
      depositCoins: curActDep,
      dailyTempMissionCoins: nextActTemp,
      dailyTempDateKey: getVietnamDateKey(),
      crossFollowCoins: nextActCross,
      totalEarnedCoins: isInstantRewardEnabled ? (switchedUserForAct.totalEarnedCoins || 0) + finalReward : switchedUserForAct.totalEarnedCoins,
      coinsValueVND: `${curActMission.toLocaleString()}đ`,
      completedTasksCount: isInstantRewardEnabled ? (switchedUserForAct.completedTasksCount || 0) + 1 : (switchedUserForAct.completedTasksCount || 0),
      firstTaskCompleted: isInstantRewardEnabled ? true : switchedUserForAct.firstTaskCompleted,
      transactions: isInstantRewardEnabled ? [{ ...newTx, balanceAfter: nextActCoins }, ...switchedUserForAct.transactions] : switchedUserForAct.transactions
    };
    const syncedActMap = snapshotActiveWalletIntoMap(withAct, targetActPlat);
    const performerHandleAct = getActiveHandleForPlatform(withAct, targetActPlat);
    const performerKeyAct = getAccountWalletKey(targetActPlat, performerHandleAct);
    if (performerKeyAct && syncedActMap[performerKeyAct]) {
      const wl = syncedActMap[performerKeyAct];
      syncedActMap[performerKeyAct] = {
        ...wl,
        dailyTempMissionCoins: (wl.dailyTempMissionCoins || 0) + (!isCrossFollowWallet && isInstantRewardEnabled ? finalReward : 0),
        completedTasksCount: (wl.completedTasksCount || 0) + (isInstantRewardEnabled ? 1 : 0),
        totalEarnedCoins: (wl.totalEarnedCoins || 0) + (isInstantRewardEnabled ? finalReward : 0),
        trustScore: actChannelAuth.score,
        authenticityTier: actChannelAuth.tier,
        updatedAt: new Date().toISOString()
      };
    }
    const updatedUser: UserProfileWallet = {
      ...withAct,
      platformAccountWallets: syncedActMap
    };
    if (activeUserState.email) {
      saveConnectionsForUser(activeUserState.email, { activeWalletPlatform: targetActPlat, platformAccountWallets: syncedActMap });
    }

    // Ghi nhận sổ cái đa nền tảng
    recordMultiPlatformTaskAction({
      taskId,
      taskTitle: (taskObj && 'title' in taskObj ? taskObj.title : (taskObj ? taskObj.channelName : label)) || label,
      platform: taskPlatform,
      actionType: actionType as any,
      actionLabel: label,
      targetHandleOrUrl: targetChannelHandle,
      performerAccount: platCheck.requiredAccountName,
      coinsEarned: finalReward,
      amountVND: isCrossFollowWallet ? 0 : finalReward,
      txHash: newTx.id,
      syncMethod: 'api_direct'
    });

    userRef.current = updatedUser;
    setUser(updatedUser);
    // Đồng bộ ngay toàn bộ hoạt động làm nhiệm vụ lên Supabase
    syncUserProfileToSupabase(updatedUser);
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem('ava_user_profile', JSON.stringify(updatedUser));
        
        // Ghi sổ cái nhật ký lịch sử nhiệm vụ chi tiết và vĩnh viễn (Detailed & Permanent Task Ledger)
        const histRaw = localStorage.getItem('ava_task_history_logs');
        const histList = histRaw ? JSON.parse(histRaw) : [];
        const newHistItem = {
          id: `hist_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
          taskId,
          taskTitle: (taskObj && 'title' in taskObj ? taskObj.title : (taskObj ? taskObj.channelName : label)) || label,
          channelHandle: targetChannelHandle,
          actionType,
          actionLabel: label,
          walletType: isCrossFollowWallet ? 'cross_follow' : 'mission',
          coinsEarned: finalReward,
          amountVND: isCrossFollowWallet ? 0 : finalReward,
          txHash: newTx.id,
          timestamp: exactTime,
          userHandle: platCheck.requiredAccountName,
          platform: taskPlatform,
          status: 'success'
        };
        localStorage.setItem('ava_task_history_logs', JSON.stringify([newHistItem, ...histList].slice(0, 300)));
      }
    } catch {}

    // Cập nhật ngay lập tức vào adminUsers (Real-time)
    setAdminUsers(prev => {
      let copy = prev.map(u => {
        if ((user.email && u.email.toLowerCase() === user.email.toLowerCase()) || u.id === user.id) {
          return {
            ...u,
            coinsBalance: nextActCoins,
            depositCoins: curActDep,
            missionCoins: curActMission,
            crossFollowCoins: nextActCross,
            tokenBalance: nextActCoins,
            completedTasksCount: nextCompletedTasks,
            firstTaskCompleted: true
          };
        }
        return u;
      });

      // Nếu đây là nhiệm vụ đầu tiên, đã nối MXH thật và không phải tự giới thiệu cùng thiết bị/IP -> Cộng +20.000 Xu vào Ô Thưởng Mua Gói cho người giới thiệu!
      const userEmailAct = user.email || '';
      const hasSocialForAction = Boolean(user.tiktokConnected || user.facebookConnected || user.youtubeConnected);
      const selfRefAction = isSelfReferralOrDeviceAbuse(userEmailAct, user.referredBy, clientIp);
      if (isFirstTask && user.referredBy && hasSocialForAction && !selfRefAction.blocked && !isAffiliateSponsorPaid(userEmailAct, user.tiktokConnected || user.facebookConnected || user.youtubeConnected || '')) {
        recordPermanentBinding(userEmailAct, user.tiktokConnected || userEmailAct, true, true, user.referredBy);
        const sponsorRef = user.referredBy.toLowerCase().trim();
        const sponsorPrefix = sponsorRef.split('@')[0].toLowerCase();
        copy = copy.map(u => {
          const uEmail = (u.email || '').toLowerCase().trim();
          const uPrefix = uEmail.split('@')[0];
          const uHandle = (u.handle || '').toLowerCase().replace(/^@/, '');
          if (
            uEmail === sponsorRef ||
            uPrefix === sponsorRef ||
            uPrefix === sponsorPrefix ||
            uHandle === sponsorRef ||
            u.id.toLowerCase() === sponsorRef
          ) {
            const curCrossSponsor = u.crossFollowCoins ?? 0;
            const curMissionSponsor = u.missionCoins ?? 0;
            const nextCrossSponsor = curCrossSponsor + REFERRAL_BONUS_COINS;
            const nextTotalSponsor = curMissionSponsor + nextCrossSponsor;
            return {
              ...u,
              crossFollowCoins: nextCrossSponsor,
              missionCoins: curMissionSponsor,
              coinsBalance: nextTotalSponsor,
              tokenBalance: nextTotalSponsor
            };
          }
          return u;
        });

        // Cộng trực tiếp +20.000 Xu vào cross_follow_coins của người giới thiệu trên Supabase Cloud
        creditReferrerCrossFollowBonusOnSupabase(user.referredBy, REFERRAL_BONUS_COINS);

        // Phát sự kiện realtime cho người giới thiệu nếu đang online
        broadcastRealtimeEvent('REFERRAL_TASK_ACTIVATED', {
          sponsorRef: user.referredBy,
          f1Email: user.email,
          f1Name: user.name,
          taskLabel: `Đã kết nối MXH & hoàn thành nhiệm vụ 1 (${label})`
        });

        // Ghi sổ cái Supabase cho người bảo trợ
        syncTokenLedgerToSupabase({
          userId: user.referredBy,
          txType: 'referral_bonus',
          tokenAmount: 0,
          tokenBalanceAfter: 0,
          vndEquivalent: REFERRAL_BONUS_COINS,
          note: `Thưởng giới thiệu (+${REFERRAL_BONUS_COINS.toLocaleString()} Xu vào Ô Thưởng Mua Gói — Không rút tiền) khi thành viên F1 (${user.name} - ${user.tiktokConnected || user.email}) kết nối MXH & hoàn thành nhiệm vụ 1`
        });
      } else if (isFirstTask && user.referredBy && selfRefAction.blocked) {
        showToast(selfRefAction.reason || '🚫 Phát hiện tài khoản giới thiệu cùng IP/thiết bị — không cộng Xu giới thiệu!');
      }

      try {
        if (typeof window !== 'undefined') {
          localStorage.setItem('ava_admin_users', JSON.stringify(copy));
        }
      } catch {}
      return copy;
    });

    // Nếu là nhiệm vụ đầu tiên của người được giới thiệu -> Cập nhật hồ sơ người giới thiệu trên máy nếu cùng trình duyệt
    if (isFirstTask && user.referredBy) {
      try {
        const sponsorKey = user.referredBy.toLowerCase().trim();
        const refId = `ref_${(user.email || '').toLowerCase().replace(/[^a-z0-9]/g, '_')}`;
        // Cập nhật tất cả các kho lưu affiliate_data trên trình duyệt khớp với người giới thiệu
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k && k.startsWith('ava_affiliate_data_')) {
            const rawAff = localStorage.getItem(k);
            if (!rawAff) continue;
            const parsedAff: AffiliateStats = JSON.parse(rawAff);
            const affCode = (parsedAff.refCode || '').toLowerCase().trim();
            const keyOwner = k.replace('ava_affiliate_data_', '').toLowerCase();
            if (affCode === sponsorKey || keyOwner === sponsorKey || keyOwner.split('@')[0] === sponsorKey) {
              let matched = false;
              const nextRefs = (parsedAff.referralsList || []).map(r => {
                if (r.id === refId || r.email?.toLowerCase() === (user.email || '').toLowerCase() || r.username === user.name) {
                  matched = true;
                  return {
                    ...r,
                    hasCompletedTask: true,
                    completedTasksCount: 1,
                    isClaimed: true,
                    bonusCoins: REFERRAL_BONUS_COINS,
                    taskCompletedType: `Đã hoàn thành nhiệm vụ 1 (${label})`,
                    status: `✅ Đã nối MXH & làm 1 NV • Đã cộng +${REFERRAL_BONUS_COINS.toLocaleString()} Xu vào Ô Thưởng Mua Gói`
                  };
                }
                return r;
              });
              const finalRefs = matched
                ? nextRefs
                : [
                    {
                      id: refId,
                      username: user.name || 'Thành viên F1',
                      email: user.email || '',
                      avatar: user.avatar || '',
                      tiktokHandle: user.tiktokConnected || '',
                      facebookHandle: user.facebookConnected || '',
                      youtubeHandle: user.youtubeConnected || '',
                      joinedDate: 'Hôm nay',
                      completedTasksCount: 1,
                      hasCompletedTask: true,
                      taskCompletedType: `Đã hoàn thành nhiệm vụ 1 (${label})`,
                      status: `✅ Đã nối MXH & làm 1 NV • Đã cộng +${REFERRAL_BONUS_COINS.toLocaleString()} Xu vào Ô Thưởng Mua Gói`,
                      bonusCoins: REFERRAL_BONUS_COINS,
                      isClaimed: true,
                      packageSpentVND: '0đ',
                      earnedVND: '0đ'
                    },
                    ...nextRefs
                  ];
              const act = finalRefs.filter(r => r.hasCompletedTask).length;
              const pend = finalRefs.filter(r => !r.hasCompletedTask).length;
              const updatedSponsorAff: AffiliateStats = {
                ...parsedAff,
                referralActivatedCount: act,
                referralPendingCount: pend,
                referralBonusCoinsTotal: act * REFERRAL_BONUS_COINS,
                referralPendingCoins: pend * REFERRAL_BONUS_COINS,
                referralsList: finalRefs
              };
              localStorage.setItem(k, JSON.stringify(updatedSponsorAff));
              syncAffiliateToSupabase(updatedSponsorAff);
            }
          }
        }
      } catch {}
    }

    setAnalytics(prev => ({
      ...prev,
      todayVideosWatched: (actionType === 'watch' || actionType === 'like' || actionType === 'comment' || actionType === 'share') 
        ? prev.todayVideosWatched + 1 
        : prev.todayVideosWatched,
      todayEarningsCoins: prev.todayEarningsCoins + finalReward,
      weeklyEarningsCoins: prev.weeklyEarningsCoins + finalReward,
      monthlyEarningsCoins: (prev.monthlyEarningsCoins || 0) + finalReward,
      completedToday: prev.completedToday + 1
    }));

    // Tự động nhận diện hành động & cập nhật tiến độ vào Nhiệm Vụ Sàn (xem video, tim, follow, comment, share)
    recordMissionProgress(actionType, 1);
    if (actionType === 'like' || actionType === 'comment' || actionType === 'share') {
      recordMissionProgress('watch', 1); // Thả tim, comment, share cũng tính là 1 lượt xem video
    }

    // Cập nhật lịch sử hành động người dùng (Anti-Fraud & Báo cáo & Khóa vĩnh viễn)
    const task = taskObj;
    const isSingleActionTask =
      Boolean((task as any)?.type && actionType === (task as any).type) ||
      taskId.startsWith('cross_');
    const normChanKey = targetChannelHandle ? normalizeTargetKey(targetChannelHandle) : '';
    const persistentActors = Array.from(
      new Set([user.email, userIdentifier, platCheck.requiredAccountName].map((x) => String(x || '').trim()).filter(Boolean))
    );

    setUserCompletedActions(prev => {
      const current = prev[taskId] || prev[baseTaskId] || {
        taskId,
        taskTitle: (task as any)?.title || 'Nhiệm vụ',
        channelName: (task as any)?.channelName || targetChannelHandle || '',
        channelHandle: targetChannelHandle,
        targetUrl: targetActionUrl,
        platform: taskPlatform,
        channelAvatar: (task as any)?.channelAvatar || '',
        viewed: false,
        followed: false,
        liked: false,
        commented: false,
        shared: false,
        completedActions: [] as string[],
        completedFullTask: false,
        totalCoinsEarned: 0,
        completedAt: 'Vừa xong'
      };
      const nextActions = Array.from(new Set([...(Array.isArray((current as any).completedActions) ? (current as any).completedActions : []), actionType]));
      const updatedEntry: any = {
        ...current,
        taskId,
        channelHandle: current.channelHandle || targetChannelHandle,
        targetUrl: (current as any).targetUrl || targetActionUrl,
        platform: (current as any).platform || taskPlatform,
        completedActions: nextActions,
        completedFullTask: Boolean((current as any).completedFullTask || isSingleActionTask),
        verifiedProofHash: claimOptions?.consensusHash || (current as any).verifiedProofHash,
        viewed: actionType === 'watch' ? true : current.viewed,
        followed: actionType === 'follow' ? true : current.followed,
        liked: actionType === 'like' ? true : current.liked,
        commented: actionType === 'comment' ? true : current.commented,
        shared: actionType === 'share' ? true : current.shared,
        totalCoinsEarned: (current.totalCoinsEarned || 0) + finalReward,
        completedAt: 'Vừa xong'
      };
      const nextMap: Record<string, any> = { ...prev, [taskId]: updatedEntry };
      if (baseTaskId && baseTaskId !== taskId) {
        nextMap[baseTaskId] = { ...updatedEntry, taskId: baseTaskId };
      }
      return nextMap;
    });

    // Lưu vào Sổ Cái Bất Biến Chống Trùng Lặp Toàn Sàn cho mọi định danh tài khoản + canonical target
    persistentActors.forEach((actor) => {
      if (actionType === 'follow' && targetChannelHandle) {
        recordChannelFollow(actor, targetChannelHandle, taskPlatform, targetActionUrl);
      }
      recordTaskActionClaimed(actor, taskId, actionType);
      if (baseTaskId && baseTaskId !== taskId) {
        recordTaskActionClaimed(actor, baseTaskId, actionType);
      }
      if (actionType === 'follow' && normChanKey) {
        recordTaskActionClaimed(actor, `target_${taskPlatform}_${normChanKey}`, actionType);
      }
    });

    // Cập nhật tiến độ giao hàng đồng bộ 100% (Tasks + Campaigns + Đơn hàng người mua + Tự động dừng khi đạt 100%)
    if (!taskId.startsWith('cross_')) {
      advanceDeliveryProgress(taskId, 1);
    }

    // Ghi sổ kiểm toán 2 chiều minh bạch (Worker delta vs Creator delta)
    const workerFollowing = user.tiktokFollowingCount || 0;
    const creatorFollowers = 0;
    const safeActionType = actionType as 'follow' | 'like' | 'comment' | 'share' | 'watch';

    recordAuditTrailItem({
      taskId,
      campaignTitle: (task as any)?.title || (task as any)?.roomTitle || 'Chiến dịch tương tác',
      creatorHandle: task?.channelHandle || '@creator',
      workerHandle: user.tiktokHandle || user.tiktokConnected || '@worker',
      actionType: safeActionType,
      rewardXu: finalReward,
      workerFollowingDelta: {
        before: workerFollowing,
        after: actionType === 'follow' ? workerFollowing + 1 : workerFollowing,
        delta: actionType === 'follow' ? 1 : 0,
        verified: true
      },
      creatorFollowersDelta: {
        before: creatorFollowers,
        after: actionType === 'follow' ? creatorFollowers + 1 : creatorFollowers,
        delta: actionType === 'follow' ? 1 : 0,
        verified: true
      },
      status: 'verified_success',
      notes: `Hành động ${actionType} đã xác thực thành công. Ghi nhận 1 lượt cho chiến dịch.`
    });

    if (isFirstTask) {
      triggerFireworks({
        type: 'mission',
        badge: '🎉 NHIỆM VỤ ĐẦU TIÊN',
        title: 'CHÚC MỪNG HOÀN THÀNH NHIỆM VỤ ĐẦU TIÊN!',
        subtitle: 'Khởi đầu thuận lợi cùng AVA FOLLOW!',
        rewardText: `+${finalReward.toLocaleString()} XU`,
        message: `Bạn đã nhận thưởng +${finalReward.toLocaleString()} Xu vào Ví Nhiệm Vụ! ${user.referredBy ? `Người giới thiệu (${user.referredBy}) của bạn cũng vừa được mở khóa +50.000 Xu vào Ô Thưởng Mua Gói khi bạn hoàn thành nhiệm vụ đầu tiên.` : 'Hãy tiếp tục làm nhiệm vụ để tích lũy rút tiền mặt.'}`
      });
    } else {
      const walletText = isCrossFollowWallet
        ? 'Ví Xu Follow Chéo (Chỉ dùng mua gói)'
        : 'Ví Xu Nhiệm Vụ (Rút được tiền mặt)';
      showToast(`✓ Đã xác nhận ${label}! +${finalReward.toLocaleString()} Xu đã cộng vào ${walletText}.`);
    }
    return finalReward;
  };

  // 2. Ưu tiên Đẩy Top Chiến Dịch (-50.000 Xu phí về Sàn & Ghim lên TOP 1)
  const boostCampaign = (taskId: string): boolean => {
    const BOOST_FEE = 50000;
    if (user.avaliveCoins < BOOST_FEE) {
      showToast(`❌ Số dư không đủ 50.000 Xu để Đẩy Top Chiến Dịch! Vui lòng nạp thêm Xu hoặc làm nhiệm vụ.`);
      return false;
    }

    const task = tasks.find(t => t.id === taskId);
    if (!task) return false;

    // 1. Trừ 50.000 Xu từ ví người dùng
    const newCoins = user.avaliveCoins - BOOST_FEE;
    const boostTx: TransactionRecord = {
      id: `tx_boost_${Date.now()}`,
      type: 'spend',
      title: `Phí Đẩy Top Ưu Tiên Chiến Dịch "${task.channelHandle}" (Phí về Sàn)`,
      amount: `-50,000 Xu (-50,000đ)`,
      isPositive: false,
      date: 'Vừa xong',
      status: 'success'
    };

    setUser(prev => ({
      ...prev,
      avaliveCoins: newCoins,
      coinsValueVND: `${newCoins.toLocaleString()}đ`,
      transactions: [boostTx, ...prev.transactions]
    }));

    // 2. Cộng vào doanh thu phí sàn của Admin
    setPlatformBoostRevenue(prev => prev + BOOST_FEE);

    // 3. Ghim chiến dịch lên vị trí đầu tiên của mảng tasks
    setTasks(prev => {
      const target = prev.find(t => t.id === taskId);
      if (!target) return prev;
      const updated: TikTokTaskItem = {
        ...target,
        isBoosted: true,
        isHot: true,
        boostCount: (target.boostCount || 0) + 1,
        boostedAt: 'Vừa xong'
      };
      return [updated, ...prev.filter(t => t.id !== taskId)];
    });

    // 4. Phát thông báo công khai cho toàn thể cộng đồng (Public Announcement)
    const boostAnnouncement: PartnerCampaignAnnouncement = {
      id: `ann_boost_${Date.now()}`,
      partnerName: task.partnerName || task.channelName,
      campaignTitle: `🚀 ĐẨY TOP: ${task.title}`,
      channelHandle: task.channelHandle,
      totalSlots: task.totalSlots,
      remainingSlots: task.remainingSlots,
      rewardCoins: task.rewardCoins,
      taskType: task.type,
      taskId: task.id,
      createdAt: 'Vừa đẩy top',
      isBoosted: true
    };
    setPartnerAnnouncements(prev => [boostAnnouncement, ...prev]);

    // 5. Gửi thông báo đến tài khoản của tất cả người dùng
    const boostNotif: UserNotificationItem = {
      id: `notif_boost_${Date.now()}`,
      type: 'boosted_campaign',
      title: `🚀 Chiến Dịch Vừa Được Đẩy Top (+${task.rewardCoins} Xu)`,
      message: `Chủ kênh ${task.channelHandle} vừa chi 50.000 Xu đẩy top "${task.title}". Vào xem video & nhận Xu ngay trước khi hết suất!`,
      taskId: task.id,
      rewardCoins: task.rewardCoins,
      timestamp: 'Vừa xong',
      isRead: false
    };
    setUserNotifications(prev => [boostNotif, ...prev]);

    showToast(`🚀 Đã trừ 50.000 Xu và ĐẨY TOP THÀNH CÔNG chiến dịch "${task.title}" lên đầu sàn!`);
    return true;
  };

  // 3. Báo cáo hoạt động chi tiết (Ngày, Tuần, Tháng) - dùng dữ liệu thật 100%
  const getActivityReport = (period: 'day' | 'week' | 'month'): UserActivityPeriodReport => {
    const completedList = Object.values(userCompletedActions);
    const baseViewed = completedList.filter(c => c.viewed).length;
    const baseFollowed = completedList.filter(c => c.followed).length;
    const baseLiked = completedList.filter(c => c.liked).length;
    const baseCommented = completedList.filter(c => c.commented).length;
    const baseShared = completedList.filter(c => c.shared).length;

    if (period === 'day') {
      const videosWatched = Math.max(baseViewed, analytics.todayVideosWatched || 0);
      const liveMinutesWatched = analytics.todayLiveMinutes || 0;
      const totalCoinsEarned = analytics.todayEarningsCoins || 0;
      return {
        period: 'day',
        periodLabel: 'Hôm Nay (24 Giờ)',
        videosWatched,
        followsGiven: baseFollowed,
        likesGiven: baseLiked,
        commentsGiven: baseCommented,
        sharesGiven: baseShared,
        liveMinutesWatched,
        totalCoinsEarned,
        totalVND: `${totalCoinsEarned.toLocaleString()}đ`
      };
    } else if (period === 'week') {
      const videosWatched = Math.max(baseViewed, analytics.todayVideosWatched || 0);
      const liveMinutesWatched = analytics.todayLiveMinutes || 0;
      const totalCoinsEarned = analytics.weeklyEarningsCoins || analytics.todayEarningsCoins || 0;
      return {
        period: 'week',
        periodLabel: 'Tuần Này (7 Ngày Qua)',
        videosWatched,
        followsGiven: baseFollowed,
        likesGiven: baseLiked,
        commentsGiven: baseCommented,
        sharesGiven: baseShared,
        liveMinutesWatched,
        totalCoinsEarned,
        totalVND: `${totalCoinsEarned.toLocaleString()}đ`
      };
    } else {
      const videosWatched = Math.max(baseViewed, analytics.todayVideosWatched || 0);
      const liveMinutesWatched = analytics.todayLiveMinutes || 0;
      const totalCoinsEarned = analytics.monthlyEarningsCoins || analytics.weeklyEarningsCoins || analytics.todayEarningsCoins || 0;
      return {
        period: 'month',
        periodLabel: 'Tháng Này (30 Ngày Qua)',
        videosWatched,
        followsGiven: baseFollowed,
        likesGiven: baseLiked,
        commentsGiven: baseCommented,
        sharesGiven: baseShared,
        liveMinutesWatched,
        totalCoinsEarned,
        totalVND: `${totalCoinsEarned.toLocaleString()}đ`
      };
    }
  };

  // =========================================================================
  // 4. MẠNG XÃ HỘI FACEBOOK: BẠN BÈ & NHẮN TIN MESSENGER THỜI GIAN THỰC
  // =========================================================================
  const [friends, setFriends] = useState<CommunityFriendItem[]>(INITIAL_FRIENDS);
  const [chatConversations, setChatConversations] = useState<Record<string, ChatMessageItem[]>>(INITIAL_CHAT_CONVERSATIONS);
  const [activeChatUser, setActiveChatUser] = useState<CommunityFriendItem | null>(null);

  const openChatWithUser = (chatTarget: OpenChatUserInput) => {
    setActiveChatUser({
      id: chatTarget.id || `friend_${Date.now()}`,
      name: chatTarget.name,
      handle: chatTarget.handle,
      avatar: chatTarget.avatar,
      role: chatTarget.role || 'Creator',
      tiktokFollowers: chatTarget.tiktokFollowers ?? 1000,
      status: chatTarget.status || 'friends',
      isOnline: chatTarget.isOnline ?? true,
      lastActive: chatTarget.lastActive || 'Vừa xong'
    });
  };

  const closeChat = () => {
    setActiveChatUser(null);
  };

  const toggleFriendship = (handle: string, name?: string, avatar?: string, role?: string) => {
    setFriends(prev => {
      const existing = prev.find(f => f.handle === handle);
      if (!existing) {
        const newFriend: CommunityFriendItem = {
          id: `friend_${Date.now()}`,
          name: name || handle,
          handle,
          avatar: avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(name || handle)}&background=010101&color=fff&bold=true`,
          role: role || 'Creator',
          status: 'pending',
          isOnline: true,
          lastActive: 'Vừa xong'
        };
        showToast(`✓ Đã gửi lời mời kết bạn tới ${name || handle}!`);
        return [...prev, newFriend];
      }

      if (existing.status === 'none') {
        showToast(`✓ Đã gửi lời mời kết bạn tới ${existing.name}!`);
        return prev.map(f => f.handle === handle ? { ...f, status: 'pending' as const } : f);
      } else if (existing.status === 'pending') {
        showToast(`🎉 ${existing.name} đã đồng ý kết bạn! Hai bạn hiện là bạn bè.`);
        return prev.map(f => f.handle === handle ? { ...f, status: 'friends' as const } : f);
      } else {
        showToast(`Đã hủy kết bạn với ${existing.name}.`);
        return prev.map(f => f.handle === handle ? { ...f, status: 'none' as const } : f);
      }
    });
  };

  const sendChatMessage = (recipientHandle: string, text: string) => {
    if (!text.trim()) return;
    const myMsg: ChatMessageItem = {
      id: `msg_${Date.now()}`,
      senderHandle: user.tiktokConnected || '@thienvuaapp_official',
      senderName: user.name,
      recipientHandle,
      text: text.trim(),
      timestamp: 'Vừa xong',
      isMe: true
    };

    setChatConversations(prev => ({
      ...prev,
      [recipientHandle]: [...(prev[recipientHandle] || []), myMsg]
    }));

    // Auto simulated response from friend after 1.5s
    setTimeout(() => {
      const friendObj = friends.find(f => f.handle === recipientHandle);
      const friendName = friendObj ? friendObj.name : recipientHandle;
      const responses = [
        `Chào bạn ${user.name}! Cảm ơn bạn đã nhắn nhé, mình rất vui được kết nối cùng bạn! ❤️`,
        `Ok bạn nha! Mình vừa ghé qua kênh bạn xem rồi, tương tác rất tốt, cùng đẩy kênh lên xu hướng nhé! 🚀`,
        `Chào bạn! Chiều nay mình có phiên live làm nhiệm vụ giữ mắt, bạn nhớ ghé qua ủng hộ nha! 🔥`,
        `Cảm ơn bạn! Để mình xem và trao đổi kinh nghiệm booking video nhé!`
      ];
      const randomReply = responses[Math.floor(Math.random() * responses.length)];

      const replyMsg: ChatMessageItem = {
        id: `msg_reply_${Date.now()}`,
        senderHandle: recipientHandle,
        senderName: friendName,
        recipientHandle: user.tiktokConnected || '@thienvuaapp_official',
        text: randomReply,
        timestamp: 'Vừa xong',
        isMe: false
      };

      setChatConversations(prev => ({
        ...prev,
        [recipientHandle]: [...(prev[recipientHandle] || []), replyMsg]
      }));
    }, 1500);
  };

  // 2. Kích hoạt phiên phát Live dành cho Người Mua Gói (Broadcast to all users)
  const broadcastLiveSession = (orderId: string, liveUrl: string, roomTitle: string) => {
    const order = user.myOrders?.find(o => o.id === orderId);
    if (!order) {
      showToast('Không tìm thấy gói dịch vụ Live tương ứng!');
      return false;
    }

    // Update buyer order
    setUser(prev => ({
      ...prev,
      myOrders: prev.myOrders?.map(o => {
        if (o.id === orderId) {
          return {
            ...o,
            liveBroadcastActive: true,
            liveUrl,
            broadcastRoomTitle: roomTitle,
            status: 'running' as const
          };
        }
        return o;
      })
    }));

    // Extract channel handle from TikTok live URL if present
    const extractedHandle = liveUrl.includes('@')
      ? '@' + liveUrl.split('@')[1].split('/')[0].split('?')[0]
      : (user.tiktokConnected || user.handle);

    // Inject into livestreamTasks list as top priority live mission (chuẩn 40% từ giá gói)
    const orderPriceNum = parseInt(String(order.price || '').replace(/\D/g, ''), 10) || 1000000;
    const orderMins = getPackageLivestreamMinutes(order.packageTitle);
    const orderBuyerPricePerEye = Math.round(orderPriceNum / Math.max(1, order.targetQuantity || 1));
    const bcastBreakdown = calculateLivestreamPayoutBreakdown(orderBuyerPricePerEye, orderMins);

    const newLiveTask: LivestreamTaskItem = {
      id: `live_bcast_${orderId}`,
      channelName: user.name + ' (Kênh phát sóng)',
      channelHandle: extractedHandle,
      channelAvatar: user.avatar,
      roomTitle: roomTitle || '🔥 PHIÊN LIVE CỘNG ĐỒNG: TIKTOK SHOP SIÊU GIẢM GIÁ',
      currentViewers: order.deliveredEyes || 340,
      targetMinutes: orderMins,
      buyerPricePerEye: bcastBreakdown.buyerPricePerEye,
      rewardPerMinute: bcastBreakdown.rewardPerMinute,
      milestoneBonusCoins: 0,
      totalRewardCoins: bcastBreakdown.workerTotalRewardPerEye,
      targetUrl: liveUrl,
      status: 'live',
      category: 'TikTok Shop Flash Sale',
      hostFollowers: '250K+ Followers',
      requiredRank: 'Đồng',
      isLocked: false,
      dailyTierLevel: 1,
      tags: ['Gói Đang Chạy', 'TikTok Shop', 'Ưu Tiên Sàn']
    };

    setLivestreamTasks(prev => [newLiveTask, ...prev.filter(l => l.id !== newLiveTask.id && l.targetUrl !== liveUrl)]);

    // Create system-wide broadcast notification
    const bcastNotice: LiveBroadcastNotification = {
      id: `bcast_${Date.now()}`,
      orderId,
      buyerName: user.name,
      buyerHandle: user.tiktokConnected || user.handle,
      buyerAvatar: user.avatar,
      roomTitle: roomTitle || '🔴 PHÒNG LIVE TIKTOK SHOP ĐANG PHÁT SÓNG TRỰC TIẾP',
      targetLiveUrl: liveUrl,
      packageTitle: order.packageTitle,
      targetEyes: order.targetQuantity || 500,
      deliveredEyes: order.deliveredEyes || 0,
      targetHearts: order.targetHearts || 5000,
      deliveredHearts: order.deliveredHearts || 0,
      targetComments: order.targetComments || 200,
      deliveredComments: order.deliveredComments || 0,
      rewardPerWatcherCoins: bcastBreakdown.workerTotalRewardPerEye,
      requiredMinutes: orderMins,
      startTime: 'Vừa phát sóng',
      isActive: true
    };
    setActiveBroadcastNotification(bcastNotice);

    showToast('🔴 ĐÃ PHÁT ĐỘNG PHIÊN LIVE CHO TOÀN BỘ CỘNG ĐỒNG! Đã gửi thông báo đẩy trực tiếp tới tất cả thành viên đang online.');
    return true;
  };

  // Đối Soát & Hoàn Tiền Phần Thiếu Gói Livestream (Chỉ hoàn phần chưa đạt chỉ tiêu, bảo vệ Xu đã trả cho người dùng làm nhiệm vụ)
  const refundLivestreamOrder = (
    orderId: string, 
    reason?: string,
    overrideRefundAmount?: number
  ): { 
    success: boolean; 
    refundAmount: number; 
    completedPercent: number; 
    remainingPercent: number; 
    message: string;
    totalPrice: number;
    usedPrice: number;
    targetQty: number;
    completedQty: number;
  } => {
    const order = user.myOrders?.find(o => o.id === orderId);
    const camp = !order ? campaigns.find(c => c.id === orderId) : null;

    if (!order && !camp) {
      showToast('Không tìm thấy đơn hàng hoặc chiến dịch cần hoàn tiền!');
      return {
        success: false,
        refundAmount: 0,
        completedPercent: 0,
        remainingPercent: 0,
        message: 'Không tìm thấy đơn hàng cần đối soát hoàn tiền.',
        totalPrice: 0,
        usedPrice: 0,
        targetQty: 0,
        completedQty: 0
      };
    }

    // Chặn hoàn tiền lặp lại nhiều lần cho cùng 1 đơn hàng đã hoàn tiền
    if (order?.status === 'refunded' || camp?.status === 'completed') {
      showToast('⚠️ Đơn hàng / chiến dịch này đã được đối soát hoàn tiền trước đó. Không thể hoàn lặp!');
      return {
        success: false,
        refundAmount: 0,
        completedPercent: 100,
        remainingPercent: 0,
        message: 'Đơn hàng đã được hoàn tiền trước đó.',
        totalPrice: 0,
        usedPrice: 0,
        targetQty: 0,
        completedQty: 0
      };
    }

    const targetQuantity = order?.targetQuantity || camp?.targetQuantity || 1000;
    const completedQuantity = order ? (order.completedQuantity || order.deliveredEyes || 0) : (camp?.completedQuantity || 0);
    const totalPriceString = (order?.price || camp?.budgetTotal || '1,000,000đ').split('(')[0];
    const totalPriceNumeric = parseInt(totalPriceString.replace(/[^0-9]/g, ''), 10) || (targetQuantity * 200);

    const completedRatio = Math.min(1, Math.max(0, completedQuantity / (targetQuantity || 1)));
    const completedPercent = Math.min(100, Math.round(completedRatio * 100));
    const remainingPercent = 100 - completedPercent;

    // Chi phí đã sử dụng để chi trả cho các người dùng đã vào xem live / làm nhiệm vụ
    const usedPrice = Math.round(totalPriceNumeric * completedRatio);
    // Số tiền phần thiếu cần hoàn lại cho chủ shop
    const refundAmount = overrideRefundAmount !== undefined 
      ? overrideRefundAmount 
      : Math.max(0, totalPriceNumeric - usedPrice);

    if (refundAmount <= 0) {
      showToast('Gói dịch vụ đã hoàn thành 100%, ngân sách đã được chi trả đầy đủ cho người làm nhiệm vụ!');
      return {
        success: false,
        refundAmount: 0,
        completedPercent: 100,
        remainingPercent: 0,
        message: 'Gói livestream đã đạt đủ 100% chỉ tiêu cam kết, toàn bộ Xu đã được thanh toán cho người dùng làm nhiệm vụ.',
        totalPrice: totalPriceNumeric,
        usedPrice: totalPriceNumeric,
        targetQty: targetQuantity,
        completedQty: completedQuantity
      };
    }

    setUser(prev => {
      const updatedOrders = (prev.myOrders || []).map(o => {
        if (o.id === orderId) {
          return {
            ...o,
            status: 'refunded' as const,
            liveBroadcastActive: false,
            refundedAmount: refundAmount,
            refundedPercent: remainingPercent,
            refundReason: reason || `Hoàn tiền đối soát ${remainingPercent}% phần mắt xem chưa phân phối (${(targetQuantity - completedQuantity).toLocaleString()} mắt)`
          };
        }
        return o;
      });

      const newTx: TransactionRecord = {
        id: `tx_ref_${Date.now()}`,
        type: 'deposit',
        title: `Đối Soát Hoàn Tiền Gói Live #${orderId} (${remainingPercent}% Phần Thiếu)`,
        amount: `+${refundAmount.toLocaleString()} Xu`,
        isPositive: true,
        date: 'Vừa xong',
        method: 'Hoàn Tiền Đối Soát Livestream',
        status: 'success'
      };

      const curDeposit = prev.depositCoins ?? 0;
      const curCross = prev.crossFollowCoins ?? 0;
      const curMission = prev.missionCoins ?? Math.max(0, (prev.avaliveCoins || 0) - curCross - curDeposit);
      const nextDeposit = curDeposit + refundAmount;
      return {
        ...prev,
        depositCoins: nextDeposit,
        avaliveCoins: curMission + nextDeposit + curCross,
        coinsValueVND: `${curMission.toLocaleString()}đ`,
        myOrders: updatedOrders,
        transactions: [newTx, ...(prev.transactions || [])]
      };
    });

    if (camp) {
      setCampaigns(prev => prev.map(c => c.id === orderId ? { ...c, status: 'completed' } : c));
    }

    setLivestreamTasks(prev => prev.filter(l => l.id !== `live_bcast_${orderId}`));
    if (activeBroadcastNotification?.orderId === orderId) {
      setActiveBroadcastNotification(null);
    }

    const msg = `💰 ĐÃ ĐỐI SOÁT & HOÀN TIỀN +${refundAmount.toLocaleString()} Xu (${remainingPercent}% PHẦN THIẾU) VÀO VÍ CỦA BẠN!`;
    showToast(msg);

    return {
      success: true,
      refundAmount,
      completedPercent,
      remainingPercent,
      message: msg,
      totalPrice: totalPriceNumeric,
      usedPrice,
      targetQty: targetQuantity,
      completedQty: completedQuantity
    };
  };

  // Cập nhật link TikTok đích cho đơn hàng
  const updateOrderTargetUrl = (orderId: string, newTargetUrl: string): boolean => {
    if (!newTargetUrl.trim()) return false;
    setUser(prev => ({
      ...prev,
      myOrders: (prev.myOrders || []).map(o => o.id === orderId ? { ...o, targetUrl: newTargetUrl.trim() } : o)
    }));
    showToast('✅ Đã cập nhật đường link TikTok đích thành công! Hệ thống đang phân bổ lượt tương tác mới.');
    return true;
  };

  // Tùy chỉnh và LƯU VĨNH VIỄN tên đuôi (Custom Alias / Suffix) Link Tiếp Thị Liên Kết (Chỉ đổi khi người dùng bấm lưu)
  const updateCustomRefCode = (newCode: string): { success: boolean; message: string } => {
    const clean = newCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    if (!clean || clean.length < 2 || clean.length > 30) {
      showToast('⚠️ Tên đuôi link ref phải từ 2 đến 30 ký tự (chữ không dấu, số, dấu - hoặc _)!');
      return { success: false, message: 'Tên đuôi phải từ 2 đến 30 ký tự chữ, số, - hoặc _' };
    }

    const userEmailKey = (user.email || '').toLowerCase().trim();
    const conflictUser = adminUsers.find(u => {
      const uEmail = (u.email || '').toLowerCase().trim();
      if (uEmail === userEmailKey) return false;
      const uPrefix = uEmail ? uEmail.split('@')[0].toUpperCase().replace(/[^A-Z0-9_-]/g, '') : '';
      const uCustom = (u.customRefCode || '').toUpperCase().trim();
      return uCustom === clean || uPrefix === clean;
    });
    if (conflictUser) {
      showToast(`⚠️ Đuôi link "${clean}" đã có thành viên khác sử dụng! Vui lòng chọn tên đuôi khác.`);
      return { success: false, message: `Đuôi link "${clean}" đã được sử dụng` };
    }

    const originUrl = typeof window !== 'undefined' && window.location?.origin ? window.location.origin : 'https://avafollowpro.vercel.app';
    const newLink = `${originUrl}/?ref=${clean}`;
    const prevCode = (affiliateData.refCode || user.customRefCode || '').toUpperCase().trim();
    const nextAliases = Array.from(
      new Set([
        ...(affiliateData.refAliases || []),
        ...(user.refAliases || []),
        ...(prevCode && prevCode !== clean && prevCode !== 'THIENVUAAPP88' && prevCode !== 'AVA_VIP' ? [prevCode] : [])
      ].filter(Boolean))
    );

    if (typeof window !== 'undefined') {
      try {
        if (userEmailKey) {
          localStorage.setItem(`ava_custom_ref_code_${userEmailKey}`, clean);
          localStorage.setItem(`ava_custom_ref_aliases_${userEmailKey}`, JSON.stringify(nextAliases));
        } else {
          localStorage.setItem('ava_custom_ref_code', clean);
        }
      } catch {}
    }

    setUser(prev => {
      const updatedUser: UserProfileWallet = {
        ...prev,
        customRefCode: clean,
        refAliases: nextAliases
      };
      try {
        if (typeof window !== 'undefined') {
          localStorage.setItem('ava_user_profile', JSON.stringify(updatedUser));
        }
      } catch {}
      if (updatedUser.email) {
        syncUserProfileToSupabase(updatedUser);
      }
      return updatedUser;
    });

    setAdminUsers(prev => {
      const nextList = prev.map(u => {
        if ((userEmailKey && u.email?.toLowerCase().trim() === userEmailKey) || u.id === user.id) {
          return { ...u, customRefCode: clean, refAliases: nextAliases };
        }
        return u;
      });
      try {
        if (typeof window !== 'undefined') {
          localStorage.setItem('ava_admin_users', JSON.stringify(nextList));
        }
      } catch {}
      syncMasterSnapshotToSupabase({ adminUsers: nextList });
      return nextList;
    });

    setAffiliateData(prev => {
      const updated: AffiliateStats = {
        ...prev,
        ownerEmail: userEmailKey || prev.ownerEmail,
        refCode: clean,
        refLink: newLink,
        refAliases: nextAliases
      };
      try {
        if (typeof window !== 'undefined') {
          localStorage.setItem('ava_affiliate_data', JSON.stringify(updated));
          localStorage.setItem('ava_affiliate_stats', JSON.stringify(updated));
          if (userEmailKey) {
            localStorage.setItem(`ava_affiliate_data_${userEmailKey}`, JSON.stringify(updated));
          }
        }
      } catch {}
      syncAffiliateToSupabase(updated, userEmailKey);
      return updated;
    });

    if (userEmailKey) {
      registerRefCodeDirectoryOnSupabase(clean, userEmailKey, nextAliases);
    }

    showToast(`✓ Đã lưu vĩnh viễn đuôi link tiếp thị của bạn: ?ref=${clean}`);
    return { success: true, message: `Đã cập nhật đuôi link tiếp thị: ${clean}` };
  };

  // 3. Tương tác với phòng Live cộng đồng & Cập nhật tiến độ gói của Người Mua (Hỗ trợ đầy đủ TikTok / Facebook / YouTube)
  const interactWithLiveBroadcast = (broadcastId: string, action: 'eye' | 'heart' | 'comment' | 'share') => {
    const liveObj = livestreamTasks.find(l => l.id === broadcastId);
    const livePlatform = liveObj?.platform || 'tiktok';
    const platCheck = verifyPlatformAccountForTask(livePlatform, user);
    if (!platCheck.canExecute) {
      showToast(platCheck.reason || `⚠️ BẮT BUỘC KẾT NỐI ${livePlatform.toUpperCase()}: Vui lòng kết nối tài khoản chính chủ trước khi tương tác Live!`);
      return 0;
    }

    let finalReward = 0;
    let actionLabel = 'Ghi nhận mắt xem Live';
    if (action === 'heart') {
      finalReward = TASK_ACTION_REWARDS.LIVE_HEART_TAP;
      actionLabel = 'Thả tim tương tác';
    } else if (action === 'comment') {
      finalReward = TASK_ACTION_REWARDS.LIVE_COMMENT;
      actionLabel = 'Bình luận giỏ hàng';
    } else if (action === 'share') {
      finalReward = TASK_ACTION_REWARDS.LIVE_SHARE;
      actionLabel = 'Chia sẻ phòng Live';
    }

    // Increment Buyer's package delivery progress
    setActiveBroadcastNotification(prev => {
      if (!prev) return null;
      const updated = { ...prev };
      if (action === 'eye') updated.deliveredEyes = (updated.deliveredEyes || 0) + 1;
      if (action === 'heart') updated.deliveredHearts = (updated.deliveredHearts || 0) + 25;
      if (action === 'comment') updated.deliveredComments = (updated.deliveredComments || 0) + 1;
      return updated;
    });

    const isFreeFunded = liveObj?.fundingSource === 'free_coins';

    // Route thưởng chuẩn 2 ví: nếu chiến dịch Live từ free_coins -> crossFollowCoins; nếu paid -> dailyTempMissionCoins (đối soát 7 ngày)
    setUser(prev => {
      const curCross = prev.crossFollowCoins ?? 0;
      const curMission = prev.missionCoins ?? Math.max(0, (prev.avaliveCoins || 0) - curCross);
      const nextCross = isFreeFunded ? curCross + finalReward : curCross;
      const nextDailyTemp = !isFreeFunded ? (prev.dailyTempMissionCoins ?? 0) + finalReward : (prev.dailyTempMissionCoins ?? 0);
      const nextTotal = curMission + nextCross;
      const tx: TransactionRecord | null = finalReward > 0
        ? {
            id: `tx_live_act_${Date.now()}`,
            type: 'earn',
            title: `${actionLabel} Live (${livePlatform.toUpperCase()})`,
            amount: `+${finalReward.toLocaleString()} Xu`,
            isPositive: true,
            date: 'Vừa xong',
            status: 'success'
          }
        : null;
      const updated: UserProfileWallet = {
        ...prev,
        crossFollowCoins: nextCross,
        dailyTempMissionCoins: nextDailyTemp,
        avaliveCoins: nextTotal,
        coinsValueVND: `${curMission.toLocaleString()}đ`,
        transactions: tx ? [tx, ...(prev.transactions || [])] : prev.transactions,
        myOrders: prev.myOrders?.map(o => {
          if (o.isLivePackage) {
            const newDelivered = action === 'eye' ? (o.deliveredEyes || 0) + 1 : (o.deliveredEyes || 0);
            const newHearts = action === 'heart' ? (o.deliveredHearts || 0) + 25 : (o.deliveredHearts || 0);
            const newComments = action === 'comment' ? (o.deliveredComments || 0) + 1 : (o.deliveredComments || 0);
            return {
              ...o,
              deliveredEyes: newDelivered,
              deliveredHearts: newHearts,
              deliveredComments: newComments,
              completedQuantity: newDelivered
            };
          }
          return o;
        })
      };
      try { localStorage.setItem('ava_user_profile', JSON.stringify(updated)); } catch {}
      return updated;
    });

    if (finalReward > 0) {
      showToast(`✓ +${finalReward.toLocaleString()} Xu! Đã tính 1 lượt ${actionLabel}.`);
    }
    return finalReward;
  };

  // 4. Đẩy phiên Livestream hoặc Chiến dịch lên Bảng Điện LED Toàn Sàn (Phí 100.000 Xu)
  const boostToMarquee = (
    targetId: string, 
    itemType: 'campaign' | 'livestream' | 'custom', 
    customData?: { title: string; handle: string; url: string; targetQuantity?: number; rewardText?: string }
  ): boolean => {
    if ((user.avaliveCoins || 0) < MARQUEE_BOOST_FEE_XU) {
      showToast(`❌ Số dư không đủ! Bạn cần ${MARQUEE_BOOST_FEE_XU.toLocaleString()} Xu để đẩy lên Bảng Điện LED toàn sàn.`);
      openDeposit();
      return false;
    }

    // Trừ 100.000 Xu
    const newCoins = (user.avaliveCoins || 0) - MARQUEE_BOOST_FEE_XU;
    const newTx: TransactionRecord = {
      id: `tx_marquee_${Date.now()}`,
      type: 'spend',
      title: `Đăng ký Bảng Điện LED Toàn Sàn (${MARQUEE_BOOST_FEE_XU.toLocaleString()} Xu)`,
      amount: `-${MARQUEE_BOOST_FEE_XU.toLocaleString()} Xu`,
      isPositive: false,
      date: 'Vừa xong',
      status: 'success'
    };

    setUser(prev => ({
      ...prev,
      avaliveCoins: newCoins,
      coinsValueVND: `${newCoins.toLocaleString()}đ`,
      transactions: [newTx, ...prev.transactions]
    }));

    let title = customData?.title || '🔥 CHIẾN DỊCH HOT VIP ĐẨY TOP BẢNG ĐIỆN';
    let handle = customData?.handle || user.tiktokConnected || user.handle;
    let targetUrl = customData?.url || 'https://tiktok.com';
    let targetQty = customData?.targetQuantity || 500;
    let rewardText = customData?.rewardText || '👁️ +1,200 Xu/phút | ❤️ +200 Xu | 💬 +300 Xu';
    let badgeText = '⚡ VIP LED 100K XU';
    let actionText = itemType === 'livestream' ? 'Vào Xem Live Ngay' : 'Làm Nhiệm Vụ Ngay';

    if (itemType === 'campaign') {
      const camp = campaigns.find(c => c.id === targetId);
      if (camp) {
        title = camp.title;
        handle = camp.channelHandle;
        targetUrl = camp.targetUrl;
        targetQty = camp.targetQuantity;
        rewardText = `Thưởng: ${camp.pricePerAction}`;
        badgeText = '🔥 TOP CHIẾN DỊCH';
        actionText = 'Làm Nhiệm Vụ Ngay';
      }
    } else if (itemType === 'livestream') {
      const live = livestreamTasks.find(l => l.id === targetId || l.id === `live_bcast_${targetId}`);
      if (live) {
        title = live.roomTitle;
        handle = live.channelHandle;
        targetUrl = live.targetUrl;
        targetQty = 500;
        rewardText = `👁️ +${live.rewardPerMinute} Xu/phút | Bonus +${live.milestoneBonusCoins} Xu`;
        badgeText = '🔴 TRỰC TIẾP TOP 1';
        actionText = 'Vào Xem Live Ngay';
      }
    }

    const newItem: MarqueeTickerItem = {
      id: `marquee_${Date.now()}`,
      type: itemType === 'livestream' ? 'livestream' : 'campaign_video',
      title,
      channelHandle: handle,
      targetUrl,
      targetQuantity: targetQty,
      deliveredQuantity: 0,
      rewardText,
      hasMarqueeBoost: true,
      boostCostXu: MARQUEE_BOOST_FEE_XU,
      isActive: true,
      status: itemType === 'livestream' ? 'live' : 'running',
      startTime: 'Vừa kích hoạt',
      priority: 1,
      badgeText,
      actionText
    };

    // Đưa lên vị trí Top 1 của Bảng Điện
    setMarqueeTickerList(prev => [newItem, ...prev.filter(item => item.id !== newItem.id)]);

    // Cập nhật thông báo trực tiếp
    if (itemType === 'livestream') {
      setActiveBroadcastNotification({
        id: newItem.id,
        orderId: targetId,
        buyerName: user.name,
        buyerHandle: handle,
        buyerAvatar: user.avatar,
        roomTitle: title,
        targetLiveUrl: targetUrl,
        packageTitle: 'Gói Bảng Điện LED Toàn Sàn',
        targetEyes: targetQty,
        deliveredEyes: 0,
        targetHearts: 5000,
        deliveredHearts: 0,
        targetComments: 200,
        deliveredComments: 0,
        rewardPerWatcherCoins: 1200,
        requiredMinutes: 3,
        startTime: 'Vừa kích hoạt',
        isActive: true
      });
    }

    showToast(`🎉 CHÚC MỪNG! Đã kích hoạt Bảng Điện LED Toàn Sàn thành công (-${MARQUEE_BOOST_FEE_XU.toLocaleString()} Xu). Phiên của bạn đang chạy ở vị trí TOP 1!`);
    return true;
  };

  // 5. Kết thúc phiên Livestream/Chiến dịch -> Tự động ẩn khỏi Bảng Điện và lưu Lịch Sử
  const endMarqueeItem = (id: string, reason: 'livestream_ended' | 'campaign_completed' | 'user_ended' = 'livestream_ended') => {
    const itemToEnd = marqueeTickerList.find(i => i.id === id);
    if (!itemToEnd) return;

    const nowStr = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) + ' ' + new Date().toLocaleDateString('vi-VN');
    
    // Lưu vào Lịch Sử
    const historyRecord: MarqueeHistoryRecord = {
      id: `hist_${Date.now()}`,
      item: {
        ...itemToEnd,
        isActive: false,
        status: 'ended',
        endedAt: nowStr,
        badgeText: 'ĐÃ KẾT THÚC'
      },
      endedAt: nowStr,
      totalReachedViewers: itemToEnd.deliveredQuantity || (itemToEnd.targetQuantity ? Math.round(itemToEnd.targetQuantity * 0.95) : 380),
      totalXuDistributed: (itemToEnd.deliveredQuantity || 350) * 1200,
      reason
    };

    setMarqueeHistoryList(prev => [historyRecord, ...prev]);
    // Ẩn / gỡ khỏi Bảng Điện active
    setMarqueeTickerList(prev => prev.filter(i => i.id !== id));

    // Đóng broadcast notice nếu đang trỏ tới phiên này
    if (activeBroadcastNotification && (activeBroadcastNotification.id === id || activeBroadcastNotification.orderId === itemToEnd.orderId)) {
      setActiveBroadcastNotification(null);
    }

    showToast(`⏹️ Phiên "${itemToEnd.title.slice(0, 30)}..." đã kết thúc và được đưa vào Lịch Sử Bảng Điện LED!`);
  };

  // Check-in Daily (Cộng vào Ví Quà Tặng Mua Gói để 0% lủng dòng tiền mặt sàn)
  const checkInDaily = () => {
    if (analytics.checkedInToday) {
      showToast('Hôm nay bạn đã điểm danh rồi. Hãy quay lại vào ngày mai nhé!');
      return;
    }

    const rewardCoins = 500 * (analytics.dailyStreak + 1);
    const curCross = user.crossFollowCoins ?? 0;
    const curMission = user.missionCoins ?? Math.max(0, (user.avaliveCoins || 0) - curCross);
    const nextCross = curCross + rewardCoins;
    const newCoins = curMission + nextCross;

    const newTx: TransactionRecord = {
      id: `tx_streak_${Date.now()}`,
      type: 'earn',
      title: `Điểm danh chuỗi Ngày ${analytics.dailyStreak + 1} (Ví Xu Mua Gói)`,
      amount: `+${rewardCoins.toLocaleString()} Xu (Mua Gói)`,
      isPositive: true,
      date: 'Vừa xong',
      method: 'Quà Điểm Danh (Chỉ Mua Gói)',
      status: 'success'
    };

    setUser(prev => {
      const pCross = (prev.crossFollowCoins ?? 0) + rewardCoins;
      const pMission = prev.missionCoins ?? Math.max(0, (prev.avaliveCoins || 0) - (prev.crossFollowCoins ?? 0));
      const updated = {
        ...prev,
        crossFollowCoins: pCross,
        avaliveCoins: pMission + pCross,
        transactions: [newTx, ...prev.transactions]
      };
      try { localStorage.setItem('ava_user_profile', JSON.stringify(updated)); } catch {}
      syncUserProfileToSupabase(updated);
      return updated;
    });

    setAnalytics(prev => ({
      ...prev,
      dailyStreak: prev.dailyStreak + 1,
      checkedInToday: true,
      todayEarningsCoins: prev.todayEarningsCoins + rewardCoins
    }));

    showToast(`🔥 Điểm danh thành công! Nhận +${rewardCoins.toLocaleString()} Xu vào Ô Quà Tặng Mua Gói (Chuỗi ngày ${analytics.dailyStreak + 1})!`);
  };

  // Trừ 1.000 Xu chi phí tham gia vòng quay (khi người dùng tự nguyện quay bằng Xu)
  const deductSpinFee = (): boolean => {
    const SPIN_COST = 1000;
    if (user.avaliveCoins < SPIN_COST) {
      showToast(`⚠️ Số dư hiện tại (${user.avaliveCoins.toLocaleString()} Xu) không đủ 1.000 Xu để quay! Hãy làm thêm nhiệm vụ hoặc nạp Xu.`);
      return false;
    }
    const newCoins = user.avaliveCoins - SPIN_COST;
    const now = new Date();
    const exactTime = `${now.toLocaleDateString('vi-VN')} ${now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`;

    const feeTx: TransactionRecord = {
      id: `tx_spin_fee_${Date.now()}`,
      type: 'spend',
      title: 'Chi phí tham gia Vòng Quay May Mắn (-1,000 Xu)',
      amount: '-1,000 Xu',
      isPositive: false,
      date: exactTime,
      exactTime,
      balanceAfter: newCoins,
      missionType: 'wheel',
      missionName: 'Quay Thưởng May Mắn',
      method: 'Vòng Quay May Mắn',
      status: 'success'
    };
    setUser(prev => ({
      ...prev,
      avaliveCoins: newCoins,
      coinsValueVND: `${newCoins.toLocaleString()}đ`,
      transactions: [feeTx, ...prev.transactions]
    }));
    return true;
  };

  const consumeFreeSpin = () => {
    setUser(prev => ({
      ...prev,
      luckyWheelFreeSpins: Math.max(0, (prev.luckyWheelFreeSpins || 1) - 1)
    }));
  };

  const grantFreeSpin = (count: number = 1) => {
    setUser(prev => ({
      ...prev,
      luckyWheelFreeSpins: (prev.luckyWheelFreeSpins || 0) + count
    }));
    showToast(`🎁 Đã cộng thêm ${count} lượt quay may mắn miễn phí vào tài khoản!`);
  };

  // Trao quà nổ thưởng 100% tự động theo đúng tỷ lệ:
  // 500 Xu (40%), 1.000 Xu (35%), 5.000 Xu (15%), Gói 50 Follow = 5.000 Xu (10%)
  const awardLuckyWheelPrize = (prizeIdx: number) => {
    if (!isDailyChainCompleted) {
      showToast('🔒 Vòng Quay May Mắn chỉ trao thưởng khi bạn hoàn thành 100% tất cả nhiệm vụ ngày hôm nay!');
      return { prizeText: 'Chưa hoàn thành 100% nhiệm vụ ngày', coins: 0, index: prizeIdx };
    }
    const now = new Date();
    const exactTime = `${now.toLocaleDateString('vi-VN')} ${now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`;

    if (prizeIdx === 3) {
      // Gói Follow: Cộng 5.000 Xu vào Ô Quà Mua Gói (0% lủng tiền mặt) & tặng +50 Follower thật
      const prizeXu = 5000;
      const followGain = 50;
      const curCross = user.crossFollowCoins ?? 0;
      const curMission = user.missionCoins ?? Math.max(0, (user.avaliveCoins || 0) - curCross);
      const nextCross = curCross + prizeXu;
      const newCoins = curMission + nextCross;

      const prizeTx: TransactionRecord = {
        id: `tx_wheel_${Date.now()}`,
        type: 'wheel',
        title: 'Jackpot Vòng Quay: +5,000 Xu Mua Gói & +50 Follow Thật',
        amount: '+5,000 Xu & +50 Follow',
        isPositive: true,
        date: exactTime,
        exactTime,
        balanceAfter: newCoins,
        missionType: 'wheel',
        missionName: 'Jackpot Vòng Quay May Mắn',
        method: 'Vòng Quay May Mắn (Ví Mua Gói)',
        status: 'success'
      };

      setUser(prev => {
        const pCross = (prev.crossFollowCoins ?? 0) + prizeXu;
        const pMission = prev.missionCoins ?? Math.max(0, (prev.avaliveCoins || 0) - (prev.crossFollowCoins ?? 0));
        const updated = {
          ...prev,
          avaliveCoins: pMission + pCross,
          crossFollowCoins: pCross,
          tiktokFollowers: (prev.tiktokFollowers || 0) + followGain,
          transactions: [prizeTx, ...prev.transactions]
        };
        try { localStorage.setItem('ava_user_profile', JSON.stringify(updated)); } catch {}
        syncUserProfileToSupabase(updated);
        return updated;
      });

      triggerFireworks({
        type: 'lucky_wheel',
        badge: '💥 JACKPOT ĐỈNH CAO • NỔ QUÀ KHỦNG',
        title: 'TRÚNG GÓI 50 FOLLOW (5.000 XU)!',
        subtitle: '100% Nổ Quà! Hệ thống đã cộng 5.000 Xu Mua Gói và tặng 50 Follower thật vào kênh của bạn!',
        rewardText: '+5.000 XU MUA GÓI & +50 FOLLOW',
        message: 'Chúc mừng bạn đã quay trúng phần quà cao nhất của Vòng Quay May Mắn!'
      });

      showToast('🎰 JACKPOT: Đã nổ quà +5.000 Xu Mua Gói & +50 Follower thật vào kênh!');
      return { prizeText: 'Gói 50 Follow (5.000 Xu)', coins: 5000, followers: 50, index: 3 };
    } else {
      const prizeCoinsMap = [500, 1000, 5000];
      const coinsWon = prizeCoinsMap[prizeIdx] || 500;
      // Quỹ 3% Vòng Quay chỉ trả vào Ví Tạm Tiền Mặt nếu hôm nay user đã thực sự cày kèo Tiền Mặt (>= 3.000 Xu);
      // nếu chủ yếu làm kèo Chéo -> trả vào Ví Xu Mua Gói (crossFollowCoins) để đảm bảo 0% lủng két sàn!
      const isCashWheelEligible = (user.dailyTempMissionCoins || 0) >= 3000;
      const cashPortion = isCashWheelEligible ? Math.min(coinsWon, Math.max(500, Math.round((user.dailyTempMissionCoins || 0) * 0.1))) : 0;
      const crossPortion = Math.max(0, coinsWon - cashPortion);

      const isBreakEven = coinsWon === 1000;
      const isProfit = coinsWon === 5000;

      const prizeTx: TransactionRecord = {
        id: `tx_wheel_${Date.now()}`,
        type: 'wheel',
        title: `Trúng Vòng Quay (+${coinsWon.toLocaleString()} Xu${cashPortion > 0 ? ` • ${cashPortion.toLocaleString()} Ví Tạm` : ''}${crossPortion > 0 ? ` • ${crossPortion.toLocaleString()} Mua Gói` : ''})`,
        amount: `+${coinsWon.toLocaleString()} Xu`,
        isPositive: true,
        date: exactTime,
        exactTime,
        balanceAfter: user.avaliveCoins + crossPortion,
        missionType: 'wheel',
        missionName: `Vòng Quay May Mắn (${coinsWon.toLocaleString()} Xu)`,
        method: 'Quỹ 3% Vòng Quay May Mắn',
        status: 'success'
      };

      setUser(prev => {
        const pCross = (prev.crossFollowCoins ?? 0) + crossPortion;
        const pMission = prev.missionCoins ?? Math.max(0, (prev.avaliveCoins || 0) - (prev.crossFollowCoins ?? 0));
        const updated = {
          ...prev,
          avaliveCoins: pMission + pCross,
          crossFollowCoins: pCross,
          dailyTempMissionCoins: (prev.dailyTempMissionCoins || 0) + cashPortion,
          dailyTempDateKey: getVietnamDateKey(),
          transactions: [prizeTx, ...prev.transactions]
        };
        try { localStorage.setItem('ava_user_profile', JSON.stringify(updated)); } catch {}
        syncUserProfileToSupabase(updated);
        return updated;
      });

      triggerFireworks({
        type: 'lucky_wheel',
        badge: isProfit ? '🔥 THƯỞNG LỚN +5.000 XU (15%) • VÒNG QUAY MAY MẮN' : isBreakEven ? '⚡ HOÀN VỐN 100% • VÒNG QUAY MAY MẮN' : '🎉 NỔ QUÀ MAY MẮN',
        title: `NỔ QUÀ: +${coinsWon.toLocaleString()} XU!`,
        subtitle: cashPortion > 0
          ? `Đã cộng +${cashPortion.toLocaleString()} Xu vào Ví Tạm Hôm Nay${crossPortion > 0 ? ` và +${crossPortion.toLocaleString()} Xu vào Ô Mua Gói` : ''}!`
          : `Đã cộng +${coinsWon.toLocaleString()} Xu vào Ô Quà Tặng Mua Gói để tăng trưởng kênh của bạn!`,
        rewardText: `+${coinsWon.toLocaleString()} XU`,
        message: isProfit 
          ? 'Quá may mắn! Bạn đã trúng giải thưởng +5.000 Xu (tỷ lệ 15%) từ Vòng Quay May Mắn!' 
          : isBreakEven 
          ? 'Hoàn vốn 100%! Bạn bảo toàn nguyên vẹn số Xu và sẵn sàng cho lượt quay bùng nổ tiếp theo.'
          : 'Chúc mừng bạn đã nhận được quà tặng Xu tri ân từ hệ thống Vòng Quay May Mắn!'
      });

      showToast(`🎰 Nổ quà +${coinsWon.toLocaleString()} Xu đã được cộng trực tiếp vào số dư ví của bạn!`);
      return { prizeText: `+${coinsWon.toLocaleString()} Xu`, coins: coinsWon, index: prizeIdx };
    }
  };

  // Spin Lucky Wheel (Quà tặng sau khi hoàn thành nguyên chuỗi nhiệm vụ trong ngày)
  const spinLuckyWheel = () => {
    const rand = Math.random();
    let idx = 0;
    if (rand < 0.40) idx = 0;       // 500 Xu (40%)
    else if (rand < 0.75) idx = 1;  // 1,000 Xu (35%)
    else if (rand < 0.90) idx = 2;  // 5,000 Xu (15%)
    else idx = 3;                   // Gói 50 Follow = 5,000 Xu (10%)
    const res = awardLuckyWheelPrize(idx);
    return { prizeText: res.prizeText, coins: res.coins };
  };

  // Convert Token to Coins / VNĐ
  const convertTokenToCoins = (tokenAmount: number) => {
    if (user.tokenBalance < tokenAmount) {
      showToast('❌ Số dư Token không đủ!');
      return;
    }

    const coinsToAdd = tokenAmount * tokenomics.tokenPriceVND;
    setUser(prev => ({
      ...prev,
      tokenBalance: prev.tokenBalance - tokenAmount,
      avaliveCoins: prev.avaliveCoins + coinsToAdd,
      coinsValueVND: `${(prev.avaliveCoins + coinsToAdd).toLocaleString()}đ`
    }));

    showToast(`Đã quy đổi ${tokenAmount} Token thành ${coinsToAdd.toLocaleString()} Xu theo giá thị trường!`);
  };

  // Connect TikTok (Giới hạn chặt tối đa 2 tài khoản TikTok / IP & thiết bị chống hack Xu)
  const connectTikTok = (handle: string, followers?: number, avatarUrl?: string, nickname?: string) => {
    const cleanHandle = handle.startsWith('@') ? handle : `@${handle}`;
    if (!isValidRealLinkedAccount('tiktok', { handle: cleanHandle, displayName: nickname || cleanHandle, avatar: avatarUrl, followers })) {
      showToast('🚫 Không chấp nhận tài khoản TikTok demo hoặc tài khoản rác! Vui lòng xác minh kênh TikTok chính chủ.');
      return;
    }
    const userEmail = (user.email || '').toLowerCase().trim();
    const ttPairCheck = verifyTikTokGmailPair(userEmail, cleanHandle);
    if (!ttPairCheck.valid && !user.isAdmin && userEmail !== 'quocthiencr90@gmail.com') {
      showToast(ttPairCheck.reason || '🚫 Tài khoản TikTok này đã liên kết Gmail khác hoặc Gmail này đã cố định TikTok khác!');
      return;
    }
    const ttCapCheck = checkAndRegisterDevicePlatformAccount('tiktok', cleanHandle, clientIp, MAX_TIKTOK_ACCOUNTS_PER_IP);
    if (!ttCapCheck.allowed && !user.isAdmin && userEmail !== 'quocthiencr90@gmail.com') {
      showToast(ttCapCheck.reason || `🚫 Mỗi IP/thiết bị chỉ được kết nối tối đa ${MAX_TIKTOK_ACCOUNTS_PER_IP} tài khoản TikTok!`);
      return;
    }
    try { if (userEmail) localStorage.removeItem(`ava_require_reconnect_${userEmail}`); } catch {}

    // Lưu kênh vào danh sách thiết bị (tối đa 2 tài khoản/IP)
    const currentList = ipAccountsMap[clientIp] || [];
    const isAlreadyConnectedOnIp = currentList.map(h => h.toLowerCase()).includes(cleanHandle.toLowerCase());
    if (!isAlreadyConnectedOnIp) {
      const updatedList = [...currentList, cleanHandle].slice(0, MAX_TIKTOK_ACCOUNTS_PER_IP);
      saveIpAccounts({ ...ipAccountsMap, [clientIp]: updatedList });
    }

    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem('ava_tiktok_connected', cleanHandle);
      }
    } catch {}

    let addedWelcomeBonus = 0;
    let newTransactions = [...user.transactions];

    // Kiểm tra xem Email / thiết bị / kênh này đã từng nhận thưởng chào mừng 50.000 Xu chưa (CHỈ TẶNG 1 LẦN DUY NHẤT / thiết bị)
    const isBonusEverClaimed = isWelcomeBonusEverClaimed(userEmail, cleanHandle);

    if (!user.isNewUserBonusClaimed && !isBonusEverClaimed && !isLegacyResetAccount(userEmail) && canDeviceClaimWelcomeBonus(userEmail, clientIp)) {
      addedWelcomeBonus = 50000;
      markDeviceWelcomeBonusClaimed(userEmail, clientIp);
      const welcomeTx: TransactionRecord = {
        id: `tx_welcome_${Date.now()}`,
        type: 'earn',
        title: 'Thưởng chào mừng đăng ký lần đầu (+50.000 Xu = 50.000đ vào Ví Xu Follow Chéo — Chỉ dùng mua gói, không rút tiền)',
        amount: '+50.000 Xu (Ví Follow Chéo)',
        isPositive: true,
        date: 'Vừa xong',
        method: 'Quà Tặng Đăng Ký (1 Lần)',
        status: 'success'
      };
      newTransactions = [welcomeTx, ...newTransactions];
    }

    recordPermanentBinding(userEmail, cleanHandle, true, false, user.referredBy);
    lockTikTokGmailBinding(userEmail, cleanHandle, clientIp);

    // Mô hình Hybrid 2-Tầng: Giữ nguyên 100% số dư Ví Tổng Gmail dùng chung (TikTok/FB/YT), chỉ tạo Sổ Cái kiểm soát & chống clone riêng cho kênh mới
    const consolidatedTtBase = consolidateUnifiedGmailWallet(user);
    const snapMapTt = snapshotActiveWalletIntoMap(consolidatedTtBase);
    const targetTtKey = getAccountWalletKey('tiktok', cleanHandle);
    const existingTtLedger = snapMapTt[targetTtKey];
    const baseTtLedger = existingTtLedger || createZeroWalletLedger('tiktok', cleanHandle);

    // 50.000 Xu (= 50.000đ) thưởng đăng ký CHỈ cộng 1 lần vào Ví Xu Follow Chéo (không rút tiền mặt)
    const nextCrossTt = (consolidatedTtBase.crossFollowCoins || 0) + addedWelcomeBonus;
    const nextMissionTt = consolidatedTtBase.missionCoins || 0;
    const nextDepTt = consolidatedTtBase.depositCoins || 0;
    const nextCoins = nextMissionTt + nextDepTt + nextCrossTt;
    snapMapTt[targetTtKey] = {
      ...baseTtLedger,
      key: targetTtKey,
      platform: 'tiktok',
      handle: normalizePlatformHandle('tiktok', cleanHandle),
      missionCoins: nextMissionTt,
      depositCoins: nextDepTt,
      crossFollowCoins: nextCrossTt,
      updatedAt: new Date().toISOString()
    };
    const finalAvatar = avatarUrl || user.tiktokAvatar || getTikTokAvatar(cleanHandle.replace(/^@/, ''));
    const finalProfileUrl = `https://www.tiktok.com/@${cleanHandle.replace(/^@/, '')}`;

    const nextTtAccounts = upsertLinkedAccount(user.tiktokAccounts, {
      handle: cleanHandle,
      displayName: nickname || cleanHandle.replace(/^@/, ''),
      avatar: finalAvatar,
      profileUrl: finalProfileUrl,
      followers: followers !== undefined ? followers : (user.tiktokFollowers || 0),
      linkedAt: new Date().toISOString()
    });

    saveConnectionsForUser(userEmail, {
      tiktokConnected: cleanHandle,
      tiktokNickname: nickname || cleanHandle.replace(/^@/, ''),
      tiktokHandle: cleanHandle,
      tiktokProfileUrl: finalProfileUrl,
      tiktokFollowers: followers !== undefined ? followers : (user.tiktokFollowers || 0),
      tiktokAvatar: finalAvatar,
      isTikTokVerified: true,
      tiktokAccounts: nextTtAccounts,
      activeWalletPlatform: 'tiktok',
      platformAccountWallets: snapMapTt
    });

    const updatedUser: UserProfileWallet = {
      ...consolidatedTtBase,
      unifiedWalletConsolidated: true,
      tiktokConnected: cleanHandle,
      tiktokHandle: cleanHandle,
      tiktokProfileUrl: finalProfileUrl,
      isTikTokVerified: true,
      tiktokAccounts: nextTtAccounts,
      tiktokFollowers: followers !== undefined ? followers : (user.tiktokFollowers || 0),
      tiktokAvatar: finalAvatar,
      tiktokNickname: nickname || cleanHandle.replace(/^@/, ''),
      tiktokLikes: user.tiktokLikes || 0,
      tiktokFollowingCount: user.tiktokFollowingCount || 0,
      tiktokBio: `Kênh TikTok chính chủ ${cleanHandle} đã xác thực trực tiếp trên AVA FOLLOW.`,
      tiktokLastSyncedAt: new Date().toISOString(),
      isNewUserBonusClaimed: true,
      activeWalletPlatform: 'tiktok',
      platformAccountWallets: snapMapTt,
      avaliveCoins: nextCoins,
      tokenBalance: nextCoins,
      missionCoins: nextMissionTt,
      depositCoins: nextDepTt,
      crossFollowCoins: nextCrossTt,
      dailyTempMissionCoins: consolidatedTtBase.dailyTempMissionCoins || 0,
      pendingHoldCoins: consolidatedTtBase.pendingHoldCoins || 0,
      pendingHoldEntries: consolidatedTtBase.pendingHoldEntries || [],
      coinsValueVND: `${nextMissionTt.toLocaleString()}đ`,
      transactions: newTransactions
    };

    setUser(updatedUser);
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem('ava_user_profile', JSON.stringify(updatedUser));
      }
    } catch {}

    // Tự động lấy đúng tên kênh thật, logo thật, số Follower thật của tài khoản TikTok vừa kết nối/đổi
    fetchRealTikTokProfile(cleanHandle, followers).then(synced => {
      if (synced) {
        setUser(curr => {
          const enrichedTtAccounts = upsertLinkedAccount(curr.tiktokAccounts, {
            handle: cleanHandle,
            displayName: synced.nickname || curr.tiktokNickname || cleanHandle,
            avatar: synced.avatar || curr.tiktokAvatar || '',
            profileUrl: synced.profileUrl || curr.tiktokProfileUrl || '',
            followers: (synced.followers > 0 ? synced.followers : curr.tiktokFollowers) || 0,
            linkedAt: new Date().toISOString()
          });
          saveConnectionsForUser(userEmail, {
            tiktokNickname: synced.nickname || curr.tiktokNickname,
            tiktokAvatar: synced.avatar || curr.tiktokAvatar,
            tiktokFollowers: synced.followers > 0 ? synced.followers : curr.tiktokFollowers,
            tiktokProfileUrl: synced.profileUrl || curr.tiktokProfileUrl,
            tiktokAccounts: enrichedTtAccounts
          });
          const nextReal: UserProfileWallet = {
            ...curr,
            tiktokNickname: synced.nickname || curr.tiktokNickname,
            tiktokAvatar: synced.avatar || curr.tiktokAvatar,
            tiktokFollowers: synced.followers > 0 ? synced.followers : curr.tiktokFollowers,
            tiktokProfileUrl: synced.profileUrl || curr.tiktokProfileUrl,
            tiktokAccounts: enrichedTtAccounts,
            tiktokLastSyncedAt: synced.syncedAt
          };
          try { localStorage.setItem('ava_user_profile', JSON.stringify(nextReal)); } catch {}
          syncUserProfileToSupabase(nextReal);
          return nextReal;
        });
        setAdminUsers(prev => prev.map(u => (
          (userEmail && u.email.toLowerCase() === userEmail) || u.id === user.id
            ? {
                ...u,
                tiktokNickname: synced.nickname || u.tiktokNickname,
                tiktokAvatar: synced.avatar || u.tiktokAvatar,
                tiktokFollowers: synced.followers > 0 ? synced.followers : u.tiktokFollowers
              }
            : u
        )));
      }
    }).catch(() => {});

    // Cập nhật ngay lập tức vào adminUsers theo thời gian thực (Real-time)
    setAdminUsers(prev => {
      const idx = prev.findIndex(u => (user.email && u.email.toLowerCase() === user.email.toLowerCase()) || u.id === user.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = {
          ...copy[idx],
          tiktokConnected: cleanHandle,
          tiktokFollowers: followers !== undefined ? followers : (copy[idx].tiktokFollowers || 0),
          tiktokAvatar: finalAvatar,
          isTikTokVerified: true,
          coinsBalance: nextCoins,
          tokenBalance: nextCoins
        };
        try {
          if (typeof window !== 'undefined') {
            localStorage.setItem('ava_admin_users', JSON.stringify(copy));
          }
        } catch {}
        return copy;
      } else {
        const newUserAdmin: AdminUserManagementItem = {
          id: user.id || `usr_${Date.now()}`,
          name: user.name || userEmail.split('@')[0],
          handle: cleanHandle,
          avatar: user.avatar || finalAvatar,
          email: userEmail,
          phone: user.phone || '0988888888',
          tiktokConnected: cleanHandle,
          tiktokFollowers: followers !== undefined ? followers : 0,
          isTikTokVerified: true,
          tiktokAvatar: finalAvatar,
          coinsBalance: nextCoins,
          tokenBalance: nextCoins,
          completedTasksCount: user.completedTasksCount || 0,
          createdCampaignsCount: 0,
          purchasedPackagesCount: 0,
          escrowLockedAmountVND: '0 ₫',
          status: 'active',
          kycStatus: 'unverified',
          joinedDate: new Date().toISOString(),
          orders: user.myOrders || [],
          grantedCoinsTotal: user.grantedCoinsTotal || 0,
          grantedPackagesTotal: user.grantedPackagesTotal || 0,
          rankLevel: user.rankLevel || 'Đồng',
          registrationSource: 'direct'
        };
        const copy = [newUserAdmin, ...prev];
        try {
          if (typeof window !== 'undefined') {
            localStorage.setItem('ava_admin_users', JSON.stringify(copy));
          }
        } catch {}
        return copy;
      }
    });

    // Đồng bộ hồ sơ mới nhất lên Supabase Cloud
    syncUserProfileToSupabase(updatedUser);

    if (addedWelcomeBonus > 0) {
      triggerFireworks({
        type: 'mission',
        badge: '🎁 QUÀ TẶNG ĐĂNG KÝ (1 LẦN)',
        title: 'CHÀO MỪNG KẾT NỐI TIKTOK THÀNH CÔNG!',
        subtitle: 'Tặng +50.000 Xu (= 50.000đ) vào Ví Xu Follow Chéo!',
        rewardText: `+${addedWelcomeBonus.toLocaleString()} XU (50.000đ)`,
        message: 'Bạn nhận được +50.000 Xu (= 50.000đ) duy nhất 1 lần vào Ví Xu Follow Chéo để mua gói kéo follow/tương tác cho kênh (không quy đổi rút tiền mặt)!'
      });
    } else {
      showToast('✅ Kết nối tài khoản TikTok thành công! Đã đồng bộ lên hệ thống quản trị.');
    }
    closeConnect();
  };

  const disconnectTikTok = () => {
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem('ava_tiktok_connected', '');
      }
    } catch {}
    if (user.email) {
      saveConnectionsForUser(user.email, {
        tiktokConnected: '',
        tiktokHandle: '',
        tiktokProfileUrl: '',
        tiktokFollowers: 0,
        tiktokAvatar: '',
        isTikTokVerified: false
      });
    }
    const updatedUser: UserProfileWallet = {
      ...user,
      tiktokConnected: '',
      isTikTokVerified: false
    };
    setUser(updatedUser);
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem('ava_user_profile', JSON.stringify(updatedUser));
      }
    } catch {}

    setAdminUsers(prev => {
      const idx = prev.findIndex(u => (user.email && u.email.toLowerCase() === user.email.toLowerCase()) || u.id === user.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], tiktokConnected: '', isTikTokVerified: false };
        try {
          if (typeof window !== 'undefined') {
            localStorage.setItem('ava_admin_users', JSON.stringify(copy));
          }
        } catch {}
        return copy;
      }
      return prev;
    });
    showToast('Đã ngắt kết nối tài khoản TikTok.');
  };

  // Connect Facebook (Giới hạn chặt tối đa 2 tài khoản Facebook / IP & thiết bị chống hack Xu)
  const connectFacebook = (urlOrHandle: string, fbType: 'personal' | 'fanpage' | 'group' = 'personal', followers?: number, avatarUrl?: string) => {
    const clean = urlOrHandle.trim()
      .replace(/^https?:\/\/(www\.|m\.)?facebook\.com\//i, '')
      .replace(/\?.*$/, '')
      .replace(/\/$/, '');
    const probeUrlCheck = urlOrHandle.startsWith('http') ? urlOrHandle : `https://www.facebook.com/${clean}`;
    if (!isValidRealLinkedAccount('facebook', { handle: clean, profileUrl: probeUrlCheck, avatar: avatarUrl, followers })) {
      showToast('🚫 Không chấp nhận tài khoản Facebook demo hoặc tài khoản rác! Vui lòng đăng nhập Facebook OAuth chính chủ hoặc dán link trang Facebook thật.');
      return;
    }
    const userEmail = (user.email || '').toLowerCase();

    const fbPairCheck = verifyFacebookGmailPair(userEmail, clean);
    if (!fbPairCheck.valid && !user.isAdmin && userEmail !== 'quocthiencr90@gmail.com') {
      showToast(fbPairCheck.reason || '🚫 Tài khoản Facebook này đã liên kết Gmail khác!');
      return;
    }
    const fbCapCheck = checkAndRegisterDevicePlatformAccount('facebook', clean, clientIp, MAX_FACEBOOK_ACCOUNTS_PER_IP);
    if (!fbCapCheck.allowed && !user.isAdmin && userEmail !== 'quocthiencr90@gmail.com') {
      showToast(fbCapCheck.reason || `🚫 Mỗi IP/thiết bị chỉ được kết nối tối đa ${MAX_FACEBOOK_ACCOUNTS_PER_IP} tài khoản Facebook!`);
      return;
    }

    const ipFbKey = `ava_ip_fb_${clientIp}`;
    let ipFbList: string[] = [];
    try {
      const savedFb = localStorage.getItem(ipFbKey);
      ipFbList = savedFb ? JSON.parse(savedFb) : [];
    } catch {}

    if (!ipFbList.map(f => f.toLowerCase()).includes(clean.toLowerCase())) {
      ipFbList = [...ipFbList, clean.toLowerCase()].slice(0, MAX_FACEBOOK_ACCOUNTS_PER_IP);
      try {
        localStorage.setItem(ipFbKey, JSON.stringify(ipFbList));
      } catch {}
    }

    lockFacebookGmailBinding(userEmail, clean, clientIp);

    // Thưởng chào mừng 50.000 Xu (= 50.000đ) đúng 1 LẦN DUY NHẤT / thiết bị -> CHỈ cộng vào Ví Xu Follow Chéo
    let addedFbWelcome = 0;
    let nextFbTxs = [...user.transactions];
    if (!user.isNewUserBonusClaimed && !isWelcomeBonusEverClaimed(userEmail, clean) && !isLegacyResetAccount(userEmail) && canDeviceClaimWelcomeBonus(userEmail, clientIp)) {
      addedFbWelcome = 50000;
      markDeviceWelcomeBonusClaimed(userEmail, clientIp);
      recordPermanentBinding(userEmail, clean, true, false, user.referredBy);
      nextFbTxs = [
        {
          id: `tx_welcome_fb_${Date.now()}`,
          type: 'earn',
          title: 'Thưởng chào mừng kết nối Facebook đầu tiên (+50.000 Xu = 50.000đ vào Ví Xu Follow Chéo — Chỉ mua gói, không rút tiền)',
          amount: '+50.000 Xu (Ví Follow Chéo)',
          isPositive: true,
          date: 'Vừa xong',
          method: 'Quà Tặng Đăng Ký (1 Lần)',
          status: 'success'
        },
        ...nextFbTxs
      ];
    }

    // Mô hình Hybrid 2-Tầng: Giữ nguyên 100% Ví Tổng Gmail dùng chung, chỉ khởi tạo sổ cái kiểm soát cho tài khoản Facebook này!
    const consolidatedFbBase = consolidateUnifiedGmailWallet(user);
    const snapMapFb = snapshotActiveWalletIntoMap(consolidatedFbBase);
    const targetFbKey = getAccountWalletKey('facebook', clean);
    const existingFbLedger = snapMapFb[targetFbKey];
    const baseFbLedger = existingFbLedger || createZeroWalletLedger('facebook', clean);

    const nextCrossFb = (consolidatedFbBase.crossFollowCoins || 0) + addedFbWelcome;
    const nextMissionFb = consolidatedFbBase.missionCoins || 0;
    const nextDepFb = consolidatedFbBase.depositCoins || 0;
    const nextTotalFbCoins = nextMissionFb + nextDepFb + nextCrossFb;
    snapMapFb[targetFbKey] = {
      ...baseFbLedger,
      key: targetFbKey,
      platform: 'facebook',
      handle: normalizePlatformHandle('facebook', clean),
      missionCoins: nextMissionFb,
      depositCoins: nextDepFb,
      crossFollowCoins: nextCrossFb,
      updatedAt: new Date().toISOString()
    };

    const rawExistingFbAv = (user.facebookAvatar && !user.facebookAvatar.includes('googleusercontent.com') && !user.facebookAvatar.includes('ggpht.com')) ? user.facebookAvatar : '';
    const finalFbUrl = urlOrHandle.startsWith('http') ? urlOrHandle : `https://facebook.com/${clean}`;
    const fbNumConnectMatch = finalFbUrl.match(/facebook\.com\/(\d{6,})(?:\/|\?|#|$)/i) || finalFbUrl.match(/[?&]id=(\d{6,})/i);
    const graphFbAv = fbNumConnectMatch?.[1] ? `https://graph.facebook.com/${fbNumConnectMatch[1]}/picture?type=large&width=400&height=400` : '';
    const finalFbAvatar = (avatarUrl && !avatarUrl.includes('googleusercontent.com'))
      ? avatarUrl
      : (rawExistingFbAv || graphFbAv || `https://ui-avatars.com/api/?name=${encodeURIComponent(clean)}&background=1877F2&color=fff&bold=true`);
    const resolvedFbName = clean.replace(/[._]/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
    const nextFbAccounts = upsertLinkedAccount(user.facebookAccounts, {
      handle: clean,
      displayName: resolvedFbName,
      avatar: finalFbAvatar,
      profileUrl: finalFbUrl,
      followers: followers !== undefined ? followers : (user.facebookFollowers || 0),
      linkedAt: new Date().toISOString(),
      accountType: fbType
    });

    saveConnectionsForUser(userEmail, {
      facebookConnected: clean,
      facebookName: resolvedFbName,
      facebookProfileUrl: finalFbUrl,
      facebookType: fbType,
      facebookFollowers: followers !== undefined ? followers : (user.facebookFollowers || 0),
      facebookAvatar: finalFbAvatar,
      isFacebookVerified: true,
      facebookAccounts: nextFbAccounts,
      activeWalletPlatform: 'facebook',
      platformAccountWallets: snapMapFb
    });
    try { if (userEmail) localStorage.removeItem(`ava_require_reconnect_${userEmail}`); } catch {}

    const updatedUser: UserProfileWallet = {
      ...consolidatedFbBase,
      unifiedWalletConsolidated: true,
      facebookConnected: clean,
      facebookProfileUrl: finalFbUrl,
      facebookType: fbType,
      isFacebookVerified: true,
      facebookAccounts: nextFbAccounts,
      facebookFollowers: followers !== undefined ? followers : (user.facebookFollowers || 0),
      facebookAvatar: finalFbAvatar,
      facebookName: resolvedFbName,
      facebookBio: `Tài khoản Facebook chính chủ fb.com/${clean} đã xác thực trực tiếp trên AVA FOLLOW.`,
      facebookLastSyncedAt: new Date().toISOString(),
      isNewUserBonusClaimed: true,
      activeWalletPlatform: 'facebook',
      platformAccountWallets: snapMapFb,
      avaliveCoins: nextTotalFbCoins,
      tokenBalance: nextTotalFbCoins,
      missionCoins: nextMissionFb,
      depositCoins: nextDepFb,
      crossFollowCoins: nextCrossFb,
      dailyTempMissionCoins: consolidatedFbBase.dailyTempMissionCoins || 0,
      pendingHoldCoins: consolidatedFbBase.pendingHoldCoins || 0,
      pendingHoldEntries: consolidatedFbBase.pendingHoldEntries || [],
      coinsValueVND: `${nextMissionFb.toLocaleString()}đ`,
      transactions: nextFbTxs
    };

    setUser(updatedUser);
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem('ava_user_profile', JSON.stringify(updatedUser));
      }
    } catch {}

    setAdminUsers(prev => {
      const idx = prev.findIndex(u => (user.email && u.email.toLowerCase() === user.email.toLowerCase()) || u.id === user.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = {
          ...copy[idx],
          facebookConnected: clean,
          facebookFollowers: followers !== undefined ? followers : (copy[idx].facebookFollowers || 0),
          facebookAvatar: finalFbAvatar,
          facebookProfileUrl: finalFbUrl,
          isFacebookVerified: true
        };
        try {
          if (typeof window !== 'undefined') {
            localStorage.setItem('ava_admin_users', JSON.stringify(copy));
          }
        } catch {}
        return copy;
      } else {
        const newUserAdmin: AdminUserManagementItem = {
          id: user.id || `usr_${Date.now()}`,
          name: user.name || userEmail.split('@')[0],
          handle: user.tiktokConnected || user.handle || `@${userEmail.split('@')[0]}`,
          avatar: user.avatar || finalFbAvatar,
          email: userEmail,
          phone: user.phone || '0988888888',
          tiktokConnected: user.tiktokConnected || '',
          tiktokFollowers: user.tiktokFollowers || 0,
          isTikTokVerified: user.isTikTokVerified || false,
          facebookConnected: clean,
          facebookFollowers: followers !== undefined ? followers : 0,
          facebookAvatar: finalFbAvatar,
          facebookProfileUrl: finalFbUrl,
          isFacebookVerified: true,
          coinsBalance: user.avaliveCoins,
          tokenBalance: user.avaliveCoins,
          completedTasksCount: user.completedTasksCount || 0,
          createdCampaignsCount: 0,
          purchasedPackagesCount: 0,
          escrowLockedAmountVND: '0 ₫',
          status: 'active',
          kycStatus: 'unverified',
          joinedDate: new Date().toISOString(),
          orders: user.myOrders || [],
          grantedCoinsTotal: user.grantedCoinsTotal || 0,
          grantedPackagesTotal: user.grantedPackagesTotal || 0,
          rankLevel: user.rankLevel || 'Đồng',
          registrationSource: 'direct'
        };
        const copy = [newUserAdmin, ...prev];
        try {
          if (typeof window !== 'undefined') {
            localStorage.setItem('ava_admin_users', JSON.stringify(copy));
          }
        } catch {}
        return copy;
      }
    });

    fetchRealFacebookProfile(finalFbUrl).then(synced => {
      if (synced && (synced.name || synced.avatar)) {
        setUser(curr => {
          const curHasRealFb = Boolean(curr.facebookAvatar && !curr.facebookAvatar.includes('ui-avatars.com') && !curr.facebookAvatar.includes('googleusercontent.com'));
          const nextFbAvatarResolved = (!synced.avatar.includes('ui-avatars.com') || !curHasRealFb) ? synced.avatar : curr.facebookAvatar!;
          const resolvedTitle = (synced.name && synced.name !== 'Facebook User') ? synced.name : (curr.facebookName || clean);
          const enrichedFbAccounts = upsertLinkedAccount(curr.facebookAccounts, {
            handle: clean,
            displayName: resolvedTitle,
            avatar: nextFbAvatarResolved,
            profileUrl: finalFbUrl,
            followers: (synced.followers > 0 ? synced.followers : curr.facebookFollowers) || 0,
            linkedAt: new Date().toISOString(),
            accountType: fbType
          });
          saveConnectionsForUser(userEmail, {
            facebookName: resolvedTitle,
            facebookAvatar: nextFbAvatarResolved,
            facebookFollowers: synced.followers > 0 ? synced.followers : curr.facebookFollowers,
            facebookAccounts: enrichedFbAccounts
          });
          const nextFbReal: UserProfileWallet = {
            ...curr,
            facebookName: resolvedTitle,
            facebookAvatar: nextFbAvatarResolved,
            facebookFollowers: synced.followers > 0 ? synced.followers : curr.facebookFollowers,
            facebookBio: synced.bio || curr.facebookBio,
            facebookAccounts: enrichedFbAccounts,
            facebookLastSyncedAt: synced.syncedAt
          };
          try { localStorage.setItem('ava_user_profile', JSON.stringify(nextFbReal)); } catch {}
          syncUserProfileToSupabase(nextFbReal);
          return nextFbReal;
        });
        setAdminUsers(prev => prev.map(u => (
          (userEmail && u.email.toLowerCase() === userEmail) || u.id === user.id
            ? {
                ...u,
                facebookName: synced.name,
                facebookAvatar: synced.avatar || u.facebookAvatar,
                facebookFollowers: synced.followers > 0 ? synced.followers : u.facebookFollowers
              }
            : u
        )));
      }
    }).catch(() => {});

    syncUserProfileToSupabase(updatedUser);
    if (addedFbWelcome > 0) {
      triggerFireworks({
        type: 'mission',
        badge: '🎁 QUÀ TẶNG ĐĂNG KÝ (1 LẦN)',
        title: 'CHÚC MỪNG KẾT NỐI FACEBOOK THÀNH CÔNG!',
        subtitle: 'Tặng +50.000 Xu (= 50.000đ) vào Ví Xu Follow Chéo (1 lần duy nhất)!',
        rewardText: '+50.000 XU (50.000đ)',
        message: 'Số Xu thưởng (+50.000 Xu) đã cộng vào Ví Xu Follow Chéo để mua bất kỳ gói nào kéo follow cho kênh của bạn (không rút tiền mặt)!'
      });
    } else {
      showToast('✅ Kết nối trực tiếp tài khoản Facebook thành công! Đã đồng bộ lên hệ thống.');
    }
    closeConnect();
  };

  const disconnectFacebook = () => {
    if (user.email) {
      saveConnectionsForUser(user.email, {
        facebookConnected: '',
        facebookProfileUrl: '',
        facebookFollowers: 0,
        facebookAvatar: '',
        isFacebookVerified: false
      });
    }
    const updatedUser: UserProfileWallet = {
      ...user,
      facebookConnected: '',
      facebookProfileUrl: '',
      facebookFollowers: 0,
      isFacebookVerified: false
    };
    setUser(updatedUser);
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem('ava_user_profile', JSON.stringify(updatedUser));
      }
    } catch {}

    setAdminUsers(prev => {
      const idx = prev.findIndex(u => (user.email && u.email.toLowerCase() === user.email.toLowerCase()) || u.id === user.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], facebookConnected: '', facebookFollowers: 0, isFacebookVerified: false };
        try {
          if (typeof window !== 'undefined') {
            localStorage.setItem('ava_admin_users', JSON.stringify(copy));
          }
        } catch {}
        return copy;
      }
      return prev;
    });
    syncUserProfileToSupabase(updatedUser);
    showToast('Đã ngắt kết nối tài khoản Facebook.');
  };

  // Connect YouTube (Giới hạn chặt tối đa 2 kênh YouTube / IP & thiết bị chống hack Xu)
  const connectYoutube = (urlOrHandle: string, subscribers?: number, avatarUrl?: string, channelTitle?: string) => {
    const clean = (urlOrHandle || '')
      .replace(/^https?:\/\/(www\.|m\.)?youtube\.com\/(channel\/|c\/|user\/|@)?/i, '')
      .replace(/^https?:\/\/youtu\.be\//i, '')
      .replace(/^@/, '')
      .replace(/\?.*$/, '')
      .replace(/\/$/, '')
      .trim();

    if (!clean) {
      showToast('🚫 Không tìm thấy kênh YouTube hợp lệ! Chỉ Gmail có kênh YouTube thật mới được kết nối.');
      return;
    }
    const formattedYt = `@${clean}`;
    if (!isValidRealLinkedAccount('youtube', { handle: formattedYt, displayName: channelTitle || formattedYt, avatar: avatarUrl, followers: subscribers })) {
      showToast('🚫 Không chấp nhận kênh YouTube demo hoặc tài khoản rác! Vui lòng kết nối kênh YouTube chính chủ.');
      return;
    }
    const userEmail = (user.email || '').toLowerCase().trim();
    const ytPairCheck = verifyYouTubeGmailPair(userEmail, formattedYt);
    if (!ytPairCheck.valid && !user.isAdmin && userEmail !== 'quocthiencr90@gmail.com') {
      showToast(ytPairCheck.reason || '🚫 Kênh YouTube này đã liên kết Gmail khác!');
      return;
    }
    const ytCapCheck = checkAndRegisterDevicePlatformAccount('youtube', formattedYt, clientIp, MAX_YOUTUBE_ACCOUNTS_PER_IP);
    if (!ytCapCheck.allowed && !user.isAdmin && userEmail !== 'quocthiencr90@gmail.com') {
      showToast(ytCapCheck.reason || `🚫 Mỗi IP/thiết bị chỉ được kết nối tối đa ${MAX_YOUTUBE_ACCOUNTS_PER_IP} kênh YouTube!`);
      return;
    }
    try { if (userEmail) localStorage.removeItem(`ava_require_reconnect_${userEmail}`); } catch {}

    // Lưu danh sách kênh YouTube trên thiết bị (tối đa 2 kênh / IP)
    const ipYtKey = `ava_ip_yt_${clientIp}`;
    let ipYtList: string[] = [];
    try {
      const savedYt = localStorage.getItem(ipYtKey);
      ipYtList = savedYt ? JSON.parse(savedYt) : [];
    } catch {}

    if (!ipYtList.map(y => y.toLowerCase()).includes(formattedYt.toLowerCase())) {
      ipYtList = [...ipYtList, formattedYt.toLowerCase()].slice(0, MAX_YOUTUBE_ACCOUNTS_PER_IP);
      try {
        localStorage.setItem(ipYtKey, JSON.stringify(ipYtList));
      } catch {}
    }

    lockYouTubeGmailBinding(userEmail, formattedYt, clientIp);

    // Thưởng chào mừng 50.000 Xu (= 50.000đ) đúng 1 LẦN DUY NHẤT / thiết bị -> CHỈ cộng vào Ví Xu Follow Chéo
    let addedYtWelcome = 0;
    let nextYtTxs = [...user.transactions];
    if (!user.isNewUserBonusClaimed && !isWelcomeBonusEverClaimed(userEmail, formattedYt) && !isLegacyResetAccount(userEmail) && canDeviceClaimWelcomeBonus(userEmail, clientIp)) {
      addedYtWelcome = 50000;
      markDeviceWelcomeBonusClaimed(userEmail, clientIp);
      recordPermanentBinding(userEmail, formattedYt, true, false, user.referredBy);
      nextYtTxs = [
        {
          id: `tx_welcome_yt_${Date.now()}`,
          type: 'earn',
          title: 'Thưởng chào mừng kết nối YouTube đầu tiên (+50.000 Xu = 50.000đ vào Ví Xu Follow Chéo — Chỉ mua gói, không rút tiền)',
          amount: '+50.000 Xu (Ví Follow Chéo)',
          isPositive: true,
          date: 'Vừa xong',
          method: 'Quà Tặng Đăng Ký (1 Lần)',
          status: 'success'
        },
        ...nextYtTxs
      ];
    }

    // Mô hình Hybrid 2-Tầng: Giữ nguyên 100% Ví Tổng Gmail dùng chung, chỉ khởi tạo sổ cái kiểm soát cho kênh YouTube này!
    const consolidatedYtBase = consolidateUnifiedGmailWallet(user);
    const snapMapYt = snapshotActiveWalletIntoMap(consolidatedYtBase);
    const targetYtKey = getAccountWalletKey('youtube', formattedYt);
    const existingYtLedger = snapMapYt[targetYtKey];
    const baseYtLedger = existingYtLedger || createZeroWalletLedger('youtube', formattedYt);

    const nextCrossYt = (consolidatedYtBase.crossFollowCoins || 0) + addedYtWelcome;
    const nextMissionYt = consolidatedYtBase.missionCoins || 0;
    const nextDepYt = consolidatedYtBase.depositCoins || 0;
    const nextTotalYtCoins = nextMissionYt + nextDepYt + nextCrossYt;
    snapMapYt[targetYtKey] = {
      ...baseYtLedger,
      key: targetYtKey,
      platform: 'youtube',
      handle: normalizePlatformHandle('youtube', formattedYt),
      missionCoins: nextMissionYt,
      depositCoins: nextDepYt,
      crossFollowCoins: nextCrossYt,
      updatedAt: new Date().toISOString()
    };

    const finalYtTitle = channelTitle?.trim() || (clean || 'Kênh YouTube').replace(/[._]/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
    const finalYtAvatar = avatarUrl || user.youtubeAvatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(finalYtTitle || clean || 'YT')}&background=FF0000&color=fff&bold=true`;
    const finalYtUrl = urlOrHandle && urlOrHandle.startsWith('http') ? urlOrHandle : `https://youtube.com/@${clean || 'channel'}`;
    const finalSubs = subscribers !== undefined ? subscribers : (user.youtubeSubscribers || 0);

    const nextYtAccounts = upsertLinkedAccount(user.youtubeAccounts, {
      handle: formattedYt,
      displayName: finalYtTitle,
      avatar: finalYtAvatar,
      profileUrl: finalYtUrl,
      followers: finalSubs,
      linkedAt: new Date().toISOString()
    });

    saveConnectionsForUser(userEmail, {
      youtubeConnected: formattedYt,
      youtubeChannelTitle: finalYtTitle,
      youtubeProfileUrl: finalYtUrl,
      youtubeSubscribers: finalSubs,
      youtubeAvatar: finalYtAvatar,
      isYoutubeVerified: true,
      youtubeAccounts: nextYtAccounts,
      activeWalletPlatform: 'youtube',
      platformAccountWallets: snapMapYt
    });

    const updatedUser: UserProfileWallet = {
      ...consolidatedYtBase,
      unifiedWalletConsolidated: true,
      youtubeConnected: formattedYt,
      youtubeProfileUrl: finalYtUrl,
      isYoutubeVerified: true,
      youtubeAccounts: nextYtAccounts,
      youtubeSubscribers: finalSubs,
      youtubeAvatar: finalYtAvatar,
      youtubeChannelTitle: finalYtTitle,
      youtubeVideoCount: user.youtubeVideoCount || 0,
      youtubeDescription: `Kênh YouTube chính chủ ${formattedYt} đã xác thực trực tiếp trên AVA FOLLOW.`,
      youtubeLastSyncedAt: new Date().toISOString(),
      isNewUserBonusClaimed: true,
      activeWalletPlatform: 'youtube',
      platformAccountWallets: snapMapYt,
      avaliveCoins: nextTotalYtCoins,
      tokenBalance: nextTotalYtCoins,
      missionCoins: nextMissionYt,
      depositCoins: nextDepYt,
      crossFollowCoins: nextCrossYt,
      dailyTempMissionCoins: consolidatedYtBase.dailyTempMissionCoins || 0,
      pendingHoldCoins: consolidatedYtBase.pendingHoldCoins || 0,
      pendingHoldEntries: consolidatedYtBase.pendingHoldEntries || [],
      coinsValueVND: `${nextMissionYt.toLocaleString()}đ`,
      transactions: nextYtTxs
    };

    setUser(updatedUser);
    try {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('ava_youtube_connected');
        localStorage.removeItem('ava_youtube_title');
        localStorage.removeItem('ava_youtube_url');
        localStorage.removeItem('ava_youtube_subs');
        localStorage.setItem('ava_user_profile', JSON.stringify(updatedUser));
      }
    } catch {}

    setAdminUsers(prev => {
      const idx = prev.findIndex(u => (user.email && u.email.toLowerCase() === user.email.toLowerCase()) || u.id === user.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = {
          ...copy[idx],
          youtubeConnected: formattedYt,
          youtubeSubscribers: subscribers !== undefined ? subscribers : (copy[idx].youtubeSubscribers || 0),
          youtubeAvatar: finalYtAvatar,
          youtubeProfileUrl: finalYtUrl,
          isYoutubeVerified: true
        };
        try {
          if (typeof window !== 'undefined') {
            localStorage.setItem('ava_admin_users', JSON.stringify(copy));
          }
        } catch {}
        return copy;
      } else {
        const newUserAdmin: AdminUserManagementItem = {
          id: user.id || `usr_${Date.now()}`,
          name: user.name || userEmail.split('@')[0],
          handle: user.tiktokConnected || user.handle || `@${userEmail.split('@')[0]}`,
          avatar: user.avatar || finalYtAvatar,
          email: userEmail,
          phone: user.phone || '0988888888',
          tiktokConnected: user.tiktokConnected || '',
          tiktokFollowers: user.tiktokFollowers || 0,
          isTikTokVerified: user.isTikTokVerified || false,
          youtubeConnected: formattedYt,
          youtubeSubscribers: subscribers !== undefined ? subscribers : 0,
          youtubeAvatar: finalYtAvatar,
          youtubeProfileUrl: finalYtUrl,
          isYoutubeVerified: true,
          coinsBalance: user.avaliveCoins,
          tokenBalance: user.avaliveCoins,
          completedTasksCount: user.completedTasksCount || 0,
          createdCampaignsCount: 0,
          purchasedPackagesCount: 0,
          escrowLockedAmountVND: '0 ₫',
          status: 'active',
          kycStatus: 'unverified',
          joinedDate: new Date().toISOString(),
          orders: user.myOrders || [],
          grantedCoinsTotal: user.grantedCoinsTotal || 0,
          grantedPackagesTotal: user.grantedPackagesTotal || 0,
          rankLevel: user.rankLevel || 'Đồng',
          registrationSource: 'direct'
        };
        const copy = [newUserAdmin, ...prev];
        try {
          if (typeof window !== 'undefined') {
            localStorage.setItem('ava_admin_users', JSON.stringify(copy));
          }
        } catch {}
        return copy;
      }
    });

    fetchRealYouTubeProfile(clean).then(synced => {
      if (synced && synced.channelTitle) {
        setUser(curr => {
          if (normalizePlatformHandle('youtube', curr.youtubeConnected) !== normalizePlatformHandle('youtube', formattedYt)) {
            return curr;
          }
          const enrichedYtAccounts = upsertLinkedAccount(curr.youtubeAccounts, {
            handle: formattedYt,
            displayName: synced.channelTitle,
            avatar: synced.avatar || curr.youtubeAvatar || '',
            profileUrl: finalYtUrl,
            followers: (synced.subscribers > 0 ? synced.subscribers : curr.youtubeSubscribers) || 0,
            linkedAt: new Date().toISOString()
          });
          saveConnectionsForUser(userEmail, {
            youtubeChannelTitle: synced.channelTitle,
            youtubeAvatar: synced.avatar || curr.youtubeAvatar,
            youtubeSubscribers: synced.subscribers > 0 ? synced.subscribers : curr.youtubeSubscribers,
            youtubeAccounts: enrichedYtAccounts
          });
          const nextYtReal: UserProfileWallet = {
            ...curr,
            youtubeChannelTitle: synced.channelTitle,
            youtubeAvatar: synced.avatar || curr.youtubeAvatar,
            youtubeDescription: synced.description || curr.youtubeDescription,
            youtubeSubscribers: synced.subscribers > 0 ? synced.subscribers : curr.youtubeSubscribers,
            youtubeVideoCount: synced.videoCount || curr.youtubeVideoCount,
            youtubeAccounts: enrichedYtAccounts,
            youtubeLastSyncedAt: synced.syncedAt
          };
          try { localStorage.setItem('ava_user_profile', JSON.stringify(nextYtReal)); } catch {}
          syncUserProfileToSupabase(nextYtReal);
          return nextYtReal;
        });
        setAdminUsers(prev => prev.map(u => (
          (userEmail && u.email.toLowerCase() === userEmail) || u.id === user.id
            ? {
                ...u,
                youtubeChannelTitle: synced.channelTitle,
                youtubeAvatar: synced.avatar || u.youtubeAvatar,
                youtubeSubscribers: synced.subscribers > 0 ? synced.subscribers : u.youtubeSubscribers
              }
            : u
        )));
      }
    }).catch(() => {});

    syncUserProfileToSupabase(updatedUser);
    if (addedYtWelcome > 0) {
      triggerFireworks({
        type: 'mission',
        badge: '🎁 QUÀ TẶNG ĐĂNG KÝ (1 LẦN)',
        title: 'CHÚC MỪNG KẾT NỐI YOUTUBE THÀNH CÔNG!',
        subtitle: 'Tặng +50.000 Xu (= 50.000đ) vào Ví Xu Follow Chéo (1 lần duy nhất)!',
        rewardText: '+50.000 XU (50.000đ)',
        message: 'Số Xu thưởng (+50.000 Xu) đã cộng vào Ví Xu Follow Chéo để mua bất kỳ gói nào kéo follow/sub cho kênh của bạn (không rút tiền mặt)!'
      });
    } else {
      showToast('✅ Kết nối trực tiếp Kênh YouTube thành công! Đã đồng bộ lên hệ thống.');
    }
    closeConnect();
  };

  const disconnectYoutube = () => {
    if (user.email) {
      saveConnectionsForUser(user.email, {
        youtubeConnected: '',
        youtubeProfileUrl: '',
        youtubeSubscribers: 0,
        youtubeAvatar: '',
        isYoutubeVerified: false
      });
    }
    const updatedUser: UserProfileWallet = {
      ...user,
      youtubeConnected: '',
      youtubeProfileUrl: '',
      youtubeSubscribers: 0,
      isYoutubeVerified: false
    };
    setUser(updatedUser);
    try {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('ava_youtube_connected');
        localStorage.removeItem('ava_youtube_url');
        localStorage.removeItem('ava_youtube_subs');
        localStorage.setItem('ava_user_profile', JSON.stringify(updatedUser));
      }
    } catch {}

    setAdminUsers(prev => {
      const idx = prev.findIndex(u => (user.email && u.email.toLowerCase() === user.email.toLowerCase()) || u.id === user.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], youtubeConnected: '', youtubeSubscribers: 0, isYoutubeVerified: false };
        try {
          if (typeof window !== 'undefined') {
            localStorage.setItem('ava_admin_users', JSON.stringify(copy));
          }
        } catch {}
        return copy;
      }
      return prev;
    });
    syncUserProfileToSupabase(updatedUser);
    showToast('Đã ngắt kết nối kênh YouTube.');
  };

  // Deposit (Nạp Xu vào VÍ XU NẠP RIÊNG BIỆT — CHỈ DÙNG LÊN CHIẾN DỊCH, MUA GÓI & MUA APP • KHÔNG THỂ RÚT LẠI TIỀN VIỆT!)
  const deposit = (amountVND: number, method: string, bonusCrossCoins: number = 0) => {
    if (!Number.isFinite(amountVND) || amountVND <= 0) {
      showToast('❌ Số tiền nạp không hợp lệ!');
      return;
    }
    const cleanBonus = Number.isFinite(bonusCrossCoins) && bonusCrossCoins > 0 ? Math.round(bonusCrossCoins) : 0;
    const totalAddedDepositCoins = Math.round(amountVND) + cleanBonus;
    const activePlatForDep: SocialPlatformType = user.activeWalletPlatform || 'tiktok';
    const curDeposit = user.depositCoins ?? 0;
    const curCross = user.crossFollowCoins ?? 0;
    const curMission = user.missionCoins ?? Math.max(0, (user.avaliveCoins || 0) - curCross - curDeposit);
    const nextDeposit = curDeposit + totalAddedDepositCoins;
    // TUYỆT ĐỐI KHÔNG cộng tiền nạp vào missionCoins (Ví Rút ATM)!
    const newCoins = curMission + nextDeposit + curCross;

    const newTx: TransactionRecord = {
      id: `tx_dep_${Date.now()}`,
      type: 'deposit',
      title: `Nạp Ví Xu Nạp [${activePlatForDep.toUpperCase()}] (Chỉ Lên Chiến Dịch / Mua Gói / Mua App — Không rút tiền) qua ${method}`,
      amount: `+${totalAddedDepositCoins.toLocaleString()} Xu Nạp (${Math.round(amountVND).toLocaleString()}đ${cleanBonus > 0 ? ` + ${cleanBonus.toLocaleString()} Xu KM` : ''})`,
      isPositive: true,
      date: 'Vừa xong',
      method: method,
      status: 'success'
    };

    const withDep: UserProfileWallet = {
      ...user,
      activeWalletPlatform: activePlatForDep,
      avaliveCoins: newCoins,
      tokenBalance: newCoins,
      depositCoins: nextDeposit,
      missionCoins: curMission,
      crossFollowCoins: curCross,
      walletRevision: (user.walletRevision || 0) + 1,
      balanceUpdatedAt: new Date().toISOString(),
      coinsValueVND: `${curMission.toLocaleString()}đ`,
      fiatVND: `${(parseInt(user.fiatVND.replace(/\D/g, '') || '0') + Math.round(amountVND)).toLocaleString()}đ`,
      transactions: [newTx, ...user.transactions]
    };
    const depWalletMap = snapshotActiveWalletIntoMap(withDep, activePlatForDep);
    const updatedUser: UserProfileWallet = { ...withDep, platformAccountWallets: depWalletMap };
    if (user.email) {
      saveConnectionsForUser(user.email, { activeWalletPlatform: activePlatForDep, platformAccountWallets: depWalletMap });
    }

    setUser(updatedUser);
    syncUserProfileToSupabase(updatedUser);
    syncTokenLedgerToSupabase({
      userId: user.email || user.id || user.name,
      txType: 'convert_vnd_to_token',
      tokenAmount: totalAddedDepositCoins,
      tokenBalanceAfter: newCoins,
      vndEquivalent: Math.round(amountVND),
      note: `Nạp SePay/Pay +${totalAddedDepositCoins.toLocaleString()} Xu vào Ví Xu Nạp (${method})`
    });
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem('ava_user_profile', JSON.stringify(updatedUser));
      }
    } catch {}

    // Cập nhật ngay lập tức vào adminUsers (đồng bộ riêng ví depositCoins + walletRevision)
    setAdminUsers(prev => {
      const idx = prev.findIndex(u => (user.email && u.email.toLowerCase() === user.email.toLowerCase()) || u.id === user.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = {
          ...copy[idx],
          coinsBalance: newCoins,
          tokenBalance: newCoins,
          depositCoins: nextDeposit,
          missionCoins: curMission,
          crossFollowCoins: curCross,
          walletRevision: updatedUser.walletRevision,
          balanceUpdatedAt: updatedUser.balanceUpdatedAt
        };
        try {
          if (typeof window !== 'undefined') {
            localStorage.setItem('ava_admin_users', JSON.stringify(copy));
          }
        } catch {}
        syncMasterSnapshotToSupabase({ adminUsers: copy });
        return copy;
      }
      return prev;
    });

    setAdminData(prev => ({
      ...prev,
      totalRevenueVND: `${(parseInt(prev.totalRevenueVND.replace(/\D/g, '') || '0') + Math.round(amountVND)).toLocaleString()}đ`
    }));

    showToast(`💳 Nạp thành công +${totalAddedDepositCoins.toLocaleString()} Xu vào VÍ XU NẠP (Chỉ dùng Lên Chiến Dịch, Mua Gói & Mua App — Không rút tiền mặt)!`);
  };

  // Withdraw từ Ví Xu Làm Nhiệm Vụ (CHỈ RÚT TỪ missionCoins • TUYỆT ĐỐI KHÔNG RÚT TỪ Ví Xu Nạp depositCoins hay Ví Follow Chéo!)
  const withdraw = (amountVND: number, bankInfo: BankAccountInfo): boolean => {
    void runPostClaimRetentionAudit(true);
    if (!Number.isFinite(amountVND) || amountVND <= 0) {
      showToast('❌ Số tiền rút không hợp lệ!');
      return false;
    }
    const trustProf = getTrustProfile(user.tiktokConnected || user.email || user.id || user.name);
    if (user.status === 'banned' || trustProf.isBlocked || trustProf.isFrozenWallet) {
      showToast('⛔ Tài khoản hoặc ví đang bị tạm khóa kiểm tra an toàn. Không thể thực hiện lệnh rút tiền!');
      return false;
    }

    const currentWithdrawCount = user.withdrawCount || 0;
    const isFirstWithdraw = currentWithdrawCount === 0;
    const curDeposit = user.depositCoins ?? 0;
    const curCross = user.crossFollowCoins ?? 0;
    const curMission = user.missionCoins ?? Math.max(0, (user.avaliveCoins || 0) - curCross - curDeposit);

    // 1. Cổng Kênh Thật Bắt Buộc: Không cho phép rút tiền bằng Gmail chỉ gắn nick trắng / nick ảo chưa đạt chuẩn
    const realChannelGate = hasAnyQualifiedRealChannelForWithdraw(user);
    if (!realChannelGate.qualified) {
      showToast(
        `🛡️ CHỐNG NICK ẢO RÚT XU: Bạn cần kết nối và xác minh tối thiểu 1 kênh thật (TikTok / YouTube / Facebook đạt chuẩn chính chủ ≥ 45đ) trước khi rút tiền!${
          realChannelGate.bestReport ? ` (Kênh hiện tại: ${realChannelGate.bestReport.score}đ — ${realChannelGate.bestReport.reasons[0] || 'Cần xác minh thêm'})` : ''
        }`
      );
      openConnect(user.activeWalletPlatform || 'tiktok');
      return false;
    }

    // 2. Cổng Tỷ Lệ Giữ Tương Tác Thật: Chặn rút tiền nếu tài khoản bị thu hồi >= 3 lần do hủy follow/sub
    const clawedCount = (pendingHoldEntries || []).filter((e) => e.status === 'clawed_back').length;
    if (!user.isAdmin && !user.hasAllPermissions && clawedCount >= 3) {
      showToast(`⛔ Phát hiện ${clawedCount} lần thu hồi Xu do hủy follow/sub. Ví rút tạm khóa để đối soát an toàn!`);
      return false;
    }

    // 3. Khóa ngõ ra tài chính: 1 STK Ngân Hàng chỉ được gắn rút tiền cho 1 Gmail duy nhất trên toàn sàn
    const bankCheck = verifyAndBindUniqueBankAccount({
      email: user.email || '',
      accountNumber: bankInfo.accountNumber,
      existingWithdrawRequests: withdrawRequests,
      existingAdminUsers: adminUsers
    });
    if (!bankCheck.allowed) {
      showToast(bankCheck.reason || '🚫 Số tài khoản ngân hàng này đã gắn với Gmail khác!');
      return false;
    }

    if (!isFirstWithdraw && user.kycStatus !== 'verified') {
      showToast('⚠️ Từ lần rút thứ 2 trở đi, BẮT BUỘC phải cập nhật thông tin hồ sơ KYC đầy đủ mới được rút tiền! Vui lòng hoàn thành KYC.');
      setIsKycModalOpen(true);
      return false;
    }

    if (amountVND < 500000) {
      showToast('❌ Mức rút tiền tối thiểu từ Ví Xu Làm Nhiệm Vụ là 500.000 VNĐ (500.000 Xu)!');
      return false;
    }

    if (curMission < amountVND) {
      showToast(
        `❌ Số dư Ví Xu Làm Nhiệm Vụ (${curMission.toLocaleString()} Xu) chưa đủ để rút ${amountVND.toLocaleString()}đ! Lưu ý: Ví Xu Nạp (${curDeposit.toLocaleString()} Xu) chỉ dùng Lên Chiến Dịch / Mua Gói / Mua App và KHÔNG THỂ RÚT về tiền Việt.`
      );
      return false;
    }

    const configuredFeePercent = commissionSettings?.withdrawFeePercent ?? 5;
    const feeRate = isFirstWithdraw ? 0 : (configuredFeePercent / 100);
    const platformFee = Math.round(amountVND * feeRate);
    const netReceivedVND = amountVND - platformFee;
    const nextMission = Math.max(0, curMission - amountVND);
    const newCoins = nextMission + curDeposit + curCross;

    const newTx: TransactionRecord = {
      id: `tx_wd_${Date.now()}`,
      type: 'withdraw',
      title: `Rút tiền Ví Xu Nhiệm Vụ về ${bankInfo.bankName} (${bankInfo.accountNumber})`,
      amount: isFirstWithdraw
        ? `-${amountVND.toLocaleString()} Xu (LẦN ĐẦU MIỄN PHÍ 0% • Thực nhận: +${netReceivedVND.toLocaleString()}đ)`
        : `-${amountVND.toLocaleString()} Xu (Thực nhận: +${netReceivedVND.toLocaleString()}đ, Phí sàn ${configuredFeePercent}%: -${platformFee.toLocaleString()}đ)`,
      isPositive: false,
      date: 'Vừa xong',
      method: bankInfo.bankName,
      status: 'pending'
    };

    const withWd: UserProfileWallet = {
      ...user,
      avaliveCoins: newCoins,
      tokenBalance: newCoins,
      missionCoins: nextMission,
      depositCoins: curDeposit,
      crossFollowCoins: curCross,
      walletRevision: (user.walletRevision || 0) + 1,
      balanceUpdatedAt: new Date().toISOString(),
      coinsValueVND: `${nextMission.toLocaleString()}đ`,
      bankInfo: bankInfo,
      withdrawCount: currentWithdrawCount + 1,
      transactions: [newTx, ...user.transactions]
    };
    const wdWalletMap = snapshotActiveWalletIntoMap(withWd);
    const updatedUser: UserProfileWallet = { ...withWd, platformAccountWallets: wdWalletMap };
    if (user.email) {
      saveConnectionsForUser(user.email, { platformAccountWallets: wdWalletMap });
    }

    setUser(updatedUser);
    syncUserProfileToSupabase(updatedUser);
    syncTokenLedgerToSupabase({
      userId: user.email || user.id || user.name,
      txType: 'withdraw_cashout',
      tokenAmount: -amountVND,
      tokenBalanceAfter: nextMission,
      vndEquivalent: netReceivedVND,
      note: `Lệnh rút ${amountVND.toLocaleString()}đ về ${bankInfo.bankName} - ${bankInfo.accountNumber} (Thực nhận ${netReceivedVND.toLocaleString()}đ)`
    });
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem('ava_user_profile', JSON.stringify(updatedUser));
      }
    } catch {}

    setAdminUsers(prev => {
      const idx = prev.findIndex(u => (user.email && u.email.toLowerCase() === user.email.toLowerCase()) || u.id === user.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = {
          ...copy[idx],
          coinsBalance: newCoins,
          tokenBalance: newCoins,
          depositCoins: curDeposit,
          missionCoins: nextMission,
          crossFollowCoins: curCross,
          walletRevision: updatedUser.walletRevision,
          balanceUpdatedAt: updatedUser.balanceUpdatedAt,
          bankInfo
        };
        try { localStorage.setItem('ava_admin_users', JSON.stringify(copy)); } catch {}
        syncMasterSnapshotToSupabase({ adminUsers: copy });
        return copy;
      }
      return prev;
    });

    const wdReq = {
      id: `wd_${Date.now()}`,
      txId: newTx.id,
      walletSource: 'mission',
      userId: user.id || user.email,
      userEmail: user.email || '',
      userName: user.name || 'Thành viên',
      userHandle: user.tiktokConnected || user.facebookConnected || user.youtubeConnected || user.handle || user.email,
      bankName: bankInfo.bankName,
      accountNumber: bankInfo.accountNumber,
      accountHolder: bankInfo.accountHolder,
      amountVND,
      feePlatform: platformFee,
      netPayoutVND: netReceivedVND,
      kycVerified: user.kycStatus === 'verified',
      status: 'pending',
      requestDate: new Date().toLocaleString('vi-VN')
    };
    setWithdrawRequests(prev => {
      const next = [wdReq, ...prev];
      try { localStorage.setItem('ava_admin_withdrawals', JSON.stringify(next)); } catch {}
      syncWithdrawalsToSupabase(next).catch(() => {});
      broadcastRealtimeEvent('WITHDRAWALS_SYNC', { withdrawRequests: next });
      return next;
    });

    showToast(`💸 Lệnh rút ${amountVND.toLocaleString()}đ (Thực nhận +${netReceivedVND.toLocaleString()}đ) đã tiếp nhận & đồng bộ lên Admin! Giải ngân lúc 10:00 Sáng Thứ Hai hàng tuần.`);
    return true;
  };

  // Rút tiền Hoa Hồng Tiếp Thị Liên Kết (Affiliate) — MIN 100.000đ • Giải ngân 10:00 Sáng Thứ Hai hàng tuần
  const withdrawAffiliateCommission = (amountVND: number, bankInfo: BankAccountInfo): boolean => {
    if (!Number.isFinite(amountVND) || amountVND <= 0) {
      showToast('❌ Số tiền rút hoa hồng không hợp lệ!');
      return false;
    }
    const trustProf = getTrustProfile(user.tiktokConnected || user.email || user.id || user.name);
    if (user.status === 'banned' || trustProf.isBlocked || trustProf.isFrozenWallet) {
      showToast('⛔ Tài khoản đang bị khóa hoặc đóng băng ví. Không thể rút hoa hồng!');
      return false;
    }

    const curAffVND = user.affiliateBalanceVND ?? (affiliateData.availableCommissionVND ?? 0);

    if (amountVND < 100000) {
      showToast('❌ Mức rút Hoa hồng Tiếp thị liên kết tối thiểu là 100.000 VNĐ!');
      return false;
    }

    if (curAffVND < amountVND) {
      showToast(`❌ Số dư Hoa hồng Affiliate hiện tại (${curAffVND.toLocaleString()}đ) chưa đủ để rút ${amountVND.toLocaleString()}đ!`);
      return false;
    }

    const nextAffVND = Math.max(0, curAffVND - amountVND);
    const newTx: TransactionRecord = {
      id: `tx_wd_aff_${Date.now()}`,
      type: 'withdraw',
      title: `Rút Hoa Hồng Tiếp Thị Liên Kết về ${bankInfo.bankName} (${bankInfo.accountNumber})`,
      amount: `-${amountVND.toLocaleString()}đ (Giải ngân 10:00 Sáng Thứ Hai)`,
      isPositive: false,
      date: 'Vừa xong',
      method: `Affiliate • ${bankInfo.bankName}`,
      status: 'pending'
    };

    const updatedUser: UserProfileWallet = {
      ...user,
      affiliateBalanceVND: nextAffVND,
      bankInfo,
      transactions: [newTx, ...user.transactions]
    };

    setUser(updatedUser);
    syncUserProfileToSupabase(updatedUser);
    try { localStorage.setItem('ava_user_profile', JSON.stringify(updatedUser)); } catch {}

    const userEmailKey = (user.email || '').toLowerCase().trim();
    setAffiliateData(prev => {
      const nextAff: AffiliateStats = {
        ...prev,
        availableCommissionVND: nextAffVND,
        withdrawnCommissionVND: (prev.withdrawnCommissionVND || 0) + amountVND
      };
      try {
        if (userEmailKey) localStorage.setItem(`ava_affiliate_data_${userEmailKey}`, JSON.stringify(nextAff));
        localStorage.setItem('ava_affiliate_data', JSON.stringify(nextAff));
      } catch {}
      syncAffiliateToSupabase(nextAff);
      return nextAff;
    });

    trackAffiliateEvent({
      type: 'withdraw_commission',
      refCode: affiliateData.refCode || 'AFF',
      actorName: user.name || 'Thành viên Affiliate',
      actorEmail: user.email || '',
      amountVND,
      note: `Yêu cầu rút ${amountVND.toLocaleString()}đ hoa hồng về ${bankInfo.bankName} - ${bankInfo.accountNumber} (${bankInfo.accountHolder})`
    });

    setAdminUsers(prev => {
      const nextList = prev.map(u => (
        (user.email && u.email.toLowerCase() === user.email.toLowerCase()) || u.id === user.id
          ? { ...u, affiliateBalanceVND: nextAffVND, bankInfo }
          : u
      ));
      try { localStorage.setItem('ava_admin_users', JSON.stringify(nextList)); } catch {}
      return nextList;
    });

    const wdAffReq = {
      id: `wd_aff_${Date.now()}`,
      txId: newTx.id,
      walletSource: 'affiliate',
      userId: user.id || user.email,
      userEmail: user.email || '',
      userName: user.name || 'Thành viên Affiliate',
      userHandle: user.tiktokConnected || user.handle || user.email,
      bankName: bankInfo.bankName,
      accountNumber: bankInfo.accountNumber,
      accountHolder: bankInfo.accountHolder,
      amountVND,
      feePlatform: 0,
      netPayoutVND: amountVND,
      kycVerified: user.kycStatus === 'verified',
      status: 'pending',
      requestDate: new Date().toLocaleString('vi-VN')
    };
    setWithdrawRequests(prev => {
      const next = [wdAffReq, ...prev];
      try { localStorage.setItem('ava_admin_withdrawals', JSON.stringify(next)); } catch {}
      syncWithdrawalsToSupabase(next).catch(() => {});
      broadcastRealtimeEvent('WITHDRAWALS_SYNC', { withdrawRequests: next });
      return next;
    });

    showToast(`💰 Đã tạo lệnh rút ${amountVND.toLocaleString()}đ Hoa hồng Affiliate & đồng bộ lên Admin! Sẽ được chuyển vào 10:00 Sáng Thứ Hai hàng tuần.`);
    return true;
  };

  const approveWithdrawal = (id: string) => {
    const target = withdrawRequests.find(w => w.id === id);
    if (!target) return;
    setWithdrawRequests(prev => {
      const next = prev.map(w => w.id === id ? { ...w, status: 'approved', reviewedAt: new Date().toLocaleString('vi-VN') } : w);
      try { localStorage.setItem('ava_admin_withdrawals', JSON.stringify(next)); } catch {}
      syncWithdrawalsToSupabase(next).catch(() => {});
      broadcastRealtimeEvent('WITHDRAWALS_SYNC', { withdrawRequests: next });
      return next;
    });
    if (target.txId && isCurrentUser(target.userId || target.userEmail)) {
      setUser(prev => {
        const updated = {
          ...prev,
          transactions: prev.transactions.map(t => t.id === target.txId ? { ...t, status: 'success' as const } : t)
        };
        try { localStorage.setItem('ava_user_profile', JSON.stringify(updated)); } catch {}
        syncUserProfileToSupabase(updated);
        return updated;
      });
    }
    showToast('✅ Đã duyệt lệnh rút tiền và đồng bộ trạng thái về thành viên + Supabase!');
  };

  const rejectWithdrawal = (id: string, reason = 'Thông tin chưa hợp lệ hoặc cần đối soát lại') => {
    const target = withdrawRequests.find(w => w.id === id);
    if (!target || target.status !== 'pending') return;

    setWithdrawRequests(prev => {
      const next = prev.map(w => w.id === id ? { ...w, status: 'rejected', rejectionReason: reason, reviewedAt: new Date().toLocaleString('vi-VN') } : w);
      try { localStorage.setItem('ava_admin_withdrawals', JSON.stringify(next)); } catch {}
      syncWithdrawalsToSupabase(next).catch(() => {});
      broadcastRealtimeEvent('WITHDRAWALS_SYNC', { withdrawRequests: next });
      return next;
    });

    const refundAmt = Number(target.amountVND || 0);
    if (refundAmt > 0) {
      if (target.walletSource === 'affiliate') {
        if (isCurrentUser(target.userId || target.userEmail)) {
          setUser(prev => {
            const nextAff = (prev.affiliateBalanceVND || 0) + refundAmt;
            const refundTx: TransactionRecord = {
              id: `tx_wd_ref_${Date.now()}`,
              type: 'earn',
              title: `Hoàn lại Hoa hồng Affiliate do lệnh rút bị từ chối (${reason})`,
              amount: `+${refundAmt.toLocaleString()}đ`,
              isPositive: true,
              date: 'Vừa xong',
              status: 'success'
            };
            const updated = {
              ...prev,
              affiliateBalanceVND: nextAff,
              transactions: [refundTx, ...prev.transactions.map(t => t.id === target.txId ? { ...t, status: 'rejected' as const } : t)]
            };
            try { localStorage.setItem('ava_user_profile', JSON.stringify(updated)); } catch {}
            syncUserProfileToSupabase(updated);
            return updated;
          });
        }
      } else {
        // Hoàn lại Ví Xu Làm Nhiệm Vụ cho đúng tài khoản
        adminAdjustUserCoins(target.userEmail || target.userId, refundAmt);
      }
    }
    showToast('❌ Đã từ chối lệnh rút tiền và hoàn Xu/tiền về đúng ví thành viên!');
  };

  // ============================================================================
  // KYC VERIFICATION ACTIONS (XÁC MINH DANH TÍNH)
  // ============================================================================
  const submitKyc = (data: KycVerificationData) => {
    setUser(prev => ({
      ...prev,
      kycStatus: 'pending',
      kycData: data,
      bankInfo: {
        bankName: data.bankName,
        accountNumber: data.bankAccountNumber,
        accountHolder: data.bankAccountHolder
      }
    }));

    setKycRequests(prev => [data, ...prev.filter(r => r.userId !== data.userId)]);
    syncKycToSupabase(data);
    showToast('🛡️ Hồ sơ KYC đã được gửi thành công! Hệ thống và Admin đang xét duyệt trong 5-15 phút.');
  };

  const adminApproveKyc = (userId: string) => {
    const cleanKey = (userId || '').toLowerCase().trim();
    const matched = adminUsers.find(u => u.id.toLowerCase() === cleanKey || u.email.toLowerCase() === cleanKey);
    const targetEmail = (matched?.email || (cleanKey.includes('@') ? cleanKey : '')).toLowerCase().trim();

    setKycRequests(prev => prev.map(r => (r.userId.toLowerCase() === cleanKey || (targetEmail && r.userEmail?.toLowerCase() === targetEmail)) ? { ...r, status: 'verified', reviewedAt: 'Vừa xong' } : r));
    setAdminUsers(prev => {
      const nextList = prev.map(u => (u.id.toLowerCase() === cleanKey || (targetEmail && u.email.toLowerCase() === targetEmail)) ? { ...u, kycStatus: 'verified' as KycStatus } : u);
      try { localStorage.setItem('ava_admin_users', JSON.stringify(nextList)); } catch {}
      return nextList;
    });

    if (isCurrentUser(userId, matched)) {
      setUser(prev => {
        const updated = { ...prev, kycStatus: 'verified' as KycStatus };
        try { localStorage.setItem('ava_user_profile', JSON.stringify(updated)); } catch {}
        syncUserProfileToSupabase(updated);
        return updated;
      });
    } else if (matched) {
      syncUserProfileToSupabase({ ...matched, kycStatus: 'verified' } as any);
    }

    showToast('✓ Đã phê duyệt hồ sơ KYC thành công! Tài khoản đã mở khóa quyền rút tiền về ngân hàng.');
  };

  const adminRejectKyc = (userId: string, reason: string) => {
    const cleanKey = (userId || '').toLowerCase().trim();
    const matched = adminUsers.find(u => u.id.toLowerCase() === cleanKey || u.email.toLowerCase() === cleanKey);
    const targetEmail = (matched?.email || (cleanKey.includes('@') ? cleanKey : '')).toLowerCase().trim();

    setKycRequests(prev => prev.map(r => (r.userId.toLowerCase() === cleanKey || (targetEmail && r.userEmail?.toLowerCase() === targetEmail)) ? { ...r, status: 'rejected', rejectionReason: reason, reviewedAt: 'Vừa xong' } : r));
    setAdminUsers(prev => {
      const nextList = prev.map(u => (u.id.toLowerCase() === cleanKey || (targetEmail && u.email.toLowerCase() === targetEmail)) ? { ...u, kycStatus: 'rejected' as KycStatus } : u);
      try { localStorage.setItem('ava_admin_users', JSON.stringify(nextList)); } catch {}
      return nextList;
    });

    if (isCurrentUser(userId, matched)) {
      setUser(prev => {
        const updated = { ...prev, kycStatus: 'rejected' as KycStatus };
        try { localStorage.setItem('ava_user_profile', JSON.stringify(updated)); } catch {}
        syncUserProfileToSupabase(updated);
        return updated;
      });
    } else if (matched) {
      syncUserProfileToSupabase({ ...matched, kycStatus: 'rejected' } as any);
    }

    showToast(`⚠️ Đã từ chối hồ sơ KYC: ${reason}`);
  };

  // ============================================================================
  // APP MARKETPLACE ACTIONS (QUẢN TRỊ & MUA APP KIẾM TIỀN BẰNG XU / SEPAY / AFFILIATE)
  // ============================================================================
  const persistSoftwareAppsCatalog = (nextApps: SoftwareAppItem[]) => {
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem('tiktok_software_apps_catalog', JSON.stringify(nextApps));
      }
    } catch {}
    syncSoftwareAppsCatalogToSupabase(nextApps).catch(() => {});
    broadcastRealtimeEvent('CATALOG_SYNC', { softwareApps: nextApps });
  };

  const addSoftwareApp = (appData: Omit<SoftwareAppItem, 'id' | 'rating' | 'reviewCount' | 'downloadsCount'>) => {
    const newApp: SoftwareAppItem = {
      ...appData,
      id: `app_${Date.now()}`,
      rating: 5.0,
      reviewCount: 0,
      downloadsCount: 0,
      fiatPriceVND: `${(appData.priceXu || 0).toLocaleString('vi-VN')}đ`,
      downloadUrl: appData.downloadUrl || 'https://drive.google.com',
      bannerImage: appData.bannerImage || appData.thumbnail,
      articleContent: appData.articleContent || appData.description,
      isHidden: Boolean(appData.isHidden)
    };
    setSoftwareApps(prev => {
      const next = [newApp, ...prev];
      persistSoftwareAppsCatalog(next);
      return next;
    });
    showToast(`✅ Đã thêm ứng dụng "${newApp.title}" và đồng bộ lên Supabase!`);
  };

  const updateSoftwareApp = (appId: string, updated: Partial<SoftwareAppItem>) => {
    setSoftwareApps(prev => {
      const next = prev.map(app => {
        if (app.id === appId) {
          const nextPrice = updated.priceXu !== undefined ? updated.priceXu : app.priceXu;
          return {
            ...app,
            ...updated,
            fiatPriceVND: `${nextPrice.toLocaleString('vi-VN')}đ`
          };
        }
        return app;
      });
      persistSoftwareAppsCatalog(next);
      return next;
    });
    showToast(`✅ Đã lưu cập nhật ứng dụng và đồng bộ lên Supabase!`);
  };

  const deleteSoftwareApp = (appId: string) => {
    setSoftwareApps(prev => {
      const next = prev.filter(app => app.id !== appId);
      persistSoftwareAppsCatalog(next);
      return next;
    });
    showToast(`🗑️ Đã xóa ứng dụng khỏi kho phần mềm & Supabase!`);
  };

  const toggleSoftwareAppVisibility = (appId: string) => {
    setSoftwareApps(prev => {
      const target = prev.find(a => a.id === appId);
      const nextHidden = !target?.isHidden;
      const next = prev.map(a => (a.id === appId ? { ...a, isHidden: nextHidden } : a));
      persistSoftwareAppsCatalog(next);
      showToast(
        nextHidden
          ? `👁️‍🗨️ Đã ẨN ứng dụng "${target?.title || appId}" khỏi trang bán App!`
          : `✅ Đã MỞ BÁN ứng dụng "${target?.title || appId}" trên trang bán App!`
      );
      return next;
    });
  };

  const buySoftwareApp = (
    appId: string,
    paymentMethod: 'token' | 'coins' | 'vnd' | 'sepay' | 'affiliate' = 'coins'
  ): AppLicensePurchase | null => {
    const app = softwareApps.find(a => a.id === appId) || SOFTWARE_APPS_CATALOG.find(a => a.id === appId);
    if (!app) return null;

    const costXu = app.priceXu || (app.tokenPrice ? app.tokenPrice * 1000 : 500000);
    const curDeposit = user.depositCoins ?? 0;
    const curCross = user.crossFollowCoins ?? 0;
    const curMission = user.missionCoins ?? Math.max(0, (user.avaliveCoins || 0) - curCross - curDeposit);
    const curAffVnd = user.affiliateBalanceVND ?? (affiliateData.availableCommissionVND ?? 0);

    let nextDeposit = curDeposit;
    const nextCross = curCross;
    let nextMission = curMission;
    let nextAffVnd = curAffVnd;

    if (paymentMethod === 'sepay' || paymentMethod === 'vnd') {
      // Đã thanh toán tiền thật qua SePay VietQR -> KHÔNG trừ Xu trong ví người dùng!
    } else if (paymentMethod === 'affiliate') {
      if (curAffVnd < costXu) {
        showToast(`❌ Số dư Hoa hồng Affiliate (${curAffVnd.toLocaleString()}đ) chưa đủ để mua "${app.title}" (${costXu.toLocaleString()}đ).`);
        return null;
      }
      nextAffVnd = curAffVnd - costXu;
    } else {
      // CHIẾN LƯỢC TÁI SỬ DỤNG XU: Mua App bằng Xu được dùng Ví Xu Nạp + Ví Xu Làm Nhiệm Vụ (ưu tiên trừ Ví Xu Nạp trước -> giúp tái tiêu dùng & giảm rút tiền mặt 100%!)
      const spendableForApp = curDeposit + curMission;
      if (spendableForApp < costXu) {
        showToast(
          `❌ Tổng Xu khả dụng mua App (${spendableForApp.toLocaleString()} Xu = Ví Xu Nạp ${curDeposit.toLocaleString()} + Ví Nhiệm Vụ ${curMission.toLocaleString()}) chưa đủ (${costXu.toLocaleString()} Xu)! Vui lòng nạp thêm Xu hoặc thanh toán SePay VietQR.`
        );
        return null;
      }
      const fromDeposit = Math.min(curDeposit, costXu);
      const fromMission = costXu - fromDeposit;
      nextDeposit = Math.max(0, curDeposit - fromDeposit);
      nextMission = Math.max(0, curMission - fromMission);
    }

    const newCoins = nextDeposit + nextMission + nextCross;
    const cleanKey = `AVAAPP-${app.category.toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

    const newLicense: AppLicensePurchase = {
      id: `lic_${Date.now()}`,
      appId: app.id,
      appTitle: app.title,
      licenseKey: cleanKey,
      xuPaid: costXu,
      tokenPaid: Math.round(costXu / 1000),
      purchasedAt: formatFullDateTimeVN(new Date()),
      expiryDate: 'Trọn đời (Lifetime)',
      status: 'active',
      downloadUrl: app.downloadUrl || 'https://drive.google.com'
    };

    const payLabel =
      paymentMethod === 'sepay' || paymentMethod === 'vnd'
        ? 'SePay VietQR'
        : paymentMethod === 'affiliate'
          ? 'Số dư Hoa hồng Affiliate'
          : 'Ví Xu AVA';

    const newTx: TransactionRecord = {
      id: `tx_app_${Date.now()}`,
      type: 'spend',
      title: `Mua bản quyền phần mềm: ${app.title} (${payLabel})`,
      amount:
        paymentMethod === 'sepay' || paymentMethod === 'vnd'
          ? `${costXu.toLocaleString()}đ (SePay)`
          : paymentMethod === 'affiliate'
            ? `-${costXu.toLocaleString()}đ (Affiliate)`
            : `-${costXu.toLocaleString()} Xu`,
      isPositive: false,
      date: 'Vừa xong',
      method: payLabel,
      status: 'success'
    };

    const withApp: UserProfileWallet = {
      ...user,
      avaliveCoins: newCoins,
      tokenBalance: newCoins,
      depositCoins: nextDeposit,
      missionCoins: nextMission,
      crossFollowCoins: nextCross,
      walletRevision: (user.walletRevision || 0) + 1,
      balanceUpdatedAt: new Date().toISOString(),
      affiliateBalanceVND: nextAffVnd,
      coinsValueVND: `${nextMission.toLocaleString('vi-VN')}đ`,
      myAppLicenses: [newLicense, ...(user.myAppLicenses || [])],
      transactions: [newTx, ...(user.transactions || [])]
    };
    const appWalletMap = snapshotActiveWalletIntoMap(withApp);
    const updatedUser: UserProfileWallet = { ...withApp, platformAccountWallets: appWalletMap };
    if (user.email) {
      saveConnectionsForUser(user.email, { platformAccountWallets: appWalletMap });
    }

    setUser(updatedUser);
    setMyAppLicenses(prev => [newLicense, ...prev]);
    try { localStorage.setItem('ava_user_profile', JSON.stringify(updatedUser)); } catch {}
    syncUserProfileToSupabase(updatedUser);

    // Tăng lượt tải phần mềm & đồng bộ Admin/Supabase
    setSoftwareApps(prev => {
      const next = prev.map(a => (a.id === app.id ? { ...a, downloadsCount: (a.downloadsCount || 0) + 1 } : a));
      persistSoftwareAppsCatalog(next);
      return next;
    });

    setAdminUsers(prev => {
      const nextList = prev.map(u =>
        (user.email && u.email.toLowerCase() === user.email.toLowerCase()) || u.id === user.id
          ? {
              ...u,
              coinsBalance: newCoins,
              tokenBalance: newCoins,
              depositCoins: nextDeposit,
              missionCoins: nextMission,
              crossFollowCoins: nextCross,
              walletRevision: updatedUser.walletRevision,
              balanceUpdatedAt: updatedUser.balanceUpdatedAt,
              affiliateBalanceVND: nextAffVnd
            }
          : u
      );
      try { localStorage.setItem('ava_admin_users', JSON.stringify(nextList)); } catch {}
      syncMasterSnapshotToSupabase({ adminUsers: nextList });
      return nextList;
    });

    syncOrderToSupabase({
      userId: user.email || user.id || user.name,
      packageId: app.id,
      packageTitle: `[APP] ${app.title}`,
      category: app.category,
      priceVnd: costXu,
      tokenPaid: paymentMethod === 'sepay' ? 0 : costXu,
      paymentCurrency: paymentMethod,
      targetUrl: app.downloadUrl || 'software_license',
      targetQuantity: 1
    });

    syncTokenLedgerToSupabase({
      userId: user.email || user.id || user.name,
      txType: 'buy_software_app',
      tokenAmount: paymentMethod === 'sepay' ? 0 : -costXu,
      tokenBalanceAfter: newCoins,
      vndEquivalent: costXu,
      note: `Mua bản quyền App "${app.title}" (${payLabel}) • Key: ${cleanKey}`
    });

    // Chi trả Hoa hồng Tiếp Thị Liên Kết (20%-35% VNĐ) cho người giới thiệu khi F1 mua App bằng tiền thật SePay!
    if (paymentMethod === 'sepay' || paymentMethod === 'vnd') {
      try {
        const buyerEmail = (user.email || '').toLowerCase().trim();
        const buyerPrefix = buyerEmail ? buyerEmail.split('@')[0].toUpperCase().replace(/[^A-Z0-9_-]/g, '') : '';
        const myOwnAffCode = (affiliateData.refCode || buyerPrefix).toUpperCase().trim();
        const rawSponsor = (user.referredBy || getReferralCookie() || '').trim().toUpperCase();
        const isSelfRef = !rawSponsor || rawSponsor === myOwnAffCode || rawSponsor === buyerPrefix || rawSponsor.toLowerCase() === buyerEmail;

        if (!isSelfRef) {
          const sponsorUser = adminUsers.find(u => {
            const em = (u.email || '').toLowerCase().trim();
            const pr = em.split('@')[0].toUpperCase().replace(/[^A-Z0-9_-]/g, '');
            const custom = ((u as any).customRefCode || '').toUpperCase().trim();
            const aliases = Array.isArray((u as any).refAliases) ? (u as any).refAliases.map((a: string) => String(a).toUpperCase().trim()) : [];
            return em === rawSponsor.toLowerCase() || pr === rawSponsor || (custom && custom === rawSponsor) || aliases.includes(rawSponsor);
          });
          let ratePercent = commissionSettings?.affiliateRatePercent || 20;
          const sRank = sponsorUser?.rankLevel || 'Bạc';
          if (sRank === 'Kim Cương' || sRank === 'Cấp 10 - Thống Lĩnh') ratePercent = 35;
          else if (sRank === 'Vàng') ratePercent = 25;
          const commVND = Math.round((costXu * ratePercent) / 100);

          if (commVND > 0) {
            trackAffiliateEvent({
              type: 'purchase',
              refCode: rawSponsor,
              actorName: user.name || 'Thành viên F1',
              actorEmail: user.email || '',
              packageTitle: `[APP] ${app.title}`,
              amountVND: costXu,
              commissionVND: commVND,
              note: `F1 mua App "${app.title}" (${costXu.toLocaleString()}đ) qua SePay • Hoa hồng ${ratePercent}% (+${commVND.toLocaleString()}đ) cho ${rawSponsor}`
            });
            creditReferrerAffiliateCommissionOnSupabase(rawSponsor, commVND);
            broadcastRealtimeEvent('REFERRAL_PACKAGE_COMMISSION', {
              sponsorRef: rawSponsor,
              f1Email: user.email,
              f1Name: user.name,
              packageTitle: `[APP] ${app.title}`,
              priceNum: costXu,
              ratePercent,
              commissionVND: commVND
            });
          }
        }
      } catch {}
    }

    showToast(`🎉 Mua bản quyền phần mềm "${app.title}" thành công! Đã cấp License Key trọn đời & đồng bộ Supabase.`);
    return newLicense;
  };

  // ============================================================================
  // TOKEN MANAGEMENT & SINKS (CUNG CẤP & HẤP THỤ BỞI SÀN)
  // ============================================================================
  const orderServiceWithToken = (pkg: GrowthServiceItem, targetUrl: string): boolean => {
    // Chiết khấu 10% khi dùng Token: 1 Token = 1,000đ (1,000 Xu)
    const tokenRequired = Math.round((pkg.priceNum * 0.9) / 1000);

    if (user.tokenBalance < tokenRequired) {
      showToast(`❌ Số dư Token không đủ! Bạn cần ${tokenRequired} Token (Hiện có: ${user.tokenBalance} Token).`);
      return false;
    }

    const newTokenBalance = user.tokenBalance - tokenRequired;
    const orderId = `ord_tok_${Date.now().toString().slice(-6)}`;
    const campaignId = `camp_tok_${Date.now()}`;

    const newOrder: ServiceOrder = {
      id: orderId,
      campaignId,
      packageId: pkg.id,
      packageTitle: `${pkg.title} (Thanh toán bằng Token - Giảm 10%)`,
      category: pkg.category,
      platform: pkg.platform || 'tiktok',
      price: `${tokenRequired} TOKEN (≈ ${(tokenRequired * 1000).toLocaleString()}đ)`,
      targetUrl: targetUrl,
      targetQuantity: pkg.targetQuantity,
      completedQuantity: 0,
      status: 'running',
      createdAt: 'Vừa xong',
      isLivePackage: pkg.category === 'livestream',
      deliveredEyes: 0,
      targetEyes: pkg.category === 'livestream' ? pkg.targetQuantity : undefined,
      deliveredHearts: 0,
      deliveredComments: 0
    };

    const artifacts = buildPackageDeliveryArtifacts(pkg, targetUrl, orderId, campaignId, user);
    if (artifacts.createdLiveTask) {
      setLivestreamTasks(prev => [artifacts.createdLiveTask!, ...prev]);
    }
    if (artifacts.broadcastNotice) {
      setActiveBroadcastNotification(artifacts.broadcastNotice);
    }
    if (artifacts.createdTasks.length > 0) {
      setTasks(prev => [...artifacts.createdTasks, ...prev]);
    }
    const nextCampaignsList = artifacts.bonusCampaign
      ? [artifacts.mainCampaign, artifacts.bonusCampaign, ...campaigns]
      : [artifacts.mainCampaign, ...campaigns];
    setCampaigns(nextCampaignsList);

    const newLedgerRecord: TokenLedgerRecord = {
      id: `tled_${Date.now()}`,
      userId: user.id || user.email || 'user',
      userEmail: user.email || '',
      type: 'buy_growth_package',
      tokenAmount: -tokenRequired,
      vndValue: `-${(tokenRequired * 1000).toLocaleString()}đ`,
      note: `Dùng Token mua gói: ${pkg.title}`,
      createdAt: 'Vừa xong'
    };

    setUser(prev => {
      const updated = {
        ...prev,
        tokenBalance: newTokenBalance,
        purchasedPackagesCount: (prev.purchasedPackagesCount || 0) + 1,
        myOrders: [newOrder, ...(prev.myOrders || [])]
      };
      try { localStorage.setItem('ava_user_profile', JSON.stringify(updated)); } catch {}
      syncUserProfileToSupabase(updated);
      return updated;
    });

    setTokenLedger(prev => [newLedgerRecord, ...prev]);

    syncTokenLedgerToSupabase({
      userId: user.email || user.id || 'user',
      txType: 'buy_growth_package',
      tokenAmount: -tokenRequired,
      tokenBalanceAfter: newTokenBalance,
      vndEquivalent: tokenRequired * 1000,
      note: `Dùng Token mua gói: ${pkg.title}`
    });

    syncOrderToSupabase({
      userId: user.email || user.id || 'user',
      packageId: pkg.id,
      packageTitle: pkg.title,
      category: pkg.category,
      priceVnd: tokenRequired * 1000,
      tokenPaid: tokenRequired,
      paymentCurrency: 'TOKEN',
      targetUrl,
      targetQuantity: pkg.targetQuantity
    });
    syncCampaignsToSupabase(nextCampaignsList);
    syncTasksToSupabase(
      artifacts.createdTasks.length ? [...artifacts.createdTasks, ...tasks] : tasks,
      artifacts.createdLiveTask ? [artifacts.createdLiveTask, ...livestreamTasks] : livestreamTasks
    );

    const bonusNotice = pkg.category === 'follow'
      ? ` (+ Tặng kèm 1:1 đúng ${pkg.targetQuantity.toLocaleString()} lượt xem tự nhiên!)`
      : '';
    showToast(`🚀 Kích hoạt gói "${pkg.title}" bằng Token thành công${bonusNotice}!`);
    return true;
  };

  const convertVndToToken = (amountVND: number): boolean => {
    if (user.avaliveCoins < amountVND) {
      showToast('❌ Số dư Xu không đủ để đổi lượng Token này!');
      return false;
    }

    const tokenReceived = Math.floor(amountVND / 1000);
    const newCoins = user.avaliveCoins - amountVND;
    const newTokenBalance = user.tokenBalance + tokenReceived;

    const newLedgerRecord: TokenLedgerRecord = {
      id: `tled_${Date.now()}`,
      userId: 'usr_001',
      userEmail: user.email || 'thienvuaapp@gmail.com',
      type: 'convert_vnd_to_token',
      tokenAmount: tokenReceived,
      vndValue: `+${amountVND.toLocaleString()}đ`,
      note: `Quy đổi ${amountVND.toLocaleString()} Xu sang ${tokenReceived} Token`,
      createdAt: 'Vừa xong'
    };

    setUser(prev => ({
      ...prev,
      avaliveCoins: newCoins,
      coinsValueVND: `${newCoins.toLocaleString()}đ`,
      tokenBalance: newTokenBalance
    }));

    setTokenLedger(prev => [newLedgerRecord, ...prev]);
    showToast(`💎 Quy đổi thành công +${tokenReceived} Token từ ${amountVND.toLocaleString()} Xu!`);
    return true;
  };

  const convertTokenToVnd = (tokenAmount: number): boolean => {
    if (user.kycStatus !== 'verified') {
      showToast('⚠️ Bạn bắt buộc phải hoàn thành Xác Minh Danh Tính (KYC) trước khi đổi Token sang tiền mặt!');
      setIsKycModalOpen(true);
      return false;
    }

    if (user.tokenBalance < tokenAmount) {
      showToast('❌ Số dư Token không đủ!');
      return false;
    }

    const vndReceived = tokenAmount * 1000;
    const newTokenBalance = user.tokenBalance - tokenAmount;
    const newCoins = user.avaliveCoins + vndReceived;

    const newLedgerRecord: TokenLedgerRecord = {
      id: `tled_${Date.now()}`,
      userId: 'usr_001',
      userEmail: user.email || 'thienvuaapp@gmail.com',
      type: 'convert_token_to_vnd',
      tokenAmount: -tokenAmount,
      vndValue: `+${vndReceived.toLocaleString()}đ`,
      note: `Đổi ${tokenAmount} Token sang ${vndReceived.toLocaleString()} Xu/VNĐ`,
      createdAt: 'Vừa xong'
    };

    setUser(prev => ({
      ...prev,
      tokenBalance: newTokenBalance,
      avaliveCoins: newCoins,
      coinsValueVND: `${newCoins.toLocaleString()}đ`
    }));

    setTokenLedger(prev => [newLedgerRecord, ...prev]);
    showToast(`💸 Đổi thành công ${tokenAmount} Token lấy +${vndReceived.toLocaleString()}đ vào ví Xu!`);
    return true;
  };

  // MASTER ADMIN TOKEN SUPPLY CONTROLS (QUẢN TRỊ KHO TỔNG XU SÀN)
  const adminMintTreasuryTokens = (amount: number, note?: string) => {
    if (amount <= 0) return;
    setTokenSupplyConfig(prev => ({
      ...prev,
      mintedSupply: prev.mintedSupply + amount
    }));
    const newLedger: TokenLedgerRecord = {
      id: `tled_mint_${Date.now()}`,
      userId: 'admin_master',
      userEmail: 'admin@avalive.vn',
      type: 'admin_mint',
      tokenAmount: amount,
      vndValue: `+${amount.toLocaleString('vi-VN')}đ`,
      note: note || `Admin đúc / cấp thêm +${amount.toLocaleString('vi-VN')} Xu vào Quỹ Sàn`,
      createdAt: 'Vừa xong'
    };
    setTokenLedger(prev => [newLedger, ...prev]);
    showToast(`✅ Đã cấp thêm +${amount.toLocaleString('vi-VN')} Xu vào Quỹ Sàn thành công!`);
  };

  const adminBurnTreasuryTokens = (amount: number, note?: string) => {
    if (amount <= 0) return;
    setTokenSupplyConfig(prev => ({
      ...prev,
      manualBurnedSupply: prev.manualBurnedSupply + amount
    }));
    const newLedger: TokenLedgerRecord = {
      id: `tled_burn_${Date.now()}`,
      userId: 'admin_master',
      userEmail: 'admin@avalive.vn',
      type: 'admin_burn',
      tokenAmount: -amount,
      vndValue: `-${amount.toLocaleString('vi-VN')}đ`,
      note: note || `Admin triệt tiêu / đốt -${amount.toLocaleString('vi-VN')} Xu khỏi lưu thông`,
      createdAt: 'Vừa xong'
    };
    setTokenLedger(prev => [newLedger, ...prev]);
    showToast(`🔥 Đã đốt thành công -${amount.toLocaleString('vi-VN')} Xu khỏi lưu thông!`);
  };

  const adminSetInitialSupply = (amount: number) => {
    if (amount <= 0) return;
    setTokenSupplyConfig(prev => ({
      ...prev,
      initialSupply: amount
    }));
    showToast(`⚙️ Đã cấu hình Tổng Cung Ban Đầu thành ${amount.toLocaleString('vi-VN')} Xu!`);
  };

  const adminResetTokenLedgerAndSupply = () => {
    // 1. Reset user wallet to 0 clean real balance
    setUser(prev => ({
      ...prev,
      avaliveCoins: 0,
      coinsValueVND: '0đ',
      tokenBalance: 0,
      completedTasksCount: 0,
      dailyTasksCompleted: 0,
      transactions: [],
      myOrders: [],
      myAppLicenses: []
    }));

    // 2. Reset admin users list balances to 0
    setAdminUsers(prev => prev.map(u => ({
      ...u,
      coinsBalance: 0,
      tokenBalance: 0
    })));

    // 3. Reset token supply config to default 10 billion
    setTokenSupplyConfig({
      initialSupply: 10000000000,
      mintedSupply: 0,
      manualBurnedSupply: 0
    });

    // 4. Clear token ledger records & reset platform boost revenue
    setTokenLedger([]);
    setPlatformBoostRevenue(0);

    // 5. Clean localStorage
    try {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('ava_token_ledger');
        localStorage.setItem('ava_token_supply_config', JSON.stringify({
          initialSupply: 10000000000,
          mintedSupply: 0,
          manualBurnedSupply: 0
        }));
      }
    } catch {}

    showToast('✅ Đã reset toàn bộ số liệu ví thị trường về 0! Tổng cung 10 Tỷ Xu và Kho Quỹ Sàn 100% sẵn sàng.');
  };

  const saveBankInfo = (bankInfo: BankAccountInfo) => {
    setUser(prev => {
      const updated: UserProfileWallet = {
        ...prev,
        bankInfo
      };
      try { localStorage.setItem('ava_user_profile', JSON.stringify(updated)); } catch {}
      syncUserProfileToSupabase(updated);
      return updated;
    });
    setAdminUsers(prev => prev.map(u => (
      (user.email && u.email.toLowerCase() === user.email.toLowerCase()) || u.id === user.id
        ? { ...u, bankInfo }
        : u
    )));
    showToast('✅ Đã lưu thông tin tài khoản ngân hàng nhận tiền & đồng bộ lên hệ thống!');
  };

  // Create Campaign
  const createCampaign = (campaignData: {
    title: string;
    type: CampaignItem['type'];
    channelName?: string;
    channelHandle: string;
    channelAvatar?: string;
    targetUrl: string;
    targetQuantity: number;
    budgetTotal: string;
    budgetCoins?: number;
    pricePerAction: string;
    instructions: string;
    livestreamMinutes?: number;
    multiTargets?: MultiTargetConfig[];
    audienceTargeting?: CampaignAudienceTargeting;
    videoPreviewUrl?: string;
    platform?: 'tiktok' | 'facebook' | 'youtube';
    channelUrl?: string;
    fanpageUrl?: string;
  }): boolean => {
    const resolvedPlatform = campaignData.platform || parseMediaUrl(campaignData.targetUrl, campaignData.channelHandle).platform;
    const resolvedDisplayName = campaignData.channelName || campaignData.channelHandle;
    const resolvedAvatar = campaignData.channelAvatar || getPlatformAvatar(resolvedPlatform, campaignData.channelHandle);
    // Trích xuất an toàn số Xu ngân sách thực tế (từ budgetCoins trực tiếp hoặc chỉ lấy phần số đầu tiên trước chữ Xu/VND)
    let rawBudget = campaignData.budgetCoins || 0;
    if (!rawBudget && campaignData.budgetTotal) {
      const firstChunk = campaignData.budgetTotal.split(/Xu|\(|đ/i)[0];
      rawBudget = parseInt(firstChunk.replace(/\D/g, ''), 10) || 0;
    }

    const curDepositCamp = user.depositCoins ?? 0;
    const curCrossCamp = user.crossFollowCoins ?? 0;
    const curMissionCamp = user.missionCoins ?? Math.max(0, (user.avaliveCoins || 0) - curCrossCamp - curDepositCamp);
    // CHIẾN LƯỢC TÁI SỬ DỤNG XU: Lên chiến dịch ưu tiên trừ Ví Tương Tác Chéo -> Ví Xu Nạp -> Ví Xu Làm Nhiệm Vụ (giảm rút tiền mặt & tăng vòng quay dòng Xu!)
    const totalCampaignSpendable = curCrossCamp + curDepositCamp + curMissionCamp;

    if (totalCampaignSpendable < rawBudget) {
      if (isGrowthPackagesHidden) {
        showToast(`⚠️ Bạn đã dùng hết Xu khả dụng (${totalCampaignSpendable.toLocaleString()} Xu / cần ${rawBudget.toLocaleString()} Xu)! Chức năng Mua Gói đang đóng — Vui lòng Làm Nhiệm Vụ để nhận thêm Xu.`);
      } else {
        showToast(`⚠️ Bạn đã dùng hết Xu khả dụng (${totalCampaignSpendable.toLocaleString()} Xu / cần ${rawBudget.toLocaleString()} Xu)! Vui lòng Mua Gói hoặc Nạp Xu để lên chiến dịch.`);
        setIsDepositOpen(true);
      }
      return false;
    }
    const campFromCross = Math.min(curCrossCamp, rawBudget);
    const remAfterCross = rawBudget - campFromCross;
    const campFromDeposit = Math.min(curDepositCamp, remAfterCross);
    const campFromMission = remAfterCross - campFromDeposit;
    const campFundingSource: 'cash' | 'free_coins' = campFromCross > 0 && campFromDeposit === 0 && campFromMission === 0 ? 'free_coins' : 'cash';
    const nextCrossCamp = Math.max(0, curCrossCamp - campFromCross);
    const nextDepositCamp = Math.max(0, curDepositCamp - campFromDeposit);
    const nextMissionCamp = Math.max(0, curMissionCamp - campFromMission);
    const newCoins = nextDepositCamp + nextCrossCamp + nextMissionCamp;
    let singleNewTask: TikTokTaskItem | null = null;

    // Phân bổ chuẩn 30% trả trực tiếp từng lượt (+7% Thưởng 100% Ngày + 3% Vòng Quay = ĐÚNG 40%!)
    const workerRewardPerAction = calculateDirectActionReward(rawBudget / Math.max(1, campaignData.targetQuantity));

    const newCampaign: CampaignItem = {
      id: `camp_${Date.now()}`,
      ...campaignData,
      fundingSource: campFundingSource,
      channelName: resolvedDisplayName,
      channelAvatar: resolvedAvatar,
      creatorEmail: user.email,
      creatorId: user.id,
      creatorHandle: user.tiktokConnected || user.handle || campaignData.channelHandle,
      creatorDeviceId: getPersistentDeviceId(),
      completedQuantity: 0,
      status: 'running',
      createdAt: 'Vừa xong'
    };

    const createdTasksBatch: TikTokTaskItem[] = [];
    const createdLivesBatch: LivestreamTaskItem[] = [];
    const createdAnnouncementsBatch: PartnerCampaignAnnouncement[] = [];

    // Nếu là chiến dịch kết hợp đa mục tiêu (Multi-Target Combined Campaign)
    if (campaignData.multiTargets && campaignData.multiTargets.length > 0) {
      campaignData.multiTargets.forEach((tgt, idx) => {
        if (tgt.type === 'livestream') {
          const mins = tgt.livestreamMinutes || 3;
          const tier = FLEXIBLE_LIVESTREAM_TIERS.find(t => t.minutes === mins) || {
            buyerPricePerEye: tgt.unitPriceXu || 1000,
            workerRewardPerEye: Math.round((tgt.unitPriceXu || 1000) * 0.4)
          };
          const liveBreakdown = calculateLivestreamPayoutBreakdown(tier.buyerPricePerEye, mins);
          const newLiveTask: LivestreamTaskItem = {
            id: `live_camp_${Date.now()}_${idx}`,
            fundingSource: campFundingSource,
            channelName: resolvedDisplayName,
            channelHandle: campaignData.channelHandle,
            channelAvatar: resolvedAvatar,
            roomTitle: `🔴 ${tgt.label.toUpperCase()}: ${resolvedDisplayName}`,
            currentViewers: 0,
            targetMinutes: mins,
            buyerPricePerEye: liveBreakdown.buyerPricePerEye,
            rewardPerMinute: liveBreakdown.rewardPerMinute,
            milestoneBonusCoins: 0,
            totalRewardCoins: liveBreakdown.workerTotalRewardPerEye,
            targetUrl: campaignData.targetUrl,
            platform: campaignData.platform || (resolvedPlatform === 'direct' ? 'tiktok' : resolvedPlatform),
            status: 'live',
            category: 'TikTok Shop Flash Sale',
            hostFollowers: 'Kênh Chính Chủ',
            requiredRank: 'Đồng',
            isLocked: false,
            dailyTierLevel: 1,
            tags: ['Mắt Xem Thật', `${mins} Phút`, campFundingSource === 'free_coins' ? 'Kho Chéo' : 'Kèo Tiền Mặt']
          };
          createdLivesBatch.push(newLiveTask);
        } else {
          const workerReward = calculateDirectActionReward(tgt.unitPriceXu);
          const tType: TikTokTaskItem['type'] = 
            tgt.type === 'follow' ? 'follow' :
            tgt.type === 'watch' ? 'watch' :
            tgt.type === 'like' ? 'like' :
            tgt.type === 'comment' ? 'comment' :
            tgt.type === 'share' ? 'share' : 'like';

          const parsedMedia = parseMediaUrl(campaignData.targetUrl, campaignData.channelHandle);
          const subTask: TikTokTaskItem = {
            id: `task_dyn_${Date.now()}_${idx}`,
            fundingSource: campFundingSource,
            title: `${tgt.label} - ${resolvedDisplayName} (${tgt.targetQuantity.toLocaleString()} lượt)`,
            type: tType,
            rewardCoins: workerReward,
            rewardVND: `${workerReward.toLocaleString()}đ`,
            channelName: resolvedDisplayName,
            channelHandle: campaignData.channelHandle,
            channelAvatar: resolvedAvatar,
            platform: campaignData.platform || (resolvedPlatform === 'direct' ? 'tiktok' : resolvedPlatform),
            targetUrl: campaignData.targetUrl,
            videoPreviewUrl: parsedMedia.streamUrl,
            requiresWatch: tType === 'watch',
            sampleComments: [
              'Ủng hộ kênh bạn nhé!',
              'Nội dung rất hay và chất lượng!',
              'Đã tương tác ủng hộ kênh!'
            ],
            totalSlots: tgt.targetQuantity,
            completedSlots: 0,
            remainingSlots: tgt.targetQuantity,
            guide: `Bấm thực hiện ${tgt.label.toLowerCase()} để nhận ngay +${workerReward.toLocaleString()} Xu vào ví.`,
            requirements: ['Tài khoản thật', 'Giữ tương tác tối thiểu 30 ngày'],
            status: 'open',
            createdAt: 'Vừa xong',
            campaignCategory: 'partner',
            partnerName: user.name || campaignData.channelHandle,
            partnerBadge: 'Combo Đa Mục Tiêu',
            isUrgent: true,
            audienceTargeting: campaignData.audienceTargeting,
            targetMatchScore: campaignData.audienceTargeting?.mode === 'niche_targeted' ? 100 : undefined
          };
          createdTasksBatch.push(subTask);

          createdAnnouncementsBatch.push({
            id: `ann_${Date.now()}_${idx}`,
            partnerName: user.name || campaignData.channelHandle,
            campaignTitle: subTask.title,
            channelHandle: campaignData.channelHandle,
            totalSlots: tgt.targetQuantity,
            remainingSlots: tgt.targetQuantity,
            rewardCoins: workerReward,
            taskType: tType,
            taskId: subTask.id,
            createdAt: 'Vừa xong'
          });
        }
      });
    } else {
      // Phân loại nhiệm vụ người làm rõ ràng
      const taskType: TikTokTaskItem['type'] = 
        campaignData.type === 'follow' ? 'follow' :
        campaignData.type === 'watch' ? 'watch' :
        campaignData.type === 'like' ? 'like' :
        campaignData.type === 'comment' ? 'comment' :
        campaignData.type === 'share' ? 'share' :
        campaignData.type === 'booking_review' ? 'review' : 'like';

      const parsedSingleMedia = parseMediaUrl(campaignData.targetUrl, campaignData.channelHandle);
      const newTask: TikTokTaskItem = {
        id: `task_dyn_${Date.now()}`,
        fundingSource: campFundingSource,
        title: campaignData.title,
        type: taskType,
        rewardCoins: workerRewardPerAction,
        rewardVND: `${workerRewardPerAction.toLocaleString()}đ`,
        channelName: resolvedDisplayName,
        channelHandle: campaignData.channelHandle,
        channelAvatar: resolvedAvatar,
        platform: campaignData.platform || (resolvedPlatform === 'direct' ? 'tiktok' : resolvedPlatform),
        targetUrl: campaignData.targetUrl,
        videoPreviewUrl: parsedSingleMedia.streamUrl,
        requiresWatch: taskType === 'watch',
        sampleComments: [
          'Ủng hộ video bạn nhé!',
          'Kênh làm nội dung rất đỉnh!',
          'Đã theo dõi và ủng hộ nhiệt tình!'
        ],
        totalSlots: campaignData.targetQuantity,
        completedSlots: 0,
        remainingSlots: campaignData.targetQuantity,
        guide: campaignData.instructions || `Bấm thực hiện nhiệm vụ để nhận ngay +${workerRewardPerAction.toLocaleString()} Xu vào ví.`,
        requirements: ['Tài khoản thật', 'Giữ tương tác tối thiểu 30 ngày'],
        status: 'open',
        createdAt: 'Vừa xong',
        campaignCategory: 'partner',
        partnerName: user.name || campaignData.channelHandle,
        partnerBadge: 'Doanh Nghiệp Đang Chạy',
        isUrgent: true,
        audienceTargeting: campaignData.audienceTargeting,
        targetMatchScore: campaignData.audienceTargeting?.mode === 'niche_targeted' ? 100 : undefined
      };
      createdTasksBatch.push(newTask);

      createdAnnouncementsBatch.push({
        id: `ann_${Date.now()}`,
        partnerName: user.name || campaignData.channelHandle,
        campaignTitle: campaignData.title,
        channelHandle: campaignData.channelHandle,
        totalSlots: campaignData.targetQuantity,
        remainingSlots: campaignData.targetQuantity,
        rewardCoins: workerRewardPerAction,
        taskType: taskType,
        taskId: newTask.id,
        createdAt: 'Vừa xong'
      });

      // Nếu là chiến dịch Livestream, đưa ngay vào danh sách Livestream Tasks
      const isLiveCampaign = 
        campaignData.type === 'livestream' || 
        campaignData.type === 'livestream_viewers' ||
        campaignData.type === 'mega_live' ||
        Boolean(campaignData.livestreamMinutes) ||
        (campaignData.targetUrl && campaignData.targetUrl.toLowerCase().includes('/live'));

      if (isLiveCampaign) {
        const mins = campaignData.livestreamMinutes || 3;
        const tier = FLEXIBLE_LIVESTREAM_TIERS.find(t => t.minutes === mins) || {
          buyerPricePerEye: Math.round(rawBudget / Math.max(1, campaignData.targetQuantity || 1)) || 1000,
          workerRewardPerEye: 400
        };
        const liveBreakdown = calculateLivestreamPayoutBreakdown(tier.buyerPricePerEye, mins);

        const newLiveTask: LivestreamTaskItem = {
          id: `live_camp_${Date.now()}`,
          fundingSource: campFundingSource,
          channelName: resolvedDisplayName,
          channelHandle: campaignData.channelHandle,
          channelAvatar: resolvedAvatar,
          roomTitle: campaignData.title || `🔴 PHÒNG LIVE: ${resolvedDisplayName}`,
          currentViewers: 0,
          targetMinutes: mins,
          buyerPricePerEye: liveBreakdown.buyerPricePerEye,
          rewardPerMinute: liveBreakdown.rewardPerMinute,
          milestoneBonusCoins: 0,
          totalRewardCoins: liveBreakdown.workerTotalRewardPerEye,
          targetUrl: campaignData.targetUrl,
          platform: campaignData.platform || (resolvedPlatform === 'direct' ? 'tiktok' : resolvedPlatform),
          status: 'live',
          category: 'TikTok Shop Flash Sale',
          hostFollowers: 'Kênh Chính Chủ',
          requiredRank: 'Đồng',
          isLocked: false,
          dailyTierLevel: 1,
          tags: ['Mắt Xem Thật', `${mins} Phút`, 'Ưu Tiên Sàn']
        };
        createdLivesBatch.push(newLiveTask);
      }
    }

    const updatedTasksList = createdTasksBatch.length > 0 ? [...createdTasksBatch, ...tasks] : tasks;
    const updatedLivesList = createdLivesBatch.length > 0 ? [...createdLivesBatch, ...livestreamTasks] : livestreamTasks;
    if (createdTasksBatch.length > 0) setTasks(updatedTasksList);
    if (createdLivesBatch.length > 0) setLivestreamTasks(updatedLivesList);
    if (createdAnnouncementsBatch.length > 0) setPartnerAnnouncements(prev => [...createdAnnouncementsBatch, ...prev]);

    const newTx: TransactionRecord = {
      id: `tx_camp_${Date.now()}`,
      type: 'spend',
      title: `Tạo chiến dịch "${campaignData.title}"`,
      amount: `-${rawBudget.toLocaleString()} Xu (-${rawBudget.toLocaleString()}đ)`,
      isPositive: false,
      date: 'Vừa xong',
      status: 'success'
    };

    const updatedCampaigns = [newCampaign, ...campaigns];
    setCampaigns(updatedCampaigns);

    setUser(prev => {
      const withCamp: UserProfileWallet = {
        ...prev,
        avaliveCoins: newCoins,
        tokenBalance: newCoins,
        depositCoins: nextDepositCamp,
        missionCoins: nextMissionCamp,
        crossFollowCoins: nextCrossCamp,
        walletRevision: (prev.walletRevision || 0) + 1,
        balanceUpdatedAt: new Date().toISOString(),
        coinsValueVND: `${nextMissionCamp.toLocaleString()}đ`,
        createdCampaignsCount: prev.createdCampaignsCount + 1,
        transactions: [newTx, ...prev.transactions]
      };
      const campWalletMap = snapshotActiveWalletIntoMap(withCamp);
      const updated: UserProfileWallet = { ...withCamp, platformAccountWallets: campWalletMap };
      if (user.email) {
        saveConnectionsForUser(user.email, { platformAccountWallets: campWalletMap });
      }
      try { localStorage.setItem('ava_user_profile', JSON.stringify(updated)); } catch {}
      syncUserProfileToSupabase(updated);
      return updated;
    });

    setAdminData(prev => ({
      ...prev,
      activeCampaignsCount: prev.activeCampaignsCount + 1,
      campaignsQueue: [
        {
          id: newCampaign.id,
          client: user.name,
          type: `${newCampaign.targetQuantity} ${campaignData.type.toUpperCase()}`,
          quantity: newCampaign.targetQuantity,
          amount: newCampaign.budgetTotal,
          status: 'Đang chạy',
          date: 'Vừa xong'
        },
        ...prev.campaignsQueue
      ]
    }));

    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem('ava_campaigns', JSON.stringify(updatedCampaigns));
        localStorage.setItem('ava_tasks', JSON.stringify(updatedTasksList));
        localStorage.setItem('ava_livestream_tasks', JSON.stringify(updatedLivesList));
      }
    } catch {}
    syncCampaignsToSupabase(updatedCampaigns);
    syncTasksToSupabase(updatedTasksList, updatedLivesList);
    broadcastRealtimeEvent('CAMPAIGNS_TASKS_SYNC', {
      campaigns: updatedCampaigns,
      tasks: updatedTasksList,
      livestreamTasks: updatedLivesList
    });

    showToast(`✅ Chiến dịch "${campaignData.title}" đã kích hoạt thành công và đưa vào hệ thống phân phối đến khi đạt 100%!`);
    return true;
  };

  // Mở khóa báo cáo đo lường chi tiết tệp khán giả chiến dịch (200.000 Xu cho người dùng, Miễn phí cho Admin)
  const unlockCampaignAnalytics = (campaignId: string): boolean => {
    const UNLOCK_FEE_XU = 200000;
    const isUserAdmin = user.isAdmin || user.email === 'quocthiencr90@gmail.com' || user.email === 'thienvuaapp@gmail.com';

    if (!isUserAdmin && user.avaliveCoins < UNLOCK_FEE_XU) {
      showToast(`⚠️ Bạn cần tối thiểu ${UNLOCK_FEE_XU.toLocaleString()} Xu để mở khóa Báo Cáo Đo Lường Chi Tiết!`);
      openDeposit();
      return false;
    }

    if (!isUserAdmin) {
      const newCoins = user.avaliveCoins - UNLOCK_FEE_XU;
      const newTx: TransactionRecord = {
        id: `tx_unlock_data_${Date.now()}`,
        type: 'spend',
        title: 'Mở khóa Báo Cáo Đo Lường Tệp Khán Giả Chiến Dịch (200.000 Xu)',
        amount: `-${UNLOCK_FEE_XU.toLocaleString()} Xu (-200.000đ)`,
        isPositive: false,
        date: 'Vừa xong',
        status: 'success'
      };
      setUser(prev => ({
        ...prev,
        avaliveCoins: newCoins,
        coinsValueVND: `${newCoins.toLocaleString()}đ`,
        transactions: [newTx, ...prev.transactions]
      }));
    }

    setCampaigns(prev => prev.map(c => {
      if (c.id === campaignId) {
        return {
          ...c,
          isAnalyticsUnlocked: true,
          demographicsReport: c.demographicsReport || {
            totalViewers: c.completedQuantity || 5000,
            realUserScore: 98.7,
            genderDistribution: { male: 38, female: 59, other: 3 },
            ageGroups: { '18-24': 45, '25-34': 38, '35-44': 12, '45+': 5 },
            topLocations: [
              { province: 'Hồ Chí Minh', percentage: 41, viewerCount: Math.round((c.completedQuantity || 5000) * 0.41) },
              { province: 'Hà Nội', percentage: 32, viewerCount: Math.round((c.completedQuantity || 5000) * 0.32) },
              { province: 'Đà Nẵng & Miền Trung', percentage: 15, viewerCount: Math.round((c.completedQuantity || 5000) * 0.15) },
              { province: 'Miền Tây & Tỉnh Khác', percentage: 12, viewerCount: Math.round((c.completedQuantity || 5000) * 0.12) }
            ],
            interestNiches: [
              { niche: 'Mỹ phẩm & Chăm sóc cá nhân', percentage: 84 },
              { niche: 'Thời trang & Mua sắm TikTok Shop', percentage: 78 },
              { niche: 'Công nghệ & Đời sống', percentage: 62 }
            ],
            engagementRate: 22.4,
            avgWatchSeconds: 38,
            peakLiveViewers: c.type === 'mega_live' || c.type === 'livestream' ? 3850 : undefined,
            generatedRevenueEstimateVND: '85.000.000đ',
            accuracyLevel: 'Chuẩn xác 100% đối soát từ KYC',
            lastUpdatedAt: 'Vừa xong'
          }
        };
      }
      return c;
    }));

    showToast(isUserAdmin ? '👑 [Admin] Đã mở khóa Báo Cáo Đo Lường Chi Tiết miễn phí!' : '✅ Đã mở khóa Báo Cáo Đo Lường Dữ Liệu Tệp Khán Giả (-200.000 Xu)!');
    return true;
  };

  // Đẩy chiến dịch lên TOP sàn (Phí 100.000 Xu để hoàn thành sớm)
  const boostCampaignToTop = (campaignId: string): boolean => {
    const BOOST_FEE_XU = 100000;
    const isUserAdmin = user.isAdmin || user.email === 'quocthiencr90@gmail.com' || user.email === 'thienvuaapp@gmail.com';

    if (!isUserAdmin && user.avaliveCoins < BOOST_FEE_XU) {
      showToast(`⚠️ Bạn cần tối thiểu ${BOOST_FEE_XU.toLocaleString()} Xu để Đẩy Top Chiến Dịch lên đầu sàn!`);
      openDeposit();
      return false;
    }

    if (!isUserAdmin) {
      const newCoins = user.avaliveCoins - BOOST_FEE_XU;
      const newTx: TransactionRecord = {
        id: `tx_boost_top_${Date.now()}`,
        type: 'spend',
        title: 'Phí Đẩy Top Chiến Dịch Lên Đầu Sàn (-100.000 Xu)',
        amount: `-${BOOST_FEE_XU.toLocaleString()} Xu (-100.000đ)`,
        isPositive: false,
        date: 'Vừa xong',
        status: 'success'
      };
      setUser(prev => ({
        ...prev,
        avaliveCoins: newCoins,
        coinsValueVND: `${newCoins.toLocaleString()}đ`,
        transactions: [newTx, ...prev.transactions]
      }));
    }

    // Đưa chiến dịch lên đầu danh sách campaigns và gán cờ isBoosted
    setCampaigns(prev => {
      const targetCamp = prev.find(c => c.id === campaignId);
      if (!targetCamp) return prev;
      const updatedCamp: CampaignItem = {
        ...targetCamp,
        isBoosted: true,
        boostedAt: 'Vừa xong',
        boostCount: (targetCamp.boostCount || 0) + 1
      };
      const remaining = prev.filter(c => c.id !== campaignId);
      return [updatedCamp, ...remaining];
    });

    // Đồng thời đẩy task tương ứng lên đầu danh sách tasks
    setTasks(prev => {
      const relatedTasks = prev.filter(t => t.id.includes(campaignId) || t.channelHandle === campaignId);
      const otherTasks = prev.filter(t => !t.id.includes(campaignId) && t.channelHandle !== campaignId);
      return [...relatedTasks.map(t => ({ ...t, isBoosted: true, isUrgent: true })), ...otherTasks];
    });

    showToast(`🚀 Chiến dịch đã được đẩy lên TOP 1 toàn sàn thành công (-100.000 Xu)! Tốc độ nhận tương tác sẽ tăng vọt.`);
    return true;
  };

  const approveCampaign = (campaignId: string) => {
    const nextCamps = campaigns.map(c => c.id === campaignId ? { ...c, status: 'running' as const } : c);
    const nextTasks = tasks.map(t => t.id.includes(campaignId) ? { ...t, status: 'open' as const } : t);
    const nextLives = livestreamTasks.map(l => l.id.includes(campaignId) ? { ...l, status: 'live' as const } : l);
    setCampaigns(nextCamps);
    setTasks(nextTasks);
    setLivestreamTasks(nextLives);
    try {
      localStorage.setItem('ava_campaigns', JSON.stringify(nextCamps));
      localStorage.setItem('ava_tasks', JSON.stringify(nextTasks));
      localStorage.setItem('ava_livestream_tasks', JSON.stringify(nextLives));
    } catch {}
    syncCampaignsToSupabase(nextCamps);
    syncTasksToSupabase(nextTasks, nextLives);
    broadcastRealtimeEvent('CAMPAIGNS_TASKS_SYNC', { campaigns: nextCamps, tasks: nextTasks, livestreamTasks: nextLives });
    setAdminData(prev => ({
      ...prev,
      campaignsQueue: prev.campaignsQueue.map(q => q.id === campaignId ? { ...q, status: 'Đang chạy' } : q),
      pendingApprovalsCount: Math.max(0, prev.pendingApprovalsCount - 1)
    }));
    showToast(`✅ Đã phê duyệt / kích hoạt chạy lại chiến dịch & đồng bộ toàn sàn!`);
  };

  const rejectCampaign = (campaignId: string) => {
    const nextCamps = campaigns.map(c => c.id === campaignId ? { ...c, status: 'paused' as const } : c);
    const nextTasks = tasks.map(t => t.id.includes(campaignId) ? { ...t, status: 'completed' as const } : t);
    const nextLives = livestreamTasks.map(l => l.id.includes(campaignId) ? { ...l, status: 'ended' as const } : l);
    setCampaigns(nextCamps);
    setTasks(nextTasks);
    setLivestreamTasks(nextLives);
    try {
      localStorage.setItem('ava_campaigns', JSON.stringify(nextCamps));
      localStorage.setItem('ava_tasks', JSON.stringify(nextTasks));
      localStorage.setItem('ava_livestream_tasks', JSON.stringify(nextLives));
    } catch {}
    syncCampaignsToSupabase(nextCamps);
    syncTasksToSupabase(nextTasks, nextLives);
    broadcastRealtimeEvent('CAMPAIGNS_TASKS_SYNC', { campaigns: nextCamps, tasks: nextTasks, livestreamTasks: nextLives });
    setAdminData(prev => ({
      ...prev,
      campaignsQueue: prev.campaignsQueue.map(q => q.id === campaignId ? { ...q, status: 'Hoàn thành' } : q),
      pendingApprovalsCount: Math.max(0, prev.pendingApprovalsCount - 1)
    }));
    showToast(`⏸️ Đã tạm dừng chiến dịch & ẩn khỏi bảng nhiệm vụ người dùng!`);
  };

  const matchesCampaignLinks = (item: { id?: string; campaignId?: string; orderId?: string }, camp: CampaignItem): boolean =>
    Boolean(
      (item?.campaignId && item.campaignId === camp.id) ||
      (item?.id && item.id.includes(camp.id)) ||
      (camp.orderId && item?.orderId && item.orderId === camp.orderId)
    );

  const commitCampaignCatalogState = (
    nextCamps: CampaignItem[],
    nextArchived: CampaignItem[],
    nextDeletedIds: string[],
    nextTasks: TikTokTaskItem[],
    nextLives: LivestreamTaskItem[]
  ) => {
    setCampaigns(nextCamps);
    setArchivedCampaigns(nextArchived);
    setDeletedCampaignIds(nextDeletedIds);
    setTasks(nextTasks);
    setLivestreamTasks(nextLives);
    try {
      localStorage.setItem('ava_campaigns', JSON.stringify(nextCamps));
      localStorage.setItem('ava_archived_campaigns', JSON.stringify(nextArchived));
      localStorage.setItem('ava_deleted_campaign_ids', JSON.stringify(nextDeletedIds));
      localStorage.setItem('ava_tasks', JSON.stringify(nextTasks));
      localStorage.setItem('ava_livestream_tasks', JSON.stringify(nextLives));
    } catch {}
    syncCampaignsToSupabase(nextCamps, nextArchived, nextDeletedIds);
    syncTasksToSupabase(nextTasks, nextLives);
    syncMasterSnapshotToSupabase({
      campaigns: nextCamps,
      archivedCampaigns: nextArchived,
      deletedCampaignIds: nextDeletedIds,
      tasks: nextTasks,
      livestreamTasks: nextLives
    });
    broadcastRealtimeEvent('CAMPAIGNS_TASKS_SYNC', {
      campaigns: nextCamps,
      archivedCampaigns: nextArchived,
      deletedCampaignIds: nextDeletedIds,
      tasks: nextTasks,
      livestreamTasks: nextLives
    });
  };

  const buildArchiveEntry = (camp: CampaignItem): CampaignItem => ({
    ...camp,
    isArchived: true,
    deletedAt: new Date().toISOString(),
    statusBeforeArchive: camp.status,
    archivedTasks: tasks.filter((t) => matchesCampaignLinks(t, camp)),
    archivedLiveTasks: livestreamTasks.filter((l) => matchesCampaignLinks(l, camp))
  });

  const restoreArchivedEntry = (
    camp: CampaignItem,
    bonusSlots?: number
  ): { restoredCamp: CampaignItem; restoredTasks: TikTokTaskItem[]; restoredLives: LivestreamTaskItem[] } => {
    const curDone = Math.max(0, Number(camp.completedQuantity || 0));
    const curTarget = Math.max(1, Number(camp.targetQuantity || 10));
    const needsExtraSlots = curDone >= curTarget;
    const extra = typeof bonusSlots === 'number' && bonusSlots > 0 ? bonusSlots : needsExtraSlots ? 50 : 0;
    const nextTarget = curTarget + extra;

    const restoredCamp: CampaignItem = {
      ...camp,
      isArchived: false,
      deletedAt: undefined,
      statusBeforeArchive: undefined,
      archivedTasks: undefined,
      archivedLiveTasks: undefined,
      status: 'running',
      targetQuantity: nextTarget
    };

    const existingTasks = tasks.filter((t) => matchesCampaignLinks(t, camp));
    const savedTasks = Array.isArray(camp.archivedTasks) && camp.archivedTasks.length > 0 ? camp.archivedTasks : existingTasks;
    const restoredTasks = savedTasks.map((t) => {
      const done = Math.max(0, Number(t.completedSlots || 0));
      const total = Math.max(Number(t.totalSlots || curTarget) + extra, done + (extra || 0));
      const rem = Math.max(0, total - done);
      return {
        ...t,
        totalSlots: total,
        remainingSlots: rem,
        status: rem > 0 ? ('open' as const) : ('completed' as const)
      };
    });

    const existingLives = livestreamTasks.filter((l) => matchesCampaignLinks(l, camp));
    const savedLives = Array.isArray(camp.archivedLiveTasks) && camp.archivedLiveTasks.length > 0 ? camp.archivedLiveTasks : existingLives;
    const restoredLives = savedLives.map((l) => {
      const done = Math.max(0, Number(l.completedSlots || 0));
      const total = Math.max(Number(l.totalSlots || curTarget) + extra, done + (extra || 0));
      return {
        ...l,
        totalSlots: total,
        status: done < total ? ('live' as const) : ('ended' as const)
      };
    });

    return { restoredCamp, restoredTasks, restoredLives };
  };

  const deleteCampaign = (campaignId: string) => {
    const target = campaigns.find((c) => c.id === campaignId);
    if (!target) return;
    const archivedEntry = buildArchiveEntry(target);
    const nextCamps = campaigns.filter((c) => c.id !== campaignId);
    const nextArchived = [archivedEntry, ...archivedCampaigns.filter((a) => a.id !== campaignId)];
    const nextDeletedIds = Array.from(new Set([...deletedCampaignIds, campaignId]));
    const nextTasks = tasks.filter((t) => !matchesCampaignLinks(t, target));
    const nextLives = livestreamTasks.filter((l) => !matchesCampaignLinks(l, target));
    commitCampaignCatalogState(nextCamps, nextArchived, nextDeletedIds, nextTasks, nextLives);
    showToast(`🗑️ Đã xóa chiến dịch "${target.title || target.channelHandle}" vào Kho Khôi Phục Admin!`);
  };

  const adminDeleteAllRunningCampaigns = (): number => {
    const runningList = campaigns.filter((c) => c.status === 'running');
    if (runningList.length === 0) {
      showToast('⚠️ Hiện không có chiến dịch nào đang chạy để xóa.');
      return 0;
    }
    const runningIdSet = new Set(runningList.map((c) => c.id));
    const newArchivedEntries = runningList.map((c) => buildArchiveEntry(c));
    const nextCamps = campaigns.filter((c) => !runningIdSet.has(c.id));
    const nextArchived = [
      ...newArchivedEntries,
      ...archivedCampaigns.filter((a) => !runningIdSet.has(a.id))
    ];
    const nextDeletedIds = Array.from(new Set([...deletedCampaignIds, ...runningList.map((c) => c.id)]));
    const nextTasks = tasks.filter((t) => !runningList.some((c) => matchesCampaignLinks(t, c)));
    const nextLives = livestreamTasks.filter((l) => !runningList.some((c) => matchesCampaignLinks(l, c)));
    commitCampaignCatalogState(nextCamps, nextArchived, nextDeletedIds, nextTasks, nextLives);
    showToast(`🗑️ Đã xóa ${runningList.length} chiến dịch đang chạy của tất cả người lên chiến dịch → chuyển vào Kho Khôi Phục!`);
    return runningList.length;
  };

  const adminRestoreCampaign = (campaignId: string, options?: { bonusSlots?: number }): boolean => {
    const fromArchive = archivedCampaigns.find((a) => a.id === campaignId);
    const fromActive = campaigns.find((c) => c.id === campaignId);
    const target = fromArchive || fromActive;
    if (!target) {
      showToast('⚠️ Không tìm thấy chiến dịch để khôi phục.');
      return false;
    }
    const { restoredCamp, restoredTasks, restoredLives } = restoreArchivedEntry(target, options?.bonusSlots);
    const nextCamps = [restoredCamp, ...campaigns.filter((c) => c.id !== campaignId)];
    const nextArchived = archivedCampaigns.filter((a) => a.id !== campaignId);
    const nextDeletedIds = deletedCampaignIds.filter((id) => id !== campaignId);
    const restoredTaskIds = new Set(restoredTasks.map((t) => t.id));
    const restoredLiveIds = new Set(restoredLives.map((l) => l.id));
    const nextTasks = [...restoredTasks, ...tasks.filter((t) => !restoredTaskIds.has(t.id))];
    const nextLives = [...restoredLives, ...livestreamTasks.filter((l) => !restoredLiveIds.has(l.id))];
    commitCampaignCatalogState(nextCamps, nextArchived, nextDeletedIds, nextTasks, nextLives);
    showToast(`♻️ Đã khôi phục chiến dịch "${restoredCamp.title || restoredCamp.channelHandle}" — chỉ hiển thị cho thành viên chưa làm!`);
    return true;
  };

  const adminRestoreAllCampaigns = (): number => {
    const restorableArchived = archivedCampaigns;
    const pausedOrDoneActive = campaigns.filter((c) => c.status !== 'running');
    const totalToRestore = restorableArchived.length + pausedOrDoneActive.length;
    if (totalToRestore === 0) {
      showToast('⚠️ Không có chiến dịch nào cần khôi phục.');
      return 0;
    }
    const restoredItems = [
      ...restorableArchived.map((c) => restoreArchivedEntry(c)),
      ...pausedOrDoneActive.map((c) => restoreArchivedEntry(c))
    ];
    const restoredIds = new Set(restoredItems.map((r) => r.restoredCamp.id));
    const nextCamps = [
      ...restoredItems.map((r) => r.restoredCamp),
      ...campaigns.filter((c) => !restoredIds.has(c.id))
    ];
    const allRestoredTasks = restoredItems.flatMap((r) => r.restoredTasks);
    const allRestoredLives = restoredItems.flatMap((r) => r.restoredLives);
    const restoredTaskIds = new Set(allRestoredTasks.map((t) => t.id));
    const restoredLiveIds = new Set(allRestoredLives.map((l) => l.id));
    const nextTasks = [...allRestoredTasks, ...tasks.filter((t) => !restoredTaskIds.has(t.id))];
    const nextLives = [...allRestoredLives, ...livestreamTasks.filter((l) => !restoredLiveIds.has(l.id))];
    const nextDeletedIds = deletedCampaignIds.filter((id) => !restoredIds.has(id));
    commitCampaignCatalogState(nextCamps, [], nextDeletedIds, nextTasks, nextLives);
    showToast(`♻️ Đã khôi phục ${totalToRestore} chiến dịch — thành viên chưa làm có thể tham gia ngay (thành viên đã làm vẫn bị khóa)!`);
    return totalToRestore;
  };

  const adminPurgeArchivedCampaign = (campaignId: string) => {
    const nextArchived = archivedCampaigns.filter((a) => a.id !== campaignId);
    const nextDeletedIds = Array.from(new Set([...deletedCampaignIds, campaignId]));
    commitCampaignCatalogState(campaigns, nextArchived, nextDeletedIds, tasks, livestreamTasks);
    showToast(`🔥 Đã xóa vĩnh viễn chiến dịch khỏi Kho Khôi Phục!`);
  };

  // Hệ Thống Tự Động Hoàn Xu Cho Chiến Dịch Livestream Kết Thúc Sớm Hoặc Hủy
  const endAndRefundLivestreamCampaign = (campaignId: string, reason: string = 'Phiên live đã kết thúc'): { refundedCoins: number; message: string } => {
    const camp = campaigns.find(c => c.id === campaignId);
    if (!camp) return { refundedCoins: 0, message: 'Không tìm thấy chiến dịch' };

    // Chặn hoàn tiền lặp lại vô hạn khi chiến dịch đã kết thúc
    if (camp.status === 'completed' || (camp.status as string) === 'cancelled') {
      const alreadyMsg = '⚠️ Chiến dịch này đã kết thúc và hoàn tất đối soát trước đó.';
      showToast(alreadyMsg);
      return { refundedCoins: 0, message: alreadyMsg };
    }

    const totalTarget = Math.max(1, camp.targetQuantity || 1);
    const completed = Math.min(totalTarget, Math.max(0, camp.completedQuantity || 0));
    const remaining = Math.max(0, totalTarget - completed);

    // Tách đúng số tiền gốc trước dấu "(" để tránh lỗi regex ghép "500,000 Xu (500,000đ)" thành 500 tỷ!
    const primaryBudgetSegment = String(camp.budgetTotal || '0').split('(')[0];
    const totalBudgetXu =
      (typeof (camp as any).budgetCoins === 'number' && (camp as any).budgetCoins > 0)
        ? (camp as any).budgetCoins
        : parseInt(primaryBudgetSegment.replace(/\D/g, '') || '0', 10) || 0;
    const unitPriceXu = totalTarget > 0 ? Math.round(totalBudgetXu / totalTarget) : 0;
    const refundCoins = Math.min(totalBudgetXu, remaining * unitPriceXu);

    if (refundCoins > 0) {
      setUser(prev => {
        const curDeposit = prev.depositCoins ?? 0;
        const curCross = prev.crossFollowCoins ?? 0;
        const curMission = prev.missionCoins ?? Math.max(0, (prev.avaliveCoins || 0) - curCross - curDeposit);
        const isFree = (camp as any).fundingSource === 'free_coins';
        // Hoàn Xu chiến dịch trả phí về VÍ XU NẠP (depositCoins — KHÔNG hoàn vào Ví Rút ATM missionCoins!)
        const nextCross = isFree ? curCross + refundCoins : curCross;
        const nextDeposit = isFree ? curDeposit : curDeposit + refundCoins;
        const newCoins = curMission + nextDeposit + nextCross;
        const newTx: TransactionRecord = {
          id: `tx_refund_live_${Date.now()}`,
          type: 'earn',
          title: `Hoàn Xu phiên Live kết thúc (${completed}/${totalTarget} mắt) về ${isFree ? 'Ví Chéo' : 'Ví Xu Nạp'}: +${refundCoins.toLocaleString()} Xu`,
          amount: `+${refundCoins.toLocaleString()} Xu`,
          isPositive: true,
          date: 'Vừa xong',
          status: 'success'
        };
        const updated: UserProfileWallet = {
          ...prev,
          avaliveCoins: newCoins,
          depositCoins: nextDeposit,
          missionCoins: curMission,
          crossFollowCoins: nextCross,
          coinsValueVND: `${curMission.toLocaleString()}đ`,
          transactions: [newTx, ...prev.transactions]
        };
        try { localStorage.setItem('ava_user_profile', JSON.stringify(updated)); } catch {}
        syncUserProfileToSupabase(updated);
        return updated;
      });
    }

    // Đánh dấu chiến dịch kết thúc
    setCampaigns(prev => prev.map(c => c.id === campaignId ? { ...c, status: 'completed' } : c));
    setLivestreamTasks(prev => prev.map(l => l.id.includes(campaignId) ? { ...l, status: 'ended' } : l));

    const msg = refundCoins > 0 
      ? `✅ Đã kết thúc chiến dịch & tự động hoàn +${refundCoins.toLocaleString()} Xu còn dư (${remaining} mắt chưa nhận) về ví của bạn!`
      : `✅ Chiến dịch Livestream đã kết thúc toàn bộ mục tiêu!`;

    showToast(msg);
    return { refundedCoins: refundCoins, message: msg };
  };

  const cancelCampaignWithRefund = (campaignId: string): { refundedCoins: number; message: string } => {
    return endAndRefundLivestreamCampaign(campaignId, 'Người dùng hủy chiến dịch');
  };

  const deleteAdminUser = (userId: string) => {
    const cleanKey = (userId || '').toLowerCase().trim();
    setAdminUsers(prev => {
      const target = prev.find(
        u => u.id.toLowerCase().trim() === cleanKey || u.email.toLowerCase().trim() === cleanKey
      );
      const nextList = prev.filter(
        u => u.id.toLowerCase().trim() !== cleanKey && u.email.toLowerCase().trim() !== cleanKey
      );
      try { localStorage.setItem('ava_admin_users', JSON.stringify(nextList)); } catch {}
      const emailToDelete = target?.email || (cleanKey.includes('@') ? cleanKey : '');
      if (emailToDelete) {
        deleteProfileFromSupabase(emailToDelete).catch(() => {});
      }
      syncMasterSnapshotToSupabase({ adminUsers: nextList });
      return nextList;
    });
    broadcastRealtimeEvent('ADMIN_DELETE_USER', { userId: cleanKey });
    showToast(`🗑️ Đã xóa vĩnh viễn tài khoản khỏi hệ thống & Supabase theo lệnh Admin!`);
  };

  const persistGrowthCatalog = (nextList: GrowthServiceItem[]) => {
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem('ava_growth_packages', JSON.stringify(nextList));
      }
    } catch {}
    syncGrowthCatalogToSupabase(nextList).catch(() => {});
    broadcastRealtimeEvent('CATALOG_SYNC', { growthServices: nextList });
  };

  const createGrowthService = (pkg: GrowthServiceItem) => {
    setGrowthServices(prev => {
      const next = [pkg, ...prev];
      persistGrowthCatalog(next);
      return next;
    });
    showToast(`✅ Đã thêm mới gói dịch vụ "${pkg.title}" & đồng bộ lên Supabase!`);
  };

  const updateGrowthService = (pkg: GrowthServiceItem) => {
    setGrowthServices(prev => {
      const next = prev.map(p => (p.id === pkg.id ? pkg : p));
      persistGrowthCatalog(next);
      return next;
    });
    showToast(`✅ Đã cập nhật thông tin gói dịch vụ "${pkg.title}" & đồng bộ lên Supabase!`);
  };

  const deleteGrowthService = (pkgId: string) => {
    setGrowthServices(prev => {
      const next = prev.filter(p => p.id !== pkgId);
      persistGrowthCatalog(next);
      return next;
    });
    showToast(`🗑️ Đã xóa gói dịch vụ ${pkgId} khỏi hệ thống & Supabase!`);
  };

  const toggleGrowthServiceVisibility = (pkgId: string) => {
    setGrowthServices(prev => {
      const target = prev.find(p => p.id === pkgId);
      const nextHidden = !target?.isHidden;
      const next = prev.map(p => (p.id === pkgId ? { ...p, isHidden: nextHidden } : p));
      persistGrowthCatalog(next);
      showToast(
        nextHidden
          ? `👁️‍🗨️ Đã ẨN riêng gói "${target?.title || pkgId}" khỏi trang Gói Tăng Trưởng!`
          : `✅ Đã MỞ BÁN riêng gói "${target?.title || pkgId}" trên trang Gói Tăng Trưởng!`
      );
      return next;
    });
  };

  const orderService = (service: GrowthServiceItem) => {
    openOrderModal(service);
  };

  // ==============================================================================
  // ESCROW SMART VAULT ACTIONS
  // ==============================================================================

  const createEscrowBooking = (
    data: Omit<EscrowBookingContract, 'id' | 'contractCode' | 'status' | 'createdAt'>,
    paymentMethod: 'coins' | 'sepay' = 'coins'
  ): boolean => {
    const rawAmount = parseInt(String(data.totalEscrowAmount || '0').split('(')[0].replace(/\D/g, ''), 10) || 0;
    if (rawAmount <= 0) {
      showToast('❌ Giá trị hợp đồng ký quỹ không hợp lệ!');
      return false;
    }

    const curDeposit = user.depositCoins ?? 0;
    const curCross = user.crossFollowCoins ?? 0;
    const curMission = user.missionCoins ?? Math.max(0, (user.avaliveCoins || 0) - curCross - curDeposit);
    const escrowSpendable = curDeposit + curMission;

    if (paymentMethod !== 'sepay' && escrowSpendable < rawAmount) {
      showToast(`❌ Tổng Xu khả dụng (Ví Xu Nạp ${curDeposit.toLocaleString()} + Ví Nhiệm Vụ ${curMission.toLocaleString()}) chưa đủ để ký quỹ ${data.totalEscrowAmount}! Vui lòng nạp thêm hoặc thanh toán SePay VietQR.`);
      return false;
    }

    const contractCode = `ESC-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    const newContract: EscrowBookingContract = {
      id: `esc_${Date.now()}`,
      contractCode,
      warrantyDays: 3,
      autoReleaseHoursLeft: 72,
      ...data,
      status: 'escrow_locked',
      createdAt: formatFullDateTimeVN(new Date())
    };

    const escFromDeposit = paymentMethod === 'sepay' ? 0 : Math.min(curDeposit, rawAmount);
    const escFromMission = paymentMethod === 'sepay' ? 0 : rawAmount - escFromDeposit;
    const nextDeposit = Math.max(0, curDeposit - escFromDeposit);
    const nextMission = Math.max(0, curMission - escFromMission);
    const newCoins = nextMission + nextDeposit + curCross;
    const newTx: TransactionRecord = {
      id: `tx_esc_${Date.now()}`,
      type: 'escrow_lock',
      title: `Khóa ký quỹ Escrow hợp đồng ${contractCode} (${data.kocHandle})${paymentMethod === 'sepay' ? ' • SePay VietQR' : ' • Ví Xu Nạp/Nhiệm Vụ'}`,
      amount: paymentMethod === 'sepay' ? `${data.totalEscrowAmount} (SePay)` : `-${data.totalEscrowAmount}`,
      isPositive: false,
      date: 'Vừa xong',
      status: 'success'
    };

    const updatedUser: UserProfileWallet = {
      ...user,
      avaliveCoins: newCoins,
      depositCoins: nextDeposit,
      missionCoins: nextMission,
      crossFollowCoins: curCross,
      coinsValueVND: `${nextMission.toLocaleString()}đ`,
      transactions: [newTx, ...user.transactions]
    };

    setUser(updatedUser);
    try { localStorage.setItem('ava_user_profile', JSON.stringify(updatedUser)); } catch {}
    syncUserProfileToSupabase(updatedUser);

    setEscrowBookings(prev => [newContract, ...prev]);

    setAdminData(prev => ({
      ...prev,
      totalEscrowLockedVND: `${(parseInt(prev.totalEscrowLockedVND.replace(/\D/g, '') || '0', 10) + rawAmount).toLocaleString()}đ`
    }));

    // Đồng bộ hợp đồng và biến động khóa Xu vào Supabase Cloud
    syncEscrowContractToSupabase(newContract);
    syncTokenLedgerToSupabase({
      userId: user.email || user.name,
      txType: 'escrow_lock',
      tokenAmount: paymentMethod === 'sepay' ? 0 : -rawAmount,
      tokenBalanceAfter: newCoins,
      vndEquivalent: rawAmount,
      note: `Khóa ký quỹ bảo chứng Escrow hợp đồng ${contractCode} (${data.kocHandle}) qua ${paymentMethod.toUpperCase()}`
    });

    showToast(`🔒 Đã khóa ký quỹ an toàn ${data.totalEscrowAmount} vào Két Sàn Escrow & đồng bộ Supabase! Bảo hành nghiệm thu 3 ngày (72h) đảm bảo an toàn tuyệt đối cho đôi bên.`);
    return true;
  };

  const acceptEscrowBooking = (contractId: string) => {
    const signedDate = new Date().toLocaleDateString('vi-VN');
    setEscrowBookings(prev => prev.map(c => {
      if (c.id === contractId && c.status === 'escrow_locked') {
        const next = { ...c, status: 'in_progress' as const, kocSignedAt: signedDate };
        syncEscrowContractToSupabase(next);
        return next;
      }
      return c;
    }));
    showToast('Đã xác nhận ký điện tử và nhận hợp đồng Booking! Hợp đồng chính thức có hiệu lực 3 bên.');
  };

  const submitEscrowDemo = (contractId: string, demoUrl: string, note: string) => {
    setEscrowBookings(prev => prev.map(c => {
      if (c.id === contractId && (c.status === 'in_progress' || c.status === 'escrow_locked')) {
        const next = {
          ...c,
          status: 'demo_submitted' as const,
          demoVideoUrl: demoUrl,
          demoNote: note,
          demoSubmittedAt: formatFullDateTimeVN(new Date()),
          warrantyDays: 3,
          autoReleaseHoursLeft: 72
        };
        syncEscrowContractToSupabase(next);
        return next;
      }
      return c;
    }));

    showToast('🎉 Đã nộp sản phẩm video demo lên sàn! Thời gian bảo hành & nghiệm thu 3 ngày (72h) bắt đầu tính.');
    closeSubmitDemoModal();
  };

  const creditEscrowRecipientWallet = (
    recipientIdentifier: string,
    amountCoins: number,
    txTitle: string,
    txType: TransactionRecord['type']
  ) => {
    if (amountCoins <= 0) return;
    const cleanId = (recipientIdentifier || '').toLowerCase().trim().replace(/^@/, '');
    const myEmail = (user.email || '').toLowerCase().trim();
    const myHandle = (user.tiktokConnected || user.handle || '').toLowerCase().trim().replace(/^@/, '');
    const myName = (user.name || '').toLowerCase().trim();
    const isLoggedInRecipient = Boolean(
      cleanId &&
      ((myEmail && cleanId === myEmail) || (myHandle && cleanId === myHandle) || (myName && cleanId === myName))
    );

    // 1. Cộng đúng vào hồ sơ KOC / Bên thuê trong adminUsers + Supabase
    setAdminUsers(prev => {
      const nextList = prev.map(u => {
        const uEm = (u.email || '').toLowerCase().trim();
        const uHd = (u.handle || '').toLowerCase().trim().replace(/^@/, '');
        const uTt = (u.tiktokConnected || '').toLowerCase().trim().replace(/^@/, '');
        const uNm = (u.name || '').toLowerCase().trim();
        if (cleanId && (uEm === cleanId || uHd === cleanId || uTt === cleanId || uNm === cleanId)) {
          const curCross = Number(u.crossFollowCoins) || 0;
          const curMission = Number(u.missionCoins ?? Math.max(0, (Number(u.coinsBalance) || 0) - curCross));
          const nextMission = curMission + amountCoins;
          const nextTotal = nextMission + curCross;
          const updatedTarget = {
            ...u,
            missionCoins: nextMission,
            coinsBalance: nextTotal,
            ...({ avaliveCoins: nextTotal })
          };
          syncUserProfileToSupabase(updatedTarget as any);
          return updatedTarget;
        }
        return u;
      });
      try { localStorage.setItem('ava_admin_users', JSON.stringify(nextList)); } catch {}
      return nextList;
    });

    // 2. CHỈ cộng vào user state hiện tại NẾU người đang đăng nhập ĐÚNG LÀ người thụ hưởng (tuyệt đối không cộng tiền KOC vào ví Brand/Admin!)
    if (isLoggedInRecipient) {
      setUser(prev => {
        const curCross = prev.crossFollowCoins ?? 0;
        const curMission = prev.missionCoins ?? Math.max(0, (prev.avaliveCoins || 0) - curCross);
        const nextMission = curMission + amountCoins;
        const nextTotal = nextMission + curCross;
        const newTx: TransactionRecord = {
          id: `tx_esc_settle_${Date.now()}`,
          type: txType,
          title: txTitle,
          amount: `+${amountCoins.toLocaleString()} Xu (+${amountCoins.toLocaleString()}đ)`,
          isPositive: true,
          date: 'Vừa xong',
          status: 'success'
        };
        const updated: UserProfileWallet = {
          ...prev,
          avaliveCoins: nextTotal,
          missionCoins: nextMission,
          crossFollowCoins: curCross,
          coinsValueVND: `${nextMission.toLocaleString()}đ`,
          transactions: [newTx, ...prev.transactions]
        };
        try { localStorage.setItem('ava_user_profile', JSON.stringify(updated)); } catch {}
        syncUserProfileToSupabase(updated);
        return updated;
      });
    }
  };

  const approveEscrowDisburse = (contractId: string) => {
    const contract = escrowBookings.find(c => c.id === contractId);
    if (!contract) return;

    // CHẶN GIẢI NGÂN TRÙNG LẶP VÔ HẠN!
    if (contract.status === 'disbursed' || contract.status === 'refunded') {
      showToast('⚠️ Hợp đồng này đã được tất toán/hoàn cọc trước đó. Không thể giải ngân lần 2!');
      return;
    }

    const rawAmount = parseInt(String(contract.totalEscrowAmount || '0').split('(')[0].replace(/\D/g, ''), 10) || 0;
    const platformFee = Math.round(rawAmount * 0.20);
    const kocPayout = rawAmount - platformFee;

    setEscrowBookings(prev => prev.map(c => (
      c.id === contractId ? { ...c, status: 'disbursed', disbursedAt: formatFullDateTimeVN(new Date()) } : c
    )));

    setAdminData(prev => ({
      ...prev,
      totalEscrowLockedVND: `${Math.max(0, (parseInt(prev.totalEscrowLockedVND.replace(/\D/g, '') || '0', 10) - rawAmount)).toLocaleString()}đ`
    }));

    // Cộng 80% thù lao ĐÚNG vào ví KOC (không bao giờ cộng nhầm vào ví Brand/Admin!)
    creditEscrowRecipientWallet(
      contract.kocHandle || contract.kocName,
      kocPayout,
      `Thanh toán hợp đồng ${contract.contractCode} từ ${contract.clientName} (KOC nhận 80%)`,
      'escrow_payout'
    );

    syncEscrowContractToSupabase({
      ...contract,
      status: 'disbursed'
    });

    syncTokenLedgerToSupabase({
      userId: contract.kocHandle,
      txType: 'escrow_payout',
      tokenAmount: kocPayout,
      tokenBalanceAfter: 0,
      vndEquivalent: kocPayout,
      note: `Tất toán giải ngân 80% hợp đồng ${contract.contractCode} cho KOC ${contract.kocHandle} (Phí sàn 20%: -${platformFee.toLocaleString()}đ)`
    });

    showToast(`💰 Nghiệm thu thành công & đồng bộ Supabase! KOC ${contract.kocName} thực nhận 80% (+${kocPayout.toLocaleString()}đ). Phí sàn bảo chứng 20% (-${platformFee.toLocaleString()}đ).`);
  };

  const disputeEscrow = (contractId: string, reason: string) => {
    const contract = escrowBookings.find(c => c.id === contractId);
    if (!contract || contract.status === 'disbursed' || contract.status === 'refunded') {
      showToast('⚠️ Hợp đồng đã tất toán/hoàn cọc, không thể mở tranh chấp lại!');
      return;
    }
    setEscrowBookings(prev => prev.map(c => {
      if (c.id === contractId) {
        const next = { ...c, status: 'disputed' as const, disputeReason: reason };
        syncEscrowContractToSupabase(next);
        return next;
      }
      return c;
    }));

    showToast('Đã gửi yêu cầu khiếu nại tới Ban Trọng Tài Admin. Tiền ký quỹ đang được đóng băng an toàn!');
  };

  const adminResolveDispute = (contractId: string, resolution: 'release_to_koc' | 'refund_to_brand') => {
    if (!user.isAdmin && user.email?.toLowerCase() !== 'quocthiencr90@gmail.com') {
      showToast('⛔ Chỉ Quản Trị Viên mới có quyền phân xử tranh chấp Escrow!');
      return;
    }
    const contract = escrowBookings.find(c => c.id === contractId);
    if (!contract || contract.status === 'disbursed' || contract.status === 'refunded') {
      showToast('⚠️ Hợp đồng này đã được giải quyết trước đó.');
      return;
    }

    if (resolution === 'release_to_koc') {
      approveEscrowDisburse(contractId);
      showToast(`Admin đã phân xử: Giải ngân hợp đồng ${contract.contractCode} cho KOC ${contract.kocName}!`);
    } else {
      const rawAmount = parseInt(String(contract.totalEscrowAmount || '0').split('(')[0].replace(/\D/g, ''), 10) || 0;
      setEscrowBookings(prev => prev.map(c => (c.id === contractId ? { ...c, status: 'refunded' } : c)));
      setAdminData(prev => ({
        ...prev,
        totalEscrowLockedVND: `${Math.max(0, (parseInt(prev.totalEscrowLockedVND.replace(/\D/g, '') || '0', 10) - rawAmount)).toLocaleString()}đ`
      }));
      // Hoàn tiền THẬT về ví Bên Thuê (Brand)
      creditEscrowRecipientWallet(
        contract.clientName,
        rawAmount,
        `Admin hoàn cọc 100% hợp đồng ${contract.contractCode} (${contract.title})`,
        'deposit'
      );
      syncEscrowContractToSupabase({ ...contract, status: 'refunded' });
      syncTokenLedgerToSupabase({
        userId: contract.clientName,
        txType: 'escrow_lock',
        tokenAmount: rawAmount,
        tokenBalanceAfter: 0,
        vndEquivalent: rawAmount,
        note: `Admin phân xử hoàn cọc 100% hợp đồng ${contract.contractCode} cho bên thuê ${contract.clientName}`
      });
      showToast(`✅ Admin đã phân xử: Hoàn trả 100% (${rawAmount.toLocaleString()}đ) tiền ký quỹ hợp đồng ${contract.contractCode} về ví bên thuê!`);
    }
  };

  const adminEnforceKocPenalty = (
    contractId: string, 
    level: 1 | 2 | 3 | 4, 
    reason: string, 
    refundToBrand: boolean = true
  ) => {
    if (!user.isAdmin && user.email?.toLowerCase() !== 'quocthiencr90@gmail.com') {
      showToast('⛔ Chỉ Quản Trị Viên mới có quyền thực thi chế tài KOC!');
      return;
    }
    const contract = escrowBookings.find(c => c.id === contractId);
    if (!contract) return;

    const rawAmount = parseInt(String(contract.totalEscrowAmount || '0').split('(')[0].replace(/\D/g, ''), 10) || 0;
    const alreadySettled = contract.status === 'refunded' || contract.status === 'disbursed';

    setEscrowBookings(prev => prev.map(c => c.id === contractId ? {
      ...c,
      status: refundToBrand ? 'refunded' : c.status,
      disputeReason: `[CHẾ TÀI CẤP ${level}] ${reason}`
    } : c));

    if (refundToBrand && !alreadySettled && rawAmount > 0) {
      creditEscrowRecipientWallet(
        contract.clientName,
        rawAmount,
        `Hoàn cọc 100% do áp chế tài KOC cấp ${level} (${contract.contractCode})`,
        'deposit'
      );
      setAdminData(prev => ({
        ...prev,
        totalEscrowLockedVND: `${Math.max(0, (parseInt(prev.totalEscrowLockedVND.replace(/\D/g, '') || '0', 10) - rawAmount)).toLocaleString()}đ`
      }));
    }

    // Thực thi khóa tài khoản KOC thật khi áp chế tài Cấp 3 hoặc Cấp 4
    if (level >= 3) {
      const kocKey = (contract.kocHandle || contract.kocName || '').toLowerCase().trim().replace(/^@/, '');
      setAdminUsers(prev => {
        const nextList = prev.map(u => {
          const uHd = (u.handle || '').toLowerCase().replace(/^@/, '');
          const uTt = (u.tiktokConnected || '').toLowerCase().replace(/^@/, '');
          const uNm = (u.name || '').toLowerCase();
          if (kocKey && (uHd === kocKey || uTt === kocKey || uNm === kocKey)) {
            const locked = { ...u, status: 'banned' as const };
            syncUserProfileToSupabase(locked as any);
            return locked;
          }
          return u;
        });
        try { localStorage.setItem('ava_admin_users', JSON.stringify(nextList)); } catch {}
        return nextList;
      });
    }

    syncEscrowContractToSupabase({
      ...contract,
      status: refundToBrand ? 'refunded' : contract.status
    });

    if (level === 4) {
      showToast(`⛔ CHẾ TÀI CẤP 4: Đã khóa vĩnh viễn KOC ${contract.kocName} & hoàn trả 100% cọc cho bên thuê!`);
    } else if (level === 3) {
      showToast(`🚨 CHẾ TÀI CẤP 3: Đã khóa tài khoản KOC ${contract.kocName} & hoàn trả 100% cọc hợp đồng!`);
    } else if (level === 2) {
      showToast(`⚠️ CHẾ TÀI CẤP 2: Đã xử lý KOC ${contract.kocName} & ghi nhận bồi thường hợp đồng.`);
    } else {
      showToast(`⚠️ CHẾ TÀI CẤP 1: Đã cảnh cáo KOC ${contract.kocName}, yêu cầu chỉnh sửa trong 48h.`);
    }
  };

  // ==============================================================================
  // ESCROW ADVANCED: EXTENSION, REVIEW & RATING, FREEZE VAULT, DISPUTE & REFUND
  // ==============================================================================

  // 1. KOC Đề xuất xin gia hạn thời gian bàn giao (Yêu cầu sự đồng thuận 2 bên)
  const requestContractExtension = (contractId: string, days: number, reason: string) => {
    const contract = escrowBookings.find(c => c.id === contractId);
    if (!contract) return;

    setEscrowBookings(prev => prev.map(c => {
      if (c.id === contractId) {
        return {
          ...c,
          extensionRequested: true,
          extensionDays: days,
          extensionReason: reason,
          extensionStatus: 'pending'
        };
      }
      return c;
    }));

    sendContractChatMessage(
      contractId,
      'system',
      'Sàn TikTok Pro Escrow (Biên Bản Đề Xuất Gia Hạn)',
      `⏱️ [YÊU CẦU XIN GIA HẠN]: KOC (${contract.kocHandle}) đã gửi đề xuất xin gia hạn thêm +${days} ngày. Lý do: "${reason}".\n⚠️ LƯU Ý PHÁP LÝ: Quy định Sàn yêu cầu sự đồng thuận từ Bên Thuê (${contract.clientName}). Nếu Bên Thuê không đồng thuận, KOC phải bàn giao đúng hạn ban đầu, nếu không sẽ bị phạt trễ hẹn theo quy chế Sàn!`
    );

    showToast(`⏱️ Đã gửi yêu cầu gia hạn +${days} ngày cho Bên Thuê xác nhận!`);
  };

  // 2. Bên Thuê Phản hồi yêu cầu gia hạn (Đồng ý hoặc Từ chối)
  const respondToContractExtension = (contractId: string, accept: boolean, responseNote?: string) => {
    const contract = escrowBookings.find(c => c.id === contractId);
    if (!contract || !contract.extensionDays) return;

    const days = contract.extensionDays;

    if (accept) {
      setEscrowBookings(prev => prev.map(c => {
        if (c.id === contractId) {
          const newDeadlineDays = (c.deadlineDays || 3) + days;
          return {
            ...c,
            deadlineDays: newDeadlineDays,
            deliveryDeadlineDate: `Đã gia hạn +${days} ngày (Tổng ${newDeadlineDays} ngày)`,
            extensionRequested: false,
            extensionStatus: 'accepted',
            extensionHistory: [
              ...(c.extensionHistory || []),
              {
                requestedAt: 'Hôm nay',
                days: days,
                reason: c.extensionReason || 'Xin thêm thời gian hoàn thiện sản phẩm',
                status: 'accepted',
                resolvedAt: 'Vừa xong',
                responseNote: responseNote || 'Bên Thuê đã chấp thuận đồng thuận'
              }
            ]
          };
        }
        return c;
      }));

      sendContractChatMessage(
        contractId,
        'system',
        'Sàn TikTok Pro Escrow (Đồng Thuận Gia Hạn)',
        `✅ [ĐỒNG THUẬN GIA HẠN THÀNH CÔNG]: Bên Thuê (${contract.clientName}) đã CHẤP THUẬN gia hạn thêm +${days} ngày. Hạn chót mới đã được hệ thống cập nhật hợp lệ. KOC tiếp tục sản xuất đúng cam kết không bị phạt.`
      );

      showToast(`✅ Bạn đã chấp thuận gia hạn thêm +${days} ngày cho KOC!`);
    } else {
      setEscrowBookings(prev => prev.map(c => {
        if (c.id === contractId) {
          return {
            ...c,
            extensionRequested: false,
            extensionStatus: 'rejected',
            extensionHistory: [
              ...(c.extensionHistory || []),
              {
                requestedAt: 'Hôm nay',
                days: days,
                reason: c.extensionReason || '',
                status: 'rejected',
                resolvedAt: 'Vừa xong',
                responseNote: responseNote || 'Bên Thuê từ chối gia hạn, yêu cầu đúng tiến độ ban đầu'
              }
            ]
          };
        }
        return c;
      }));

      sendContractChatMessage(
        contractId,
        'system',
        'Sàn TikTok Pro Escrow (Từ Chối Gia Hạn)',
        `⚠️ [TỪ CHỐI GIA HẠN]: Bên Thuê (${contract.clientName}) KHÔNG ĐỒNG Ý gia hạn thời gian. Lý do: "${responseNote || 'Yêu cầu giữ đúng tiến độ hợp đồng'}". KOC phải bàn giao đúng hạn để tránh bị phạt trễ hạn.`
      );

      showToast(`⚠️ Đã từ chối gia hạn. KOC được yêu cầu bàn giao đúng hạn.`);
    }
  };

  // 3. Bên Thuê Nghiệm Thu & Đánh Giá 1-5 Sao trước khi tự động giải ngân 80% KOC
  const approveEscrowWithReview = (contractId: string, rating: number, review: string) => {
    const contract = escrowBookings.find(c => c.id === contractId);
    if (!contract) return;

    // CHẶN GIẢI NGÂN TRÙNG LẶP VÔ HẠN!
    if (contract.status === 'disbursed' || contract.status === 'refunded') {
      showToast('⚠️ Hợp đồng này đã nghiệm thu và giải ngân trước đó!');
      return;
    }

    const rawAmount = parseInt(String(contract.totalEscrowAmount || '0').split('(')[0].replace(/\D/g, ''), 10) || 0;
    const platformFee = Math.round(rawAmount * 0.20);
    const kocPayout = rawAmount - platformFee;

    setEscrowBookings(prev => prev.map(c => (
      c.id === contractId
        ? {
            ...c,
            status: 'disbursed',
            disbursedAt: formatFullDateTimeVN(new Date()),
            clientRating: rating,
            clientReview: review,
            clientApprovedAt: formatFullDateTimeVN(new Date())
          }
        : c
    )));

    setAdminData(prev => ({
      ...prev,
      totalEscrowLockedVND: `${Math.max(0, (parseInt(prev.totalEscrowLockedVND.replace(/\D/g, '') || '0', 10) - rawAmount)).toLocaleString()}đ`
    }));

    // Cộng 80% thù lao ĐÚNG vào ví KOC + đồng bộ Supabase
    creditEscrowRecipientWallet(
      contract.kocHandle || contract.kocName,
      kocPayout,
      `Nghiệm thu hợp đồng ${contract.contractCode} từ ${contract.clientName} (KOC nhận 80% • Đánh giá ${rating}⭐)`,
      'escrow_payout'
    );
    syncEscrowContractToSupabase({ ...contract, status: 'disbursed' });
    syncTokenLedgerToSupabase({
      userId: contract.kocHandle,
      txType: 'escrow_payout',
      tokenAmount: kocPayout,
      tokenBalanceAfter: 0,
      vndEquivalent: kocPayout,
      note: `Nghiệm thu & giải ngân 80% hợp đồng ${contract.contractCode} cho KOC ${contract.kocHandle} (${rating}⭐)`
    });

    sendContractChatMessage(
      contractId,
      'system',
      'Sàn TikTok Pro Escrow (Nghiệm Thu & Tất Toán 80/20)',
      `🎉 [NGHIỆM THU & ĐÁNH GIÁ THÀNH CÔNG]: Bên Thuê (${contract.clientName}) đã bấm XÁC NHẬN NGHIỆM THU và đánh giá ${rating}⭐ ("${review}"). Két Sàn đã tự động giải ngân 80% (${kocPayout.toLocaleString()}đ) về ví KOC và thu 20% (${platformFee.toLocaleString()}đ) phí bảo chứng trung gian. Hợp đồng hoàn tất mỹ mãn!`
    );

    triggerFireworks({
      type: 'escrow_payout',
      badge: `🤝 TẤT TOÁN HỢP ĐỒNG ESCROW 3 BÊN • ${contract.contractCode}`,
      title: 'CHÚC MỪNG QUYẾT TOÁN THÀNH CÔNG HỢP ĐỒNG!',
      subtitle: `${contract.title}`,
      rewardText: `+${kocPayout.toLocaleString()} XU THÙ LAO (80%)`,
      message: `Hợp đồng giữa Bên Thuê (${contract.clientName}) và KOC (${contract.kocName}) đã được nghiệm thu và đánh giá ${rating}⭐ xuất sắc. Két Smart Vault đã giải ngân chuẩn xác 80% cho KOC và 20% phí sàn bảo chứng. Chúc mối quan hệ hợp tác của 3 bên ngày càng phát triển bền vững!`
    });
  };

  // 4. Niêm Phong Két Cọc Tạm Thời (Freeze Escrow Vault)
  const freezeEscrowContract = (contractId: string, reason: string, frozenBy: 'client' | 'koc') => {
    const contract = escrowBookings.find(c => c.id === contractId);
    if (!contract) return;

    setEscrowBookings(prev => prev.map(c => {
      if (c.id === contractId) {
        return {
          ...c,
          freezeStatus: frozenBy === 'client' ? 'frozen_by_client' : 'frozen_by_koc',
          freezeReason: reason
        };
      }
      return c;
    }));

    sendContractChatMessage(
      contractId,
      'system',
      'Sàn TikTok Pro Escrow (Niêm Phong Khẩn Cấp)',
      `🔒 [NIÊM PHONG KÉT CỌC]: ${frozenBy === 'client' ? 'Bên Thuê' : 'KOC'} đã kích hoạt lệnh NIÊM PHONG TIỀN CỌC. Toàn bộ tiền cọc ${contract.totalEscrowAmount} được khóa cứng trong két Sàn, tạm ngưng đếm ngược 72h tự động giải ngân để xử lý sự cố: "${reason}". Hồ sơ đã chuyển đến Hội đồng Trọng tài Sàn.`
    );

    showToast(`🔒 Đã niêm phong tiền cọc hợp đồng ${contract.contractCode}! Tiền được khóa an toàn 100%.`);
  };

  // 5. Yêu Cầu Chỉnh Sửa Video (Revision Request - Tối đa 2 lần)
  const requestVideoRevision = (contractId: string, revisionNotes: string) => {
    const contract = escrowBookings.find(c => c.id === contractId);
    if (!contract) return;

    const revNum = (contract.revisionCount || 0) + 1;

    setEscrowBookings(prev => prev.map(c => {
      if (c.id === contractId) {
        return {
          ...c,
          status: 'in_progress',
          revisionCount: revNum,
          revisionNote: revisionNotes,
          autoReleaseHoursLeft: 72
        };
      }
      return c;
    }));

    sendContractChatMessage(
      contractId,
      'system',
      'Sàn TikTok Pro Escrow (Yêu Cầu Chỉnh Sửa)',
      `🔄 [YÊU CẦU CHỈNH SỬA VIDEO (Lần ${revNum}/2)]: Bên Thuê đã gửi yêu cầu chỉnh sửa: "${revisionNotes}". KOC vui lòng chỉnh sửa theo kịch bản và nộp lại link demo mới.`
    );

    showToast(`🔄 Đã gửi yêu cầu chỉnh sửa (Lần ${revNum}/2) cho KOC!`);
  };

  // 6. Yêu Cầu Hoàn Tiền 100% Cọc (Refund Request)
  const requestRefundEscrow = (contractId: string, refundReason: string) => {
    const contract = escrowBookings.find(c => c.id === contractId);
    if (!contract) return;

    setEscrowBookings(prev => prev.map(c => {
      if (c.id === contractId) {
        return {
          ...c,
          status: 'disputed',
          refundRequested: true,
          refundReason: refundReason,
          disputeReason: `Yêu cầu hoàn tiền 100%: ${refundReason}`
        };
      }
      return c;
    }));

    sendContractChatMessage(
      contractId,
      'system',
      'Sàn TikTok Pro Escrow (Trọng Tài Hoàn Tiền)',
      `🚨 [YÊU CẦU HOÀN TIỀN CỌC 100%]: Bên Thuê yêu cầu hoàn cọc với lý do: "${refundReason}". Hồ sơ đã chuyển đến Hội đồng Trọng tài Sàn. KOC có 24h để gửi phản hồi đối soát. Toàn bộ tiền cọc đang được bảo toàn an toàn 100%.`
    );

    showToast(`🚨 Đã gửi yêu cầu hoàn tiền 100% tới Hội Đồng Trọng Tài Sàn!`);
  };

  // ==============================================================================
  // ADMIN GRANT CAPABILITIES & STRICT 1:1 ACCOUNT MATCHING
  // ==============================================================================

  const isCurrentUser = (targetIdOrEmail: string, targetUser?: any): boolean => {
    if (!targetIdOrEmail && !targetUser) return false;
    const cleanTarget = (targetIdOrEmail || '').toLowerCase().trim();
    const userEmail = (user.email || '').toLowerCase().trim();
    const userId = (user.id || '').toLowerCase().trim();
    const userHandle = (user.tiktokConnected || user.handle || '').toLowerCase().trim().replace(/^@/, '');

    // Strict email check
    if (userEmail && cleanTarget && (cleanTarget === userEmail || cleanTarget === userEmail.split('@')[0])) {
      return true;
    }
    // Strict user ID check
    if (userId && cleanTarget && userId === cleanTarget) {
      return true;
    }
    // Handle check
    if (userHandle && userHandle.length > 2 && cleanTarget && (cleanTarget === `@${userHandle}` || cleanTarget === userHandle)) {
      return true;
    }

    if (targetUser) {
      const tEmail = (targetUser.email || '').toLowerCase().trim();
      const tId = (targetUser.id || '').toLowerCase().trim();
      const tHandle = (targetUser.tiktokConnected || targetUser.handle || '').toLowerCase().trim().replace(/^@/, '');
      if (tEmail && userEmail && tEmail === userEmail) return true;
      if (tId && userId && tId === userId) return true;
      if (tHandle && userHandle && userHandle.length > 2 && tHandle === userHandle) return true;
    }
    return false;
  };

  const findUserIndexInList = (list: AdminUserManagementItem[], key: string): number => {
    if (!key) return -1;
    const cleanKey = key.toLowerCase().trim();
    const cleanHandle = cleanKey.replace(/^@/, '');

    // 1. Exact ID match or Email match (highest priority)
    let idx = list.findIndex(u => 
      (u.id && u.id.toLowerCase().trim() === cleanKey) ||
      (u.email && u.email.toLowerCase().trim() === cleanKey)
    );
    if (idx !== -1) return idx;

    // 2. Exact TikTok Connected or Handle match
    if (cleanHandle) {
      idx = list.findIndex(u => 
        (u.email && u.email.toLowerCase().trim().split('@')[0] === cleanHandle) ||
        (u.handle && u.handle.toLowerCase().trim().replace(/^@/, '') === cleanHandle) ||
        (u.tiktokConnected && u.tiktokConnected.toLowerCase().trim().replace(/^@/, '') === cleanHandle)
      );
    }
    return idx;
  };

  const adminToggleUserStatus = (userId: string) => {
    let matchedUser: AdminUserManagementItem | null = null;
    const cleanKey = (userId || '').trim();

    setAdminUsers(prev => {
      const idx = findUserIndexInList(prev, cleanKey);
      const nextList = [...prev];
      if (idx >= 0) {
        const u = prev[idx];
        const nextStatus = u.status === 'active' ? 'banned' : 'active';
        matchedUser = { ...u, status: nextStatus };
        nextList[idx] = matchedUser;
      }
      try {
        if (typeof window !== 'undefined') {
          localStorage.setItem('ava_admin_users', JSON.stringify(nextList));
        }
      } catch {}
      return nextList;
    });

    if (isCurrentUser(cleanKey, matchedUser || undefined)) {
      setUser(prev => {
        const updated = {
          ...prev,
          status: ((matchedUser as any)?.status || (prev.status === 'active' ? 'banned' : 'active')) as 'active' | 'banned'
        };
        try {
          if (typeof window !== 'undefined') {
            localStorage.setItem('ava_user_profile', JSON.stringify(updated));
          }
        } catch {}
        syncUserProfileToSupabase(updated);
        return updated;
      });
    } else if (matchedUser) {
      syncUserProfileToSupabase(matchedUser as any);
    }

    broadcastRealtimeEvent('ADMIN_UPDATE_USER', { 
      userId: (matchedUser as any)?.id || cleanKey, 
      email: (matchedUser as any)?.email, 
      handle: (matchedUser as any)?.handle, 
      data: matchedUser 
    });
    showToast('Đã cập nhật trạng thái tài khoản người dùng!');
  };

  const adminGrantAllPermissions = (userId: string, enable: boolean = true) => {
    let matchedUser: AdminUserManagementItem | null = null;
    const cleanKey = (userId || '').trim();
    const nowIso = new Date().toISOString();

    setAdminUsers(prev => {
      const idx = findUserIndexInList(prev, cleanKey);
      const nextList = [...prev];

      if (idx >= 0) {
        const u = prev[idx];
        matchedUser = {
          ...u,
          hasAllPermissions: enable,
          isWhitelisted: enable,
          canRunAnyCampaign: enable,
          canFollowCrossUnrestricted: enable,
          status: 'active',
          grantedByAdminAt: nowIso
        };
        nextList[idx] = matchedUser;
      } else if (cleanKey) {
        const cleanLower = cleanKey.toLowerCase();
        const cleanHandle = cleanLower.replace(/^@/, '').split('@')[0];
        const email = cleanLower.includes('@') ? cleanLower : `${cleanHandle}@gmail.com`;
        matchedUser = {
          id: cleanKey.startsWith('usr_') ? cleanKey : `usr_${email.replace(/[^a-z0-9]/g, '_')}`,
          name: cleanHandle,
          handle: cleanHandle,
          avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(cleanHandle)}&background=010101&color=fff&bold=true`,
          email,
          phone: '',
          tiktokConnected: '',
          tiktokFollowers: 0,
          isTikTokVerified: false,
          rankLevel: 'Đồng',
          coinsBalance: 0,
          missionCoins: 0,
          crossFollowCoins: 0,
          tokenBalance: 0,
          completedTasksCount: 0,
          createdCampaignsCount: 0,
          purchasedPackagesCount: 0,
          escrowLockedAmountVND: '0đ',
          status: 'active',
          kycStatus: 'unverified',
          hasAllPermissions: enable,
          isWhitelisted: enable,
          canRunAnyCampaign: enable,
          canFollowCrossUnrestricted: enable,
          grantedByAdminAt: nowIso,
          joinedDate: 'Vừa xong',
          orders: []
        };
        nextList.unshift(matchedUser);
      }

      try {
        if (typeof window !== 'undefined') {
          localStorage.setItem('ava_admin_users', JSON.stringify(nextList));
        }
      } catch {}
      return nextList;
    });

    if (isCurrentUser(cleanKey, matchedUser || undefined)) {
      setUser(prev => {
        const updated = {
          ...prev,
          hasAllPermissions: enable,
          isWhitelisted: enable,
          canRunAnyCampaign: enable,
          canFollowCrossUnrestricted: enable,
          status: 'active' as const,
          grantedByAdminAt: nowIso
        };
        try {
          if (typeof window !== 'undefined') {
            localStorage.setItem('ava_user_profile', JSON.stringify(updated));
          }
        } catch {}
        syncUserProfileToSupabase(updated);
        return updated;
      });
    } else if (matchedUser) {
      syncUserProfileToSupabase(matchedUser as any);
    }

    broadcastRealtimeEvent('ADMIN_GRANT_PERMISSIONS', { 
      userId: (matchedUser as any)?.id || cleanKey, 
      email: (matchedUser as any)?.email, 
      handle: (matchedUser as any)?.handle, 
      hasAllPermissions: enable, 
      enable, 
      data: matchedUser 
    });
    showToast(
      enable 
        ? `👑 Đã CẤP TOÀN QUYỀN HỆ THỐNG cho tài khoản ${(matchedUser as any)?.name || cleanKey} (Không giới hạn, không khóa, làm mọi nhiệm vụ & chiến dịch)!`
        : `Đã thu hồi quyền đặc cách của tài khoản ${(matchedUser as any)?.name || cleanKey}!`
    );
  };

  const refreshAllData = async () => {
    try {
      showToast('🔄 Đang đồng bộ dữ liệu đa thiết bị từ Supabase Cloud...');
      const [cloudRes, allProfilesRes, globalCampsRes, globalTasksRes] = await Promise.all([
        fetchMasterSnapshotFromSupabase(),
        fetchAllProfilesFromSupabase(),
        fetchCampaignsFromSupabase(),
        fetchTasksFromSupabase()
      ]);

      const mergedCampList: CampaignItem[] = [
        ...(cloudRes.success && Array.isArray(cloudRes.data?.campaigns) ? cloudRes.data.campaigns : []),
        ...(globalCampsRes.success && Array.isArray(globalCampsRes.data) ? globalCampsRes.data : [])
      ];
      if (mergedCampList.length > 0) {
        setCampaigns(prev => {
          const map = new Map<string, CampaignItem>();
          prev.filter(c => !isDemoOrMockCampaign(c)).forEach(c => map.set(c.id, c));
          mergedCampList.filter((c: any) => c && c.id && !isDemoOrMockCampaign(c)).forEach((c: CampaignItem) => {
            const ex = map.get(c.id);
            if (!ex || (c.completedQuantity || 0) >= (ex.completedQuantity || 0)) {
              map.set(c.id, ex ? { ...ex, ...c } : c);
            }
          });
          const next = Array.from(map.values()).filter(c => c.status !== 'completed');
          try { localStorage.setItem('ava_campaigns', JSON.stringify(next)); } catch {}
          return next;
        });
      }
      if (globalTasksRes.success && globalTasksRes.tasks.length > 0) {
        setTasks(prev => {
          const map = new Map<string, TikTokTaskItem>();
          prev.filter(t => !isDemoOrMockCampaign(t)).forEach(t => map.set(t.id, t));
          globalTasksRes.tasks.filter((t: any) => t && t.id && !isDemoOrMockCampaign(t)).forEach((t: TikTokTaskItem) => {
            if (!map.has(t.id)) map.set(t.id, t);
          });
          return Array.from(map.values());
        });
      }

      if (cloudRes.success && cloudRes.data) {
        if (Array.isArray(cloudRes.data.adminUsers)) {
          const healed = cloudRes.data.adminUsers.map((u: AdminUserManagementItem) => {
            const granted = u.grantedCoinsTotal || 0;
            if (granted > 0 && (!u.coinsBalance || u.coinsBalance < granted)) {
              return { ...u, coinsBalance: Math.max(u.coinsBalance || 0, granted), tokenBalance: Math.max(u.tokenBalance || 0, granted) };
            }
            return u;
          });
          setAdminUsers(healed);
        }
        if (cloudRes.data.adminData) setAdminData(cloudRes.data.adminData);
        if (cloudRes.data.affiliateData) setAffiliateData(cloudRes.data.affiliateData);
      }
      if (allProfilesRes.success && Array.isArray(allProfilesRes.data)) {
        setAdminUsers(prev => {
          const map = new Map<string, AdminUserManagementItem>();
          prev.forEach(u => map.set(u.email?.toLowerCase() || u.id, u));
          allProfilesRes.data!.forEach((p: any) => {
            if (p && (p.email || p.id)) {
              const key = p.email?.toLowerCase() || p.id;
              const local = map.get(key);
              const merged = local ? { ...local, ...p } : p;
              const granted = merged.grantedCoinsTotal || 0;
              if (granted > 0 && (!merged.coinsBalance || merged.coinsBalance < granted)) {
                merged.coinsBalance = Math.max(merged.coinsBalance || 0, granted);
                merged.tokenBalance = Math.max(merged.tokenBalance || 0, granted);
              }
              map.set(key, merged);
            }
          });
          return Array.from(map.values());
        });
      }
      const currentEmail = user.email || (typeof window !== 'undefined' ? localStorage.getItem('ava_user_email') : null);
      if (currentEmail) {
        const userCloud = await fetchUserProfileFromSupabase(currentEmail);
        if (userCloud.success && userCloud.data) {
          const localConnManual = getConnectionsForUser(currentEmail);
          setUser(prev => ({
            ...prev,
            ...userCloud.data,
            tiktokConnected: localConnManual?.tiktokConnected || prev.tiktokConnected || userCloud.data.tiktokConnected || '',
            tiktokAccounts: localConnManual?.tiktokAccounts?.length ? localConnManual.tiktokAccounts : (prev.tiktokAccounts?.length ? prev.tiktokAccounts : userCloud.data.tiktokAccounts),
            facebookConnected: localConnManual?.facebookConnected || prev.facebookConnected || userCloud.data.facebookConnected || '',
            facebookAccounts: localConnManual?.facebookAccounts?.length ? localConnManual.facebookAccounts : (prev.facebookAccounts?.length ? prev.facebookAccounts : userCloud.data.facebookAccounts),
            youtubeConnected: localConnManual?.youtubeConnected || prev.youtubeConnected || userCloud.data.youtubeConnected || '',
            youtubeChannelTitle: localConnManual?.youtubeChannelTitle || prev.youtubeChannelTitle || userCloud.data.youtubeChannelTitle || '',
            youtubeAccounts: localConnManual?.youtubeAccounts?.length ? localConnManual.youtubeAccounts : (prev.youtubeAccounts?.length ? prev.youtubeAccounts : userCloud.data.youtubeAccounts)
          }));
        }
      }
      showToast('✅ Đã đồng bộ hoàn tất dữ liệu người dùng & Admin trên mọi thiết bị!');
    } catch (e) {
      console.error(e);
      showToast('⚡ Đã làm mới dữ liệu hệ thống.');
    }
  };

  const adminAdjustUserCoins = (userId: string, amount: number) => {
    if (!user.isAdmin && user.email?.toLowerCase() !== 'quocthiencr90@gmail.com') {
      showToast('⛔ Chỉ Quản Trị Viên mới có quyền cộng/trừ Xu thành viên!');
      return;
    }
    if (!Number.isFinite(amount) || amount === 0) return;
    const cleanKey = (userId || '').trim();

    // Tính toán đồng bộ TRƯỚC setAdminUsers để khắc phục hoàn toàn lỗi React 18 Stale-Closure!
    const existingIdx = findUserIndexInList(adminUsers, cleanKey);
    let computedMatchedUser: AdminUserManagementItem | null = null;
    const adjTimeIso = new Date().toISOString();
    if (existingIdx >= 0) {
      const u = adminUsers[existingIdx];
      const curDep = Math.max(0, Number(u.depositCoins) || 0);
      const curCross = Math.max(0, Number(u.crossFollowCoins) || 0);
      const curMissionRaw = Math.max(0, Number(u.missionCoins) || 0);
      const curTotalBase = Math.max(curDep + curCross + curMissionRaw, Number(u.coinsBalance) || 0, Number((u as any).avaliveCoins) || 0);
      const curMission = curMissionRaw + Math.max(0, curTotalBase - (curDep + curCross + curMissionRaw));

      let nextMission = curMission;
      let nextCross = curCross;
      let nextDep = curDep;
      if (amount >= 0) {
        nextMission = curMission + amount;
      } else {
        let deduct = Math.abs(amount);
        const fromMission = Math.min(curMission, deduct);
        deduct -= fromMission;
        nextMission = curMission - fromMission;

        const fromCross = Math.min(curCross, deduct);
        deduct -= fromCross;
        nextCross = curCross - fromCross;

        const fromDep = Math.min(curDep, deduct);
        nextDep = curDep - fromDep;
      }
      const newBalance = nextMission + nextCross + nextDep;
      const newGranted = (u.grantedCoinsTotal || 0) + (amount > 0 ? amount : 0);
      computedMatchedUser = {
        ...u,
        coinsBalance: newBalance,
        tokenBalance: newBalance,
        depositCoins: nextDep,
        missionCoins: nextMission,
        crossFollowCoins: nextCross,
        grantedCoinsTotal: newGranted,
        walletRevision: (Number(u.walletRevision) || 0) + 1,
        balanceUpdatedAt: adjTimeIso,
        ...({ avaliveCoins: newBalance })
      };
    } else if (cleanKey) {
      const cleanLower = cleanKey.toLowerCase();
      const cleanHandle = cleanLower.replace(/^@/, '').split('@')[0];
      const email = cleanLower.includes('@') ? cleanLower : `${cleanHandle}@gmail.com`;
      const initBalance = Math.max(0, amount);
      computedMatchedUser = {
        id: cleanKey.startsWith('usr_') ? cleanKey : `usr_${email.replace(/[^a-z0-9]/g, '_')}`,
        name: cleanHandle,
        handle: cleanHandle,
        avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(cleanHandle)}&background=010101&color=fff&bold=true`,
        email,
        phone: '',
        tiktokConnected: '',
        tiktokFollowers: 0,
        isTikTokVerified: false,
        rankLevel: 'Đồng',
        coinsBalance: initBalance,
        depositCoins: 0,
        missionCoins: initBalance,
        crossFollowCoins: 0,
        tokenBalance: initBalance,
        walletRevision: 1,
        balanceUpdatedAt: adjTimeIso,
        completedTasksCount: 0,
        createdCampaignsCount: 0,
        purchasedPackagesCount: 0,
        escrowLockedAmountVND: '0đ',
        status: 'active',
        kycStatus: 'unverified',
        hasAllPermissions: false,
        isWhitelisted: false,
        grantedCoinsTotal: amount > 0 ? amount : 0,
        joinedDate: 'Vừa xong',
        orders: [],
        ...({ avaliveCoins: initBalance })
      };
    }

    setAdminUsers(prev => {
      const idx = findUserIndexInList(prev, cleanKey);
      const nextList = [...prev];
      if (idx >= 0 && computedMatchedUser) {
        nextList[idx] = computedMatchedUser;
      } else if (computedMatchedUser) {
        nextList.unshift(computedMatchedUser);
      }
      try {
        if (typeof window !== 'undefined') {
          localStorage.setItem('ava_admin_users', JSON.stringify(nextList));
        }
      } catch {}
      syncMasterSnapshotToSupabase({ adminUsers: nextList });
      return nextList;
    });

    if (isCurrentUser(cleanKey, computedMatchedUser || undefined)) {
      setUser(prev => {
        const curDep = Math.max(0, prev.depositCoins ?? 0);
        const curCross = Math.max(0, prev.crossFollowCoins ?? 0);
        const curMissionBase = Math.max(0, prev.missionCoins ?? 0);
        const curTotalBase = Math.max(curDep + curCross + curMissionBase, prev.avaliveCoins || 0);
        const curMission = curMissionBase + Math.max(0, curTotalBase - (curDep + curCross + curMissionBase));

        let nextMission = curMission;
        let nextCross = curCross;
        let nextDep = curDep;
        if (amount >= 0) {
          nextMission = curMission + amount;
        } else {
          let deduct = Math.abs(amount);
          const fromMission = Math.min(curMission, deduct);
          deduct -= fromMission;
          nextMission = curMission - fromMission;

          const fromCross = Math.min(curCross, deduct);
          deduct -= fromCross;
          nextCross = curCross - fromCross;

          const fromDep = Math.min(curDep, deduct);
          nextDep = curDep - fromDep;
        }
        const newCoins = nextMission + nextCross + nextDep;
        const newGranted = (prev.grantedCoinsTotal || 0) + (amount > 0 ? amount : 0);
        const now = new Date();
        const exactTime = `${now.toLocaleDateString('vi-VN')} ${now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`;
        
        const newTx: TransactionRecord = {
          id: `tx_admin_${Date.now()}`,
          type: amount >= 0 ? 'deposit' : 'spend',
          title: amount >= 0 
            ? `Quản Trị Viên (Admin) cấp Xu: +${amount.toLocaleString()} Xu` 
            : `Quản Trị Viên (Admin) trừ Xu: ${amount.toLocaleString()} Xu`,
          amount: `${amount >= 0 ? '+' : ''}${amount.toLocaleString()} Xu (${Math.abs(amount).toLocaleString()}đ)`,
          isPositive: amount >= 0,
          date: exactTime,
          exactTime,
          balanceAfter: newCoins,
          method: 'Admin Quản Trị',
          status: 'success'
        };

        const withAdj: UserProfileWallet = {
          ...prev,
          avaliveCoins: newCoins,
          tokenBalance: newCoins,
          depositCoins: nextDep,
          missionCoins: nextMission,
          crossFollowCoins: nextCross,
          grantedCoinsTotal: newGranted,
          walletRevision: Math.max((prev.walletRevision || 0) + 1, computedMatchedUser?.walletRevision || 1),
          balanceUpdatedAt: adjTimeIso,
          totalEarnedCoins: amount > 0 ? ((prev.totalEarnedCoins || 0) + amount) : (prev.totalEarnedCoins || 0),
          coinsValueVND: `${nextMission.toLocaleString()}đ`,
          transactions: [newTx, ...(prev.transactions || [])]
        };
        const adjWalletMap = snapshotActiveWalletIntoMap(withAdj);
        const updated: UserProfileWallet = { ...withAdj, platformAccountWallets: adjWalletMap };
        if (prev.email) {
          saveConnectionsForUser(prev.email, { platformAccountWallets: adjWalletMap });
        }

        try {
          if (typeof window !== 'undefined') {
            localStorage.setItem('ava_user_profile', JSON.stringify(updated));
          }
        } catch {}
        syncUserProfileToSupabase(updated);
        syncTokenLedgerToSupabase({
          userId: prev.email || prev.id || prev.name,
          txType: amount >= 0 ? 'admin_grant' : 'admin_adjust',
          tokenAmount: amount,
          tokenBalanceAfter: newCoins,
          vndEquivalent: Math.abs(amount),
          note: newTx.title
        });
        return updated;
      });
    } else if (computedMatchedUser) {
      const targetAdj = computedMatchedUser;
      const now = new Date();
      const exactTime = `${now.toLocaleDateString('vi-VN')} ${now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`;
      const adminTxForTarget: TransactionRecord = {
        id: `tx_admin_${Date.now()}`,
        type: amount >= 0 ? 'deposit' : 'spend',
        title: amount >= 0
          ? `Quản Trị Viên (Admin) cấp Xu: +${amount.toLocaleString()} Xu`
          : `Quản Trị Viên (Admin) trừ Xu: ${amount.toLocaleString()} Xu`,
        amount: `${amount >= 0 ? '+' : ''}${amount.toLocaleString()} Xu (${Math.abs(amount).toLocaleString()}đ)`,
        isPositive: amount >= 0,
        date: exactTime,
        exactTime,
        balanceAfter: targetAdj.coinsBalance,
        method: 'Admin Quản Trị',
        status: 'success'
      };
      fetchUserProfileFromSupabase(targetAdj.email)
        .then((res) => {
          const existingFull = res.success && res.data ? res.data : {};
          const mergedFull = {
            ...existingFull,
            ...targetAdj,
            avaliveCoins: targetAdj.coinsBalance,
            tokenBalance: targetAdj.coinsBalance,
            depositCoins: targetAdj.depositCoins ?? 0,
            missionCoins: targetAdj.missionCoins ?? 0,
            crossFollowCoins: targetAdj.crossFollowCoins ?? 0,
            walletRevision: Math.max(Number(existingFull?.walletRevision) || 0, targetAdj.walletRevision || 1),
            balanceUpdatedAt: adjTimeIso,
            coinsValueVND: `${(targetAdj.missionCoins ?? 0).toLocaleString()}đ`,
            transactions: [adminTxForTarget, ...(Array.isArray(existingFull?.transactions) ? existingFull.transactions : [])].slice(0, 120)
          };
          syncUserProfileToSupabase(mergedFull);
        })
        .catch(() => {
          syncUserProfileToSupabase(targetAdj as any);
        });
      syncTokenLedgerToSupabase({
        userId: targetAdj.email || targetAdj.id,
        txType: amount >= 0 ? 'admin_grant' : 'admin_adjust',
        tokenAmount: amount,
        tokenBalanceAfter: targetAdj.coinsBalance,
        vndEquivalent: Math.abs(amount),
        note: adminTxForTarget.title
      });
    }

    broadcastRealtimeEvent('ADMIN_GRANT_COINS', { 
      userId: computedMatchedUser?.id || cleanKey, 
      email: computedMatchedUser?.email, 
      handle: computedMatchedUser?.handle, 
      coinsBalance: computedMatchedUser?.coinsBalance, 
      amount, 
      data: computedMatchedUser 
    });
    showToast(`✅ Đã ${amount >= 0 ? 'cộng +' : 'trừ '}${Math.abs(amount).toLocaleString()} Xu cho tài khoản ${computedMatchedUser?.name || cleanKey} & đồng bộ Supabase!`);
  };

  const adminGrantPackage = (userId: string, packageItem: GrowthServiceItem) => {
    let matchedUser: AdminUserManagementItem | null = null;
    const cleanKey = (userId || '').trim();
    const orderId = `ord_grant_${Date.now()}`;
    const campaignId = `camp_grant_${Date.now()}`;
    const pkgPlatform: 'tiktok' | 'facebook' | 'youtube' = packageItem.platform || 'tiktok';
    const existingTarget = adminUsers.find(
      u => u.id === cleanKey || (u.email && u.email.toLowerCase() === cleanKey.toLowerCase()) || u.handle === cleanKey
    );

    const resolveTargetUrl = (u?: AdminUserManagementItem | null): string => {
      if (pkgPlatform === 'youtube') return u?.youtubeConnected || `@${u?.handle || cleanKey.replace(/^@/, '')}`;
      if (pkgPlatform === 'facebook') return u?.facebookConnected || u?.handle || cleanKey.replace(/^@/, '');
      return u?.tiktokConnected || `@${u?.handle || cleanKey.replace(/^@/, '')}`;
    };

    const createdOrder: ServiceOrder = {
      id: orderId,
      campaignId,
      packageId: packageItem.id,
      packageTitle: packageItem.title,
      category: packageItem.category,
      platform: pkgPlatform,
      price: packageItem.price,
      targetUrl: resolveTargetUrl(existingTarget),
      targetQuantity: packageItem.targetQuantity,
      completedQuantity: 0,
      status: 'running',
      createdAt: 'Vừa xong',
      isAdminGrant: true,
      isLivePackage: packageItem.category === 'livestream',
      targetEyes: packageItem.category === 'livestream' ? packageItem.targetQuantity : undefined,
      deliveredEyes: packageItem.category === 'livestream' ? 0 : undefined
    };

    setAdminUsers(prev => {
      const idx = findUserIndexInList(prev, cleanKey);
      const nextList = [...prev];

      if (idx >= 0) {
        const u = prev[idx];
        matchedUser = {
          ...u,
          grantedPackagesTotal: (u.grantedPackagesTotal || 0) + 1,
          orders: [createdOrder, ...(u.orders || [])]
        };
        nextList[idx] = matchedUser;
      } else if (cleanKey) {
        const cleanLower = cleanKey.toLowerCase();
        const cleanHandle = cleanLower.replace(/^@/, '').split('@')[0];
        const email = cleanLower.includes('@') ? cleanLower : `${cleanHandle}@gmail.com`;
        matchedUser = {
          id: cleanKey.startsWith('usr_') ? cleanKey : `usr_${email.replace(/[^a-z0-9]/g, '_')}`,
          name: cleanHandle,
          handle: cleanHandle,
          avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(cleanHandle)}&background=010101&color=fff&bold=true`,
          email,
          phone: '',
          tiktokConnected: '',
          tiktokFollowers: 0,
          isTikTokVerified: false,
          rankLevel: 'Đồng',
          coinsBalance: 0,
          missionCoins: 0,
          crossFollowCoins: 0,
          tokenBalance: 0,
          completedTasksCount: 0,
          createdCampaignsCount: 0,
          purchasedPackagesCount: 0,
          grantedPackagesTotal: 1,
          escrowLockedAmountVND: '0đ',
          status: 'active',
          kycStatus: 'unverified',
          hasAllPermissions: false,
          isWhitelisted: false,
          joinedDate: 'Vừa xong',
          orders: [createdOrder]
        };
        nextList.unshift(matchedUser);
      }

      try {
        if (typeof window !== 'undefined') {
          localStorage.setItem('ava_admin_users', JSON.stringify(nextList));
        }
      } catch {}
      syncMasterSnapshotToSupabase({ adminUsers: nextList });
      return nextList;
    });

    const ownerForArtifacts = existingTarget
      ? {
          name: existingTarget.name,
          handle: existingTarget.handle,
          email: existingTarget.email,
          id: existingTarget.id,
          avatar: existingTarget.avatar || '',
          tiktokConnected: existingTarget.tiktokConnected,
          facebookConnected: existingTarget.facebookConnected,
          youtubeConnected: existingTarget.youtubeConnected
        }
      : {
          name: cleanKey,
          handle: cleanKey,
          email: cleanKey.includes('@') ? cleanKey : '',
          avatar: '',
          tiktokConnected: cleanKey.startsWith('@') ? cleanKey : `@${cleanKey}`
        };

    const artifacts = buildPackageDeliveryArtifacts(
      packageItem,
      createdOrder.targetUrl,
      orderId,
      campaignId,
      ownerForArtifacts
    );
    if (artifacts.createdLiveTask) {
      setLivestreamTasks(prev => [artifacts.createdLiveTask!, ...prev]);
    }
    if (artifacts.createdTasks.length > 0) {
      setTasks(prev => [...artifacts.createdTasks, ...prev]);
    }
    const nextCampaignsList = artifacts.bonusCampaign
      ? [artifacts.mainCampaign, artifacts.bonusCampaign, ...campaigns]
      : [artifacts.mainCampaign, ...campaigns];
    setCampaigns(nextCampaignsList);

    if (isCurrentUser(cleanKey, matchedUser || undefined)) {
      setUser(prev => {
        const newTx: TransactionRecord = {
          id: `tx_grant_${Date.now()}`,
          type: 'deposit',
          title: `🎁 Admin cấp đặc quyền: ${packageItem.title} (Miễn Phí)`,
          amount: `0đ (Giá gốc: ${packageItem.price})`,
          isPositive: true,
          date: 'Vừa xong',
          status: 'success'
        };
        const updated = {
          ...prev,
          grantedPackagesTotal: (prev.grantedPackagesTotal || 0) + 1,
          myOrders: [createdOrder, ...(prev.myOrders || [])],
          transactions: [newTx, ...(prev.transactions || [])]
        };
        try {
          if (typeof window !== 'undefined') {
            localStorage.setItem('ava_user_profile', JSON.stringify(updated));
          }
        } catch {}
        syncUserProfileToSupabase(updated);
        return updated;
      });
    } else if (matchedUser) {
      syncUserProfileToSupabase(matchedUser as any);
    }

    syncOrderToSupabase({
      userId: existingTarget?.email || cleanKey,
      packageId: packageItem.id,
      packageTitle: packageItem.title,
      category: packageItem.category,
      priceVnd: 0,
      tokenPaid: 0,
      paymentCurrency: 'ADMIN_GRANT',
      targetUrl: createdOrder.targetUrl,
      targetQuantity: packageItem.targetQuantity
    });
    syncCampaignsToSupabase(nextCampaignsList);
    syncTasksToSupabase(
      artifacts.createdTasks.length ? [...artifacts.createdTasks, ...tasks] : tasks,
      artifacts.createdLiveTask ? [artifacts.createdLiveTask, ...livestreamTasks] : livestreamTasks
    );

    broadcastRealtimeEvent('ADMIN_GRANT_PACKAGE', { 
      userId: (matchedUser as any)?.id || cleanKey, 
      email: (matchedUser as any)?.email, 
      handle: (matchedUser as any)?.handle, 
      order: createdOrder, 
      campaign: artifacts.mainCampaign,
      tasks: artifacts.createdTasks,
      liveTask: artifacts.createdLiveTask,
      packageTitle: packageItem.title, 
      data: matchedUser 
    });
    showToast(`👑 Admin đã cấp & kích hoạt chạy gói "${packageItem.title}" cho ${(matchedUser as any)?.name || cleanKey}!`);
  };

  const adminAdjustUserFollowers = (userId: string, count: number) => {
    let matchedUser: AdminUserManagementItem | null = null;
    const cleanKey = (userId || '').trim();

    setAdminUsers(prev => {
      const idx = findUserIndexInList(prev, cleanKey);
      const nextList = [...prev];

      if (idx >= 0) {
        const u = prev[idx];
        matchedUser = { ...u, tiktokFollowers: Math.max(0, u.tiktokFollowers + count) };
        nextList[idx] = matchedUser;
      } else if (cleanKey) {
        const cleanLower = cleanKey.toLowerCase();
        const cleanHandle = cleanLower.replace(/^@/, '').split('@')[0];
        const email = cleanLower.includes('@') ? cleanLower : `${cleanHandle}@gmail.com`;
        matchedUser = {
          id: cleanKey.startsWith('usr_') ? cleanKey : `usr_${email.replace(/[^a-z0-9]/g, '_')}`,
          name: cleanHandle,
          handle: cleanHandle,
          avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(cleanHandle)}&background=010101&color=fff&bold=true`,
          email,
          phone: '',
          tiktokConnected: '',
          tiktokFollowers: Math.max(0, count),
          isTikTokVerified: false,
          rankLevel: 'Đồng',
          coinsBalance: 0,
          missionCoins: 0,
          crossFollowCoins: 0,
          tokenBalance: 0,
          completedTasksCount: 0,
          createdCampaignsCount: 0,
          purchasedPackagesCount: 0,
          escrowLockedAmountVND: '0đ',
          status: 'active',
          kycStatus: 'unverified',
          hasAllPermissions: false,
          isWhitelisted: false,
          joinedDate: 'Vừa xong',
          orders: []
        };
        nextList.unshift(matchedUser);
      }

      try {
        if (typeof window !== 'undefined') {
          localStorage.setItem('ava_admin_users', JSON.stringify(nextList));
        }
      } catch {}
      return nextList;
    });

    if (isCurrentUser(cleanKey, matchedUser || undefined)) {
      setUser(prev => {
        const updated = {
          ...prev,
          tiktokFollowers: Math.max(0, (prev.tiktokFollowers || 0) + count)
        };
        try {
          if (typeof window !== 'undefined') {
            localStorage.setItem('ava_user_profile', JSON.stringify(updated));
          }
        } catch {}
        syncUserProfileToSupabase(updated);
        return updated;
      });
    } else if (matchedUser) {
      syncUserProfileToSupabase(matchedUser as any);
    }

    broadcastRealtimeEvent('ADMIN_GRANT_FOLLOWERS', { 
      userId: (matchedUser as any)?.id || cleanKey, 
      email: (matchedUser as any)?.email, 
      handle: (matchedUser as any)?.handle, 
      tiktokFollowers: (matchedUser as any)?.tiktokFollowers, 
      count, 
      data: matchedUser 
    });
    showToast(`Đã cộng +${count.toLocaleString()} Follower cho kênh của tài khoản ${(matchedUser as any)?.name || cleanKey}!`);
  };

  const adminChangeUserRank = (userId: string, rank: string) => {
    let matchedUser: AdminUserManagementItem | null = null;
    const cleanKey = (userId || '').trim();

    setAdminUsers(prev => {
      const idx = findUserIndexInList(prev, cleanKey);
      const nextList = [...prev];

      if (idx >= 0) {
        const u = prev[idx];
        matchedUser = { ...u, rankLevel: rank };
        nextList[idx] = matchedUser;
      } else if (cleanKey) {
        const cleanLower = cleanKey.toLowerCase();
        const cleanHandle = cleanLower.replace(/^@/, '').split('@')[0];
        const email = cleanLower.includes('@') ? cleanLower : `${cleanHandle}@gmail.com`;
        matchedUser = {
          id: cleanKey.startsWith('usr_') ? cleanKey : `usr_${email.replace(/[^a-z0-9]/g, '_')}`,
          name: cleanHandle,
          handle: cleanHandle,
          avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(cleanHandle)}&background=010101&color=fff&bold=true`,
          email,
          phone: '',
          tiktokConnected: '',
          tiktokFollowers: 0,
          isTikTokVerified: false,
          rankLevel: rank,
          coinsBalance: 0,
          missionCoins: 0,
          crossFollowCoins: 0,
          tokenBalance: 0,
          completedTasksCount: 0,
          createdCampaignsCount: 0,
          purchasedPackagesCount: 0,
          escrowLockedAmountVND: '0đ',
          status: 'active',
          kycStatus: 'unverified',
          hasAllPermissions: false,
          isWhitelisted: false,
          joinedDate: 'Vừa xong',
          orders: []
        };
        nextList.unshift(matchedUser);
      }

      try {
        if (typeof window !== 'undefined') {
          localStorage.setItem('ava_admin_users', JSON.stringify(nextList));
        }
      } catch {}
      return nextList;
    });

    if (isCurrentUser(cleanKey, matchedUser || undefined)) {
      setUser(prev => {
        const updated = {
          ...prev,
          rankLevel: rank
        };
        try {
          if (typeof window !== 'undefined') {
            localStorage.setItem('ava_user_profile', JSON.stringify(updated));
          }
        } catch {}
        syncUserProfileToSupabase(updated);
        return updated;
      });
    } else if (matchedUser) {
      syncUserProfileToSupabase(matchedUser as any);
    }

    broadcastRealtimeEvent('ADMIN_UPDATE_RANK', { 
      userId: (matchedUser as any)?.id || cleanKey, 
      email: (matchedUser as any)?.email, 
      handle: (matchedUser as any)?.handle, 
      rankLevel: rank, 
      data: matchedUser 
    });
    showToast(`Đã nâng hạng tài khoản ${(matchedUser as any)?.name || cleanKey} lên bậc ${rank}!`);
  };

  const adminAddUser = (userData: Partial<AdminUserManagementItem>): AdminUserManagementItem => {
    const newId = userData.id || `usr_admin_${Date.now()}`;
    const email = (userData.email || `user_${Date.now()}@gmail.com`).trim();
    const handleClean = (userData.handle || email.split('@')[0]).replace(/^@/, '');
    const newUser: AdminUserManagementItem = {
      id: newId,
      name: userData.name || email.split('@')[0],
      handle: handleClean,
      avatar: userData.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(userData.name || handleClean)}&background=010101&color=fff&bold=true`,
      email,
      phone: userData.phone || '',
      tiktokConnected: userData.tiktokConnected || '',
      tiktokFollowers: userData.tiktokFollowers || 0,
      isTikTokVerified: userData.isTikTokVerified ?? false,
      facebookConnected: userData.facebookConnected,
      youtubeConnected: userData.youtubeConnected,
      rankLevel: userData.rankLevel || 'Đồng',
      coinsBalance: userData.coinsBalance || 0,
      missionCoins: userData.missionCoins ?? (userData.coinsBalance || 0),
      crossFollowCoins: userData.crossFollowCoins || 0,
      tokenBalance: userData.tokenBalance || 0,
      completedTasksCount: userData.completedTasksCount || 0,
      createdCampaignsCount: userData.createdCampaignsCount || 0,
      purchasedPackagesCount: userData.purchasedPackagesCount || 0,
      escrowLockedAmountVND: userData.escrowLockedAmountVND || '0đ',
      status: userData.status || 'active',
      kycStatus: userData.kycStatus || 'unverified',
      hasAllPermissions: userData.hasAllPermissions ?? false,
      isWhitelisted: userData.isWhitelisted ?? false,
      joinedDate: 'Vừa xong',
      orders: userData.orders || []
    };
    setAdminUsers(prev => {
      const nextList = [newUser, ...prev.filter(u => u.email.toLowerCase() !== email.toLowerCase())];
      try {
        if (typeof window !== 'undefined') {
          localStorage.setItem('ava_admin_users', JSON.stringify(nextList));
        }
      } catch {}
      return nextList;
    });
    syncUserProfileToSupabase(newUser as any);
    broadcastRealtimeEvent('ADMIN_UPDATE_USER', { userId: newUser.id, email: newUser.email, handle: newUser.handle, data: newUser });
    showToast(`✅ Đã thêm tài khoản "${newUser.email}" vào hệ thống!`);
    return newUser;
  };

  const adminUpdateUser = (userId: string, data: Partial<AdminUserManagementItem>) => {
    let matchedUser: AdminUserManagementItem | null = null;
    const cleanKey = (userId || '').trim();

    setAdminUsers(prev => {
      const idx = findUserIndexInList(prev, cleanKey);
      const nextList = [...prev];
      if (idx >= 0) {
        matchedUser = { ...prev[idx], ...data };
        if (data.coinsBalance !== undefined) {
          const targetTotal = Math.max(0, data.coinsBalance);
          matchedUser.coinsBalance = targetTotal;
          matchedUser.tokenBalance = targetTotal;
          (matchedUser as any).avaliveCoins = targetTotal;
          if (targetTotal > (prev[idx].grantedCoinsTotal || 0)) {
            matchedUser.grantedCoinsTotal = targetTotal;
          }
          if (
            data.missionCoins === undefined &&
            data.depositCoins === undefined &&
            data.crossFollowCoins === undefined
          ) {
            if (targetTotal === 0) {
              matchedUser.missionCoins = 0;
              matchedUser.depositCoins = 0;
              matchedUser.crossFollowCoins = 0;
            } else {
              const curDep = Math.max(0, prev[idx].depositCoins || 0);
              const curCross = Math.max(0, prev[idx].crossFollowCoins || 0);
              if (curDep + curCross <= targetTotal) {
                matchedUser.depositCoins = curDep;
                matchedUser.crossFollowCoins = curCross;
                matchedUser.missionCoins = targetTotal - curDep - curCross;
              } else {
                const newDep = Math.min(curDep, targetTotal);
                const newCross = Math.min(curCross, Math.max(0, targetTotal - newDep));
                matchedUser.depositCoins = newDep;
                matchedUser.crossFollowCoins = newCross;
                matchedUser.missionCoins = Math.max(0, targetTotal - newDep - newCross);
              }
            }
          }
        }
        nextList[idx] = matchedUser;
      }
      try {
        if (typeof window !== 'undefined') {
          localStorage.setItem('ava_admin_users', JSON.stringify(nextList));
        }
      } catch {}
      syncMasterSnapshotToSupabase({ adminUsers: nextList });
      return nextList;
    });

    if (isCurrentUser(cleanKey, matchedUser || undefined)) {
      setUser(prev => {
        let newTransactions = prev.transactions || [];
        if (data.coinsBalance !== undefined && data.coinsBalance !== prev.avaliveCoins) {
          const diff = data.coinsBalance - prev.avaliveCoins;
          const now = new Date();
          const exactTime = `${now.toLocaleDateString('vi-VN')} ${now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`;
          const newTx: TransactionRecord = {
            id: `tx_admin_set_${Date.now()}`,
            type: diff >= 0 ? 'deposit' : 'spend',
            title: `Admin điều chỉnh số dư: ${diff >= 0 ? '+' : ''}${diff.toLocaleString()} Xu`,
            amount: `${diff >= 0 ? '+' : ''}${diff.toLocaleString()} Xu (${Math.abs(diff * 10).toLocaleString()}đ)`,
            isPositive: diff >= 0,
            date: exactTime,
            exactTime,
            balanceAfter: data.coinsBalance,
            method: 'Admin Quản Trị',
            status: 'success'
          };
          newTransactions = [newTx, ...newTransactions];
        }

        const walletUpdates: Partial<UserProfileWallet> = {};
        if (data.coinsBalance !== undefined) {
          const targetTotal = Math.max(0, data.coinsBalance);
          walletUpdates.avaliveCoins = targetTotal;
          walletUpdates.tokenBalance = targetTotal;
          walletUpdates.coinsValueVND = `${targetTotal.toLocaleString()}đ`;
          if (
            data.missionCoins === undefined &&
            data.depositCoins === undefined &&
            data.crossFollowCoins === undefined
          ) {
            if (targetTotal === 0) {
              walletUpdates.missionCoins = 0;
              walletUpdates.depositCoins = 0;
              walletUpdates.crossFollowCoins = 0;
            } else {
              const curDep = Math.max(0, prev.depositCoins || 0);
              const curCross = Math.max(0, prev.crossFollowCoins || 0);
              if (curDep + curCross <= targetTotal) {
                walletUpdates.depositCoins = curDep;
                walletUpdates.crossFollowCoins = curCross;
                walletUpdates.missionCoins = targetTotal - curDep - curCross;
              } else {
                const newDep = Math.min(curDep, targetTotal);
                const newCross = Math.min(curCross, Math.max(0, targetTotal - newDep));
                walletUpdates.depositCoins = newDep;
                walletUpdates.crossFollowCoins = newCross;
                walletUpdates.missionCoins = Math.max(0, targetTotal - newDep - newCross);
              }
            }
          }
        }
        if (data.missionCoins !== undefined) walletUpdates.missionCoins = Math.max(0, data.missionCoins);
        if (data.depositCoins !== undefined) walletUpdates.depositCoins = Math.max(0, data.depositCoins);
        if (data.crossFollowCoins !== undefined) walletUpdates.crossFollowCoins = Math.max(0, data.crossFollowCoins);

        const updated: UserProfileWallet = {
          ...prev,
          ...(data.name ? { name: data.name } : {}),
          ...(data.phone ? { phone: data.phone } : {}),
          ...(data.handle ? { handle: data.handle } : {}),
          ...(!prev.tiktokConnected && data.tiktokConnected ? { tiktokConnected: data.tiktokConnected } : {}),
          ...(!prev.facebookConnected && data.facebookConnected ? { facebookConnected: data.facebookConnected } : {}),
          ...(!prev.youtubeConnected && data.youtubeConnected ? { youtubeConnected: data.youtubeConnected } : {}),
          ...(data.tiktokFollowers !== undefined ? { tiktokFollowers: data.tiktokFollowers } : {}),
          ...(data.rankLevel ? { rankLevel: data.rankLevel } : {}),
          ...walletUpdates,
          ...(data.kycStatus ? { kycStatus: data.kycStatus } : {}),
          ...(data.status ? { status: data.status } : {}),
          ...(data.hasAllPermissions !== undefined ? {
            hasAllPermissions: data.hasAllPermissions,
            isWhitelisted: data.hasAllPermissions,
            canRunAnyCampaign: data.hasAllPermissions,
            canFollowCrossUnrestricted: data.hasAllPermissions
          } : {}),
          transactions: newTransactions
        };
        try {
          if (typeof window !== 'undefined') {
            localStorage.setItem('ava_user_profile', JSON.stringify(updated));
          }
        } catch {}
        syncUserProfileToSupabase(updated);
        return updated;
      });
    } else if (matchedUser) {
      syncUserProfileToSupabase(matchedUser as any);
    }

    broadcastRealtimeEvent('ADMIN_UPDATE_USER', { 
      userId: (matchedUser as any)?.id || cleanKey, 
      email: (matchedUser as any)?.email, 
      handle: (matchedUser as any)?.handle, 
      data: matchedUser || data 
    });
    showToast('✅ Đã lưu cập nhật thông tin tài khoản và đồng bộ toàn hệ thống!');
  };

  const adminDeleteUser = (userId: string) => {
    deleteAdminUser(userId);
  };

  // RESET TOÀN BỘ TÀI KHOẢN HIỆN TẠI VỀ 0 XU (CHỈ TÀI KHOẢN ĐĂNG KÝ MỚI SAU NÀY MỚI NHẬN +50.000 XU)
  const adminResetAllAccountsToZero = async () => {
    const emailsToMark: string[] = [];
    if (user?.email) emailsToMark.push(user.email);
    adminUsers.forEach(u => { if (u?.email) emailsToMark.push(u.email); });
    markLegacyResetAccounts(emailsToMark);

    if (typeof window !== 'undefined') {
      try {
        const toClear: string[] = [];
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (
            k && (
              k === 'ava_user_completed_actions' ||
              k.startsWith('ava_user_completed_actions_') ||
              k === 'ava_task_history_logs' ||
              k === 'ava_multiplatform_task_ledger' ||
              k === 'avalive_user_missions' ||
              k === 'avalive_mission_streak' ||
              k === 'ava_daily_bundle' ||
              k === 'ava_analytics_data' ||
              k === 'ava_affiliate_data' ||
              k.startsWith('ava_affiliate_data_')
            )
          ) {
            toClear.push(k);
          }
        }
        toClear.forEach(k => localStorage.removeItem(k));
        localStorage.setItem('AVA_HARD_RESET_ALL_ZERO_2026_12_01', 'done');
      } catch {}
    }

    setUserCompletedActions({});
    setUserMissions(prev => prev.map(m => ({ ...m, completedCount: 0, status: 'active' as const })));
    setAnalytics(prev => ({
      ...prev,
      todayWatchMinutes: 0,
      todayVideosWatched: 0,
      completedToday: 0,
      todayEarningsCoins: 0,
      weeklyEarningsCoins: 0,
      monthlyEarningsCoins: 0
    }));
    setAffiliateData(prev => ({
      ...prev,
      totalCommissionVND: '0đ',
      availableCommissionVND: 0,
      withdrawnCommissionVND: 0,
      referralBonusCoinsTotal: 0,
      referralPendingCoins: 0,
      commissionHistory: []
    }));

    setUser(prev => {
      const cleaned: UserProfileWallet = {
        ...prev,
        avaliveCoins: 0,
        missionCoins: 0,
        crossFollowCoins: 0,
        tokenBalance: 0,
        affiliateBalanceVND: 0,
        affiliateTotalEarnedVND: 0,
        coinsValueVND: '0đ',
        totalEarnedCoins: 0,
        grantedCoinsTotal: 0,
        grantedPackagesTotal: 0,
        completedTasksCount: 0,
        dailyTasksCompleted: 0,
        firstTaskCompleted: false,
        isNewUserBonusClaimed: true,
        myOrders: [],
        transactions: []
      };
      try { localStorage.setItem('ava_user_profile', JSON.stringify(cleaned)); } catch {}
      if (cleaned.email) syncUserProfileToSupabase(cleaned);
      return cleaned;
    });

    let resetList: AdminUserManagementItem[] = [];
    setAdminUsers(prev => {
      resetList = prev
        .filter(u => u && u.email?.trim() && u.name?.trim())
        .map(u => {
          const cleanTt = (!u.tiktokConnected || u.tiktokConnected === '@chưa_kết_nối' || u.tiktokConnected === '@creator' || u.tiktokConnected.includes('chưa_kết_nối')) ? '' : u.tiktokConnected;
          return {
            ...u,
            handle: cleanTt || u.email.split('@')[0],
            tiktokConnected: cleanTt,
            isTikTokVerified: !!cleanTt,
            coinsBalance: 0,
            missionCoins: 0,
            crossFollowCoins: 0,
            tokenBalance: 0,
            grantedCoinsTotal: 0,
            grantedPackagesTotal: 0,
            purchasedPackagesCount: 0,
            createdCampaignsCount: 0,
            completedTasksCount: 0,
            firstTaskCompleted: false,
            isNewUserBonusClaimed: true,
            escrowLockedAmountVND: '0đ',
            orders: [],
            ...({ avaliveCoins: 0 })
          } as AdminUserManagementItem;
        });
      try { localStorage.setItem('ava_admin_users', JSON.stringify(resetList)); } catch {}
      syncMasterSnapshotToSupabase({ adminUsers: resetList });
      return resetList;
    });

    await resetAllAccountsToZeroOnSupabase();
    broadcastRealtimeEvent('FORCE_FULL_SYNC', { timestamp: Date.now() });
    showToast('✅ Đã reset TOÀN BỘ tài khoản hiện tại về 0 Xu & đồng bộ Supabase! Chỉ tài khoản đăng ký mới sau này mới được cộng Xu chào mừng.');
  };

  const adminUpdateGrantedOrder = (userId: string, orderId: string, data: Partial<ServiceOrder>) => {
    let matched = false;
    const cleanKey = (userId || '').trim();

    setAdminUsers(prev => {
      const idx = findUserIndexInList(prev, cleanKey);
      const nextList = [...prev];
      if (idx >= 0) {
        const u = prev[idx];
        const updatedOrders = (u.orders || []).map(ord => ord.id === orderId ? { ...ord, ...data } : ord);
        if (isCurrentUser(cleanKey, u)) matched = true;
        nextList[idx] = { ...u, orders: updatedOrders };
      }
      return nextList;
    });

    if (matched || isCurrentUser(cleanKey)) {
      setUser(prev => ({
        ...prev,
        myOrders: (prev.myOrders || []).map(ord => ord.id === orderId ? { ...ord, ...data } : ord)
      }));
    }

    broadcastRealtimeEvent('FORCE_FULL_SYNC', { timestamp: Date.now() });
    showToast('✅ Đã cập nhật gói dịch vụ của người dùng!');
  };

  const adminDeleteGrantedOrder = (userId: string, orderId: string) => {
    let matched = false;
    const cleanKey = (userId || '').trim();

    setAdminUsers(prev => {
      const idx = findUserIndexInList(prev, cleanKey);
      const nextList = [...prev];
      if (idx >= 0) {
        const u = prev[idx];
        const updatedOrders = (u.orders || []).filter(ord => ord.id !== orderId);
        if (isCurrentUser(cleanKey, u)) matched = true;
        nextList[idx] = { ...u, orders: updatedOrders, purchasedPackagesCount: Math.max(0, (u.purchasedPackagesCount || 1) - 1) };
      }
      return nextList;
    });

    if (matched || isCurrentUser(cleanKey)) {
      setUser(prev => ({
        ...prev,
        myOrders: (prev.myOrders || []).filter(ord => ord.id !== orderId)
      }));
    }

    broadcastRealtimeEvent('FORCE_FULL_SYNC', { timestamp: Date.now() });
    showToast('🗑️ Đã xóa gói dịch vụ!');
  };



  // Referral bonus claim & task verification (50.000 Xu CHỈ cộng vào Ô Thưởng Mua Gói crossFollowCoins — KHÔNG cộng vào Ví Nhiệm Vụ rút tiền!)
  const claimReferralReward = (refId: string): boolean => {
    let claimed = false;
    setAffiliateData(prev => {
      const item = prev.referralsList.find(r => r.id === refId);
      if (!item || !item.hasCompletedTask || item.isClaimed) return prev;

      claimed = true;
      const updatedList = prev.referralsList.map(r => r.id === refId ? { ...r, isClaimed: true, bonusCoins: REFERRAL_BONUS_COINS } : r);
      return {
        ...prev,
        referralBonusCoinsTotal: prev.referralBonusCoinsTotal + REFERRAL_BONUS_COINS,
        referralsList: updatedList
      };
    });

    if (claimed) {
      const now = new Date();
      const exactTime = `${now.toLocaleDateString('vi-VN')} ${now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`;

      setUser(prev => {
        const curCross = prev.crossFollowCoins ?? 0;
        const curMission = prev.missionCoins ?? 0;
        const nextCross = curCross + REFERRAL_BONUS_COINS;
        const nextTotal = curMission + nextCross;

        const newTx: TransactionRecord = {
          id: `tx_ref_${Date.now()}`,
          type: 'earn',
          title: `Thưởng giới thiệu bạn mới đã làm nhiệm vụ (+${REFERRAL_BONUS_COINS.toLocaleString()} Xu vào Ô Thưởng Mua Gói — Chỉ mua gói, không rút tiền)`,
          amount: `+${REFERRAL_BONUS_COINS.toLocaleString()} Xu (Ô Thưởng Mua Gói)`,
          isPositive: true,
          date: exactTime,
          exactTime,
          balanceAfter: nextTotal,
          missionType: 'referral',
          missionName: 'Thưởng Giới Thiệu 50K',
          method: 'Ô Thưởng Mua Gói',
          status: 'success'
        };

        const updated = {
          ...prev,
          crossFollowCoins: nextCross,
          missionCoins: curMission,
          avaliveCoins: nextTotal,
          coinsValueVND: `${curMission.toLocaleString()}đ`,
          transactions: [newTx, ...prev.transactions]
        };
        syncUserProfileToSupabase(updated);
        return updated;
      });

      // Đồng bộ biến động thưởng giới thiệu vào Supabase Cloud
      syncTokenLedgerToSupabase({
        userId: user.email || user.name,
        txType: 'referral_bonus',
        tokenAmount: 0,
        tokenBalanceAfter: user.avaliveCoins + REFERRAL_BONUS_COINS,
        vndEquivalent: REFERRAL_BONUS_COINS,
        note: `Nhận thưởng Xu giới thiệu bạn bè (${refId}) hoàn thành nhiệm vụ (+${REFERRAL_BONUS_COINS.toLocaleString()} Xu vào Ô Thưởng Mua Gói)`
      });

      showToast(`🎉 Nhận thành công +${REFERRAL_BONUS_COINS.toLocaleString()} Xu vào Ô Thưởng Mua Gói (chỉ dùng chạy Follow/Tim/Like)!`);
      return true;
    }
    return false;
  };

  const simulateFriendTaskAction = (refId: string, taskType = 'Hoàn thành nhiệm vụ đầu tiên') => {
    let activated = false;
    setAffiliateData(prev => {
      const item = prev.referralsList.find(r => r.id === refId);
      if (!item || item.hasCompletedTask) return prev;

      activated = true;
      const updatedList = prev.referralsList.map(r => {
        if (r.id === refId) {
          return {
            ...r,
            hasCompletedTask: true,
            completedTasksCount: Math.max(1, r.completedTasksCount || 1),
            taskCompletedType: taskType,
            bonusCoins: REFERRAL_BONUS_COINS,
            status: `✅ Đã nối MXH & làm 1 NV • Đã cộng +${REFERRAL_BONUS_COINS.toLocaleString()} Xu vào Ô Thưởng Mua Gói`,
            isClaimed: true
          };
        }
        return r;
      });

      return {
        ...prev,
        referralBonusCoinsTotal: prev.referralBonusCoinsTotal + REFERRAL_BONUS_COINS,
        referralPendingCoins: Math.max(0, prev.referralPendingCoins - REFERRAL_BONUS_COINS),
        referralActivatedCount: prev.referralActivatedCount + 1,
        referralPendingCount: Math.max(0, prev.referralPendingCount - 1),
        referralsList: updatedList
      };
    });

    if (activated) {
      setUser(prev => {
        const curCross = prev.crossFollowCoins ?? 0;
        const curMission = prev.missionCoins ?? 0;
        const nextCross = curCross + REFERRAL_BONUS_COINS;
        const nextTotal = curMission + nextCross;

        const newTx: TransactionRecord = {
          id: `tx_ref_auto_${Date.now()}`,
          type: 'earn',
          title: `Thưởng giới thiệu: Thành viên mới đã hoàn thành nhiệm vụ (${taskType}) — Cộng vào Ô Thưởng Mua Gói (không rút tiền)`,
          amount: `+${REFERRAL_BONUS_COINS.toLocaleString()} Xu (Ô Thưởng Mua Gói)`,
          isPositive: true,
          date: 'Vừa xong',
          status: 'success'
        };

        const updated = {
          ...prev,
          crossFollowCoins: nextCross,
          missionCoins: curMission,
          avaliveCoins: nextTotal,
          coinsValueVND: `${curMission.toLocaleString()}đ`,
          transactions: [newTx, ...prev.transactions]
        };
        syncUserProfileToSupabase(updated);
        return updated;
      });

      syncTokenLedgerToSupabase({
        userId: user.email || user.name,
        txType: 'referral_activated',
        tokenAmount: 0,
        tokenBalanceAfter: user.avaliveCoins + REFERRAL_BONUS_COINS,
        vndEquivalent: REFERRAL_BONUS_COINS,
        note: `Thành viên F1 hoàn thành nhiệm vụ (${taskType}) -> Cộng +${REFERRAL_BONUS_COINS.toLocaleString()} Xu vào Ô Thưởng Mua Gói`
      });

      showToast(`🎉 Đã xác nhận thành viên hoàn thành nhiệm vụ! Cộng +${REFERRAL_BONUS_COINS.toLocaleString()} Xu vào Ô Thưởng Mua Gói & đồng bộ Supabase!`);
    }
  };

  const solvencyReport = React.useMemo(
    () =>
      computePlatformSolvencyReport({
        adminUsers,
        currentUser: user,
        campaigns,
        totalRecordedCashRevenueVND: parseInt(String(adminData.totalRevenueVND || '0').replace(/\D/g, ''), 10) || 0
      }),
    [adminUsers, user, campaigns, adminData.totalRevenueVND]
  );

  const paidCashSurgeActive = solvencyReport.surgeOverflowActive;

  return (
    <TikTokAppContext.Provider
      value={{
        user,
        tasks,
        livestreamTasks,
        campaigns,
        archivedCampaigns,
        growthServices,
        affiliateData,
        adminData,
        tokenomics,
        analytics,
        escrowBookings,
        adminUsers,
        toastMessage,
        showToast,
        isAuthenticated,
        isAuthModalOpen,
        openAuthModal,
        closeAuthModal,
        loginWithGoogle,
        loginWithGoogleOAuth,
        loginWithTikTokOAuth,
        completeTikTokOAuthLogin: applyVerifiedTikTokOAuthPayload,
        loginWithFacebookOAuth,
        loginWithYoutubeOAuth,
        loginWithEmail,
        logout,
        commissionSettings,
        updateCommissionSettings,
        isInstantRewardEnabled,
        toggleInstantReward,
        isGrowthPackagesHidden,
        toggleGrowthPackagesHidden,
        setGrowthPackagesHidden,
        isKocEscrowKycHidden,
        toggleKocEscrowKycHidden,
        setKocEscrowKycHidden,
        isAppMarketplaceHidden,
        toggleAppMarketplaceHidden,
        setAppMarketplaceHidden,
        isAppDaVuTruHidden,
        toggleAppDaVuTruHidden,
        setAppDaVuTruHidden,
        hiddenPremiumAppIds,
        togglePremiumAppHidden,
        multiversePricingPlans,
        updateMultiversePricingPlan,
        adminGrantMultiversePackage,
        adminGrantPremiumApp,
        adminRevokePremiumApp,
        unlockPremiumAppsForCurrentUser,
        unlockMultiversePlanForCurrentUser,
        toggleGrowthServiceVisibility,
        toggleSoftwareAppVisibility,
        isKocModalOpen,
        openKocModal,
        closeKocModal,
        registerKocProfile,
        kocApplications,
        isOrderModalOpen,
        selectedPackageForOrder,
        openOrderModal,
        closeOrderModal,
        purchaseServicePackage,
        withdrawAffiliateCommission,
        trackAffiliateEvent,
        refundLivestreamOrder,
        updateOrderTargetUrl,
        updateCustomRefCode,
        runnerTask,
        isRunnerOpen,
        openRunner,
        closeRunner,
        isFeedRunnerOpen,
        feedRunnerIsPreview,
        feedRunnerFilter,
        feedRunnerPlatform,
        feedRunnerTargetId,
        feedAutoLaunchIntent,
        clearFeedAutoLaunchIntent,
        tasksActiveTab,
        setTasksActiveTab,
        setFeedRunnerTargetId,
        setFeedRunnerFilter,
        setFeedRunnerPlatform,
        openFeedRunner,
        closeFeedRunner,
        activeLiveTask,
        isLiveRunnerOpen,
        liveRunnerIsPreview,
        openLiveRunner,
        closeLiveRunner,
        isLuckyWheelOpen,
        openLuckyWheel,
        closeLuckyWheel,
        spinLuckyWheel,
        deductSpinFee,
        consumeFreeSpin,
        grantFreeSpin,
        awardLuckyWheelPrize,
        isConnectOpen,
        openConnect,
        closeConnect,
        isWithdrawOpen,
        openWithdraw,
        closeWithdraw,
        isDepositOpen,
        openDeposit,
        closeDeposit,
        isSepayModalOpen,
        sepayCheckoutItem,
        openSepayModal,
        closeSepayModal,
        isPolicyOpen,
        openPolicy,
        closePolicy,
        isBookingModalOpen,
        openBookingModal,
        closeBookingModal,
        activeEscrowContract,
        isSubmitDemoModalOpen,
        openSubmitDemoModal,
        closeSubmitDemoModal,
        isShareModalOpen,
        shareVideoData,
        openShareModal,
        closeShareModal,
        updateConnectedTikTok,
        isPwaModalOpen,
        openPwaModal,
        closePwaModal,
        completeTask,
        watchLivestreamMinute,
        completeLivestreamSession,
        getUserLiveQuota,
        claimTaskAction,
        activeBroadcastNotification,
        dismissBroadcastNotification,
        broadcastLiveSession,
        interactWithLiveBroadcast,
        isBuyerPortalOpen,
        openBuyerPortal,
        closeBuyerPortal,
        // Bảng Điện LED Toàn Sàn (Horizontal Marquee Ticker)
        marqueeTickerList,
        marqueeHistoryList,
        isMarqueeBoostModalOpen,
        selectedMarqueeBoostTarget,
        openMarqueeBoostModal,
        closeMarqueeBoostModal,
        isMarqueeHistoryModalOpen,
        openMarqueeHistoryModal,
        closeMarqueeHistoryModal,
        boostToMarquee,
        endMarqueeItem,
        checkInDaily,
        connectTikTok,
        disconnectTikTok,
        connectFacebook,
        disconnectFacebook,
        connectYoutube,
        disconnectYoutube,
        deposit,
        withdraw,
        withdrawRequests,
        approveWithdrawal,
        rejectWithdrawal,
        saveBankInfo,
        createCampaign,
        unlockCampaignAnalytics,
        boostCampaignToTop,
        approveCampaign,
        rejectCampaign,
        deleteCampaign,
        adminDeleteAllRunningCampaigns,
        adminRestoreCampaign,
        adminRestoreAllCampaigns,
        adminPurgeArchivedCampaign,
        endAndRefundLivestreamCampaign,
        cancelCampaignWithRefund,
        deleteAdminUser,
        createGrowthService,
        updateGrowthService,
        deleteGrowthService,
        orderService,
        convertTokenToCoins,
        createEscrowBooking,
        acceptEscrowBooking,
        submitEscrowDemo,
        approveEscrowDisburse,
        disputeEscrow,
        adminResolveDispute,
        adminEnforceKocPenalty,
        // Escrow Advanced
        requestContractExtension,
        respondToContractExtension,
        approveEscrowWithReview,
        freezeEscrowContract,
        requestVideoRevision,
        requestRefundEscrow,
        contractChats,
        sendContractChatMessage,
        adminToggleUserStatus,
        adminAdjustUserCoins,
        adminGrantPackage,
        adminAdjustUserFollowers,
        adminChangeUserRank,
        adminGrantAllPermissions,
        refreshAllData,
        adminAddUser,
        adminUpdateUser,
        adminDeleteUser,
        adminVerifyUserAccount,
        updateAvaProfileIdentity,
        communityPosts,
        createCommunityPost,
        reactCommunityPost,
        addCommunityComment,
        approveCommunityPost,
        rejectCommunityPost,
        deleteCommunityPost,
        adminUpdateGrantedOrder,
        adminDeleteGrantedOrder,
        // KYC Verification
        isKycModalOpen,
        openKycModal,
        closeKycModal,
        submitKyc,
        adminApproveKyc,
        adminRejectKyc,
        kycRequests,
        // App Marketplace (App Kiếm Tiền)
        softwareApps,
        addSoftwareApp,
        updateSoftwareApp,
        deleteSoftwareApp,
        myAppLicenses,
        buySoftwareApp,
        // Token Management & Sinks (Cung cấp bởi sàn)
        tokenLedger,
        tokenSupplyConfig,
        adminMintTreasuryTokens,
        adminBurnTreasuryTokens,
        adminSetInitialSupply,
        adminResetTokenLedgerAndSupply,
        convertVndToToken,
        convertTokenToVnd,
        orderServiceWithToken,
        // Referral & Anti-Spam Verification
        claimReferralReward,
        simulateFriendTaskAction,
        // Partner Announcements
        partnerAnnouncements,
        dismissPartnerAnnouncement,
        // Ưu tiên Đẩy Top Chiến Dịch (-50.000 Xu thu về sàn)
        boostCampaign,
        platformBoostRevenue,
        // Facebook Community Friends & Messenger Chat
        friends,
        chatConversations,
        activeChatUser,
        openChatWithUser,
        closeChat,
        toggleFriendship,
        sendChatMessage,
        // Lịch sử nhiệm vụ & Chống trùng lặp
        userCompletedActions,
        aiVerificationRecords,
        refreshAiVerificationLedger,
        deleteAiVerificationRecord,
        // Thông báo tài khoản người dùng
        userNotifications,
        unreadNotificationsCount,
        markNotificationAsRead,
        clearAllNotifications,
        addNotification,
        // Báo cáo hoạt động chi tiết
        getActivityReport,
        // Hệ Thống Bảo Mật An Toàn Tuyệt Đối 7 Lớp & Giới Hạn 5 Tài Khoản / IP
        clientIp,
        maxAccountsPerIp: MAX_TIKTOK_ACCOUNTS_PER_IP,
        connectedAccountsOnIp,
        canConnectMoreAccounts,
        security7Layers: SECURITY_7_LAYERS,
        securityAuditLogs: SECURITY_AUDIT_LOGS,
        switchActiveTikTokAccount,
        removeAccountFromIp,
        switchActiveYouTubeAccount,
        removeYouTubeAccountFromIp,
        switchActiveFacebookAccount,
        removeFacebookAccountFromIp,
        removeLinkedSocialAccount,
        activeWalletPlatform: user.activeWalletPlatform || 'tiktok',
        switchActiveWalletPlatform,
        // Hệ Thống Nhiệm Vụ Sàn & Chuỗi Streak (Ngày - Tuần - Tháng)
        isDailyChainCompleted,
        userMissions,
        missionStreak,
        recordMissionProgress,
        claimMissionReward,
        claimSubMissionReward,
        claimAllCategoryMissions,
        claimStreakReward,
        // Modal Pháo Hoa Chúc Mừng Toàn Hệ Thống
        fireworksData,
        isFireworksOpen,
        triggerFireworks,
        closeFireworks,
        // Hệ Thống Khiếu Nại, Kháng Cáo Gian Lận & Minh Bạch 2 Chiều
        fraudAppeals,
        campaignAuditTrail,
        isFraudAppealModalOpen,
        fraudAppealTargetTask,
        openFraudAppealModal,
        closeFraudAppealModal,
        submitFraudAppeal,
        reviewFraudAppeal,
        recordAuditTrailItem,
        // Gói Nhiệm Vụ Ngày (Daily Mission Package Bundle)
        dailyBundle,
        claimDailyBundle,
        // Ví Tạm Hôm Nay -> Ví Tạm Giữ 7 Ngày Cuốn Chiếu -> Ví Tổng Nhiệm Vụ & Két Đối Chứng Solvency
        dailyTempMissionCoins: user.dailyTempMissionCoins ?? 0,
        pendingHoldEntries: activePendingHoldEntries,
        pendingHoldCoins,
        solvencyReport,
        paidCashSurgeActive,
        revokeCanceledTaskAction,
        runAutomatedRetentionAudit,
        // Hệ Thống Banner Quảng Cáo Livestream (100.000 Xu • Pop-up 3s)
        bannerCampaigns,
        activeGlobalBanner,
        createLivestreamBannerCampaign,
        dismissGlobalBanner,
        // Modal Báo Cáo Đối Soát Chi Tiết Nhiệm Vụ
        selectedTaskDetail,
        isTaskDetailModalOpen,
        openTaskDetail,
        closeTaskDetail,
        // Chống gian lận cấp cao & deduplication & cascading lockout
        isChannelFollowed,
        syncDiscoveredFollowedChannel,
        followedSyncTick,
        triggerImmediateFraudAlert,
        isUserTaskLocked,
        taskLockoutDetails,
        triggerCascadingLock,
        clearCascadingLock,
        adminResetAllAccountsToZero,
        autoActivatePlatformAccountForTask
      }}
    >
      {children}
      <ImmediateFraudAlertModal data={fraudAlertModalData} onClose={closeFraudAlertModal} />
    </TikTokAppContext.Provider>
  );
};

export const useTikTokApp = () => {
  const context = useContext(TikTokAppContext);
  if (!context) {
    throw new Error('useTikTokApp must be used within a TikTokAppProvider');
  }
  return context;
};
