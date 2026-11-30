export const PROTOCOL_VERSION = 1;
export const DEFAULT_CHUNK_SIZE = 256 * 1024;
export const MAX_CHUNK_SIZE = 1024 * 1024;
export const PAIRING_TTL_MS = 2 * 60 * 1000;

export type TransferCapability =
  | 'encrypted-socket'
  | 'chunk-resume'
  | 'byte-progress'
  | 'apk-transfer'
  | 'contact-card';

export type TransferSessionState =
  | 'offered'
  | 'accepted'
  | 'queued'
  | 'transferring'
  | 'paused'
  | 'retrying'
  | 'complete'
  | 'failed'
  | 'cancelled';

export type TransferFrame =
  | {
      type: 'hello';
      version: number;
      sessionId: string;
      peerId: string;
      capabilities: TransferCapability[];
      expiresAt: number;
    }
  | {
      type: 'offer';
      sessionId: string;
      batchId: string;
      files: Array<{ id: string; name: string; size: number; mimeType?: string | null; sha256?: string }>;
      totalSize: number;
    }
  | { type: 'decision'; sessionId: string; accepted: boolean; reason?: string }
  | { type: 'ready'; sessionId: string; fileId: string; offset: number }
  | { type: 'chunk'; sessionId: string; fileId: string; sequence: number; offset: number; length: number; checksum: string; payload: string }
  | { type: 'ack'; sessionId: string; fileId: string; sequence: number; nextOffset: number }
  | { type: 'pause'; sessionId: string; fileId?: string; reason?: string }
  | { type: 'resume'; sessionId: string; fileId?: string; offset: number }
  | { type: 'complete'; sessionId: string; fileId: string; sha256: string }
  | { type: 'cancel'; sessionId: string; reason?: string };

export type TransferSession = {
  sessionId: string;
  batchId: string;
  peerId: string;
  direction: 'sent' | 'received';
  state: TransferSessionState;
  createdAt: number;
  updatedAt: number;
  totalBytes: number;
  transferredBytes: number;
  currentFileId?: string;
  currentOffset: number;
  retryCount: number;
  capabilities: TransferCapability[];
};

export function isExpired(expiresAt: number, now = Date.now()): boolean {
  return expiresAt <= now;
}

export function isValidChunkSize(size: number): boolean {
  return Number.isInteger(size) && size > 0 && size <= MAX_CHUNK_SIZE;
}

export function validateFrame(frame: unknown): frame is TransferFrame {
  if (!frame || typeof frame !== 'object') return false;
  const candidate = frame as Partial<TransferFrame>;
  if (typeof candidate.type !== 'string' || typeof candidate.sessionId !== 'string' || !candidate.sessionId) return false;
  if ('version' in candidate && typeof candidate.version !== 'number') return false;
  if (candidate.type === 'chunk') {
    return typeof candidate.fileId === 'string'
      && Number.isInteger(candidate.sequence) && candidate.sequence >= 0
      && Number.isInteger(candidate.offset) && candidate.offset >= 0
      && Number.isInteger(candidate.length) && candidate.length > 0
      && typeof candidate.checksum === 'string'
      && typeof candidate.payload === 'string';
  }
  if (candidate.type === 'hello') return candidate.version === PROTOCOL_VERSION && typeof candidate.peerId === 'string' && Array.isArray(candidate.capabilities) && typeof candidate.expiresAt === 'number';
  if (candidate.type === 'offer') return typeof candidate.batchId === 'string' && Array.isArray(candidate.files) && typeof candidate.totalSize === 'number';
  return true;
}

export function createSessionId(prefix = 'dp'): string {
  const random = Math.random().toString(36).slice(2, 12);
  return `${prefix}-${Date.now().toString(36)}-${random}`;
}
