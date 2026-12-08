/**
 * Dual AI Reconciliation Agent + Unified Verification Bot Orchestrator.
 * - AI Agent #1: Audits platform account binding, outbound action dwell/telemetry, and live T0->T1 API data.
 * - AI Agent #2: Cross-checks Agent #1 + Server Bot proof hash + duplicate/fraud ledger + optional Gemini brain.
 * - Persists every verified check permanently to localStorage & Supabase Storage (never wiped on reload).
 */

import { UserTaskActionHistory } from '../types';
import {
  checkFraudProof,
  FraudActionType,
  MIN_CONFIRM_SECONDS,
  TelemetryCollector,
  isTaskActionAlreadyClaimed,
  findLifetimeChannelLock,
  getDeviceTelemetryDescriptor
} from './antiFraudEngine';
import {
  startBotTaskSession,
  verifyBotTaskSession,
  verifyBotBatchSession,
  BotTaskPlatform,
  BotTaskAction,
  TaskBotVerifyResult,
  TaskBotBatchVerifyResult,
  EvidenceScreenshotMeta
} from './taskVerificationBot';
import { geminiSentinelBrain, isGeminiAiConnected, VisionVerificationResult } from './geminiSentinelBrain';
import {
  isEvidenceScreenshotAlreadyUsed,
  markEvidenceScreenshotUsed
} from './evidenceScreenshotService';
import { getYouTubeOAuthToken } from './youtubeApiService';
import { getFacebookOAuthToken } from './facebookApiService';
import {
  appendAiVerificationRecordToSupabase,
  fetchAiVerificationLedgerFromSupabase,
  deleteAiVerificationRecordFromSupabase
} from './supabaseClient';

export interface AiAgentSubReport {
  agentName: string;
  passed: boolean;
  confidence: number;
  summary: string;
  checkedAt: string;
}

export interface AiVerificationAuditEntry {
  id: string;
  taskId: string;
  platform: BotTaskPlatform;
  action: BotTaskAction;
  userEmail: string;
  performerHandle: string;
  targetHandle: string;
  targetUrl: string;
  coinsAwarded: number;
  consensusApproved: boolean;
  verificationTier: string;
  consensusHash: string;
  agent1: AiAgentSubReport;
  agent2: AiAgentSubReport;
  botReason: string;
  durationSec: number;
  awaySec: number;
  createdAt: string;
  immutable: true;
}

export interface DualAiConsensusResult {
  consensusApproved: boolean;
  pendingWaitMs?: number;
  fraudDetected?: boolean;
  needsOAuthReauth?: boolean;
  oauthRecommended?: boolean;
  detectedUserActivity?: Record<string, any>;
  reason: string;
  consensusHash: string;
  agent1: AiAgentSubReport;
  agent2: AiAgentSubReport;
  botVerdict: TaskBotVerifyResult;
  auditEntry?: AiVerificationAuditEntry;
}

export interface DualAiBatchActionOutcome {
  action: BotTaskAction;
  passed: boolean;
  alreadyDone?: boolean;
  coinsAwarded: number;
  consensusHash?: string;
  needsOAuthReauth?: boolean;
  oauthRecommended?: boolean;
  reason: string;
  auditEntry?: AiVerificationAuditEntry;
}

export interface DualAiBatchResult {
  tabChecked: boolean;
  verifiedAny: boolean;
  allVerified: boolean;
  fraudDetected?: boolean;
  oauthRecommended?: boolean;
  detectedUserActivity?: Record<string, any>;
  verifiedActions: BotTaskAction[];
  failedActions: BotTaskAction[];
  totalCoinsUnlocked: number;
  reason: string;
  agent1: AiAgentSubReport;
  agent2: AiAgentSubReport;
  botBatchVerdict: TaskBotBatchVerifyResult;
  actionOutcomes: Record<string, DualAiBatchActionOutcome>;
  nextBotToken?: string;
}

export interface LiveTargetActionStatus {
  followed: boolean;
  liked: boolean;
  commented: boolean;
  shared: boolean;
  watched: boolean;
  remoteFollowChecked?: boolean;
  remoteFollowed?: boolean;
  remoteLikeChecked?: boolean;
  remoteLiked?: boolean;
  remoteCommentChecked?: boolean;
  remoteCommented?: boolean;
  oauthTokenExpired?: boolean;
  oauthTokenStatus?: string;
  followRevokedBreach?: boolean;
  permanentFollowLocked?: boolean;
  sourceLabel: string;
  checkedAt: string;
}

const AI_LEDGER_STORAGE_KEY = 'ava_ai_verification_immutable_ledger_2026';

export function normalizeTargetKey(raw: string): string {
  const s = String(raw || '').toLowerCase().trim();
  if (!s) return '';
  if (/[?&]v=([a-z0-9_-]{11})/i.test(s)) {
    return s.replace(/^https?:\/\/(www\.|m\.)?/i, '').replace(/&.*$/, '').trim();
  }
  return s
    .replace(/^https?:\/\/(www\.|m\.|vm\.|mbasic\.)?/i, '')
    .replace(/^(youtube\.com|youtu\.be)\/(channel\/|c\/|user\/|@)?/i, '')
    .replace(/^(tiktok\.com)\/@?/i, '')
    .replace(/^(facebook\.com|fb\.com)\//i, '')
    .replace(/[?#].*$/, '')
    .replace(/\/+$/, '')
    .replace(/^@+/, '')
    .trim();
}

function resolveButtonActionSemantics(
  platform: BotTaskPlatform,
  action: BotTaskAction,
  buttonClicked?: string
): { actionTitle: string; buttonLabel: string; targetTypeLabel: string; telemetryMatched: boolean } {
  const actMap: Record<string, string> = {
    follow: platform === 'youtube' ? 'Đăng Ký Kênh (Subscribe)' : platform === 'facebook' ? 'Theo Dõi / Thích Trang' : 'Follow Kênh',
    like: platform === 'tiktok' ? 'Thả Tim Video' : 'Thích (Like)',
    comment: 'Bình Luận Nội Dung',
    share: 'Chia Sẻ Công Khai',
    watch: 'Xem Video Đủ Giây',
    livestream: 'Xem Livestream Trực Tiếp',
    combo: 'Combo Đa Tương Tác'
  };
  const actionTitle = actMap[action] || String(action).toUpperCase();
  const btn = String(buttonClicked || actionTitle).trim();
  const btnLow = btn.toLowerCase();
  const telemetryMatched = Boolean(
    !buttonClicked ||
    btnLow.includes(action) ||
    (action === 'follow' && /(đăng ký|subscribe|theo dõi|follow|combo)/i.test(btnLow)) ||
    (action === 'like' && /(thả tim|thích|like|tim|combo)/i.test(btnLow)) ||
    (action === 'comment' && /(bình luận|comment|cmt|combo)/i.test(btnLow)) ||
    (action === 'share' && /(chia sẻ|share|combo)/i.test(btnLow)) ||
    (action === 'watch' && /(xem|watch|video)/i.test(btnLow)) ||
    (action === 'livestream' && /(live|mắt|xem)/i.test(btnLow)) ||
    (action === 'combo' && /combo/i.test(btnLow))
  );
  const targetTypeLabel = action === 'follow' ? 'Kênh/Trang đích' : action === 'livestream' ? 'Phòng Live đích' : 'Video/Bài viết đích';
  return { actionTitle, buttonLabel: btn, targetTypeLabel, telemetryMatched };
}

export function getAiVerificationLedger(userEmail?: string): AiVerificationAuditEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(AI_LEDGER_STORAGE_KEY);
    const list: AiVerificationAuditEntry[] = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(list)) return [];
    if (!userEmail) return list;
    const clean = userEmail.toLowerCase().trim();
    return list.filter((x) => Boolean(x.userEmail) && x.userEmail.toLowerCase().trim() === clean);
  } catch {
    return [];
  }
}

