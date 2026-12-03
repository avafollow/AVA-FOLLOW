export type AppCategory = 
  | 'App Phim' 
  | 'App Trò Chơi' 
  | 'App Giáo Viên' 
  | 'App Chủ Doanh Nghiệp' 
  | 'App Dịch Vụ' 
  | 'App Bán Hàng';

export interface AppSampleVideoItem {
  title: string;
  driveId: string;
  previewUrl: string;
}

export interface MarketplaceAppItem {
  sampleVideos?: AppSampleVideoItem[];
  id: string;
  name: string;
  category: AppCategory;
  description: string;
  longDescription: string;
  price: number;
  originalPrice: number;
  formattedPrice: string;
  formattedOriginalPrice: string;
  discountPercentage: number;
  rating: number;
  salesCount: number;
  badge: 'HOT 2026' | 'BEST SELLER' | 'SIÊU VIP' | 'MỚI RA MẮT';
  iconType: 'video' | 'cart' | 'file' | 'image' | 'globe' | 'cpu' | 'bot' | 'tool' | 'game' | 'film' | 'teacher' | 'briefcase';
  tags: string[];
  features: string[];
  demoUrl?: string;
  targetUser: string;
  imageUrl: string;
  galleryImages: string[];
  videoUrl?: string;
  videoEmbedUrl?: string;
  sampleYoutubeUrl: string;
  tutorialYoutubeUrl: string;
  videoDuration?: string;
  videoTitle?: string;
  salesArticle: {
    heading: string;
    painPoint: string;
    solution: string;
    keyBenefits: string[];
    guarantee: string;
    testimonial: {
      author: string;
      role: string;
      comment: string;
    };
  };
}

