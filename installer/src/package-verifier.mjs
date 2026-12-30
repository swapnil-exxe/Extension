import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

/**
 * Pure Node.js ZIP reader (zero external dependencies) supporting Store (0) and Deflate (8).
 */
function parseZipEntries(zipBuffer) {
  // Locate End of Central Directory (EOCD) signature 0x06054b50
  let eocdOffset = -1;
  for (let i = zipBuffer.length - 22; i >= Math.max(0, zipBuffer.length - 65557); i--) {
    if (zipBuffer.readUInt32LE(i) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) {
    throw new Error('Invalid ZIP archive: missing End of Central Directory.');
  }

  const totalEntries = zipBuffer.readUInt16LE(eocdOffset + 10);
  const cdOffset = zipBuffer.readUInt32LE(eocdOffset + 16);
  const files = {};

  let offset = cdOffset;
  for (let idx = 0; idx < totalEntries; idx++) {
    if (zipBuffer.readUInt32LE(offset) !== 0x02014b50) {
      throw new Error('Invalid ZIP central directory header.');
    }
    const compressionMethod = zipBuffer.readUInt16LE(offset + 10);
    const compressedSize = zipBuffer.readUInt32LE(offset + 20);
    const fileNameLen = zipBuffer.readUInt16LE(offset + 28);
    const extraLen = zipBuffer.readUInt16LE(offset + 30);
    const commentLen = zipBuffer.readUInt16LE(offset + 32);
    const localHeaderOffset = zipBuffer.readUInt32LE(offset + 42);

    const fileName = zipBuffer.subarray(offset + 46, offset + 46 + fileNameLen).toString('utf8');
    offset += 46 + fileNameLen + extraLen + commentLen;

    if (fileName.endsWith('/')) continue;

    if (zipBuffer.readUInt32LE(localHeaderOffset) !== 0x04034b50) {
      throw new Error(`Invalid local file header for ${fileName}`);
    }
    const localNameLen = zipBuffer.readUInt16LE(localHeaderOffset + 26);
    const localExtraLen = zipBuffer.readUInt16LE(localHeaderOffset + 28);
    const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
    const compressedData = zipBuffer.subarray(dataStart, dataStart + compressedSize);

    let data;
    if (compressionMethod === 0) {
      data = compressedData;
    } else if (compressionMethod === 8) {
      data = zlib.inflateRawSync(compressedData);
    } else {
      throw new Error(`Unsupported ZIP compression method ${compressionMethod} for ${fileName}`);
    }
    files[fileName] = data;
  }

  return files;
}

/**
 * Verify SHA-256 digest of a downloaded package buffer and safely extract it
 * (preventing zip-slip directory traversal) after validating manifest.json.
 */
export function verifySha256(buffer, expectedSha256) {
  const actual = crypto.createHash('sha256').update(buffer).digest('hex');
  if (expectedSha256 && actual.toLowerCase() !== String(expectedSha256).toLowerCase()) {
    throw new Error(`Package integrity check failed (expected ${expectedSha256}, got ${actual}).`);
  }
  return actual;
}

export async function verifyAndExtractPackage(zipBuffer, targetDir, expectedSha256 = null) {
  const sha256 = verifySha256(zipBuffer, expectedSha256);
  const files = parseZipEntries(zipBuffer);

  const manifestBuf = files['manifest.json'];
  if (!manifestBuf) {
    throw new Error('Invalid extension package: missing manifest.json.');
  }

  const manifest = JSON.parse(manifestBuf.toString('utf8'));
  if (manifest.manifest_version !== 3 || !manifest.name || !manifest.version) {
    throw new Error('Invalid extension manifest: must be Manifest V3 with name and version.');
  }

  const resolvedRoot = path.resolve(targetDir);
  fs.mkdirSync(resolvedRoot, { recursive: true });

  for (const [relName, content] of Object.entries(files)) {
    const destPath = path.resolve(resolvedRoot, relName);
    if (!destPath.startsWith(resolvedRoot + path.sep)) {
      throw new Error(`Blocked unsafe path in archive: ${relName}`);
    }
    fs.mkdirSync(path.dirname(destPath), { recursive: true });
    fs.writeFileSync(destPath, content);
  }

  return {
    sha256,
    manifest,
    extractedDir: resolvedRoot,
    fileCount: Object.keys(files).length
  };
}
