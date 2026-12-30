import sharp from 'sharp';
import { findPresetIcon } from '../icons/catalog.js';

export const REQUIRED_ICON_SIZES = [16, 32, 48, 128] as const;
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5MB

export interface GeneratedIconSet {
  icon16: Buffer;
  icon32: Buffer;
  icon48: Buffer;
  icon128: Buffer;
}

/**
 * Render one of the 24 preset SVG icons into 16x16, 32x32, 48x48, and 128x128 PNG buffers.
 */
export async function generateIconsFromPreset(iconId: string): Promise<GeneratedIconSet> {
  const preset = findPresetIcon(iconId);
  if (!preset) {
    throw new Error(`Unknown preset icon ID: "${iconId}"`);
  }

  const svgBuffer = Buffer.from(preset.svg, 'utf8');
  const [icon16, icon32, icon48, icon128] = await Promise.all(
    REQUIRED_ICON_SIZES.map((size) =>
      sharp(svgBuffer, { density: 300 })
        .resize(size, size, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
        .png({ compressionLevel: 9 })
        .toBuffer()
    )
  );

  return { icon16, icon32, icon48, icon128 };
}

/**
 * Validate and convert a user-uploaded PNG/JPG/WEBP base64 image into square-cropped
 * 16x16, 32x32, 48x48, and 128x128 PNG buffers.
 */
export async function generateIconsFromUpload(base64DataUrl: string): Promise<GeneratedIconSet> {
  if (!base64DataUrl || typeof base64DataUrl !== 'string') {
    throw new Error('Missing uploaded image payload');
  }

  const match = base64DataUrl.match(/^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/i);
  if (!match) {
    throw new Error('Unsupported image format. Please upload a PNG, JPG, JPEG, or WEBP image.');
  }

  const inputBuffer = Buffer.from(match[2], 'base64');
  if (inputBuffer.length === 0 || inputBuffer.length > MAX_UPLOAD_BYTES) {
    throw new Error('Uploaded image must be between 1 byte and 5 MB.');
  }

  const meta = await sharp(inputBuffer).metadata();
  if (!meta.width || !meta.height || meta.width < 16 || meta.height < 16) {
    throw new Error('Image dimensions must be at least 16x16 pixels.');
  }
  if (!['png', 'jpeg', 'webp'].includes(meta.format || '')) {
    throw new Error(`Invalid image format "${meta.format}". Only PNG, JPEG, and WEBP are allowed.`);
  }

  // Square-crop centered and resize cleanly to each required extension icon size
  const [icon16, icon32, icon48, icon128] = await Promise.all(
    REQUIRED_ICON_SIZES.map((size) =>
      sharp(inputBuffer)
        .rotate() // Respect EXIF orientation
        .resize(size, size, {
          fit: 'cover',
          position: 'centre',
          kernel: sharp.kernel.lanczos3
        })
        .png({ compressionLevel: 9 })
        .toBuffer()
    )
  );

  return { icon16, icon32, icon48, icon128 };
}
