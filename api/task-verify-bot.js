// AVA SENTINEL — UNIFIED SERVER-SIDE ANTI-FRAUD & PLATFORM VERIFICATION BOT
// Controls & verifies EVERY task across TikTok, YouTube, Facebook, Video Watch, and Livestream Watch.
// Uses HMAC-SHA256 signed T0 snapshots, single-use anti-replay, elapsed wall-clock & tab-focus checks,
// human presence / captcha checks, and live T1 vs T0 platform verification before any Xu is credited.

import crypto from 'node:crypto';

const BOT_HMAC_SECRET =
  process.env.TASK_BOT_SECRET ||
  process.env.TIKTOK_BOT_SECRET ||
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.VITE_SUPABASE_SERVICE_ROLE_KEY ||
  'ava_sentinel_unified_task_bot_2026_v2';

const CONSUMED_TOKENS = new Map();
function isTokenConsumed(token) {
  const now = Date.now();
  if (CONSUMED_TOKENS.size > 8000) {
    for (const [k, exp] of CONSUMED_TOKENS.entries()) {
      if (exp <= now) CONSUMED_TOKENS.delete(k);
    }
  }
  const exp = CONSUMED_TOKENS.get(token);
  return Boolean(exp && exp > now);
}
function markTokenConsumed(token) {
  CONSUMED_TOKENS.set(token, Date.now() + 20 * 60 * 1000);
}

const DESKTOP_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

