// UNIFIED TASK VERIFICATION BOT CLIENT (TikTok • YouTube • Facebook • Watch • Livestream)
// Connects to server-side `/api/task-verify-bot` (HMAC T0 -> T1 Delta + Anti-Cheat Telemetry)
// and keeps an Admin-inspectable real-time Bot Audit Trail.

import { getYouTubeOAuthToken } from './youtubeApiService';
import { getFacebookOAuthToken } from './facebookApiService';
import { getDeviceTelemetryDescriptor } from './antiFraudEngine';

export type BotTaskPlatform = 'tiktok' | 'youtube' | 'facebook';
export type BotTaskAction = 'follow' | 'like' | 'comment' | 'share' | 'watch' | 'livestream' | 'combo' | 'multi_target';

export interface EvidenceScreenshotMeta {
  width?: number;
  height?: number;
  byteLength?: number;
  entropyScore?: number;
  sha256?: string;
  mimeType?: string;
  fileName?: string;
}

export interface ServerEvidenceAnalysis {
  hasImage: boolean;
  structuralValid: boolean;
  duplicateDetected?: boolean;
  visionChecked?: boolean;
  visionApproved?: boolean;
  visionEngine?: 'server_gemini' | 'client_gemini' | 'structural_only';
  buttonStateDetected?: string;
  channelDetected?: string;
  reason?: string;
}

export interface TaskBotBatchVerifyResult {
  verifiedAny: boolean;
  allVerified: boolean;
  tabChecked: boolean;
  tabLeftCount?: number;
  tabTimeSpentMs?: number;
  fraudDetected?: boolean;
  oauthRecommended?: boolean;
  verifiedActions: string[];
  failedActions: string[];
  results: Record<string, TaskBotVerifyResult>;
  nextVerificationToken?: string;
  detectedUserActivity?: Record<string, any>;
  evidenceAnalysis?: ServerEvidenceAnalysis;
  reason: string;
}

export interface TaskBotSnapshotResult {
  ok: boolean;
  verificationToken?: string;
  error?: string;
  snapshot?: Record<string, any>;
}

export interface TaskBotVerifyResult {
  verified: boolean;
  fraudDetected?: boolean;
  needsOAuthReauth?: boolean;
  oauthRecommended?: boolean;
  oauthTokenExpired?: boolean;
  verificationTier?:
    | 'PLATFORM_API_VERIFIED'
    | 'META_WEBHOOK_VERIFIED'
    | 'BEHAVIORAL_TELEMETRY_VERIFIED'
    | 'AI_VISION_SCREENSHOT_VERIFIED'
    | 'SCREENSHOT_EVIDENCE_VERIFIED'
    | 'ESCROW_HOLD_7D_VERIFIED';
  reason: string;
  botProofHash?: string;
  detectedUserActivity?: Record<string, any>;
  evidenceAnalysis?: ServerEvidenceAnalysis;
  delta?: Record<string, any>;
}

export interface BotAuditRecord {
  id: string;
  timestamp: string;
  platform: BotTaskPlatform;
  action: BotTaskAction;
  userHandle: string;
  targetUrl: string;
  verified: boolean;
  fraudDetected: boolean;
  reason: string;
  botProofHash?: string;
}

const BOT_AUDIT_LOG_KEY = 'ava_bot_verification_audit_log_2026';

export function getBotAuditLogs(): BotAuditRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(BOT_AUDIT_LOG_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function appendBotAuditLog(entry: BotAuditRecord) {
  if (typeof window === 'undefined') return;
  try {
    const existing = getBotAuditLogs();
    const updated = [entry, ...existing].slice(0, 200);
    localStorage.setItem(BOT_AUDIT_LOG_KEY, JSON.stringify(updated));
  } catch {}
}

function resolveUserOAuthToken(platform: BotTaskPlatform, userEmail?: string): string {
  if (platform === 'youtube') return getYouTubeOAuthToken(userEmail);
  if (platform === 'facebook') return getFacebookOAuthToken();
  return '';
}

export async function startBotTaskSession(params: {
  platform: BotTaskPlatform;
  action: BotTaskAction;
  taskId: string;
  userEmail?: string;
  userHandle: string;
  targetHandle: string;
  targetUrl: string;
  requiredSeconds?: number;
  clientStartedAt?: number;
}): Promise<TaskBotSnapshotResult> {
  const dev = getDeviceTelemetryDescriptor();
  try {
    const res = await fetch('/api/task-verify-bot', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'snapshot',
        platform: params.platform,
        action: params.action,
        taskId: params.taskId,
        userHandle: params.userHandle,
        targetHandle: params.targetHandle,
        targetUrl: params.targetUrl,
        requiredSeconds: params.requiredSeconds || 0,
        clientStartedAt: params.clientStartedAt || Date.now(),
        deviceId: dev.deviceId,
        deviceType: dev.deviceType,
        deviceLabel: dev.label,
        userOAuthToken: resolveUserOAuthToken(params.platform, params.userEmail)
      })
    });
    if (!res.ok) {
      return {
        ok: false,
        error: `🤖 Bot Kiểm Soát ${params.platform.toUpperCase()} không phản hồi (HTTP ${res.status})`
      };
    }
    return await res.json();
  } catch (e: any) {
    return {
      ok: false,
      error: e?.message || `🤖 Lỗi kết nối Bot Kiểm Soát ${params.platform.toUpperCase()}`
    };
  }
}

