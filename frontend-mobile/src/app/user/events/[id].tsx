// app/user/events/[id].tsx
import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, Image, StyleSheet, ActivityIndicator, TouchableOpacity } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { concertService } from '../../../services/concertService';
import { Concert } from '../../../types/event';
import { formatCurrency } from '../../../utils/formatCurrency';
import { formatDate, formatTime } from '../../../utils/formatDate';
import CustomButton from '../../../components/common/CustomButton';
import { colors, radius, spacing, gradients } from '../../../constants/colors';

export default function EventDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [concert, setConcert] = useState<Concert | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try { const data = await concertService.getConcertById(id); setConcert(data); }
      catch {} finally { setLoading(false); }
    })();
  }, [id]);

  if (loading || !concert) return <View style={styles.loading}><ActivityIndicator size="large" color={colors.primary} /></View>;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={styles.heroWrap}>
        <Image source={{ uri: concert.image_url || 'https://placehold.co/800x400/241A3D/A78BFA?text=Concert' }} style={styles.hero} />
        <LinearGradient colors={['transparent', colors.background]} style={styles.heroOverlay} />
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color={colors.white} />
        </TouchableOpacity>
      </View>

      <View style={styles.body}>
        <Text style={styles.title}>{concert.title}</Text>
        <Text style={styles.artist}>{concert.artist}</Text>

        <View style={styles.infoCard}>
          <InfoRow icon="calendar" text={`${formatDate(concert.event_date)} • ${formatTime(concert.event_time)}`} />
          <InfoRow icon="location" text={`${concert.venue}, ${concert.location}`} />
          {concert.genre ? <InfoRow icon="musical-notes" text={concert.genre} /> : null}
        </View>

        <Text style={styles.section}>Deskripsi</Text>
        <Text style={styles.desc}>{concert.description || 'Tidak ada deskripsi.'}</Text>

        <Text style={styles.section}>Kategori Tiket</Text>
        {(concert.categories ?? []).map((cat) => (
          <View key={cat.id} style={styles.categoryCard}>
            <View style={{ flex: 1 }}>
              <Text style={styles.categoryName}>{cat.name}</Text>
              {cat.benefits ? <Text style={styles.categoryBenefits}>{cat.benefits}</Text> : null}
              <Text style={styles.categoryQuota}>{cat.available_quota ?? cat.quota} tersedia</Text>
            </View>
            <Text style={styles.categoryPrice}>{formatCurrency(cat.price)}</Text>
          </View>
        ))}

        <CustomButton title="Beli Tiket" onPress={() => router.push(`/user/events/tickets?concertId=${concert.id}`)} style={{ marginTop: spacing.lg, marginBottom: spacing.xl }} />
      </View>
    </ScrollView>
  );
}

function InfoRow({ icon, text }: { icon: keyof typeof Ionicons.glyphMap; text: string }) {
  return (
    <View style={styles.infoRow}>
      <View style={styles.infoIcon}><Ionicons name={icon} size={16} color={colors.white} /></View>
      <Text style={styles.infoText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  loading: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background },
  heroWrap: { position: 'relative' },
  hero: { width: '100%', height: 260, backgroundColor: colors.card },
  heroOverlay: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 120 },
  backBtn: { position: 'absolute', top: 50, left: 16, backgroundColor: 'rgba(0,0,0,0.5)', padding: 8, borderRadius: 20 },
  body: { padding: spacing.md, marginTop: -30 },
  title: { color: colors.text, fontSize: 24, fontWeight: '800' },
  artist: { color: colors.primaryLight, fontSize: 16, fontWeight: '600', marginTop: 4, marginBottom: spacing.md },
  infoCard: { backgroundColor: colors.surface, borderRadius: radius.md, padding: spacing.md, borderWidth: 1, borderColor: colors.border },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 },
  infoIcon: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  infoText: { color: colors.textMuted, fontSize: 13, flex: 1 },
  section: { color: colors.text, fontSize: 17, fontWeight: '800', marginTop: spacing.lg, marginBottom: spacing.sm },
  desc: { color: colors.textMuted, fontSize: 14, lineHeight: 22 },
  categoryCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderRadius: radius.md, padding: spacing.md, marginBottom: spacing.sm, borderWidth: 1, borderColor: colors.border },
  categoryName: { color: colors.text, fontSize: 15, fontWeight: '700' },
  categoryBenefits: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  categoryQuota: { color: colors.textMuted, fontSize: 11, marginTop: 4 },
  categoryPrice: { color: colors.accent, fontSize: 15, fontWeight: '800' },
});