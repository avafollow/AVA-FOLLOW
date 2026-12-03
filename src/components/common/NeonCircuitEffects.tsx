import React, { useEffect, useState } from 'react';
import { Volume2, VolumeX, Sparkles } from 'lucide-react';

/**
 * Web Audio API 3D Sci-Fi & Apple VisionOS Spatial Sound Synthesizer
 */
class Cyber3DSoundEngine {
  private ctx: AudioContext | null = null;
  public enabled: boolean = true;

  constructor() {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('thienvua_3d_sound');
      this.enabled = saved !== 'off';
    }
  }

  private getContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public playClick3D(xRatio: number = 0.5) {
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();

      let destinationNode: AudioNode = ctx.destination;
      if (ctx.createStereoPanner) {
        const panner = ctx.createStereoPanner();
        panner.pan.setValueAtTime(Math.max(-0.85, Math.min(0.85, (xRatio - 0.5) * 1.7)), now);
        panner.connect(ctx.destination);
        destinationNode = panner;
      }

      osc1.type = 'sine';
      osc2.type = 'triangle';

      osc1.frequency.setValueAtTime(640, now);
      osc1.frequency.exponentialRampToValueAtTime(1520, now + 0.085);

      osc2.frequency.setValueAtTime(960, now);
      osc2.frequency.exponentialRampToValueAtTime(2160, now + 0.11);

      gain.gain.setValueAtTime(0.055, now);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.14);

      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(destinationNode);

      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + 0.14);
      osc2.stop(now + 0.14);
    } catch {
      // Ignore audio errors
    }
  }

  public playHover3D() {
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(360, now);
      osc.frequency.exponentialRampToValueAtTime(540, now + 0.045);

      gain.gain.setValueAtTime(0.015, now);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.055);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.055);
    } catch {
      // Ignore
    }
  }
}

export const sound3DEngine = new Cyber3DSoundEngine();

/**
 * Apple VisionOS & Flagship 3D Spatial Animation Engine:
 * - Multiple Horizontal 3D Kinetic Card Flows (Marquee Left, Marquee Right, Horizontal 3D Sine Wave, Horizontal Pendulum Drift)
 * - Live High-Voltage Electric Circuit Tracks connecting cards horizontally
 */