export async function verifyBotTaskSession(params: {
  platform: BotTaskPlatform;
  action: BotTaskAction;
  userEmail?: string;
  userHandle: string;
  performerAliases?: string[];
  targetUrl: string;
  verificationToken?: string;
  commentText?: string;
  shareDestination?: 'facebook' | 'native';
  facebookHandle?: string;
  tabLeftCount?: number;
  tabTimeSpentMs?: number;
  externalLaunchCount?: number;
  activeFocusSeconds?: number;
  humanTaps?: number;
  captchaPassed?: boolean;
  evidenceProofImage?: string;
  evidenceMeta?: EvidenceScreenshotMeta;
  clientVisionVerdict?: Record<string, any>;
  allowInAppWatch?: boolean;
  actionTelemetry?: Record<string, any>;
}): Promise<TaskBotVerifyResult> {
  if (!params.verificationToken) {
    const reason =
      '🤖 Bot Kiểm Soát: Không tìm thấy chữ ký phiên T0 từ máy chủ Bot. Vui lòng mở lại nhiệm vụ từ đầu để Bot ghi nhận T0 trước khi xác nhận!';
    appendBotAuditLog({
      id: `bot_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
      platform: params.platform,
      action: params.action,
      userHandle: params.userHandle,
      targetUrl: params.targetUrl,
      verified: false,
      fraudDetected: true,
      reason
    });
    return { verified: false, fraudDetected: true, reason };
  }

  const dev = getDeviceTelemetryDescriptor();
  try {
    const res = await fetch('/api/task-verify-bot', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'verify',
        action: params.action,
        verificationToken: params.verificationToken,
        commentText: params.commentText || '',
        performerAliases: params.performerAliases || [],
        userOAuthToken: resolveUserOAuthToken(params.platform, params.userEmail),
        facebookOAuthToken: getFacebookOAuthToken(),
        facebookHandle: params.facebookHandle || '',
        shareDestination: params.shareDestination || '',
        tabLeftCount: params.tabLeftCount ?? 0,
        tabTimeSpentMs: params.tabTimeSpentMs ?? 0,
        externalLaunchCount: params.externalLaunchCount ?? 0,
        activeFocusSeconds: params.activeFocusSeconds ?? 0,
        humanTaps: params.humanTaps ?? 0,
        captchaPassed: Boolean(params.captchaPassed),
        hasEvidenceScreenshot: Boolean(params.evidenceProofImage),
        evidenceImageDataUrl: params.evidenceProofImage || '',
        evidenceMeta: params.evidenceMeta || undefined,
        clientVisionVerdict: params.clientVisionVerdict || undefined,
        allowInAppWatch: Boolean(params.allowInAppWatch),
        actionTelemetry: {
          ...(params.actionTelemetry || {}),
          deviceId: dev.deviceId,
          deviceLabel: dev.label
        },
        deviceId: dev.deviceId,
        deviceLabel: dev.label,
        deviceType: dev.deviceType
      })
    });

    if (!res.ok) {
      const reason = `🤖 Bot Kiểm Soát ${params.platform.toUpperCase()} tạm gián đoạn (HTTP ${res.status}). Hệ thống giữ lại không cộng Xu!`;
      return { verified: false, fraudDetected: false, reason };
    }

    const result: TaskBotVerifyResult = await res.json();
    appendBotAuditLog({
      id: `bot_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
      platform: params.platform,
      action: params.action,
      userHandle: params.userHandle,
      targetUrl: params.targetUrl,
      verified: Boolean(result.verified),
      fraudDetected: Boolean(result.fraudDetected),
      reason: result.reason,
      botProofHash: result.botProofHash
    });
    return result;
  } catch {
    return {
      verified: false,
      fraudDetected: false,
      reason: '🤖 Lỗi kết nối máy chủ Bot Kiểm Soát. Tuyệt đối không cộng Xu khi chưa có xác thực từ Bot!'
    };
  }
}

