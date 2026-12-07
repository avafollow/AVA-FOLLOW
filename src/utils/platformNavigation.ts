import { parseMediaUrl } from '../data/videoSources';

export type ExternalSocialPlatform = 'tiktok' | 'youtube' | 'facebook';

export function normalizeExternalPlatformUrl(rawUrl?: string): string {
  const clean = String(rawUrl || '').trim();
  if (!clean) return '';
  if (/^https?:\/\//i.test(clean)) return clean;
  if (/^[a-z0-9.-]+\.[a-z]{2,}/i.test(clean)) return `https://${clean}`;
  return '';
}

function cleanHandleForUrl(handle?: string): string {
  return String(handle || '')
    .trim()
    .replace(/^@+/, '')
    .replace(/\s+/g, '');
}

function isUsableHandleSlug(slug: string): boolean {
  if (!slug || slug.length < 2) return false;
  const low = slug.toLowerCase();
  return (
    !low.includes('chua_ket_noi') &&
    !low.includes('chưa_kết_nối') &&
    low !== 'user' &&
    low !== 'creator' &&
    /^[a-zA-Z0-9._-]+$/.test(slug)
  );
}

/**
 * Resolves the exact platform URL to open in a real browser tab/app
 * when the user clicks Follow / Subscribe, Like, Comment, Share, or Watch.
 */
export function resolvePlatformActionUrl(params: {
  platform: ExternalSocialPlatform;
  action?: string;
  targetUrl?: string;
  channelHandle?: string;
}): string {
  const normUrl = normalizeExternalPlatformUrl(params.targetUrl);
  const lowUrl = normUrl.toLowerCase();
  const slug = cleanHandleForUrl(params.channelHandle);
  const parsed = parseMediaUrl(normUrl || '', params.channelHandle);

  if (params.platform === 'youtube') {
    if (normUrl && (lowUrl.includes('youtube.com/') || lowUrl.includes('youtu.be/'))) {
      return normUrl;
    }
    if ((params.action === 'like' || params.action === 'comment' || params.action === 'watch') && parsed.isYouTube && parsed.youtubeId) {
      return `https://www.youtube.com/watch?v=${parsed.youtubeId}`;
    }
    if (isUsableHandleSlug(slug)) {
      return `https://www.youtube.com/@${slug}`;
    }
    return normUrl || 'https://www.youtube.com';
  }

  if (params.platform === 'facebook') {
    if (normUrl && (lowUrl.includes('facebook.com/') || lowUrl.includes('fb.watch/') || lowUrl.includes('fb.com/'))) {
      return normUrl;
    }
    if (isUsableHandleSlug(slug)) {
      return `https://www.facebook.com/${slug}`;
    }
    return normUrl || 'https://www.facebook.com';
  }

  // TikTok
  if (normUrl && lowUrl.includes('tiktok.com/')) {
    return normUrl;
  }
  if (params.action && params.action !== 'follow' && parsed.isTikTok && parsed.videoId && /^\d{18,21}$/.test(parsed.videoId) && isUsableHandleSlug(slug)) {
    return `https://www.tiktok.com/@${slug}/video/${parsed.videoId}`;
  }
  if (isUsableHandleSlug(slug)) {
    return `https://www.tiktok.com/@${slug}`;
  }
  return normUrl || 'https://www.tiktok.com';
}

/**
 * Synchronously opens an external platform URL from a user click event
 * with an anchor-click fallback so mobile Safari / WebViews / popup blockers
 * still navigate immediately.
 */
export function launchPlatformExternalTab(rawUrl: string): Window | null {
  if (typeof window === 'undefined' || typeof document === 'undefined') return null;
  const targetUrl = normalizeExternalPlatformUrl(rawUrl) || rawUrl;
  if (!targetUrl) return null;

  let pop: Window | null = null;
  try {
    pop = window.open(targetUrl, '_blank', 'noopener,noreferrer');
  } catch {
    pop = null;
  }

  if (!pop || pop.closed) {
    try {
      const a = document.createElement('a');
      a.href = targetUrl;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch {}
  }

  try {
    (window as any).__avaLastLaunchedPopup = { window: pop, url: targetUrl, ts: Date.now() };
  } catch {}

  return pop;
}
