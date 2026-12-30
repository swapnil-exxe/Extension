export interface ProcessedUploadIcon {
  originalDataUrl: string;
  preview128: string;
  preview48: string;
  preview32: string;
  preview16: string;
  width: number;
  height: number;
  fileName: string;
}

const ALLOWED_TYPES = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];
const MAX_SIZE_BYTES = 5 * 1024 * 1024;

function renderSquarePng(img: HTMLImageElement, size: number): string {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  const minSide = Math.min(img.width, img.height);
  const sx = Math.floor((img.width - minSide) / 2);
  const sy = Math.floor((img.height - minSide) / 2);

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
  return canvas.toDataURL('image/png');
}

export async function processUploadedIconFile(file: File): Promise<ProcessedUploadIcon> {
  if (!ALLOWED_TYPES.includes(file.type.toLowerCase())) {
    throw new Error('Unsupported file type. Please upload PNG, JPG, JPEG, or WEBP.');
  }
  if (file.size > MAX_SIZE_BYTES) {
    throw new Error('Image is too large. Maximum file size is 5 MB.');
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Invalid or corrupted image file.'));
    el.src = dataUrl;
  });

  if (img.width < 16 || img.height < 16) {
    throw new Error('Image dimensions must be at least 16x16 pixels.');
  }

  const preview128 = renderSquarePng(img, 128);
  const preview48 = renderSquarePng(img, 48);
  const preview32 = renderSquarePng(img, 32);
  const preview16 = renderSquarePng(img, 16);

  return {
    originalDataUrl: preview128,
    preview128,
    preview48,
    preview32,
    preview16,
    width: img.width,
    height: img.height,
    fileName: file.name
  };
}
