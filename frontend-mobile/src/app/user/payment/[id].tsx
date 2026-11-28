// app/user/payment/[id].tsx
import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Alert, Linking, TouchableOpacity, ScrollView } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { paymentService } from '../../../services/paymentService';
import { orderService } from '../../../services/orderService';
import Loading from '../../../components/common/Loading';
import CustomButton from '../../../components/common/CustomButton';
import { formatCurrency } from '../../../utils/formatCurrency';
import { colors, radius, spacing } from '../../../constants/colors';

const METHODS = [
  { key: 'qris', label: 'QRIS', icon: 'qr-code-outline' as const },
  { key: 'bank_transfer', label: 'Bank Transfer', icon: 'card-outline' as const },
  { key: 'ewallet', label: 'E-Wallet', icon: 'wallet-outline' as const },
  { key: 'credit_card', label: 'Kartu Kredit', icon: 'cash-outline' as const },
];

export default function PaymentScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [order, setOrder] = useState<any>(null);
  const [method, setMethod] = useState('qris');

  useEffect(() => {
    (async () => {
      try { const data = await orderService.getOrderById(id); setOrder(data); }
      catch {} finally { setLoading(false); }
    })();
  }, [id]);

  const onCreate = async () => {
    setCreating(true);
    try {
      const res = await paymentService.createPayment({ order_id: Number(id), payment_method: method });
      await Linking.openURL(res.redirect_url);
    } catch (e: any) {
      Alert.alert('Gagal membuat pembayaran', e?.message ?? 'Coba lagi');
    } finally { setCreating(false); }
  };

  const onSync = async () => {
    try {
      const res = await paymentService.syncPaymentStatus(id);
      Alert.alert('Sinkronisasi', res.message ?? 'Status diperbarui');
      router.replace(`/user/orders/${id}`);
    } catch (e: any) {
      Alert.alert('Gagal sinkron', e?.message ?? 'Coba lagi');
    }
  };

  if (loading || !order) return <Loading />;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.background }} contentContainerStyle={{ padding: spacing.md, paddingBottom: 100 }}>
      <Text style={styles.title}>Pembayaran</Text>
      <View style={styles.card}>
        <Text style={styles.label}>Kode Booking</Text>
        <Text style={styles.value}>{order.booking_code}</Text>
        <Text style={styles.label}>Total</Text>
        <Text style={[styles.value, { color: colors.accent, fontSize: 24 }]}>{formatCurrency(order.total_amount)}</Text>
      </View>

      <Text style={styles.section}>Metode Pembayaran</Text>
      {METHODS.map((m) => {
        const active = method === m.key;
        return (
          <TouchableOpacity key={m.key} onPress={() => setMethod(m.key)} style={[styles.method, active && { borderColor: colors.primary, backgroundColor: colors.card }]}>
            <Ionicons name={m.icon} size={22} color={active ? colors.primaryLight : colors.textMuted} />
            <Text style={[styles.methodText, active && { color: colors.primaryLight }]}>{m.label}</Text>
            {active ? <Ionicons name="checkmark-circle" size={22} color={colors.primaryLight} /> : null}
          </TouchableOpacity>
        );
      })}

      <CustomButton title="Bayar via Midtrans" onPress={onCreate} loading={creating} style={{ marginTop: spacing.lg }} />
      <CustomButton title="Saya Sudah Bayar / Sync" onPress={onSync} variant="outline" style={{ marginTop: spacing.sm }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  title: { color: colors.text, fontSize: 24, fontWeight: '800', marginBottom: spacing.md },
  card: { backgroundColor: colors.surface, borderRadius: radius.md, padding: spacing.md, borderWidth: 1, borderColor: colors.border },
  label: { color: colors.textMuted, fontSize: 12, marginTop: spacing.sm },
  value: { color: colors.text, fontSize: 15, fontWeight: '700' },
  section: { color: colors.text, fontSize: 17, fontWeight: '800', marginTop: spacing.lg, marginBottom: spacing.sm },
  method: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: spacing.md, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.surface, marginBottom: spacing.sm },
  methodText: { flex: 1, color: colors.text, fontWeight: '700', fontSize: 14 },
});