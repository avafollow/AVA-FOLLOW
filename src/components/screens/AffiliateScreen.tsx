import React, { useState, useEffect } from 'react';
import {
  Share2,
  Copy,
  Check,
  Coins,
  Users,
  Award,
  ShieldCheck,
  DollarSign,
  Gift,
  CheckCircle2,
  Clock,
  Sparkles,
  ExternalLink,
  Building2,
  CreditCard,
  User as UserIcon,
  ShoppingBag,
  MousePointerClick,
  Globe,
  ShoppingCart,
  Activity,
  MessageCircle,
  AlertTriangle,
  Lock
} from 'lucide-react';
import { useTikTokApp } from '../../context/TikTokAppContext';
import { FeatureGuideTooltip } from '../common/FeatureGuideTooltip';
import { AFFILIATE_TIER_LEVELS } from '../../data/mockData';
import { ScreenId, ReferralItem } from '../../types';

const AFFILIATE_BANKS = [
  'MB Bank (Ngân Hàng Quân Đội)',
  'Vietcombank (Ngoại Thương Việt Nam)',
  'Techcombank (Kỹ Thương Việt Nam)',
  'VPBank (Việt Nam Thịnh Vượng)',
  'ACB (Á Châu)',
  'BIDV (Đầu Tư & Phát Triển)',
  'TPBank (Tiên Phong)',
  'VIB (Quốc Tế Việt Nam)',
  'Sacombank (Sài Gòn Thương Tín)',
  'Ví Điện Tử MoMo (Rút qua SĐT)'
];

type ReferralFilterTab = 'all' | 'pending_no_task' | 'activated_done_task' | 'link_clicks';

