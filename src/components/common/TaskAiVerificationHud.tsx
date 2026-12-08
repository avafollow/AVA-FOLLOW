import React, { useState } from 'react';
import {
  Clock,
  PauseCircle,
  Play,
  ShieldCheck,
  CheckCircle2,
  Bot,
  ExternalLink,
  RefreshCw,
  Sparkles,
  X,
  Image as ImageIcon,
  Trash2
} from 'lucide-react';
import {
  DualAiConsensusResult,
  DualAiBatchResult,
  LiveTargetActionStatus
} from '../../services/aiVerificationAgent';
import { prepareEvidenceScreenshot, PreparedEvidenceScreenshot } from '../../services/evidenceScreenshotService';
import { formatCountdown } from '../../services/antiFraudEngine';

export interface StoppedTimerFrameProps {
  visible: boolean;
  frozenSecondsLeft: number;
  elapsedActiveSeconds: number;
  pauseReason: string;
  onResume?: () => void;
  actionLabel?: string;
}

/**
 * High-contrast floating frame shown whenever the task/watch/live clock stops or pauses.
 */
export const StoppedTimerFrame: React.FC<StoppedTimerFrameProps> = ({
  visible,
  frozenSecondsLeft,
  elapsedActiveSeconds,
  pauseReason,
  onResume,
  actionLabel = 'Tiếp tục chạy đồng hồ'
}) => {
  if (!visible) return null;

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className="mx-3 p-3.5 rounded-2xl bg-[#1A1006]/95 border-2 border-amber-400/90 shadow-[0_0_28px_rgba(251,191,36,0.35)] backdrop-blur-xl text-left space-y-2 animate-in fade-in duration-200"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="p-1.5 rounded-xl bg-amber-500/20 text-amber-300 border border-amber-400/40 shrink-0">
            <PauseCircle className="w-4 h-4 animate-pulse" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-black text-amber-300 font-display uppercase tracking-wide truncate">
              ⏸️ KHUNG THỜI GIAN ĐANG DỪNG
            </div>
            <div className="text-[10px] font-mono text-amber-100/90 truncate">
              {pauseReason}
            </div>
          </div>
        </div>
        <div className="px-2.5 py-1 rounded-xl bg-black/70 border border-amber-400/50 text-right shrink-0 font-mono">
          <div className="text-xs font-black text-amber-300">
            Dừng tại: {frozenSecondsLeft}s
          </div>
          <div className="text-[9px] text-slate-300">
            Đã chạy: {elapsedActiveSeconds}s
          </div>
        </div>
      </div>

      {onResume && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onResume();
          }}
          className="w-full py-2 px-3 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 hover:brightness-110 text-slate-950 font-black text-xs font-mono flex items-center justify-center gap-1.5 shadow-lg cursor-pointer active:scale-[0.98]"
        >
          <Play className="w-3.5 h-3.5 fill-slate-950" />
          <span>{actionLabel}</span>
        </button>
      )}
    </div>
  );
};

export interface LiveChannelStatusPillsProps {
  platform: string;
  status: LiveTargetActionStatus;
  compact?: boolean;
}

/**
 * Displays live per-channel & per-video completion state synced across AI Agent, Bot & Platform.
 */
export const LiveChannelStatusPills: React.FC<LiveChannelStatusPillsProps> = ({
  platform,
  status,
  compact = false
}) => {
  const followLabel =
    platform === 'youtube' ? 'Đăng Ký' : platform === 'facebook' ? 'Theo Dõi' : 'Follow';
  const likeLabel = platform === 'tiktok' ? 'Thả Tim' : 'Thích';

  const pills = [
    { key: 'follow', label: followLabel, done: status.followed },
    { key: 'like', label: likeLabel, done: status.liked },
    { key: 'comment', label: 'Bình Luận', done: status.commented },
    ...(platform !== 'youtube' ? [{ key: 'share', label: 'Chia Sẻ', done: status.shared }] : [])
  ];

  return (
    <div
      className={`flex flex-wrap items-center gap-1 font-mono ${compact ? 'text-[9px]' : 'text-[10px]'}`}
      title={`Nguồn đối soát: ${status.sourceLabel}`}
    >
      {pills.map((p) => (
        <span
          key={p.key}
          className={`px-2 py-0.5 rounded-full border font-bold inline-flex items-center gap-1 transition-colors ${
            p.done
              ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/45'
              : 'bg-black/60 text-slate-300 border-white/15'
          }`}
        >
          <span>{p.done ? '✓ Đã' : '○ Chưa'}</span>
          <span>{p.label}</span>
        </span>
      ))}
    </div>
  );
};

