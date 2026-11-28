// app/user/(tabs)/explore.tsx
import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, FlatList, StyleSheet, RefreshControl } from 'react-native';
import { concertService } from '../../../services/concertService';
import { Concert } from '../../../types/event';
import EventCard from '../../../components/events/EventCard';
import Loading from '../../../components/common/Loading';
import EmptyState from '../../../components/common/EmptyState';
import { colors, spacing } from '../../../constants/colors';

export default function ExploreScreen() {
  const [concerts, setConcerts] = useState<Concert[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try { const data = await concertService.getAllConcerts(); setConcerts(data); }
    catch {} finally { setLoading(false); setRefreshing(false); }
  }, []);

  useEffect(() => { load(); }, [load]);
  if (loading) return <Loading />;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Explore Konser</Text>
      <FlatList
        data={concerts}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => <EventCard concert={item} />}
        contentContainerStyle={{ padding: spacing.md, paddingBottom: 80 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={colors.primaryLight} />}
        ListEmptyComponent={<EmptyState title="Belum ada konser" />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  title: { color: colors.text, fontSize: 24, fontWeight: '800', padding: spacing.md },
});