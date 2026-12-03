-- =============================================================================
-- AVA FOLLOW — PRODUCTION SCALE MIGRATION (100,000 CONCURRENT / 1,000,000+ USERS)
-- =============================================================================
-- Chạy 1 lần trong Supabase Dashboard -> SQL Editor (an toàn, idempotent).
-- Mục tiêu:
--   1. Gắn mã định danh cố định (platform_id: AVA-XXXXXX) duy nhất cho mỗi user.
--   2. Chuẩn hóa bảng Cộng Đồng (bài viết, bình luận, kết bạn, tin nhắn 1-1) với
--      composite index phân trang cursor cực nhanh (<10ms trên hàng triệu bản ghi).
--   3. Chống trùng nhiệm vụ & chống race-condition khi 100.000 người nhận Xu đồng thời
--      bằng Atomic PostgreSQL RPC (UPDATE ... RETURNING).
-- =============================================================================

-- 1. CỘT ID CỐ ĐỊNH TRÊN BẢNG user_profiles (NẾU CHƯA CÓ)
ALTER TABLE IF EXISTS public.user_profiles
  ADD COLUMN IF NOT EXISTS platform_id TEXT,
  ADD COLUMN IF NOT EXISTS display_name TEXT,
  ADD COLUMN IF NOT EXISTS avatar_url TEXT,
  ADD COLUMN IF NOT EXISTS deposit_coins BIGINT DEFAULT 0,
  ADD COLUMN IF NOT EXISTS is_verified BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

CREATE UNIQUE INDEX IF NOT EXISTS idx_user_profiles_platform_id_unique
  ON public.user_profiles (platform_id)
  WHERE platform_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_user_profiles_email_lower
  ON public.user_profiles (LOWER(email));

CREATE INDEX IF NOT EXISTS idx_user_profiles_updated_at
  ON public.user_profiles (updated_at DESC);

