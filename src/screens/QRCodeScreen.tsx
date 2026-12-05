import React, { useState } from 'react';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import QRCode from 'react-native-qrcode-svg';
import { RootStackParamList } from '../navigation';
import { colors } from '../constants/colors';
import { typography } from '../constants/typography';
import { spacing, borderRadius } from '../constants/layout';
import { useAppStore } from '../store/useAppStore';

type Props = NativeStackScreenProps<RootStackParamList, 'QRCode'>;
type Mode = 'choice' | 'show' | 'scan';

export default function QRCodeScreen({ navigation }: Props) {
  const { userProfile } = useAppStore();
  const [mode, setMode] = useState<Mode>('choice');
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const qrData = JSON.stringify({ version: 1, service: 'dropping', id: userProfile.id, name: userProfile.displayName });

  const openScanner = async () => {
    if (!permission?.granted) {
      const result = await requestPermission();
      if (!result.granted) {
        Alert.alert('Camera permission required', 'Allow camera access to scan another DropPing user’s QR code.');
        return;
      }
    }
    setScanned(false);
    setMode('scan');
  };

  const onScanned = ({ data }: { data: string }) => {
    if (scanned) return;
    setScanned(true);
    try {
      const parsed = JSON.parse(data) as { service?: string; name?: string; id?: string };
      if (parsed.service !== 'dropping' || !parsed.id) throw new Error('This is not a DropPing pairing code.');
      Alert.alert('Device found', `${parsed.name || 'Nearby device'} is ready to pair. Keep both phones open and nearby.`, [
        { text: 'Continue', onPress: () => setMode('choice') },
      ]);
    } catch {
      Alert.alert('Invalid QR code', 'Scan a DropPing pairing QR code, not a general QR code.', [{ text: 'Try again', onPress: () => setScanned(false) }]);
    }
  };

  if (mode === 'scan') {
    return (
      <View style={styles.scannerContainer}>
        <View style={styles.scannerHeader}><Text style={styles.title}>Scan to pair</Text><TouchableOpacity onPress={() => setMode('choice')}><Text style={styles.closeText}>✕</Text></TouchableOpacity></View>
        <CameraView style={styles.camera} facing="back" barcodeScannerSettings={{ barcodeTypes: ['qr'] }} onBarcodeScanned={scanned ? undefined : onScanned} />
        <Text style={styles.scannerHint}>Point the camera at the other phone’s DropPing QR code.</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.scannerHeader}><View><Text style={styles.title}>Pair nearby</Text><Text style={styles.subtitle}>Choose how you want to connect</Text></View><TouchableOpacity style={styles.closeButton} onPress={() => navigation.goBack()}><Text style={styles.closeText}>✕</Text></TouchableOpacity></View>
      {mode === 'choice' && <View style={styles.choices}>
        <TouchableOpacity style={styles.choice} onPress={() => setMode('show')}><Text style={styles.choiceIcon}>▦</Text><View><Text style={styles.choiceTitle}>Show my QR code</Text><Text style={styles.choiceDescription}>Let the other person scan this phone</Text></View></TouchableOpacity>
        <TouchableOpacity style={styles.choice} onPress={openScanner}><Text style={styles.choiceIcon}>⌕</Text><View><Text style={styles.choiceTitle}>Scan a QR code</Text><Text style={styles.choiceDescription}>Scan the other person’s DropPing code</Text></View></TouchableOpacity>
      </View>}
      {mode === 'show' && <View style={styles.showPanel}>
        <TouchableOpacity onPress={() => setMode('choice')}><Text style={styles.backText}>‹ Pairing choices</Text></TouchableOpacity>
        <View style={styles.qrContainer}><QRCode value={qrData} size={220} color={colors.textPrimary} backgroundColor={colors.bgCards} /></View>
        <Text style={styles.name}>{userProfile.displayName}</Text><Text style={styles.subtitle}>The other phone can scan this code. Nearby discovery still needs both phones to keep DropPing open.</Text>
      </View>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bgPrimary, padding: spacing.base },
  scannerContainer: { flex: 1, backgroundColor: '#000' },
  scannerHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: spacing.base, paddingTop: spacing.xl },
  title: { fontSize: 22, fontFamily: typography.fonts.extrabold, color: colors.textPrimary },
  subtitle: { fontSize: 14, fontFamily: typography.fonts.regular, color: colors.textSecondary, marginTop: spacing.sm, lineHeight: 21 },
  closeButton: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.bgCards, justifyContent: 'center', alignItems: 'center' },
  closeText: { fontSize: 18, color: colors.textSecondary },
  choices: { gap: spacing.md, marginTop: spacing.xl },
  choice: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.base, borderWidth: 1, borderColor: colors.border, borderRadius: borderRadius.xl, backgroundColor: colors.bgCards },
  choiceIcon: { width: 46, height: 46, borderRadius: 23, textAlign: 'center', textAlignVertical: 'center', fontSize: 28, color: colors.accent, backgroundColor: colors.bgPrimary },
  choiceTitle: { fontSize: 16, fontFamily: typography.fonts.semibold, color: colors.textPrimary },
  choiceDescription: { fontSize: 12, color: colors.textSecondary, marginTop: 4 },
  showPanel: { alignItems: 'center', marginTop: spacing.lg },
  backText: { alignSelf: 'flex-start', color: colors.accent, fontFamily: typography.fonts.semibold },
  qrContainer: { padding: spacing.xl, backgroundColor: colors.bgCards, borderRadius: borderRadius.xxl, borderWidth: 1, borderColor: colors.border, marginTop: spacing.xl },
  name: { fontSize: 20, fontFamily: typography.fonts.bold, color: colors.textPrimary, textAlign: 'center', marginTop: spacing.xl },
  camera: { flex: 1 },
  scannerHint: { color: '#fff', textAlign: 'center', padding: spacing.lg, lineHeight: 21 },
});
