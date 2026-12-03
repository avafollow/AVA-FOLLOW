// Smart Contextual Comment Suggestions & Anti-Spam Validator
// Tự động phân tích ngữ cảnh Video / Phiên Live (Bán hàng, Giải trí, Kiến thức, Review) và Nền tảng

export type CommentContextPlatform = 'tiktok' | 'youtube' | 'facebook';

export interface SmartCommentInput {
  platform: CommentContextPlatform;
  title?: string;
  isLive?: boolean;
  channelHandle?: string;
  customSamples?: string[];
}

export interface CommentValidationResult {
  valid: boolean;
  reason?: string;
}

const SALES_KEYWORDS = [
  'shop', 'ban hang', 'bán hàng', 'chot don', 'chốt đơn', 'deal', 'sale', 'giam gia', 'giảm giá',
  'gia ', 'giá ', 'voucher', 'flash', 'freeship', 'mua', 'dat hang', 'đặt hàng', 'order',
  'ao ', 'áo ', 'vay ', 'váy', 'giay ', 'giày ', 'tui ', 'túi ', 'my pham', 'mỹ phẩm',
  'son', 'serum', 'kem', 'nuoc hoa', 'nước hoa', 'gio hang', 'giỏ hàng', 'san pham', 'sản phẩm',
  'review', 'unbox', 'combo', 'khuyen mai', 'khuyến mãi', 'qua tang', 'quà tặng'
];

const EDU_TECH_KEYWORDS = [
  'huong dan', 'hướng dẫn', 'cach ', 'cách ', 'meo ', 'mẹo ', 'tips', 'tutorial', 'khoa hoc', 'khóa học',
  'kinh doanh', 'kiem tien', 'kiếm tiền', 'tai chinh', 'tài chính', 'marketing', 'ban than', 'bản thân',
  'ai ', 'chatgpt', 'cong nghe', 'công nghệ', 'setup', 'phat trien', 'phát triển', 'chien luoc', 'chiến lược',
  'chia se', 'chia sẻ', 'podcast', 'bai hoc', 'bài học'
];

const MUSIC_ENTERTAINMENT_KEYWORDS = [
  'nhac', 'nhạc', 'music', 'lofi', 'remix', 'cover', 'mv', 'official', 'chill', 'hat', 'hát',
  'hai', 'hài', 'vlog', 'dance', 'trend', 'nhay', 'nhảy', 'game', 'gaming', 'du lich', 'du lịch',
  'am thuc', 'ẩm thực', 'an uong', 'ăn uống', 'nau an', 'nấu ăn'
];

function includesAny(text: string, keywords: string[]): boolean {
  const lower = ` ${text.toLowerCase()} `;
  return keywords.some((kw) => lower.includes(kw));
}

export function detectCommentCategory(title?: string, isLive?: boolean): 'live_sales' | 'live_chat' | 'video_sales' | 'video_edu' | 'video_entertain' {
  const text = (title || '').trim();
  if (isLive) {
    if (includesAny(text, SALES_KEYWORDS)) return 'live_sales';
    return 'live_chat';
  }
  if (includesAny(text, SALES_KEYWORDS)) return 'video_sales';
  if (includesAny(text, EDU_TECH_KEYWORDS)) return 'video_edu';
  return 'video_entertain';
}

