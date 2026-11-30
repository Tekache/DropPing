import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { TransferItem } from '../types';

interface TransferStore {
  activeTransfers: TransferItem[];
  transferHistory: TransferItem[];
  addTransfer: (transfer: TransferItem) => void;
  updateTransfer: (id: string, updates: Partial<TransferItem>) => void;
  pauseTransfer: (id: string) => void;
  resumeTransfer: (id: string) => void;
  retryTransfer: (id: string) => void;
  completeTransfer: (id: string) => void;
  failTransfer: (id: string, error?: string) => void;
  cancelTransfer: (id: string) => void;
  removeFromHistory: (id: string) => void;
  clearHistory: () => void;
  loadHistory: () => Promise<void>;
  saveHistory: () => Promise<void>;
  loadQueue: () => Promise<void>;
  saveQueue: () => Promise<void>;
}

const queueStatus = new Set(['pending', 'queued', 'transferring', 'paused', 'retrying']);

export const useTransferStore = create<TransferStore>((set, get) => ({
  activeTransfers: [],
  transferHistory: [],

  addTransfer: (transfer) => {
    set((state) => ({
      activeTransfers: [...state.activeTransfers, {
        ...transfer,
        status: queueStatus.has(transfer.status) ? transfer.status : 'queued',
        bytesTransferred: transfer.bytesTransferred || 0,
        resumeOffset: transfer.resumeOffset || 0,
        retryCount: transfer.retryCount || 0,
        queuedAt: transfer.queuedAt || new Date(),
      }],
    }));
    get().saveQueue();
  },

  updateTransfer: (id, updates) => {
    set((state) => ({ activeTransfers: state.activeTransfers.map((transfer) => transfer.id === id ? { ...transfer, ...updates } : transfer) }));
    get().saveQueue();
  },

  pauseTransfer: (id) => {
    set((state) => ({ activeTransfers: state.activeTransfers.map((transfer) => transfer.id === id && (transfer.status === 'transferring' || transfer.status === 'retrying') ? { ...transfer, status: 'paused' } : transfer) }));
    get().saveQueue();
  },

  resumeTransfer: (id) => {
    set((state) => ({ activeTransfers: state.activeTransfers.map((transfer) => transfer.id === id && transfer.status === 'paused' ? { ...transfer, status: 'queued', lastError: undefined } : transfer) }));
    get().saveQueue();
  },

  retryTransfer: (id) => {
    set((state) => ({ activeTransfers: state.activeTransfers.map((transfer) => transfer.id === id && (transfer.status === 'failed' || transfer.status === 'cancelled') ? { ...transfer, status: 'retrying', retryCount: (transfer.retryCount || 0) + 1, lastError: undefined } : transfer) }));
    get().saveQueue();
  },

  completeTransfer: (id) => {
    const transfer = get().activeTransfers.find((item) => item.id === id);
    if (!transfer) return;
    const completed = { ...transfer, status: 'complete' as const, progress: 100, bytesTransferred: transfer.fileSize, resumeOffset: transfer.fileSize };
    set((state) => ({ activeTransfers: state.activeTransfers.filter((item) => item.id !== id), transferHistory: [completed, ...state.transferHistory].slice(0, 100) }));
    get().saveHistory();
    get().saveQueue();
  },

  failTransfer: (id, error) => {
    const transfer = get().activeTransfers.find((item) => item.id === id);
    if (!transfer) return;
    const failed = { ...transfer, status: 'failed' as const, lastError: error };
    set((state) => ({ activeTransfers: state.activeTransfers.filter((item) => item.id !== id), transferHistory: [failed, ...state.transferHistory].slice(0, 100) }));
    get().saveHistory();
    get().saveQueue();
  },

  cancelTransfer: (id) => {
    set((state) => ({ activeTransfers: state.activeTransfers.map((transfer) => transfer.id === id ? { ...transfer, status: 'cancelled' } : transfer) }));
    get().saveQueue();
  },

  removeFromHistory: (id) => {
    set((state) => ({ transferHistory: state.transferHistory.filter((transfer) => transfer.id !== id) }));
    get().saveHistory();
  },

  clearHistory: () => {
    set({ transferHistory: [] });
    AsyncStorage.removeItem('dropPingHistory');
  },

  loadHistory: async () => {
    try {
      const saved = await AsyncStorage.getItem('dropPingHistory');
      if (saved) {
        const history = JSON.parse(saved).map((transfer: TransferItem) => ({ ...transfer, timestamp: new Date(transfer.timestamp), queuedAt: transfer.queuedAt ? new Date(transfer.queuedAt) : undefined }));
        set({ transferHistory: history });
      }
    } catch (error) {
      console.log('Load history error:', error);
    }
  },

  saveHistory: async () => {
    try {
      await AsyncStorage.setItem('dropPingHistory', JSON.stringify(get().transferHistory));
    } catch (error) {
      console.log('Save history error:', error);
    }
  },

  loadQueue: async () => {
    try {
      const saved = await AsyncStorage.getItem('dropPingQueue');
      if (saved) {
        const queue = JSON.parse(saved).map((transfer: TransferItem) => ({ ...transfer, timestamp: new Date(transfer.timestamp), queuedAt: transfer.queuedAt ? new Date(transfer.queuedAt) : undefined }));
        set({ activeTransfers: queue });
      }
    } catch (error) {
      console.log('Load queue error:', error);
    }
  },

  saveQueue: async () => {
    try {
      await AsyncStorage.setItem('dropPingQueue', JSON.stringify(get().activeTransfers));
    } catch (error) {
      console.log('Save queue error:', error);
    }
  },
}));