export const Futuristic3DStyles: React.FC = () => {
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => sound3DEngine.enabled);

  const toggleSound = () => {
    const next = !soundEnabled;
    sound3DEngine.enabled = next;
    setSoundEnabled(next);
    try {
      localStorage.setItem('thienvua_3d_sound', next ? 'on' : 'off');
    } catch {}
    if (next) {
      sound3DEngine.playClick3D(0.2);
    }
  };

  useEffect(() => {
    let lastHoverCard: HTMLElement | null = null;

    const handlePointerDown = (e: PointerEvent) => {
      const xRatio = window.innerWidth > 0 ? e.clientX / window.innerWidth : 0.5;
      sound3DEngine.playClick3D(xRatio);

      const container = document.createElement('div');
      container.className = 'game-3d-click-burst';
      container.style.left = `${e.clientX}px`;
      container.style.top = `${e.clientY}px`;

      const ring1 = document.createElement('div');
      ring1.className = 'game-3d-ring-primary';
      container.appendChild(ring1);

      const ring2 = document.createElement('div');
      ring2.className = 'game-3d-ring-secondary';
      container.appendChild(ring2);

      const colors = ['#00C8FF', '#8B5CFF', '#EF4444', '#38BDF8', '#A855F7', '#F43F5E', '#FFFFFF', '#00C8FF'];
      for (let i = 0; i < 8; i++) {
        const spark = document.createElement('span');
        spark.className = 'game-3d-spark';
        const angle = (i * 45 * Math.PI) / 180;
        const dist = 46 + Math.random() * 26;
        spark.style.setProperty('--tx', `${Math.cos(angle) * dist}px`);
        spark.style.setProperty('--ty', `${Math.sin(angle) * dist}px`);
        spark.style.background = colors[i];
        spark.style.boxShadow = `0 0 12px ${colors[i]}`;
        container.appendChild(spark);
      }

      document.body.appendChild(container);
      setTimeout(() => {
        container.remove();
      }, 720);
    };

    const handlePointerMove = (e: PointerEvent) => {
      // ĐÃ TẮT TOÀN BỘ TILT 3D: Giữ tất cả thẻ, pop-up, modal và video cố định 100%, không bị nghiêng lắc khi rê chuột
      return;
    };

    const handlePointerLeave = (e: MouseEvent) => {
      const target = (e.target as HTMLElement)?.closest?.('.oppo-card-3d') as HTMLElement | null;
      if (!target) return;
      target.style.setProperty('--rx', '0deg');
      target.style.setProperty('--ry', '0deg');
    };

    let observer: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('apple-3d-revealed');
            }
          });
        },
        { threshold: 0.06, rootMargin: '0px 0px -20px 0px' }
      );

      const elements = document.querySelectorAll('section, .oppo-card-3d');
      elements.forEach((el) => {
        el.classList.add('apple-3d-reveal-item');
        observer?.observe(el);
      });
    }

    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('mouseout', handlePointerLeave, { passive: true });

    return () => {
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('mouseout', handlePointerLeave);
      observer?.disconnect();
    };
  }, []);

  return (
    <>
      <style>{`
        :root {
          --apple-bg-deep: #070B18;
          --apple-bg-surface: #0D1528;
          --apple-bg-glass: rgba(16, 26, 53, 0.86);
          --apple-cyan: #00C8FF;
          --apple-gold: #FFC857;
          --apple-indigo: #8B5CFF;
        }

        @keyframes applePage3DEnter {
          0% {
            opacity: 0;
            transform: perspective(1400px) translateY(22px) scale(0.985) rotateX(2.5deg);
            filter: blur(6px);
          }
          100% {
            opacity: 1;
            transform: perspective(1400px) translateY(0px) scale(1) rotateX(0deg);
            filter: blur(0px);
          }
        }

        .apple-page-3d-transition {
          animation: applePage3DEnter 0.65s cubic-bezier(0.16, 1, 0.3, 1) forwards;
          will-change: transform, opacity;
        }

        .apple-3d-reveal-item {
          opacity: 0;
          transform: perspective(1200px) translateY(20px) rotateX(2.5deg) scale(0.988);
          transition:
            opacity 0.65s cubic-bezier(0.16, 1, 0.3, 1),
            transform 0.65s cubic-bezier(0.16, 1, 0.3, 1),
            box-shadow 0.4s ease,
            border-color 0.35s ease;
        }
        .apple-3d-reveal-item.apple-3d-revealed {
          opacity: 1;
          transform: perspective(1200px) translateY(0px) rotateX(0deg) scale(1);
        }

        /* =============================================================== */
        /* 4 KIỂU CHUYỂN ĐỘNG NGANG 3D KINETIC CHO TỪNG CHỦ ĐỀ CHỨC NĂNG   */
        /* =============================================================== */

        /* Kiểu 1: Dòng chảy băng chuyền 3D chạy ngang sang Trái */
        @keyframes marqueeHorizontalLeft3D {
          0% { transform: translate3d(0, 0, 0); }
          100% { transform: translate3d(-50%, 0, 0); }
        }
        /* Kiểu 2: Dòng chảy băng chuyền 3D chạy ngang sang Phải */
        @keyframes marqueeHorizontalRight3D {
          0% { transform: translate3d(-50%, 0, 0); }
          100% { transform: translate3d(0, 0, 0); }
        }
        .animate-marquee-left-3d {
          display: flex;
          width: max-content;
          animation: marqueeHorizontalLeft3D 38s linear infinite;
        }
        .animate-marquee-right-3d {
          display: flex;
          width: max-content;
          animation: marqueeHorizontalRight3D 42s linear infinite;
        }
        .animate-marquee-left-3d:hover,
        .animate-marquee-right-3d:hover {
          animation-play-state: paused;
        }

        /* Kiểu 3: Chuyển động lướt sóng ngang 3D (Horizontal Sine Wave 3D) */
        @keyframes horizontalWave3D {
          0%, 100% {
            transform: perspective(1200px) translate3d(-8px, 0px, 0px) rotateY(2.5deg) rotateX(1deg);
          }
          50% {
            transform: perspective(1200px) translate3d(8px, -7px, 12px) rotateY(-2.5deg) rotateX(-1deg);
          }
        }
        .animate-wave-horizontal-3d {
          animation: none !important;
          transform: none !important;
        }

        .animate-pendulum-3d {
          animation: none !important;
          transform: none !important;
        }

        /* =============================================================== */
        /* KIỂU 5: CUỘN XÉO 3D NHƯ PHIM ĐIỆN ẢNH + CHUYỂN ĐỔI MÀU SẮC NEON */
        /* =============================================================== */
        @keyframes colorSpectrumShift3D {
          0% {
            border-color: rgba(0, 200, 255, 0.8);
            box-shadow: 0 18px 45px rgba(0, 0, 0, 0.85), 0 0 28px rgba(0, 200, 255, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.3);
          }
          33% {
            border-color: rgba(139, 92, 255, 0.85);
            box-shadow: 0 18px 45px rgba(0, 0, 0, 0.85), 0 0 28px rgba(139, 92, 255, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.3);
          }
          66% {
            border-color: rgba(239, 68, 68, 0.85);
            box-shadow: 0 18px 45px rgba(0, 0, 0, 0.85), 0 0 28px rgba(239, 68, 68, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.3);
          }
          100% {
            border-color: rgba(0, 200, 255, 0.8);
            box-shadow: 0 18px 45px rgba(0, 0, 0, 0.85), 0 0 28px rgba(0, 200, 255, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.3);
          }
        }

        @keyframes diagonalCinemaRollLeft {
          0% {
            transform: translate3d(0%, 0px, 0px);
          }
          100% {
            transform: translate3d(-50%, 0px, 0px);
          }
        }

        @keyframes diagonalCinemaRollRight {
          0% {
            transform: translate3d(-50%, 0px, 0px);
          }
          100% {
            transform: translate3d(0%, 0px, 0px);
          }
        }

        .cinema-diagonal-viewport-3d {
          perspective: 1300px;
          overflow: hidden;
          padding: 2.5rem 0;
        }

        .cinema-diagonal-stage-3d {
          transform: rotateX(14deg) rotateZ(-5.5deg) rotateY(-6deg) scale(1.03);
          transform-style: preserve-3d;
          transition: transform 0.6s cubic-bezier(0.16, 1, 0.3, 1);
        }

        .cinema-diagonal-stage-3d:hover {
          transform: rotateX(6deg) rotateZ(-2deg) rotateY(-2deg) scale(1.01);
        }

        .animate-cinema-diagonal-left {
          display: flex;
          width: max-content;
          animation: diagonalCinemaRollLeft 32s linear infinite;
        }

        .animate-cinema-diagonal-right {
          display: flex;
          width: max-content;
          animation: diagonalCinemaRollRight 35s linear infinite;
        }

        .animate-cinema-diagonal-left:hover,
        .animate-cinema-diagonal-right:hover {
          animation-play-state: paused;
        }

        .animate-neon-color-card {
          animation: colorSpectrumShift3D 5s linear infinite;
        }

        .cinema-film-sprocket-bar {
          background-image: repeating-linear-gradient(
            90deg,
            rgba(0, 200, 255, 0.55) 0px,
            rgba(0, 200, 255, 0.55) 18px,
            transparent 18px,
            transparent 36px
          );
          height: 6px;
          width: 100%;
          opacity: 0.7;
          filter: drop-shadow(0 0 6px #00C8FF);
        }

        /* Tia xung điện chạy dọc theo dây dẫn ngang */
        @keyframes electricPulseHorizontal {
          0% { left: -12%; opacity: 0; }
          15% { opacity: 1; }
          85% { opacity: 1; }
          100% { left: 102%; opacity: 0; }
        }
        @keyframes electricPulseHorizontalReverse {
          0% { left: 102%; opacity: 0; }
          15% { opacity: 1; }
          85% { opacity: 1; }
          100% { left: -12%; opacity: 0; }
        }
        .electric-spark-runner {
          animation: electricPulseHorizontal 3.4s cubic-bezier(0.4, 0, 0.2, 1) infinite;
        }
        .electric-spark-runner-reverse {
          animation: electricPulseHorizontalReverse 3.8s cubic-bezier(0.4, 0, 0.2, 1) infinite;
        }

        @keyframes electricFlow {
          0% { stroke-dashoffset: 400; opacity: 0.45; }
          50% { opacity: 1; }
          100% { stroke-dashoffset: 0; opacity: 0.45; }
        }
        @keyframes electricFlowReverse {
          0% { stroke-dashoffset: 0; opacity: 0.45; }
          50% { opacity: 1; }
          100% { stroke-dashoffset: 400; opacity: 0.45; }
        }
        @keyframes float3D {
          0%, 100% { transform: perspective(1000px) translateY(0px) rotateX(0deg) rotateY(0deg); }
          50% { transform: perspective(1000px) translateY(-8px) rotateX(5deg) rotateY(-5deg); }
        }
        @keyframes gyroSpin3D {
          0% { transform: perspective(900px) rotateX(62deg) rotateY(15deg) rotateZ(0deg); }
          50% { transform: perspective(900px) rotateX(48deg) rotateY(-15deg) rotateZ(180deg); }
          100% { transform: perspective(900px) rotateX(62deg) rotateY(15deg) rotateZ(360deg); }
        }
        @keyframes beamSweep {
          0% { transform: translateX(-120%) skewX(-25deg); }
          100% { transform: translateX(220%) skewX(-25deg); }
        }
        @keyframes gridMove3D {
          0% { background-position: 0 0; }
          100% { background-position: 0 60px; }
        }
        @keyframes shockwaveExpand3D {
          0% {
            transform: translate(-50%, -50%) perspective(400px) rotateX(45deg) scale(0.15);
            opacity: 1;
          }
          100% {
            transform: translate(-50%, -50%) perspective(400px) rotateX(45deg) scale(2.4);
            opacity: 0;
          }
        }
        @keyframes sparkBurst3D {
          0% {
            transform: translate(-50%, -50%) scale(1.3);
            opacity: 1;
          }
          100% {
            transform: translate(calc(-50% + var(--tx)), calc(-50% + var(--ty))) scale(0);
            opacity: 0;
          }
        }
        @keyframes portalPulse3D {
          0%, 100% { transform: perspective(900px) rotateX(68deg) scale(0.96); opacity: 0.65; }
          50% { transform: perspective(900px) rotateX(68deg) scale(1.08); opacity: 1; }
        }

        .electric-line {
          stroke-dasharray: 60 140;
          animation: electricFlow 3.2s linear infinite;
        }
        .electric-line-fast {
          stroke-dasharray: 45 115;
          animation: electricFlow 1.8s linear infinite;
        }
        .electric-line-reverse {
          stroke-dasharray: 50 130;
          animation: electricFlowReverse 2.4s linear infinite;
        }
        .animate-float-3d {
          animation: none !important;
          transform: none !important;
        }
        .animate-gyro-3d {
          animation: none !important;
          transform: none !important;
        }

        /* Apple VisionOS Card - Cố định tuyệt đối, không nhúc nhích, không nghiêng ngả */
        .oppo-card-3d {
          --rx: 0deg;
          --ry: 0deg;
          --gx: 50%;
          --gy: 50%;
          transform: none !important;
          transform-style: flat !important;
          box-shadow:
            0 20px 50px -12px rgba(0, 0, 0, 0.78),
            inset 0 1px 0 0 rgba(255, 255, 255, 0.22);
          transition: border-color 0.2s ease, box-shadow 0.2s ease !important;
          position: relative;
        }
        .oppo-card-3d:hover {
          transform: none !important;
          box-shadow:
            0 25px 60px -10px rgba(0, 0, 0, 0.9),
            0 0 35px rgba(0, 200, 255, 0.25),
            inset 0 1px 0 0 rgba(255, 255, 255, 0.35);
          z-index: 10;
        }
        .oppo-card-3d:active {
          transform: none !important;
        }
        .oppo-card-3d::before {
          display: none !important;
        }

        .oppo-beam-overlay::after {
          display: none !important;
        }

        .cyber-grid-3d {
          background-image:
            linear-gradient(to right, rgba(0, 200, 255, 0.15) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(139, 92, 255, 0.15) 1px, transparent 1px);
          background-size: 60px 60px;
          transform: perspective(650px) rotateX(65deg);
          transform-origin: center top;
          animation: gridMove3D 3.8s linear infinite;
        }

        .game-3d-click-burst {
          position: fixed;
          width: 0;
          height: 0;
          pointer-events: none;
          z-index: 9999;
        }
        .game-3d-ring-primary {
          position: absolute;
          width: 72px;
          height: 72px;
          border-radius: 9999px;
          border: 2px solid #00C8FF;
          box-shadow: 0 0 25px #00C8FF, inset 0 0 14px #8B5CFF;
          animation: shockwaveExpand3D 0.65s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        .game-3d-ring-secondary {
          position: absolute;
          width: 46px;
          height: 46px;
          border-radius: 9999px;
          border: 1.5px solid #EF4444;
          box-shadow: 0 0 18px #EF4444;
          animation: shockwaveExpand3D 0.5s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        .game-3d-spark {
          position: absolute;
          width: 5px;
          height: 5px;
          border-radius: 9999px;
          animation: sparkBurst3D 0.58s ease-out forwards;
        }
      `}</style>
    </>
  );
};

