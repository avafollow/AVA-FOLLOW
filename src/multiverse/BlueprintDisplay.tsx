

import React, { useState, useEffect, useRef } from 'react';
import lamejs from 'lamejs';
import { AppBlueprint, Field } from './types';
import { generateSpeech, generateContent, generateContentStream, generateImage } from './geminiService';
import { 
  Terminal, 
  Layout, 
  Cpu, 
  Shield, 
  Unlock, 
  Zap, 
  GitBranch, 
  Layers, 
  Copy,
  Smartphone,
  Sparkles,
  Box,
  Lock,
  EyeOff,
  Globe2,
  FileCode,
  Image as ImageIcon,
  Download,
  Film,
  History,
  Maximize2,
  Aperture,
  Files,
  UserCheck,
  Package,
  ChevronDown,
  ChevronUp,
  Minimize2,
  Maximize,
  Grid,
  Upload,
  ArrowRightCircle,
  Volume2,
  Play,
  Pause,
  Music,
  BarChart2,
  FileText,
  FileDown,
  ArrowRight,
  List,
  Plus,
  X,
  Star,
  BrainCircuit,
  MessageSquarePlus,
  BookOpenCheck,
  ArrowLeft,
  Clock,
  Trash2,
  Archive,
  Save,
  RotateCcw,
  Lightbulb,
  Mic2,
  Bot,
  Send,
  MessageSquare,
  Sparkle,
  Quote,
  CloudUpload,
  Loader2,
  CheckCircle2,
  Images,
  ArrowDownCircle,
  BookOpen,
  ArrowUpRight,
  Home,
  Video
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';

// --- ENGINE TẠO VIDEO OMNI FLASH 10S TỪ ẢNH ---
export const create10sOmniFlashVideo = (imageUrl: string, onProgress?: (percent: number) => void): Promise<string> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = imageUrl;

    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        const originalW = img.naturalWidth || 1080;
        const originalH = img.naturalHeight || 1080;
        
        canvas.width = Math.min(originalW, 1280);
        canvas.height = Math.round((canvas.width / originalW) * originalH);
        
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('Khởi tạo canvas thất bại.'));

        const stream = canvas.captureStream(30);
        let mimeType = 'video/webm;codecs=vp9';
        if (typeof MediaRecorder !== 'undefined' && !MediaRecorder.isTypeSupported(mimeType)) {
          mimeType = 'video/webm';
        }
        if (typeof MediaRecorder !== 'undefined' && !MediaRecorder.isTypeSupported(mimeType)) {
          mimeType = '';
        }

        const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
        const chunks: BlobPart[] = [];
        
        recorder.ondataavailable = (e) => {
          if (e.data && e.data.size > 0) chunks.push(e.data);
        };

        recorder.onstop = () => {
          const videoBlob = new Blob(chunks, { type: mimeType || 'video/webm' });
          const videoUrl = URL.createObjectURL(videoBlob);
          resolve(videoUrl);
        };

        recorder.start();

        const durationSec = 10;
        const totalFrames = durationSec * 30; // 300 frames
        let frame = 0;

        const particles = Array.from({ length: 40 }, () => ({
          x: Math.random() * canvas.width,
          y: Math.random() * canvas.height,
          r: Math.random() * 3.5 + 1,
          speedY: -(Math.random() * 1.2 + 0.4),
          speedX: (Math.random() - 0.5) * 0.6,
          alpha: Math.random() * 0.8 + 0.2
        }));

        const renderFrame = () => {
          if (frame >= totalFrames) {
            recorder.stop();
            return;
          }

          const progress = frame / totalFrames;
          if (onProgress) onProgress(Math.min(99, Math.round(progress * 100)));

          const scale = 1.0 + Math.sin(progress * Math.PI) * 0.14;
          const offsetX = Math.sin(progress * Math.PI * 2) * (canvas.width * 0.02);
          const offsetY = Math.cos(progress * Math.PI * 2) * (canvas.height * 0.015);

          ctx.save();
          ctx.fillStyle = '#000000';
          ctx.fillRect(0, 0, canvas.width, canvas.height);

          ctx.translate(canvas.width / 2 + offsetX, canvas.height / 2 + offsetY);
          ctx.scale(scale, scale);
          ctx.drawImage(img, -canvas.width / 2, -canvas.height / 2, canvas.width, canvas.height);
          ctx.restore();

          const sweepX = (progress * 2.8 - 0.4) * canvas.width;
          const lightGrad = ctx.createLinearGradient(sweepX - 200, 0, sweepX + 200, canvas.height);
          lightGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
          lightGrad.addColorStop(0.5, 'rgba(236, 72, 153, 0.22)');
          lightGrad.addColorStop(1, 'rgba(6, 182, 212, 0)');
          ctx.fillStyle = lightGrad;
          ctx.fillRect(0, 0, canvas.width, canvas.height);

          ctx.save();
          particles.forEach(p => {
            p.y += p.speedY;
            p.x += p.speedX;
            if (p.y < 0) p.y = canvas.height;
            if (p.x < 0) p.x = canvas.width;
            if (p.x > canvas.width) p.x = 0;

            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(255, 215, 0, ${p.alpha})`;
            ctx.fill();
          });
          ctx.restore();

          ctx.save();
          // Render Vietnamese Character Dialogue Subtitle Overlay Box
          const subBoxHeight = Math.max(52, Math.round(canvas.height * 0.13));
          ctx.fillStyle = 'rgba(5, 5, 10, 0.82)';
          ctx.fillRect(0, canvas.height - subBoxHeight - 35, canvas.width, subBoxHeight);
          
          ctx.strokeStyle = 'rgba(236, 72, 153, 0.7)';
          ctx.lineWidth = 2;
          ctx.strokeRect(10, canvas.height - subBoxHeight - 30, canvas.width - 20, subBoxHeight - 10);

          const dialogText = progress < 0.35 
            ? "💬 Lời thoại nhân vật (Tiếng Việt): 'Xin chào! Hãy cùng khám phá vóc dáng & thần thái 8K xuất thần!'"
            : (progress < 0.70 
              ? "💬 Lời thoại nhân vật (Tiếng Việt): 'Phong cách K-Beauty điện ảnh siêu thực, sắc nét từng centimet!'" 
              : "💬 Lời thoại nhân vật (Tiếng Việt): 'Tỏa sáng rạng rỡ và tự tin thể hiện phong cách của chính bạn!'");

          const subFontSize = Math.max(12, Math.round(canvas.width / 38));
          ctx.font = `bold ${subFontSize}px sans-serif`;
          ctx.fillStyle = '#00ffff';
          ctx.textAlign = 'center';
          ctx.shadowColor = '#000000';
          ctx.shadowBlur = 8;
          ctx.fillText(dialogText, canvas.width / 2, canvas.height - 48);

          const timeSec = (progress * 10).toFixed(1);
          ctx.font = `bold ${Math.max(11, subFontSize - 2)}px monospace`;
          ctx.fillStyle = '#fbbf24';
          ctx.textAlign = 'left';
          ctx.fillText(`⚡ OMNI FLASH 10S VIDEO • KỊCH BẢN LỜI THOẠI TIẾNG VIỆT • 00:${timeSec.padStart(4, '0')}s / 00:10.0s`, 20, canvas.height - 12);
          ctx.restore();

          frame++;
          setTimeout(renderFrame, 1000 / 30);
        };

        renderFrame();
      } catch (err: any) {
        reject(err);
      }
    };

    img.onerror = () => {
      reject(new Error('Không tải được ảnh để dựng video.'));
    };
  });
};

interface Props {
  data: AppBlueprint;
  onRefresh?: (topic: string) => void;
  onBack?: () => void;
  onRestore?: (data: AppBlueprint) => void;
}

// --- HELPER: GET DYNAMIC NEON COLOR BASED ON INDEX (PURPLE, PINK, RED, YELLOW, BLUE, GREEN) ---
const getNeonColorForIndex = (index: number) => {
    const colors = [
        'from-purple-600 via-fuchsia-500 to-purple-800', // Tím (Purple)
        'from-pink-500 via-rose-400 to-pink-600', // Hồng (Pink)
        'from-red-600 via-red-500 to-rose-700', // Đỏ (Red)
        'from-yellow-400 via-amber-500 to-yellow-600', // Vàng (Yellow)
        'from-blue-500 via-cyan-500 to-indigo-600', // Xanh (Blue)
        'from-green-500 via-emerald-500 to-teal-600', // Xanh Lá (Green)
    ];
    return colors[index % colors.length];
};

// --- NEON 3D BORDER COMPONENT (UNIVERSE 3D NEON EDITION) ---
// Enhanced with running light effect, multi-color gradient support, and Universe 3D effects
const NeonBorder: React.FC<{ children: React.ReactNode; color?: string; className?: string; glowIntensity?: 'normal' | 'high'; dynamicIndex?: number }> = ({ children, color = "cyan", className = "", glowIntensity = 'normal', dynamicIndex }) => {
  const glowClass = glowIntensity === 'high' ? 'opacity-100 blur-md' : 'opacity-70 blur-sm';
  
  // Custom Dynamic Gradient Logic for "Special" color request (Red, Pink, Blue, Yellow, Purple) - RUNNING LIGHTS
  let gradientClass = 'from-cyan-500 via-blue-500 to-purple-600';

  if (dynamicIndex !== undefined) {
      gradientClass = getNeonColorForIndex(dynamicIndex);
  } else if (color === 'special') {
      gradientClass = 'from-cyan-400 via-blue-500 to-pink-500'; // Xanh và Hồng
  } else if (color === 'amber') {
      gradientClass = 'from-amber-500 via-orange-500 to-red-500';
  }

  return (
    <div className={`relative group p-[3px] rounded-3xl overflow-hidden ${className} transition-all duration-500 shadow-[0_0_40px_rgba(0,0,0,0.6)]`}>
      {/* 1. Universe Background Effect (Stars/Nebula) */}
      <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 pointer-events-none"></div>
      
      {/* 2. Running Border Animation */}
      <div className={`absolute inset-[-100%] bg-gradient-to-r ${gradientClass} ${glowClass} animate-spin-slow opacity-80 group-hover:opacity-100 transition-opacity duration-500`}></div>
      
      {/* 3. Static Glow Layer for Depth */}
      <div className={`absolute inset-0 bg-gradient-to-br ${gradientClass} opacity-40 blur-xl`}></div>

      {/* 4. Inner Container with Universe Depth */}
      <div className="relative bg-[#080808] rounded-[1.3rem] h-full w-full z-10 overflow-hidden backface-hidden shadow-inner">
        <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent opacity-10 pointer-events-none"></div>
        {children}
      </div>
    </div>
  );
};

const SectionTitle: React.FC<{ icon: React.ReactNode; title: string; color?: string }> = ({ icon, title, color = "text-amber-400" }) => (
  <div className="flex items-center gap-3 mb-6 mt-8 border-b border-gray-800 pb-4 relative">
    <div className={`${color} drop-shadow-[0_0_15px_currentColor] animate-pulse transform scale-125`}>{icon}</div>
    <h2 className={`text-xl md:text-2xl md:text-4xl font-black font-mono tracking-[0.2em] ${color} uppercase drop-shadow-md`}>{title}</h2>
    <div className={`absolute bottom-0 left-0 h-[3px] w-1/3 bg-gradient-to-r ${color === 'text-amber-400' ? 'from-amber-500' : 'from-cyan-500'} to-transparent`}></div>
  </div>
);

const GlassCard: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = "" }) => (
  <div className={`bg-gray-900/40 backdrop-blur-md border border-gray-700/50 rounded-xl p-4 md:p-6 shadow-xl hover:border-gray-600/50 transition-colors ${className}`}>
    {children}
  </div>
);

// --- UPDATED FIELD PREVIEW FOR UPLOAD TYPE (COMPACT VIP + MULTI UPLOAD ICON) ---
const FieldPreview: React.FC<{ 
  field: Field; 
  color: string; 
  isLarge?: boolean;
  value: string;
  onChange: (val: string) => void;
}> = ({ field, color, isLarge, value, onChange }) => (
  <div className="mb-2">
    <label className={`flex items-center gap-2 font-black ${color === 'amber' ? 'text-amber-500' : 'text-cyan-500'} uppercase mb-2 tracking-widest ${isLarge ? 'text-xs md:text-sm md:text-base' : 'text-[10px] md:text-xs md:text-sm'}`}>
      {field.label} 
      {field.required && <span className="text-red-500 border border-red-900/50 px-1 rounded bg-red-900/10 text-[9px]">BẮT BUỘC</span>}
    </label>
    
    {/* CUSTOM FIELD INPUT with NEON GLOW - INCREASED PADDING FOR LARGE MODE */}
    <div className={`relative group/input p-[1px] rounded-lg bg-gradient-to-r ${color === 'amber' ? 'from-amber-900/50 to-orange-900/50' : 'from-cyan-900/50 to-blue-900/50'}`}>
        {field.type === 'select' || field.type === 'multiselect' ? (
        <div className="relative">
            <select 
                value={value}
                onChange={(e) => onChange(e.target.value)}
                className={`w-full bg-black/80 rounded-lg text-white outline-none appearance-none font-medium shadow-inner border border-transparent focus:border-purple-500/50 transition-colors cursor-pointer ${isLarge ? 'p-3 md:p-4 text-sm md:text-lg' : 'p-2 md:p-3 text-sm md:text-base'}`}
            >
                <option value="">{field.options?.[0]?.includes("Không chọn") ? field.options[0] : (field.placeholder || "Lựa chọn...")}</option>
                {field.options?.filter(o => !o.includes("Không chọn")).map((opt, i) => <option key={i} value={opt}>{opt}</option>)}
            </select>
            <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-gray-500">
                <ChevronDown size={isLarge ? 20 : 16} />
            </div>
        </div>
        ) : field.type === 'textarea' ? (
        <textarea 
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className={`w-full bg-black/80 rounded-lg text-white outline-none resize-none font-medium shadow-inner border border-transparent focus:border-purple-500/50 transition-colors ${isLarge ? 'p-3 md:p-4 text-sm md:text-lg min-h-[100px] md:min-h-[120px]' : 'p-2 md:p-3 text-sm md:text-base min-h-[80px]'}`}
            placeholder={field.placeholder}
        />
        ) : field.type === 'image_upload' ? (
             <div className="relative group/upload h-auto">
                <input 
                    type="file" 
                    id={`file-${field.id}`}
                    className="hidden" 
                    accept="image/*"
                    multiple={true}
                    onChange={(e) => {
                        const files = e.target.files;
                        if (files && files[0]) {
                            const reader = new FileReader();
                            reader.onload = (event) => {
                                const base64 = event.target?.result as string;
                                onChange(base64);
                            };
                            reader.readAsDataURL(files[0]);
                        }
                    }}
                />
                <label 
                    htmlFor={`file-${field.id}`}
                    className={`w-full ${value ? 'h-48' : 'h-24'} bg-black/80 rounded-lg border-2 border-dashed ${value ? 'border-amber-500 shadow-[0_0_20px_rgba(245,158,11,0.2)]' : 'border-gray-700'} flex flex-col items-center justify-center gap-2 cursor-pointer hover:border-amber-500/50 transition-all group/box overflow-hidden relative`}
                >
                    {value ? (
                        <div className="absolute inset-0 w-full h-full">
                            <img src={value} alt="Preview" className="w-full h-full object-contain p-2" />
                            <div className="absolute inset-0 bg-black/60 opacity-0 group-hover/box:opacity-100 transition-opacity flex items-center justify-center">
                                <span className="text-white text-xs font-bold uppercase tracking-widest bg-amber-500 px-3 py-1 rounded-full">THAY ẢNH KHÁC</span>
                            </div>
                        </div>
                    ) : (
                        <div className="flex flex-col items-center justify-center z-10 p-2 text-center w-full">
                            <div className="flex gap-2 mb-1">
                                <CloudUpload size={24} className="text-gray-500 group-hover/box:text-amber-500 transition-colors" />
                                <Images size={24} className="text-gray-600 group-hover/box:text-amber-400 transition-colors" />
                            </div>
                            <span className="text-xs font-bold text-gray-400 group-hover/box:text-white uppercase tracking-wider block">{field.placeholder || "Kéo thả nhiều ảnh"}</span>
                            <span className="text-[9px] font-mono text-gray-600 mt-0.5 uppercase">FULL ẢNH • KHÔNG CẮT</span>
                        </div>
                    )}
                </label>
             </div>
        ) : (
        <div className="relative">
            <input 
                type={field.type} 
                value={value}
                onChange={(e) => onChange(e.target.value)}
                className={`w-full bg-black/80 rounded-lg text-white outline-none font-medium shadow-inner border border-transparent focus:border-purple-500/50 transition-colors ${isLarge ? 'p-3 md:p-4 text-sm md:text-lg' : 'p-2 md:p-3 text-sm md:text-base'}`}
                placeholder={field.placeholder}
            />
        </div>
        )}
    </div>
  </div>
);

// --- UTILS: MP3 & WAV ENCODERS (FOR DOWNLOADING) ---
const writeString = (view: DataView, offset: number, string: string) => {
  for (let i = 0; i < string.length; i++) {
    view.setUint8(offset + i, string.charCodeAt(i));
  }
};

// --- AUDIO STREAM ENCODING FIX: DYNAMIC 44-BYTE RIFF WAV CONTAINER HEADER FOR 24kHz 16-bit PCM ---
const createWavHeaderBuffer = (pcmLength: number, sampleRate: number = 24000, numChannels: number = 1, bitsPerSample: number = 16): Uint8Array => {
  const header = new ArrayBuffer(44);
  const view = new DataView(header);

  writeString(view, 0, 'RIFF');
  view.setUint32(4, 36 + pcmLength, true);
  writeString(view, 8, 'WAVE');
  writeString(view, 12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * (bitsPerSample / 8), true);
  view.setUint16(32, numChannels * (bitsPerSample / 8), true);
  view.setUint16(34, bitsPerSample, true);
  writeString(view, 36, 'data');
  view.setUint32(40, pcmLength, true);

  return new Uint8Array(header);
};

const createWavBlob = (audioBuffers: Int16Array[], sampleRate: number = 24000): Blob => {
  let totalLength = 0;
  for (const buf of audioBuffers) {
    totalLength += buf.length;
  }

  const dataLength = totalLength * 2;
  const buffer = new ArrayBuffer(44 + dataLength);
  const view = new DataView(buffer);

  writeString(view, 0, 'RIFF');
  view.setUint32(4, 36 + dataLength, true);
  writeString(view, 8, 'WAVE');
  writeString(view, 12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeString(view, 36, 'data');
  view.setUint32(40, dataLength, true);

  let offset = 44;
  for (const buf of audioBuffers) {
    for (let i = 0; i < buf.length; i++) {
      view.setInt16(offset, buf[i], true);
      offset += 2;
    }
  }

  return new Blob([buffer], { type: 'audio/wav' });
};

const createMp3Blob = (audioBuffers: Int16Array[], sampleRate: number = 24000): Blob => {
  let totalLength = 0;
  for (const buf of audioBuffers) {
    totalLength += buf.length;
  }

  if (totalLength === 0) {
    return new Blob([], { type: 'audio/mp3' });
  }

  const mergedSamples = new Int16Array(totalLength);
  let offset = 0;
  for (const buf of audioBuffers) {
    mergedSamples.set(buf, offset);
    offset += buf.length;
  }

  try {
    const Mp3Encoder = (lamejs as any).Mp3Encoder || (lamejs as any).default?.Mp3Encoder || (window as any).lamejs?.Mp3Encoder;
    if (!Mp3Encoder) {
      return createWavBlob(audioBuffers, sampleRate);
    }

    const mp3encoder = new Mp3Encoder(1, sampleRate, 128);
    const mp3Data: Uint8Array[] = [];
    const sampleBlockSize = 1152;

    for (let i = 0; i < mergedSamples.length; i += sampleBlockSize) {
      const sampleChunk = mergedSamples.subarray(i, i + sampleBlockSize);
      const mp3buf = mp3encoder.encodeBuffer(sampleChunk);
      if (mp3buf && mp3buf.length > 0) {
        mp3Data.push(new Uint8Array(mp3buf));
      }
    }

    const mp3end = mp3encoder.flush();
    if (mp3end && mp3end.length > 0) {
      mp3Data.push(new Uint8Array(mp3end));
    }

    return new Blob(mp3Data as BlobPart[], { type: 'audio/mp3' });
  } catch (err) {
    console.warn("MP3 Encoding failed, fallback to WAV:", err);
    return createWavBlob(audioBuffers, sampleRate);
  }
};

// --- UPDATED: VOICE STUDIO PRO V16.0 (AUDIO CONTEXT ENGINE + DEEP MIEN TAY PERSONA) ---
interface AudioPlayerProps {
    textToRead?: string;
    appName: string;
    autoPlay?: boolean;
    externalAudioContext?: AudioContext | null;
}

const AudioPlayer: React.FC<AudioPlayerProps> = ({ textToRead = "Nội dung mẫu.", appName, autoPlay = false, externalAudioContext }) => {
    const [isPlaying, setIsPlaying] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [progress, setProgress] = useState(0);
    const [statusMessage, setStatusMessage] = useState("BẤM NGHE (GIỌNG NỮ MIỀN TÂY KOREA - SIÊU VIP PRO)");
    
    // Audio Context Refs
    const audioContextRef = useRef<AudioContext | null>(null);

    useEffect(() => {
        if (externalAudioContext) {
            audioContextRef.current = externalAudioContext;
        }
    }, [externalAudioContext]);
    const sourceNodeRef = useRef<AudioBufferSourceNode | null>(null);
    const isPlayingRef = useRef<boolean>(false);
    
    // Chunking State
    const chunksRef = useRef<string[]>([]);
    const currentChunkIndexRef = useRef<number>(0);
    const collectedAudioBuffersRef = useRef<Int16Array[]>([]); // Store for download

    // --- MICRO-CHUNKING (FIX FOR "CANNOT READ" ERROR) ---
    // Reduced chunk size to 300 to ensure fast processing and prevent 500 errors
    const prepareText = (text: string) => {
        if (!text) return ["Chưa có nội dung."];
        
        let clean = text.replace(/[*#`_>~\[\]]/g, ''); // Aggressive MD removal
        clean = clean.replace(/https?:\/\/\S+/g, ' '); // Remove URLs
        clean = clean.replace(/[^\p{L}\p{N}\s.,?!:;"'%()\-]/gu, ''); // Keep specific punctuation
        clean = clean.replace(/\s+/g, ' ').trim();

        const chunks: string[] = [];
        
        // OPTIMIZATION: FIRST CHUNK IS VERY SHORT FOR INSTANT PLAYBACK
        const FIRST_CHUNK_LENGTH = 50;
        const MAX_CHUNK_LENGTH = 300; 

        // Split by sentence terminators first to avoid breaking mid-sentence
        const sentences = clean.match(/[^.!?\n]+[.!?\n]*|.+/g) || [clean];
        let currentChunk = "";
        let isFirstChunk = true;
        
        for (const sentence of sentences) {
            const limit = isFirstChunk ? FIRST_CHUNK_LENGTH : MAX_CHUNK_LENGTH;
            
            if ((currentChunk + sentence).length > limit) {
                if (currentChunk.trim()) {
                    chunks.push(currentChunk.trim());
                    isFirstChunk = false; // Subsequent chunks can be larger
                }
                currentChunk = sentence;
            } else {
                currentChunk += sentence + " ";
            }
        }
        if (currentChunk.trim()) chunks.push(currentChunk.trim());
        
        return chunks;
    };

    // --- MANUAL PCM DECODER (DataView) ---
    // Decodes base64 Raw PCM directly to AudioBuffer
    const decodePCM = (base64: string): { float32: Float32Array; int16: Int16Array } => {
        const binaryString = window.atob(base64);
        const len = binaryString.length;
        const bytes = new Uint8Array(len);
        for (let i = 0; i < len; i++) {
            bytes[i] = binaryString.charCodeAt(i);
        }
        
        let headerOffset = 0;
        // Check if starts with 'RIFF' header (44 bytes)
        if (len > 44 && bytes[0] === 82 && bytes[1] === 73 && bytes[2] === 70 && bytes[3] === 70) {
            headerOffset = 44;
        }

        const dataView = new DataView(bytes.buffer, headerOffset, len - headerOffset);
        const sampleCount = Math.floor((len - headerOffset) / 2); // 16-bit = 2 bytes
        const int16Data = new Int16Array(sampleCount);
        const float32Data = new Float32Array(sampleCount);
        
        for (let i = 0; i < sampleCount; i++) {
            // Read Int16 Little Endian
            const int16 = dataView.getInt16(i * 2, true);
            int16Data[i] = int16;
            // Convert to Float32 [-1.0, 1.0] for Web Audio API
            float32Data[i] = int16 / 32768.0;
        }
        return { float32: float32Data, int16: int16Data };
    };

    const stopAudio = () => {
        isPlayingRef.current = false;
        if (sourceNodeRef.current) {
            try {
                sourceNodeRef.current.stop();
                sourceNodeRef.current.disconnect();
            } catch (e) {}
            sourceNodeRef.current = null;
        }
        setIsPlaying(false);
        setIsLoading(false);
        setStatusMessage("ĐÃ DỪNG (BẤM ĐỂ TIẾP TỤC)");
    };

    const playNextChunk = async () => {
        if (!isPlayingRef.current) return;
        
        if (currentChunkIndexRef.current >= chunksRef.current.length) {
            setIsPlaying(false);
            isPlayingRef.current = false;
            setProgress(100);
            setStatusMessage("ĐÃ ĐỌC XONG (HOÀN THÀNH)");
            return;
        }

        const chunkText = chunksRef.current[currentChunkIndexRef.current];
        const chunkNum = currentChunkIndexRef.current + 1;
        const totalChunks = chunksRef.current.length;

        setStatusMessage(`ĐANG ĐỌC (NGỌT NGÀO) ${chunkNum}/${totalChunks}...`);
        setIsLoading(true);

        try {
            // Call API
            const base64Audio = await generateSpeech(chunkText);
            
            if (!isPlayingRef.current) return; // User stopped while loading

            // Convert base64 to ArrayBuffer
            const binaryString = window.atob(base64Audio);
            const len = binaryString.length;
            const bytes = new Uint8Array(len);
            for (let i = 0; i < len; i++) {
                bytes[i] = binaryString.charCodeAt(i);
            }

            if (!audioContextRef.current) return;
            
            let buffer;
            try {
                // Audio Stream Encoding Fix: Check if RIFF header exists, if not dynamically append 44-byte RIFF WAV container header
                let audioBytes = bytes;
                if (!(len > 44 && bytes[0] === 82 && bytes[1] === 73 && bytes[2] === 70 && bytes[3] === 73)) {
                    const wavHeader = createWavHeaderBuffer(len, 24000, 1, 16);
                    const merged = new Uint8Array(44 + len);
                    merged.set(wavHeader, 0);
                    merged.set(bytes, 44);
                    audioBytes = merged;
                }
                buffer = await audioContextRef.current.decodeAudioData(audioBytes.buffer.slice(0));
            } catch (e) {
                // Fallback to raw PCM if decodeAudioData fails
                const { float32 } = decodePCM(base64Audio);
                buffer = audioContextRef.current.createBuffer(1, float32.length, 24000);
                buffer.copyToChannel(float32 as Float32Array<ArrayBuffer>, 0);
            }
            
            // 1. Save data for Download
            const float32Data = buffer.getChannelData(0);
            const int16Data = new Int16Array(float32Data.length);
            for (let i = 0; i < float32Data.length; i++) {
                let s = Math.max(-1, Math.min(1, float32Data[i]));
                int16Data[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
            }
            collectedAudioBuffersRef.current.push(int16Data);
            
            // 2. Play Audio via Context
            const source = audioContextRef.current.createBufferSource();
            source.buffer = buffer;
            source.connect(audioContextRef.current.destination);
            
            source.onended = () => {
               if (isPlayingRef.current) {
                   currentChunkIndexRef.current++;
                   const pct = (currentChunkIndexRef.current / totalChunks) * 100;
                   setProgress(pct);
                   playNextChunk(); // Recursively play next
               }
            };

            setIsLoading(false);
            source.start(0);
            sourceNodeRef.current = source;

        } catch (e: any) {
            console.error("Chunk Error:", e);
            // Fallback to Web Speech API (speechSynthesis) if API or audio decode fails
            try {
                if ('speechSynthesis' in window) {
                    setStatusMessage(`ĐANG ĐỌC TỰ ĐỘNG PHẦN ${chunkNum}/${totalChunks}...`);
                    const cleanTextForTTS = chunkText
                        .replace(/[^\w\sàáảãạăắằẳẵặâấầẩẫậèéẻẽẹêếềểễệđìíỉĩịòóỏõọôốồổỗộơớờởỡợùúủũụưứừửữựỳýỷỹỵ.,?!:;-]/gi, ' ')
                        .replace(/\s+/g, ' ')
                        .trim();
                    
                    const synth = window.speechSynthesis;
                    synth.cancel(); // cancel pending
                    const utterance = new SpeechSynthesisUtterance(cleanTextForTTS);
                    utterance.lang = 'vi-VN';
                    utterance.rate = 1.0;
                    utterance.pitch = 1.1;

                    utterance.onend = () => {
                        if (isPlayingRef.current) {
                            currentChunkIndexRef.current++;
                            const pct = (currentChunkIndexRef.current / totalChunks) * 100;
                            setProgress(pct);
                            playNextChunk();
                        }
                    };
                    utterance.onerror = () => {
                        if (isPlayingRef.current) {
                            currentChunkIndexRef.current++;
                            playNextChunk();
                        }
                    };
                    setIsLoading(false);
                    synth.speak(utterance);
                    return;
                }
            } catch (synthErr) {
                console.error("Speech Synthesis Fallback Error:", synthErr);
            }

            setStatusMessage(`LỖI ĐỌC PHẦN ${chunkNum} - ĐANG THỬ LẠI...`);
            setTimeout(() => {
                if (isPlayingRef.current) {
                    currentChunkIndexRef.current++; 
                    playNextChunk();
                }
            }, 1500);
        }
    };

    const handleTogglePlay = async () => {
        // 1. Initialize AudioContext (Must be user interaction)
        if (!audioContextRef.current) {
            const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
            audioContextRef.current = new AudioContextClass({ sampleRate: 24000 });
        }
        if (audioContextRef.current.state === 'suspended') {
            await audioContextRef.current.resume();
        }

        // 2. Stop if Playing
        if (isPlaying) {
            stopAudio();
            return;
        }

        // 3. Start
        setIsPlaying(true);
        isPlayingRef.current = true;
        
        // Reset if starting over (CRITICAL: Recalculate chunks if text changes)
        if (chunksRef.current.length === 0 || textToRead.length > 0) {
             chunksRef.current = prepareText(textToRead);
             currentChunkIndexRef.current = 0;
             collectedAudioBuffersRef.current = [];
             setProgress(0);
        }

        playNextChunk();
    };

    useEffect(() => {
        if (autoPlay && textToRead) {
            const timer = setTimeout(() => {
                if (!isPlayingRef.current) {
                    handleTogglePlay();
                }
            }, 1000);
            return () => clearTimeout(timer);
        }
    }, [autoPlay, textToRead]);

    const handleDownloadMp3 = () => {
        if (collectedAudioBuffersRef.current.length === 0) {
            alert("Vui lòng bấm 'Phát' để nghe trước khi tải file MP3!");
            return;
        }
        try {
            const blob = createMp3Blob(collectedAudioBuffersRef.current, 24000);
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `${appName.replace(/\s+/g, '_')}_Audio_Master_VIP.mp3`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
        } catch (e) {
            alert("Lỗi tạo file âm thanh MP3");
        }
    };

    const handleDownloadWav = () => {
        if (collectedAudioBuffersRef.current.length === 0) {
            alert("Vui lòng bấm 'Phát' để nghe trước khi tải file WAV!");
            return;
        }
        try {
            const blob = createWavBlob(collectedAudioBuffersRef.current, 24000);
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `${appName.replace(/\s+/g, '_')}_Audio_Master_VIP.wav`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
        } catch (e) {
            alert("Lỗi tạo file âm thanh WAV");
        }
    };

    return (
        <div className={`relative w-full bg-black/90 border-2 border-cyan-500/50 rounded-2xl p-4 md:p-6 flex flex-col gap-4 overflow-hidden group shadow-[0_0_30px_rgba(6,182,212,0.2)] hover:shadow-[0_0_50px_rgba(6,182,212,0.4)] transition-all ${isLoading ? 'opacity-90' : ''}`}>
            {/* Background Effects */}
            <div className="absolute inset-0 bg-gradient-to-r from-cyan-900/20 via-transparent to-blue-900/20 pointer-events-none"></div>
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-cyan-500 to-transparent opacity-50"></div>

            <div className="flex items-center gap-4 md:gap-6 relative z-10">
                {/* Play/Pause Button - SUPER SIZED */}
                <div onClick={handleTogglePlay} className={`relative w-16 h-16 md:w-20 md:h-20 shrink-0 rounded-full flex items-center justify-center shadow-[0_0_30px_cyan] transition-all cursor-pointer hover:scale-105 active:scale-95 ${isPlaying ? 'bg-gradient-to-br from-red-600 to-pink-600 animate-pulse' : 'bg-gradient-to-br from-cyan-600 to-blue-600'}`}>
                    {isLoading ? (
                        <div className="w-8 h-8 md:w-10 md:h-10 border-4 border-white border-t-transparent rounded-full animate-spin"></div>
                    ) : isPlaying ? (
                        <Pause className="w-8 h-8 md:w-10 md:h-10 text-white fill-white" />
                    ) : (
                        <Play className="w-8 h-8 md:w-10 md:h-10 text-white fill-white pl-1" />
                    )}
                </div>

                <div className="flex-grow flex flex-col gap-2 overflow-hidden">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
                        <span className="text-xs md:text-sm font-black font-mono text-cyan-300 uppercase tracking-widest truncate flex items-center gap-2">
                            {isPlaying ? <><Mic2 className="w-4 h-4 animate-bounce text-cyan-400" /> {statusMessage}</> : "GIỌNG NỮ KORE 23 TUỔI • MIỀN TÂY NGỌT NGÀO (MP3 & WAV HD)"}
                        </span>
                        
                        {/* Download Audio Buttons - MP3 & WAV */}
                        {collectedAudioBuffersRef.current.length > 0 && (
                            <div className="flex items-center gap-2 self-start md:self-auto flex-wrap">
                                <div onClick={handleDownloadMp3} className="flex items-center gap-2 cursor-pointer hover:bg-emerald-500/20 text-emerald-300 transition-colors bg-emerald-950/40 px-3 py-1.5 rounded-lg border border-emerald-500/40 hover:border-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.3)]">
                                    <Download className="w-4 h-4" />
                                    <span className="text-[10px] md:text-xs font-bold uppercase tracking-wider">TẢI MP3 (CHUẨN HD)</span>
                                </div>
                                <div onClick={handleDownloadWav} className="flex items-center gap-2 cursor-pointer hover:bg-cyan-500/20 text-cyan-300 transition-colors bg-cyan-950/40 px-3 py-1.5 rounded-lg border border-cyan-500/40 hover:border-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.3)]">
                                    <Download className="w-4 h-4" />
                                    <span className="text-[10px] md:text-xs font-bold uppercase tracking-wider">TẢI WAV</span>
                                </div>
                            </div>
                        )}
                    </div>
                    
                    {/* Visualizer Bar */}
                    <div className="w-full h-2 md:h-3 bg-gray-900 rounded-full overflow-hidden relative border border-white/5">
                        <div className="h-full bg-gradient-to-r from-cyan-400 via-blue-500 to-purple-500 relative transition-all duration-300 ease-linear shadow-[0_0_15px_cyan]" style={{ width: `${progress}%` }}></div>
                    </div>
                    
                    <div className="flex justify-between text-[10px] md:text-xs text-gray-400 font-mono">
                        <span>{isPlaying ? `Đang đọc phần ${currentChunkIndexRef.current + 1}/${chunksRef.current.length}` : (progress > 0 && progress < 100) ? "Đã tạm dừng" : "Chạm để nghe ngay"}</span>
                        <span className="text-cyan-400 font-bold">{Math.round(progress)}%</span>
                    </div>
                </div>
            </div>
        </div>
    );
};

const QuantumLoader = () => (
    <div className="flex flex-col items-center justify-center gap-8 py-20">
        <div className="relative w-32 h-32 md:w-48 md:h-48">
            <div className="absolute inset-0 rounded-full border-4 border-pink-500/20 animate-ping"></div>
            <div className="absolute inset-0 rounded-full border-t-4 border-pink-500 animate-spin"></div>
            <div className="absolute inset-4 rounded-full border-r-4 border-cyan-500 animate-spin-slow"></div>
            <div className="absolute inset-8 rounded-full border-b-4 border-purple-500 animate-reverse-spin"></div>
            <div className="absolute inset-0 flex items-center justify-center">
                <BrainCircuit className="w-12 h-12 md:w-20 md:h-20 text-white animate-pulse" />
            </div>
        </div>
        <div className="text-center space-y-4">
            <h3 className="text-2xl md:text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-white to-pink-500 uppercase tracking-[0.3em] animate-pulse">
                KÍCH HOẠT TRÍ TUỆ QUANTUM
            </h3>
            <div className="w-64 md:w-96 h-2 bg-white/10 rounded-full overflow-hidden mx-auto border border-white/5">
                <div className="h-full bg-gradient-to-r from-cyan-500 via-purple-500 to-pink-500 animate-quantum-progress"></div>
            </div>
            <p className="text-xs md:text-sm font-mono text-gray-400 uppercase tracking-widest animate-bounce">
                TỐC ĐỘ ÁNH SÁNG X1000 ... ĐANG TRÌNH BÀY NỘI DUNG
            </p>
        </div>
        <style>{`
            @keyframes quantum-progress {
                0% { width: 0%; filter: hue-rotate(0deg); }
                50% { width: 70%; filter: hue-rotate(180deg); }
                100% { width: 100%; filter: hue-rotate(360deg); }
            }
            .animate-quantum-progress {
                animation: quantum-progress 1.5s cubic-bezier(0.4, 0, 0.2, 1) infinite;
            }
            @keyframes reverse-spin {
                from { transform: rotate(360deg); }
                to { transform: rotate(0deg); }
            }
            .animate-reverse-spin {
                animation: reverse-spin 2s linear infinite;
            }
        `}</style>
    </div>
);

export const BlueprintDisplay: React.FC<Props> = React.memo(({ data, onRefresh, onBack, onRestore }) => {
  const [activeTab, setActiveTab] = React.useState<'overview' | 'engine'>(() => {
    const saved = localStorage.getItem('app_activeTab');
    return (saved as 'overview' | 'engine') || 'overview';
  });
  const [collapsedFieldIds, setCollapsedFieldIds] = React.useState<Set<string>>(() => {
    const saved = localStorage.getItem('app_collapsedFieldIds');
    return saved ? new Set(JSON.parse(saved)) : new Set();
  });
  
  // NEW: State for Hierarchical Niche Management
  const [activeNicheIndex, setActiveNicheIndex] = useState<number | null>(() => {
    const saved = localStorage.getItem('app_activeNicheIndex');
    return saved ? JSON.parse(saved) : null;
  }); // NULL = No Selection by Default
  const [activeConcept, setActiveConcept] = useState<string | null>(() => {
    return localStorage.getItem('app_activeConcept') || null;
  });
  
  const [customQuery, setCustomQuery] = useState(() => {
    return localStorage.getItem('app_customQuery') || "";
  });
  const [isAskingCustom, setIsAskingCustom] = useState(false);

  // Image Generation Simulation State
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [isImageGenLocked, setIsImageGenLocked] = useState(true); // DEFAULT LOCKED
  const [generatedImages, setGeneratedImages] = useState<string[]>(() => {
    const saved = localStorage.getItem('app_generatedImages');
    return saved ? JSON.parse(saved) : [];
  });
  const [selectedRatio, setSelectedRatio] = useState<string>(() => {
    return localStorage.getItem('app_selectedRatio') || "1:1";
  }); // Default Aspect Ratio
  const [selectedCount, setSelectedCount] = useState<number>(() => {
    return parseInt(localStorage.getItem('app_selectedCount') || "1");
  }); // Default Image Count

  // Video Conversion Omni Flash 10s State
  const [convertingVideoMap, setConvertingVideoMap] = useState<Record<number, boolean>>({});
  const [videoProgressMap, setVideoProgressMap] = useState<Record<number, number>>({});
  const [generatedVideoMap, setGeneratedVideoMap] = useState<Record<number, string>>({});

  const handleConvertImageToVideo = async (imgUrl: string, idx: number) => {
    if (convertingVideoMap[idx]) return;
    setConvertingVideoMap(prev => ({ ...prev, [idx]: true }));
    setVideoProgressMap(prev => ({ ...prev, [idx]: 0 }));
    
    try {
      const videoUrl = await create10sOmniFlashVideo(imgUrl, (percent) => {
        setVideoProgressMap(prev => ({ ...prev, [idx]: percent }));
      });
      setGeneratedVideoMap(prev => ({ ...prev, [idx]: videoUrl }));
    } catch (err: any) {
      alert("Lỗi dựng Video Omni Flash 10s: " + (err.message || err));
    } finally {
      setConvertingVideoMap(prev => ({ ...prev, [idx]: false }));
    }
  };

  // Content Generation Simulation State
  const [isGeneratingContent, setIsGeneratingContent] = useState(false);
  const [generatedContent, setGeneratedContent] = useState<string | null>(() => {
    return localStorage.getItem('app_generatedContent') || null;
  });

  const [currentViewData, setCurrentViewData] = React.useState<AppBlueprint>(() => {
    const saved = localStorage.getItem('app_currentViewData');
    return saved ? JSON.parse(saved) : data;
  });

  const [fieldValues, setFieldValues] = useState<Record<string, string>>({});
  const audioContextRef = useRef<AudioContext | null>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to result area when generation starts or content updates
  useEffect(() => {
    if (isGeneratingContent && resultRef.current) {
        resultRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [isGeneratingContent, generatedContent]);

  const [history, setHistory] = React.useState<AppBlueprint[]>([]);
  const [showHistory, setShowHistory] = React.useState(false);

  // --- MESSAGE LISTENER FOR IFRAME (GENERATE CONTENT/IMAGE) ---
  useEffect(() => {
      const handleMessage = (event: MessageEvent) => {
          if (event.data?.type === 'GENERATE_CONTENT') {
              handleGenerateContent(event.data.data);
          } else if (event.data?.type === 'GENERATE_IMAGE') {
              handleGenerateImage(event.data.data);
          }
      };

      window.addEventListener('message', handleMessage);
      return () => window.removeEventListener('message', handleMessage);
  }, [currentViewData, fieldValues, customQuery]);

  const [showWebsitePreview, setShowWebsitePreview] = useState(false);

  useEffect(() => {
    // AUTO-LAUNCH APP UI IF PRESENT (USER REQUEST: RUN IMMEDIATELY)
    if (currentViewData.index_html_code && !showWebsitePreview) {
        setShowWebsitePreview(true);
    }
  }, [currentViewData.index_html_code]);

  // PERSIST STATE
  useEffect(() => {
    localStorage.setItem('app_activeTab', activeTab);
  }, [activeTab]);

  useEffect(() => {
    localStorage.setItem('app_collapsedFieldIds', JSON.stringify(Array.from(collapsedFieldIds)));
  }, [collapsedFieldIds]);

  useEffect(() => {
    localStorage.setItem('app_activeNicheIndex', JSON.stringify(activeNicheIndex));
  }, [activeNicheIndex]);

  useEffect(() => {
    if (activeConcept) {
      localStorage.setItem('app_activeConcept', activeConcept);
    } else {
      localStorage.removeItem('app_activeConcept');
    }
  }, [activeConcept]);

  useEffect(() => {
    if (generatedImages.length > 0) {
      localStorage.setItem('app_generatedImages', JSON.stringify(generatedImages));
    } else {
      localStorage.removeItem('app_generatedImages');
    }
  }, [generatedImages]);

  useEffect(() => {
    if (generatedContent) {
      localStorage.setItem('app_generatedContent', generatedContent);
    } else {
      localStorage.removeItem('app_generatedContent');
    }
  }, [generatedContent]);

  useEffect(() => {
    localStorage.setItem('app_selectedRatio', selectedRatio);
  }, [selectedRatio]);

  useEffect(() => {
    localStorage.setItem('app_selectedCount', selectedCount.toString());
  }, [selectedCount]);

  useEffect(() => {
    localStorage.setItem('app_customQuery', customQuery);
  }, [customQuery]);

  useEffect(() => {
    localStorage.setItem('app_currentViewData', JSON.stringify(currentViewData));
  }, [currentViewData]);

  const contentRef = useRef<HTMLDivElement>(null);

  const appTypeStr = currentViewData.summary?.app_type?.toLowerCase() || '';
  const isImageApp = appTypeStr.includes('image') || appTypeStr.includes('ảnh');
  const isWebsiteApp = appTypeStr.includes('website') || appTypeStr.includes('web');
  const isContentApp = appTypeStr.includes('content') || appTypeStr.includes('nội dung') || (!isImageApp && !isWebsiteApp);

  const neonColor = isImageApp ? 'amber' : (isContentApp ? 'emerald' : 'special');

  const colorfulTitleStyle = {
    background: 'linear-gradient(to right, #ef4444, #ec4899, #3b82f6, #f59e0b, #a855f7)',
    backgroundSize: '300% auto',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
    textShadow: '0 0 20px rgba(255,255,255,0.5)',
    animation: 'gradient-x 2s linear infinite'
  };

  useEffect(() => {
      const savedHistory = localStorage.getItem('app_blueprint_history_v2');
      if (savedHistory) {
          try { setHistory(JSON.parse(savedHistory)); } catch (e) {}
      }
  }, []);

  const prevDataRef = useRef<AppBlueprint | null>(data);

  useEffect(() => {
      if (data && data.summary.app_name && data.summary.app_name !== "App Đang Tạo...") {
          setHistory(prev => {
              if (prev.length > 0 && prev[0].summary.app_name === data.summary.app_name) return prev;
              const newHistory = [data, ...prev].slice(0, 50);
              localStorage.setItem('app_blueprint_history_v2', JSON.stringify(newHistory));
              return newHistory;
          });
          
          // Only reset state if this is a genuinely new data object (not just a re-render or mount)
          if (prevDataRef.current !== data && JSON.stringify(prevDataRef.current) !== JSON.stringify(data)) {
              setCurrentViewData(data);
              
              // AUTO-SELECT SINGLE NICHE LOGIC (Hide Grid, Show Concepts Directly)
              if (data.app_niches && data.app_niches.length === 1) {
                  setActiveNicheIndex(0); // Auto-select index 0
                  setActiveConcept(null);
              } else {
                  setActiveNicheIndex(null); 
                  setActiveConcept(null);
              }
          }
          prevDataRef.current = data;
      }
  }, [data]);

  const toggleField = (id: string) => {
    const newSet = new Set(collapsedFieldIds);
    if (newSet.has(id)) newSet.delete(id);
    else newSet.add(id);
    setCollapsedFieldIds(newSet);
  };

  const toggleAllFields = (collapse: boolean) => {
    if (collapse) {
      const allIds = new Set((currentViewData.fields || []).map(f => f.id));
      setCollapsedFieldIds(allIds);
    } else {
      setCollapsedFieldIds(new Set());
    }
  };
  
  const handleCustomAsk = () => {
      if (!customQuery.trim() || !onRefresh) return;
      setIsAskingCustom(true);
      
      const enhancedPrompt = `
      HỆ THỐNG NHẬN LỆNH TỪ KHU VỰC "HỎI ĐÁP TỰ DO & SÁNG TẠO VÔ CỰC" (SUPER CHAT):
      
      YÊU CẦU ĐẶC BIỆT CỦA NGƯỜI DÙNG: "${customQuery}"
      
      CHỈ THỊ THỰC THI NGAY LẬP TỨC:
      1. Đóng vai CHUYÊN GIA BẬC THẦY (Master Expert).
      2. Trả lời/Xử lý chính xác yêu cầu trên dựa trên bối cảnh của App hiện tại là "${currentViewData.summary?.app_name || 'App'}".
      3. Nếu là câu hỏi, hãy trả lời sâu sắc, uyên bác. Nếu là yêu cầu viết nội dung, hãy viết hay nhất có thể.
      4. GIỮ NGUYÊN cấu trúc JSON của App hiện tại, CHỈ THAY ĐỔI phần nội dung (Use Cases, Features, Loop Logic) để phản hồi câu hỏi này.
      5. Văn phong: Giữ vững phong thái CHUYÊN GIA BẬC THẦY, nhưng vẫn giữ quy tắc "Không viết tắt" để hệ thống Voice đọc mượt.
      6. NẾU LÀ WEBSITE: Hãy tạo ra trải nghiệm 5D CINEMATIC SIÊU CẤP với GSAP, Framer Motion, Three.js. Bao gồm các hiệu ứng: liquid morph, page tear, 3D camera fly-through, zoom, warp, light flash, glitch, blur-to-sharp. Sử dụng hệ màu Purple, Red, Pink, Blue, Yellow, Gray, White, Black với hiệu ứng Neon phát sáng.
      `;
      
      onRefresh(enhancedPrompt);
  };

  const handleGenerateImage = async (formData?: any) => {
      // 1. CHỐNG DOUBLE CLICK & KIỂM TRA TRẠNG THÁI
      if (isGeneratingImage) return;
      
      // 2. LẤY API KEY THEO THỨ TỰ ƯU TIÊN
      const API_KEY = 
        (window as any).GEMINI_API_KEY || 
        (window.parent as any)?.GEMINI_API_KEY || 
        (window.top as any)?.GEMINI_API_KEY || 
        new URLSearchParams(window.location.search).get("key") || 
        "";

      if (!API_KEY || API_KEY.length < 10) {
          alert("⚠️ KHÔNG TÌM THẤY API KEY HỢP LỆ! VUI LÒNG KIỂM TRA CÀI ĐẶT.");
          return;
      }

      setIsGeneratingImage(true);
      setGeneratedImages([]);
      setGeneratedVideoMap({});
      
      try {
          const countFromForm = parseInt(formData?.image_count || fieldValues?.image_count || "");
          const totalToGenerate = (!isNaN(countFromForm) && countFromForm > 0)
              ? countFromForm
              : (selectedCount > 0 ? selectedCount : 1);
          
          const generationPromises = Array.from({ length: totalToGenerate }).map(async (_, index) => {
              // Add variation to prompt for multiple independent single images
              const variationSuffix = totalToGenerate > 1 
                  ? ` (Bức ảnh độc lập tấm thứ ${index + 1}/${totalToGenerate}: góc máy chụp độc đáo khác biệt, kiểu dáng và ánh sáng nghệ thuật riêng biệt, 01 tấm chân dung duy nhất độc lập, KHÔNG ghép ô KHÔNG lưới grid)` 
                  : " (01 tấm chân dung độc lập duy nhất, KHÔNG ghép ô KHÔNG lưới grid)";
              const enhancedSystemPrompt = currentNiche 
                  ? `CHỦ ĐỀ: ${currentNiche.name}${variationSuffix}\n${currentViewData.engine?.system_prompt || ''}`
                  : `${currentViewData.engine?.system_prompt || ''}${variationSuffix}`;

              const finalFieldValues = { 
                  ...fieldValues, 
                  ...(formData || {}),
                  aspect_ratio: selectedRatio,
                  image_count: "1" // Enforce strictly 1 independent single image per API generation call
              };

              return await generateImage(
                  enhancedSystemPrompt,
                  currentViewData.engine?.user_prompt_template || '',
                  finalFieldValues,
                  currentViewData.summary?.app_name || 'App'
              );
          });

          const imageUrls = await Promise.all(generationPromises);
          const validUrls = imageUrls.filter(Boolean);
          
          setGeneratedImages(validUrls);
          if (validUrls.length > 0) {
              setGeneratedContent(validUrls[0]); // Legacy compatibility for content result check
              localStorage.setItem('app_generatedImages', JSON.stringify(validUrls));
              localStorage.setItem('app_generatedContent', validUrls[0]);

              // Send back to iframe
              const iframes = document.querySelectorAll('iframe');
              iframes.forEach(iframe => {
                  iframe.contentWindow?.postMessage({ type: 'IMAGE_GENERATED', image_urls: validUrls }, '*');
              });
          }
      } catch (e: any) {
          alert("Lỗi tạo ảnh: " + e.message);
      } finally {
          setIsGeneratingImage(false);
      }
  };

  const handleGenerateContent = async (formData?: any) => {
      if (isGeneratingContent) return; // ANTI DOUBLE CLICK
      // Initialize AudioContext on user gesture
      if (!audioContextRef.current) {
          const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
          audioContextRef.current = new AudioContextClass({ sampleRate: 24000 });
      }
      if (audioContextRef.current.state === 'suspended') {
          audioContextRef.current.resume();
      }

      setIsGeneratingContent(true);
      setGeneratedContent(""); // Start with empty string for streaming
      
      console.log("DEBUG: Generate Content Start", { fieldValues, currentViewData });

      try {
          // Merge fieldValues with formData if provided
          const finalFieldValues = formData ? { ...fieldValues, ...formData } : fieldValues;
          const finalCustomQuery = formData?.user_prompt || customQuery;

          console.log("DEBUG: Calling generateContentStream", { finalFieldValues, finalCustomQuery });

          let fullContent = "";
          await generateContentStream(
              currentNiche ? (`CHỦ ĐỀ: ${currentNiche.name}\n` + (currentViewData.engine?.system_prompt || '')) : (currentViewData.engine?.system_prompt || ''),
              currentViewData.engine?.user_prompt_template || '',
              { ...finalFieldValues, user_prompt: finalCustomQuery },
              currentViewData.summary?.app_name || 'App',
              (chunk) => {
                  fullContent += chunk;
                  setGeneratedContent(fullContent);
              }
          );
          
          console.log("DEBUG: Generate Content Success", { fullLength: fullContent.length });
          
          localStorage.setItem('app_generatedContent', fullContent);

          // PERMANENT HISTORY UPDATE: Save generated content into history
          const updatedData = { ...currentViewData, generatedContent: fullContent };
          setCurrentViewData(updatedData);
          setHistory(prev => {
              const newHistory = [updatedData, ...prev.filter(h => h.summary.app_name !== updatedData.summary.app_name)].slice(0, 50);
              localStorage.setItem('app_blueprint_history_v2', JSON.stringify(newHistory));
              return newHistory;
          });

          // Send back to iframe if it was triggered from there
          const iframes = document.querySelectorAll('iframe');
          iframes.forEach(iframe => {
              iframe.contentWindow?.postMessage({ type: 'CONTENT_GENERATED', content: fullContent }, '*');
          });
      } catch (e: any) {
          console.error("DEBUG: Generate Content Error:", e);
          alert("Lỗi tạo nội dung: " + e.message);
      } finally {
          setIsGeneratingContent(false);
      }
  };

  const handleDownloadDocx = () => {
    try {
        const title = currentViewData.summary?.app_name || "Untitled";
        const slogan = currentViewData.summary?.app_slogan || "";
        
        // If we have real generated content, use it. Otherwise use the blueprint summary.
        let contentHtml = "";
        if (generatedContent) {
            // Simple Markdown to HTML conversion for Word
            contentHtml = generatedContent
                .replace(/^# (.*$)/gim, '<h1>$1</h1>')
                .replace(/^## (.*$)/gim, '<h2>$1</h2>')
                .replace(/^### (.*$)/gim, '<h3>$1</h3>')
                .replace(/^\> (.*$)/gim, '<blockquote>$1</blockquote>')
                .replace(/\*\*(.*)\*\*/gim, '<strong>$1</strong>')
                .replace(/\*(.*)\*/gim, '<em>$1</em>')
                .replace(/\n/gim, '<br/>');
        } else {
            const intro = (currentViewData.features?.essential || []).join('<br/>') || "";
            const details = (currentViewData.use_cases || []).map((uc, i) => 
                `<p style="margin-bottom: 10px; font-size: 14pt;"><strong>${i+1}.</strong> ${uc}</p>`
            ).join('');
            const advice = currentViewData.engine?.loop_logic || "Chúc bạn thành công!";
            
            contentHtml = `
                <h2>TỔNG QUAN CHIẾN LƯỢC</h2>
                <div class="box">${intro}</div>
                <h2>NỘI DUNG CHI TIẾT</h2>
                ${details}
                <div class="advice">LỜI KHUYÊN TỪ CHUYÊN GIA:<br/>"${advice}"</div>
            `;
        }

        const fullHtml = `
        <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
        <head>
            <meta charset='utf-8'>
            <title>${title}</title>
            <style>
                body { font-family: 'Arial', sans-serif; font-size: 12pt; line-height: 1.5; background-color: #ffffff; color: #000000; }
                h1 { color: #2E86C1; font-size: 24pt; text-align: center; text-transform: uppercase; border-bottom: 2px solid #2E86C1; padding-bottom: 10px; margin-bottom: 20px; }
                h2 { color: #884EA0; font-size: 18pt; margin-top: 20px; border-bottom: 1px solid #884EA0; padding-bottom: 5px; }
                h3 { color: #1E8449; font-size: 14pt; margin-top: 15px; }
                blockquote { border-left: 4px solid #ccc; padding-left: 15px; font-style: italic; color: #555; margin: 20px 0; }
                .slogan { font-size: 14pt; font-style: italic; text-align: center; color: #555; margin-bottom: 30px; border-top: 1px solid #ccc; border-bottom: 1px solid #ccc; padding: 10px; }
                .box { background-color: #f9f9f9; border: 1px solid #ddd; padding: 15px; border-radius: 5px; margin-bottom: 20px; }
                .advice { background-color: #FEF9E7; border: 2px solid #F1C40F; padding: 20px; text-align: center; margin-top: 40px; font-weight: bold; font-size: 16pt; color: #D35400; border-radius: 10px; }
            </style>
        </head>
        <body>
            <h1>${title}</h1>
            <div class="slogan">"${slogan}"</div>
            ${contentHtml}
            <br/>
            <p style="text-align: center; color: #999; font-size: 10pt;">Generated by Thien Master AI - 2026 Edition</p>
        </body>
        </html>
        `;

        const blob = new Blob(['\ufeff', fullHtml], { type: 'application/msword' });
        const url = URL.createObjectURL(blob);
        
        const link = document.createElement("a");
        link.href = url;
        link.download = `${title.replace(/\s+/g, '_')}_Content_Vip.doc`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    } catch (e: any) {
        alert("Lỗi tải file: " + e.message);
    }
  };

  const handleDownloadIndexHtml = () => {
    const code = currentViewData.index_html_code || currentViewData.html_body_content;
    if (!code) {
        alert("Không tìm thấy mã nguồn website.");
        return;
    }
    const blob = new Blob([code], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${(currentViewData.summary?.app_name || 'App').replace(/\s+/g, '_')}_3D_Web.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleConceptClick = (concept: string) => {
      setActiveConcept(concept);
      // Auto-update the prompt text to reflect the selection - Keeping it clean as requested
      setCustomQuery(prev => {
          // Remove old selection text if exists
          const cleanPrev = prev.replace(/\[CHỦ ĐỀ: .*\]\n/, "");
          const prefix = `[CHỦ ĐỀ: ${concept}]\n`;
          return prefix + cleanPrev;
      });
  };

  const fields = currentViewData.fields || [];
  const allCollapsed = fields.length > 0 && collapsedFieldIds.size === fields.length;
  
  const superChatField = fields.find(f => f.id === 'super_chat_ai');
  const promptFields = fields.filter(f => f.id === 'user_prompt' || (f.label.toLowerCase().includes('prompt') && f.id !== 'super_chat_ai'));
  // Special Extraction for Image Apps: Reference Image and Ratio/Count
  const uploadField = fields.find(f => f.id === 'reference_image');
  const techSpecsFields = fields.filter(f => f.id === 'aspect_ratio' || f.id === 'image_count');
  
  // Remaining fields (Filtering out all the special extracted ones)
  // FILTER OUT ANY API KEY FIELDS THAT MIGHT HAVE SLIPPED THROUGH
  const suggestionFields = fields.filter(f => 
    f.id !== 'user_prompt' && 
    f.id !== 'super_chat_ai' && 
    !f.label.toLowerCase().includes('prompt') &&
    f.id !== 'reference_image' &&
    f.id !== 'aspect_ratio' &&
    f.id !== 'image_count' &&
    !f.id.includes('api') && !f.id.includes('key') && !f.id.includes('token') && !f.id.includes('secret') // SAFETY FILTER
  );

  const handleRestore = (oldData: AppBlueprint) => {
      setCurrentViewData(oldData);
      if (onRestore) onRestore(oldData);
      setShowHistory(false);
  };
  
  // --- FULL TEXT CONSTRUCTION FOR VOICE (READ EVERYTHING) ---
  const fullTextContent = `
    ${currentViewData.summary?.app_name || ''}. 
    ${currentViewData.summary?.app_slogan || ''}. 
    
    PHẦN 1: TỔNG QUAN CHIẾN LƯỢC.
    ${(currentViewData.features?.essential || []).join('. ')}. 
    
    PHẦN 2: NỘI DUNG CHI TIẾT.
    ${(currentViewData.use_cases || []).map((uc, i) => `Mục ${i+1}: ${uc}`).join('. ')}. 
    
    LỜI KHUYÊN TỪ CHUYÊN GIA.
    ${currentViewData.engine?.loop_logic || ''}
  `.replace(/\s+/g, ' ').trim();

  // --- NEW: DETERMINE IF WE HAVE HIERARCHICAL NICHES OR FLAT LIST ---
  const hasAppNiches = currentViewData.app_niches && currentViewData.app_niches.length > 0;
  const hasFlatSuggestions = currentViewData.niche_suggestions && currentViewData.niche_suggestions.length > 0;

  // Active Niche Data (Safe Access) - ONLY IF SELECTED
  // USE OPTIONAL CHAINING AND FALLBACK TO NULL IF INDEX IS INVALID OR ARRAY IS EMPTY
  const currentNiche = (hasAppNiches && activeNicheIndex !== null && currentViewData.app_niches) 
                       ? currentViewData.app_niches[activeNicheIndex] 
                       : null;

  // --- FIELD LOGIC: ALWAYS SHOW GLOBAL FIELDS (SPECIFIC FIELDS REMOVED AS REQUESTED) ---
  const fieldsToRender = suggestionFields;

  // Helper to determine aspect ratio CSS class
  const getAspectRatioClass = (ratioString: string) => {
      if (ratioString.includes("9:16")) return "aspect-[9/16]";
      if (ratioString.includes("16:9")) return "aspect-[16/9]";
      if (ratioString.includes("1:1")) return "aspect-square";
      if (ratioString.includes("4:3")) return "aspect-[4/3]";
      if (ratioString.includes("3:4")) return "aspect-[3/4]";
      return "aspect-[9/16]"; // Default
  };

  return (
    <div className={`w-full ${isImageApp ? 'max-w-full px-2 md:px-4' : 'max-w-[1600px] px-2 md:px-6'} mx-auto space-y-10 md:space-y-16 animate-fadeIn pb-32 md:pb-64 min-h-screen relative`}>
      
      {/* FLOATING STICKY RETURN TO HOME BUTTON IN SPACE INTERFACE */}
      {onBack && (
        <button
          onClick={onBack}
          className="fixed bottom-6 left-6 z-[120] px-5 py-3 md:px-7 md:py-4 rounded-full bg-gradient-to-r from-purple-700 via-pink-600 to-cyan-600 p-[2px] shadow-[0_0_35px_rgba(168,85,247,0.8)] hover:scale-110 active:scale-95 transition-all duration-300 group cursor-pointer animate-pulse"
          title="Quay về Trang Chủ trang web"
        >
          <div className="px-4 py-2.5 md:px-5 md:py-3 rounded-full bg-black flex items-center gap-2 md:gap-3 text-white font-black text-xs md:text-sm uppercase tracking-widest">
            <Home className="w-4 h-4 md:w-5 md:h-5 text-purple-400 group-hover:rotate-12 transition-transform" />
            <span className="text-purple-200 font-mono">QUAY VỀ TRANG CHỦ</span>
          </div>
        </button>
      )}

      {/* HEADER (EXPANDED TO ~45% SCREEN HEIGHT FOR LUXURY FEEL) - ENHANCED VISUALS */}
      <NeonBorder color={neonColor} className="min-h-[30vh] md:min-h-[45vh] mt-6 md:mt-10 flex items-center justify-center relative w-full overflow-hidden" glowIntensity="high">
         {/* 3D VFX MOVING SPACE BACKGROUND */}
         <div className="absolute inset-0 z-0">
            <div className={`absolute inset-0 bg-gradient-to-br ${isImageApp ? 'from-amber-900/40 via-black to-yellow-900/40' : 'from-cyan-900/40 via-black to-pink-900/40'} animate-pulse`}></div>
            <div className="absolute inset-0 opacity-30 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] mix-blend-overlay"></div>
            {/* Moving stars/particles effect */}
            <div className="absolute inset-0" style={{ backgroundImage: 'radial-gradient(circle, #ffffff 1px, transparent 1px)', backgroundSize: '50px 50px', animation: 'moveBackground 20s linear infinite', opacity: 0.15 }}></div>
            <div className="absolute inset-0" style={{ backgroundImage: 'radial-gradient(circle, #ffffff 1px, transparent 1px)', backgroundSize: '100px 100px', animation: 'moveBackground 40s linear infinite', opacity: 0.1 }}></div>
         </div>
         <style>{`
            @keyframes moveBackground {
              0% { background-position: 0 0; }
              100% { background-position: 1000px 1000px; }
            }
         `}</style>
         
         <div className="relative z-10 flex flex-col items-center justify-center text-center p-4 md:p-12 gap-4 md:gap-6 max-w-7xl">
            {onBack && (
              <button
                onClick={onBack}
                className="px-6 py-2.5 md:px-8 md:py-3.5 rounded-full bg-gradient-to-r from-cyan-500 via-purple-600 to-pink-500 p-[2px] shadow-[0_0_35px_rgba(168,85,247,0.8)] hover:scale-105 active:scale-95 transition-transform duration-300 group cursor-pointer mb-2"
                title="Quay về Trang Chủ"
              >
                <div className="px-6 py-2.5 rounded-full bg-black flex items-center gap-2 md:gap-3 text-white font-black text-xs md:text-base uppercase tracking-widest">
                  <ArrowLeft className="w-4 h-4 md:w-5 md:h-5 text-cyan-400 group-hover:-translate-x-1 transition-transform" />
                  <span>🏠 QUAY VỀ TRANG CHỦ BAN ĐẦU</span>
                </div>
              </button>
            )}
            <div className={`inline-flex items-center gap-2 px-6 md:px-10 py-2 md:py-4 text-xs md:text-base font-black tracking-[0.2em] md:tracking-[0.4em] text-black rounded-full font-mono uppercase animate-pulse shadow-[0_0_40px_currentColor] scale-90 md:scale-110 ${isImageApp ? 'bg-gradient-to-r from-amber-400 to-yellow-600' : 'bg-gradient-to-r from-cyan-300 via-blue-400 to-pink-500'}`}>
              <Sparkles className="w-4 h-4 md:w-5 md:h-5" /> THIỆN MASTER AI EDITION 2026
            </div>
            {/* SUPER FLASHY TITLE - RESPONSIVE SIZE (INCREASED BY 20%) */}
            <h1 className="text-4xl md:text-6xl lg:text-[7.2rem] font-black leading-none uppercase tracking-tighter hover:scale-105 transition-transform duration-500 drop-shadow-[0_10px_60px_rgba(255,255,255,0.5)]" style={colorfulTitleStyle}>
              {currentViewData.summary?.app_name || 'App'}
            </h1>
            {/* SLOGAN SMALLER AS REQUESTED - RESPONSIVE */}
            <p className="text-xs md:text-xl lg:text-2xl text-gray-300 italic font-light font-serif tracking-wide drop-shadow-md leading-relaxed px-2 md:px-4 animate-pulse mt-2 md:mt-4 opacity-80 max-w-4xl">
              "{currentViewData.summary?.app_slogan || ''}"
            </p>
         </div>
      </NeonBorder>

      {/* Tabs */}
      <div className="flex justify-center gap-8 md:gap-16 border-b border-gray-800 px-4 overflow-x-auto">
        <button onClick={() => setActiveTab('overview')} className={`pb-3 md:pb-4 text-sm md:text-lg font-bold uppercase tracking-widest transition-all relative shrink-0 ${activeTab === 'overview' ? 'text-amber-400' : 'text-gray-500 hover:text-gray-300'}`}>THIẾT KẾ & TÍNH NĂNG{activeTab === 'overview' && <div className="absolute bottom-0 left-0 w-full h-1 bg-amber-400 shadow-[0_0_20px_#fbbf24]"></div>}</button>
        <button onClick={() => setActiveTab('engine')} className={`pb-3 md:pb-4 text-sm md:text-lg font-bold uppercase tracking-widest transition-all relative shrink-0 ${activeTab === 'engine' ? 'text-cyan-400' : 'text-gray-500 hover:text-gray-300'}`}>LÕI HỆ THỐNG (ENGINE){activeTab === 'engine' && <div className="absolute bottom-0 left-0 w-full h-1 bg-gradient-to-r from-cyan-400 to-pink-500 shadow-[0_0_20px_#22d3ee]"></div>}</button>
      </div>

      {activeTab === 'overview' && (
        <>
            {/* --- SECTION 0: CHỦ ĐỀ CHÍNH (MAIN TOPICS) --- */}
            {isContentApp && currentViewData.idea_titles && currentViewData.idea_titles.length > 1 && (
                <div className="mb-10 md:mb-16 animate-fadeInUp">
                    <div className="flex items-center gap-4 mb-6 pl-4 border-l-4 border-cyan-500/40">
                        <div className="p-2 rounded-lg bg-cyan-900/30 text-cyan-400">
                            <Zap className="w-6 h-6 md:w-8 md:h-8" />
                        </div>
                        <h3 className="text-lg md:text-2xl font-black uppercase tracking-widest text-white">
                            CHỦ ĐỀ CHÍNH (MAIN TOPICS)
                        </h3>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-8">
                        {currentViewData.idea_titles.map((title, idx) => (
                            <NeonBorder key={idx} dynamicIndex={idx} glowIntensity="high">
                                <div className="p-6 md:p-10 bg-black/80 rounded-[0.9rem] border-0 flex items-center justify-center text-center min-h-[120px] md:min-h-[180px]">
                                    <h4 className="text-xl md:text-4xl font-black uppercase tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-white via-gray-300 to-gray-500 drop-shadow-[0_0_20px_rgba(255,255,255,0.3)]">
                                        {title}
                                    </h4>
                                </div>
                            </NeonBorder>
                        ))}
                    </div>
                </div>
            )}

            {/* --- SECTION 1: UPLOAD IMAGE (MOVED TO TOP - FULL WIDTH - REDUCED HEIGHT) --- */}
            {uploadField && (
                 <div className="mb-8 md:mb-12 animate-fadeInUp">
                     <NeonBorder color="special" glowIntensity="high" className="p-1">
                         {/* REDUCED HEIGHT: h-32 (128px) -> h-20 (80px) approx 35-40% reduction to match title bar */}
                         <div className="w-full p-2 bg-black/90 flex flex-col items-center justify-center gap-2 cursor-pointer group hover:bg-black/80 transition-colors relative overflow-hidden h-[80px]">
                             {/* Background Glow */}
                             <div className="absolute inset-0 bg-gradient-to-r from-red-500/20 via-pink-500/20 to-blue-500/20 opacity-60 group-hover:opacity-100 transition-opacity animate-pulse"></div>
                             
                             {/* Content Centered */}
                             <div className="flex flex-col items-center justify-center gap-1 relative z-10 w-full">
                                <div className="flex gap-4 items-center">
                                    <div className="w-8 h-8 rounded-full bg-gray-900 border-2 border-gray-700 flex items-center justify-center group-hover:scale-110 transition-transform shadow-[0_0_20px_rgba(236,72,153,0.3)]">
                                        <CloudUpload size={16} className="text-gray-500 group-hover:text-pink-400 transition-colors animate-bounce" />
                                    </div>
                                    <div className="text-center">
                                        <h3 className="text-xs md:text-sm font-black uppercase tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-red-400 via-pink-400 to-blue-400 animate-pulse drop-shadow-md">{uploadField.label || "TẢI ẢNH THAM KHẢO"}</h3>
                                        <p className="text-[8px] md:text-[9px] font-mono text-gray-400 mt-0.5 tracking-wider">{uploadField.placeholder || "Kéo thả NHIỀU ẢNH hoặc bấm để chọn file"}</p>
                                    </div>
                                    <div className="w-8 h-8 rounded-full bg-gray-900 border-2 border-gray-700 flex items-center justify-center group-hover:scale-110 transition-transform shadow-[0_0_20px_rgba(236,72,153,0.3)] delay-100">
                                        <Images size={16} className="text-gray-500 group-hover:text-blue-400 transition-colors" />
                                    </div>
                                </div>
                             </div>
                         </div>
                     </NeonBorder>
                 </div>
            )}

            {/* --- SECTION 2: HIERARCHICAL NICHE GRID (LEVEL 1: TOPICS) --- */}
            {/* ONLY SHOW IF THERE ARE > 1 NICHES AND NOT A WEBSITE APP */}
            {!isWebsiteApp && hasAppNiches && currentViewData.app_niches!.length > 1 && (
                <div className="mb-10 md:mb-16 animate-fadeInUp">
                    <div className="flex flex-col md:flex-row items-center justify-between mb-6 gap-4 md:gap-0">
                        <div className="flex items-center gap-4">
                            <div className={`p-3 rounded-xl ${isImageApp ? 'bg-amber-900/30 text-amber-400' : 'bg-cyan-900/30 text-cyan-400'} border border-white/10 shadow-[0_0_20px_rgba(34,211,238,0.3)] animate-pulse`}>
                                <Grid className={`${isImageApp ? 'w-8 h-8' : 'w-6 h-6'} md:w-10 md:h-10`} />
                            </div>
                            <h3 className={`font-black uppercase tracking-widest ${isImageApp ? 'text-amber-500 text-xl md:text-4xl' : 'text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-pink-500 text-lg md:text-3xl'} drop-shadow-[0_0_15px_currentColor]`}>
                                💎 HỆ SINH THÁI NGÁCH CHUYÊN SÂU 💎
                            </h3>
                        </div>
                        {/* DEFAULT / DESELECT BUTTON */}
                        <button 
                            onClick={() => { setActiveNicheIndex(null); setActiveConcept(null); }}
                            className={`w-full md:w-auto px-6 md:px-8 py-2 md:py-3 rounded-xl border font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-all text-sm md:text-lg ${activeNicheIndex === null ? 'bg-white text-black border-white shadow-[0_0_25px_white]' : 'bg-transparent text-gray-500 border-gray-700 hover:border-white hover:text-white hover:shadow-[0_0_20px_rgba(255,255,255,0.2)]'}`}
                        >
                            <X className="w-4 h-4 md:w-5 md:h-5" /> KHÔNG CHỌN (MẶC ĐỊNH)
                        </button>
                    </div>
                    
                    <NeonBorder color="special" glowIntensity="high" className="p-3 md:p-6">
                        <div className={`grid gap-3 md:gap-6 p-1 md:p-2 grid-cols-2 md:grid-cols-5`}>
                            {currentViewData.app_niches?.map((niche, idx) => {
                                const isActive = activeNicheIndex === idx;
                                return (
                                <div 
                                    key={idx} 
                                    onClick={() => { 
                                        setActiveNicheIndex(idx); 
                                        setActiveConcept(null);
                                        setCustomQuery(prev => prev.replace(/\[CHỦ ĐỀ: .*\]\n/, ""));
                                    }}
                                    className={`relative group p-[3px] rounded-2xl overflow-hidden cursor-pointer transition-all duration-300 hover:scale-[1.08] ${isActive ? 'scale-105 shadow-[0_0_70px_rgba(255,255,255,0.6)]' : 'hover:shadow-[0_0_35px_rgba(255,255,255,0.3)]'}`}
                                >
                                    {/* DYNAMIC NEON BORDER COLOR PER NICHE */}
                                    <div className={`absolute inset-[-100%] bg-gradient-to-r ${getNeonColorForIndex(idx)} animate-spin-slow opacity-80 group-hover:opacity-100 transition-opacity`}></div>
                                    
                                    <div className={`relative h-full rounded-[0.9rem] p-4 md:p-8 flex flex-col justify-center items-center text-center gap-2 md:gap-4 border border-white/20 transition-all duration-500 z-10 min-h-[140px] md:min-h-auto ${isActive ? 'bg-black/95 ring-8 ring-white shadow-[0_0_120px_rgba(255,255,255,1)] scale-[1.02]' : 'bg-[#050505]/95 group-hover:bg-[#101010]/95'}`}>
                                        {isActive && <div className="absolute top-4 right-4"><CheckCircle2 className="w-6 h-6 md:w-10 md:h-10 text-cyan-400 animate-bounce drop-shadow-[0_0_30px_rgba(6,182,212,1)]"/></div>}
                                        <div className="text-4xl md:text-7xl drop-shadow-[0_4px_15px_rgba(0,0,0,0.9)] group-hover:scale-110 transition-transform duration-500">
                                            {niche.name.split(' ')[0]} ✨
                                        </div>
                                        {/* INCREASED TEXT CONTRAST & SIZE */}
                                        <div className={`text-sm md:text-2xl font-black leading-tight uppercase tracking-widest drop-shadow-[0_0_10px_rgba(0,0,0,0.5)] ${isActive ? 'text-white' : 'text-gray-300 group-hover:text-white'}`}>
                                            {niche.name.replace(/^[^\s]+\s/, '')}
                                        </div>
                                        {/* NICHE SLOGAN */}
                                        {niche.slogan && (
                                            <div className={`text-[10px] md:text-sm italic font-medium tracking-wide mt-1 ${isActive ? 'text-amber-400 font-bold' : 'text-gray-500 group-hover:text-amber-300'} opacity-90`}>
                                                "💎 {niche.slogan}"
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )})}
                        </div>
                    </NeonBorder>
                </div>
            )}

            {/* --- SECTION 4: DEEP DIVE SUGGESTIONS (LEVEL 3) - MOVED HERE AS REQUESTED --- */}
            {/* ONLY SHOW IF A NICHE IS SELECTED AND HAS DEEP DIVE SUGGESTIONS */}
            {!isWebsiteApp && currentNiche && currentNiche.deep_dive_suggestions && currentNiche.deep_dive_suggestions.length > 0 && (
                <div className="mb-10 md:mb-16 animate-fadeInUp">
                    <div className="flex items-center gap-4 mb-6 pl-4 border-l-4 border-amber-500/40">
                        <div className="p-2 rounded-lg bg-amber-900/30 text-amber-400">
                            <BookOpen className="w-6 h-6 md:w-8 md:h-8" />
                        </div>
                        <h3 className="text-lg md:text-2xl font-black uppercase tracking-widest text-white">
                            GỢI Ý BÀI VIẾT CHUYÊN SÂU (10 CHỦ ĐỀ HOT)
                        </h3>
                    </div>

                    <NeonBorder color="special" glowIntensity="high" className="p-3 md:p-6">
                        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 md:gap-6">
                            {currentNiche.deep_dive_suggestions.map((suggestion, idx) => {
                                const isSelected = customQuery.includes(suggestion);
                                return (
                                    <div 
                                        key={idx}
                                        onClick={() => {
                                            setCustomQuery(prev => {
                                                const cleanPrev = prev.replace(/\[CHỦ ĐỀ CHUYÊN SÂU: .*\]\n/, "");
                                                return `[CHỦ ĐỀ CHUYÊN SÂU: ${suggestion}]\n` + cleanPrev;
                                            });
                                        }}
                                        className={`relative group p-[2px] rounded-xl overflow-hidden cursor-pointer transition-all duration-300 hover:scale-105 h-full ${isSelected ? 'shadow-[0_0_120px_rgba(34,211,238,1)] scale-115 ring-8 ring-cyan-300 z-20' : ''}`}
                                    >
                                        <div className={`absolute inset-[-100%] bg-gradient-to-r ${isSelected ? 'from-cyan-400 via-blue-500 to-purple-600' : 'from-amber-500/40 via-yellow-400/40 to-orange-500/40'} animate-spin-slow opacity-60 group-hover:opacity-100 transition-opacity`}></div>
                                        <div className={`relative h-full rounded-[0.7rem] p-4 md:p-6 flex flex-col items-center justify-center text-center gap-2 z-10 min-h-[120px] ${isSelected ? 'bg-black/95' : 'bg-[#050505]/95 group-hover:bg-[#101010]/95'}`}>
                                            <div className={`text-xs font-mono mb-1 ${isSelected ? 'text-cyan-400 animate-pulse font-black' : 'text-amber-500/60'}`}>#{idx + 1}</div>
                                            <div className={`text-xs md:text-base font-black leading-tight uppercase tracking-wider ${isSelected ? 'text-white drop-shadow-[0_0_40px_rgba(0,255,255,1)] scale-105' : 'text-gray-300 group-hover:text-white'}`}>
                                                {suggestion}
                                            </div>
                                            {isSelected && (
                                                <div className="absolute top-2 right-2">
                                                    <CheckCircle2 className="w-4 h-4 text-cyan-400 animate-bounce shadow-[0_0_10px_cyan]" />
                                                </div>
                                            )}
                                            <div className="absolute bottom-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                                <ArrowUpRight className="w-4 h-4 text-amber-500" />
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </NeonBorder>
                </div>
            )}


            {/* --- SECTION 3: CONCEPTS FOR SELECTED NICHE (LEVEL 2) --- */}
            {/* ONLY SHOW IF A NICHE IS SELECTED AND NOT A WEBSITE APP AND NOT A CONTENT APP */}
            {!isWebsiteApp && !isContentApp && (currentNiche || (hasFlatSuggestions && !hasAppNiches)) && (
                <div className="mb-10 md:mb-16 animate-fadeInUp">
                     <div className="flex items-center gap-4 mb-6 pl-4 border-l-4 border-white/20">
                        <div className={`p-2 rounded-lg ${isImageApp ? 'bg-amber-900/30 text-amber-400' : 'bg-pink-900/30 text-pink-400'}`}>
                            <Aperture className="w-6 h-6 md:w-8 md:h-8" />
                        </div>
                        <h3 className={`text-lg md:text-2xl font-black uppercase tracking-widest text-white`}>
                            {currentNiche ? `CONCEPT THIẾT KẾ ĐỈNH CAO: ${currentNiche.name}` : "CONCEPT THIẾT KẾ ĐỈNH CAO"}
                        </h3>
                    </div>

                    {/* FULL NEON CONCEPTS GRID (5 COLUMNS) */}
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 md:gap-8">
                            {(currentNiche ? (currentNiche.concepts || []) : (currentViewData.niche_suggestions || [])).map((concept, idx) => {
                                const isActive = activeConcept === concept;
                                return (
                                    <div 
                                        key={idx}
                                        onClick={() => handleConceptClick(concept)}
                                        className={`relative group rounded-2xl transition-all duration-500 overflow-hidden cursor-pointer ${isActive ? 'scale-110 z-20' : 'hover:scale-105'}`}
                                    >
                                        {/* HIGH INTENSITY NEON GLOW FOR ACTIVE CONCEPT */}
                                        <div className={`absolute inset-[-100%] bg-gradient-to-r ${getNeonColorForIndex(idx)} animate-spin-slow ${isActive ? 'opacity-100' : 'opacity-40 group-hover:opacity-100'} transition-opacity`}></div>
                                        
                                        <div className={`relative m-[3px] rounded-xl p-6 md:p-10 flex flex-col items-center justify-center text-center gap-3 z-10 min-h-[140px] md:min-h-[180px] transition-all duration-300 ${isActive ? 'bg-black/80 ring-2 ring-white/50 shadow-[0_0_80px_rgba(255,255,255,0.4)]' : 'bg-black/95 group-hover:bg-black/80'}`}>
                                            {isActive && (
                                                <div className="absolute top-4 right-4">
                                                    <CheckCircle2 className="w-8 h-8 text-cyan-400 animate-pulse drop-shadow-[0_0_20px_rgba(6,182,212,0.8)]" />
                                                </div>
                                            )}
                                            <div className={`text-4xl md:text-5xl drop-shadow-[0_0_15px_rgba(255,255,255,0.3)] ${isActive ? 'animate-bounce' : ''}`}>✨</div>
                                            <div className={`text-sm md:text-2xl font-black uppercase tracking-widest leading-tight ${isActive ? 'text-white drop-shadow-[0_0_15px_rgba(255,255,255,0.5)]' : 'text-gray-400 group-hover:text-white'}`}>
                                                {concept}
                                            </div>
                                        </div>
                                        
                                        {/* EXTRA NEON BACKGLOW WHEN ACTIVE */}
                                        {isActive && (
                                            <div className={`absolute inset-0 bg-gradient-to-br ${getNeonColorForIndex(idx)} opacity-30 blur-2xl animate-pulse`}></div>
                                        )}
                                    </div>
                                )
                            })}
                        </div>
                </div>
            )}



            <div className={`flex flex-col w-full gap-8`}>
            {/* Left Column - REMOVED SCROLLBAR CONSTRAINT */}
            <div className="w-full space-y-10 flex flex-col">
                {!isContentApp && (
                    <GlassCard className={`border-t-4 ${isImageApp ? 'border-t-amber-500' : 'border-t-pink-500'} h-full`}>
                    <div className={`flex items-center gap-2 mb-6 ${isImageApp ? 'text-amber-400' : 'text-pink-400'}`}><Layout size={24} /><h3 className="font-bold uppercase tracking-widest text-base">GIAO DIỆN & STYLE</h3></div>
                    <div className="space-y-6"><div><span className="text-gray-500 uppercase text-xs font-bold tracking-wider block mb-2">PHONG CÁCH LAYOUT</span><span className={`inline-block text-white px-4 py-2 rounded border text-base font-medium ${isImageApp ? 'bg-amber-900/30 border-amber-500/30 shadow-[0_0_10px_rgba(245,158,11,0.2)]' : 'bg-pink-900/30 border-pink-500/30 shadow-[0_0_10px_rgba(236,72,153,0.2)]'}`}>{currentViewData.ui_design?.layout_style || 'N/A'}</span></div><div><span className="text-gray-500 uppercase text-xs font-bold tracking-wider block mb-2">VISUAL VIBE</span><p className={`italic text-base text-gray-300 border-l-2 pl-4 py-1 ${isImageApp ? 'border-amber-500 bg-gradient-to-r from-amber-900/10 to-transparent' : 'border-pink-500 bg-gradient-to-r from-pink-900/10 to-transparent'}`}>{currentViewData.ui_design?.visual_style || 'N/A'}</p></div></div>
                    </GlassCard>
                )}

                {/* NEON FRAMED FIELDS - SUPER VIP PRO - INCREASED PADDING */}
                <NeonBorder color={neonColor} glowIntensity="high">
                <div className="p-4 md:p-8">
                    
                    <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-3">
                        <Grid className={`w-6 h-6 md:w-8 md:h-8 ${isImageApp ? "text-amber-500" : "text-pink-500"}`} />
                        <h3 className={`font-black uppercase tracking-widest text-lg md:text-xl ${isImageApp ? 'text-amber-500' : 'text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-pink-500'}`}>TÙY CHỈNH CHUYÊN SÂU</h3>
                    </div>
                    <div className="flex gap-2">
                        <button onClick={() => toggleAllFields(!allCollapsed)} className="flex items-center gap-1 text-[10px] md:text-xs font-bold uppercase bg-white/5 text-white px-2 md:px-4 py-2 rounded-lg border border-white/10 hover:bg-white/10 transition-colors">{allCollapsed ? <Maximize className="w-3.5 h-3.5 md:w-4 md:h-4" /> : <Minimize2 className="w-3.5 h-3.5 md:w-4 md:h-4" />}{allCollapsed ? 'MỞ RỘNG' : 'THU GỌN'}</button>
                    </div>
                    </div>
                    
                    <div className="pr-0 md:pr-2">
                    
                    {/* --- SPECIAL RATIO & COUNT ROW FOR IMAGE APPS --- */}
                    {techSpecsFields.length > 0 && (
                        <div className="mb-8 animate-fadeInUp">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
                                {techSpecsFields.map((field, idx) => {
                                    // Specific Handling for Aspect Ratio Field to make it Interactive
                                    if (field.id === 'aspect_ratio') {
                                        return (
                                            <NeonBorder key={field.id} dynamicIndex={idx} glowIntensity="normal" className="h-full">
                                                <div className="relative bg-black/80 p-4 md:p-6 rounded-[0.9rem] border-0 h-full">
                                                    <label className="text-[10px] md:text-xs font-black text-gray-400 uppercase tracking-wider block mb-2">{field.label}</label>
                                                    <select 
                                                        value={selectedRatio}
                                                        onChange={(e) => setSelectedRatio(e.target.value)}
                                                        className="w-full bg-gray-900 border border-gray-700 text-white text-sm md:text-base font-bold p-3 md:p-4 rounded-xl outline-none shadow-inner focus:border-amber-500 transition-colors cursor-pointer"
                                                    >
                                                        {field.options?.map((opt, i) => <option key={i} value={opt}>{opt}</option>)}
                                                    </select>
                                                </div>
                                            </NeonBorder>
                                        );
                                    }

                                    // Specific Handling for Image Count Field to make it Interactive
                                    if (field.id === 'image_count') {
                                        return (
                                            <NeonBorder key={field.id} dynamicIndex={idx} glowIntensity="normal" className="h-full">
                                                <div className="relative bg-black/80 p-4 md:p-6 rounded-[0.9rem] border-0 h-full">
                                                    <label className="text-[10px] md:text-xs font-black text-gray-400 uppercase tracking-wider block mb-2">{field.label}</label>
                                                    <select 
                                                        value={selectedCount}
                                                        onChange={(e) => {
                                                            const val = parseInt(e.target.value);
                                                            setSelectedCount(val);
                                                            setFieldValues(prev => ({ ...prev, image_count: val.toString() }));
                                                        }}
                                                        className="w-full bg-gray-900 border border-gray-700 text-white text-sm md:text-base font-bold p-3 md:p-4 rounded-xl outline-none shadow-inner focus:border-amber-500 transition-colors cursor-pointer"
                                                    >
                                                        {[1, 2, 3, 4, 6, 8].map(num => (
                                                            <option key={num} value={num}>{num} ẢNH ĐỘC LẬP TẤM ĐƠN (MODEL NANO BANANA PRO)</option>
                                                        ))}
                                                    </select>
                                                </div>
                                            </NeonBorder>
                                        );
                                    }
                                    // Default handling for other tech specs (Read-Only as requested usually, but Ratio is unlocked)
                                    return (
                                        <NeonBorder key={field.id} dynamicIndex={idx} glowIntensity="normal" className="h-full">
                                            <div className="relative bg-black/80 p-4 md:p-6 rounded-[0.9rem] border-0 h-full">
                                                <label className="text-[10px] md:text-xs font-black text-gray-400 uppercase tracking-wider block mb-2">{field.label}</label>
                                                <select disabled className="w-full bg-gray-900 border border-gray-700 text-white text-sm md:text-base font-bold p-3 md:p-4 rounded-xl outline-none shadow-inner opacity-80 cursor-not-allowed">
                                                    <option>{field.options?.[0] || field.placeholder}</option>
                                                </select>
                                            </div>
                                        </NeonBorder>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    {/* DYNAMIC FIELDS: Shows Niche Specific if active, else Global */}
                    <div className="mb-4">
                        <span className="text-[10px] md:text-xs font-mono text-gray-500 uppercase tracking-widest block mb-2">
                            {currentNiche ? `CẤU HÌNH CHO NGÁCH: ${currentNiche.name}` : "CẤU HÌNH MẶC ĐỊNH (CHUNG)"}
                        </span>
                    </div>

                    {/* NEW: CONCEPT SUGGESTIONS AT TOP FOR CONTENT APP - 5 COLUMNS + NEON LIGHTS */}
                    {isContentApp && currentNiche?.concepts && currentNiche.concepts.length > 0 && (
                        <div className="mb-12">
                                <div className="flex items-center gap-3 mb-6 pl-4 border-l-4 border-pink-500/50">
                                    <Sparkles className="w-6 h-6 text-pink-400 drop-shadow-[0_0_10px_rgba(236,72,153,0.5)]" />
                                    <h3 className="text-xl md:text-2xl font-black text-white uppercase tracking-widest">
                                        GỢI Ý CONCEPT NỘI DUNG (VIP PRO)
                                    </h3>
                                </div>
                                <div className="grid grid-cols-2 md:grid-cols-5 gap-4 md:gap-6">
                                    {currentNiche.concepts.map((concept: string, idx: number) => {
                                        const isActive = activeConcept === concept;
                                        return (
                                        <div 
                                            key={idx}
                                            onClick={() => handleConceptClick(concept)}
                                            className={`relative group rounded-2xl transition-all duration-300 overflow-hidden cursor-pointer ${isActive ? 'scale-105 z-20' : 'hover:scale-105'}`}
                                        >
                                            <div className={`absolute inset-[-100%] bg-gradient-to-r ${getNeonColorForIndex(idx + 5)} animate-spin-slow ${isActive ? 'opacity-100' : 'opacity-30 group-hover:opacity-80'} transition-opacity`}></div>
                                            
                                            <div className={`relative m-[2px] h-full rounded-xl p-4 md:p-6 flex flex-col items-center justify-center text-center gap-2 z-10 min-h-[100px] md:min-h-[140px] transition-all ${isActive ? 'bg-black/90 ring-4 ring-white/30 shadow-[0_0_60px_rgba(255,255,255,0.3)]' : 'bg-[#080808]/95 group-hover:bg-black/80'}`}>
                                                <div className={`text-2xl md:text-4xl drop-shadow-[0_0_10px_rgba(255,255,255,0.2)] ${isActive ? 'animate-bounce' : ''}`}>✨</div>
                                                <div className={`text-[10px] md:text-lg font-black uppercase tracking-wider leading-tight ${isActive ? 'text-white' : 'text-gray-400 group-hover:text-white'}`}>
                                                    {concept}
                                                </div>
                                                {isActive && (
                                                    <div className="absolute top-2 right-2">
                                                        <CheckCircle2 className="w-4 h-4 md:w-6 md:h-6 text-pink-400 animate-pulse drop-shadow-[0_0_10px_rgba(236,72,153,1)]" />
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                        );
                                    })}
                                </div>
                        </div>
                    )}

                    <div className={`grid grid-cols-1 ${isContentApp ? '' : 'md:grid-cols-2'} gap-4 md:gap-6`}>
                        {(fieldsToRender || []).map((field, idx) => {
                            const isCollapsed = collapsedFieldIds.has(field.id);
                            return (
                            <NeonBorder key={field.id} dynamicIndex={idx} glowIntensity="normal" className="h-full">
                                <div className="relative bg-[#0a0a0a] rounded-[0.9rem] border-0 h-full overflow-hidden">
                                    <div onClick={() => toggleField(field.id)} className="p-4 md:p-5 flex items-center justify-between cursor-pointer border-b border-white/5 bg-white/5 hover:bg-white/10 transition-colors">
                                        <div className="flex items-center gap-3 overflow-hidden">
                                        <div className={`shrink-0 w-1.5 md:w-2 h-5 md:h-6 rounded-full ${isImageApp ? 'bg-amber-500' : 'bg-gradient-to-b from-cyan-400 to-pink-500'}`}></div>
                                        <span className="text-xs md:text-sm font-black uppercase tracking-widest truncate text-white">{field.label}</span>
                                        </div>
                                        {isCollapsed ? <ChevronDown className="w-4 h-4 md:w-5 md:h-5 text-gray-500" /> : <ChevronUp className="w-4 h-4 md:w-5 md:h-5 text-white" />}
                                    </div>
                                    {!isCollapsed && (
                                    <div className="p-3 md:p-4">
                                        <FieldPreview 
                                            field={field} 
                                            color={neonColor} 
                                            isLarge={true} 
                                            value={fieldValues[field.id] || ""}
                                            onChange={(val) => setFieldValues(prev => ({ ...prev, [field.id]: val }))}
                                        />
                                    </div>
                                    )}
                                </div>
                            </NeonBorder>
                            );
                        })}
                    </div>

                    <div className="mt-8 pt-6 border-t border-white/10">
                        {promptFields.map((field) => {
                            return (
                            <div key={field.id} className="relative group">
                                <div className={`absolute -inset-[2px] rounded-xl bg-gradient-to-r ${isImageApp ? 'from-amber-500 via-orange-500 to-yellow-500' : 'from-cyan-500 via-blue-500 to-pink-500'} opacity-50 blur animate-pulse`}></div>
                                <div className="relative bg-black rounded-xl border border-white/20 p-1">
                                    <div className="p-3 md:p-4 bg-white/5 rounded-t-lg flex items-center gap-3">
                                        <Sparkles className={`w-5 h-5 md:w-6 md:h-6 ${isImageApp ? "text-amber-400" : "text-pink-400"}`} />
                                        <span className="text-sm md:text-base font-bold uppercase tracking-widest text-white">{field.label}</span>
                                    </div>
                                    <div className="p-3 md:p-4">
                                        <FieldPreview 
                                            field={field} 
                                            color={neonColor} 
                                            isLarge={true} 
                                            value={fieldValues[field.id] || ""}
                                            onChange={(val) => setFieldValues(prev => ({ ...prev, [field.id]: val }))}
                                        />
                                    </div>
                                </div>
                            </div>
                            );
                        })}
                    </div>

                    {/* --- SUPER AI CHAT UI (REPLACES FIELD IF EXISTS OR ADDS NEW SECTION) --- */}
                    {(superChatField || !isImageApp) && (
                    <div className="mt-10 mb-4 animate-fadeInUp">
                        <div className="relative group overflow-hidden rounded-2xl">
                            {/* Animated Border */}
                            <div className="absolute -inset-[3px] bg-gradient-to-r from-pink-500 via-purple-500 to-indigo-500 rounded-2xl opacity-80 blur-md animate-gradient-xy"></div>
                            <div className="relative bg-[#050505] rounded-2xl p-4 md:p-8 border border-white/20 shadow-2xl">
                                
                                {/* Chat Header */}
                                <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-4 gap-2 md:gap-0">
                                    <div className="flex items-center gap-3">
                                        <div className="p-2 md:p-3 bg-gradient-to-br from-pink-600 to-purple-600 rounded-lg text-white shadow-[0_0_15px_rgba(236,72,153,0.6)] animate-pulse">
                                            <Bot className="w-5 h-5 md:w-7 md:h-7" />
                                        </div>
                                        <div>
                                            <h3 className="text-lg md:text-xl font-black text-transparent bg-clip-text bg-gradient-to-r from-pink-300 via-purple-300 to-indigo-300 uppercase tracking-widest">
                                                SUPER CHAT AI & HỎI ĐÁP
                                            </h3>
                                            <p className="text-[10px] md:text-xs text-gray-400 font-mono mt-1 flex items-center gap-1">
                                                <MessageSquare className="w-3 h-3 md:w-3.5 md:h-3.5" /> {superChatField ? superChatField.label : "HỎI ĐÁP TỰ DO CÙNG GEMINI"}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="px-3 py-1.5 md:px-4 md:py-2 bg-white/5 rounded border border-white/10 text-[10px] md:text-xs font-bold text-gray-500 uppercase tracking-widest flex items-center gap-1">
                                        <Sparkle className="w-2.5 h-2.5 md:w-3 md:h-3 text-pink-400" /> SUPER MODE
                                    </div>
                                </div>
                                
                                {/* Chat Input */}
                                <div className="relative group/textarea">
                                    <div className="absolute -inset-[1px] bg-gradient-to-r from-pink-500/20 to-purple-500/20 rounded-xl blur-sm opacity-0 group-focus-within/textarea:opacity-100 transition-opacity duration-500"></div>
                                    <textarea 
                                        value={customQuery}
                                        onChange={(e) => setCustomQuery(e.target.value)}
                                        placeholder={superChatField?.placeholder || "Nhập bất kỳ câu hỏi, ý tưởng, hoặc yêu cầu nào tại đây..."}
                                        className="relative w-full bg-[#0a0a0a] rounded-xl p-4 md:p-6 text-base md:text-lg text-white placeholder-gray-500 outline-none border border-white/10 focus:border-purple-500/50 transition-colors min-h-[80px] resize-none font-medium shadow-inner z-10"
                                    />
                                </div>

                                {/* Send Button */}
                                <button 
                                    onClick={handleCustomAsk}
                                    disabled={isAskingCustom || !customQuery.trim()}
                                    className="w-full mt-4 md:mt-6 py-4 md:py-5 bg-gradient-to-r from-pink-700 via-purple-700 to-indigo-700 hover:from-pink-600 hover:to-indigo-600 text-white font-black uppercase tracking-[0.2em] rounded-xl shadow-[0_5px_20px_rgba(168,85,247,0.4)] flex items-center justify-center gap-3 transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed group/send relative overflow-hidden text-base md:text-xl"
                                >
                                    <div className="absolute inset-0 bg-white/10 translate-y-full group-hover/send:translate-y-0 transition-transform duration-300 skew-y-12"></div>
                                    {isAskingCustom ? (
                                        <><div className="w-5 h-5 md:w-6 md:h-6 border-2 border-white border-t-transparent rounded-full animate-spin"></div> ĐANG KẾT NỐI VŨ TRỤ...</>
                                    ) : (
                                        <><Send className="w-[18px] h-[18px] md:w-5 md:h-5 animate-pulse" /> GỬI YÊU CẦU ĐẶC BIỆT</>
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>
                    )}

                    </div>
                </div>
                </NeonBorder>

            </div>

            <div className="w-full space-y-10">
                {/* --- SUPER MASSIVE GENERATE BUTTON (IMAGE APP ONLY - PLACED AT VERY BOTTOM) --- */}
                {isImageApp && (
                    <div className="relative group mt-8 w-full max-w-4xl mx-auto">
                        {isImageGenLocked ? (
                             <div className="relative w-full bg-black/90 rounded-2xl py-10 md:py-12 px-6 md:px-8 border-2 border-red-500/50 flex flex-col items-center justify-center gap-4 shadow-[0_0_50px_rgba(239,68,68,0.2)] overflow-hidden">
                                <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20"></div>
                                <div className="absolute inset-0 bg-gradient-to-br from-red-900/20 via-transparent to-red-900/20 animate-pulse"></div>
                                <Lock size={48} className="text-red-500 mb-2 animate-bounce" />
                                <h3 className="text-2xl md:text-4xl font-black text-red-500 uppercase tracking-widest drop-shadow-[0_0_10px_rgba(239,68,68,0.8)]">CHỨC NĂNG TẠO ẢNH ĐANG KHÓA</h3>
                                <p className="text-gray-400 text-sm md:text-base font-mono uppercase tracking-wider mb-4">Vui lòng mở khóa để sử dụng tính năng cao cấp này</p>
                                <button 
                                    onClick={() => setIsImageGenLocked(false)}
                                    className="px-8 py-3 bg-red-600 hover:bg-red-500 text-white font-bold rounded-full uppercase tracking-widest shadow-[0_0_20px_rgba(239,68,68,0.6)] hover:shadow-[0_0_40px_rgba(239,68,68,0.8)] transition-all transform hover:scale-105 active:scale-95 flex items-center gap-2"
                                >
                                    <Unlock size={18} /> MỞ KHÓA NGAY
                                </button>
                             </div>
                        ) : (
                            <>
                            <div className="absolute -inset-2 bg-gradient-to-r from-red-600 via-yellow-500 via-purple-600 to-blue-600 rounded-2xl blur-xl opacity-80 group-hover:opacity-100 transition duration-1000 animate-gradient-xy"></div>
                            {/* ENABLED BUTTON FOR REAL IMAGE GENERATION */}
                            <button 
                                onClick={() => handleGenerateImage()}
                                disabled={isGeneratingImage}
                                className="relative w-full bg-black rounded-2xl py-10 md:py-12 px-6 md:px-8 border-2 border-white/20 flex items-center justify-center gap-4 md:gap-6 shadow-[0_0_100px_rgba(255,255,255,0.4)] hover:scale-[1.02] transition-transform active:scale-95 cursor-pointer overflow-hidden"
                            >
                                <div className="absolute inset-0 bg-gradient-to-r from-red-500/10 via-yellow-500/10 via-purple-500/10 to-blue-500/10 animate-pulse"></div>
                                {isGeneratingImage ? (
                                    <><Loader2 className="w-10 h-10 md:w-16 md:h-16 text-white animate-spin" /><span className="text-2xl md:text-5xl font-black text-white uppercase tracking-widest animate-pulse drop-shadow-[0_0_20px_rgba(255,255,255,0.8)]">ĐANG VẼ...</span></>
                                ) : (
                                    <><Aperture className="w-10 h-10 md:w-16 md:h-16 text-white animate-spin-slow drop-shadow-[0_0_20px_rgba(255,255,255,0.8)]" /><span className="text-3xl md:text-5xl lg:text-6xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white via-gray-200 to-gray-400 uppercase tracking-widest drop-shadow-[0_0_25px_rgba(255,255,255,0.5)]">SIÊU PHẨM ĐỂ ĐỜI</span></>
                                )}
                            </button>
                            </>
                        )}
                    </div>
                )}

                {/* --- CONTENT APP BUTTON OR WEBSITE PREVIEW --- */}
                {!isImageApp && (
                    <div className="relative group mt-12 w-full max-w-6xl mx-auto animate-fadeInDown">
                        {(currentViewData.index_html_code || currentViewData.html_body_content) ? (
                            <div className="relative group cursor-pointer w-full">
                                <div className="absolute -inset-2 bg-gradient-to-r from-cyan-500 via-purple-500 to-pink-600 rounded-2xl blur-xl opacity-80 animate-pulse"></div>
                                    <div className="flex flex-col md:flex-row gap-6 w-full relative z-10">
                                        <button 
                                            onClick={() => setShowWebsitePreview(true)}
                                            className="relative flex-[2] bg-black rounded-2xl py-12 md:py-16 px-8 md:px-12 border-2 border-cyan-500/50 flex flex-col items-center justify-center gap-4 md:gap-6 shadow-[0_0_80px_rgba(6,182,212,0.5)] hover:scale-[1.02] transition-transform overflow-hidden group/run"
                                        >
                                            <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20"></div>
                                            <div className="absolute inset-0 bg-gradient-to-br from-cyan-950/30 via-transparent to-purple-950/30"></div>
                                            
                                            <div className="relative">
                                                <div className="absolute -inset-8 bg-cyan-500 blur-[40px] opacity-40 group-hover/run:opacity-70 transition-opacity animate-pulse"></div>
                                                <Globe2 className="w-16 h-16 md:w-24 md:h-24 text-white animate-spin-slow relative z-10 drop-shadow-[0_0_20px_rgba(6,182,212,1)]" />
                                            </div>
                                            
                                            <div className="flex flex-col items-center gap-2 relative z-10">
                                                <span className="text-4xl md:text-7xl font-black text-white uppercase tracking-tighter drop-shadow-[0_0_30px_rgba(255,255,255,0.5)]">
                                                    {isWebsiteApp ? "XEM WEBSITE 3D" : "CHẠY ỨNG DỤNG AI"}
                                                </span>
                                                <span className="text-xs md:text-lg font-bold text-cyan-400 uppercase tracking-[0.3em] animate-pulse">CLICK ĐỂ KÍCH HOẠT VŨ TRỤ NGAY</span>
                                            </div>
                                            
                                            <div className="absolute top-0 -left-[100%] w-full h-full bg-gradient-to-r from-transparent via-white/30 to-transparent skew-x-12 group-hover/run:animate-shine"></div>
                                        </button>

                                        <button 
                                            onClick={handleDownloadIndexHtml}
                                            className="relative flex-1 bg-black rounded-2xl py-12 md:py-16 px-8 md:px-12 border-2 border-green-500/50 flex flex-col items-center justify-center gap-4 md:gap-6 shadow-[0_0_60px_rgba(34,197,94,0.4)] hover:scale-[1.02] transition-transform overflow-hidden group/dl"
                                        >
                                            <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20"></div>
                                            <FileDown className="w-12 h-12 md:w-16 md:h-16 text-green-400 animate-bounce relative z-10" />
                                            <span className="text-2xl md:text-4xl font-black text-white uppercase tracking-widest drop-shadow-lg relative z-10">
                                                {isWebsiteApp ? "TẢI FILE HTML" : "TẢI MÃ NGUỒN"}
                                            </span>
                                            <div className="absolute top-0 -left-[100%] w-full h-full bg-gradient-to-r from-transparent via-white/20 to-transparent skew-x-12 group-hover/dl:animate-shine"></div>
                                        </button>
                                    </div>
                            </div>
                        ) : (
                            <div className="relative group cursor-pointer w-full opacity-90 hover:opacity-100 transition-opacity">
                                <div className="absolute -inset-1 bg-gradient-to-r from-cyan-500 via-blue-500 to-pink-600 rounded-xl blur opacity-70 group-hover:opacity-100 transition duration-500 animate-pulse"></div>
                                <button 
                                    onClick={handleGenerateContent}
                                    disabled={isGeneratingContent}
                                    className="relative w-full bg-black rounded-xl py-10 md:py-12 px-6 md:px-8 border-2 border-pink-500/50 flex items-center justify-center gap-4 md:gap-6 shadow-[0_0_100px_rgba(236,72,153,0.4)] hover:scale-[1.02] transition-transform active:scale-95 overflow-hidden"
                                >
                                    <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-10"></div>
                                    {isGeneratingContent ? (
                                        <QuantumLoader />
                                    ) : (
                                        <div className="flex flex-col items-center gap-4 py-4">
                                            <div className="relative">
                                                <div className="absolute -inset-8 bg-pink-500 blur-[40px] opacity-40 animate-pulse"></div>
                                                <BrainCircuit className="w-16 h-16 md:w-24 md:h-24 text-pink-400 animate-pulse relative z-10" />
                                            </div>
                                            <div className="flex flex-col items-center">
                                                <span className="text-3xl md:text-6xl lg:text-[5rem] font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-200 via-white to-pink-200 uppercase tracking-tighter drop-shadow-[0_0_30px_rgba(236,72,153,0.5)]">
                                                    KIẾN THỨC CHUYÊN GIA
                                                </span>
                                                <span className="text-xs md:text-xl font-bold text-pink-400 uppercase tracking-[0.4em] animate-pulse mt-2">
                                                    BẤM ĐỂ TRÌNH BÀY NỘI DUNG NGAY LẬP TỨC
                                                </span>
                                            </div>
                                        </div>
                                    )}
                                    <div className="absolute top-0 -left-[100%] w-full h-full bg-gradient-to-r from-transparent via-white/20 to-transparent skew-x-12 group-hover:animate-shine"></div>
                                </button>
                            </div>
                        )}
                    </div>
                )}

                {/* --- STEP 8: HISTORY & DOWNLOADS --- */}
                <div className="mt-12 space-y-8 animate-fadeInUp">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* History Button */}
                        <button 
                            onClick={() => setShowHistory(true)}
                            className="group relative p-[2px] rounded-2xl overflow-hidden transition-all hover:scale-[1.02] active:scale-95"
                        >
                            <div className="absolute inset-[-100%] bg-gradient-to-r from-blue-500 via-cyan-400 to-indigo-500 animate-spin-slow opacity-50 group-hover:opacity-100"></div>
                            <div className="relative bg-black/90 rounded-2xl p-6 flex items-center justify-center gap-4 border border-white/10">
                                <History className="w-8 h-8 text-cyan-400 group-hover:rotate-[-360deg] transition-transform duration-700" />
                                <div className="text-left">
                                    <div className="text-lg md:text-xl font-black text-white uppercase tracking-widest">LỊCH SỬ DỮ LIỆU</div>
                                    <div className="text-[10px] md:text-xs text-cyan-500/70 font-mono uppercase">Xem lại các phiên làm việc trước</div>
                                </div>
                            </div>
                        </button>

                        {/* Download Button (Context Dependent) */}
                        {isContentApp ? (
                            <button 
                                onClick={handleDownloadDocx}
                                disabled={!generatedContent}
                                className={`group relative p-[2px] rounded-2xl overflow-hidden transition-all hover:scale-[1.02] active:scale-95 ${!generatedContent ? 'opacity-50 cursor-not-allowed' : ''}`}
                            >
                                <div className="absolute inset-[-100%] bg-gradient-to-r from-green-500 via-emerald-400 to-teal-500 animate-spin-slow opacity-50 group-hover:opacity-100"></div>
                                <div className="relative bg-black/90 rounded-2xl p-6 flex items-center justify-center gap-4 border border-white/10">
                                    <FileDown className="w-8 h-8 text-emerald-400 group-hover:bounce transition-transform" />
                                    <div className="text-left">
                                        <div className="text-lg md:text-xl font-black text-white uppercase tracking-widest">TẢI FILE DOCX</div>
                                        <div className="text-[10px] md:text-xs text-emerald-500/70 font-mono uppercase">Xuất nội dung sang Word chuyên nghiệp</div>
                                    </div>
                                </div>
                            </button>
                        ) : (isWebsiteApp && (currentViewData.index_html_code || currentViewData.html_body_content)) ? (
                            <button 
                                onClick={handleDownloadIndexHtml}
                                className="group relative p-[2px] rounded-2xl overflow-hidden transition-all hover:scale-[1.02] active:scale-95"
                            >
                                <div className="absolute inset-[-100%] bg-gradient-to-r from-green-500 via-emerald-400 to-teal-500 animate-spin-slow opacity-50 group-hover:opacity-100"></div>
                                <div className="relative bg-black/90 rounded-2xl p-6 flex items-center justify-center gap-4 border border-white/10">
                                    <FileDown className="w-8 h-8 text-emerald-400 group-hover:bounce transition-transform" />
                                    <div className="text-left">
                                        <div className="text-lg md:text-xl font-black text-white uppercase tracking-widest">TẢI FILE HTML</div>
                                        <div className="text-[10px] md:text-xs text-emerald-500/70 font-mono uppercase">Tải mã nguồn website của bạn</div>
                                    </div>
                                </div>
                            </button>
                        ) : (
                            <div className="relative p-[2px] rounded-2xl overflow-hidden opacity-30 grayscale">
                                <div className="relative bg-black/90 rounded-2xl p-6 flex items-center justify-center gap-4 border border-white/10">
                                    <FileDown className="w-8 h-8 text-gray-500" />
                                    <div className="text-left">
                                        <div className="text-lg md:text-xl font-black text-white uppercase tracking-widest">TẢI VỀ</div>
                                        <div className="text-[10px] md:text-xs text-gray-500 font-mono uppercase">Chưa có dữ liệu để tải</div>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Audio Player Section (Content App Only) */}
                    {isContentApp && generatedContent && (
                        <div className="animate-fadeInUp">
                            <NeonBorder color="special" glowIntensity="high" className="p-1">
                                <div className="bg-black/80 p-4 md:p-6 rounded-xl">
                                    <div className="flex items-center gap-3 mb-4">
                                        <Mic2 className="w-6 h-6 text-cyan-400 animate-pulse" />
                                        <h3 className="text-lg font-black text-white uppercase tracking-widest">TRÌNH PHÁT GIỌNG ĐỌC AI (MP3)</h3>
                                    </div>
                                    <AudioPlayer 
                                        textToRead={generatedContent} 
                                        appName={currentViewData.summary?.app_name || "App"} 
                                        autoPlay={false} 
                                        externalAudioContext={audioContextRef.current}
                                    />
                                </div>
                            </NeonBorder>
                        </div>
                    )}
                </div>

                {/* --- STEP 9: RESULT AREA --- */}
                {generatedContent && (
                    <div ref={resultRef} className="mt-12 animate-fadeInUp">
                        <NeonBorder color="special" glowIntensity="high" className="w-full shadow-[0_0_100px_rgba(236,72,153,0.3)]">
                            <div className="relative w-full bg-black overflow-hidden rounded-xl">
                                <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-10 pointer-events-none"></div>
                                <div className="absolute inset-0 bg-gradient-to-br from-pink-900/10 via-black to-purple-900/10 pointer-events-none"></div>
                                
                                {/* HEADER */}
                                <div className="p-6 border-b border-pink-500/30 flex items-center justify-between bg-black/90 backdrop-blur-xl sticky top-0 z-20">
                                    <div className="flex items-center gap-4">
                                        <div className="p-2 bg-gradient-to-br from-pink-600 to-purple-600 rounded-lg shadow-[0_0_15px_rgba(236,72,153,0.6)] animate-pulse">
                                            <Sparkles className="text-white w-6 h-6 md:w-8 md:h-8" />
                                        </div>
                                        <h2 className="text-xl md:text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white via-pink-200 to-purple-200 uppercase tracking-wider drop-shadow-[0_0_10px_rgba(236,72,153,0.5)]">
                                            BẢNG HIỂN THỊ KẾT QUẢ
                                        </h2>
                                    </div>
                                    <div className="flex items-center gap-4">
                                        {isWebsiteApp && (currentViewData.index_html_code || currentViewData.html_body_content) && (
                                            <button 
                                                onClick={() => setShowWebsitePreview(true)}
                                                className="px-6 py-3 bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl font-black transition-all flex items-center gap-2 uppercase text-sm tracking-widest shadow-[0_0_20px_rgba(6,182,212,0.4)]"
                                            >
                                                <Globe2 size={18} />
                                                XEM WEBSITE
                                            </button>
                                        )}
                                    </div>
                                </div>

                                {/* CONTENT AREA */}
                                <div className={`p-8 md:p-16 bg-black/80 flex justify-center w-full`}>
                                    {isImageApp && generatedImages.length > 0 ? (
                                        <div className="flex flex-col items-center gap-12 w-full max-w-7xl">
                                            <div className={`grid gap-6 w-full ${generatedImages.length > 1 ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'}`}>
                                                {generatedImages.map((img, idx) => (
                                                    <div key={idx} className="flex flex-col items-center gap-4 w-full">
                                                        <div className="relative group inline-flex max-w-full justify-center">
                                                        {/* NEON BORDER FIT TO IMAGE */}
                                                        <div className="absolute -inset-2 bg-gradient-to-r from-red-500 via-pink-500 via-purple-500 to-cyan-500 rounded-xl blur-lg opacity-80 group-hover:opacity-100 transition-opacity animate-pulse"></div>
                                                        <div className="absolute -inset-1 bg-gradient-to-r from-red-500 via-pink-500 via-purple-500 to-cyan-500 rounded-xl blur-md opacity-100"></div>
                                                        
                                                        <img 
                                                            src={img} 
                                                            alt={`Generated Art ${idx + 1}`} 
                                                            className="relative max-h-[60vh] w-auto max-w-full rounded-lg border-2 border-white/20 shadow-2xl z-10 block"
                                                            referrerPolicy="no-referrer"
                                                        />
                                                        
                                                        {/* Individual Download for Grid */}
                                                        <button 
                                                            onClick={() => {
                                                                const link = document.createElement('a');
                                                                link.href = img;
                                                                link.download = `thien-vua-img-${Date.now()}-${idx}.png`;
                                                                link.click();
                                                            }}
                                                            className="absolute bottom-4 right-4 z-20 p-3 bg-black/60 rounded-full text-white opacity-0 group-hover:opacity-100 transition-opacity backdrop-blur-md border border-white/20 hover:bg-pink-600"
                                                        >
                                                            <Download size={20} />
                                                        </button>
                                                    </div>

                                                    {/* BUTTON CHUYỂN ÁNH THÀNH VIDEO (OMNI FLASH 10S) */}
                                                    <div className="w-full mt-4 flex flex-col items-center gap-3 max-w-xl">
                                                        {!generatedVideoMap[idx] && !convertingVideoMap[idx] && (
                                                            <button
                                                                onClick={() => handleConvertImageToVideo(img, idx)}
                                                                className="w-full py-3 px-5 rounded-2xl bg-gradient-to-r from-purple-600 via-pink-600 to-amber-500 hover:from-purple-500 hover:via-pink-500 hover:to-amber-400 text-white font-black text-xs md:text-sm uppercase tracking-wider flex items-center justify-center gap-2.5 shadow-[0_0_20px_rgba(236,72,153,0.5)] hover:shadow-[0_0_35px_rgba(236,72,153,0.8)] transition-all transform hover:scale-[1.02] active:scale-95 border border-white/20"
                                                            >
                                                                <Video className="w-4 h-4 md:w-5 md:h-5 animate-pulse text-amber-300" />
                                                                <span>CHUYỂN ÁNH THÀNH VIDEO (OMNI FLASH 10S)</span>
                                                            </button>
                                                        )}

                                                        {convertingVideoMap[idx] && (
                                                            <div className="w-full bg-black/90 border border-purple-500/50 p-4 rounded-2xl flex flex-col items-center gap-3 shadow-[0_0_30px_rgba(168,85,247,0.4)] animate-pulse">
                                                                <div className="flex items-center gap-3">
                                                                    <Loader2 className="w-5 h-5 text-purple-400 animate-spin" />
                                                                    <span className="text-xs md:text-sm font-black text-purple-300 uppercase tracking-widest">
                                                                        ⚡ ĐANG CHUYỂN ĐỔI VIDEO OMNI FLASH 10S ({videoProgressMap[idx] || 0}%)
                                                                    </span>
                                                                </div>
                                                                <div className="w-full bg-gray-900 rounded-full h-2.5 overflow-hidden border border-purple-500/30">
                                                                    <div 
                                                                        className="bg-gradient-to-r from-purple-500 via-pink-500 to-amber-400 h-full transition-all duration-300 shadow-[0_0_10px_purple]"
                                                                        style={{ width: `${videoProgressMap[idx] || 0}%` }}
                                                                    ></div>
                                                                </div>
                                                            </div>
                                                        )}

                                                        {generatedVideoMap[idx] && (
                                                            <div className="w-full flex flex-col items-center gap-3 mt-1 bg-black/95 p-4 rounded-2xl border border-purple-500/50 shadow-[0_0_35px_rgba(168,85,247,0.3)]">
                                                                <div className="flex items-center justify-between w-full px-1">
                                                                    <div className="flex items-center gap-2">
                                                                        <Sparkles className="w-4 h-4 text-amber-400 animate-spin-slow" />
                                                                        <span className="text-xs font-black text-amber-300 uppercase tracking-widest">
                                                                            VIDEO OMNI FLASH 10S (8K HD)
                                                                        </span>
                                                                    </div>
                                                                    <span className="text-[10px] font-mono text-gray-300 bg-purple-900/60 px-2.5 py-1 rounded-full border border-purple-500/30 font-bold">
                                                                        10 THỜI GIÂY
                                                                    </span>
                                                                </div>

                                                                <video 
                                                                    src={generatedVideoMap[idx]}
                                                                    controls
                                                                    autoPlay
                                                                    loop
                                                                    playsInline
                                                                    className="w-full rounded-xl border border-white/20 shadow-2xl max-h-[45vh] object-contain bg-black"
                                                                />

                                                                {/* KỊCH BẢN VIDEO & LỜI THOẠI TIẾNG VIỆT */}
                                                                <div className="w-full bg-purple-950/40 p-3.5 rounded-xl border border-purple-500/30 text-left space-y-2">
                                                                    <div className="flex items-center gap-2 text-pink-400 text-xs font-bold uppercase tracking-wider">
                                                                        <Film size={14} />
                                                                        <span>KỊCH BẢN VIDEO 10S & LỜI THOẠI TIẾNG VIỆT</span>
                                                                    </div>
                                                                    <div className="text-[11px] text-gray-300 space-y-1 font-mono leading-relaxed">
                                                                        <p><strong className="text-cyan-400">00:00 - 00:03:</strong> Cận cảnh thần thái 8K. Lời thoại: <em>"Xin chào! Hãy cùng khám phá vóc dáng & thần thái 8K xuất thần!"</em></p>
                                                                        <p><strong className="text-cyan-400">00:03 - 00:07:</strong> Lia máy điện ảnh mượt mà. Lời thoại: <em>"Phong cách K-Beauty điện ảnh siêu thực, sắc nét từng centimet!"</em></p>
                                                                        <p><strong className="text-cyan-400">00:07 - 00:10:</strong> Bắt trọn nụ cười rạng rỡ. Lời thoại: <em>"Tỏa sáng rạng rỡ và tự tin thể hiện phong cách của chính bạn!"</em></p>
                                                                    </div>
                                                                </div>

                                                                <button
                                                                    onClick={() => {
                                                                        const link = document.createElement('a');
                                                                        link.href = generatedVideoMap[idx];
                                                                        link.download = `omni-flash-video-10s-${idx + 1}-${Date.now()}.webm`;
                                                                        link.click();
                                                                    }}
                                                                    className="w-full py-2.5 px-4 bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-500 hover:to-green-500 text-white font-black text-xs uppercase tracking-widest rounded-xl flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(16,185,129,0.4)] transition-all"
                                                                >
                                                                    <Download size={16} />
                                                                    <span>TẢI VIDEO 10S NGAY (HD)</span>
                                                                </button>
                                                            </div>
                                                        )}
                                                    </div>

                                                </div>
                                                ))}
                                            </div>
                                            <div className="text-center space-y-4">
                                                <p className="text-pink-400 font-black text-2xl uppercase tracking-[0.2em] drop-shadow-[0_0_10px_rgba(236,72,153,0.8)]">BỘ SƯU TẬP TÁC PHẨM ĐÃ HOÀN THÀNH</p>
                                                <p className="text-gray-400 max-w-2xl mx-auto font-mono text-sm">Bộ ảnh của bạn đã được tạo ra bằng mô hình Nano Banana Pro đỉnh cao, chuẩn xác 100%. Tất cả là ảnh độc lập từng tấm đơn (không ghép collage/grid). Nhấp icon Tải Về hoặc bấm nút Chuyển Thành Video 10s Omni Flash.</p>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className={`prose prose-invert prose-pink ${isContentApp ? 'max-w-7xl' : 'max-w-none'} 
                                            prose-headings:font-black prose-headings:uppercase prose-headings:tracking-tight 
                                            prose-h1:text-4xl md:prose-h1:text-7xl prose-h1:text-transparent prose-h1:bg-clip-text prose-h1:bg-gradient-to-r prose-h1:from-cyan-300 prose-h1:to-pink-300 prose-h1:drop-shadow-[0_0_30px_rgba(236,72,153,0.6)] prose-h1:mb-12
                                            prose-h2:text-2xl md:prose-h2:text-5xl prose-h2:text-pink-400 prose-h2:border-b-2 prose-h2:border-pink-500/30 prose-h2:pb-6 prose-h2:mt-16 prose-h2:mb-8
                                            prose-h3:text-xl md:prose-h3:text-3xl prose-h3:text-cyan-400 prose-h3:mt-12 prose-h3:mb-6
                                            prose-p:text-lg md:prose-p:text-3xl prose-p:leading-relaxed prose-p:text-gray-200 prose-p:mb-10
                                            prose-strong:text-cyan-400 prose-strong:font-black
                                            prose-blockquote:border-l-8 prose-blockquote:border-pink-500 prose-blockquote:bg-pink-900/10 prose-blockquote:p-10 md:prose-blockquote:p-20 prose-blockquote:rounded-r-[3rem] prose-blockquote:text-xl md:prose-blockquote:text-4xl prose-blockquote:font-medium prose-blockquote:italic prose-blockquote:text-pink-100 prose-blockquote:shadow-[0_0_60px_rgba(236,72,153,0.2)] prose-blockquote:my-16
                                            prose-li:text-lg md:prose-li:text-3xl prose-li:text-gray-300 prose-li:marker:text-pink-500 prose-li:mb-4
                                            prose-img:rounded-3xl prose-img:shadow-2xl prose-img:border-4 prose-img:border-white/10`}>
                                            <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeRaw]}>{generatedContent}</ReactMarkdown>
                                        </div>
                                    )}
                                </div>
                                
                                {/* FOOTER ACTIONS */}
                                <div className="p-6 border-t border-pink-500/30 bg-black/90 backdrop-blur-md flex flex-wrap justify-center md:justify-end gap-6">
                                    {isContentApp && (
                                        <button 
                                            onClick={handleDownloadDocx}
                                            className="px-10 py-5 bg-gradient-to-r from-emerald-700 to-green-700 hover:from-emerald-600 hover:to-green-600 text-white rounded-2xl font-black transition-all flex items-center gap-3 uppercase tracking-[0.2em] shadow-[0_0_30px_rgba(16,185,129,0.4)] hover:shadow-[0_0_50px_rgba(16,185,129,0.6)] transform hover:scale-105 active:scale-95"
                                        >
                                            <FileDown size={24} />
                                            XUẤT FILE DOCX NGAY
                                        </button>
                                    )}
                                    {isImageApp && (
                                        <button 
                                            onClick={() => {
                                                const link = document.createElement('a');
                                                link.href = generatedContent;
                                                link.download = `generated-image-${Date.now()}.png`;
                                                link.click();
                                            }}
                                            className="px-10 py-5 bg-gradient-to-r from-cyan-700 to-blue-700 hover:from-cyan-600 hover:to-blue-600 text-white rounded-2xl font-black transition-all flex items-center gap-3 uppercase tracking-[0.2em] shadow-[0_0_30px_rgba(6,182,212,0.4)] hover:shadow-[0_0_50px_rgba(6,182,212,0.6)] transform hover:scale-105 active:scale-95"
                                        >
                                            <FileDown size={24} />
                                            TẢI ẢNH VỀ MÁY
                                        </button>
                                    )}
                                </div>
                            </div>
                        </NeonBorder>
                    </div>
                )}

                {/* --- FULL SCREEN CONTENT GENERATION RESULT MODAL (NON-CONTENT APP) --- */}
                {generatedContent && !isContentApp && (
                    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/98 backdrop-blur-3xl animate-fadeIn p-0 m-0 w-screen h-screen">
                        <div className="relative w-full h-full flex flex-col items-center justify-center p-4 md:p-8">
                            
                            {/* CLOSE BUTTON */}
                            <button 
                                onClick={() => setGeneratedContent(null)}
                                className="absolute top-4 right-4 md:top-6 md:right-6 z-[210] p-2 md:p-4 bg-white/10 rounded-full hover:bg-red-500/80 transition-colors group border border-white/20"
                            >
                                <X className="w-6 h-6 md:w-8 md:h-8 text-white group-hover:rotate-90 transition-transform" />
                            </button>

                            {/* CONTENT WRAPPER - SUPER VIP NEON 3D UPGRADE */}
                            <NeonBorder color="special" glowIntensity="high" className="w-full max-w-5xl h-full max-h-[100vh] md:max-h-[90vh] flex flex-col shadow-[0_0_100px_rgba(236,72,153,0.4)]">
                                <div className="relative w-full h-full flex flex-col bg-black overflow-hidden rounded-xl">
                                    <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-10 pointer-events-none"></div>
                                    <div className="absolute inset-0 bg-gradient-to-br from-pink-900/10 via-black to-purple-900/10 pointer-events-none"></div>
                                    
                                    {/* HEADER - STICKY & GLOWING */}
                                    <div className="shrink-0 p-4 md:p-6 border-b border-pink-500/30 flex flex-col gap-4 bg-black/90 backdrop-blur-xl z-20 sticky top-0 shadow-[0_10px_30px_rgba(0,0,0,0.8)]">
                                        <div className="flex items-center gap-3 md:gap-4">
                                            <div className="p-2 bg-gradient-to-br from-pink-600 to-purple-600 rounded-lg shadow-[0_0_15px_rgba(236,72,153,0.6)] animate-pulse">
                                                <BrainCircuit className="text-white w-6 h-6 md:w-8 md:h-8" />
                                            </div>
                                            <h2 className="text-lg md:text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white via-pink-200 to-purple-200 uppercase tracking-wider line-clamp-1 drop-shadow-[0_0_10px_rgba(236,72,153,0.5)]">
                                                KIẾN THỨC CHUYÊN GIA
                                            </h2>
                                        </div>
                                        {/* AUDIO PLAYER - PROMINENT */}
                                        <div className="w-full">
                                            <AudioPlayer 
                                                textToRead={generatedContent} 
                                                appName={currentViewData.summary?.app_name || "App"} 
                                                autoPlay={true} 
                                                externalAudioContext={audioContextRef.current}
                                            />
                                        </div>
                                    </div>

                                    {/* SCROLLABLE CONTENT AREA - DARK MODE & NEON TEXT */}
                                    <div className="flex-1 overflow-y-auto p-5 md:p-10 custom-scrollbar relative z-10 bg-black/80">
                                        <div className="prose prose-invert prose-pink max-w-none 
                                            prose-headings:font-black prose-headings:uppercase prose-headings:tracking-tight 
                                            prose-h1:text-3xl md:prose-h1:text-5xl prose-h1:text-transparent prose-h1:bg-clip-text prose-h1:bg-gradient-to-r prose-h1:from-cyan-300 prose-h1:to-pink-300 prose-h1:drop-shadow-[0_0_15px_rgba(236,72,153,0.5)]
                                            prose-h2:text-xl md:prose-h2:text-3xl prose-h2:text-pink-400 prose-h2:border-b prose-h2:border-pink-500/30 prose-h2:pb-2 prose-h2:mb-4
                                            prose-p:text-base md:prose-p:text-xl prose-p:leading-relaxed prose-p:text-gray-200 
                                            prose-strong:text-white prose-strong:font-black
                                            prose-blockquote:border-l-4 prose-blockquote:border-pink-500 prose-blockquote:bg-pink-900/20 prose-blockquote:p-4 md:prose-blockquote:p-6 prose-blockquote:rounded-r-xl prose-blockquote:text-lg md:prose-blockquote:text-2xl prose-blockquote:font-medium prose-blockquote:italic prose-blockquote:text-pink-200 prose-blockquote:shadow-[0_0_20px_rgba(236,72,153,0.1)]
                                            prose-li:text-base md:prose-li:text-xl prose-li:text-gray-300 prose-li:marker:text-pink-500">
                                            <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeRaw]}>{generatedContent}</ReactMarkdown>
                                        </div>
                                    </div>
                                    
                                    {/* FOOTER ACTIONS */}
                                    <div className="shrink-0 p-4 md:p-6 border-t border-pink-500/30 bg-black/90 backdrop-blur-md z-20 flex justify-end gap-4 shadow-[0_-10px_30px_rgba(0,0,0,0.8)]">
                                      <span className="text-xs font-mono text-gray-400 uppercase tracking-wider">Bảo vệ bản quyền nội dung • Chỉ sao chép qua nút Build App</span>
                                    </div>
                                </div>
                            </NeonBorder>
                        </div>
                    </div>
                )}


                {/* --- FULL SCREEN IMAGE GENERATION RESULT MODAL (8K ULTRA OVERLAY) --- */}
                {generatedImages.length > 0 && (
                    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/98 backdrop-blur-3xl animate-fadeIn p-0 m-0 w-screen h-screen">
                        <div className="relative w-full h-full flex flex-col items-center justify-center">
                            
                            {/* CLOSE BUTTON */}
                            <button 
                                onClick={() => setGeneratedImages([])}
                                className="absolute top-4 right-4 md:top-6 md:right-6 z-[210] p-2 md:p-4 bg-white/10 rounded-full hover:bg-red-500/80 transition-colors group border border-white/20"
                            >
                                <X className="w-6 h-6 md:w-8 md:h-8 text-white group-hover:rotate-90 transition-transform" />
                            </button>

                            {/* NEON WRAPPER FOR FULL IMAGE - MAXIMIZED AREA WITH RATIO CONTROL */}
                            <div className="w-full h-full relative flex items-center justify-center p-4 md:p-12 overflow-y-auto custom-scrollbar">
                                <div className={`grid gap-12 w-full max-w-7xl mx-auto items-center justify-center py-20 ${generatedImages.length > 1 ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'}`}>
                                    {generatedImages.map((img, idx) => (
                                        <div key={idx} className="flex flex-col items-center gap-6">
                                            <div 
                                                className={`relative bg-black shadow-2xl flex flex-col items-center justify-center overflow-visible transition-all duration-500 ease-out border border-white/10 rounded-xl ${getAspectRatioClass(selectedRatio)}`}
                                                style={{ maxHeight: '70vh', width: '100%' }}
                                            >
                                                {/* USE OBJECT CONTAIN TO PREVENT CROPPING & FULL SIZE */}
                                                <img src={img} alt={`Generated Result ${idx + 1}`} className="w-full h-full object-contain p-0 m-0 rounded-lg" />
                                                
                                                {/* Status Tag Overlay */}
                                                <div className="absolute top-4 left-4 px-4 py-1 bg-black/60 border border-green-500/50 rounded-full inline-flex items-center gap-2 backdrop-blur-md">
                                                    <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                                                    <span className="text-[10px] font-black text-green-400 uppercase tracking-widest">8K ULTRA #{idx + 1}</span>
                                                </div>
                                            </div>

                                            {/* MASSIVE NEON DOWNLOAD BUTTON */}
                                            <button 
                                                onClick={() => {
                                                    const link = document.createElement('a');
                                                    link.href = img;
                                                    link.download = `thien-vua-8k-${idx+1}-${Date.now()}.png`;
                                                    link.click();
                                                }}
                                                className="relative w-full group overflow-hidden rounded-full p-[2px] shadow-[0_0_30px_rgba(255,255,255,0.2)] hover:shadow-[0_0_50px_rgba(255,255,255,0.4)] transition-all duration-500 transform hover:scale-[1.02]"
                                            >
                                                <div className="absolute inset-[-100%] bg-[conic-gradient(from_0deg,cyan,blue,purple,pink,cyan)] animate-spin-slow opacity-60"></div>
                                                <div className="relative bg-black rounded-full px-6 py-3 flex items-center justify-center gap-3 backdrop-blur-xl group-hover:bg-white/5">
                                                    <Download size={18} className="text-white animate-bounce" />
                                                    <span className="text-sm font-black text-white uppercase tracking-[0.2em]">Tải Ảnh {idx + 1} (8K VIP)</span>
                                                </div>
                                            </button>

                                                    {/* BUTTON CHUYỂN ÁNH THÀNH VIDEO (OMNI FLASH 10S) */}
                                                    <div className="w-full mt-4 flex flex-col items-center gap-3">
                                                        {!generatedVideoMap[idx] && !convertingVideoMap[idx] && (
                                                            <button
                                                                onClick={() => handleConvertImageToVideo(img, idx)}
                                                                className="w-full py-3 px-5 rounded-2xl bg-gradient-to-r from-purple-600 via-pink-600 to-amber-500 hover:from-purple-500 hover:via-pink-500 hover:to-amber-400 text-white font-black text-xs md:text-sm uppercase tracking-wider flex items-center justify-center gap-2.5 shadow-[0_0_20px_rgba(236,72,153,0.5)] hover:shadow-[0_0_35px_rgba(236,72,153,0.8)] transition-all transform hover:scale-[1.02] active:scale-95 border border-white/20"
                                                            >
                                                                <Video className="w-4 h-4 md:w-5 md:h-5 animate-pulse text-amber-300" />
                                                                <span>CHUYỂN ÁNH THÀNH VIDEO (OMNI FLASH 10S)</span>
                                                            </button>
                                                        )}

                                                        {convertingVideoMap[idx] && (
                                                            <div className="w-full bg-black/90 border border-purple-500/50 p-4 rounded-2xl flex flex-col items-center gap-3 shadow-[0_0_30px_rgba(168,85,247,0.4)] animate-pulse">
                                                                <div className="flex items-center gap-3">
                                                                    <Loader2 className="w-5 h-5 text-purple-400 animate-spin" />
                                                                    <span className="text-xs md:text-sm font-black text-purple-300 uppercase tracking-widest">
                                                                        ⚡ ĐANG CHUYỂN ĐỔI VIDEO OMNI FLASH 10S ({videoProgressMap[idx] || 0}%)
                                                                    </span>
                                                                </div>
                                                                <div className="w-full bg-gray-900 rounded-full h-2.5 overflow-hidden border border-purple-500/30">
                                                                    <div 
                                                                        className="bg-gradient-to-r from-purple-500 via-pink-500 to-amber-400 h-full transition-all duration-300 shadow-[0_0_10px_purple]"
                                                                        style={{ width: `${videoProgressMap[idx] || 0}%` }}
                                                                    ></div>
                                                                </div>
                                                            </div>
                                                        )}

                                                        {generatedVideoMap[idx] && (
                                                            <div className="w-full flex flex-col items-center gap-3 mt-1 bg-black/95 p-4 rounded-2xl border border-purple-500/50 shadow-[0_0_35px_rgba(168,85,247,0.3)]">
                                                                <div className="flex items-center justify-between w-full px-1">
                                                                    <div className="flex items-center gap-2">
                                                                        <Sparkles className="w-4 h-4 text-amber-400 animate-spin-slow" />
                                                                        <span className="text-xs font-black text-amber-300 uppercase tracking-widest">
                                                                            VIDEO OMNI FLASH 10S (8K HD)
                                                                        </span>
                                                                    </div>
                                                                    <span className="text-[10px] font-mono text-gray-300 bg-purple-900/60 px-2.5 py-1 rounded-full border border-purple-500/30 font-bold">
                                                                        10 THỜI GIÂY
                                                                    </span>
                                                                </div>

                                                                <video 
                                                                    src={generatedVideoMap[idx]}
                                                                    controls
                                                                    autoPlay
                                                                    loop
                                                                    playsInline
                                                                    className="w-full rounded-xl border border-white/20 shadow-2xl max-h-[45vh] object-contain bg-black"
                                                                />

                                                                {/* KỊCH BẢN VIDEO & LỜI THOẠI TIẾNG VIỆT */}
                                                                <div className="w-full bg-purple-950/40 p-3.5 rounded-xl border border-purple-500/30 text-left space-y-2">
                                                                    <div className="flex items-center gap-2 text-pink-400 text-xs font-bold uppercase tracking-wider">
                                                                        <Film size={14} />
                                                                        <span>KỊCH BẢN VIDEO 10S & LỜI THOẠI TIẾNG VIỆT</span>
                                                                    </div>
                                                                    <div className="text-[11px] text-gray-300 space-y-1 font-mono leading-relaxed">
                                                                        <p><strong className="text-cyan-400">00:00 - 00:03:</strong> Cận cảnh thần thái 8K. Lời thoại: <em>"Xin chào! Hãy cùng khám phá vóc dáng & thần thái 8K xuất thần!"</em></p>
                                                                        <p><strong className="text-cyan-400">00:03 - 00:07:</strong> Lia máy điện ảnh mượt mà. Lời thoại: <em>"Phong cách K-Beauty điện ảnh siêu thực, sắc nét từng centimet!"</em></p>
                                                                        <p><strong className="text-cyan-400">00:07 - 00:10:</strong> Bắt trọn nụ cười rạng rỡ. Lời thoại: <em>"Tỏa sáng rạng rỡ và tự tin thể hiện phong cách của chính bạn!"</em></p>
                                                                    </div>
                                                                </div>

                                                                <button
                                                                    onClick={() => {
                                                                        const link = document.createElement('a');
                                                                        link.href = generatedVideoMap[idx];
                                                                        link.download = `omni-flash-video-10s-${idx + 1}-${Date.now()}.webm`;
                                                                        link.click();
                                                                    }}
                                                                    className="w-full py-2.5 px-4 bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-500 hover:to-green-500 text-white font-black text-xs uppercase tracking-widest rounded-xl flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(16,185,129,0.4)] transition-all"
                                                                >
                                                                    <Download size={16} />
                                                                    <span>TẢI VIDEO 10S NGAY (HD)</span>
                                                                </button>
                                                            </div>
                                                        )}
                                                    </div>

                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* --- FULL SCREEN WEBSITE PREVIEW MODAL --- */}
                {showWebsitePreview && (currentViewData.index_html_code || currentViewData.html_body_content) && (
                    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/98 backdrop-blur-3xl animate-fadeIn p-0 m-0 w-screen h-screen">
                        <div className="relative w-full h-full flex flex-col items-center justify-center">
                            
                            {/* CLOSE BUTTON */}
                            <div className="absolute top-4 right-4 md:top-6 md:right-6 z-[210] flex gap-4">
                                <button 
                                    onClick={handleDownloadIndexHtml}
                                    className="p-2 md:p-4 bg-green-600/80 rounded-full hover:bg-green-500 transition-colors group border border-white/20 flex items-center gap-2 px-4 md:px-6"
                                >
                                    <FileDown className="w-5 h-5 md:w-6 md:h-6 text-white" />
                                    <span className="text-white font-bold text-xs md:text-sm uppercase tracking-widest">
                                        {isWebsiteApp ? "TẢI index.html" : "TẢI MÃ NGUỒN"}
                                    </span>
                                </button>
                                <button 
                                    onClick={() => setShowWebsitePreview(false)}
                                    className="p-2 md:p-4 bg-white/10 rounded-full hover:bg-red-500/80 transition-colors group border border-white/20"
                                >
                                    <X className="w-6 h-6 md:w-8 md:h-8 text-white group-hover:rotate-90 transition-transform" />
                                </button>
                            </div>

                            {/* IFRAME CONTAINER */}
                            <div className="w-full h-full bg-white">
                                <iframe 
                                    srcDoc={`
                                        <script>
                                            window.GEMINI_API_KEY = "${process.env.GEMINI_API_KEY || ''}";
                                        </script>
                                        ${currentViewData.index_html_code || currentViewData.html_body_content}
                                    `} 
                                    className="w-full h-full border-0" 
                                    title="Website Preview"
                                    allowFullScreen
                                    sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-modals allow-downloads"
                                />
                            </div>
                        </div>
                    </div>
                )}

                {/* --- HISTORY MODAL --- */}
                {showHistory && (
                    <div className="fixed inset-0 z-[300] flex items-center justify-center bg-black/95 backdrop-blur-xl animate-fadeIn p-4 md:p-8 w-screen h-screen">
                        <NeonBorder color="special" glowIntensity="high" className="w-full max-w-4xl max-h-[90vh] flex flex-col bg-black rounded-2xl overflow-hidden shadow-[0_0_50px_rgba(236,72,153,0.3)]">
                            <div className="p-6 border-b border-white/10 flex justify-between items-center bg-white/5">
                                <div className="flex items-center gap-3">
                                    <History className="w-6 h-6 text-pink-400" />
                                    <h2 className="text-xl md:text-2xl font-black text-white uppercase tracking-widest">LỊCH SỬ DỮ LIỆU</h2>
                                </div>
                                <button onClick={() => setShowHistory(false)} className="p-2 hover:bg-white/10 rounded-full transition-colors">
                                    <X className="w-6 h-6 text-white" />
                                </button>
                            </div>
                            <div className="flex-1 overflow-y-auto p-6 space-y-4 custom-scrollbar">
                                {history.length === 0 ? (
                                    <div className="text-center text-gray-500 py-10 font-mono">Chưa có lịch sử dữ liệu.</div>
                                ) : (
                                    history.map((item, idx) => (
                                        <div key={idx} className="bg-white/5 border border-white/10 rounded-xl p-4 hover:bg-white/10 transition-colors flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                                            <div>
                                                <h3 className="text-lg font-bold text-white mb-1">{item.summary.app_name}</h3>
                                                <p className="text-sm text-gray-400 line-clamp-1">{item.summary.app_slogan}</p>
                                            </div>
                                            <button 
                                                onClick={() => handleRestore(item)}
                                                className="px-4 py-2 bg-pink-600 hover:bg-pink-500 text-white rounded-lg text-sm font-bold uppercase tracking-wider transition-colors shrink-0"
                                            >
                                                KHÔI PHỤC
                                            </button>
                                        </div>
                                    ))
                                )}
                            </div>
                        </NeonBorder>
                    </div>
                )}
            </div>
            </div>
        </>
      )}

      {activeTab === 'engine' && (
        <div className="space-y-8 animate-fadeIn">
          <div className="bg-red-950/20 border border-red-500/30 rounded-xl p-4 flex items-center gap-4 justify-center text-red-400"><Shield size={20} className="animate-pulse" /><span className="text-xs font-bold uppercase tracking-widest">MÃ NGUỒN ĐÃ KHÓA • VÔ HIỆU HÓA CHỈNH SỬA • CHỈ DÀNH CHO ADMIN</span></div>
          <GlassCard className="border-cyan-500/30 bg-cyan-950/5 relative overflow-hidden"><div className="absolute top-0 right-0 w-full h-1 bg-gradient-to-r from-transparent via-cyan-500 to-transparent opacity-50"></div><div className="flex items-center justify-between mb-4"><div className="flex items-center gap-3 text-cyan-400"><Cpu size={24} /><div><h3 className="text-xl font-bold font-mono tracking-widest flex items-center gap-2">SYSTEM PROMPT <Lock size={14} className="text-red-500" /></h3><p className="text-[10px] text-cyan-400/60 uppercase">LOGIC LÕI ĐƯỢC BẢO VỆ</p></div></div><div className="px-3 py-1.5 rounded-lg border border-red-500/30 bg-red-900/10 text-red-400 text-xs uppercase font-bold flex items-center gap-2 cursor-not-allowed opacity-70"><EyeOff size={14} /> ẨN NỘI DUNG</div></div><div className="relative group"><div className="absolute -inset-0.5 bg-cyan-500/10 rounded-lg blur opacity-10"></div><div className="relative bg-[#050912] p-6 rounded-lg border border-cyan-900/50 shadow-inner overflow-hidden"><pre className="text-cyan-100/70 font-mono text-sm whitespace-pre-wrap leading-relaxed blur-[0.5px] select-none pointer-events-none">{currentViewData.engine?.system_prompt}</pre></div></div></GlassCard>
          <GlassCard className="border-purple-500/30 bg-purple-950/5"><div className="flex items-center justify-between mb-4"><div className="flex items-center gap-3 text-purple-400"><Terminal size={24} /><div><h3 className="text-xl font-bold font-mono tracking-widest flex items-center gap-2">USER TEMPLATE <Lock size={14} className="text-red-500" /></h3><p className="text-[10px] text-purple-400/60 uppercase">CẤU TRÚC CHỈ ĐỌC</p></div></div><div className="px-3 py-1.5 rounded-lg border border-gray-700 bg-gray-900/50 text-gray-500 text-xs uppercase font-bold flex items-center gap-2 cursor-not-allowed"><FileCode size={14} /> CHỈ ĐỌC</div></div><pre className="bg-[#050912] p-6 rounded-lg overflow-x-auto border border-purple-900/50 text-purple-100/80 font-mono text-sm whitespace-pre-wrap leading-relaxed shadow-inner select-none">{currentViewData.engine?.user_prompt_template}</pre></GlassCard>
          <GlassCard className="border-green-500/30 bg-green-950/5"><div className="flex items-center justify-between mb-6"><div className="flex items-center gap-3 text-green-400"><Shield size={24} /><h3 className="text-xl font-bold font-mono tracking-widest">LOGIC & BẢO MẬT</h3></div></div><div className="grid grid-cols-1 md:grid-cols-2 gap-8"><div><h4 className="text-xs font-bold text-green-500 uppercase mb-3 tracking-widest border-b border-green-500/20 pb-1 inline-block">Logic Vòng Lặp (Loop)</h4><div className="bg-black/40 p-5 rounded-lg border border-green-900/30 text-gray-300 text-sm leading-relaxed">{currentViewData.engine?.loop_logic}</div></div><div><h4 className="text-xs font-bold text-green-500 uppercase mb-3 tracking-widest border-b border-green-500/20 pb-1 inline-block">Quy tắc Bảo mật</h4><ul className="space-y-2 bg-black/40 p-5 rounded-lg border border-green-900/30 text-gray-300 text-sm">{(currentViewData.security?.security_rules || []).map((r, i) => (<li key={i} className="flex gap-2"><span className="text-green-500">•</span> {r}</li>))}</ul></div></div></GlassCard>
        </div>
      )}
      {/* BOTTOM RETURN TO HOME BUTTON SECTION */}
      {onBack && (
        <div className="pt-12 pb-8 flex flex-col items-center justify-center">
          <button
            onClick={onBack}
            className="px-8 py-4 md:px-12 md:py-5 rounded-full bg-gradient-to-r from-purple-600 via-fuchsia-500 to-cyan-500 p-[3px] shadow-[0_0_50px_rgba(168,85,247,0.7)] hover:scale-105 active:scale-95 transition-all duration-300 group cursor-pointer"
          >
            <div className="px-8 py-3.5 rounded-full bg-black flex items-center gap-3 text-white font-black text-sm md:text-xl uppercase tracking-widest">
              <Home className="w-6 h-6 text-purple-400 group-hover:rotate-12 transition-transform animate-pulse" />
              <span>🏠 QUAY VỀ TRANG CHỦ BAN ĐẦU (LANDING PAGE)</span>
            </div>
          </button>
        </div>
      )}
    </div>
  );
});