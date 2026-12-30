'use strict';

const zlib = require('zlib');

const PNG_SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

// Precompute CRC32 table for PNG chunk encoding
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function paethPredictor(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

/**
 * Decode an 8-bit non-interlaced PNG buffer into { width, height, rgba } in memory.
 */
function decodePNG(pngBuffer) {
  if (!Buffer.isBuffer(pngBuffer) || pngBuffer.length < 24) {
    throw new Error('Invalid PNG buffer');
  }
  if (!pngBuffer.subarray(0, 8).equals(PNG_SIGNATURE)) {
    throw new Error('Buffer is not a valid PNG');
  }

  let offset = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  let interlace = 0;
  const idatChunks = [];
  let palette = null;

  while (offset + 8 <= pngBuffer.length) {
    const length = pngBuffer.readUInt32BE(offset);
    const type = pngBuffer.subarray(offset + 4, offset + 8).toString('ascii');
    const dataStart = offset + 8;
    const dataEnd = dataStart + length;
    if (dataEnd + 4 > pngBuffer.length) break;

    const chunkData = pngBuffer.subarray(dataStart, dataEnd);
    if (type === 'IHDR') {
      width = chunkData.readUInt32BE(0);
      height = chunkData.readUInt32BE(4);
      bitDepth = chunkData[8];
      colorType = chunkData[9];
      interlace = chunkData[12];
    } else if (type === 'PLTE') {
      palette = chunkData;
    } else if (type === 'IDAT') {
      idatChunks.push(chunkData);
    } else if (type === 'IEND') {
      break;
    }
    offset = dataEnd + 4;
  }

  if (width <= 0 || height <= 0) {
    throw new Error('Missing or invalid PNG IHDR');
  }
  if (bitDepth !== 8) {
    throw new Error(`Unsupported PNG bit depth: ${bitDepth}`);
  }
  if (interlace !== 0) {
    throw new Error('Interlaced PNG is not supported');
  }

  const channelsMap = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 };
  const bpp = channelsMap[colorType];
  if (!bpp) {
    throw new Error(`Unsupported PNG color type: ${colorType}`);
  }

  const raw = zlib.inflateSync(Buffer.concat(idatChunks));
  const stride = width * bpp;
  const unfiltered = Buffer.alloc(height * stride);

  let rawPos = 0;
  for (let y = 0; y < height; y++) {
    const filterType = raw[rawPos++];
    const rowStart = y * stride;
    const prevRowStart = (y - 1) * stride;

    for (let x = 0; x < stride; x++) {
      const val = raw[rawPos++];
      const a = x >= bpp ? unfiltered[rowStart + x - bpp] : 0;
      const b = y > 0 ? unfiltered[prevRowStart + x] : 0;
      const c = (x >= bpp && y > 0) ? unfiltered[prevRowStart + x - bpp] : 0;

      let recon;
      switch (filterType) {
        case 0: recon = val; break;
        case 1: recon = (val + a) & 0xff; break;
        case 2: recon = (val + b) & 0xff; break;
        case 3: recon = (val + ((a + b) >> 1)) & 0xff; break;
        case 4: recon = (val + paethPredictor(a, b, c)) & 0xff; break;
        default: throw new Error(`Unsupported PNG filter type: ${filterType}`);
      }
      unfiltered[rowStart + x] = recon;
    }
  }

  const rgba = Buffer.alloc(width * height * 4);
  for (let i = 0, p = 0; i < width * height; i++, p += bpp) {
    const out = i * 4;
    if (colorType === 6) {
      rgba[out] = unfiltered[p];
      rgba[out + 1] = unfiltered[p + 1];
      rgba[out + 2] = unfiltered[p + 2];
      rgba[out + 3] = unfiltered[p + 3];
    } else if (colorType === 2) {
      rgba[out] = unfiltered[p];
      rgba[out + 1] = unfiltered[p + 1];
      rgba[out + 2] = unfiltered[p + 2];
      rgba[out + 3] = 255;
    } else if (colorType === 0) {
      const g = unfiltered[p];
      rgba[out] = g;
      rgba[out + 1] = g;
      rgba[out + 2] = g;
      rgba[out + 3] = 255;
    } else if (colorType === 4) {
      const g = unfiltered[p];
      rgba[out] = g;
      rgba[out + 1] = g;
      rgba[out + 2] = g;
      rgba[out + 3] = unfiltered[p + 1];
    } else if (colorType === 3 && palette) {
      const idx = unfiltered[p] * 3;
      rgba[out] = palette[idx] || 0;
      rgba[out + 1] = palette[idx + 1] || 0;
      rgba[out + 2] = palette[idx + 2] || 0;
      rgba[out + 3] = 255;
    }
  }

  return { width, height, rgba };
}

/**
 * Encode an 8-bit grayscale or RGBA buffer into a PNG buffer in memory.
 * @param {number} width
 * @param {number} height
 * @param {Buffer} data - Grayscale (1 byte/px) or RGBA (4 bytes/px)
 * @param {number} channels - 1 (grayscale) or 4 (RGBA)
 */
