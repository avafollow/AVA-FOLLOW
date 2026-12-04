// Server-side Channel Ownership Verification API (Bio Challenge Code)
// Bắt buộc kiểm tra mã xác minh AVA-VERIFY-XXXXXX trong Bio/Mô tả của kênh trước khi cho gắn kênh thủ công.

function extractHandle(platform, raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  if (platform === 'tiktok') {
    const m = s.match(/tiktok\.com\/@([a-zA-Z0-9._-]+)/i);
    if (m) return m[1];
    return s.replace(/^@+/, '').split(/[/?#\s]/)[0].trim();
  }
  if (platform === 'youtube') {
    const m = s.match(/youtube\.com\/(?:@|channel\/|c\/|user\/)?([a-zA-Z0-9._-]+)/i);
    if (m) return m[1];
    return s.replace(/^@+/, '').split(/[/?#\s]/)[0].trim();
  }
  const m = s.match(/(?:facebook\.com|fb\.com)\/(?:profile\.php\?id=)?([a-zA-Z0-9._-]+)/i);
  if (m) return m[1];
  return s.replace(/^@+/, '').split(/[/?#\s]/)[0].trim();
}

function buildPublicUrl(platform, handle) {
  if (platform === 'tiktok') return `https://www.tiktok.com/@${encodeURIComponent(handle)}`;
  if (platform === 'youtube') return `https://www.youtube.com/@${encodeURIComponent(handle)}/about`;
  return `https://www.facebook.com/${encodeURIComponent(handle)}`;
}

function parseFollowerCount(platform, html) {
  try {
    if (platform === 'tiktok') {
      const m = html.match(/"followerCount"\s*:\s*(\d+)/i);
      if (m) return parseInt(m[1], 10) || 0;
    } else if (platform === 'youtube') {
      const m = html.match(/"subscriberCountText"\s*:\s*\{\s*"simpleText"\s*:\s*"([^"]+)"/i);
      if (m) {
        const txt = m[1].toUpperCase();
        const num = parseFloat(txt.replace(/[^0-9.,]/g, '').replace(',', '.')) || 0;
        if (txt.includes('M') || txt.includes('TR')) return Math.round(num * 1000000);
        if (txt.includes('K') || txt.includes('N')) return Math.round(num * 1000);
        return Math.round(num);
      }
    } else if (platform === 'facebook') {
      const m = html.match(/(\d[\d.,]*)\s*(?:followers|người theo dõi)/i);
      if (m) return parseInt(m[1].replace(/[.,]/g, ''), 10) || 0;
    }
  } catch {}
  return 0;
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') {
    return res.status(405).json({ verified: false, message: 'Method Not Allowed' });
  }

  try {
    const { platform, handleOrUrl, challengeCode } = req.body || {};
    const validPlatform = platform === 'tiktok' || platform === 'youtube' || platform === 'facebook';
    const cleanCode = String(challengeCode || '').trim().toUpperCase();
    const handle = extractHandle(platform, handleOrUrl);

    if (!validPlatform || !handle) {
      return res.status(400).json({
        verified: false,
        message: 'Vui lòng cung cấp đúng nền tảng và đường link/ID kênh cần xác minh.'
      });
    }

    if (!/^AVA-VERIFY-[A-Z0-9]{6}$/.test(cleanCode)) {
      return res.status(400).json({
        verified: false,
        message: 'Mã xác minh Bio (Challenge Code) không hợp lệ.'
      });
    }

    const profileUrl = buildPublicUrl(platform, handle);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 9000);

    let html = '';
    try {
      const response = await fetch(profileUrl, {
        method: 'GET',
        signal: controller.signal,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
          'Accept-Language': 'vi-VN,vi;q=0.9,en-US;q=0.8,en;q=0.7'
        }
      });
      html = await response.text();
    } finally {
      clearTimeout(timeout);
    }

    const normalizedHtml = html.toUpperCase();
    const codeFound = normalizedHtml.includes(cleanCode);

    if (!codeFound) {
      return res.status(200).json({
        verified: false,
        handle: platform === 'facebook' ? handle : `@${handle}`,
        profileUrl,
        message: `Chưa tìm thấy mã "${cleanCode}" trong phần Tiểu sử (Bio/Giới thiệu) công khai của kênh ${profileUrl}. Vui lòng dán mã vào Bio, lưu lại và bấm Xác Minh sau 10 giây (hoặc dùng Đăng Nhập OAuth chính thức).`
      });
    }

    const followers = parseFollowerCount(platform, html);
    return res.status(200).json({
      verified: true,
      handle: platform === 'facebook' ? handle : `@${handle}`,
      displayName: handle,
      followers,
      profileUrl,
      message: `✅ Đã xác minh chính chủ thành công kênh ${handle} qua mã Bio ${cleanCode}!`
    });
  } catch (err) {
    return res.status(200).json({
      verified: false,
      message: `Không thể truy cập trang công khai của kênh để kiểm tra mã Bio (${err?.message || 'Timeout'}). Vui lòng bật chế độ Công Khai cho kênh hoặc đăng nhập bằng cổng OAuth chính thức.`
    });
  }
}
