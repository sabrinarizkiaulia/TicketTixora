import React, { useEffect, useState } from "react";
import { View, Text, ScrollView, TouchableOpacity, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { customerApi, USER_KEY } from "../api";
import { useAuth } from "../auth";
import { Btn, Input, ErrorBox, Card } from "../components/UI";
import { C } from "../theme";

export default function ProfileScreen({ navigation }) {
  const { logout, setUser } = useAuth();
  const [form, setForm] = useState({ name: "", email: "" });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    customerApi.getProfile().then((r) => {
      const u = r?.user || r?.data?.user || r?.data;
      setForm({ name: u?.name || "", email: u?.email || "" });
    }).catch((e) => setError(e.message));
  }, []);

  const save = async () => {
    try {
      setSaving(true); setMsg(""); setError("");
      const r = await customerApi.updateProfile(form);
      const u = r?.user || r?.data?.user || r?.data;
      if (u?.name) { setUser((p) => ({ ...p, ...u })); await AsyncStorage.setItem(USER_KEY, JSON.stringify({ ...u })); }
      setMsg(r?.message || "Profil berhasil diperbarui.");
    } catch (e) { setError(e.message); } finally { setSaving(false); }
  };

  const Menu = ({ icon, label, onPress }) => (
    <TouchableOpacity onPress={onPress} style={{ flexDirection: "row", alignItems: "center", paddingVertical: 14 }}>
      <Ionicons name={icon} size={20} color={C.primary} /><Text style={{ flex: 1, marginLeft: 12, fontWeight: "700", color: C.ink }}>{label}</Text>
      <Ionicons name="chevron-forward" size={18} color="#CBD5E1" />
    </TouchableOpacity>
  );

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView contentContainerStyle={{ padding: 18 }}>
        <View style={{ alignItems: "center", marginBottom: 20 }}>
          <View style={{ width: 76, height: 76, borderRadius: 38, backgroundColor: C.primary, alignItems: "center", justifyContent: "center" }}>
            <Text style={{ fontSize: 30, fontWeight: "900", color: "#fff" }}>{(form.name || "C").charAt(0).toUpperCase()}</Text>
          </View>
          <Text style={{ fontSize: 20, fontWeight: "900", color: C.ink, marginTop: 10 }}>{form.name || "Customer"}</Text>
          <Text style={{ color: C.muted }}>{form.email}</Text>
        </View>

        <Card>
          <Text style={{ fontWeight: "900", color: C.ink, marginBottom: 14 }}>Informasi Pribadi</Text>
          {msg ? <View style={{ backgroundColor: C.greenBg, padding: 12, borderRadius: 12, marginBottom: 12 }}><Text style={{ color: C.green }}>{msg}</Text></View> : null}
          <ErrorBox text={error} />
          <Input label="Nama Lengkap" value={form.name} onChangeText={(v) => setForm({ ...form, name: v })} autoCapitalize="words" />
          <Input label="Email" value={form.email} onChangeText={(v) => setForm({ ...form, email: v })} keyboardType="email-address" />
          <Btn title="Simpan Perubahan" icon="save" onPress={save} loading={saving} />
        </Card>

        <Card style={{ paddingVertical: 4 }}>
          <Menu icon="heart" label="Konser Favorit" onPress={() => navigation.navigate("Favorites")} />
          <Menu icon="settings" label="Pengaturan Akun" onPress={() => navigation.navigate("Settings")} />
        </Card>
        <Btn title="Keluar" icon="log-out" variant="danger" onPress={() => Alert.alert("Keluar", "Yakin ingin keluar?", [{ text: "Batal" }, { text: "Keluar", style: "destructive", onPress: logout }])} />
      </ScrollView>
    </SafeAreaView>
  );
}
