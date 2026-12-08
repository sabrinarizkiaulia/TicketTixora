import React, { useCallback, useEffect, useState } from "react";
import { View, Text, FlatList, TextInput, TouchableOpacity, ScrollView, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect } from "@react-navigation/native";
import { customerApi } from "../api";
import ConcertCard from "../components/ConcertCard";
import { Loading, ErrorBox, Empty, Header } from "../components/UI";
import { C } from "../theme";
import { getList } from "../utils";

const GENRES = ["", "Pop", "Rock", "Indie", "Jazz", "EDM", "Festival"];
const favId = (i) => Number(i.concert_id ?? i.concert?.id ?? i.id);

export default function EventsScreen({ navigation }) {
  const [concerts, setConcerts] = useState([]);
  const [favs, setFavs] = useState([]);
  const [search, setSearch] = useState("");
  const [genre, setGenre] = useState("");
  const [location, setLocation] = useState("");
  const [loading, setLoading] = useState(true);
  const [favLoading, setFavLoading] = useState(null);
  const [error, setError] = useState("");

  const load = useCallback(async (f = {}) => {
    try {
      setLoading(true); setError("");
      const q = new URLSearchParams();
      if (f.search?.trim()) q.set("search", f.search.trim());
      if (f.genre) q.set("genre", f.genre);
      if (f.location?.trim()) q.set("location", f.location.trim());
      setConcerts(getList(await customerApi.getConcerts(q.toString())));
    } catch (e) { setConcerts([]); setError(e.message); } finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);
  useFocusEffect(useCallback(() => { customerApi.getFavorites().then((r) => setFavs(getList(r))).catch(() => setFavs([])); }, []));

  const isFav = (id) => favs.some((i) => favId(i) === Number(id));
  const toggle = async (c) => {
    try {
      setFavLoading(c.id);
      if (isFav(c.id)) { await customerApi.removeFavorite(c.id); setFavs((x) => x.filter((i) => favId(i) !== Number(c.id))); }
      else { await customerApi.addFavorite(c.id); setFavs((x) => [...x, { concert_id: c.id }]); }
    } catch (e) { Alert.alert("Gagal", e.message); } finally { setFavLoading(null); }
  };

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: C.bg }}>
      <FlatList
        data={loading ? [] : concerts}
        keyExtractor={(i) => String(i.id)}
        contentContainerStyle={{ padding: 18 }}
        ListHeaderComponent={
          <View>
            <Header eyebrow="TEMUKAN ACARA" title="Jelajahi Konser" subtitle="Temukan konser yang ingin kamu nikmati." />
            <View style={{ flexDirection: "row", alignItems: "center", backgroundColor: "#fff", borderWidth: 1, borderColor: C.border, borderRadius: 14, paddingHorizontal: 12 }}>
              <Ionicons name="search" size={18} color="#94A3B8" />
              <TextInput value={search} onChangeText={setSearch} placeholder="Cari nama konser atau artis..." onSubmitEditing={() => load({ search, genre, location })}
                style={{ flex: 1, height: 46, marginLeft: 8 }} returnKeyType="search" />
            </View>
            <TextInput value={location} onChangeText={setLocation} placeholder="Lokasi konser" onSubmitEditing={() => load({ search, genre, location })}
              style={{ height: 46, backgroundColor: "#fff", borderWidth: 1, borderColor: C.border, borderRadius: 14, paddingHorizontal: 14, marginTop: 10 }} />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 12 }}>
              {GENRES.map((g) => (
                <TouchableOpacity key={g || "all"} onPress={() => { setGenre(g); load({ search, genre: g, location }); }}
                  style={{ paddingHorizontal: 16, paddingVertical: 8, borderRadius: 99, marginRight: 8, backgroundColor: genre === g ? C.primary : "#fff", borderWidth: 1, borderColor: genre === g ? C.primary : C.border }}>
                  <Text style={{ fontWeight: "700", color: genre === g ? "#fff" : C.ink }}>{g || "Semua"}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <TouchableOpacity onPress={() => load({ search, genre, location })} style={{ backgroundColor: C.ink, padding: 14, borderRadius: 14, alignItems: "center", marginBottom: 18 }}>
              <Text style={{ color: "#fff", fontWeight: "800" }}>Cari Konser</Text>
            </TouchableOpacity>
            <ErrorBox text={error} />
            {loading && <View style={{ height: 200 }}><Loading /></View>}
          </View>
        }
        ListEmptyComponent={!loading && <Empty title="Konser tidak ditemukan" text="Coba ubah kata kunci atau filter." />}
        renderItem={({ item }) => (
          <ConcertCard concert={item} onPress={() => navigation.navigate("EventDetail", { id: item.id })}
            isFavorite={isFav(item.id)} favLoading={favLoading === item.id} onToggleFav={() => toggle(item)} />
        )}
      />
    </SafeAreaView>
  );
}
