import React, { useCallback, useState } from "react";
import { View, Text, FlatList, Image, TouchableOpacity, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import { customerApi } from "../api";
import { Loading, ErrorBox, Card, Empty } from "../components/UI";
import { C } from "../theme";
import { rupiah, fmtDate, imageUrl, getList } from "../utils";

export default function FavoritesScreen({ navigation }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useFocusEffect(useCallback(() => {
    (async () => {
      try { setError(""); setItems(getList(await customerApi.getFavorites())); }
      catch (e) { setError(e.message); } finally { setLoading(false); }
    })();
  }, []));

  const remove = (cid) => Alert.alert("Hapus favorit?", "Hapus konser ini dari daftar favorit?", [
    { text: "Batal" },
    { text: "Hapus", style: "destructive", onPress: async () => {
      try { await customerApi.removeFavorite(cid); setItems((x) => x.filter((i) => Number(i.concert_id) !== Number(cid))); }
      catch (e) { Alert.alert("Gagal", e.message); }
    } },
  ]);

  if (loading) return <Loading />;
  return (
    <FlatList style={{ backgroundColor: C.bg }} data={items} keyExtractor={(i) => String(i.favorite_id ?? i.concert_id ?? i.id)} contentContainerStyle={{ padding: 18 }}
      ListHeaderComponent={<ErrorBox text={error} />}
      ListEmptyComponent={<Empty icon="heart" title="Belum ada konser favorit" text="Klik ikon hati pada konser untuk menyimpannya." />}
      renderItem={({ item }) => {
        const uri = imageUrl(item);
        return (
          <Card style={{ padding: 0, overflow: "hidden" }}>
            {uri ? <Image source={{ uri }} style={{ width: "100%", height: 150 }} /> : <View style={{ height: 100, backgroundColor: "#F3ECF9", alignItems: "center", justifyContent: "center" }}><Ionicons name="heart" size={36} color="#C6A3DE" /></View>}
            <View style={{ padding: 14 }}>
              <Text style={{ color: C.primary, fontSize: 10, fontWeight: "800" }}>{(item.genre || "KONSER").toUpperCase()}</Text>
              <Text style={{ fontSize: 18, fontWeight: "900", color: C.ink }}>{item.title}</Text>
              <Text style={{ color: C.muted }}>{item.artist || "Various Artists"}</Text>
              <Text style={{ color: "#475569", marginTop: 8 }}>📅 {fmtDate(item.event_date)}</Text>
              <Text style={{ color: "#475569" }}>📍 {item.location || item.venue || "-"}</Text>
              {item.price ? <Text style={{ fontWeight: "900", color: C.ink, marginTop: 8 }}>Mulai {rupiah(item.price)}</Text> : null}
              <View style={{ flexDirection: "row", gap: 8, marginTop: 12 }}>
                <TouchableOpacity onPress={() => navigation.navigate("EventDetail", { id: item.concert_id })} style={{ flex: 1, backgroundColor: C.ink, borderRadius: 12, padding: 12, alignItems: "center" }}>
                  <Text style={{ color: "#fff", fontWeight: "800" }}>Lihat Konser</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => remove(item.concert_id)} style={{ width: 46, borderRadius: 12, backgroundColor: "#FFF1F2", alignItems: "center", justifyContent: "center" }}>
                  <Ionicons name="trash" size={18} color="#F43F5E" />
                </TouchableOpacity>
              </View>
            </View>
          </Card>
        );
      }} />
  );
}