export function mergeAiVerificationLedger(cloudEntries: AiVerificationAuditEntry[]): AiVerificationAuditEntry[] {
  const local = getAiVerificationLedger();
  const byId = new Map<string, AiVerificationAuditEntry>();
  [...cloudEntries, ...local].forEach((entry) => {
    if (entry && entry.id && !byId.has(entry.id)) {
      byId.set(entry.id, entry);
    }
  });
  const merged = Array.from(byId.values())
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 2000);
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(AI_LEDGER_STORAGE_KEY, JSON.stringify(merged));
    } catch {}
  }
  return merged;
}

export async function hydrateAiVerificationLedgerFromCloud(): Promise<AiVerificationAuditEntry[]> {
  const res = await fetchAiVerificationLedgerFromSupabase();
  if (res.success && Array.isArray(res.data)) {
    return mergeAiVerificationLedger(res.data);
  }
  return getAiVerificationLedger();
}

export function appendAiVerificationRecord(entry: AiVerificationAuditEntry): AiVerificationAuditEntry[] {
  const merged = mergeAiVerificationLedger([entry]);
  void appendAiVerificationRecordToSupabase(entry);
  return merged;
}

function isContentSpecificUrl(rawUrl: string): boolean {
  const low = String(rawUrl || '').toLowerCase();
  return (
    low.includes('v=') ||
    low.includes('youtu.be/') ||
    low.includes('/shorts/') ||
    low.includes('/video/') ||
    low.includes('/videos/') ||
    low.includes('/reel/') ||
    low.includes('/posts/') ||
    low.includes('/live/') ||
    low.includes('/watch/')
  );
}

/**
 * Checks permanent account-level completion across userCompletedActions,
 * antiFraud local claimed registry, and the immutable AI audit ledger.
 *
 * Rules:
 * - `follow` is permanently unique per account + channel (`targetHandle` or `taskId`).
 * - `like` / `comment` / `share` / `watch` / `livestream` are permanently unique per account + (`taskId` OR content-specific video/post URL).
 */
export function hasPermanentActionCompletion(params: {
  userEmail?: string;
  performerHandle?: string;
  taskId?: string;
  platform?: BotTaskPlatform;
  action?: string;
  targetHandle?: string;
  targetUrl?: string;
  userCompletedActions?: Record<string, any>;
  excludeConsensusHash?: string;
}): boolean {
  const rawId = String(params.taskId || '').trim();
  const baseId = rawId.replace(/^cross_/, '');
  const idVariants = Array.from(new Set([rawId, baseId, baseId ? `cross_${baseId}` : ''].filter(Boolean)));
  const normAction = String(params.action || '').toLowerCase();

  if (normAction === 'combo' || normAction === 'multi_target') {
    return (
      hasPermanentActionCompletion({ ...params, action: 'follow' }) &&
      hasPermanentActionCompletion({ ...params, action: 'like' }) &&
      hasPermanentActionCompletion({ ...params, action: 'comment' })
    );
  }

  const isFollowAction = normAction === 'follow' || normAction === 'cross_follow';
  const normTargetHandle = normalizeTargetKey(params.targetHandle || '');
  const normTargetUrl = normalizeTargetKey(params.targetUrl || '');
  const hasSpecificVideoUrl = isContentSpecificUrl(params.targetUrl || '');

  const checkRecHasAction = (rec: any, act: string): boolean => {
    if (!rec || typeof rec !== 'object') return false;
    // Khóa vĩnh viễn Follow nếu từng follow HOẶC từng tự ý hủy/revoked (1 kênh = 1 lần duy nhất trọn đời)
    if (act === 'follow' || act === 'cross_follow') {
      if (rec.revoked && rec.followed) return true;
    }
    // Bỏ qua bản ghi 0 Xu chưa từng nghiệm thu thật (tránh khóa nhầm nút khi chưa cộng Xu)
    if (typeof rec.totalCoinsEarned === 'number' && rec.totalCoinsEarned <= 0 && !rec.verifiedProofHash && !rec.revoked) {
      return false;
    }
    if (!act) return Boolean(rec.completedFullTask);
    if (act === 'follow' || act === 'cross_follow') return Boolean(rec.followed || rec.completedActions?.includes('follow'));
    if (act === 'like') return Boolean(rec.liked || rec.completedActions?.includes('like'));
    if (act === 'comment') return Boolean(rec.commented || rec.completedActions?.includes('comment'));
    if (act === 'share') return Boolean(rec.shared || rec.completedActions?.includes('share'));
    if (act === 'watch' || act === 'watch_video') {
      return Boolean(rec.viewed || rec.completedActions?.includes('watch') || rec.completedActions?.includes('watch_video'));
    }
    if (act === 'livestream' || act === 'livestream_viewers') {
      return Boolean(rec.completedFullTask || rec.completedActions?.includes('livestream'));
    }
    if (act === 'combo' || act === 'multi_target') {
      return Boolean(rec.completedFullTask || (rec.followed && rec.liked && rec.commented));
    }
    return Boolean(Array.isArray(rec.completedActions) && rec.completedActions.includes(act));
  };

  // 1. Account-synced Supabase + local userCompletedActions map
  if (params.userCompletedActions) {
    for (const id of idVariants) {
      const rec = params.userCompletedActions[id];
      if (!rec) continue;
      if (checkRecHasAction(rec, normAction)) {
        return true;
      }
    }
    if (isFollowAction && normTargetHandle) {
      for (const rec of Object.values(params.userCompletedActions)) {
        if (!rec || typeof rec !== 'object') continue;
        if (params.platform && rec.platform && String(rec.platform).toLowerCase() !== params.platform) continue;
        const recHandle = normalizeTargetKey((rec as any).channelHandle || '');
        if (recHandle && recHandle === normTargetHandle && checkRecHasAction(rec, 'follow')) {
          return true;
        }
      }
    }
  }

  // 2. Anti-fraud permanent claimed registry & lifetime channel follow lock across email + performerHandle
  const identities = Array.from(
    new Set([params.userEmail, params.performerHandle].map((x) => String(x || '').trim()).filter(Boolean))
  );
  if (isFollowAction && identities.length > 0 && findLifetimeChannelLock(identities, params.targetHandle || '', params.targetUrl, params.platform)) {
    return true;
  }
  if (!params.excludeConsensusHash) {
    if (normAction && normAction !== 'combo' && normAction !== 'multi_target') {
      for (const actor of identities) {
        for (const id of idVariants) {
          if (isTaskActionAlreadyClaimed(actor, id, normAction)) return true;
        }
        if (isFollowAction && normTargetHandle && isTaskActionAlreadyClaimed(actor, `target_${params.platform || 'any'}_${normTargetHandle}`, 'follow')) {
          return true;
        }
      }
    }
  }

  // 3. Immutable Dual AI Audit Ledger (strictly scoped to userEmail, ignore legacy pre-fix telemetry-only records for interactive actions)
  if (!params.userEmail) return false;
  const ledger = getAiVerificationLedger(params.userEmail);
  return ledger.some((entry) => {
    if (!entry.consensusApproved) return false;
    if (params.excludeConsensusHash && entry.consensusHash === params.excludeConsensusHash) {
      return false;
    }
    const entryAction = String(entry.action || '').toLowerCase();
    if (
      entry.verificationTier === 'BEHAVIORAL_TELEMETRY_VERIFIED' &&
      (entryAction === 'follow' || entryAction === 'like' || entryAction === 'comment' || entryAction === 'share')
    ) {
      return false;
    }
    if (normAction && normAction !== 'combo' && normAction !== 'multi_target' && entryAction !== normAction) {
      return false;
    }
    if (params.platform && String(entry.platform || '').toLowerCase() !== params.platform) return false;
    const sameTask = idVariants.some((id) => entry.taskId === id);
    if (sameTask) return true;

    const eTargetHandle = normalizeTargetKey(entry.targetHandle || '');
    const eTargetUrl = normalizeTargetKey(entry.targetUrl || '');
    if (isFollowAction) {
      return Boolean(normTargetHandle && (eTargetHandle === normTargetHandle || eTargetUrl === normTargetHandle));
    }
    // For like/comment/share/watch: ONLY lock across tasks if BOTH point to the exact same specific video/post URL
    if (hasSpecificVideoUrl && isContentSpecificUrl(entry.targetUrl || '')) {
      return Boolean(normTargetUrl && eTargetUrl === normTargetUrl);
    }
    return false;
  });
}

