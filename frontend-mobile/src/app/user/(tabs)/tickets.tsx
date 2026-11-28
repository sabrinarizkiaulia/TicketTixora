// app/user/(tabs)/tickets.tsx
import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, FlatList, StyleSheet, RefreshControl, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { ticketService } from '../../../services/ticketService';
import { ETicket } from '../../../types/order';
import Loading from '../../../components/common/Loading';
import EmptyState from '../../../components/common/EmptyState';
import { formatDate } from '../../../utils/formatDate';
import { colors, radius, spacing } from '../../../constants/colors';

export default function MyTicketsScreen() {
  const router = useRouter();
  const [tickets, setTickets] = useState<ETicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try { const data = await ticketService.getMyTickets(); setTickets(data); }
    catch {} finally { setLoading(false); setRefreshing(false); }
  }, []);

  useEffect(() => { load(); }, [load]);
  if (loading) return <Loading />;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>E-Ticket Saya</Text>
      <FlatList
        data={tickets}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={{ padding: spacing.md, paddingBottom: 80 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={colors.primaryLight} />}
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.card} onPress={() => router.push(`/user/tickets/${item.id}`)}>
            <View style={styles.cardHeader}>
              <Text style={styles.concertTitle} numberOfLines={1}>{item.concert_title}</Text>
              <View style={styles.statusBadge}><Text style={styles.statusText}>{item.status}</Text></View>
            </View>
            <Text style={styles.category}>{item.category_name}</Text>
            <Text style={styles.meta}>{formatDate(item.event_date ?? '')} • {item.event_time}</Text>
            <Text style={styles.ticketCode}>{item.ticket_code}</Text>
          </TouchableOpacity>
        )}
        ListEmptyComponent={<EmptyState icon="ticket-outline" title="Belum ada e-ticket" subtitle="E-ticket muncul setelah pembayaran berhasil." />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  title: { color: colors.text, fontSize: 24, fontWeight: '800', padding: spacing.md },
  card: { backgroundColor: colors.surface, borderRadius: radius.md, padding: spacing.md, marginBottom: spacing.md, borderWidth: 1, borderColor: colors.border },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  concertTitle: { color: colors.text, fontSize: 16, fontWeight: '800', flex: 1, marginRight: 8 },
  statusBadge: { backgroundColor: colors.success, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  statusText: { color: colors.white, fontSize: 10, fontWeight: '800' },
  category: { color: colors.primaryLight, fontSize: 13, fontWeight: '600', marginTop: 4 },
  meta: { color: colors.textMuted, fontSize: 12, marginTop: 4 },
  ticketCode: { color: colors.accent, fontSize: 13, fontWeight: '800', marginTop: 8 },
});