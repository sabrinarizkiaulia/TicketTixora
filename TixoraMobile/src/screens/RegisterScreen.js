import React, { useState } from "react";
import { ScrollView, Alert } from "react-native";
import { customerApi } from "../api";
import { Btn, Input, ErrorBox } from "../components/UI";
import { C } from "../theme";

export default function RegisterScreen({ navigation }) {
  const [f, setF] = useState({ name: "", email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const set = (k) => (v) => setF({ ...f, [k]: v });

  const submit = async () => {
    if (!f.name || !f.email || f.password.length < 8) return setError("Lengkapi data. Password minimal 8 karakter.");
    try {
      setLoading(true); setError("");
      await customerApi.register({ ...f, email: f.email.trim() });
      Alert.alert("Berhasil", "Akun dibuat. Silakan masuk.");
      navigation.goBack();
    } catch (e) { setError(e.message); } finally { setLoading(false); }
  };

  return (
    <ScrollView style={{ backgroundColor: C.bg }} contentContainerStyle={{ padding: 20 }}>
      <ErrorBox text={error} />
      <Input label="Nama Lengkap" value={f.name} onChangeText={set("name")} autoCapitalize="words" />
      <Input label="Email" value={f.email} onChangeText={set("email")} keyboardType="email-address" />
      <Input label="Password" value={f.password} onChangeText={set("password")} secureTextEntry />
      <Btn title="Daftar" onPress={submit} loading={loading} />
    </ScrollView>
  );
}
