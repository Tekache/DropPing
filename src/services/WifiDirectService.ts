import { DeviceEventEmitter, NativeModules, PermissionsAndroid, Platform } from 'react-native';
import { ContactCard, NearbyDevice, TransferFile } from '../types';

const { DropPingNearby } = NativeModules;

type NearbyEventSubscription = { remove: () => void };
type NativeNearbyDevice = { endpointId: string; name: string; deviceType: 'android' };
export type NativeConnectionEvent = { endpointId: string; name?: string; authenticationDigits?: string; incoming?: boolean };

export type WifiDirectErrorCode = 'unsupported' | 'permission' | 'location' | 'wifi' | 'native' | 'discovery';

export class WifiDirectError extends Error {
  constructor(public code: WifiDirectErrorCode, message: string) {
    super(message);
    this.name = 'WifiDirectError';
  }
}

export type TransferBatchOffer = {
  batchId: string;
  files: Array<Omit<TransferFile, 'uri'>>;
  senderName: string;
  senderId: string;
  senderAvatar?: string;
  totalSize: number;
};

export type ContactOffer = { contact: ContactCard; senderName: string; senderId: string; senderAvatar?: string };
export type IncomingOffer = { kind: 'transfer'; offer: TransferBatchOffer } | { kind: 'contact'; offer: ContactOffer };
export type ProtocolMessage =
  | { type: 'transfer-offer'; offer: TransferBatchOffer }
  | { type: 'contact-offer'; offer: ContactOffer }
  | { type: 'transfer-decision'; accepted: boolean; reason?: string }
  | { type: 'file-ready'; batchId: string; index: number }
  | { type: 'transfer-cancelled'; batchId: string };

class WifiDirectService {
  private initialized = false;
  private discovering = false;
  private activeEndpointId?: string;
  private discoverySubscriptions: NearbyEventSubscription[] = [];
  private messageSubscriptions: NearbyEventSubscription[] = [];
  private messageQueue: string[] = [];
  private messageWaiters: Array<(message: string) => void> = [];

  isSupported() { return Platform.OS === 'android' && !!DropPingNearby; }

  async requestPermissions(): Promise<boolean> {
    if (Platform.OS !== 'android') throw new WifiDirectError('unsupported', 'Nearby sharing is available on Android in this build.');
    if (!DropPingNearby) throw new WifiDirectError('native', 'The Nearby Connections native module is missing. Build a new standalone APK.');
    const apiLevel = Number(Platform.Version);
    const permissions: string[] = apiLevel >= 31
      ? [PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN, PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT, PermissionsAndroid.PERMISSIONS.BLUETOOTH_ADVERTISE]
      : [PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION];
    if (apiLevel >= 33 && PermissionsAndroid.PERMISSIONS.NEARBY_WIFI_DEVICES) permissions.push(PermissionsAndroid.PERMISSIONS.NEARBY_WIFI_DEVICES);
    const missing: string[] = [];
    for (const permission of permissions.filter(Boolean)) if (!(await PermissionsAndroid.check(permission as Parameters<typeof PermissionsAndroid.check>[0]))) missing.push(permission);
    if (!missing.length) return true;
    const result = await PermissionsAndroid.requestMultiple(missing as Parameters<typeof PermissionsAndroid.requestMultiple>[0]);
    const denied = missing.filter((permission) => result[permission] !== PermissionsAndroid.RESULTS.GRANTED);
    if (denied.length) {
      const permanent = denied.some((permission) => result[permission] === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN);
      throw new WifiDirectError('permission', permanent
        ? 'Nearby device access is blocked. Open Android Settings → Apps → DropPing → Permissions and allow Nearby devices.'
        : 'Allow Nearby devices permission so DropPing can find phones close to you.');
    }
    return true;
  }

  async initialize(): Promise<void> {
    if (this.initialized) return;
    await this.requestPermissions();
    this.initialized = true;
  }

  async startDiscovery(onPeers: (peers: Array<NearbyDevice & { deviceAddress: string }>) => void): Promise<void> {
    await this.initialize();
    this.removeDiscoverySubscriptions();
    this.discoverySubscriptions.push(
      DeviceEventEmitter.addListener('nearbyDeviceFound', (device: NativeNearbyDevice) => onPeers([this.toNearbyDevice(device)])),
      DeviceEventEmitter.addListener('nearbyDeviceLost', ({ endpointId }: { endpointId: string }) => onPeers([])),
      DeviceEventEmitter.addListener('nearbyConnectionResult', (event: { endpointId: string; statusCode: number }) => {
        if (event.statusCode === 0) this.activeEndpointId = event.endpointId;
      }),
      DeviceEventEmitter.addListener('nearbyDisconnected', ({ endpointId }: { endpointId: string }) => {
        if (this.activeEndpointId === endpointId) this.activeEndpointId = undefined;
      }),
      DeviceEventEmitter.addListener('nearbyBytesReceived', ({ data }: { endpointId: string; data: string }) => this.emitMessage(data)),
    );
    try {
      await DropPingNearby.start('DropPing device');
      this.discovering = true;
    } catch (error) {
      throw new WifiDirectError('discovery', error instanceof Error ? error.message : 'Nearby discovery could not start. Turn on Bluetooth and Wi-Fi, then try again.');
    }
  }

