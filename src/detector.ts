import fs from 'node:fs';
import path from 'node:path';
import { CONFIG } from './config.js';

export interface DetectionResult {
  targetPath: string;
  hasIndexHtml: boolean;
  totalFiles: number;
  totalSizeBytes: number;
}

/**
 * Resolves the directory to be deployed.
 * If user passes a path, uses it.
 * Otherwise checks: dist -> build -> out -> public -> current directory.
 */
export function resolveDeployDirectory(userSpecifiedPath?: string): DetectionResult {
  const cwd = process.cwd();
  let resolvedPath = '';

  if (userSpecifiedPath) {
    resolvedPath = path.resolve(cwd, userSpecifiedPath);
    if (!fs.existsSync(resolvedPath)) {
      throw new Error(`Specified path does not exist: ${userSpecifiedPath}`);
    }
    const stat = fs.statSync(resolvedPath);
    if (!stat.isDirectory()) {
      throw new Error(`Specified path is not a directory: ${userSpecifiedPath}`);
    }
  } else {
    // Check standard build folders first
    for (const candidate of CONFIG.DEFAULT_BUILD_DIRS) {
      const candidatePath = path.join(cwd, candidate);
      if (fs.existsSync(candidatePath) && fs.statSync(candidatePath).isDirectory()) {
        resolvedPath = candidatePath;
        break;
      }
    }

    // Fallback to current working directory
    if (!resolvedPath) {
      resolvedPath = cwd;
    }
  }

  // Scan folder stats
  const { totalFiles, totalSizeBytes, hasIndexHtml } = scanDirectory(resolvedPath);

  if (totalFiles === 0) {
    throw new Error(`Directory is empty: ${resolvedPath}`);
  }

  return {
    targetPath: resolvedPath,
    hasIndexHtml,
    totalFiles,
    totalSizeBytes,
  };
}

function scanDirectory(dir: string): { totalFiles: number; totalSizeBytes: number; hasIndexHtml: boolean } {
  let totalFiles = 0;
  let totalSizeBytes = 0;
  let hasIndexHtml = false;

  function walk(currentDir: string) {
    const entries = fs.readdirSync(currentDir, { withFileTypes: true });

    for (const entry of entries) {
      // Skip node_modules, git, and dotfiles
      if (entry.name === 'node_modules' || entry.name === '.git' || entry.name.startsWith('.')) {
        continue;
      }

      const fullPath = path.join(currentDir, entry.name);

      if (entry.isDirectory()) {
        walk(fullPath);
      } else if (entry.isFile()) {
        totalFiles++;
        const stat = fs.statSync(fullPath);
        totalSizeBytes += stat.size;

        if (entry.name.toLowerCase() === 'index.html' && path.relative(dir, fullPath) === 'index.html') {
          hasIndexHtml = true;
        }
      }
    }
  }

  walk(dir);
  return { totalFiles, totalSizeBytes, hasIndexHtml };
}