export interface DualAiBatchActionPill {
  key: 'follow' | 'like' | 'comment' | 'share' | 'watch' | 'livestream';
  label: string;
  reward: number;
  done: boolean;
}

export interface DualAiVerificationOverlayProps {
  platformDisplayName: string;
  actionLabel: string;
  coinsToEarn: number;
  targetUrl: string;
  countdownMs: number;
  elapsedSec: number;
  awaySec: number;
  visitCount: number;
  tabSwitchCount?: number;
  needsRedoTabSwitch?: boolean;
  reconcileWaitSec?: number;
  isVerifying: boolean;
  consensus: DualAiConsensusResult | null;
  batchReport?: DualAiBatchResult | null;
  batchActions?: DualAiBatchActionPill[];
  statusHint?: string;
  isAccountConnected?: boolean;
  performerAccountLabel?: string;
  performerEmail?: string;
  evidenceProofImage?: string | null;
  onAttachEvidence?: (dataUrl: string, meta?: PreparedEvidenceScreenshot) => void;
  onClearEvidence?: () => void;
  onReopenTarget: (openedByLink?: boolean) => void;
  onRunReconcile: () => void;
  onRunBatchReconcile?: () => void;
  onClaimVerifiedReward: () => void;
  onClaimBatchRewards?: () => void;
  onReconnectPlatform?: () => void;
  onCancel: () => void;
}

/**
 * Dual AI Agent + Bot verification card.
 * Enforces:
 * 1. Hiding "Xác nhận đã làm nhiệm vụ" until user actually switches tab to the platform & meets platform time.
 * 2. Showing a fast reconciliation wait message when confirming.
 * 3. Hiding "+Xu" reward until Bot + AI Agent #1 + AI Agent #2 + Platform API all approve.
 * 4. Requiring redo on platform if verification fails.
 */
