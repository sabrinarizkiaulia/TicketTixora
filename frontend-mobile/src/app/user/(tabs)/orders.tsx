// app/user/(tabs)/orders.tsx
import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, FlatList, StyleSheet, RefreshControl, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { orderService } from '../../../services/orderService';
import { Order } from '../../../types/order';
import Loading from '../../../components/common/Loading';
import EmptyState from '../../../components/common/EmptyState';
import { formatCurrency } from '../../../utils/formatCurrency';
import { formatDateTime } from '../../../utils/formatDate';
import { colors, radius, spacing } from '../../../constants/colors';

const statusColor: Record<string, string> = {
  PENDING: colors.warning,
  PAID: colors.success,
  EXPIRED: colors.textMuted,
  CANCELLED: colors.danger,
};

export default function OrdersScreen() {
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try { const data = await orderService.getMyOrders(); setOrders(data); }
    catch {} finally { setLoading(false); setRefreshing(false); }
  }, []);

  useEffect(() => { load(); }, [load]);
  if (loading) return <Loading />;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Pesanan Saya</Text>
      <FlatList
        data={orders}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={{ padding: spacing.md, paddingBottom: 80 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={colors.primaryLight} />}
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.card} onPress={() => router.push(`/user/orders/${item.id}`)}>
            <View style={styles.rowBetween}>
              <Text style={styles.bookingCode}>{item.booking_code}</Text>
              <View style={[styles.badge, { backgroundColor: statusColor[item.status] ?? colors.card }]}>
                <Text style={styles.badgeText}>{item.status}</Text>
              </View>
            </View>
            <Text style={styles.concertTitle}>{item.concert_title ?? `Konser #${item.concert_id}`}</Text>
            <Text style={styles.meta}>{formatDateTime(item.created_at)}</Text>
            <View style={styles.rowBetween}>
              <Text style={styles.total}>{formatCurrency(item.total_amount)}</Text>
              <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
            </View>
          </TouchableOpacity>
        )}
        ListEmptyComponent={<EmptyState icon="receipt-outline" title="Belum ada pesanan" subtitle="Yuk pesan tiket konser pertamamu!" />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  title: { color: colors.text, fontSize: 24, fontWeight: '800', padding: spacing.md },
  card: { backgroundColor: colors.surface, borderRadius: radius.md, padding: spacing.md, marginBottom: spacing.md, borderWidth: 1, borderColor: colors.border },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  bookingCode: { color: colors.primaryLight, fontSize: 13, fontWeight: '700' },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  badgeText: { color: colors.white, fontSize: 11, fontWeight: '700' },
  concertTitle: { color: colors.text, fontSize: 16, fontWeight: '700', marginTop: 6 },
  meta: { color: colors.textMuted, fontSize: 12, marginTop: 2, marginBottom: 8 },
  total: { color: colors.accent, fontSize: 16, fontWeight: '800' },
});