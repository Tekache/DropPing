import { wifiDirectService } from './WifiDirectService';

export interface TransferProgress {
  progress: number;
  speed: number;
  timeRemaining: number;
  transferred: number;
}

/**
 * Real Android transfer adapter.
 * Nearby Connections provides native payload progress. File payload handling
 * is being wired into this adapter before transfer reliability is declared complete.
 */
class TransferService {
  async sendFile(fileUri: string): Promise<{ time: number; file: string }> {
    const startedAt = Date.now();
    const result = await wifiDirectService.sendFile(fileUri);
    return { ...result, time: result.time || Date.now() - startedAt };
  }

  async receiveFile(fileName: string, destinationDir = '/storage/emulated/0/DropPing'): Promise<string> {
    return wifiDirectService.receiveFile(destinationDir, fileName);
  }
}

export const transferService = new TransferService();