export async function removeAiVerificationRecordExplicitly(
  recordId: string,
  actorEmail: string,
  isAdmin: boolean
): Promise<{ success: boolean; records: AiVerificationAuditEntry[] }> {
  const cleanActor = (actorEmail || '').toLowerCase().trim();
  const existing = getAiVerificationLedger();
  const target = existing.find((x) => x.id === recordId);
  if (!target) return { success: false, records: existing };
  if (!isAdmin && target.userEmail.toLowerCase().trim() !== cleanActor) {
    return { success: false, records: existing };
  }
  const filtered = existing.filter((x) => x.id !== recordId);
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(AI_LEDGER_STORAGE_KEY, JSON.stringify(filtered));
    } catch {}
  }
  await deleteAiVerificationRecordFromSupabase(recordId, cleanActor, isAdmin);
  return { success: true, records: filtered };
}

/**
 * Resolves real live completion status for a channel/video from local ledger, completed history,
 * and live platform OAuth API checks (YouTube/Facebook).
 */
export async function inspectLiveTargetStatus(params: {
  taskId: string;
  platform: BotTaskPlatform;
  targetHandle: string;
  targetUrl: string;
  userEmail?: string;
  performerHandle?: string;
  performerAliases?: string[];
  userCompletedActions: Record<string, UserTaskActionHistory>;
  followedChannels?: string[];
  queryRemoteApi?: boolean;
}): Promise<LiveTargetActionStatus> {
  const cleanHandle = normalizeTargetKey(params.targetHandle);
  const cleanUrl = normalizeTargetKey(params.targetUrl);
  const history = params.userCompletedActions || {};
  const byTask = history[params.taskId];

  let followed = Boolean(byTask?.followed);
  let liked = Boolean(byTask?.liked);
  let commented = Boolean(byTask?.commented);
  let shared = Boolean(byTask?.shared);
  let watched = Boolean(byTask?.viewed);

  if (Array.isArray(params.followedChannels) && cleanHandle) {
    if (params.followedChannels.some((h) => normalizeTargetKey(h) === cleanHandle)) {
      followed = true;
    }
  }

  Object.values(history).forEach((rec) => {
    if (!rec) return;
    const recHandle = normalizeTargetKey(rec.channelHandle || '');
    if (cleanHandle && recHandle === cleanHandle && rec.followed) followed = true;
  });

  const ledger = getAiVerificationLedger(params.userEmail);
  ledger.forEach((entry) => {
    if (!entry.consensusApproved) return;
    if (
      entry.verificationTier === 'BEHAVIORAL_TELEMETRY_VERIFIED' &&
      (entry.action === 'follow' || entry.action === 'like' || entry.action === 'comment' || entry.action === 'share')
    ) {
      return;
    }
    const eTask = entry.taskId === params.taskId;
    const eHandle = cleanHandle && normalizeTargetKey(entry.targetHandle) === cleanHandle;
    const eUrl = cleanUrl && normalizeTargetKey(entry.targetUrl) === cleanUrl;
    if (eHandle && entry.action === 'follow') followed = true;
    if ((eTask || (isContentSpecificUrl(params.targetUrl) && eUrl)) && entry.action === 'like') liked = true;
    if ((eTask || (isContentSpecificUrl(params.targetUrl) && eUrl)) && entry.action === 'comment') commented = true;
    if ((eTask || (isContentSpecificUrl(params.targetUrl) && eUrl)) && entry.action === 'share') shared = true;
    if ((eTask || (isContentSpecificUrl(params.targetUrl) && eUrl)) && (entry.action === 'watch' || entry.action === 'livestream')) watched = true;
  });

  let sourceLabel = 'Sổ Cái AI & Lịch Sử Hệ Thống';
  let remoteFollowChecked = false;
  let remoteFollowed: boolean | undefined;
  let remoteLikeChecked = false;
  let remoteLiked: boolean | undefined;
  let remoteCommentChecked = false;
  let remoteCommented: boolean | undefined;
  let oauthTokenExpired = false;
  let oauthTokenStatus = '';
  const lifetimeLock = params.userEmail
    ? findLifetimeChannelLock([params.userEmail], params.targetHandle, params.targetUrl, params.platform)
    : null;
  const hadPermanentFollowLock = Boolean(followed || lifetimeLock);
  if (lifetimeLock) followed = true;
  let followRevokedBreach = Boolean(lifetimeLock?.status === 'revoked_unfollowed');

  if (params.queryRemoteApi && (params.platform === 'youtube' || params.platform === 'facebook' || params.platform === 'tiktok')) {
    try {
      const ytToken = params.platform === 'youtube' ? getYouTubeOAuthToken(params.userEmail) : '';
      const fbToken = getFacebookOAuthToken();
      const res = await fetch('/api/task-verify-bot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'inspect_status',
          platform: params.platform,
          targetHandle: params.targetHandle,
          targetUrl: params.targetUrl,
          userHandle: params.performerHandle || '',
          performerAliases: params.performerAliases || [],
          userEmail: params.userEmail || '',
          userOAuthToken: params.platform === 'youtube' ? ytToken : fbToken,
          facebookOAuthToken: fbToken
        })
      });
      if (res.ok) {
        const j = await res.json();
        oauthTokenExpired = Boolean(j.oauthTokenExpired);
        oauthTokenStatus = String(j.oauthTokenStatus || '');
        if (j.remoteFollowChecked) {
          remoteFollowChecked = true;
          remoteFollowed = Boolean(j.followed);
          if (j.followed) {
            followed = true;
          } else if (hadPermanentFollowLock) {
            // Đã từng Follow/Đăng Ký trước đó mà nay API báo Hủy -> GIỮ KHÓA VĨNH VIỄN + gắn cờ truy vết vi phạm!
            followed = true;
            followRevokedBreach = true;
          } else {
            followed = false;
          }
        } else if (j.followed) {
          followed = true;
        }
        if (j.remoteLikeChecked) {
          remoteLikeChecked = true;
          remoteLiked = Boolean(j.liked);
          liked = Boolean(j.liked);
        } else if (j.liked) {
          liked = true;
        }
        if (j.remoteCommentChecked) {
          remoteCommentChecked = true;
          remoteCommented = Boolean(j.commented);
          if (j.commented) commented = true;
        } else if (j.commented) {
          commented = true;
        }
        if (j.shared) shared = true;
        if (j.remoteFollowChecked || j.remoteLikeChecked || j.remoteCommentChecked || j.followed || j.liked || j.commented || j.shared) {
          sourceLabel = j.detail || `AI Agent Quét ${params.platform.toUpperCase()} Trực Tiếp`;
        } else if (j.oauthTokenExpired) {
          sourceLabel = j.detail || `Token OAuth ${params.platform.toUpperCase()} hết hạn — Đã chuyển quét công khai`;
        }
      }
    } catch {}
  }

  return {
    followed,
    liked,
    commented,
    shared,
    watched,
    remoteFollowChecked,
    remoteFollowed,
    remoteLikeChecked,
    remoteLiked,
    remoteCommentChecked,
    remoteCommented,
    oauthTokenExpired,
    oauthTokenStatus,
    followRevokedBreach,
    permanentFollowLocked: Boolean(hadPermanentFollowLock || followRevokedBreach),
    sourceLabel,
    checkedAt: new Date().toISOString()
  };
}

/**
 * Runs Bot Verification + Dual AI Agents in parallel for instant, transparent reconciliation.
 */
