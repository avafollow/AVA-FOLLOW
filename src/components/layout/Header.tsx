import React from 'react';
import { 
  Search, 
  Moon, 
  Sun, 
  Coins, 
  Sparkles, 
  PlusCircle, 
  BookOpen, 
  CheckCircle2, 
  Play, 
  Gift, 
  Flame,
  TrendingUp,
  Globe,
  LogOut,
  Radio,
  X,
  Zap,
  History,
  Eye,
  Bell,
  ChevronDown,
  ShieldCheck,
  Wallet,
  Share2,
  Smartphone
} from 'lucide-react';
import { useTikTokApp } from '../../context/TikTokAppContext';
import { FeatureGuideTooltip } from '../common/FeatureGuideTooltip';
import { BrandLogo } from '../common/BrandLogo';
import { MarqueeNoticeDetailModal } from '../modals/MarqueeNoticeDetailModal';
import { MarqueeTickerItem } from '../../types';
import { getTikTokAvatar } from '../../data/videoSources';
import { calculateLivestreamPayoutBreakdown } from '../../utils/livestreamPricing';

interface HeaderProps {
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onOpenSearch: () => void;
  onNavigateToProfile: () => void;
  onNavigateToAdmin: () => void;
  onOpenCreateCampaign: () => void;
  onOpenPolicy?: () => void;
  onNavigateToLanding?: () => void;
  onNavigateToAffiliate?: () => void;
  onNavigateToPolicyGuide?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  darkMode,
  onToggleDarkMode,
  onOpenSearch,
  onNavigateToProfile,
  onNavigateToAdmin,
  onOpenCreateCampaign,
  onOpenPolicy,
  onNavigateToLanding,
  onNavigateToAffiliate,
  onNavigateToPolicyGuide
}) => {
  const { 
    user, 
    openPolicy, 
    openFeedRunner, 
    openLuckyWheel, 
    isDailyChainCompleted,
    tokenomics,
    logout,
    activeBroadcastNotification,
    dismissBroadcastNotification,
    openBuyerPortal,
    openLiveRunner,
    livestreamTasks,
    marqueeTickerList,
    openMarqueeBoostModal,
    openMarqueeHistoryModal,
    endMarqueeItem,
    tasks,
    openRunner,
    userNotifications,
    unreadNotificationsCount,
    markNotificationAsRead,
    clearAllNotifications,
    openConnect,
    connectedAccountsOnIp,
    maxAccountsPerIp,
    openPwaModal,
    isGrowthPackagesHidden
  } = useTikTokApp();

  const [isNotificationsOpen, setIsNotificationsOpen] = React.useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = React.useState(false);
  const [selectedNoticeItem, setSelectedNoticeItem] = React.useState<MarqueeTickerItem | null>(null);
  const profileMenuRef = React.useRef<HTMLDivElement>(null);
  const notificationsRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target as Node)) {
        setIsProfileMenuOpen(false);
      }
      if (notificationsRef.current && !notificationsRef.current.contains(e.target as Node)) {
        setIsNotificationsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleMarqueeItemClick = (item: MarqueeTickerItem) => {
    if (item.type === 'livestream') {
      const targetTask = livestreamTasks.find(t => 
        t.id === item.id || 
        t.id === item.orderId || 
        t.id === `live_bcast_${item.orderId}` || 
        t.targetUrl === item.targetUrl
      ) || livestreamTasks[0];
      if (targetTask) {
        openLiveRunner(targetTask);
      } else {
        openLiveRunner({
          id: item.id || `live_${Date.now()}`,
          channelName: item.channelHandle || 'Phiên Live Hot',
          channelHandle: item.channelHandle || '@creator_live',
          channelAvatar: getTikTokAvatar(item.channelHandle),
          roomTitle: item.title,
          currentViewers: 0,
          targetMinutes: 3,
          buyerPricePerEye: 1000,
          rewardPerMinute: calculateLivestreamPayoutBreakdown(1000, 3).rewardPerMinute,
          milestoneBonusCoins: 0,
          totalRewardCoins: calculateLivestreamPayoutBreakdown(1000, 3).workerTotalRewardPerEye,
          targetUrl: item.targetUrl || 'https://www.tiktok.com/@creator/live',
          status: 'live',
          category: 'TikTok Live Stream',
          hostFollowers: 'Kênh Đối Tác Thật',
          requiredRank: 'Đồng',
          isLocked: false,
          dailyTierLevel: 1,
          tags: ['Mắt Xem Thật', 'Live Hot']
        });
      }
    } else if (item.type === 'security_warning' || item.type === 'transaction_alert' || item.type === 'rank_up') {
      setSelectedNoticeItem(item);
    } else {
      const targetTask = tasks.find(t => t.id === item.id || t.targetUrl === item.targetUrl) || tasks[0];
      if (targetTask) openRunner(targetTask);
      else openFeedRunner(item.targetUrl || item.channelHandle);
    }
  };

  return (
    <header className={`sticky top-0 z-40 w-full max-w-full overflow-visible border-b transition-colors pt-[env(safe-area-inset-top,0px)] ${
      darkMode 
        ? 'bg-[#0B0F19]/98 border-white/10 text-white' 
        : 'bg-white/98 border-slate-200 text-slate-900 shadow-sm'
    }`}>
      {/* BẢNG ĐIỆN LED CHẠY CHỮ TOÀN SÀN NỐI LIỀN NHAU (100% Full-width Continuous Slow LED Marquee Ticker) */}
      {marqueeTickerList.length > 0 && (
        <div className="bg-gradient-to-r from-rose-950/90 via-[#130722] to-slate-950 border-b border-rose-500/30 px-2 sm:px-4 py-1 sm:py-1.5 flex items-center text-[11px] sm:text-xs select-none overflow-hidden relative shadow-inner min-h-[30px] sm:min-h-[38px] w-full">
          {/* Marquee track running smoothly right to left edge-to-edge */}
          <div className="relative w-full overflow-hidden min-w-0">
            <div className="animate-led-marquee flex items-center gap-6 sm:gap-8 cursor-pointer hover:[animation-play-state:paused]">
              {[...marqueeTickerList, ...marqueeTickerList].map((item, idx) => (
                <div 
                  key={`${item.id}_${idx}`}
                  onClick={() => handleMarqueeItemClick(item)}
                  className="flex items-center gap-2.5 sm:gap-3 shrink-0 px-3 py-1 rounded-xl bg-white/[0.04] hover:bg-white/[0.12] transition-all border border-white/10 hover:border-rose-500/50 group/marquee shadow-sm"
                >
                  <span className={`px-2.5 py-0.5 rounded-lg text-[10px] sm:text-[11px] font-black tracking-wider uppercase font-mono shrink-0 shadow-sm ${
                    item.type === 'livestream'
                      ? 'bg-rose-600 text-white shadow-rose-600/50 animate-pulse'
                      : item.type === 'security_warning'
                        ? 'bg-gradient-to-r from-red-600 via-rose-600 to-amber-600 text-white shadow-red-600/50'
                        : item.type === 'transaction_alert'
                          ? 'bg-emerald-600 text-white shadow-emerald-600/50'
                          : item.type === 'rank_up'
                            ? 'bg-gradient-to-r from-amber-500 to-yellow-400 text-black font-bold shadow-amber-500/50'
                            : 'bg-indigo-600 text-white shadow-indigo-600/50'
                  }`}>
                    {item.badgeText || (item.type === 'livestream' ? '🔴 TRỰC TIẾP' : '🎬 HOT')}
                  </span>

                  <span className="font-bold text-white text-xs sm:text-sm font-display group-hover/marquee:text-amber-300 transition-colors whitespace-nowrap">
                    {item.title}
                  </span>

                  {item.channelHandle && (
                    <span className="text-amber-300 font-mono text-xs font-bold shrink-0">
                      {item.channelHandle}
                    </span>
                  )}

                  {item.rewardText && (
                    <span className="hidden md:inline text-rose-300 font-mono text-xs shrink-0">
                      ({item.targetQuantity ? `Mục tiêu: ${item.targetQuantity.toLocaleString()} • ` : ''}Thưởng: {item.rewardText})
                    </span>
                  )}

                  <span className="px-2.5 py-0.5 rounded-lg bg-gradient-to-r from-rose-500/80 to-pink-500/80 text-white font-bold text-[11px] shadow-sm flex items-center gap-1 shrink-0 font-display">
                    {item.type === 'livestream' ? <Radio className="w-3 h-3 animate-pulse" /> : <Eye className="w-3 h-3" />}
                    <span>{item.actionText || 'Xem Ngay'}</span>
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="flex h-14 sm:h-16 items-center justify-between px-2.5 sm:px-6 max-w-full overflow-visible relative gap-1.5 sm:gap-3">
        {/* Left: Brand Logo & Tagline (Compact on Mobile to prevent overflow) */}
        <div className="flex items-center gap-1.5 sm:gap-3 min-w-0 shrink">
          <span className="sm:hidden">
            <BrandLogo
              size="xs"
              showSubtitle={false}
              onClick={() => { window.location.href = '/'; }}
            />
          </span>
          <span className="hidden sm:inline-flex">
            <BrandLogo
              size="sm"
              showSubtitle={false}
              onClick={() => { window.location.href = '/'; }}
            />
          </span>
        </div>

        {/* Center: Live Token Ticker & Quick Actions (Chỉ hiện ở xl+ để màn hình Tablet 768px-1279px KHÔNG BAO GIỜ chồng đè Logo!) */}
        {(isDailyChainCompleted || !isGrowthPackagesHidden) && (
          <div className="hidden xl:flex items-center gap-2 shrink-0 whitespace-nowrap">

            {/* Lucky Wheel Quick Button (Chỉ hiển thị khi hoàn thành 100% chuỗi nhiệm vụ ngày) */}
            {isDailyChainCompleted && (
              <div className="flex items-center gap-1">
                <button
                  onClick={openLuckyWheel}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-500/20 to-orange-500/20 border border-amber-500/40 text-amber-300 text-xs font-bold hover:scale-105 transition-transform font-display cursor-pointer"
                >
                  <Gift className="w-3.5 h-3.5 text-amber-400" />
                  <span>Vòng Quay May Mắn</span>
                </button>
                <FeatureGuideTooltip 
                  title="Vòng Quay May Mắn Tri Ân Thành Viên"
                  description="Mở khóa sau khi hoàn thành 100% chuỗi nhiệm vụ của ngày hôm nay. Cơ hội trúng thưởng lớn +5.000 Xu (15%) và Gói 50 Follow!"
                  steps={[
                    'Hoàn thành 100% chuỗi nhiệm vụ trong ngày để mở khóa.',
                    'Nhấn QUAY NGAY để nhận phần thưởng ngẫu nhiên.',
                    'Phần thưởng Xu được cộng thẳng vào Ví Nhiệm Vụ lập tức.'
                  ]}
                  size="xs"
                />
              </div>
            )}

            {/* Quick Create Campaign Button */}
            <div className="flex items-center gap-1">
              <button
                onClick={onOpenCreateCampaign}
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-rose-600 to-purple-600 hover:from-rose-500 hover:to-purple-500 text-white text-xs font-bold shadow-md shadow-rose-900/30 transition-all font-display cursor-pointer"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>Tạo Chiến Dịch Follow</span>
              </button>
              <FeatureGuideTooltip 
                title="Tạo Chiến Dịch Tăng Follow / Xây Kênh"
                description="Khởi tạo chiến dịch tùy biến số lượng follow, tim, comment hoặc share cho kênh TikTok, YouTube, Facebook của bạn. Hệ thống tự động phân bổ đến cộng đồng người dùng thật."
                steps={[
                  'Nhập link kênh hoặc link video / Livestream.',
                  'Chọn số lượng tương tác mong muốn và ngân sách Xu.',
                  'Hệ thống xác thực và phân bổ nhiệm vụ ngay lập tức.'
                ]}
                size="xs"
              />
            </div>

            {/* Buyer Live Portal Trigger Button (Chỉ hiện khi Admin mở bán gói tăng trưởng) */}
            {!isGrowthPackagesHidden && (
              <div className="flex items-center gap-1">
                <button
                  onClick={openBuyerPortal}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-rose-500/20 via-pink-500/20 to-purple-500/20 hover:from-rose-500/30 hover:to-pink-500/30 border border-rose-500/50 hover:border-rose-400 text-rose-300 text-xs font-bold transition-all shadow-sm group cursor-pointer"
                  title="Dành cho chủ shop / idol TikTok đã mua gói mắt xem live"
                >
                  <div className="relative flex h-2.5 w-2.5 items-center justify-center">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-rose-500"></span>
                  </div>
                  <Radio className="w-3.5 h-3.5 text-rose-400 group-hover:scale-110 transition-transform" />
                  <span className="font-display font-bold">Kích Hoạt Live (Chủ Shop)</span>
                </button>
                <FeatureGuideTooltip 
                  title="Cổng Quản Trị & Kích Hoạt Live Dành Cho Chủ Shop"
                  description="Dành riêng cho khách hàng đã mua gói mắt xem live. Khi bắt đầu phiên live thật trên TikTok, bạn dán link phòng live vào đây và bấm Bắt Đầu."
                  steps={[
                    'Dán link TikTok Live của bạn.',
                    'Chọn gói mắt xem đã mua trong tài khoản.',
                    'Bấm Kích Hoạt: Toàn bộ cộng đồng người dùng thật đang hoạt động sẽ nhận thông báo vào đẩy mắt xem, thả tim và comment.'
                  ]}
                  tips="Cam kết 100% người thật, bảo hành giữ mắt xem ổn định không lo tụt."
                  size="xs"
                />
              </div>
            )}
          </div>
        )}

        {/* Right: Create Campaign (when compact), Search, Balance, Connect, Notifications & User Avatar — Clean & Balanced */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">

          {/* Compact Primary CTA aligned neatly in right toolbar when Growth Packages are hidden (restores to center automatically when reopened) */}
          {!isDailyChainCompleted && isGrowthPackagesHidden && (
            <>
              <div className="hidden md:flex items-center gap-1.5">
                <button
                  onClick={onOpenCreateCampaign}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#FF0050] via-rose-600 to-purple-600 hover:brightness-110 text-white text-xs font-black shadow-lg shadow-rose-600/25 border border-white/15 transition-all active:scale-95 font-display cursor-pointer"
                >
                  <PlusCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>Tạo Chiến Dịch</span>
                </button>
                <FeatureGuideTooltip 
                  title="Tạo Chiến Dịch Tương Tác Chéo"
                  description="Khởi tạo chiến dịch tùy biến số lượng Follow, Thả tim, Bình luận, Chia sẻ hoặc Xem Live cho kênh TikTok, YouTube, Facebook bằng Xu thưởng cộng đồng."
                  steps={[
                    'Dán link kênh, video hoặc phòng Livestream của bạn.',
                    'Chọn loại tương tác và số lượng mong muốn.',
                    'Hệ thống tự động phân bổ ngay đến cộng đồng người dùng thật.'
                  ]}
                  size="xs"
                />
              </div>
              <div className="hidden md:block h-5 w-px bg-white/10" />
            </>
          )}

          {/* Global Search shortcut (Desktop/Tablet) */}
          <button
            onClick={onOpenSearch}
            className={`hidden sm:flex p-2 rounded-xl border transition-all ${
              darkMode ? 'bg-white/5 border-white/10 hover:bg-white/10 text-slate-300' : 'bg-slate-100 border-slate-200 hover:bg-slate-200 text-slate-700'
            }`}
            title="Tìm kiếm (Ctrl+K)"
          >
            <Search className="h-4 w-4" />
          </button>

          {/* Coin Balance Pill (Compact on Mobile) */}
          <div className="flex items-center gap-1">
            <div 
              onClick={onNavigateToProfile}
              title={`Tổng Ví: ${(user.avaliveCoins || 0).toLocaleString()} Xu | Ví Nhiệm Vụ (Rút ATM): ${(user.missionCoins || 0).toLocaleString()} Xu | Ví Nạp (Pay): ${(user.depositCoins || 0).toLocaleString()} Xu | Ví Chéo/Thưởng: ${(user.crossFollowCoins || 0).toLocaleString()} Xu`}
              className="cursor-pointer flex items-center gap-1.5 sm:gap-2 px-2 sm:px-3 py-1 sm:py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/30 hover:border-amber-500/60 transition-all"
            >
              <div className="w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-gradient-to-tr from-amber-400 to-yellow-600 flex items-center justify-center text-[9px] sm:text-[10px] font-black text-black shrink-0">
                X
              </div>
              <div className="text-left font-mono">
                <div className="text-[11px] sm:text-xs font-black text-amber-400 leading-none font-mono-numbers whitespace-nowrap">
                  {(user.avaliveCoins || 0).toLocaleString()} <span className="hidden xs:inline">Xu</span>
                </div>
                {!isGrowthPackagesHidden && (
                  <div className="hidden sm:block text-[9px] text-slate-400 -mt-0.5 font-mono-numbers">
                    Rút: {(user.missionCoins || 0).toLocaleString()}đ
                  </div>
                )}
              </div>
            </div>
            <div className="hidden xl:block">
              <FeatureGuideTooltip 
                title={isGrowthPackagesHidden ? 'Ví Xu Thưởng Tương Tác Cộng Đồng' : 'Ví Xu & Quy Đổi VNĐ Rút Tiền Ngân Hàng'}
                description={
                  isGrowthPackagesHidden
                    ? 'Số dư Xu thưởng tích lũy từ các hoạt động Follow chéo, thả tim chéo, bình luận, chia sẻ, xem video & xem Livestream cộng đồng.'
                    : 'Số dư Xu trong ví của bạn quy đổi trực tiếp 1 Xu = 1 VNĐ. Bạn có thể rút tiền mặt về thẻ ngân hàng MB, Vietcombank, Techcombank theo kỳ giải ngân định kỳ.'
                }
                steps={
                  isGrowthPackagesHidden
                    ? [
                        'Nhận Xu thưởng khi hoàn thành nhiệm vụ Follow, thả tim, comment hoặc xem livestream.',
                        'Mời bạn bè tham gia để nhận thêm +20.000 Xu vào Ví Tương Tác Chéo.',
                        'Dùng Xu để tạo chiến dịch kéo Follow, Tim, View & mắt Live thật cho kênh của bạn.'
                      ]
                    : [
                        'Kiếm Xu bằng cách Follow, thả tim, comment hoặc xem livestream.',
                        'Bấm vào số dư để vào mục Rút Tiền Ngân Hàng.',
                        'Nhập số Xu cần rút (tối thiểu 500,000 Xu = 500,000đ) và hoàn tất lệnh rút.'
                      ]
                }
                tips={
                  isGrowthPackagesHidden
                    ? 'Hoàn thành 100% chuỗi nhiệm vụ mỗi ngày để thăng cấp bậc (Cấp 1–10) và mở Vòng Quay May Mắn!'
                    : 'Lệnh rút tiền được tổng hợp và giải ngân vào 10:00 Sáng Thứ Hai hàng tuần (xử lý trong 24h).'
                }
                size="xs"
              />
            </div>
          </div>

          {/* Install PWA App Button (Tablet/Desktop — Mobile đã có sẵn trong Menu) */}
          <button
            onClick={openPwaModal}
            className="hidden md:flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-gradient-to-r from-cyan-500/20 via-blue-500/20 to-indigo-500/20 hover:from-cyan-500/30 hover:to-indigo-500/30 border border-cyan-400/40 text-cyan-300 text-xs font-bold transition-all shadow-sm group shrink-0"
            title="Cài đặt AVA FOLLOW làm icon App trên màn hình điện thoại (iOS / Android)"
          >
            <Smartphone className="w-3.5 h-3.5 text-cyan-400 group-hover:scale-110 transition-transform" />
            <span className="hidden lg:inline font-display">Cài App</span>
          </button>

          {/* Theme Toggle (Desktop/Tablet) */}
          <button 
            onClick={onToggleDarkMode}
            className={`hidden sm:flex p-2 rounded-xl border transition-all shrink-0 ${
              darkMode ? 'bg-white/5 border-white/10 hover:bg-white/10 text-amber-300' : 'bg-slate-100 border-slate-200 hover:bg-slate-200 text-slate-700'
            }`}
          >
            {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          {/* Notification Button next to Avatar */}
          <div ref={notificationsRef} className="relative">
            <button
              onClick={() => setIsNotificationsOpen(!isNotificationsOpen)}
              className="relative p-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 transition-all cursor-pointer shadow-md flex items-center justify-center shrink-0"
              title="Xem thông báo chiến dịch Hot & Đẩy Top"
            >
              <Bell className="h-4 w-4 text-rose-400 animate-bounce" />
              {unreadNotificationsCount > 0 && (
                <span className="absolute -top-1 -right-1 inline-flex items-center justify-center px-1.5 py-0.2 text-[10px] font-black bg-rose-600 text-white rounded-full min-w-[16px] shadow-sm">
                  {unreadNotificationsCount}
                </span>
              )}
            </button>

            {/* Notification Dropdown Menu: Định vị chính xác, không tràn viền, có nút tắt đầy đủ */}
            {isNotificationsOpen && (
              <>
                <div 
                  className="fixed inset-0 z-[99990] bg-black/40 backdrop-blur-[2px]" 
                  onClick={() => setIsNotificationsOpen(false)} 
                />
                <div 
                  className="absolute right-0 top-full mt-2 w-[340px] sm:w-[390px] max-w-[92vw] bg-[#0D111E] border border-rose-500/50 rounded-3xl p-4 shadow-2xl shadow-black/90 space-y-3 z-[99999] animate-in fade-in zoom-in-95 duration-150 backdrop-blur-2xl flex flex-col max-h-[80vh]"
                  onClick={(e) => e.stopPropagation()}
                >
                  {/* Header with Title and Prominent Close Button */}
                  <div className="flex items-center justify-between pb-2.5 border-b border-white/10 shrink-0">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-xl bg-rose-500/20 border border-rose-500/30 flex items-center justify-center text-rose-400">
                        <Bell className="w-4 h-4 text-rose-400" />
                      </div>
                      <div>
                        <h3 className="text-sm font-black text-white font-display">Thông Báo Hệ Thống</h3>
                        <p className="text-[10px] text-slate-400 font-mono">Cập nhật Xu & chiến dịch Hot</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {userNotifications.length > 0 && (
                        <button
                          onClick={clearAllNotifications}
                          className="text-[10px] font-mono text-cyan-400 hover:underline cursor-pointer px-2 py-1 rounded-lg bg-white/5 hover:bg-white/10"
                        >
                          Đọc tất cả
                        </button>
                      )}
                      {/* Nút X tắt thông báo */}
                      <button 
                        onClick={() => setIsNotificationsOpen(false)} 
                        className="p-1.5 rounded-xl bg-white/10 hover:bg-rose-500/30 text-slate-300 hover:text-white transition-all cursor-pointer flex items-center justify-center"
                        title="Tắt thông báo"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Notifications List with scroll */}
                  <div className="overflow-y-auto space-y-2 flex-1 pr-1">
                    {userNotifications.length === 0 ? (
                      <div className="p-8 text-center text-slate-400 text-xs font-mono">
                        Chưa có thông báo mới nào.
                      </div>
                    ) : (
                      userNotifications.map((notif) => (
                        <div
                          key={notif.id}
                          onClick={() => markNotificationAsRead(notif.id)}
                          className={`p-3 rounded-2xl border transition-all cursor-pointer space-y-1.5 ${
                            notif.isRead 
                              ? 'bg-black/30 border-white/5 opacity-75 hover:opacity-100 hover:border-white/20' 
                              : 'bg-rose-950/25 border-rose-500/35 hover:border-rose-400 shadow-md shadow-rose-950/20'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="text-xs font-bold text-white leading-tight">{notif.title}</div>
                            {!notif.isRead && (
                              <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0 mt-1" />
                            )}
                          </div>
                          <p className="text-[11px] text-slate-300 leading-relaxed">{notif.message}</p>
                          <span className="text-[9px] font-mono text-slate-400 block">{notif.timestamp}</span>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Footer Action: Nút Tắt Bảng Thông Báo */}
                  <div className="pt-2 border-t border-white/10 shrink-0">
                    <button
                      onClick={() => setIsNotificationsOpen(false)}
                      className="w-full py-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white text-xs font-bold font-mono transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Đóng Bảng Thông Báo</span>
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* User Profile Pill & Dropdown Menu — HIỂN THỊ CHUẨN XÁC AVATAR GMAIL, TÊN GMAIL, KÊNH YOUTUBE/MXH & CHỈ 1 ADMIN GỐC */}
          {(() => {
            const activePlat = user.activeWalletPlatform || 'tiktok';
            const cleanEmail = (user.email || '').toLowerCase().trim();
            // CHỈ DUY NHẤT 1 TÀI KHOẢN ADMIN (quocthiencr90@gmail.com) — tuyệt đối không gắn nhãn ADMIN cho tài khoản/kênh khác!
            const isOnlySystemAdmin = cleanEmail === 'quocthiencr90@gmail.com';
            // Luôn hiển thị ĐÚNG Avatar Gmail ở góc hồ sơ chính, còn logo kênh MXH hiển thị riêng bên trong menu & thẻ kênh
            const syncedAvatar = user.avatar;
            const channelLogo =
              activePlat === 'youtube' && user.youtubeConnected
                ? (user.youtubeAvatar || '')
                : activePlat === 'facebook' && user.facebookConnected
                  ? (user.facebookAvatar || '')
                  : activePlat === 'tiktok' && user.tiktokConnected
                    ? (user.tiktokAvatar || '')
                    : '';
            const syncedName = isOnlySystemAdmin
              ? 'Nguyễn Quốc Thiện'
              : (user.name || (cleanEmail ? cleanEmail.split('@')[0] : user.handle));
            const activeChannelBadge =
              activePlat === 'youtube' && user.youtubeConnected
                ? `${user.youtubeChannelTitle || user.youtubeConnected} (${(user.youtubeSubscribers || 0).toLocaleString()} Sub)`
                : activePlat === 'facebook' && user.facebookConnected
                  ? `${user.facebookName || user.facebookConnected} (${(user.facebookFollowers || 0).toLocaleString()} FL)`
                  : activePlat === 'tiktok' && user.tiktokConnected
                    ? `${user.tiktokNickname || user.tiktokConnected} (${(user.tiktokFollowers || 0).toLocaleString()} FL)`
                    : '';
            const showAdminBadge = isOnlySystemAdmin;
            const syncedSub = cleanEmail || 'Chưa đăng nhập Gmail';
            const isActiveVerified =
              activePlat === 'youtube'
                ? Boolean(user.youtubeConnected)
                : activePlat === 'facebook'
                  ? Boolean(user.facebookConnected)
                  : Boolean(user.tiktokConnected);
            return (
          <div ref={profileMenuRef} className="relative">
            <button 
              onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
              className="cursor-pointer flex items-center gap-2 pl-1 sm:pl-2 py-1 pr-1.5 rounded-2xl hover:bg-white/5 border border-transparent hover:border-white/10 transition-all"
              title={`${syncedName} (${syncedSub})${activeChannelBadge ? ` • ${activeChannelBadge}` : ''}`}
            >
              <div className="relative">
                <img
                  src={syncedAvatar}
                  alt={syncedName}
                  referrerPolicy="no-referrer"
                  className="h-8 w-8 rounded-full object-cover ring-2 ring-rose-500"
                />
                {channelLogo ? (
                  <img
                    src={channelLogo}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="absolute -bottom-1 -right-1 h-4 w-4 rounded-full object-cover ring-2 ring-[#07090E] bg-black"
                  />
                ) : isActiveVerified ? (
                  <CheckCircle2 className="absolute -bottom-1 -right-1 h-3.5 w-3.5 text-cyan-400 bg-black rounded-full" />
                ) : null}
              </div>
              <div className="hidden md:flex flex-col text-left">
                <div className="text-xs font-black text-white leading-tight flex items-center gap-1 max-w-[165px] truncate">
                  <span className="truncate">{syncedName}</span>
                  {showAdminBadge && (
                    <span className="px-1 py-0.2 text-[8px] font-mono font-black bg-rose-500 text-white rounded shrink-0">ADMIN</span>
                  )}
                </div>
                <div className="text-[10px] text-cyan-300 font-mono leading-tight max-w-[165px] truncate">
                  {syncedSub}
                </div>
              </div>
              <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${isProfileMenuOpen ? 'rotate-180 text-rose-400' : ''}`} />
            </button>

            {/* Profile Dropdown Menu */}
            {isProfileMenuOpen && (
              <>
                <div 
                  className="fixed inset-0 z-[99990] bg-black/40 backdrop-blur-[2px]" 
                  onClick={() => setIsProfileMenuOpen(false)} 
                />
                <div 
                  className="absolute right-0 top-full mt-2 w-72 sm:w-80 bg-[#0D111E] border-2 border-rose-500/50 rounded-3xl shadow-2xl shadow-black/90 p-3 z-[99999] animate-in fade-in zoom-in-95 duration-150 backdrop-blur-2xl space-y-2.5"
                  onClick={(e) => e.stopPropagation()}
                >
                {/* User Info Header (Đồng bộ tên kênh + Gmail kết nối) */}
                <div className="p-3.5 rounded-2xl bg-gradient-to-br from-white/[0.06] to-white/[0.02] border border-white/10 space-y-2">
                  <div className="flex items-center gap-3">
                    <div className="relative">
                      <img src={syncedAvatar} alt={syncedName} referrerPolicy="no-referrer" className="w-11 h-11 rounded-full ring-2 ring-rose-500 object-cover" />
                      <div className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-emerald-500 border-2 border-[#0D111E] flex items-center justify-center">
                        <CheckCircle2 className="w-3 h-3 text-white" />
                      </div>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-black text-white truncate flex items-center gap-1.5">
                        <span className="truncate">{syncedName}</span>
                        {showAdminBadge && (
                          <span className="px-1.5 py-0.2 text-[8px] font-mono font-black bg-rose-600 text-white rounded shrink-0">ADMIN</span>
                        )}
                      </div>
                      <div className="text-[11px] text-cyan-300 font-mono truncate flex items-center gap-1">
                        <span>{syncedSub}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-white/10 text-[11px] font-mono">
                    <span className="text-slate-400">Hạng: <strong className="text-amber-400 font-bold">{user.rankLevel}</strong></span>
                    <span className="text-slate-400">Ví: <strong className="text-emerald-400 font-bold">{(user.avaliveCoins || 0).toLocaleString('vi-VN')} Xu</strong></span>
                  </div>
                </div>

                {/* 2 NÚT HÀNH ĐỘNG QUAN TRỌNG: 1. QUAY LẠI TRANG CHỦ BÁN HÀNG & 2. ĐĂNG XUẤT */}
                <div className="space-y-1.5 pt-1">
                  {/* NÚT 1: QUAY LẠI TRANG CHỦ BÁN HÀNG (LANDING PAGE) */}
                  <button
                    type="button"
                    onClick={() => {
                      setIsProfileMenuOpen(false);
                      if (onNavigateToLanding) onNavigateToLanding();
                    }}
                    className="w-full py-2.5 px-3 rounded-2xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-xs flex items-center justify-between shadow-lg shadow-purple-600/30 transition-all cursor-pointer group"
                  >
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-amber-300 group-hover:rotate-12 transition-transform" />
                      <span className="font-display">Trang Chủ</span>
                    </div>
                    <span className="px-2 py-0.5 rounded-lg bg-white/20 text-[10px] font-mono font-bold">
                      XEM NGAY
                    </span>
                  </button>

                  {/* NÚT 2: ĐĂNG XUẤT TÀI KHOẢN GMAIL */}
                  <button
                    type="button"
                    onClick={() => {
                      setIsProfileMenuOpen(false);
                      logout();
                    }}
                    className="w-full py-2.5 px-3 rounded-2xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-300 hover:text-white font-bold text-xs flex items-center justify-between transition-all cursor-pointer group"
                  >
                    <div className="flex items-center gap-2">
                      <LogOut className="w-4 h-4 text-rose-400 group-hover:scale-110 transition-transform" />
                      <span className="font-display">Đăng Xuất Tài Khoản</span>
                    </div>
                    <span className="text-[10px] text-rose-400/80 font-mono">
                      Thoát
                    </span>
                  </button>
                </div>

                {/* Divider */}
                <div className="border-t border-white/10 my-1" />

                {/* Quick Nav Items */}
                <div className="space-y-0.5 text-xs font-medium">
                  {/* Hồ sơ cá nhân */}
                  <button
                    onClick={() => {
                      setIsProfileMenuOpen(false);
                      onNavigateToProfile();
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-slate-200 hover:text-white hover:bg-white/5 transition-all text-left cursor-pointer"
                  >
                    <Wallet className="w-4 h-4 text-cyan-400 shrink-0" />
                    <span>Hồ Sơ Cá Nhân &amp; Ví Xu</span>
                  </button>

                  {/* Các Kênh MXH đang kết nối (Hiển thị đúng tài khoản TikTok • YouTube • Facebook đang dùng) */}
                  <button
                    onClick={() => {
                      setIsProfileMenuOpen(false);
                      openConnect();
                    }}
                    className="w-full flex flex-col gap-1.5 px-3 py-2 rounded-xl text-slate-200 hover:text-white hover:bg-white/5 transition-all text-left cursor-pointer border border-white/5"
                  >
                    <div className="flex items-center justify-between gap-2 w-full">
                      <span className="text-[10px] font-mono uppercase text-slate-400 font-bold">
                        Kênh đang hoạt động ({user.activeWalletPlatform === 'youtube' ? 'YouTube' : user.activeWalletPlatform === 'facebook' ? 'Facebook' : 'TikTok'})
                      </span>
                      <span className="px-1.5 py-0.5 text-[9px] font-bold bg-rose-500/20 text-rose-300 rounded font-mono shrink-0">
                        ĐỔI KÊNH
                      </span>
                    </div>
                    <div className="space-y-1 text-[11px] font-mono w-full">
                      <div className="flex items-center justify-between gap-1.5 truncate">
                        <span className="text-cyan-300 truncate">♪ {user.tiktokConnected ? `${user.tiktokNickname || user.tiktokConnected} (${(user.tiktokFollowers || 0).toLocaleString()} FL)` : 'Chưa nối TikTok'}</span>
                      </div>
                      <div className="flex items-center justify-between gap-1.5 truncate">
                        <span className="text-red-300 truncate">▶ {user.youtubeConnected ? `${user.youtubeChannelTitle || user.youtubeConnected} (${(user.youtubeSubscribers || 0).toLocaleString()} Sub)` : 'Chưa nối YouTube'}</span>
                      </div>
                      <div className="flex items-center justify-between gap-1.5 truncate">
                        <span className="text-blue-300 truncate">f {user.facebookConnected ? `${user.facebookName || user.facebookConnected} (${(user.facebookFollowers || 0).toLocaleString()} FL)` : 'Chưa nối Facebook'}</span>
                      </div>
                    </div>
                  </button>

                  {/* Giới thiệu bạn bè / Tiếp thị liên kết */}
                  <button
                    onClick={() => {
                      setIsProfileMenuOpen(false);
                      if (onNavigateToAffiliate) onNavigateToAffiliate();
                    }}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-slate-200 hover:text-white hover:bg-white/5 transition-all text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5">
                      <Share2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span>{isGrowthPackagesHidden ? 'Giới Thiệu Bạn Bè' : 'Tiếp Thị Liên Kết'}</span>
                    </div>
                    <span
                      className={`px-1.5 py-0.5 text-[9px] font-bold rounded font-mono ${
                        isGrowthPackagesHidden
                          ? 'bg-purple-500/20 text-purple-300'
                          : 'bg-emerald-500/20 text-emerald-300'
                      }`}
                    >
                      {isGrowthPackagesHidden ? '+20K XU' : '35%'}
                    </span>
                  </button>

                  {/* Chính sách cấp bậc */}
                  <button
                    onClick={() => {
                      setIsProfileMenuOpen(false);
                      if (onNavigateToPolicyGuide) onNavigateToPolicyGuide();
                      else if (onOpenPolicy) onOpenPolicy();
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-slate-200 hover:text-white hover:bg-white/5 transition-all text-left cursor-pointer"
                  >
                    <BookOpen className="w-4 h-4 text-indigo-400 shrink-0" />
                    <span>Chính Sách Cấp Bậc</span>
                  </button>

                  {/* Quản trị Admin - CHỈ HIỂN THỊ KHI LÀ quocthiencr90@gmail.com */}
                  {user.email === 'quocthiencr90@gmail.com' && (
                    <button
                      onClick={() => {
                        setIsProfileMenuOpen(false);
                        onNavigateToAdmin();
                      }}
                      className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-rose-300 hover:text-white bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 transition-all text-left font-bold cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5">
                        <ShieldCheck className="w-4 h-4 text-rose-400 shrink-0" />
                        <span>Quản Trị Hệ Thống</span>
                      </div>
                      <span className="px-1.5 py-0.2 text-[9px] font-black bg-rose-600 text-white rounded font-mono">ADMIN</span>
                    </button>
                  )}
                </div>
              </div>
            </>
          )}
          </div>
            );
          })()}
        </div>
      </div>

      {/* Pop-up Chi Tiết Bảng Tin & Cảnh Báo Pháp Lý / Vinh Danh Bảng Vàng */}
      <MarqueeNoticeDetailModal
        item={selectedNoticeItem}
        isOpen={!!selectedNoticeItem}
        onClose={() => setSelectedNoticeItem(null)}
        onNavigateToPolicy={onNavigateToPolicyGuide || openPolicy}
      />
    </header>
  );
};
