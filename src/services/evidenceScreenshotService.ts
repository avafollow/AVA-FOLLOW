export interface PreparedEvidenceScreenshot {
  dataUrl: string;
  width: number;
  height: number;
  byteLength: number;
  entropyScore: number;
  sha256: string;
  mimeType: string;
  fileName?: string;
}

const LOCAL_USED_EVIDENCE_STORAGE_KEY = 'ava_used_evidence_hashes_v1';

interface ConsumedEvidenceRecord {
  sha256: string;
  taskId: string;
  platform: string;
  usedAt: string;
}

function getConsumedEvidenceHashes(): ConsumedEvidenceRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(LOCAL_USED_EVIDENCE_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function isEvidenceScreenshotAlreadyUsed(sha256: string, currentTaskId: string): ConsumedEvidenceRecord | null {
  if (!sha256) return null;
  const list = getConsumedEvidenceHashes();
  return list.find((item) => item.sha256 === sha256 && item.taskId !== currentTaskId) || null;
}

export function markEvidenceScreenshotUsed(sha256: string, taskId: string, platform: string): void {
  if (typeof window === 'undefined' || !sha256 || !taskId) return;
  try {
    const existing = getConsumedEvidenceHashes().filter(
      (item) => !(item.sha256 === sha256 && item.taskId === taskId)
    );
    existing.unshift({
      sha256,
      taskId,
      platform,
      usedAt: new Date().toISOString()
    });
    localStorage.setItem(LOCAL_USED_EVIDENCE_STORAGE_KEY, JSON.stringify(existing.slice(0, 120)));
  } catch {}
}

export async function computeStringSha256(input: string): Promise<string> {
  try {
    if (typeof crypto !== 'undefined' && crypto.subtle && typeof TextEncoder !== 'undefined') {
      const data = new TextEncoder().encode(input);
      const hashBuffer = await crypto.subtle.digest('SHA-256', data);
      return Array.from(new Uint8Array(hashBuffer))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
  } catch {}
  let h1 = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h1 ^= input.charCodeAt(i);
    h1 = Math.imul(h1, 0x01000193);
  }
  return `fb_${(h1 >>> 0).toString(16).padStart(8, '0')}_${input.length}`;
}

export async function prepareEvidenceScreenshot(file: File): Promise<PreparedEvidenceScreenshot> {
  if (!file || !file.type.startsWith('image/')) {
    throw new Error('Vui lòng chọn đúng tệp hình ảnh (PNG, JPG, WebP).');
  }
  if (file.size < 2500) {
    throw new Error('Ảnh chụp màn hình quá nhỏ hoặc bị lỗi. Vui lòng chụp lại rõ giao diện đã làm nhiệm vụ.');
  }

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Không đọc được dữ liệu ảnh.'));
    };
    reader.onerror = () => reject(new Error('Lỗi đọc tệp ảnh chụp màn hình.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Tệp ảnh không hợp lệ hoặc không giải mã được.'));
    image.src = rawDataUrl;
  });

  const width = img.naturalWidth || img.width;
  const height = img.naturalHeight || img.height;
  if (width < 200 || height < 200) {
    throw new Error(`Ảnh chụp quá nhỏ (${width}x${height}px). Cần ảnh chụp màn hình rõ nét từ 200x200px trở lên.`);
  }

  const maxSide = 1024;
  const scale = Math.min(1, maxSide / Math.max(width, height));
  const outW = Math.max(1, Math.round(width * scale));
  const outH = Math.max(1, Math.round(height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    const sha256 = await computeStringSha256(rawDataUrl);
    return {
      dataUrl: rawDataUrl,
      width,
      height,
      byteLength: Math.round((rawDataUrl.length * 3) / 4),
      entropyScore: 0.5,
      sha256,
      mimeType: file.type || 'image/jpeg',
      fileName: file.name
    };
  }

  ctx.drawImage(img, 0, 0, outW, outH);
  // Sample grayscale brightness distribution to detect blank/solid fake images
  const sampleW = Math.min(64, outW);
  const sampleH = Math.min(64, outH);
  const pixelData = ctx.getImageData(0, 0, sampleW, sampleH).data;
  const buckets = new Set<number>();
  for (let i = 0; i < pixelData.length; i += 4) {
    const lum = Math.round((pixelData[i] * 0.299 + pixelData[i + 1] * 0.587 + pixelData[i + 2] * 0.114) / 8);
    buckets.add(lum);
  }
  const entropyScore = Number((buckets.size / 32).toFixed(3));
  if (entropyScore < 0.12) {
    throw new Error('Ảnh chụp màn hình bị trắng/đen hoặc đơn sắc — không có nội dung giao diện nền tảng. Vui lòng chụp lại ảnh thật!');
  }

  const compressedUrl = canvas.toDataURL('image/jpeg', 0.78);
  const base64Body = compressedUrl.split(',')[1] || '';
  const byteLength = Math.floor((base64Body.length * 3) / 4);
  const sha256 = await computeStringSha256(base64Body);

  return {
    dataUrl: compressedUrl,
    width: outW,
    height: outH,
    byteLength,
    entropyScore,
    sha256,
    mimeType: 'image/jpeg',
    fileName: file.name
  };
}