export async function verifyBotBatchSession(params: {
  platform: BotTaskPlatform;
  actions: BotTaskAction[];
  userEmail?: string;
  userHandle: string;
  performerAliases?: string[];
  targetUrl: string;
  verificationToken?: string;
  commentText?: string;
  facebookHandle?: string;
  tabLeftCount?: number;
  tabTimeSpentMs?: number;
  externalLaunchCount?: number;
  activeFocusSeconds?: number;
  humanTaps?: number;
  captchaPassed?: boolean;
  evidenceProofImage?: string;
  evidenceMeta?: EvidenceScreenshotMeta;
  clientVisionVerdict?: Record<string, any>;
  allowInAppWatch?: boolean;
  actionTelemetry?: Record<string, any>;
}): Promise<TaskBotBatchVerifyResult> {
  if (!params.verificationToken) {
    return {
      verifiedAny: false,
      allVerified: false,
      tabChecked: false,
      fraudDetected: true,
      verifiedActions: [],
      failedActions: params.actions,
      results: {},
      reason: '🤖 Bot Kiểm Soát: Thiếu chữ ký phiên T0 từ máy chủ Bot. Vui lòng bấm mở nền tảng để khởi tạo T0!'
    };
  }

  const dev = getDeviceTelemetryDescriptor();
  try {
    const res = await fetch('/api/task-verify-bot', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'verify_batch',
        actions: params.actions,
        verificationToken: params.verificationToken,
        commentText: params.commentText || '',
        performerAliases: params.performerAliases || [],
        userOAuthToken: resolveUserOAuthToken(params.platform, params.userEmail),
        facebookOAuthToken: getFacebookOAuthToken(),
        facebookHandle: params.facebookHandle || '',
        shareDestination: params.actions.includes('share') ? 'facebook' : '',
        tabLeftCount: params.tabLeftCount ?? 0,
        tabTimeSpentMs: params.tabTimeSpentMs ?? 0,
        externalLaunchCount: params.externalLaunchCount ?? 0,
        activeFocusSeconds: params.activeFocusSeconds ?? 0,
        humanTaps: params.humanTaps ?? 0,
        captchaPassed: Boolean(params.captchaPassed),
        hasEvidenceScreenshot: Boolean(params.evidenceProofImage),
        evidenceImageDataUrl: params.evidenceProofImage || '',
        evidenceMeta: params.evidenceMeta || undefined,
        clientVisionVerdict: params.clientVisionVerdict || undefined,
        allowInAppWatch: Boolean(params.allowInAppWatch),
        actionTelemetry: {
          ...(params.actionTelemetry || {}),
          deviceId: dev.deviceId,
          deviceLabel: dev.label
        },
        deviceId: dev.deviceId,
        deviceLabel: dev.label,
        deviceType: dev.deviceType
      })
    });

    if (!res.ok) {
      return {
        verifiedAny: false,
        allVerified: false,
        tabChecked: false,
        verifiedActions: [],
        failedActions: params.actions,
        results: {},
        reason: `🤖 Bot Kiểm Soát ${params.platform.toUpperCase()} tạm gián đoạn (HTTP ${res.status}).`
      };
    }

    const result: TaskBotBatchVerifyResult = await res.json();
    (result.verifiedActions || []).forEach((act) => {
      const sub = result.results?.[act];
      appendBotAuditLog({
        id: `bot_batch_${Date.now()}_${act}_${Math.random().toString(36).slice(2, 5)}`,
        timestamp: new Date().toISOString(),
        platform: params.platform,
        action: act as BotTaskAction,
        userHandle: params.userHandle,
        targetUrl: params.targetUrl,
        verified: Boolean(sub?.verified),
        fraudDetected: Boolean(sub?.fraudDetected),
        reason: sub?.reason || result.reason,
        botProofHash: sub?.botProofHash
      });
    });
    return result;
  } catch {
    return {
      verifiedAny: false,
      allVerified: false,
      tabChecked: false,
      verifiedActions: [],
      failedActions: params.actions,
      results: {},
      reason: '🤖 Lỗi kết nối máy chủ Bot Kiểm Soát khi đối soát đa nhiệm vụ.'
    };
  }
}

export interface BotRetentionAuditResult {
  ok: boolean;
  breachDetected: boolean;
  droppedCount?: number;
  currentFollowingCount?: number | null;
  expectedMinFollowing?: number;
  breachedTargets?: string[];
  breachedLikeTargets?: string[];
  reason: string;
}

export async function auditBotFollowRetention(params: {
  platform: BotTaskPlatform;
  userEmail?: string;
  userHandle: string;
  expectedMinFollowing: number;
  activeFollowTargets?: string[];
  activeLikeTargets?: string[];
}): Promise<BotRetentionAuditResult> {
  try {
    const res = await fetch('/api/task-verify-bot', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'audit_retention',
        platform: params.platform,
        userHandle: params.userHandle,
        expectedMinFollowing: params.expectedMinFollowing,
        activeFollowTargets: params.activeFollowTargets || [],
        activeLikeTargets: params.activeLikeTargets || [],
        userOAuthToken: resolveUserOAuthToken(params.platform, params.userEmail)
      })
    });
    if (!res.ok) {
      return { ok: false, breachDetected: false, reason: `HTTP ${res.status}` };
    }
    const result: BotRetentionAuditResult = await res.json();
    if (result.breachDetected) {
      appendBotAuditLog({
        id: `bot_audit_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toISOString(),
        platform: params.platform,
        action: 'follow',
        userHandle: params.userHandle,
        targetUrl: (params.activeFollowTargets || []).join(', '),
        verified: false,
        fraudDetected: true,
        reason: result.reason
      });
    }
    return result;
  } catch {
    return { ok: false, breachDetected: false, reason: 'Không kết nối được máy chủ hậu kiểm.' };
  }
}