/**
 * Đường Dây Điện Năng Lượng Cao Cấp Chạy Ngang Kết Nối Giữa Các Thẻ 3D (Horizontal High-Voltage Circuit Rail)
 */
export const HorizontalElectricCircuitRail: React.FC<{
  color?: 'cyan' | 'gold' | 'purple' | 'red';
  reverse?: boolean;
}> = ({ color = 'cyan', reverse = false }) => {
  const strokeColor = color === 'red' ? '#EF4444' : color === 'gold' ? '#FFC857' : color === 'purple' ? '#8B5CFF' : '#00C8FF';
  const secondaryColor = color === 'red' ? '#8B5CFF' : color === 'gold' ? '#00C8FF' : color === 'purple' ? '#EF4444' : '#8B5CFF';

  return (
    <div className="relative w-full h-8 flex items-center justify-center pointer-events-none select-none overflow-hidden my-1">
      {/* Base glowing wire */}
      <div
        className="w-full h-[2px] opacity-35"
        style={{
          background: `linear-gradient(90deg, transparent, ${strokeColor}, ${secondaryColor}, ${strokeColor}, transparent)`
        }}
      />
      {/* SVG circuit pattern */}
      <svg viewBox="0 0 1200 32" fill="none" className="absolute inset-0 w-full h-full">
        <path
          d="M 0 16 L 220 16 L 240 6 L 380 6 L 400 16 L 800 16 L 820 26 L 960 26 L 980 16 L 1200 16"
          stroke={strokeColor}
          strokeWidth="2.2"
          strokeLinecap="round"
          className={reverse ? 'electric-line-reverse' : 'electric-line-fast'}
          style={{ filter: `drop-shadow(0 0 8px ${strokeColor})` }}
        />
        <circle cx="200" cy="16" r="4" fill={strokeColor} style={{ filter: `drop-shadow(0 0 8px ${strokeColor})` }} />
        <circle cx="600" cy="16" r="5" fill={secondaryColor} style={{ filter: `drop-shadow(0 0 10px ${secondaryColor})` }} />
        <circle cx="1000" cy="16" r="4" fill={strokeColor} style={{ filter: `drop-shadow(0 0 8px ${strokeColor})` }} />
      </svg>
      {/* Traveling high-voltage plasma spark */}
      <div
        className={`absolute top-1/2 -translate-y-1/2 w-24 h-1.5 rounded-full ${
          reverse ? 'electric-spark-runner-reverse' : 'electric-spark-runner'
        }`}
        style={{
          background: `linear-gradient(90deg, transparent, ${strokeColor}, #FFFFFF, ${secondaryColor}, transparent)`,
          boxShadow: `0 0 18px ${strokeColor}`
        }}
      />
    </div>
  );
};

