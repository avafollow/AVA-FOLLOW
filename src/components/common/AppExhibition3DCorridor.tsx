import React, { useState, useEffect, useRef } from 'react';
import { MarketplaceAppItem } from '../../data/appMarketplaceData';
import { sound3DEngine } from './NeonCircuitEffects';
import { ShoppingCart, Eye } from 'lucide-react';

interface AppExhibition3DCorridorProps {
  apps: MarketplaceAppItem[];
  onSelectApp: (app: MarketplaceAppItem) => void;
  onBuyApp: (app: MarketplaceAppItem) => void;
}

export const AppExhibition3DCorridor: React.FC<AppExhibition3DCorridorProps> = ({
  apps,
  onSelectApp,
  onBuyApp
}) => {
  const zSpacing = 500;
  const pairCount = Math.max(1, Math.ceil(apps.length / 2));
  const totalLoopSpan = pairCount * zSpacing;

  const targetZRef = useRef<number>(140);
  const currentZRef = useRef<number>(140);
  const targetYawRef = useRef<number>(0);
  const currentYawRef = useRef<number>(0);
  const targetPitchRef = useRef<number>(0);
  const currentPitchRef = useRef<number>(0);
  const hoverSpeedRef = useRef<number>(0);

  // Inertia velocity for silky-smooth touch swipe & mouse drag
  const velocityZRef = useRef<number>(0);
  const lastPointerTimeRef = useRef<number>(0);
  const lastPointerXRef = useRef<number>(0);
  const lastPointerYRef = useRef<number>(0);

  const [renderCamera, setRenderCamera] = useState({
    z: 140,
    yaw: 0,
    pitch: 0
  });

  const isDraggingRef = useRef<boolean>(false);
  const dragStartXRef = useRef<number>(0);
  const dragStartYRef = useRef<number>(0);
  const dragStartZRef = useRef<number>(140);
  const dragStartYawRef = useRef<number>(0);
  const hasDraggedRef = useRef<boolean>(false);
  const isHoveringRef = useRef<boolean>(false);

  // Butter-smooth 60FPS Camera Interpolation combining straight 3D Corridor depth + Continuous forward progression
  useEffect(() => {
    let animId: number;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(50, now - lastTime);
      lastTime = now;

      if (!isDraggingRef.current) {
        // Smoothly apply momentum velocity after swipe
        if (Math.abs(velocityZRef.current) > 0.05) {
          targetZRef.current += velocityZRef.current;
          velocityZRef.current *= 0.93;
        } else {
          velocityZRef.current = 0;
          if (isHoveringRef.current) {
            targetZRef.current += hoverSpeedRef.current * dt * 0.45;
          } else {
            // Tự động đi sâu vào bên trong hành lang 3D mượt mà liên tục (chiều sâu không ngõ cụt)
            targetZRef.current += dt * 0.22;
            targetYawRef.current = Math.sin(now * 0.0006) * 6;
            targetPitchRef.current = 0;
          }
        }
      }

      const lerpFactor = 1 - Math.pow(0.0005, dt / 1000);
      currentZRef.current += (targetZRef.current - currentZRef.current) * lerpFactor;
      currentYawRef.current += (targetYawRef.current - currentYawRef.current) * lerpFactor;
      currentPitchRef.current += (targetPitchRef.current - currentPitchRef.current) * lerpFactor;

      setRenderCamera({
        z: currentZRef.current,
        yaw: currentYawRef.current,
        pitch: currentPitchRef.current
      });

      animId = requestAnimationFrame(tick);
    };

    animId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animId);
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    velocityZRef.current = 0;
    isDraggingRef.current = true;
    hasDraggedRef.current = false;
    dragStartXRef.current = e.clientX;
    dragStartYRef.current = e.clientY;
    lastPointerXRef.current = e.clientX;
    lastPointerYRef.current = e.clientY;
    lastPointerTimeRef.current = performance.now();
    dragStartZRef.current = targetZRef.current;
    dragStartYawRef.current = targetYawRef.current;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;

    if (isDraggingRef.current) {
      const now = performance.now();
      const dt = Math.max(1, now - lastPointerTimeRef.current);
      const dx = e.clientX - lastPointerXRef.current;
      const dy = e.clientY - lastPointerYRef.current;

      if (Math.abs(e.clientX - dragStartXRef.current) > 4 || Math.abs(e.clientY - dragStartYRef.current) > 4) {
        hasDraggedRef.current = true;
      }

      // Hỗ trợ chạm vuốt mượt mà cả theo trục X và Y
      const moveStep = -dy * 3.2 - dx * 2.2;
      targetZRef.current += moveStep;
      velocityZRef.current = (moveStep / dt) * 15;
      targetYawRef.current = Math.max(-20, Math.min(20, targetYawRef.current + dx * 0.08));

      lastPointerXRef.current = e.clientX;
      lastPointerYRef.current = e.clientY;
      lastPointerTimeRef.current = now;
      return;
    }

    if (e.pointerType === 'mouse') {
      isHoveringRef.current = true;
      hoverSpeedRef.current = (0.7 - ny) * 1.4;
      targetYawRef.current = (nx - 0.5) * 20;
      targetPitchRef.current = (0.5 - ny) * 3;
    }
  };

  const handlePointerUp = () => {
    isDraggingRef.current = false;
  };

  const handlePointerLeave = () => {
    isDraggingRef.current = false;
    isHoveringRef.current = false;
    hoverSpeedRef.current = 0;
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const delta = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
    targetZRef.current += delta * 1.6;
  };

  return (
    <div className="w-full max-w-7xl mx-auto px-2 sm:px-6 lg:px-8 mb-4">
      {/* ===================================================================== */}
      {/* KHUNG VIỀN TITANIUM & NEON 3D GỌN GÀNG, CẮT BỚT DƯ THỪA TRÊN DƯỚI (ẢNH 2) */}
      {/* HÀNH LANG 2 BÊN TƯỜNG CÓ CHIỀU SÂU ĐI VÀO VÔ TẬN TỰ ĐỘNG CHẠY        */}
      {/* ===================================================================== */}
      <div className="relative rounded-[2rem] p-[2px] bg-gradient-to-r from-[#00C8FF] via-[#8B5CFF] to-[#EF4444] shadow-[0_25px_80px_rgba(0,0,0,0.9),0_0_45px_rgba(139,92,255,0.35)]">
        {/* Inner Canvas: Cắt bớt chiều cao viền trên và dưới cho vừa vặn, không bị thừa khoảng trống */}
        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerLeave}
          onWheel={handleWheel}
          className="relative w-full h-[380px] sm:h-[430px] md:h-[460px] rounded-[calc(2rem-2px)] bg-gradient-to-b from-[#101A35] via-[#090F24] to-[#101A35] overflow-hidden select-none cursor-grab active:cursor-grabbing touch-none"
        >
          <div
            className="relative w-full h-full rounded-[calc(2rem-2px)] overflow-hidden border border-white/40"
            style={{
              perspective: '1050px',
              background:
                'radial-gradient(circle at 50% 50%, #FFFFFF 0%, #EEF2F9 45%, #DCE3F0 78%, #CBD5E8 100%)'
            }}
          >
            {/* Subtle Luxury Inner Glass Bevel */}
            <div
              className="absolute inset-0 pointer-events-none z-20 rounded-[calc(2rem-2px)]"
              style={{
                boxShadow:
                  'inset 0 0 35px rgba(15, 23, 42, 0.12), inset 0 1.5px 0 rgba(255, 255, 255, 0.9)'
              }}
            />

            {/* Soft Perspective Floor Reflection */}
            <div
              className="absolute inset-x-0 bottom-0 h-1/3 pointer-events-none z-0"
              style={{
                background:
                  'linear-gradient(180deg, rgba(220,227,239,0) 0%, rgba(190,202,222,0.55) 100%)'
              }}
            />

            {/* 3D World Container */}
            <div
              className="absolute inset-0 flex items-center justify-center pointer-events-none"
              style={{
                transformStyle: 'preserve-3d',
                transform: `rotateX(${renderCamera.pitch.toFixed(2)}deg) rotateY(${renderCamera.yaw.toFixed(
                  2
                )}deg)`
              }}
            >
              {/* ================================================================= */}
              {/* LOGO 3D XÓA NỀN ĐẶT Ở TÂM CUỐI HÀNH LANG – KHÔNG BỊ TƯỜNG CHE     */}
              {/* ================================================================= */}
              <div
                style={{
                  transform: `translate3d(0px, 0px, -2000px)`,
                  transformStyle: 'preserve-3d'
                }}
                className="absolute w-[260px] sm:w-[340px] flex items-center justify-center pointer-events-none"
              >
                <div
                  className="absolute -inset-6 rounded-full blur-2xl opacity-70"
                  style={{
                    background:
                      'radial-gradient(circle, rgba(0,200,255,0.35) 0%, rgba(255,200,87,0.25) 50%, transparent 75%)'
                  }}
                />
                <img
                  src="/images/thien-vua-app-logo-3d.png"
                  alt="Thiện Vua App - Vibe Coding Build 1000 App System Go Global"
                  className="relative z-10 w-full h-auto object-contain drop-shadow-[0_15px_30px_rgba(15,23,42,0.35)]"
                  draggable={false}
                />
              </div>

              {/* ================================================================= */}
              {/* CÁC KHUNG TRANH APP TREO DỌC 2 BỨC TƯỜNG TRÁI & PHẢI CÓ CHIỀU SÂU */}
              {/* ================================================================= */}
              {apps.map((app, idx) => {
                const isLeftWall = idx % 2 === 0;
                const pairIndex = Math.floor(idx / 2);
                const baseZ = pairIndex * zSpacing;

                // Tính chiều sâu đi vào liên tục: các cặp khung App nối tiếp nhau từ gần (-180) đến cuối hành lang (2050)
                const nearOffset = 180;
                const wrappedDepth =
                  (((baseZ - renderCamera.z) % totalLoopSpan) + totalLoopSpan) % totalLoopSpan;
                const relativeZ = wrappedDepth - nearOffset;

                if (relativeZ < -180 || relativeZ > 2050) return null;

                const isMobile = typeof window !== 'undefined' && window.innerWidth < 640;
                const wallX = isMobile ? (isLeftWall ? -170 : 170) : isLeftWall ? -380 : 380;
                const wallRotateY = isLeftWall ? 64 : -64;

                return (
                  <div
                    key={app.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (hasDraggedRef.current) return;
                      sound3DEngine.playClick3D(isLeftWall ? 0.25 : 0.75);
                      onSelectApp(app);
                    }}
                    style={{
                      transform: `translate3d(${wallX}px, 0px, -${relativeZ.toFixed(
                        1
                      )}px) rotateY(${wallRotateY}deg)`,
                      transformStyle: 'preserve-3d'
                    }}
                    className="absolute w-[205px] sm:w-[250px] pointer-events-auto cursor-pointer group/frame"
                  >
                    {/* Museum Spotlight Halo */}
                    <div
                      className="absolute -inset-x-10 -inset-y-12 rounded-[100%] pointer-events-none -z-10 transition-all duration-500 group-hover/frame:scale-110"
                      style={{
                        background:
                          'radial-gradient(ellipse at center, rgba(255,255,255,0.95) 0%, rgba(0,200,255,0.18) 45%, transparent 75%)'
                      }}
                    />

                    {/* Floating Multi-Layered Neon & Museum Frame */}
                    <div className="relative rounded-2xl p-2 bg-white border-2 border-slate-200/90 group-hover/frame:border-[#00C8FF] shadow-[0_22px_48px_rgba(15,23,42,0.22),0_0_22px_rgba(0,200,255,0.16)] group-hover/frame:shadow-[0_28px_60px_rgba(0,200,255,0.45),0_0_35px_rgba(239,68,68,0.35)] transition-all duration-300 transform group-hover/frame:-translate-y-2 group-hover/frame:scale-[1.04]">
                      <div className="relative aspect-[4/4.5] w-full rounded-xl overflow-hidden bg-slate-900">
                        <img
                          src={app.imageUrl}
                          alt={app.name}
                          className="w-full h-full object-cover object-top group-hover/frame:scale-105 transition-transform duration-500"
                          draggable={false}
                        />

                        <div className="absolute top-2 left-2 right-2 flex items-center justify-between gap-1">
                          <span className="px-2 py-0.5 rounded-md bg-slate-950/85 text-[#00C8FF] border border-[#00C8FF]/50 text-[9px] font-black uppercase">
                            #{idx + 1}
                          </span>
                          <span className="px-2.5 py-0.5 rounded-md bg-gradient-to-r from-[#00C8FF] via-[#8B5CFF] to-[#EF4444] text-white text-[10px] font-black shadow-md">
                            {app.formattedPrice}
                          </span>
                        </div>

                        <div className="absolute inset-0 bg-slate-950/50 opacity-0 group-hover/frame:opacity-100 transition-opacity flex flex-col items-center justify-center p-3 text-center backdrop-blur-[2px]">
                          <div className="px-3.5 py-2 rounded-full bg-gradient-to-r from-[#00C8FF] via-[#8B5CFF] to-[#EF4444] text-white font-black text-[10px] uppercase tracking-wider flex items-center gap-1.5 shadow-xl">
                            <Eye className="w-3.5 h-3.5" />
                            <span>Bấm Mở Thanh Toán & Video</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Exhibition Plaque Underneath Artwork */}
                    <div className="mt-2.5 px-3.5 py-2 rounded-xl bg-white/95 border border-slate-200/90 shadow-[0_10px_24px_rgba(15,23,42,0.1)] text-left space-y-1">
                      <div className="text-[9px] font-black uppercase tracking-[0.16em] text-slate-400">
                        {app.category} • {app.badge}
                      </div>
                      <div className="text-xs sm:text-sm font-black text-slate-900 line-clamp-1 group-hover/frame:text-blue-600 transition-colors">
                        {app.name}
                      </div>
                      <div className="flex items-center justify-between pt-1 border-t border-slate-100">
                        <div className="flex items-baseline gap-1.5">
                          <span className="text-xs font-black text-rose-600 font-mono">
                            {app.formattedPrice}
                          </span>
                          <span className="text-[10px] text-slate-400 line-through font-mono">
                            {app.formattedOriginalPrice}
                          </span>
                        </div>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            sound3DEngine.playClick3D(0.6);
                            onBuyApp(app);
                          }}
                          className="px-2 py-0.5 rounded bg-slate-900 hover:bg-[#00C8FF] text-white hover:text-slate-950 text-[9px] font-black uppercase transition-colors flex items-center gap-1 cursor-pointer"
                        >
                          <ShoppingCart className="w-2.5 h-2.5" />
                          <span>Mua Ngay</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
