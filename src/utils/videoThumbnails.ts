/**
 * Trợ thủ trích xuất hình ảnh Thumbnail Poster sắc nét cho tất cả các loại Video
 * Hỗ trợ: Google Drive Video, YouTube Video, MP4 trực tiếp và ảnh đại diện ứng dụng.
 * Đảm bảo 100% không bao giờ bị màn hình đen khi người dùng lướt tới video trên điện thoại.
 */

export const extractDriveId = (url?: string): string | null => {
  if (!url) return null;
  const match = url.match(/\/d\/([a-zA-Z0-9_-]+)/);
  if (match) return match[1];
  const idMatch = url.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  return idMatch ? idMatch[1] : null;
};

export const getDriveThumbnailUrl = (driveIdOrUrl?: string, width = 1080, height = 1920): string => {
  if (!driveIdOrUrl) return '';
  const driveId = driveIdOrUrl.includes('/') ? extractDriveId(driveIdOrUrl) : driveIdOrUrl;
  if (!driveId) return '';
  // lh3.googleusercontent.com/d/ là CDN ảnh trực tiếp của Google, hỗ trợ CORS và tải tức thì không bị redirect 302
  return `https://lh3.googleusercontent.com/d/${driveId}=w${width}-h${height}`;
};

export const getDriveFallbackThumbnailUrl = (driveIdOrUrl?: string, width = 1000): string => {
  if (!driveIdOrUrl) return '';
  const driveId = driveIdOrUrl.includes('/') ? extractDriveId(driveIdOrUrl) : driveIdOrUrl;
  if (!driveId) return '';
  return `https://drive.google.com/thumbnail?id=${driveId}&sz=w${width}`;
};

export const handleVideoThumbnailError = (
  img: HTMLImageElement,
  videoUrl?: string,
  driveId?: string,
  fallbackPoster?: string
) => {
  const step = img.dataset.thumbFallbackStep || '0';
  if (step === '0') {
    const driveFallback = getDriveFallbackThumbnailUrl(driveId || videoUrl);
    if (driveFallback && img.src !== driveFallback) {
      img.dataset.thumbFallbackStep = '1';
      img.src = driveFallback;
      return;
    }
  }
  img.dataset.thumbFallbackStep = '2';
  const finalPoster = fallbackPoster || '/images/poster_tao_app_30s.png';
  if (img.src !== finalPoster) {
    img.src = finalPoster;
  }
};

export const extractYoutubeId = (url?: string): string | null => {
  if (!url) return null;
  const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|shorts\/))([a-zA-Z0-9_-]{11})/);
  return match ? match[1] : null;
};

export const getYoutubeThumbnailUrl = (youtubeUrlOrId?: string): string => {
  if (!youtubeUrlOrId) return '';
  const id = youtubeUrlOrId.length === 11 && !youtubeUrlOrId.includes('/') ? youtubeUrlOrId : extractYoutubeId(youtubeUrlOrId);
  if (!id) return '';
  return `https://img.youtube.com/vi/${id}/hqdefault.jpg`;
};

export const getUniversalVideoThumbnail = (
  videoUrl?: string,
  driveId?: string,
  fallbackPoster?: string
): string => {
  if (driveId) {
    return getDriveThumbnailUrl(driveId);
  }
  if (videoUrl) {
    const extractedId = extractDriveId(videoUrl);
    if (extractedId) return getDriveThumbnailUrl(extractedId);
    const ytId = extractYoutubeId(videoUrl);
    if (ytId) return getYoutubeThumbnailUrl(ytId);
  }
  return fallbackPoster || '/images/poster_tao_app_30s.png';
};
