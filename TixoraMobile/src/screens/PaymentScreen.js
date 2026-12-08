import React, { useEffect, useState } from "react";
import { View, Text, ScrollView, Linking, Modal, TouchableOpacity } from "react-native";
import { WebView } from "react-native-webview";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { customerApi } from "../api";
import { SNAP_BASE } from "../config";
import { Loading, ErrorBox, Card, Btn } from "../components/UI";
import { C } from "../theme";
import { rupiah } from "../utils";

export default function PaymentScreen({ route, navigation }) {
  const { orderId } = route.params;
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [snapUrl, setSnapUrl] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const r = await customerApi.getOrderDetail(orderId);
        const d = r.data || r;
        if (d.status !== "PENDING") throw new Error(`Pesanan tidak dapat dibayar. Status: ${d.status}`);
        setOrder(d);
      } catch (e) { setError(e.message); } finally { setLoading(false); }
    })();
  }, [orderId]);

  const pay = async () => {
    try {
      setPaying(true); setError("");
      const r = await customerApi.createPayment(order.id, "bank_transfer");
      const d = r.data || r;
      const token = r.snap_token || d.snap_token;
      const redirect = r.redirect_url || d.redirect_url;
      if (!token && !redirect) throw new Error("Snap token tidak ditemukan dari server.");
      setSnapUrl(redirect || `${SNAP_BASE}/${token}`);
    } catch (e) { setError(e.message); } finally { setPaying(false); }
  };

  const finish = () => { setSnapUrl(null); navigation.replace("PaymentSuccess", { orderId: order.id }); };

  if (loading) return <Loading />;
  if (!order) return <View style={{ padding: 20 }}><ErrorBox text={error} /></View>;

  return (
    <ScrollView style={{ backgroundColor: C.bg }} contentContainerStyle={{ padding: 18 }}>
      <Text style={{ fontSize: 24, fontWeight: "900", color: C.ink }}>Selesaikan pembayaran</Text>
      <Text style={{ color: C.muted, marginVertical: 6 }}>Periksa kembali pesananmu sebelum membayar.</Text>
      <Card style={{ marginTop: 12 }}>
        <Text style={{ fontSize: 10, fontWeight: "800", color: "#A49AAF", letterSpacing: 1.5 }}>KODE BOOKING</Text>
        <Text style={{ fontSize: 20, fontWeight: "900", color: C.ink, marginTop: 4 }}>{order.booking_code}</Text>
        <Text style={{ color: C.muted, marginTop: 4 }}>{order.concert_title}</Text>
      </Card>
      <Card style={{ backgroundColor: "#F1EBF7" }}>
        <View style={{ flexDirection: "row" }}>
          <Ionicons name="shield-checkmark" size={22} color={C.primary} />
          <Text style={{ flex: 1, marginLeft: 10, color: "#6B5F78", lineHeight: 19 }}>Pembayaran diproses aman melalui Midtrans. Kamu bisa memilih metode pembayaran di halaman berikutnya.</Text>
        </View>
      </Card>
      <Card>
        <Text style={{ color: C.muted, fontSize: 12 }}>Total yang harus dibayar</Text>
        <Text style={{ fontSize: 32, fontWeight: "900", color: C.primary, marginVertical: 6 }}>{rupiah(order.total_amount)}</Text>
        <ErrorBox text={error} />
        <Btn title="Bayar Sekarang" icon="lock-closed" onPress={pay} loading={paying} />
      </Card>

      <Modal visible={!!snapUrl} animationType="slide" onRequestClose={finish}>
        <SafeAreaView style={{ flex: 1, backgroundColor: "#fff" }}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 14, borderBottomWidth: 1, borderColor: C.border }}>
            <Text style={{ fontWeight: "900", color: C.ink }}>Pembayaran Midtrans</Text>
            <TouchableOpacity onPress={finish}><Text style={{ color: C.primary, fontWeight: "800" }}>Selesai</Text></TouchableOpacity>
          </View>
          {snapUrl && (
            <WebView source={{ uri: snapUrl }} startInLoadingState
              onShouldStartLoadWithRequest={(req) => {
                if (!req.url.startsWith("http")) { Linking.openURL(req.url).catch(() => {}); return false; } // gojek://, shopeepay://, dll
                return true;
              }}
              onNavigationStateChange={(s) => {
                if (/transaction_status=(settlement|capture|pending)/.test(s.url) || /\/finish/.test(s.url)) finish();
              }} />
          )}
        </SafeAreaView>
      </Modal>
    </ScrollView>
  );
}
