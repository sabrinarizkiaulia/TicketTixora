import React, { useCallback, useState } from "react";
import { View, Text, ScrollView, Alert, Linking } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import QRCode from "react-native-qrcode-svg";
import { customerApi } from "../api";
import { Loading, ErrorBox, Card, Btn, StatusBadge } from "../components/UI";
import { C } from "../theme";
import { rupiah, fmtDate } from "../utils";

export default function OrderDetailScreen({ route, navigation }) {
  const { id } = route.params;
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancelling, setCancelling] = useState(false);

  const load = async () => {
    try { const r = await customerApi.getOrderDetail(id); setOrder(r?.data || r || null); }
    catch (e) { setError(e.message); } finally { setLoading(false); }
  };
  useFocusEffect(useCallback(() => { load(); }, [id]));

  const cancel = () => Alert.alert("Batalkan pesanan?", "Yakin ingin membatalkan pesanan ini?", [
    { text: "Tidak" },
    { text: "Ya, Batalkan", style: "destructive", onPress: async () => {
      try { setCancelling(true); await customerApi.cancelOrder(id); await load(); Alert.alert("Berhasil", "Pesanan dibatalkan."); }
      catch (e) { Alert.alert("Gagal", e.message); } finally { setCancelling(false); }
    } },
  ]);

  if (loading) return <Loading />;
  if (!order) return <View style={{ padding: 20 }}><ErrorBox text={error || "Pesanan tidak ditemukan."} /></View>;

  const tickets = order.tickets || [];
  const status = String(order.status || "").toUpperCase();
  const q = order.latitude && order.longitude ? `${order.latitude},${order.longitude}` : encodeURIComponent(`${order.venue || ""} ${order.location || ""}`.trim());
  const mapUrl = `https://www.google.com/maps/search/?api=1&query=${q}`;

  return (
    <ScrollView style={{ backgroundColor: C.bg }} contentContainerStyle={{ padding: 18, paddingBottom: 40 }}>
      <Card>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <View><Text style={{ fontSize: 10, color: "#94A3B8", fontWeight: "800", letterSpacing: 1 }}>KODE BOOKING</Text>
            <Text style={{ fontSize: 20, fontWeight: "900", color: C.primary }}>{order.booking_code}</Text></View>
          <StatusBadge status={status} />
        </View>
        <Text style={{ fontSize: 18, fontWeight: "900", color: C.ink, marginTop: 14 }}>{order.concert_title}</Text>
        <Text style={{ color: C.muted }}>{order.artist || "-"}</Text>
        <Text style={{ color: "#475569", marginTop: 10 }}>📅 {fmtDate(order.event_date)}</Text>
        <Text style={{ color: "#475569", marginTop: 4 }}>📍 {order.venue || "-"}, {order.location || "-"}</Text>
        <Text style={{ fontSize: 10, color: "#94A3B8", fontWeight: "800", marginTop: 14 }}>TOTAL TAGIHAN</Text>
        <Text style={{ fontSize: 22, fontWeight: "900", color: C.primary }}>{rupiah(order.total_amount)}</Text>
      </Card>

      {tickets.length > 0 && (
        <>
          <Text style={{ fontSize: 18, fontWeight: "900", color: C.ink, marginVertical: 8 }}>🛡️ E-Tiket Kamu</Text>
          {tickets.map((t) => (
            <Card key={t.id} style={{ alignItems: "center", backgroundColor: "#F8FAFC" }}>
              <Text style={{ fontSize: 11, color: "#94A3B8", fontWeight: "800", letterSpacing: 1.5 }}>KODE TIKET</Text>
              <Text style={{ fontSize: 18, fontWeight: "900", color: C.ink, marginBottom: 12 }}>{t.ticket_code}</Text>
              <View style={{ backgroundColor: "#fff", padding: 14, borderRadius: 18, borderWidth: 1, borderColor: C.border }}>
                <QRCode value={t.qr_token || t.ticket_code || "TIXORA-TICKET"} size={180} ecl="H" />
              </View>
              <Text style={{ color: C.primary, fontWeight: "800", marginTop: 12 }}>Tunjukkan QR ke Panitia</Text>
              <Text style={{ color: C.muted, marginTop: 4 }}>Status: <Text style={{ color: C.green, fontWeight: "900" }}>{String(t.status || "").toUpperCase()}</Text></Text>
              <Btn title="Buka Navigasi (Maps)" icon="navigate" style={{ width: "100%", marginTop: 14 }} onPress={() => Linking.openURL(mapUrl)} />
            </Card>
          ))}
        </>
      )}

      {status === "PENDING" && (
        <View style={{ gap: 10 }}>
          <Btn title="Lanjutkan Pembayaran" onPress={() => navigation.navigate("Payment", { orderId: order.id })} />
          <Btn title="Batalkan Pesanan" variant="danger" onPress={cancel} loading={cancelling} />
        </View>
      )}
    </ScrollView>
  );
}
