import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { CONFIG } from './config.js';

const require = createRequire(import.meta.url);
const archiver = require('archiver');

export interface PackageResult {
  buffer: Buffer;
  sizeBytes: number;
  fileCount: number;
}

/**
 * Compresses the target directory into an in-memory zip buffer.
 * Enforces size limits and checks for forbidden executable files.
 */
export async function packageDirectory(directoryPath: string): Promise<PackageResult> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let totalUncompressedBytes = 0;
    let fileCount = 0;

    const archive = archiver('zip', {
      zlib: { level: 9 }, // Maximum compression for fast network upload
    });

    archive.on('data', (chunk) => {
      chunks.push(chunk);
    });

    archive.on('error', (err) => {
      reject(err);
    });

    archive.on('end', () => {
      const buffer = Buffer.concat(chunks);
      resolve({
        buffer,
        sizeBytes: buffer.length,
        fileCount,
      });
    });

    // Walk files and add to archive with filtering
    function addFiles(currentDir: string, relativeDir: string = '') {
      const entries = fs.readdirSync(currentDir, { withFileTypes: true });

      for (const entry of entries) {
        const fullPath = path.join(currentDir, entry.name);
        const relPath = relativeDir ? `${relativeDir}/${entry.name}` : entry.name;

        // Skip sensitive / redundant files
        if (
          entry.name === 'node_modules' ||
          entry.name === '.git' ||
          entry.name.startsWith('.env') ||
          entry.name === '.DS_Store' ||
          entry.name === 'Thumbs.db'
        ) {
          continue;
        }

        if (entry.isDirectory()) {
          addFiles(fullPath, relPath);
        } else if (entry.isFile()) {
          const ext = path.extname(entry.name).toLowerCase();
          if (CONFIG.FORBIDDEN_EXTENSIONS.has(ext)) {
            archive.abort();
            return reject(
              new Error(
                `Security violation: Executable/server-side file detected: "${relPath}". Blink only allows static frontend assets.`
              )
            );
          }

          const stat = fs.statSync(fullPath);
          totalUncompressedBytes += stat.size;

          if (totalUncompressedBytes > CONFIG.MAX_UPLOAD_SIZE_BYTES) {
            archive.abort();
            return reject(
              new Error(
                `Upload size exceeded 50MB limit (Current: ${(totalUncompressedBytes / (1024 * 1024)).toFixed(1)}MB). Please remove large assets.`
              )
            );
          }

          fileCount++;
          archive.file(fullPath, { name: relPath });
        }
      }
    }

    try {
      addFiles(directoryPath);
      archive.finalize();
    } catch (err) {
      reject(err);
    }
  });
}
