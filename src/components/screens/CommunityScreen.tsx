import React, { useState, useRef } from 'react';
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
  ThumbsUp,
  Globe,
  Search,
  Smile,
  Image as ImageIcon,
  Video as VideoIcon,
  Trash2,
  Check,
  Sparkles,
  BadgeCheck
} from 'lucide-react';
import { useTikTokApp } from '../../context/TikTokAppContext';
import { CommunityReactionType } from '../../types';
import { FeatureGuideTooltip } from '../common/FeatureGuideTooltip';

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
    adminVerifyUserAccount
  } = useTikTokApp();

  const [feedFilter, setFeedFilter] = useState<'all' | 'friends' | 'pending'>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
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

  const imageInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);

  const isAdmin =
    Boolean(user.isAdmin) || user.email?.toLowerCase().trim() === 'quocthiencr90@gmail.com';
  const isVerifiedAccount =
    user.kycStatus === 'verified' || isAdmin || Boolean(user.isWhitelisted);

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

  const friendHandles = new Set(friends.filter(f => f.status === 'friends').map(f => f.handle));
  const pendingCount = communityPosts.filter(p => p.status === 'pending_approval').length;
  const userEmailLower = (user.email || '').toLowerCase().trim();

  const visiblePosts = communityPosts
    .filter(p => {
      const isAuthor = Boolean(userEmailLower && p.author?.email?.toLowerCase().trim() === userEmailLower);
      if (feedFilter === 'pending') {
        return isAdmin ? p.status === 'pending_approval' : isAuthor && p.status === 'pending_approval';
      }
      if (p.status === 'published') return true;
      return isAdmin || isAuthor;
    })
    .filter(p => (feedFilter === 'friends' ? friendHandles.has(p.author.handle) : true))
    .filter(p => {
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        (p.content || '').toLowerCase().includes(q) ||
        (p.author?.name || '').toLowerCase().includes(q)
      );
    });

  const onlineFriends = friends.filter(f => f.isOnline);
  const currentChatMessages = activeChatUser ? chatConversations[activeChatUser.handle] || [] : [];

  return (
    <div className="max-w-6xl mx-auto pb-20 space-y-4">
      {/* 1. COMPACT TOP BAR */}
      <div className="px-4 py-3 rounded-2xl bg-[#111625]/95 border border-white/10 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#1877F2] to-[#00C6FF] flex items-center justify-center text-white shrink-0">
            <Users className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h1 className="text-sm sm:text-base font-black text-white font-display truncate">
                Cộng Đồng Creator
              </h1>
              <FeatureGuideTooltip
                title="Quy Định Cộng Đồng AVA FOLLOW"
                description="Không gian giao lưu, đăng ảnh/video, bình luận và nhắn tin trực tiếp giữa các thành viên thật."
                steps={[
                  'Hỗ trợ đăng bài chữ, ảnh, video (<=15MB), thả tim, emoji & GIF.',
                  'Khóa 100% đường link (Zalo, Facebook, TikTok, YouTube, link nhóm/page, link rút gọn).',
                  'Tài khoản đã xác minh được đăng công khai ngay. Tài khoản chưa xác minh sẽ chờ Admin duyệt.'
                ]}
                size="xs"
                placement="bottom"
              />
            </div>
            <p className="text-[11px] text-slate-400 truncate">
              Đăng bài • Tương tác • Nhắn tin trực tiếp (Chặn 100% link ngoài)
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
              placeholder="Tìm bài viết..."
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
              Bảng tin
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
              <span>Đã xác minh</span>
            </span>
          ) : (
            <button
              type="button"
              onClick={openKycModal}
              className="px-3 py-1.5 rounded-full bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/45 text-amber-300 text-[10px] font-mono font-bold flex items-center gap-1 shrink-0 cursor-pointer"
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>Xác minh tài khoản</span>
            </button>
          )}
        </div>
      </div>

      {/* 2. VERIFICATION STATUS STRIP (Chỉ hiện cho tài khoản chưa xác minh) */}
      {!isVerifiedAccount && (
        <div className="px-4 py-2.5 rounded-2xl bg-amber-950/35 border border-amber-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-amber-200">
            <Clock className="w-4 h-4 text-amber-400 shrink-0" />
            <span>
              Tài khoản chưa xác minh: bài đăng mới sẽ <strong>chờ Admin kiểm duyệt</strong> trước khi hiển thị công khai.
            </span>
          </div>
          <button
            type="button"
            onClick={openKycModal}
            className="px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-[11px] shrink-0 cursor-pointer self-start sm:self-center"
          >
            Xác Minh Để Đăng Tự Do →
          </button>
        </div>
      )}

      {/* 3. CLEAN 2-COLUMN LAYOUT (MAIN FEED + CONTACTS) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* MAIN COLUMN (8 cols): COMPOSER + FEED */}
        <div className="lg:col-span-8 space-y-4">
          {/* STREAMLINED COMPOSER */}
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
                  {isVerifiedAccount ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 text-[10px] font-mono">
                      <Globe className="w-2.5 h-2.5" /> Đăng công khai ngay
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 text-[10px] font-mono">
                      <Clock className="w-2.5 h-2.5" /> Cần Admin duyệt
                    </span>
                  )}
                </div>

                <textarea
                  rows={newContent || uploadedImage || uploadedVideo || selectedGif ? 3 : 2}
                  value={newContent}
                  onChange={(e) => setNewContent(e.target.value)}
                  placeholder={`${displayFirstName} ơi, bạn đang nghĩ gì thế? (Hỗ trợ chữ, ảnh, video, icon, GIF — không dán link)`}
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
                      Đã khóa đường link ngoài (Zalo, FB, TikTok, link rút gọn...). Vui lòng xóa link để đăng bài!
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Emoji Picker */}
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

            {/* GIF Picker */}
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

            {/* Media Preview (Image / Video / GIF) */}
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

            {/* Action Toolbar */}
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
                <span>{isVerifiedAccount ? 'Đăng Bài' : 'Gửi Duyệt'}</span>
              </button>
            </div>
          </div>

          {/* FEED LIST */}
          <div className="space-y-4">
            {visiblePosts.length === 0 ? (
              <div className="p-8 text-center rounded-3xl bg-[#131826] border border-white/10 space-y-2">
                <Users className="w-8 h-8 text-[#2E89FF] mx-auto" />
                <div className="text-sm font-bold text-white">
                  {feedFilter === 'pending'
                    ? 'Không có bài viết nào đang chờ duyệt'
                    : 'Chưa có bài viết nào trên bảng tin'}
                </div>
                <p className="text-xs text-slate-400">
                  Hãy đăng bài đầu tiên để trò chuyện, chia sẻ ảnh/video cùng cộng đồng!
                </p>
              </div>
            ) : (
              visiblePosts.map((post) => {
                const isPending = post.status === 'pending_approval';
                const isRejected = post.status === 'rejected';
                const isExpanded = Boolean(expandedComments[post.id]);
                const friendRecord = friends.find(f => f.handle === post.author.handle);
                const isFriend = friendRecord?.status === 'friends';
                const isSelf =
                  Boolean(userEmailLower && post.author.email?.toLowerCase().trim() === userEmailLower) ||
                  post.author.handle === (user.tiktokHandle || user.tiktokConnected);
                const activeReaction = post.userReaction ? REACTION_META[post.userReaction] : null;
                const cmtText = commentInputs[post.id] || '';
                const cmtHasLink = containsExternalLink(cmtText);

                return (
                  <article
                    key={post.id}
                    className={`rounded-3xl bg-[#131826] border shadow-xl overflow-hidden ${
                      isPending
                        ? 'border-amber-500/50'
                        : isRejected
                          ? 'border-rose-500/50'
                          : 'border-white/10'
                    }`}
                  >
                    {/* Header */}
                    <div className="p-4 pb-3 flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={post.author.avatar}
                          alt={post.author.name}
                          className="w-10 h-10 rounded-full object-cover ring-2 ring-[#2E89FF]/35 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-bold text-white text-sm">{post.author.name}</span>
                            {post.author.verified && (
                              <CheckCircle2 className="w-3.5 h-3.5 text-[#2E89FF] shrink-0" />
                            )}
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
                          <div className="text-[11px] text-slate-400 font-mono">{post.time}</div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {!isSelf && (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                toggleFriendship(post.author.handle, post.author.name, post.author.avatar, post.author.role)
                              }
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
                              onClick={() =>
                                openChatWithUser({
                                  name: post.author.name,
                                  handle: post.author.handle,
                                  avatar: post.author.avatar,
                                  role: post.author.role
                                })
                              }
                              className="p-1.5 rounded-full bg-white/10 hover:bg-[#1877F2]/30 text-slate-200 cursor-pointer"
                              title="Nhắn tin"
                            >
                              <MessageCircle className="w-4 h-4" />
                            </button>
                          </>
                        )}
                        {(isAdmin || isSelf) && (
                          <button
                            type="button"
                            onClick={() => deleteCommunityPost(post.id)}
                            className="p-1.5 rounded-full hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 cursor-pointer"
                            title="Xóa bài"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Admin Moderation Bar right on pending posts */}
                    {isAdmin && isPending && (
                      <div className="mx-4 mb-3 p-2.5 rounded-2xl bg-amber-950/40 border border-amber-500/40 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="text-amber-200 font-bold flex items-center gap-1.5">
                          <ShieldCheck className="w-4 h-4 text-amber-400" />
                          Bài viết từ tài khoản chưa xác minh — chờ Admin duyệt
                        </span>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <button
                            type="button"
                            onClick={() => approveCommunityPost(post.id)}
                            className="px-3 py-1 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-[11px] cursor-pointer flex items-center gap-1"
                          >
                            <Check className="w-3 h-3" /> Duyệt
                          </button>
                          <button
                            type="button"
                            onClick={() => rejectCommunityPost(post.id)}
                            className="px-3 py-1 rounded-xl bg-rose-500/20 hover:bg-rose-500/35 text-rose-300 border border-rose-500/40 font-bold text-[11px] cursor-pointer"
                          >
                            Từ chối
                          </button>
                          {post.author.email && (
                            <button
                              type="button"
                              onClick={() => {
                                adminVerifyUserAccount(post.author.email!, true);
                                approveCommunityPost(post.id);
                              }}
                              className="px-3 py-1 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/35 text-cyan-200 border border-cyan-500/40 font-bold text-[11px] cursor-pointer"
                            >
                              ✓ Xác minh TK &amp; Duyệt
                            </button>
                          )}
                        </div>
                      </div>
                    )}

                    {isRejected && post.moderationNote && (
                      <div className="mx-4 mb-3 px-3 py-2 rounded-xl bg-rose-950/40 border border-rose-500/40 text-rose-200 text-xs">
                        Lý do từ chối: {post.moderationNote}
                      </div>
                    )}

                    {/* Content */}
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
                        onClick={() =>
                          setExpandedComments(prev => ({ ...prev, [post.id]: !prev[post.id] }))
                        }
                        className="hover:underline cursor-pointer"
                      >
                        {post.commentsCount} bình luận
                      </button>
                    </div>

                    {/* 2-Column Clean Action Bar */}
                    <div className="mx-4 py-1 border-t border-white/10 grid grid-cols-2 gap-1 relative">
                      {reactionPickerPostId === post.id && (
                        <div className="absolute -top-12 left-2 z-20 px-2.5 py-1.5 rounded-full bg-[#1F2638] border border-white/15 shadow-2xl flex items-center gap-2">
                          {(Object.keys(REACTION_META) as CommunityReactionType[]).map((rKey) => (
                            <button
                              key={rKey}
                              type="button"
                              onClick={() => {
                                reactCommunityPost(post.id, rKey);
                                setReactionPickerPostId(null);
                              }}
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
                        onClick={() => reactCommunityPost(post.id, post.userReaction || 'love')}
                        onMouseEnter={() => setReactionPickerPostId(post.id)}
                        onMouseLeave={() =>
                          setTimeout(() => setReactionPickerPostId(cur => (cur === post.id ? null : cur)), 1400)
                        }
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
                        onClick={() =>
                          setExpandedComments(prev => ({ ...prev, [post.id]: !prev[post.id] }))
                        }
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
                            {post.commentsList.map((c) => (
                              <div key={c.id} className="flex items-start gap-2.5">
                                <img
                                  src={c.authorAvatar}
                                  alt=""
                                  className="w-7 h-7 rounded-full object-cover shrink-0 mt-0.5"
                                />
                                <div className="max-w-[88%] space-y-1">
                                  <div className="px-3 py-2 rounded-2xl bg-[#1E2538] text-xs space-y-1.5">
                                    <div className="font-bold text-white text-[11px]">{c.authorName}</div>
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
                                  <div className="text-[10px] text-slate-500 font-mono pl-2">{c.time}</div>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}

                        {commentEmojiPostId === post.id && (
                          <div className="p-2 rounded-xl bg-[#0D111E] border border-white/10 flex flex-wrap gap-1">
                            {QUICK_EMOJIS.slice(0, 14).map((em) => (
                              <button
                                key={em}
                                type="button"
                                onClick={() =>
                                  setCommentInputs(prev => ({ ...prev, [post.id]: (prev[post.id] || '') + em }))
                                }
                                className="w-7 h-7 rounded-lg hover:bg-white/10 text-base cursor-pointer"
                              >
                                {em}
                              </button>
                            ))}
                          </div>
                        )}

                        {commentGifPostId === post.id && (
                          <div className="p-2 rounded-xl bg-[#0D111E] border border-white/10 grid grid-cols-4 gap-1.5">
                            {CURATED_GIFS.map((g) => (
                              <button
                                key={g.id}
                                type="button"
                                onClick={() => handleSubmitComment(post.id, g.url)}
                                className="h-14 rounded-lg overflow-hidden border border-white/10 hover:border-[#2E89FF] cursor-pointer"
                              >
                                <img src={g.url} alt={g.label} className="w-full h-full object-cover" loading="lazy" />
                              </button>
                            ))}
                          </div>
                        )}

                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <img src={user.avatar} alt="" className="w-7 h-7 rounded-full object-cover shrink-0" />
                            <div
                              className={`flex-1 flex items-center gap-1 bg-[#1C2233] border rounded-full px-3 py-1 ${
                                cmtHasLink ? 'border-rose-500' : 'border-white/10 focus-within:border-[#2E89FF]'
                              }`}
                            >
                              <input
                                type="text"
                                value={cmtText}
                                onChange={(e) =>
                                  setCommentInputs(prev => ({ ...prev, [post.id]: e.target.value }))
                                }
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') handleSubmitComment(post.id);
                                }}
                                placeholder="Viết bình luận (không dán link)..."
                                className="flex-1 bg-transparent text-white placeholder-slate-400 text-xs focus:outline-none py-1"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  setCommentEmojiPostId(cur => (cur === post.id ? null : post.id));
                                  setCommentGifPostId(null);
                                }}
                                className="p-1 text-amber-400 hover:bg-white/10 rounded-full cursor-pointer"
                                title="Chèn Icon"
                              >
                                <Smile className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setCommentGifPostId(cur => (cur === post.id ? null : post.id));
                                  setCommentEmojiPostId(null);
                                }}
                                className="px-1.5 py-0.5 text-[10px] font-black text-purple-300 hover:bg-white/10 rounded-md cursor-pointer"
                                title="Gửi GIF"
                              >
                                GIF
                              </button>
                              <button
                                type="button"
                                onClick={() => handleSubmitComment(post.id)}
                                disabled={cmtHasLink || !cmtText.trim()}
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
              })
            )}
          </div>
        </div>

        {/* SLIM RIGHT COLUMN (4 cols): CONTACTS & MESSENGER */}
        <aside className="lg:col-span-4 lg:sticky lg:top-20 space-y-4">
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
              <div className="p-4 rounded-2xl bg-black/30 border border-white/5 text-center space-y-1.5">
                <p className="text-xs text-slate-400">
                  Chưa có bạn bè. Bấm <strong>Kết bạn</strong> trên bài viết để trò chuyện trực tiếp!
                </p>
              </div>
            ) : (
              <div className="space-y-1.5 max-h-96 overflow-y-auto pr-1">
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
                        <div className="text-[10px] text-slate-400 font-mono truncate">{friend.handle}</div>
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

          {/* Concise Rule Card */}
          <div className="p-4 rounded-3xl bg-[#131826] border border-white/10 space-y-2 text-xs text-slate-300">
            <div className="font-bold text-white flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Nguyên Tắc Nhanh</span>
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              • Cho phép: Chữ, ảnh, video, thả tim, icon &amp; GIF.<br />
              • Cấm 100%: Mọi đường link (Zalo, FB, TikTok, nhóm, page, link rút gọn).<br />
              • Kiểm duyệt: Đã xác minh đăng ngay — chưa xác minh chờ Admin duyệt.
            </p>
          </div>
        </aside>
      </div>

      {/* FLOATING MESSENGER CHAT POPUP */}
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
                <div className="text-[10px] text-blue-100 font-mono truncate">{activeChatUser.handle}</div>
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
                Gửi lời chào đến {activeChatUser.name} (chặn link ngoài)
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
                placeholder="Nhắn tin (không dán link)..."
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