export const MARKETPLACE_APPS: MarketplaceAppItem[] = [
  {
    id: 'app-vua-dau-bep',
    name: 'App Vua Đầu Bếp – Hướng Dẫn Nấu Ăn 1 Chạm',
    category: 'App Dịch Vụ',
    description: 'Biến căn bếp của bạn thành phim trường triệu view! Tạo video nấu ăn chuyên nghiệp, chế biến món đặc sản vùng miền, review món ăn/quán ăn và lồng ghép sản phẩm đồ gia dụng, gia vị chỉ với 1 chạm.',
    longDescription: 'Sở hữu ngay App Vua Đầu Bếp giúp bạn sản xuất hàng loạt video ngắn nấu ăn triệu view chỉ với 1 chạm mà không cần đi chợ hay quay dựng vất vả. Từ những món ăn đặc sản vùng miền Bắc - Trung - Nam cho đến những món ăn sáng tạo bắt trend, hệ thống AI tự động giữ đồng nhất 100% nhân vật đầu bếp, không gian gian bếp và khéo léo lồng ghép sản phẩm đồ gia dụng, gia vị của bạn vào từng phân cảnh để tự động chốt đơn 24/7.',
    price: 990000,
    originalPrice: 2990000,
    formattedPrice: '990.000đ',
    formattedOriginalPrice: '2.990.000đ',
    discountPercentage: 67,
    rating: 5.0,
    salesCount: 245,
    badge: 'BEST SELLER',
    iconType: 'video',
    tags: ['Nấu Ăn 1 Chạm', 'Đặc Sản Vùng Miền', 'Đồng Nhất Đầu Bếp', 'Lồng Ghép Gia Dụng & Gia Vị'],
    features: [
      'Tạo Video Nấu Ăn Chuyên Nghiệp chỉ với 1 chạm chuẩn TikTok, Reels, YouTube',
      'Review Món Ăn, Quán Ăn và chế biến hàng trăm món đặc sản vùng miền hấp dẫn',
      'Xây Kênh TikTok Triệu View tự động với nhân vật đầu bếp và gian bếp đồng nhất 100%',
      'Lồng Ghép Sản Phẩm Đồ Gia Dụng, Gia Vị tự nhiên giúp bùng nổ đơn hàng Affiliate & bán lẻ'
    ],
    targetUser: 'Nhà sáng tạo kênh ẩm thực, Chủ quán ăn/nhà hàng, Kinh doanh đặc sản/gia vị, Người làm Affiliate đồ nhà bếp',
    imageUrl: '/images/kho-app/vua-dau-bep.png',
    galleryImages: [
      '/images/kho-app/vua-dau-bep.png'
    ],
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    sampleYoutubeUrl: 'https://drive.google.com/file/d/1gJ8QcImxgMkkwjE-hNJ1rX-wka8DBS_y/preview',
    tutorialYoutubeUrl: 'https://drive.google.com/file/d/1PnmziRWMT87s9G7yUeiwwWSmJ8EVX9L-/preview',
    sampleVideos: [
      {
            "title": "Đậu Đũa Xào Thịt Kèm Sản Phẩm",
            "driveId": "1gJ8QcImxgMkkwjE-hNJ1rX-wka8DBS_y",
            "previewUrl": "https://drive.google.com/file/d/1gJ8QcImxgMkkwjE-hNJ1rX-wka8DBS_y/preview"
      },
      {
            "title": "Hướng Dẫn Kho Thịt",
            "driveId": "1kPGSH9lFW8uKz7UP5fwHVVF2E_cnyf4H",
            "previewUrl": "https://drive.google.com/file/d/1kPGSH9lFW8uKz7UP5fwHVVF2E_cnyf4H/preview"
      },
      {
            "title": "Hướng Dẫn Hầm Thịt + Kết Hợp Bán Sản Phẩm",
            "driveId": "1lS6PFC_kQgM_oPQCf1vPtGtj0D6ypABp",
            "previewUrl": "https://drive.google.com/file/d/1lS6PFC_kQgM_oPQCf1vPtGtj0D6ypABp/preview"
      },
      {
            "title": "App Làm Video Nấu Ăn 1",
            "driveId": "1s_z2SvTwRvqXgCIG4L1lPnvNydZI1RlM",
            "previewUrl": "https://drive.google.com/file/d/1s_z2SvTwRvqXgCIG4L1lPnvNydZI1RlM/preview"
      }
],
    videoTitle: 'Video Mẫu: Tạo Video Ngắn Nấu Ăn Đặc Sản Vùng Miền Triệu View Chỉ Với 1 Chạm',
    videoDuration: '02:30',
    salesArticle: {
      heading: 'BIẾN CĂN BẾP CỦA BẠN THÀNH PHIM TRƯỜNG TRIỆU VIEW – HƯỚNG DẪN NẤU ĂN 1 CHẠM',
      painPoint: 'Muốn xây kênh ẩm thực triệu view để bán đồ gia dụng, gia vị và đặc sản nhưng ngại cảnh đi chợ, sơ chế nguyên liệu tốn kém, đứng bếp nóng bức hàng giờ và chỉnh sửa video phức tạp?',
      solution: 'App Vua Đầu Bếp giải phóng hoàn toàn sức lao động của bạn! Chỉ với 1 chạm, bạn tạo ra ngay những thước phim nấu ăn đặc sản vùng miền thơm ngon nức mũi, âm thanh xèo xèo kích thích vị giác, giữ đồng nhất nhân vật đầu bếp và cài cắm sản phẩm gia dụng/gia vị cực kỳ khéo léo khiến người xem tự động bấm mua ngay!',
      keyBenefits: [
        'Tạo video nấu ăn chuyên nghiệp và review món ăn/quán ăn chỉ với 1 chạm',
        'Sản xuất hàng loạt video món ngon đặc sản vùng miền thu hút hàng triệu lượt xem',
        'Đồng nhất 100% nhân vật đầu bếp AI và không gian bếp sang trọng xuyên suốt kênh',
        'Lồng ghép trực tiếp nồi chiên, chảo, dao bếp, nước mắm, gia vị để chốt đơn tự động'
      ],
      guarantee: 'Cam kết bàn giao bản quyền trọn đời, mở khóa ngay Video Hướng Dẫn Sử Dụng chi tiết sau khi thanh toán và hỗ trợ kỹ thuật 24/7 từ Thiện Vua App.',
      testimonial: {
        author: 'Anh Hoàng Gia Bảo',
        role: 'Chủ kênh Ẩm Thực Đặc Sản 450K Follower',
        comment: 'Từ ngày sở hữu App Vua Đầu Bếp giá ưu đãi 990K của anh Thiện, mỗi ngày mình xuất bản 10 video nấu món đặc sản vùng miền gắn giỏ hàng gia vị và nồi chảo, doanh thu tăng gấp 5 lần!'
      }
    }
  },

  // 5. APP GIA ĐÌNH HẠNH PHÚC
  {
    id: 'app-gia-dinh-hanh-phuc',
    name: 'App Gia Đình Hạnh Phúc – Cười Thả Ga Yêu Thương Đong Đầy 1 Chạm',
    category: 'App Phim',
    description: 'Tạo phim gia đình chỉ 1 chạm: Phim dài tập hấp dẫn, nhân vật đồng nhất, tình huống hài hước cười thả ga xen lẫn drama cực gắt và thông điệp yêu thương đong đầy.',
    longDescription: 'Chủ đề phim gia đình hài hước kết hợp những tình huống kịch tính đời thường luôn là "mỏ vàng" hút hàng triệu lượt xem trên Facebook Reels, TikTok và YouTube. Với App Gia Đình Hạnh Phúc, chỉ cần 1 chạm là bạn tạo được ngay chuỗi phim dài tập với đại gia đình ông bà, bố mẹ, con cái đồng nhất khuôn mặt 100%.',
    price: 990000,
    originalPrice: 2990000,
    formattedPrice: '990.000đ',
    formattedOriginalPrice: '2.990.000đ',
    discountPercentage: 67,
    rating: 5.0,
    salesCount: 215,
    badge: 'HOT 2026',
    iconType: 'film',
    tags: ['Gia Đình Hạnh Phúc', 'Tạo Phim 1 Chạm', 'Nhân Vật Đồng Nhất', 'Tình Huống Hài Hước & Drama'],
    features: [
      'Phim Dài Tập Hấp Dẫn xoay quanh đời sống gia đình nhiều thế hệ cuốn hút người xem',
      'Nhân Vật Đồng Nhất 100% từ ông bà, cha mẹ đến các bé dễ thương qua mọi tập phim',
      'Tình Huống Hài Hước cười thả ga kết hợp những pha xử lý thông minh, ấm áp',
      'Drama Cực Gắt đẩy cao trào giúp video bùng nổ bình luận, chia sẻ và giữ chân khán giả'
    ],
    targetUser: 'Chủ kênh phim gia đình, Kênh giải trí TikTok/Reels/YouTube, Chủ shop bán đồ gia đình & mẹ bé',
    imageUrl: '/images/kho-app/gia-dinh-hanh-phuc.png',
    galleryImages: [
      '/images/kho-app/gia-dinh-hanh-phuc.png'
    ],
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    sampleYoutubeUrl: 'https://drive.google.com/file/d/1TPCP-iA9SSgYs7iTD4RT_LJg3hIcuW6o/preview',
    tutorialYoutubeUrl: 'https://drive.google.com/file/d/1LIe2WHoLB65WArvBKtQP8v2GfkXZKOZa/preview',
    sampleVideos: [
      {
            "title": "Đố Vui Thông Minh 1",
            "driveId": "1TPCP-iA9SSgYs7iTD4RT_LJg3hIcuW6o",
            "previewUrl": "https://drive.google.com/file/d/1TPCP-iA9SSgYs7iTD4RT_LJg3hIcuW6o/preview"
      },
      {
            "title": "Đố Vui Thông Minh 2",
            "driveId": "1ae2CEtCpO-I1J-bynrVIdBeJYoK1GwUU",
            "previewUrl": "https://drive.google.com/file/d/1ae2CEtCpO-I1J-bynrVIdBeJYoK1GwUU/preview"
      },
      {
            "title": "Đố Vui Thông Minh 3",
            "driveId": "1IeRrVSLtXUNOGoO9XyqlU0Ati4AAaJ69",
            "previewUrl": "https://drive.google.com/file/d/1IeRrVSLtXUNOGoO9XyqlU0Ati4AAaJ69/preview"
      },
      {
            "title": "Em Bé Sinh Ra Từ Đâu",
            "driveId": "12Ti8NQuI4cwhv2Cz2FwNFZd_jlju39ek",
            "previewUrl": "https://drive.google.com/file/d/12Ti8NQuI4cwhv2Cz2FwNFZd_jlju39ek/preview"
      },
      {
            "title": "Phim Hài Xin Tiền Ngoại",
            "driveId": "1pZu1W3puSbXzBZjLgWlIgWPzShJxHqaQ",
            "previewUrl": "https://drive.google.com/file/d/1pZu1W3puSbXzBZjLgWlIgWPzShJxHqaQ/preview"
      }
],
    videoTitle: 'Video Mẫu: Tạo Series Phim Gia Đình Hạnh Phúc Hài Hước & Kịch Tính 1 Chạm',
    videoDuration: '02:35',
    salesArticle: {
      heading: 'GIA ĐÌNH HẠNH PHÚC – CƯỜI THẢ GA – YÊU THƯƠNG ĐONG ĐẦY – TẠO PHIM CHỈ 1 CHẠM',
      painPoint: 'Bạn muốn xây kênh phim sitcom gia đình nhiều tập vừa vui nhộn vừa kịch tính để hút triệu view nhưng không thể thuê cả dàn diễn viên đủ mọi lứa tuổi?',
      solution: 'App Gia Đình Hạnh Phúc giúp bạn đạo diễn trọn bộ series phim gia đình dài tập chỉ với 1 chạm! AI tự động tạo các tình huống hài hước duyên dáng pha lẫn drama gay cấn, giữ đồng nhất gương mặt từng thành viên trong gia đình từ tập đầu đến tập cuối.',
      keyBenefits: [
        'Tạo nhanh hàng chục tập phim gia đình mỗi tuần chỉ với 1 chạm đơn giản',
        'Khán giả mọi lứa tuổi đều yêu thích, dễ dàng đạt triệu view và tăng sub thần tốc',
        'Đồng nhất hoàn toàn ngoại hình, biểu cảm và giọng nói của các thành viên',
        'Dễ dàng lồng ghép bán các sản phẩm gia dụng, sức khỏe, thực phẩm gia đình'
      ],
      guarantee: 'Ưu đãi đặc biệt chỉ còn 990.000đ (Giá gốc 2.990.000đ), mở khóa ngay Video Hướng Dẫn Sử Dụng sau khi thanh toán.',
      testimonial: {
        author: 'Chị Trần Bảo Ngọc',
        role: 'Chủ kênh Phim Gia Đình Việt 500K Follow',
        comment: 'Khán giả mê mẩn gia đình nhân vật AI của kênh mình, mỗi tập đăng lên đều có hàng chục nghìn lượt thả tim và hỏi mua đồ dùng trong phim!'
      }
    }
  },

  // 11. APP VIDEO BẤT ĐỘNG SẢN
  {
    id: 'app-bat-dong-san',
    name: 'App Tạo Video Bất Động Sản – 1 Chạm Vạn Cơ Hội',
    category: 'App Chủ Doanh Nghiệp',
    description: 'Xây kênh bán hàng bất động sản hiệu quả với 1 chạm: Tạo video bất động sản chuyên nghiệp, giới thiệu nhà, đất nền, căn hộ, nhà phố, review dự án ấn tượng thu hút khách hàng tiềm năng.',
    longDescription: 'Công cụ bứt phá doanh số dành riêng cho chuyên viên môi giới, sàn giao dịch và chủ đầu tư bất động sản. Chỉ với 1 chạm, ứng dụng tạo ra những thước phim giới thiệu nhà cho thuê, căn hộ, đất nền, nhà phố và biệt thự dự án cực kỳ sang trọng với hình ảnh chuyên gia tư vấn lịch lãm đồng nhất xuyên suốt.',
    price: 990000,
    originalPrice: 2990000,
    formattedPrice: '990.000đ',
    formattedOriginalPrice: '2.990.000đ',
    discountPercentage: 67,
    rating: 5.0,
    salesCount: 198,
    badge: 'HOT 2026',
    iconType: 'briefcase',
    tags: ['Video Bất Động Sản 1 Chạm', 'Review Dự Án Ấn Tượng', 'Nhà Phố & Đất Nền', 'Thu Hút Khách Đầu Tư'],
    features: [
      'Tạo Video Bất Động Sản Chuyên Nghiệp chỉ với 1 chạm ngay trên điện thoại hoặc máy tính',
      'Giới Thiệu Nhà Cho Thuê, Căn Hộ Cho Thuê, Bán Đất Nền, Nhà Phố, Biệt Thự Dự Án trực quan',
      'Review Dự Án Ấn Tượng với góc nhìn toàn cảnh 3D và phân tích tiềm năng sinh lời thuyết phục',
      'Thu Hút Hàng Triệu Khách Hàng Tiềm Năng, xây dựng thương hiệu cá nhân chuyên nghiệp và gia tăng doanh số vượt trội'
    ],
    targetUser: 'Chuyên viên môi giới BĐS, Giám đốc sàn giao dịch, Chủ đầu tư, Người kinh doanh nhà cho thuê/căn hộ',
    imageUrl: '/images/kho-app/video-bat-dong-san.png',
    galleryImages: [
      '/images/kho-app/video-bat-dong-san.png'
    ],
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
    sampleYoutubeUrl: 'https://drive.google.com/file/d/1DjashECYYukN7sHpV8w4mCzuaq3Z_quc/preview',
    tutorialYoutubeUrl: 'https://drive.google.com/file/d/1dgKSioHLTijRSRAmZifLTMYu3TFcwMla/preview',
    sampleVideos: [
      {
            "title": "App Bất Động Sản 1",
            "driveId": "1DjashECYYukN7sHpV8w4mCzuaq3Z_quc",
            "previewUrl": "https://drive.google.com/file/d/1DjashECYYukN7sHpV8w4mCzuaq3Z_quc/preview"
      },
      {
            "title": "Giới Thiệu Căn Hộ Cho Thuê",
            "driveId": "1tcetfsir0qQnGFN9jpS4vQno46fFFC0V",
            "previewUrl": "https://drive.google.com/file/d/1tcetfsir0qQnGFN9jpS4vQno46fFFC0V/preview"
      }
],
    videoTitle: 'Video Mẫu: Tạo Video Review Dự Án & Bán Bất Động Sản Chuyên Nghiệp 1 Chạm',
    videoDuration: '02:50',
    salesArticle: {
      heading: 'APP TẠO VIDEO BẤT ĐỘNG SẢN – 1 CHẠM VẠN CƠ HỘI – XÂY KÊNH BÁN HÀNG HIỆU QUẢ',
      painPoint: 'Làm bất động sản muốn tìm khách nét phải có kênh video uy tín, nhưng đi quay thực tế ngoài trời nắng mưa vất vả mà video đăng lên vẫn ít người xem, không ra khách?',
      solution: 'App Tạo Video Bất Động Sản giúp bạn sản xuất hàng loạt video giới thiệu nhà phố, đất nền, căn hộ, biệt thự chuẩn phong cách "Nhà Đẹp Sống Sang" chỉ với 1 chạm! Hình ảnh chuyên viên tư vấn lịch lãm kết hợp phối cảnh dự án sắc nét giúp khách hàng tin tưởng liên hệ ngay.',
      keyBenefits: [
        'Tạo video giới thiệu hàng chục bất động sản mỗi ngày chỉ với 1 chạm',
        'Đầy đủ phân khúc: Nhà cho thuê, Căn hộ cho thuê, Bán đất nền, Nhà phố, Biệt thự',
        'Định vị thương hiệu chuyên gia BĐS đẳng cấp, tiếp cận hàng triệu khách hàng tiềm năng',
        'Gia tăng tỷ lệ khách инbox đặt lịch đi xem nhà và chốt giao dịch thành công'
      ],
      guarantee: 'Giá ưu đãi chỉ còn 990.000đ (Giá gốc 2.990.000đ), mở khóa ngay Video Hướng Dẫn Sử Dụng sau khi thanh toán.',
      testimonial: {
        author: 'Anh Trương Minh Quân',
        role: 'Trưởng phòng Kinh doanh Bất Động Sản',
        comment: 'Chỉ với 990K sở hữu app của anh Thiện, cả đội sale của mình làm video dự án nhanh gấp 10 lần, tháng vừa rồi chốt được 4 lô đất nền và 2 căn nhà phố hoàn toàn từ khách xem kênh!'
      }
    }
  },

  // 3. CÔNG XƯỞNG PHIM AI
  {
    id: 'app-dao-dien-trieu-do',
    name: 'App Phim Đạo Diễn Triệu Đô – Công Xưởng Phim AI 4K Xây Kênh Bán Hàng 1 Chạm',
    category: 'App Phim',
    description: 'Tạo ra hàng nghìn bộ phim AI siêu đỉnh giúp bạn xây kênh bán hàng kiếm tiền trên Facebook, TikTok, YouTube: Kịch bản hấp dẫn, hình ảnh chân thật, diễn viên AI sống động chuẩn 4K - Full HD.',
    longDescription: 'Biến máy tính hoặc điện thoại của bạn thành một Công Xưởng Phim AI hoạt động hết công suất 24/7. Chỉ với 1 chạm, ứng dụng tự động lên kịch bản điện ảnh lôi cuốn, phân tách góc máy, điều phối dàn diễn viên AI sống động giữ nguyên khuôn mặt 100% và xuất ra hàng nghìn bộ phim chất lượng 4K - Full HD để bạn phủ sóng Facebook, TikTok, YouTube.',
    price: 1990000,
    originalPrice: 3990000,
    formattedPrice: '1.990.000đ',
    formattedOriginalPrice: '3.990.000đ',
    discountPercentage: 50,
    rating: 5.0,
    salesCount: 268,
    badge: 'SIÊU VIP',
    iconType: 'film',
    tags: ['Công Xưởng Phim AI', 'Diễn Viên AI Đồng Nhất', 'Chất Lượng 4K Full HD', 'Xây Kênh Kiếm Tiền'],
    features: [
      'Kịch bản hấp dẫn tự động triển khai theo mọi thể loại phim ăn khách nhất',
      'Hình ảnh chân thật, kỹ xảo điện ảnh hoành tráng chuẩn độ phân giải 4K - Full HD',
      'Diễn viên AI sống động, khóa gương mặt và trang phục đồng nhất xuyên suốt bộ phim',
      'Xây kênh bán hàng và bật kiếm tiền tự động trên Facebook, TikTok, YouTube'
    ],
    targetUser: 'Nhà làm phim AI, Chủ kênh YouTube/TikTok/Facebook Reels, Người kinh doanh xây kênh bán hàng bằng phim',
    imageUrl: '/images/kho-app/dao-dien-trieu-do.png',
    galleryImages: [
      '/images/kho-app/dao-dien-trieu-do.png',
      '/images/kho-app/cong-xuong-phim-ai.png'
    ],
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',
    sampleYoutubeUrl: 'https://drive.google.com/file/d/1izc8_F21csi14FTtjlPhqGl8Cd3EMNRl/preview',
    tutorialYoutubeUrl: 'https://drive.google.com/file/d/1LIe2WHoLB65WArvBKtQP8v2GfkXZKOZa/preview',
    sampleVideos: [
      {
            "title": "Đạo Diễn Triệu Đô – Công Xưởng Phim AI 4K Mới Nhất",
            "driveId": "1izc8_F21csi14FTtjlPhqGl8Cd3EMNRl",
            "previewUrl": "https://drive.google.com/file/d/1izc8_F21csi14FTtjlPhqGl8Cd3EMNRl/preview"
      },
      {
            "title": "Phim Nhà Không Có Chỗ Cho Cha",
            "driveId": "1PvP4TpfS59Hqfscu1psQHQEInubPeTTV",
            "previewUrl": "https://drive.google.com/file/d/1PvP4TpfS59Hqfscu1psQHQEInubPeTTV/preview"
      },
      {
            "title": "Phim Nàng Dâu Bản Lĩnh",
            "driveId": "1Yl0fgdCRr3rAg7WSl0umo3L4oLULQvEF",
            "previewUrl": "https://drive.google.com/file/d/1Yl0fgdCRr3rAg7WSl0umo3L4oLULQvEF/preview"
      },
      {
            "title": "Một Đời Chở Che Một Đời Trông Ngóng",
            "driveId": "1kQRzQER2WIY-zsoJYci0tCd9qaa1WF2z",
            "previewUrl": "https://drive.google.com/file/d/1kQRzQER2WIY-zsoJYci0tCd9qaa1WF2z/preview"
      },
      {
            "title": "Phim Bát Phở Không Tiền",
            "driveId": "1yuv-MtNGHYo7IC2GsehsmqBB5T2oDpTf",
            "previewUrl": "https://drive.google.com/file/d/1yuv-MtNGHYo7IC2GsehsmqBB5T2oDpTf/preview"
      },
      {
            "title": "Phim Trẻ Má Nuôi Con Già Ai Nuôi Má",
            "driveId": "1Z8NDGba--R2QnmtpVXWQX-0oF5LPTqt6",
            "previewUrl": "https://drive.google.com/file/d/1Z8NDGba--R2QnmtpVXWQX-0oF5LPTqt6/preview"
      }
],
    videoTitle: 'Video Mẫu: Vận Hành Công Xưởng Phim AI 4K Xây Kênh Kiếm Tiền Tự Động',
    videoDuration: '03:15',
    salesArticle: {
      heading: 'CÔNG XƯỞNG PHIM AI – TẠO HÀNG NGHÌN BỘ PHIM 4K XÂY KÊNH BÁN HÀNG & KIẾM TIỀN',
      painPoint: 'Bạn khao khát sở hữu những kênh phim triệu view trên YouTube, TikTok, Facebook để kiếm tiền quảng cáo và bán hàng nhưng không có ekip quay dựng hay kinh phí thuê diễn viên?',
      solution: 'Công Xưởng Phim AI của Thiện Vua App trao cho bạn quyền năng của một đạo diễn Hollywood! Chỉ cần nhập ý tưởng ngắn, hệ thống tự động viết kịch bản gay cấn, dựng hình ảnh 4K chân thật và điều khiển diễn viên AI biểu cảm sống động đồng nhất từ tập 1 đến tập 1000.',
      keyBenefits: [
        'Sản xuất hàng loạt bộ phim ngắn và phim dài tập chỉ với 1 chạm mỗi ngày',
        'Chất lượng hình ảnh 4K - Full HD sắc nét cùng dàn diễn viên AI đồng nhất tuyệt đối',
        'Thu hút hàng triệu người xem tự nhiên trên Facebook, TikTok và YouTube',
        'Chuyển đổi người xem phim thành khách hàng mua sản phẩm cực kỳ mượt mà'
      ],
      guarantee: 'Bàn giao trọn đời chỉ với 1.990.000đ, mở khóa ngay Video Hướng Dẫn Sử Dụng chi tiết sau khi thanh toán.',
      testimonial: {
        author: 'Anh Trần Văn Minh',
        role: 'Đạo diễn Hệ thống Kênh Phim AI 650K Sub',
        comment: 'Nhờ Công Xưởng Phim AI của anh Thiện, một mình mình vận hành 6 kênh phim trên YouTube và Facebook, tháng nào cũng có video đạt hàng triệu lượt xem!'
      }
    }
  },

  // 6. APP MẸ CHỒNG VS NÀNG DÂU
  {
    id: 'app-me-chong-nang-dau',
    name: 'App Mẹ Chồng vs Nàng Dâu – Tạo Phim Drama Gia Đình 1 Chạm',
    category: 'App Phim',
    description: 'Tạo phim chỉ 1 chạm với chủ đề Drama gia đình đầy cảm xúc: Hàng trăm chủ đề phim mẹ chồng nàng dâu kịch tính, phim dài tập siêu hay, cốt truyện hấp dẫn, nhân vật đồng nhất 100%.',
    longDescription: 'Khai thác chủ đề có lượng tương tác và tranh luận cao nhất mạng xã hội: Mẹ Chồng vs Nàng Dâu! Chỉ với 1 chạm, ứng dụng tự động xây dựng cốt truyện cao trào, những màn đối đáp sắc sảo hoặc cảm động rơi nước mắt, đồng thời giữ nguyên tạo hình nhân vật mẹ chồng, nàng dâu và người chồng xuyên suốt hàng trăm tập phim.',
    price: 990000,
    originalPrice: 2990000,
    formattedPrice: '990.000đ',
    formattedOriginalPrice: '2.990.000đ',
    discountPercentage: 67,
    rating: 5.0,
    salesCount: 252,
    badge: 'BEST SELLER',
    iconType: 'film',
    tags: ['Mẹ Chồng Nàng Dâu', 'Drama Gia Đình 1 Chạm', 'Cốt Truyện Hấp Dẫn', 'Nhân Vật Đồng Nhất'],
    features: [
      'Hàng Trăm Chủ Đề Phim tâm lý mẹ chồng nàng dâu sát thực tế, đánh trúng tâm lý phụ nữ',
      'Phim Dài Tập Siêu Hay khiến người xem phải bấm theo dõi kênh để hóng tập tiếp theo',
      'Cốt Truyện Hấp Dẫn với nút thắt - mở nút kịch tính, nhân văn và sâu sắc',
      'Nhân Vật Đồng Nhất 100% từ nét mặt sắc sảo của mẹ chồng đến biểu cảm của nàng dâu'
    ],
    targetUser: 'Chủ kênh phim ngắn Facebook/TikTok/YouTube, Chủ shop bán hàng cho phụ nữ, Hệ thống mỹ phẩm/thời trang/gia dụng',
    imageUrl: '/images/kho-app/me-chong-nang-dau.png',
    galleryImages: [
      '/images/kho-app/me-chong-nang-dau.png'
    ],
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    sampleYoutubeUrl: 'https://drive.google.com/file/d/13WRr_VnRPXhzQ8ZiJYxzooJdhQudhYzN/preview',
    tutorialYoutubeUrl: 'https://drive.google.com/file/d/1upmRW8eQoByMJvICMtIgAbe350dPEbSp/preview',
    sampleVideos: [
      {
            "title": "Gia Đình Chồng Khắc Nghiệt",
            "driveId": "13WRr_VnRPXhzQ8ZiJYxzooJdhQudhYzN",
            "previewUrl": "https://drive.google.com/file/d/13WRr_VnRPXhzQ8ZiJYxzooJdhQudhYzN/preview"
      },
      {
            "title": "Mẹ Chồng Trộm Vàng Con Dâu Trả NỢ Cho Con Gái",
            "driveId": "1gJhbcVakww1aiZVqZMQ5slXAAtfkR_w_",
            "previewUrl": "https://drive.google.com/file/d/1gJhbcVakww1aiZVqZMQ5slXAAtfkR_w_/preview"
      },
      {
            "title": "Mẹ Chồng Đuổi Con Dâu Ra Khỏi Nhà",
            "driveId": "1Nj9Mqi7hVz6U0lk-E98MyLmK8_e42jp4",
            "previewUrl": "https://drive.google.com/file/d/1Nj9Mqi7hVz6U0lk-E98MyLmK8_e42jp4/preview"
      },
      {
            "title": "Mẹ Chồng Vu Oan Con Dâu Ăn Cắp Full",
            "driveId": "1pQG9-bO1DUDlTM-Etl-AYJgVvzqky8yz",
            "previewUrl": "https://drive.google.com/file/d/1pQG9-bO1DUDlTM-Etl-AYJgVvzqky8yz/preview"
      }
],
    videoTitle: 'Video Mẫu: Tạo Phim Mẹ Chồng vs Nàng Dâu Kịch Tính Triệu View 1 Chạm',
    videoDuration: '02:40',
    salesArticle: {
      heading: 'MẸ CHỒNG VS NÀNG DÂU – TẠO PHIM DRAMA GIA ĐÌNH ĐẦY CẢM XÚC CHỈ VỚI 1 CHẠM',
      painPoint: 'Làm sao để thu hút hàng triệu khách hàng nữ giới vào xem kênh, bình luận sôi nổi và mua hàng của bạn mỗi ngày mà không tốn tiền chạy quảng cáo?',
      solution: 'App Mẹ Chồng vs Nàng Dâu chính là vũ khí kéo tương tác đỉnh cao nhất! Chỉ với 1 chạm, bạn tạo ra ngay những bộ phim dài tập kịch tính khiến hàng triệu chị em không thể rời mắt, bình luận rôm rả và tự động chuyển đổi thành đơn hàng cho shop của bạn.',
      keyBenefits: [
        'Chủ đề luôn đạt tỷ lệ xem hết video (Retention Rate) và bình luận cao kỷ lục',
        'Kho hàng trăm kịch bản drama gia đình có sẵn hoặc tự sáng tạo mới chỉ với 1 chạm',
        'Giữ đồng nhất 100% gương mặt mẹ chồng, nàng dâu và bối cảnh biệt thự/nhà quê',
        'Thu hút đúng tệp khách hàng phụ nữ có nhu cầu mua sắm mỹ phẩm, thời trang, gia dụng cao nhất'
      ],
      guarantee: 'Giá ưu đãi chỉ còn 990.000đ (Giá gốc 2.990.000đ), mở khóa ngay Video Hướng Dẫn Sử Dụng sau khi mua app.',
      testimonial: {
        author: 'Chị Phạm Thu Hương',
        role: 'Founder Thương hiệu Chăm sóc Sức khỏe & Làm đẹp',
        comment: 'Mỗi tập phim Mẹ Chồng Nàng Dâu mình tạo bằng app của anh Thiện đều thu hút hàng nghìn bình luận của các chị em, đơn hàng từ kênh tăng vọt gấp 4 lần!'
      }
    }
  },

  // 19. APP MẸO VẶT CUỘC SỐNG & ĐỒ DÙNG GIA ĐÌNH
  {
    id: 'app-meo-vat-cuoc-song',
    name: 'App Mẹo Vặt & Đồ Dùng Gia Đình AI – Tạo Video 1 Chạm',
    category: 'App Dịch Vụ',
    description: 'Tạo hàng loạt video ngắn mẹo vặt gia đình & review đồ gia dụng triệu view chỉ với 1 chạm — đồng nhất nhân vật hướng dẫn và sản phẩm tiện ích.',
    longDescription: 'Chủ đề mẹo vặt cuộc sống kết hợp đồ dùng gia đình luôn có lượng người xem, lưu trữ và bấm mua giỏ hàng cực lớn. Chỉ với 1 chạm, ứng dụng tự động khởi tạo kịch bản mẹo hay nhà cửa, bếp núc và xuất hàng loạt video trực quan với nhân vật hướng dẫn cùng sản phẩm đồng nhất 100%.',
    price: 990000,
    originalPrice: 2990000,
    formattedPrice: '990.000đ',
    formattedOriginalPrice: '2.990.000đ',
    discountPercentage: 67,
    rating: 5.0,
    salesCount: 195,
    badge: 'BEST SELLER',
    iconType: 'tool',
    tags: ['Video Mẹo Vặt 1 Chạm', 'Đồ Dùng Gia Đình', 'Đồng Nhất Nhân Vật & SP', 'Chốt Đơn Affiliate'],
    features: [
      '1 Chạm tạo ngay video hướng dẫn mẹo vặt đời sống và trình diễn công năng đồ gia dụng',
      'Sản xuất hàng loạt video mỗi ngày với kho hàng nghìn ý tưởng mẹo hay nhà cửa',
      'Đồng nhất 100% nhân vật chia sẻ và các sản phẩm tiện ích lồng ghép trong video',
      'Tỷ lệ người xem lưu video và bấm mua sản phẩm trong giỏ hàng cực cao'
    ],
    targetUser: 'Người làm Affiliate gia dụng, Tổng kho gia dụng, Chủ shop đồ tiện ích, Nhà sáng tạo nội dung đời sống',
    imageUrl: '/images/kho-app/app-meo-vat-cuoc-song.png',
    galleryImages: [
      '/images/kho-app/app-meo-vat-cuoc-song.png'
    ],
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    sampleYoutubeUrl: '',
    tutorialYoutubeUrl: 'https://drive.google.com/file/d/10OkpNDnqTdvscCJGhNkDahM9hbp1Ahzn/preview',
    sampleVideos: [],
    videoTitle: 'Video Mẫu: Tạo Hàng Loạt Video Mẹo Vặt & Gia Dụng Gắn Giỏ Hàng 1 Chạm',
    videoDuration: '02:20',
    salesArticle: {
      heading: 'XÂY KÊNH MẸO VẶT TRIỆU VIEW & BÁN ĐỒ GIA DỤNG TỰ ĐỘNG VỚI AI 1 CHẠM',
      painPoint: 'Bạn muốn làm kênh mẹo vặt và review đồ gia dụng để gắn giỏ hàng Affiliate nhưng không có thời gian tự bày đồ đạc ra quay từng món nhỏ?',
      solution: 'App Mẹo Vặt & Đồ Dùng Gia Đình AI tạo sẵn hàng loạt video mẹo hay trực quan chỉ với 1 chạm, đồng nhất nhân vật và sản phẩm tiện ích trong từng khung hình.',
      keyBenefits: [
        'Kho ý tưởng mẹo vặt phong phú không bao giờ lo cạn nội dung',
        'Tạo hàng chục video mỗi ngày chỉ với vài cú click chuột',
        'Khách xem xong mẹo vặt dễ dàng bấm mua ngay sản phẩm trong giỏ hàng',
        'Phù hợp tuyệt vời cho cả người mới bắt đầu làm Affiliate và tổng kho gia dụng'
      ],
      guarantee: 'Giá ưu đãi chỉ còn 990.000đ (Giá gốc 2.990.000đ), mở khóa ngay Video Hướng Dẫn Sử Dụng sau khi thanh toán.',
      testimonial: {
        author: 'Chị Lý Ngọc Mai',
        role: 'KOC Affiliate Gia Dụng',
        comment: 'Mình tạo đều đặn 10 video mẹo vặt mỗi ngày bằng app của anh Thiện, hoa hồng Affiliate tháng qua tăng gấp 5 lần!'
      }
    }
  },

  // 15. APP BÁN HÀNG BẰNG CÂU CHUYỆN
  {
    id: 'app-ban-hang-cau-chuyen',
    name: 'App Bán Hàng Bằng Câu Chuyện AI – Câu Chuyện Chạm Đến Cảm Xúc 1 Chạm',
    category: 'App Bán Hàng',
    description: 'Công cụ tạo video bán hàng bằng câu chuyện cảm xúc chỉ với 1 chạm — tạo video hàng loạt, đồng nhất 100% nhân vật, bối cảnh và sản phẩm thật giúp khách xem tự động mua hàng.',
    longDescription: 'Đỉnh cao của nghệ thuật bán hàng hiện đại là kể chuyện (Storytelling). Thay vì đăng bài quảng cáo khô khan bị khách hàng lướt qua, ứng dụng giúp bạn lồng ghép bất kỳ sản phẩm nào vào những câu chuyện đời thường cuốn hút chỉ với 1 chạm, giữ đồng nhất gương mặt nhân vật và sản phẩm xuyên suốt.',
    price: 990000,
    originalPrice: 2990000,
    formattedPrice: '990.000đ',
    formattedOriginalPrice: '2.990.000đ',
    discountPercentage: 67,
    rating: 5.0,
    salesCount: 231,
    badge: 'BEST SELLER',
    iconType: 'cart',
    tags: ['Tạo Video 1 Chạm', 'Tạo Hàng Loạt', 'Đồng Nhất Nhân Vật & SP', 'Bán Hàng Câu Chuyện'],
    features: [
      '1 Chạm tự động tạo kịch bản và sản xuất video bán hàng bằng câu chuyện cảm xúc',
      'Tạo hàng loạt video ngắn triệu view mỗi ngày cho TikTok, Reels, YouTube Shorts',
      'Đồng nhất 100% khuôn mặt nhân vật, trang phục, bối cảnh và sản phẩm thực tế',
      'Lồng ghép sản phẩm vào tình huống tự nhiên giúp tăng gấp 3 tỷ lệ chốt đơn'
    ],
    targetUser: 'Chủ shop online, Nhà bán hàng TikTok/Shopee, Đội ngũ Marketing, Doanh nghiệp kinh doanh sản phẩm',
    imageUrl: '/images/kho-app/cau-chuyen-cham-den-cam-xuc.png',
    galleryImages: [
      '/images/kho-app/cau-chuyen-cham-den-cam-xuc.png',
      '/images/kho-app/ung-dung-thoi-trang.png'
    ],
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
    sampleYoutubeUrl: 'https://drive.google.com/file/d/1W5_ImAmdbZI63tAThYAfriyD6Y-e86mb/preview',
    tutorialYoutubeUrl: 'https://drive.google.com/file/d/1PnmziRWMT87s9G7yUeiwwWSmJ8EVX9L-/preview',
    sampleVideos: [
      {
        title: "Hãy Để Khách Hàng Nhớ Tới Câu Chuyện Của Bạn",
        driveId: "1W5_ImAmdbZI63tAThYAfriyD6Y-e86mb",
        previewUrl: "https://drive.google.com/file/d/1W5_ImAmdbZI63tAThYAfriyD6Y-e86mb/preview"
      },
      {
        title: "Quảng Cáo Hạt Giống Nông Nghiệp",
        driveId: "17KKtZRA8LqGa1mcaDEYr4MF4ZgQ3jAqS",
        previewUrl: "https://drive.google.com/file/d/17KKtZRA8LqGa1mcaDEYr4MF4ZgQ3jAqS/preview"
      },
      {
        title: "Sản Phẩm Hảo Hảo (Của Cho Không Bằng Cách Cho)",
        driveId: "1iuojwXLvb6MErcZFUEWw5_qU4TB8ceL7",
        previewUrl: "https://drive.google.com/file/d/1iuojwXLvb6MErcZFUEWw5_qU4TB8ceL7/preview"
      },
      {
        title: "Mì Hảo Hảo 2 - Kể Chuyện Bán Hàng",
        driveId: "14QMh4iPiNMd_oTucKwrKsgCkkbISLQc-",
        previewUrl: "https://drive.google.com/file/d/14QMh4iPiNMd_oTucKwrKsgCkkbISLQc-/preview"
      },
      {
        title: "Video Chảo Chống Dính Gia Dụng & Nấu Ăn",
        driveId: "1kLNGM6ZfX896MD54a-z-WYRlk8213Sy-",
        previewUrl: "https://drive.google.com/file/d/1kLNGM6ZfX896MD54a-z-WYRlk8213Sy-/preview"
      }
    ],
    videoTitle: 'Video Mẫu: Cách Tạo Hàng Loạt Video Bán Hàng Bằng Câu Chuyện Đồng Nhất Nhân Vật & Sản Phẩm 1 Chạm',
    videoDuration: '02:45',
    salesArticle: {
      heading: 'BÁN HÀNG BẰNG CÂU CHUYỆN – KHIẾN KHÁCH HÀNG TỰ ĐỘNG CHỐT SALE CHỈ VỚI 1 CHẠM',
      painPoint: 'Khách hàng ngày càng dị ứng với các video quảng cáo bán hàng trực diện, trong khi tự quay dựng video câu chuyện thì tốn kém diễn viên, thời gian và không giữ được sự đồng nhất?',
      solution: 'App Bán Hàng Bằng Câu Chuyện AI giải quyết triệt để chỉ với 1 chạm! Bạn chỉ cần nhập tên sản phẩm và ý tưởng ngắn, AI sẽ tự động lên cốt truyện cuốn hút, tạo hàng loạt video với nhân vật AI và sản phẩm đồng nhất 100% qua mọi góc máy.',
      keyBenefits: [
        'Tạo video bán hàng triệu view chỉ với 1 chạm không cần thuê diễn viên hay ekip quay dựng',
        'Sản xuất hàng loạt video mỗi ngày phủ sóng toàn bộ TikTok, Facebook Reels và YouTube',
        'Công nghệ khóa nhân vật và khóa sản phẩm đồng nhất xuyên suốt mọi phân cảnh',
        'Tăng mạnh tỷ lệ giữ chân người xem và chuyển đổi đơn hàng tự nhiên'
      ],
      guarantee: 'Giá ưu đãi chỉ còn 990.000đ (Giá gốc 2.990.000đ), mở khóa ngay Video Hướng Dẫn Sử Dụng sau khi thanh toán.',
      testimonial: {
        author: 'Chị Nguyễn Minh Thảo',
        role: 'Chủ hệ thống Kinh doanh Online',
        comment: 'Từ ngày dùng App Bán Hàng Bằng Câu Chuyện AI của anh Thiện, mỗi ngày mình tạo được 15 video kể chuyện cực kỳ tự nhiên, nhân vật cầm đúng sản phẩm của shop, đơn hàng tăng gấp 4 lần!'
      }
    }
  },

  // 4. BIẾN GIÁO ÁN THÀNH VIDEO TRIỆU VIEW
  {
    id: 'app-giao-duc-ai',
    name: 'Biến Giáo Án Thành Video Triệu View – Công Cụ Đỉnh Cao Cho Giáo Viên',
    category: 'App Giáo Viên',
    description: 'Công cụ đỉnh cao dành cho Giáo Viên: Tạo video bài giảng AI sinh động chỉ với 1 chạm, lên lớp hiện đại hấp dẫn, tiết kiệm thời gian, thu hút học sinh — Tặng kèm App Tạo 1000 Skill AI 1 Chạm!',
    longDescription: 'Giải pháp đột phá dành riêng cho các thầy cô giáo và nhà đào tạo hiện đại. Không còn cảnh thức khuya soạn bài khô khan, ứng dụng giúp chuyển hóa mọi trang giáo án văn bản thành những thước phim bài giảng AI 3D trực quan, sống động. Đặc biệt khi sở hữu hôm nay, thầy cô được tặng kèm ngay Siêu App Tạo 1000 Skill AI 1 Chạm!',
    price: 1990000,
    originalPrice: 4990000,
    formattedPrice: '1.990.000đ',
    formattedOriginalPrice: '4.990.000đ',
    discountPercentage: 60,
    rating: 5.0,
    salesCount: 234,
    badge: 'BEST SELLER',
    iconType: 'teacher',
    tags: ['Video Bài Giảng AI', 'Lên Lớp Hiện Đại', 'Thu Hút Học Sinh', 'Tặng App 1000 Skill AI'],
    features: [
      'Tạo Video Bài Giảng AI trực quan sinh động từ giáo án có sẵn chỉ với 1 chạm',
      'Lên Lớp Hiện Đại, Hấp Dẫn giúp học sinh say mê khám phá từng tiết học',
      'Tiết Kiệm 90% Thời Gian soạn giảng, làm slide và chuẩn bị học liệu',
      'Quà Tặng Độc Quyền: Tặng kèm ngay App Tạo 1000 Skill AI 1 Chạm siêu giá trị'
    ],
    targetUser: 'Giáo viên Mầm non, Tiểu học, THCS, THPT, Giảng viên Đại học, Trung tâm đào tạo',
    imageUrl: '/images/kho-app/giao-an-video-trieu-view.png',
    galleryImages: [
      '/images/kho-app/giao-an-video-trieu-view.png',
      '/images/kho-app/tri-an-thay-co.png'
    ],
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
    sampleYoutubeUrl: 'https://drive.google.com/file/d/18Php_molmA6zwyzdWYVtfP097Zv_Vzeu/preview',
    tutorialYoutubeUrl: 'https://drive.google.com/file/d/1PnmziRWMT87s9G7yUeiwwWSmJ8EVX9L-/preview',
    sampleVideos: [
      {
            "title": "Môn Văn - Bài Giảng AI",
            "driveId": "18Php_molmA6zwyzdWYVtfP097Zv_Vzeu",
            "previewUrl": "https://drive.google.com/file/d/18Php_molmA6zwyzdWYVtfP097Zv_Vzeu/preview"
      },
      {
            "title": "Môn Tiếng Anh - Bài Giảng AI",
            "driveId": "1K5fdA82Rdohi2wyGAdVKu19jKUD9uden",
            "previewUrl": "https://drive.google.com/file/d/1K5fdA82Rdohi2wyGAdVKu19jKUD9uden/preview"
      },
      {
            "title": "Môn Vật Lý - Bài Giảng AI",
            "driveId": "1UojofG6qjZz0cdQsG25tJg93sxXJuQA0",
            "previewUrl": "https://drive.google.com/file/d/1UojofG6qjZz0cdQsG25tJg93sxXJuQA0/preview"
      },
      {
            "title": "Môn Hóa - Bài Giảng AI",
            "driveId": "1t4RLcRTMD7TKs1uwzzwkpYiuxh6pTd-l",
            "previewUrl": "https://drive.google.com/file/d/1t4RLcRTMD7TKs1uwzzwkpYiuxh6pTd-l/preview"
      },
      {
            "title": "Môn Lịch Sử - Bài Giảng AI",
            "driveId": "1tszxfuC8np3U_0mUjLsO2QGTDXsDNsFS",
            "previewUrl": "https://drive.google.com/file/d/1tszxfuC8np3U_0mUjLsO2QGTDXsDNsFS/preview"
      }
],
    videoTitle: 'Video Mẫu: Biến Giáo Án Thành Video Bài Giảng AI Triệu View Trong Vài Phút',
    videoDuration: '02:45',
    salesArticle: {
      heading: 'BIẾN GIÁO ÁN THÀNH VIDEO TRIỆU VIEW – CÔNG CỤ ĐỈNH CAO DÀNH CHO GIÁO VIÊN HIỆN ĐẠI',
      painPoint: 'Thầy cô mất hàng giờ mỗi tối để tìm tư liệu, thiết kế bài giảng điện tử cho các tiết thao giảng, thi giáo viên giỏi nhưng học sinh vẫn dễ xao nhãng vì thiếu video minh họa trực quan?',
      solution: 'Ứng dụng Biến Giáo Án Thành Video Triệu View giúp thầy cô chỉ cần đưa nội dung bài học vào — AI sẽ tự động dựng thành video minh họa sống động từ lịch sử, địa lý, văn học đến khoa học tự nhiên chỉ với 1 chạm! Đồng thời tặng kèm luôn App Tạo 1000 Skill AI 1 Chạm hỗ trợ toàn diện công tác chủ nhiệm và giảng dạy.',
      keyBenefits: [
        'Chuyển hóa mọi bài học сухо khan thành phim hoạt hình/video 3D cuốn hút học sinh',
        'Giúp các tiết dạy minh họa, thao giảng đạt điểm tối đa nhờ ứng dụng CNTT xuất sắc',
        'Xây dựng kênh YouTube/TikTok giáo dục triệu view để lan tỏa tri thức và tăng thu nhập',
        'Nhận ngay quà tặng App Tạo 1000 Skill AI 1 Chạm khi đăng ký ưu đãi 1.990.000đ'
      ],
      guarantee: 'Bàn giao bản quyền trọn đời kèm quà tặng App 1000 Skill AI, mở khóa ngay Video Hướng Dẫn Sử Dụng dành riêng cho giáo viên.',
      testimonial: {
        author: 'Cô Nguyễn Thị Lan Hương',
        role: 'Giáo viên Giỏi Cấp Tỉnh',
        comment: 'Tiết thao giảng vừa rồi của mình khiến cả hội đồng giám khảo và học sinh vỡ òa vì video minh họa bài học quá đẹp và sinh động. Cảm ơn thầy Thiện rất nhiều!'
      }
    }
  },

  // 2. SIÊU APP 1 CHẠM TẠO 1000 SKILL AI
  {
    id: 'app-sieu-skill-1000',
    name: 'Siêu App 1 Chạm Tạo 1000 Skill AI – Hàng Nghìn Chủ Đề Khác Nhau',
    category: 'App Chủ Doanh Nghiệp',
    description: 'Sở hữu ngay Siêu App 1 Chạm Tạo 1000 Skill AI với hàng nghìn chủ đề khác nhau: Tạo Skill theo yêu cầu, ứng dụng đa lĩnh vực, nâng cao hiệu suất gấp 10 lần và bứt phá thành công.',
    longDescription: 'Đỉnh cao công nghệ tự động hóa trí tuệ nhân tạo từ Thiện Vua App. Thay vì phải học cách viết câu lệnh phức tạp, Siêu App 1 Chạm Tạo 1000 Skill AI đóng gói sẵn hàng nghìn kỹ năng chuyên gia trong mọi lĩnh vực: từ viết kịch bản triệu view, lập kế hoạch marketing, phân tích kinh doanh, sáng tạo hình ảnh/video đến tự động hóa quy trình làm việc chỉ với 1 chạm duy nhất.',
    price: 1490000,
    originalPrice: 2990000,
    formattedPrice: '1.490.000đ',
    formattedOriginalPrice: '2.990.000đ',
    discountPercentage: 50,
    rating: 5.0,
    salesCount: 289,
    badge: 'SIÊU VIP',
    iconType: 'cpu',
    tags: ['1000 Skill AI 1 Chạm', 'Tạo Skill Theo Yêu Cầu', 'Ứng Dụng Đa Lĩnh Vực', 'Nâng Cao Hiệu Suất'],
    features: [
      'Tạo Skill AI Theo Yêu Cầu riêng biệt cho bất kỳ ngành nghề hay công việc nào',
      'Ứng Dụng Đa Lĩnh Vực với hơn 1000+ chủ đề kinh doanh, sáng tạo, giáo dục, marketing',
      'Nâng Cao Hiệu Suất làm việc gấp 10 lần, thay thế cả một phòng ban nhân sự',
      'Bứt Phá Thành Công nhờ hệ thống kịch bản, quy trình và nội dung chuẩn chuyên gia'
    ],
    targetUser: 'Chủ doanh nghiệp, Người kinh doanh online, Nhà sáng tạo nội dung, Giáo viên, Nhân sự văn phòng',
    imageUrl: '/images/kho-app/sieu-app-1000-skill.png',
    galleryImages: [
      '/images/kho-app/sieu-app-1000-skill.png'
    ],
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',
    sampleYoutubeUrl: '',
    tutorialYoutubeUrl: 'https://www.youtube.com/embed/EXtkEp6__1U',
    sampleVideos: [],
    videoTitle: 'Video Mẫu: Đang cập nhật video mẫu mới nhất cho Siêu App 1000 Skill AI',
    videoDuration: '03:10',
    salesArticle: {
      heading: 'SỞ HỮU NGAY SIÊU APP 1 CHẠM TẠO 1000 SKILL AI – BỨT PHÁ HIỆU SUẤT MỌI NGÀNH NGHỀ',
      painPoint: 'Bạn biết AI rất mạnh nhưng không biết cách ra lệnh sao cho chuẩn, mất hàng giờ mò mẫm từng công cụ rời rạc mà kết quả vẫn chung chung, không áp dụng thực chiến được?',
      solution: 'Siêu App 1 Chạm Tạo 1000 Skill AI tích hợp sẵn bộ não của 1000 chuyên gia hàng đầu! Chỉ cần chọn chủ đề hoặc nhập yêu cầu của bạn và bấm 1 chạm, hệ thống lập tức thiết lập Skill AI chuyên sâu giải quyết trọn vẹn công việc từ A-Z trong vài giây.',
      keyBenefits: [
        'Làm chủ ngay 1000+ Skill AI thực chiến trên hàng nghìn chủ đề khác nhau',
        'Tự tạo thêm không giới hạn các Skill AI độc quyền theo đúng ngành hàng của bạn',
        'Tiết kiệm 90% thời gian viết lách, lên kịch bản, thiết kế và hoạch định chiến lược',
        'Đầu tư 1 lần duy nhất 1.490.000đ để sở hữu trợ lý siêu trí tuệ trọn đời'
      ],
      guarantee: 'Bàn giao tài khoản bản quyền vĩnh viễn, mở khóa ngay Video Hướng Dẫn Sử Dụng sau khi mua và bảo hành kỹ thuật 24/7.',
      testimonial: {
        author: 'Anh Đặng Quốc Việt',
        role: 'CEO Công ty Truyền Thông & Thương Mại',
        comment: 'Siêu App 1000 Skill AI của anh Thiện thực sự đáng tiền gấp 10 lần! Mọi phòng ban trong công ty mình đều tạo được Skill riêng để tự động hóa công việc mỗi ngày.'
      }
    }
  },

  // 2B. APP ĐA LĨNH VỰC (SIÊU APP ĐA NĂNG)
  {
    id: 'app-da-nang',
    name: 'App Đa Lĩnh Vực – Tạo Video Bất Kỳ Sản Phẩm Hay Dịch Vụ Nào 1 Chạm',
    category: 'App Chủ Doanh Nghiệp',
    description: 'Tạo Video Hàng Loạt, Đồng Nhất Nhân Vật Chỉ 1 Chạm cho bất kỳ sản phẩm hay dịch vụ nào: Bất Động Sản, Thời Trang, Ẩm Thực, Du Lịch, Giáo Dục, Sức Khỏe, Làm Đẹp, Điện Tử, Kinh Doanh — Bán Hàng & Xây Thương Hiệu Cho Doanh Nghiệp!',
    longDescription: 'App Đa Lĩnh Vực là công cụ toàn năng giúp bạn làm phim lồng ghép sản phẩm chuyên nghiệp và tạo video cho bất kỳ lĩnh vực nào phục vụ mọi nhu cầu của bạn: Bất Động Sản, Thời Trang, Ẩm Thực, Du Lịch, Giáo Dục, Sức Khỏe, Làm Đẹp, Điện Tử, Kinh Doanh. Chỉ với 1 chạm duy nhất, hệ thống tự động tạo video hàng loạt, đồng nhất nhân vật và quảng bá thương hiệu hiệu quả vượt trội.',
    price: 1990000,
    originalPrice: 3990000,
    formattedPrice: '1.990.000đ',
    formattedOriginalPrice: '3.990.000đ',
    discountPercentage: 50,
    rating: 5.0,
    salesCount: 312,
    badge: 'SIÊU VIP',
    iconType: 'cpu',
    tags: ['App Đa Lĩnh Vực', 'Tạo Video Hàng Loạt', 'Đồng Nhất Nhân Vật', 'Lồng Ghép Sản Phẩm', 'Chỉ 1 Chạm'],
    features: [
      'Tạo Video Hàng Loạt & Đồng Nhất Nhân Vật xuyên suốt mọi cảnh quay chỉ với 1 chạm',
      'Lồng Ghép Sản Phẩm Vào Phim chuyên nghiệp giúp bán hàng & xây thương hiệu cho doanh nghiệp',
      'Phục vụ mọi lĩnh vực: Bất Động Sản, Thời Trang, Ẩm Thực, Du Lịch, Giáo Dục, Sức Khỏe, Làm Đẹp, Điện Tử, Kinh Doanh',
      'Quảng Bá Thương Hiệu Hiệu Quả Vượt Trội, thu hút khách hàng tiềm năng trên mọi nền tảng'
    ],
    targetUser: 'Chủ doanh nghiệp, Người bán hàng đa ngành nghề, Studio Media, Nhà sáng tạo nội dung & Marketing',
    imageUrl: '/images/kho-app/app-da-linh-vuc.png',
    galleryImages: [
      '/images/kho-app/app-da-linh-vuc.png'
    ],
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',
    sampleYoutubeUrl: 'https://drive.google.com/file/d/1BxvHGB_O4FI_Zu-67b-UH2V7lnVOJMl_/preview',
    tutorialYoutubeUrl: 'https://www.youtube.com/embed/svK6jsZXUa4',
    sampleVideos: [
      {
            "title": "App Đa Lĩnh Vực 1 Chạm – Demo Thực Tế #1",
            "driveId": "1BxvHGB_O4FI_Zu-67b-UH2V7lnVOJMl_",
            "previewUrl": "https://drive.google.com/file/d/1BxvHGB_O4FI_Zu-67b-UH2V7lnVOJMl_/preview"
      },
      {
            "title": "App Đa Lĩnh Vực 1 Chạm – Demo Thực Tế #2",
            "driveId": "16XPzmtdj_HTgZDuQoM2ry_RFH06owLAo",
            "previewUrl": "https://drive.google.com/file/d/16XPzmtdj_HTgZDuQoM2ry_RFH06owLAo/preview"
      },
      {
            "title": "Studio Thiện Vua App - Video Giới Thiệu Chuyên Nghiệp",
            "driveId": "1ggVsFkske_lpQ6BHgSIHXaV2G-c5QNYu",
            "previewUrl": "https://drive.google.com/file/d/1ggVsFkske_lpQ6BHgSIHXaV2G-c5QNYu/preview"
      },
      {
            "title": "Video Quảng Cáo Dịch Vụ Nhà Xe Du Lịch Sang Trọng",
            "driveId": "1doUBsaHd7mYhU7bH2_vUsz0VxwH8i8n9",
            "previewUrl": "https://drive.google.com/file/d/1doUBsaHd7mYhU7bH2_vUsz0VxwH8i8n9/preview"
      },
      {
            "title": "Video Kỹ Xảo AI Đa Lĩnh Vực 4K",
            "driveId": "1x5IufkDgJZu-k5FX4KbDGsLnxJ2xU0Ky",
            "previewUrl": "https://drive.google.com/file/d/1x5IufkDgJZu-k5FX4KbDGsLnxJ2xU0Ky/preview"
      }
    ],
    videoTitle: 'Video Mẫu: App Đa Lĩnh Vực – Tạo Video Bất Kỳ Sản Phẩm Hay Dịch Vụ Nào',
    videoDuration: '03:10',
    salesArticle: {
      heading: 'APP ĐA LĨNH VỰC – TẠO VIDEO BẤT KỲ SẢN PHẨM HAY DỊCH VỤ NÀO • BÁN HÀNG & XÂY THƯƠNG HIỆU CHO DOANH NGHIỆP',
      painPoint: 'Mỗi chiến dịch quay dựng quảng cáo sản phẩm hay dịch vụ đều tốn hàng chục triệu đồng thuê ekip, diễn viên, mà lại mất nhiều ngày chờ đợi mới có video đăng bài?',
      solution: 'App Đa Lĩnh Vực giải quyết triệt để chỉ với 1.990.000đ: Tạo Video Hàng Loạt, Đồng Nhất Nhân Vật Chỉ 1 Chạm và Làm Phim Lồng Ghép Sản Phẩm Chuyên Nghiệp cho mọi ngành nghề từ Bất Động Sản, Thời Trang, Ẩm Thực, Du Lịch, Giáo Dục, Sức Khỏe, Làm Đẹp, Điện Tử đến Kinh Doanh.',
      keyBenefits: [
        'Tạo Video Hàng Loạt & Đồng Nhất Nhân Vật Chỉ 1 Chạm cho bất kỳ sản phẩm hay dịch vụ nào',
        'Làm Phim Lồng Ghép Sản Phẩm Vào Phim cực kỳ tự nhiên, giúp tăng tỷ lệ chốt đơn vượt trội',
        'Đáp ứng trọn vẹn mọi lĩnh vực: Bất Động Sản, Thời Trang, Ẩm Thực, Du Lịch, Giáo Dục, Sức Khỏe, Làm Đẹp, Điện Tử, Kinh Doanh',
        'Quảng Bá Thương Hiệu Hiệu Quả Vượt Trội, tiết kiệm 95% chi phí thuê agency truyền thống'
      ],
      guarantee: 'Sở hữu trọn đời chỉ với 1.990.000đ, mở khóa ngay Video Hướng Dẫn Sử Dụng sau khi mua và bảo hành kỹ thuật 24/7.',
      testimonial: {
        author: 'Anh Đặng Quốc Việt',
        role: 'CEO Công ty Truyền Thông & Thương Mại',
        comment: 'App Đa Lĩnh Vực của anh Thiện giúp doanh nghiệp mình tự sản xuất video lồng ghép sản phẩm hàng loạt cho mọi ngành hàng chỉ với 1 chạm!'
      }
    }
  },

  // 7. APP PHIM XUYÊN KHÔNG
  {
    id: 'app-phim-xuyen-khong',
    name: 'App Phim Xuyên Không – Du Hành Thời Gian Tạo Phim 1 Chạm',
    category: 'App Phim',
    description: 'Biến ý tưởng thành những bộ phim xuyên không triệu view thu hút hàng triệu người xem chỉ với 1 chạm: Xuyên không mọi thời đại, nhân vật đồng nhất, cốt truyện liên tục, bắt trend cực hot.',
    longDescription: 'Dòng phim xuyên không từ hiện đại về cổ đại, cung đấu, kiếm hiệp hay vượt thời gian khám phá vận mệnh đang thống trị bảng xếp hạng lượt xem. Chỉ với 1 chạm, App Phim Xuyên Không tự động thiết kế vòng xoáy thời gian, cổ phục lộng lẫy, cung điện nguy nga và giữ đồng nhất 100% gương mặt nữ chính/nam chính qua mọi thời đại.',
    price: 990000,
    originalPrice: 2990000,
    formattedPrice: '990.000đ',
    formattedOriginalPrice: '2.990.000đ',
    discountPercentage: 67,
    rating: 5.0,
    salesCount: 228,
    badge: 'HOT 2026',
    iconType: 'film',
    tags: ['Phim Xuyên Không 1 Chạm', 'Xuyên Không Mọi Thời Đại', 'Nhân Vật Đồng Nhất', 'Bắt Trend Cực Hot'],
    features: [
      'Xuyên Không Mọi Thời Đại từ tổng tài hiện đại về hoàng cung cổ đại, tiên hiệp kỳ ảo',
      'Nhân Vật Đồng Nhất 100% gương mặt dù thay đổi hàng chục bộ cổ phục và bối cảnh',
      'Cốt Truyện Liên Tục siêu hay, hấp dẫn, kịch tính giữ chân khán giả theo dõi dài tập',
      'Bắt Trend Cực Hot giúp biến mọi ý tưởng thành những bộ phim xuyên không triệu view'
    ],
    targetUser: 'Chủ kênh phim ngắn TikTok/YouTube/Reels, Tác giả truyện ngôn tình/xuyên không, Người làm MMO xây kênh',
    imageUrl: '/images/kho-app/phim-xuyen-khong.png',
    galleryImages: [
      '/images/kho-app/phim-xuyen-khong.png'
    ],
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
    sampleYoutubeUrl: 'https://drive.google.com/file/d/10V1RSUCyU-cGp0OOrfGzkpPU6tt4zPGK/preview',
    tutorialYoutubeUrl: 'https://drive.google.com/file/d/1LIe2WHoLB65WArvBKtQP8v2GfkXZKOZa/preview',
    sampleVideos: [
      {
            "title": "Phim Xuyên Không – Du Hành Thời Gian Mới Nhất",
            "driveId": "10V1RSUCyU-cGp0OOrfGzkpPU6tt4zPGK",
            "previewUrl": "https://drive.google.com/file/d/10V1RSUCyU-cGp0OOrfGzkpPU6tt4zPGK/preview"
      }
    ],
    videoTitle: 'Video Mẫu: Tạo Phim Xuyên Không Qua Các Thời Đại Chỉ Với 1 Chạm',
    videoDuration: '02:50',
    salesArticle: {
      heading: 'APP PHIM XUYÊN KHÔNG – DU HÀNH THỜI GIAN KHÁM PHÁ VẬN MỆNH – TẠO PHIM 1 CHẠM',
      painPoint: 'Phim xuyên không cổ trang luôn cắn đề xuất triệu view cực mạnh nhưng bạn không biết làm sao để tạo bối cảnh hoàng cung, cổ phục và giữ nguyên mặt nhân vật khi đổi thời đại?',
      solution: 'App Phim Xuyên Không giải quyết tất cả chỉ với 1 chạm! Từ bác sĩ, tổng tài hiện đại bước qua cổng thời gian trở thành hoàng hậu, vương gia thời cổ đại — mọi cảnh quay, trang phục và kỹ xảo đều được AI dựng sẵn đẹp như phim điện ảnh.',
      keyBenefits: [
        'Tạo phim xuyên không qua các thời đại chỉ với 1 chạm mà không cần kỹ năng dựng phim',
        'Giữ nguyên gương mặt nhân vật chính 100% từ trang phục vest hiện đại sang cổ phục',
        'Cốt truyện cuốn hút liên tục giúp kênh tăng hàng trăm nghìn người theo dõi nhanh chóng',
        'Bật kiếm tiền YouTube, TikTok và nhận booking quảng cáo dễ dàng'
      ],
      guarantee: 'Ưu đãi đặc biệt chỉ 990.000đ (Giá gốc 2.990.000đ), mở khóa ngay Video Hướng Dẫn Sử Dụng chi tiết sau khi thanh toán.',
      testimonial: {
        author: 'Chị Lê Thanh Hà',
        role: 'Chủ kênh Phim Xuyên Không AI 380K Sub',
        comment: 'Chỉ sau 1 tuần dùng App Phim Xuyên Không của anh Thiện, bộ phim Nữ Bác Sĩ Xuyên Không Về Triều Đại Cổ của mình đã cán mốc 3,2 triệu view!'
      }
    }
  },

  // 8. APP MỸ PHẨM SIÊU CAO CẤP
  {
    id: 'app-my-pham-cao-cap',
    name: 'App Mỹ Phẩm Siêu Cao Cấp – Tạo Phim Bán Mỹ Phẩm 1 Chạm',
    category: 'App Bán Hàng',
    description: 'Biến ý tưởng thành những bộ phim quảng cáo mỹ phẩm triệu view thu hút hàng triệu khách hàng chỉ với 1 chạm: Đầy đủ các loại mỹ phẩm, nước hoa cao cấp, son môi thời thượng, chăm sóc da toàn diện.',
    longDescription: 'Công cụ chốt đơn đỉnh cao dành riêng cho ngành Làm Đẹp, Mỹ Phẩm và Nước Hoa. Chỉ cần tải ảnh sản phẩm của bạn lên và bấm 1 chạm, App Mỹ Phẩm Siêu Cao Cấp sẽ tạo ra ngay những thước phim quảng cáo sang trọng hoặc phim ngắn làm đẹp với dàn người mẫu AI làn da căng bóng cầm đúng lọ kem, thỏi son, chai nước hoa của bạn.',
    price: 990000,
    originalPrice: 2990000,
    formattedPrice: '990.000đ',
    formattedOriginalPrice: '2.990.000đ',
    discountPercentage: 67,
    rating: 5.0,
    salesCount: 241,
    badge: 'BEST SELLER',
    iconType: 'image',
    tags: ['Tạo Phim Bán Mỹ Phẩm 1 Chạm', 'Đồng Nhất Sản Phẩm Thật', 'Nước Hoa & Son Môi', 'Chăm Sóc Da'],
    features: [
      'Đầy Đủ Các Loại Mỹ Phẩm: kem dưỡng, serum, mặt nạ, sữa rửa mặt, trang điểm',
      'Trình diễn Nước Hoa Cao Cấp và Son Môi Thời Thượng với hiệu ứng studio xa hoa',
      'Mô phỏng quy trình Chăm Sóc Da Toàn Diện và Làm Đẹp Mọi Lúc Mọi Nơi chân thực',
      'Tạo Video 1 Chạm Bán Hàng Đột Phá giữ nguyên 100% bao bì thương hiệu mỹ phẩm của bạn'
    ],
    targetUser: 'Chủ thương hiệu mỹ phẩm, Shop nước hoa/son môi, Chủ Spa/Thẩm mỹ viện, Hệ thống đại lý làm đẹp',
    imageUrl: '/images/kho-app/app-my-pham.png',
    galleryImages: [
      '/images/kho-app/app-my-pham.png'
    ],
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    sampleYoutubeUrl: '',
    tutorialYoutubeUrl: 'https://drive.google.com/file/d/1PnmziRWMT87s9G7yUeiwwWSmJ8EVX9L-/preview',
    sampleVideos: [],
    videoTitle: 'Video Mẫu: Tạo Phim Quảng Cáo Mỹ Phẩm & Nước Hoa Cao Cấp Chỉ Với 1 Chạm',
    videoDuration: '02:45',
    salesArticle: {
      heading: 'APP MỸ PHẨM SIÊU CAO CẤP – TẠO PHIM BÁN MỸ PHẨM 1 CHẠM BÁN HÀNG ĐỘT PHÁ',
      painPoint: 'Kinh doanh mỹ phẩm, nước hoa, son môi muốn ra đơn lớn phải có video hình ảnh lung linh, người mẫu xinh đẹp trải nghiệm sản phẩm nhưng thuê KOL/KOC và studio quay TVC tốn hàng chục triệu đồng?',
      solution: 'App Mỹ Phẩm Siêu Cao Cấp giúp bạn tự sản xuất hàng loạt bộ phim quảng cáo mỹ phẩm sang trọng bậc nhất chỉ với 1 chạm! Người mẫu AI đẹp hoàn hảo cầm trên tay đúng sản phẩm thật của bạn, thoa kem, xịt nước hoa, đánh son sống động khiến khách hàng nhìn là khao khát sở hữu ngay.',
      keyBenefits: [
        'Biến ý tưởng thành những bộ phim mỹ phẩm triệu view thu hút hàng triệu khách hàng',
        'Đồng nhất 100% hình dáng chai lọ, nhãn mác sản phẩm thật và gương mặt người mẫu đại diện',
        'Cắt giảm 95% chi phí thuê mẫu ảnh, KOL và studio quay dựng mỗi tháng',
        'Giúp toàn bộ hệ thống sỉ lẻ, cộng tác viên có kho video mới mỗi ngày để đăng bài nổ đơn'
      ],
      guarantee: 'Giá ưu đãi đặc biệt chỉ 990.000đ (Giá gốc 2.990.000đ), mở khóa ngay Video Hướng Dẫn Sử Dụng sau khi thanh toán.',
      testimonial: {
        author: 'Chị Nguyễn Minh Thảo',
        role: 'Giám đốc Thương hiệu Mỹ phẩm & Nước hoa',
        comment: 'Nhìn video người mẫu AI cầm chai nước hoa và hộp kem của hãng mình đẹp không tì vết như quảng cáo quốc tế. Chỉ 990K mà tiết kiệm cho công ty hàng trăm triệu tiền quay chụp!'
      }
    }
  },

  // 9. APP THỜI TRANG SIÊU CAO CẤP
  {
    id: 'app-thoi-trang-my-pham',
    name: 'App Thời Trang Siêu Cao Cấp – Tạo Phim Thời Trang 1 Chạm',
    category: 'App Bán Hàng',
    description: 'Xây kênh bán hàng bằng câu chuyện & tạo phim thời trang cực hay bắt trend biểu diễn thời thượng chỉ với 1 chạm: Thời trang Nam - Nữ, Trẻ Em, Công Sở, Dạo Phố, Cao Cấp, Thể Thao.',
    longDescription: 'Biến shop thời trang của bạn thành sàn diễn thời trang quốc tế! Chỉ cần ảnh chụp bộ quần áo, váy đầm hoặc phụ kiện, App Thời Trang Siêu Cao Cấp sẽ tạo ra hàng loạt thước phim thời trang cuốn hút và câu chuyện bán hàng chỉ với 1 chạm, giữ nguyên 100% phom dáng, chất liệu vải và họa tiết sản phẩm thật.',
    price: 990000,
    originalPrice: 2990000,
    formattedPrice: '990.000đ',
    formattedOriginalPrice: '2.990.000đ',
    discountPercentage: 67,
    rating: 5.0,
    salesCount: 239,
    badge: 'BEST SELLER',
    iconType: 'image',
    tags: ['Tạo Phim Thời Trang 1 Chạm', 'Bán Hàng Bằng Câu Chuyện', 'Đa Dạng Thể Loại Thời Trang', 'Đồng Nhất Mẫu & Đồ'],
    features: [
      'Cân trọn Thời Trang Nam - Nữ, Thời Trang Trẻ Em, Công Sở, Dạo Phố, Cao Cấp, Thể Thao',
      'Xây Kênh Bán Hàng Bằng Câu Chuyện thời trang cuốn hút triệu lượt xem',
      'Tạo Video 1 Chạm – Bán Hàng Đột Phá với dàn người mẫu AI sải bước trên sàn catwalk & phố sang trọng',
      'Đồng nhất 100% kiểu dáng trang phục, màu sắc, họa tiết và gương mặt mẫu đại diện'
    ],
    targetUser: 'Chủ shop thời trang Nam/Nữ/Trẻ em, Xưởng may, Thương hiệu thiết kế Local Brand, Nhà bán hàng TikTok Shop/Shopee',
    imageUrl: '/images/kho-app/ung-dung-thoi-trang.png',
    galleryImages: [
      '/images/kho-app/ung-dung-thoi-trang.png'
    ],
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    sampleYoutubeUrl: '',
    tutorialYoutubeUrl: 'https://drive.google.com/file/d/1PnmziRWMT87s9G7yUeiwwWSmJ8EVX9L-/preview',
    sampleVideos: [],
    videoTitle: 'Video Mẫu: Tạo Phim Thời Trang & Lookbook Bán Hàng Đột Phá 1 Chạm',
    videoDuration: '02:50',
    salesArticle: {
      heading: 'APP THỜI TRANG SIÊU CAO CẤP – TẠO PHIM THỜI TRANG 1 CHẠM BÁN HÀNG ĐỘT PHÁ',
      painPoint: 'Mỗi tuần về hàng chục mẫu quần áo mới, làm sao có đủ thời gian và chi phí thuê mẫu nam, mẫu nữ, mẫu nhí đi chụp ngoại cảnh hay quay video cho từng bộ?',
      solution: 'App Thời Trang Siêu Cao Cấp giúp bạn chỉ cần tải ảnh trang phục lên và bấm 1 chạm! Hệ thống lập tức tạo ra những bộ phim trình diễn thời trang bắt trend từ áo dài truyền thống, đồ công sở thanh lịch, dạo phố trẻ trung đến đầm dạ hội cao cấp.',
      keyBenefits: [
        'Tạo video người mẫu mặc đúng sản phẩm của shop cho cả Nam, Nữ và Trẻ Em chỉ với 1 chạm',
        'Kết hợp kể chuyện bán hàng giúp khách xem cuốn hút và chốt đơn ngay trên video',
        'Ra mắt bộ sưu tập mới mỗi ngày mà không tốn 1 đồng thuê mẫu hay studio',
        'Phủ sóng hàng loạt video thời trang lên TikTok, Facebook Reels và Shopee Video'
      ],
      guarantee: 'Giá ưu đãi chỉ còn 990.000đ (Giá gốc 2.990.000đ), mở khóa ngay Video Hướng Dẫn Sử Dụng sau khi thanh toán.',
      testimonial: {
        author: 'Chị Đỗ Bích Ngọc',
        role: 'Chủ chuỗi Thời trang Thiết kế & Trẻ em',
        comment: 'Từ đồ công sở, váy dự tiệc đến đồ trẻ em, mình chỉ cần chụp ảnh phẳng rồi đưa vào app của anh Thiện bấm 1 chạm là ra video người mẫu mặc đi catwalk đẹp mê hồn!'
      }
    }
  },

  // 10. APP PHIM HOẠT HÌNH CHIBI 3D
  {
    id: 'app-phim-hoat-hinh-chibi',
    name: 'App Phim Hoạt Hình Chibi 3D – Sáng Tạo Thế Giới Hoạt Hình 1 Chạm',
    category: 'App Phim',
    description: 'Biến ý tưởng thành những bộ phim hoạt hình Chibi 3D siêu dễ thương thu hút hàng triệu người xem & kiếm tiền cực đỉnh chỉ với 1 chạm: Nhân vật đầu to siêu dễ thương, đồng nhất 100%.',
    longDescription: 'Mở ra thế giới hoạt hình 3D Chibi đầy màu sắc của riêng bạn mà không cần biết vẽ hay dựng 3D. Chỉ với 1 chạm, ứng dụng tạo ra những bộ phim hoạt hình với dàn nhân vật đầu to mắt tròn siêu dễ thương, biểu cảm sinh động và giữ đồng nhất tạo hình xuyên suốt để bạn xây kênh YouTube/TikTok kiếm tiền và bán hàng hiệu quả.',
    price: 990000,
    originalPrice: 2990000,
    formattedPrice: '990.000đ',
    formattedOriginalPrice: '2.990.000đ',
    discountPercentage: 67,
    rating: 5.0,
    salesCount: 219,
    badge: 'SIÊU VIP',
    iconType: 'film',
    tags: ['Hoạt Hình Chibi 3D', 'Tạo Phim 1 Chạm', 'Nhân Vật Đầu To Dễ Thương', 'Xây Kênh Kiếm Tiền'],
    features: [
      'Tạo Phim Hoạt Hình 1 Chạm từ mọi câu chuyện, ý tưởng giải trí hoặc bài học cuộc sống',
      'Nhân Vật Đầu To Siêu Dễ Thương chuẩn đồ họa 3D Pixar thu hút cả trẻ em lẫn người lớn',
      'Xây Kênh Kiếm Tiền YouTube, TikTok trong nước và quốc tế với lượng view khổng lồ',
      'Bán Hàng Hiệu Quả khi hóa thân thương hiệu thành nhân vật hoạt hình Chibi đáng yêu'
    ],
    targetUser: 'Chủ kênh hoạt hình YouTube/TikTok, Người làm MMO view ngoại, Giáo viên, Chủ shop muốn làm video hoạt hình bán hàng',
    imageUrl: '/images/kho-app/phim-hoat-hinh-chibi-3d.png',
    galleryImages: [
      '/images/kho-app/phim-hoat-hinh-chibi-3d.png'
    ],
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',
    sampleYoutubeUrl: '',
    tutorialYoutubeUrl: 'https://drive.google.com/file/d/1LIe2WHoLB65WArvBKtQP8v2GfkXZKOZa/preview',
    sampleVideos: [],
    videoTitle: 'Video Mẫu: Sáng Tạo Phim Hoạt Hình Chibi 3D Siêu Dễ Thương Chỉ Với 1 Chạm',
    videoDuration: '03:00',
    salesArticle: {
      heading: 'APP PHIM HOẠT HÌNH CHIBI 3D – SÁNG TẠO THẾ GIỚI HOẠT HÌNH CỦA RIÊNG BẠN CHỈ 1 CHẠM',
      painPoint: 'Những kênh phim hoạt hình 3D Chibi luôn đạt hàng chục triệu lượt xem và kiếm tiền cực khủng nhưng làm hoạt hình truyền thống đòi hỏi cả ekip đồ họa 3D chuyên nghiệp?',
      solution: 'App Phim Hoạt Hình Chibi 3D biến bạn thành nhà sản xuất phim hoạt hình chỉ với 1 chạm! Tạo hình nhân vật đầu to siêu dễ thương, từ siêu anh hùng nhí, nhà khoa học nhí, hiệp sĩ cổ trang đến cô dâu chú rể Chibi đều được giữ đồng nhất 100% qua mọi phân cảnh.',
      keyBenefits: [
        'Tạo trọn bộ phim hoạt hình Chibi 3D sắc nét chỉ trong vài phút với 1 chạm',
        'Nhân vật đáng yêu, màu sắc rực rỡ dễ dàng lên xu hướng toàn cầu',
        'Xây dựng tài sản kênh số bền vững bật kiếm tiền YouTube AdSense & TikTok',
        'Kết hợp kể chuyện bán hàng cực kỳ độc đáo không đụng hàng với bất kỳ đối thủ nào'
      ],
      guarantee: 'Giá ưu đãi chỉ còn 990.000đ (Giá gốc 2.990.000đ), mở khóa ngay Video Hướng Dẫn Sử Dụng sau khi mua.',
      testimonial: {
        author: 'Anh Lê Hoàng Nam',
        role: 'Chủ kênh Hoạt Hình Chibi 3D 420K Sub',
        comment: 'Nhân vật Chibi đầu to tạo ra từ app của anh Thiện nhìn cưng xỉu và đồng nhất tuyệt đối, kênh của mình đã bật kiếm tiền chỉ sau 3 tuần!'
      }
    }
  },

  // 12. APP XÂY NHÀ MINI
  {
    id: 'app-xay-nha-mini',
    name: 'App Xây Nhà Mini Thiết Kế Theo Ý Bạn – Tạo Nhà Mini 1 Chạm',
    category: 'App Dịch Vụ',
    description: 'Biến ý tưởng thành những mẫu nhà mini độc đáo thu hút hàng triệu người xem & tăng doanh thu vượt trội chỉ với 1 chạm: 1000+ mẫu nhà mini hiện đại, nhà vườn, biệt thự, nhà cấp 4, nhà thông minh.',
    longDescription: 'Dòng video thiết kế và xây dựng nhà mini siêu dễ thương đang là xu hướng hút view toàn cầu mạnh mẽ nhất. Với App Xây Nhà Mini, chỉ cần 1 chạm bạn có thể sáng tạo không giới hạn hơn 1000+ mẫu nhà mini từ nhà vườn, biệt thự, nhà cấp 4, nhà phố đến nhà gỗ thông minh để xây kênh kiếm tiền cực đỉnh.',
    price: 990000,
    originalPrice: 2990000,
    formattedPrice: '990.000đ',
    formattedOriginalPrice: '2.990.000đ',
    discountPercentage: 67,
    rating: 5.0,
    salesCount: 204,
    badge: 'HOT 2026',
    iconType: 'globe',
    tags: ['Tạo Nhà Mini 1 Chạm', '1000+ Mẫu Nhà Mini', 'Bắt Trend Hút View', 'Xây Kênh Kiếm Tiền'],
    features: [
      'Kho 1000+ Mẫu Nhà Mini đa dạng phong cách, thiết kế theo đúng ý tưởng của bạn',
      'Đầy đủ loại hình: Hiện Đại Sang Trọng, Nhà Vườn, Biệt Thự, Nhà Cấp 4, Nhà Phố, Nhà Thông Minh',
      'Tạo Nhà Mini Chỉ 1 Chạm với nhân vật kỹ sư tý hon dễ thương và chuyển cảnh xây dựng 3D cuốn hút',
      'Xây Kênh Kiếm Tiền Cực Đỉnh nhờ nội dung hình ảnh mãn nhãn thu hút khán giả trong và ngoài nước'
    ],
    targetUser: 'Người xây kênh YouTube/TikTok kiếm tiền, Kiến trúc sư, Đơn vị thiết kế nội thất/nhà đẹp, Người mê sáng tạo 3D',
    imageUrl: '/images/kho-app/xay-nha-mini.png',
    galleryImages: [
      '/images/kho-app/xay-nha-mini.png'
    ],
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
    sampleYoutubeUrl: '',
    tutorialYoutubeUrl: 'https://drive.google.com/file/d/1dgKSioHLTijRSRAmZifLTMYu3TFcwMla/preview',
    sampleVideos: [],
    videoTitle: 'Video Mẫu: Tạo Video Xây Nhà Mini Siêu Dễ Thương Bắt Trend Hút View 1 Chạm',
    videoDuration: '02:40',
    salesArticle: {
      heading: 'APP XÂY NHÀ MINI THIẾT KẾ THEO Ý BẠN – TẠO NHÀ MINI CHỈ 1 CHẠM HÚT TRIỆU VIEW',
      painPoint: 'Bạn thấy những video xây nhà mini tý hon và thiết kế nhà đẹp trên mạng đạt hàng triệu lượt xem nhưng không biết dùng phần mềm 3D kiến trúc để tự làm?',
      solution: 'App Xây Nhà Mini của Thiện Vua App giúp bạn biến mọi ý tưởng thành những ngôi nhà mini siêu đẹp chỉ với 1 chạm! Từ nhà hiện đại kính sang trọng, biệt thự sân vườn, nhà gỗ Bắc Âu đến nhà cổ truyền thống đều được dựng thành video quá trình xây dựng sống động.',
      keyBenefits: [
        'Tạo ngay hàng loạt video xây nhà mini 3D bắt trend chỉ với 1 chạm duy nhất',
        'Không rào cản ngôn ngữ, cực kỳ dễ ăn đề xuất view ngoại từ Mỹ, Châu Âu, Nhật Bản',
        'Hơn 1000+ mẫu nhà đẹp độc đáo giúp kênh luôn mới mẻ và cuốn hút người xem',
        'Vừa bật kiếm tiền quảng cáo vừa thu hút khách hàng có nhu cầu thiết kế, decor nhà cửa'
      ],
      guarantee: 'Giá ưu đãi chỉ còn 990.000đ (Giá gốc 2.990.000đ), mở khóa ngay Video Hướng Dẫn Sử Dụng sau khi thanh toán.',
      testimonial: {
        author: 'Anh KTS Lê Minh Khôi',
        role: 'Chủ kênh Mini House 3D & Studio Nội Thất',
        comment: 'App Xây Nhà Mini quá tuyệt vời! Mình tạo các mẫu nhà vườn và nhà cấp 4 mini đăng lên TikTok và YouTube Shorts, video nào cũng vượt mốc hàng trăm nghìn đến hàng triệu view!'
      }
    }
  },

  // 16. APP THƯƠNG HIỆU CÁ NHÂN AI
  {
    id: 'app-thuong-hieu-ca-nhan',
    name: 'App Xây Dựng Thương Hiệu Cá Nhân Bằng AI – Định Vị Chuyên Gia 1 Chạm',
    category: 'App Chủ Doanh Nghiệp',
    description: 'Tạo chuỗi video xây dựng thương hiệu cá nhân chuyên gia chỉ với 1 chạm — tạo hàng loạt, đồng nhất diện mạo và phong thái doanh nhân sang trọng.',
    longDescription: 'Giúp chủ doanh nghiệp, chuyên gia và người kinh doanh xây dựng nhân hiệu uy tín trên mạng xã hội mà không cần đứng trước ống kính hàng giờ. Chỉ với 1 chạm, AI phát triển kịch bản chia sẻ giá trị và tạo hàng loạt video với hình tượng nhân vật của bạn đồng nhất 100%.',
    price: 990000,
    originalPrice: 2990000,
    formattedPrice: '990.000đ',
    formattedOriginalPrice: '2.990.000đ',
    discountPercentage: 67,
    rating: 5.0,
    salesCount: 186,
    badge: 'SIÊU VIP',
    iconType: 'briefcase',
    tags: ['Nhân Hiệu AI 1 Chạm', 'Đồng Nhất Khuôn Mặt', 'Tạo Video Hàng Loạt', 'Định Vị Chuyên Gia'],
    features: [
      '1 Chạm tạo kịch bản và video chia sẻ kiến thức chuyên gia đầy sức thuyết phục',
      'Đồng nhất 100% diện mạo, trang phục doanh nhân và bối cảnh văn phòng sang trọng',
      'Sản xuất hàng loạt video ngắn phủ sóng hình ảnh cá nhân trên mọi nền tảng',
      'Thu hút khách hàng VIP và đối tác chủ động tìm đến hợp tác'
    ],
    targetUser: 'Chủ doanh nghiệp, CEO, Chuyên gia tư vấn, Diễn giả, Nhà đào tạo, Người làm kinh doanh',
    imageUrl: '/images/kho-app/xay-dung-thuong-hieu-ca-nhan-ai.png',
    galleryImages: [
      '/images/kho-app/xay-dung-thuong-hieu-ca-nhan-ai.png',
      '/images/kho-app/code-app-theo-yeu-cau.png'
    ],
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',
    sampleYoutubeUrl: '',
    tutorialYoutubeUrl: 'https://www.youtube.com/embed/svK6jsZXUa4',
    sampleVideos: [],
    videoTitle: 'Video Mẫu: Xây Dựng Thương Hiệu Cá Nhân Chuyên Gia Bằng Video AI 1 Chạm',
    videoDuration: '03:10',
    salesArticle: {
      heading: 'NÂNG TẦM NHÂN HIỆU CHUYÊN GIA – SẢN XUẤT HÀNG LOẠT VIDEO ĐỒNG NHẤT 1 CHẠM',
      painPoint: 'Bạn hiểu rõ giá trị của thương hiệu cá nhân nhưng quá bận rộn hoặc ngại đứng trước máy quay để quay video mỗi ngày?',
      solution: 'App Thương Hiệu Cá Nhân AI giúp bạn xuất hiện chỉn chu, đẳng cấp mỗi ngày chỉ với 1 chạm! Tạo hàng loạt video chia sẻ giá trị với diện mạo và phong thái đồng nhất.',
      keyBenefits: [
        'Xây dựng uy tín chuyên gia vững chắc trong mắt khách hàng và đối tác',
        'Không cần tốn thời gian chuẩn bị trang phục, ánh sáng hay quay đi quay lại',
        'Đồng nhất hình ảnh cá nhân sang trọng xuyên suốt hàng trăm video',
        'Tạo phễu thu hút khách hàng tiềm năng hoàn toàn tự động'
      ],
      guarantee: 'Giá ưu đãi chỉ còn 990.000đ (Giá gốc 2.990.000đ), mở khóa ngay Video Hướng Dẫn Sử Dụng sau khi thanh toán.',
      testimonial: {
        author: 'Anh Đặng Quốc Việt',
        role: 'CEO Công ty Tư vấn Doanh nghiệp',
        comment: 'Ứng dụng giúp tôi duy trì đăng đều đặn mỗi ngày 3 video chia sẻ kiến thức quản trị cực kỳ chuyên nghiệp mà chỉ mất 10 phút!'
      }
    }
  },

  // 18. APP MẸ CON NHẢY SÀNG GẠO NGÀY TẾT
  {
    id: 'app-con-nhay-me-sang-gao',
    name: 'App Mẹ Con Nhảy Sàng Gạo Ngày Tết AI – Video Giải Trí Bắt Trend 1 Chạm',
    category: 'App Trò Chơi',
    description: 'Tạo video giải trí bắt trend âm nhạc Mẹ Con Nhảy Sàng Gạo Ngày Tết triệu view chỉ với 1 chạm — tạo hàng loạt, đồng nhất nhân vật vui nhộn.',
    longDescription: 'Bắt trọn các trào lưu video giải trí triệu view kết hợp nét văn hóa dân gian và không khí Tết rộn ràng. Chỉ với 1 chạm, ứng dụng tạo ra hàng loạt video nhân vật mẹ con nhảy múa vui nhộn bên mẹt sàng gạo ngày xuân, đồng nhất nhân vật và chuyển động mượt mà.',
    price: 990000,
    originalPrice: 2990000,
    formattedPrice: '990.000đ',
    formattedOriginalPrice: '2.990.000đ',
    discountPercentage: 67,
    rating: 5.0,
    salesCount: 178,
    badge: 'HOT 2026',
    iconType: 'game',
    tags: ['Video Trend 1 Chạm', 'Tạo Hàng Loạt', 'Đồng Nhất Nhân Vật', 'Giải Trí Triệu View'],
    features: [
      '1 Chạm tạo ngay video giải trí vũ đạo vui nhộn bắt trend cực nhanh',
      'Đồng nhất 100% nhân vật mẹ và bé cùng bối cảnh sân quê sống động',
      'Sản xuất hàng loạt video ngắn hút triệu lượt xem và chia sẻ tự nhiên',
      'Tối ưu chuẩn tỷ lệ khung hình dọc cho TikTok, Reels và YouTube Shorts'
    ],
    targetUser: 'Nhà sáng tạo nội dung giải trí, Kênh TikTok/Reels bắt trend, Người xây kênh kéo tương tác nhanh',
    imageUrl: '/images/kho-app/me-con-nhay-san-gao-ngay-tet.png',
    galleryImages: [
      '/images/kho-app/me-con-nhay-san-gao-ngay-tet.png',
      '/images/kho-app/phim-hoat-hinh-chibi-3d.png'
    ],
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    sampleYoutubeUrl: '',
    tutorialYoutubeUrl: 'https://drive.google.com/file/d/1LIe2WHoLB65WArvBKtQP8v2GfkXZKOZa/preview',
    sampleVideos: [],
    videoTitle: 'Video Mẫu: Bắt Trend Triệu View Với App Con Nhảy Mẹ Sàng Gạo AI 1 Chạm',
    videoDuration: '02:15',
    salesArticle: {
      heading: 'KÉO HÀNG TRIỆU LƯỢT XEM TỰ NHIÊN VỚI VIDEO GIẢI TRÍ AI 1 CHẠM',
      painPoint: 'Muốn xây kênh giải trí tăng trưởng người theo dõi thần tốc nhưng chưa biết làm chủ đề gì vừa vui nhộn vừa dễ lên xu hướng?',
      solution: 'App Con Nhảy Mẹ Sàng Gạo AI giúp bạn tạo hàng loạt video vũ đạo dân gian kết hợp hiện đại cực kỳ bắt mắt chỉ với 1 chạm, giữ đồng nhất nhân vật xuyên suốt.',
      keyBenefits: [
        'Tốc độ tạo video nhanh, bắt kịp mọi xu hướng âm nhạc thịnh hành',
        'Hình ảnh ngộ nghĩnh, vui tươi thu hút mọi lứa tuổi người xem',
        'Tăng lượng người theo dõi kênh nhanh chóng để chuyển đổi bán hàng',
        'Thao tác 1 chạm đơn giản cho cả người mới bắt đầu'
      ],
      guarantee: 'Giá ưu đãi chỉ còn 990.000đ (Giá gốc 2.990.000đ), mở khóa ngay Video Hướng Dẫn Sử Dụng sau khi thanh toán.',
      testimonial: {
        author: 'Bạn Nguyễn Tuấn Kiệt',
        role: 'TikToker Giải Trí 300K Follow',
        comment: 'Đăng video nào lên là video đó cắn đề xuất ầm ầm, chỉ 2 tuần kênh mình đã tăng thêm 80.000 người theo dõi!'
      }
    }
  },

  // 21. APP MUKBANG AI & ASMR ẨM THỰC TRIỆU VIEW
  {
    id: 'app-mukbang-ai',
    name: 'App Mukbang AI & ASMR Ẩm Thực – Tạo Kênh Ăn Uống Dễ Dàng 1 Chạm',
    category: 'App Bán Hàng',
    description: 'Tạo chuỗi video Mukbang ăn uống ngon mắt, âm thanh ASMR giòn rụm và review quán ăn triệu view chỉ với 1 chạm — đồng nhất diễn viên ăn uống và món ăn hấp dẫn.',
    longDescription: 'Chủ đề Mukbang và ASMR đồ ăn luôn là "mỏ vàng view" trên TikTok, YouTube và Reels với hàng triệu lượt xem cuồng nhiệt mỗi ngày. Với App Mukbang AI của Thiện Vua App, bạn không cần ăn thật đến no bụng hay tốn tiền mua sơn hào hải vị. Chỉ với 1 chạm, ứng dụng tự động sản xuất video diễn viên AI thưởng thức đồ ăn siêu ngon miệng, biểu cảm chân thực cùng âm thanh nhai giòn rụm kích thích tột độ vị giác người xem.',
    price: 990000,
    originalPrice: 2990000,
    formattedPrice: '990.000đ',
    formattedOriginalPrice: '2.990.000đ',
    discountPercentage: 67,
    rating: 5.0,
    salesCount: 236,
    badge: 'HOT 2026',
    iconType: 'video',
    tags: ['Mukbang AI 1 Chạm', 'ASMR Đồ Ăn Triệu View', 'Đồng Nhất Diễn Viên Ăn', 'Kiếm Tiền Kênh Ẩm Thực'],
    features: [
      '1 Chạm tạo ngay video Mukbang ăn uống cực kỳ ngon mắt, không cần tự quay ăn uống vất vả',
      'Âm thanh nhai nuốt ASMR giòn tan, chuẩn studio kích thích cảm xúc người xem',
      'Đồng nhất 100% gương mặt nhân vật Mukbang qua hàng trăm video dài tập',
      'Lồng ghép các món ăn, đồ ăn vặt, nhà hàng để chốt đơn Affiliate và nhận booking tự động'
    ],
    targetUser: 'Người muốn xây kênh Mukbang/Ẩm thực kiếm tiền Affiliate, Quán ăn, Nhà hàng, Shop đồ ăn vặt',
    imageUrl: '/images/kho-app/app-mukbang-ai.png',
    galleryImages: [
      '/images/kho-app/app-mukbang-ai.png'
    ],
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    sampleYoutubeUrl: '',
    tutorialYoutubeUrl: 'https://drive.google.com/file/d/1PnmziRWMT87s9G7yUeiwwWSmJ8EVX9L-/preview',
    sampleVideos: [],
    videoTitle: 'Video Mẫu: Tạo Kênh Mukbang AI Ăn Uống Hấp Dẫn 1 Chạm Đạt Triệu View',
    videoDuration: '02:40',
    salesArticle: {
      heading: 'XÂY DỰNG ĐẾ CHẾ KÊNH MUKBANG AI & ASMR ẨM THỰC TRIỆU VIEW 1 CHẠM',
      painPoint: 'Bạn mê làm kênh ẩm thực, Mukbang ăn uống triệu view nhưng sợ ăn nhiều tăng cân, không có tiền mua hải sản tôm hùm đắt đỏ để quay mỗi ngày?',
      solution: 'App Mukbang AI giải quyết triệt để! Chỉ cần 1 chạm, nhân vật AI xinh đẹp/duyên dáng sẽ thay bạn thưởng thức mọi món ăn thịnh soạn nhất thế giới với âm thanh ASMR chân thực 100%!',
      keyBenefits: [
        'Không tốn tiền mua đồ ăn, không phải ngồi ăn thật vất vả',
        'Video đạt tỷ lệ giữ chân người xem cực cao nhờ hiệu ứng hình ảnh và âm thanh ASMR',
        'Dễ dàng gắn giỏ hàng TikTok Shop đồ ăn vặt, gia vị, đồ gia dụng chốt đơn mỏi tay',
        'Sở hữu vĩnh viễn, hướng dẫn chi tiết từng bước 1 chạm từ Thiện Vua App'
      ],
      guarantee: 'Giá ưu đãi duy nhất hôm nay chỉ 990.000đ (Giá gốc 2.990.000đ), nhận ngay video hướng dẫn sử dụng và hỗ trợ kích hoạt trực tiếp từ Admin.',
      testimonial: {
        author: 'Bạn Hoàng Thảo Linh',
        role: 'Creator Kênh Ẩm Thực AI (200K Follower)',
        comment: 'Nhờ App Mukbang AI của anh Thiện, kênh mình lên xu hướng liên tục mà không cần nấu nướng hay ăn thật vất vả. Doanh thu Affiliate đồ ăn vặt tháng rồi được hơn 35 triệu!'
      }
    }
  },

// 20. APP TẾT AI & ĐỒ CÔNG NGHỆ
  {
    id: 'app-tet-ai',
    name: 'App Tết 2027 Rực Rỡ & Lễ Hội AI – Tạo Video Xuân & Quà Tết Triệu View 1 Chạm',
    category: 'App Bán Hàng',
    description: 'Tạo chuỗi video Tết đoàn viên, chúc xuân và quảng bá giỏ quà Tết, thiết bị số triệu view chỉ với 1 chạm — tạo hàng loạt, đồng nhất nhân vật gia đình và sản phẩm.',
    longDescription: 'Nắm bắt mùa kinh doanh lớn nhất trong năm với App Tết & Lễ Hội AI. Chỉ với 1 chạm, bạn tạo ra hàng loạt video câu chuyện sum vầy ngày Tết, sắc hoa mai, hoa đào, bánh chưng và lồng ghép đồng nhất 100% các set quà Tết, sản phẩm của bạn vào từng phân cảnh.',
    price: 990000,
    originalPrice: 2990000,
    formattedPrice: '990.000đ',
    formattedOriginalPrice: '2.990.000đ',
    discountPercentage: 67,
    rating: 5.0,
    salesCount: 211,
    badge: 'BEST SELLER',
    iconType: 'cart',
    tags: ['Video Tết 1 Chạm', 'Tạo Hàng Loạt', 'Đồng Nhất Quà Tết & Nhân Vật', 'Chiến Dịch Xuân'],
    features: [
      '1 Chạm tạo video câu chuyện Tết cổ truyền ấm áp và TVC quảng bá quà Tết',
      'Đồng nhất 100% nhân vật gia đình Việt, trang phục áo dài và sản phẩm giỏ quà Tết',
      'Sản xuất hàng loạt video chúc Tết đối tác, khách hàng và bán hàng cao điểm xuân',
      'Tái hiện sống động không khí chợ hoa xuân, mâm cỗ ngày Tết và pháo hoa rực rỡ'
    ],
    targetUser: 'Doanh nghiệp quà Tết, Nhà bán lẻ đặc sản/thực phẩm, Thương hiệu tiêu dùng, Shop kinh doanh dịp lễ Tết',
    imageUrl: '/images/kho-app/ung-dung-tet-2027-ruc-ro.png',
    galleryImages: [
      '/images/kho-app/ung-dung-tet-2027-ruc-ro.png',
      '/images/kho-app/gia-dinh-hanh-phuc.png',
      '/images/kho-app/tang-qua-noel.png'
    ],
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',
    sampleYoutubeUrl: '',
    tutorialYoutubeUrl: 'https://drive.google.com/file/d/1upmRW8eQoByMJvICMtIgAbe350dPEbSp/preview',
    sampleVideos: [],
    videoTitle: 'Video Mẫu: Bứt Phá Doanh Thu Mùa Lễ Tết Với Chuỗi Video AI Đồng Nhất 1 Chạm',
    videoDuration: '02:55',
    salesArticle: {
      heading: 'BÙNG NỔ DOANH SỐ MÙA LỄ TẾT CÙNG CÔNG NGHỆ TẠO VIDEO XUÂN AI 1 CHẠM',
      painPoint: 'Mùa Tết là thời điểm vàng để bán hàng nhưng thuê ekip quay TVC Tết truyền thống tốn hàng chục triệu đồng và mất nhiều tuần chuẩn bị?',
      solution: 'App Tết AI giúp bạn tạo ngay hàng loạt video câu chuyện Tết đoàn viên và quảng bá giỏ quà Tết sang trọng chỉ với 1 chạm — giữ đồng nhất nhân vật và sản phẩm thật 100%!',
      keyBenefits: [
        'Sản xuất hàng chục video bán hàng Tết giàu cảm xúc chỉ trong vài phút',
        'Đồng nhất mẫu mã hộp quà Tết, đặc sản và sản phẩm doanh nghiệp trong video',
        'Chạm đến cảm xúc sum vầy của người Việt, thúc đẩy quyết định đặt mua làm quà biếu',
        'Tiết kiệm tối đa chi phí marketing dịp cao điểm cuối năm'
      ],
      guarantee: 'Giá ưu đãi chỉ còn 990.000đ (Giá gốc 2.990.000đ), mở khóa ngay Video Hướng Dẫn Sử Dụng sau khi thanh toán.',
      testimonial: {
        author: 'Anh Nguyễn Thành Đạt',
        role: 'Giám đốc Công ty Quà Tết Doanh Nghiệp',
        comment: 'Nhờ chuỗi video Tết đầy cảm xúc làm từ app của anh Thiện, công ty mình đã chốt hơn 3.000 phần quà Tết doanh nghiệp chỉ trong 3 tuần!'
      }
    }
  },

  // 13. APP ĐÓN GIÁNG SINH NOEL
  {
    id: 'app-noel-ai',
    name: 'App Siêu Cao Cấp Đón Giáng Sinh Noel – Tặng Quà Tri Ân Cộng Đồng',
    category: 'App Bán Hàng',
    description: 'Đón mùa Noel ấm áp bên gia đình cùng App Siêu Cao Cấp giá trị 2.990.000đ — Quà tặng tri ân anh em cộng đồng Thiện Vua App: Tạo video Giáng Sinh lung linh và chiến dịch bán hàng mùa lễ hội 1 chạm (Chỉ 99K ly cà phê kích hoạt ngay!).',
    longDescription: 'Chương trình tri ân đặc biệt đón Giáng Sinh sớm từ Founder Nguyễn Quốc Thiện! Ứng dụng giúp bạn tạo ra những thước phim Giáng Sinh rực rỡ sắc màu với ông già Noel, tuần lộc, cây thông tuyết trắng, gia đình quây quần ấm áp và lồng ghép sản phẩm kinh doanh mùa lễ hội chỉ với 1 chạm.',
    price: 99000,
    originalPrice: 2990000,
    formattedPrice: '99.000đ',
    formattedOriginalPrice: '2.990.000đ',
    discountPercentage: 97,
    rating: 5.0,
    salesCount: 312,
    badge: 'HOT 2026',
    iconType: 'cart',
    tags: ['App Noel Siêu Cao Cấp', 'Quà Tặng Tri Ân 99K', 'Video Giáng Sinh 1 Chạm', 'Bán Hàng Lễ Hội'],
    features: [
      'Tạo video và hình ảnh Giáng Sinh Noel lung linh, ấm áp bên gia đình chỉ với 1 chạm',
      'Lồng ghép sản phẩm quà tặng, thời trang, ẩm thực vào bối cảnh Noel 3D huyền ảo',
      'Đồng nhất 100% gương mặt thành viên gia đình hoặc người mẫu đại diện thương hiệu',
      'Đặc quyền tri ân cộng đồng: Mời Thiện ly cà phê 99K kích hoạt ngay không cần làm nhiệm vụ!'
    ],
    targetUser: 'Toàn bộ thành viên cộng đồng Thiện Vua App, Chủ shop kinh doanh mùa lễ hội, Người muốn tạo video kỷ niệm Giáng Sinh',
    imageUrl: '/images/kho-app/tang-qua-noel.png',
    galleryImages: [
      '/images/kho-app/tang-qua-noel.png'
    ],
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
    sampleYoutubeUrl: '',
    tutorialYoutubeUrl: 'https://drive.google.com/file/d/1upmRW8eQoByMJvICMtIgAbe350dPEbSp/preview',
    sampleVideos: [],
    videoTitle: 'Video Mẫu: Tạo Video Giáng Sinh Noel Lung Linh Ấm Áp Chỉ Với 1 Chạm',
    videoDuration: '02:25',
    salesArticle: {
      heading: 'TẶNG QUÀ NOEL ĐÓN GIÁNG SINH SỚM – SỞ HỮU APP SIÊU CAO CẤP 2.990.000Đ CHỈ VỚI LY CÀ PHÊ 99K',
      painPoint: 'Bạn muốn tạo những bộ ảnh, thước phim Giáng Sinh lung linh cho gia đình và làm chuỗi video quảng cáo Noel bắt mắt cho cửa hàng nhưng chi phí thuê studio decor Giáng Sinh quá đắt đỏ?',
      solution: 'Nhân dịp Giáng Sinh, Thiện Vua App dành tặng món quà tri ân đặc biệt cho anh em cộng đồng! Chỉ cần mời Thiện 1 ly cà phê 99.000đ (không cần làm nhiệm vụ), bạn sở hữu ngay lập tức App Noel Siêu Cao Cấp trị giá 2.990.000đ để tạo không giới hạn video Giáng Sinh 1 chạm!',
      keyBenefits: [
        'Sở hữu ngay Siêu App trị giá 2.990.000đ chỉ với 99.000đ duy nhất hôm nay',
        'Tạo hàng loạt video Giáng Sinh ấm áp cho gia đình, con cái và thương hiệu cá nhân',
        'Đẩy mạnh doanh số bán hàng mùa lễ hội cuối năm với TVC quảng cáo Noel 3D',
        'Mở khóa ngay lập tức Video Hướng Dẫn Sử Dụng chi tiết sau khi thanh toán 99K'
      ],
      guarantee: 'Kích hoạt tự động 24/7 ngay sau khi quét mã VietQR 99.000đ, sử dụng trọn đời.',
      testimonial: {
        author: 'Chị Hoàng Mai Anh',
        role: 'Thành viên Cộng đồng Thiện Vua App',
        comment: 'Món quà Noel quá hời và ý nghĩa từ anh Thiện! Chỉ 99K ly cà phê mà nhận được chiếc app tạo video Giáng Sinh đẹp lung linh không kém gì phim hoạt hình Disney!'
      }
    }
  }
];

