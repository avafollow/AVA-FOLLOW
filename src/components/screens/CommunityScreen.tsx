import React, { useState, useRef } from 'react';
import {
  Heart,
  MessageSquare,
  Share2,
  Send,
  Sparkles,
  CheckCircle2,
  ShieldCheck,
  ShieldAlert,
  Clock,
  X,
  UserPlus,
  Users,
  UserCheck,
  MessageCircle,
  Camera,
  Check,
  TrendingUp,
  ThumbsUp,
  Globe,
  Search,
  Plus,
  Flame,
  Smile,
  Hash,
  Bookmark,
  Radio,
  Compass,
  Award,
  Image as ImageIcon
} from 'lucide-react';
import { useTikTokApp } from '../../context/TikTokAppContext';

interface CommentItem {
  id: string;
  authorName: string;
  authorAvatar: string;
  authorHandle: string;
  content: string;
  time: string;
}

type ReactionType = 'like' | 'love' | 'fire' | 'wow' | 'haha';

interface CommunityPostItem {
  id: string;
  author: {
    name: string;
    handle: string;
    role: string;
    avatar: string;
    verified: boolean;
    isKycVerified: boolean;
  };
  time: string;
  tag: string;
  feeling?: string;
  content: string;
  image?: string;
  likes: number;
  commentsCount: number;
  shares: number;
  isLiked?: boolean;
  userReaction?: ReactionType;
  commentsList: CommentItem[];
  status: 'published' | 'pending_approval';
}

interface StoryItem {
  id: string;
  authorName: string;
  authorAvatar: string;
  image: string;
  caption: string;
  time: string;
  gradient: string;
}

const REACTION_META: Record<ReactionType, { emoji: string; label: string; color: string }> = {
  like: { emoji: '👍', label: 'Thích', color: 'text-[#2E89FF]' },
  love: { emoji: '❤️', label: 'Yêu thích', color: 'text-rose-400' },
  fire: { emoji: '🔥', label: 'Đỉnh quá', color: 'text-amber-400' },
  wow: { emoji: '😮', label: 'Bất ngờ', color: 'text-yellow-300' },
  haha: { emoji: '😂', label: 'Haha', color: 'text-amber-300' }
};

const FEELING_OPTIONS = [
  '🔥 đang kéo Follow thật',
  '🚀 vừa cắn đề xuất FYP',
  '📺 chuẩn bị lên Livestream',
  '🤝 tìm đội tương tác chéo',
  '✨ đang chia sẻ kinh nghiệm'
];

const INITIAL_POSTS: CommunityPostItem[] = [];

// Bộ lọc nghiêm cấm dán đường link ngoài (TikTok, Facebook, YouTube, website...) trong bài viết, bình luận & nhắn tin
const SOCIAL_LINK_REGEX =
  /(?:https?:\/\/|www\.|tiktok\s*\.\s*com|vm\s*\.\s*tiktok|vt\s*\.\s*tiktok|facebook\s*\.\s*com|fb\s*\.\s*com|fb\s*\.\s*watch|youtube\s*\.\s*com|youtu\s*\.\s*be|instagram\s*\.\s*com|instagr\s*\.\s*am|zalo\s*\.\s*me|t\s*\.\s*me|bit\s*\.\s*ly|tinyurl\s*\.\s*com|linktr\s*\.\s*ee|goo\s*\.\s*gl|shopee\s*\.\s*vn|lazada\s*\.\s*vn)/i;

const GENERIC_DOMAIN_REGEX =
  /\b[a-z0-9][a-z0-9-]{1,}\s*\.\s*(?:com|vn|net|org|io|me|co|tv|gg|xyz|shop|link|site|online|app|live|info|ly|be|watch)(?:\/[^\s]*)?\b/i;

const containsExternalLink = (text: string): boolean => {
  if (!text) return false;
  return SOCIAL_LINK_REGEX.test(text) || GENERIC_DOMAIN_REGEX.test(text);
};

const BLOCKED_LINK_MESSAGE =
  '🚫 Không được phép dán đường link TikTok, Facebook, YouTube hoặc link ngoài tại Cộng Đồng! Vui lòng chỉ chia sẻ chữ & ảnh — mọi chiến dịch kéo Follow/Tim/Live hãy tạo tại mục "Tạo Chiến Dịch".';

