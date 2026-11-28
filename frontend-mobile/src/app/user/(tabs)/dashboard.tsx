// app/user/(tabs)/dashboard.tsx
import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, FlatList, StyleSheet, RefreshControl, TextInput, TouchableOpacity, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../../context/AuthContext';
import { concertService } from '../../../services/concertService';
import { Concert } from '../../../types/event';
import EventCard from '../../../components/events/EventCard';
import Loading from '../../../components/common/Loading';
import EmptyState from '../../../components/common/EmptyState';
import { colors, spacing, radius, gradients } from '../../../constants/colors';

export default function DashboardScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [concerts, setConcerts] = useState<Concert[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [query, setQuery] = useState('');

  const load = useCallback(async () => {
    try {
      const data = await concertService.getAllConcerts();
      setConcerts(data);
    } catch (e) {} finally { setLoading(false); setRefreshing(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = concerts.filter((c) => {
    const q = query.toLowerCase();
    return c.title.toLowerCase().includes(q) || c.artist.toLowerCase().includes(q) || c.location.toLowerCase().includes(q);
  });

  if (loading) return <Loading />;

  return (
    <View style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={colors.primaryLight} />}
        contentContainerStyle={{ paddingBottom: 80 }}
      >
        {/* Header */}
        <LinearGradient colors={gradients.primary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.headerGradient}>
          <View style={styles.headerTop}>
            <View>
              <Text style={styles.greeting}>Halo, {user?.name?.split(' ')[0] ?? 'Teman'} 👋</Text>
              <Text style={styles.subGreeting}>Mau nonton konser apa hari ini?</Text>
            </View>
            <TouchableOpacity onPress={() => router.push('/notifications')} style={styles.bell}>
              <Ionicons name="notifications" color={colors.white} size={22} />
            </TouchableOpacity>
          </View>

          <View style={styles.searchBox}>
            <Ionicons name="search" color={colors.textMuted} size={18} />
            <TextInput
              placeholder="Cari konser, artis, atau kota..."
              placeholderTextColor={colors.textMuted}
              value={query}
              onChangeText={setQuery}
              style={styles.searchInput}
            />
          </View>
        </LinearGradient>

        {/* Section Title */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Konser Terbaru</Text>
          <TouchableOpacity onPress={() => router.push('/user/(tabs)/explore')}>
            <Text style={styles.seeAll}>Lihat Semua</Text>
          </TouchableOpacity>
        </View>

        {/* List */}
        <View style={{ paddingHorizontal: spacing.md }}>
          {filtered.length === 0 ? (
            <EmptyState title="Belum ada konser" subtitle="Coba cek lagi nanti atau ubah kata kunci." />
          ) : (
            filtered.map((item) => <EventCard key={item.id} concert={item} />)
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  headerGradient: {
    paddingTop: 60, paddingBottom: spacing.lg, paddingHorizontal: spacing.md,
    borderBottomLeftRadius: 32, borderBottomRightRadius: 32,
  },
  headerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.lg },
  greeting: { color: colors.white, fontSize: 22, fontWeight: '800' },
  subGreeting: { color: 'rgba(255,255,255,0.85)', fontSize: 13, marginTop: 2 },
  bell: { backgroundColor: 'rgba(255,255,255,0.2)', padding: spacing.sm, borderRadius: radius.full },
  searchBox: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface,
    borderRadius: radius.md, paddingHorizontal: spacing.md, borderWidth: 1, borderColor: colors.border,
  },
  searchInput: { flex: 1, color: colors.text, paddingVertical: 12, marginLeft: spacing.sm },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: spacing.md },
  sectionTitle: { color: colors.text, fontSize: 18, fontWeight: '800' },
  seeAll: { color: colors.primaryLight, fontSize: 13, fontWeight: '700' },
});