async function fetchWithTimeout(url, options = {}, timeoutMs = 7000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

function signPayload(obj) {
  const json = JSON.stringify(obj);
  const b64 = Buffer.from(json, 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', BOT_HMAC_SECRET).update(b64).digest('base64url');
  return `${b64}.${sig}`;
}

function verifyToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [b64, sig] = parts;
  if (!b64 || !sig) return null;
  const expected = crypto.createHmac('sha256', BOT_HMAC_SECRET).update(b64).digest('base64url');
  try {
    if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
    return JSON.parse(Buffer.from(b64, 'base64url').toString('utf8'));
  } catch {
    return null;
  }
}

function isBlacklistedAccount(raw) {
  const clean = String(raw || '').trim().toLowerCase();
  if (!clean || clean === 'chưa kết nối' || clean === '@chưa_kết_nối') return true;
  const blocked = ['chua_ket_noi', 'creator_vietnam', 'tiktok_creator', 'null', 'undefined', 'demo', 'fake', 'nickao'];
  return blocked.some((b) => clean === b || clean === `@${b}` || clean.includes('chua_ket_noi'));
}

function validateRealCommentTextServer(rawText) {
  const clean = String(rawText || '').trim();
  if (clean.length < 6) {
    return {
      ok: false,
      reason: '🤖 Bot Kiểm Soát: Nội dung bình luận quá ngắn (tối thiểu 6 ký tự có nghĩa). Hãy viết bình luận phù hợp với video/phiên live!'
    };
  }
  const words = clean.split(/\s+/).filter((w) => /[a-zA-Z0-9\u00C0-\u1EF9]/.test(w));
  if (words.length < 2) {
    return {
      ok: false,
      reason: '🤖 Bot Kiểm Soát: Bình luận phải có tối thiểu 2 từ có nghĩa (chống spam số, ký tự đơn lẻ hoặc toàn icon).'
    };
  }
  if (/(.)\1{4,}/i.test(clean.replace(/\s+/g, ''))) {
    return {
      ok: false,
      reason: '🤖 Bot Kiểm Soát: Phát hiện chuỗi ký tự lặp spam! Không cộng Xu.'
    };
  }
  return { ok: true };
}

// ────────── TIKTOK HELPERS ──────────
function cleanTikTokHandle(raw) {
  if (!raw) return '';
  let s = String(raw).trim();
  const m = s.match(/tiktok\.com\/@([a-zA-Z0-9._-]+)/i);
  if (m && m[1]) s = m[1];
  return s.replace(/^@+/, '').split(/[/?#\s]/)[0].trim();
}

function extractTikTokVideoId(raw) {
  if (!raw) return null;
  const s = String(raw).trim();
  if (/^\d{10,24}$/.test(s)) return s;
  const m =
    s.match(/\/(?:video|photo|v|embed\/v2|player\/v1)\/(\d{10,24})/i) ||
    s.match(/[?&](?:item_id|video_id|aweme_id)=(\d{10,24})/i);
  return m && m[1] ? m[1] : null;
}

async function fetchTikTokAccountStats(handle) {
  const h = cleanTikTokHandle(handle);
  if (!h || isBlacklistedAccount(h)) {
    return { exists: false, handle: h, followerCount: null, followingCount: null };
  }
  // 1. TikTok Live Room Info (nhanh nếu kênh có dữ liệu live room)
  try {
    const res = await fetchWithTimeout(
      `https://www.tiktok.com/api-live/user/room/?aid=1988&sourceType=54&uniqueId=${encodeURIComponent(h)}`,
      {
        headers: {
          'User-Agent': DESKTOP_UA,
          Referer: 'https://www.tiktok.com/',
          Accept: 'application/json, text/plain, */*'
        }
      },
      5500
    );
    if (res.ok) {
      const json = await res.json();
      const stats = json?.data?.stats;
      const user = json?.data?.user;
      if (user?.uniqueId && stats && typeof stats.followerCount === 'number') {
        return {
          exists: true,
          handle: user.uniqueId,
          followerCount: Number(stats.followerCount),
          followingCount: Number(stats.followingCount ?? 0)
        };
      }
    }
  } catch {}

  // 2. Fallback: TikWM User Info API (hỗ trợ kênh TikTok thường chưa mở Live)
  try {
    const twRes = await fetchWithTimeout(
      `https://www.tikwm.com/api/user/info?unique_id=${encodeURIComponent(h)}`,
      { headers: { 'User-Agent': DESKTOP_UA } },
      5500
    );
    if (twRes.ok) {
      const tw = await twRes.json();
      const user = tw?.data?.user;
      const stats = tw?.data?.stats;
      if (tw?.code === 0 && user?.uniqueId) {
        return {
          exists: true,
          handle: user.uniqueId,
          followerCount: stats && typeof stats.followerCount === 'number' ? Number(stats.followerCount) : null,
          followingCount: stats && typeof stats.followingCount === 'number' ? Number(stats.followingCount) : null
        };
      }
    }
  } catch {}

  // 3. Fallback: TikTok Profile HTML __UNIVERSAL_DATA_FOR_REHYDRATION__
  try {
    const profRes = await fetchWithTimeout(
      `https://www.tiktok.com/@${encodeURIComponent(h)}`,
      {
        headers: {
          'User-Agent': DESKTOP_UA,
          'Accept-Language': 'vi-VN,vi;q=0.9,en;q=0.8'
        }
      },
      5500
    );
    if (profRes.ok) {
      const html = await profRes.text();
      const uidMatch = html.match(/"uniqueId":"([^"]+)"/i);
      const flMatch = html.match(/"followerCount":(\d+)/i);
      const fingMatch = html.match(/"followingCount":(\d+)/i);
      if (uidMatch && uidMatch[1] && uidMatch[1].toLowerCase() === h.toLowerCase()) {
        return {
          exists: true,
          handle: uidMatch[1],
          followerCount: flMatch ? Number(flMatch[1]) : null,
          followingCount: fingMatch ? Number(fingMatch[1]) : null
        };
      }
    }
  } catch {}

  return { exists: false, handle: h, followerCount: null, followingCount: null };
}

async function fetchTikTokVideoStats(targetUrlOrId) {
  if (!targetUrlOrId) return { ok: false, videoId: null, likeCount: null, commentCount: null, shareCount: null };
  const vid = extractTikTokVideoId(targetUrlOrId);
  const queryUrl = String(targetUrlOrId).startsWith('http')
    ? targetUrlOrId
    : vid
      ? `https://www.tiktok.com/@tiktok/video/${vid}`
      : null;
  if (!queryUrl) return { ok: false, videoId: vid, likeCount: null, commentCount: null, shareCount: null };

  try {
    const res = await fetchWithTimeout(
      `https://www.tikwm.com/api/?url=${encodeURIComponent(queryUrl)}`,
      { headers: { 'User-Agent': DESKTOP_UA } },
      6500
    );
    if (res.ok) {
      const json = await res.json();
      if (json?.code === 0 && json?.data) {
        return {
          ok: true,
          videoId: String(json.data.id || vid || ''),
          likeCount: Number(json.data.digg_count ?? 0),
          commentCount: Number(json.data.comment_count ?? 0),
          shareCount: Number(json.data.share_count ?? 0)
        };
      }
    }
  } catch {}
  return { ok: false, videoId: vid, likeCount: null, commentCount: null, shareCount: null };
}

async function fetchRecentTikTokComments(videoId) {
  if (!videoId) return [];
  try {
    const res = await fetchWithTimeout(
      `https://www.tikwm.com/api/comment/list/?url=${encodeURIComponent(videoId)}&count=30`,
      { headers: { 'User-Agent': DESKTOP_UA } },
      6500
    );
    if (res.ok) {
      const json = await res.json();
      if (json?.code === 0 && Array.isArray(json?.data?.comments)) {
        return json.data.comments.map((c) => ({
          user: (c.user?.unique_id || '').toLowerCase(),
          nickname: (c.user?.nickname || '').toLowerCase(),
          text: (c.text || '').toLowerCase()
        }));
      }
    }
  } catch {}
  return [];
}

// ────────── YOUTUBE HELPERS ──────────
function extractYouTubeIds(input) {
  const clean = String(input || '').trim();
  const vMatch =
    clean.match(/[?&]v=([a-zA-Z0-9_-]{11})/i) ||
    clean.match(/youtu\.be\/([a-zA-Z0-9_-]{11})/i) ||
    clean.match(/\/(?:shorts|live|embed)\/([a-zA-Z0-9_-]{11})/i);
  const cMatch = clean.match(/\/channel\/(UC[a-zA-Z0-9_-]{22})/i);
  const hMatch = clean.match(/youtube\.com\/@([a-zA-Z0-9._-]+)/i);
  const videoId = vMatch?.[1] || (/^[a-zA-Z0-9_-]{11}$/.test(clean) ? clean : null);
  const channelId = cMatch?.[1] || (/^UC[a-zA-Z0-9_-]{22}$/.test(clean) ? clean : null);
  const handle = hMatch?.[1] || (!videoId && !channelId ? clean.replace(/^@+/, '').split(/[/?#]/)[0] : null);
  return { videoId, channelId, handle };
}

function getServerYouTubeKey() {
  return (process.env.VITE_YOUTUBE_API_KEY || process.env.YOUTUBE_API_KEY || '').trim();
}

async function fetchYouTubeSnapshotStats(targetUrlOrHandle, oauthToken) {
  const { videoId, channelId, handle } = extractYouTubeIds(targetUrlOrHandle);
  const apiKey = getServerYouTubeKey();
  const headers = { Accept: 'application/json' };
  if (oauthToken) headers.Authorization = `Bearer ${oauthToken}`;
  const keyParam = apiKey ? `&key=${encodeURIComponent(apiKey)}` : '';

  let resolvedChannelId = channelId;
  let likeCount = null;
  let commentCount = null;
  let subscriberCount = null;

  try {
    if (videoId && (apiKey || oauthToken)) {
      const vRes = await fetchWithTimeout(
        `https://www.googleapis.com/youtube/v3/videos?part=snippet,statistics&id=${encodeURIComponent(videoId)}${keyParam}`,
        { headers },
        6500
      );
      if (vRes.ok) {
        const vJson = await vRes.json();
        const item = vJson.items?.[0];
        if (item) {
          resolvedChannelId = item.snippet?.channelId || resolvedChannelId;
          if (item.statistics?.likeCount !== undefined) likeCount = Number(item.statistics.likeCount);
          if (item.statistics?.commentCount !== undefined) commentCount = Number(item.statistics.commentCount);
        }
      }
    }

    if (!resolvedChannelId && handle && (apiKey || oauthToken)) {
      const cRes = await fetchWithTimeout(
        `https://www.googleapis.com/youtube/v3/channels?part=id,statistics&forHandle=${encodeURIComponent(handle)}${keyParam}`,
        { headers },
        6500
      );
      if (cRes.ok) {
        const cJson = await cRes.json();
        const item = cJson.items?.[0];
        if (item) {
          resolvedChannelId = item.id;
          if (item.statistics?.subscriberCount !== undefined) subscriberCount = Number(item.statistics.subscriberCount);
        }
      }
    } else if (resolvedChannelId && (apiKey || oauthToken)) {
      const cRes = await fetchWithTimeout(
        `https://www.googleapis.com/youtube/v3/channels?part=statistics&id=${encodeURIComponent(resolvedChannelId)}${keyParam}`,
        { headers },
        6500
      );
      if (cRes.ok) {
        const cJson = await cRes.json();
        const item = cJson.items?.[0];
        if (item?.statistics?.subscriberCount !== undefined) {
          subscriberCount = Number(item.statistics.subscriberCount);
        }
      }
    }
    let ytUserFollowingCount = null;
    if (oauthToken) {
      try {
        const mySubRes = await fetchWithTimeout(
          `https://www.googleapis.com/youtube/v3/subscriptions?part=id&mine=true&maxResults=1`,
          { headers: { Authorization: `Bearer ${oauthToken}`, Accept: 'application/json' } },
          5500
        );
        if (mySubRes.ok) {
          const mySubJson = await mySubRes.json();
          if (typeof mySubJson?.pageInfo?.totalResults === 'number') {
            ytUserFollowingCount = Number(mySubJson.pageInfo.totalResults);
          }
        }
      } catch {}
    }

    return { videoId, channelId: resolvedChannelId, handle, subscriberCount, likeCount, commentCount, ytUserFollowingCount };
  } catch {}

  return { videoId, channelId: resolvedChannelId, handle, subscriberCount, likeCount, commentCount, ytUserFollowingCount: null };
}

// ────────── FACEBOOK HELPERS ──────────
function extractFacebookTarget(urlOrHandle) {
  const clean = String(urlOrHandle || '').trim();
  const vMatch = clean.match(/[?&]v=(\d+)/) || clean.match(/\/videos\/(\d+)/) || clean.match(/\/reel\/(\d+)/);
  if (vMatch?.[1]) return { type: 'video', id: vMatch[1] };
  const pMatch = clean.match(/\/posts\/([a-zA-Z0-9_-]+)/);
  if (pMatch?.[1]) return { type: 'post', id: pMatch[1] };
  const pageMatch = clean.match(/facebook\.com\/([a-zA-Z0-9._-]+)/i);
  if (pageMatch?.[1] && !['watch', 'reel', 'videos', 'share', 'groups'].includes(pageMatch[1].toLowerCase())) {
    return { type: 'page', id: pageMatch[1].replace(/^@+/, '') };
  }
  return { type: 'page', id: clean.replace(/^@+/, '').replace(/^https?:\/\/(?:www\.)?facebook\.com\//i, '').split(/[/?#]/)[0] };
}

function getServerFacebookPageToken() {
  return (process.env.FB_PAGE_ACCESS_TOKEN || process.env.VITE_FACEBOOK_PAGE_ACCESS_TOKEN || '').trim();
}

async function fetchRecentFacebookWebhookEvents() {
  const sbUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
  const sbKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (!sbUrl || !sbKey) return [];
  try {
    const res = await fetchWithTimeout(
      `${sbUrl}/storage/v1/object/authenticated/ava-data/settings/fb_webhook_events.json?t=${Date.now()}`,
      { headers: { Authorization: `Bearer ${sbKey}`, apikey: sbKey } },
      4500
    );
    if (res.ok) {
      const parsed = await res.json();
      return Array.isArray(parsed) ? parsed : [];
    }
  } catch {}
  return [];
}

function matchFacebookWebhookEvent(events, { action, userHandle, targetId, commentText, sinceMs }) {
  const normUser = String(userHandle || '').toLowerCase().replace(/^@+/, '').trim();
  const normTarget = String(targetId || '').toLowerCase().trim();
  const normSnippet = String(commentText || '').toLowerCase().trim().slice(0, 8);
  return (events || []).find((ev) => {
    if (!ev || ev.verb === 'remove') return false;
    const evTime = Number(ev.receivedAt || ev.createdTime || 0);
    if (sinceMs && evTime < sinceMs - 15000) return false;
    const senderMatch =
      normUser &&
      (String(ev.senderName || '').toLowerCase().includes(normUser) ||
        String(ev.senderId || '').toLowerCase() === normUser);
    const targetMatch =
      !normTarget ||
      String(ev.pageId || '').toLowerCase().includes(normTarget) ||
      String(ev.postId || '').toLowerCase().includes(normTarget) ||
      String(ev.videoId || '').toLowerCase().includes(normTarget);
    if (!senderMatch || !targetMatch) return false;
    if (action === 'comment') {
      return (ev.item === 'comment' || ev.field === 'comments') && (!normSnippet || String(ev.message || '').toLowerCase().includes(normSnippet));
    }
    if (action === 'like') {
      return ev.item === 'reaction' || ev.item === 'like' || Boolean(ev.reactionType);
    }
    if (action === 'share') {
      return ev.item === 'share' || ev.item === 'post' || ev.field === 'feed';
    }
    return true;
  });
}

async function fetchFacebookGraphStats(targetUrlOrHandle, userToken) {
  const parsed = extractFacebookTarget(targetUrlOrHandle);
  const pageToken = getServerFacebookPageToken();
  const token = (userToken || pageToken).trim();
  let resolvedId = parsed.id;
  let followerCount = null;
  let reactionCount = null;
  let commentCount = null;

  if (token && resolvedId) {
    try {
      const fields = parsed.type === 'page'
        ? 'id,name,followers_count,fan_count'
        : 'id,likes.summary(true),comments.summary(true)';
      const res = await fetchWithTimeout(
        `https://graph.facebook.com/v19.0/${encodeURIComponent(resolvedId)}?fields=${fields}&access_token=${encodeURIComponent(token)}`,
        {},
        6500
      );
      if (res.ok) {
        const d = await res.json();
        if (d.id) resolvedId = String(d.id);
        if (typeof d.followers_count === 'number') followerCount = d.followers_count;
        else if (typeof d.fan_count === 'number') followerCount = d.fan_count;
        if (d.likes?.summary?.total_count !== undefined) reactionCount = Number(d.likes.summary.total_count);
        if (d.comments?.summary?.total_count !== undefined) commentCount = Number(d.comments.summary.total_count);
      }
    } catch {}
  }

  return { type: parsed.type, targetId: resolvedId, followerCount, reactionCount, commentCount, hasToken: Boolean(token) };
}

async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') {
    try { return JSON.parse(req.body); } catch { return {}; }
  }
  return await new Promise((resolve) => {
    let raw = '';
    req.on?.('data', (chunk) => { raw += chunk; });
    req.on?.('end', () => {
      try { resolve(raw ? JSON.parse(raw) : {}); } catch { resolve({}); }
    });
    req.on?.('error', () => resolve({}));
    setTimeout(() => resolve({}), 1500);
  });
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  const body = req.method === 'POST' ? await readBody(req) : (req.query || {});
  const mode = String(body.mode || req.query?.mode || 'snapshot').toLowerCase();

  // ════════════════════════════════════════════════════════════════════════
  // MODE 1: SNAPSHOT (T0) — Bot ghi nhận chỉ số thật TRƯỚC KHI làm nhiệm vụ
  // ════════════════════════════════════════════════════════════════════════
  if (mode === 'snapshot') {
    const platform = String(body.platform || 'tiktok').toLowerCase();
    const action = String(body.action || 'follow').toLowerCase();
    const taskId = String(body.taskId || '');
    const rawUserHandle = String(body.userHandle || '').trim();
    const targetUrl = String(body.targetUrl || '').trim();
    const targetHandle = String(body.targetHandle || targetUrl).trim();
    const userOAuthToken = String(body.userOAuthToken || '').trim();
    const requiredSeconds = Number(body.requiredSeconds || 0);

    if (!rawUserHandle || isBlacklistedAccount(rawUserHandle)) {
      return res.status(200).json({
        ok: false,
        error: `🤖 Bot Kiểm Soát ${platform.toUpperCase()}: Tài khoản thực hiện nhiệm vụ chưa kết nối chính chủ hoặc không hợp lệ!`
      });
    }

    let snapshot = {
      v: 2,
      platform,
      action,
      taskId,
      userHandle: platform === 'tiktok' ? cleanTikTokHandle(rawUserHandle) : rawUserHandle.replace(/^@+/, ''),
      targetHandle,
      targetUrl,
      requiredSeconds,
      t0: Date.now()
    };

    if (platform === 'tiktok') {
      const [uStats, tStats, vStats] = await Promise.all([
        fetchTikTokAccountStats(rawUserHandle),
        action === 'follow' ? fetchTikTokAccountStats(targetHandle || targetUrl) : Promise.resolve(null),
        action !== 'follow' && action !== 'watch' && action !== 'livestream'
          ? fetchTikTokVideoStats(targetUrl)
          : Promise.resolve(null)
      ]);
      snapshot = {
        ...snapshot,
        userHandle: uStats.handle || snapshot.userHandle,
        userAccountExists: uStats.exists,
        targetHandle: tStats?.handle || cleanTikTokHandle(targetHandle),
        videoId: vStats?.videoId || extractTikTokVideoId(targetUrl),
        userFollowing0: uStats.followingCount,
        targetFollower0: tStats?.followerCount ?? null,
        videoLike0: vStats?.likeCount ?? null,
        videoComment0: vStats?.commentCount ?? null,
        videoShare0: vStats?.shareCount ?? null
      };
    } else if (platform === 'youtube') {
      const ytStats = await fetchYouTubeSnapshotStats(targetUrl || targetHandle, userOAuthToken);
      snapshot = {
        ...snapshot,
        videoId: ytStats.videoId,
        channelId: ytStats.channelId,
        ytSubscriber0: ytStats.subscriberCount,
        ytUserFollowing0: ytStats.ytUserFollowingCount,
        ytLike0: ytStats.likeCount,
        ytComment0: ytStats.commentCount
      };
    } else if (platform === 'facebook') {
      const fbStats = await fetchFacebookGraphStats(targetUrl || targetHandle, userOAuthToken);
      snapshot = {
        ...snapshot,
        fbTargetType: fbStats.type,
        fbTargetId: fbStats.targetId,
        fbFollower0: fbStats.followerCount,
        fbReaction0: fbStats.reactionCount,
        fbComment0: fbStats.commentCount
      };
    }

    const verificationToken = signPayload(snapshot);
    return res.status(200).json({ ok: true, verificationToken, snapshot });
  }

  // ════════════════════════════════════════════════════════════════════════
  // MODE 2: VERIFY (T1) — Bot đối soát biến động THẬT + Anti-Cheat Telemetry
  // ════════════════════════════════════════════════════════════════════════
  if (mode === 'verify') {
    const token = body.verificationToken;
    const snap = verifyToken(token);

    if (!snap) {
      return res.status(200).json({
        verified: false,
        fraudDetected: true,
        reason: '🤖 Bot Kiểm Soát: Phiên xác thực không hợp lệ hoặc sai chữ ký HMAC. Tuyệt đối không cộng Xu!'
      });
    }

    if (isTokenConsumed(token)) {
      return res.status(200).json({
        verified: false,
        fraudDetected: true,
        reason: '🤖 Bot Kiểm Soát: Token xác thực này đã được dùng trước đó (Chặn Replay Gian Lận)!'
      });
    }

    const elapsedSec = (Date.now() - Number(snap.t0 || 0)) / 1000;
    if (elapsedSec > 1200) {
      return res.status(200).json({
        verified: false,
        fraudDetected: false,
        reason: '🤖 Bot Kiểm Soát: Phiên làm nhiệm vụ đã hết hạn (quá 20 phút). Vui lòng mở lại nhiệm vụ!'
      });
    }

    const platform = String(snap.platform || 'tiktok').toLowerCase();
    const action = String(snap.action || 'follow').toLowerCase();
    const commentText = String(body.commentText || '').trim();
    const userOAuthToken = String(body.userOAuthToken || '').trim();
    const facebookOAuthToken = String(body.facebookOAuthToken || '').trim();
    const facebookHandle = String(body.facebookHandle || '').trim();
    const shareDestination = String(body.shareDestination || '').toLowerCase();
    const tabLeftCount = Number(body.tabLeftCount ?? 0);
    const tabTimeSpentMs = Number(body.tabTimeSpentMs ?? 0);
    const activeFocusSeconds = Number(body.activeFocusSeconds ?? 0);
    const humanTaps = Number(body.humanTaps ?? 0);
    const captchaPassed = Boolean(body.captchaPassed);

    const proofHash = `BOT_${platform.toUpperCase().slice(0, 2)}_${action.toUpperCase()}_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`;

    // Chặn bình luận spam / vô nghĩa ở cấp Server cho tất cả 3 nền tảng
    if (action === 'comment') {
      const cmtCheck = validateRealCommentTextServer(commentText);
      if (!cmtCheck.ok) {
        return res.status(200).json({
          verified: false,
          fraudDetected: true,
          reason: cmtCheck.reason
        });
      }
    }

    // ─── WATCH VIDEO / WATCH LIVESTREAM VERIFICATION ───
    if (action === 'watch' || action === 'livestream') {
      const reqSecs = Math.max(10, Number(snap.requiredSeconds || (action === 'livestream' ? 60 : 15)));
      if (elapsedSec < reqSecs * 0.9 || activeFocusSeconds < reqSecs * 0.85) {
        return res.status(200).json({
          verified: false,
          fraudDetected: true,
          reason: `🤖 Bot Kiểm Soát Chống Gian Lận: Thời lượng xem thực tế trên màn hình (${Math.round(activeFocusSeconds)}s/${reqSecs}s) chưa đạt yêu cầu (dừng phát hoặc chuyển tab). Không cộng Xu!`
        });
      }
      if (humanTaps < 1) {
        return res.status(200).json({
          verified: false,
          fraudDetected: true,
          reason: '🤖 Bot Kiểm Soát AFK: Không phát hiện tương tác người thật (bấm chạm màn hình/trình phát) trong lúc xem — nghi vấn treo máy AFK. Không cộng Xu!'
        });
      }
      if (action === 'livestream' && !captchaPassed) {
        return res.status(200).json({
          verified: false,
          fraudDetected: true,
          reason: '🤖 Bot Kiểm Soát Live: Chưa vượt qua bước xác thực Captcha người thật trong phiên Live. Không cộng Xu!'
        });
      }
      markTokenConsumed(token);
      return res.status(200).json({
        verified: true,
        botProofHash: proofHash,
        reason: `🤖 Bot Kiểm Soát xác thực Xem Thật (${Math.round(activeFocusSeconds)}s active, ${humanTaps} tương tác người thật). Đạt chuẩn 100%!`
      });
    }

    // ─── CHỐNG GIAN LẬN CHO TƯƠNG TÁC NGOÀI TAB (FOLLOW / LIKE / COMMENT / SHARE) ───
    const minServerSeconds = action === 'comment' ? 15 : action === 'follow' ? 15 : action === 'like' ? 12 : 10;
    if (elapsedSec < minServerSeconds) {
      return res.status(200).json({
        verified: false,
        fraudDetected: true,
        reason: `🤖 Bot Kiểm Soát: Thời gian thao tác quá nhanh (${elapsedSec.toFixed(1)}s < ${minServerSeconds}s). Hãy mở ${platform.toUpperCase()} làm thật rồi quay lại!`
      });
    }
    if (tabLeftCount < 1 || tabTimeSpentMs < 5000) {
      return res.status(200).json({
        verified: false,
        fraudDetected: true,
        reason: `🤖 Bot Kiểm Soát phát hiện bạn CHƯA rời sang trang ${platform.toUpperCase()} hoặc thoát ra quay lại ngay (${Math.round(tabTimeSpentMs / 1000)}s). Không cộng Xu!`
      });
    }

    // ─── SHARED DIRECT FACEBOOK SHARE HANDLER (CHO CẢ TIKTOK, YOUTUBE & FACEBOOK) ───
    if (action === 'share' && (shareDestination === 'facebook' || facebookHandle || platform === 'youtube')) {
      const activeFbHandle = facebookHandle || (platform === 'facebook' ? snap.userHandle : '');
      const activeFbToken = facebookOAuthToken || (platform === 'facebook' ? userOAuthToken : '');

      if (!activeFbHandle || isBlacklistedAccount(activeFbHandle)) {
        return res.status(200).json({
          verified: false,
          fraudDetected: false,
          reason: '🤖 Bot Chia Sẻ: Bạn chưa kết nối tài khoản Facebook cá nhân để đẩy bài chia sẻ công khai. Vui lòng nối Facebook trước!'
        });
      }

      if (tabTimeSpentMs < 8000) {
        return res.status(200).json({
          verified: false,
          fraudDetected: true,
          reason: `🤖 Bot Chia Sẻ Facebook: Thời gian thao tác trên trang Facebook quá ngắn (${Math.round(tabTimeSpentMs / 1000)}s < 8s). Phải đăng bài thật lên trang cá nhân/hội nhóm rồi mới quay lại!`
        });
      }

      if (activeFbToken) {
        try {
          const targetMatchTokens = [snap.targetUrl, snap.videoId, snap.fbTargetId, snap.targetHandle]
            .map((x) => String(x || '').replace(/^@+/, '').trim())
            .filter((x) => x.length >= 4);
          const sRes = await fetchWithTimeout(
            `https://graph.facebook.com/v19.0/me/posts?fields=id,link,permalink_url,message&limit=15&access_token=${encodeURIComponent(activeFbToken)}`,
            {},
            6500
          );
          if (sRes.ok) {
            const j = await sRes.json();
            const matched = (j.data || []).find((p) =>
              targetMatchTokens.some(
                (tok) =>
                  (p.link && p.link.includes(tok)) ||
                  (p.permalink_url && p.permalink_url.includes(tok)) ||
                  (p.message && p.message.includes(tok))
              )
            );
            if (matched) {
              markTokenConsumed(token);
              return res.status(200).json({
                verified: true,
                verificationTier: 'PLATFORM_API_VERIFIED',
                botProofHash: proofHash,
                reason: `🤖 Bot 2 Lớp xác thực THẬT qua Meta Graph API: Tài khoản [${activeFbHandle}] đã chia sẻ công khai lên Facebook!`
              });
            }
            return res.status(200).json({
              verified: false,
              fraudDetected: true,
              reason: `🤖 Bot Facebook API: Không tìm thấy bài Chia Sẻ liên kết chiến dịch trên trang cá nhân [${activeFbHandle}]. Không cộng Xu!`
            });
          }
        } catch {}
      }

      if (platform === 'tiktok') {
        const videoStats1 = await fetchTikTokVideoStats(snap.targetUrl || snap.videoId);
        const shareDelta =
          videoStats1.ok && snap.videoShare0 !== null && videoStats1.shareCount !== null
            ? videoStats1.shareCount - snap.videoShare0
            : 0;
        if (shareDelta >= 1) {
          markTokenConsumed(token);
          return res.status(200).json({
            verified: true,
            verificationTier: 'PLATFORM_API_VERIFIED',
            botProofHash: proofHash,
            reason: `🤖 Bot TikTok + Facebook xác thực THẬT: Video tăng +${shareDelta} lượt chia sẻ!`
          });
        }
      }

      return res.status(200).json({
        verified: false,
        fraudDetected: false,
        reason: `🤖 Bot Chia Sẻ 2 Lớp: Đã đẩy sang trang chia sẻ Facebook [${activeFbHandle}], nhưng chưa có Meta OAuth Token (user_posts) để Graph API đối soát bài đăng thật trên tường cá nhân/nhóm. Tạm giữ không cộng Xu tự động!`
      });
    }

    // ─── PLATFORM 1: TIKTOK REAL-TIME VERIFICATION ───
    if (platform === 'tiktok') {
      const userStats1 = await fetchTikTokAccountStats(snap.userHandle);
      if (!userStats1.exists) {
        return res.status(200).json({
          verified: false,
          fraudDetected: true,
          reason: `🤖 Bot Kiểm Soát TikTok: Tài khoản [@${snap.userHandle}] không tồn tại trên TikTok! Hãy nối đúng kênh chính chủ.`
        });
      }

      if (action === 'follow') {
        const targetStats1 = await fetchTikTokAccountStats(snap.targetHandle);
        const userFollowingDelta =
          snap.userFollowing0 !== null && userStats1.followingCount !== null
            ? userStats1.followingCount - snap.userFollowing0
            : null;
        const targetFollowerDelta =
          snap.targetFollower0 !== null && targetStats1.followerCount !== null
            ? targetStats1.followerCount - snap.targetFollower0
            : null;

        const isFollowVerified =
          userFollowingDelta !== null && targetFollowerDelta !== null
            ? userFollowingDelta >= 1 && targetFollowerDelta >= 1
            : (userFollowingDelta !== null && userFollowingDelta >= 1) ||
              (targetFollowerDelta !== null && targetFollowerDelta >= 1);

        if (!isFollowVerified) {
          return res.status(200).json({
            verified: false,
            fraudDetected: true,
            reason: `🤖 Bot Kiểm Soát TikTok phát hiện [@${snap.userHandle}] CHƯA Follow thật [@${snap.targetHandle}] (Đang Follow: ${snap.userFollowing0 ?? '?'} → ${userStats1.followingCount ?? '?'} | Follower đích: ${snap.targetFollower0 ?? '?'} → ${targetStats1.followerCount ?? '?'}). Không cộng Xu!`
          });
        }
        markTokenConsumed(token);
        return res.status(200).json({
          verified: true,
          botProofHash: proofHash,
          reason: `🤖 Bot Kiểm Soát TikTok xác thực THẬT 2 CHIỀU: [@${snap.userHandle}] đã Follow [@${snap.targetHandle}]!`,
          delta: {
            userFollowingDelta,
            targetFollowerDelta,
            userFollowing0: snap.userFollowing0,
            userFollowing1: userStats1.followingCount,
            expectedMinFollowing:
              snap.userFollowing0 !== null && userStats1.followingCount !== null
                ? Math.max(userStats1.followingCount, snap.userFollowing0 + 1)
                : null
          }
        });
      }

      const videoStats1 = await fetchTikTokVideoStats(snap.targetUrl || snap.videoId);
      if (!videoStats1.ok) {
        return res.status(200).json({
          verified: false,
          fraudDetected: false,
          reason: '🤖 Bot Kiểm Soát không đọc được số liệu công khai của video TikTok này để đối soát. Tạm giữ không cộng Xu!'
        });
      }

      if (action === 'like') {
        const likeDelta = (snap.videoLike0 !== null && videoStats1.likeCount !== null) ? videoStats1.likeCount - snap.videoLike0 : 0;
        if (likeDelta < 1) {
          return res.status(200).json({
            verified: false,
            fraudDetected: true,
            reason: `🤖 Bot Kiểm Soát TikTok: Video CHƯA tăng lượt Tim (${snap.videoLike0} → ${videoStats1.likeCount}). Không cộng Xu!`
          });
        }
        markTokenConsumed(token);
        return res.status(200).json({
          verified: true,
          botProofHash: proofHash,
          reason: `🤖 Bot Kiểm Soát TikTok xác thực THẬT: Video tăng +${likeDelta} tim!`
        });
      }

      if (action === 'comment') {
        if (commentText.length < 5) {
          return res.status(200).json({
            verified: false,
            fraudDetected: true,
            reason: '🤖 Bot Kiểm Soát: Nội dung bình luận quá ngắn (tối thiểu 5 ký tự).'
          });
        }
        const recentComments = await fetchRecentTikTokComments(videoStats1.videoId || snap.videoId);
        const normUser = snap.userHandle.toLowerCase();
        const matched = recentComments.find((c) => Boolean(c.user && c.user === normUser));
        if (!matched) {
          return res.status(200).json({
            verified: false,
            fraudDetected: true,
            reason: `🤖 Bot Kiểm Soát TikTok: Quét danh sách bình luận chưa thấy comment từ đúng [@${snap.userHandle}]. Không cộng Xu!`
          });
        }
        markTokenConsumed(token);
        return res.status(200).json({
          verified: true,
          botProofHash: proofHash,
          reason: `🤖 Bot Kiểm Soát TikTok tìm thấy bình luận thật của [@${snap.userHandle}] trên video!`
        });
      }

      if (action === 'share') {
        const shareDelta = (snap.videoShare0 !== null && videoStats1.shareCount !== null) ? videoStats1.shareCount - snap.videoShare0 : 0;
        if (shareDelta < 1) {
          return res.status(200).json({
            verified: false,
            fraudDetected: true,
            reason: `🤖 Bot Kiểm Soát TikTok: Video CHƯA tăng lượt Chia Sẻ (${snap.videoShare0} → ${videoStats1.shareCount}). Không cộng Xu!`
          });
        }
        markTokenConsumed(token);
        return res.status(200).json({
          verified: true,
          botProofHash: proofHash,
          reason: `🤖 Bot Kiểm Soát TikTok xác thực THẬT: Video tăng +${shareDelta} lượt chia sẻ!`
        });
      }
    }

    // ─── PLATFORM 2: YOUTUBE REAL-TIME API & DELTA VERIFICATION ───
    if (platform === 'youtube') {
      const apiKey = getServerYouTubeKey();
      const targetChannelId = snap.channelId;
      const targetVideoId = snap.videoId;

      if (action === 'follow') {
        if (userOAuthToken && targetChannelId) {
          try {
            const subRes = await fetchWithTimeout(
              `https://www.googleapis.com/youtube/v3/subscriptions?part=snippet&mine=true&forChannelId=${encodeURIComponent(targetChannelId)}`,
              { headers: { Authorization: `Bearer ${userOAuthToken}`, Accept: 'application/json' } },
              6500
            );
            if (subRes.ok) {
              const subJson = await subRes.json();
              if (Array.isArray(subJson.items) && subJson.items.length > 0) {
                markTokenConsumed(token);
                return res.status(200).json({
                  verified: true,
                  botProofHash: proofHash,
                  reason: `🤖 Bot YouTube OAuth API xác thực THẬT: Kênh [${snap.userHandle}] đã Đăng Ký kênh đích!`
                });
              }
              return res.status(200).json({
                verified: false,
                fraudDetected: true,
                reason: `🤖 Bot YouTube API: Tài khoản [${snap.userHandle}] CHƯA bấm Đăng Ký (Subscribe) kênh này. Không cộng Xu!`
              });
            }
          } catch {}
        }

        const stats1 = await fetchYouTubeSnapshotStats(snap.targetUrl || snap.targetHandle, userOAuthToken);
        if (snap.ytSubscriber0 !== null && stats1.subscriberCount !== null) {
          const subDelta = stats1.subscriberCount - snap.ytSubscriber0;
          if (subDelta >= 1) {
            markTokenConsumed(token);
            return res.status(200).json({
              verified: true,
              botProofHash: proofHash,
              reason: `🤖 Bot YouTube xác thực tăng trưởng thật +${subDelta} Subscribe (${snap.ytSubscriber0} → ${stats1.subscriberCount})!`
            });
          }
          return res.status(200).json({
            verified: false,
            fraudDetected: true,
            reason: `🤖 Bot YouTube phát hiện CHƯA có lượt Đăng Ký mới (${snap.ytSubscriber0} → ${stats1.subscriberCount}). Không cộng Xu!`
          });
        }

        return res.status(200).json({
          verified: false,
          fraudDetected: false,
          reason: '🤖 Bot Kiểm Soát YouTube: Vui lòng kết nối Google OAuth YouTube (youtube.readonly) để Bot kiểm tra chính xác lượt Đăng Ký thật trước khi cộng Xu!'
        });
      }

      if (action === 'like') {
        if (userOAuthToken && targetVideoId) {
          try {
            const rateRes = await fetchWithTimeout(
              `https://www.googleapis.com/youtube/v3/videos/getRating?id=${encodeURIComponent(targetVideoId)}`,
              { headers: { Authorization: `Bearer ${userOAuthToken}`, Accept: 'application/json' } },
              6500
            );
            if (rateRes.ok) {
              const rJson = await rateRes.json();
              const rating = rJson.items?.[0]?.rating;
              if (rating === 'like') {
                markTokenConsumed(token);
                return res.status(200).json({
                  verified: true,
                  botProofHash: proofHash,
                  reason: `🤖 Bot YouTube OAuth API xác thực THẬT: Kênh [${snap.userHandle}] đã Thích (Like) video!`
                });
              }
              return res.status(200).json({
                verified: false,
                fraudDetected: true,
                reason: `🤖 Bot YouTube API: Video đang ở trạng thái [${rating || 'none'}] — bạn CHƯA Like thật. Không cộng Xu!`
              });
            }
          } catch {}
        }

        const stats1 = await fetchYouTubeSnapshotStats(snap.targetUrl || snap.targetHandle, userOAuthToken);
        if (snap.ytLike0 !== null && stats1.likeCount !== null) {
          const likeDelta = stats1.likeCount - snap.ytLike0;
          if (likeDelta >= 1) {
            markTokenConsumed(token);
            return res.status(200).json({
              verified: true,
              botProofHash: proofHash,
              reason: `🤖 Bot YouTube xác thực video tăng +${likeDelta} lượt Thích (${snap.ytLike0} → ${stats1.likeCount})!`
            });
          }
          return res.status(200).json({
            verified: false,
            fraudDetected: true,
            reason: `🤖 Bot YouTube phát hiện lượt Like video không tăng (${snap.ytLike0} → ${stats1.likeCount}). Không cộng Xu!`
          });
        }

        return res.status(200).json({
          verified: false,
          fraudDetected: false,
          reason: '🤖 Bot Kiểm Soát YouTube: Cần cấp quyền Google OAuth YouTube hoặc cấu hình YOUTUBE_API_KEY để xác thực lượt Like thật!'
        });
      }

      if (action === 'comment') {
        if (commentText.length < 5) {
          return res.status(200).json({
            verified: false,
            fraudDetected: true,
            reason: '🤖 Bot YouTube: Bình luận phải dài ít nhất 5 ký tự!'
          });
        }
        if ((apiKey || userOAuthToken) && targetVideoId) {
          try {
            const headers = { Accept: 'application/json' };
            if (userOAuthToken) headers.Authorization = `Bearer ${userOAuthToken}`;
            const keyParam = apiKey ? `&key=${encodeURIComponent(apiKey)}` : '';
            const cRes = await fetchWithTimeout(
              `https://www.googleapis.com/youtube/v3/commentThreads?part=snippet&videoId=${encodeURIComponent(targetVideoId)}&maxResults=80&order=time${keyParam}`,
              { headers },
              6500
            );
            if (cRes.ok) {
              const cJson = await cRes.json();
              const normAcc = snap.userHandle.toLowerCase().replace(/^@/, '');
              const snippetNorm = commentText.toLowerCase().slice(0, 8);
              const matched = (cJson.items || []).find((it) => {
                const top = it.snippet?.topLevelComment?.snippet;
                const author = (top?.authorDisplayName || '').toLowerCase().replace(/^@/, '');
                const msg = (top?.textOriginal || '').toLowerCase();
                return Boolean(normAcc && (author === normAcc || author.includes(normAcc))) && msg.includes(snippetNorm);
              });
              if (matched) {
                markTokenConsumed(token);
                return res.status(200).json({
                  verified: true,
                  botProofHash: proofHash,
                  reason: `🤖 Bot YouTube xác thực bình luận thật của [${snap.userHandle}] trực tiếp trên video!`
                });
              }
              return res.status(200).json({
                verified: false,
                fraudDetected: true,
                reason: `🤖 Bot YouTube quét commentThreads chưa thấy bình luận của [${snap.userHandle}]! Hãy dán bình luận thật trên YouTube rồi thử lại.`
              });
            }
          } catch {}
        }
        return res.status(200).json({
          verified: false,
          fraudDetected: false,
          reason: '🤖 Bot Kiểm Soát YouTube: Chưa xác minh được bình luận từ YouTube API v3. Tạm giữ không cộng Xu!'
        });
      }

      return res.status(200).json({
        verified: false,
        fraudDetected: false,
        reason: '🤖 Bot YouTube: YouTube Data API v3 không cung cấp API xác nhận Share cá nhân nên không cộng Xu tự động.'
      });
    }

    // ─── PLATFORM 3: FACEBOOK GRAPH API & DELTA VERIFICATION ───
    if (platform === 'facebook') {
      const pageToken = getServerFacebookPageToken();
      const tokenForFb = (userOAuthToken || pageToken).trim();
      const targetId = snap.fbTargetId;

      if (action === 'follow' && userOAuthToken && targetId) {
        try {
          const checkRes = await fetchWithTimeout(
            `https://graph.facebook.com/v19.0/me/likes/${encodeURIComponent(targetId)}?access_token=${encodeURIComponent(userOAuthToken)}`,
            {},
            6500
          );
          if (checkRes.ok) {
            const j = await checkRes.json();
            if (Array.isArray(j.data) && j.data.length > 0) {
              markTokenConsumed(token);
              return res.status(200).json({
                verified: true,
                botProofHash: proofHash,
                reason: `🤖 Bot Meta Graph API xác thực THẬT: [${snap.userHandle}] đã Theo Dõi Trang Facebook!`
              });
            }
            return res.status(200).json({
              verified: false,
              fraudDetected: true,
              reason: `🤖 Bot Facebook API: Tài khoản [${snap.userHandle}] CHƯA bấm Thích/Theo dõi Trang này. Không cộng Xu!`
            });
          }
        } catch {}
      }

      if (action === 'like' && tokenForFb && targetId) {
        try {
          const lRes = await fetchWithTimeout(
            `https://graph.facebook.com/v19.0/${encodeURIComponent(targetId)}/likes?limit=100&access_token=${encodeURIComponent(tokenForFb)}`,
            {},
            6500
          );
          if (lRes.ok) {
            const j = await lRes.json();
            const normAcc = snap.userHandle.toLowerCase();
            const matched = (j.data || []).find(
              (u) => (u.name || '').toLowerCase().includes(normAcc) || String(u.id || '') === snap.userHandle
            );
            if (matched) {
              markTokenConsumed(token);
              return res.status(200).json({
                verified: true,
                botProofHash: proofHash,
                reason: `🤖 Bot Meta Graph API xác thực THẬT: [${snap.userHandle}] đã Thích bài viết/video Facebook!`
              });
            }
            return res.status(200).json({
              verified: false,
              fraudDetected: true,
              reason: `🤖 Bot Facebook API: Chưa ghi nhận lượt Thích từ [${snap.userHandle}]. Không cộng Xu!`
            });
          }
        } catch {}
      }

      if (action === 'comment') {
        if (commentText.length < 5) {
          return res.status(200).json({
            verified: false,
            fraudDetected: true,
            reason: '🤖 Bot Facebook: Bình luận phải dài ít nhất 5 ký tự!'
          });
        }
        if (tokenForFb && targetId) {
          try {
            const cRes = await fetchWithTimeout(
              `https://graph.facebook.com/v19.0/${encodeURIComponent(targetId)}/comments?limit=50&access_token=${encodeURIComponent(tokenForFb)}`,
              {},
              6500
            );
            if (cRes.ok) {
              const j = await cRes.json();
              const normAcc = snap.userHandle.toLowerCase();
              const snippetNorm = commentText.toLowerCase().slice(0, 8);
              const matched = (j.data || []).find((c) => {
                const author = (c.from?.name || '').toLowerCase();
                const msg = (c.message || '').toLowerCase();
                return Boolean(normAcc && author.includes(normAcc)) && msg.includes(snippetNorm);
              });
              if (matched) {
                markTokenConsumed(token);
                return res.status(200).json({
                  verified: true,
                  botProofHash: proofHash,
                  reason: `🤖 Bot Meta Graph API xác thực bình luận thật của [${snap.userHandle}] trên Facebook!`
                });
              }
              return res.status(200).json({
                verified: false,
                fraudDetected: true,
                reason: `🤖 Bot Facebook API: Chưa tìm thấy bình luận thật của [${snap.userHandle}] trên bài viết. Không cộng Xu!`
              });
            }
          } catch {}
        }
      }

      if (action === 'share' && userOAuthToken && targetId) {
        try {
          const sRes = await fetchWithTimeout(
            `https://graph.facebook.com/v19.0/me/posts?fields=id,link,permalink_url,message&limit=15&access_token=${encodeURIComponent(userOAuthToken)}`,
            {},
            6500
          );
          if (sRes.ok) {
            const j = await sRes.json();
            const matched = (j.data || []).find(
              (p) =>
                (p.link && p.link.includes(targetId)) ||
                (p.permalink_url && p.permalink_url.includes(targetId)) ||
                (p.message && p.message.includes(targetId))
            );
            if (matched) {
              markTokenConsumed(token);
              return res.status(200).json({
                verified: true,
                botProofHash: proofHash,
                reason: `🤖 Bot Meta Graph API xác thực bài Chia Sẻ công khai của [${snap.userHandle}]!`
              });
            }
            return res.status(200).json({
              verified: false,
              fraudDetected: true,
              reason: `🤖 Bot Facebook API: Chưa tìm thấy bài Chia Sẻ công khai chứa liên kết này trên trang cá nhân [${snap.userHandle}]. Không cộng Xu!`
            });
          }
        } catch {}
      }

      // Kiểm tra chênh lệch T1 vs T0 nếu không có OAuth nhưng có thể đọc được tổng số từ Graph/Page token
      const stats1 = await fetchFacebookGraphStats(snap.targetUrl || snap.targetHandle, userOAuthToken);
      if (action === 'follow' && snap.fbFollower0 !== null && stats1.followerCount !== null) {
        const d = stats1.followerCount - snap.fbFollower0;
        if (d >= 1) {
          markTokenConsumed(token);
          return res.status(200).json({
            verified: true,
            botProofHash: proofHash,
            reason: `🤖 Bot Facebook xác thực tăng trưởng +${d} Follower (${snap.fbFollower0} → ${stats1.followerCount})!`
          });
        }
        return res.status(200).json({
          verified: false,
          fraudDetected: true,
          reason: `🤖 Bot Facebook phát hiện Follower Fanpage không tăng (${snap.fbFollower0} → ${stats1.followerCount}). Không cộng Xu!`
        });
      }

      // Đối soát thêm kho sự kiện Meta Webhook thật đã đồng bộ trên Supabase (App 1574154307820968)
      const fbWebhookEvents = await fetchRecentFacebookWebhookEvents();
      const matchedWh = matchFacebookWebhookEvent(fbWebhookEvents, {
        action,
        userHandle: snap.userHandle,
        targetId,
        commentText,
        sinceMs: Number(snap.t0 || 0)
      });
      if (matchedWh) {
        markTokenConsumed(token);
        return res.status(200).json({
          verified: true,
          verificationTier: 'META_WEBHOOK_VERIFIED',
          botProofHash: proofHash,
          reason: `🤖 Bot Meta Webhook xác thực THẬT sự kiện [${matchedWh.field}/${matchedWh.item}] từ [${matchedWh.senderName || snap.userHandle}]!`
        });
      }

      return res.status(200).json({
        verified: false,
        fraudDetected: false,
        reason: `🤖 Bot Kiểm Soát Facebook: Chưa nhận được sự kiện Meta Webhook hoặc Facebook OAuth Token hợp lệ (user_likes / pages_read_engagement / user_posts) cho [${snap.userHandle}]. Hệ thống khóa không cộng Xu để chống gian lận!`
      });
    }

    return res.status(200).json({
      verified: false,
      fraudDetected: true,
      reason: '🤖 Bot Kiểm Soát: Nền tảng hoặc loại nhiệm vụ không hợp lệ.'
    });
  }

  // ════════════════════════════════════════════════════════════════════════
  // MODE 3: AUDIT RETENTION — BOT THƯỢNG THỪA QUÉT TỰ Ý HỦY FOLLOW / UNSUB
  // ════════════════════════════════════════════════════════════════════════
  if (mode === 'audit_retention') {
    const platform = String(body.platform || 'tiktok').toLowerCase();
    const rawUserHandle = String(body.userHandle || '').trim();
    const expectedMinFollowing = Number(body.expectedMinFollowing || 0);
    const userOAuthToken = String(body.userOAuthToken || '').trim();
    const activeFollowTargets = Array.isArray(body.activeFollowTargets) ? body.activeFollowTargets : [];

    if (!rawUserHandle || isBlacklistedAccount(rawUserHandle)) {
      return res.status(200).json({ ok: false, breachDetected: false, reason: 'Chưa nối tài khoản để hậu kiểm.' });
    }

    if (platform === 'tiktok') {
      const statsNow = await fetchTikTokAccountStats(rawUserHandle);
      if (statsNow.exists && statsNow.followingCount !== null && expectedMinFollowing > 0 && statsNow.followingCount < expectedMinFollowing) {
        const droppedCount = expectedMinFollowing - statsNow.followingCount;
        return res.status(200).json({
          ok: true,
          breachDetected: true,
          droppedCount,
          currentFollowingCount: statsNow.followingCount,
          expectedMinFollowing,
          reason: `🤖 Bot Thượng Thừa phát hiện [@${statsNow.handle}] đã tự ý HỦY FOLLOW (${statsNow.followingCount} < ngưỡng cam kết ${expectedMinFollowing}, tụt -${droppedCount} kênh)! Thu hồi Xu và phạt theo quy chế.`
        });
      }
      return res.status(200).json({
        ok: true,
        breachDetected: false,
        currentFollowingCount: statsNow.followingCount,
        expectedMinFollowing,
        reason: statsNow.exists
          ? `🛡️ Hậu kiểm TikTok [@${statsNow.handle}]: giữ nguyên trạng thái Follow (${statsNow.followingCount ?? '?'} đang follow).`
          : 'Không truy cập được số Đang Follow công khai lúc này.'
      });
    }

    if (platform === 'youtube' && userOAuthToken) {
      const breachedTargets = [];
      for (const rawTgt of activeFollowTargets.slice(0, 10)) {
        const { channelId } = extractYouTubeIds(rawTgt);
        if (!channelId) continue;
        try {
          const checkRes = await fetchWithTimeout(
            `https://www.googleapis.com/youtube/v3/subscriptions?part=id&mine=true&forChannelId=${encodeURIComponent(channelId)}`,
            { headers: { Authorization: `Bearer ${userOAuthToken}`, Accept: 'application/json' } },
            5000
          );
          if (checkRes.ok) {
            const j = await checkRes.json();
            if (!Array.isArray(j.items) || j.items.length === 0) {
              breachedTargets.push(String(rawTgt));
            }
          }
        } catch {}
      }
      const ytCheck = await fetchYouTubeSnapshotStats('', userOAuthToken);
      const countDropped =
        ytCheck.ytUserFollowingCount !== null && expectedMinFollowing > 0 && ytCheck.ytUserFollowingCount < expectedMinFollowing
          ? expectedMinFollowing - ytCheck.ytUserFollowingCount
          : 0;
      if (breachedTargets.length > 0 || countDropped > 0) {
        return res.status(200).json({
          ok: true,
          breachDetected: true,
          droppedCount: Math.max(breachedTargets.length, countDropped),
          breachedTargets,
          currentFollowingCount: ytCheck.ytUserFollowingCount,
          expectedMinFollowing,
          reason: `🤖 Bot Thượng Thừa YouTube phát hiện HỦY SUBSCRIBE (${breachedTargets.length ? `Kênh hủy: ${breachedTargets.join(', ')}` : `tụt -${countDropped} kênh`})! Thu hồi Xu & phạt ngay.`
        });
      }
      return res.status(200).json({
        ok: true,
        breachDetected: false,
        currentFollowingCount: ytCheck.ytUserFollowingCount,
        expectedMinFollowing,
        reason: '🛡️ Hậu kiểm YouTube OAuth: 100% kênh vẫn đang được Subscribe.'
      });
    }

    if (platform === 'facebook' && userOAuthToken) {
      const breachedTargets = [];
      for (const rawTgt of activeFollowTargets.slice(0, 10)) {
        const { targetId } = extractFacebookTarget(rawTgt);
        if (!targetId) continue;
        try {
          const checkRes = await fetchWithTimeout(
            `https://graph.facebook.com/v19.0/me/likes/${encodeURIComponent(targetId)}?access_token=${encodeURIComponent(userOAuthToken)}`,
            {},
            5000
          );
          if (checkRes.ok) {
            const j = await checkRes.json();
            if (!Array.isArray(j.data) || j.data.length === 0) {
              breachedTargets.push(String(rawTgt));
            }
          }
        } catch {}
      }
      if (breachedTargets.length > 0) {
        return res.status(200).json({
          ok: true,
          breachDetected: true,
          droppedCount: breachedTargets.length,
          breachedTargets,
          reason: `🤖 Bot Thượng Thừa Facebook phát hiện UNLIKE / BỎ THEO DÕI Fanpage: ${breachedTargets.join(', ')}!`
        });
      }
    }

    return res.status(200).json({
      ok: true,
      breachDetected: false,
      expectedMinFollowing,
      reason: '🛡️ Hậu kiểm hoàn tất: Chưa phát hiện hành vi hủy Follow.'
    });
  }

  return res.status(400).json({ error: 'Invalid bot mode' });
}
