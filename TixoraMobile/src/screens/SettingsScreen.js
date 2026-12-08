import React, { useState } from "react";
import { ScrollView, View, Text } from "react-native";
import { customerApi } from "../api";
import { Btn, Input, ErrorBox, Card } from "../components/UI";
import { C } from "../theme";

export default function SettingsScreen() {
  const [f, setF] = useState({ old_password: "", new_password: "", confirm_password: "" });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const set = (k) => (v) => setF({ ...f, [k]: v });

  const submit = async () => {
    setMsg(""); setError("");
    if (f.new_password.length < 8) return setError("Password baru minimal 8 karakter.");
    if (f.new_password !== f.confirm_password) return setError("Konfirmasi password tidak sama.");
    try {
      setSaving(true);
      const r = await customerApi.changePassword({ old_password: f.old_password, new_password: f.new_password });
      setMsg(r?.message || "Password berhasil diubah.");
      setF({ old_password: "", new_password: "", confirm_password: "" });
    } catch (e) { setError(e.message); } finally { setSaving(false); }
  };

  return (
    <ScrollView style={{ backgroundColor: C.bg }} contentContainerStyle={{ padding: 18 }}>
      <Card>
        <Text style={{ fontWeight: "900", fontSize: 17, color: C.ink }}>Ubah Password</Text>
        <Text style={{ color: C.muted, marginBottom: 16 }}>Gunakan password yang kuat dan tidak mudah ditebak.</Text>
        {msg ? <View style={{ backgroundColor: C.greenBg, padding: 12, borderRadius: 12, marginBottom: 12 }}><Text style={{ color: C.green }}>{msg}</Text></View> : null}
        <ErrorBox text={error} />
        <Input label="Password Lama" value={f.old_password} onChangeText={set("old_password")} secureTextEntry />
        <Input label="Password Baru" value={f.new_password} onChangeText={set("new_password")} secureTextEntry />
        <Input label="Konfirmasi Password Baru" value={f.confirm_password} onChangeText={set("confirm_password")} secureTextEntry />
        <Btn title="Simpan Password" icon="save" onPress={submit} loading={saving} />
      </Card>
    </ScrollView>
  );
}
