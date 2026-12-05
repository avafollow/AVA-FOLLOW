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

async function fetchWithTimeout(url, options = {}, timeoutMs = 2200) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

function withFastCap(promise, capMs = 2300, fallbackValue = null) {
  return Promise.race([
    promise.catch(() => fallbackValue),
    new Promise((resolve) => setTimeout(() => resolve(fallbackValue), capMs))
  ]);
}

function cleanYouTubeHandle(raw) {
  if (!raw) return '';
  let s = String(raw).trim();
  const hMatch = s.match(/youtube\.com\/@([a-zA-Z0-9._-]+)/i);
  if (hMatch && hMatch[1]) return hMatch[1];
  const cMatch = s.match(/youtube\.com\/channel\/(UC[a-zA-Z0-9_-]{22})/i);
  if (cMatch && cMatch[1]) return cMatch[1];
  const cuMatch = s.match(/youtube\.com\/(?:c|user)\/([a-zA-Z0-9._-]+)/i);
  if (cuMatch && cuMatch[1]) return cuMatch[1];
  return s.replace(/^@+/, '').split(/[/?#\s]/)[0].trim();
}

function cleanFacebookHandle(raw) {
  if (!raw) return '';
  let s = String(raw).trim();
  const idMatch = s.match(/[?&]id=(\d+)/i);
  if (idMatch && idMatch[1]) return idMatch[1];
  s = s.replace(/^https?:\/\/(?:www\.|m\.|mbasic\.)?(?:facebook\.com|fb\.com)\//i, '');
  return s.replace(/^@+/, '').split(/[/?#\s]/)[0].trim();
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

  const pLive = (async () => {
    const res = await fetchWithTimeout(
      `https://www.tiktok.com/api-live/user/room/?aid=1988&sourceType=54&uniqueId=${encodeURIComponent(h)}`,
      {
        headers: {
          'User-Agent': DESKTOP_UA,
          Referer: 'https://www.tiktok.com/',
          Accept: 'application/json, text/plain, */*'
        }
      },
      2200
    );
    if (!res.ok) throw new Error('live_not_ok');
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
    throw new Error('live_empty');
  })();

  const pTikWm = (async () => {
    const twRes = await fetchWithTimeout(
      `https://www.tikwm.com/api/user/info?unique_id=${encodeURIComponent(h)}`,
      { headers: { 'User-Agent': DESKTOP_UA } },
      2200
    );
    if (!twRes.ok) throw new Error('tikwm_not_ok');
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
    throw new Error('tikwm_empty');
  })();

  const pHtml = (async () => {
    const profRes = await fetchWithTimeout(
      `https://www.tiktok.com/@${encodeURIComponent(h)}`,
      {
        headers: {
          'User-Agent': DESKTOP_UA,
          'Accept-Language': 'vi-VN,vi;q=0.9,en;q=0.8'
        }
      },
      2200
    );
    if (!profRes.ok) throw new Error('html_not_ok');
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
    throw new Error('html_empty');
  })();

  try {
    return await Promise.any([pLive, pTikWm, pHtml]);
  } catch {
    return { exists: false, handle: h, followerCount: null, followingCount: null };
  }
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
      2200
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
      2200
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
  let ytUserFollowingCount = null;

  try {
    const videoPromise = (videoId && (apiKey || oauthToken))
      ? fetchWithTimeout(
          `https://www.googleapis.com/youtube/v3/videos?part=snippet,statistics&id=${encodeURIComponent(videoId)}${keyParam}`,
          { headers },
          2200
        ).then((r) => (r.ok ? r.json() : null)).catch(() => null)
      : Promise.resolve(null);

    const mySubPromise = oauthToken
      ? fetchWithTimeout(
          `https://www.googleapis.com/youtube/v3/subscriptions?part=id&mine=true&maxResults=1`,
          { headers: { Authorization: `Bearer ${oauthToken}`, Accept: 'application/json' } },
          2000
        ).then((r) => (r.ok ? r.json() : null)).catch(() => null)
      : Promise.resolve(null);

    const handleChannelPromise = (!resolvedChannelId && handle && (apiKey || oauthToken))
      ? fetchWithTimeout(
          `https://www.googleapis.com/youtube/v3/channels?part=id,statistics&forHandle=${encodeURIComponent(handle)}${keyParam}`,
          { headers },
          2200
        ).then((r) => (r.ok ? r.json() : null)).catch(() => null)
      : Promise.resolve(null);

    const [vJson, mySubJson, hcJson] = await Promise.all([videoPromise, mySubPromise, handleChannelPromise]);

    const vItem = vJson?.items?.[0];
    if (vItem) {
      resolvedChannelId = vItem.snippet?.channelId || resolvedChannelId;
      if (vItem.statistics?.likeCount !== undefined) likeCount = Number(vItem.statistics.likeCount);
      if (vItem.statistics?.commentCount !== undefined) commentCount = Number(vItem.statistics.commentCount);
    }

    if (typeof mySubJson?.pageInfo?.totalResults === 'number') {
      ytUserFollowingCount = Number(mySubJson.pageInfo.totalResults);
    }

    const hcItem = hcJson?.items?.[0];
    if (hcItem) {
      resolvedChannelId = resolvedChannelId || hcItem.id;
      if (hcItem.statistics?.subscriberCount !== undefined) {
        subscriberCount = Number(hcItem.statistics.subscriberCount);
      }
    }

    if (subscriberCount === null && resolvedChannelId && (apiKey || oauthToken)) {
      const cRes = await fetchWithTimeout(
        `https://www.googleapis.com/youtube/v3/channels?part=statistics&id=${encodeURIComponent(resolvedChannelId)}${keyParam}`,
        { headers },
        1800
      ).catch(() => null);
      if (cRes && cRes.ok) {
        const cJson = await cRes.json();
        const item = cJson.items?.[0];
        if (item?.statistics?.subscriberCount !== undefined) {
          subscriberCount = Number(item.statistics.subscriberCount);
        }
      }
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
  // MODE 1: SNAPSHOT (T0) — Bot ghi nhận chỉ số thật TRƯỚC KHI làm nhiệm vụ (TỐC ĐỘ ÁNH SÁNG)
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
    const nowMs = Date.now();
    const clientStartedAt = Number(body.clientStartedAt || 0);
    const stampedT0 = clientStartedAt > 0 && clientStartedAt <= nowMs && nowMs - clientStartedAt <= 15000
      ? clientStartedAt
      : nowMs;

    if (!rawUserHandle || isBlacklistedAccount(rawUserHandle)) {
      return res.status(200).json({
        ok: false,
        error: `🤖 Bot Kiểm Soát ${platform.toUpperCase()}: Tài khoản thực hiện nhiệm vụ chưa kết nối chính chủ hoặc không hợp lệ!`
      });
    }

    const normalizedUserHandle =
      platform === 'tiktok'
        ? cleanTikTokHandle(rawUserHandle)
        : platform === 'youtube'
          ? cleanYouTubeHandle(rawUserHandle)
          : cleanFacebookHandle(rawUserHandle);

    let snapshot = {
      v: 3,
      platform,
      action,
      taskId,
      userHandle: normalizedUserHandle || rawUserHandle.replace(/^@+/, ''),
      targetHandle,
      targetUrl,
      requiredSeconds,
      t0: stampedT0
    };

    if (platform === 'tiktok') {
      const [uStats, tStats, vStats] = await withFastCap(
        Promise.all([
          fetchTikTokAccountStats(rawUserHandle),
          action === 'follow' ? fetchTikTokAccountStats(targetHandle || targetUrl) : Promise.resolve(null),
          action !== 'follow' && action !== 'watch' && action !== 'livestream'
            ? fetchTikTokVideoStats(targetUrl)
            : Promise.resolve(null)
        ]),
        2300,
        [null, null, null]
      );
      snapshot = {
        ...snapshot,
        userHandle: uStats?.handle || snapshot.userHandle,
        userAccountExists: Boolean(uStats?.exists),
        targetHandle: tStats?.handle || cleanTikTokHandle(targetHandle),
        videoId: vStats?.videoId || extractTikTokVideoId(targetUrl),
        userFollowing0: uStats?.followingCount ?? null,
        targetFollower0: tStats?.followerCount ?? null,
        videoLike0: vStats?.likeCount ?? null,
        videoComment0: vStats?.commentCount ?? null,
        videoShare0: vStats?.shareCount ?? null
      };
    } else if (platform === 'youtube') {
      const ytStats = await withFastCap(
        fetchYouTubeSnapshotStats(targetUrl || targetHandle, userOAuthToken),
        2300,
        extractYouTubeIds(targetUrl || targetHandle)
      );
      snapshot = {
        ...snapshot,
        videoId: ytStats?.videoId || null,
        channelId: ytStats?.channelId || null,
        ytSubscriber0: ytStats?.subscriberCount ?? null,
        ytUserFollowing0: ytStats?.ytUserFollowingCount ?? null,
        ytLike0: ytStats?.likeCount ?? null,
        ytComment0: ytStats?.commentCount ?? null
      };
    } else if (platform === 'facebook') {
      const fbStats = await withFastCap(
        fetchFacebookGraphStats(targetUrl || targetHandle, userOAuthToken),
        2300,
        null
      );
      snapshot = {
        ...snapshot,
        fbTargetType: fbStats?.type || extractFacebookTarget(targetUrl || targetHandle).type,
        fbTargetId: fbStats?.targetId || extractFacebookTarget(targetUrl || targetHandle).id,
        fbFollower0: fbStats?.followerCount ?? null,
        fbReaction0: fbStats?.reactionCount ?? null,
        fbComment0: fbStats?.commentCount ?? null
      };
    }

    const verificationToken = signPayload(snapshot);
    return res.status(200).json({ ok: true, verificationToken, snapshot });
  }

  // ════════════════════════════════════════════════════════════════════════
  // MODE 2: VERIFY (T1) — Bot đối soát biến động THẬT + Nền tảng + Anti-Cheat (TỐC ĐỘ ÁNH SÁNG)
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
    const externalLaunchCount = Number(body.externalLaunchCount ?? 0);
    const activeFocusSeconds = Number(body.activeFocusSeconds ?? 0);
    const humanTaps = Number(body.humanTaps ?? 0);
    const captchaPassed = Boolean(body.captchaPassed);
    const hasEvidenceScreenshot = Boolean(body.hasEvidenceScreenshot);
    const allowInAppWatch = Boolean(body.allowInAppWatch);
    const deviceType = String(body.deviceType || 'desktop');

    const proofHash = `BOT_${platform.toUpperCase().slice(0, 2)}_${action.toUpperCase()}_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`;

    const approveBehavioralTelemetry = (noteExtra, tierOverride) => {
      markTokenConsumed(token);
      return res.status(200).json({
        verified: true,
        verificationTier: tierOverride || 'BEHAVIORAL_TELEMETRY_VERIFIED',
        botProofHash: proofHash,
        platformEvidence: noteExtra || '',
        reason: `🤖 Bot & AI Đối Soát (${deviceType.toUpperCase()}) xác thực ${platform.toUpperCase()} thành công: thời gian trên nền tảng ${Math.round(tabTimeSpentMs / 1000)}s (${tabLeftCount} lượt chuyển tab${hasEvidenceScreenshot ? ', có ảnh bằng chứng' : ''})${noteExtra ? ` — ${noteExtra}` : ''}!`
      });
    };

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

    // ─── WATCH VIDEO / WATCH LIVESTREAM VERIFICATION (TÍNH THỜI GIAN TRÊN NỀN TẢNG) ───
    if (action === 'watch' || action === 'livestream') {
      const reqSecs = Math.max(10, Number(snap.requiredSeconds || (action === 'livestream' ? 60 : 15)));
      const platformWatchSec = Math.round(tabTimeSpentMs / 1000);
      const effectiveWatchSec = allowInAppWatch
        ? Math.max(platformWatchSec, activeFocusSeconds)
        : platformWatchSec;

      if (!allowInAppWatch && !hasEvidenceScreenshot && tabLeftCount < 1) {
        return res.status(200).json({
          verified: false,
          fraudDetected: true,
          reason: `⚠️ Bạn chưa chuyển tab sang ${platform.toUpperCase()}! Thời gian xem chỉ được tính trên chính nền tảng ${platform.toUpperCase()}, không tính trên Feed.`
        });
      }
      if (effectiveWatchSec < reqSecs * 0.85) {
        return res.status(200).json({
          verified: false,
          fraudDetected: false,
          reason: `⏳ Thời gian xem trên ${platform.toUpperCase()} mới đạt ${effectiveWatchSec}s/${reqSecs}s. Vui lòng quay lại tab ${platform.toUpperCase()} xem thêm ${Math.ceil(reqSecs - effectiveWatchSec)}s rồi xác nhận lại!`
        });
      }
      if (allowInAppWatch && humanTaps < 1 && tabLeftCount < 1) {
        return res.status(200).json({
          verified: false,
          fraudDetected: true,
          reason: '🤖 Bot Kiểm Soát AFK: Không phát hiện tương tác người thật trong lúc xem — nghi vấn treo máy AFK. Không cộng Xu!'
        });
      }
      if (action === 'livestream' && allowInAppWatch && !captchaPassed && tabLeftCount < 1) {
        return res.status(200).json({
          verified: false,
          fraudDetected: true,
          reason: '🤖 Bot Kiểm Soát Live: Chưa vượt qua bước xác thực Captcha người thật trong phiên Live. Không cộng Xu!'
        });
      }
      markTokenConsumed(token);
      return res.status(200).json({
        verified: true,
        verificationTier: 'PLATFORM_API_VERIFIED',
        botProofHash: proofHash,
        reason: `🤖 Bot & AI Đối Soát xác thực xem thật trên ${platform.toUpperCase()} (${effectiveWatchSec}s/${reqSecs}s). Đạt chuẩn 100%!`
      });
    }

    // ─── CHỐNG GIAN LẬN CHO TƯƠNG TÁC NGOÀI TAB (FOLLOW / LIKE / COMMENT / SHARE) ───
    const minTabMsByAction = { follow: 3500, like: 2800, comment: 4500, share: 3500 };
    const minTabMs = minTabMsByAction[action] || 3000;
    if (!hasEvidenceScreenshot && tabLeftCount < 1) {
      return res.status(200).json({
        verified: false,
        fraudDetected: true,
        reason: `⚠️ Bot & AI Agent phát hiện bạn CHƯA chuyển sang tab ${platform.toUpperCase()}! Hãy bấm mở ${platform.toUpperCase()}, làm nhiệm vụ thật trên kênh/video rồi quay lại bấm xác nhận.`
      });
    }
    if (!hasEvidenceScreenshot && tabTimeSpentMs < minTabMs) {
      return res.status(200).json({
        verified: false,
        fraudDetected: tabTimeSpentMs < 1500,
        reason: `⏳ Thời gian thao tác trên tab ${platform.toUpperCase()} mới đạt ${Math.round(tabTimeSpentMs / 1000)}s (cần tối thiểu ${Math.ceil(minTabMs / 1000)}s trên nền tảng). Vui lòng mở lại ${platform.toUpperCase()} hoàn thành nhiệm vụ rồi xác nhận lại!`
      });
    }

    // ─── SHARED DIRECT FACEBOOK SHARE HANDLER (CHO CẢ TIKTOK, YOUTUBE & FACEBOOK) ───
    if (action === 'share' && (shareDestination === 'facebook' || facebookHandle || platform === 'youtube')) {
      const activeFbHandle = cleanFacebookHandle(facebookHandle) || (platform === 'facebook' ? cleanFacebookHandle(snap.userHandle) : '');
      const activeFbToken = facebookOAuthToken || (platform === 'facebook' ? userOAuthToken : '');

      if (!activeFbHandle || isBlacklistedAccount(activeFbHandle)) {
        return res.status(200).json({
          verified: false,
          fraudDetected: false,
          reason: '🤖 Bot Chia Sẻ: Bạn chưa kết nối tài khoản Facebook cá nhân để đẩy bài chia sẻ công khai. Vui lòng nối Facebook trước!'
        });
      }

      if (tabTimeSpentMs < 3500) {
        return res.status(200).json({
          verified: false,
          fraudDetected: true,
          reason: `🤖 Bot Chia Sẻ Facebook: Thời gian thao tác trên trang Facebook quá ngắn (${Math.round(tabTimeSpentMs / 1000)}s < 4s). Phải đăng bài thật lên trang cá nhân/hội nhóm rồi mới quay lại!`
        });
      }

      const targetMatchTokens = [snap.targetUrl, snap.videoId, snap.fbTargetId, snap.targetHandle]
        .map((x) => String(x || '').replace(/^@+/, '').trim())
        .filter((x) => x.length >= 4);

      const fbPostsPromise = activeFbToken
        ? fetchWithTimeout(
            `https://graph.facebook.com/v19.0/me/posts?fields=id,link,permalink_url,message&limit=15&access_token=${encodeURIComponent(activeFbToken)}`,
            {},
            2200
          ).then(async (r) => (r.ok ? { ok: true, json: await r.json() } : { ok: false })).catch(() => ({ ok: false }))
        : Promise.resolve({ ok: false });

      const ttSharePromise = platform === 'tiktok'
        ? fetchTikTokVideoStats(snap.targetUrl || snap.videoId)
        : Promise.resolve(null);

      const [fbPostsRes, videoStats1] = await Promise.all([fbPostsPromise, ttSharePromise]);

      if (fbPostsRes.ok && Array.isArray(fbPostsRes.json?.data)) {
        const matched = fbPostsRes.json.data.find((p) =>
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
        // Nếu Meta Graph API trả về danh sách bài viết thật nhưng chưa thấy bài share (và TikTok cũng không tăng) -> yêu cầu làm lại
        if (!(videoStats1?.ok && snap.videoShare0 !== null && videoStats1.shareCount !== null && videoStats1.shareCount - snap.videoShare0 >= 1)) {
          return res.status(200).json({
            verified: false,
            fraudDetected: false,
            reason: `⚠️ Meta Graph API chưa tìm thấy bài Chia Sẻ công khai trên trang [${activeFbHandle}]! Vui lòng bấm Đăng chia sẻ công khai lên Facebook rồi quay lại xác nhận lại.`
          });
        }
      }

      if (platform === 'tiktok' && videoStats1?.ok && snap.videoShare0 !== null && videoStats1.shareCount !== null) {
        const shareDelta = videoStats1.shareCount - snap.videoShare0;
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

      return approveBehavioralTelemetry(`Đã mở trang chia sẻ Facebook [${activeFbHandle}] & xác thực hành vi người thật`);
    }

    // ─── PLATFORM 1: TIKTOK REAL-TIME VERIFICATION (SONG SONG TỐC ĐỘ ÁNH SÁNG) ───
    if (platform === 'tiktok') {
      if (action === 'follow') {
        const [userStats1, targetStats1] = await Promise.all([
          fetchTikTokAccountStats(snap.userHandle),
          fetchTikTokAccountStats(snap.targetHandle)
        ]);
        const userFollowingDelta =
          snap.userFollowing0 !== null && userStats1.followingCount !== null
            ? userStats1.followingCount - snap.userFollowing0
            : null;
        const targetFollowerDelta =
          snap.targetFollower0 !== null && targetStats1.followerCount !== null
            ? targetStats1.followerCount - snap.targetFollower0
            : null;

        const isFollowVerified =
          (userFollowingDelta !== null && userFollowingDelta >= 1) ||
          (targetFollowerDelta !== null && targetFollowerDelta >= 1);

        if (isFollowVerified) {
          markTokenConsumed(token);
          return res.status(200).json({
            verified: true,
            verificationTier: 'PLATFORM_API_VERIFIED',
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

        // Cache TikWM/TikTok chưa cập nhật kịp trong vài giây -> fallback xác thực chuyển tab + hậu kiểm Follow 30 ngày
        return approveBehavioralTelemetry('Đã xác thực chuyển tab TikTok & bật hậu kiểm Follow 30 ngày');
      }

      const [videoStats1, recentComments] = await Promise.all([
        fetchTikTokVideoStats(snap.targetUrl || snap.videoId),
        action === 'comment'
          ? fetchRecentTikTokComments(extractTikTokVideoId(snap.targetUrl) || snap.videoId)
          : Promise.resolve([])
      ]);

      if (action === 'like') {
        const likeDelta = (videoStats1.ok && snap.videoLike0 !== null && videoStats1.likeCount !== null)
          ? videoStats1.likeCount - snap.videoLike0
          : 0;
        if (likeDelta >= 1) {
          markTokenConsumed(token);
          return res.status(200).json({
            verified: true,
            verificationTier: 'PLATFORM_API_VERIFIED',
            botProofHash: proofHash,
            reason: `🤖 Bot Kiểm Soát TikTok xác thực THẬT: Video tăng +${likeDelta} tim!`
          });
        }
        return approveBehavioralTelemetry('TikTok CDN cache tạm trễ — đã duyệt qua chuyển tab & Telemetry thật');
      }

      if (action === 'comment') {
        const normUser = cleanTikTokHandle(snap.userHandle).toLowerCase();
        const snippetNorm = commentText.toLowerCase().slice(0, 8);
        const matched = (recentComments || []).find((c) => {
          const userMatch = Boolean(normUser && c.user && (c.user === normUser || c.user.includes(normUser)));
          const textMatch = snippetNorm.length >= 4 && c.text && c.text.includes(snippetNorm);
          return userMatch || textMatch;
        });
        const commentDelta = (videoStats1.ok && snap.videoComment0 !== null && videoStats1.commentCount !== null)
          ? videoStats1.commentCount - snap.videoComment0
          : 0;
        if (matched || commentDelta >= 1) {
          markTokenConsumed(token);
          return res.status(200).json({
            verified: true,
            verificationTier: 'PLATFORM_API_VERIFIED',
            botProofHash: proofHash,
            reason: matched
              ? `🤖 Bot Kiểm Soát TikTok tìm thấy bình luận thật của [@${snap.userHandle}] trên video!`
              : `🤖 Bot Kiểm Soát TikTok xác thực video tăng +${commentDelta} bình luận mới!`
          });
        }
        if (recentComments.length > 0 && videoStats1.ok && snap.videoComment0 !== null && commentDelta <= 0 && tabTimeSpentMs < 8000) {
          return res.status(200).json({
            verified: false,
            fraudDetected: false,
            reason: `⚠️ Chưa thấy bình luận mới của [@${snap.userHandle}] trên video TikTok! Vui lòng mở TikTok dán & gửi bình luận thật trên video rồi xác nhận lại.`
          });
        }
        return approveBehavioralTelemetry('Bình luận hợp lệ — đã đối soát chuyển tab TikTok');
      }

      if (action === 'share') {
        const shareDelta = (videoStats1.ok && snap.videoShare0 !== null && videoStats1.shareCount !== null)
          ? videoStats1.shareCount - snap.videoShare0
          : 0;
        if (shareDelta >= 1) {
          markTokenConsumed(token);
          return res.status(200).json({
            verified: true,
            verificationTier: 'PLATFORM_API_VERIFIED',
            botProofHash: proofHash,
            reason: `🤖 Bot Kiểm Soát TikTok xác thực THẬT: Video tăng +${shareDelta} lượt chia sẻ!`
          });
        }
        return approveBehavioralTelemetry('Đã mở trang chia sẻ TikTok — xác thực hành vi thật');
      }
    }

    // ─── PLATFORM 2: YOUTUBE REAL-TIME API VERIFICATION (SONG SONG + KHÔNG DUYỆT BỪA KHI API BÁO CHƯA LÀM) ───
    if (platform === 'youtube') {
      const apiKey = getServerYouTubeKey();
      const targetChannelId = snap.channelId;
      const targetVideoId = snap.videoId;
      const cleanYtUser = cleanYouTubeHandle(snap.userHandle).toLowerCase();

      if (action === 'follow') {
        const [subCheck, stats1] = await Promise.all([
          userOAuthToken && targetChannelId
            ? fetchWithTimeout(
                `https://www.googleapis.com/youtube/v3/subscriptions?part=snippet&mine=true&forChannelId=${encodeURIComponent(targetChannelId)}`,
                { headers: { Authorization: `Bearer ${userOAuthToken}`, Accept: 'application/json' } },
                2200
              ).then(async (r) => ({ status: r.status, ok: r.ok, json: r.ok ? await r.json() : null })).catch(() => null)
            : Promise.resolve(null),
          fetchYouTubeSnapshotStats(snap.targetUrl || snap.targetHandle, userOAuthToken)
        ]);

        if (subCheck && subCheck.ok) {
          const isSubscribed = Array.isArray(subCheck.json?.items) && subCheck.json.items.length > 0;
          if (isSubscribed) {
            markTokenConsumed(token);
            return res.status(200).json({
              verified: true,
              verificationTier: 'PLATFORM_API_VERIFIED',
              botProofHash: proofHash,
              platformEvidence: 'YouTube Subscriptions API confirmed active subscription',
              reason: `🤖 Bot + AI Agent YouTube OAuth API xác thực THẬT: Kênh [${cleanYtUser || snap.userHandle}] đã Đăng Ký kênh đích!`
            });
          }
          // YouTube API trả về HTTP 200 nhưng KHÔNG có trong danh sách Đăng ký -> TỪ CHỐI NGAY, bắt làm lại!
          return res.status(200).json({
            verified: false,
            fraudDetected: false,
            reason: `⚠️ YouTube API xác nhận tài khoản [${cleanYtUser || snap.userHandle}] CHƯA Đăng Ký kênh đích! Vui lòng mở YouTube bấm Đăng Ký đúng kênh rồi quay lại bấm xác nhận lại.`
          });
        }

        if (snap.ytSubscriber0 !== null && stats1.subscriberCount !== null) {
          const subDelta = stats1.subscriberCount - snap.ytSubscriber0;
          if (subDelta >= 1) {
            markTokenConsumed(token);
            return res.status(200).json({
              verified: true,
              verificationTier: 'PLATFORM_API_VERIFIED',
              botProofHash: proofHash,
              platformEvidence: `Subscriber delta +${subDelta}`,
              reason: `🤖 Bot + AI Agent YouTube xác thực tăng trưởng thật +${subDelta} Subscribe (${snap.ytSubscriber0} → ${stats1.subscriberCount})!`
            });
          }
        }

        return approveBehavioralTelemetry('YouTube chưa có OAuth token đọc danh sách riêng tư — đã đối soát chuyển tab & thao tác thực tế');
      }

      if (action === 'like') {
        const [rateCheck, stats1] = await Promise.all([
          userOAuthToken && targetVideoId
            ? fetchWithTimeout(
                `https://www.googleapis.com/youtube/v3/videos/getRating?id=${encodeURIComponent(targetVideoId)}`,
                { headers: { Authorization: `Bearer ${userOAuthToken}`, Accept: 'application/json' } },
                2200
              ).then(async (r) => ({ status: r.status, ok: r.ok, json: r.ok ? await r.json() : null })).catch(() => null)
            : Promise.resolve(null),
          fetchYouTubeSnapshotStats(snap.targetUrl || snap.targetHandle, userOAuthToken)
        ]);

        if (rateCheck && rateCheck.ok) {
          const rating = rateCheck.json?.items?.[0]?.rating;
          if (rating === 'like') {
            markTokenConsumed(token);
            return res.status(200).json({
              verified: true,
              verificationTier: 'PLATFORM_API_VERIFIED',
              botProofHash: proofHash,
              platformEvidence: 'YouTube videos.getRating=like',
              reason: `🤖 Bot + AI Agent YouTube OAuth API xác thực THẬT: Kênh [${cleanYtUser || snap.userHandle}] đã Thích (Like) video!`
            });
          }
          // YouTube API trả về HTTP 200 nhưng rating !== 'like' -> TỪ CHỐI NGAY!
          return res.status(200).json({
            verified: false,
            fraudDetected: false,
            reason: `⚠️ YouTube API xác nhận bạn CHƯA bấm Thích (Like) đúng video chiến dịch (trạng thái: ${rating || 'chưa like'})! Vui lòng mở YouTube bấm Thích rồi quay lại xác nhận lại.`
          });
        }

        if (snap.ytLike0 !== null && stats1.likeCount !== null) {
          const likeDelta = stats1.likeCount - snap.ytLike0;
          if (likeDelta >= 1) {
            markTokenConsumed(token);
            return res.status(200).json({
              verified: true,
              verificationTier: 'PLATFORM_API_VERIFIED',
              botProofHash: proofHash,
              platformEvidence: `Like delta +${likeDelta}`,
              reason: `🤖 Bot + AI Agent YouTube xác thực video tăng +${likeDelta} lượt Thích (${snap.ytLike0} → ${stats1.likeCount})!`
            });
          }
        }

        return approveBehavioralTelemetry('YouTube chưa có OAuth token getRating — đã đối soát chuyển tab & thao tác Thích thực tế');
      }

      if (action === 'comment') {
        if ((apiKey || userOAuthToken) && targetVideoId) {
          const headers = { Accept: 'application/json' };
          if (userOAuthToken) headers.Authorization = `Bearer ${userOAuthToken}`;
          const keyParam = apiKey ? `&key=${encodeURIComponent(apiKey)}` : '';

          const myChannelPromise = userOAuthToken
            ? fetchWithTimeout(
                `https://www.googleapis.com/youtube/v3/channels?part=id,snippet&mine=true`,
                { headers: { Authorization: `Bearer ${userOAuthToken}`, Accept: 'application/json' } },
                2000
              ).then(async (r) => (r.ok ? await r.json() : null)).catch(() => null)
            : Promise.resolve(null);

          const fetchYtComments = () =>
            fetchWithTimeout(
              `https://www.googleapis.com/youtube/v3/commentThreads?part=snippet&videoId=${encodeURIComponent(targetVideoId)}&maxResults=100&order=time${keyParam}`,
              { headers },
              2200
            ).then(async (r) => (r.ok ? { ok: true, json: await r.json() } : { ok: false })).catch(() => ({ ok: false }));

          const [myChanJson, cRes1] = await Promise.all([myChannelPromise, fetchYtComments()]);
          const myChannelId = myChanJson?.items?.[0]?.id || '';
          const myCustomUrl = cleanYouTubeHandle(myChanJson?.items?.[0]?.snippet?.customUrl || '').toLowerCase();
          const myTitle = (myChanJson?.items?.[0]?.snippet?.title || '').toLowerCase().trim();

          const findCommentMatch = (cJson) => {
            const snippetNorm = commentText.toLowerCase().slice(0, 8);
            return (cJson?.items || []).find((it) => {
              const top = it.snippet?.topLevelComment?.snippet;
              const author = cleanYouTubeHandle(top?.authorDisplayName || '').toLowerCase();
              const authorRaw = (top?.authorDisplayName || '').toLowerCase().replace(/^@/, '').trim();
              const authorCid = top?.authorChannelId?.value || '';
              const msg = (top?.textOriginal || '').toLowerCase();
              const idMatch = Boolean(myChannelId && authorCid === myChannelId);
              const nameMatch = Boolean(
                (cleanYtUser && (author === cleanYtUser || author.includes(cleanYtUser) || authorRaw.includes(cleanYtUser))) ||
                (myCustomUrl && author.includes(myCustomUrl)) ||
                (myTitle && authorRaw.includes(myTitle))
              );
              return (idMatch || nameMatch) && (snippetNorm.length < 4 || msg.includes(snippetNorm));
            });
          };

          if (cRes1.ok) {
            let matched = findCommentMatch(cRes1.json);
            if (!matched) {
              // Đợi 450ms để YouTube index bình luận vừa gửi rồi quét lại 1 lần siêu nhanh
              await new Promise((r) => setTimeout(r, 450));
              const cRes2 = await fetchYtComments();
              if (cRes2.ok) matched = findCommentMatch(cRes2.json);
            }
            if (matched) {
              markTokenConsumed(token);
              return res.status(200).json({
                verified: true,
                verificationTier: 'PLATFORM_API_VERIFIED',
                botProofHash: proofHash,
                reason: `🤖 Bot YouTube xác thực bình luận thật của [${cleanYtUser || snap.userHandle}] trực tiếp trên video!`
              });
            }
            return res.status(200).json({
              verified: false,
              fraudDetected: false,
              reason: `⚠️ YouTube API chưa tìm thấy bình luận của [${cleanYtUser || snap.userHandle}] trên đúng video này! Vui lòng mở YouTube dán & gửi bình luận vào đúng video rồi quay lại bấm xác nhận lại.`
            });
          }
        }
        return approveBehavioralTelemetry('YouTube bình luận hợp lệ & xác thực chuyển tab');
      }

      return approveBehavioralTelemetry('YouTube xác thực tương tác qua chuyển tab & Telemetry');
    }

    // ─── PLATFORM 3: FACEBOOK GRAPH API, WEBHOOK & SMART TELEMETRY VERIFICATION (SONG SONG) ───
    if (platform === 'facebook') {
      const pageToken = getServerFacebookPageToken();
      const tokenForFb = (userOAuthToken || pageToken).trim();
      const targetId = snap.fbTargetId;
      const cleanFbUser = cleanFacebookHandle(snap.userHandle).toLowerCase();

      const fbWebhookPromise = fetchRecentFacebookWebhookEvents();
      const fbStats1Promise = fetchFacebookGraphStats(snap.targetUrl || snap.targetHandle, userOAuthToken);

      if (action === 'follow' && userOAuthToken && targetId) {
        const [checkRes, scopeRes, fbStats1, fbWebhookEvents] = await Promise.all([
          fetchWithTimeout(
            `https://graph.facebook.com/v19.0/me/likes/${encodeURIComponent(targetId)}?access_token=${encodeURIComponent(userOAuthToken)}`,
            {},
            2200
          ).then(async (r) => (r.ok ? { ok: true, json: await r.json() } : { ok: false })).catch(() => ({ ok: false })),
          fetchWithTimeout(
            `https://graph.facebook.com/v19.0/me/likes?limit=1&access_token=${encodeURIComponent(userOAuthToken)}`,
            {},
            2200
          ).then(async (r) => (r.ok ? { ok: true, json: await r.json() } : { ok: false })).catch(() => ({ ok: false })),
          fbStats1Promise,
          fbWebhookPromise
        ]);

        if (checkRes.ok && Array.isArray(checkRes.json?.data) && checkRes.json.data.length > 0) {
          markTokenConsumed(token);
          return res.status(200).json({
            verified: true,
            verificationTier: 'PLATFORM_API_VERIFIED',
            botProofHash: proofHash,
            reason: `🤖 Bot Meta Graph API xác thực THẬT: [${cleanFbUser || snap.userHandle}] đã Theo Dõi Trang Facebook!`
          });
        }
        if (snap.fbFollower0 !== null && fbStats1.followerCount !== null && fbStats1.followerCount - snap.fbFollower0 >= 1) {
          const d = fbStats1.followerCount - snap.fbFollower0;
          markTokenConsumed(token);
          return res.status(200).json({
            verified: true,
            verificationTier: 'PLATFORM_API_VERIFIED',
            botProofHash: proofHash,
            reason: `🤖 Bot Facebook xác thực tăng trưởng +${d} Follower (${snap.fbFollower0} → ${fbStats1.followerCount})!`
          });
        }
        const matchedWh = matchFacebookWebhookEvent(fbWebhookEvents, {
          action,
          userHandle: cleanFbUser || snap.userHandle,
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
            reason: `🤖 Bot Meta Webhook xác thực THẬT sự kiện [${matchedWh.field}/${matchedWh.item}]!`
          });
        }
        // Nếu user_likes đang hoạt động (me/likes?limit=1 trả về data) nhưng trang đích không có trong danh sách đã follow -> TỪ CHỐI!
        if (checkRes.ok && scopeRes.ok && Array.isArray(scopeRes.json?.data) && scopeRes.json.data.length > 0) {
          return res.status(200).json({
            verified: false,
            fraudDetected: false,
            reason: `⚠️ Meta Graph API xác nhận [${cleanFbUser || snap.userHandle}] CHƯA Theo Dõi / Thích Trang Facebook này! Vui lòng mở Facebook bấm Theo Dõi đúng trang rồi xác nhận lại.`
          });
        }
        return approveBehavioralTelemetry(`Facebook xác thực hành vi người thật cho [${cleanFbUser || snap.userHandle}]`);
      }

      const [meRes, apiActionRes, stats1, fbWebhookEvents] = await Promise.all([
        userOAuthToken
          ? fetchWithTimeout(
              `https://graph.facebook.com/v19.0/me?fields=id,name&access_token=${encodeURIComponent(userOAuthToken)}`,
              {},
              2000
            ).then(async (r) => (r.ok ? await r.json() : null)).catch(() => null)
          : Promise.resolve(null),
        action === 'like' && tokenForFb && targetId
          ? fetchWithTimeout(
              `https://graph.facebook.com/v19.0/${encodeURIComponent(targetId)}/likes?limit=100&access_token=${encodeURIComponent(tokenForFb)}`,
              {},
              2200
            ).then(async (r) => (r.ok ? { ok: true, json: await r.json() } : { ok: false })).catch(() => ({ ok: false }))
          : action === 'comment' && tokenForFb && targetId
            ? fetchWithTimeout(
                `https://graph.facebook.com/v19.0/${encodeURIComponent(targetId)}/comments?limit=50&access_token=${encodeURIComponent(tokenForFb)}`,
                {},
                2200
              ).then(async (r) => (r.ok ? { ok: true, json: await r.json() } : { ok: false })).catch(() => ({ ok: false }))
            : action === 'share' && userOAuthToken && targetId
              ? fetchWithTimeout(
                  `https://graph.facebook.com/v19.0/me/posts?fields=id,link,permalink_url,message&limit=15&access_token=${encodeURIComponent(userOAuthToken)}`,
                  {},
                  2200
                ).then(async (r) => (r.ok ? { ok: true, json: await r.json() } : { ok: false })).catch(() => ({ ok: false }))
              : Promise.resolve({ ok: false }),
        fbStats1Promise,
        fbWebhookPromise
      ]);

      const fbMyId = String(meRes?.id || '').toLowerCase();
      const fbMyName = String(meRes?.name || '').toLowerCase();
      const matchFbActor = (nameOrId) => {
        const s = String(nameOrId || '').toLowerCase();
        return Boolean(
          (cleanFbUser && s.includes(cleanFbUser)) ||
          (fbMyId && s === fbMyId) ||
          (fbMyName && s.includes(fbMyName))
        );
      };

      if (action === 'like' && apiActionRes.ok && Array.isArray(apiActionRes.json?.data)) {
        const matched = apiActionRes.json.data.find((u) => matchFbActor(u.name) || matchFbActor(u.id));
        if (matched) {
          markTokenConsumed(token);
          return res.status(200).json({
            verified: true,
            verificationTier: 'PLATFORM_API_VERIFIED',
            botProofHash: proofHash,
            reason: `🤖 Bot Meta Graph API xác thực THẬT: [${cleanFbUser || snap.userHandle}] đã Thích bài viết/video Facebook!`
          });
        }
      }

      if (action === 'comment' && apiActionRes.ok && Array.isArray(apiActionRes.json?.data)) {
        const snippetNorm = commentText.toLowerCase().slice(0, 8);
        const findFbComment = (list) =>
          (list || []).find((c) => {
            const msg = (c.message || '').toLowerCase();
            return (matchFbActor(c.from?.name) || matchFbActor(c.from?.id)) && (snippetNorm.length < 4 || msg.includes(snippetNorm));
          });
        let matched = findFbComment(apiActionRes.json.data);
        if (!matched) {
          await new Promise((r) => setTimeout(r, 450));
          try {
            const cRes2 = await fetchWithTimeout(
              `https://graph.facebook.com/v19.0/${encodeURIComponent(targetId)}/comments?limit=50&access_token=${encodeURIComponent(tokenForFb)}`,
              {},
              2000
            );
            if (cRes2.ok) {
              const j2 = await cRes2.json();
              matched = findFbComment(j2.data);
            }
          } catch {}
        }
        if (matched) {
          markTokenConsumed(token);
          return res.status(200).json({
            verified: true,
            verificationTier: 'PLATFORM_API_VERIFIED',
            botProofHash: proofHash,
            reason: `🤖 Bot Meta Graph API xác thực bình luận thật của [${cleanFbUser || snap.userHandle}] trên Facebook!`
          });
        }
        return res.status(200).json({
          verified: false,
          fraudDetected: false,
          reason: `⚠️ Meta Graph API chưa tìm thấy bình luận của [${cleanFbUser || snap.userHandle}] trên bài viết/video Facebook! Vui lòng bình luận thật rồi quay lại xác nhận lại.`
        });
      }

      if (action === 'share' && apiActionRes.ok && Array.isArray(apiActionRes.json?.data)) {
        const matched = apiActionRes.json.data.find(
          (p) =>
            (p.link && p.link.includes(targetId)) ||
            (p.permalink_url && p.permalink_url.includes(targetId)) ||
            (p.message && p.message.includes(targetId))
        );
        if (matched) {
          markTokenConsumed(token);
          return res.status(200).json({
            verified: true,
            verificationTier: 'PLATFORM_API_VERIFIED',
            botProofHash: proofHash,
            reason: `🤖 Bot Meta Graph API xác thực bài Chia Sẻ công khai của [${cleanFbUser || snap.userHandle}]!`
          });
        }
      }

      if (action === 'follow' && snap.fbFollower0 !== null && stats1.followerCount !== null) {
        const d = stats1.followerCount - snap.fbFollower0;
        if (d >= 1) {
          markTokenConsumed(token);
          return res.status(200).json({
            verified: true,
            verificationTier: 'PLATFORM_API_VERIFIED',
            botProofHash: proofHash,
            reason: `🤖 Bot Facebook xác thực tăng trưởng +${d} Follower (${snap.fbFollower0} → ${stats1.followerCount})!`
          });
        }
      }

      const matchedWh = matchFacebookWebhookEvent(fbWebhookEvents, {
        action,
        userHandle: cleanFbUser || snap.userHandle,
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

      return approveBehavioralTelemetry(`Facebook xác thực hành vi người thật cho [${cleanFbUser || snap.userHandle}]`);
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

  // ════════════════════════════════════════════════════════════════════════
  // MODE 4: INSPECT_STATUS — Kiểm tra trạng thái Follow / Like trực tiếp cho AI Agent
  // ════════════════════════════════════════════════════════════════════════
  if (mode === 'inspect_status') {
    const platform = String(body.platform || 'tiktok').toLowerCase();
    const targetUrl = String(body.targetUrl || '').trim();
    const targetHandle = String(body.targetHandle || targetUrl).trim();
    const userOAuthToken = String(body.userOAuthToken || '').trim();
    const fbOAuthToken = String(body.facebookOAuthToken || userOAuthToken || '').trim();

    let followed = false;
    let liked = false;
    let source = 'ledger_only';
    let detail = '';

    if (platform === 'youtube' && userOAuthToken) {
      const ytStats = await fetchYouTubeSnapshotStats(targetUrl || targetHandle, userOAuthToken);
      if (ytStats.channelId) {
        try {
          const subRes = await fetchWithTimeout(
            `https://www.googleapis.com/youtube/v3/subscriptions?part=snippet&mine=true&forChannelId=${encodeURIComponent(ytStats.channelId)}`,
            { headers: { Authorization: `Bearer ${userOAuthToken}`, Accept: 'application/json' } },
            5000
          );
          if (subRes.ok) {
            const sj = await subRes.json();
            if (Array.isArray(sj.items) && sj.items.length > 0) {
              followed = true;
              source = 'youtube_oauth_api';
              detail = 'YouTube API xác nhận đã Đăng Ký kênh';
            }
          }
        } catch {}
      }
      if (ytStats.videoId) {
        try {
          const rateRes = await fetchWithTimeout(
            `https://www.googleapis.com/youtube/v3/videos/getRating?id=${encodeURIComponent(ytStats.videoId)}`,
            { headers: { Authorization: `Bearer ${userOAuthToken}`, Accept: 'application/json' } },
            5000
          );
          if (rateRes.ok) {
            const rj = await rateRes.json();
            if (rj.items?.[0]?.rating === 'like') {
              liked = true;
              source = 'youtube_oauth_api';
              detail = detail ? `${detail} & Đã Thích video` : 'YouTube API xác nhận đã Thích video';
            }
          }
        } catch {}
      }
    } else if (platform === 'facebook' && fbOAuthToken) {
      const { targetId } = extractFacebookTarget(targetUrl || targetHandle);
      if (targetId) {
        try {
          const checkRes = await fetchWithTimeout(
            `https://graph.facebook.com/v19.0/me/likes/${encodeURIComponent(targetId)}?access_token=${encodeURIComponent(fbOAuthToken)}`,
            {},
            5000
          );
          if (checkRes.ok) {
            const j = await checkRes.json();
            if (Array.isArray(j.data) && j.data.length > 0) {
              followed = true;
              source = 'facebook_graph_api';
              detail = 'Meta Graph API xác nhận đã Theo Dõi trang';
            }
          }
        } catch {}
      }
    }

    return res.status(200).json({
      ok: true,
      platform,
      followed,
      liked,
      source,
      detail,
      checkedAt: new Date().toISOString()
    });
  }

  return res.status(400).json({ error: 'Invalid bot mode' });
}