function encodePNG(width, height, data, channels = 1) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = channels === 1 ? 0 : 6; // color type: 0 grayscale, 6 RGBA
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace

  const stride = width * channels;
  const raw = Buffer.alloc(height * (stride + 1));
  for (let y = 0; y < height; y++) {
    const outRow = y * (stride + 1);
    raw[outRow] = 0; // filter type 0 (None) for speed
    data.copy(raw, outRow + 1, y * stride, (y + 1) * stride);
  }

  const compressed = zlib.deflateSync(raw, { level: 3 });
  return Buffer.concat([
    PNG_SIGNATURE,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0))
  ]);
}

/**
 * Assess image quality (luminance, contrast, resolution, dark background) in memory.
 */
function assessImageQuality(decoded) {
  const { width, height, rgba } = decoded;
  const pixelCount = width * height;
  if (pixelCount === 0) {
    return {
      width: 0,
      height: 0,
      meanLuminance: 0,
      stdDevLuminance: 0,
      darkPixelRatio: 0,
      lightPixelRatio: 0,
      isDarkBackground: false,
      isLowContrast: true,
      isSmallTextCandidate: true
    };
  }

  // Sample up to ~20,000 pixels for O(1) fast assessment
  const step = Math.max(1, Math.floor(pixelCount / 20000));
  let sum = 0;
  let sumSq = 0;
  let samples = 0;
  let darkCount = 0;
  let lightCount = 0;

  for (let i = 0; i < pixelCount; i += step) {
    const p = i * 4;
    const lum = 0.299 * rgba[p] + 0.587 * rgba[p + 1] + 0.114 * rgba[p + 2];
    sum += lum;
    sumSq += lum * lum;
    if (lum < 90) darkCount++;
    if (lum > 180) lightCount++;
    samples++;
  }

  const mean = sum / samples;
  const variance = Math.max(0, (sumSq / samples) - (mean * mean));
  const stdDev = Math.sqrt(variance);
  const darkPixelRatio = darkCount / samples;
  const lightPixelRatio = lightCount / samples;

  return {
    width,
    height,
    meanLuminance: Math.round(mean * 10) / 10,
    stdDevLuminance: Math.round(stdDev * 10) / 10,
    darkPixelRatio: Math.round(darkPixelRatio * 1000) / 1000,
    lightPixelRatio: Math.round(lightPixelRatio * 1000) / 1000,
    isDarkBackground: mean < 115 && darkPixelRatio > 0.55,
    isLowContrast: stdDev < 38,
    isSmallTextCandidate: width < 1400 && height < 900
  };
}

/**
 * Port of SniperHAT's makeEnhancedImage(_:invertColors:upscale:):
 * - Optional 2x bilinear upscale when width < 1400 && height < 900
 * - High-contrast grayscale (contrast = 2.2)
 * - Optional color inversion for white/light text on dark backgrounds
 */
function makeEnhancedPng(decoded, { invertColors = false, upscale = true, contrast = 2.2 } = {}) {
  const { width, height, rgba } = decoded;
  const gray = Buffer.alloc(width * height);

  for (let i = 0; i < width * height; i++) {
    const p = i * 4;
    let lum = 0.299 * rgba[p] + 0.587 * rgba[p + 1] + 0.114 * rgba[p + 2];
    // High-contrast boost around midpoint (matching CIColorContrast = 2.2)
    lum = (lum - 128) * contrast + 128;
    if (lum < 0) lum = 0;
    else if (lum > 255) lum = 255;

    if (invertColors) {
      lum = 255 - lum;
    }
    gray[i] = lum | 0;
  }

  let outWidth = width;
  let outHeight = height;
  let outGray = gray;

  if (upscale && width < 1400 && height < 900) {
    outWidth = width * 2;
    outHeight = height * 2;
    outGray = Buffer.alloc(outWidth * outHeight);

    for (let y = 0; y < outHeight; y++) {
      const sy = y * 0.5;
      const y0 = Math.min(height - 1, sy | 0);
      const y1 = Math.min(height - 1, y0 + 1);
      const fy = sy - y0;

      for (let x = 0; x < outWidth; x++) {
        const sx = x * 0.5;
        const x0 = Math.min(width - 1, sx | 0);
        const x1 = Math.min(width - 1, x0 + 1);
        const fx = sx - x0;

        const v00 = gray[y0 * width + x0];
        const v10 = gray[y0 * width + x1];
        const v01 = gray[y1 * width + x0];
        const v11 = gray[y1 * width + x1];

        const top = v00 + (v10 - v00) * fx;
        const bot = v01 + (v11 - v01) * fx;
        outGray[y * outWidth + x] = (top + (bot - top) * fy + 0.5) | 0;
      }
    }
  }

  return {
    width: outWidth,
    height: outHeight,
    pngBuffer: encodePNG(outWidth, outHeight, outGray, 1)
  };
}

module.exports = {
  decodePNG,
  encodePNG,
  assessImageQuality,
  makeEnhancedPng
};
