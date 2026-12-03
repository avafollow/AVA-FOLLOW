import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  Heart,
  MessageSquare,
  Send,
  CheckCircle2,
  ShieldCheck,
  ShieldAlert,
  Clock,
  X,
  UserPlus,
  Users,
  UserCheck,
  MessageCircle,
  Globe,
  Search,
  Smile,
  Image as ImageIcon,
  Video as VideoIcon,
  Trash2,
  Check,
  Sparkles,
  BadgeCheck,
  Lock,
  Edit3,
  Award
} from 'lucide-react';
import { useTikTokApp } from '../../context/TikTokAppContext';
import { CommunityPostItem, CommunityReactionType } from '../../types';
import { FeatureGuideTooltip } from '../common/FeatureGuideTooltip';
import { generateImmutablePlatformId, formatFullDateTimeVN } from '../../utils/scaleEngine';

const REACTION_META: Record<CommunityReactionType, { emoji: string; label: string; color: string }> = {
  like: { emoji: '👍', label: 'Thích', color: 'text-[#2E89FF]' },
  love: { emoji: '❤️', label: 'Thả tim', color: 'text-rose-400' },
  fire: { emoji: '🔥', label: 'Đỉnh quá', color: 'text-amber-400' },
  wow: { emoji: '😮', label: 'Wow', color: 'text-yellow-300' },
  haha: { emoji: '😂', label: 'Haha', color: 'text-amber-300' }
};

const QUICK_EMOJIS = [
  '❤️', '🔥', '👍', '😂', '😍', '👏', '🎉', '🚀', '💯', '🙌',
  '🤝', '✨', '🎬', '📺', '💪', '🥰', '🥳', '🤩', '💡', '⚡'
];

const CURATED_GIFS: { id: string; label: string; url: string }[] = [
  { id: 'gif_clap', label: 'Vỗ tay', url: 'https://media.giphy.com/media/l3q2XhfQ8oCkm1Ts4/giphy.gif' },
  { id: 'gif_fire', label: 'Quá đỉnh', url: 'https://media.giphy.com/media/Lopx9eUi34rbq/giphy.gif' },
  { id: 'gif_heart', label: 'Thả tim', url: 'https://media.giphy.com/media/26BRv0ThflsHCqDrG/giphy.gif' },
  { id: 'gif_hi', label: 'Xin chào', url: 'https://media.giphy.com/media/ASd0Ukj0y3qMM/giphy.gif' },
  { id: 'gif_party', label: 'Chúc mừng', url: 'https://media.giphy.com/media/g9582DNuQppxC/giphy.gif' },
  { id: 'gif_ok', label: 'Tuyệt vời', url: 'https://media.giphy.com/media/111ebonMs90YLu/giphy.gif' },
  { id: 'gif_rocket', label: 'Lên Top', url: 'https://media.giphy.com/media/mi6DsSSNKDbUY/giphy.gif' },
  { id: 'gif_laugh', label: 'Cười vui', url: 'https://media.giphy.com/media/10JhviFuU2gWD6/giphy.gif' }
];

// BỘ LỌC KHÓA 100% ĐƯỜNG LINK NGOÀI (Link MXH, Zalo, FB, Nhóm, Page, Link rút gọn, tên miền ẩn...)
const STRICT_LINK_REGEX =
  /(?:https?:\/\/|ftp:\/\/|www\.|tiktok\s*\.\s*com|vm\s*\.\s*tiktok|vt\s*\.\s*tiktok|tiktokv|facebook\s*\.\s*com|fb\s*\.\s*com|fb\s*\.\s*me|fb\s*\.\s*watch|m\s*\.\s*fb|youtube\s*\.\s*com|youtu\s*\.\s*be|zalo\s*\.\s*me|chat\s*\.\s*zalo|zaloapp\s*\.\s*com|zalo\/g\/|t\s*\.\s*me|telegram\s*\.\s*me|instagram\s*\.\s*com|instagr\s*\.\s*am|threads\s*\.\s*net|twitter\s*\.\s*com|x\s*\.\s*com|shopee\s*\.\s*vn|lazada\s*\.\s*vn|tiki\s*\.\s*vn|linktr\s*\.\s*ee|beacons\s*\.\s*ai|bio\s*\.\s*link|bit\s*\.\s*ly|bitly\s*\.\s*com|tinyurl\s*\.\s*com|goo\s*\.\s*gl|cutt\s*\.\s*ly|shorturl\s*\.\s*at|rb\s*\.\s*gy|is\s*\.\s*gd|s\s*\.\s*id|bom\s*\.\s*so|bom\s*\.\s*to|by\s*\.\s*com\s*\.\s*vn|rebrand\s*\.\s*ly|t\s*\.\s*co|ow\s*\.\s*ly|lnkd\s*\.\s*in|tiny\s*\.\s*cc|v\s*\.\s*gd|shrtco\s*\.\s*de|short\s*\.\s*link|s\s*\.\s*net\s*\.\s*vn|rutgon\s*\.\s*me|fb\/groups|facebook\/groups|\[dot\]|\(dot\)|chấm\s*(?:com|vn|me|net|ly|gl|to|so))/i;

const GENERIC_DOMAIN_REGEX =
  /\b[a-z0-9][a-z0-9-]{1,}\s*\.\s*(?:com|vn|net|org|io|me|co|tv|gg|xyz|shop|link|site|online|app|live|info|ly|be|to|so|cc|gl|gd|id|page|bio|pro|vip|store|club|top|click|work|dev|ai|edu|gov|at|us|uk)(?:\/[^\s]*)?\b/i;

const containsExternalLink = (text: string): boolean => {
  if (!text) return false;
  return STRICT_LINK_REGEX.test(text) || GENERIC_DOMAIN_REGEX.test(text);
};

const BLOCKED_LINK_TOAST =
  '🚫 Nghiêm cấm dán mọi đường link (Zalo, Facebook, TikTok, YouTube, link nhóm/page, link rút gọn)! Chỉ được chia sẻ chữ, ảnh, video, icon & GIF.';

const formatRankPill = (rank?: string): string => {
  if (!rank) return 'Cấp 1';
  const match = rank.match(/Cấp\s*\d+/i);
  if (match) return match[0];
  return rank.split('-')[0].trim() || 'Cấp 1';
};

interface PostCardProps {
  post: CommunityPostItem;
  isAdmin: boolean;
  isSelf: boolean;
  isFriend: boolean;
  isExpanded: boolean;
  commentText: string;
  showReactionPicker: boolean;
  showCmtEmoji: boolean;
  showCmtGif: boolean;
  userAvatar: string;
  onToggleExpand: () => void;
  onReact: (r: CommunityReactionType) => void;
  onHoverReaction: (open: boolean) => void;
  onToggleFriend: () => void;
  onOpenChat: () => void;
  onSelectProfile: () => void;
  onCommentChange: (val: string) => void;
  onSubmitComment: (gifUrl?: string) => void;
  onToggleCmtEmoji: () => void;
  onToggleCmtGif: () => void;
  onApprove: () => void;
  onReject: () => void;
  onVerifyAndApprove: () => void;
  onDelete: () => void;
}