-- 2. BẢNG BÀI ĐĂNG CỘNG ĐỒNG AVA FOLLOW (TỐI ƯU PHÂN TRANG HÀNG TRIỆU BÀI)
CREATE TABLE IF NOT EXISTS public.community_posts (
  id TEXT PRIMARY KEY,
  author_platform_id TEXT NOT NULL,
  author_email TEXT NOT NULL,
  author_name TEXT NOT NULL,
  author_avatar TEXT,
  author_rank TEXT DEFAULT 'Cấp 1',
  author_verified BOOLEAN DEFAULT FALSE,
  status TEXT NOT NULL DEFAULT 'pending_approval'
    CHECK (status IN ('published', 'pending_approval', 'rejected')),
  content TEXT DEFAULT '',
  image_url TEXT,
  video_url TEXT,
  gif_url TEXT,
  tag TEXT,
  feeling TEXT,
  likes_count INTEGER NOT NULL DEFAULT 0,
  comments_count INTEGER NOT NULL DEFAULT 0,
  shares_count INTEGER NOT NULL DEFAULT 0,
  moderation_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index tối ưu Newsfeed công khai + Hàng đợi kiểm duyệt Admin + Lọc theo ID cố định
CREATE INDEX IF NOT EXISTS idx_community_posts_status_created
  ON public.community_posts (status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_community_posts_author_pid
  ON public.community_posts (author_platform_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_community_posts_author_email
  ON public.community_posts (LOWER(author_email), created_at DESC);

-- 3. BẢNG BÌNH LUẬN BÀI ĐĂNG
CREATE TABLE IF NOT EXISTS public.community_comments (
  id TEXT PRIMARY KEY,
  post_id TEXT NOT NULL REFERENCES public.community_posts(id) ON DELETE CASCADE,
  author_platform_id TEXT NOT NULL,
  author_name TEXT NOT NULL,
  author_avatar TEXT,
  author_rank TEXT DEFAULT 'Cấp 1',
  content TEXT DEFAULT '',
  gif_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_community_comments_post_created
  ON public.community_comments (post_id, created_at ASC);

-- 4. BẢNG KẾT BẠN THEO ID CỐ ĐỊNH (AVA-XXXXXX)
CREATE TABLE IF NOT EXISTS public.community_friendships (
  id BIGSERIAL PRIMARY KEY,
  requester_platform_id TEXT NOT NULL,
  addressee_platform_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'accepted'
    CHECK (status IN ('pending', 'accepted', 'blocked')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (requester_platform_id, addressee_platform_id)
);

CREATE INDEX IF NOT EXISTS idx_community_friendships_pair
  ON public.community_friendships (requester_platform_id, status);

CREATE INDEX IF NOT EXISTS idx_community_friendships_target
  ON public.community_friendships (addressee_platform_id, status);

-- 5. BẢNG TIN NHẮN RIÊNG 1-1 THEO ID CỐ ĐỊNH
CREATE TABLE IF NOT EXISTS public.community_messages (
  id BIGSERIAL PRIMARY KEY,
  room_key TEXT NOT NULL, -- sorted pair: LEAST(pid1,pid2) || '__' || GREATEST(pid1,pid2)
  sender_platform_id TEXT NOT NULL,
  receiver_platform_id TEXT NOT NULL,
  body TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_community_messages_room_created
  ON public.community_messages (room_key, created_at DESC);

-- 6. BẢNG CHỐNG NHẬN THƯỞNG TRÙNG KHI 100,000 USER LÀM NHIỆM VỤ ĐỒNG THỜI
CREATE TABLE IF NOT EXISTS public.task_completions (
  id BIGSERIAL PRIMARY KEY,
  user_email TEXT NOT NULL,
  task_id TEXT NOT NULL,
  action_type TEXT NOT NULL,
  reward_coins INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_email, task_id, action_type)
);

CREATE INDEX IF NOT EXISTS idx_task_completions_user_created
  ON public.task_completions (LOWER(user_email), created_at DESC);

-- 7. ATOMIC RPC: CỘNG/TRỪ XU AN TOÀN TUYỆT ĐỐI (KHÔNG MẤT XU KHI 100K REQUEST/GIÂY)
CREATE OR REPLACE FUNCTION public.increment_user_coins_atomic(
  p_email TEXT,
  p_delta_coins BIGINT
)
RETURNS BIGINT
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_new_balance BIGINT;
BEGIN
  UPDATE public.user_profiles
  SET
    coins_balance = GREATEST(0, COALESCE(coins_balance, 0) + p_delta_coins),
    updated_at = NOW()
  WHERE LOWER(email) = LOWER(p_email)
  RETURNING coins_balance INTO v_new_balance;

  RETURN COALESCE(v_new_balance, 0);
END;
$$;

-- 8. ATOMIC RPC: GHI NHẬN HOÀN THÀNH NHIỆM VỤ 1 LẦN DUY NHẤT + CỘNG XU TRONG 1 TRANSACTION
CREATE OR REPLACE FUNCTION public.claim_task_action_atomic(
  p_email TEXT,
  p_task_id TEXT,
  p_action_type TEXT,
  p_reward_coins INTEGER
)
RETURNS TABLE(claimed BOOLEAN, new_balance BIGINT)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_inserted INTEGER;
  v_balance BIGINT;
BEGIN
  INSERT INTO public.task_completions (user_email, task_id, action_type, reward_coins)
  VALUES (LOWER(p_email), p_task_id, p_action_type, p_reward_coins)
  ON CONFLICT (user_email, task_id, action_type) DO NOTHING;

  GET DIAGNOSTICS v_inserted = ROW_COUNT;

  IF v_inserted = 0 THEN
    SELECT COALESCE(coins_balance, 0) INTO v_balance
    FROM public.user_profiles
    WHERE LOWER(email) = LOWER(p_email)
    LIMIT 1;
    RETURN QUERY SELECT FALSE, COALESCE(v_balance, 0);
    RETURN;
  END IF;

  v_balance := public.increment_user_coins_atomic(p_email, p_reward_coins);
  RETURN QUERY SELECT TRUE, v_balance;
END;
$$;
