// components/events/EventCard.tsx
import React from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Concert } from '../../types/event';
import { colors, radius, spacing, gradients } from '../../constants/colors';
import { formatCurrency } from '../../utils/formatCurrency';
import { formatDate, formatTime } from '../../utils/formatDate';

export default function EventCard({ concert }: { concert: Concert }) {
  const router = useRouter();
  return (
    <TouchableOpacity activeOpacity={0.9} onPress={() => router.push(`/user/events/${concert.id}`)} style={styles.card}>
      <View style={styles.imageWrap}>
        <Image source={{ uri: concert.image_url || 'https://placehold.co/600x300/241A3D/A78BFA?text=Concert' }} style={styles.image} />
        <LinearGradient colors={['transparent', colors.background]} style={styles.imageOverlay} />
        <View style={styles.dateBadge}>
          <Text style={styles.dateDay}>{new Date(concert.event_date).getDate()}</Text>
          <Text style={styles.dateMonth}>{new Date(concert.event_date).toLocaleDateString('id-ID', { month: 'short' }).toUpperCase()}</Text>
        </View>
      </View>
      <View style={styles.body}>
        <Text style={styles.title} numberOfLines={2}>{concert.title}</Text>
        <Text style={styles.artist}>{concert.artist}</Text>
        <View style={styles.row}>
          <Ionicons name="location-outline" size={14} color={colors.primaryLight} />
          <Text style={styles.meta} numberOfLines={1}>{concert.venue}, {concert.location}</Text>
        </View>
        <View style={styles.footerRow}>
          <View>
            <Text style={styles.priceLabel}>Mulai dari</Text>
            <Text style={styles.price}>{formatCurrency(concert.price)}</Text>
          </View>
          <View style={styles.buyBtn}>
            <Ionicons name="arrow-forward" size={18} color={colors.white} />
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface, borderRadius: radius.lg, overflow: 'hidden',
    marginBottom: spacing.md, borderWidth: 1, borderColor: colors.border,
  },
  imageWrap: { position: 'relative' },
  image: { width: '100%', height: 160, backgroundColor: colors.card },
  imageOverlay: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 60 },
  dateBadge: {
    position: 'absolute', top: 12, left: 12,
    backgroundColor: colors.primary, borderRadius: radius.md,
    paddingHorizontal: 10, paddingVertical: 6, alignItems: 'center',
  },
  dateDay: { color: colors.white, fontSize: 18, fontWeight: '800', lineHeight: 20 },
  dateMonth: { color: colors.white, fontSize: 10, fontWeight: '700' },
  body: { padding: spacing.md },
  title: { color: colors.text, fontSize: 16, fontWeight: '800', marginBottom: 2 },
  artist: { color: colors.primaryLight, fontSize: 13, fontWeight: '600', marginBottom: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
  meta: { color: colors.textMuted, fontSize: 12, flex: 1 },
  footerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: spacing.sm },
  priceLabel: { color: colors.textMuted, fontSize: 10 },
  price: { color: colors.accent, fontSize: 16, fontWeight: '800' },
  buyBtn: { backgroundColor: colors.primary, width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
});