export const DualAiVerificationOverlay: React.FC<DualAiVerificationOverlayProps> = ({
  platformDisplayName,
  actionLabel,
  coinsToEarn,
  targetUrl,
  countdownMs,
  elapsedSec,
  awaySec,
  visitCount,
  tabSwitchCount,
  needsRedoTabSwitch = false,
  reconcileWaitSec = 0,
  isVerifying,
  consensus,
  batchReport = null,
  batchActions,
  statusHint,
  isAccountConnected = true,
  performerAccountLabel,
  performerEmail,
  evidenceProofImage,
  onAttachEvidence,
  onClearEvidence,
  onReopenTarget,
  onRunReconcile,
  onRunBatchReconcile,
  onClaimVerifiedReward,
  onClaimBatchRewards,
  onReconnectPlatform,
  onCancel
}) => {
  const [evidenceError, setEvidenceError] = useState<string | null>(null);
  const [isProcessingImage, setIsProcessingImage] = useState(false);
  const isBatchMode = Boolean((batchActions && batchActions.length > 1) || batchReport);
  const isApproved = Boolean(consensus?.consensusApproved || batchReport?.allVerified);
  const isPartialBatchApproved = Boolean(batchReport?.verifiedAny && !batchReport?.allVerified);
  const hasFailedConsensus = Boolean(
    (consensus && !consensus.consensusApproved) ||
    (batchReport && !batchReport.verifiedAny)
  );
  const realTabSwitches = tabSwitchCount !== undefined ? tabSwitchCount : visitCount;
  const hasSwitchedToPlatform = realTabSwitches >= 1;
  const isPlatformTimeMet = countdownMs <= 0;
  const canShowConfirmButton = hasSwitchedToPlatform && isPlatformTimeMet && !needsRedoTabSwitch;

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className="mx-2 mb-2 p-3.5 sm:p-4 rounded-3xl bg-gradient-to-b from-[#0C1426] to-[#060912] border-2 border-cyan-400/65 shadow-[0_0_36px_rgba(34,211,238,0.28)] backdrop-blur-xl space-y-2.5 text-left animate-in slide-in-from-bottom duration-200"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div
            className={`p-2 rounded-xl border shrink-0 ${
              isApproved
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/50'
                : hasFailedConsensus
                  ? 'bg-rose-500/20 text-rose-300 border-rose-400/50'
                  : 'bg-cyan-500/15 text-cyan-300 border-cyan-400/40 animate-pulse'
            }`}
          >
            {isApproved ? <ShieldCheck className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
          </div>
          <div className="min-w-0">
            <div className="text-xs sm:text-sm font-black text-white font-display flex items-center gap-1.5 flex-wrap">
              <span>
                {isApproved
                  ? `✅ Đối Soát Thành Công — Đã Xác Nhận!`
                  : isVerifying
                    ? `⚡ Chờ ${reconcileWaitSec > 0 ? `${reconcileWaitSec}s` : 'giây lát'} — AI Agent #1, #2 & Bot Đang Đối Soát...`
                    : hasFailedConsensus
                      ? `⚠️ Chưa Ghi Nhận Hoàn Thành Trên ${platformDisplayName}`
                      : !hasSwitchedToPlatform
                        ? `↗️ Vui Lòng Chuyển Sang Tab ${platformDisplayName}`
                        : countdownMs > 0
                          ? `⏱️ Đang Tính Thời Gian Trên ${platformDisplayName}`
                          : `✅ Đã Đủ Thời Gian Trên ${platformDisplayName} — Bấm Xác Nhận!`}
              </span>
            </div>
            <div className="text-[10px] text-slate-300 font-mono truncate">{actionLabel}</div>
            {performerAccountLabel && (
              <div className="text-[9px] text-emerald-300 font-mono truncate flex items-center gap-1 mt-0.5">
                <span>🔒 Đúng TK kết nối: <strong>{performerAccountLabel}</strong></span>
                {performerEmail ? <span className="text-slate-400">({performerEmail})</span> : null}
              </div>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={onCancel}
          className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-slate-400 hover:text-white cursor-pointer shrink-0"
          title="Đóng"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Live Standard Wall-Clock Platform Timer & Tab-Switch Telemetry */}
      <div className="grid grid-cols-3 gap-1.5 p-2 rounded-2xl bg-black/55 border border-white/10 font-mono text-[10px] text-center">
        <div>
          <div className="text-slate-400">Giờ trên {platformDisplayName}</div>
          <div className={`font-black ${!hasSwitchedToPlatform ? 'text-rose-400' : countdownMs > 0 ? 'text-amber-300' : 'text-emerald-300'}`}>
            {!hasSwitchedToPlatform
              ? '0s (Chờ chuyển tab)'
              : countdownMs > 0
                ? `${awaySec}s (Còn ${formatCountdown(countdownMs)})`
                : `Đạt (${awaySec}s)`}
          </div>
        </div>
        <div>
          <div className="text-slate-400">Chuyển Tab</div>
          <div className={`font-black ${hasSwitchedToPlatform ? 'text-cyan-300' : 'text-rose-400'}`}>
            {hasSwitchedToPlatform ? `✓ ${realTabSwitches} lượt (${elapsedSec}s)` : '✗ Chưa chuyển'}
          </div>
        </div>
        <div>
          <div className="text-slate-400">Số Xu Nhận</div>
          <div className={`font-black ${isApproved ? 'text-neonGold' : 'text-slate-400'}`}>
            {isApproved ? `+${coinsToEarn.toLocaleString()} Xu ✓` : `+${coinsToEarn.toLocaleString()} 🔒`}
          </div>
        </div>
      </div>

      {/* Live 3-Step AI Process Audit Strip */}
      <div className="flex items-center justify-between gap-1 px-2 py-1 rounded-xl bg-white/[0.04] border border-white/10 text-[9px] font-mono">
        <span className="text-emerald-300 font-bold truncate">① {platformDisplayName} OK</span>
        <span className="text-slate-600">→</span>
        <span className={hasSwitchedToPlatform ? 'text-cyan-300 font-bold truncate' : 'text-amber-300 font-bold truncate'}>
          {hasSwitchedToPlatform ? '② Đã mở nền tảng' : '② Chờ mở tab'}
        </span>
        <span className="text-slate-600">→</span>
        <span className={isApproved ? 'text-emerald-300 font-bold truncate' : isVerifying ? 'text-cyan-300 font-bold truncate' : 'text-slate-300 font-bold truncate'}>
          {isApproved ? '③ API & AI OK' : isVerifying ? '③ Đang đối soát' : '③ Chờ xác nhận'}
        </span>
      </div>

      {/* Multi-Task Batch Status Checklist (Follow • Tim • Comment • Share) */}
      {isBatchMode && batchActions && batchActions.length > 0 && (
        <div className="p-2 rounded-2xl bg-black/50 border border-cyan-500/30 space-y-1.5 text-[10px] font-mono">
          <div className="flex items-center justify-between text-cyan-300 font-bold">
            <span>⚡ ĐỐI SOÁT ĐỒNG BỘ {batchActions.length} NHIỆM VỤ</span>
            <span className="text-[9px] text-slate-400">
              {batchReport
                ? `${batchReport.verifiedActions.length}/${batchActions.length} đạt`
                : 'Làm cùng lúc → Bấm Xác Nhận'}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-1">
            {batchActions.map((item) => {
              const out = batchReport?.actionOutcomes?.[item.key];
              const isOk = Boolean(item.done || out?.passed);
              const isFail = Boolean(out && !out.passed && !item.done);
              return (
                <div
                  key={item.key}
                  className={`px-2 py-1 rounded-xl border flex items-center justify-between gap-1 ${
                    isOk
                      ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                      : isFail
                        ? 'bg-rose-500/15 border-rose-400/40 text-rose-200'
                        : 'bg-white/[0.04] border-white/15 text-slate-200'
                  }`}
                  title={out?.reason || item.label}
                >
                  <span className="truncate font-bold">
                    {isOk ? '✅' : isFail ? '⚠️' : '○'} {item.label}
                  </span>
                  <span className="shrink-0 text-[9px] font-black">
                    +{item.reward}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Dual AI Agents + Bot Consensus Breakdown */}
      {(consensus || batchReport) && (
        <div className={`space-y-1 p-2.5 rounded-2xl border text-[10px] font-mono ${
          (isApproved || isPartialBatchApproved)
            ? 'bg-emerald-950/35 border-emerald-500/40'
            : 'bg-rose-950/35 border-rose-500/50'
        }`}>
          {(() => {
            const activeA1 = consensus?.agent1 || batchReport?.agent1;
            const activeA2 = consensus?.agent2 || batchReport?.agent2;
            const activeHash = consensus?.consensusHash || (batchReport?.verifiedActions?.length ? `AI2_BATCH_${batchReport.verifiedActions.join('_').toUpperCase()}` : '');
            const activeReauth = Boolean(
              consensus?.botVerdict?.oauthTokenExpired ||
              (!isAccountConnected && (consensus?.needsOAuthReauth || consensus?.oauthRecommended || batchReport?.oauthRecommended)) ||
              (consensus?.needsOAuthReauth && consensus?.oauthRecommended)
            );
            const activeTelemetry = (consensus?.detectedUserActivity || batchReport?.detectedUserActivity) as any;
            const telemetryBtn = activeTelemetry?.buttonClicked || 'Nhiệm vụ';
            const telemetryAway = Number.isFinite(activeTelemetry?.awaySeconds) ? `${activeTelemetry.awaySeconds}s` : '—';
            const telemetryWatch = Number.isFinite(activeTelemetry?.watchSeconds) && activeTelemetry.watchSeconds > 0 ? ` • Xem ${activeTelemetry.watchSeconds}s` : '';
            const telemetryDevice = activeTelemetry?.deviceLabel ? ` • ${activeTelemetry.deviceLabel}` : '';
            const telemetryOpened = activeTelemetry?.openedChannelVideo !== undefined
              ? (activeTelemetry.openedChannelVideo ? ' • Mở đích: Có ✓' : ' • Mở đích: Chưa')
              : '';
            const telemetryPerformer = activeTelemetry?.performerAccount || performerAccountLabel || '';
            const telemetryFullVideo = activeTelemetry?.requiredWatchSec > 0
              ? (activeTelemetry?.completedFullVideo ? ' • Đã xem đủ video ✓' : ` • Mới ${activeTelemetry?.watchCompletionPercent ?? 0}% video`)
              : '';
            const telemetryTabState = hasSwitchedToPlatform || activeTelemetry?.tabSwitched ? `Đã sang ${platformDisplayName}` : `Chưa sang ${platformDisplayName}`;
            return (
              <>
                <div className="mb-1 px-2 py-1 rounded-lg bg-slate-900/80 border border-cyan-500/30 text-[10px] text-cyan-200 flex items-center justify-between gap-2 flex-wrap">
                  <span>
                    📡 <strong>Giám sát thiết bị thực:</strong> {telemetryPerformer ? `[${telemetryPerformer}] • ` : ''}Nút &quot;{telemetryBtn}&quot;{telemetryOpened} • {telemetryTabState} ({telemetryAway}{telemetryWatch}{telemetryFullVideo}){telemetryDevice}
                  </span>
                </div>
                {activeA1 && (
                  <div className={`flex items-start gap-1.5 ${activeA1.passed ? 'text-emerald-300' : 'text-amber-300'}`}>
                    <span className="shrink-0">{activeA1.passed ? '✅' : '⚠️'}</span>
                    <span>
                      <strong>AI Agent #1:</strong> {activeA1.summary}
                    </span>
                  </div>
                )}
                {activeA2 && (
                  <div className={`flex items-start gap-1.5 ${activeA2.passed ? 'text-cyan-300' : 'text-rose-300'}`}>
                    <span className="shrink-0">{activeA2.passed ? '✅' : '❌'}</span>
                    <span>
                      <strong>AI Agent #2:</strong> {activeA2.summary}
                    </span>
                  </div>
                )}
                {!isApproved && (
                  <div className="pt-1 border-t border-white/10 text-amber-200 font-bold">
                    👉 Yêu cầu: {isPartialBatchApproved ? 'Nhận phần Xu đã xác nhận hoặc vào lại nền tảng làm nốt phần còn thiếu!' : `Bấm nút bên dưới để vào lại ${platformDisplayName} làm đúng nhiệm vụ trên kênh/video, sau đó bấm xác nhận lại!`}
                  </div>
                )}
                {activeReauth && onReconnectPlatform && !isApproved && (
                  <button
                    type="button"
                    onClick={onReconnectPlatform}
                    className="mt-1.5 w-full py-2 px-3 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 hover:brightness-110 text-slate-950 font-black text-[11px] flex items-center justify-center gap-1.5 shadow-md cursor-pointer"
                  >
                    <span>🔑 Cấp Quyền / Kết Nối Lại {platformDisplayName} OAuth</span>
                  </button>
                )}
                {activeHash && (
                  <div className="text-[9px] text-slate-400 pt-0.5 border-t border-white/5 truncate">
                    🔐 Mã đối soát lưu vĩnh viễn: {activeHash}
                  </div>
                )}
              </>
            );
          })()}
        </div>
      )}

      {!consensus && (statusHint || !hasSwitchedToPlatform || countdownMs > 0) && (
        <div className={`p-2 rounded-xl border text-[10px] font-mono leading-relaxed ${
          !hasSwitchedToPlatform
            ? 'bg-rose-500/10 border-rose-400/40 text-rose-200'
            : 'bg-amber-500/10 border-amber-400/35 text-amber-200'
        }`}>
          {!hasSwitchedToPlatform
            ? `⚠️ Bạn vẫn đang ở trên Feed! Thời gian chỉ bắt đầu tính khi bạn bấm mở và chuyển sang tab ${platformDisplayName}. Chưa chuyển tab sẽ KHÔNG hiển thị nút xác nhận!`
            : countdownMs > 0
              ? `⏱️ Bạn mới ở trên ${platformDisplayName} được ${awaySec}s (cần thêm ${formatCountdown(countdownMs)}). Hãy quay lại tab ${platformDisplayName} thao tác đủ rồi quay về để hiện nút Xác Nhận!`
              : statusHint}
        </div>
      )}

      {/* Reopen & Evidence row */}
      {!isApproved && (
        <div className="flex items-center justify-between gap-2 text-[10px] font-mono pt-0.5">
          <a
            href={targetUrl || '#'}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => {
              const hasHttp = Boolean(targetUrl && /^https?:\/\//i.test(targetUrl));
              if (!hasHttp) {
                e.preventDefault();
              }
              onReopenTarget(hasHttp);
            }}
            className="text-amber-300 hover:text-amber-200 font-bold underline flex items-center gap-1 cursor-pointer"
          >
            <ExternalLink className="w-3 h-3" />
            <span>Mở lại {platformDisplayName}</span>
          </a>

          {onAttachEvidence && (
            <label className="text-cyan-300 hover:text-cyan-200 underline cursor-pointer flex items-center gap-1">
              <input
                type="file"
                accept="image/png,image/jpeg,image/jpg,image/webp"
                className="hidden"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  e.currentTarget.value = '';
                  if (!f) return;
                  setEvidenceError(null);
                  setIsProcessingImage(true);
                  try {
                    const prepared = await prepareEvidenceScreenshot(f);
                    onAttachEvidence(prepared.dataUrl, prepared);
                  } catch (err: any) {
                    setEvidenceError(err?.message || 'Ảnh chụp không hợp lệ.');
                  } finally {
                    setIsProcessingImage(false);
                  }
                }}
              />
              <ImageIcon className="w-3 h-3 shrink-0" />
              <span>
                {isProcessingImage
                  ? '⏳ Đang phân tích ảnh...'
                  : evidenceProofImage
                    ? '✅ Đổi ảnh bằng chứng'
                    : '📷 Tải ảnh đã làm NV (AI soi ảnh)'}
              </span>
            </label>
          )}
        </div>
      )}

      {evidenceError && !isApproved && (
        <div className="px-2.5 py-1.5 rounded-xl bg-rose-500/15 border border-rose-400/40 text-rose-200 text-[10px] font-mono">
          ⚠️ {evidenceError}
        </div>
      )}

      {evidenceProofImage && !isApproved && (
        <div className="p-2 rounded-xl bg-black/55 border border-cyan-500/35 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <img
              src={evidenceProofImage}
              alt="Bằng chứng chụp màn hình"
              className="w-10 h-10 rounded-lg object-cover border border-cyan-400/50 shrink-0"
            />
            <div className="min-w-0 text-[10px] font-mono">
              <div className="text-cyan-300 font-bold truncate">🔍 Đã nạp ảnh cho AI Vision &amp; Bot đối soát</div>
              <div className="text-slate-400 truncate">Chống trùng lặp SHA-256 • Kiểm tra UI {platformDisplayName}</div>
            </div>
          </div>
          {onClearEvidence && (
            <button
              type="button"
              onClick={() => {
                setEvidenceError(null);
                onClearEvidence();
              }}
              className="p-1.5 rounded-lg bg-white/5 hover:bg-rose-500/20 text-slate-400 hover:text-rose-300 cursor-pointer shrink-0"
              title="Gỡ ảnh đính kèm"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}

      {/* Primary Action Gate:
          1. Not switched tab OR time not met OR failed & needs redo -> ONLY show Open/Redo Platform button (HIDE Confirm & HIDE Xu!)
          2. Switched tab & time met & not verifying -> show "XÁC NHẬN ĐÃ LÀM NHIỆM VỤ" (plus optional Batch Sync button if multiple unlocked actions)
          3. Verifying -> show "Vui lòng chờ Xs để đối soát..." (HIDE Xu!)
          4. Approved -> NOW show "+XXX Xu" & Claim button! */}
      <div className="flex flex-col gap-1.5">
        {(isApproved || isPartialBatchApproved) ? (
          <button
            type="button"
            onClick={batchReport ? (onClaimBatchRewards || onClaimVerifiedReward) : onClaimVerifiedReward}
            className="w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-emerald-500 via-teal-400 to-cyan-400 hover:brightness-110 text-slate-950 font-black text-xs sm:text-sm font-display uppercase tracking-wide flex items-center justify-center gap-2 shadow-[0_0_24px_rgba(16,185,129,0.5)] cursor-pointer active:scale-[0.98]"
          >
            <Sparkles className="w-4 h-4" />
            <span>
              🎉 ĐỐI SOÁT OK → NHẬN +{(batchReport ? batchReport.totalCoinsUnlocked : coinsToEarn).toLocaleString()} XU
            </span>
            <CheckCircle2 className="w-4 h-4" />
          </button>
        ) : isVerifying ? (
          <button
            type="button"
            disabled
            className="w-full py-2.5 px-4 rounded-2xl font-black text-xs flex items-center justify-center gap-2 bg-cyan-950/90 text-cyan-200 border border-cyan-400/50 cursor-wait"
          >
            <RefreshCw className="w-3.5 h-3.5 animate-spin text-cyan-300" />
            <span>
              ⏳ Chờ {reconcileWaitSec > 0 ? `${reconcileWaitSec}s ` : ''}— Bot, AI Agent #1, #2 &amp; {platformDisplayName} đang đối soát...
            </span>
          </button>
        ) : canShowConfirmButton ? (
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={onRunBatchReconcile || onRunReconcile}
              className="flex-1 py-2.5 px-4 rounded-2xl font-black text-xs flex items-center justify-center gap-2 transition-all cursor-pointer bg-gradient-to-r from-cyan-500 to-blue-600 hover:brightness-110 text-white shadow-lg active:scale-[0.98]"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>
                {isBatchMode && onRunBatchReconcile
                  ? `✅ Xác Nhận & Đối Soát Tất Cả (${batchActions?.length || 3} NV)`
                  : '✅ Xác Nhận Đã Làm Nhiệm Vụ'}
              </span>
            </button>
          </div>
        ) : (
          <a
            href={targetUrl || '#'}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => {
              const hasHttp = Boolean(targetUrl && /^https?:\/\//i.test(targetUrl));
              if (!hasHttp) {
                e.preventDefault();
              }
              onReopenTarget(hasHttp);
            }}
            className="w-full py-2.5 px-4 rounded-2xl font-black text-xs flex items-center justify-center gap-2 transition-all cursor-pointer bg-gradient-to-r from-amber-500 to-orange-600 hover:brightness-110 text-slate-950 shadow-lg active:scale-[0.98]"
          >
            <ExternalLink className="w-4 h-4" />
            <span>
              {hasFailedConsensus
                ? `🔄 Vào ${platformDisplayName} Làm Lại Nhiệm Vụ`
                : !hasSwitchedToPlatform
                  ? `🚀 Mở & Chuyển Sang Tab ${platformDisplayName} Để Tính Giờ`
                  : `↗️ Quay Lại ${platformDisplayName} (Còn ${formatCountdown(countdownMs)})`}
            </span>
          </a>
        )}
      </div>

      {targetUrl && (
        <div className="text-[9px] font-mono text-slate-500 truncate text-center">
          🔗 Đích đối soát: {targetUrl.replace(/^https?:\/\//, '')}
        </div>
      )}
    </div>
  );
};