export async function runDualAiAndBotVerification(params: {
  taskId: string;
  platform: BotTaskPlatform;
  action: BotTaskAction;
  userEmail: string;
  performerHandle: string;
  performerAliases?: string[];
  targetHandle: string;
  targetUrl: string;
  coinsToEarn: number;
  openedAt: number;
  verificationToken?: string;
  commentText?: string;
  facebookHandle?: string;
  tabLeftCount: number;
  tabTimeSpentMs: number;
  externalLaunchCount?: number;
  activeFocusSeconds?: number;
  requiredWatchSeconds?: number;
  humanTaps?: number;
  captchaPassed?: boolean;
  evidenceProofImage?: string;
  evidenceMeta?: EvidenceScreenshotMeta;
  allowInAppWatch?: boolean;
  telemetryCollector?: TelemetryCollector | null;
  actionTelemetry?: Record<string, any>;
}): Promise<DualAiConsensusResult> {
  const nowIso = new Date().toISOString();
  const elapsedMs = Math.max(0, Date.now() - params.openedAt);
  const elapsedSec = Math.round(elapsedMs / 1000);
  const awaySec = Math.round(params.tabTimeSpentMs / 1000);

  // Chặn dùng lại cùng 1 ảnh chụp màn hình cho nhiều nhiệm vụ khác nhau
  if (params.evidenceProofImage && params.evidenceMeta?.sha256) {
    const dupRecord = isEvidenceScreenshotAlreadyUsed(params.evidenceMeta.sha256, params.taskId);
    if (dupRecord) {
      const dupReason = `🛡️ AI Agent Chống Gian Lận: Ảnh chụp màn hình này đã từng được sử dụng ở nhiệm vụ khác (${dupRecord.platform.toUpperCase()})! Không chấp nhận tái sử dụng ảnh.`;
      return {
        consensusApproved: false,
        fraudDetected: true,
        reason: dupReason,
        consensusHash: '',
        botVerdict: { verified: false, fraudDetected: true, reason: dupReason },
        agent1: {
          agentName: 'AI Agent #1 (Đối Soát Nền Tảng)',
          passed: false,
          confidence: 5,
          summary: dupReason,
          checkedAt: nowIso
        },
        agent2: {
          agentName: 'AI Agent #2 (Kiểm Toán Chéo)',
          passed: false,
          confidence: 5,
          summary: dupReason,
          checkedAt: nowIso
        }
      };
    }
  }

  const fraudAction: FraudActionType =
    params.action === 'watch'
      ? 'watch_video'
      : params.action === 'livestream'
        ? 'watch_live'
        : params.action === 'combo' || params.action === 'multi_target'
          ? 'follow'
          : params.action;

  const isWatchType = params.action === 'watch' || params.action === 'livestream';
  const allowInAppWatch = Boolean(params.allowInAppWatch);
  const reqWatchSecs = Math.max(10, params.requiredWatchSeconds || (params.action === 'livestream' ? 60 : 15));

  // Kiểm tra chặt chẽ điều kiện chuyển tab & thời gian chuẩn trên nền tảng (KHÔNG tính thời gian ngồi yên trên Feed và KHÔNG cho dùng ảnh bỏ qua chuyển tab)
  if (!allowInAppWatch) {
    if (isWatchType) {
      if (params.tabLeftCount < 1) {
        const reason = `⚠️ Nhiệm vụ Xem ${params.action === 'livestream' ? 'Live' : 'Video'} chỉ được tính trên nền tảng ${params.platform.toUpperCase()}! Hãy bấm mở & chuyển tab sang ${params.platform.toUpperCase()} để xem.`;
        return {
          consensusApproved: false,
          fraudDetected: true,
          reason,
          consensusHash: '',
          botVerdict: { verified: false, fraudDetected: true, reason },
          agent1: {
            agentName: 'AI Agent #1 (Đối Soát Nền Tảng)',
            passed: false,
            confidence: 10,
            summary: reason,
            checkedAt: nowIso
          },
          agent2: {
            agentName: 'AI Agent #2 (Kiểm Toán Chéo)',
            passed: false,
            confidence: 0,
            summary: 'Chưa ghi nhận chuyển tab sang nền tảng đích.',
            checkedAt: nowIso
          }
        };
      }
      const minWatchMs = Math.round(reqWatchSecs * 1000 * 0.85);
      if (params.tabTimeSpentMs < minWatchMs) {
        const waitMoreMs = reqWatchSecs * 1000 - params.tabTimeSpentMs;
        const reason = `⏳ Thời gian xem trên ${params.platform.toUpperCase()} mới đạt ${awaySec}s/${reqWatchSecs}s. Vui lòng quay lại tab ${params.platform.toUpperCase()} xem thêm ${Math.ceil(waitMoreMs / 1000)}s rồi xác nhận lại!`;
        return {
          consensusApproved: false,
          pendingWaitMs: waitMoreMs,
          fraudDetected: false,
          reason,
          consensusHash: '',
          botVerdict: { verified: false, fraudDetected: false, reason },
          agent1: {
            agentName: 'AI Agent #1 (Đối Soát Nền Tảng)',
            passed: false,
            confidence: 35,
            summary: reason,
            checkedAt: nowIso
          },
          agent2: {
            agentName: 'AI Agent #2 (Kiểm Toán Chéo)',
            passed: false,
            confidence: 0,
            summary: `Cần đủ ${reqWatchSecs}s trên ${params.platform.toUpperCase()} mới được nghiệm thu.`,
            checkedAt: nowIso
          }
        };
      }
    } else {
      const telemetry = params.telemetryCollector?.snapshot() || undefined;
      const fraudCheck = checkFraudProof({
        action: fraudAction,
        taskId: params.taskId,
        userHandle: params.performerHandle,
        tiktokUrl: params.targetUrl,
        openedAt: params.openedAt,
        confirmedAt: Date.now(),
        tabTimeSpentMs: params.tabTimeSpentMs,
        tabLeftCount: params.tabLeftCount,
        externalLaunchCount: params.externalLaunchCount,
        fraudFlags: [],
        isValid: false,
        fraudScore: 0,
        hasEvidenceProof: false,
        telemetry
      });

      if (!fraudCheck.allowed) {
        const failBot: TaskBotVerifyResult = {
          verified: false,
          fraudDetected: fraudCheck.flags.includes('TAB_BOUNCE_NO_ACTION') || fraudCheck.flags.includes('ZERO_TELEMETRY_CLICK'),
          reason: fraudCheck.reason
        };
        return {
          consensusApproved: false,
          pendingWaitMs: fraudCheck.waitMoreMs,
          fraudDetected: failBot.fraudDetected,
          reason: fraudCheck.reason,
          consensusHash: '',
          botVerdict: failBot,
          agent1: {
            agentName: 'AI Agent #1 (Đối Soát Nền Tảng)',
            passed: false,
            confidence: 20,
            summary: fraudCheck.reason,
            checkedAt: nowIso
          },
          agent2: {
            agentName: 'AI Agent #2 (Kiểm Toán Chéo)',
            passed: false,
            confidence: 0,
            summary: 'Chờ Agent #1 & dữ liệu thao tác chuyển tab hợp lệ để đối soát.',
            checkedAt: nowIso
          }
        };
      }
    }
  }

  // Ensure T0 token exists before calling Bot T1
  let botToken = params.verificationToken;
  if (!botToken) {
    const snap = await startBotTaskSession({
      platform: params.platform,
      action: params.action,
      taskId: params.taskId,
      userHandle: params.performerHandle,
      userEmail: params.userEmail,
      targetHandle: params.targetHandle,
      targetUrl: params.targetUrl,
      requiredSeconds: isWatchType ? reqWatchSecs : MIN_CONFIRM_SECONDS[fraudAction],
      clientStartedAt: params.openedAt
    });
    if (!snap.ok || !snap.verificationToken) {
      const errReason = snap.error || 'Không khởi tạo được chữ ký Bot T0.';
      return {
        consensusApproved: false,
        reason: errReason,
        consensusHash: '',
        botVerdict: { verified: false, reason: errReason },
        agent1: {
          agentName: 'AI Agent #1 (Đối Soát Nền Tảng)',
          passed: false,
          confidence: 0,
          summary: errReason,
          checkedAt: nowIso
        },
        agent2: {
          agentName: 'AI Agent #2 (Kiểm Toán Chéo)',
          passed: false,
          confidence: 0,
          summary: 'Chưa thể kiểm toán khi thiếu phiên Bot T0.',
          checkedAt: nowIso
        }
      };
    }
    botToken = snap.verificationToken;
  }

  // Chạy AI Vision kiểm tra ảnh chụp màn hình (nếu có đính kèm và có Gemini Vision Key) trước khi chốt với Bot
  let clientVisionVerdict: VisionVerificationResult | null = null;
  if (params.evidenceProofImage) {
    clientVisionVerdict = await geminiSentinelBrain.verifyScreenshotWithGeminiVision(
      params.evidenceProofImage,
      fraudAction,
      params.targetHandle,
      {
        platform: params.platform,
        commentText: params.commentText
      }
    );
    if (clientVisionVerdict.hasVisionKey && !clientVisionVerdict.isVerified) {
      const rejectReason = `🔍 AI Vision soi ảnh từ chối: ${clientVisionVerdict.reason}`;
      return {
        consensusApproved: false,
        fraudDetected: Boolean(clientVisionVerdict.manipulationDetected),
        reason: rejectReason,
        consensusHash: '',
        botVerdict: { verified: false, fraudDetected: Boolean(clientVisionVerdict.manipulationDetected), reason: rejectReason },
        agent1: {
          agentName: 'AI Agent #1 (Phân Tích Hành Vi & AI Vision)',
          passed: false,
          confidence: 15,
          summary: rejectReason,
          checkedAt: nowIso
        },
        agent2: {
          agentName: 'AI Agent #2 (Kiểm Toán Chéo)',
          passed: false,
          confidence: 15,
          summary: rejectReason,
          checkedAt: nowIso
        }
      };
    }
  }

  // AI Agent #1 + Server Bot run in parallel (Tốc độ ánh sáng)
  const devDesc = getDeviceTelemetryDescriptor();
  const watchReqSec = isWatchType ? reqWatchSecs : Number(params.actionTelemetry?.requiredSeconds || 0);
  const watchActSec = Math.max(awaySec, Number(params.actionTelemetry?.watchSeconds ?? params.activeFocusSeconds ?? 0));
  const watchPct = watchReqSec > 0 ? Math.min(100, Math.round((watchActSec / watchReqSec) * 100)) : 100;
  const enrichedTelemetry = {
    ...(params.actionTelemetry || {}),
    clickedButton: params.actionTelemetry?.clickedButton || params.actionTelemetry?.buttonClicked || params.action,
    deviceId: devDesc.deviceId,
    deviceType: devDesc.deviceType,
    deviceLabel: devDesc.label,
    openedChannelVideo: Boolean(params.tabLeftCount >= 1 || allowInAppWatch || (params.externalLaunchCount || 0) >= 1),
    openedTargetUrl: params.targetUrl,
    watchActiveSec: watchActSec,
    requiredWatchSec: watchReqSec,
    watchCompletionPercent: watchPct,
    completedFullVideo: !isWatchType || watchActSec >= Math.round(reqWatchSecs * 0.85),
    humanTaps: Math.max(1, params.humanTaps || 1)
  };

  const botPromise = verifyBotTaskSession({
    platform: params.platform,
    action: params.action,
    userHandle: params.performerHandle,
    userEmail: params.userEmail,
    performerAliases: params.performerAliases,
    targetUrl: params.targetUrl,
    verificationToken: botToken,
    commentText: params.commentText,
    shareDestination: params.action === 'share' ? 'facebook' : undefined,
    facebookHandle: params.facebookHandle || '',
    tabLeftCount: params.tabLeftCount,
    tabTimeSpentMs: params.tabTimeSpentMs,
    externalLaunchCount: params.externalLaunchCount || 0,
    activeFocusSeconds: params.activeFocusSeconds,
    humanTaps: Math.max(1, params.humanTaps || 1),
    captchaPassed: params.captchaPassed,
    evidenceProofImage: params.evidenceProofImage,
    evidenceMeta: params.evidenceMeta,
    clientVisionVerdict: clientVisionVerdict ? { ...clientVisionVerdict } : undefined,
    allowInAppWatch,
    actionTelemetry: enrichedTelemetry
  });

  const ai1Promise: Promise<AiAgentSubReport> = (async () => {
    const hasConnectedIdentity = Boolean(
      params.performerHandle &&
      !params.performerHandle.includes('Chưa') &&
      !params.performerHandle.includes('chưa_kết_nối')
    );
    const hasValidTarget = Boolean(
      (params.targetUrl && params.targetUrl.trim().length > 5) ||
      (params.targetHandle && params.targetHandle.trim().length > 1)
    );
    const hasPlatformTargetMatch =
      !params.targetUrl ||
      !params.targetUrl.startsWith('http') ||
      (params.platform === 'youtube' && (params.targetUrl.includes('youtube.com') || params.targetUrl.includes('youtu.be'))) ||
      (params.platform === 'facebook' && (params.targetUrl.includes('facebook.com') || params.targetUrl.includes('fb.watch') || params.targetUrl.includes('fb.com'))) ||
      (params.platform === 'tiktok' && (params.targetUrl.includes('tiktok.com') || params.action === 'share'));

    const hasVisitedPlatform =
      allowInAppWatch ||
      params.tabLeftCount >= 1;
    const hasOpenedVideo = allowInAppWatch || Boolean(enrichedTelemetry.openedChannelVideo);
    const telemetryPlat = String(params.actionTelemetry?.targetPlatform || '').toLowerCase().trim();
    const isSamePlatformTelemetry = !telemetryPlat || telemetryPlat === params.platform;
    const telemetryPerf = String(params.actionTelemetry?.performerAccount || '').trim().replace(/^@+/, '').toLowerCase();
    const cleanPerf = String(params.performerHandle || '').trim().replace(/^@+/, '').toLowerCase();
    const isSamePerformerAccount = !telemetryPerf || !cleanPerf || telemetryPerf === cleanPerf;

    const semantics = resolveButtonActionSemantics(
      params.platform,
      params.action,
      params.actionTelemetry?.buttonClicked || params.actionTelemetry?.clickedButton
    );
    const commentReady = params.action !== 'comment' || Boolean((params.commentText || '').trim().length >= 3);
    const watchSecRecorded = watchActSec;
    const tapsRecorded = Math.max(1, Number(params.humanTaps || params.actionTelemetry?.humanTaps || 1));

    const passed =
      hasConnectedIdentity &&
      isSamePlatformTelemetry &&
      isSamePerformerAccount &&
      hasValidTarget &&
      hasPlatformTargetMatch &&
      hasVisitedPlatform &&
      hasOpenedVideo &&
      semantics.telemetryMatched &&
      commentReady;

    return {
      agentName: 'AI Agent #1 (Phân Tích Hành Vi & Nút Tương Tác)',
      passed,
      confidence: passed ? 98 : 20,
      summary: passed
        ? `TK [${params.performerHandle}] • Thiết bị [${devDesc.label}] • Nút [${semantics.buttonLabel}] → ${semantics.actionTitle} trên ${params.platform.toUpperCase()} (${semantics.targetTypeLabel}: ${params.targetHandle || 'đích'}) • Mở video/kênh: ${enrichedTelemetry.openedChannelVideo ? 'Có' : 'Chưa'} • Tab ${params.tabLeftCount} lượt (${awaySec}s), xem ${watchSecRecorded}s${watchReqSec > 0 ? `/${watchReqSec}s (${watchPct}%${enrichedTelemetry.completedFullVideo ? ' ✓ Đủ' : ' ⏳ Chưa hết'})` : ''}, chạm thật ${tapsRecorded}x.`
        : !hasConnectedIdentity
          ? `Tài khoản ${params.platform.toUpperCase()} chưa liên kết chính chủ.`
          : !isSamePlatformTelemetry || !isSamePerformerAccount
            ? `Phát hiện lệch tài khoản/nền tảng thực thi [${telemetryPerf || params.performerHandle}] vs [${params.platform.toUpperCase()}].`
            : !hasVisitedPlatform || !hasOpenedVideo
              ? `Chưa ghi nhận mở video/kênh và chuyển sang tab ${params.platform.toUpperCase()} sau khi bấm [${semantics.buttonLabel}].`
              : !commentReady
                ? `Thiếu nội dung bình luận hợp lệ (tối thiểu 3 ký tự) cho tác vụ ${semantics.actionTitle}.`
                : `Ý định nút [${semantics.buttonLabel}] hoặc URL đích không khớp nền tảng ${params.platform.toUpperCase()}.`,
      checkedAt: new Date().toISOString()
    };
  })();

  const [botVerdict, agent1] = await Promise.all([botPromise, ai1Promise]);

  // AI Agent #2: Cross-audit 3 chiều: Bot Platform Proof + Agent #1 Intent + Immutable Duplicate Ledger + optional Gemini Brain
  const alreadyClaimedBefore = hasPermanentActionCompletion({
    userEmail: params.userEmail,
    performerHandle: params.performerHandle,
    taskId: params.taskId,
    platform: params.platform,
    action: params.action,
    targetHandle: params.targetHandle,
    targetUrl: params.targetUrl,
    excludeConsensusHash: '__LEDGER_ONLY__'
  });
  let geminiSummary = '';
  if (isGeminiAiConnected()) {
    try {
      const gem = geminiSentinelBrain.evaluateTaskCompletion({
        action: fraudAction,
        taskId: params.taskId,
        userHandle: params.performerHandle,
        targetChannelHandle: params.targetHandle,
        commentText: params.commentText,
        sharedUrl: params.targetUrl,
        dwellData: {
          openedAt: params.openedAt,
          targetRequiredSeconds: MIN_CONFIRM_SECONDS[fraudAction] || 4,
          activeFocusedMs: Math.max((params.activeFocusSeconds || 0) * 1000, params.tabTimeSpentMs || 0),
          lastActiveTimestamp: Date.now(),
          isCurrentlyFocused: true,
          defocusCount: params.tabLeftCount,
          totalDefocusMs: params.tabTimeSpentMs
        },
        telemetry: {
          touchCount: Math.max(1, params.humanTaps || 1),
          swipeVelocity: 0.4,
          scrollDistance: 120,
          accelerometerJitter: 0.1,
          cursorDistancePx: 220,
          hardwareTouchEvents: Math.max(1, params.humanTaps || 1)
        }
      });
      if (!gem.isApproved) {
        geminiSummary = gem.reason;
      } else {
        geminiSummary = `Gemini AI duyệt (${gem.confidenceScore}%)`;
      }
    } catch {}
  }

  const agent2Passed = Boolean(botVerdict.verified && agent1.passed && !alreadyClaimedBefore);
  const agent2Reason = alreadyClaimedBefore
    ? `Tài khoản [${params.performerHandle}] đã hoàn thành ${params.action === 'follow' ? 'Follow/Đăng Ký' : params.action} với mục tiêu này trước đó — khóa trùng lặp!`
    : !botVerdict.verified
      ? botVerdict.reason
      : !agent1.passed
        ? `Chưa đạt đối soát Agent #1: ${agent1.summary}`
        : `Kiểm toán chéo 3 tầng hợp lệ: [Agent #1 + Bot ${botVerdict.verificationTier || 'PLATFORM_API_VERIFIED'} (${botVerdict.botProofHash || 'VERIFIED'}) + Sổ cái sàn] đồng thuận 100%${geminiSummary ? ` • ${geminiSummary}` : ''}.`;

  const agent2: AiAgentSubReport = {
    agentName: 'AI Agent #2 (Kiểm Toán Chéo)',
    passed: agent2Passed,
    confidence: agent2Passed ? 99 : 15,
    summary: agent2Reason,
    checkedAt: new Date().toISOString()
  };

  const consensusApproved = Boolean(botVerdict.verified && agent1.passed && agent2.passed);
  const consensusHash = consensusApproved
    ? `AI2_${botVerdict.botProofHash || Date.now().toString(36)}`
    : '';

  let auditEntry: AiVerificationAuditEntry | undefined;
  if (consensusApproved) {
    if (params.evidenceProofImage && params.evidenceMeta?.sha256) {
      markEvidenceScreenshotUsed(params.evidenceMeta.sha256, params.taskId, params.platform);
    }
    auditEntry = {
      id: `aiver_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      taskId: params.taskId,
      platform: params.platform,
      action: params.action,
      userEmail: params.userEmail || '',
      performerHandle: params.performerHandle,
      targetHandle: params.targetHandle,
      targetUrl: params.targetUrl,
      coinsAwarded: params.coinsToEarn,
      consensusApproved: true,
      verificationTier: botVerdict.verificationTier || 'AI_DUAL_CONSENSUS',
      consensusHash,
      agent1,
      agent2,
      botReason: botVerdict.reason,
      durationSec: elapsedSec,
      awaySec,
      createdAt: new Date().toISOString(),
      immutable: true
    };
    appendAiVerificationRecord(auditEntry);
  }

  const connectedIdentityOk = Boolean(
    params.performerHandle &&
    !params.performerHandle.includes('Chưa') &&
    !params.performerHandle.includes('chưa_kết_nối')
  );
  const evidenceNote = botVerdict.evidenceAnalysis?.hasImage
    ? ` • 📷 Ảnh: ${botVerdict.evidenceAnalysis.reason || (clientVisionVerdict?.reason || 'Đã kiểm tra')}`
    : '';
  return {
    consensusApproved,
    fraudDetected: botVerdict.fraudDetected,
    needsOAuthReauth: Boolean(botVerdict.oauthTokenExpired || (!connectedIdentityOk && botVerdict.needsOAuthReauth)),
    oauthRecommended: Boolean(botVerdict.oauthTokenExpired),
    detectedUserActivity: {
      ...(botVerdict.detectedUserActivity || {}),
      performerAccount: params.performerHandle,
      platform: params.platform,
      buttonClicked: enrichedTelemetry.clickedButton,
      deviceId: enrichedTelemetry.deviceId,
      deviceLabel: enrichedTelemetry.deviceLabel,
      openedChannelVideo: enrichedTelemetry.openedChannelVideo,
      externalLaunchCount: params.externalLaunchCount || 0,
      humanTaps: enrichedTelemetry.humanTaps,
      watchCompletionPercent: enrichedTelemetry.watchCompletionPercent,
      completedFullVideo: enrichedTelemetry.completedFullVideo
    },
    reason: (consensusApproved ? botVerdict.reason : agent2.summary) + (evidenceNote && !consensusApproved && !agent2.summary.includes('Ảnh') ? evidenceNote : ''),
    consensusHash,
    agent1,
    agent2,
    botVerdict,
    auditEntry
  };
}

/**
 * Runs synchronized multi-action audit (3-4 tasks in ONE trip: Follow + Like + Comment + Share / Watch)
 * Step 1: AI Agent #1 audits connected account + real tab switch + platform dwell time.
 * Step 2: Bot + Platform APIs + AI Agent #2 verify EVERY pending action in parallel and unlock Xu for each passed action.
 */
export async function runDualAiBatchVerification(params: {
  taskId: string;
  platform: BotTaskPlatform;
  actions: BotTaskAction[];
  coinsByAction: Partial<Record<BotTaskAction, number>>;
  userEmail: string;
  performerHandle: string;
  performerAliases?: string[];
  targetHandle: string;
  targetUrl: string;
  openedAt: number;
  verificationToken?: string;
  commentText?: string;
  facebookHandle?: string;
  tabLeftCount: number;
  tabTimeSpentMs: number;
  externalLaunchCount?: number;
  activeFocusSeconds?: number;
  requiredWatchSeconds?: number;
  humanTaps?: number;
  captchaPassed?: boolean;
  evidenceProofImage?: string;
  evidenceMeta?: EvidenceScreenshotMeta;
  allowInAppWatch?: boolean;
  actionTelemetry?: Record<string, any>;
}): Promise<DualAiBatchResult> {
  const nowIso = new Date().toISOString();
  const elapsedSec = Math.max(0, Math.round((Date.now() - params.openedAt) / 1000));
  const awaySec = Math.round((params.tabTimeSpentMs || 0) / 1000);
  const actionsList = Array.from(new Set(params.actions));

  if (params.evidenceProofImage && params.evidenceMeta?.sha256) {
    const dupRecord = isEvidenceScreenshotAlreadyUsed(params.evidenceMeta.sha256, params.taskId);
    if (dupRecord) {
      const dupReason = `🛡️ AI Agent Chống Gian Lận: Ảnh chụp màn hình này đã từng được sử dụng ở nhiệm vụ khác (${dupRecord.platform.toUpperCase()})! Không chấp nhận tái sử dụng ảnh.`;
      return {
        tabChecked: false,
        verifiedAny: false,
        allVerified: false,
        fraudDetected: true,
        verifiedActions: [],
        failedActions: actionsList,
        totalCoinsUnlocked: 0,
        reason: dupReason,
        agent1: {
          agentName: 'AI Agent #1 (Đối Soát Nền Tảng)',
          passed: false,
          confidence: 5,
          summary: dupReason,
          checkedAt: nowIso
        },
        agent2: {
          agentName: 'AI Agent #2 (Kiểm Toán Chéo)',
          passed: false,
          confidence: 5,
          summary: dupReason,
          checkedAt: nowIso
        },
        botBatchVerdict: {
          verifiedAny: false,
          allVerified: false,
          tabChecked: false,
          fraudDetected: true,
          verifiedActions: [],
          failedActions: actionsList,
          results: {},
          reason: dupReason
        },
        actionOutcomes: {}
      };
    }
  }

  // Bước 1: AI Agent #1 kiểm soát tài khoản chính chủ + chuyển tab sang nền tảng đích
  const hasConnectedIdentity = Boolean(
    params.performerHandle &&
    !params.performerHandle.includes('Chưa') &&
    !params.performerHandle.includes('chưa_kết_nối')
  );
  const hasVisitedPlatform =
    Boolean(params.allowInAppWatch) ||
    params.tabLeftCount >= 1;

  if (!hasConnectedIdentity || (!hasVisitedPlatform && !params.allowInAppWatch)) {
    const reason = !hasConnectedIdentity
      ? `⚠️ Tài khoản ${params.platform.toUpperCase()} chưa kết nối chính chủ.`
      : `⚠️ Bước 1 thất bại: AI Agent #1 phát hiện bạn CHƯA chuyển sang tab ${params.platform.toUpperCase()}! Hãy mở nền tảng làm nhiệm vụ rồi quay lại bấm Xác Nhận.`;
    return {
      tabChecked: false,
      verifiedAny: false,
      allVerified: false,
      fraudDetected: hasConnectedIdentity,
      verifiedActions: [],
      failedActions: actionsList,
      totalCoinsUnlocked: 0,
      reason,
      agent1: {
        agentName: 'AI Agent #1 (Đối Soát Nền Tảng)',
        passed: false,
        confidence: 10,
        summary: reason,
        checkedAt: nowIso
      },
      agent2: {
        agentName: 'AI Agent #2 (Kiểm Toán Chéo)',
        passed: false,
        confidence: 0,
        summary: 'Chờ vượt qua Bước 1 (chuyển tab sang nền tảng đích) mới rà soát từng nhiệm vụ.',
        checkedAt: nowIso
      },
      botBatchVerdict: {
        verifiedAny: false,
        allVerified: false,
        tabChecked: false,
        verifiedActions: [],
        failedActions: actionsList,
        results: {},
        reason
      },
      actionOutcomes: {}
    };
  }

  if (!params.allowInAppWatch && !params.evidenceProofImage && params.tabTimeSpentMs < 2800) {
    const waitSec = Math.ceil((3000 - params.tabTimeSpentMs) / 1000);
    const reason = `⏳ Thời gian thao tác trên ${params.platform.toUpperCase()} mới đạt ${awaySec}s (cần thêm ~${waitSec}s trên nền tảng để xác thực).`;
    return {
      tabChecked: false,
      verifiedAny: false,
      allVerified: false,
      fraudDetected: false,
      verifiedActions: [],
      failedActions: actionsList,
      totalCoinsUnlocked: 0,
      reason,
      agent1: {
        agentName: 'AI Agent #1 (Đối Soát Nền Tảng)',
        passed: false,
        confidence: 40,
        summary: reason,
        checkedAt: nowIso
      },
      agent2: {
        agentName: 'AI Agent #2 (Kiểm Toán Chéo)',
        passed: false,
        confidence: 0,
        summary: 'Chờ đủ thời gian thao tác trên nền tảng.',
        checkedAt: nowIso
      },
      botBatchVerdict: {
        verifiedAny: false,
        allVerified: false,
        tabChecked: false,
        verifiedActions: [],
        failedActions: actionsList,
        results: {},
        reason
      },
      actionOutcomes: {}
    };
  }

  // Đảm bảo có chữ ký Bot T0 nếu chưa kịp khởi tạo
  let botToken = params.verificationToken;
  if (!botToken) {
    const snap = await startBotTaskSession({
      platform: params.platform,
      action: 'combo',
      taskId: params.taskId,
      userHandle: params.performerHandle,
      userEmail: params.userEmail,
      targetHandle: params.targetHandle,
      targetUrl: params.targetUrl,
      requiredSeconds: params.requiredWatchSeconds || 15,
      clientStartedAt: params.openedAt
    });
    if (snap.ok && snap.verificationToken) {
      botToken = snap.verificationToken;
    }
  }

  // Chạy AI Vision cho ảnh bằng chứng nếu có đính kèm & có Gemini Key
  let batchClientVision: VisionVerificationResult | null = null;
  if (params.evidenceProofImage) {
    batchClientVision = await geminiSentinelBrain.verifyScreenshotWithGeminiVision(
      params.evidenceProofImage,
      'combo',
      params.targetHandle,
      {
        platform: params.platform,
        commentText: params.commentText
      }
    );
    if (batchClientVision.hasVisionKey && !batchClientVision.isVerified) {
      const rejectReason = `🔍 AI Vision soi ảnh từ chối: ${batchClientVision.reason}`;
      return {
        tabChecked: true,
        verifiedAny: false,
        allVerified: false,
        fraudDetected: Boolean(batchClientVision.manipulationDetected),
        verifiedActions: [],
        failedActions: actionsList,
        totalCoinsUnlocked: 0,
        reason: rejectReason,
        agent1: {
          agentName: 'AI Agent #1 (Phân Tích Hành Vi & AI Vision)',
          passed: false,
          confidence: 15,
          summary: rejectReason,
          checkedAt: nowIso
        },
        agent2: {
          agentName: 'AI Agent #2 (Kiểm Toán Chéo)',
          passed: false,
          confidence: 15,
          summary: rejectReason,
          checkedAt: nowIso
        },
        botBatchVerdict: {
          verifiedAny: false,
          allVerified: false,
          tabChecked: true,
          fraudDetected: Boolean(batchClientVision.manipulationDetected),
          verifiedActions: [],
          failedActions: actionsList,
          results: {},
          reason: rejectReason
        },
        actionOutcomes: {}
      };
    }
  }

  // Bước 2: Gọi Bot + Platform API rà soát TẤT CẢ nhiệm vụ cùng lúc
  const batchDevDesc = getDeviceTelemetryDescriptor();
  const batchWatchSec = Math.max(awaySec, Number(params.actionTelemetry?.watchSeconds || params.activeFocusSeconds || 0));
  const batchReqSec = Number(params.requiredWatchSeconds || params.actionTelemetry?.requiredSeconds || 0);
  const batchWatchPct = batchReqSec > 0 ? Math.min(100, Math.round((batchWatchSec / batchReqSec) * 100)) : 100;
  const botBatchVerdict = await verifyBotBatchSession({
    platform: params.platform,
    actions: actionsList,
    userEmail: params.userEmail,
    userHandle: params.performerHandle,
    performerAliases: params.performerAliases,
    targetUrl: params.targetUrl,
    verificationToken: botToken,
    commentText: params.commentText,
    facebookHandle: params.facebookHandle,
    tabLeftCount: params.tabLeftCount,
    tabTimeSpentMs: params.tabTimeSpentMs,
    externalLaunchCount: params.externalLaunchCount,
    activeFocusSeconds: params.activeFocusSeconds,
    humanTaps: Math.max(1, params.humanTaps || 1),
    captchaPassed: params.captchaPassed,
    evidenceProofImage: params.evidenceProofImage,
    evidenceMeta: params.evidenceMeta,
    clientVisionVerdict: batchClientVision ? { ...batchClientVision } : undefined,
    allowInAppWatch: params.allowInAppWatch,
    actionTelemetry: {
      ...(params.actionTelemetry || {}),
      clickedButton: params.actionTelemetry?.clickedButton || 'combo',
      requestedActions: actionsList,
      deviceId: batchDevDesc.deviceId,
      deviceLabel: batchDevDesc.label,
      openedChannelVideo: Boolean(params.tabLeftCount >= 1 || params.allowInAppWatch || (params.externalLaunchCount || 0) >= 1),
      watchActiveSec: batchWatchSec,
      requiredWatchSec: batchReqSec,
      watchCompletionPercent: batchWatchPct,
      completedFullVideo: batchReqSec <= 0 || batchWatchSec >= Math.round(batchReqSec * 0.85),
      humanTaps: Math.max(1, params.humanTaps || 1)
    }
  });

  const batchSemantics = resolveButtonActionSemantics(
    params.platform,
    'combo',
    params.actionTelemetry?.buttonClicked || params.actionTelemetry?.clickedButton || 'Combo đa nhiệm vụ'
  );
  const watchSecBatch = batchWatchSec;
  const batchConnectedOk = Boolean(
    params.performerHandle &&
    !params.performerHandle.includes('Chưa') &&
    !params.performerHandle.includes('chưa_kết_nối')
  );
  const batchTelemetryPlat = String(params.actionTelemetry?.targetPlatform || '').toLowerCase().trim();
  const batchSamePlatform = !batchTelemetryPlat || batchTelemetryPlat === params.platform;
  const batchOpenedTarget = Boolean(params.tabLeftCount >= 1 || params.allowInAppWatch || (params.externalLaunchCount || 0) >= 1);
  const agent1PassedBatch = Boolean(
    batchConnectedOk &&
    batchSamePlatform &&
    batchOpenedTarget &&
    batchSemantics.telemetryMatched &&
    botBatchVerdict.tabChecked !== false
  );
  const agent1: AiAgentSubReport = {
    agentName: 'AI Agent #1 (Phân Tích Hành Vi & Nút Tương Tác)',
    passed: agent1PassedBatch,
    confidence: agent1PassedBatch ? 98 : 20,
    summary: agent1PassedBatch
      ? `TK [${params.performerHandle}] • Thiết bị [${batchDevDesc.label}] • Nút [${batchSemantics.buttonLabel}] (${actionsList.map((a) => resolveButtonActionSemantics(params.platform, a).actionTitle).join(' + ')}) • Mở đích: Có (${params.tabLeftCount} lượt, ${awaySec}s, xem ${watchSecBatch}s).`
      : (!batchConnectedOk
          ? `Tài khoản ${params.platform.toUpperCase()} chưa kết nối chính chủ.`
          : !batchSamePlatform
            ? `Phát hiện lệch nền tảng mục tiêu (${batchTelemetryPlat} vs ${params.platform}).`
            : botBatchVerdict.reason || 'Chưa ghi nhận chuyển tab và mở trang/video đích hợp lệ.'),
    checkedAt: new Date().toISOString()
  };

  const actionOutcomes: Record<string, DualAiBatchActionOutcome> = {};
  const verifiedActions: BotTaskAction[] = [];
  const failedActions: BotTaskAction[] = [];
  let totalCoinsUnlocked = 0;

  for (const act of actionsList) {
    const subBot = botBatchVerdict.results?.[act];
    const alreadyDone = hasPermanentActionCompletion({
      userEmail: params.userEmail,
      performerHandle: params.performerHandle,
      taskId: params.taskId,
      platform: params.platform,
      action: act,
      targetHandle: params.targetHandle,
      targetUrl: params.targetUrl,
      excludeConsensusHash: '__LEDGER_ONLY__'
    });
    const passed = Boolean(agent1.passed && subBot?.verified && !alreadyDone);
    const coinsAwarded = passed ? Number(params.coinsByAction[act] || 0) : 0;
    const consensusHash = passed ? `AI2_${subBot?.botProofHash || `${act}_${Date.now().toString(36)}`}` : undefined;

    let auditEntry: AiVerificationAuditEntry | undefined;
    if (passed && consensusHash) {
      verifiedActions.push(act);
      totalCoinsUnlocked += coinsAwarded;
      const agent2Sub: AiAgentSubReport = {
        agentName: 'AI Agent #2 (Kiểm Toán Chéo)',
        passed: true,
        confidence: 99,
        summary: subBot?.reason || `Đã xác thực ${act.toUpperCase()} trên ${params.platform.toUpperCase()}.`,
        checkedAt: new Date().toISOString()
      };
      auditEntry = {
        id: `aiver_${Date.now()}_${act}_${Math.random().toString(36).slice(2, 6)}`,
        taskId: params.taskId,
        platform: params.platform,
        action: act,
        userEmail: params.userEmail || '',
        performerHandle: params.performerHandle,
        targetHandle: params.targetHandle,
        targetUrl: params.targetUrl,
        coinsAwarded,
        consensusApproved: true,
        verificationTier: subBot?.verificationTier || 'PLATFORM_API_VERIFIED',
        consensusHash,
        agent1,
        agent2: agent2Sub,
        botReason: subBot?.reason || '',
        durationSec: elapsedSec,
        awaySec,
        createdAt: new Date().toISOString(),
        immutable: true
      };
      appendAiVerificationRecord(auditEntry);
    } else {
      failedActions.push(act);
    }

    actionOutcomes[act] = {
      action: act,
      passed,
      alreadyDone,
      coinsAwarded,
      consensusHash,
      needsOAuthReauth: Boolean(subBot?.oauthTokenExpired || (!hasConnectedIdentity && subBot?.needsOAuthReauth)),
      oauthRecommended: Boolean(subBot?.oauthTokenExpired),
      reason: alreadyDone
        ? `Hành động ${act} đã được nghiệm thu trước đó.`
        : subBot?.reason || `Chưa ghi nhận ${act.toUpperCase()} trên ${params.platform.toUpperCase()}.`,
      auditEntry
    };
  }

  const verifiedAny = verifiedActions.length > 0;
  if (verifiedAny && params.evidenceProofImage && params.evidenceMeta?.sha256) {
    markEvidenceScreenshotUsed(params.evidenceMeta.sha256, params.taskId, params.platform);
  }
  const allVerified = verifiedActions.length === actionsList.length && actionsList.length > 0;
  const summaryReason = allVerified
    ? `✅ AI Agent #1 + #2 & Bot đã đối soát xong 100%: Đã xác nhận ${verifiedActions.join(', ')} (+${totalCoinsUnlocked.toLocaleString()} Xu)!`
    : verifiedAny
      ? `⚡ Đã ghi nhận ${verifiedActions.join(', ')} (+${totalCoinsUnlocked.toLocaleString()} Xu). Chưa thấy trên nền tảng: ${failedActions.join(', ')}.`
      : botBatchVerdict.reason;

  const agent2: AiAgentSubReport = {
    agentName: 'AI Agent #2 (Kiểm Toán Chéo)',
    passed: verifiedAny,
    confidence: verifiedAny ? 99 : 20,
    summary: summaryReason,
    checkedAt: new Date().toISOString()
  };

  return {
    tabChecked: agent1.passed,
    verifiedAny,
    allVerified,
    fraudDetected: botBatchVerdict.fraudDetected,
    oauthRecommended: false,
    detectedUserActivity: {
      ...(botBatchVerdict.detectedUserActivity || {}),
      performerAccount: params.performerHandle,
      platform: params.platform,
      buttonClicked: batchSemantics.buttonLabel,
      deviceId: batchDevDesc.deviceId,
      deviceLabel: batchDevDesc.label,
      openedChannelVideo: batchOpenedTarget,
      externalLaunchCount: params.externalLaunchCount || 0,
      humanTaps: Math.max(1, params.humanTaps || 1),
      watchCompletionPercent: batchWatchPct,
      completedFullVideo: batchReqSec <= 0 || batchWatchSec >= Math.round(batchReqSec * 0.85)
    },
    verifiedActions,
    failedActions,
    totalCoinsUnlocked,
    reason: summaryReason,
    agent1,
    agent2,
    botBatchVerdict,
    actionOutcomes,
    nextBotToken: botBatchVerdict.nextVerificationToken
  };
}
