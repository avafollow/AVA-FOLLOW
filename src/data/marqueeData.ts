import { MarqueeTickerItem, MarqueeHistoryRecord } from '../types';

export const MARQUEE_BOOST_FEE_XU = 100000;

export const INITIAL_MARQUEE_ITEMS: MarqueeTickerItem[] = [
  // ── 1. CẢNH BÁO PHÁP LÝ & CHỐNG LỪA ĐẢO / VI PHẠM PHÁP LUẬT ──
  {
    id: 'marq_legal_warning_1',
    type: 'security_warning',
    title: '⚖️ CẢNH BÁO PHÁP LÝ: Nghiêm cấm mọi hành vi lừa đảo, giả mạo, sử dụng tài khoản sai mục đích. Vi phạm bị xử phạt theo Nghị định 15/2020/NĐ-CP và khóa vĩnh viễn!',
    channelHandle: '@phaply.avalive',
    targetUrl: 'https://avalive.app/policy',
    rewardText: 'Nghị Định 15/2020/NĐ-CP',
    hasMarqueeBoost: true,
    boostCostXu: 100000,
    isActive: true,
    status: 'running',
    startTime: '2026-09-23T00:00:00.000Z',
    priority: 1,
    badgeText: '⚖️ PHÁP LÝ & AN TOÀN',
    actionText: 'Xem Cảnh Báo',
    detailedContent: 'Nền tảng AvaLive hoạt động tuân thủ 100% quy định pháp luật Việt Nam. Mọi hành vi tạo tài khoản ảo, can thiệp mã nguồn, sử dụng công cụ gian lận để chiếm đoạt tài sản của sàn hoặc của chủ shop đều bị nghiêm cấm.',
    legalReference: 'Căn cứ Điều 101, 102 Nghị định 15/2020/NĐ-CP quy định xử phạt vi phạm hành chính trong lĩnh vực bưu chính, viễn thông, tần số vô tuyến điện, CNTT và an toàn thông tin mạng; Điều 174 Bộ luật Hình sự về tội Lừa đảo chiếm đoạt tài sản.',
    tips: 'Người dùng cần bảo vệ thông tin cá nhân, không chia sẻ mã OTP/Mật khẩu cho bất kỳ ai. Mọi giao dịch nạp rút chỉ thực hiện qua tài khoản ngân hàng chính chủ.'
  },
  {
    id: 'marq_anti_fraud_2',
    type: 'security_warning',
    title: '🛡️ BẢO VỆ TỰ ĐỘNG: Thoát ra vào lại không thao tác thật sẽ nhận 0 Xu & tự động đóng băng chuỗi nhiệm vụ 30 phút để bảo vệ ngân sách chiến dịch!',
    channelHandle: '@sentinel.system',
    targetUrl: 'https://avalive.app/security',
    rewardText: 'Phòng Vệ Tự Động',
    hasMarqueeBoost: true,
    boostCostXu: 100000,
    isActive: true,
    status: 'running',
    startTime: '2026-09-23T00:00:00.000Z',
    priority: 1,
    badgeText: '🛡️ CHỐNG GIAN LẬN',
    actionText: 'Tìm Hiểu',
    detailedContent: 'Hệ thống tự động phát hiện và ngăn chặn các hành vi bấm xác nhận nhận Xu khi chưa thực hiện tương tác thật trên kênh (chưa follow, chưa like, chưa xem video hoặc dùng phần mềm click ảo).',
    legalReference: 'Quy định bảo vệ ngân sách nhà quảng cáo và cam kết chất lượng người dùng thật 100% của hệ sinh thái AvaLive.',
    tips: 'Hãy mở TikTok/Facebook/YouTube và thực hiện đầy đủ thao tác thật để được cộng Xu tức thì vào ví.'
  }
];

export const INITIAL_MARQUEE_HISTORY: MarqueeHistoryRecord[] = [];
