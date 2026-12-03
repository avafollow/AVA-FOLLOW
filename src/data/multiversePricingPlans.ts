export interface MultiversePricingPlan {
  id: 'freelance' | 'freelance-pro' | 'freelance-ultimate' | string;
  title: string;
  subtitle: string;
  price: number;
  originalPrice: number;
  formattedPrice: string;
  formattedOriginalPrice: string;
  discountPercentage: number;
  duration: string;
  includedApps: Array<'APP_CONTENT' | 'APP_IMAGE' | 'APP_WEB'>;
  popular?: boolean;
  badge?: string;
  promoGift?: string;
  features: string[];
}

export const MULTIVERSE_PRICING_PLANS: MultiversePricingPlan[] = [
  {
    id: 'freelance',
    title: 'Gói Dùng Thử',
    subtitle: 'Trải nghiệm sức mạnh tạo App & Web AI 1 chạm',
    price: 0,
    originalPrice: 0,
    formattedPrice: 'Miễn phí',
    formattedOriginalPrice: '',
    discountPercentage: 0,
    duration: 'Dùng thử 10 App',
    includedApps: ['APP_CONTENT', 'APP_IMAGE', 'APP_WEB'],
    features: [
      'Trải nghiệm tạo App 1 chạm thần tốc',
      'Tạo 1 App Content (Tin tức/Blog/Ebook)',
      'Tạo 1 App Hình ảnh & AI Art',
      'Trải nghiệm Tạo Website đơn giản',
      'Công cụ No-Code kéo thả trực quan',
      'Tự động tối ưu giao diện UX/UI'
    ]
  },
  {
    id: 'freelance-pro',
    title: 'Gói Pro',
    subtitle: 'Sức mạnh bứt phá - Bán hàng & Tự động hóa',
    price: 12900000,
    originalPrice: 38700000,
    formattedPrice: '12.900.000đ',
    formattedOriginalPrice: '38.700.000đ',
    discountPercentage: 67,
    duration: 'Sở hữu trọn đời',
    includedApps: ['APP_CONTENT', 'APP_IMAGE'],
    popular: true,
    badge: 'BEST SELLER - GIẢM 67%',
    promoGift: 'QUÀ TẶNG SIÊU VIP: Đào tạo & Kèm 1:1 trực tiếp trị giá $1,000 trở thành Chuyên Gia Tạo App',
    features: [
      'Tạo App Content (Nội dung, Blog, Ebook, Tin tức, AI)',
      'Tạo App Hình Ảnh & AI Art (Thiết kế đồ họa, Ảnh AI)',
      'Không bao gồm tính năng tạo Website',
      'Tạo 1.000+ App siêu nhanh 1 chạm',
      'Giảm 90% chi phí Marketing, IT & Vận hành',
      'Xây dựng cộng đồng hàng chục nghìn khách hàng tiềm năng MIỄN PHÍ',
      'Phù hợp Doanh nghiệp, Cá nhân kinh doanh, Dân SEO, Startup & Dân văn phòng',
      'Tạo bất kỳ App nào bạn thích hỗ trợ công việc & kinh doanh',
      'Tích hợp cổng thanh toán tự động VietQR Ngân hàng (SePay 24/7)',
      'QUÀ TẶNG SIÊU VIP: Đào tạo & Kèm 1:1 trực tiếp trị giá $1,000 trở thành Chuyên Gia Tạo App'
    ]
  },
  {
    id: 'freelance-ultimate',
    title: 'Gói Siêu VIP Pro',
    subtitle: 'Hệ sinh thái Toàn Năng - Đỉnh Cao App + Website Đa Ngành',
    price: 16900000,
    originalPrice: 50700000,
    formattedPrice: '16.900.000đ',
    formattedOriginalPrice: '50.700.000đ',
    discountPercentage: 67,
    duration: 'Sở hữu trọn đời',
    includedApps: ['APP_CONTENT', 'APP_IMAGE', 'APP_WEB'],
    badge: 'SIÊU VIP TOÀN NĂNG - GIẢM 67%',
    promoGift: 'QUÀ TẶNG SIÊU VIP: Đào tạo & Kèm 1:1 trực tiếp từ Chuyên gia (Trị giá $1,000) - Cam kết giúp bạn trở thành Chuyên Gia Tạo App & Web!',
    features: [
      'Bao gồm TOÀN BỘ quyền lợi đỉnh cao của Gói Pro',
      'NẠP ĐẦY ĐỦ TÍNH NĂNG TẠO WEBSITE SIÊU VIP PRO (Tạo Web bán hàng, Landing Page, E-commerce 1 chạm)',
      'Tạo App Content + App Ảnh + Website KHÔNG GIỚI HẠN siêu thần tốc',
      'Giảm 90% chi phí Marketing, IT, Dev & Đốt tiền Quảng cáo',
      'Xây dựng cộng đồng hàng chục nghìn người đúng chuẩn khách hàng tiềm năng 100% MIỄN PHÍ',
      'Giải pháp số 1 cho Doanh nghiệp, Cá nhân kinh doanh, Dân SEO, Startup & Dân văn phòng',
      'Tự do sáng tạo & sở hữu bất kỳ App + Website đa ngành nghề nào bạn thích',
      'Tích hợp Trí tuệ nhân tạo AI cao cấp tự động làm việc & chốt đơn 24/7',
      'QUÀ TẶNG SIÊU VIP: Đào tạo & Kèm 1:1 trực tiếp từ Chuyên gia (Trị giá $1,000) - Cam kết giúp bạn trở thành Chuyên Gia Tạo App & Web thống lĩnh thị trường!'
    ]
  }
];
