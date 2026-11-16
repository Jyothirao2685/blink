import nodeMachineId from 'node-machine-id';
const { machineId } = nodeMachineId;
import crypto from 'node:crypto';
import os from 'node:os';
import fs from 'node:fs';
import path from 'node:path';
import { CONFIG } from './config.js';

let cachedMachineId: string | null = null;

/**
 * Gets a persistent hardware-based machine GUID.
 * Even if ~/.blink is wiped, the machine GUID stays identical.
 */
export async function getMachineId(): Promise<string> {
  if (cachedMachineId) {
    return cachedMachineId;
  }

  try {
    // Primary: Read OS machine ID (Registry on Win, /etc/machine-id on Linux, IOPlatformUUID on macOS)
    const id = await machineId();
    cachedMachineId = crypto.createHash('sha256').update(id).digest('hex').substring(0, 32);
    return cachedMachineId;
  } catch {
    // Secondary fallback: Hash stable system hardware parameters + stored file
    const fallbackId = generateFallbackId();
    cachedMachineId = fallbackId;
    return cachedMachineId;
  }
}

function generateFallbackId(): string {
  try {
    if (!fs.existsSync(CONFIG.CONFIG_DIR)) {
      fs.mkdirSync(CONFIG.CONFIG_DIR, { recursive: true });
    }

    const idFile = path.join(CONFIG.CONFIG_DIR, 'machine.id');
    if (fs.existsSync(idFile)) {
      const stored = fs.readFileSync(idFile, 'utf8').trim();
      if (stored.length >= 16) return stored;
    }

    // Build hash from system hardware specs
    const cpus = os.cpus();
    const cpuModel = cpus.length > 0 ? cpus[0].model : '';
    const totalMem = os.totalmem().toString();
    const platform = os.platform();
    const hostname = os.hostname();

    const hash = crypto
      .createHash('sha256')
      .update(`${hostname}-${platform}-${cpuModel}-${totalMem}`)
      .digest('hex')
      .substring(0, 32);

    fs.writeFileSync(idFile, hash, 'utf8');
    return hash;
  } catch {
    // Ultimate random session ID if filesystem write fails
    return crypto.randomBytes(16).toString('hex');
  }
}
