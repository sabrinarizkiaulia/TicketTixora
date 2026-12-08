import React, { useCallback, useState } from "react";
import { View, Text, FlatList, RefreshControl } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect } from "@react-navigation/native";
import QRCode from "react-native-qrcode-svg";
import { customerApi } from "../api";
import { Loading, ErrorBox, Card, Empty, Header } from "../components/UI";
import { C } from "../theme";
import { fmtDate, getList } from "../utils";

export default function TicketsScreen() {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const load = async () => {
    try { setError(""); setTickets(getList(await customerApi.getTickets())); }
    catch (e) { setError(e.message); } finally { setLoading(false); }
  };
  useFocusEffect(useCallback(() => { load(); }, []));

  if (loading) return <Loading />;
  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: C.bg }}>
      <FlatList data={tickets} keyExtractor={(i) => String(i.id)} contentContainerStyle={{ padding: 18 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} />}
        ListHeaderComponent={<><Header eyebrow="TRANSAKSI" title="E-Tiket Saya" subtitle="Tunjukkan QR ke panitia saat masuk." /><ErrorBox text={error} /></>}
        ListEmptyComponent={<Empty icon="ticket" title="Belum ada e-tiket" text="E-tiket muncul setelah pembayaran berhasil." />}
        renderItem={({ item }) => (
          <Card style={{ alignItems: "center" }}>
            <Text style={{ fontWeight: "900", fontSize: 16, color: C.ink, textAlign: "center" }}>{item.concert_title || item.title}</Text>
            <Text style={{ color: C.muted, marginBottom: 4 }}>{fmtDate(item.event_date)}{item.category_name ? ` • ${item.category_name}` : ""}</Text>
            <Text style={{ fontWeight: "900", letterSpacing: 1.5, color: C.primary, marginVertical: 8 }}>{item.ticket_code}</Text>
            <View style={{ backgroundColor: "#fff", padding: 12, borderRadius: 16, borderWidth: 1, borderColor: C.border }}>
              <QRCode value={item.qr_token || item.ticket_code || "TIXORA-TICKET"} size={170} ecl="H" />
            </View>
            <Text style={{ marginTop: 10, color: C.muted }}>Status: <Text style={{ color: C.green, fontWeight: "900" }}>{String(item.status || "").toUpperCase()}</Text></Text>
          </Card>
        )} />
    </SafeAreaView>
  );
}
