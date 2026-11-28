// app/user/events/tickets.tsx
import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, StyleSheet, TouchableOpacity } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { categoryService } from '../../../services/categoryService';
import { TicketCategory } from '../../../types/event';
import Loading from '../../../components/common/Loading';
import EmptyState from '../../../components/common/EmptyState';
import { formatCurrency } from '../../../utils/formatCurrency';
import { colors, radius, spacing } from '../../../constants/colors';

export default function SelectTicketScreen() {
  const { concertId } = useLocalSearchParams<{ concertId: string }>();
  const router = useRouter();
  const [categories, setCategories] = useState<TicketCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<number | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const data = await categoryService.getCategoriesByConcert(concertId);
        setCategories(data);
      } catch {} finally { setLoading(false); }
    })();
  }, [concertId]);

  if (loading) return <Loading />;
  const selectedCat = categories.find((c) => c.id === selected);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Pilih Kategori Tiket</Text>
      <FlatList
        data={categories}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={{ padding: spacing.md }}
        renderItem={({ item }) => {
          const active = selected === item.id;
          return (
            <TouchableOpacity
              onPress={() => setSelected(item.id)}
              style={[styles.card, active && { borderColor: colors.primary }]}
            >
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{item.name}</Text>
                {item.benefits ? <Text style={styles.benefits}>{item.benefits}</Text> : null}
                <Text style={styles.quota}>{item.available_quota ?? item.quota} tersedia</Text>
              </View>
              <Text style={styles.price}>{formatCurrency(item.price)}</Text>
            </TouchableOpacity>
          );
        }}
        ListEmptyComponent={<EmptyState title="Belum ada kategori tiket" />}
      />

      {selectedCat ? (
        <TouchableOpacity
          style={styles.footer}
          onPress={() =>
            router.push({
              pathname: '/user/checkout',
              params: {
                concertId: String(concertId),
                categoryId: String(selectedCat.id),
                categoryName: selectedCat.name,
                price: String(selectedCat.price),
              },
            })
          }
        >
          <Text style={styles.footerText}>
            Lanjut ke Checkout • {formatCurrency(selectedCat.price)}
          </Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  title: { color: colors.text, fontSize: 22, fontWeight: '800', padding: spacing.md },
  card: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: colors.surface, borderRadius: radius.md,
    padding: spacing.md, marginBottom: spacing.sm,
    borderWidth: 1.5, borderColor: colors.border,
  },
  name: { color: colors.text, fontSize: 15, fontWeight: '700' },
  benefits: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  quota: { color: colors.textMuted, fontSize: 11, marginTop: 4 },
  price: { color: colors.accent, fontSize: 15, fontWeight: '800' },
  footer: {
    backgroundColor: colors.primary, padding: spacing.md,
    alignItems: 'center', margin: spacing.md, borderRadius: radius.md,
  },
  footerText: { color: colors.white, fontWeight: '800', fontSize: 15 },
});