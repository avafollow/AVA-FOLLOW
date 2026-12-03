// Direct Facebook Share Helper for ALL Platforms (TikTok, YouTube, Facebook Videos & Livestreams)
// Khi người dùng đã kết nối tài khoản Facebook, mọi thao tác Chia sẻ sẽ đẩy thẳng sang trang chia sẻ Facebook
// (hỗ trợ đăng lên Trang Cá Nhân hoặc chia sẻ vào Hội Nhóm / Messenger) kèm theo text quảng bá đúng ngữ cảnh.

export type ShareScope = 'profile' | 'group' | 'messenger';

export interface DirectFacebookShareParams {
  targetUrl: string;
  platform: 'tiktok' | 'youtube' | 'facebook';
  channelHandle?: string;
  title?: string;
  isLive?: boolean;
  scope?: ShareScope;
  facebookProfileUrl?: string;
}

export function buildFacebookShareUrl(params: DirectFacebookShareParams): {
  sharerUrl: string;
  shareQuote: string;
  cleanTargetUrl: string;
} {
  const cleanHandle = (params.channelHandle || '').replace(/^@+/, '').trim();
  const cleanTargetUrl = (params.targetUrl || '').trim() || (cleanHandle ? `https://www.tiktok.com/@${cleanHandle}` : 'https://avafollowpro.vercel.app');
  const platName = params.platform === 'youtube' ? 'YouTube' : params.platform === 'facebook' ? 'Facebook' : 'TikTok';
  const kindLabel = params.isLive ? `Phiên Livestream ${platName}` : `Video ${platName}`;
  const titlePart = params.title && params.title.trim().length > 3 ? `"${params.title.trim()}"` : (cleanHandle ? `@${cleanHandle}` : 'kênh nổi bật');

  const scopeHint =
    params.scope === 'group'
      ? 'Chia sẻ tới Hội Nhóm Cộng Đồng'
      : 'Chia sẻ công khai trên Trang Cá Nhân';

  const shareQuote = `🔥 Đang xem ${kindLabel} ${titlePart}${cleanHandle ? ` (@${cleanHandle})` : ''} — Mời mọi người cùng vào xem & tương tác nhé! (${scopeHint}) #AVAFollow #${platName}`;

  if (params.scope === 'messenger') {
    const isMobile = typeof navigator !== 'undefined' && /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
    const messengerUrl = isMobile
      ? `fb-messenger://share?link=${encodeURIComponent(cleanTargetUrl)}`
      : `https://www.facebook.com/dialog/send?link=${encodeURIComponent(cleanTargetUrl)}&app_id=291494419107518&redirect_uri=${encodeURIComponent(cleanTargetUrl)}`;
    return { sharerUrl: messengerUrl, shareQuote, cleanTargetUrl };
  }

  // Push straight to Facebook Sharer (user chooses News Feed / Trang cá nhân or Chia sẻ trong Nhóm / Group right on Facebook's native sharer dropdown)
  const sharerUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(cleanTargetUrl)}&quote=${encodeURIComponent(shareQuote)}&display=popup`;
  return { sharerUrl, shareQuote, cleanTargetUrl };
}

export function openDirectFacebookShareWindow(params: DirectFacebookShareParams): {
  opened: boolean;
  sharerUrl: string;
  shareQuote: string;
} {
  const { sharerUrl, shareQuote } = buildFacebookShareUrl(params);
  let opened = false;
  if (typeof window !== 'undefined') {
    try {
      const win = window.open(sharerUrl, '_blank', 'width=640,height=600,noopener');
      opened = Boolean(win);
    } catch {
      opened = false;
    }
  }
  return { opened, sharerUrl, shareQuote };
}
