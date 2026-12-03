import React, { useState, useEffect } from 'react';
import { useTikTokApp } from '../../context/TikTokAppContext';
import { GrowthServiceItem } from '../../types';
import { 
  SEPAY_BANK_CONFIG, 
  generateSepayQrUrl, 
  generateVietQrUrl 
} from '../../services/sepayService';
import { 
  X, 
  Check, 
  Copy, 
  AlertTriangle, 
  Clock, 
  QrCode,
  Sparkles,
  CheckCircle2,
  Coins,
  ShieldCheck,
  Link2,
  RefreshCw,
  ExternalLink,
  ClipboardList,
  PlusCircle,
  Award
} from 'lucide-react';

interface OrderServiceModalProps {
  packageItem: GrowthServiceItem | null;
  isOpen: boolean;
  onClose: () => void;
  onNavigate?: (screen: any) => void;
}

export const OrderServiceModal: React.FC<OrderServiceModalProps> = ({
  packageItem,
  isOpen,
  onClose,
  onNavigate
}) => {
  const { user, affiliateData, purchaseServicePackage, trackAffiliateEvent, showToast, addNotification } = useTikTokApp();
  const [targetUrl, setTargetUrl] = useState(user.tiktokConnected ? `https://www.tiktok.com/${user.tiktokConnected}` : '');
  const [error, setError] = useState('');
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [orderCode, setOrderCode] = useState('');
  const [qrLoaded, setQrLoaded] = useState(false);

  // Safe verification states: 'form' -> 'verifying' -> 'success'
  const [stage, setStage] = useState<'form' | 'verifying' | 'success'>('form');
  const [verifyProgress, setVerifyProgress] = useState<number>(20);
  const [confirmedRefId, setConfirmedRefId] = useState<string>('');

  // Livestream duration selection (1p, 3p, 10p, 30p, 90p)
  const [selectedDuration, setSelectedDuration] = useState<number>(3);

  // Polling check SePay payment status
  const [isCheckingApi, setIsCheckingApi] = useState(false);
  const [checkCount, setCheckCount] = useState(0);
  const [checkErrorMsg, setCheckErrorMsg] = useState('');
  const pollingRef = React.useRef<any>(null);
  const isCheckingOrderRef = React.useRef<boolean>(false);
  const hasOrderSucceededRef = React.useRef<boolean>(false);

  useEffect(() => {
    return () => {
      if (pollingRef.current) clearInterval(pollingRef.current);
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (packageItem && isOpen) {
      isCheckingOrderRef.current = false;
      hasOrderSucceededRef.current = false;
      const randomSuffix = Math.floor(10000 + Math.random() * 90000);
      setOrderCode(`AVAPKG${randomSuffix}`);
      setQrLoaded(false);
      setError('');
      setStage('form');
      setVerifyProgress(20);
      setConfirmedRefId('');

      // Ghi nhận sự kiện Affiliate: Thêm vào giỏ hàng — gắn đúng mã người giới thiệu thật (referredBy / cookie 30 ngày)
      try {
        const sponsorRefCode = (user?.referredBy || '').trim().toUpperCase();
        if (sponsorRefCode) {
          trackAffiliateEvent({
            type: 'add_to_cart',
            refCode: sponsorRefCode,
            actorName: user?.name || 'Thành viên',
            actorEmail: user?.email || '',
            packageTitle: packageItem.title,
            amountVND: packageItem.priceNum,
            note: `Đã thêm gói "${packageItem.title}" (${packageItem.priceNum.toLocaleString()}đ) vào giỏ hàng thanh toán`
          });
        }
      } catch {}

      // Auto-fill targetUrl matching the package's platform
      const pkgPlatform = packageItem.platform || 'tiktok';
      if (pkgPlatform === 'youtube') {
        setTargetUrl(
          user.youtubeProfileUrl ||
            (user.youtubeConnected ? `https://www.youtube.com/${user.youtubeConnected.startsWith('@') ? user.youtubeConnected : '@' + user.youtubeConnected}` : '')
        );
      } else if (pkgPlatform === 'facebook') {
        setTargetUrl(
          user.facebookProfileUrl ||
            (user.facebookConnected ? `https://www.facebook.com/${user.facebookConnected.replace(/^@/, '')}` : '')
        );
      } else {
        setTargetUrl(user.tiktokConnected ? `https://www.tiktok.com/${user.tiktokConnected}` : '');
      }

      if (packageItem.title.includes('1 Phút') || packageItem.unit.includes('1 phút')) setSelectedDuration(1);
      else if (packageItem.title.includes('10 Phút') || packageItem.unit.includes('10 phút')) setSelectedDuration(10);
      else if (packageItem.title.includes('30 Phút') || packageItem.unit.includes('30 phút')) setSelectedDuration(30);
      else if (packageItem.title.includes('90 Phút') || packageItem.unit.includes('90p')) setSelectedDuration(90);
      else setSelectedDuration(3);
    }
  }, [packageItem, isOpen, user.tiktokConnected, user.facebookConnected, user.facebookProfileUrl, user.youtubeConnected, user.youtubeProfileUrl]);

  if (!isOpen || !packageItem) return null;

  const pkgPlatform = packageItem.platform || 'tiktok';
  const pkgPlatformLabel = pkgPlatform === 'youtube' ? 'YouTube' : pkgPlatform === 'facebook' ? 'Facebook Fanpage' : 'TikTok';
  const resolveChannelTarget = () => {
    const trimmed = targetUrl.trim();
    if (trimmed) return trimmed;
    if (pkgPlatform === 'youtube') return user?.youtubeProfileUrl || user?.youtubeConnected || user?.handle || user?.name || 'Kênh YouTube';
    if (pkgPlatform === 'facebook') return user?.facebookProfileUrl || user?.facebookConnected || user?.handle || user?.name || 'Fanpage Facebook';
    return user?.tiktokConnected || user?.handle || user?.name || 'Tài khoản TikTok';
  };

  const isLivestream = packageItem.category === 'livestream';

  // Dynamic price calculation if livestream
  let effectivePriceNum = packageItem.priceNum;
  if (isLivestream) {
    if (selectedDuration === 1) effectivePriceNum = Math.round(packageItem.targetQuantity * 350);
    else if (selectedDuration === 3) effectivePriceNum = Math.round(packageItem.targetQuantity * 500);
    else if (selectedDuration === 10) effectivePriceNum = Math.round(packageItem.targetQuantity * 900);
    else if (selectedDuration === 30) effectivePriceNum = Math.round(packageItem.targetQuantity * 1500);
    else if (selectedDuration === 90) effectivePriceNum = Math.round(packageItem.targetQuantity * 2500);
    effectivePriceNum = Math.max(35000, effectivePriceNum);
  }

  // CHIẾN LƯỢC TÁI SỬ DỤNG XU: Mua gói bằng Xu dùng Ví Xu Nạp (depositCoins) + Ví Xu Làm Nhiệm Vụ (missionCoins) (ưu tiên trừ Ví Xu Nạp trước!)
  const depositCoins = user?.depositCoins ?? 0;
  const crossFollowCoins = user?.crossFollowCoins ?? 0;
  const missionCoins = user?.missionCoins ?? Math.max(0, (user?.avaliveCoins || 0) - crossFollowCoins - depositCoins);
  const totalSpendableCoins = depositCoins + missionCoins;
  const isCoinsEnough = totalSpendableCoins >= effectivePriceNum;
  const affiliateBalanceVND = user?.affiliateBalanceVND ?? (affiliateData?.availableCommissionVND ?? 0);
  const isAffiliateEnough = affiliateBalanceVND >= effectivePriceNum;

  const handleCopy = (text: string, field: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    showToast(`Đã sao chép: ${text}`);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const validateTargetUrl = (): boolean => {
    setError('');
    return true;
  };

  const checkPaymentStatus = async (showFeedback = false) => {
    if (isCheckingOrderRef.current || hasOrderSucceededRef.current) return;
    isCheckingOrderRef.current = true;
    setIsCheckingApi(true);
    setCheckCount(prev => prev + 1);

    try {
      const res = await fetch(`/api/check-payment?orderCode=${encodeURIComponent(orderCode)}&amount=${effectivePriceNum}`);
      const data = await res.json();

      if (data && data.verified === true && !hasOrderSucceededRef.current) {
        hasOrderSucceededRef.current = true;
        if (pollingRef.current) clearInterval(pollingRef.current);
        const refId = data.transaction?.referenceCode || `SEPAY_TCB_${Date.now().toString().slice(-8)}`;
        setConfirmedRefId(refId);

        const packageToOrder: GrowthServiceItem = {
          ...packageItem,
          priceNum: effectivePriceNum,
          price: `${effectivePriceNum.toLocaleString()}đ`,
          title: isLivestream 
            ? `${packageItem.title.replace(/\(.*?\)/g, '').trim()} (${selectedDuration} Phút)`
            : packageItem.title,
          unit: isLivestream ? `Mắt xem / ${selectedDuration} phút` : packageItem.unit
        };

        const channelTarget = resolveChannelTarget();

        // 1. Kích hoạt gói dịch vụ bằng thanh toán SePay VietQR (chỉ chạy đúng 1 lần duy nhất)
        const ok = purchaseServicePackage(packageToOrder, channelTarget, undefined, 'sepay');
        if (!ok) {
          hasOrderSucceededRef.current = false;
          return;
        }

        // 2. Gửi thông báo xác nhận kích hoạt gói
        addNotification({
          type: 'boosted_campaign',
          title: `🎉 Thanh Toán SePay Thành Công — Gói Đang Chạy!`,
          message: `SePay đã xác nhận thanh toán gói "${packageToOrder.title}" (${effectivePriceNum.toLocaleString()}đ qua Techcombank, Ref: ${refId}). Gói đã được đẩy lên hàng đợi phân phối tự động đến khi đủ 100%!`,
          rewardCoins: 0
        });

        // 3. Chuyển sang màn hình chúc mừng
        setStage('success');
        showToast(`🎉 SePay xác nhận thành công! Gói "${packageToOrder.title}" đã bắt đầu chạy.`);
      } else {
        setCheckErrorMsg(data?.message || 'Hệ thống chưa nhận được biến động số dư ghi có từ Techcombank (19035907828017). Vui lòng kiểm tra lại lệnh chuyển khoản.');
        if (showFeedback) {
          showToast('⏳ Chưa nhận được tiền. Đang tiếp tục kiểm tra...');
        }
      }
    } catch (err) {
      setCheckErrorMsg('Đang kiểm tra kết nối với cổng SePay VietQR...');
    } finally {
      isCheckingOrderRef.current = false;
      setIsCheckingApi(false);
    }
  };

  // Xác nhận đã thanh toán chuyển khoản SePay VietQR -> Quy trình chờ SePay đối soát an toàn
  const handleConfirmSepayPayment = () => {
    setStage('verifying');
    setCheckErrorMsg('');
    setCheckCount(1);

    // Kiểm tra ngay lần đầu
    checkPaymentStatus(true);

    // Polling mỗi 3.5s
    if (pollingRef.current) clearInterval(pollingRef.current);
    pollingRef.current = setInterval(() => {
      checkPaymentStatus(false);
    }, 3500);
  };

  // Admin Manual Bypass cho quocthiencr90@gmail.com
  const handleAdminTestApprove = () => {
    if (user?.email !== 'quocthiencr90@gmail.com') return;
    if (pollingRef.current) clearInterval(pollingRef.current);
    const refId = `ADMIN_TEST_${Date.now().toString().slice(-6)}`;
    setConfirmedRefId(refId);

    const packageToOrder: GrowthServiceItem = {
      ...packageItem,
      priceNum: effectivePriceNum,
      price: `${effectivePriceNum.toLocaleString()}đ`,
      title: isLivestream 
        ? `${packageItem.title.replace(/\(.*?\)/g, '').trim()} (${selectedDuration} Phút)`
        : packageItem.title,
      unit: isLivestream ? `Mắt xem / ${selectedDuration} phút` : packageItem.unit
    };

    const channelTarget = resolveChannelTarget();
    const ok = purchaseServicePackage(packageToOrder, channelTarget, undefined, 'sepay');
    if (!ok) return;
    addNotification({
      type: 'boosted_campaign',
      title: `🎉 Kích Hoạt Gói Thành Công (Admin Test)`,
      message: `Admin duyệt thử nghiệm SePay gói "${packageToOrder.title}" (${effectivePriceNum.toLocaleString()}đ). Chiến dịch đã bắt đầu chạy đến khi đủ 100%!`,
      rewardCoins: 0
    });
    setStage('success');
    showToast(`🎉 Đã duyệt thử nghiệm & kích hoạt gói "${packageToOrder.title}" thành công!`);
  };

  // Thanh toán bằng số dư Ví Xu (Ưu tiên trừ Ví Xu Follow Chéo trước -> Ví Xu Nhiệm Vụ)
  const handlePayWithCoins = () => {
    if (!isCoinsEnough) {
      setError('Số dư Xu không đủ. Vui lòng chuyển khoản ngân hàng qua mã QR SePay bên dưới.');
      return;
    }

    const packageToOrder: GrowthServiceItem = {
      ...packageItem,
      priceNum: effectivePriceNum,
      price: `${effectivePriceNum.toLocaleString()}đ`,
      title: isLivestream 
        ? `${packageItem.title.replace(/\(.*?\)/g, '').trim()} (${selectedDuration} Phút)`
        : packageItem.title,
      unit: isLivestream ? `Mắt xem / ${selectedDuration} phút` : packageItem.unit
    };

    const channelTarget = resolveChannelTarget();
    const ok = purchaseServicePackage(packageToOrder, channelTarget, undefined, 'coins');
    if (ok) {
      onClose();
    }
  };

  // Thanh toán bằng Tiền Hoa Hồng Tiếp Thị Liên Kết (Affiliate VNĐ) — Mua bất kỳ gói nào!
  const handlePayWithAffiliate = () => {
    if (!isAffiliateEnough) {
      setError(`Số dư Hoa hồng Tiếp thị liên kết (${affiliateBalanceVND.toLocaleString()}đ) chưa đủ để mua gói ${effectivePriceNum.toLocaleString()}đ.`);
      return;
    }

    const packageToOrder: GrowthServiceItem = {
      ...packageItem,
      priceNum: effectivePriceNum,
      price: `${effectivePriceNum.toLocaleString()}đ`,
      title: isLivestream 
        ? `${packageItem.title.replace(/\(.*?\)/g, '').trim()} (${selectedDuration} Phút)`
        : packageItem.title,
      unit: isLivestream ? `Mắt xem / ${selectedDuration} phút` : packageItem.unit
    };

    const channelTarget = resolveChannelTarget();
    const ok = purchaseServicePackage(packageToOrder, channelTarget, undefined, 'affiliate');
    if (ok) {
      showToast(`🎉 Đã dùng ${effectivePriceNum.toLocaleString()}đ Hoa Hồng Affiliate mua gói "${packageToOrder.title}"!`);
      onClose();
    }
  };

  const sepayQrUrl = generateSepayQrUrl({
    amount: effectivePriceNum,
    orderCode: orderCode || 'AVAPKG'
  });

  const fallbackVietQrUrl = generateVietQrUrl({
    amount: effectivePriceNum,
    orderCode: orderCode || 'AVAPKG'
  });

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-[#0D111E] border border-purple-500/40 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        
        {/* Header Tối Giản, Sang Trọng */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10 bg-gradient-to-r from-purple-950/40 via-[#0D111E] to-[#0D111E]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-purple-600 to-rose-500 flex items-center justify-center text-white shadow-lg shadow-purple-600/30">
              <QrCode className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-white font-display">
                {stage === 'success' ? 'Kích Hoạt Gói Thành Công' : 'Thanh Toán Gói Dịch Vụ'}
              </h3>
              <p className="text-xs text-slate-400">
                {stage === 'success' ? 'SePay đã xác nhận đã nhận tiền' : 'Quét mã SePay VietQR kích hoạt tự động 24/7'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/5 text-slate-400 hover:text-white hover:bg-white/10 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* STAGE 1: FORM THÔNG TIN GÓI + MÃ QR THANH TOÁN SEPAY */}
        {stage === 'form' && (
          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
            
            {/* THÔNG TIN GÓI DỊCH VỤ */}
            <div className="p-4 bg-white/5 rounded-2xl border border-white/10 space-y-3">
              <div className="flex justify-between items-start">
                <div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[10px] font-bold font-mono px-2 py-0.5 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30">
                      {packageItem.badge || packageItem.tag || 'GÓI TĂNG TRƯỞNG'}
                    </span>
                    {packageItem.retentionRate && (
                      <span className="text-[10px] font-bold font-mono px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                        {packageItem.retentionRate}
                      </span>
                    )}
                    {packageItem.weeklySlotBonus && (
                      <span className="text-[10px] font-bold font-mono px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                        +{packageItem.weeklySlotBonus} Slot Tuần
                      </span>
                    )}
                  </div>
                  <h4 className="text-sm font-bold text-white mt-1.5">
                    {isLivestream 
                      ? `${packageItem.title.replace(/\(.*?\)/g, '').trim()} (${selectedDuration} Phút)` 
                      : packageItem.title}
                  </h4>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Số lượng: <strong className="text-white font-mono">{packageItem.targetQuantity.toLocaleString()} {isLivestream ? `Mắt xem (${selectedDuration} phút)` : packageItem.unit}</strong>
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-[11px] text-slate-400 uppercase font-mono">Giá thanh toán</span>
                  <div className="text-lg font-black text-amber-400 font-mono">
                    {effectivePriceNum.toLocaleString()}đ
                  </div>
                  <div className="text-[10px] text-emerald-400 font-mono flex items-center justify-end gap-1">
                    <Sparkles className="w-3 h-3" />
                    <span>SePay duyệt tức thì</span>
                  </div>
                </div>
              </div>

              {/* VIP Benefits & Rights */}
              {packageItem.benefits && packageItem.benefits.length > 0 && (
                <div className="pt-2 border-t border-white/5 space-y-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400 font-mono flex items-center gap-1">
                    <Award className="w-3 h-3 text-amber-400" /> Quyền Lợi & Đặc Quyền Khi Mua Gói:
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {packageItem.benefits.map((benefit, i) => (
                      <div key={i} className="flex items-start gap-1.5 text-[11px] text-slate-200">
                        <CheckCircle2 className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                        <span>{benefit}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Nếu là Livestream: Chọn mốc thời gian */}
              {isLivestream && (
                <div className="pt-2 border-t border-white/5 space-y-2">
                  <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-rose-400" />
                    <span>Mốc thời gian xem Live:</span>
                  </span>
                  <div className="grid grid-cols-5 gap-1.5">
                    {[
                      { mins: 1, label: '1P' },
                      { mins: 3, label: '3P' },
                      { mins: 10, label: '10P' },
                      { mins: 30, label: '30P' },
                      { mins: 90, label: '90P' },
                    ].map(tier => (
                      <button
                        key={tier.mins}
                        type="button"
                        onClick={() => setSelectedDuration(tier.mins)}
                        className={`py-1.5 rounded-xl border text-center font-mono text-xs font-bold transition-all cursor-pointer ${
                          selectedDuration === tier.mins
                            ? 'bg-purple-600 text-white border-purple-400 shadow-md shadow-purple-600/30'
                            : 'bg-black/30 border-white/10 text-slate-400 hover:text-white'
                        }`}
                      >
                        {tier.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* THÔNG TIN TÀI KHOẢN KÍCH HOẠT GÓI */}
            <div className="p-3.5 bg-gradient-to-r from-amber-500/10 via-purple-500/10 to-indigo-500/10 border border-amber-500/30 rounded-2xl flex items-center justify-between shadow-md">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
                  <Coins className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-bold text-white flex items-center gap-1.5">
                    <span>Tài Khoản Kích Hoạt Gói:</span>
                    <span className="text-amber-300 font-mono font-black">{user.name} ({user.handle})</span>
                  </div>
                  <div className="text-[11px] text-slate-300">
                    Đẩy ngay <strong className="text-amber-400">{packageItem.targetQuantity.toLocaleString()} {packageItem.unit}</strong>{packageItem.category === 'follow' ? ` (+ Tặng ${packageItem.targetQuantity.toLocaleString()} Lượt Xem 1:1)` : ''} chạy tự động đến khi đạt đủ 100%!
                  </div>
                </div>
              </div>
              <span className="hidden sm:inline-flex px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[10px] font-mono font-bold shrink-0">
                ⚡ Kích Hoạt Tự Động
              </span>
            </div>

            {/* LINK KÊNH / BÀI VIẾT / VIDEO KÍCH HOẠT CHIẾN DỊCH */}
            <div className="p-3.5 bg-white/5 border border-white/10 rounded-2xl space-y-1.5">
              <label className="text-[11px] font-bold text-slate-300 font-mono flex items-center gap-1.5">
                <Link2 className="w-3.5 h-3.5 text-cyan-400" />
                <span>Link {pkgPlatformLabel} kích hoạt chiến dịch ({packageItem.unit}):</span>
              </label>
              <input
                type="text"
                value={targetUrl}
                onChange={(e) => setTargetUrl(e.target.value)}
                placeholder={
                  pkgPlatform === 'youtube'
                    ? 'https://www.youtube.com/@tenkenh hoặc link video/shorts...'
                    : pkgPlatform === 'facebook'
                    ? 'https://www.facebook.com/tenfanpage hoặc link bài viết/Reels...'
                    : 'https://www.tiktok.com/@username hoặc link video/live...'
                }
                className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/10 focus:border-purple-400 outline-none text-xs text-white font-mono placeholder:text-slate-500"
              />
            </div>

            {error && (
              <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-xs text-rose-300 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* KHỐI THANH TOÁN SEPAY VIETQR */}
            <div className="p-4 bg-gradient-to-b from-[#111628] to-[#0A0D18] rounded-2xl border border-indigo-500/30 space-y-3.5 shadow-lg">
              
              <div className="flex items-center justify-between pb-2 border-b border-white/5">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                  <span className="text-xs font-black text-white font-mono uppercase tracking-wider">
                    Mã QR SePay VietQR (Techcombank)
                  </span>
                </div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  Tự động nhận diện
                </span>
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-4">
                
                {/* QR Image */}
                <div className="relative shrink-0 p-2.5 bg-white rounded-2xl shadow-xl flex flex-col items-center">
                  <img
                    src={sepayQrUrl}
                    alt="SePay VietQR Techcombank"
                    className="w-36 h-36 object-contain rounded-lg"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = fallbackVietQrUrl;
                    }}
                    onLoad={() => setQrLoaded(true)}
                  />
                  <div className="mt-1 flex items-center gap-1 text-[9px] font-bold text-slate-700 font-mono">
                    <span>Quét bằng mọi App Ngân Hàng</span>
                  </div>
                </div>

                {/* Chi tiết tài khoản Techcombank & Nội dung chuyển khoản */}
                <div className="flex-1 w-full space-y-2 text-xs">
                  
                  <div className="flex items-center justify-between p-2 rounded-xl bg-white/5 border border-white/5">
                    <span className="text-slate-400 text-[11px]">Ngân hàng:</span>
                    <span className="font-bold text-white font-mono">Techcombank (TCB)</span>
                  </div>

                  <div className="flex items-center justify-between p-2 rounded-xl bg-white/5 border border-white/5">
                    <span className="text-slate-400 text-[11px]">Số tài khoản:</span>
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono font-black text-emerald-400 text-sm">
                        {SEPAY_BANK_CONFIG.accountNumber}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopy(SEPAY_BANK_CONFIG.accountNumber, 'acc')}
                        className="p-1 rounded-lg bg-white/10 hover:bg-white/20 text-slate-300 transition-colors"
                        title="Sao chép số tài khoản"
                      >
                        {copiedField === 'acc' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-2 rounded-xl bg-white/5 border border-white/5">
                    <span className="text-slate-400 text-[11px]">Chủ tài khoản:</span>
                    <span className="font-bold text-white font-mono uppercase">
                      {SEPAY_BANK_CONFIG.accountName}
                    </span>
                  </div>

                  <div className="flex items-center justify-between p-2 rounded-xl bg-white/5 border border-white/5">
                    <span className="text-slate-400 text-[11px]">Số tiền:</span>
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono font-black text-amber-400 text-sm">
                        {effectivePriceNum.toLocaleString()} VNĐ
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopy(effectivePriceNum.toString(), 'amount')}
                        className="p-1 rounded-lg bg-white/10 hover:bg-white/20 text-slate-300 transition-colors"
                        title="Sao chép số tiền"
                      >
                        {copiedField === 'amount' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>

                  <div className="p-2 rounded-xl bg-purple-950/40 border border-purple-500/40 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-purple-300 text-[11px] font-bold">Nội dung CK (Bắt buộc):</span>
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono font-black text-rose-400 text-sm tracking-wider">
                          {orderCode}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopy(orderCode, 'code')}
                          className="px-2 py-0.5 rounded bg-purple-600 hover:bg-purple-500 text-white text-[10px] font-bold flex items-center gap-1 transition-all"
                        >
                          {copiedField === 'code' ? <Check className="w-3 h-3 text-white" /> : <Copy className="w-3 h-3" />}
                          <span>Chép mã</span>
                        </button>
                      </div>
                    </div>
                  </div>

                </div>
              </div>

            </div>

            {/* Action Buttons */}
            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={handleConfirmSepayPayment}
                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-red-600 via-rose-600 to-amber-600 hover:from-red-500 hover:to-amber-500 text-white font-black text-xs uppercase font-mono tracking-wider shadow-xl shadow-rose-950/40 flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                <span>Tôi Đã Chuyển Khoản Xong (Kiểm Tra Giao Dịch SePay)</span>
              </button>

              {isCoinsEnough ? (
                <button
                  type="button"
                  onClick={handlePayWithCoins}
                  className="w-full py-2.5 px-3 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/45 text-cyan-200 text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                >
                  <Coins className="w-3.5 h-3.5 text-amber-400" />
                  <span>
                    Trừ Bằng Xu (-{effectivePriceNum.toLocaleString()} Xu • Ví Nạp: {depositCoins.toLocaleString()} + Ví NV: {missionCoins.toLocaleString()})
                  </span>
                </button>
              ) : (
                <div className="p-2.5 rounded-xl bg-slate-900/90 border border-white/10 text-[11px] text-slate-300 font-mono text-center">
                  💳 Khả dụng mua gói: <strong className="text-cyan-300">{totalSpendableCoins.toLocaleString()} Xu</strong> (Ví Xu Nạp: {depositCoins.toLocaleString()} + Ví Nhiệm Vụ: {missionCoins.toLocaleString()}) • Cần {effectivePriceNum.toLocaleString()} Xu.
                </div>
              )}

              {affiliateBalanceVND > 0 && (
                <button
                  type="button"
                  onClick={handlePayWithAffiliate}
                  disabled={!isAffiliateEnough}
                  className={`w-full py-2.5 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                    isAffiliateEnough
                      ? 'bg-amber-500/20 hover:bg-amber-500/30 border-amber-400/50 text-amber-200 cursor-pointer'
                      : 'bg-white/5 border-white/10 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  <Award className="w-3.5 h-3.5 text-amber-400" />
                  <span>
                    {isAffiliateEnough
                      ? `Dùng Tiền Hoa Hồng Affiliate Mua Gói (-${effectivePriceNum.toLocaleString()}đ / Có ${affiliateBalanceVND.toLocaleString()}đ)`
                      : `Tiền Hoa Hồng Affiliate hiện có: ${affiliateBalanceVND.toLocaleString()}đ (Chưa đủ mua gói)`}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={onClose}
                className="w-full py-2 text-center text-xs text-slate-500 hover:text-slate-400 transition-colors cursor-pointer"
              >
                Đóng lại
              </button>
            </div>

          </div>
        )}

        {/* STAGE 2: TRẠNG THÁI CHỜ SEPAY DUYỆT & ĐỐI SOÁT AN TOÀN (CHƯA NHẬN ĐƯỢC TIỀN THÌ PHẢI CHỜ) */}
        {stage === 'verifying' && (
          <div className="p-6 sm:p-8 flex flex-col items-center justify-center text-center space-y-5 animate-in fade-in duration-200">
            <div className="relative w-24 h-24 flex items-center justify-center">
              <div className="absolute inset-0 rounded-full border-2 border-purple-500/30 animate-ping opacity-75" />
              <div className="absolute inset-2 rounded-full border border-rose-500/40 animate-spin" style={{ animationDuration: '3s' }} />
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-purple-600 to-rose-500 flex items-center justify-center shadow-xl shadow-purple-950/80">
                <RefreshCw className={`w-8 h-8 text-white ${isCheckingApi ? 'animate-spin' : ''}`} />
              </div>
            </div>

            <div className="space-y-1.5 max-w-md">
              <span className="px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 text-xs font-mono font-bold inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                <span>ĐANG CHỜ SEPAY &amp; TECHCOMBANK XÁC NHẬN</span>
              </span>
              <h3 className="text-base sm:text-lg font-black text-white font-display">
                Đang Kiểm Tra Biến Động Số Dư Thực Tế...
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed font-mono">
                Mã giao dịch: <strong className="text-rose-400">{orderCode}</strong> • Số tiền: <strong className="text-amber-300">{effectivePriceNum.toLocaleString()}đ</strong>
              </p>
            </div>

            {/* Thông báo trạng thái an toàn */}
            <div className="w-full max-w-md p-4 rounded-2xl bg-amber-950/20 border border-amber-500/30 text-left space-y-2 font-mono text-xs text-amber-200/90">
              <div className="flex items-center gap-2 font-bold text-amber-300">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>Trạng thái: Chưa nhận được giao dịch ghi có</span>
              </div>
              <p className="text-[11px] text-slate-300 leading-relaxed">
                Hệ thống chỉ kích hoạt gói khi SePay xác nhận tiền đã vào tài khoản Techcombank <strong>19035907828017</strong> (NGUYEN QUOC THIEN). Nếu bạn vừa chuyển tiền, vui lòng đợi vài giây để hệ thống nhận webhook.
              </p>
              <div className="pt-1 text-[10px] text-slate-400 flex justify-between">
                <span>Số lần kiểm tra: {checkCount}</span>
                <span>{isCheckingApi ? 'Đang gửi truy vấn SePay...' : 'Tự động kiểm tra mỗi 3.5s'}</span>
              </div>
            </div>

            {/* Điều khiển thao tác khi chờ */}
            <div className="w-full max-w-md flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setStage('form')}
                className="flex-1 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 font-bold text-xs transition-all cursor-pointer"
              >
                ← Quay Lại Mã QR
              </button>
              <button
                type="button"
                disabled={isCheckingApi}
                onClick={() => checkPaymentStatus(true)}
                className="flex-1 py-2.5 rounded-xl bg-purple-600/30 hover:bg-purple-600/50 border border-purple-500/40 text-purple-200 font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isCheckingApi ? 'animate-spin' : ''}`} />
                <span>Kiểm Tra Lại Ngay</span>
              </button>
            </div>

            {/* Admin Manual Test Button */}
            {user?.email === 'quocthiencr90@gmail.com' && (
              <div className="w-full max-w-md p-2.5 rounded-xl bg-purple-950/30 border border-purple-500/30 flex items-center justify-between text-[11px] font-mono">
                <span className="text-purple-300 font-bold">👑 Admin Test Mode:</span>
                <button
                  type="button"
                  onClick={handleAdminTestApprove}
                  className="px-2.5 py-1 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-bold cursor-pointer transition-all"
                >
                  Duyệt Thử Nghiệm Ngay
                </button>
              </div>
            )}
          </div>
        )}

        {/* STAGE 3: MÀN HÌNH CHÚC MỪNG & KÍCH HOẠT GÓI THÀNH CÔNG */}
        {stage === 'success' && (
          <div className="p-6 sm:p-8 space-y-6 overflow-y-auto animate-in zoom-in-95 duration-200">
            <div className="flex flex-col items-center text-center space-y-3">
              <div className="relative">
                <div className="w-20 h-20 rounded-3xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center text-white shadow-2xl shadow-emerald-950/80">
                  <CheckCircle2 className="w-12 h-12" />
                </div>
                <Sparkles className="w-6 h-6 text-amber-400 absolute -top-1 -right-2 animate-bounce" />
              </div>

              <div className="space-y-1">
                <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-400 text-xs font-mono font-bold border border-emerald-500/30">
                  ✓ SEPAY ĐÃ XÁC NHẬN NHẬN TIỀN THÀNH CÔNG
                </span>
                <h3 className="text-xl sm:text-2xl font-black text-white font-display">
                  🎉 Chúc Mừng Bạn Đã Nhận Được Xu!
                </h3>
                <p className="text-xs text-slate-300 max-w-md leading-relaxed">
                  Giao dịch SePay đã đối soát thành công. Số Xu tương ứng đã được mở khóa và nạp trực tiếp vào tài khoản ví của bạn để sử dụng ngay.
                </p>
              </div>
            </div>

            {/* Chi Tiết Giao Dịch & Số Dư Xu */}
            <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-emerald-950/40 via-[#0E1528] to-purple-950/40 border border-emerald-500/40 shadow-xl space-y-3 text-xs font-mono">
              <div className="flex justify-between items-center pb-2 border-b border-white/5">
                <span className="text-slate-400">Gói đã thanh toán:</span>
                <span className="text-white font-bold">{packageItem.title}</span>
              </div>
              <div className="flex justify-between items-center pb-2 border-b border-white/5">
                <span className="text-slate-400">Số tiền thanh toán:</span>
                <span className="text-slate-200 font-bold">{effectivePriceNum.toLocaleString()}đ</span>
              </div>
              <div className="flex justify-between items-center p-3 rounded-xl bg-amber-500/10 border border-amber-500/25">
                <span className="text-amber-300 font-bold flex items-center gap-1.5">
                  <Coins className="w-4 h-4 text-amber-400" />
                  Số Xu đã nạp vào ví:
                </span>
                <span className="text-amber-400 font-black text-base">+{effectivePriceNum.toLocaleString()} XU</span>
              </div>
              <div className="flex justify-between items-center pb-2 border-b border-white/5">
                <span className="text-slate-400">Tài khoản thụ hưởng:</span>
                <span className="text-cyan-400 font-bold">{user.name} ({user.handle})</span>
              </div>
              <div className="flex justify-between items-center pt-1">
                <span className="text-slate-400">Mã đối soát SePay:</span>
                <span className="text-emerald-400 font-bold">{confirmedRefId}</span>
              </div>
            </div>

            {/* GỢI Ý ĐIỀU HƯỚNG SỬ DỤNG XU */}
            <div className="space-y-2.5">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-300 font-mono flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <span>Gợi Ý Sử Dụng Xu Ngay Hôm Nay:</span>
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    if (onNavigate) onNavigate('create_campaign');
                  }}
                  className="p-3 rounded-xl bg-purple-600/20 hover:bg-purple-600/30 border border-purple-500/30 hover:border-purple-400 transition-all text-left flex items-center gap-2.5 cursor-pointer group"
                >
                  <PlusCircle className="w-4 h-4 text-purple-400 group-hover:scale-110 transition-transform shrink-0" />
                  <div>
                    <div className="text-xs font-bold text-white">Tạo Chiến Dịch Mới</div>
                    <div className="text-[10px] text-purple-300">Dùng Xu đẩy Follow, Like, View video</div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    if (onNavigate) onNavigate('app_marketplace');
                  }}
                  className="p-3 rounded-xl bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/30 hover:border-blue-400 transition-all text-left flex items-center gap-2.5 cursor-pointer group"
                >
                  <Sparkles className="w-4 h-4 text-blue-400 group-hover:scale-110 transition-transform shrink-0" />
                  <div>
                    <div className="text-xs font-bold text-white">Khám Phá App Kiếm Tiền</div>
                    <div className="text-[10px] text-blue-300">Dùng Xu thuê bot cày tương tác tự động</div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    if (onNavigate) onNavigate('booking_escrow');
                  }}
                  className="p-3 rounded-xl bg-pink-600/20 hover:bg-pink-600/30 border border-pink-500/30 hover:border-pink-400 transition-all text-left flex items-center gap-2.5 cursor-pointer group"
                >
                  <ExternalLink className="w-4 h-4 text-pink-400 group-hover:scale-110 transition-transform shrink-0" />
                  <div>
                    <div className="text-xs font-bold text-white">Kết Nối KOC / Live</div>
                    <div className="text-[10px] text-pink-300">Booking KOC gắn link giỏ hàng</div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    if (onNavigate) onNavigate('profile_wallet');
                  }}
                  className="p-3 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/30 hover:border-emerald-400 transition-all text-left flex items-center gap-2.5 cursor-pointer group"
                >
                  <ClipboardList className="w-4 h-4 text-emerald-400 group-hover:scale-110 transition-transform shrink-0" />
                  <div>
                    <div className="text-xs font-bold text-white">Ví &amp; Lịch Sử Giao Dịch</div>
                    <div className="text-[10px] text-emerald-300">Xem biến động số dư và sao kê</div>
                  </div>
                </button>
              </div>
            </div>

            {/* Đóng */}
            <div className="pt-2">
              <button
                type="button"
                onClick={onClose}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-xs font-mono uppercase tracking-wider shadow-lg shadow-purple-950/60 transition-all cursor-pointer"
              >
                Hoàn Tất &amp; Đóng
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};
