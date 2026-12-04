import React, { useState, useMemo } from 'react';
import { Play, Radio, Eye, Sparkles } from 'lucide-react';
import { parseMediaUrl, getTikTokAvatar } from '../../data/videoSources';

interface SmartMediaThumbnailProps {
  targetUrl?: string;
  videoPreviewUrl?: string;
  channelAvatar?: string;
  channelHandle?: string;
  isLive?: boolean;
  className?: string;
  badgeText?: string;
  showPlayIcon?: boolean;
  viewersCount?: number;
  isBoosted?: boolean;
}

const SmartMediaThumbnailInner: React.FC<SmartMediaThumbnailProps> = ({
  targetUrl = '',
  videoPreviewUrl = '',
  channelAvatar = '',
  channelHandle = '',
  isLive = false,
  className = '',
  badgeText,
  showPlayIcon = true,
  viewersCount,
  isBoosted = false
}) => {
  const mediaInfo = useMemo(
    () => parseMediaUrl(targetUrl || videoPreviewUrl, channelHandle),
    [targetUrl, videoPreviewUrl, channelHandle]
  );
  const effectiveIsLive = isLive === true;
  const [hasMediaError, setHasMediaError] = useState(false);

  // 1. YouTube thumbnail (siêu nhẹ, không tạo bộ giải mã video)
  const youtubeThumbnail = mediaInfo.youtubeId
    ? `https://img.youtube.com/vi/${mediaInfo.youtubeId}/hqdefault.jpg`
    : null;

  // 2. Ảnh poster/avatar thật của kênh (Chặn URL lookaside.fbsbx.com bị Facebook chặn hotlink & tuyệt đối không render src="")
  const fallbackAvatar = useMemo(() => {
    const raw = (channelAvatar || '').trim();
    const isBrokenFbHotlink = /lookaside\.fbsbx\.com/i.test(raw);
    if (raw && !isBrokenFbHotlink) return raw;
    const generated = getTikTokAvatar(channelHandle);
    if (generated && generated.trim()) return generated;
    const clean = (channelHandle || '').replace(/^@+/, '').trim() || 'AVA';
    return `https://ui-avatars.com/api/?name=${encodeURIComponent(clean)}&background=0f172a&color=38bdf8&bold=true`;
  }, [channelAvatar, channelHandle]);

  const imageSrc = (!hasMediaError && youtubeThumbnail ? youtubeThumbnail : fallbackAvatar) || `https://ui-avatars.com/api/?name=AVA&background=0f172a&color=38bdf8&bold=true`;

  return (
    <div className={`relative overflow-hidden bg-slate-950 select-none group/thumb ${className}`}>
      {/* Lightweight Lazy-Loaded Image Poster (0 GPU video decoders!) */}
      <img
        src={imageSrc}
        alt=""
        loading="lazy"
        decoding="async"
        className="w-full h-full object-cover group-hover/thumb:scale-105 transition-transform duration-300 opacity-90"
        onError={(e) => {
          if (youtubeThumbnail && !hasMediaError) {
            setHasMediaError(true);
            return;
          }
          const clean = (channelHandle || '').replace(/^@+/, '');
          const fallbackUi = `https://ui-avatars.com/api/?name=${encodeURIComponent(clean || 'AVA')}&background=0f172a&color=38bdf8&bold=true`;
          if (e.currentTarget.src !== fallbackUi) {
            e.currentTarget.src = fallbackUi;
          }
        }}
      />

      {/* Dark gradient vignette overlay */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent pointer-events-none" />

      {/* Livestream Badge (Lightweight static dot, no heavy animate-ping repaint) */}
      {effectiveIsLive ? (
        <>
          <div className="absolute top-1.5 left-1.5 z-10 flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-rose-600 border border-rose-400/50 text-white font-mono text-[8px] font-black shadow">
            <span className="w-1.5 h-1.5 rounded-full bg-white" />
            <span>LIVE</span>
          </div>
          {viewersCount && (
            <div className="absolute top-1.5 right-1.5 z-10 flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-black/80 border border-white/15 text-white/95 font-mono text-[8px] font-bold">
              <Eye className="w-2.5 h-2.5 text-rose-400" />
              <span>{viewersCount.toLocaleString()}</span>
            </div>
          )}
        </>
      ) : (
        badgeText && (
          <div className="absolute top-1.5 left-1.5 z-10 px-1.5 py-0.5 rounded-md bg-black/80 border border-cyan-400/40 text-cyan-300 font-mono text-[8px] font-bold">
            {badgeText}
          </div>
        )
      )}

      {/* TOP 1 / Boosted Banner */}
      {isBoosted && (
        <div className="absolute top-1.5 right-1.5 z-10 px-1.5 py-0.5 rounded-md bg-gradient-to-r from-amber-500 to-rose-600 text-white font-mono text-[8px] font-black shadow flex items-center gap-0.5">
          <Sparkles className="w-2.5 h-2.5 text-yellow-200" />
          <span>TOP 1</span>
        </div>
      )}

      {/* Center Play Button for Videos */}
      {showPlayIcon && !effectiveIsLive && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="w-7 h-7 rounded-full bg-cyan-500/90 text-black flex items-center justify-center shadow-md group-hover/thumb:scale-110 transition-transform">
            <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
          </div>
        </div>
      )}

      {/* Center Live Icon */}
      {effectiveIsLive && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="w-8 h-8 rounded-full bg-rose-600/35 border border-rose-500/60 flex items-center justify-center shadow">
            <Radio className="w-4 h-4 text-rose-300" />
          </div>
        </div>
      )}
    </div>
  );
};

export const SmartMediaThumbnail = React.memo(SmartMediaThumbnailInner);
