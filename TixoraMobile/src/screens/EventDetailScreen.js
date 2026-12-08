import React, { useEffect, useState } from "react";
import { View, Text, ScrollView, Image } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { customerApi } from "../api";
import { Loading, ErrorBox, Card, Btn } from "../components/UI";
import { C } from "../theme";
import { rupiah, fmtDate, imageUrl, getList, availableQuota } from "../utils";

export default function EventDetailScreen({ route, navigation }) {
  const { id } = route.params;
  const [concert, setConcert] = useState(null);
  const [cats, setCats] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [c, k] = await Promise.all([customerApi.getConcertDetail(id), customerApi.getTicketCategories(id)]);
        const d = c?.data ?? c;
        setConcert(d?.concert ?? d);
        setCats(getList(k));
      } catch (e) { setError(e.message); } finally { setLoading(false); }
    })();
  }, [id]);

  if (loading) return <Loading />;
  if (!concert) return <View style={{ padding: 20 }}><ErrorBox text={error || "Konser tidak ditemukan."} /></View>;
  const uri = imageUrl(concert);

  return (
    <ScrollView style={{ backgroundColor: C.bg }}>
      {uri ? <Image source={{ uri }} style={{ width: "100%", height: 240 }} /> : <View style={{ height: 160, backgroundColor: C.dark }} />}
      <View style={{ padding: 18 }}>
        <Text style={{ color: C.primary, fontWeight: "800", fontSize: 11, letterSpacing: 1 }}>{(concert.genre || "MUSIC EVENT").toUpperCase()}</Text>
        <Text style={{ fontSize: 26, fontWeight: "900", color: C.ink, marginTop: 4 }}>{concert.title}</Text>
        {concert.artist ? <Text style={{ color: C.muted, marginTop: 2 }}>{concert.artist}</Text> : null}
        <View style={{ flexDirection: "row", alignItems: "center", marginTop: 14 }}>
          <Ionicons name="calendar" size={16} color={C.primary} /><Text style={{ marginLeft: 8, color: "#475569" }}>{fmtDate(concert.event_date)}</Text>
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", marginTop: 8 }}>
          <Ionicons name="location" size={16} color={C.primary} /><Text style={{ marginLeft: 8, color: "#475569", flex: 1 }}>{concert.venue}{concert.location ? `, ${concert.location}` : ""}</Text>
        </View>
        {concert.description ? <Text style={{ marginTop: 16, color: "#475569", lineHeight: 21 }}>{concert.description}</Text> : null}

        <Text style={{ fontSize: 18, fontWeight: "900", color: C.ink, marginTop: 24, marginBottom: 12 }}>Pilih Kategori Tiket</Text>
        <ErrorBox text={error} />
        {cats.length === 0 && <Text style={{ color: C.muted }}>Belum ada kategori tiket.</Text>}
        {cats.map((k) => {
          const q = availableQuota(k);
          return (
            <Card key={k.id}>
              <Text style={{ color: C.primary, fontWeight: "800", fontSize: 12 }}>{(k.name || "").toUpperCase()}</Text>
              <Text style={{ fontSize: 22, fontWeight: "900", color: C.ink, marginTop: 4 }}>{rupiah(k.price)}</Text>
              <Text style={{ color: q > 0 ? C.green : C.red, fontWeight: "700", fontSize: 12, marginTop: 4 }}>{q > 0 ? `Tersedia ${q} tiket` : "Habis"}</Text>
              {k.description ? <Text style={{ color: C.muted, marginTop: 6 }}>{k.description}</Text> : null}
              <Btn title={q > 0 ? "Pesan Sekarang" : "Sold Out"} disabled={q <= 0} style={{ marginTop: 12 }}
                onPress={() => navigation.navigate("Booking", { concertId: id, categoryId: k.id })} />
            </Card>
          );
        })}
      </View>
    </ScrollView>
  );
}