/**
 * 3D Scene Transition Portal between Sections
 */
export const NeonCircuitConnector: React.FC<{
  variant?: 'cyan-purple' | 'gold-cyan' | 'purple-gold';
  label?: string;
}> = ({ variant = 'cyan-purple', label }) => {
  const color1 = variant === 'gold-cyan' ? '#FFC857' : variant === 'purple-gold' ? '#8B5CFF' : '#00C8FF';
  const color2 = variant === 'gold-cyan' ? '#00C8FF' : variant === 'purple-gold' ? '#FFC857' : '#8B5CFF';

  return (
    <div className="w-full max-w-5xl mx-auto py-3 relative z-20 pointer-events-none select-none overflow-hidden">
      <div
        className="w-64 sm:w-80 h-16 mx-auto -mb-12 rounded-full border-2"
        style={{
          borderColor: color1,
          boxShadow: `0 0 35px ${color1}, inset 0 0 25px ${color2}`,
          animation: 'portalPulse3D 3.5s ease-in-out infinite'
        }}
      />
      <svg viewBox="0 0 1000 90" fill="none" className="w-full h-16 sm:h-20 relative z-10">
        <path
          d="M 60 45 L 360 45 L 410 15 L 590 15 L 640 45 L 940 45"
          stroke="rgba(255,255,255,0.09)"
          strokeWidth="1.5"
        />
        <path
          d="M 160 45 L 360 45 L 410 75 L 590 75 L 640 45 L 840 45"
          stroke="rgba(255,255,255,0.09)"
          strokeWidth="1.5"
        />
        <line x1="500" y1="0" x2="500" y2="90" stroke="rgba(255,255,255,0.12)" strokeWidth="2" />

        <path
          d="M 60 45 L 360 45 L 410 15 L 590 15 L 640 45 L 940 45"
          stroke={color1}
          strokeWidth="3"
          strokeLinecap="round"
          className="electric-line"
          style={{ filter: `drop-shadow(0 0 10px ${color1})` }}
        />

        <path
          d="M 160 45 L 360 45 L 410 75 L 590 75 L 640 45 L 840 45"
          stroke={color2}
          strokeWidth="3"
          strokeLinecap="round"
          className="electric-line-reverse"
          style={{ filter: `drop-shadow(0 0 10px ${color2})` }}
        />

        <circle cx="500" cy="45" r="16" fill="#070B18" stroke={color1} strokeWidth="2.5" />
        <circle
          cx="500"
          cy="45"
          r="7"
          fill={color2}
          style={{ filter: `drop-shadow(0 0 14px ${color2})` }}
        />
        <circle cx="360" cy="45" r="4.5" fill={color1} />
        <circle cx="640" cy="45" r="4.5" fill={color2} />
      </svg>
      {label && (
        <div className="text-center -mt-2">
          <span className="text-[10px] font-black uppercase tracking-[0.2em] text-[#00C8FF] bg-[#070B18]/90 px-3 py-0.5 rounded-full border border-[#00C8FF]/40 shadow-[0_0_15px_rgba(0,200,255,0.3)]">
            {label}
          </span>
        </div>
      )}
    </div>
  );
};

