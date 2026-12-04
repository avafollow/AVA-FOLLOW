/**
 * TikTok Login Kit OAuth v2 Handler + Cross-Device QR Session Sync
 * 1. GET ?action=auth-url    : Tạo URL ủy quyền TikTok chính thức
 * 2. GET ?action=qr-redirect : Chuyển hướng trực tiếp HTTP 302 từ link QR ngắn gọn sang màn hình TikTok OAuth
 * 3. GET ?action=poll        : Kiểm tra phiên quét QR trên điện thoại để tự động kết nối vào phần mềm trên máy tính
 * 4. GET/POST ?code=...      : Đổi authorization `code` lấy `access_token` và đồng bộ hồ sơ TikTok chính chủ
 */

const SUPABASE_URL = (process.env.VITE_SUPABASE_URL || 'https://vjsymzbaiyzuryvdniwd.supabase.co').trim();
const SUPABASE_SERVICE_KEY = (
  process.env.VITE_SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.VITE_SUPABASE_ANON_KEY ||
  ''
).trim();

function getQrMemoryStore() {
  if (!globalThis.__avaQrSessions) {
    globalThis.__avaQrSessions = new Map();
  }
  return globalThis.__avaQrSessions;
}

async function saveQrSessionResult(sessionId, payload) {
  if (!sessionId) return;
  const cleanId = sessionId.replace(/[^a-zA-Z0-9_-]/g, '');
  if (!cleanId) return;

  const store = getQrMemoryStore();
  store.set(cleanId, { ...payload, savedAt: Date.now() });

  if (SUPABASE_URL && SUPABASE_SERVICE_KEY) {
    try {
      await fetch(`${SUPABASE_URL}/storage/v1/object/ava_data_sync/qr_sessions/${cleanId}.json`, {
        method: 'POST',
        headers: {
          apikey: SUPABASE_SERVICE_KEY,
          Authorization: `Bearer ${SUPABASE_SERVICE_KEY}`,
          'Content-Type': 'application/json',
          'x-upsert': 'true'
        },
        body: JSON.stringify({ ...payload, savedAt: Date.now() })
      });
    } catch {}
  }
}

async function consumeQrSessionResult(sessionId) {
  if (!sessionId) return null;
  const cleanId = sessionId.replace(/[^a-zA-Z0-9_-]/g, '');
  if (!cleanId) return null;

  const store = getQrMemoryStore();
  if (store.has(cleanId)) {
    const val = store.get(cleanId);
    store.delete(cleanId);
    return val;
  }

  if (SUPABASE_URL && SUPABASE_SERVICE_KEY) {
    try {
      const res = await fetch(`${SUPABASE_URL}/storage/v1/object/ava_data_sync/qr_sessions/${cleanId}.json`, {
        method: 'GET',
        headers: {
          apikey: SUPABASE_SERVICE_KEY,
          Authorization: `Bearer ${SUPABASE_SERVICE_KEY}`
        }
      });
      if (res.ok) {
        const parsed = await res.json();
        fetch(`${SUPABASE_URL}/storage/v1/object/ava_data_sync/qr_sessions/${cleanId}.json`, {
          method: 'DELETE',
          headers: {
            apikey: SUPABASE_SERVICE_KEY,
            Authorization: `Bearer ${SUPABASE_SERVICE_KEY}`
          }
        }).catch(() => {});
        return parsed;
      }
    } catch {}
  }
  return null;
}