export const CommunityScreen: React.FC<{ darkMode: boolean }> = () => {
  const {
    user,
    openKycModal,
    showToast,
    openShareModal,
    friends,
    chatConversations,
    activeChatUser,
    openChatWithUser,
    closeChat,
    toggleFriendship,
    sendChatMessage,
    isGrowthPackagesHidden,
    isKocEscrowKycHidden
  } = useTikTokApp();

  const [activeTag, setActiveTag] = useState<string>('Tất cả');
  const [feedSort, setFeedSort] = useState<'latest' | 'popular' | 'friends'>('latest');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [posts, setPosts] = useState<CommunityPostItem[]>(INITIAL_POSTS);
  const [stories, setStories] = useState<StoryItem[]>([]);
  const [viewingStory, setViewingStory] = useState<StoryItem | null>(null);
  const [newContent, setNewContent] = useState<string>('');
  const [selectedTag, setSelectedTag] = useState<string>('Thuật toán FYP');
  const [selectedFeeling, setSelectedFeeling] = useState<string>('');
  const [showFeelingPicker, setShowFeelingPicker] = useState<boolean>(false);
  const [showTagPicker, setShowTagPicker] = useState<boolean>(false);
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [expandedComments, setExpandedComments] = useState<Record<string, boolean>>({});
  const [reactionPickerPostId, setReactionPickerPostId] = useState<string | null>(null);
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});
  const [chatInputText, setChatInputText] = useState<string>('');
  const [savedPostIds, setSavedPostIds] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const storyFileInputRef = useRef<HTMLInputElement>(null);

  const isUserKycVerified = user.kycStatus === 'verified';
  const canAutoPublish = isKocEscrowKycHidden || isUserKycVerified;

  const tags = isKocEscrowKycHidden
    ? ['Tất cả', 'Thuật toán FYP', 'Tương Tác Chéo', 'Bí quyết Hook 3s', 'Mắt Xem Live', 'Chiến Dịch']
    : ['Tất cả', 'Thuật toán FYP', 'Kinh nghiệm Booking', 'Bí quyết Hook 3s', 'Mắt Xem Live', 'Chiến Dịch'];

  // Handle local image upload (STRICTLY IMAGES ONLY)
  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      showToast('⚠️ Hệ thống chỉ hỗ trợ tải ảnh (PNG/JPG/WebP). Nghiêm cấm tải video!');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      showToast('⚠️ Ảnh vượt quá kích thước cho phép (tối đa 5MB). Vui lòng chọn ảnh khác!');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      if (typeof event.target?.result === 'string') {
        setUploadedImage(event.target.result);
        showToast('📸 Đã đính kèm ảnh thành công!');
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  // Handle Story photo upload (Facebook Stories style)
  const handleStoryFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('⚠️ Tin 24h chỉ hỗ trợ tải ảnh (PNG/JPG/WebP)!');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      showToast('⚠️ Ảnh vượt quá 5MB, vui lòng chọn ảnh nhẹ hơn!');
      return;
    }
    const reader = new FileReader();
    reader.onload = (event) => {
      if (typeof event.target?.result === 'string') {
        const newStory: StoryItem = {
          id: `story_${Date.now()}`,
          authorName: user.name,
          authorAvatar: user.avatar,
          image: event.target.result,
          caption: selectedFeeling || 'Chia sẻ khoảnh khắc xây kênh cùng cộng đồng AVA FOLLOW!',
          time: 'Vừa xong',
          gradient: 'from-[#1877F2] via-purple-600 to-rose-500'
        };
        setStories((prev) => [newStory, ...prev]);
        showToast('✨ Đã đăng Tin 24h mới lên đầu Bảng Tin!');
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSelectPresetImage = (url: string, label: string) => {
    setUploadedImage(url);
    showToast(`✓ Đã đính kèm ảnh: ${label}`);
  };

  const handleCreatePost = () => {
    if (!newContent.trim() && !uploadedImage) return;
    if (containsExternalLink(newContent)) {
      showToast(BLOCKED_LINK_MESSAGE);
      return;
    }

    const newPost: CommunityPostItem = {
      id: `post_${Date.now()}`,
      author: {
        name: user.name,
        handle: user.tiktokHandle || user.tiktokConnected || '@creator',
        role: `${user.rankLevel}`,
        avatar: user.avatar,
        verified: canAutoPublish,
        isKycVerified: isUserKycVerified
      },
      time: canAutoPublish ? 'Vừa xong' : 'Đang chờ duyệt',
      tag: selectedTag,
      feeling: selectedFeeling || undefined,
      content: newContent.trim(),
      image: uploadedImage || undefined,
      likes: canAutoPublish ? 1 : 0,
      commentsCount: 0,
      shares: 0,
      isLiked: canAutoPublish,
      userReaction: canAutoPublish ? 'like' : undefined,
      commentsList: [],
      status: canAutoPublish ? 'published' : 'pending_approval'
    };

    setPosts((prev) => [newPost, ...prev]);
    setNewContent('');
    setUploadedImage(null);
    setSelectedFeeling('');
    setShowFeelingPicker(false);
    setShowTagPicker(false);

    if (canAutoPublish) {
      showToast('🎉 Đã đăng bài viết công khai lên Bảng Tin Cộng Đồng!');
    } else {
      showToast('🛡️ Bài viết đã gửi phê duyệt! Hoàn tất KYC để bài đăng hiển thị tức thì.');
    }
  };

  const handleReactPost = (postId: string, reaction: ReactionType) => {
    setPosts((prev) =>
      prev.map((p) => {
        if (p.id !== postId) return p;
        const isSameReaction = p.isLiked && p.userReaction === reaction;
        if (isSameReaction) {
          return { ...p, likes: Math.max(0, p.likes - 1), isLiked: false, userReaction: undefined };
        }
        return {
          ...p,
          likes: p.isLiked ? p.likes : p.likes + 1,
          isLiked: true,
          userReaction: reaction
        };
      })
    );
    setReactionPickerPostId(null);
  };

  const handleAddComment = (postId: string) => {
    const text = commentInputs[postId]?.trim();
    if (!text) return;
    if (containsExternalLink(text)) {
      showToast(BLOCKED_LINK_MESSAGE);
      return;
    }

    const newCmt: CommentItem = {
      id: `c_${Date.now()}`,
      authorName: user.name,
      authorHandle: user.tiktokHandle || user.tiktokConnected || '@ban',
      authorAvatar: user.avatar,
      content: text,
      time: 'Vừa xong'
    };

    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? { ...p, commentsCount: p.commentsCount + 1, commentsList: [...p.commentsList, newCmt] }
          : p
      )
    );

    setCommentInputs((prev) => ({ ...prev, [postId]: '' }));
    setExpandedComments((prev) => ({ ...prev, [postId]: true }));
    showToast('✓ Đã gửi bình luận!');
  };

  const handleToggleSavePost = (postId: string) => {
    setSavedPostIds((prev) => {
      const exists = prev.includes(postId);
      showToast(exists ? 'Đã bỏ lưu bài viết' : '🔖 Đã lưu bài viết vào bộ sưu tập cá nhân');
      return exists ? prev.filter((id) => id !== postId) : [...prev, postId];
    });
  };

  const handleSendChat = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!chatInputText.trim() || !activeChatUser) return;
    if (containsExternalLink(chatInputText)) {
      showToast(BLOCKED_LINK_MESSAGE);
      return;
    }
    sendChatMessage(activeChatUser.handle, chatInputText.trim());
    setChatInputText('');
  };

  const displayFirstName =
    (user.name || 'Creator')
      .replace(/\s*\([^)]*\)\s*/g, '')
      .trim()
      .split(/\s+/)
      .slice(-1)[0] || 'Creator';
  const postHasBlockedLink = containsExternalLink(newContent);
  const chatHasBlockedLink = containsExternalLink(chatInputText);

  const friendHandles = new Set(friends.filter((f) => f.status === 'friends').map((f) => f.handle));

  const filteredPosts = posts
    .filter((p) => (activeTag === 'Tất cả' ? true : p.tag === activeTag))
    .filter((p) => (feedSort === 'friends' ? friendHandles.has(p.author.handle) : true))
    .filter((p) => {
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        p.content.toLowerCase().includes(q) ||
        p.author.name.toLowerCase().includes(q) ||
        p.tag.toLowerCase().includes(q)
      );
    })
    .sort((a, b) => (feedSort === 'popular' ? b.likes + b.commentsCount - (a.likes + a.commentsCount) : 0));

  const onlineFriends = friends.filter((f) => f.isOnline);
  const currentChatMessages = activeChatUser ? chatConversations[activeChatUser.handle] || [] : [];

  const highlightGuides = [
    {
      id: 'hl_follow',
      title: 'Hội Follow Chéo',
      subtitle: '100% người thật',
      icon: Users,
      gradient: 'from-[#1877F2] via-blue-600 to-indigo-700',
      tag: 'Tương Tác Chéo'
    },
    {
      id: 'hl_live',
      title: 'Đẩy Mắt Live',
      subtitle: 'Giữ chân 3–10 phút',
      icon: Radio,
      gradient: 'from-rose-600 via-pink-600 to-purple-700',
      tag: 'Mắt Xem Live'
    },
    {
      id: 'hl_fyp',
      title: 'Cắn Đề Xuất FYP',
      subtitle: 'Bí quyết Hook 3s',
      icon: Flame,
      gradient: 'from-amber-500 via-orange-600 to-rose-600',
      tag: 'Thuật toán FYP'
    }
  ];

  return (
    <div className="max-w-[1380px] mx-auto pb-20 space-y-5">
      {/* TOP FACEBOOK-STYLE GLASS BAR */}
      <div className="sticky top-0 z-20 -mx-1 px-4 py-3 rounded-2xl bg-[#111625]/92 backdrop-blur-xl border border-white/10 shadow-[0_12px_40px_rgba(0,0,0,0.45)] flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#1877F2] via-[#2E89FF] to-[#00C6FF] flex items-center justify-center text-white shadow-lg shadow-blue-600/35 shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-sm sm:text-base font-black text-white font-display tracking-tight truncate">
                Cộng Đồng Creator AVA
              </h1>
              <span className="px-2 py-0.5 rounded-full bg-[#1877F2]/20 border border-[#2E89FF]/40 text-[#60A5FA] text-[10px] font-mono font-bold">
                SOCIAL FEED
              </span>
            </div>
            <p className="text-[11px] text-slate-400 truncate">
              Giao lưu chia sẻ kinh nghiệm • Kết bạn tương tác chéo • Nhắn tin trực tiếp 24/7
            </p>
          </div>
        </div>

        {/* Center Facebook Search + Feed Tabs */}
        <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
          <div className="relative flex-1 sm:w-56">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm bài viết, creator..."
              className="w-full pl-8 pr-3 py-2 rounded-full bg-[#1C2233] border border-white/10 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-[#2E89FF] transition-colors"
            />
          </div>

          <div className="flex items-center p-1 rounded-full bg-[#1C2233] border border-white/10 text-[11px] font-bold">
            {(
              [
                { id: 'latest', label: 'Mới nhất' },
                { id: 'popular', label: 'Nổi bật' },
                { id: 'friends', label: 'Bạn bè' }
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFeedSort(tab.id)}
                className={`px-3 py-1 rounded-full transition-all cursor-pointer ${
                  feedSort === tab.id
                    ? 'bg-[#1877F2] text-white shadow-md shadow-blue-600/30'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {!isKocEscrowKycHidden && (
            <button
              type="button"
              onClick={isUserKycVerified ? undefined : openKycModal}
              className={`px-3 py-1.5 rounded-full text-[10px] font-mono font-bold border flex items-center gap-1.5 shrink-0 ${
                isUserKycVerified
                  ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                  : 'bg-amber-500/15 border-amber-500/40 text-amber-300 hover:bg-amber-500/25 cursor-pointer'
              }`}
            >
              {isUserKycVerified ? <ShieldCheck className="w-3.5 h-3.5" /> : <ShieldAlert className="w-3.5 h-3.5" />}
              <span>{isUserKycVerified ? 'Đã KYC' : 'KYC Ngay'}</span>
            </button>
          )}
        </div>
      </div>

      {/* 3-COLUMN FACEBOOK LAYOUT */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* ============================================================ */}
        {/* LEFT RAIL (Desktop): Facebook Profile Card + Shortcuts       */}
        {/* ============================================================ */}
        <aside className="hidden xl:block xl:col-span-3 sticky top-20 space-y-4">
          {/* Mini Profile Cover Card */}
          <div className="rounded-3xl bg-[#131826] border border-white/10 overflow-hidden shadow-xl">
            <div className="h-16 bg-gradient-to-r from-[#1877F2] via-indigo-600 to-purple-700 relative">
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.22),transparent_60%)]" />
            </div>
            <div className="px-4 pb-4 -mt-8 space-y-3">
              <div className="flex items-end justify-between gap-2">
                <div className="relative">
                  <img
                    src={user.avatar}
                    alt={user.name}
                    className="w-16 h-16 rounded-full object-cover ring-4 ring-[#131826] shadow-xl"
                  />
                  <span className="absolute bottom-1 right-1 w-3.5 h-3.5 rounded-full bg-emerald-500 ring-2 ring-[#131826]" />
                </div>
                <span className="px-2.5 py-1 rounded-full bg-white/10 border border-white/10 text-[10px] font-mono font-bold text-amber-300">
                  {user.rankLevel}
                </span>
              </div>

              <div>
                <div className="font-black text-white text-sm flex items-center gap-1.5">
                  <span className="truncate">{user.name}</span>
                  <CheckCircle2 className="w-4 h-4 text-[#2E89FF] shrink-0" />
                </div>
                <div className="text-[11px] text-slate-400 font-mono truncate">
                  {user.tiktokHandle || user.tiktokConnected || user.email || '@creator'}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/10 text-center">
                <div className="p-2 rounded-2xl bg-black/35 border border-white/5">
                  <div className="text-sm font-black text-amber-400 font-mono">
                    {(user.avaliveCoins || 0).toLocaleString()}
                  </div>
                  <div className="text-[10px] text-slate-400 font-mono">Xu Hiện Có</div>
                </div>
                <div className="p-2 rounded-2xl bg-black/35 border border-white/5">
                  <div className="text-sm font-black text-cyan-300 font-mono">
                    {friends.filter((f) => f.status === 'friends').length}
                  </div>
                  <div className="text-[10px] text-slate-400 font-mono">Bạn Bè</div>
                </div>
              </div>
            </div>
          </div>

          {/* Facebook-style Left Shortcuts */}
          <div className="p-3.5 rounded-3xl bg-[#131826] border border-white/10 shadow-xl space-y-1">
            <div className="px-2.5 py-1.5 text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400">
              Lối Tắt Bảng Tin
            </div>
            {[
              { label: 'Bảng Tin Chính', icon: Compass, color: 'text-[#2E89FF] bg-[#1877F2]/15', action: () => { setActiveTag('Tất cả'); setFeedSort('latest'); } },
              { label: 'Bài Viết Nổi Bật', icon: Flame, color: 'text-amber-400 bg-amber-500/15', action: () => setFeedSort('popular') },
              { label: 'Bạn Bè Cộng Đồng', icon: Users, color: 'text-emerald-400 bg-emerald-500/15', action: () => setFeedSort('friends') },
              { label: 'Hội Đẩy Mắt Live', icon: Radio, color: 'text-rose-400 bg-rose-500/15', action: () => setActiveTag('Mắt Xem Live') },
              { label: `Đã Lưu (${savedPostIds.length})`, icon: Bookmark, color: 'text-purple-400 bg-purple-500/15', action: () => showToast(`🔖 Bạn đang lưu ${savedPostIds.length} bài viết yêu thích.`) }
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={item.action}
                  className="w-full flex items-center gap-3 px-2.5 py-2.5 rounded-2xl hover:bg-white/[0.06] text-left transition-colors cursor-pointer group"
                >
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${item.color} group-hover:scale-105 transition-transform`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className="text-xs font-bold text-slate-200 group-hover:text-white truncate">
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </aside>

        {/* ============================================================ */}
        {/* CENTER COLUMN: Stories Strip + FB Composer + Rich Feed       */}
        {/* ============================================================ */}
        <div className="xl:col-span-6 space-y-4">
          {/* 1. FACEBOOK STORIES / TIN 24H STRIP */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <input
              type="file"
              ref={storyFileInputRef}
              accept="image/*"
              onChange={handleStoryFileChange}
              className="hidden"
            />

            {/* Create Story Card (Authentic Facebook Style) */}
            <button
              type="button"
              onClick={() => storyFileInputRef.current?.click()}
              className="group relative h-44 rounded-2xl overflow-hidden bg-[#131826] border border-white/10 hover:border-[#2E89FF]/60 shadow-lg flex flex-col transition-all cursor-pointer text-left"
            >
              <div className="h-[68%] w-full overflow-hidden relative">
                <img
                  src={user.avatar}
                  alt={user.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#131826] via-transparent to-transparent" />
              </div>
              <div className="flex-1 bg-[#181F31] relative flex flex-col items-center justify-end pb-2.5 px-2">
                <div className="absolute -top-4 w-8 h-8 rounded-full bg-[#1877F2] ring-4 ring-[#181F31] flex items-center justify-center text-white shadow-md group-hover:scale-110 transition-transform">
                  <Plus className="w-4 h-4 stroke-[3]" />
                </div>
                <span className="text-[11px] font-black text-white text-center leading-tight">
                  Tạo Tin 24h
                </span>
              </div>
            </button>

            {/* User Uploaded Stories (if any) */}
            {stories.slice(0, 3).map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setViewingStory(st)}
                className="group relative h-44 rounded-2xl overflow-hidden border border-[#2E89FF]/50 shadow-lg cursor-pointer text-left"
              >
                <img
                  src={st.image}
                  alt={st.authorName}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-black/30" />
                <img
                  src={st.authorAvatar}
                  alt=""
                  className="w-9 h-9 rounded-full object-cover ring-2 ring-[#2E89FF] absolute top-2.5 left-2.5 shadow-lg"
                />
                <div className="absolute bottom-2.5 inset-x-2.5">
                  <div className="text-[11px] font-black text-white truncate">{st.authorName}</div>
                  <div className="text-[9px] text-slate-300 truncate">{st.time}</div>
                </div>
              </button>
            ))}

            {/* Community Highlight Story Cards (fill up to 3 remaining slots) */}
            {highlightGuides.slice(0, Math.max(0, 3 - stories.length)).map((hl) => {
              const Icon = hl.icon;
              return (
                <button
                  key={hl.id}
                  type="button"
                  onClick={() => {
                    setActiveTag(hl.tag);
                    showToast(`✨ Đang lọc chủ đề #${hl.tag}`);
                  }}
                  className={`group relative h-44 rounded-2xl overflow-hidden bg-gradient-to-br ${hl.gradient} p-3 flex flex-col justify-between shadow-lg border border-white/15 hover:scale-[1.02] transition-all cursor-pointer text-left`}
                >
                  <div className="absolute -right-6 -top-6 w-24 h-24 rounded-full bg-white/15 blur-xl pointer-events-none" />
                  <div className="w-9 h-9 rounded-full bg-black/30 backdrop-blur-md border border-white/25 flex items-center justify-center text-white relative z-10">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="relative z-10">
                    <div className="text-xs font-black text-white leading-snug">{hl.title}</div>
                    <div className="text-[10px] text-white/80 font-mono mt-0.5">{hl.subtitle}</div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* 2. AUTHENTIC FACEBOOK COMPOSER CARD */}
          <div className="p-4 sm:p-5 rounded-3xl bg-[#131826] border border-white/10 shadow-2xl space-y-3.5">
            <div className="flex items-start gap-3">
              <div className="relative shrink-0">
                <img
                  src={user.avatar}
                  alt=""
                  className="w-11 h-11 rounded-full object-cover ring-2 ring-[#2E89FF]/60"
                />
                <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 ring-2 ring-[#131826]" />
              </div>

              <div className="flex-1 min-w-0 space-y-2">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="font-black text-white text-xs sm:text-sm">{user.name}</span>
                  {selectedFeeling && (
                    <span className="text-[11px] text-amber-300 font-medium">
                      — {selectedFeeling}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-[10px] text-slate-300 font-mono">
                    <Globe className="w-2.5 h-2.5 text-[#2E89FF]" /> Công khai
                  </span>
                </div>

                <textarea
                  rows={newContent || uploadedImage ? 3 : 2}
                  value={newContent}
                  onChange={(e) => setNewContent(e.target.value)}
                  placeholder={`Bạn đang nghĩ gì thế, ${displayFirstName}? Chia sẻ kinh nghiệm xây kênh, ảnh thành tích hoặc trò chuyện cùng cộng đồng (chỉ chữ & ảnh, không dán link ngoài)...`}
                  className={`w-full px-4 py-3 rounded-2xl bg-[#1C2233] hover:bg-[#21283C] focus:bg-[#191F30] border text-white placeholder-slate-400 focus:outline-none text-xs sm:text-sm leading-relaxed resize-none transition-colors ${
                    postHasBlockedLink ? 'border-rose-500 focus:border-rose-400' : 'border-white/10 focus:border-[#2E89FF]'
                  }`}
                />
                {postHasBlockedLink && (
                  <div className="px-3 py-2 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-[11px] font-medium flex items-start gap-2 animate-in fade-in">
                    <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                    <span>
                      Hệ thống đã phát hiện <strong>đường link ngoài</strong> (TikTok / Facebook / YouTube / Website). Cộng đồng chỉ cho phép đăng <strong>chữ &amp; ảnh</strong> — vui lòng xóa đường link trước khi đăng bài!
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Feeling / Activity Picker */}
            {showFeelingPicker && (
              <div className="flex flex-wrap gap-1.5 p-2.5 rounded-2xl bg-black/35 border border-white/10 animate-in fade-in">
                {FEELING_OPTIONS.map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => {
                      setSelectedFeeling((prev) => (prev === f ? '' : f));
                      setShowFeelingPicker(false);
                    }}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors cursor-pointer ${
                      selectedFeeling === f
                        ? 'bg-[#1877F2] text-white'
                        : 'bg-white/5 hover:bg-white/10 text-slate-200 border border-white/10'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            )}

            {/* Topic Tag Picker */}
            {showTagPicker && (
              <div className="flex flex-wrap gap-1.5 p-2.5 rounded-2xl bg-black/35 border border-white/10 animate-in fade-in">
                {tags
                  .filter((t) => t !== 'Tất cả')
                  .map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => {
                        setSelectedTag(t);
                        setShowTagPicker(false);
                      }}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-colors cursor-pointer ${
                        selectedTag === t
                          ? 'bg-cyan-500/25 text-cyan-200 border border-cyan-400/50'
                          : 'bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10'
                      }`}
                    >
                      #{t}
                    </button>
                  ))}
              </div>
            )}

            {/* Smart Full Aspect-Ratio Image Preview */}
            {uploadedImage && (
              <div className="relative rounded-2xl overflow-hidden border border-[#2E89FF]/40 bg-black/70 flex items-center justify-center p-2">
                <img
                  src={uploadedImage}
                  alt="Preview"
                  className="w-auto h-auto max-h-[520px] max-w-full object-contain rounded-xl shadow-2xl mx-auto"
                />
                <button
                  type="button"
                  onClick={() => setUploadedImage(null)}
                  className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/80 hover:bg-rose-600 text-white flex items-center justify-center transition-colors shadow-lg cursor-pointer"
                  title="Gỡ ảnh"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* Classic Facebook Action Row */}
            <input
              type="file"
              ref={fileInputRef}
              accept="image/*"
              onChange={handleImageFileChange}
              className="hidden"
            />
            <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1 sm:gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3 py-2 rounded-xl hover:bg-white/[0.07] text-emerald-400 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <ImageIcon className="w-4 h-4" />
                  <span>Ảnh</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowFeelingPicker((v) => !v);
                    setShowTagPicker(false);
                  }}
                  className="px-3 py-2 rounded-xl hover:bg-white/[0.07] text-amber-400 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Smile className="w-4 h-4" />
                  <span>Cảm xúc</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowTagPicker((v) => !v);
                    setShowFeelingPicker(false);
                  }}
                  className="px-3 py-2 rounded-xl hover:bg-white/[0.07] text-cyan-400 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Hash className="w-4 h-4" />
                  <span>{selectedTag}</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleSelectPresetImage(
                      'https://images.unsplash.com/photo-1611162617213-7d7a39e9b1d7?w=800&auto=format&fit=crop&q=80',
                      'Ảnh Tăng Follow'
                    )
                  }
                  className="hidden sm:flex px-2.5 py-2 rounded-xl hover:bg-white/[0.07] text-slate-300 text-xs font-bold items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5 text-pink-400" />
                  <span>Ảnh mẫu</span>
                </button>
              </div>

              <div className="flex items-center gap-2 ml-auto">
                {!canAutoPublish && (
                  <span className="text-[10px] text-amber-300 font-mono flex items-center gap-1">
                    <Clock className="w-3 h-3" /> Chờ duyệt
                  </span>
                )}
                <button
                  type="button"
                  onClick={handleCreatePost}
                  disabled={(!newContent.trim() && !uploadedImage) || postHasBlockedLink}
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-[#1877F2] to-[#2E89FF] hover:brightness-110 disabled:opacity-40 text-white font-black text-xs flex items-center gap-1.5 shadow-lg shadow-blue-600/30 transition-all cursor-pointer active:scale-95"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Đăng Bài</span>
                </button>
              </div>
            </div>
          </div>

          {/* 3. TOPIC PILLS BAR */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs no-scrollbar">
            {tags.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setActiveTag(t)}
                className={`px-3.5 py-1.5 rounded-full font-bold whitespace-nowrap transition-all cursor-pointer ${
                  activeTag === t
                    ? 'bg-[#1877F2] text-white shadow-md shadow-blue-600/30'
                    : 'bg-[#131826] border border-white/10 text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                {t === 'Tất cả' ? 'Tất cả bài viết' : `#${t}`}
              </button>
            ))}
          </div>

          {/* 4. FACEBOOK POST FEED */}
          <div className="space-y-4">
            {filteredPosts.length === 0 ? (
              <div className="p-8 sm:p-10 text-center bg-[#131826] border border-white/10 rounded-3xl space-y-4 shadow-xl">
                <div className="w-16 h-16 mx-auto rounded-full bg-gradient-to-br from-[#1877F2]/25 to-purple-500/20 border border-[#2E89FF]/40 flex items-center justify-center text-[#60A5FA] shadow-lg">
                  <Sparkles className="w-7 h-7" />
                </div>
                <div className="space-y-1.5">
                  <h4 className="text-base font-black text-white font-display">
                    Bảng Tin Cộng Đồng Đang Chờ Bài Viết Đầu Tiên Của Bạn!
                  </h4>
                  <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
                    Hãy đăng ảnh kênh TikTok / Facebook / YouTube, chia sẻ bí quyết lên xu hướng FYP hoặc rủ cộng đồng kết bạn Follow chéo, xem Live chéo ngay phía trên.
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setNewContent('👋 Xin chào cộng đồng AVA! Mình đang xây kênh mới, rất vui được kết bạn giao lưu Follow chéo & tương tác thật cùng mọi người nhé! 🔥');
                      setSelectedTag(isKocEscrowKycHidden ? 'Tương Tác Chéo' : 'Thuật toán FYP');
                      setSelectedFeeling('🤝 tìm đội tương tác chéo');
                    }}
                    className="px-4 py-2 rounded-full bg-[#1877F2] hover:bg-[#166FE5] text-white font-bold text-xs shadow-md shadow-blue-600/30 transition-all cursor-pointer"
                  >
                    ✨ Tạo Bài Chào Hỏi Kết Bạn Ngay
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-4 py-2 rounded-full bg-white/10 hover:bg-white/15 text-slate-200 font-bold text-xs border border-white/10 transition-all cursor-pointer"
                  >
                    📸 Tải Ảnh Thành Tích
                  </button>
                </div>
              </div>
            ) : (
              filteredPosts.map((post) => {
                const isPending = post.status === 'pending_approval';
                const isExpanded = expandedComments[post.id];
                const friendRecord = friends.find((f) => f.handle === post.author.handle);
                const isFriend = friendRecord?.status === 'friends';
                const isSentInvite = friendRecord?.status === 'pending';
                const isSelf = post.author.handle === (user.tiktokHandle || user.tiktokConnected || '@creator');
                const activeReaction = post.userReaction ? REACTION_META[post.userReaction] : null;
                const isSaved = savedPostIds.includes(post.id);

                return (
                  <article
                    key={post.id}
                    className={`rounded-3xl bg-[#131826] border transition-all shadow-xl overflow-hidden ${
                      isPending ? 'border-amber-500/40' : 'border-white/10 hover:border-white/15'
                    }`}
                  >
                    {/* Post Header */}
                    <div className="p-4 sm:p-5 pb-3 flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="relative shrink-0">
                          <img
                            src={post.author.avatar}
                            alt=""
                            className="w-11 h-11 rounded-full object-cover ring-2 ring-[#2E89FF]/40"
                          />
                          {friendRecord?.isOnline && (
                            <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 ring-2 ring-[#131826]" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-black text-white text-sm leading-tight">
                              {post.author.name}
                            </span>
                            {post.author.verified && (
                              <CheckCircle2 className="w-3.5 h-3.5 text-[#2E89FF] shrink-0" />
                            )}
                            {!isKocEscrowKycHidden && post.author.isKycVerified && (
                              <span className="text-[9px] font-mono text-emerald-400 bg-emerald-500/15 px-1.5 py-0.5 rounded-full border border-emerald-500/30 font-bold">
                                KYC
                              </span>
                            )}
                            {post.feeling && (
                              <span className="text-xs text-slate-300 font-normal">
                                đang {post.feeling}
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-400 font-mono flex items-center gap-1.5 mt-0.5">
                            <span>{post.time}</span>
                            <span>•</span>
                            <Globe className="w-3 h-3 text-slate-400" />
                            <span className="text-[#60A5FA] font-bold">#{post.tag}</span>
                          </div>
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
                              className={`px-3 py-1.5 rounded-full text-[11px] font-bold flex items-center gap-1 transition-all cursor-pointer ${
                                isFriend
                                  ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/35'
                                  : isSentInvite
                                    ? 'bg-amber-500/15 text-amber-300 border border-amber-500/35'
                                    : 'bg-[#1877F2] hover:bg-[#166FE5] text-white shadow-md shadow-blue-600/20'
                              }`}
                            >
                              {isFriend ? (
                                <>
                                  <UserCheck className="w-3 h-3" />
                                  <span>Bạn bè</span>
                                </>
                              ) : isSentInvite ? (
                                <>
                                  <Check className="w-3 h-3" />
                                  <span>Đã mời</span>
                                </>
                              ) : (
                                <>
                                  <UserPlus className="w-3 h-3" />
                                  <span>Kết bạn</span>
                                </>
                              )}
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
                              className="p-1.5 rounded-full bg-white/10 hover:bg-[#1877F2]/30 text-slate-200 hover:text-white transition-colors cursor-pointer"
                              title="Nhắn tin trực tiếp"
                            >
                              <MessageCircle className="w-4 h-4" />
                            </button>
                          </>
                        )}

                        <button
                          type="button"
                          onClick={() => handleToggleSavePost(post.id)}
                          className={`p-1.5 rounded-full transition-colors cursor-pointer ${
                            isSaved
                              ? 'bg-amber-500/20 text-amber-300'
                              : 'hover:bg-white/10 text-slate-400 hover:text-white'
                          }`}
                          title="Lưu bài viết"
                        >
                          <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
                        </button>
                      </div>
                    </div>

                    {isPending && (
                      <div className="mx-4 sm:mx-5 mb-2 px-3 py-1.5 rounded-xl bg-amber-500/15 border border-amber-500/35 text-[11px] text-amber-200 font-mono">
                        ⏳ Bài viết đang chờ quản trị viên duyệt hiển thị công khai.
                      </div>
                    )}

                    {/* Post Body */}
                    {post.content && (
                      <p className="px-4 sm:px-5 pb-3.5 text-sm text-slate-100 leading-relaxed whitespace-pre-line font-sans">
                        {post.content}
                      </p>
                    )}

                    {/* Full-bleed Facebook Image Frame (Zero Cropping) */}
                    {post.image && (
                      <div className="bg-black/75 border-y border-white/10 flex items-center justify-center">
                        <img
                          src={post.image}
                          alt="Post media"
                          className="w-auto h-auto max-h-[600px] max-w-full object-contain mx-auto"
                          loading="lazy"
                        />
                      </div>
                    )}

                    {/* Reaction Summary Strip */}
                    <div className="px-4 sm:px-5 py-2.5 flex items-center justify-between text-xs text-slate-400">
                      <div className="flex items-center gap-1.5">
                        <span className="inline-flex items-center -space-x-1 text-sm">
                          <span>{activeReaction?.emoji || '👍'}</span>
                          {post.likes > 1 && <span>❤️</span>}
                        </span>
                        <span className="font-medium">{post.likes}</span>
                      </div>
                      <div className="flex items-center gap-3 text-[11px]">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedComments((prev) => ({ ...prev, [post.id]: !prev[post.id] }))
                          }
                          className="hover:underline cursor-pointer"
                        >
                          {post.commentsCount} bình luận
                        </button>
                        <span>{post.shares} lượt chia sẻ</span>
                      </div>
                    </div>

                    {/* Facebook 3-Column Action Bar with Multi-Reaction Picker */}
                    <div className="mx-4 sm:mx-5 py-1 border-t border-white/10 grid grid-cols-3 gap-1 relative">
                      {reactionPickerPostId === post.id && (
                        <div className="absolute -top-12 left-2 z-20 px-2.5 py-1.5 rounded-full bg-[#1F2638] border border-white/15 shadow-2xl flex items-center gap-2 animate-in fade-in zoom-in-95 duration-150">
                          {(Object.keys(REACTION_META) as ReactionType[]).map((rKey) => (
                            <button
                              key={rKey}
                              type="button"
                              onClick={() => handleReactPost(post.id, rKey)}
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
                        onClick={() => handleReactPost(post.id, post.userReaction || 'like')}
                        onMouseEnter={() => setReactionPickerPostId(post.id)}
                        onMouseLeave={() => setTimeout(() => setReactionPickerPostId((cur) => (cur === post.id ? null : cur)), 1400)}
                        className={`py-2 rounded-xl hover:bg-white/[0.06] text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                          activeReaction ? activeReaction.color : 'text-slate-300'
                        }`}
                      >
                        {activeReaction ? (
                          <span className="text-sm leading-none">{activeReaction.emoji}</span>
                        ) : (
                          <ThumbsUp className="w-4 h-4" />
                        )}
                        <span>{activeReaction ? activeReaction.label : 'Thích'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setExpandedComments((prev) => ({ ...prev, [post.id]: !prev[post.id] }))
                        }
                        className="py-2 rounded-xl hover:bg-white/[0.06] text-slate-300 hover:text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                      >
                        <MessageSquare className="w-4 h-4" />
                        <span>Bình luận</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          openShareModal({
                            targetUrl: `https://avafollowpro.vercel.app/community/${post.id}`,
                            title: post.content.slice(0, 60) || 'Bài viết cộng đồng AVA FOLLOW'
                          })
                        }
                        className="py-2 rounded-xl hover:bg-white/[0.06] text-slate-300 hover:text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                      >
                        <Share2 className="w-4 h-4" />
                        <span>Chia sẻ</span>
                      </button>
                    </div>

                    {/* Facebook Threaded Comments */}
                    {isExpanded && (
                      <div className="px-4 sm:px-5 pb-4 pt-3 border-t border-white/10 bg-black/20 space-y-3">
                        {post.commentsList.length > 0 && (
                          <div className="space-y-2.5">
                            {post.commentsList.map((c) => (
                              <div key={c.id} className="flex items-start gap-2.5">
                                <img
                                  src={c.authorAvatar}
                                  alt=""
                                  className="w-8 h-8 rounded-full object-cover shrink-0 mt-0.5"
                                />
                                <div className="max-w-[88%]">
                                  <div className="px-3.5 py-2 rounded-2xl bg-[#1E2538] border border-white/5 text-xs">
                                    <div className="font-bold text-white text-[11px]">{c.authorName}</div>
                                    <p className="text-slate-200 leading-snug mt-0.5">{c.content}</p>
                                  </div>
                                  <div className="text-[10px] text-slate-500 font-mono pl-3 mt-1">
                                    {c.time}
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}

                        <div className="space-y-1.5">
                          <div className="flex items-center gap-2">
                            <img
                              src={user.avatar}
                              alt=""
                              className="w-8 h-8 rounded-full object-cover shrink-0"
                            />
                            <div
                              className={`flex-1 flex items-center gap-1.5 bg-[#1C2233] border rounded-full px-3.5 py-1.5 ${
                                containsExternalLink(commentInputs[post.id] || '')
                                  ? 'border-rose-500'
                                  : 'border-white/10 focus-within:border-[#2E89FF]'
                              }`}
                            >
                              <input
                                type="text"
                                value={commentInputs[post.id] || ''}
                                onChange={(e) =>
                                  setCommentInputs({ ...commentInputs, [post.id]: e.target.value })
                                }
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') handleAddComment(post.id);
                                }}
                                placeholder="Viết bình luận công khai (chỉ chữ, không dán link ngoài)..."
                                className="flex-1 bg-transparent text-white placeholder-slate-400 text-xs focus:outline-none"
                              />
                              <button
                                type="button"
                                onClick={() => handleAddComment(post.id)}
                                disabled={containsExternalLink(commentInputs[post.id] || '')}
                                className="p-1.5 rounded-full text-[#2E89FF] hover:bg-[#1877F2]/20 disabled:opacity-40 transition-colors cursor-pointer"
                              >
                                <Send className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                          {containsExternalLink(commentInputs[post.id] || '') && (
                            <p className="pl-10 text-[10px] text-rose-400 font-medium">
                              🚫 Bình luận không được chứa đường link TikTok, Facebook, YouTube hoặc website ngoài.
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

        {/* ============================================================ */}
        {/* RIGHT RAIL: Facebook Contacts / Online Friends + Rules       */}
        {/* ============================================================ */}
        <aside className="xl:col-span-3 sticky top-20 space-y-4">
          {/* Contacts / Bạn Bè Trực Tuyến */}
          <div className="p-4 sm:p-5 rounded-3xl bg-[#131826] border border-white/10 shadow-xl space-y-3.5">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-200 text-xs uppercase font-mono tracking-wider flex items-center gap-2">
                <Users className="w-4 h-4 text-emerald-400" />
                <span>Người Liên Hệ ({onlineFriends.length})</span>
              </h3>
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[10px] font-mono font-bold flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Online
              </span>
            </div>

            {friends.length === 0 ? (
              <div className="p-4 rounded-2xl bg-black/30 border border-white/5 text-center space-y-2">
                <div className="w-10 h-10 rounded-full bg-[#1877F2]/15 text-[#60A5FA] flex items-center justify-center mx-auto">
                  <UserPlus className="w-5 h-5" />
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Chưa có bạn bè nào trực tuyến. Đăng bài viết đầu tiên để kết nối &amp; nhắn tin Messenger cùng cộng đồng Creator!
                </p>
              </div>
            ) : (
              <div className="space-y-1.5 max-h-80 overflow-y-auto pr-1">
                {friends.map((friend) => (
                  <div
                    key={friend.id}
                    className="p-2 rounded-2xl hover:bg-white/[0.06] flex items-center justify-between gap-2.5 transition-colors"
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
                          className="w-9 h-9 rounded-full object-cover ring-1 ring-white/15"
                        />
                        <span
                          className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full ring-2 ring-[#131826] ${
                            friend.isOnline ? 'bg-emerald-500' : 'bg-slate-500'
                          }`}
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="text-white text-xs font-bold truncate flex items-center gap-1">
                          <span>{friend.name}</span>
                          {friend.status === 'friends' && (
                            <CheckCircle2 className="w-3 h-3 text-[#2E89FF] shrink-0" />
                          )}
                        </div>
                        <div className="text-[10px] text-slate-400 font-mono truncate">
                          {friend.role} • {(friend.tiktokFollowers ?? 0).toLocaleString()} FL
                        </div>
                      </div>
                    </button>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openChatWithUser(friend)}
                        className="p-1.5 rounded-full bg-[#1877F2]/20 hover:bg-[#1877F2] text-[#60A5FA] hover:text-white transition-colors cursor-pointer"
                        title="Nhắn tin Messenger"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleFriendship(friend.handle, friend.name, friend.avatar, friend.role)}
                        className={`p-1.5 rounded-full transition-colors cursor-pointer ${
                          friend.status === 'friends'
                            ? 'bg-emerald-500/20 text-emerald-400 hover:bg-rose-500/20 hover:text-rose-400'
                            : friend.status === 'pending'
                              ? 'bg-amber-500/20 text-amber-300'
                              : 'bg-white/10 hover:bg-[#1877F2] text-white'
                        }`}
                        title={
                          friend.status === 'friends'
                            ? 'Đã là bạn bè'
                            : friend.status === 'pending'
                              ? 'Đã gửi lời mời'
                              : 'Kết bạn'
                        }
                      >
                        {friend.status === 'friends' ? (
                          <UserCheck className="w-3.5 h-3.5" />
                        ) : friend.status === 'pending' ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <UserPlus className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Community Guidelines Card */}
          <div className="p-5 rounded-3xl bg-gradient-to-br from-[#131826] via-[#151D33] to-[#111625] border border-[#2E89FF]/25 shadow-xl space-y-3">
            <h4 className="font-black text-white text-xs uppercase font-mono flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-[#2E89FF]" />
              <span>Văn Hóa Cộng Đồng Văn Minh</span>
            </h4>
            <ul className="text-xs text-slate-300 space-y-2 leading-relaxed">
              <li className="flex items-start gap-2">
                <ShieldAlert className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
                <span>
                  <strong className="text-rose-300">Chỉ trao đổi chữ &amp; tải ảnh:</strong> Nghiêm cấm dán đường link TikTok, Facebook, YouTube hay link ngoài trong bài viết, bình luận và tin nhắn.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <Award className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  Chia sẻ kinh nghiệm xây kênh, ảnh thành tích tăng trưởng &amp; bí quyết lên xu hướng FYP cùng cộng đồng.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <Heart className="w-3.5 h-3.5 text-pink-400 shrink-0 mt-0.5" />
                <span>
                  Muốn chạy Follow chéo, Thả tim chéo hay Xem Live chéo? Hãy tạo chiến dịch minh bạch tại mục <strong className="text-white">Tạo Chiến Dịch</strong> để cả hai bên đều được hệ thống đối soát &amp; cộng Xu chuẩn!
                </span>
              </li>
            </ul>
          </div>
        </aside>
      </div>

      {/* STORY LIGHTBOX MODAL */}
      {viewingStory && (
        <div
          onClick={() => setViewingStory(null)}
          className="fixed inset-0 z-[130] bg-black/90 backdrop-blur-xl flex items-center justify-center p-4 animate-in fade-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl overflow-hidden bg-[#131826] border border-white/15 shadow-2xl relative"
          >
            <div className="p-3.5 flex items-center justify-between bg-gradient-to-b from-black/80 to-transparent absolute top-0 inset-x-0 z-10">
              <div className="flex items-center gap-2.5">
                <img
                  src={viewingStory.authorAvatar}
                  alt=""
                  className="w-9 h-9 rounded-full object-cover ring-2 ring-[#2E89FF]"
                />
                <div>
                  <div className="text-xs font-black text-white">{viewingStory.authorName}</div>
                  <div className="text-[10px] text-slate-300 font-mono">{viewingStory.time}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setViewingStory(null)}
                className="w-8 h-8 rounded-full bg-black/60 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <img
              src={viewingStory.image}
              alt={viewingStory.caption}
              className="w-full max-h-[75vh] object-contain bg-black"
            />
            <div className="p-4 bg-[#131826] text-xs text-slate-200 text-center">
              {viewingStory.caption}
            </div>
          </div>
        </div>
      )}

      {/* FLOATING FACEBOOK MESSENGER CHAT POPUP */}
      {activeChatUser && (
        <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 w-80 sm:w-96 rounded-2xl bg-[#131826] border border-[#2E89FF]/45 shadow-[0_20px_60px_rgba(0,0,0,0.75)] z-50 overflow-hidden flex flex-col animate-in fade-in slide-in-from-bottom-5">
          {/* Messenger Header */}
          <div className="p-3.5 bg-gradient-to-r from-[#1877F2] via-[#2E89FF] to-indigo-600 flex items-center justify-between text-white shadow-md">
            <div className="flex items-center gap-2.5">
              <div className="relative">
                <img
                  src={activeChatUser.avatar}
                  alt={activeChatUser.name}
                  className="w-9 h-9 rounded-full object-cover ring-2 ring-white/40"
                />
                <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-[#1877F2]" />
              </div>
              <div>
                <div className="font-bold text-xs flex items-center gap-1">
                  <span>{activeChatUser.name}</span>
                  <CheckCircle2 className="w-3 h-3 text-cyan-200" />
                </div>
                <div className="text-[10px] text-blue-100 font-mono flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span>Đang hoạt động • {activeChatUser.handle}</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={closeChat}
              className="p-1.5 rounded-full hover:bg-white/20 text-white transition-colors cursor-pointer"
              title="Đóng cửa sổ chat"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Quick Chat Suggestion Chips */}
          <div className="px-3 py-2 bg-[#0E1320] border-b border-white/10 flex items-center gap-1.5 overflow-x-auto text-[10px] font-mono">
            {[
              '👋 Chào bạn!',
              '🤝 Trao đổi follow chéo nha!',
              '🔥 Kênh bạn cắn FYP đỉnh quá!',
              ...(isGrowthPackagesHidden ? ['📺 Cùng nhau giữ mắt Live nhé!'] : ['💰 Nhận tiền xong chưa bạn?'])
            ].map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => sendChatMessage(activeChatUser.handle, chip)}
                className="px-2.5 py-1 rounded-full bg-white/5 hover:bg-[#1877F2]/30 text-slate-200 border border-white/10 whitespace-nowrap transition-colors cursor-pointer"
              >
                {chip}
              </button>
            ))}
          </div>

          {/* Messages Body */}
          <div className="p-3.5 space-y-3 h-64 overflow-y-auto bg-[#0B0F1A] font-sans">
            {currentChatMessages.length === 0 ? (
              <div className="text-center py-8 space-y-2">
                <div className="w-12 h-12 rounded-full bg-[#1877F2]/15 border border-[#2E89FF]/30 text-[#60A5FA] flex items-center justify-center mx-auto">
                  <MessageCircle className="w-6 h-6" />
                </div>
                <div className="text-white text-xs font-bold">
                  Bắt đầu trò chuyện với {activeChatUser.name}
                </div>
                <div className="text-[11px] text-slate-400 max-w-xs mx-auto">
                  Gửi lời chào hoặc đề xuất trao đổi Follow chéo, phối hợp xem Live cùng nhau ngay tại đây!
                </div>
              </div>
            ) : (
              currentChatMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${msg.isMe ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[82%] px-3.5 py-2 rounded-2xl text-xs leading-relaxed ${
                      msg.isMe
                        ? 'bg-gradient-to-r from-[#1877F2] to-[#2E89FF] text-white rounded-br-sm shadow-md'
                        : 'bg-[#1E2538] text-slate-100 rounded-bl-sm border border-white/10'
                    }`}
                  >
                    {msg.text}
                  </div>
                  <span className="text-[9px] text-slate-500 font-mono mt-0.5 px-1">
                    {msg.timestamp}
                  </span>
                </div>
              ))
            )}
          </div>

          {/* Messenger Input Form */}
          <div className="bg-[#131826] border-t border-white/10">
            {chatHasBlockedLink && (
              <div className="px-3 pt-2 text-[10px] text-rose-400 font-medium">
                🚫 Không được gửi đường link TikTok, Facebook, YouTube hoặc website ngoài trong tin nhắn.
              </div>
            )}
            <form onSubmit={handleSendChat} className="p-2.5 flex items-center gap-2">
              <input
                type="text"
                value={chatInputText}
                onChange={(e) => setChatInputText(e.target.value)}
                placeholder={`Nhắn tin cho ${activeChatUser.name} (không dán link)...`}
                className={`flex-1 px-3.5 py-2 rounded-full bg-[#1C2233] border text-white placeholder-slate-400 text-xs focus:outline-none ${
                  chatHasBlockedLink ? 'border-rose-500' : 'border-white/10 focus:border-[#2E89FF]'
                }`}
                autoFocus
              />
              <button
                type="submit"
                disabled={!chatInputText.trim() || chatHasBlockedLink}
                className="w-8 h-8 rounded-full bg-[#1877F2] hover:bg-[#166FE5] disabled:opacity-40 text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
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