export function getContextualComments(input: SmartCommentInput): string[] {
  if (Array.isArray(input.customSamples) && input.customSamples.filter((s) => s && s.trim().length >= 5).length > 0) {
    return input.customSamples.filter((s) => s && s.trim().length >= 5);
  }

  const category = detectCommentCategory(input.title, input.isLive);
  const handle = (input.channelHandle || '').replace(/^@+/, '').trim();
  const channelMention = handle ? `@${handle}` : 'shop/kênh';
  const platform = input.platform;

  if (category === 'live_sales') {
    if (platform === 'facebook') {
      return [
        `Shop ơi báo giá giúp mình sản phẩm đang ghim trên live nhé!`,
        `Mẫu này còn hàng đủ size không ạ? Chốt giúp mình 1 đơn nha ${channelMention}!`,
        `Vừa xem live vừa đặt thử vì thấy review thật quá ổn, chúc Fanpage live nổ đơn ầm ầm 🔥`,
        `Freeship đơn hôm nay phải không shop? Cho mình xin tư vấn màu bán chạy nhất nhé!`
      ];
    }
    if (platform === 'youtube') {
      return [
        `Đang xem livestream săn deal! Cho mình hỏi mã sản phẩm vừa giới thiệu giá bao nhiêu ạ?`,
        `Tư vấn trên live quá nhiệt tình và chi tiết, đã Đăng ký kênh ủng hộ ${channelMention}!`,
        `Combo khuyến mãi trên live hôm nay hời quá, để lại bình luận giữ suất chốt đơn ngay!`
      ];
    }
    return [
      `Shop ơi ghim lại link giỏ hàng sản phẩm vừa cầm với ạ, ưng quá trời 😍`,
      `Mẫu này cao 1m60 mặc vừa không shop? Chốt đơn nhanh giúp mình trên live nhé!`,
      `Mua bên ${channelMention} 2 lần rồi dùng cực kỳ ưng, nay vào live thả tim & đặt tiếp 🔥`,
      `Xin giá flash sale trong phiên live này với ạ! Đã Follow shop rồi nha.`
    ];
  }

  if (category === 'live_chat') {
    if (platform === 'youtube') {
      return [
        `Chúc phiên livestream của ${channelMention} thật nhiều mắt xem và tương tác nhé 🔥`,
        `Đã ghé live thả Like và Đăng ký kênh! Rất thích năng lượng trò chuyện hôm nay của bạn.`,
        `Đang mở xem live ủng hộ từ đầu buổi tới giờ, nội dung nói chuyện rất cuốn luôn ❤️`
      ];
    }
    if (platform === 'facebook') {
      return [
        `Vào xem livestream ủng hộ ${channelMention} nha! Chúc phiên live bùng nổ tương tác 🔥`,
        `Đã bấm Theo dõi Fanpage và chia sẻ phiên live về trang cá nhân cho mọi người cùng xem!`,
        `Chủ live chia sẻ gần gũi và vui tính quá, thả tim liên tục ủng hộ ạ ❤️`
      ];
    }
    return [
      `Hello ${channelMention}! Chúc phiên live hôm nay thật nhiều tim và mắt xem bùng nổ 🔥`,
      `Đã vào live thả tim và Follow kênh, nói chuyện duyên thực sự luôn ạ ❤️`,
      `Ở lại xem live từ đầu đến cuối ủng hộ bạn nhé, tương tác quá nhiệt tình!`
    ];
  }

  if (category === 'video_sales') {
    return [
      `Sản phẩm nhìn thực tế xịn quá! Cho mình hỏi thông tin chi tiết & giá ưu đãi với ạ.`,
      `Review rất có tâm và rõ ràng từng chi tiết, đã lưu video để đặt thử trải nghiệm ❤️`,
      platform === 'youtube'
        ? `Cảm ơn bài đánh giá thực tế của ${channelMention}, đã Like & Đăng ký kênh theo dõi tiếp!`
        : `Đã theo dõi kênh và chia sẻ bài viết! Hàng chuẩn chất lượng nhìn là muốn chốt ngay 🔥`
    ];
  }

  if (category === 'video_edu') {
    if (platform === 'youtube') {
      return [
        `Chia sẻ kiến thức quá thực tế và dễ hiểu! Đã Đăng ký kênh và bật chuông đón tập tiếp theo ❤️`,
        `Video chất lượng cực cao, từng bước hướng dẫn rất bài bản, áp dụng được ngay.`,
        `Cảm ơn ${channelMention} đã tổng hợp nội dung giá trị như vậy, xứng đáng 1 triệu view!`
      ];
    }
    if (platform === 'facebook') {
      return [
        `Bài chia sẻ rất tâm huyết và hữu ích, mình đã lưu và chia sẻ về tường để xem lại dần!`,
        `Đúng kiến thức đang cần tìm luôn, cảm ơn Fanpage ${channelMention} rất nhiều ❤️`,
        `Giải thích ngắn gọn nhưng cực kỳ sâu sắc, đã Theo dõi Trang để không bỏ lỡ bài mới.`
      ];
    }
    return [
      `Kiến thức chia sẻ rất cô đọng và dễ áp dụng, cảm ơn ${channelMention} nhiều nhé 🔥`,
      `Xem đúng clip cần tìm luôn! Đã thả tim và Follow kênh để học thêm nhiều mẹo hay.`,
      `Làm thêm phần 2 hướng dẫn chi tiết hơn nữa đi bạn ơi, quá hữu ích ❤️`
    ];
  }

  // video_entertain default
  if (platform === 'youtube') {
    return [
      `Video đầu tư hình ảnh và âm thanh quá đỉnh! Đã Đăng ký kênh ủng hộ ${channelMention} ❤️`,
      `Xem trọn vẹn từ đầu tới cuối không tua giây nào, nội dung quá cuốn luôn 🔥`,
      `Chúc kênh YouTube của bạn ngày càng phát triển và sớm đạt nút Vàng nhé!`
    ];
  }
  if (platform === 'facebook') {
    return [
      `Nội dung clip quá hay và tích cực! Đã Thích, Theo dõi Trang và Chia sẻ ủng hộ ${channelMention} ❤️`,
      `Xem đi xem lại mấy lần vẫn thấy cuốn, Fanpage lên bài chất lượng quá ạ!`,
      `Đã tương tác đầy đủ cho bài viết hôm nay, chúc ${channelMention} ngày càng đông fan 🔥`
    ];
  }
  return [
    `Clip làm cuốn thực sự luôn bạn ơi, xem tới cuối vẫn thấy hay ❤️`,
    `Năng lượng tích cực quá! Đã thả tim và Follow ủng hộ ${channelMention} nha 🔥`,
    `Mong bạn sớm ra thêm nhiều video chất lượng như thế này nữa nhé!`
  ];
}

export function validateRealCommentContent(rawText: string): CommentValidationResult {
  const clean = (rawText || '').trim();
  if (clean.length < 6) {
    return {
      valid: false,
      reason: 'Bình luận quá ngắn (tối thiểu 6 ký tự có nghĩa). Vui lòng nhập bình luận thật phù hợp nội dung!'
    };
  }

  // Require at least 2 meaningful words
  const words = clean.split(/\s+/).filter((w) => /[a-zA-Z0-9\u00C0-\u1EF9]/.test(w));
  if (words.length < 2) {
    return {
      valid: false,
      reason: 'Bình luận phải chứa ít nhất 2 từ có nghĩa (không chấp nhận spam 1 từ, toàn số hoặc toàn emoji).'
    };
  }

  // Detect repeated spam characters like "aaaaaaa", "1111111", "kkkkkkk"
  if (/(.)\1{4,}/i.test(clean.replace(/\s+/g, ''))) {
    return {
      valid: false,
      reason: 'Phát hiện chuỗi ký tự lặp spam! Hãy viết bình luận tự nhiên phù hợp với video/phiên live.'
    };
  }

  return { valid: true };
}
