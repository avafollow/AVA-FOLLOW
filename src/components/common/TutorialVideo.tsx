import React, { useState } from 'react';
import { Play, Sparkles, AlertTriangle, ExternalLink, CheckCircle2, ArrowDown, Zap } from 'lucide-react';

interface TutorialVideoProps {
  onScrollToPricing?: () => void;
  onOpenApp?: () => void;
}

export const TutorialVideo: React.FC<TutorialVideoProps> = ({ onScrollToPricing, onOpenApp }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isFrameLoaded, setIsFrameLoaded] = useState(false);
  const [hasAcknowledgedNotice, setHasAcknowledgedNotice] = useState(false);

  const youtubeVideoId = 'svK6jsZXUa4';
  const youtubeEmbedUrl = `https://www.youtube.com/embed/${youtubeVideoId}?autoplay=1&rel=0&modestbranding=1&enablejsapi=1`;
  const youtubeDirectUrl = `https://www.youtube.com/watch?svK6jsZXUa4&v=${youtubeVideoId}`;

  return (
    <section id="tutorial-video-section" className="py-16 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto relative z-20">
      {/* Background Neon Ambient Glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-4xl h-[450px] bg-gradient-to-r from-cyan-500/15 via-fuchsia-500/20 to-amber-500/15 blur-[120px] pointer-events-none rounded-full" />

      <div className="relative z-10 bg-gradient-to-b from-[#110d2b] via-[#0d0921] to-[#0a061e] border-2 border-cyan-400/40 rounded-[2.5rem] p-6 sm:p-10 shadow-[0_0_60px_rgba(34,211,238,0.25)] overflow-hidden">
        
        {/* Top Header & Badges */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center space-x-2 bg-gradient-to-r from-cyan-950 via-fuchsia-950 to-amber-950 border border-cyan-400/50 px-4 py-2 rounded-full text-xs font-black text-cyan-300 shadow-[0_0_20px_rgba(34,211,238,0.3)] mb-4 animate-pulse">
            <Sparkles className="w-4 h-4 text-cyan-400" />
            <span className="tracking-widest uppercase">VIDEO HƯỚNG DẪN SỬ DỤNG A-Z</span>
          </div>

          <h2 className="text-2xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight leading-tight mb-3">
            HƯỚNG DẪN SỬ DỤNG HỆ THỐNG <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 via-amber-300 to-fuchsia-400 drop-shadow-[0_0_25px_rgba(245,158,11,0.4)]">
              THIỆN VUA APP 1 CHẠM
            </span>
          </h2>

          <p className="text-indigo-200/90 text-xs sm:text-sm max-w-2xl mx-auto font-medium">
            Xem video chi tiết để làm chủ quy trình khởi tạo 1000 App & Web AI thần tốc không cần biết lập trình!
          </p>
        </div>

        {/* --- MANDATORY NOTICE / WARNING BANNER --- */}
        <div className="mb-8 max-w-4xl mx-auto">
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-amber-950/90 via-red-950/80 to-amber-950/90 border-2 border-amber-400/70 p-4 sm:p-5 shadow-[0_0_30px_rgba(245,158,11,0.3)] flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-start space-x-3 text-left">
              <div className="p-2.5 bg-amber-500/20 rounded-xl border border-amber-400/50 shrink-0 mt-0.5 animate-bounce">
                <AlertTriangle className="w-6 h-6 text-amber-300" />
              </div>
              <div>
                <h4 className="text-amber-300 font-black text-sm sm:text-base uppercase tracking-wider flex items-center gap-2">
                  <span>LƯU Ý BẮT BUỘC TRƯỚC KHI SỬ DỤNG:</span>
                </h4>
                <p className="text-amber-100/90 text-xs sm:text-sm mt-1 leading-relaxed font-semibold">
                  Quý khách <strong className="text-amber-300 underline underline-offset-2">VUI LÒNG XEM HẾT VIDEO HƯỚNG DẪN DƯỚI ĐÂY</strong> trước khi bắt đầu trải nghiệm tính năng và đăng ký gói dịch vụ để thực hiện đúng quy trình 100%!
                </p>
              </div>
            </div>

            <button
              onClick={() => setHasAcknowledgedNotice(true)}
              className={`shrink-0 px-4 py-2.5 rounded-xl font-black text-xs transition-all flex items-center space-x-2 shadow-lg ${
                hasAcknowledgedNotice
                  ? 'bg-emerald-500 text-slate-950 border border-emerald-300'
                  : 'bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 border border-amber-300 animate-pulse'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{hasAcknowledgedNotice ? 'Đã hiểu yêu cầu' : 'Tôi đã đọc & sẽ xem hết'}</span>
            </button>
          </div>
        </div>

        {/* --- HIGH-END VIDEO PLAYER FRAME --- */}
        <div className="relative max-w-4xl mx-auto group">
          {/* Animated Neon Outline */}
          <div className="absolute -inset-1.5 bg-gradient-to-r from-cyan-400 via-fuchsia-500 to-amber-400 rounded-[2.2rem] blur-md opacity-85 group-hover:opacity-100 transition duration-500 animate-pulse"></div>

          {/* Player Shell */}
          <div className="relative rounded-[2rem] overflow-hidden border-2 border-cyan-400/60 shadow-[0_0_50px_rgba(34,211,238,0.4)] bg-[#070B18] aspect-video flex items-center justify-center">
            {/* Video Thumbnail Background (Luôn hiển thị 0ms - Zero Black Screen) */}
            <img 
              src={`https://img.youtube.com/vi/${youtubeVideoId}/maxresdefault.jpg`} 
              alt=""
              className="absolute inset-0 w-full h-full object-cover blur-xl opacity-50 scale-110 pointer-events-none"
            />
            <img 
              src={`https://img.youtube.com/vi/${youtubeVideoId}/maxresdefault.jpg`} 
              alt="Tutorial Video Thumbnail"
              className="w-full h-full object-contain relative z-0 opacity-95"
              onError={(e) => {
                e.currentTarget.src = `https://img.youtube.com/vi/${youtubeVideoId}/hqdefault.jpg`;
              }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-black/50 pointer-events-none"></div>

            {/* Iframe Video: Chỉ hiển thị khi onLoad xong */}
            {isPlaying && (
              <iframe
                src={youtubeEmbedUrl}
                title="Video Hướng Dẫn Sử Dụng Thiện Vua App"
                className={`absolute inset-0 w-full h-full border-0 rounded-[2rem] transition-opacity duration-300 ${
                  isFrameLoaded ? 'opacity-100 z-20' : 'opacity-0 z-0 pointer-events-none'
                }`}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
                onLoad={() => setIsFrameLoaded(true)}
              />
            )}

            {/* Center Play Button & Loading Overlay */}
            {(!isPlaying || !isFrameLoaded) && (
              <div 
                onClick={() => {
                  setIsPlaying(true);
                  setIsFrameLoaded(false);
                }}
                className="relative z-10 flex flex-col items-center cursor-pointer group/overlay p-4"
              >
                <div className="w-20 h-20 sm:w-24 sm:h-24 bg-gradient-to-br from-amber-400 via-amber-500 to-amber-600 rounded-full flex items-center justify-center shadow-[0_0_50px_rgba(245,158,11,0.8)] border-2 border-amber-200 group-hover/overlay:scale-110 transition-all duration-300">
                  {isPlaying && !isFrameLoaded ? (
                    <div className="w-10 h-10 rounded-full border-3 border-slate-950 border-t-transparent animate-spin" />
                  ) : (
                    <Play className="w-10 h-10 sm:w-12 sm:h-12 text-slate-950 translate-x-1 fill-slate-950" />
                  )}
                </div>
                <span className="mt-4 px-5 py-2 rounded-full bg-black/80 border border-amber-400/50 text-amber-300 font-black text-xs sm:text-sm tracking-wider uppercase backdrop-blur-md shadow-xl text-center">
                  {isPlaying && !isFrameLoaded ? '⚡ ĐANG MỞ VIDEO HƯỚNG DẪN...' : '▶ BẤM VÀO ĐỂ XEM VIDEO HƯỚNG DẪN'}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* --- ACTION CONTROLS / LINKS --- */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-4 max-w-3xl mx-auto">
          <a
            href={youtubeDirectUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="px-5 py-3 rounded-xl bg-red-600/90 hover:bg-red-500 text-white font-bold text-xs sm:text-sm transition-all flex items-center space-x-2 shadow-lg shadow-red-950/50 border border-red-400/40"
          >
            <ExternalLink className="w-4 h-4" />
            <span>Mở Xem Trên YouTube</span>
          </a>

          {onOpenApp && (
            <button
              onClick={onOpenApp}
              className="px-6 py-3 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:from-amber-300 hover:to-amber-500 text-slate-950 font-black text-xs sm:text-sm transition-all flex items-center space-x-2 shadow-lg shadow-amber-950/50 border border-amber-200"
            >
              <Zap className="w-4 h-4 fill-slate-950" />
              <span>Trải Nghiệm Tạo App Ngay</span>
            </button>
          )}

          {onScrollToPricing && (
            <button
              onClick={onScrollToPricing}
              className="px-5 py-3 rounded-xl bg-indigo-950/90 hover:bg-indigo-900 text-amber-300 font-bold text-xs sm:text-sm transition-all flex items-center space-x-2 border border-indigo-700/60 shadow-lg"
            >
              <ArrowDown className="w-4 h-4 text-amber-400" />
              <span>Xem Bảng Giá Thanh Toán</span>
            </button>
          )}
        </div>

      </div>
    </section>
  );
};
