import React, { useEffect, useState } from "react";
import { View, Text, ScrollView, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { customerApi } from "../api";
import { Loading, ErrorBox, Card, Btn } from "../components/UI";
import { C } from "../theme";
import { rupiah, fmtDate, getList, availableQuota } from "../utils";

export default function BookingScreen({ route, navigation }) {
  const { concertId, categoryId } = route.params;
  const [concert, setConcert] = useState(null);
  const [cat, setCat] = useState(null);
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const [c, k] = await Promise.all([customerApi.getConcertDetail(concertId), customerApi.getTicketCategories(concertId)]);
        const d = c?.data ?? c;
        const sel = getList(k).find((x) => String(x.id) === String(categoryId));
        if (!sel) throw new Error("Kategori tiket tidak ditemukan.");
        if (availableQuota(sel) <= 0) throw new Error("Tiket kategori ini sudah habis.");
        setConcert(d?.concert ?? d); setCat(sel);
      } catch (e) { setError(e.message); } finally { setLoading(false); }
    })();
  }, []);

  if (loading) return <Loading />;
  if (!concert || !cat) return <View style={{ padding: 20 }}><ErrorBox text={error} /></View>;

  const quota = availableQuota(cat);
  const max = Math.min(5, quota);
  const price = Number(cat.price) || 0;

  const book = async () => {
    try {
      setSubmitting(true); setError("");
      const r = await customerApi.createOrder({ concert_id: Number(concertId), ticket_category_id: Number(categoryId), quantity: qty });
      const d = r?.data ?? r;
      const orderId = d?.id ?? d?.order_id ?? d?.order?.id;
      if (!orderId) throw new Error("ID pesanan tidak ditemukan di response.");
      navigation.replace("Payment", { orderId });
    } catch (e) { setError(e.message); } finally { setSubmitting(false); }
  };

  const Row = ({ a, b }) => (<View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 10 }}>
    <Text style={{ color: C.muted }}>{a}</Text><Text style={{ fontWeight: "700", color: C.ink }}>{b}</Text></View>);

  return (
    <ScrollView style={{ backgroundColor: C.bg }} contentContainerStyle={{ padding: 18 }}>
      <Card>
        <Text style={{ fontSize: 20, fontWeight: "900", color: C.ink }}>{concert.title}</Text>
        <Text style={{ color: C.muted, marginTop: 2 }}>{concert.artist}</Text>
        <Text style={{ color: "#475569", marginTop: 10 }}>📅 {fmtDate(concert.event_date)}</Text>
        <Text style={{ color: "#475569", marginTop: 4 }}>📍 {concert.venue || concert.location || "-"}</Text>
      </Card>

      <Card>
        <Text style={{ fontWeight: "900", color: C.ink }}>Jumlah Tiket</Text>
        <Text style={{ color: C.muted, fontSize: 12, marginTop: 2 }}>Maksimal 5 tiket per pesanan.</Text>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 14, backgroundColor: C.bg, padding: 12, borderRadius: 14 }}>
          <View><Text style={{ fontWeight: "800", color: C.ink }}>{cat.name}</Text><Text style={{ color: C.muted, fontSize: 12 }}>{rupiah(price)} / tiket</Text></View>
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <TouchableOpacity disabled={qty <= 1} onPress={() => setQty(qty - 1)} style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: "#fff", borderWidth: 1, borderColor: C.border, alignItems: "center", justifyContent: "center", opacity: qty <= 1 ? 0.3 : 1 }}><Ionicons name="remove" size={18} color={C.ink} /></TouchableOpacity>
            <Text style={{ width: 36, textAlign: "center", fontSize: 20, fontWeight: "900", color: C.ink }}>{qty}</Text>
            <TouchableOpacity disabled={qty >= max} onPress={() => setQty(qty + 1)} style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: "#fff", borderWidth: 1, borderColor: C.border, alignItems: "center", justifyContent: "center", opacity: qty >= max ? 0.3 : 1 }}><Ionicons name="add" size={18} color={C.ink} /></TouchableOpacity>
          </View>
        </View>
      </Card>

      <Card>
        <Text style={{ fontWeight: "900", color: C.ink, marginBottom: 12 }}>Ringkasan Pesanan</Text>
        <Row a="Kategori" b={cat.name} /><Row a="Harga tiket" b={rupiah(price)} /><Row a="Jumlah" b={`${qty} tiket`} />
        <View style={{ borderTopWidth: 1, borderColor: C.border, paddingTop: 12, flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <Text style={{ fontWeight: "800", color: C.muted }}>Total Pembayaran</Text>
          <Text style={{ fontSize: 22, fontWeight: "900", color: C.primary }}>{rupiah(price * qty)}</Text>
        </View>
      </Card>
      <ErrorBox text={error} />
      <Btn title="Lanjut ke Pembayaran" icon="arrow-forward" onPress={book} loading={submitting} />
    </ScrollView>
  );
}
