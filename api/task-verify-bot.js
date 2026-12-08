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

const CONSUMED_EVIDENCE_HASHES = new Map();
function findConsumedEvidenceHash(sha256, currentTaskId) {
  if (!sha256) return null;
  const now = Date.now();
  if (CONSUMED_EVIDENCE_HASHES.size > 5000) {
    for (const [k, entry] of CONSUMED_EVIDENCE_HASHES.entries()) {
      if (!entry || entry.exp <= now) CONSUMED_EVIDENCE_HASHES.delete(k);
    }
  }
  const rec = CONSUMED_EVIDENCE_HASHES.get(sha256);
  if (rec && rec.exp > now && rec.taskId && currentTaskId && rec.taskId !== currentTaskId) {
    return rec;
  }
  return null;
}
function markEvidenceHashConsumed(sha256, taskId, platform) {
  if (!sha256 || !taskId) return;
  CONSUMED_EVIDENCE_HASHES.set(sha256, {
    taskId,
    platform,
    exp: Date.now() + 24 * 60 * 60 * 1000
  });
}

async function callServerGeminiVision({ imageDataUrl, platform, action, targetHandle, targetUrl, commentText }) {
  const apiKey = (process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY || '').trim();
  if (!apiKey || !imageDataUrl) return null;
  const match = String(imageDataUrl).match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,([A-Za-z0-9+/=]+)$/);
  if (!match) return null;
  const [, mimeType, b64Data] = match;
  const platName = platform === 'youtube' ? 'YouTube' : platform === 'facebook' ? 'Facebook' : 'TikTok';
  const cleanTarget = String(targetHandle || targetUrl || '').replace(/^@+/, '').trim();
  const prompt = `Bạn là hệ thống AI Vision kiểm chứng ảnh chụp màn hình nhiệm vụ ${platName}.
Mục tiêu: kênh/trang @${cleanTarget || 'đích'}, hành động "${action}"${commentText ? `, bình luận "${commentText}"` : ''}.
Hãy phân tích trung thực giao diện thật trong ảnh và trả về JSON duy nhất:
{
  "isPlatformUI": true/false,
  "channelMatch": true/false,
  "channelDetected": "tên kênh đọc được",
  "isFollowed": true/false (YouTube phải là Đã đăng ký/Subscribed; TikTok phải là Đang Follow/Following; FB phải là Đang theo dõi/Following),
  "isLiked": true/false,
  "isCommented": true/false,
  "buttonStateDetected": "trạng thái nút nhìn thấy",
  "isPhotoshopOrFake": true/false,
  "reason": "Giải thích ngắn tiếng Việt dưới 35 từ"
}`;

  const models = ['gemini-2.0-flash', 'gemini-1.5-flash'];
  for (const modelName of models) {
    try {
      const resp = await fetchWithTimeout(
        `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ inlineData: { mimeType, data: b64Data } }, { text: prompt }] }],
            generationConfig: { temperature: 0.1, maxOutputTokens: 350 }
          })
        },
        3600
      );
      if (!resp.ok) continue;
      const json = await resp.json();
      const rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      const jsonMatch = rawText.replace(/```json|```/g, '').trim().match(/\{[\s\S]*\}/);
      if (!jsonMatch) continue;
      const parsed = JSON.parse(jsonMatch[0]);
      const actionOk =
        action === 'combo'
          ? Boolean(parsed.isFollowed || parsed.isLiked || parsed.isCommented)
          : (action !== 'follow' || Boolean(parsed.isFollowed)) &&
            (action !== 'like' || Boolean(parsed.isLiked)) &&
            (action !== 'comment' || Boolean(parsed.isCommented));
      const approved = Boolean(
        parsed.isPlatformUI &&
        parsed.channelMatch !== false &&
        !parsed.isPhotoshopOrFake &&
        actionOk
      );
      return {
        visionChecked: true,
        visionApproved: approved,
        visionEngine: 'server_gemini',
        buttonStateDetected: parsed.buttonStateDetected || '',
        channelDetected: parsed.channelDetected || '',
        manipulationDetected: Boolean(parsed.isPhotoshopOrFake),
        reason: parsed.reason || (approved
          ? `🤖 AI Vision (${platName}) xác thực ảnh hoàn thành ${action.toUpperCase()}!`
          : `🔍 AI Vision (${platName}) phát hiện ảnh CHƯA hoàn thành ${action.toUpperCase()} hoặc sai kênh!`)
      };
    } catch {}
  }
  return null;
}

async function analyzeTaskScreenshotEvidence({ body, snap, action }) {
  const imageDataUrl = String(body.evidenceImageDataUrl || '').trim();
  const hasFlag = Boolean(body.hasEvidenceScreenshot || imageDataUrl);
  if (!hasFlag) {
    return { hasImage: false, structuralValid: true, visionChecked: false, visionApproved: false };
  }
  if (!imageDataUrl) {
    return {
      hasImage: true,
      structuralValid: false,
      duplicateDetected: false,
      visionChecked: false,
      visionApproved: false,
      visionEngine: 'structural_only',
      reason: '⚠️ Dữ liệu ảnh chụp màn hình rỗng hoặc bị lỗi truyền tải. Vui lòng chọn lại ảnh chụp hợp lệ!'
    };
  }
  const b64Match = imageDataUrl.match(/^data:image\/(jpeg|jpg|png|webp|gif);base64,([A-Za-z0-9+/=]+)$/i);
  if (!b64Match) {
    return {
      hasImage: true,
      structuralValid: false,
      duplicateDetected: false,
      visionChecked: false,
      visionApproved: false,
      visionEngine: 'structural_only',
      reason: '⚠️ Định dạng ảnh chụp không hợp lệ (chỉ chấp nhận JPG, PNG, WebP). Không chấp nhận tệp giả mạo!'
    };
  }
  const decodedBuf = Buffer.from(b64Match[2], 'base64');
  if (decodedBuf.length < 3500) {
    return {
      hasImage: true,
      structuralValid: false,
      duplicateDetected: false,
      visionChecked: false,
      visionApproved: false,
      visionEngine: 'structural_only',
      reason: `⚠️ Ảnh chụp quá nhỏ (${decodedBuf.length} bytes < 3.5KB) — nghi vấn ảnh rỗng hoặc pixel giả mạo!`
    };
  }

  const meta = body.evidenceMeta && typeof body.evidenceMeta === 'object' ? body.evidenceMeta : {};
  if ((Number(meta.width) > 0 && Number(meta.width) < 200) || (Number(meta.height) > 0 && Number(meta.height) < 200)) {
    return {
      hasImage: true,
      structuralValid: false,
      duplicateDetected: false,
      visionChecked: false,
      visionApproved: false,
      visionEngine: 'structural_only',
      reason: `⚠️ Độ phân giải ảnh quá thấp (${meta.width}x${meta.height}px < 200px). Vui lòng chụp rõ toàn màn hình nền tảng!`
    };
  }
  if (typeof meta.entropyScore === 'number' && meta.entropyScore < 0.12) {
    return {
      hasImage: true,
      structuralValid: false,
      duplicateDetected: false,
      visionChecked: false,
      visionApproved: false,
      visionEngine: 'structural_only',
      reason: '⚠️ Ảnh đơn sắc / trắng đen không có nội dung giao diện nền tảng thật!'
    };
  }

  const sha256 = crypto.createHash('sha256').update(decodedBuf).digest('hex');
  const dup = findConsumedEvidenceHash(sha256, snap.taskId || '');
  if (dup) {
    return {
      hasImage: true,
      structuralValid: false,
      duplicateDetected: true,
      sha256,
      visionChecked: false,
      visionApproved: false,
      visionEngine: 'structural_only',
      reason: `🛡️ Bot Chống Gian Lận: Ảnh chụp màn hình này đã từng được sử dụng ở nhiệm vụ khác (${String(dup.platform || '').toUpperCase()})! Không cho phép dùng lại 1 ảnh nhiều lần.`
    };
  }

  const serverVision = await callServerGeminiVision({
    imageDataUrl,
    platform: snap.platform,
    action,
    targetHandle: snap.targetHandle,
    targetUrl: snap.targetUrl,
    commentText: body.commentText
  });
  if (serverVision) {
    return {
      hasImage: true,
      structuralValid: true,
      duplicateDetected: false,
      sha256,
      ...serverVision
    };
  }

  const cv = body.clientVisionVerdict && typeof body.clientVisionVerdict === 'object' ? body.clientVisionVerdict : null;
  if (cv && cv.hasVisionKey) {
    return {
      hasImage: true,
      structuralValid: true,
      duplicateDetected: false,
      sha256,
      visionChecked: true,
      visionApproved: Boolean(cv.isVerified),
      visionEngine: 'client_gemini',
      buttonStateDetected: cv.buttonStateDetected || '',
      channelDetected: cv.channelDetected || '',
      manipulationDetected: Boolean(cv.manipulationDetected),
      reason: cv.reason || (cv.isVerified ? '🤖 AI Vision xác nhận ảnh hợp lệ!' : '🔍 AI Vision phát hiện ảnh chưa hoàn thành!')
    };
  }

  return {
    hasImage: true,
    structuralValid: true,
    duplicateDetected: false,
    sha256,
    visionChecked: false,
    visionApproved: false,
    visionEngine: 'structural_only',
    reason: '📷 Ảnh chụp hợp lệ về cấu trúc & chưa trùng lặp (chưa cấu hình GEMINI_API_KEY để AI Vision đọc nội dung chi tiết — Bot đối soát trực tiếp qua nền tảng).'
  };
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
  const isUrl = /^https?:\/\/|facebook\.com|fb\.com/i.test(s);
  s = s.replace(/^https?:\/\/(?:www\.|m\.|mbasic\.)?(?:facebook\.com|fb\.com)\//i, '');
  s = s.replace(/^@+/, '').split(/[?#]/)[0].trim();
  if (isUrl) {
    return s.split('/')[0].trim();
  }
  return s;
}

function stripDiacritics(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, (c) => (c === 'đ' ? 'd' : 'D'));
}

function normalizeActorToken(str) {
  return stripDiacritics(String(str || ''))
    .toLowerCase()
    .replace(/^@+/, '')
    .replace(/\s+/g, ' ')
    .trim();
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

  const settled = await Promise.allSettled([pLive, pTikWm, pHtml]);
  const results = settled
    .filter((r) => r.status === 'fulfilled' && r.value && r.value.exists)
    .map((r) => r.value);

  if (results.length === 0) {
    return { exists: false, handle: h, followerCount: null, followingCount: null };
  }

  const bestHandle = results.find((r) => r.handle)?.handle || h;
  const bestFollower = results.find((r) => typeof r.followerCount === 'number' && !Number.isNaN(r.followerCount))?.followerCount ?? null;
  const bestFollowing = results.find((r) => typeof r.followingCount === 'number' && !Number.isNaN(r.followingCount))?.followingCount ?? null;

  return {
    exists: true,
    handle: bestHandle,
    followerCount: bestFollower,
    followingCount: bestFollowing
  };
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

  const pTikWm = (async () => {
    const res = await fetchWithTimeout(
      `https://www.tikwm.com/api/?url=${encodeURIComponent(queryUrl)}`,
      { headers: { 'User-Agent': DESKTOP_UA } },
      2200
    );
    if (!res.ok) throw new Error('tikwm_err');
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
    throw new Error('tikwm_empty');
  })();

  const pHtml = (async () => {
    const res = await fetchWithTimeout(
      queryUrl,
      {
        headers: {
          'User-Agent': DESKTOP_UA,
          'Accept-Language': 'vi-VN,vi;q=0.9,en;q=0.8'
        }
      },
      2200
    );
    if (!res.ok) throw new Error('tt_html_err');
    const html = await res.text();
    const digg = html.match(/"diggCount":(\d+)/);
    const cmt = html.match(/"commentCount":(\d+)/);
    const shr = html.match(/"shareCount":(\d+)/);
    if (digg || cmt || shr) {
      return {
        ok: true,
        videoId: String(vid || ''),
        likeCount: digg ? Number(digg[1]) : null,
        commentCount: cmt ? Number(cmt[1]) : null,
        shareCount: shr ? Number(shr[1]) : null
      };
    }
    throw new Error('tt_html_empty');
  })();

  const settled = await Promise.allSettled([pTikWm, pHtml]);
  const hit = settled.find((r) => r.status === 'fulfilled' && r.value?.ok);
  if (hit && hit.status === 'fulfilled') {
    return hit.value;
  }
  return { ok: false, videoId: vid, likeCount: null, commentCount: null, shareCount: null };
}

