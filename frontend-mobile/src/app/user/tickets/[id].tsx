// app/user/tickets/[id].tsx
import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { ticketService } from '../../../services/ticketService';
import { ETicket } from '../../../types/order';
import Loading from '../../../components/common/Loading';
import TicketQR from '../../../components/tickets/TicketQR';
import { formatDate } from '../../../utils/formatDate';
import { colors, radius, spacing } from '../../../constants/colors';

export default function TicketDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [ticket, setTicket] = useState<ETicket | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try { const data = await ticketService.getTicketById(id); setTicket(data); }
      catch {} finally { setLoading(false); }
    })();
  }, [id]);

  if (loading || !ticket) return <Loading />;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.background }} contentContainerStyle={{ padding: spacing.md }}>
      <Text style={styles.title}>{ticket.concert_title}</Text>
      <Text style={styles.sub}>{ticket.category_name}</Text>
      <Text style={styles.meta}>{formatDate(ticket.event_date ?? '')} • {ticket.event_time}</Text>
      <Text style={styles.meta}>{ticket.venue}, {ticket.location}</Text>

      <View style={{ marginTop: spacing.lg }}>
        <TicketQR value={ticket.qr_token} code={ticket.ticket_code} />
      </View>

      <View style={styles.statusRow}>
        <Text style={styles.statusLabel}>Status:</Text>
        <Text style={styles.statusValue}>{ticket.status}</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  title: { color: colors.text, fontSize: 20, fontWeight: '800' },
  sub: { color: colors.primaryLight, fontWeight: '700', marginTop: 4 },
  meta: { color: colors.textMuted, fontSize: 13, marginTop: 4 },
  statusRow: { flexDirection: 'row', marginTop: spacing.lg, justifyContent: 'center' },
  statusLabel: { color: colors.textMuted, marginRight: 6 },
  statusValue: { color: colors.success, fontWeight: '800' },
});