import React from 'react';
import { AlertTriangle, Facebook, Youtube, Zap, ShieldAlert, ArrowRight } from 'lucide-react';

interface PlatformConnectGuardBannerProps {
  platform: 'tiktok' | 'facebook' | 'youtube';
  onConnect: (platform: 'tiktok' | 'facebook' | 'youtube') => void;
  variant?: 'overlay' | 'inline';
  otherConnectedLabels?: string[];
}

export const PlatformConnectGuardBanner: React.FC<PlatformConnectGuardBannerProps> = ({
  platform,
  onConnect,
  variant = 'overlay',
  otherConnectedLabels = []
}) => {
  const meta =
    platform === 'facebook'
      ? {
          name: 'Facebook',
          badgeBg: 'bg-[#1877F2]',
          border: 'border-blue-400/70',
          glow: 'from-blue-950/95 via-[#0B1228]/95 to-slate-950/95',
          btn: 'from-[#1877F2] to-indigo-600 shadow-blue-500/40',
          icon: <Facebook className="w-7 h-7 text-white fill-white" />
        }
      : platform === 'youtube'
        ? {
            name: 'YouTube',
            badgeBg: 'bg-[#FF0000]',
            border: 'border-red-400/70',
            glow: 'from-red-950/95 via-[#1C0B10]/95 to-slate-950/95',
            btn: 'from-red-600 to-rose-600 shadow-red-500/40',
            icon: <Youtube className="w-7 h-7 text-white" />
          }
        : {
            name: 'TikTok',
            badgeBg: 'bg-black border border-rose-400/60',
            border: 'border-rose-400/70',
            glow: 'from-rose-950/95 via-[#180A1C]/95 to-slate-950/95',
            btn: 'from-[#FF0050] via-pink-600 to-[#00F2FE] shadow-rose-500/40',
            icon: (
              <svg className="w-7 h-7 fill-white" viewBox="0 0 24 24">
                <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64c.298-.002.595.042.88.13V9.4a6.33 6.33 0 0 0-1-.08A6.34 6.34 0 0 0 3 15.66a6.34 6.34 0 0 0 10.82 4.49 6.3 6.3 0 0 0 1.93-4.57V8.69a8.18 8.18 0 0 0 4.78 1.52V6.76c-.31-.02-.62-.05-.94-.07z" />
              </svg>
            )
          };

  if (variant === 'inline') {
    return (
      <div
        className={`p-4 sm:p-5 rounded-3xl bg-gradient-to-r ${meta.glow} border-2 ${meta.border} shadow-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-in fade-in`}
      >
        <div className="flex items-start sm:items-center gap-3.5 min-w-0">
          <div className={`w-12 h-12 rounded-2xl ${meta.badgeBg} flex items-center justify-center shrink-0 shadow-lg`}>
            {meta.icon}
          </div>
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/50 text-amber-300 text-[10px] font-mono font-black uppercase animate-pulse">
                <AlertTriangle className="w-3 h-3" />
                <span>Cảnh báo bắt buộc</span>
              </span>
              <h4 className="text-sm sm:text-base font-black text-white uppercase font-display">
                Chưa Kết Nối Tài Khoản {meta.name}!
              </h4>
            </div>
            <p className="text-xs text-slate-200 leading-relaxed">
              {otherConnectedLabels.length > 0
                ? `Bạn hiện mới kết nối ${otherConnectedLabels.join(', ')}. `
                : ''}
              Để làm nhiệm vụ trên <strong className="text-white">{meta.name}</strong> và được cộng Xu vào Ví Tạm Hôm Nay, bạn{' '}
              <strong className="text-amber-300">bắt buộc phải đăng nhập &amp; kết nối tài khoản {meta.name}</strong>.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onConnect(platform);
          }}
          className={`px-5 py-3 rounded-2xl bg-gradient-to-r ${meta.btn} text-white font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-xl hover:brightness-110 active:scale-95 transition-all cursor-pointer shrink-0`}
        >
          <Zap className="w-4 h-4 text-amber-200" />
          <span>Kết Nối {meta.name} Ngay</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    );
  }

  // Prominent overlay card inside Video / Feed / Live modals
  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className="absolute inset-x-3 top-24 z-40 pointer-events-auto animate-in zoom-in-95 duration-200"
    >
      <div
        className={`p-4 sm:p-5 rounded-3xl bg-gradient-to-b ${meta.glow} border-2 ${meta.border} shadow-[0_20px_60px_rgba(0,0,0,0.9)] backdrop-blur-xl space-y-3.5 text-center`}
      >
        <div className="flex items-center justify-center gap-2">
          <div className={`w-12 h-12 rounded-2xl ${meta.badgeBg} flex items-center justify-center shadow-xl`}>
            {meta.icon}
          </div>
        </div>

        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/50 text-amber-300 text-[10px] font-mono font-black uppercase animate-pulse">
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>YÊU CẦU ĐĂNG NHẬP {meta.name.toUpperCase()}</span>
          </div>
          <h4 className="text-sm sm:text-base font-black text-white leading-snug">
            Bạn Chưa Kết Nối Tài Khoản {meta.name}!
          </h4>
          <p className="text-[11px] sm:text-xs text-slate-200 leading-relaxed">
            {otherConnectedLabels.length > 0
              ? `Bạn mới kết nối ${otherConnectedLabels.join(', ')}. `
              : ''}
            Nhiệm vụ này thuộc nền tảng <strong className="text-white">{meta.name}</strong> — bạn cần đăng nhập tài khoản {meta.name} chính chủ thì mới làm được nhiệm vụ và nhận Xu!
          </p>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onConnect(platform);
          }}
          className={`w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r ${meta.btn} text-white font-black text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-2 shadow-xl hover:brightness-110 active:scale-95 transition-all cursor-pointer`}
        >
          <Zap className="w-4 h-4 text-amber-200" />
          <span>Đăng Nhập &amp; Kết Nối {meta.name} Ngay</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