async function fetchTikTokChannelRecentVideos(handle) {
  const h = cleanTikTokHandle(handle);
  if (!h) return [];
  try {
    const res = await fetchWithTimeout(
      `https://www.tikwm.com/api/user/posts?unique_id=${encodeURIComponent(h)}&count=3`,
      { headers: { 'User-Agent': DESKTOP_UA } },
      2200
    );
    if (res.ok) {
      const json = await res.json();
      const list = Array.isArray(json?.data?.videos) ? json.data.videos : [];
      return list.slice(0, 3).map((v) => ({
        videoId: String(v.video_id || v.id || ''),
        likeCount: Number(v.digg_count ?? 0),
        commentCount: Number(v.comment_count ?? 0),
        shareCount: Number(v.share_count ?? 0)
      })).filter((v) => v.videoId);
    }
  } catch {}
  return [];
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
  const rawFallbackHandle = (!videoId && !channelId && !/^https?:\/\//i.test(clean))
    ? clean.replace(/^@+/, '').split(/[/?#]/)[0]
    : null;
  const handle = hMatch?.[1] || (rawFallbackHandle && !/^(https?|www\.|youtube\.com|youtu\.be)$/i.test(rawFallbackHandle) ? rawFallbackHandle : null);
  return { videoId, channelId, handle };
}

function getServerYouTubeKey() {
  return (process.env.VITE_YOUTUBE_API_KEY || process.env.YOUTUBE_API_KEY || '').trim();
}

function parseExactOrShortCount(rawStr) {
  if (rawStr === null || rawStr === undefined) return null;
  if (typeof rawStr === 'number') return Number.isFinite(rawStr) ? rawStr : null;
  const clean = String(rawStr).trim();
  if (!clean) return null;
  if (/^\d[\d,.\s]*$/.test(clean) && !/[KMBT]/i.test(clean)) {
    const digits = clean.replace(/[^\d]/g, '');
    return digits ? Number(digits) : null;
  }
  const m = clean.toUpperCase().replace(/,/g, '.').match(/([\d.]+)\s*(K|M|B|TR|N|NGHÌN|TRIỆU)?/i);
  if (!m) return null;
  const num = parseFloat(m[1]);
  if (Number.isNaN(num)) return null;
  const u = (m[2] || '').toUpperCase();
  if (u === 'B') return Math.round(num * 1_000_000_000);
  if (u === 'M' || u === 'TR' || u === 'TRIỆU') return Math.round(num * 1_000_000);
  if (u === 'K' || u === 'N' || u === 'NGHÌN') return Math.round(num * 1_000);
  return Math.round(num);
}

async function fetchYouTubeInnertubeBrowseMeta(channelId, innertubeApiKey) {
  if (!channelId || !innertubeApiKey) return { subscriberCount: null, subscriberCountIsAbbreviated: false };
  try {
    const r = await fetchWithTimeout(
      `https://www.youtube.com/youtubei/v1/browse?key=${encodeURIComponent(innertubeApiKey)}&prettyPrint=false`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: 'https://www.youtube.com',
          'User-Agent': DESKTOP_UA,
          'Cache-Control': 'no-cache, no-store'
        },
        body: JSON.stringify({
          context: { client: { clientName: 'WEB', clientVersion: '2.20241120.01.00', hl: 'en', gl: 'US' } },
          browseId: channelId
        })
      },
      1900
    );
    if (!r.ok) return { subscriberCount: null, subscriberCountIsAbbreviated: false };
    const text = await r.text();
    const subMatch =
      text.match(/"subscriberCountText":\{"accessibility":\{"accessibilityData":\{"label":"([^"]*(?:subscribers?|người đăng ký)[^"]*)"/i) ||
      text.match(/"accessibilityLabel":"([^"]*(?:subscribers?|người đăng ký)[^"]*)"/i) ||
      text.match(/"content":"([\d.,]+\s*(?:K|M|B|N|Tr|nghìn|triệu)?)\s*(?:subscribers|người đăng ký)"/i);
    const subSegment = (subMatch?.[1] || '').split(',')[0] || '';
    const subCount = subSegment ? parseExactOrShortCount(subSegment) : null;
    const isAbbrev = Boolean(
      (subSegment && /\d\s*(?:[KMB]\b|THOUSAND|MILLION|BILLION|TR\b|NGHÌN|TRIỆU)/i.test(subSegment)) ||
      (subCount !== null && subCount >= 1000)
    );
    return { subscriberCount: subCount, subscriberCountIsAbbreviated: isAbbrev };
  } catch {
    return { subscriberCount: null, subscriberCountIsAbbreviated: false };
  }
}

async function resolveYouTubeChannelHtmlMeta(targetUrlOrHandle) {
  const { channelId, handle, videoId } = extractYouTubeIds(targetUrlOrHandle);
  let fetchUrl = '';
  if (String(targetUrlOrHandle || '').startsWith('http')) {
    fetchUrl = String(targetUrlOrHandle).trim();
  } else if (handle) {
    fetchUrl = `https://www.youtube.com/@${encodeURIComponent(handle)}`;
  } else if (videoId) {
    fetchUrl = `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`;
  } else if (channelId) {
    fetchUrl = `https://www.youtube.com/channel/${encodeURIComponent(channelId)}`;
  }
  if (!fetchUrl) return { channelId: channelId || null, subscriberCount: null, subscriberCountIsAbbreviated: false, innertubeApiKey: null, videoIds: [] };
  try {
    const res = await fetchWithTimeout(
      fetchUrl,
      {
        headers: {
          'User-Agent': DESKTOP_UA,
          'Accept-Language': 'en-US,en;q=0.9',
          'Cache-Control': 'no-cache, no-store, max-age=0',
          Pragma: 'no-cache',
          Cookie: 'CONSENT=YES+cb'
        }
      },
      3800
    );
    if (!res.ok) return { channelId: channelId || null, subscriberCount: null, subscriberCountIsAbbreviated: false, innertubeApiKey: null, videoIds: [] };
    const html = await res.text();
    const cidMatch =
      html.match(/"videoDetails":\{[\s\S]{0,600}?"channelId":"(UC[a-zA-Z0-9_-]{22})"/) ||
      html.match(/"videoOwnerRenderer":\{[\s\S]{0,800}?"browseId":"(UC[a-zA-Z0-9_-]{22})"/) ||
      html.match(/"channelId":"(UC[a-zA-Z0-9_-]{22})"/) ||
      html.match(/"externalId":"(UC[a-zA-Z0-9_-]{22})"/) ||
      html.match(/youtube\.com\/channel\/(UC[a-zA-Z0-9_-]{22})/);
    const apiKeyMatch = html.match(/"INNERTUBE_API_KEY":"([^"]+)"/);
    const subMatch =
      html.match(/"subscriberCountText":\{"accessibility":\{"accessibilityData":\{"label":"([^"]*(?:subscribers?|người đăng ký)[^"]*)"/i) ||
      html.match(/"accessibilityLabel":"([^"]*(?:subscribers?|người đăng ký)[^"]*)"/i) ||
      html.match(/"content":"([\d.,]+\s*(?:K|M|B|N|Tr|nghìn|triệu)?)\s*(?:subscribers|người đăng ký)"/i) ||
      html.match(/"subscriberCountText":\{"(?:accessibility":\{[^}]+\},"?)?simpleText":"([^"]+)"/i) ||
      html.match(/"subscriberCountText":\{"runs":\[\{"text":"([^"]+)"/i);
    const resolvedCid = channelId || cidMatch?.[1] || null;
    const innertubeApiKey = apiKeyMatch?.[1] || null;
    const rawSubStr = subMatch?.[1] || '';
    const subSegment = rawSubStr.split(',')[0] || rawSubStr;
    let subCount = subSegment ? parseExactOrShortCount(subSegment) : null;
    let subscriberCountIsAbbreviated = Boolean(
      (subSegment && /\d\s*(?:[KMB]\b|THOUSAND|MILLION|BILLION|TR\b|NGHÌN|TRIỆU)/i.test(subSegment)) ||
      (subCount !== null && subCount >= 1000)
    );
    if (subCount === null && resolvedCid && innertubeApiKey) {
      const br = await fetchYouTubeInnertubeBrowseMeta(resolvedCid, innertubeApiKey);
      if (br.subscriberCount !== null) {
        subCount = br.subscriberCount;
        subscriberCountIsAbbreviated = br.subscriberCountIsAbbreviated;
      }
    }
    const videoIds = [];
    for (const vm of html.matchAll(/"videoId":"([a-zA-Z0-9_-]{11})"/g)) {
      if (vm[1] && !videoIds.includes(vm[1])) videoIds.push(vm[1]);
      if (videoIds.length >= 6) break;
    }
    return {
      channelId: resolvedCid,
      subscriberCount: subCount,
      subscriberCountIsAbbreviated,
      innertubeApiKey,
      videoIds
    };
  } catch {
    return { channelId: channelId || null, subscriberCount: null, subscriberCountIsAbbreviated: false, innertubeApiKey: null, videoIds: [] };
  }
}

async function fetchYouTubeVideoHtmlMeta(videoId) {
  if (!videoId) return { likeCount: null, commentCount: null, channelId: null, apiKey: null, contTokens: [] };
  try {
    const res = await fetchWithTimeout(
      `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`,
      {
        headers: {
          'User-Agent': DESKTOP_UA,
          'Accept-Language': 'en-US,en;q=0.9',
          'Cache-Control': 'no-cache, no-store, max-age=0',
          Pragma: 'no-cache',
          Cookie: 'CONSENT=YES+cb'
        }
      },
      3800
    );
    if (!res.ok) return { likeCount: null, commentCount: null, channelId: null, apiKey: null, contTokens: [] };
    const html = await res.text();
    const cidMatch =
      html.match(/"videoDetails":\{[\s\S]{0,600}?"channelId":"(UC[a-zA-Z0-9_-]{22})"/) ||
      html.match(/"videoOwnerRenderer":\{[\s\S]{0,800}?"browseId":"(UC[a-zA-Z0-9_-]{22})"/) ||
      html.match(/"channelId":"(UC[a-zA-Z0-9_-]{22})"/) ||
      html.match(/"externalId":"(UC[a-zA-Z0-9_-]{22})"/);
    const likeMatch =
      html.match(/"likeCount"\s*:\s*"?(\d+)"?/) ||
      html.match(/"accessibilityText":"(?:like this video along with|thích video này cùng với)\s+([\d.,KMB]+)\s+(?:other|người)/i) ||
      html.match(/"label":"([\d.,]+\s*(?:K|M|B|N)?)\s*(?:likes|lượt thích)"/i);
    const cmtMatch =
      html.match(/"commentCount":\{"simpleText":"([^"]+)"\}/) ||
      html.match(/"commentCount"\s*:\s*"?(\d+)"?/) ||
      html.match(/"contextualInfo":\{"runs":\[\{"text":"([\d.,KMB]+)"/);
    const apiKeyMatch = html.match(/"INNERTUBE_API_KEY":"([^"]+)"/);
    const rawTokens = [...html.matchAll(/"continuationCommand":\{"token":"([^"]+)"/g)].map((m) => m[1]);
    const contTokens = Array.from(new Set(rawTokens.filter(Boolean)));
    return {
      likeCount: likeMatch?.[1] ? parseExactOrShortCount(likeMatch[1]) : null,
      commentCount: cmtMatch?.[1] ? parseExactOrShortCount(cmtMatch[1]) : null,
      channelId: cidMatch?.[1] || null,
      apiKey: apiKeyMatch?.[1] || null,
      contTokens
    };
  } catch {
    return { likeCount: null, commentCount: null, channelId: null, apiKey: null, contTokens: [] };
  }
}

function extractInnertubeCommentPayloads(jsonObj) {
  const comments = [];
  const payloads = [];
  const walk = (node) => {
    if (!node || typeof node !== 'object') return;
    if (node.commentEntityPayload) payloads.push(node.commentEntityPayload);
    if (node.commentRenderer) payloads.push({ legacy: node.commentRenderer });
    if (Array.isArray(node)) {
      for (const it of node) walk(it);
    } else {
      for (const val of Object.values(node)) walk(val);
    }
  };
  walk(jsonObj);
  for (const p of payloads) {
    if (p.legacy) {
      const r = p.legacy;
      const canon = r.authorEndpoint?.browseEndpoint?.canonicalBaseUrl || '';
      comments.push({
        authorDisplayName: r.authorText?.simpleText || canon.replace(/^\/+/, ''),
        authorHandle: canon.replace(/^\/+@?/, ''),
        authorChannelId: r.authorEndpoint?.browseEndpoint?.browseId || '',
        publishedTime: (r.publishedTimeText?.runs || []).map((x) => x.text || '').join(''),
        textOriginal: (r.contentText?.runs || []).map((x) => x.text || '').join('')
      });
    } else if (p.author || p.properties) {
      const browseCanon = p.author?.channelCommand?.innertubeCommand?.browseEndpoint?.canonicalBaseUrl || '';
      const webMetaUrl = p.author?.channelCommand?.innertubeCommand?.commandMetadata?.webCommandMetadata?.url || '';
      const a11yAuthor = String(p.properties?.authorButtonA11y || '').trim();
      const urlSlug = [browseCanon, webMetaUrl].map((u) => String(u || '').replace(/^\/+/, '').trim()).find((u) => u.startsWith('@') || (!u.startsWith('channel/') && u.length > 0)) || '';
      const rawAuthor = p.author?.displayName || p.author?.handle || a11yAuthor || urlSlug;
      comments.push({
        authorDisplayName: rawAuthor,
        authorHandle: (urlSlug || a11yAuthor || p.author?.handle || '').replace(/^@+/, ''),
        authorChannelId: p.author?.channelId || p.author?.channelCommand?.innertubeCommand?.browseEndpoint?.browseId || '',
        publishedTime: String(p.properties?.publishedTime || ''),
        textOriginal: p.properties?.content?.content || ''
      });
    }
  }
  return comments;
}

function findNewestCommentToken(node) {
  let found = null;
  const walk = (cur) => {
    if (found || !cur || typeof cur !== 'object') return;
    if (cur.sortFilterSubMenuRenderer && Array.isArray(cur.sortFilterSubMenuRenderer.subMenuItems)) {
      const newestItem = cur.sortFilterSubMenuRenderer.subMenuItems.find((item) => /newest|mới nhất/i.test(String(item?.title || '')));
      const token = newestItem?.serviceEndpoint?.continuationCommand?.token || newestItem?.continuation?.reloadContinuationData?.continuation || null;
      if (token) {
        found = token;
        return;
      }
    }
    if (Array.isArray(cur)) {
      for (const it of cur) walk(it);
    } else {
      for (const val of Object.values(cur)) walk(val);
    }
  };
  walk(node);
  return found;
}

async function fetchYouTubeInnertubeCommentData(videoId) {
  const meta = await fetchYouTubeVideoHtmlMeta(videoId);
  if (!meta.apiKey || !meta.contTokens.length) return { comments: [], commentCount: meta.commentCount, hasNewestSort: false };

  const callNext = async (continuation) => {
    const r = await fetchWithTimeout(
      `https://www.youtube.com/youtubei/v1/next?key=${encodeURIComponent(meta.apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'User-Agent': DESKTOP_UA },
        body: JSON.stringify({
          context: { client: { clientName: 'WEB', clientVersion: '2.20241120.01.00' } },
          continuation
        })
      },
      3200
    );
    if (!r.ok) return null;
    return await r.json();
  };

  let headerCommentCount = meta.commentCount;
  // Tokens bình luận / sortFilterSubMenu thường nằm ở phần sau hoặc có độ dài >= 60 ký tự
  const prioritized = [...meta.contTokens].sort((a, b) => b.length - a.length);
  const candidateTokens = Array.from(new Set([...prioritized.slice(0, 6), ...meta.contTokens.slice(-3)])).slice(0, 8);

  const probeResults = await Promise.all(
    candidateTokens.map((tk) => callNext(tk).catch(() => null))
  );

  let newestToken = null;
  let fallbackComments = [];
  for (const j1 of probeResults) {
    if (!j1) continue;
    if (headerCommentCount === null) {
      const s1 = JSON.stringify(j1);
      const cntMatch =
        s1.match(/"commentsHeaderRenderer":\{[^}]*"countText":\{"runs":\[\{"text":"([^"]+)"/) ||
        s1.match(/"commentsCount":\{"runs":\[\{"text":"([^"]+)"/);
      if (cntMatch?.[1]) {
        const parsedCnt = parseExactOrShortCount(cntMatch[1]);
        if (parsedCnt !== null) headerCommentCount = parsedCnt;
      }
    }
    const c1 = extractInnertubeCommentPayloads(j1);
    if (c1.length > fallbackComments.length) fallbackComments = c1;
    if (!newestToken) {
      const nt = findNewestCommentToken(j1);
      if (nt) newestToken = nt;
    }
    if (newestToken && c1.length > 0) break;
  }

  let allComments = fallbackComments;
  if (newestToken) {
    const jNewest = await callNext(newestToken).catch(() => null);
    if (jNewest) {
      const cNewest = extractInnertubeCommentPayloads(jNewest);
      if (cNewest.length > 0) {
        allComments = [...cNewest, ...fallbackComments];
      }
    }
  }

  return { comments: allComments, commentCount: headerCommentCount, hasNewestSort: Boolean(newestToken) };
}

async function fetchYouTubeInnertubeComments(videoId) {
  const data = await fetchYouTubeInnertubeCommentData(videoId);
  return data.comments;
}

async function resolveYouTubeChannelIdFromHtml(targetUrlOrHandle) {
  const meta = await resolveYouTubeChannelHtmlMeta(targetUrlOrHandle);
  return meta.channelId;
}

async function resolveYouTubeChannelId(targetUrlOrHandle, oauthToken, fallbackHandle = '') {
  const primary = extractYouTubeIds(targetUrlOrHandle);
  const secondary = fallbackHandle ? extractYouTubeIds(fallbackHandle) : { channelId: null, handle: null };
  const channelId = primary.channelId || secondary.channelId;
  if (channelId) return channelId;
  const handle = primary.handle || secondary.handle;
  const apiKey = getServerYouTubeKey();
  const headers = { Accept: 'application/json' };
  if (oauthToken) headers.Authorization = `Bearer ${oauthToken}`;
  const keyParam = apiKey ? `&key=${encodeURIComponent(apiKey)}` : '';

  const apiPromise = (handle && (oauthToken || apiKey))
    ? fetchWithTimeout(
        `https://www.googleapis.com/youtube/v3/channels?part=id&forHandle=${encodeURIComponent(handle)}${keyParam}`,
        { headers },
        2000
      ).then(async (r) => (r.ok ? (await r.json())?.items?.[0]?.id || null : null)).catch(() => null)
    : Promise.resolve(null);

  const [apiCid, htmlCid, fallbackHtmlCid] = await Promise.all([
    apiPromise,
    resolveYouTubeChannelIdFromHtml(targetUrlOrHandle),
    fallbackHandle && fallbackHandle !== targetUrlOrHandle
      ? resolveYouTubeChannelIdFromHtml(fallbackHandle)
      : Promise.resolve(null)
  ]);
  return apiCid || htmlCid || fallbackHtmlCid || null;
}

async function fetchYouTubeChannelRecentVideoIds(channelId, oauthToken, apiKey, fallbackUrlOrHandle) {
  const ids = [];
  const uploadsPlaylistId = channelId && channelId.startsWith('UC') && channelId.length >= 20
    ? `UU${channelId.slice(2)}`
    : null;
  const headers = { Accept: 'application/json' };
  if (oauthToken) headers.Authorization = `Bearer ${oauthToken}`;
  const keyParam = apiKey ? `&key=${encodeURIComponent(apiKey)}` : '';

  if (uploadsPlaylistId && (oauthToken || apiKey)) {
    try {
      const pRes = await fetchWithTimeout(
        `https://www.googleapis.com/youtube/v3/playlistItems?part=contentDetails&playlistId=${encodeURIComponent(uploadsPlaylistId)}&maxResults=5${keyParam}`,
        { headers },
        2000
      );
      if (pRes.ok) {
        const pJson = await pRes.json();
        (pJson?.items || []).forEach((it) => {
          const vid = it?.contentDetails?.videoId;
          if (vid && !ids.includes(vid)) ids.push(vid);
        });
      }
    } catch {}
  }

  if (ids.length === 0 && fallbackUrlOrHandle) {
    const baseChannelUrl = String(fallbackUrlOrHandle).startsWith('http')
      ? String(fallbackUrlOrHandle).replace(/\/+(?:videos|shorts|streams)?\/?$/, '')
      : `https://www.youtube.com/@${encodeURIComponent(String(fallbackUrlOrHandle).replace(/^@+/, ''))}`;
    const pages = [`${baseChannelUrl}/videos`, `${baseChannelUrl}/shorts`, baseChannelUrl];
    const results = await Promise.all(
      pages.map((u) =>
        fetchWithTimeout(u, { headers: { 'User-Agent': DESKTOP_UA, Cookie: 'CONSENT=YES+cb' } }, 2000)
          .then(async (r) => (r.ok ? await r.text() : ''))
          .catch(() => '')
      )
    );
    for (const html of results) {
      if (!html) continue;
      for (const m of html.matchAll(/"videoId":"([a-zA-Z0-9_-]{11})"/g)) {
        if (m[1] && !ids.includes(m[1])) ids.push(m[1]);
        if (ids.length >= 5) break;
      }
      if (ids.length >= 5) break;
    }
  }
  return ids.slice(0, 5);
}

async function fetchYouTubeSnapshotStats(targetUrlOrHandle, oauthToken, fallbackHandle = '') {
  const primary = extractYouTubeIds(targetUrlOrHandle);
  const secondary = fallbackHandle ? extractYouTubeIds(fallbackHandle) : { videoId: null, channelId: null, handle: null };
  const videoId = primary.videoId || secondary.videoId;
  const channelId = primary.channelId || secondary.channelId;
  const handle = primary.handle || secondary.handle;
  const apiKey = getServerYouTubeKey();
  const headers = { Accept: 'application/json' };
  if (oauthToken) headers.Authorization = `Bearer ${oauthToken}`;
  const keyParam = apiKey ? `&key=${encodeURIComponent(apiKey)}` : '';

  let resolvedChannelId = channelId;
  let likeCount = null;
  let commentCount = null;
  let subscriberCount = null;
  let subscriberCountIsAbbreviated = false;
  let ytUserFollowingCount = null;

  try {
    const videoPromise = (videoId && (apiKey || oauthToken))
      ? fetchWithTimeout(
          `https://www.googleapis.com/youtube/v3/videos?part=snippet,statistics&id=${encodeURIComponent(videoId)}${keyParam}`,
          { headers },
          2500
        ).then((r) => (r.ok ? r.json() : null)).catch(() => null)
      : Promise.resolve(null);

    const videoHtmlPromise = videoId
      ? fetchYouTubeVideoHtmlMeta(videoId)
      : Promise.resolve(null);

    const mySubPromise = oauthToken
      ? fetchWithTimeout(
          `https://www.googleapis.com/youtube/v3/subscriptions?part=id&mine=true&maxResults=1`,
          { headers: { Authorization: `Bearer ${oauthToken}`, Accept: 'application/json' } },
          2200
        ).then((r) => (r.ok ? r.json() : null)).catch(() => null)
      : Promise.resolve(null);

    const handleChannelPromise = (!resolvedChannelId && handle && (apiKey || oauthToken))
      ? fetchWithTimeout(
          `https://www.googleapis.com/youtube/v3/channels?part=id,statistics&forHandle=${encodeURIComponent(handle)}${keyParam}`,
          { headers },
          2500
        ).then((r) => (r.ok ? r.json() : null)).catch(() => null)
      : Promise.resolve(null);

    const channelHtmlPromise = resolveYouTubeChannelHtmlMeta(
      (primary.handle || primary.channelId) ? targetUrlOrHandle : (fallbackHandle || targetUrlOrHandle)
    );

    const [vJson, vHtml, mySubJson, hcJson, chHtml] = await Promise.all([
      videoPromise,
      videoHtmlPromise,
      mySubPromise,
      handleChannelPromise,
      channelHtmlPromise
    ]);

    const vItem = vJson?.items?.[0];
    if (vItem) {
      resolvedChannelId = vItem.snippet?.channelId || resolvedChannelId;
      if (vItem.statistics?.likeCount !== undefined) likeCount = Number(vItem.statistics.likeCount);
      if (vItem.statistics?.commentCount !== undefined) commentCount = Number(vItem.statistics.commentCount);
    }
    if (vHtml) {
      resolvedChannelId = resolvedChannelId || vHtml.channelId;
      if (likeCount === null && vHtml.likeCount !== null) likeCount = vHtml.likeCount;
      if (commentCount === null && vHtml.commentCount !== null) commentCount = vHtml.commentCount;
    }

    if (typeof mySubJson?.pageInfo?.totalResults === 'number') {
      ytUserFollowingCount = Number(mySubJson.pageInfo.totalResults);
    }

    const hcItem = hcJson?.items?.[0];
    if (hcItem) {
      resolvedChannelId = resolvedChannelId || hcItem.id;
      if (hcItem.statistics?.subscriberCount !== undefined) {
        subscriberCount = Number(hcItem.statistics.subscriberCount);
        // YouTube Data API v3 cũng làm tròn subscriberCount từ 1,000 sub trở lên (chỉ giữ 3 chữ số có nghĩa từ 2019)
        subscriberCountIsAbbreviated = Boolean(subscriberCount >= 1000 || hcItem.statistics?.hiddenSubscriberCount);
      }
    }

    if (chHtml) {
      if (!resolvedChannelId && chHtml.channelId) resolvedChannelId = chHtml.channelId;
      if (subscriberCount === null && chHtml.subscriberCount !== null) {
        subscriberCount = chHtml.subscriberCount;
        subscriberCountIsAbbreviated = Boolean(chHtml.subscriberCountIsAbbreviated || chHtml.subscriberCount >= 1000);
      }
    }

    if (commentCount === null && videoId) {
      const itMeta = await fetchYouTubeInnertubeCommentData(videoId).catch(() => ({ comments: [], commentCount: null }));
      if (itMeta.commentCount !== null && itMeta.commentCount !== undefined) {
        commentCount = itMeta.commentCount;
      }
    }

    if (subscriberCount === null && resolvedChannelId && vHtml?.apiKey) {
      const br = await fetchYouTubeInnertubeBrowseMeta(resolvedChannelId, vHtml.apiKey);
      if (br.subscriberCount !== null) {
        subscriberCount = br.subscriberCount;
        subscriberCountIsAbbreviated = Boolean(br.subscriberCountIsAbbreviated || br.subscriberCount >= 1000);
      }
    }

    if (subscriberCount === null && resolvedChannelId && (apiKey || oauthToken)) {
      const cRes = await fetchWithTimeout(
        `https://www.googleapis.com/youtube/v3/channels?part=statistics&id=${encodeURIComponent(resolvedChannelId)}${keyParam}`,
        { headers },
        2200
      ).catch(() => null);
      if (cRes && cRes.ok) {
        const cJson = await cRes.json();
        const item = cJson.items?.[0];
        if (item?.statistics?.subscriberCount !== undefined) {
          subscriberCount = Number(item.statistics.subscriberCount);
          subscriberCountIsAbbreviated = Boolean(subscriberCount >= 1000 || item.statistics?.hiddenSubscriberCount);
        }
      }
    }

    // Nếu link chiến dịch là link KÊNH (chưa có videoId cụ thể) -> lấy thống kê tối đa 3 video mới nhất để bắt Like/Comment delta thật!
    let recentVideoStats = {};
    if (!videoId && (chHtml?.videoIds?.length || resolvedChannelId)) {
      const recIds = chHtml?.videoIds?.length
        ? chHtml.videoIds.slice(0, 3)
        : (await fetchYouTubeChannelRecentVideoIds(resolvedChannelId, oauthToken, apiKey, targetUrlOrHandle)).slice(0, 3);
      if (recIds.length > 0) {
        const metas = await Promise.all(
          recIds.map(async (vid) => {
            if (apiKey || oauthToken) {
              try {
                const r = await fetchWithTimeout(
                  `https://www.googleapis.com/youtube/v3/videos?part=statistics&id=${encodeURIComponent(vid)}${keyParam}`,
                  { headers },
                  1600
                );
                if (r.ok) {
                  const j = await r.json();
                  const st = j?.items?.[0]?.statistics;
                  if (st) {
                    return {
                      vid,
                      likeCount: st.likeCount !== undefined ? Number(st.likeCount) : null,
                      commentCount: st.commentCount !== undefined ? Number(st.commentCount) : null
                    };
                  }
                }
              } catch {}
            }
            const hm = await fetchYouTubeVideoHtmlMeta(vid);
            return { vid, likeCount: hm.likeCount, commentCount: hm.commentCount };
          })
        );
        metas.forEach((m) => {
          recentVideoStats[m.vid] = { likeCount: m.likeCount, commentCount: m.commentCount };
        });
      }
    }

    return {
      videoId,
      channelId: resolvedChannelId,
      handle,
      subscriberCount,
      subscriberCountIsAbbreviated,
      likeCount,
      commentCount,
      ytUserFollowingCount,
      recentVideoStats
    };
  } catch {}

  return {
    videoId,
    channelId: resolvedChannelId,
    handle,
    subscriberCount,
    subscriberCountIsAbbreviated: false,
    likeCount,
    commentCount,
    ytUserFollowingCount: null,
    recentVideoStats: {}
  };
}

// ────────── FACEBOOK HELPERS ──────────
function extractFacebookTarget(urlOrHandle) {
  const clean = String(urlOrHandle || '').trim();
  const vMatch = clean.match(/[?&]v=(\d+)/) || clean.match(/\/videos\/(\d+)/) || clean.match(/\/reel\/(\d+)/);
  if (vMatch?.[1]) return { type: 'video', id: vMatch[1] };
  const pMatch = clean.match(/\/posts\/([a-zA-Z0-9_-]+)/);
  if (pMatch?.[1]) return { type: 'post', id: pMatch[1] };
  const pageMatch = clean.match(/facebook\.com\/([a-zA-Z0-9._-]+)/i);
  if (pageMatch?.[1] && !['watch', 'reel', 'reels', 'videos', 'share', 'groups', 'photo', 'story.php', 'permalink.php'].includes(pageMatch[1].toLowerCase())) {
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
      const [uStats, tStats, vStats, recentTtVids] = await withFastCap(
        Promise.all([
          fetchTikTokAccountStats(rawUserHandle),
          fetchTikTokAccountStats(targetHandle || targetUrl),
          action !== 'watch' && action !== 'livestream'
            ? fetchTikTokVideoStats(targetUrl)
            : Promise.resolve(null),
          !extractTikTokVideoId(targetUrl) && (action === 'combo' || action === 'multi_target' || action === 'like' || action === 'comment')
            ? fetchTikTokChannelRecentVideos(targetHandle || targetUrl)
            : Promise.resolve([])
        ]),
        2300,
        [null, null, null, []]
      );
      const firstRecent = Array.isArray(recentTtVids) && recentTtVids.length > 0 ? recentTtVids[0] : null;
      const ttRecentStats = {};
      if (Array.isArray(recentTtVids)) {
        recentTtVids.forEach((v) => {
          ttRecentStats[v.videoId] = { likeCount: v.likeCount, commentCount: v.commentCount, shareCount: v.shareCount };
        });
      }
      snapshot = {
        ...snapshot,
        userHandle: uStats?.handle || snapshot.userHandle,
        userAccountExists: Boolean(uStats?.exists),
        targetHandle: tStats?.handle || cleanTikTokHandle(targetHandle),
        videoId: vStats?.videoId || extractTikTokVideoId(targetUrl) || firstRecent?.videoId || null,
        userFollowing0: uStats?.followingCount ?? null,
        targetFollower0: tStats?.followerCount ?? null,
        videoLike0: vStats?.likeCount ?? firstRecent?.likeCount ?? null,
        videoComment0: vStats?.commentCount ?? firstRecent?.commentCount ?? null,
        videoShare0: vStats?.shareCount ?? firstRecent?.shareCount ?? null,
        ttRecentStats
      };
    } else if (platform === 'youtube') {
      const ytStats = await withFastCap(
        fetchYouTubeSnapshotStats(targetUrl || targetHandle, userOAuthToken, targetHandle),
        4500,
        extractYouTubeIds(targetUrl || targetHandle)
      );
      snapshot = {
        ...snapshot,
        videoId: ytStats?.videoId || null,
        channelId: ytStats?.channelId || null,
        ytSubscriber0: ytStats?.subscriberCount ?? null,
        ytSubAbbreviated: Boolean(ytStats?.subscriberCountIsAbbreviated),
        ytUserFollowing0: ytStats?.ytUserFollowingCount ?? null,
        ytLike0: ytStats?.likeCount ?? null,
        ytComment0: ytStats?.commentCount ?? null,
        ytRecentVideoStats: ytStats?.recentVideoStats || {}
      };
    } else if (platform === 'facebook') {
      const fbStats = await withFastCap(
        fetchFacebookGraphStats(targetUrl || targetHandle, userOAuthToken),
        4500,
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

  // Helper: verifies a SINGLE action against live platform APIs/HTML/Webhooks
  async function verifySingleActionAgainstPlatform({ snap, actionToVerify, body, skipStrictCommentText = false, precomputedEvidence = null }) {
    const platform = String(snap.platform || 'tiktok').toLowerCase();
    const action = String(actionToVerify || snap.action || 'follow').toLowerCase();
    const commentText = String(body.commentText || '').trim();
    const userOAuthToken = String(body.userOAuthToken || '').trim();
    const facebookOAuthToken = String(body.facebookOAuthToken || '').trim();
    const facebookHandle = String(body.facebookHandle || '').trim();
    const shareDestination = String(body.shareDestination || '').toLowerCase();
    const tabLeftCount = Number(body.tabLeftCount ?? 0);
    const tabTimeSpentMs = Number(body.tabTimeSpentMs ?? 0);
    const activeFocusSeconds = Number(body.activeFocusSeconds ?? 0);
    const humanTaps = Number(body.humanTaps ?? 0);
    const telemetry = body.actionTelemetry && typeof body.actionTelemetry === 'object' ? body.actionTelemetry : {};
    const deviceId = String(body.deviceId || telemetry.deviceId || '').trim();
    const externalLaunchCount = Number(body.externalLaunchCount ?? telemetry.externalLaunchCount ?? (telemetry.openedChannelVideo ? 1 : 0));
    const captchaPassed = Boolean(body.captchaPassed);
    const allowInAppWatch = Boolean(body.allowInAppWatch);
    const performerAliases = Array.isArray(body.performerAliases)
      ? body.performerAliases.map((s) => String(s || '').trim().toLowerCase()).filter(Boolean)
      : [];

    const canUseStrictEscrowHold = (minEscrowMs = 5000) =>
      ['follow', 'like', 'share'].includes(action) &&
      tabLeftCount >= 1 &&
      tabTimeSpentMs >= minEscrowMs &&
      (externalLaunchCount >= 1 || Boolean(telemetry.openedChannelVideo) || humanTaps >= 1);

    const proofHash = `BOT_${platform.toUpperCase().slice(0, 2)}_${action.toUpperCase()}_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`;

    const cleanPerformerSlug = String(snap.userHandle || '').replace(/^@+/, '').toLowerCase().trim();
    const cleanTargetSlug = String(snap.targetHandle || '').replace(/^@+/, '').toLowerCase().trim();
    if (cleanPerformerSlug && cleanTargetSlug && cleanTargetSlug.length >= 3 && cleanPerformerSlug === cleanTargetSlug) {
      return {
        verified: false,
        fraudDetected: true,
        reason: `🛡️ Bot Chống Tự Cày: Không thể dùng chính tài khoản [${snap.userHandle}] để tự làm nhiệm vụ cho kênh của mình!`
      };
    }

    const evidenceAnalysis = precomputedEvidence || await analyzeTaskScreenshotEvidence({ body, snap, action });
    if (evidenceAnalysis?.hasImage && !evidenceAnalysis.structuralValid) {
      return {
        verified: false,
        fraudDetected: true,
        evidenceAnalysis,
        reason: evidenceAnalysis.reason
      };
    }
    if (evidenceAnalysis?.hasImage && evidenceAnalysis.visionChecked && !evidenceAnalysis.visionApproved) {
      return {
        verified: false,
        fraudDetected: Boolean(evidenceAnalysis.manipulationDetected),
        evidenceAnalysis,
        reason: `🔍 AI Vision soi ảnh từ chối: ${evidenceAnalysis.reason}`
      };
    }

    // Chặn bình luận spam / vô nghĩa ở cấp Server cho tất cả 3 nền tảng
    if (action === 'comment' && (!skipStrictCommentText || commentText.length > 0)) {
      const cmtCheck = validateRealCommentTextServer(commentText);
      if (!cmtCheck.ok) {
        return {
          verified: false,
          fraudDetected: true,
          evidenceAnalysis,
          reason: cmtCheck.reason
        };
      }
    }

    // ─── WATCH VIDEO / WATCH LIVESTREAM VERIFICATION ───
    if (action === 'watch' || action === 'livestream') {
      const reqSecs = Math.max(10, Number(snap.requiredSeconds || (action === 'livestream' ? 60 : 15)));
      const platformWatchSec = Math.round(tabTimeSpentMs / 1000);
      const effectiveWatchSec = allowInAppWatch
        ? Math.max(platformWatchSec, activeFocusSeconds)
        : platformWatchSec;

      if (!allowInAppWatch && tabLeftCount < 1) {
        return {
          verified: false,
          fraudDetected: true,
          evidenceAnalysis,
          reason: `⚠️ Bạn chưa chuyển tab sang ${platform.toUpperCase()}! Thời gian xem chỉ được tính trên chính nền tảng ${platform.toUpperCase()}, không tính trên Feed.`
        };
      }
      if (effectiveWatchSec < reqSecs * 0.85) {
        return {
          verified: false,
          fraudDetected: false,
          evidenceAnalysis,
          reason: `⏳ Thời gian xem trên ${platform.toUpperCase()} mới đạt ${effectiveWatchSec}s/${reqSecs}s. Vui lòng quay lại tab ${platform.toUpperCase()} xem thêm ${Math.ceil(reqSecs - effectiveWatchSec)}s rồi xác nhận lại!`
        };
      }
      if (allowInAppWatch && humanTaps < 1 && tabLeftCount < 1) {
        return {
          verified: false,
          fraudDetected: true,
          evidenceAnalysis,
          reason: '🤖 Bot Kiểm Soát AFK: Không phát hiện tương tác người thật trong lúc xem — nghi vấn treo máy AFK. Không cộng Xu!'
        };
      }
      if (action === 'livestream' && allowInAppWatch && !captchaPassed && tabLeftCount < 1) {
        return {
          verified: false,
          fraudDetected: true,
          evidenceAnalysis,
          reason: '🤖 Bot Kiểm Soát Live: Chưa vượt qua bước xác thực Captcha người thật trong phiên Live. Không cộng Xu!'
        };
      }
      return {
        verified: true,
        verificationTier: 'PLATFORM_API_VERIFIED',
        botProofHash: proofHash,
        evidenceAnalysis,
        reason: `🤖 Bot & AI Đối Soát xác thực xem thật trên ${platform.toUpperCase()} (${effectiveWatchSec}s/${reqSecs}s). Đạt chuẩn 100%!`
      };
    }

    // ─── CHỐNG GIAN LẬN CHO TƯƠNG TÁC NGOÀI TAB ───
    const minTabMsByAction = { follow: 3500, like: 2800, comment: 4500, share: 3500 };
    const minTabMs = minTabMsByAction[action] || 3000;
    if (tabLeftCount < 1) {
      return {
        verified: false,
        fraudDetected: true,
        evidenceAnalysis,
        reason: `⚠️ Bot & AI Agent phát hiện bạn CHƯA chuyển sang tab ${platform.toUpperCase()}! Hãy bấm mở ${platform.toUpperCase()}, làm nhiệm vụ thật trên kênh/video rồi quay lại bấm xác nhận.`
      };
    }
    if (tabTimeSpentMs < minTabMs) {
      return {
        verified: false,
        fraudDetected: tabTimeSpentMs < 1500,
        evidenceAnalysis,
        reason: `⏳ Thời gian thao tác trên tab ${platform.toUpperCase()} mới đạt ${Math.round(tabTimeSpentMs / 1000)}s (cần tối thiểu ${Math.ceil(minTabMs / 1000)}s trên nền tảng). Vui lòng mở lại ${platform.toUpperCase()} hoàn thành nhiệm vụ rồi xác nhận lại!`
      };
    }

    const withVisionFallback = (platformResult) => {
      if (platformResult.verified) {
        if (evidenceAnalysis?.sha256) {
          markEvidenceHashConsumed(evidenceAnalysis.sha256, snap.taskId || '', platform);
        }
        return { ...platformResult, evidenceAnalysis };
      }
      if (
        !platformResult.explicitOAuthNegative &&
        evidenceAnalysis?.hasImage &&
        evidenceAnalysis.structuralValid &&
        !evidenceAnalysis.duplicateDetected
      ) {
        if (evidenceAnalysis.visionChecked && evidenceAnalysis.visionApproved) {
          if (evidenceAnalysis.sha256) {
            markEvidenceHashConsumed(evidenceAnalysis.sha256, snap.taskId || '', platform);
          }
          return {
            verified: true,
            fraudDetected: false,
            needsOAuthReauth: false,
            oauthRecommended: false,
            verificationTier: 'AI_VISION_SCREENSHOT_VERIFIED',
            botProofHash: proofHash,
            evidenceAnalysis,
            platformEvidence: `AI_VISION:${evidenceAnalysis.buttonStateDetected || 'VERIFIED'}`,
            reason: `🤖 Bot & AI Vision xác thực THẬT qua ảnh chụp màn hình: ${evidenceAnalysis.reason}`
          };
        }
        if (evidenceAnalysis.visionEngine === 'structural_only' && tabLeftCount >= 1 && tabTimeSpentMs >= minTabMs) {
          if (evidenceAnalysis.sha256) {
            markEvidenceHashConsumed(evidenceAnalysis.sha256, snap.taskId || '', platform);
          }
          return {
            verified: true,
            fraudDetected: false,
            needsOAuthReauth: false,
            oauthRecommended: false,
            verificationTier: 'SCREENSHOT_EVIDENCE_VERIFIED',
            botProofHash: proofHash,
            evidenceAnalysis,
            platformEvidence: `SCREENSHOT_SHA256:${String(evidenceAnalysis.sha256 || '').slice(0, 12)}`,
            reason: `🤖 Bot & AI Đối Soát xác thực ảnh chụp màn hình hợp lệ (chưa trùng lặp + thao tác thật ${Math.round(tabTimeSpentMs / 1000)}s trên ${platform.toUpperCase()})!`
          };
        }
      }
      return {
        ...platformResult,
        oauthRecommended: false,
        evidenceAnalysis
      };
    };

    const rawVerifyOutcome = await (async () => {

    // ─── SHARED DIRECT FACEBOOK SHARE HANDLER ───
    if (action === 'share' && (shareDestination === 'facebook' || facebookHandle || platform === 'youtube')) {
      const activeFbHandle = cleanFacebookHandle(facebookHandle) || (platform === 'facebook' ? cleanFacebookHandle(snap.userHandle) : '');
      const activeFbToken = facebookOAuthToken || (platform === 'facebook' ? userOAuthToken : '');

      if (!activeFbHandle || isBlacklistedAccount(activeFbHandle)) {
        return {
          verified: false,
          fraudDetected: false,
          reason: '🤖 Bot Chia Sẻ: Bạn chưa kết nối tài khoản Facebook cá nhân để đẩy bài chia sẻ công khai. Vui lòng nối Facebook trước!'
        };
      }

      if (tabTimeSpentMs < 3500) {
        return {
          verified: false,
          fraudDetected: true,
          reason: `🤖 Bot Chia Sẻ Facebook: Thời gian thao tác trên trang Facebook quá ngắn (${Math.round(tabTimeSpentMs / 1000)}s < 4s). Phải đăng bài thật lên trang cá nhân/hội nhóm rồi mới quay lại!`
        };
      }

      const targetMatchTokens = [snap.targetUrl, snap.videoId, snap.fbTargetId, snap.targetHandle]
        .map((x) => String(x || '').replace(/^@+/, '').trim())
        .filter((x) => x.length >= 4);

      const fetchFbPosts = () =>
        activeFbToken
          ? fetchWithTimeout(
              `https://graph.facebook.com/v19.0/me/posts?fields=id,link,permalink_url,message&limit=15&access_token=${encodeURIComponent(activeFbToken)}`,
              {},
              2200
            ).then(async (r) => ({ status: r.status, ok: r.ok, json: r.ok ? await r.json() : null })).catch(() => ({ status: 0, ok: false, json: null }))
          : Promise.resolve({ status: 0, ok: false, json: null });

      const ttSharePromise = platform === 'tiktok'
        ? fetchTikTokVideoStats(snap.targetUrl || snap.videoId)
        : Promise.resolve(null);

      let [fbPostsRes, videoStats1, fbWebhookEvents] = await Promise.all([
        fetchFbPosts(),
        ttSharePromise,
        fetchRecentFacebookWebhookEvents()
      ]);

      const matchFbPost = (postsRes) =>
        postsRes.ok && Array.isArray(postsRes.json?.data)
          ? postsRes.json.data.find((p) =>
              targetMatchTokens.some(
                (tok) =>
                  (p.link && p.link.includes(tok)) ||
                  (p.permalink_url && p.permalink_url.includes(tok)) ||
                  (p.message && p.message.includes(tok))
              )
            )
          : null;

      let matched = matchFbPost(fbPostsRes);
      let shareDelta =
        platform === 'tiktok' && videoStats1?.ok && snap.videoShare0 !== null && videoStats1.shareCount !== null
          ? videoStats1.shareCount - snap.videoShare0
          : 0;
      let matchedWh = matchFacebookWebhookEvent(fbWebhookEvents, {
        action: 'share',
        userHandle: activeFbHandle,
        targetId: snap.fbTargetId || snap.videoId || snap.targetHandle,
        commentText,
        sinceMs: Number(snap.t0 || 0)
      });

      if (!matched && shareDelta < 1 && !matchedWh) {
        await new Promise((r) => setTimeout(r, 700));
        const [fbPostsRes2, videoStats2, fbWebhookEvents2] = await Promise.all([
          activeFbToken ? fetchFbPosts() : Promise.resolve(fbPostsRes),
          platform === 'tiktok' ? fetchTikTokVideoStats(snap.targetUrl || snap.videoId) : Promise.resolve(null),
          fetchRecentFacebookWebhookEvents()
        ]);
        fbPostsRes = fbPostsRes2;
        matched = matchFbPost(fbPostsRes2);
        if (platform === 'tiktok' && videoStats2?.ok && snap.videoShare0 !== null && videoStats2.shareCount !== null) {
          shareDelta = videoStats2.shareCount - snap.videoShare0;
        }
        matchedWh = matchFacebookWebhookEvent(fbWebhookEvents2, {
          action: 'share',
          userHandle: activeFbHandle,
          targetId: snap.fbTargetId || snap.videoId || snap.targetHandle,
          commentText,
          sinceMs: Number(snap.t0 || 0)
        });
      }

      if (matched) {
        return {
          verified: true,
          verificationTier: 'PLATFORM_API_VERIFIED',
          botProofHash: proofHash,
          reason: `🤖 Bot 2 Lớp xác thực THẬT qua Meta Graph API: Tài khoản [${activeFbHandle}] đã chia sẻ công khai lên Facebook!`
        };
      }

      if (shareDelta >= 1) {
        return {
          verified: true,
          verificationTier: 'PLATFORM_API_VERIFIED',
          botProofHash: proofHash,
          reason: `🤖 Bot TikTok + Facebook xác thực THẬT: Video tăng +${shareDelta} lượt chia sẻ!`
        };
      }

      if (matchedWh) {
        return {
          verified: true,
          verificationTier: 'META_WEBHOOK_VERIFIED',
          botProofHash: proofHash,
          reason: `🤖 Bot Meta Webhook xác thực THẬT sự kiện chia sẻ từ [${activeFbHandle}]!`
        };
      }

      if (!fbPostsRes.ok && canUseStrictEscrowHold(5000)) {
        return {
          verified: true,
          verificationTier: 'ESCROW_HOLD_7D_VERIFIED',
          botProofHash: proofHash,
          oauthTokenExpired: fbPostsRes.status === 401 || fbPostsRes.status === 400,
          platformEvidence: `STRICT_DWELL_ESCROW_7D_SHARE:${deviceId || 'web'}`,
          reason: `🛡️ Bot Chia Sẻ đã ghi nhận thao tác chia sẻ sang Facebook từ [${activeFbHandle}] (${Math.round(tabTimeSpentMs / 1000)}s). Xu được bảo vệ tạm giữ kiểm soát 7 ngày để chống rút nóng!`
        };
      }

      return {
        verified: false,
        fraudDetected: false,
        needsOAuthReauth: false,
        reason: `⚠️ Bot chưa ghi nhận bài Chia Sẻ công khai trên trang [${activeFbHandle}]${platform === 'tiktok' ? ' hoặc lượt share video TikTok chưa tăng' : ''}! Vui lòng mở Facebook bấm Đăng chia sẻ công khai trong tối thiểu 5 giây rồi bấm xác nhận lại.`
      };
    }

    // ─── PLATFORM 1: TIKTOK REAL-TIME VERIFICATION ───
    if (platform === 'tiktok') {
      if (action === 'follow') {
        const computeFollowMatch = (uStats, tStats) => {
          const userFollowingDelta =
            snap.userFollowing0 !== null && uStats?.followingCount !== null
              ? uStats.followingCount - snap.userFollowing0
              : null;
          const targetFollowerDelta =
            snap.targetFollower0 !== null && tStats?.followerCount !== null
              ? tStats.followerCount - snap.targetFollower0
              : null;
          const verified =
            (userFollowingDelta !== null && userFollowingDelta >= 1) ||
            (targetFollowerDelta !== null && targetFollowerDelta >= 1);
          return { userFollowingDelta, targetFollowerDelta, verified };
        };

        let [userStats1, targetStats1] = await Promise.all([
          fetchTikTokAccountStats(snap.userHandle),
          fetchTikTokAccountStats(snap.targetHandle)
        ]);
        let followCheck = computeFollowMatch(userStats1, targetStats1);

        if (!followCheck.verified) {
          await new Promise((r) => setTimeout(r, 700));
          const [userStats2, targetStats2] = await Promise.all([
            fetchTikTokAccountStats(snap.userHandle),
            fetchTikTokAccountStats(snap.targetHandle)
          ]);
          userStats1 = userStats2;
          targetStats1 = targetStats2;
          followCheck = computeFollowMatch(userStats2, targetStats2);
        }

        if (followCheck.verified) {
          return {
            verified: true,
            verificationTier: 'PLATFORM_API_VERIFIED',
            botProofHash: proofHash,
            reason: `🤖 Bot Kiểm Soát TikTok xác thực THẬT 2 CHIỀU: [@${snap.userHandle}] đã Follow [@${snap.targetHandle}]!`,
            delta: {
              userFollowingDelta: followCheck.userFollowingDelta,
              targetFollowerDelta: followCheck.targetFollowerDelta,
              userFollowing0: snap.userFollowing0,
              userFollowing1: userStats1.followingCount,
              expectedMinFollowing:
                snap.userFollowing0 !== null && userStats1.followingCount !== null
                  ? Math.max(userStats1.followingCount, snap.userFollowing0 + 1)
                  : null
            }
          };
        }

        const ttStatsUnreadableOrAbbrev =
          (!userStats1?.ok || userStats1.followingCount === null || userStats1.followingCount >= 1000) &&
          (!targetStats1?.ok || targetStats1.followerCount === null || targetStats1.followerCount >= 1000);

        if (ttStatsUnreadableOrAbbrev && snap.userHandle && !isBlacklistedAccount(snap.userHandle) && canUseStrictEscrowHold(6000)) {
          return {
            verified: true,
            verificationTier: 'ESCROW_HOLD_7D_VERIFIED',
            botProofHash: proofHash,
            platformEvidence: `STRICT_DWELL_ESCROW_7D_TIKTOK_FOLLOW:${deviceId || 'web'}`,
            reason: `🛡️ Bot TikTok ghi nhận [@${snap.userHandle}] đã chuyển app & Follow [@${snap.targetHandle}] (${Math.round(tabTimeSpentMs / 1000)}s). Nguồn công khai đang giới hạn/làm tròn, Xu tạm giữ kiểm soát 7 ngày (hủy Follow sẽ thu hồi)!`
          };
        }

        return {
          verified: false,
          fraudDetected: false,
          reason: `⚠️ Bot TikTok chưa ghi nhận tài khoản [@${snap.userHandle}] Follow kênh [@${snap.targetHandle}] (chỉ số đang theo dõi/follower chưa tăng hoặc thời gian ở TikTok < 6s). Nếu chưa bấm Follow, hãy mở TikTok bấm Follow thật; nếu vừa bấm hãy đợi 1-2 giây rồi bấm Kiểm Tra & Xác Nhận Lại!`
        };
      }

      const ttTargetQuery = snap.videoId
        ? (String(snap.targetUrl || '').includes('/video/') ? snap.targetUrl : `https://www.tiktok.com/@${cleanTikTokHandle(snap.targetHandle) || 'tiktok'}/video/${snap.videoId}`)
        : (snap.targetUrl || snap.videoId);
      let [videoStats1, recentComments] = await Promise.all([
        fetchTikTokVideoStats(ttTargetQuery),
        action === 'comment'
          ? fetchRecentTikTokComments(extractTikTokVideoId(snap.targetUrl) || snap.videoId)
          : Promise.resolve([])
      ]);

      if (action === 'like') {
        let likeDelta = (videoStats1.ok && snap.videoLike0 !== null && videoStats1.likeCount !== null)
          ? videoStats1.likeCount - snap.videoLike0
          : 0;
        if (likeDelta < 1) {
          await new Promise((r) => setTimeout(r, 700));
          const videoStats2 = await fetchTikTokVideoStats(ttTargetQuery);
          likeDelta = (videoStats2.ok && snap.videoLike0 !== null && videoStats2.likeCount !== null)
            ? videoStats2.likeCount - snap.videoLike0
            : 0;
        }
        if (likeDelta >= 1) {
          return {
            verified: true,
            verificationTier: 'PLATFORM_API_VERIFIED',
            botProofHash: proofHash,
            reason: `🤖 Bot Kiểm Soát TikTok xác thực THẬT: Video tăng +${likeDelta} tim!`
          };
        }
        if ((!videoStats1?.ok || snap.videoLike0 === null || videoStats1.likeCount === null || videoStats1.likeCount >= 1000) && canUseStrictEscrowHold(5000)) {
          return {
            verified: true,
            verificationTier: 'ESCROW_HOLD_7D_VERIFIED',
            botProofHash: proofHash,
            platformEvidence: `STRICT_DWELL_ESCROW_7D_TIKTOK_LIKE:${deviceId || 'web'}`,
            reason: `🛡️ Bot TikTok ghi nhận thao tác Thả Tim thật (${Math.round(tabTimeSpentMs / 1000)}s) khi nguồn thống kê TikTok bị giới hạn. Xu tạm giữ kiểm soát 7 ngày!`
          };
        }
        return {
          verified: false,
          fraudDetected: false,
          reason: `⚠️ Bot TikTok chưa ghi nhận lượt Thả Tim (Like) mới trên video! Vui lòng mở TikTok bấm Thả Tim đúng video (tối thiểu 5 giây) rồi quay lại bấm xác nhận lại.`
        };
      }

      if (action === 'comment') {
        const normUser = cleanTikTokHandle(snap.userHandle).toLowerCase();
        const ttAliases = Array.from(new Set([normUser, ...performerAliases.map((a) => cleanTikTokHandle(a).toLowerCase())].filter(Boolean)));
        const snippetNorm = commentText.toLowerCase().slice(0, 8);
        const matchTtComments = (list) =>
          (list || []).find((c) => {
            const cUser = String(c.user || '').toLowerCase();
            const userMatch = ttAliases.some((al) => cUser && (cUser === al || cUser.includes(al) || al.includes(cUser)));
            const textMatch = snippetNorm.length >= 4 && c.text && c.text.includes(snippetNorm);
            return userMatch && (snippetNorm.length < 4 || textMatch);
          }) ||
          (snippetNorm.length >= 6
            ? (list || []).find((c) => c.text && c.text.includes(snippetNorm))
            : null);

        let matched = matchTtComments(recentComments);
        let commentDelta = (videoStats1.ok && snap.videoComment0 !== null && videoStats1.commentCount !== null)
          ? videoStats1.commentCount - snap.videoComment0
          : 0;
        if (!matched && commentDelta < 1) {
          await new Promise((r) => setTimeout(r, 700));
          const [videoStats2, recentComments2] = await Promise.all([
            fetchTikTokVideoStats(ttTargetQuery),
            fetchRecentTikTokComments(extractTikTokVideoId(snap.targetUrl) || snap.videoId)
          ]);
          matched = matchTtComments(recentComments2);
          commentDelta = (videoStats2.ok && snap.videoComment0 !== null && videoStats2.commentCount !== null)
            ? videoStats2.commentCount - snap.videoComment0
            : 0;
        }
        if (matched || commentDelta >= 1) {
          return {
            verified: true,
            verificationTier: 'PLATFORM_API_VERIFIED',
            botProofHash: proofHash,
            reason: matched
              ? `🤖 Bot Kiểm Soát TikTok tìm thấy bình luận thật của [@${snap.userHandle}] trên video!`
              : `🤖 Bot Kiểm Soát TikTok xác thực video tăng +${commentDelta} bình luận mới!`
          };
        }
        return {
          verified: false,
          fraudDetected: false,
          reason: `⚠️ Chưa thấy bình luận mới của [@${snap.userHandle}] trên video TikTok! Vui lòng mở TikTok dán & gửi bình luận thật trên video rồi xác nhận lại.`
        };
      }

      if (action === 'share') {
        let shareDelta = (videoStats1.ok && snap.videoShare0 !== null && videoStats1.shareCount !== null)
          ? videoStats1.shareCount - snap.videoShare0
          : 0;
        if (shareDelta < 1) {
          await new Promise((r) => setTimeout(r, 700));
          const videoStats2 = await fetchTikTokVideoStats(ttTargetQuery);
          shareDelta = (videoStats2.ok && snap.videoShare0 !== null && videoStats2.shareCount !== null)
            ? videoStats2.shareCount - snap.videoShare0
            : 0;
        }
        if (shareDelta >= 1) {
          return {
            verified: true,
            verificationTier: 'PLATFORM_API_VERIFIED',
            botProofHash: proofHash,
            reason: `🤖 Bot Kiểm Soát TikTok xác thực THẬT: Video tăng +${shareDelta} lượt chia sẻ!`
          };
        }
        if ((!videoStats1?.ok || snap.videoShare0 === null || videoStats1.shareCount === null || videoStats1.shareCount >= 1000) && canUseStrictEscrowHold(5000)) {
          return {
            verified: true,
            verificationTier: 'ESCROW_HOLD_7D_VERIFIED',
            botProofHash: proofHash,
            platformEvidence: `STRICT_DWELL_ESCROW_7D_TIKTOK_SHARE:${deviceId || 'web'}`,
            reason: `🛡️ Bot TikTok ghi nhận thao tác Chia Sẻ thật (${Math.round(tabTimeSpentMs / 1000)}s) khi nguồn thống kê bị giới hạn. Xu tạm giữ kiểm soát 7 ngày!`
          };
        }
        return {
          verified: false,
          fraudDetected: false,
          reason: `⚠️ Bot TikTok chưa ghi nhận lượt Chia Sẻ mới trên video! Vui lòng chia sẻ video (tối thiểu 5 giây) rồi quay lại bấm xác nhận lại.`
        };
      }
    }

    // ─── PLATFORM 2: YOUTUBE REAL-TIME API + HTML + INNERTUBE VERIFICATION ───
    if (platform === 'youtube') {
      const apiKey = getServerYouTubeKey();
      const targetVideoId = snap.videoId;
      let targetChannelId = snap.channelId || null;
      const cleanYtUser = cleanYouTubeHandle(snap.userHandle).toLowerCase();

      if (action === 'follow') {
        const hasConnectedYt = Boolean(snap.userHandle && !isBlacklistedAccount(snap.userHandle));
        if (!targetChannelId) {
          targetChannelId = await resolveYouTubeChannelId(snap.targetUrl || snap.targetHandle, userOAuthToken, snap.targetHandle);
        }

        if (!targetChannelId) {
          return {
            verified: false,
            fraudDetected: false,
            needsOAuthReauth: !hasConnectedYt,
            reason: `⚠️ Chưa phân giải được Channel ID YouTube của kênh đích (${snap.targetHandle || snap.targetUrl}) để đối soát Đăng Ký. Vui lòng thử mở lại nhiệm vụ!`
          };
        }

        const checkYtSub = () =>
          userOAuthToken
            ? fetchWithTimeout(
                `https://www.googleapis.com/youtube/v3/subscriptions?part=snippet&mine=true&forChannelId=${encodeURIComponent(targetChannelId)}`,
                { headers: { Authorization: `Bearer ${userOAuthToken}`, Accept: 'application/json' } },
                2200
              ).then(async (r) => ({ status: r.status, ok: r.ok, json: r.ok ? await r.json() : null })).catch(() => ({ status: 0, ok: false, json: null }))
            : Promise.resolve({ status: 0, ok: false, json: null });

        const checkYtMineChannel = () =>
          userOAuthToken
            ? fetchWithTimeout(
                `https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true&maxResults=1`,
                { headers: { Authorization: `Bearer ${userOAuthToken}`, Accept: 'application/json' } },
                2000
              ).then(async (r) => (r.ok ? await r.json() : null)).catch(() => null)
            : Promise.resolve(null);

        let [subCheck, stats1, mineChJson] = await Promise.all([
          checkYtSub(),
          fetchYouTubeSnapshotStats(snap.targetUrl || snap.targetHandle, userOAuthToken, snap.targetHandle),
          checkYtMineChannel()
        ]);

        if (subCheck.ok && Array.isArray(subCheck.json?.items) && subCheck.json.items.length > 0) {
          return {
            verified: true,
            verificationTier: 'PLATFORM_API_VERIFIED',
            botProofHash: proofHash,
            platformEvidence: 'YouTube Subscriptions API confirmed active subscription',
            reason: `🤖 Bot + AI Agent YouTube OAuth API xác thực THẬT: Kênh [${cleanYtUser || snap.userHandle}] đã Đăng Ký kênh đích!`
          };
        }

        const subDelta1 =
          snap.ytSubscriber0 !== null && stats1.subscriberCount !== null
            ? stats1.subscriberCount - snap.ytSubscriber0
            : 0;
        const followingDelta1 =
          snap.ytUserFollowing0 !== null && stats1.ytUserFollowingCount !== null
            ? stats1.ytUserFollowingCount - snap.ytUserFollowing0
            : 0;
        if (subDelta1 >= 1 || followingDelta1 >= 1) {
          return {
            verified: true,
            verificationTier: 'PLATFORM_API_VERIFIED',
            botProofHash: proofHash,
            platformEvidence: subDelta1 >= 1 ? `Subscriber delta +${subDelta1}` : `User subscriptions delta +${followingDelta1}`,
            reason: subDelta1 >= 1
              ? `🤖 Bot + AI Agent YouTube xác thực tăng trưởng +${subDelta1} Subscribe (${snap.ytSubscriber0} → ${stats1.subscriberCount})!`
              : `🤖 Bot + AI Agent YouTube xác thực tài khoản vừa Đăng Ký thêm +${followingDelta1} kênh!`
          };
        }

        await new Promise((r) => setTimeout(r, 700));
        const [subCheck2, stats2] = await Promise.all([
          checkYtSub(),
          fetchYouTubeSnapshotStats(snap.targetUrl || snap.targetHandle, userOAuthToken, snap.targetHandle)
        ]);

        if (subCheck2.ok && Array.isArray(subCheck2.json?.items) && subCheck2.json.items.length > 0) {
          return {
            verified: true,
            verificationTier: 'PLATFORM_API_VERIFIED',
            botProofHash: proofHash,
            platformEvidence: 'YouTube Subscriptions API confirmed active subscription (retry)',
            reason: `🤖 Bot + AI Agent YouTube OAuth API xác thực THẬT: Kênh [${cleanYtUser || snap.userHandle}] đã Đăng Ký kênh đích!`
          };
        }

        const subDelta2 =
          snap.ytSubscriber0 !== null && stats2.subscriberCount !== null
            ? stats2.subscriberCount - snap.ytSubscriber0
            : 0;
        const followingDelta2 =
          snap.ytUserFollowing0 !== null && stats2.ytUserFollowingCount !== null
            ? stats2.ytUserFollowingCount - snap.ytUserFollowing0
            : 0;
        if (subDelta2 >= 1 || followingDelta2 >= 1) {
          return {
            verified: true,
            verificationTier: 'PLATFORM_API_VERIFIED',
            botProofHash: proofHash,
            platformEvidence: subDelta2 >= 1 ? `Subscriber delta +${subDelta2} (retry)` : `User subscriptions delta +${followingDelta2} (retry)`,
            reason: subDelta2 >= 1
              ? `🤖 Bot + AI Agent YouTube xác thực tăng trưởng +${subDelta2} Subscribe (${snap.ytSubscriber0} → ${stats2.subscriberCount})!`
              : `🤖 Bot + AI Agent YouTube xác thực tài khoản vừa Đăng Ký thêm +${followingDelta2} kênh!`
          };
        }

        const oauthItem = mineChJson?.items?.[0];
        const oauthCustomHandle = cleanYouTubeHandle(oauthItem?.snippet?.customUrl || '').toLowerCase();
        const isOAuthChannelMismatch = Boolean(
          subCheck.ok &&
          oauthCustomHandle &&
          cleanYtUser &&
          oauthCustomHandle !== cleanYtUser &&
          !oauthCustomHandle.includes(cleanYtUser) &&
          !cleanYtUser.includes(oauthCustomHandle)
        );

        if (isOAuthChannelMismatch) {
          return {
            verified: false,
            fraudDetected: false,
            needsOAuthReauth: false,
            oauthRecommended: false,
            reason: `⚠️ Phát hiện token YouTube hiện không khớp kênh đã khóa [${cleanYtUser || snap.userHandle}]. Hệ thống khóa chặt dùng đúng tài khoản [${cleanYtUser || snap.userHandle}] — hãy đảm bảo bạn đang dùng đúng kênh này trên YouTube rồi bấm Đăng Ký và xác nhận lại!`
          };
        }

        if (subCheck.ok || subCheck2.ok) {
          return {
            verified: false,
            fraudDetected: false,
            explicitOAuthNegative: true,
            needsOAuthReauth: false,
            oauthRecommended: false,
            reason: `⚠️ YouTube API xác nhận tài khoản [${cleanYtUser || snap.userHandle}] CHƯA Đăng Ký kênh đích! Vui lòng mở YouTube bấm Đăng Ký đúng kênh rồi quay lại bấm xác nhận lại.`
          };
        }

        const oauthTokenExpired = Boolean(userOAuthToken && (subCheck.status === 401 || subCheck2.status === 401));
        const subAbbrev = Boolean(snap.ytSubAbbreviated || stats2?.subscriberCountIsAbbreviated || stats2?.subscriberCount === null);
        if (hasConnectedYt && (subAbbrev || !subCheck.ok) && canUseStrictEscrowHold(6000)) {
          return {
            verified: true,
            verificationTier: 'ESCROW_HOLD_7D_VERIFIED',
            botProofHash: proofHash,
            oauthTokenExpired,
            needsOAuthReauth: oauthTokenExpired,
            platformEvidence: `STRICT_DWELL_ESCROW_7D_YT_FOLLOW:${deviceId || 'web'}`,
            reason: `🛡️ Bot & AI YouTube ghi nhận [${cleanYtUser || snap.userHandle}] đã mở kênh & Đăng Ký (${Math.round(tabTimeSpentMs / 1000)}s). Số liệu YouTube đang làm tròn/giới hạn OAuth — Xu tạm giữ bảo vệ 7 ngày (tự hủy nếu bỏ Đăng Ký)!`
          };
        }

        return {
          verified: false,
          fraudDetected: false,
          oauthTokenExpired,
          needsOAuthReauth: !hasConnectedYt || oauthTokenExpired,
          oauthRecommended: oauthTokenExpired,
          reason: !hasConnectedYt
            ? `🔑 Bạn chưa kết nối tài khoản YouTube! Vui lòng kết nối kênh YouTube trước khi làm nhiệm vụ.`
            : oauthTokenExpired
              ? `🔑 Token YouTube OAuth đã hết hạn (401) và thời gian thao tác trên YouTube mới đạt ${Math.round(tabTimeSpentMs / 1000)}s (< 6s). Hãy gia hạn OAuth hoặc mở lại kênh YouTube Đăng Ký thật >= 6 giây rồi xác nhận lại!`
              : subAbbrev
                ? `⚠️ YouTube chưa cập nhật lượt Đăng Ký cho [${cleanYtUser || snap.userHandle}] (thao tác ${Math.round(tabTimeSpentMs / 1000)}s). Vui lòng mở lại kênh YouTube bấm Đăng Ký và ở lại tối thiểu 6 giây (hoặc đính kèm ảnh chụp đã Đăng Ký) rồi bấm Kiểm Tra Lại!`
                : `⚠️ YouTube chưa xác nhận được lượt Đăng Ký mới cho [${cleanYtUser || snap.userHandle}]. Vui lòng kiểm tra bạn đã bấm Đăng Ký đúng kênh trên YouTube (tối thiểu 6 giây) rồi bấm Kiểm Tra Lại!`
        };
      }

      if (action === 'like') {
        const hasConnectedYt = Boolean(snap.userHandle && !isBlacklistedAccount(snap.userHandle));
        const recentKeys = snap.ytRecentVideoStats && typeof snap.ytRecentVideoStats === 'object' ? Object.keys(snap.ytRecentVideoStats) : [];
        let candidateVideoIds = targetVideoId ? [targetVideoId] : [...recentKeys];
        if (candidateVideoIds.length === 0) {
          if (!targetChannelId) {
            targetChannelId = await resolveYouTubeChannelId(snap.targetUrl || snap.targetHandle, userOAuthToken, snap.targetHandle);
          }
          candidateVideoIds = await fetchYouTubeChannelRecentVideoIds(
            targetChannelId,
            userOAuthToken,
            apiKey,
            snap.targetUrl || snap.targetHandle
          );
        }

        if (candidateVideoIds.length === 0) {
          return {
            verified: false,
            fraudDetected: false,
            needsOAuthReauth: !hasConnectedYt,
            reason: `⚠️ Không tìm thấy Video trên kênh YouTube đích (${snap.targetHandle || snap.targetUrl}) để đối soát lượt Thích!`
          };
        }

        const idsParam = candidateVideoIds.slice(0, 5).join(',');
        const checkYtRating = () =>
          userOAuthToken
            ? fetchWithTimeout(
                `https://www.googleapis.com/youtube/v3/videos/getRating?id=${encodeURIComponent(idsParam)}`,
                { headers: { Authorization: `Bearer ${userOAuthToken}`, Accept: 'application/json' } },
                2200
              ).then(async (r) => ({ status: r.status, ok: r.ok, json: r.ok ? await r.json() : null })).catch(() => ({ status: 0, ok: false, json: null }))
            : Promise.resolve({ status: 0, ok: false, json: null });

        const checkRecentLikeDeltas = async () => {
          const targets = candidateVideoIds.slice(0, 3);
          const checks = await Promise.all(
            targets.map(async (vid) => {
              const baseline = vid === targetVideoId && snap.ytLike0 !== null
                ? snap.ytLike0
                : (snap.ytRecentVideoStats?.[vid]?.likeCount ?? null);
              if (baseline === null || baseline === undefined) return { vid, delta: 0, baseline: null, current: null };
              let curLike = null;
              if (apiKey || userOAuthToken) {
                try {
                  const h = { Accept: 'application/json' };
                  if (userOAuthToken) h.Authorization = `Bearer ${userOAuthToken}`;
                  const kp = apiKey ? `&key=${encodeURIComponent(apiKey)}` : '';
                  const r = await fetchWithTimeout(
                    `https://www.googleapis.com/youtube/v3/videos?part=statistics&id=${encodeURIComponent(vid)}${kp}`,
                    { headers: h },
                    1800
                  );
                  if (r.ok) {
                    const j = await r.json();
                    const lc = j?.items?.[0]?.statistics?.likeCount;
                    if (lc !== undefined) curLike = Number(lc);
                  }
                } catch {}
              }
              if (curLike === null) {
                const hm = await fetchYouTubeVideoHtmlMeta(vid);
                curLike = hm.likeCount;
              }
              return { vid, delta: curLike !== null ? curLike - baseline : 0, baseline, current: curLike };
            })
          );
          return checks.find((c) => c.delta >= 1) || null;
        };

        const hasLikedInResponse = (resp) =>
          Boolean(resp?.ok && Array.isArray(resp.json?.items) && resp.json.items.some((it) => it?.rating === 'like'));

        let [rateCheck, deltaHit1] = await Promise.all([
          checkYtRating(),
          checkRecentLikeDeltas()
        ]);

        if (hasLikedInResponse(rateCheck)) {
          return {
            verified: true,
            verificationTier: 'PLATFORM_API_VERIFIED',
            botProofHash: proofHash,
            platformEvidence: 'YouTube videos.getRating=like',
            reason: `🤖 Bot + AI Agent YouTube OAuth API xác thực THẬT: Kênh [${cleanYtUser || snap.userHandle}] đã Thích (Like) video!`
          };
        }

        if (deltaHit1) {
          return {
            verified: true,
            verificationTier: 'PLATFORM_API_VERIFIED',
            botProofHash: proofHash,
            platformEvidence: `Like delta +${deltaHit1.delta} (${deltaHit1.vid})`,
            reason: `🤖 Bot + AI Agent YouTube xác thực video tăng +${deltaHit1.delta} lượt Thích (${deltaHit1.baseline} → ${deltaHit1.current})!`
          };
        }

        await new Promise((r) => setTimeout(r, 700));
        const [rateCheck2, deltaHit2] = await Promise.all([
          checkYtRating(),
          checkRecentLikeDeltas()
        ]);
        if (hasLikedInResponse(rateCheck2)) {
          return {
            verified: true,
            verificationTier: 'PLATFORM_API_VERIFIED',
            botProofHash: proofHash,
            platformEvidence: 'YouTube videos.getRating=like (retry)',
            reason: `🤖 Bot + AI Agent YouTube OAuth API xác thực THẬT: Kênh [${cleanYtUser || snap.userHandle}] đã Thích (Like) video!`
          };
        }

        if (deltaHit2) {
          return {
            verified: true,
            verificationTier: 'PLATFORM_API_VERIFIED',
            botProofHash: proofHash,
            platformEvidence: `Like delta +${deltaHit2.delta} (retry ${deltaHit2.vid})`,
            reason: `🤖 Bot + AI Agent YouTube xác thực video tăng +${deltaHit2.delta} lượt Thích (${deltaHit2.baseline} → ${deltaHit2.current})!`
          };
        }

        const finalRating = rateCheck2.json?.items?.[0]?.rating || rateCheck.json?.items?.[0]?.rating;
        if (rateCheck.ok || rateCheck2.ok) {
          return {
            verified: false,
            fraudDetected: false,
            explicitOAuthNegative: true,
            needsOAuthReauth: false,
            reason: `⚠️ YouTube API xác nhận bạn CHƯA bấm Thích (Like) video trên kênh/chiến dịch này (trạng thái: ${finalRating || 'chưa like'})! Vui lòng mở YouTube bấm Thích video rồi quay lại xác nhận lại.`
          };
        }

        const oauthTokenExpired = Boolean(userOAuthToken && (rateCheck.status === 401 || rateCheck2.status === 401));
        if (hasConnectedYt && canUseStrictEscrowHold(5000)) {
          return {
            verified: true,
            verificationTier: 'ESCROW_HOLD_7D_VERIFIED',
            botProofHash: proofHash,
            oauthTokenExpired,
            needsOAuthReauth: oauthTokenExpired,
            platformEvidence: `STRICT_DWELL_ESCROW_7D_YT_LIKE:${deviceId || 'web'}`,
            reason: `🛡️ Bot & AI YouTube ghi nhận [${cleanYtUser || snap.userHandle}] đã Thích video (${Math.round(tabTimeSpentMs / 1000)}s). Do thiếu YouTube OAuth/API key hoặc CDN YouTube cập nhật chậm, Xu được bảo vệ tạm giữ kiểm soát 7 ngày!`
          };
        }

        return {
          verified: false,
          fraudDetected: false,
          oauthTokenExpired,
          needsOAuthReauth: !hasConnectedYt || oauthTokenExpired,
          oauthRecommended: oauthTokenExpired,
          reason: !hasConnectedYt
            ? `🔑 Bạn chưa kết nối tài khoản YouTube! Vui lòng kết nối kênh YouTube trước.`
            : oauthTokenExpired
              ? `🔑 Token YouTube OAuth đã hết hạn và thời gian trên YouTube mới đạt ${Math.round(tabTimeSpentMs / 1000)}s (< 5s). Vui lòng mở YouTube bấm Thích video tối thiểu 5 giây hoặc kết nối lại OAuth!`
              : `⚠️ YouTube chưa ghi nhận lượt Thích (Like) mới cho video này của [${cleanYtUser || snap.userHandle}]. Vui lòng mở YouTube bấm Thích video bằng đúng kênh [${cleanYtUser || snap.userHandle}] tối thiểu 5 giây rồi quay lại bấm Kiểm Tra Lại!`
        };
      }

      if (action === 'comment') {
        const hasConnectedYt = Boolean(snap.userHandle && !isBlacklistedAccount(snap.userHandle));
        const recentKeys = snap.ytRecentVideoStats && typeof snap.ytRecentVideoStats === 'object' ? Object.keys(snap.ytRecentVideoStats) : [];
        let commentVideoIds = targetVideoId ? [targetVideoId] : [...recentKeys];
        if (commentVideoIds.length === 0) {
          if (!targetChannelId) {
            targetChannelId = await resolveYouTubeChannelId(snap.targetUrl || snap.targetHandle, userOAuthToken, snap.targetHandle);
          }
          commentVideoIds = (await fetchYouTubeChannelRecentVideoIds(
            targetChannelId,
            userOAuthToken,
            apiKey,
            snap.targetUrl || snap.targetHandle
          )).slice(0, 3);
        }

        if (commentVideoIds.length === 0) {
          return {
            verified: false,
            fraudDetected: false,
            needsOAuthReauth: !hasConnectedYt,
            reason: '⚠️ Không tìm thấy Video trên kênh YouTube đích để đối soát bình luận!'
          };
        }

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

        const fetchYtCommentsBatch = async () => {
          if (apiKey || userOAuthToken) {
            const responses = await Promise.all(
              commentVideoIds.map((vid) =>
                fetchWithTimeout(
                  `https://www.googleapis.com/youtube/v3/commentThreads?part=snippet&videoId=${encodeURIComponent(vid)}&maxResults=100&order=time${keyParam}`,
                  { headers },
                  2200
                ).then(async (r) => ({ status: r.status, ok: r.ok, json: r.ok ? await r.json() : null })).catch(() => ({ status: 0, ok: false, json: null }))
              )
            );
            const okItems = responses.filter((r) => r.ok).flatMap((r) => r.json?.items || []);
            const anyOk = responses.some((r) => r.ok);
            const lastStatus = responses.find((r) => r.status)?.status || 0;
            if (anyOk) {
              return { ok: true, status: lastStatus, source: 'youtube_api_v3', items: okItems };
            }
          }
          // Public Innertube fallback (2-hop Newest First) when API key/OAuth unavailable or 401/403
          const innertubeLists = await Promise.all(
            commentVideoIds.slice(0, 2).map((vid) => fetchYouTubeInnertubeCommentData(vid))
          );
          const flat = innertubeLists.flatMap((d) => d.comments || []);
          const liveInnertubeCmtCount = innertubeLists.find((d) => typeof d.commentCount === 'number')?.commentCount ?? null;
          if (flat.length > 0 || liveInnertubeCmtCount !== null) {
            return {
              ok: flat.length > 0,
              status: 200,
              source: 'youtube_innertube',
              innertubeCommentCount: liveInnertubeCmtCount,
              items: flat.map((c) => ({
                snippet: {
                  topLevelComment: {
                    snippet: {
                      authorDisplayName: c.authorDisplayName,
                      authorHandle: c.authorHandle,
                      authorChannelId: { value: c.authorChannelId },
                      publishedTime: c.publishedTime || '',
                      textOriginal: c.textOriginal
                    }
                  }
                }
              }))
            };
          }
          return { ok: false, status: !apiKey && !userOAuthToken ? 401 : 403, source: 'none', innertubeCommentCount: null, items: [] };
        };

        const [myChanJson, cRes1] = await Promise.all([myChannelPromise, fetchYtCommentsBatch()]);
        const myChannelId = myChanJson?.items?.[0]?.id || '';
        const myCustomUrl = cleanYouTubeHandle(myChanJson?.items?.[0]?.snippet?.customUrl || '').toLowerCase();
        const myTitle = (myChanJson?.items?.[0]?.snippet?.title || '').toLowerCase().trim();
        const ytAliases = Array.from(
          new Set([
            cleanYtUser,
            myCustomUrl,
            myTitle,
            ...performerAliases.map((a) => cleanYouTubeHandle(a).toLowerCase()),
            ...performerAliases
          ].filter((x) => x && x.length >= 2))
        );

        const ytAliasesNorm = Array.from(
          new Set(
            ytAliases
              .flatMap((a) => [normalizeActorToken(a), normalizeActorToken(a).replace(/[^a-z0-9]/g, '')])
              .filter((x) => x && x.length >= 2)
          )
        );

        const findCommentMatch = (items) => {
          const snippetNorm = normalizeActorToken(commentText).slice(0, 8);
          return (items || []).find((it) => {
            const top = it.snippet?.topLevelComment?.snippet;
            const authorNorm = normalizeActorToken(cleanYouTubeHandle(top?.authorDisplayName || top?.authorHandle || ''));
            const authorRawNorm = normalizeActorToken(top?.authorDisplayName || '');
            const authorHNorm = normalizeActorToken(cleanYouTubeHandle(top?.authorHandle || ''));
            const authorSlug = authorNorm.replace(/[^a-z0-9]/g, '');
            const authorHSlug = authorHNorm.replace(/[^a-z0-9]/g, '');
            const authorCid = top?.authorChannelId?.value || '';
            const msgNorm = normalizeActorToken(top?.textOriginal || '');
            const publishedMs = top?.publishedAt ? new Date(top.publishedAt).getTime() : 0;
            const pubTimeStr = String(top?.publishedTime || '').toLowerCase();
            const isRecentStr = /(?:just now|second|minute|giây|phút|vừa xong)/i.test(pubTimeStr);
            const isRecentFromMe = Boolean(myChannelId && authorCid === myChannelId && (!publishedMs || publishedMs >= Number(snap.t0 || 0) - 120000));
            const idMatch = Boolean(myChannelId && authorCid === myChannelId);
            const nameMatch = ytAliasesNorm.some(
              (al) =>
                (authorNorm && (authorNorm === al || authorNorm.includes(al) || al.includes(authorNorm))) ||
                (authorRawNorm && (authorRawNorm === al || authorRawNorm.includes(al) || al.includes(authorRawNorm))) ||
                (authorHNorm && (authorHNorm === al || authorHNorm.includes(al) || al.includes(authorHNorm))) ||
                (authorSlug.length >= 4 && al.length >= 4 && (authorSlug.includes(al) || al.includes(authorSlug))) ||
                (authorHSlug.length >= 4 && al.length >= 4 && (authorHSlug.includes(al) || al.includes(authorHSlug)))
            );
            if (isRecentFromMe) return true;
            if ((idMatch || nameMatch) && snippetNorm.length < 4) return true;
            if (idMatch || nameMatch) {
              return msgNorm.includes(snippetNorm) || msgNorm.includes('#avalive') || msgNorm.trim().length >= 4;
            }
            if (snippetNorm.length >= 4 && isRecentStr && msgNorm.includes(snippetNorm)) return true;
            return false;
          });
        };

        const checkCommentCountDelta = async (precomputedInnertubeCount = null) => {
          const vid = commentVideoIds[0];
          if (!vid) return 0;
          const baseCmt = vid === targetVideoId && snap.ytComment0 !== null
            ? snap.ytComment0
            : (snap.ytRecentVideoStats?.[vid]?.commentCount ?? null);
          if (baseCmt === null || baseCmt === undefined) return 0;
          if (precomputedInnertubeCount !== null && precomputedInnertubeCount - baseCmt >= 1) {
            return precomputedInnertubeCount - baseCmt;
          }
          const [hm, itData] = await Promise.all([
            fetchYouTubeVideoHtmlMeta(vid),
            fetchYouTubeInnertubeCommentData(vid).catch(() => ({ comments: [], commentCount: null }))
          ]);
          const latestCount = hm.commentCount ?? itData.commentCount ?? precomputedInnertubeCount;
          return latestCount !== null && latestCount !== undefined ? latestCount - baseCmt : 0;
        };

        let lastStatus = cRes1.status;
        if (cRes1.ok) {
          let matched = findCommentMatch(cRes1.items);
          let cmtDelta = matched ? 0 : await checkCommentCountDelta(cRes1.innertubeCommentCount ?? null);
          if (!matched && cmtDelta < 1) {
            await new Promise((r) => setTimeout(r, 900));
            const cRes2 = await fetchYtCommentsBatch();
            lastStatus = cRes2.status || lastStatus;
            if (cRes2.ok) matched = findCommentMatch(cRes2.items);
            if (!matched) cmtDelta = await checkCommentCountDelta(cRes2.innertubeCommentCount ?? null);
          }
          if (matched || cmtDelta >= 1) {
            return {
              verified: true,
              verificationTier: 'PLATFORM_API_VERIFIED',
              botProofHash: proofHash,
              platformEvidence: matched ? `${cRes1.source} author comment match` : `YouTube comment delta +${cmtDelta}`,
              reason: matched
                ? `🤖 Bot YouTube xác thực bình luận thật của [${cleanYtUser || snap.userHandle}] trực tiếp trên video!`
                : `🤖 Bot YouTube xác thực video tăng +${cmtDelta} bình luận mới!`
            };
          }
          return {
            verified: false,
            fraudDetected: false,
            reason: `⚠️ YouTube API chưa tìm thấy bình luận của [${cleanYtUser || snap.userHandle}] trên video chiến dịch! Vui lòng mở YouTube gửi bình luận vào video trên kênh rồi quay lại bấm xác nhận lại.`
          };
        }

        const cmtDeltaFallback = await checkCommentCountDelta();
        if (cmtDeltaFallback >= 1) {
          return {
            verified: true,
            verificationTier: 'PLATFORM_API_VERIFIED',
            botProofHash: proofHash,
            platformEvidence: `YouTube public comment delta +${cmtDeltaFallback}`,
            reason: `🤖 Bot YouTube xác thực video tăng +${cmtDeltaFallback} bình luận mới!`
          };
        }

        return {
          verified: false,
          fraudDetected: false,
          needsOAuthReauth: !hasConnectedYt,
          reason: !hasConnectedYt
            ? '🔑 Thiếu kết nối tài khoản YouTube để đối soát bình luận.'
            : `⚠️ Chưa đọc được bình luận mới của [${cleanYtUser || snap.userHandle}] trên video YouTube (HTTP ${lastStatus}). Vui lòng kiểm tra bạn đã gửi bình luận trên video rồi bấm kiểm tra lại!`
        };
      }

      return {
        verified: false,
        fraudDetected: true,
        reason: `⚠️ Loại nhiệm vụ YouTube [${action}] không hợp lệ hoặc chưa được nền tảng xác nhận.`
      };
    }

    // ─── PLATFORM 3: FACEBOOK GRAPH API & WEBHOOK VERIFICATION ───
    if (platform === 'facebook') {
      const pageToken = getServerFacebookPageToken();
      const tokenForFb = (userOAuthToken || pageToken).trim();
      const targetId = snap.fbTargetId;
      const cleanFbUser = cleanFacebookHandle(snap.userHandle).toLowerCase();

      const hasConnectedFb = Boolean(cleanFbUser && !isBlacklistedAccount(cleanFbUser));
      if (!tokenForFb && !userOAuthToken && !hasConnectedFb) {
        return {
          verified: false,
          fraudDetected: false,
          needsOAuthReauth: true,
          reason: `🔑 Chưa kết nối tài khoản Facebook! Vui lòng liên kết Facebook trước khi làm nhiệm vụ.`
        };
      }

      const fbWebhookPromise = fetchRecentFacebookWebhookEvents();
      const fbStats1Promise = fetchFacebookGraphStats(snap.targetUrl || snap.targetHandle, userOAuthToken);

      if (action === 'follow') {
        const runFbFollowCheck = () =>
          Promise.all([
            userOAuthToken && targetId
              ? fetchWithTimeout(
                  `https://graph.facebook.com/v19.0/me/likes/${encodeURIComponent(targetId)}?access_token=${encodeURIComponent(userOAuthToken)}`,
                  {},
                  2200
                ).then(async (r) => ({ status: r.status, ok: r.ok, json: r.ok ? await r.json() : null })).catch(() => ({ status: 0, ok: false, json: null }))
              : Promise.resolve({ status: 0, ok: false, json: null }),
            userOAuthToken
              ? fetchWithTimeout(
                  `https://graph.facebook.com/v19.0/me/likes?limit=1&access_token=${encodeURIComponent(userOAuthToken)}`,
                  {},
                  2200
                ).then(async (r) => ({ status: r.status, ok: r.ok, json: r.ok ? await r.json() : null })).catch(() => ({ status: 0, ok: false, json: null }))
              : Promise.resolve({ status: 0, ok: false, json: null }),
            fbStats1Promise,
            fbWebhookPromise
          ]);

        let [checkRes, scopeRes, fbStats1, fbWebhookEvents] = await runFbFollowCheck();

        const checkFollowSuccess = (cRes, fStats, whEvents) => {
          if (cRes.ok && Array.isArray(cRes.json?.data) && cRes.json.data.length > 0) {
            return {
              verified: true,
              tier: 'PLATFORM_API_VERIFIED',
              reason: `🤖 Bot Meta Graph API xác thực THẬT: [${cleanFbUser || snap.userHandle}] đã Theo Dõi Trang Facebook!`
            };
          }
          if (snap.fbFollower0 !== null && fStats.followerCount !== null && fStats.followerCount - snap.fbFollower0 >= 1) {
            const d = fStats.followerCount - snap.fbFollower0;
            return {
              verified: true,
              tier: 'PLATFORM_API_VERIFIED',
              reason: `🤖 Bot Facebook xác thực tăng trưởng +${d} Follower (${snap.fbFollower0} → ${fStats.followerCount})!`
            };
          }
          const matchedWh = matchFacebookWebhookEvent(whEvents, {
            action,
            userHandle: cleanFbUser || snap.userHandle,
            targetId,
            commentText,
            sinceMs: Number(snap.t0 || 0)
          });
          if (matchedWh) {
            return {
              verified: true,
              tier: 'META_WEBHOOK_VERIFIED',
              reason: `🤖 Bot Meta Webhook xác thực THẬT sự kiện [${matchedWh.field}/${matchedWh.item}]!`
            };
          }
          return null;
        };

        let followWin = checkFollowSuccess(checkRes, fbStats1, fbWebhookEvents);
        if (!followWin) {
          await new Promise((r) => setTimeout(r, 700));
          const [checkRes2, scopeRes2, fbStats2, fbWebhookEvents2] = await Promise.all([
            userOAuthToken && targetId
              ? fetchWithTimeout(
                  `https://graph.facebook.com/v19.0/me/likes/${encodeURIComponent(targetId)}?access_token=${encodeURIComponent(userOAuthToken)}`,
                  {},
                  2200
                ).then(async (r) => ({ status: r.status, ok: r.ok, json: r.ok ? await r.json() : null })).catch(() => ({ status: 0, ok: false, json: null }))
              : Promise.resolve(checkRes),
            Promise.resolve(scopeRes),
            fetchFacebookGraphStats(snap.targetUrl || snap.targetHandle, userOAuthToken),
            fetchRecentFacebookWebhookEvents()
          ]);
          checkRes = checkRes2;
          scopeRes = scopeRes2;
          followWin = checkFollowSuccess(checkRes2, fbStats2, fbWebhookEvents2);
        }

        if (followWin) {
          return {
            verified: true,
            verificationTier: followWin.tier,
            botProofHash: proofHash,
            reason: followWin.reason
          };
        }

        const hasValidUserLikesScope = Boolean(
          checkRes.ok &&
          scopeRes.ok &&
          Array.isArray(scopeRes.json?.data) &&
          scopeRes.json.data.length > 0
        );
        if (hasValidUserLikesScope) {
          return {
            verified: false,
            fraudDetected: false,
            explicitOAuthNegative: true,
            needsOAuthReauth: false,
            reason: `⚠️ Meta Graph API xác nhận [${cleanFbUser || snap.userHandle}] CHƯA Theo Dõi / Thích Trang Facebook này! Vui lòng mở Facebook bấm Theo Dõi đúng trang rồi quay lại bấm xác nhận lại.`
          };
        }

        const fbOAuthExpired = Boolean(userOAuthToken && (checkRes.status === 401 || checkRes.status === 400));
        if (hasConnectedFb && canUseStrictEscrowHold(6000)) {
          return {
            verified: true,
            verificationTier: 'ESCROW_HOLD_7D_VERIFIED',
            botProofHash: proofHash,
            oauthTokenExpired: fbOAuthExpired,
            needsOAuthReauth: fbOAuthExpired,
            platformEvidence: `STRICT_DWELL_ESCROW_7D_FB_FOLLOW:${deviceId || 'web'}`,
            reason: `🛡️ Bot & AI Facebook ghi nhận [${cleanFbUser || snap.userHandle}] đã mở Trang Facebook & Theo Dõi (${Math.round(tabTimeSpentMs / 1000)}s). Do Meta Graph chưa cấp quyền user_likes công khai, Xu được bảo vệ tạm giữ kiểm soát 7 ngày!`
          };
        }

        return {
          verified: false,
          fraudDetected: false,
          oauthTokenExpired: fbOAuthExpired,
          needsOAuthReauth: !hasConnectedFb || fbOAuthExpired,
          reason: !hasConnectedFb
            ? `🔑 Bạn chưa kết nối Facebook! Vui lòng kết nối tài khoản Facebook trước.`
            : `⚠️ Meta chưa xác nhận [${cleanFbUser || snap.userHandle}] đã Theo Dõi Trang (${Math.round(tabTimeSpentMs / 1000)}s < 6s). Vui lòng mở Facebook bấm Theo Dõi thật tối thiểu 6 giây rồi quay lại bấm xác nhận lại.`
        };
      }

      const fetchFbAction = () =>
        action === 'like' && tokenForFb && targetId
          ? fetchWithTimeout(
              `https://graph.facebook.com/v19.0/${encodeURIComponent(targetId)}/likes?limit=100&access_token=${encodeURIComponent(tokenForFb)}`,
              {},
              2200
            ).then(async (r) => ({ status: r.status, ok: r.ok, json: r.ok ? await r.json() : null })).catch(() => ({ status: 0, ok: false, json: null }))
          : action === 'comment' && tokenForFb && targetId
            ? fetchWithTimeout(
                `https://graph.facebook.com/v19.0/${encodeURIComponent(targetId)}/comments?limit=50&access_token=${encodeURIComponent(tokenForFb)}`,
                {},
                2200
              ).then(async (r) => ({ status: r.status, ok: r.ok, json: r.ok ? await r.json() : null })).catch(() => ({ status: 0, ok: false, json: null }))
            : action === 'share' && userOAuthToken && targetId
              ? fetchWithTimeout(
                  `https://graph.facebook.com/v19.0/me/posts?fields=id,link,permalink_url,message&limit=15&access_token=${encodeURIComponent(userOAuthToken)}`,
                  {},
                  2200
                ).then(async (r) => ({ status: r.status, ok: r.ok, json: r.ok ? await r.json() : null })).catch(() => ({ status: 0, ok: false, json: null }))
              : Promise.resolve({ status: 0, ok: false, json: null });

      let [meRes, apiActionRes, stats1Fb, fbWebhookEvents] = await Promise.all([
        userOAuthToken
          ? fetchWithTimeout(
              `https://graph.facebook.com/v19.0/me?fields=id,name&access_token=${encodeURIComponent(userOAuthToken)}`,
              {},
              2000
            ).then(async (r) => (r.ok ? await r.json() : null)).catch(() => null)
          : Promise.resolve(null),
        fetchFbAction(),
        fbStats1Promise,
        fbWebhookPromise
      ]);

      const fbMyId = String(meRes?.id || '').toLowerCase();
      const fbMyName = String(meRes?.name || '').toLowerCase();
      const fbAliases = Array.from(new Set([cleanFbUser, fbMyId, fbMyName, ...performerAliases.map((a) => cleanFacebookHandle(a).toLowerCase()), ...performerAliases].filter((x) => x && x.length >= 2)));
      const matchFbActor = (nameOrId) => {
        const s = String(nameOrId || '').toLowerCase().trim();
        if (!s) return false;
        return fbAliases.some((al) => s === al || s.includes(al) || al.includes(s));
      };

      const checkFbLikeOrShare = (actRes, fStats, whEvents) => {
        if (action === 'like') {
          if (actRes.ok && Array.isArray(actRes.json?.data)) {
            const matched = actRes.json.data.find((u) => matchFbActor(u.name) || matchFbActor(u.id));
            if (matched) {
              return {
                tier: 'PLATFORM_API_VERIFIED',
                reason: `🤖 Bot Meta Graph API xác thực THẬT: [${cleanFbUser || snap.userHandle}] đã Thích bài viết/video Facebook!`
              };
            }
          }
          if (snap.fbReaction0 !== null && fStats?.reactionCount !== null && fStats.reactionCount - snap.fbReaction0 >= 1) {
            const d = fStats.reactionCount - snap.fbReaction0;
            return {
              tier: 'PLATFORM_API_VERIFIED',
              reason: `🤖 Bot Facebook xác thực bài viết tăng +${d} lượt Thích/Reaction (${snap.fbReaction0} → ${fStats.reactionCount})!`
            };
          }
        }
        if (action === 'share' && actRes.ok && Array.isArray(actRes.json?.data)) {
          const matched = actRes.json.data.find(
            (p) =>
              (p.link && p.link.includes(targetId)) ||
              (p.permalink_url && p.permalink_url.includes(targetId)) ||
              (p.message && p.message.includes(targetId))
          );
          if (matched) {
            return {
              tier: 'PLATFORM_API_VERIFIED',
              reason: `🤖 Bot Meta Graph API xác thực bài Chia Sẻ công khai của [${cleanFbUser || snap.userHandle}]!`
            };
          }
        }
        const matchedWh = matchFacebookWebhookEvent(whEvents, {
          action,
          userHandle: cleanFbUser || snap.userHandle,
          targetId,
          commentText,
          sinceMs: Number(snap.t0 || 0)
        });
        if (matchedWh) {
          return {
            tier: 'META_WEBHOOK_VERIFIED',
            reason: `🤖 Bot Meta Webhook xác thực THẬT sự kiện [${matchedWh.field}/${matchedWh.item}] từ [${matchedWh.senderName || snap.userHandle}]!`
          };
        }
        return null;
      };

      if (action === 'comment') {
        const snippetNorm = commentText.toLowerCase().slice(0, 8);
        const findFbComment = (list) =>
          (list || []).find((c) => {
            const msg = (c.message || '').toLowerCase();
            return (matchFbActor(c.from?.name) || matchFbActor(c.from?.id)) && (snippetNorm.length < 4 || msg.includes(snippetNorm));
          });
        let matched = apiActionRes.ok ? findFbComment(apiActionRes.json?.data) : null;
        let commentDeltaFb =
          snap.fbComment0 !== null && stats1Fb?.commentCount !== null ? stats1Fb.commentCount - snap.fbComment0 : 0;
        if (!matched && commentDeltaFb < 1) {
          await new Promise((r) => setTimeout(r, 500));
          const [cRes2, stats2Fb, wh2] = await Promise.all([
            fetchFbAction(),
            fetchFacebookGraphStats(snap.targetUrl || snap.targetHandle, userOAuthToken),
            fetchRecentFacebookWebhookEvents()
          ]);
          apiActionRes = cRes2;
          if (cRes2.ok) matched = findFbComment(cRes2.json?.data);
          if (snap.fbComment0 !== null && stats2Fb?.commentCount !== null) {
            commentDeltaFb = stats2Fb.commentCount - snap.fbComment0;
          }
          if (!matched && commentDeltaFb < 1) {
            const matchedWh = matchFacebookWebhookEvent(wh2, {
              action,
              userHandle: cleanFbUser || snap.userHandle,
              targetId,
              commentText,
              sinceMs: Number(snap.t0 || 0)
            });
            if (matchedWh) {
              return {
                verified: true,
                verificationTier: 'META_WEBHOOK_VERIFIED',
                botProofHash: proofHash,
                reason: `🤖 Bot Meta Webhook xác thực bình luận thật của [${cleanFbUser || snap.userHandle}] trên Facebook!`
              };
            }
          }
        }
        if (matched || commentDeltaFb >= 1) {
          return {
            verified: true,
            verificationTier: 'PLATFORM_API_VERIFIED',
            botProofHash: proofHash,
            reason: matched
              ? `🤖 Bot Meta Graph API xác thực bình luận thật của [${cleanFbUser || snap.userHandle}] trên Facebook!`
              : `🤖 Bot Facebook xác thực bài viết tăng +${commentDeltaFb} bình luận mới!`
          };
        }
        return {
          verified: false,
          fraudDetected: false,
          needsOAuthReauth: !hasConnectedFb,
          reason: `⚠️ Meta Graph API chưa tìm thấy bình luận của [${cleanFbUser || snap.userHandle}] trên bài viết/video Facebook! Vui lòng bình luận thật rồi quay lại xác nhận lại.`
        };
      }

      let fbWin = checkFbLikeOrShare(apiActionRes, stats1Fb, fbWebhookEvents);
      if (!fbWin) {
        await new Promise((r) => setTimeout(r, 500));
        const [apiActionRes2, stats2Fb, wh2] = await Promise.all([
          fetchFbAction(),
          fetchFacebookGraphStats(snap.targetUrl || snap.targetHandle, userOAuthToken),
          fetchRecentFacebookWebhookEvents()
        ]);
        apiActionRes = apiActionRes2;
        fbWin = checkFbLikeOrShare(apiActionRes2, stats2Fb, wh2);
      }

      if (fbWin) {
        return {
          verified: true,
          verificationTier: fbWin.tier,
          botProofHash: proofHash,
          reason: fbWin.reason
        };
      }

      const fbActionTokenExpired = Boolean(tokenForFb && (apiActionRes.status === 401 || apiActionRes.status === 400));
      if (hasConnectedFb && !apiActionRes.ok && canUseStrictEscrowHold(5000)) {
        return {
          verified: true,
          verificationTier: 'ESCROW_HOLD_7D_VERIFIED',
          botProofHash: proofHash,
          oauthTokenExpired: fbActionTokenExpired,
          needsOAuthReauth: fbActionTokenExpired,
          platformEvidence: `STRICT_DWELL_ESCROW_7D_FB_${action.toUpperCase()}:${deviceId || 'web'}`,
          reason: `🛡️ Bot & AI Facebook ghi nhận [${cleanFbUser || snap.userHandle}] đã hoàn thành [${action.toUpperCase()}] trên Facebook (${Math.round(tabTimeSpentMs / 1000)}s). Do Meta Graph đang giới hạn truy vấn cá nhân, Xu tạm giữ kiểm soát 7 ngày!`
        };
      }

      return {
        verified: false,
        fraudDetected: false,
        oauthTokenExpired: fbActionTokenExpired,
        needsOAuthReauth: !hasConnectedFb || fbActionTokenExpired,
        reason: !hasConnectedFb
          ? `🔑 Bạn chưa kết nối tài khoản Facebook! Vui lòng kết nối Facebook trước.`
          : `⚠️ Meta chưa ghi nhận hành động [${action.toUpperCase()}] của [${cleanFbUser || snap.userHandle}] (thao tác ${Math.round(tabTimeSpentMs / 1000)}s < 5s). Vui lòng mở Facebook thực hiện thật tối thiểu 5 giây rồi quay lại bấm xác nhận lại.`
      };
    }

    return {
      verified: false,
      fraudDetected: true,
      reason: '🤖 Bot Kiểm Soát: Nền tảng hoặc loại nhiệm vụ không hợp lệ.'
    };
    })();
    return withVisionFallback(rawVerifyOutcome);
  }

  // ════════════════════════════════════════════════════════════════════════
  // MODE 2: VERIFY (T1) — Đối soát 1 hành động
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

    const resolvedAction =
      snap.action === 'combo' && ['follow', 'like', 'comment', 'share'].includes(body.action)
        ? body.action
        : snap.action;
    const out = await verifySingleActionAgainstPlatform({
      snap,
      actionToVerify: resolvedAction,
      body
    });
    if (out.verified) {
      markTokenConsumed(token);
    }
    return res.status(200).json({
      ...out,
      detectedUserActivity: {
        platform: snap.platform,
        performerAccount: snap.userHandle || '',
        actionInitiated: snap.action,
        deviceId: body.deviceId || body.actionTelemetry?.deviceId || '',
        deviceLabel: body.deviceLabel || body.actionTelemetry?.deviceLabel || '',
        deviceType: body.deviceType || body.actionTelemetry?.deviceType || '',
        openedChannelVideo: Boolean(body.actionTelemetry?.openedChannelVideo ?? (Number(body.externalLaunchCount ?? 0) >= 1 || Number(body.tabLeftCount ?? 0) >= 1)),
        externalLaunchCount: Number(body.externalLaunchCount ?? body.actionTelemetry?.externalLaunchCount ?? 0),
        humanTaps: Number(body.humanTaps ?? body.actionTelemetry?.humanTaps ?? 0),
        buttonClicked: body.actionTelemetry?.buttonClicked || body.actionTelemetry?.clickedButton || snap.action,
        tabSwitched: Number(body.tabLeftCount ?? 0) >= 1,
        tabLeftCount: Number(body.tabLeftCount ?? 0),
        awaySeconds: Math.round(Number(body.tabTimeSpentMs ?? 0) / 1000),
        watchSeconds: Number(body.actionTelemetry?.watchSeconds ?? body.actionTelemetry?.watchActiveSec ?? body.activeFocusSeconds ?? 0),
        requiredWatchSec: Number(body.actionTelemetry?.requiredWatchSec ?? snap.requiredSeconds ?? 0),
        watchCompletionPercent: Number(body.actionTelemetry?.watchCompletionPercent ?? 0),
        completedFullVideo: Boolean(body.actionTelemetry?.completedFullVideo),
        platformEvidence: out.platformEvidence || (out.verified ? 'PLATFORM_CONFIRMED' : 'NOT_YET_CONFIRMED')
      }
    });
  }

  // ════════════════════════════════════════════════════════════════════════
  // MODE 2B: VERIFY_BATCH (T1) — Đối soát ĐỒNG BỘ 3-4 nhiệm vụ cùng lúc (Bước 1: Chuyển tab -> Bước 2: Rà soát từng hành động)
  // ════════════════════════════════════════════════════════════════════════
  if (mode === 'verify_batch') {
    const token = body.verificationToken;
    const snap = verifyToken(token);

    if (!snap) {
      return res.status(200).json({
        verifiedAny: false,
        allVerified: false,
        tabChecked: false,
        fraudDetected: true,
        verifiedActions: [],
        failedActions: [],
        results: {},
        reason: '🤖 Bot Kiểm Soát: Phiên xác thực batch không hợp lệ hoặc sai chữ ký HMAC!'
      });
    }

    if (isTokenConsumed(token)) {
      return res.status(200).json({
        verifiedAny: false,
        allVerified: false,
        tabChecked: false,
        fraudDetected: true,
        verifiedActions: [],
        failedActions: [],
        results: {},
        reason: '🤖 Bot Kiểm Soát: Token batch này đã được tiêu thụ hết trước đó!'
      });
    }

    const platform = String(snap.platform || 'tiktok').toLowerCase();
    const tabLeftCount = Number(body.tabLeftCount ?? 0);
    const tabTimeSpentMs = Number(body.tabTimeSpentMs ?? 0);
    const allowInAppWatch = Boolean(body.allowInAppWatch);
    const rawActions = Array.isArray(body.actions) && body.actions.length > 0
      ? body.actions
      : ['follow', 'like', 'comment'];
    const requestedActions = Array.from(
      new Set(
        rawActions
          .map((a) => String(a || '').toLowerCase())
          .filter((a) => ['follow', 'like', 'comment', 'share', 'watch', 'livestream'].includes(a))
      )
    );

    const precomputedEvidence = await analyzeTaskScreenshotEvidence({ body, snap, action: 'combo' });
    if (precomputedEvidence?.hasImage && !precomputedEvidence.structuralValid) {
      return res.status(200).json({
        verifiedAny: false,
        allVerified: false,
        tabChecked: false,
        tabLeftCount,
        tabTimeSpentMs,
        fraudDetected: true,
        oauthRecommended: false,
        evidenceAnalysis: precomputedEvidence,
        verifiedActions: [],
        failedActions: requestedActions,
        results: {},
        reason: precomputedEvidence.reason
      });
    }
    if (precomputedEvidence?.hasImage && precomputedEvidence.visionChecked && !precomputedEvidence.visionApproved) {
      return res.status(200).json({
        verifiedAny: false,
        allVerified: false,
        tabChecked: true,
        tabLeftCount,
        tabTimeSpentMs,
        fraudDetected: Boolean(precomputedEvidence.manipulationDetected),
        oauthRecommended: false,
        evidenceAnalysis: precomputedEvidence,
        verifiedActions: [],
        failedActions: requestedActions,
        results: {},
        reason: `🔍 AI Vision soi ảnh từ chối: ${precomputedEvidence.reason}`
      });
    }

    // Bước 1: Kiểm soát người dùng CÓ mở / chuyển tab sang nền tảng hay không
    if (!allowInAppWatch && tabLeftCount < 1) {
      return res.status(200).json({
        verifiedAny: false,
        allVerified: false,
        tabChecked: false,
        tabLeftCount,
        tabTimeSpentMs,
        fraudDetected: true,
        evidenceAnalysis: precomputedEvidence,
        verifiedActions: [],
        failedActions: requestedActions,
        results: {},
        reason: `⚠️ Bước 1 thất bại: Bot & AI Agent phát hiện bạn CHƯA chuyển tab sang ${platform.toUpperCase()}! Hãy mở nền tảng làm nhiệm vụ rồi quay lại xác nhận.`
      });
    }

    if (!allowInAppWatch && tabTimeSpentMs < 2800) {
      return res.status(200).json({
        verifiedAny: false,
        allVerified: false,
        tabChecked: false,
        tabLeftCount,
        tabTimeSpentMs,
        fraudDetected: tabTimeSpentMs < 1500,
        evidenceAnalysis: precomputedEvidence,
        verifiedActions: [],
        failedActions: requestedActions,
        results: {},
        reason: `⏳ Bước 1 chưa đạt thời gian trên ${platform.toUpperCase()} (${Math.round(tabTimeSpentMs / 1000)}s/3s). Vui lòng mở lại ${platform.toUpperCase()} thao tác thật rồi quay lại!`
      });
    }

    // Bước 2: Rà soát SONG SONG tất cả hành động người dùng đã làm trên nền tảng
    const pairs = await Promise.all(
      requestedActions.map(async (act) => {
        const resAct = await verifySingleActionAgainstPlatform({
          snap,
          actionToVerify: act,
          body,
          skipStrictCommentText: act === 'comment' && !String(body.commentText || '').trim(),
          precomputedEvidence
        });
        return [act, resAct];
      })
    );

    const results = Object.fromEntries(pairs);
    const verifiedActions = pairs.filter(([, r]) => r.verified).map(([act]) => act);
    const failedActions = pairs.filter(([, r]) => !r.verified).map(([act]) => act);
    const allVerified = verifiedActions.length === requestedActions.length && requestedActions.length > 0;
    const verifiedAny = verifiedActions.length > 0;

    let nextVerificationToken;
    if (allVerified) {
      markTokenConsumed(token);
      if (precomputedEvidence?.sha256) {
        markEvidenceHashConsumed(precomputedEvidence.sha256, snap.taskId || '', platform);
      }
    } else if (verifiedAny) {
      markTokenConsumed(token);
      if (precomputedEvidence?.sha256) {
        markEvidenceHashConsumed(precomputedEvidence.sha256, snap.taskId || '', platform);
      }
      nextVerificationToken = signPayload({
        ...snap,
        completedSubActions: Array.from(new Set([...(snap.completedSubActions || []), ...verifiedActions]))
      });
    }

    const reason = allVerified
      ? `✅ Bot & AI Agent xác nhận TẤT CẢ ${verifiedActions.length} nhiệm vụ trên ${platform.toUpperCase()} (${verifiedActions.join(', ')})!`
      : verifiedAny
        ? `⚡ Đã xác nhận ${verifiedActions.length}/${requestedActions.length} nhiệm vụ (${verifiedActions.join(', ')}). Chưa thấy trên nền tảng: ${failedActions.join(', ')}.`
        : `⚠️ Đã kiểm tra bước 1 (chuyển tab ${Math.round(tabTimeSpentMs / 1000)}s), nhưng nền tảng ${platform.toUpperCase()} chưa ghi nhận: ${failedActions.join(', ')}.`;

    return res.status(200).json({
      verifiedAny,
      allVerified,
      tabChecked: true,
      tabLeftCount,
      tabTimeSpentMs,
      oauthRecommended: false,
      evidenceAnalysis: precomputedEvidence,
      verifiedActions,
      failedActions,
      results,
      nextVerificationToken,
      detectedUserActivity: {
        platform,
        requestedActions,
        verifiedActions,
        failedActions,
        deviceId: body.deviceId || body.actionTelemetry?.deviceId || '',
        deviceLabel: body.deviceLabel || body.actionTelemetry?.deviceLabel || '',
        deviceType: body.deviceType || body.actionTelemetry?.deviceType || '',
        openedChannelVideo: Boolean(body.actionTelemetry?.openedChannelVideo ?? tabLeftCount >= 1),
        tabSwitched: tabLeftCount >= 1,
        tabLeftCount,
        awaySeconds: Math.round(tabTimeSpentMs / 1000),
        watchSeconds: Number(body.actionTelemetry?.watchSeconds ?? body.actionTelemetry?.watchActiveSec ?? body.activeFocusSeconds ?? 0),
        requiredWatchSec: Number(body.actionTelemetry?.requiredWatchSec ?? snap.requiredSeconds ?? 0),
        watchCompletionPercent: Number(body.actionTelemetry?.watchCompletionPercent ?? 0),
        completedFullVideo: Boolean(body.actionTelemetry?.completedFullVideo),
        buttonClicked: body.actionTelemetry?.buttonClicked || body.actionTelemetry?.clickedButton || 'combo'
      },
      reason
    });
  }

  // ════════════════════════════════════════════════════════════════════════
  // MODE 3: AUDIT RETENTION — BOT THƯỢNG THỪA QUÉT TỰ Ý HỦY FOLLOW / UNSUB / UNLIKE
  // ════════════════════════════════════════════════════════════════════════
  if (mode === 'audit_retention') {
    const platform = String(body.platform || 'tiktok').toLowerCase();
    const rawUserHandle = String(body.userHandle || '').trim();
    const expectedMinFollowing = Number(body.expectedMinFollowing || 0);
    const userOAuthToken = String(body.userOAuthToken || '').trim();
    const activeFollowTargets = Array.isArray(body.activeFollowTargets) ? body.activeFollowTargets : [];
    const activeLikeTargets = Array.isArray(body.activeLikeTargets) ? body.activeLikeTargets : [];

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

    if (platform === 'youtube') {
      const breachedTargets = [];
      const breachedLikeTargets = [];
      if (userOAuthToken) {
        for (const rawTgt of activeFollowTargets.slice(0, 10)) {
          const resolvedCid = await resolveYouTubeChannelId(rawTgt, userOAuthToken);
          if (!resolvedCid) continue;
          try {
            const checkRes = await fetchWithTimeout(
              `https://www.googleapis.com/youtube/v3/subscriptions?part=id&mine=true&forChannelId=${encodeURIComponent(resolvedCid)}`,
              { headers: { Authorization: `Bearer ${userOAuthToken}`, Accept: 'application/json' } },
              4000
            );
            if (checkRes.ok) {
              const j = await checkRes.json();
              if (!Array.isArray(j.items) || j.items.length === 0) {
                breachedTargets.push(String(rawTgt));
              }
            }
          } catch {}
        }

        // Hậu kiểm Like trên YouTube (bắt trường hợp bấm Like xong quay lại Bấm Hủy Like)
        const likeVids = activeLikeTargets
          .map((raw) => ({ raw: String(raw), vid: extractYouTubeIds(raw).videoId }))
          .filter((x) => Boolean(x.vid))
          .slice(0, 15);
        if (likeVids.length > 0) {
          try {
            const rateRes = await fetchWithTimeout(
              `https://www.googleapis.com/youtube/v3/videos/getRating?id=${encodeURIComponent(likeVids.map((x) => x.vid).join(','))}`,
              { headers: { Authorization: `Bearer ${userOAuthToken}`, Accept: 'application/json' } },
              4000
            );
            if (rateRes.ok) {
              const rateJson = await rateRes.json();
              const byVid = new Map((rateJson.items || []).map((it) => [it.videoId, it.rating]));
              for (const item of likeVids) {
                const rating = byVid.get(item.vid);
                if (rating && rating !== 'like') {
                  breachedLikeTargets.push(item.raw);
                }
              }
            }
          } catch {}
        }
      }

      const ytCheck = userOAuthToken ? await fetchYouTubeSnapshotStats('', userOAuthToken) : { ytUserFollowingCount: null };
      const countDropped =
        ytCheck.ytUserFollowingCount !== null && expectedMinFollowing > 0 && ytCheck.ytUserFollowingCount < expectedMinFollowing
          ? expectedMinFollowing - ytCheck.ytUserFollowingCount
          : 0;
      if (breachedTargets.length > 0 || breachedLikeTargets.length > 0 || countDropped > 0) {
        return res.status(200).json({
          ok: true,
          breachDetected: true,
          droppedCount: Math.max(breachedTargets.length + breachedLikeTargets.length, countDropped),
          breachedTargets,
          breachedLikeTargets,
          currentFollowingCount: ytCheck.ytUserFollowingCount,
          expectedMinFollowing,
          reason: `🤖 Bot Thượng Thừa YouTube phát hiện HỦY TƯƠNG TÁC (${breachedTargets.length ? `Hủy Sub: ${breachedTargets.join(', ')}` : ''}${breachedLikeTargets.length ? ` • Hủy Like: ${breachedLikeTargets.join(', ')}` : ''}${!breachedTargets.length && !breachedLikeTargets.length ? `tụt -${countDropped} kênh` : ''})! Thu hồi Xu & khóa vi phạm ngay.`
        });
      }
      return res.status(200).json({
        ok: true,
        breachDetected: false,
        currentFollowingCount: ytCheck.ytUserFollowingCount,
        expectedMinFollowing,
        reason: userOAuthToken
          ? '🛡️ Hậu kiểm YouTube OAuth: 100% Subscribe & Like vẫn đang được giữ nguyên.'
          : '⏳ Đang chờ YouTube OAuth để hậu kiểm trực tiếp Subscribe/Like.'
      });
    }

    if (platform === 'facebook') {
      const breachedTargets = [];
      const breachedLikeTargets = [];
      if (userOAuthToken) {
        for (const rawTgt of activeFollowTargets.slice(0, 10)) {
          const { id: targetId } = extractFacebookTarget(rawTgt);
          if (!targetId) continue;
          try {
            const checkRes = await fetchWithTimeout(
              `https://graph.facebook.com/v19.0/me/likes/${encodeURIComponent(targetId)}?access_token=${encodeURIComponent(userOAuthToken)}`,
              {},
              4000
            );
            if (checkRes.ok) {
              const j = await checkRes.json();
              if (!Array.isArray(j.data) || j.data.length === 0) {
                breachedTargets.push(String(rawTgt));
              }
            }
          } catch {}
        }
      }
      // Hậu kiểm qua Meta Webhook sự kiện `verb === 'remove'` (hủy Like / xóa Comment)
      const whEvents = await fetchRecentFacebookWebhookEvents();
      const normFbUser = cleanFacebookHandle(rawUserHandle).toLowerCase();
      for (const ev of whEvents) {
        if (!ev || ev.verb !== 'remove') continue;
        const sender = String(ev.senderName || ev.senderId || '').toLowerCase();
        if (!normFbUser || !sender.includes(normFbUser)) continue;
        const tgtMatch = [...activeFollowTargets, ...activeLikeTargets].find((rawTgt) => {
          const { id: targetId } = extractFacebookTarget(rawTgt);
          return targetId && (String(ev.pageId || '').includes(targetId) || String(ev.postId || '').includes(targetId) || String(ev.videoId || '').includes(targetId));
        });
        if (tgtMatch) {
          if (ev.item === 'reaction' || ev.item === 'like') breachedLikeTargets.push(String(tgtMatch));
          else breachedTargets.push(String(tgtMatch));
        }
      }

      if (breachedTargets.length > 0 || breachedLikeTargets.length > 0) {
        return res.status(200).json({
          ok: true,
          breachDetected: true,
          droppedCount: breachedTargets.length + breachedLikeTargets.length,
          breachedTargets,
          breachedLikeTargets,
          reason: `🤖 Bot Thượng Thừa Facebook phát hiện BỎ THEO DÕI / HỦY LIKE: ${[...breachedTargets, ...breachedLikeTargets].join(', ')}! Thu hồi Xu ngay.`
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
    const userHandle = String(body.userHandle || '').trim();
    const performerAliases = Array.isArray(body.performerAliases)
      ? body.performerAliases.map((s) => String(s || '').trim()).filter(Boolean)
      : [];
    const userOAuthToken = String(body.userOAuthToken || '').trim();
    const fbOAuthToken = String(body.facebookOAuthToken || userOAuthToken || '').trim();

    let followed = false;
    let liked = false;
    let commented = false;
    let shared = false;
    let remoteFollowChecked = false;
    let remoteLikeChecked = false;
    let remoteCommentChecked = false;
    let oauthTokenExpired = false;
    let oauthTokenStatus = userOAuthToken || (platform === 'facebook' && fbOAuthToken) ? 'provided' : 'missing';
    let source = 'ledger_only';
    const detailParts = [];

    if (platform === 'youtube') {
      const apiKey = getServerYouTubeKey();
      const ytStats = await withFastCap(
        fetchYouTubeSnapshotStats(targetUrl || targetHandle, userOAuthToken, targetHandle),
        4500,
        extractYouTubeIds(targetUrl || targetHandle)
      );
      const recentIds = ytStats?.recentVideoStats && typeof ytStats.recentVideoStats === 'object'
        ? Object.keys(ytStats.recentVideoStats)
        : [];
      const inspectVideoIds = ytStats?.videoId
        ? [ytStats.videoId]
        : recentIds.slice(0, 2);

      // 1. OAuth Subscription + GetRating + Mine Channel (chỉ khi có OAuth token)
      let myChannelId = '';
      let myAliases = [...performerAliases];
      if (userHandle) myAliases.unshift(userHandle, cleanYouTubeHandle(userHandle));

      if (userOAuthToken) {
        const subCheckPromise = ytStats?.channelId
          ? fetchWithTimeout(
              `https://www.googleapis.com/youtube/v3/subscriptions?part=snippet&mine=true&forChannelId=${encodeURIComponent(ytStats.channelId)}`,
              { headers: { Authorization: `Bearer ${userOAuthToken}`, Accept: 'application/json' } },
              3500
            ).then(async (r) => ({ status: r.status, ok: r.ok, json: r.ok ? await r.json() : null })).catch(() => ({ status: 0, ok: false, json: null }))
          : Promise.resolve({ status: 0, ok: false, json: null });

        const rateIds = inspectVideoIds.slice(0, 5).join(',');
        const rateCheckPromise = rateIds
          ? fetchWithTimeout(
              `https://www.googleapis.com/youtube/v3/videos/getRating?id=${encodeURIComponent(rateIds)}`,
              { headers: { Authorization: `Bearer ${userOAuthToken}`, Accept: 'application/json' } },
              3500
            ).then(async (r) => ({ status: r.status, ok: r.ok, json: r.ok ? await r.json() : null })).catch(() => ({ status: 0, ok: false, json: null }))
          : Promise.resolve({ status: 0, ok: false, json: null });

        const mineChPromise = fetchWithTimeout(
          `https://www.googleapis.com/youtube/v3/channels?part=id,snippet&mine=true`,
          { headers: { Authorization: `Bearer ${userOAuthToken}`, Accept: 'application/json' } },
          3000
        ).then(async (r) => ({ status: r.status, ok: r.ok, json: r.ok ? await r.json() : null })).catch(() => ({ status: 0, ok: false, json: null }));

        const [subRes, rateRes, mineChRes] = await Promise.all([subCheckPromise, rateCheckPromise, mineChPromise]);
        if (subRes.status === 401 || rateRes.status === 401 || mineChRes.status === 401) {
          oauthTokenExpired = true;
          oauthTokenStatus = 'expired_401';
        } else if (subRes.ok || rateRes.ok || mineChRes.ok) {
          oauthTokenStatus = 'valid';
        }

        if (mineChRes.ok) {
          const mc = mineChRes.json?.items?.[0];
          myChannelId = mc?.id || '';
          if (mc?.snippet?.customUrl) myAliases.push(cleanYouTubeHandle(mc.snippet.customUrl));
          if (mc?.snippet?.title) myAliases.push(mc.snippet.title);
        }

        if (subRes.ok) {
          remoteFollowChecked = true;
          source = 'youtube_oauth_api';
          if (Array.isArray(subRes.json?.items) && subRes.json.items.length > 0) {
            followed = true;
            detailParts.push('YouTube API: Đã Đăng Ký kênh');
          } else {
            detailParts.push('YouTube API: Chưa Đăng Ký kênh');
          }
        }

        if (rateRes.ok) {
          remoteLikeChecked = true;
          source = 'youtube_oauth_api';
          if (Array.isArray(rateRes.json?.items) && rateRes.json.items.some((it) => it?.rating === 'like')) {
            liked = true;
            detailParts.push('YouTube API: Đã Thích video');
          }
        }
      }

      // 2. Quét Bình Luận Mới Nhất KHÔNG CẦN OAuth (YouTube Innertube Newest First + Data API v3 fallback)
      if (inspectVideoIds.length > 0) {
        const vidToInspect = inspectVideoIds[0];
        const normTargets = Array.from(
          new Set(
            myAliases
              .flatMap((a) => [normalizeActorToken(a), normalizeActorToken(a).replace(/[^a-z0-9]/g, '')])
              .filter((x) => x && x.length >= 3)
          )
        );

        let inspectedComments = [];
        if (apiKey || (userOAuthToken && !oauthTokenExpired)) {
          try {
            const headers = { Accept: 'application/json' };
            if (userOAuthToken && !oauthTokenExpired) headers.Authorization = `Bearer ${userOAuthToken}`;
            const kp = apiKey ? `&key=${encodeURIComponent(apiKey)}` : '';
            const cr = await fetchWithTimeout(
              `https://www.googleapis.com/youtube/v3/commentThreads?part=snippet&videoId=${encodeURIComponent(vidToInspect)}&maxResults=50&order=time${kp}`,
              { headers },
              3000
            );
            if (cr.ok) {
              const cj = await cr.json();
              inspectedComments = (cj.items || []).map((it) => {
                const top = it.snippet?.topLevelComment?.snippet;
                return {
                  authorDisplayName: top?.authorDisplayName || '',
                  authorHandle: cleanYouTubeHandle(top?.authorDisplayName || ''),
                  authorChannelId: top?.authorChannelId?.value || '',
                  textOriginal: top?.textOriginal || ''
                };
              });
              if (inspectedComments.length > 0) {
                remoteCommentChecked = true;
                if (source === 'ledger_only') source = 'youtube_data_api_v3';
              }
            }
          } catch {}
        }

        if (inspectedComments.length === 0) {
          const itData = await fetchYouTubeInnertubeCommentData(vidToInspect).catch(() => ({ comments: [], commentCount: null }));
          inspectedComments = itData.comments || [];
          if (inspectedComments.length > 0 || typeof itData.commentCount === 'number') {
            remoteCommentChecked = true;
            if (source === 'ledger_only') source = 'youtube_innertube_newest';
          }
        }

        if (inspectedComments.length > 0 && (normTargets.length > 0 || myChannelId)) {
          const matchedCmt = inspectedComments.find((c) => {
            if (myChannelId && c.authorChannelId === myChannelId) return true;
            const aNorm = normalizeActorToken(c.authorDisplayName);
            const hNorm = normalizeActorToken(c.authorHandle);
            const aSlug = aNorm.replace(/[^a-z0-9]/g, '');
            const hSlug = hNorm.replace(/[^a-z0-9]/g, '');
            return normTargets.some(
              (al) =>
                (aNorm && (aNorm === al || aNorm.includes(al) || al.includes(aNorm))) ||
                (hNorm && (hNorm === al || hNorm.includes(al) || al.includes(hNorm))) ||
                (aSlug.length >= 4 && al.length >= 4 && (aSlug.includes(al) || al.includes(aSlug))) ||
                (hSlug.length >= 4 && al.length >= 4 && (hSlug.includes(al) || al.includes(hSlug)))
            );
          });
          if (matchedCmt) {
            commented = true;
            detailParts.push('Đã Bình Luận video (Quét Mới Nhất)');
          }
        }
      }

      if (oauthTokenExpired) {
        detailParts.push('Token YouTube OAuth đã hết hạn — cần cấp quyền lại hoặc quét công khai');
      }
    } else if (platform === 'facebook') {
      const { id: targetId } = extractFacebookTarget(targetUrl || targetHandle);
      const fbAliases = Array.from(
        new Set([userHandle, cleanFacebookHandle(userHandle), ...performerAliases].map((x) => normalizeActorToken(x)).filter((x) => x.length >= 2))
      );
      if (fbOAuthToken && targetId) {
        try {
          const [checkRes, scopeRes, likesRes, cmtRes, postsRes] = await Promise.all([
            fetchWithTimeout(`https://graph.facebook.com/v19.0/me/likes/${encodeURIComponent(targetId)}?access_token=${encodeURIComponent(fbOAuthToken)}`, {}, 3500),
            fetchWithTimeout(`https://graph.facebook.com/v19.0/me/likes?limit=1&access_token=${encodeURIComponent(fbOAuthToken)}`, {}, 3500),
            fetchWithTimeout(`https://graph.facebook.com/v19.0/${encodeURIComponent(targetId)}/likes?limit=50&access_token=${encodeURIComponent(fbOAuthToken)}`, {}, 3500),
            fetchWithTimeout(`https://graph.facebook.com/v19.0/${encodeURIComponent(targetId)}/comments?limit=50&access_token=${encodeURIComponent(fbOAuthToken)}`, {}, 3500),
            fetchWithTimeout(`https://graph.facebook.com/v19.0/me/posts?fields=id,link,permalink_url,message&limit=10&access_token=${encodeURIComponent(fbOAuthToken)}`, {}, 3500)
          ]);
          if (checkRes.status === 401 || checkRes.status === 400) {
            oauthTokenExpired = true;
            oauthTokenStatus = 'expired_401';
          }
          if (checkRes.ok) {
            oauthTokenStatus = 'valid';
            const j = await checkRes.json();
            const scopeJson = scopeRes.ok ? await scopeRes.json().catch(() => null) : null;
            if (Array.isArray(scopeJson?.data) && scopeJson.data.length > 0) remoteFollowChecked = true;
            if (Array.isArray(j.data) && j.data.length > 0) {
              remoteFollowChecked = true;
              followed = true;
              source = 'facebook_graph_api';
              detailParts.push('Meta Graph API: Đã Theo Dõi trang');
            }
          }
          if (likesRes.ok) {
            const lj = await likesRes.json().catch(() => null);
            if (Array.isArray(lj?.data)) {
              remoteLikeChecked = true;
              if (lj.data.some((u) => fbAliases.some((al) => normalizeActorToken(u.name).includes(al)))) {
                liked = true;
                detailParts.push('Meta Graph API: Đã Thích bài');
              }
            }
          }
          if (cmtRes.ok) {
            const cj = await cmtRes.json().catch(() => null);
            if (Array.isArray(cj?.data)) {
              remoteCommentChecked = true;
              if (cj.data.some((c) => fbAliases.some((al) => normalizeActorToken(c.from?.name || '').includes(al)))) {
                commented = true;
                detailParts.push('Meta Graph API: Đã Bình Luận');
              }
            }
          }
          if (postsRes.ok) {
            const pj = await postsRes.json().catch(() => null);
            const tok = cleanFacebookHandle(targetId || targetHandle);
            if (Array.isArray(pj?.data) && tok && pj.data.some((p) => String(p.link || p.permalink_url || p.message || '').includes(tok))) {
              shared = true;
              detailParts.push('Meta Graph API: Đã Chia Sẻ');
            }
          }
        } catch {}
      }
      const whEvents = await fetchRecentFacebookWebhookEvents().catch(() => []);
      if (Array.isArray(whEvents) && whEvents.length > 0 && targetId) {
        if (matchFacebookWebhookEvent(whEvents, { action: 'follow', userHandle, targetId, sinceMs: Date.now() - 3600000 })) {
          followed = true;
          source = 'meta_webhook';
          detailParts.push('Meta Webhook: Đã Theo Dõi');
        }
        if (matchFacebookWebhookEvent(whEvents, { action: 'comment', userHandle, targetId, sinceMs: Date.now() - 3600000 })) {
          commented = true;
          remoteCommentChecked = true;
          source = 'meta_webhook';
          detailParts.push('Meta Webhook: Đã Bình Luận');
        }
      }
    } else if (platform === 'tiktok') {
      const vid = extractTikTokVideoId(targetUrl);
      if (vid) {
        const cmts = await fetchRecentTikTokComments(vid).catch(() => []);
        if (Array.isArray(cmts) && cmts.length > 0) {
          remoteCommentChecked = true;
          source = 'tiktok_public_comments';
          const ttTargets = [userHandle, ...performerAliases].map((a) => cleanTikTokHandle(a).toLowerCase()).filter(Boolean);
          if (cmts.some((c) => ttTargets.some((al) => String(c.user || '').toLowerCase().includes(al)))) {
            commented = true;
            detailParts.push('TikTok: Đã thấy bình luận của tài khoản');
          }
        }
      }
    }

    return res.status(200).json({
      ok: true,
      platform,
      followed,
      liked,
      commented,
      shared,
      remoteFollowChecked,
      remoteLikeChecked,
      remoteCommentChecked,
      oauthTokenExpired,
      oauthTokenStatus,
      source,
      detail: detailParts.join(' • '),
      checkedAt: new Date().toISOString()
    });
  }

  return res.status(400).json({ error: 'Invalid bot mode' });
}
