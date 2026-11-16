import os from 'node:os';
import path from 'node:path';

export const CONFIG = {
  // Production server URL or local dev override via BLINK_SERVER_URL
  DEFAULT_SERVER_URL: process.env.BLINK_SERVER_URL || 'https://api.restrodash.in',
  
  // Maximum uncompressed upload size: 50MB
  MAX_UPLOAD_SIZE_BYTES: 50 * 1024 * 1024,

  // Allowed TTL durations in minutes
  ALLOWED_DURATIONS: [15, 35, 45] as const,
  DEFAULT_DURATION: 15,

  // Default directory candidates to look for
  DEFAULT_BUILD_DIRS: ['dist', 'build', 'out', 'public'],

  // Forbidden file extensions on frontend sites
  FORBIDDEN_EXTENSIONS: new Set([
    '.exe', '.bat', '.cmd', '.sh', '.bin', '.elf', '.msi',
    '.php', '.phtml', '.py', '.rb', '.cgi', '.pl'
  ]),

  // Local Blink cache/config directory
  CONFIG_DIR: path.join(os.homedir(), '.blink'),
};
