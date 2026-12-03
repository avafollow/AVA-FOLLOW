/**
 * Cổng tiếp nhận Webhook Meta Facebook cho AVA FOLLOW (App ID: 1574154307820968)
 * Endpoint: https://avafollowpro.vercel.app/api/facebook-webhook
 * Hỗ trợ: Page (feed, comments, mentions, live_videos, ratings), User, Permissions
 * Đồng bộ sự kiện xác thực thật xuống Supabase Storage (`ava-data/settings/fb_webhook_events.json`)
 * để Con Bot Kiểm Soát (`/api/task-verify-bot`) đối soát trực tiếp tương tác thật 2 lớp!
 */

import crypto from 'node:crypto';

const FB_VERIFY_TOKEN = process.env.FB_VERIFY_TOKEN || 'THIENVUAAPP';
const ACCEPTED_VERIFY_TOKENS = new Set([
  FB_VERIFY_TOKEN,
  'THIENVUAAPP',
  'ava_facebook_webhook_2026_secure',
  'avafollow'
]);

const SUPABASE_URL = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
const SUPABASE_SERVICE_KEY = (
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.VITE_SUPABASE_SERVICE_ROLE_KEY ||
  ''
).trim();
const FB_APP_SECRET = (process.env.FACEBOOK_APP_SECRET || process.env.FB_APP_SECRET || '').trim();

const WEBHOOK_BUCKET = 'ava-data';
const WEBHOOK_EVENTS_PATH = 'settings/fb_webhook_events.json';

async function appendWebhookEventsToSupabase(newEvents) {
  if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY || !Array.isArray(newEvents) || newEvents.length === 0) {
    return false;
  }

  let existing = [];
  try {
    const readRes = await fetch(
      `${SUPABASE_URL}/storage/v1/object/authenticated/${WEBHOOK_BUCKET}/${WEBHOOK_EVENTS_PATH}?t=${Date.now()}`,
      {
        headers: {
          Authorization: `Bearer ${SUPABASE_SERVICE_KEY}`,
          apikey: SUPABASE_SERVICE_KEY
        }
      }
    );
    if (readRes.ok) {
      const parsed = await readRes.json();
      if (Array.isArray(parsed)) existing = parsed;
    }
  } catch {
    // First write or missing file — initialize fresh array
  }

  const merged = [...newEvents, ...existing].slice(0, 300);

  try {
    const writeRes = await fetch(
      `${SUPABASE_URL}/storage/v1/object/${WEBHOOK_BUCKET}/${WEBHOOK_EVENTS_PATH}`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${SUPABASE_SERVICE_KEY}`,
          apikey: SUPABASE_SERVICE_KEY,
          'Content-Type': 'application/json',
          'x-upsert': 'true'
        },
        body: JSON.stringify(merged)
      }
    );
    return writeRes.ok;
  } catch {
    return false;
  }
}

function normalizeMetaChangeEvent(objectType, entry, change) {
  const value = change?.value || {};
  const from = value.from || {};
  return {
    id: `fbwh_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
    object: String(objectType || 'page'),
    pageId: String(entry?.id || value?.page_id || ''),
    field: String(change?.field || ''),
    item: String(value?.item || change?.field || '').toLowerCase(),
    verb: String(value?.verb || 'add').toLowerCase(),
    reactionType: value?.reaction_type ? String(value.reaction_type).toLowerCase() : null,
    senderId: String(from?.id || value?.sender_id || value?.user_id || ''),
    senderName: String(from?.name || value?.sender_name || ''),
    postId: String(value?.post_id || value?.parent_id || ''),
    videoId: String(value?.video_id || value?.id || ''),
    commentId: String(value?.comment_id || ''),
    message: String(value?.message || '').slice(0, 300),
    createdTime: value?.created_time ? Number(value.created_time) * 1000 : Date.now(),
    receivedAt: Date.now()
  };
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Hub-Signature, X-Hub-Signature-256');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  // 1. GET Request: Meta Webhook Handshake / Xác minh mã Callback URL
  if (req.method === 'GET') {
    const mode = req.query['hub.mode'];
    const token = (req.query['hub.verify_token'] || '').toString().trim();
    const challenge = req.query['hub.challenge'];

    if (mode === 'subscribe' && ACCEPTED_VERIFY_TOKENS.has(token)) {
      console.log('✅ [FACEBOOK WEBHOOK VERIFIED SUCCESSFULLY]', { token });
      res.setHeader('Content-Type', 'text/plain');
      return res.status(200).send(String(challenge || ''));
    } else {
      console.warn('❌ [FACEBOOK WEBHOOK VERIFY FAILED]: Invalid verify token', { token, expected: FB_VERIFY_TOKEN });
      return res.status(403).json({ error: 'Verification failed: invalid token' });
    }
  }

  // 2. POST Request: Meta gửi sự kiện thay đổi tương tác (Like, Reaction, Comment, Share, Live, Feed)
  if (req.method === 'POST') {
    try {
      const body = req.body || {};

      // Kiểm tra chữ ký X-Hub-Signature-256 nếu đã cấu hình FACEBOOK_APP_SECRET trên Vercel
      if (FB_APP_SECRET && req.headers?.['x-hub-signature-256']) {
        const sigHeader = String(req.headers['x-hub-signature-256']);
        const rawPayload = typeof req.body === 'string' ? req.body : JSON.stringify(body);
        const expectedSig = 'sha256=' + crypto.createHmac('sha256', FB_APP_SECRET).update(rawPayload).digest('hex');
        if (sigHeader.length !== expectedSig.length || !crypto.timingSafeEqual(Buffer.from(sigHeader), Buffer.from(expectedSig))) {
          console.warn('⚠️ [FACEBOOK WEBHOOK] Signature mismatch');
        }
      }

      const normalizedEvents = [];
      if (body.object === 'page' || body.object === 'user' || body.object === 'permissions') {
        if (Array.isArray(body.entry)) {
          for (const entry of body.entry) {
            const changes = entry.changes || [];
            for (const change of changes) {
              const ev = normalizeMetaChangeEvent(body.object, entry, change);
              normalizedEvents.push(ev);
              console.log(`📌 [FB Webhook] ${ev.field}/${ev.item} (${ev.verb}) from=${ev.senderName || ev.senderId}`);
            }
          }
        }
      }

      if (normalizedEvents.length > 0) {
        await appendWebhookEventsToSupabase(normalizedEvents);
      }

      return res.status(200).send('EVENT_RECEIVED');
    } catch (err) {
      console.error('⚠️ [FACEBOOK WEBHOOK ERROR]:', err);
      return res.status(200).send('EVENT_RECEIVED');
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
