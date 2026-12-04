import React, { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useThemeStore } from '../store/useThemeStore';

import SplashScreen from '../screens/SplashScreen';
import HomeScreen from '../screens/HomeScreen';
import HistoryScreen from '../screens/HistoryScreen';
import SettingsScreen from '../screens/SettingsScreen';
import SendScreen from '../screens/SendScreen';
import TransferProgressScreen from '../screens/TransferProgressScreen';
import TransferCompleteScreen from '../screens/TransferCompleteScreen';
import ReceiveScreen from '../screens/ReceiveScreen';
import QRCodeScreen from '../screens/QRCodeScreen';
import ContactPreviewScreen from '../screens/ContactPreviewScreen';
import { ContactCard, TransferFile } from '../types';
import { TransferBatchOffer } from '../services/WifiDirectService';

export type RootStackParamList = {
  Splash: undefined;
  Main: undefined;
  Send: { deviceId: string; deviceName: string };
  TransferProgress: { files: TransferFile[]; batchId: string; deviceName: string; deviceId: string; direction: 'sent' | 'received' };
  TransferComplete: { fileName: string; fileSize: number; deviceName: string };
  Receive: { offer: TransferBatchOffer; autoAccept?: boolean };
  QRCode: undefined;
  ContactPreview: {
    mode: 'send' | 'receive';
    contact?: ContactCard;
    senderName?: string;
    senderId?: string;
    senderAvatar?: string;
    deviceId?: string;
  };
};

const Stack = createNativeStackNavigator<RootStackParamList>();

function MainShell({ navigation }: any) {
  const { colors: c } = useThemeStore();
  const [menuOpen, setMenuOpen] = useState(false);
  const [section, setSection] = useState<'Home' | 'History' | 'Settings'>('Home');
  const content = section === 'Home'
    ? <HomeScreen navigation={navigation} />
    : section === 'History'
      ? <HistoryScreen />
      : <SettingsScreen />;
  const select = (next: 'Home' | 'History' | 'Settings') => { setSection(next); setMenuOpen(false); };
  return (
    <View style={[styles.shell, { backgroundColor: c.bgPrimary }]}>
      <View style={[styles.topBar, { backgroundColor: c.bgSecondary, borderBottomColor: c.border }]}>
        <TouchableOpacity style={styles.menuButton} onPress={() => setMenuOpen(true)} accessibilityLabel="Open menu"><Text style={[styles.menuIcon, { color: c.textPrimary }]}>☰</Text></TouchableOpacity>
        <View style={styles.brand}><Text style={[styles.brandName, { color: c.textPrimary }]}>DropPing</Text><Text style={[styles.brandSection, { color: c.textSecondary }]}>{section}</Text></View>
        <TouchableOpacity style={[styles.qrButton, { borderColor: c.border }]} onPress={() => navigation.navigate('QRCode')}><Text style={{ color: c.accent, fontSize: 20 }}>⌗</Text><Text style={[styles.qrLabel, { color: c.textPrimary }]}>Pair</Text></TouchableOpacity>
      </View>
      <View style={styles.content}>{content}</View>
      <Modal visible={menuOpen} transparent animationType="fade" onRequestClose={() => setMenuOpen(false)}>
        <View style={styles.overlay}>
          <Pressable style={styles.backdrop} onPress={() => setMenuOpen(false)} />
          <View style={[styles.drawer, { backgroundColor: c.bgSecondary, borderRightColor: c.border }]}>
            <Text style={[styles.drawerTitle, { color: c.textPrimary }]}>DropPing</Text>
            <Text style={[styles.drawerSubtitle, { color: c.textSecondary }]}>Nearby sharing</Text>
            {(['Home', 'History', 'Settings'] as const).map((item) => <TouchableOpacity key={item} style={[styles.drawerItem, section === item && { backgroundColor: c.primary + '22' }]} onPress={() => select(item)}><Text style={[styles.drawerItemText, { color: section === item ? c.accent : c.textPrimary }]}>{item}</Text></TouchableOpacity>)}
            <TouchableOpacity style={styles.drawerItem} onPress={() => { setMenuOpen(false); navigation.navigate('QRCode'); }}><Text style={[styles.drawerItemText, { color: c.textPrimary }]}>QR pairing</Text></TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

export default function Navigation() {
  return (
    <NavigationContainer>
      <Stack.Navigator id="root-stack" screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Splash" component={SplashScreen} />
        <Stack.Screen name="Main" component={MainShell} />
        <Stack.Screen name="Send" component={SendScreen} options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
        <Stack.Screen name="TransferProgress" component={TransferProgressScreen} options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="TransferComplete" component={TransferCompleteScreen} options={{ presentation: 'modal', animation: 'fade' }} />
        <Stack.Screen name="Receive" component={ReceiveScreen} options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
        <Stack.Screen name="QRCode" component={QRCodeScreen} options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
        <Stack.Screen name="ContactPreview" component={ContactPreviewScreen} options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  shell: { flex: 1 },
  topBar: { height: 72, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, borderBottomWidth: 1 },
  menuButton: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center' },
  menuIcon: { fontSize: 25 },
  brand: { flex: 1, marginLeft: 8 },
  brandName: { fontSize: 18, fontWeight: '800' },
  brandSection: { fontSize: 11, marginTop: 1 },
  qrButton: { flexDirection: 'row', alignItems: 'center', gap: 5, borderWidth: 1, borderRadius: 18, paddingHorizontal: 11, paddingVertical: 7 },
  qrLabel: { fontSize: 12, fontWeight: '700' },
  content: { flex: 1 },
  overlay: { flex: 1, flexDirection: 'row' },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.48)' },
  drawer: { width: 280, paddingTop: 56, paddingHorizontal: 18, borderRightWidth: 1 },
  drawerTitle: { fontSize: 24, fontWeight: '800' },
  drawerSubtitle: { fontSize: 13, marginTop: 3, marginBottom: 28 },
  drawerItem: { paddingVertical: 15, paddingHorizontal: 14, borderRadius: 12, marginBottom: 5 },
  drawerItemText: { fontSize: 16, fontWeight: '600' },
});