  async stopDiscovery(): Promise<void> {
    this.removeDiscoverySubscriptions();
    if (this.discovering && DropPingNearby) await DropPingNearby.stop().catch(() => undefined);
    this.discovering = false;
    this.activeEndpointId = undefined;
  }

  async connectToPeer(deviceAddress: string): Promise<void> {
    await this.initialize();
    if (!DropPingNearby) throw new WifiDirectError('native', 'Nearby Connections is not available in this APK.');
    this.activeEndpointId = deviceAddress;
    await DropPingNearby.requestConnection(deviceAddress);
  }

  async acceptConnection(endpointId: string) { this.activeEndpointId = endpointId; return DropPingNearby.acceptConnection(endpointId); }
  async rejectConnection(endpointId: string) { return DropPingNearby.rejectConnection(endpointId); }

  onConnectionInfo(callback: (info: { endpointId: string; connected: boolean }) => void) {
    const result = DeviceEventEmitter.addListener('nearbyConnectionResult', (event: { endpointId: string; statusCode: number }) => callback({ endpointId: event.endpointId, connected: event.statusCode === 0 }));
    return () => result.remove();
  }

  onConnectionInitiated(callback: (event: NativeConnectionEvent) => void) {
    const result = DeviceEventEmitter.addListener('nearbyConnectionInitiated', (event: NativeConnectionEvent) => {
      this.activeEndpointId = event.endpointId;
      callback(event);
    });
    return () => result.remove();
  }

  watchIncomingOffers(onOffer: (offer: IncomingOffer) => void) {
    const subscription = DeviceEventEmitter.addListener('nearbyBytesReceived', ({ data }: { data: string }) => {
      try {
        const parsed = JSON.parse(data) as ProtocolMessage;
        if (parsed.type === 'transfer-offer') onOffer({ kind: 'transfer', offer: parsed.offer });
        if (parsed.type === 'contact-offer') onOffer({ kind: 'contact', offer: parsed.offer });
      } catch { /* non-protocol payload */ }
    });
    this.messageSubscriptions.push(subscription);
    return () => subscription.remove();
  }

  async sendTransferOffer(offer: TransferBatchOffer) { await this.sendProtocol({ type: 'transfer-offer', offer }); }
  async sendContactOffer(offer: ContactOffer) { await this.sendProtocol({ type: 'contact-offer', offer }); }
  async waitForTransferDecision() { const message = JSON.parse(await this.receiveMessage()) as ProtocolMessage; return message.type === 'transfer-decision' ? { accepted: message.accepted, reason: message.reason } : { accepted: false, reason: 'Invalid transfer response.' }; }
  async sendTransferDecision(accepted: boolean, reason?: string) { await this.sendProtocol({ type: 'transfer-decision', accepted, reason }); }
  async sendFileReady(batchId: string, index: number) { await this.sendProtocol({ type: 'file-ready', batchId, index }); }
  async waitForFileReady(batchId: string, index: number) { const message = JSON.parse(await this.receiveMessage()) as ProtocolMessage; if (message.type !== 'file-ready' || message.batchId !== batchId || message.index !== index) throw new Error('The receiver was not ready for the next file.'); }
  async cancelTransfer(batchId: string) { await this.sendProtocol({ type: 'transfer-cancelled', batchId }); }

  async sendFile(_fileUri: string): Promise<{ time: number; file: string }> { throw new Error('File payload integration is the next native transfer step; discovery now uses Nearby Connections.'); }
  async receiveFile(_folder: string, _fileName: string): Promise<string> { throw new Error('File payload integration is the next native transfer step; discovery now uses Nearby Connections.'); }

  destroy() { this.removeDiscoverySubscriptions(); this.messageSubscriptions.forEach((subscription) => subscription.remove()); this.messageSubscriptions = []; this.messageQueue = []; this.messageWaiters = []; this.initialized = false; }

  private async sendProtocol(message: ProtocolMessage) {
    if (!this.activeEndpointId) throw new Error('No connected nearby device.');
    await DropPingNearby.sendBytes(this.activeEndpointId, JSON.stringify(message));
  }

  private receiveMessage(): Promise<string> {
    if (this.messageQueue.length) return Promise.resolve(this.messageQueue.shift()!);
    return new Promise((resolve) => this.messageWaiters.push(resolve));
  }

  private emitMessage(message: string | { type: string; event: NativeConnectionEvent }) {
    if (typeof message !== 'string') return;
    const waiter = this.messageWaiters.shift();
    if (waiter) waiter(message); else this.messageQueue.push(message);
  }

  private removeDiscoverySubscriptions() { this.discoverySubscriptions.forEach((subscription) => subscription.remove()); this.discoverySubscriptions = []; }

  private toNearbyDevice(device: NativeNearbyDevice) {
    return { id: device.endpointId, deviceAddress: device.endpointId, name: device.name || 'Nearby Android device', deviceType: 'android' as const, avatar: (device.name || 'A').charAt(0).toUpperCase(), isOnline: true, visibilityMode: 'everyone' as const, isTrusted: false, signalStrength: 0, lastSeen: new Date() };
  }
}

export const wifiDirectService = new WifiDirectService();