function buildTikTokAuthorizeUrl(clientKey, redirectUri, stateVal, forceSwitch = false) {
  const switchParam = forceSwitch ? '&disable_auto_auth=1' : '';
  return `https://www.tiktok.com/v2/auth/authorize/?client_key=${encodeURIComponent(clientKey)}&scope=user.info.basic&response_type=code&redirect_uri=${encodeURIComponent(redirectUri)}&state=${encodeURIComponent(stateVal)}${switchParam}`;
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const clientKey = (process.env.VITE_TIKTOK_CLIENT_KEY || process.env.TIKTOK_CLIENT_KEY || '').trim();
  const clientSecret = (process.env.TIKTOK_CLIENT_SECRET || process.env.VITE_TIKTOK_CLIENT_SECRET || '').trim();
  const action = (req.query?.action || req.body?.action || '').toString().trim();
  const host = req.headers?.host || 'avafollowpro.vercel.app';
  const proto = req.headers?.['x-forwarded-proto'] || 'https';
  const defaultRedirect = `${proto}://${host}/?tiktok_oauth=1`;
  const redirectUri = (req.query?.redirect_uri || req.body?.redirect_uri || defaultRedirect).toString().trim();

  // 1. Tạo URL ủy quyền TikTok chính thức
  if (action === 'auth-url') {
    const qrSession = (req.query?.qr_session || '').toString().replace(/[^a-zA-Z0-9_-]/g, '').trim();
    const forceSwitch = (req.query?.force_switch || '') === '1';
    if (!clientKey) {
      return res.status(200).json({
        success: false,
        configured: false,
        authUrl: '',
        qrShortUrl: '',
        qrSession,
        message: 'Chưa cấu hình TIKTOK_CLIENT_KEY trên máy chủ Vercel.'
      });
    }
    const stateVal = qrSession ? `ava_qr_${qrSession}` : 'ava_tiktok_oauth';
    const authUrl = buildTikTokAuthorizeUrl(clientKey, redirectUri, stateVal, forceSwitch);
    const qrShortUrl = qrSession
      ? `${proto}://${host}/api/tiktok-oauth-callback?action=qr-redirect&qr_session=${encodeURIComponent(qrSession)}`
      : authUrl;
    return res.status(200).json({
      success: true,
      configured: true,
      authUrl,
      qrShortUrl,
      qrSession
    });
  }

  // 2. Đường dẫn QR ngắn gọn -> Chuyển hướng thẳng 302 tới màn hình xác nhận TikTok Login Kit trên điện thoại
  if (action === 'qr-redirect') {
    const qrSession = (req.query?.qr_session || '').toString().replace(/[^a-zA-Z0-9_-]/g, '').trim();
    if (!clientKey) {
      return res.redirect(302, 'https://www.tiktok.com/login/qrcode');
    }
    const stateVal = qrSession ? `ava_qr_${qrSession}` : 'ava_tiktok_oauth';
    const authUrl = buildTikTokAuthorizeUrl(clientKey, defaultRedirect, stateVal, true);
    return res.redirect(302, authUrl);
  }

  // 3. Poll kết quả đăng nhập TikTok sau khi người dùng quét QR trên điện thoại
  if (action === 'poll') {
    const qrSession = (req.query?.qr_session || '').toString().replace(/[^a-zA-Z0-9_-]/g, '').trim();
    if (!qrSession) {
      return res.status(400).json({ success: false, status: 'invalid', message: 'Thiếu qr_session' });
    }
    const result = await consumeQrSessionResult(qrSession);
    if (result && result.profile) {
      return res.status(200).json({
        success: true,
        status: 'completed',
        ...result
      });
    }
    return res.status(200).json({ success: true, status: 'pending' });
  }

  const code = (req.query?.code || req.body?.code || '').toString().trim();
  const state = (req.query?.state || req.body?.state || '').toString().trim();

  if (!clientKey || !clientSecret) {
    return res.status(400).json({
      success: false,
      error: 'MISSING_TIKTOK_CREDENTIALS',
      message: 'Chưa cấu hình VITE_TIKTOK_CLIENT_KEY và TIKTOK_CLIENT_SECRET trên máy chủ Vercel.'
    });
  }

  if (!code) {
    return res.status(400).json({
      success: false,
      error: 'MISSING_CODE',
      message: 'Thiếu mã xác thực (authorization code) từ TikTok Login Kit.'
    });
  }

  try {
    // 4. Đổi authorization code lấy access_token
    const tokenParams = new URLSearchParams({
      client_key: clientKey,
      client_secret: clientSecret,
      code,
      grant_type: 'authorization_code',
      redirect_uri: redirectUri
    });

    const tokenRes = await fetch('https://open.tiktokapis.com/v2/oauth/token/', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Cache-Control': 'no-cache'
      },
      body: tokenParams.toString()
    });

    const tokenData = await tokenRes.json();
    if (!tokenRes.ok || !tokenData.access_token) {
      return res.status(400).json({
        success: false,
        error: tokenData.error || 'TOKEN_EXCHANGE_FAILED',
        message: tokenData.error_description || 'TikTok từ chối đổi mã đăng nhập OAuth.',
        details: tokenData
      });
    }

    const accessToken = tokenData.access_token;

    // 5. Lấy hồ sơ thật với `user.info.basic` (luôn tương thích), kèm thử lấy `username,follower_count` nếu có scope
    let userInfo = {};
    try {
      const extFields = 'open_id,union_id,avatar_url,display_name,username,follower_count,following_count,likes_count,video_count';
      const extRes = await fetch(`https://open.tiktokapis.com/v2/user/info/?fields=${encodeURIComponent(extFields)}`, {
        method: 'GET',
        headers: { Authorization: `Bearer ${accessToken}`, Accept: 'application/json' }
      });
      const extData = await extRes.json();
      if (extRes.ok && extData?.data?.user) {
        userInfo = extData.data.user;
      } else {
        const basicFields = 'open_id,union_id,avatar_url,display_name';
        const basicRes = await fetch(`https://open.tiktokapis.com/v2/user/info/?fields=${encodeURIComponent(basicFields)}`, {
          method: 'GET',
          headers: { Authorization: `Bearer ${accessToken}`, Accept: 'application/json' }
        });
        const basicData = await basicRes.json();
        userInfo = basicData?.data?.user || {};
      }
    } catch {
      userInfo = {};
    }

    const payload = {
      success: true,
      accessToken,
      openId: tokenData.open_id || userInfo.open_id || '',
      expiresIn: tokenData.expires_in || 86400,
      profile: {
        username: userInfo.username || '',
        displayName: userInfo.display_name || userInfo.username || 'TikTok Creator',
        avatarUrl: userInfo.avatar_url || '',
        followerCount: Number(userInfo.follower_count || 0),
        followingCount: Number(userInfo.following_count || 0),
        likesCount: Number(userInfo.likes_count || 0),
        videoCount: Number(userInfo.video_count || 0)
      }
    };

    if (state.startsWith('ava_qr_')) {
      const qrSession = state.slice('ava_qr_'.length);
      await saveQrSessionResult(qrSession, payload);
      payload.qrSession = qrSession;
    }

    return res.status(200).json(payload);
  } catch (err) {
    return res.status(500).json({
      success: false,
      error: 'TIKTOK_OAUTH_EXCEPTION',
      message: err?.message || 'Lỗi kết nối máy chủ TikTok Open API.'
    });
  }
}
