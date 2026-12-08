import React, { useCallback, useState } from "react";
import { View, Text, FlatList, TouchableOpacity, RefreshControl } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect } from "@react-navigation/native";
import { customerApi } from "../api";
import { Loading, ErrorBox, Card, StatusBadge, Empty, Header } from "../components/UI";
import { C } from "../theme";
import { rupiah, fmtDate, getList } from "../utils";

export default function OrdersScreen({ navigation }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const load = async () => {
    try { setError(""); setOrders(getList(await customerApi.getOrders())); }
    catch (e) { setError(e.message); } finally { setLoading(false); }
  };
  useFocusEffect(useCallback(() => { load(); }, []));

  if (loading) return <Loading />;
  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: C.bg }}>
      <FlatList data={orders} keyExtractor={(i) => String(i.id)} contentContainerStyle={{ padding: 18 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} />}
        ListHeaderComponent={<><Header eyebrow="TRANSAKSI" title="Pesanan Saya" subtitle="Riwayat pemesanan tiket kamu." /><ErrorBox text={error} /></>}
        ListEmptyComponent={<Empty icon="bag-handle" title="Belum ada pesanan" />}
        renderItem={({ item }) => (
          <TouchableOpacity onPress={() => navigation.navigate("OrderDetail", { id: item.id })}>
            <Card>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
                <Text style={{ fontWeight: "900", color: C.primary }}>{item.booking_code}</Text>
                <StatusBadge status={item.status} />
              </View>
              <Text style={{ fontWeight: "800", color: C.ink, fontSize: 16, marginTop: 8 }}>{item.concert_title}</Text>
              <Text style={{ color: C.muted, marginTop: 2 }}>{fmtDate(item.event_date || item.created_at)}</Text>
              <Text style={{ fontWeight: "900", color: C.ink, fontSize: 18, marginTop: 8 }}>{rupiah(item.total_amount)}</Text>
            </Card>
          </TouchableOpacity>
        )} />
    </SafeAreaView>
  );
}
