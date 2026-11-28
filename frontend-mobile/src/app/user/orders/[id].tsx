// app/user/orders/[id].tsx
import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, Alert } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { orderService } from '../../../services/orderService';
import { Order } from '../../../types/order';
import Loading from '../../../components/common/Loading';
import CustomButton from '../../../components/common/CustomButton';
import { formatCurrency } from '../../../utils/formatCurrency';
import { formatDateTime } from '../../../utils/formatDate';
import { colors, radius, spacing } from '../../../constants/colors';

export default function OrderDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try { const data = await orderService.getOrderById(id); setOrder(data); }
    catch {} finally { setLoading(false); }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  const onCancel = async () => {
    Alert.alert('Batalkan Pesanan', 'Yakin ingin membatalkan pesanan ini?', [
      { text: 'Batal', style: 'cancel' },
      { text: 'Ya, Batalkan', style: 'destructive', onPress: async () => {
        try { await orderService.cancelOrder(id); load(); }
        catch (e: any) { Alert.alert('Gagal', e?.message ?? 'Tidak bisa membatalkan'); }
      } },
    ]);
  };

  if (loading || !order) return <Loading />;
  const canPay = order.status === 'PENDING';

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.background }} contentContainerStyle={{ padding: spacing.md, paddingBottom: 100 }}>
      <Text style={styles.title}>Detail Pesanan</Text>
      <View style={styles.card}>
        <Text style={styles.label}>Kode Booking</Text>
        <Text style={styles.value}>{order.booking_code}</Text>
        <Text style={styles.label}>Status</Text>
        <Text style={[styles.value, { color: order.status === 'PAID' ? colors.success : colors.warning }]}>{order.status}</Text>
        <Text style={styles.label}>Dibuat</Text>
        <Text style={styles.value}>{formatDateTime(order.created_at)}</Text>
        {order.expires_at ? (<>
          <Text style={styles.label}>Batas Bayar</Text>
          <Text style={styles.value}>{formatDateTime(order.expires_at)}</Text>
        </>) : null}
        <Text style={styles.label}>Total</Text>
        <Text style={[styles.value, { color: colors.accent, fontSize: 22 }]}>{formatCurrency(order.total_amount)}</Text>
      </View>

      <Text style={styles.section}>Item</Text>
      {(order.items ?? []).map((it) => (
        <View key={it.id} style={styles.itemRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.itemName}>{it.category_name}</Text>
            <Text style={styles.itemMeta}>{it.quantity} x {formatCurrency(it.unit_price)}</Text>
          </View>
          <Text style={styles.itemSubtotal}>{formatCurrency(it.subtotal)}</Text>
        </View>
      ))}

      {canPay ? (<>
        <CustomButton title="Bayar Sekarang" onPress={() => router.push(`/user/payment/${order.id}`)} style={{ marginTop: spacing.lg }} />
        <CustomButton title="Batalkan Pesanan" onPress={onCancel} variant="outline" style={{ marginTop: spacing.sm }} />
      </>) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  title: { color: colors.text, fontSize: 24, fontWeight: '800', marginBottom: spacing.md },
  card: { backgroundColor: colors.surface, borderRadius: radius.md, padding: spacing.md, borderWidth: 1, borderColor: colors.border },
  label: { color: colors.textMuted, fontSize: 12, marginTop: spacing.sm },
  value: { color: colors.text, fontSize: 15, fontWeight: '700' },
  section: { color: colors.text, fontSize: 17, fontWeight: '800', marginTop: spacing.lg, marginBottom: spacing.sm },
  itemRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderRadius: radius.md, padding: spacing.md, marginBottom: spacing.sm, borderWidth: 1, borderColor: colors.border },
  itemName: { color: colors.text, fontSize: 14, fontWeight: '700' },
  itemMeta: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  itemSubtotal: { color: colors.accent, fontWeight: '800' },
});