export const AffiliateScreen: React.FC<{
  darkMode: boolean;
  onOpenWithdraw?: () => void;
  onNavigate?: (screen: ScreenId) => void;
}> = ({ onNavigate }) => {
  const {
    affiliateData,
    openWithdraw,
    showToast,
    updateCustomRefCode,
    saveBankInfo,
    openChatWithUser,
    addNotification,
    user,
    isGrowthPackagesHidden
  } = useTikTokApp();

  const [copiedInvite, setCopiedInvite] = useState(false);
  const [copiedAff, setCopiedAff] = useState(false);
  const [isEditingSlug, setIsEditingSlug] = useState(false);
  const [referralTab, setReferralTab] = useState<ReferralFilterTab>('all');
  const [affBankName, setAffBankName] = useState(user.bankInfo?.bankName || 'MB Bank (Ngân Hàng Quân Đội)');
  const [affAccountNumber, setAffAccountNumber] = useState(user.bankInfo?.accountNumber || '');
  const [affAccountHolder, setAffAccountHolder] = useState(user.bankInfo?.accountHolder || (user.name || '').toUpperCase());
  const [bankSaved, setBankSaved] = useState(false);

  const availableAffVND = user.affiliateBalanceVND ?? (affiliateData.availableCommissionVND ?? 0);
  const crossFollowBonusCoins = user.crossFollowCoins ?? 0;
  const MIN_AFF_WITHDRAW = 100000;

  // Mã Ref gắn liền trực tiếp với tài khoản Gmail hoặc Đuôi Link Tùy Chỉnh của từng người dùng (KHÔNG tự ý đổi)
  const userGmailRef = user.email ? user.email.split('@')[0].toUpperCase().replace(/[^A-Z0-9_-]/g, '') : '';
  const effectiveRefCode = user.customRefCode
    ? user.customRefCode
    : (affiliateData.refCode && affiliateData.refCode !== 'THIENVUAAPP88' && affiliateData.refCode !== 'AVA_VIP')
      ? affiliateData.refCode
      : (userGmailRef || 'AVA2026');

  const [customSlugInput, setCustomSlugInput] = useState(effectiveRefCode);
  const [isEditingAffSlug, setIsEditingAffSlug] = useState(false);

  useEffect(() => {
    setCustomSlugInput(effectiveRefCode);
  }, [effectiveRefCode]);

  const originUrl = typeof window !== 'undefined' && window.location?.origin
    ? window.location.origin
    : 'https://avafollowpro.vercel.app';

  // TÁCH RIÊNG 2 ĐƯỜNG LINK: Link Giới Thiệu Người Mới (+50.000 Xu mua gói) & Link Tiếp Thị Liên Kết Bán Gói (20%-35% VNĐ)
  const inviteNewUserLink = `${originUrl}/?ref=${effectiveRefCode}`;
  const affiliateSalesLink = `${originUrl}/?ref=${effectiveRefCode}&src=affiliate`;

  const allReferrals = affiliateData.referralsList || [];
  const pendingReferrals = allReferrals.filter(r => !r.hasCompletedTask);
  const activatedReferrals = allReferrals.filter(r => r.hasCompletedTask);
  const clickVisitEvents = (affiliateData.eventsLog || []).filter(e => e.type === 'click' || e.type === 'visit' || e.type === 'signup');
  const affiliateSaleEvents = (affiliateData.eventsLog || []).filter(
    e => e.type === 'add_to_cart' || e.type === 'purchase' || e.type === 'spend_commission' || e.type === 'withdraw_commission'
  );

  const handleOpenAffiliateWithdraw = () => {
    try { localStorage.setItem('ava_withdraw_tab', 'affiliate'); } catch {}
    openWithdraw();
  };

  const handleCopyInviteLink = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(inviteNewUserLink);
    }
    setCopiedInvite(true);
    showToast(
      isGrowthPackagesHidden
        ? '✓ Đã sao chép Link Giới Thiệu (Bạn nhận +20.000 Xu, bạn mới nhận +50.000 Xu vào Ví Tương Tác Chéo)!'
        : '✓ Đã sao chép Link Giới Thiệu (Bạn nhận +20.000 Xu, người mới nhận +50.000 Xu vào Ô Thưởng Mua Gói)!'
    );
    setTimeout(() => setCopiedInvite(false), 2000);
  };

  const handleCopyAffiliateLink = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(affiliateSalesLink);
    }
    setCopiedAff(true);
    showToast(`✓ Đã sao chép Link Tiếp Thị Liên Kết Bán Gói (Hoa hồng 20% - 35% VNĐ)!`);
    setTimeout(() => setCopiedAff(false), 2000);
  };

  const handleSaveCustomSlug = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customSlugInput.trim()) {
      showToast('⚠️ Vui lòng nhập tên đuôi link!');
      return;
    }
    const res = updateCustomRefCode(customSlugInput.trim());
    if (res.success) {
      setIsEditingSlug(false);
      setIsEditingAffSlug(false);
    }
  };

  const handleSaveAffiliateBank = (e: React.FormEvent) => {
    e.preventDefault();
    if (!affAccountNumber.trim() || !affAccountHolder.trim()) {
      showToast('⚠️ Vui lòng nhập đầy đủ số tài khoản và tên chủ tài khoản ngân hàng!');
      return;
    }
    saveBankInfo({
      bankName: affBankName,
      accountNumber: affAccountNumber.trim(),
      accountHolder: affAccountHolder.trim().toUpperCase()
    });
    setBankSaved(true);
    setTimeout(() => setBankSaved(false), 3000);
  };

  // Gửi lời nhắc hỏi thăm cho người mới đã đăng ký nhưng CHƯA làm nhiệm vụ đầu tiên
  const handleRemindPendingMember = (ref: ReferralItem) => {
    const reminderMsg = `Chào ${ref.username}! Mình thấy bạn đã tham gia AVA FOLLOW qua link giới thiệu của mình và nhận +50.000 Xu quà người mới. Bạn vào mục "Nhiệm Vụ" hoàn thành giúp mình ít nhất 1 nhiệm vụ nhỏ (follow hoặc xem video 15s) để kích hoạt tài khoản thật nhé! Cần hỗ trợ gì nhắn mình nha ❤️`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(reminderMsg);
    }
    try {
      addNotification({
        type: 'system',
        title: `💬 Đã sao chép lời nhắn hỏi thăm ${ref.username}`,
        message: `Đã copy sẵn tin nhắn hướng dẫn ${ref.username} kết nối MXH & làm 1 nhiệm vụ đầu tiên để bạn mở khóa +20.000 Xu vào Ô Thưởng Mua Gói.`
      });
    } catch {}
    showToast(`💬 Đã copy tin nhắn hỏi thăm gửi cho "${ref.username}"! Hãy dán gửi qua Zalo/Messenger/TikTok để nhắc bạn ấy làm 1 nhiệm vụ.`);
  };

  const handleChatInPlatform = (ref: ReferralItem) => {
    openChatWithUser({
      id: ref.id,
      name: ref.username,
      handle: ref.tiktokHandle || ref.email || '@member',
      avatar: ref.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(ref.username)}&background=0f172a&color=fff&bold=true`,
      role: 'Thành viên giới thiệu',
      tiktokFollowers: 0,
      status: 'friends',
      isOnline: true,
      lastActive: 'Vừa xong'
    });
    if (onNavigate) {
      onNavigate('community');
    }
    showToast(`💬 Đang mở khung nhắn tin trực tiếp với ${ref.username}!`);
  };

  const getSocialProfileUrl = (ref: ReferralItem): string | null => {
    if (ref.tiktokHandle && ref.tiktokHandle !== '@tiktok_user' && ref.tiktokHandle !== '@f1_user') {
      const clean = ref.tiktokHandle.replace(/^@+/, '');
      return `https://www.tiktok.com/@${clean}`;
    }
    if (ref.facebookHandle) {
      return ref.facebookHandle.startsWith('http') ? ref.facebookHandle : `https://www.facebook.com/${ref.facebookHandle}`;
    }
    if (ref.youtubeHandle) {
      const cleanYt = ref.youtubeHandle.replace(/^@+/, '');
      return ref.youtubeHandle.startsWith('http') ? ref.youtubeHandle : `https://www.youtube.com/@${cleanYt}`;
    }
    return null;
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12">
      {/* BANNER TỔNG QUAN PHÂN BIỆT RÕ RÀNG 2 HỆ THỐNG ĐỘC LẬP */}
      <div className="p-5 sm:p-7 rounded-3xl bg-gradient-to-r from-[#130D24] via-[#0E1326] to-[#090D18] border border-white/15 space-y-4 shadow-2xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-500/40 text-[10px] font-bold text-amber-300 font-mono">
              <Sparkles className="h-3.5 w-3.5 text-amber-400" />
              <span>
                {isGrowthPackagesHidden
                  ? 'CHƯƠNG TRÌNH GIỚI THIỆU CỘNG ĐỒNG • ĐỒNG BỘ REALTIME 100%'
                  : '2 HỆ THỐNG TÁCH RIÊNG MINH BẠCH • ĐỒNG BỘ REALTIME 100%'}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg sm:text-2xl font-black text-white font-display">
                {isGrowthPackagesHidden
                  ? 'Giới Thiệu Bạn Bè (+20.000 Xu / +50.000 Xu)'
                  : 'Giới Thiệu Bạn Bè & Tiếp Thị Liên Kết (20%–30%)'}
              </h2>
              <FeatureGuideTooltip
                title="Chi Tiết Cơ Chế Giới Thiệu Cộng Đồng"
                description={
                  isGrowthPackagesHidden
                    ? 'Chia sẻ link giới thiệu để xây dựng cộng đồng Tương Tác Chéo lớn mạnh. Tên đuôi link Ref của bạn được lưu vĩnh viễn trên Supabase.'
                    : 'Tách bạch rõ ràng: (1) Thưởng giới thiệu người mới +20K/+50K Xu vào Ví Tương Tác Chéo và (2) Hoa hồng 20%–30% VNĐ khi F1 mua gói tăng trưởng.'
                }
                steps={[
                  'Bạn mới đăng ký qua link của bạn → nhận +50.000 Xu khởi đầu (1 lần/thiết bị).',
                  'Bạn mới nối MXH thật & làm 1 nhiệm vụ → bạn nhận ngay +20.000 Xu.',
                  'Đuôi link Ref tùy chỉnh lưu cố định, không tự thay đổi.'
                ]}
                size="sm"
                placement="bottom"
              />
            </div>
            <p className="text-xs text-slate-300">
              {isGrowthPackagesHidden ? (
                <>
                  Bạn mới nhận <strong className="text-cyan-300">+50.000 Xu</strong> • Bạn nhận{' '}
                  <strong className="text-amber-300">+20.000 Xu</strong> vào Ví Tương Tác Chéo.
                </>
              ) : (
                <>
                  Bạn mới <strong className="text-cyan-300">+50.000 Xu</strong> • Bạn nhận{' '}
                  <strong className="text-purple-300">+20.000 Xu</strong> &amp;{' '}
                  <strong className="text-amber-300">20%–30% Hoa Hồng VNĐ</strong>.
                </>
              )}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <button
              type="button"
              onClick={() => {
                setCustomSlugInput(effectiveRefCode);
                setIsEditingSlug(!isEditingSlug);
              }}
              className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white font-bold text-xs font-mono border border-white/15 cursor-pointer"
            >
              {isEditingSlug ? 'Đóng Tùy Chỉnh Mã' : `✏️ Đổi Mã Định Danh (${effectiveRefCode})`}
            </button>
          </div>
        </div>

        {/* Form đổi mã định danh chung */}
        {isEditingSlug && (
          <form onSubmit={handleSaveCustomSlug} className="p-3.5 rounded-2xl bg-slate-900/95 border border-amber-500/40 space-y-2.5">
            <div className="flex items-center justify-between text-[11px] font-mono">
              <span className="font-bold text-amber-300 uppercase">⚙️ Tùy chỉnh mã định danh cá nhân:</span>
              <span className="text-slate-400">
                {isGrowthPackagesHidden
                  ? 'Áp dụng ngay cho đường link giới thiệu của bạn bên dưới'
                  : 'Áp dụng đồng bộ cho cả 2 đường link bên dưới'}
              </span>
            </div>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <div className="relative flex-1">
                <span className="absolute left-3 top-2.5 text-slate-500 font-mono text-xs">?ref=</span>
                <input
                  type="text"
                  value={customSlugInput}
                  onChange={(e) => setCustomSlugInput(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ''))}
                  placeholder="VD: NGUYENTHIEN, VIP2026..."
                  maxLength={25}
                  className="w-full bg-black/60 border border-white/20 rounded-xl pl-14 pr-3 py-2 text-white font-mono text-xs focus:outline-none focus:border-amber-400"
                />
              </div>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 text-black font-black text-xs font-mono cursor-pointer"
              >
                Lưu Mã Ngay
              </button>
            </div>
          </form>
        )}

        {/* 2 Ô TÓM TẮT ĐỘC LẬP (Khi ẩn gói: chỉ hiển thị Ô A full-width cân đối) */}
        <div className={`grid grid-cols-1 ${isGrowthPackagesHidden ? '' : 'md:grid-cols-2'} gap-3.5 pt-1`}>
          {/* Ô A: Ví Thưởng Giới Thiệu & Người Mới */}
          <div className="p-4 rounded-2xl bg-purple-950/35 border border-purple-500/40 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-black text-purple-200 uppercase font-display flex items-center gap-1.5">
                <Gift className="w-4 h-4 text-purple-400" />
                <span>{isGrowthPackagesHidden ? 'Ví Thưởng Người Mới (+50K) & Giới Thiệu (+20K)' : 'A. Ô Thưởng Người Mới (+50K) & Giới Thiệu (+20K)'}</span>
              </span>
              <span className="px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-200 text-[10px] font-mono font-bold border border-purple-400/30 flex items-center gap-1">
                <Lock className="w-3 h-3 text-amber-400" /> {isGrowthPackagesHidden ? 'CHỈ TƯƠNG TÁC CHÉO • KHÔNG RÚT' : 'CHỈ MUA GÓI • KHÔNG RÚT'}
              </span>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <div>
                <div className="text-2xl font-black text-purple-300 font-mono">
                  {crossFollowBonusCoins.toLocaleString()} Xu
                </div>
                <div className="text-[11px] text-slate-300 font-mono">
                  Đã nhận từ giới thiệu: <strong className="text-amber-300">{affiliateData.referralBonusCoinsTotal.toLocaleString()} Xu</strong> ({activatedReferrals.length} người đã nối MXH &amp; làm NV)
                </div>
              </div>
              {onNavigate && (
                <button
                  type="button"
                  onClick={() => onNavigate(isGrowthPackagesHidden ? 'create_campaign' : 'marketplace')}
                  className="px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-black text-[11px] font-mono cursor-pointer shrink-0"
                >
                  {isGrowthPackagesHidden ? 'Tạo Chiến Dịch Chéo →' : 'Dùng Mua Gói →'}
                </button>
              )}
            </div>
            <p className="text-[11px] text-purple-200/90 leading-snug font-mono">
              * Người mới nhận +50.000 Xu (1 lần/thiết bị). Người giới thiệu nhận +20.000 Xu <strong>SAU KHI người mới kết nối MXH thật &amp; làm 1 nhiệm vụ</strong>. Mỗi IP/điện thoại tối đa 2 TK/nền tảng chống hack Xu!
            </p>
          </div>

          {/* Ô B: Hoa Hồng Tiếp Thị Liên Kết Bán Gói (Tiền Mặt VNĐ — Ẩn khi Admin tắt bán gói) */}
          {!isGrowthPackagesHidden && (
            <div className="p-4 rounded-2xl bg-amber-950/35 border border-amber-500/40 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-black text-amber-200 uppercase font-display flex items-center gap-1.5">
                  <DollarSign className="w-4 h-4 text-amber-400" />
                  <span>B. Ví Hoa Hồng Tiếp Thị Liên Kết (20%–30% VNĐ)</span>
                </span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-mono font-bold border border-emerald-400/30">
                  RÚT TIỀN MIN 100K
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <div>
                  <div className="text-2xl font-black text-amber-400 font-mono">
                    {availableAffVND.toLocaleString()}đ
                  </div>
                  <div className="text-[11px] text-slate-300 font-mono">
                    Trả 10:00 Sáng Thứ Hai hàng tuần • Hoặc dùng mua bất kỳ gói nào
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleOpenAffiliateWithdraw}
                  className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-[11px] font-mono cursor-pointer shrink-0"
                >
                  💰 Rút Tiền
                </button>
              </div>
              <p className="text-[11px] text-amber-200/90 leading-snug font-mono">
                * Tách riêng hoàn toàn với 20.000 Xu thưởng giới thiệu! Chỉ phát sinh khi thành viên tuyến dưới thanh toán mua gói dịch vụ tăng trưởng.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* ======================================================================== */}
      {/* PHẦN 1 (RIÊNG BIỆT): CHƯƠNG TRÌNH GIỚI THIỆU NGƯỜI MỚI (+20K / +50K XU)  */}
      {/* ======================================================================== */}
      <div className="p-5 sm:p-6 rounded-3xl bg-[#0D111E] border-2 border-purple-500/35 space-y-5 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl bg-purple-500/20 border border-purple-400/40 flex items-center justify-center text-purple-300 shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm sm:text-base font-black text-white uppercase font-display">
                  {isGrowthPackagesHidden
                    ? 'Giới Thiệu Người Mới (Người Giới Thiệu +20.000 Xu • Người Mới +50.000 Xu)'
                    : 'Phần 1: Giới Thiệu Người Mới (Người Giới Thiệu +20.000 Xu • Người Mới +50.000 Xu)'}
                </h3>
                <FeatureGuideTooltip
                  title="Quy Định Thưởng Giới Thiệu (+20.000 Xu) & Người Mới (+50.000 Xu)"
                  description="Người mới tham gia qua link của bạn nhận +50.000 Xu (tối đa 1 lần/thiết bị). Người giới thiệu nhận +20.000 Xu NGAY KHI người mới kết nối tài khoản MXH thật & hoàn thành 1 nhiệm vụ (tự động chặn clone/cùng thiết bị/IP)."
                  steps={
                    isGrowthPackagesHidden
                      ? [
                          '20.000 Xu thưởng giới thiệu cộng trực tiếp vào Ví Tương Tác Chéo (crossFollowCoins) để bạn tạo chiến dịch kéo Follow/Tim/Live thật.',
                          'Mỗi IP/thiết bị chỉ được kết nối tối đa 2 TikTok, 2 Facebook, 2 YouTube và 2 Gmail để đảm bảo 100% cộng đồng người thật.',
                          'Càng nhiều bạn bè tham gia và hoạt động đều đặn, cộng đồng Tương Tác Chéo càng sôi nổi và kênh của bạn tăng trưởng càng nhanh!'
                        ]
                      : [
                          '20.000 Xu thưởng giới thiệu rớt trực tiếp vào Ô Thưởng Mua Gói (crossFollowCoins), tuyệt đối KHÔNG rớt vào Ô Nhiệm Vụ rút tiền.',
                          'Mỗi IP/thiết bị chỉ được kết nối tối đa 2 TikTok, 2 Facebook, 2 YouTube và 2 Gmail để chống tự tạo link ref hack Xu.',
                          'Số Xu này chỉ được dùng để nâng cấp / mua gói chạy dịch vụ — KHÔNG quy đổi rút tiền mặt.'
                        ]
                  }
                  badge="NỐI MXH + 1 NHIỆM VỤ"
                  size="sm"
                />
              </div>
              <p className="text-xs text-purple-300 font-mono mt-0.5">
                Người mới +50.000 Xu • Người giới thiệu +20.000 Xu (Mở khóa khi người mới kết nối MXH &amp; làm 1 nhiệm vụ • Giới hạn 2 TK/IP)
              </p>
            </div>
          </div>
        </div>

        {/* ĐƯỜNG LINK GIỚI THIỆU NGƯỜI MỚI RIÊNG */}
        <div className="p-4 rounded-2xl bg-purple-950/30 border border-purple-500/35 space-y-2.5 text-xs">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="font-bold text-purple-200 font-mono uppercase flex items-center gap-1.5">
              <Share2 className="w-3.5 h-3.5 text-purple-400" />
              <span>
                {isGrowthPackagesHidden
                  ? 'Đường Link Giới Thiệu Bạn Bè (Bạn +20.000 Xu • Bạn Mới +50.000 Xu):'
                  : 'Đường Link Giới Thiệu Người Mới (+50.000 Xu Mua Gói):'}
              </span>
            </span>
            <span className="text-[10px] text-amber-300 font-mono font-bold">
              Bạn mới nối MXH &amp; làm &gt;= 1 nhiệm vụ → bạn nhận ngay +20.000 Xu
            </span>
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <div className="flex-1 bg-black/60 px-3.5 py-2.5 rounded-xl border border-white/10 font-mono text-purple-300 font-bold truncate select-all">
              {inviteNewUserLink}
            </div>
            <button
              type="button"
              onClick={handleCopyInviteLink}
              className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-black font-mono flex items-center justify-center gap-1.5 cursor-pointer shrink-0 shadow-lg"
            >
              {copiedInvite ? <Check className="w-4 h-4 text-emerald-300" /> : <Copy className="w-4 h-4" />}
              <span>{copiedInvite ? 'Đã Sao Chép Link Mời' : 'Sao Chép Link Giới Thiệu'}</span>
            </button>
          </div>
        </div>

        {/* 4 CHỈ SỐ PHỄU GIỚI THIỆU NGƯỜI MỚI */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-3.5 rounded-2xl bg-black/50 border border-cyan-500/30 space-y-1">
            <span className="text-[10px] text-cyan-300 font-mono font-bold uppercase flex items-center gap-1">
              <MousePointerClick className="w-3.5 h-3.5" /> 1. Người Bấm Vào Link
            </span>
            <div className="text-2xl font-black text-cyan-400 font-mono">
              {(affiliateData.totalClicks || 0).toLocaleString()}
            </div>
            <p className="text-[10px] text-slate-400 font-mono">Lượt bấm vào link giới thiệu</p>
          </div>

          <div className="p-3.5 rounded-2xl bg-amber-950/25 border border-amber-500/45 space-y-1">
            <span className="text-[10px] text-amber-300 font-mono font-bold uppercase flex items-center gap-1">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-400" /> 2. Đã Tham Gia • Chưa Làm NV
            </span>
            <div className="text-2xl font-black text-amber-400 font-mono">
              {pendingReferrals.length} Người
            </div>
            <p className="text-[10px] text-amber-200 font-mono">
              Đang chờ +{(pendingReferrals.length * 20000).toLocaleString()} Xu (Hãy nhắn hỏi thăm!)
            </p>
          </div>

          <div className="p-3.5 rounded-2xl bg-emerald-950/25 border border-emerald-500/35 space-y-1">
            <span className="text-[10px] text-emerald-300 font-mono font-bold uppercase flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> 3. Đã Làm &gt;= 1 Nhiệm Vụ
            </span>
            <div className="text-2xl font-black text-emerald-400 font-mono">
              {activatedReferrals.length} Người
            </div>
            <p className="text-[10px] text-emerald-300 font-mono">Đã đủ điều kiện mở khóa +20K Xu</p>
          </div>

          <div className="p-3.5 rounded-2xl bg-purple-950/30 border border-purple-500/40 space-y-1">
            <span className="text-[10px] text-purple-300 font-mono font-bold uppercase flex items-center gap-1">
              <Coins className="w-3.5 h-3.5 text-purple-400" /> 4. Xu Giới Thiệu Đã Nhận
            </span>
            <div className="text-2xl font-black text-purple-300 font-mono">
              {(affiliateData.referralBonusCoinsTotal || activatedReferrals.length * 20000).toLocaleString()} Xu
            </div>
            <p className="text-[10px] text-purple-200 font-mono">
              {isGrowthPackagesHidden ? 'Nằm trong Ví Tương Tác Chéo' : 'Nằm trong Ô Thưởng Mua Gói'}
            </p>
          </div>
        </div>

        {/* BỘ LỌC THEO DÕI CHI TIẾT TỪNG NGƯỜI ĐƯỢC GIỚI THIỆU */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setReferralTab('all')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold font-mono cursor-pointer transition-colors ${
                referralTab === 'all'
                  ? 'bg-purple-600 text-white shadow-md'
                  : 'bg-white/5 text-slate-300 hover:bg-white/10 border border-white/10'
              }`}
            >
              Tất cả thành viên mới ({allReferrals.length})
            </button>
            <button
              type="button"
              onClick={() => setReferralTab('pending_no_task')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold font-mono cursor-pointer transition-colors flex items-center gap-1.5 ${
                referralTab === 'pending_no_task'
                  ? 'bg-amber-500 text-slate-950 shadow-md'
                  : 'bg-amber-500/15 text-amber-300 hover:bg-amber-500/25 border border-amber-500/35'
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Chưa làm nhiệm vụ — Cần nhắn hỏi thăm ({pendingReferrals.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setReferralTab('activated_done_task')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold font-mono cursor-pointer transition-colors ${
                referralTab === 'activated_done_task'
                  ? 'bg-emerald-600 text-white shadow-md'
                  : 'bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25 border border-emerald-500/30'
              }`}
            >
              ✅ Đã làm nhiệm vụ (+20K Xu) ({activatedReferrals.length})
            </button>
            <button
              type="button"
              onClick={() => setReferralTab('link_clicks')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold font-mono cursor-pointer transition-colors ${
                referralTab === 'link_clicks'
                  ? 'bg-cyan-600 text-white shadow-md'
                  : 'bg-cyan-500/15 text-cyan-300 hover:bg-cyan-500/25 border border-cyan-500/30'
              }`}
            >
              👆 Người bấm vào link ({clickVisitEvents.length})
            </button>
          </div>

          {referralTab === 'link_clicks' ? (
            <div className="p-4 rounded-2xl bg-black/45 border border-white/10 space-y-2">
              {clickVisitEvents.length === 0 ? (
                <div className="text-center py-6 text-xs text-slate-400 font-mono">
                  Chưa có lượt bấm link mới. Hãy chia sẻ đường link giới thiệu ở trên cho bạn bè để theo dõi trực tiếp từng lượt bấm vào link &amp; tham gia!
                </div>
              ) : (
                clickVisitEvents.slice(0, 30).map((evt) => (
                  <div key={evt.id} className="p-3 rounded-xl bg-white/[0.03] border border-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs font-mono">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                          evt.type === 'signup' ? 'bg-purple-500/25 text-purple-200' : 'bg-cyan-500/20 text-cyan-300'
                        }`}>
                          {evt.type === 'signup' ? 'MỚI ĐĂNG KÝ THAM GIA' : evt.type === 'click' ? 'BẤM VÀO LINK' : 'TRUY CẬP WEB'}
                        </span>
                        <span className="font-bold text-white">{evt.actorName}</span>
                        {evt.actorEmail && <span className="text-slate-400">({evt.actorEmail})</span>}
                      </div>
                      <p className="text-[11px] text-slate-300">{evt.note}</p>
                    </div>
                    <span className="text-[10px] text-slate-500 shrink-0">{evt.timestamp}</span>
                  </div>
                ))
              )}
            </div>
          ) : (
            <div className="divide-y divide-white/10 rounded-2xl bg-black/45 border border-white/10 overflow-hidden">
              {(referralTab === 'pending_no_task'
                ? pendingReferrals
                : referralTab === 'activated_done_task'
                  ? activatedReferrals
                  : allReferrals
              ).length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400 font-mono">
                  {referralTab === 'pending_no_task'
                    ? 'Tuyệt vời! Hiện không có thành viên nào đang bị treo chưa làm nhiệm vụ.'
                    : 'Chưa có thành viên được giới thiệu trong danh sách này. Hãy gửi Link Giới Thiệu ở trên để mời bạn mới tham gia!'}
                </div>
              ) : (
                (referralTab === 'pending_no_task'
                  ? pendingReferrals
                  : referralTab === 'activated_done_task'
                    ? activatedReferrals
                    : allReferrals
                ).map((ref) => {
                  const socialUrl = getSocialProfileUrl(ref);
                  return (
                    <div
                      key={ref.id}
                      className={`p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 text-xs ${
                        !ref.hasCompletedTask ? 'bg-amber-950/15' : ''
                      }`}
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <img
                          src={ref.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(ref.username)}&background=0f172a&color=fff&bold=true`}
                          alt=""
                          className="h-11 w-11 rounded-2xl object-cover border border-white/20 shrink-0"
                        />
                        <div className="space-y-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-black text-white text-sm">{ref.username}</span>
                            {ref.email && (
                              <span className="text-[11px] text-cyan-300 font-mono">{ref.email}</span>
                            )}
                            {ref.tiktokHandle && (
                              <span className="px-2 py-0.5 rounded bg-white/10 text-slate-200 text-[10px] font-mono">
                                TikTok: {ref.tiktokHandle}
                              </span>
                            )}
                            {ref.facebookHandle && (
                              <span className="px-2 py-0.5 rounded bg-blue-500/20 text-blue-200 text-[10px] font-mono">
                                FB: {ref.facebookHandle}
                              </span>
                            )}
                            {ref.youtubeHandle && (
                              <span className="px-2 py-0.5 rounded bg-red-500/20 text-red-200 text-[10px] font-mono">
                                YT: {ref.youtubeHandle}
                              </span>
                            )}
                          </div>

                          <div className="text-[11px] text-slate-400 font-mono">
                            Tham gia: <strong className="text-slate-200">{ref.joinedDate}</strong> • Nhiệm vụ đã làm:{' '}
                            <strong className={ref.hasCompletedTask ? 'text-emerald-400' : 'text-amber-400'}>
                              {ref.completedTasksCount ?? (ref.hasCompletedTask ? 1 : 0)} nhiệm vụ
                            </strong>
                          </div>

                          {ref.hasCompletedTask ? (
                            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-500/35 text-emerald-300 text-[11px] font-mono font-bold">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                              <span>
                                {isGrowthPackagesHidden
                                  ? 'Đã nối MXH & làm 1 nhiệm vụ • Bạn đã nhận +20.000 Xu vào Ví Tương Tác Chéo'
                                  : 'Đã nối MXH & làm 1 nhiệm vụ • Bạn đã nhận +20.000 Xu vào Ô Thưởng Mua Gói'}
                              </span>
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-500/20 border border-amber-500/40 text-amber-200 text-[11px] font-mono font-bold">
                              <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                              <span>Đã tham gia nhưng CHƯA làm nhiệm vụ — Hãy nhắn hỏi thăm để bạn ấy nối MXH &amp; làm 1 nhiệm vụ mở khóa +20.000 Xu!</span>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Cột Hành Động Tương Tác Nhắn Tin Hỏi Thăm & Trạng Thái Thưởng */}
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {!ref.hasCompletedTask ? (
                          <>
                            <button
                              type="button"
                              onClick={() => handleChatInPlatform(ref)}
                              className="px-3 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-[11px] font-mono flex items-center gap-1.5 cursor-pointer shadow"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                              <span>Nhắn Tin Hỏi Thăm</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemindPendingMember(ref)}
                              className="px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-[11px] font-mono flex items-center gap-1.5 cursor-pointer shadow"
                            >
                              <Copy className="w-3.5 h-3.5" />
                              <span>Copy Lời Nhắc Làm 1 NV</span>
                            </button>
                            {socialUrl && (
                              <a
                                href={socialUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-[11px] font-mono inline-flex items-center gap-1"
                              >
                                <span>Mở Kênh</span>
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </>
                        ) : (
                          <div className="text-right font-mono px-3 py-1.5 rounded-xl bg-purple-500/15 border border-purple-500/30">
                            <div className="text-[10px] text-purple-200">
                              {isGrowthPackagesHidden ? 'Đã cộng Ví Tương Tác Chéo:' : 'Đã cộng Ô Thưởng Mua Gói:'}
                            </div>
                            <div className="text-sm font-black text-purple-300">+20.000 Xu</div>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>

      {/* ======================================================================== */}
      {/* PHẦN 2 (RIÊNG BIỆT 100%): TIẾP THỊ LIÊN KẾT BÁN GÓI (Ẩn khi tắt gói)     */}
      {/* ======================================================================== */}
      {!isGrowthPackagesHidden && (
      <>
      <div className="p-5 sm:p-6 rounded-3xl bg-[#0D111E] border-2 border-amber-500/35 space-y-5 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-400 shrink-0">
              <DollarSign className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-black text-white uppercase font-display">
                Phần 2: Tiếp Thị Liên Kết Đại Lý Bán Gói (Hoa Hồng Tiền Mặt 20% – 35% VNĐ • Tách Riêng)
              </h3>
              <p className="text-xs text-amber-300 font-mono mt-0.5">
                Hạch toán riêng bằng Tiền Mặt VNĐ khi khách mua gói dịch vụ • Rút tối thiểu 100.000đ lúc 10:00 Sáng Thứ Hai hàng tuần hoặc dùng mua gói
              </p>
            </div>
          </div>

          <span className="px-3 py-1 rounded-full text-xs font-bold font-mono bg-amber-500/20 text-amber-300 border border-amber-500/35 shrink-0">
            HẠNG {affiliateData.tier.toUpperCase()} ({affiliateData.commissionRate})
          </span>
        </div>

        {/* ĐƯỜNG LINK TIẾP THỊ LIÊN KẾT BÁN GÓI RIÊNG & TÙY CHỈNH ĐUÔI LINK REF */}
        <div className="p-4 rounded-2xl bg-amber-950/25 border border-amber-500/35 space-y-3 text-xs">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="font-bold text-amber-200 font-mono uppercase flex items-center gap-1.5">
              <ShoppingBag className="w-3.5 h-3.5 text-amber-400" />
              <span>Đường Link Tiếp Thị Liên Kết Bán Gói Dịch Vụ (Nhận 20% – 35% Tiền Mặt):</span>
            </span>
            <span className="text-[10px] text-emerald-300 font-mono font-bold">
              Lưu Cookie bảo trợ 30 ngày • Đuôi Ref: {effectiveRefCode}
            </span>
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <div className="flex-1 bg-black/60 px-3.5 py-2.5 rounded-xl border border-white/10 font-mono text-amber-300 font-bold truncate select-all">
              {affiliateSalesLink}
            </div>
            <button
              type="button"
              onClick={() => {
                setCustomSlugInput(effectiveRefCode);
                setIsEditingAffSlug(!isEditingAffSlug);
              }}
              className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-amber-200 font-bold font-mono border border-amber-400/35 flex items-center justify-center gap-1.5 cursor-pointer shrink-0 transition-all"
            >
              <span>{isEditingAffSlug ? 'Đóng' : '✏️ Đổi Đuôi Link'}</span>
            </button>
            <button
              type="button"
              onClick={handleCopyAffiliateLink}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 text-slate-950 font-black font-mono flex items-center justify-center gap-1.5 cursor-pointer shrink-0 shadow-lg"
            >
              {copiedAff ? <Check className="w-4 h-4 text-slate-950" /> : <Copy className="w-4 h-4" />}
              <span>{copiedAff ? 'Đã Sao Chép Link Bán Gói' : 'Sao Chép Link Affiliate'}</span>
            </button>
          </div>

          {isEditingAffSlug && (
            <form onSubmit={handleSaveCustomSlug} className="p-3.5 rounded-2xl bg-black/65 border border-amber-500/40 space-y-2.5 animate-in fade-in duration-150">
              <div className="flex items-center justify-between gap-2 flex-wrap text-[11px] font-mono">
                <span className="font-bold text-amber-300 uppercase">⚙️ Đổi Tên Đuôi Link Ref Tùy Ý (Lưu Vĩnh Viễn • Không Tự Đổi):</span>
                <span className="text-slate-400">Mã cũ vẫn hoạt động bình thường khi chia sẻ</span>
              </div>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <div className="flex-1 flex items-center bg-slate-900 border border-white/20 rounded-xl overflow-hidden focus-within:border-amber-400">
                  <span className="pl-3 pr-1 text-slate-500 font-mono text-[11px] shrink-0">{originUrl}/?ref=</span>
                  <input
                    type="text"
                    value={customSlugInput}
                    onChange={(e) => setCustomSlugInput(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ''))}
                    placeholder="TEN_CUA_BAN"
                    maxLength={30}
                    className="flex-1 bg-transparent py-2 pr-2 text-amber-300 font-mono font-bold text-xs focus:outline-none min-w-0"
                  />
                  <span className="pr-3 text-slate-500 font-mono text-[11px] shrink-0">&amp;src=affiliate</span>
                </div>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:brightness-110 text-white font-black text-xs font-mono cursor-pointer shrink-0 shadow"
                >
                  💾 Lưu Đuôi Link Ngay
                </button>
              </div>
            </form>
          )}
        </div>

        {/* 4 CHỈ SỐ PHỄU ĐƠN HÀNG TIẾP THỊ LIÊN KẾT */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-3.5 rounded-2xl bg-black/50 border border-white/10 space-y-1">
            <span className="text-[10px] text-slate-400 font-mono flex items-center gap-1">
              <Globe className="w-3.5 h-3.5 text-blue-400" /> Vào Trang Gói
            </span>
            <div className="text-xl font-black text-blue-400 font-mono">
              {(affiliateData.totalVisits ?? affiliateData.totalClicks ?? 0).toLocaleString()}
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-black/50 border border-white/10 space-y-1">
            <span className="text-[10px] text-slate-400 font-mono flex items-center gap-1">
              <ShoppingCart className="w-3.5 h-3.5 text-pink-400" /> Thêm Giỏ Hàng
            </span>
            <div className="text-xl font-black text-pink-400 font-mono">
              {(affiliateData.totalCartAdds || 0).toLocaleString()}
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-black/50 border border-white/10 space-y-1">
            <span className="text-[10px] text-slate-400 font-mono flex items-center gap-1">
              <ShoppingBag className="w-3.5 h-3.5 text-emerald-400" /> Đơn Mua Thành Công
            </span>
            <div className="text-xl font-black text-emerald-400 font-mono">
              {(affiliateData.totalPurchases || 0).toLocaleString()}
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-black/50 border border-amber-500/30 space-y-1">
            <span className="text-[10px] text-amber-300 font-mono">Tổng Hoa Hồng VNĐ</span>
            <div className="text-xl font-black text-amber-400 font-mono">
              {affiliateData.totalCommissionVND}
            </div>
          </div>
        </div>

        {/* BẢNG CẤP BẬC HOA HỒNG BÁN GÓI */}
        <div className="space-y-3">
          <h4 className="text-xs font-bold text-white uppercase font-mono tracking-wider flex items-center gap-1.5">
            <Award className="w-4 h-4 text-amber-400" />
            <span>Bảng Cấp Bậc Hoa Hồng Bán Gói Dịch Vụ (20% – 35%)</span>
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {AFFILIATE_TIER_LEVELS.map((tier) => {
              const isCurrent =
                affiliateData.tier.toLowerCase() === tier.tierId ||
                (tier.tierId === 'diamond' && affiliateData.tier === 'Kim Cương') ||
                (tier.tierId === 'gold' && affiliateData.tier === 'Vàng') ||
                (tier.tierId === 'silver' && affiliateData.tier === 'Bạc');
              return (
                <div
                  key={tier.tierId}
                  className={`p-4 rounded-2xl border space-y-1.5 relative ${
                    isCurrent ? 'bg-amber-950/30 border-amber-500/60' : 'bg-black/40 border-white/10'
                  }`}
                >
                  {isCurrent && (
                    <span className="px-1.5 py-0.5 rounded text-[8px] font-black font-mono bg-amber-500 text-black uppercase">
                      ĐANG ÁP DỤNG
                    </span>
                  )}
                  <div className="font-bold text-white text-xs font-display">{tier.name}</div>
                  <div className="text-2xl font-black font-mono text-amber-400">{tier.ratePercent}%</div>
                  <p className="text-[10px] text-slate-400 leading-relaxed">{tier.description}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* NHẬT KÝ ĐƠN HÀNG & HOA HỒNG AFFILIATE */}
        <div className="p-4 rounded-2xl bg-black/40 border border-white/10 space-y-2.5">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="font-bold text-amber-300 uppercase flex items-center gap-1.5">
              <Activity className="w-4 h-4" />
              <span>Nhật Ký Giỏ Hàng, Mua Gói &amp; Hoa Hồng Tiếp Thị Liên Kết ({affiliateSaleEvents.length})</span>
            </span>
            <span className="text-[10px] text-emerald-400">Đồng bộ Admin &amp; Supabase</span>
          </div>
          {affiliateSaleEvents.length === 0 ? (
            <p className="text-xs text-slate-400 font-mono py-3 text-center">
              Chưa phát sinh giao dịch mua gói từ link Affiliate. Khi khách thêm giỏ hàng hoặc mua gói dịch vụ, hoa hồng 20%–35% VNĐ sẽ hiển thị tại đây.
            </p>
          ) : (
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {affiliateSaleEvents.slice(0, 25).map((evt) => (
                <div key={evt.id} className="p-3 rounded-xl bg-white/[0.03] border border-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs font-mono">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-black uppercase">
                        {evt.type === 'purchase' ? 'MUA GÓI' : evt.type === 'add_to_cart' ? 'GIỎ HÀNG' : evt.type === 'spend_commission' ? 'MUA BẰNG HOA HỒNG' : 'RÚT HOA HỒNG'}
                      </span>
                      <span className="text-white font-bold">{evt.actorName}</span>
                      {evt.commissionVND ? <span className="text-emerald-400 font-black">+{evt.commissionVND.toLocaleString()}đ</span> : null}
                    </div>
                    <p className="text-[11px] text-slate-300 mt-0.5">{evt.note}</p>
                  </div>
                  <span className="text-[10px] text-slate-500 shrink-0">{evt.timestamp}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ======================================================================== */}
      {/* KHỐI 3: TÀI KHOẢN NGÂN HÀNG NHẬN HOA HỒNG TIẾP THỊ LIÊN KẾT              */}
      {/* ======================================================================== */}
      <form
        onSubmit={handleSaveAffiliateBank}
        className="p-5 sm:p-6 rounded-3xl bg-gradient-to-br from-emerald-950/35 via-[#0D111E] to-black border border-emerald-500/35 space-y-4 shadow-xl"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-500/35 flex items-center justify-center text-emerald-400">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-black text-white uppercase font-display tracking-wide">
                Tài Khoản Ngân Hàng Nhận Hoa Hồng Tiếp Thị Liên Kết (VNĐ)
              </h3>
              <p className="text-[11px] text-slate-400 font-mono">
                Giải ngân định kỳ <strong className="text-amber-300">10:00 Sáng Thứ Hai hàng tuần</strong> • Mức rút tối thiểu <strong className="text-emerald-300">{MIN_AFF_WITHDRAW.toLocaleString()}đ</strong> (Chỉ áp dụng cho Hoa Hồng Bán Gói VNĐ, không áp dụng cho 20.000 Xu giới thiệu mua gói)
              </p>
            </div>
          </div>
          {bankSaved && (
            <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-mono font-bold border border-emerald-500/40">
              ✓ Đã lưu &amp; đồng bộ Admin
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div className="space-y-1">
            <label className="text-slate-300 font-bold flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-emerald-400" />
              <span>Ngân hàng / Ví MoMo</span>
            </label>
            <select
              value={affBankName}
              onChange={(e) => setAffBankName(e.target.value)}
              className="w-full bg-black/50 border border-white/15 rounded-xl px-3 py-2.5 text-white font-mono focus:outline-none focus:border-emerald-400"
            >
              {AFFILIATE_BANKS.map(b => (
                <option key={b} value={b} className="bg-slate-900 text-white">{b}</option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-slate-300 font-bold flex items-center gap-1.5">
              <CreditCard className="w-3.5 h-3.5 text-emerald-400" />
              <span>Số tài khoản / SĐT MoMo</span>
            </label>
            <input
              type="text"
              value={affAccountNumber}
              onChange={(e) => setAffAccountNumber(e.target.value)}
              placeholder="Nhập số tài khoản nhận tiền..."
              className="w-full bg-black/50 border border-white/15 rounded-xl px-3 py-2.5 text-white font-mono placeholder-slate-500 focus:outline-none focus:border-emerald-400"
            />
          </div>

          <div className="space-y-1">
            <label className="text-slate-300 font-bold flex items-center gap-1.5">
              <UserIcon className="w-3.5 h-3.5 text-emerald-400" />
              <span>Tên chủ tài khoản</span>
            </label>
            <input
              type="text"
              value={affAccountHolder}
              onChange={(e) => setAffAccountHolder(e.target.value.toUpperCase())}
              placeholder="VD: NGUYEN VAN A"
              className="w-full bg-black/50 border border-white/15 rounded-xl px-3 py-2.5 text-white font-mono uppercase placeholder-slate-500 focus:outline-none focus:border-emerald-400"
            />
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-1">
          <p className="text-[11px] text-slate-400 font-mono flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>Số tiền hoa hồng ({availableAffVND.toLocaleString()}đ) có thể rút về ngân hàng (từ 100.000đ) hoặc dùng mua gói.</span>
          </p>
          <button
            type="submit"
            className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:brightness-110 text-slate-950 font-black text-xs uppercase font-mono shadow-lg cursor-pointer active:scale-95 shrink-0"
          >
            💾 Lưu Tài Khoản Ngân Hàng
          </button>
        </div>
      </form>
      </>
      )}
    </div>
  );
};
