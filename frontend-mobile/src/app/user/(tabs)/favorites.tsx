// app/user/(tabs)/favorites.tsx
import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, FlatList, StyleSheet, RefreshControl } from 'react-native';
import { concertService } from '../../../services/concertService';
import { Concert } from '../../../types/event';
import { useFavorites } from '../../../context/FavoriteContext';
import EventCard from '../../../components/events/EventCard';
import Loading from '../../../components/common/Loading';
import EmptyState from '../../../components/common/EmptyState';
import { colors, spacing } from '../../../constants/colors';

export default function FavoritesScreen() {
  const { ids, refresh } = useFavorites();
  const [concerts, setConcerts] = useState<Concert[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      await refresh();
      const all = await concertService.getAllConcerts();
      setConcerts(all.filter((c) => ids.includes(c.id)));
    } catch {} finally { setLoading(false); setRefreshing(false); }
  }, [refresh, ids]);

  useEffect(() => { load(); }, [load]);
  if (loading) return <Loading />;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Favorit Saya</Text>
      <FlatList
        data={concerts}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => <EventCard concert={item} />}
        contentContainerStyle={{ padding: spacing.md, paddingBottom: 80 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={colors.primaryLight} />}
        ListEmptyComponent={<EmptyState icon="heart-outline" title="Belum ada favorit" subtitle="Tambahkan konser ke favorit dari detail konser." />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  title: { color: colors.text, fontSize: 24, fontWeight: '800', padding: spacing.md },
});