const CommunityPostCard: React.FC<PostCardProps> = React.memo(({
  post,
  isAdmin,
  isSelf,
  isFriend,
  isExpanded,
  commentText,
  showReactionPicker,
  showCmtEmoji,
  showCmtGif,
  userAvatar,
  onToggleExpand,
  onReact,
  onHoverReaction,
  onToggleFriend,
  onOpenChat,
  onSelectProfile,
  onCommentChange,
  onSubmitComment,
  onToggleCmtEmoji,
  onToggleCmtGif,
  onApprove,
  onReject,
  onVerifyAndApprove,
  onDelete
}) => {
  const isPending = post.status === 'pending_approval';
  const isRejected = post.status === 'rejected';
  const activeReaction = post.userReaction ? REACTION_META[post.userReaction] : null;
  const cmtHasLink = containsExternalLink(commentText);
  const authorPlatformId =
    post.author.platformId || generateImmutablePlatformId(post.author.email || post.author.handle || post.author.name);
  const displayDateTime = post.createdAt ? formatFullDateTimeVN(post.createdAt) : post.time;
  const rankBadge = formatRankPill(post.author.rankLevel || post.author.role);

  return (
    <article
      style={{ contentVisibility: 'auto', containIntrinsicSize: '260px' }}
      className={`rounded-3xl bg-[#131826] border shadow-xl overflow-hidden ${
        isPending
          ? 'border-amber-500/50'
          : isRejected
            ? 'border-rose-500/50'
            : 'border-white/10'
      }`}
    >
      {/* Header: Avatar AVA + Tên AVA + Cấp bậc + ID cố định + Ngày giờ đầy đủ */}
      <div className="p-4 pb-3 flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onSelectProfile}
            className="relative shrink-0 cursor-pointer group"
            title={`Xem hồ sơ ${post.author.name} (${authorPlatformId})`}
          >
            <img
              src={post.author.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(post.author.name || 'AVA')}&background=1877F2&color=fff&bold=true`}
              alt={post.author.name}
              loading="lazy"
              onError={(e) => {
                const img = e.currentTarget;
                if (img.dataset.fallbackApplied) return;
                img.dataset.fallbackApplied = '1';
                img.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(post.author.name || 'AVA')}&background=1877F2&color=fff&bold=true`;
              }}
              className="w-11 h-11 rounded-full object-cover bg-indigo-900/60 ring-2 ring-[#2E89FF]/40 group-hover:ring-[#2E89FF] transition-all"
            />
          </button>
          <div className="min-w-0 space-y-0.5">
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={onSelectProfile}
                className="font-bold text-white hover:text-[#60A5FA] text-sm cursor-pointer text-left truncate"
              >
                {post.author.name}
              </button>
              {post.author.verified && (
                <CheckCircle2 className="w-3.5 h-3.5 text-[#2E89FF] shrink-0" />
              )}
              <span className="px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/35 text-amber-300 text-[10px] font-mono font-bold">
                {rankBadge}
              </span>
              {isPending && (
                <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-[10px] font-mono font-bold">
                  ⏳ Chờ duyệt
                </span>
              )}
              {isRejected && (
                <span className="px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 text-[10px] font-mono font-bold">
                  ❌ Từ chối
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 flex-wrap text-[11px] text-slate-400 font-mono">
              <button
                type="button"
                onClick={onSelectProfile}
                className="text-indigo-300 hover:text-indigo-200 font-bold cursor-pointer"
              >
                ID: {authorPlatformId}
              </button>
              <span>•</span>
              <span>{displayDateTime}</span>
              <Globe className="w-3 h-3 text-slate-500" />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {!isSelf && (
            <>
              <button
                type="button"
                onClick={onToggleFriend}
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold flex items-center gap-1 cursor-pointer ${
                  isFriend
                    ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                    : 'bg-[#1877F2] hover:bg-[#166FE5] text-white'
                }`}
              >
                {isFriend ? <UserCheck className="w-3 h-3" /> : <UserPlus className="w-3 h-3" />}
                <span>{isFriend ? 'Bạn bè' : 'Kết bạn'}</span>
              </button>
              <button
                type="button"
                onClick={onOpenChat}
                className="p-1.5 rounded-full bg-white/10 hover:bg-[#1877F2]/30 text-slate-200 cursor-pointer"
                title="Nhắn tin riêng"
              >
                <MessageCircle className="w-4 h-4" />
              </button>
            </>
          )}
          {(isAdmin || isSelf) && (
            <button
              type="button"
              onClick={onDelete}
              className="p-1.5 rounded-full hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 cursor-pointer"
              title="Xóa bài"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Admin-only Private Audit Strip (Người dùng thường KHÔNG nhìn thấy thông tin này) */}
      {isAdmin && (
        <div className="mx-4 mb-2.5 px-3 py-1.5 rounded-xl bg-indigo-950/40 border border-indigo-500/30 flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono text-indigo-200">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-1.5 py-0.5 rounded bg-rose-600/80 text-white font-black">ADMIN VIEW</span>
            <span>ID: {authorPlatformId}</span>
            {post.author.email && <span>• Email: {post.author.email}</span>}
            <span>• KYC: {post.author.verified ? 'Đã KYC ✓' : 'Chưa KYC'}</span>
          </div>
          {isPending && (
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={onApprove}
                className="px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black cursor-pointer flex items-center gap-1"
              >
                <Check className="w-3 h-3" /> Duyệt
              </button>
              <button
                type="button"
                onClick={onReject}
                className="px-2.5 py-1 rounded-lg bg-rose-500/25 hover:bg-rose-500/40 text-rose-200 font-bold cursor-pointer"
              >
                Từ chối
              </button>
              {post.author.email && (
                <button
                  type="button"
                  onClick={onVerifyAndApprove}
                  className="px-2.5 py-1 rounded-lg bg-cyan-500/25 hover:bg-cyan-500/40 text-cyan-200 font-bold cursor-pointer"
                >
                  ✓ KYC &amp; Duyệt
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {isRejected && post.moderationNote && (
        <div className="mx-4 mb-3 px-3 py-2 rounded-xl bg-rose-950/40 border border-rose-500/40 text-rose-200 text-xs">
          Lý do từ chối: {post.moderationNote}
        </div>
      )}

      {/* Body */}
      {post.content && (
        <p className="px-4 pb-3 text-sm text-slate-100 leading-relaxed whitespace-pre-line">
          {post.content}
        </p>
      )}

      {/* Media */}
      {post.image && (
        <div className="bg-black/75 border-y border-white/10 flex items-center justify-center">
          <img
            src={post.image}
            alt="Ảnh bài viết"
            className="max-h-[540px] max-w-full object-contain"
            loading="lazy"
          />
        </div>
      )}
      {post.video && (
        <div className="bg-black border-y border-white/10 flex items-center justify-center">
          <video
            src={post.video}
            controls
            playsInline
            preload="metadata"
            className="max-h-[540px] max-w-full"
          />
        </div>
      )}
      {post.gifUrl && (
        <div className="bg-black/60 border-y border-white/10 flex items-center justify-center p-3">
          <img
            src={post.gifUrl}
            alt="GIF"
            className="max-h-[280px] max-w-full rounded-xl object-contain"
            loading="lazy"
          />
        </div>
      )}

      {/* Counters */}
      <div className="px-4 py-2 flex items-center justify-between text-xs text-slate-400">
        <span className="flex items-center gap-1">
          <span>{activeReaction?.emoji || '❤️'}</span>
          <span>{post.likes}</span>
        </span>
        <button
          type="button"
          onClick={onToggleExpand}
          className="hover:underline cursor-pointer"
        >
          {post.commentsCount} bình luận
        </button>
      </div>

      {/* Action Bar */}
      <div className="mx-4 py-1 border-t border-white/10 grid grid-cols-2 gap-1 relative">
        {showReactionPicker && (
          <div className="absolute -top-12 left-2 z-20 px-2.5 py-1.5 rounded-full bg-[#1F2638] border border-white/15 shadow-2xl flex items-center gap-2">
            {(Object.keys(REACTION_META) as CommunityReactionType[]).map((rKey) => (
              <button
                key={rKey}
                type="button"
                onClick={() => onReact(rKey)}
                className="text-xl hover:scale-125 transition-transform cursor-pointer"
                title={REACTION_META[rKey].label}
              >
                {REACTION_META[rKey].emoji}
              </button>
            ))}
          </div>
        )}

        <button
          type="button"
          onClick={() => onReact(post.userReaction || 'love')}
          onMouseEnter={() => onHoverReaction(true)}
          onMouseLeave={() => onHoverReaction(false)}
          className={`py-2 rounded-xl hover:bg-white/[0.06] text-xs font-bold flex items-center justify-center gap-2 cursor-pointer ${
            activeReaction ? activeReaction.color : 'text-slate-300'
          }`}
        >
          {activeReaction ? (
            <span className="text-sm leading-none">{activeReaction.emoji}</span>
          ) : (
            <Heart className="w-4 h-4" />
          )}
          <span>{activeReaction ? activeReaction.label : 'Thả tim'}</span>
        </button>

        <button
          type="button"
          onClick={onToggleExpand}
          className="py-2 rounded-xl hover:bg-white/[0.06] text-slate-300 hover:text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
        >
          <MessageSquare className="w-4 h-4" />
          <span>Bình luận</span>
        </button>
      </div>

      {/* Comments Thread */}
      {isExpanded && (
        <div className="px-4 pb-4 pt-3 border-t border-white/10 bg-black/20 space-y-3">
          {post.commentsList.length > 0 && (
            <div className="space-y-2.5">
              {post.commentsList.map((c) => {
                const cmtPid = c.authorPlatformId || generateImmutablePlatformId(c.authorEmail || c.authorHandle || c.authorName);
                return (
                  <div key={c.id} className="flex items-start gap-2.5">
                    <img
                      src={c.authorAvatar}
                      alt=""
                      loading="lazy"
                      className="w-7 h-7 rounded-full object-cover shrink-0 mt-0.5"
                    />
                    <div className="max-w-[88%] space-y-1">
                      <div className="px-3 py-2 rounded-2xl bg-[#1E2538] text-xs space-y-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-bold text-white text-[11px]">{c.authorName}</span>
                          <span className="text-[9px] font-mono text-indigo-300">{cmtPid}</span>
                          {c.authorRank && (
                            <span className="text-[9px] font-mono text-amber-300">• {formatRankPill(c.authorRank)}</span>
                          )}
                        </div>
                        {c.content && <p className="text-slate-200 leading-snug">{c.content}</p>}
                        {c.gifUrl && (
                          <img
                            src={c.gifUrl}
                            alt="GIF"
                            className="max-h-32 rounded-xl object-contain"
                            loading="lazy"
                          />
                        )}
                      </div>
                      <div className="text-[10px] text-slate-500 font-mono pl-2">
                        {c.createdAt ? formatFullDateTimeVN(c.createdAt) : c.time}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {showCmtEmoji && (
            <div className="p-2 rounded-xl bg-[#0D111E] border border-white/10 flex flex-wrap gap-1">
              {QUICK_EMOJIS.slice(0, 14).map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => onCommentChange(commentText + em)}
                  className="w-7 h-7 rounded-lg hover:bg-white/10 text-base cursor-pointer"
                >
                  {em}
                </button>
              ))}
            </div>
          )}

          {showCmtGif && (
            <div className="p-2 rounded-xl bg-[#0D111E] border border-white/10 grid grid-cols-4 gap-1.5">
              {CURATED_GIFS.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => onSubmitComment(g.url)}
                  className="h-14 rounded-lg overflow-hidden border border-white/10 hover:border-[#2E89FF] cursor-pointer"
                >
                  <img src={g.url} alt={g.label} className="w-full h-full object-cover" loading="lazy" />
                </button>
              ))}
            </div>
          )}

          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <img src={userAvatar} alt="" className="w-7 h-7 rounded-full object-cover shrink-0" />
              <div
                className={`flex-1 flex items-center gap-1 bg-[#1C2233] border rounded-full px-3 py-1 ${
                  cmtHasLink ? 'border-rose-500' : 'border-white/10 focus-within:border-[#2E89FF]'
                }`}
              >
                <input
                  type="text"
                  value={commentText}
                  onChange={(e) => onCommentChange(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') onSubmitComment();
                  }}
                  placeholder="Viết bình luận (không dán link)..."
                  className="flex-1 bg-transparent text-white placeholder-slate-400 text-xs focus:outline-none py-1"
                />
                <button
                  type="button"
                  onClick={onToggleCmtEmoji}
                  className="p-1 text-amber-400 hover:bg-white/10 rounded-full cursor-pointer"
                  title="Chèn Icon"
                >
                  <Smile className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={onToggleCmtGif}
                  className="px-1.5 py-0.5 text-[10px] font-black text-purple-300 hover:bg-white/10 rounded-md cursor-pointer"
                  title="Gửi GIF"
                >
                  GIF
                </button>
                <button
                  type="button"
                  onClick={() => onSubmitComment()}
                  disabled={cmtHasLink || !commentText.trim()}
                  className="p-1.5 rounded-full text-[#2E89FF] hover:bg-[#1877F2]/20 disabled:opacity-40 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            {cmtHasLink && (
              <p className="pl-9 text-[10px] text-rose-400">
                🚫 Không được dán đường link (Zalo, FB, TikTok, link rút gọn...) trong bình luận.
              </p>
            )}
          </div>
        </div>
      )}
    </article>
  );
});

export const CommunityScreen: React.FC<{ darkMode: boolean }> = () => {
  const {
    user,
    openKycModal,
    showToast,
    friends,
    chatConversations,
    activeChatUser,
    openChatWithUser,
    closeChat,
    toggleFriendship,
    sendChatMessage,
    communityPosts,
    createCommunityPost,
    reactCommunityPost,
    addCommunityComment,
    approveCommunityPost,
    rejectCommunityPost,
    deleteCommunityPost,
    adminVerifyUserAccount,
    updateAvaProfileIdentity
  } = useTikTokApp();

  const [feedFilter, setFeedFilter] = useState<'all' | 'friends' | 'pending'>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [visibleLimit, setVisibleLimit] = useState<number>(20);
  const [newContent, setNewContent] = useState<string>('');
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [uploadedVideo, setUploadedVideo] = useState<string | null>(null);
  const [selectedGif, setSelectedGif] = useState<string | null>(null);
  const [showEmojiPicker, setShowEmojiPicker] = useState<boolean>(false);
  const [showGifPicker, setShowGifPicker] = useState<boolean>(false);
  const [expandedComments, setExpandedComments] = useState<Record<string, boolean>>({});
  const [reactionPickerPostId, setReactionPickerPostId] = useState<string | null>(null);
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});
  const [commentEmojiPostId, setCommentEmojiPostId] = useState<string | null>(null);
  const [commentGifPostId, setCommentGifPostId] = useState<string | null>(null);
  const [chatInputText, setChatInputText] = useState<string>('');
  const [showChatEmoji, setShowChatEmoji] = useState<boolean>(false);
  const [isEditingIdentity, setIsEditingIdentity] = useState<boolean>(false);
  const [editNameInput, setEditNameInput] = useState<string>(user.name || '');
  const [selectedMemberCard, setSelectedMemberCard] = useState<{
    name: string;
    platformId: string;
    avatar: string;
    rankLevel: string;
    verified: boolean;
  } | null>(null);

  const imageInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const loadMoreRef = useRef<HTMLDivElement>(null);

  const isAdmin =
    Boolean(user.isAdmin) || user.email?.toLowerCase().trim() === 'quocthiencr90@gmail.com';
  const isVerifiedAccount =
    user.kycStatus === 'verified' || isAdmin || Boolean(user.isWhitelisted);
  const myPlatformId =
    user.platformId || generateImmutablePlatformId(user.email || user.id || user.name || 'member');

  const displayFirstName =
    (user.name || 'Bạn')
      .replace(/\s*\([^)]*\)\s*/g, '')
      .trim()
      .split(/\s+/)
      .slice(-1)[0] || 'Bạn';

  const postHasBlockedLink = containsExternalLink(newContent);
  const chatHasBlockedLink = containsExternalLink(chatInputText);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('⚠️ Vui lòng chọn tệp ảnh (PNG, JPG, WebP, GIF).');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      showToast('⚠️ Ảnh tối đa 5MB. Vui lòng chọn ảnh nhẹ hơn.');
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      if (typeof ev.target?.result === 'string') {
        setUploadedImage(ev.target.result);
        setUploadedVideo(null);
        setSelectedGif(null);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleVideoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('video/')) {
      showToast('⚠️ Vui lòng chọn tệp video (MP4, WebM, MOV).');
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      showToast('⚠️ Video tối đa 15MB để tải mượt và lưu ổn định.');
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      if (typeof ev.target?.result === 'string') {
        setUploadedVideo(ev.target.result);
        setUploadedImage(null);
        setSelectedGif(null);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      if (typeof ev.target?.result === 'string') {
        updateAvaProfileIdentity(user.name || editNameInput || 'Thành viên AVA', ev.target.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleCreatePost = () => {
    if (!newContent.trim() && !uploadedImage && !uploadedVideo && !selectedGif) return;
    if (containsExternalLink(newContent)) {
      showToast(BLOCKED_LINK_TOAST);
      return;
    }
    createCommunityPost({
      content: newContent.trim(),
      image: uploadedImage || undefined,
      video: uploadedVideo || undefined,
      gifUrl: selectedGif || undefined
    });
    setNewContent('');
    setUploadedImage(null);
    setUploadedVideo(null);
    setSelectedGif(null);
    setShowEmojiPicker(false);
    setShowGifPicker(false);
  };

  const handleSubmitComment = (postId: string, gifUrl?: string) => {
    const text = (commentInputs[postId] || '').trim();
    if (!text && !gifUrl) return;
    if (containsExternalLink(text)) {
      showToast(BLOCKED_LINK_TOAST);
      return;
    }
    addCommunityComment(postId, text, gifUrl);
    setCommentInputs(prev => ({ ...prev, [postId]: '' }));
    setExpandedComments(prev => ({ ...prev, [postId]: true }));
    setCommentEmojiPostId(null);
    setCommentGifPostId(null);
  };

  const handleSendChat = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!chatInputText.trim() || !activeChatUser) return;
    if (containsExternalLink(chatInputText)) {
      showToast(BLOCKED_LINK_TOAST);
      return;
    }
    sendChatMessage(activeChatUser.handle, chatInputText.trim());
    setChatInputText('');
    setShowChatEmoji(false);
  };

  const friendIdSet = useMemo(
    () => new Set(friends.filter(f => f.status === 'friends').map(f => f.handle.toUpperCase())),
    [friends]
  );

  const pendingCount = useMemo(
    () => communityPosts.filter(p => p.status === 'pending_approval').length,
    [communityPosts]
  );

  const userEmailLower = (user.email || '').toLowerCase().trim();

  const filteredPosts = useMemo(() => {
    return communityPosts
      .filter(p => {
        const isAuthor = Boolean(
          (userEmailLower && p.author?.email?.toLowerCase().trim() === userEmailLower) ||
          p.author?.platformId === myPlatformId
        );
        if (feedFilter === 'pending') {
          return isAdmin ? p.status === 'pending_approval' : isAuthor && p.status === 'pending_approval';
        }
        if (p.status === 'published') return true;
        return isAdmin || isAuthor;
      })
      .filter(p => {
        if (feedFilter !== 'friends') return true;
        const pid = (p.author.platformId || p.author.handle || '').toUpperCase();
        return friendIdSet.has(pid);
      })
      .filter(p => {
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase().trim();
        const pid = (p.author.platformId || generateImmutablePlatformId(p.author.email || p.author.handle)).toLowerCase();
        return (
          (p.content || '').toLowerCase().includes(q) ||
          (p.author?.name || '').toLowerCase().includes(q) ||
          pid.includes(q)
        );
      });
  }, [communityPosts, feedFilter, friendIdSet, isAdmin, myPlatformId, searchQuery, userEmailLower]);

  // Progressive infinite scroll cho Newsfeed mượt 60fps ngay cả khi có hàng nghìn bài viết
  useEffect(() => {
    const el = loadMoreRef.current;
    if (!el || visibleLimit >= filteredPosts.length) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisibleLimit(prev => Math.min(filteredPosts.length, prev + 20));
        }
      },
      { rootMargin: '300px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [filteredPosts.length, visibleLimit]);

  const displayedPosts = useMemo(
    () => filteredPosts.slice(0, visibleLimit),
    [filteredPosts, visibleLimit]
  );

  const onlineFriends = friends.filter(f => f.isOnline);
  const currentChatMessages = activeChatUser ? chatConversations[activeChatUser.handle] || [] : [];

  return (
    <div className="max-w-6xl mx-auto pb-20 space-y-4">
      {/* 1. TOP BAR: CỘNG ĐỒNG AVA FOLLOW */}
      <div className="px-4 py-3 rounded-2xl bg-[#111625]/95 border border-white/10 shadow-xl flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0 shrink-0">
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#FF0050] via-purple-600 to-[#1877F2] flex items-center justify-center text-white shrink-0 shadow-md">
            <Users className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h1 className="text-sm sm:text-base font-black text-white font-display whitespace-nowrap">
                Cộng đồng AVA FOLLOW
              </h1>
              <FeatureGuideTooltip
                title="Quy Định Cộng đồng AVA FOLLOW"
                description="Bảng tin Newsfeed giao lưu, đăng bài, kết bạn theo ID nền tảng và nhắn tin trực tiếp 1-1."
                steps={[
                  'Đăng bài bằng Tên & Logo AVA FOLLOW (ID cố định AVA-XXXXXX không thể đổi).',
                  'Hỗ trợ chữ, ảnh, video (<=15MB), thả tim, bình luận, icon & GIF.',
                  'Khóa 100% mọi đường link (Zalo, FB, TikTok, YouTube, nhóm/page, link rút gọn).',
                  'Đã KYC được tự động đăng bài ngay • Chưa KYC chờ Admin kiểm duyệt (vẫn bình luận & nhắn tin bình thường).'
                ]}
                size="xs"
                placement="bottom"
              />
            </div>
            <p className="text-[11px] text-slate-400 truncate">
              Newsfeed cộng đồng • Kết bạn &amp; nhắn tin theo ID nền tảng • Chặn 100% link ngoài
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
          <div className="relative flex-1 sm:w-52">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm tên, ID (AVA-...)..."
              className="w-full pl-8 pr-3 py-1.5 rounded-full bg-[#1C2233] border border-white/10 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-[#2E89FF]"
            />
          </div>

          <div className="flex items-center p-1 rounded-full bg-[#1C2233] border border-white/10 text-[11px] font-bold">
            <button
              type="button"
              onClick={() => setFeedFilter('all')}
              className={`px-3 py-1 rounded-full cursor-pointer transition-colors ${
                feedFilter === 'all' ? 'bg-[#1877F2] text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Newsfeed
            </button>
            <button
              type="button"
              onClick={() => setFeedFilter('friends')}
              className={`px-3 py-1 rounded-full cursor-pointer transition-colors ${
                feedFilter === 'friends' ? 'bg-[#1877F2] text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Bạn bè
            </button>
            {(isAdmin || pendingCount > 0) && (
              <button
                type="button"
                onClick={() => setFeedFilter('pending')}
                className={`px-3 py-1 rounded-full cursor-pointer transition-colors flex items-center gap-1 ${
                  feedFilter === 'pending'
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-amber-300 hover:text-white'
                }`}
              >
                <span>Chờ duyệt</span>
                {pendingCount > 0 && (
                  <span className="px-1.5 rounded-full bg-black/30 text-[10px] font-mono">
                    {pendingCount}
                  </span>
                )}
              </button>
            )}
          </div>

          {isVerifiedAccount ? (
            <span className="px-2.5 py-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-[10px] font-mono font-bold flex items-center gap-1 shrink-0">
              <BadgeCheck className="w-3.5 h-3.5" />
              <span>Đã KYC</span>
            </span>
          ) : (
            <button
              type="button"
              onClick={openKycModal}
              className="px-3 py-1.5 rounded-full bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/45 text-amber-300 text-[10px] font-mono font-bold flex items-center gap-1 shrink-0 cursor-pointer"
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>KYC Ngay</span>
            </button>
          )}
        </div>
      </div>

      {/* 2. KYC POSTING NOTICE (Chỉ hiện khi chưa KYC) */}
      {!isVerifiedAccount && (
        <div className="px-4 py-2.5 rounded-2xl bg-amber-950/35 border border-amber-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-amber-200">
            <Clock className="w-4 h-4 text-amber-400 shrink-0" />
            <span>
              Tài khoản chưa KYC: bài đăng mới sẽ <strong>chờ Admin duyệt</strong>. Bạn vẫn thoải mái xem Newsfeed, thả tim, bình luận &amp; nhắn tin!
            </span>
          </div>
          <button
            type="button"
            onClick={openKycModal}
            className="px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-[11px] shrink-0 cursor-pointer self-start sm:self-center"
          >
            KYC Để Đăng Tự Động →
          </button>
        </div>
      )}

      {/* 3. CLEAN 2-COLUMN LAYOUT (NEWSFEED + IDENTITY & CONTACTS) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* MAIN COLUMN (8 cols): COMPOSER + FACEBOOK-STYLE NEWSFEED */}
        <div className="lg:col-span-8 space-y-4">
          {/* COMPOSER */}
          <div className="p-4 sm:p-5 rounded-3xl bg-[#131826] border border-white/10 shadow-xl space-y-3">
            <div className="flex items-start gap-3">
              <img
                src={user.avatar}
                alt={user.name}
                className="w-10 h-10 rounded-full object-cover ring-2 ring-[#2E89FF]/50 shrink-0"
              />
              <div className="flex-1 min-w-0 space-y-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-bold text-white text-sm">{user.name}</span>
                  <span className="px-2 py-0.5 rounded-full bg-indigo-500/15 border border-indigo-400/30 text-indigo-300 text-[10px] font-mono font-bold">
                    ID: {myPlatformId}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 text-[10px] font-mono font-bold">
                    {formatRankPill(user.rankLevel)}
                  </span>
                  {isVerifiedAccount ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 text-[10px] font-mono">
                      <Globe className="w-2.5 h-2.5" /> Đăng tự động
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 text-[10px] font-mono">
                      <Clock className="w-2.5 h-2.5" /> Chờ Admin duyệt
                    </span>
                  )}
                </div>

                <textarea
                  rows={newContent || uploadedImage || uploadedVideo || selectedGif ? 3 : 2}
                  value={newContent}
                  onChange={(e) => setNewContent(e.target.value)}
                  placeholder={`${displayFirstName} ơi, chia sẻ lên Newsfeed Cộng đồng AVA FOLLOW... (chữ, ảnh, video, icon, GIF — không dán link)`}
                  className={`w-full px-4 py-3 rounded-2xl bg-[#1C2233] border text-white placeholder-slate-400 focus:outline-none text-sm leading-relaxed resize-none ${
                    postHasBlockedLink
                      ? 'border-rose-500 focus:border-rose-400'
                      : 'border-white/10 focus:border-[#2E89FF]'
                  }`}
                />

                {postHasBlockedLink && (
                  <div className="px-3 py-2 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs flex items-center gap-2">
                    <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
                    <span>
                      Đã khóa đường link ngoài (Zalo, FB, TikTok, nhóm, page, link rút gọn...). Vui lòng xóa link để đăng bài!
                    </span>
                  </div>
                )}
              </div>
            </div>

            {showEmojiPicker && (
              <div className="p-2.5 rounded-2xl bg-[#0D111E] border border-white/10 flex flex-wrap gap-1.5">
                {QUICK_EMOJIS.map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => setNewContent(prev => prev + em)}
                    className="w-8 h-8 rounded-xl hover:bg-white/10 text-lg flex items-center justify-center cursor-pointer transition-transform hover:scale-110"
                  >
                    {em}
                  </button>
                ))}
              </div>
            )}

            {showGifPicker && (
              <div className="p-3 rounded-2xl bg-[#0D111E] border border-white/10 space-y-2">
                <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono">
                  <span>Chọn GIF động đính kèm bài viết</span>
                  <button
                    type="button"
                    onClick={() => setShowGifPicker(false)}
                    className="text-slate-400 hover:text-white cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {CURATED_GIFS.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => {
                        setSelectedGif(g.url);
                        setUploadedImage(null);
                        setUploadedVideo(null);
                        setShowGifPicker(false);
                      }}
                      className="group relative rounded-xl overflow-hidden border border-white/10 hover:border-[#2E89FF] h-20 bg-black cursor-pointer"
                    >
                      <img src={g.url} alt={g.label} className="w-full h-full object-cover" loading="lazy" />
                      <span className="absolute bottom-0 inset-x-0 bg-black/70 text-[10px] text-white py-0.5 text-center font-bold">
                        {g.label}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {(uploadedImage || uploadedVideo || selectedGif) && (
              <div className="relative rounded-2xl overflow-hidden border border-white/15 bg-black/70 flex items-center justify-center p-2">
                {uploadedImage && (
                  <img
                    src={uploadedImage}
                    alt="Ảnh đính kèm"
                    className="max-h-[420px] max-w-full object-contain rounded-xl"
                  />
                )}
                {uploadedVideo && (
                  <video
                    src={uploadedVideo}
                    controls
                    playsInline
                    className="max-h-[420px] max-w-full rounded-xl"
                  />
                )}
                {selectedGif && (
                  <img
                    src={selectedGif}
                    alt="GIF đính kèm"
                    className="max-h-[260px] max-w-full object-contain rounded-xl"
                  />
                )}
                <button
                  type="button"
                  onClick={() => {
                    setUploadedImage(null);
                    setUploadedVideo(null);
                    setSelectedGif(null);
                  }}
                  className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/80 hover:bg-rose-600 text-white flex items-center justify-center cursor-pointer"
                  title="Gỡ tệp đính kèm"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            <input ref={imageInputRef} type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
            <input ref={videoInputRef} type="file" accept="video/*" onChange={handleVideoUpload} className="hidden" />

            <div className="pt-2.5 border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1 flex-wrap">
                <button
                  type="button"
                  onClick={() => imageInputRef.current?.click()}
                  className="px-3 py-1.5 rounded-xl hover:bg-white/[0.07] text-emerald-400 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <ImageIcon className="w-4 h-4" />
                  <span>Ảnh</span>
                </button>
                <button
                  type="button"
                  onClick={() => videoInputRef.current?.click()}
                  className="px-3 py-1.5 rounded-xl hover:bg-white/[0.07] text-rose-400 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <VideoIcon className="w-4 h-4" />
                  <span>Video</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowEmojiPicker(v => !v);
                    setShowGifPicker(false);
                  }}
                  className="px-3 py-1.5 rounded-xl hover:bg-white/[0.07] text-amber-400 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Smile className="w-4 h-4" />
                  <span>Icon</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowGifPicker(v => !v);
                    setShowEmojiPicker(false);
                  }}
                  className="px-3 py-1.5 rounded-xl hover:bg-white/[0.07] text-purple-400 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>GIF</span>
                </button>
              </div>

              <button
                type="button"
                onClick={handleCreatePost}
                disabled={(!newContent.trim() && !uploadedImage && !uploadedVideo && !selectedGif) || postHasBlockedLink}
                className="px-5 py-2 rounded-xl bg-gradient-to-r from-[#1877F2] to-[#2E89FF] hover:brightness-110 disabled:opacity-40 text-white font-black text-xs flex items-center gap-1.5 shadow-lg shadow-blue-600/25 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{isVerifiedAccount ? 'Đăng Newsfeed' : 'Gửi Duyệt'}</span>
              </button>
            </div>
          </div>

          {/* NEWSFEED LIST (Progressive smooth infinite scroll for thousands of posts) */}
          <div className="space-y-4">
            {displayedPosts.length === 0 ? (
              <div className="p-8 text-center rounded-3xl bg-[#131826] border border-white/10 space-y-2">
                <Users className="w-8 h-8 text-[#2E89FF] mx-auto" />
                <div className="text-sm font-bold text-white">
                  {feedFilter === 'pending'
                    ? 'Không có bài viết nào đang chờ duyệt'
                    : 'Chưa có bài viết nào trên Newsfeed Cộng đồng AVA FOLLOW'}
                </div>
                <p className="text-xs text-slate-400">
                  Hãy đăng bài đầu tiên để mọi thành viên cùng lướt xem, thả tim &amp; bình luận!
                </p>
              </div>
            ) : (
              <>
                {displayedPosts.map((post) => {
                  const authorPid =
                    post.author.platformId || generateImmutablePlatformId(post.author.email || post.author.handle || post.author.name);
                  const isSelf =
                    authorPid === myPlatformId ||
                    Boolean(userEmailLower && post.author.email?.toLowerCase().trim() === userEmailLower);
                  return (
                    <CommunityPostCard
                      key={post.id}
                      post={post}
                      isAdmin={isAdmin}
                      isSelf={isSelf}
                      isFriend={friendIdSet.has(authorPid.toUpperCase())}
                      isExpanded={Boolean(expandedComments[post.id])}
                      commentText={commentInputs[post.id] || ''}
                      showReactionPicker={reactionPickerPostId === post.id}
                      showCmtEmoji={commentEmojiPostId === post.id}
                      showCmtGif={commentGifPostId === post.id}
                      userAvatar={user.avatar}
                      onToggleExpand={() =>
                        setExpandedComments(prev => ({ ...prev, [post.id]: !prev[post.id] }))
                      }
                      onReact={(r) => {
                        reactCommunityPost(post.id, r);
                        setReactionPickerPostId(null);
                      }}
                      onHoverReaction={(open) => {
                        if (open) setReactionPickerPostId(post.id);
                        else setTimeout(() => setReactionPickerPostId(cur => (cur === post.id ? null : cur)), 1400);
                      }}
                      onToggleFriend={() =>
                        toggleFriendship(authorPid, post.author.name, post.author.avatar, post.author.rankLevel || post.author.role)
                      }
                      onOpenChat={() =>
                        openChatWithUser({
                          name: post.author.name,
                          handle: authorPid,
                          avatar: post.author.avatar,
                          role: post.author.rankLevel || post.author.role
                        })
                      }
                      onSelectProfile={() =>
                        setSelectedMemberCard({
                          name: post.author.name,
                          platformId: authorPid,
                          avatar: post.author.avatar,
                          rankLevel: formatRankPill(post.author.rankLevel || post.author.role),
                          verified: post.author.verified
                        })
                      }
                      onCommentChange={(val) =>
                        setCommentInputs(prev => ({ ...prev, [post.id]: val }))
                      }
                      onSubmitComment={(gifUrl) => handleSubmitComment(post.id, gifUrl)}
                      onToggleCmtEmoji={() => {
                        setCommentEmojiPostId(cur => (cur === post.id ? null : post.id));
                        setCommentGifPostId(null);
                      }}
                      onToggleCmtGif={() => {
                        setCommentGifPostId(cur => (cur === post.id ? null : post.id));
                        setCommentEmojiPostId(null);
                      }}
                      onApprove={() => approveCommunityPost(post.id)}
                      onReject={() => rejectCommunityPost(post.id)}
                      onVerifyAndApprove={() => {
                        if (post.author.email) adminVerifyUserAccount(post.author.email, true);
                        approveCommunityPost(post.id);
                      }}
                      onDelete={() => deleteCommunityPost(post.id)}
                    />
                  );
                })}

                {visibleLimit < filteredPosts.length && (
                  <div ref={loadMoreRef} className="py-4 text-center">
                    <button
                      type="button"
                      onClick={() => setVisibleLimit(prev => prev + 20)}
                      className="px-4 py-2 rounded-full bg-white/10 hover:bg-white/15 text-xs font-bold text-slate-200 cursor-pointer"
                    >
                      Tải thêm bài viết ({filteredPosts.length - visibleLimit} bài nữa)...
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* SLIM RIGHT COLUMN (4 cols): AVA IDENTITY CARD + FRIENDS & MESSENGER */}
        <aside className="lg:col-span-4 lg:sticky lg:top-20 space-y-4">
          {/* Card Định Danh AVA FOLLOW (Đổi tên & Logo thoải mái, ID cố định không đổi) */}
          <div className="p-4 rounded-3xl bg-[#131826] border border-white/10 shadow-xl space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-mono font-bold uppercase text-indigo-300 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5" />
                <span>Định Danh AVA FOLLOW</span>
              </span>
              <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 text-[10px] font-mono font-bold">
                {formatRankPill(user.rankLevel)}
              </span>
            </div>

            <div className="flex items-center gap-3">
              <div className="relative shrink-0">
                <img
                  src={user.avatar}
                  alt={user.name}
                  className="w-12 h-12 rounded-2xl object-cover ring-2 ring-[#2E89FF]/60"
                />
                <input ref={avatarInputRef} type="file" accept="image/*" onChange={handleAvatarChange} className="hidden" />
                <button
                  type="button"
                  onClick={() => avatarInputRef.current?.click()}
                  title="Đổi logo / avatar AVA FOLLOW"
                  className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-[#1877F2] hover:bg-[#166FE5] text-white flex items-center justify-center shadow cursor-pointer"
                >
                  <Edit3 className="w-2.5 h-2.5" />
                </button>
              </div>
              <div className="min-w-0 flex-1">
                {isEditingIdentity ? (
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={editNameInput}
                      onChange={(e) => setEditNameInput(e.target.value)}
                      maxLength={35}
                      className="flex-1 min-w-0 px-2.5 py-1 rounded-lg bg-black/70 border border-[#2E89FF] text-xs text-white focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        updateAvaProfileIdentity(editNameInput);
                        setIsEditingIdentity(false);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-emerald-500 text-slate-950 font-black text-[10px] cursor-pointer"
                    >
                      Lưu
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold text-white text-sm truncate">{user.name}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setEditNameInput(user.name || '');
                        setIsEditingIdentity(true);
                      }}
                      className="text-cyan-400 hover:text-cyan-300 text-[10px] font-bold cursor-pointer shrink-0"
                    >
                      ✏️ Đổi tên
                    </button>
                  </div>
                )}
                <div className="text-[11px] font-mono text-amber-300 font-bold mt-0.5">
                  ID cố định: {myPlatformId}
                </div>
              </div>
            </div>
            <p className="text-[10px] text-slate-400 leading-relaxed">
              Mọi bài đăng, kết bạn &amp; tin nhắn đều hiển thị <strong>Tên + Logo AVA FOLLOW</strong> và <strong>ID {myPlatformId}</strong> (không lộ tài khoản MXH cá nhân).
            </p>
          </div>

          {/* Friends & Direct Chat */}
          <div className="p-4 rounded-3xl bg-[#131826] border border-white/10 shadow-xl space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-white text-xs uppercase font-mono flex items-center gap-2">
                <MessageCircle className="w-4 h-4 text-[#2E89FF]" />
                <span>Bạn Bè &amp; Nhắn Tin ({onlineFriends.length})</span>
              </h3>
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 text-[10px] font-mono font-bold">
                ● Online
              </span>
            </div>

            {friends.length === 0 ? (
              <div className="p-4 rounded-2xl bg-black/30 border border-white/5 text-center">
                <p className="text-xs text-slate-400">
                  Bấm vào tên hoặc <strong>ID thành viên</strong> trên Newsfeed để kết bạn và nhắn tin riêng 1-1!
                </p>
              </div>
            ) : (
              <div className="space-y-1.5 max-h-80 overflow-y-auto pr-1">
                {friends.map((friend) => (
                  <div
                    key={friend.id}
                    className="p-2 rounded-2xl hover:bg-white/[0.06] flex items-center justify-between gap-2 transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => openChatWithUser(friend)}
                      className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
                    >
                      <div className="relative shrink-0">
                        <img
                          src={friend.avatar}
                          alt={friend.name}
                          className="w-9 h-9 rounded-full object-cover"
                        />
                        <span
                          className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full ring-2 ring-[#131826] ${
                            friend.isOnline ? 'bg-emerald-500' : 'bg-slate-500'
                          }`}
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="text-white text-xs font-bold truncate">{friend.name}</div>
                        <div className="text-[10px] text-indigo-300 font-mono truncate">
                          ID: {friend.handle.startsWith('AVA-') ? friend.handle : generateImmutablePlatformId(friend.handle)}
                        </div>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => openChatWithUser(friend)}
                      className="px-2.5 py-1.5 rounded-xl bg-[#1877F2]/20 hover:bg-[#1877F2] text-[#60A5FA] hover:text-white text-[11px] font-bold cursor-pointer shrink-0"
                    >
                      Nhắn tin
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* MEMBER PLATFORM ID POPOVER MODAL (Kết bạn & Nhắn tin theo ID cố định) */}
      {selectedMemberCard && (
        <div
          onClick={() => setSelectedMemberCard(null)}
          className="fixed inset-0 z-[120] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xs rounded-3xl bg-[#131826] border border-white/15 p-5 shadow-2xl space-y-4 text-center"
          >
            <img
              src={selectedMemberCard.avatar}
              alt={selectedMemberCard.name}
              className="w-16 h-16 rounded-full object-cover ring-4 ring-[#2E89FF]/50 mx-auto"
            />
            <div className="space-y-1">
              <div className="font-black text-white text-base flex items-center justify-center gap-1.5">
                <span>{selectedMemberCard.name}</span>
                {selectedMemberCard.verified && <CheckCircle2 className="w-4 h-4 text-[#2E89FF]" />}
              </div>
              <div className="inline-flex items-center gap-2 text-xs font-mono">
                <span className="px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 font-bold">
                  ID: {selectedMemberCard.platformId}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-bold flex items-center gap-1">
                  <Award className="w-3 h-3" /> {selectedMemberCard.rankLevel}
                </span>
              </div>
            </div>
            {selectedMemberCard.platformId !== myPlatformId && (
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    toggleFriendship(
                      selectedMemberCard.platformId,
                      selectedMemberCard.name,
                      selectedMemberCard.avatar,
                      selectedMemberCard.rankLevel
                    );
                    setSelectedMemberCard(null);
                  }}
                  className="py-2 px-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs cursor-pointer"
                >
                  {friendIdSet.has(selectedMemberCard.platformId.toUpperCase()) ? '✓ Đã Kết Bạn' : '+ Kết Bạn ID'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    openChatWithUser({
                      name: selectedMemberCard.name,
                      handle: selectedMemberCard.platformId,
                      avatar: selectedMemberCard.avatar,
                      role: selectedMemberCard.rankLevel
                    });
                    setSelectedMemberCard(null);
                  }}
                  className="py-2 px-3 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] text-white font-bold text-xs cursor-pointer"
                >
                  💬 Nhắn Tin
                </button>
              </div>
            )}
            <button
              type="button"
              onClick={() => setSelectedMemberCard(null)}
              className="w-full py-1.5 text-xs text-slate-400 hover:text-white cursor-pointer"
            >
              Đóng
            </button>
          </div>
        </div>
      )}

      {/* FLOATING MESSENGER 1-1 CHAT POPUP */}
      {activeChatUser && (
        <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 w-80 sm:w-96 rounded-2xl bg-[#131826] border border-[#2E89FF]/45 shadow-2xl z-50 overflow-hidden flex flex-col">
          <div className="p-3 bg-gradient-to-r from-[#1877F2] to-indigo-600 flex items-center justify-between text-white">
            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src={activeChatUser.avatar}
                alt={activeChatUser.name}
                className="w-8 h-8 rounded-full object-cover shrink-0"
              />
              <div className="min-w-0">
                <div className="font-bold text-xs truncate">{activeChatUser.name}</div>
                <div className="text-[10px] text-blue-100 font-mono truncate">
                  ID: {activeChatUser.handle.startsWith('AVA-') ? activeChatUser.handle : generateImmutablePlatformId(activeChatUser.handle)}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={closeChat}
              className="p-1.5 rounded-full hover:bg-white/20 text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-3 space-y-2.5 h-64 overflow-y-auto bg-[#0B0F1A]">
            {currentChatMessages.length === 0 ? (
              <div className="text-center py-10 text-xs text-slate-400">
                Bắt đầu trò chuyện riêng với {activeChatUser.name} (chặn link ngoài)
              </div>
            ) : (
              currentChatMessages.map((msg) => (
                <div key={msg.id} className={`flex flex-col ${msg.isMe ? 'items-end' : 'items-start'}`}>
                  <div
                    className={`max-w-[82%] px-3 py-2 rounded-2xl text-xs ${
                      msg.isMe ? 'bg-[#1877F2] text-white' : 'bg-[#1E2538] text-slate-100'
                    }`}
                  >
                    {msg.text}
                  </div>
                  <span className="text-[9px] text-slate-500 font-mono mt-0.5">{msg.timestamp}</span>
                </div>
              ))
            )}
          </div>

          <div className="bg-[#131826] border-t border-white/10">
            {showChatEmoji && (
              <div className="p-2 border-b border-white/10 flex flex-wrap gap-1">
                {QUICK_EMOJIS.slice(0, 12).map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => setChatInputText(prev => prev + em)}
                    className="w-7 h-7 rounded-lg hover:bg-white/10 text-base cursor-pointer"
                  >
                    {em}
                  </button>
                ))}
              </div>
            )}
            {chatHasBlockedLink && (
              <div className="px-3 pt-1.5 text-[10px] text-rose-400">
                🚫 Không được gửi đường link ngoài trong tin nhắn.
              </div>
            )}
            <form onSubmit={handleSendChat} className="p-2 flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowChatEmoji(v => !v)}
                className="p-1.5 rounded-full text-amber-400 hover:bg-white/10 cursor-pointer shrink-0"
              >
                <Smile className="w-4 h-4" />
              </button>
              <input
                type="text"
                value={chatInputText}
                onChange={(e) => setChatInputText(e.target.value)}
                placeholder="Nhắn tin riêng (không dán link)..."
                className={`flex-1 px-3 py-1.5 rounded-full bg-[#1C2233] border text-white placeholder-slate-400 text-xs focus:outline-none ${
                  chatHasBlockedLink ? 'border-rose-500' : 'border-white/10 focus:border-[#2E89FF]'
                }`}
                autoFocus
              />
              <button
                type="submit"
                disabled={!chatInputText.trim() || chatHasBlockedLink}
                className="w-8 h-8 rounded-full bg-[#1877F2] hover:bg-[#166FE5] disabled:opacity-40 text-white flex items-center justify-center cursor-pointer shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