export const TRUYEN_NHAN_DATA = {
  title: 'CHƯƠNG TRÌNH ĐẶC BIỆT: TÌM TRUYỀN NHÂN THIỆN VUA APP',
  subtitle: 'CHÂN TRUYỀN BÍ QUYẾT LÀM CHỦ CÔNG NGHỆ TẠO VIDEO AI 1 CHẠM, LẬP TRÌNH KHÔNG CODE & BỨT PHÁ KINH DOANH SỐ',
  founderLetter: `
    "Gửi người bạn, người anh em có cùng khát khao lớn!
    Trải qua hơn 15 năm kinh doanh thực chiến và hơn 5 năm dấn thân vào làn sóng Trí Tuệ Nhân Tạo (AI), tôi nhận ra rằng công nghệ chỉ thực sự có ý nghĩa khi được nhân bản và lan tỏa cho nhiều người cùng hưởng lợi.
    Tôi mở chương trình TÌM KIẾM TRUYỀN NHÂN dành cho những người thực sự muốn làm chủ bộ công cụ tạo video AI 1 chạm, sản xuất nội dung hàng loạt đồng nhất nhân vật, tự tay tạo App & Web và xây dựng hệ sinh thái kinh doanh số bền vững.
    Tôi cam kết sẽ cầm tay chỉ việc 1:1, chuyển giao toàn bộ bí kíp, hệ thống 20+ Siêu App AI cùng kho mã nguồn VIP để đồng hành cùng bạn đi đến thành công thực tế!"
    — Nguyễn Quốc Thiện (Thiện Vua App)
  `,
  criteria: [
    {
      title: 'Khát vọng & Đam mê lớn',
      desc: 'Có khao khát phát triển sự nghiệp bằng công nghệ AI chân chính, sẵn sàng học hỏi và ứng dụng cái mới.'
    },
    {
      title: 'Đạo đức & Sự chính trực',
      desc: 'Kinh doanh tôn trọng khách hàng, tạo ra sản phẩm và nội dung mang lại giá trị thực cho xã hội.'
    },
    {
      title: 'Kiên trì & Hành động thực tế',
      desc: 'Làm theo đúng lộ trình thực chiến, kiên trì xây dựng kênh và hệ thống sản phẩm số.'
    },
    {
      title: 'Không yêu cầu biết code hay dựng phim',
      desc: 'Dù bạn là người mới hoàn toàn, Thiện Vua App sẽ hướng dẫn bạn làm chủ công nghệ 1 chạm từ con số 0.'
    }
  ],
  privileges: [
    'Kèm cặp 1:1 trực tiếp cùng Founder Nguyễn Quốc Thiện (Online / Offline định kỳ trọn đời)',
    'Chuyển giao trọn bộ 20+ Siêu Ứng Dụng Tạo Video AI 1 Chạm & kho 100+ Source Code trị giá hơn 500 triệu đồng',
    'Làm chủ kỹ thuật tạo video hàng loạt, đồng nhất 100% nhân vật, bối cảnh và sản phẩm cho mọi ngành nghề',
    'Tham gia trực tiếp vào các dự án công nghệ của Thiện Vua App và chia sẻ lợi nhuận cao',
    'Được cố vấn xây dựng thương hiệu cá nhân, phát triển hệ thống kênh triệu view và kinh doanh số toàn diện'
  ],
  roadmap: [
    {
      phase: 'GIAI ĐOẠN 1 (Tuần 1 - 2)',
      name: 'Khai Mở Tư Duy & Làm Chủ Hệ Sinh Thái AI 1 Chạm',
      desc: 'Thành thạo quy trình tạo kịch bản, hình ảnh 3D và sản xuất video ngắn triệu view chỉ với 1 chạm.'
    },
    {
      phase: 'GIAI ĐOẠN 2 (Tuần 3 - 4)',
      name: 'Đồng Nhất Nhân Vật, Sản Phẩm & Tạo Video Hàng Loạt',
      desc: 'Làm chủ kỹ thuật khóa gương mặt nhân vật, đồng bộ sản phẩm thực tế và nhân bản hàng chục video mỗi ngày.'
    },
    {
      phase: 'GIAI ĐOẠN 3 (Tuần 5 - 6)',
      name: 'Xây Dựng Siêu App, Website & Phễu Bán Hàng Tự Động',
      desc: 'Tự tay xuất bản ứng dụng, Website chuẩn UI/UX tích hợp cổng thanh toán VietQR tự động 24/7.'
    },
    {
      phase: 'GIAI ĐOẠN 4 (Trọn Đời)',
      name: 'Bứt Phá Doanh Số & Mở Rộng Dịch Vụ Công Nghệ',
      desc: 'Phát triển đa kênh, cung cấp dịch vụ sản xuất video AI, thiết kế web và đồng hành cùng hệ sinh thái Thiện Vua App.'
    }
  ],
  quotaText: 'CHỈ NHẬN DUY NHẤT 5 TRUYỀN NHÂN MỖI THÁNG (CẦN PHỎNG VẤN TRỰC TIẾP)'
};

