/**
 * TikTok Login Kit OAuth v2 Handler + Cross-Device QR Session Sync
 * 1. GET ?action=auth-url : Tạo URL ủy quyền TikTok chính thức (dùng cho nút 1-chạm & Mã QR)
 * 2. GET ?action=poll     : Kiểm tra phiên quét QR trên điện thoại để tự động kết nối vào phần mềm trên máy tính
 * 3. GET/POST ?code=...   : Đổi authorization `code` lấy `access_token` và đồng bộ hồ sơ TikTok chính chủ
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
  const redirectUri = (req.query?.redirect_uri || req.body?.redirect_uri || 'https://avafollowpro.vercel.app/?tiktok_oauth=1').toString().trim();

  // 1. Tạo URL ủy quyền TikTok chính thức (hoạt động cả khi Vercel dùng TIKTOK_CLIENT_KEY hoặc VITE_TIKTOK_CLIENT_KEY)
  if (action === 'auth-url') {
    const qrSession = (req.query?.qr_session || '').toString().replace(/[^a-zA-Z0-9_-]/g, '').trim();
    const forceSwitch = (req.query?.force_switch || '') === '1';
    if (!clientKey) {
      return res.status(200).json({
        success: false,
        configured: false,
        authUrl: '',
        qrSession,
        message: 'Chưa cấu hình TIKTOK_CLIENT_KEY trên máy chủ Vercel.'
      });
    }
    const stateVal = qrSession ? `ava_qr_${qrSession}` : 'ava_tiktok_oauth';
    const switchParam = forceSwitch ? '&disable_auto_auth=1' : '';
    const authUrl = `https://www.tiktok.com/v2/auth/authorize/?client_key=${encodeURIComponent(clientKey)}&scope=user.info.basic,user.info.profile,user.info.stats,video.list&response_type=code&redirect_uri=${encodeURIComponent(redirectUri)}&state=${encodeURIComponent(stateVal)}${switchParam}`;
    return res.status(200).json({
      success: true,
      configured: true,
      authUrl,
      qrSession
    });
  }

  // 2. Poll kết quả đăng nhập TikTok sau khi người dùng quét QR trên điện thoại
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
    // 3. Đổi authorization code lấy access_token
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

    // 4. Lấy thông tin hồ sơ thật của người dùng từ TikTok Display API v2
    const profileFields = 'open_id,union_id,avatar_url,display_name,username,follower_count,following_count,likes_count,video_count';
    const userRes = await fetch(`https://open.tiktokapis.com/v2/user/info/?fields=${encodeURIComponent(profileFields)}`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: 'application/json'
      }
    });

    const userData = await userRes.json();
    const userInfo = userData?.data?.user || {};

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

    // Nếu được quét từ QR Cross-device (state = ava_qr_<id>) -> lưu ngay để trình duyệt máy tính tự kết nối!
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