/**
 * Wide Multi-Branch Electric Circuit Hub
 */
export const NeonCircuitHub: React.FC = () => (
  <div className="w-full max-w-6xl mx-auto -my-2 relative z-10 pointer-events-none select-none overflow-hidden">
    <svg viewBox="0 0 1200 110" fill="none" className="w-full h-20 sm:h-24">
      <path d="M 600 0 L 600 40 L 150 40 L 150 110" stroke="rgba(0,200,255,0.16)" strokeWidth="1.5" />
      <path d="M 600 0 L 600 40 L 450 40 L 450 110" stroke="rgba(139,92,255,0.16)" strokeWidth="1.5" />
      <path d="M 600 0 L 600 110" stroke="rgba(255,200,87,0.22)" strokeWidth="2" />
      <path d="M 600 0 L 600 40 L 750 40 L 750 110" stroke="rgba(139,92,255,0.16)" strokeWidth="1.5" />
      <path d="M 600 0 L 600 40 L 1050 40 L 1050 110" stroke="rgba(0,200,255,0.16)" strokeWidth="1.5" />

      <path
        d="M 600 0 L 600 40 L 150 40 L 150 110"
        stroke="#00C8FF"
        strokeWidth="2.8"
        strokeLinecap="round"
        className="electric-line-fast"
        style={{ filter: 'drop-shadow(0 0 9px #00C8FF)' }}
      />
      <path
        d="M 600 0 L 600 40 L 450 40 L 450 110"
        stroke="#8B5CFF"
        strokeWidth="2.8"
        strokeLinecap="round"
        className="electric-line"
        style={{ filter: 'drop-shadow(0 0 9px #8B5CFF)' }}
      />
      <path
        d="M 600 0 L 600 110"
        stroke="#FFC857"
        strokeWidth="3.2"
        strokeLinecap="round"
        className="electric-line-fast"
        style={{ filter: 'drop-shadow(0 0 12px #FFC857)' }}
      />
      <path
        d="M 600 0 L 600 40 L 750 40 L 750 110"
        stroke="#8B5CFF"
        strokeWidth="2.8"
        strokeLinecap="round"
        className="electric-line-reverse"
        style={{ filter: 'drop-shadow(0 0 9px #8B5CFF)' }}
      />
      <path
        d="M 600 0 L 600 40 L 1050 40 L 1050 110"
        stroke="#00C8FF"
        strokeWidth="2.8"
        strokeLinecap="round"
        className="electric-line-fast"
        style={{ filter: 'drop-shadow(0 0 9px #00C8FF)' }}
      />

      <circle cx="600" cy="40" r="9" fill="#FFC857" style={{ filter: 'drop-shadow(0 0 14px #FFC857)' }} />
      <circle cx="150" cy="40" r="5" fill="#00C8FF" />
      <circle cx="450" cy="40" r="5" fill="#8B5CFF" />
      <circle cx="750" cy="40" r="5" fill="#8B5CFF" />
      <circle cx="1050" cy="40" r="5" fill="#00C8FF" />
    </svg>
  </div>
);