export const DEV_SERVICES_DATA = {
  title: 'HIỆN THỰC HÓA MỌI Ý TƯỞNG – CHUYÊN GIA CODE APP THEO YÊU CẦU',
  subtitle: 'ĐỘI NGŨ KỸ SƯ TRỰC TIẾP DẪN DẮT BỞI NGUYỄN QUỐC THIỆN (THIỆN VUA APP) – ZALO 0968.427.025',
  posterUrl: '/images/kho-app/code-app-theo-yeu-cau.png',
  commitments: [
    'Làm Phim AI Tất Cả Các Thể Loại: Xuyên không, gia đình, hoạt hình 3D Chibi, điện ảnh 4K chỉ với 1 chạm',
    'Code App, Phần Mềm Theo Yêu Cầu & Xây Dựng Website Chuyên Nghiệp chuẩn 3D Luxury',
    'App Giáo Viên, Giáo Dục, Học Thi GPLX & App Doanh Nghiệp Quản Lý Kinh Doanh toàn diện',
    'Đào Tạo & Chuyển Giao Nghề Tạo App 1:1 cùng chuyên gia Nguyễn Quốc Thiện, bàn giao 100% Source Code'
  ],
  serviceCategories: [
    {
      id: 'srv-app',
      name: 'Code App AI Theo Yêu Cầu & Làm Phim AI Tất Cả Thể Loại',
      tag: 'CHUYÊN GIA CODE APP',
      priceRange: 'Từ 9.900.000đ - 35.000.000đ',
      duration: '5 - 12 ngày bàn giao',
      desc: 'Nhận thiết kế và lập trình các ứng dụng tạo video/phim AI 1 chạm theo ngành nghề riêng, đồng nhất nhân vật & sản phẩm trên mọi thiết bị.',
      deliverables: [
        'Mã nguồn hoàn chỉnh bàn giao 100%',
        'Tích hợp AI tạo kịch bản, hình ảnh, video đồng nhất nhân vật & sản phẩm',
        'Hỗ trợ triển khai tên miền riêng hoặc đưa lên kho ứng dụng',
        'Tích hợp thanh toán quét mã QR tự động 24/7'
      ]
    },
    {
      id: 'srv-edu',
      name: 'App Giáo Viên, Giáo Dục & Phần Mềm Học Thi GPLX',
      tag: 'GIÁO DỤC & ĐÀO TẠO',
      priceRange: 'Từ 8.900.000đ - 29.000.000đ',
      duration: '5 - 10 ngày bàn giao',
      desc: 'Phát triển ứng dụng chuyển giáo án thành video triệu view, phần mềm thi thử sát hạch GPLX, hệ thống LMS đào tạo trực tuyến hiện đại.',
      deliverables: [
        'Tích hợp công cụ AI tạo bài giảng video và câu hỏi trắc nghiệm 1 chạm',
        'Hệ thống thi thử, chấm điểm tự động và quản lý học viên',
        'Giao diện thân thiện trên cả máy tính, máy chiếu và điện thoại',
        'Bảo hành kỹ thuật và hỗ trợ nâng cấp trọn đời'
      ]
    },
    {
      id: 'srv-software',
      name: 'App Doanh Nghiệp Quản Lý Kinh Doanh & Tự Động Hóa',
      tag: 'DOANH NGHIỆP & CRM',
      priceRange: 'Từ 15.000.000đ - 55.000.000đ',
      duration: '7 - 15 ngày bàn giao',
      desc: 'Xây dựng phần mềm quản lý bán hàng, CRM chăm sóc khách hàng, quản lý đại lý Affiliate và phân quyền nhân sự chặt chẽ.',
      deliverables: [
        'Hệ thống quản trị trực quan đa cấp bậc',
        'Báo cáo doanh thu, lợi nhuận và hoa hồng CTV thời gian thực',
        'Bảo mật dữ liệu đám mây đa tầng',
        'Đào tạo đội ngũ nhân sự sử dụng thành thạo'
      ]
    },
    {
      id: 'srv-web',
      name: 'Xây Dựng Website Chuyên Nghiệp 3D & Đào Tạo Nghề Tạo App',
      tag: 'WEBSITE & CHUYỂN GIAO NGHỀ',
      priceRange: 'Từ 6.900.000đ - 25.000.000đ',
      duration: '3 - 7 ngày bàn giao',
      desc: 'Thiết kế Website bán hàng 3D sang trọng tích hợp cổng thanh toán tự động và đào tạo chuyển giao nghề tạo App AI cho cá nhân/doanh nghiệp.',
      deliverables: [
        'Giao diện 3D Futuristic Luxury chuẩn quốc tế',
        'Tốc độ tải siêu tốc < 1 giây, chuẩn SEO Google',
        'Tích hợp cổng VietQR và hệ thống Affiliate tự động',
        'Chuyển giao toàn bộ quy trình tự tạo App & vận hành kinh doanh số'
      ]
    }
  ],
  packagesComparison: [
    {
      name: 'Gói Khởi Nghiệp AI',
      price: '9.900.000đ',
      badge: 'TIẾT KIỆM',
      features: [
        'Sở hữu 1 App AI Chuyên Biệt HOẶC Website Bán Hàng 3D Cao Cấp',
        'Tích hợp cổng thanh toán VietQR tự động',
        'Bàn giao toàn bộ Source code 100%',
        'Bảo hành kỹ thuật 12 tháng',
        'Video hướng dẫn vận hành chi tiết từ A-Z'
      ]
    },
    {
      name: 'Gói Chuyên Gia Toàn Diện',
      price: '24.900.000đ',
      badge: 'PHỔ BIẾN NHẤT',
      popular: true,
      features: [
        'Bao gồm CẢ App AI 1 Chạm + Website Bán Hàng 3D Cao Cấp',
        'Tích hợp công nghệ tạo video hàng loạt đồng nhất nhân vật & sản phẩm',
        'Tích hợp cổng thanh toán VietQR đa ngân hàng & hệ thống Affiliate',
        'Bàn giao 100% Source code nguyên bản',
        'Kèm 1:1 trực tiếp từ Thiện Vua App trong 30 ngày',
        'Bảo hành kỹ thuật trọn đời'
      ]
    },
    {
      name: 'Gói Doanh Nghiệp & Chuyển Giao Nghề',
      price: '49.900.000đ',
      badge: 'ĐỘC QUYỀN VIP',
      features: [
        'Hệ sinh thái Toàn Năng: Bộ App AI + Web 3D + Quản Trị Doanh Nghiệp + Đào Tạo Nghề',
        'Huấn luyện và tùy biến AI độc quyền theo sản phẩm của doanh nghiệp',
        'Hạ tầng máy chủ hiệu năng cao hoạt động 24/7',
        'Bàn giao 100% Source code độc quyền thương hiệu riêng',
        'Nguyễn Quốc Thiện trực tiếp cố vấn & chuyển giao nghề tạo App 6 tháng'
      ]
    }
  ]
};
