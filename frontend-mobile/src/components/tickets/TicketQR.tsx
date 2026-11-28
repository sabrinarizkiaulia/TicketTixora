// components/tickets/TicketQR.tsx
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { colors, radius, spacing } from '../../constants/colors';

export default function TicketQR({ value, code }: { value: string; code: string }) {
  return (
    <View style={styles.container}>
      <QRCode value={value} size={220} backgroundColor={colors.white} color={colors.primaryDark} />
      <Text style={styles.code}>{code}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', backgroundColor: colors.white, padding: spacing.lg, borderRadius: radius.xl },
  code: { color: colors.primaryDark, fontWeight: '800', marginTop: spacing.md, fontSize: 16, letterSpacing: 1 },
});