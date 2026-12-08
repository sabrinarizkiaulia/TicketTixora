import React, { useState } from "react";
import { View, Text, KeyboardAvoidingView, Platform, ScrollView, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../auth";
import { Btn, Input, ErrorBox } from "../components/UI";
import { C } from "../theme";

export default function LoginScreen({ navigation }) {
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const submit = async () => {
    if (!email || !password) return setError("Email dan password wajib diisi.");
    try { setLoading(true); setError(""); await login(email.trim(), password); }
    catch (e) { setError(e.message); } finally { setLoading(false); }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.dark }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: "center", padding: 24 }}>
        <View style={{ alignItems: "center", marginBottom: 32 }}>
          <View style={{ width: 64, height: 64, borderRadius: 18, backgroundColor: C.primary, alignItems: "center", justifyContent: "center" }}>
            <Ionicons name="ticket" size={32} color="#fff" />
          </View>
          <Text style={{ fontSize: 30, fontWeight: "900", color: "#fff", marginTop: 14 }}>
            Ticket<Text style={{ color: C.light }}>Tixora</Text>
          </Text>
          <Text style={{ color: "#94A3B8", marginTop: 4 }}>Your concert experience starts here.</Text>
        </View>
        <View style={{ backgroundColor: "#fff", borderRadius: 24, padding: 22 }}>
          <Text style={{ fontSize: 20, fontWeight: "900", color: C.ink, marginBottom: 16 }}>Masuk</Text>
          <ErrorBox text={error} />
          <Input label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" placeholder="email@kamu.com" />
          <Input label="Password" value={password} onChangeText={setPassword} secureTextEntry placeholder="••••••••" />
          <Btn title="Masuk" onPress={submit} loading={loading} />
          <TouchableOpacity onPress={() => navigation.navigate("Register")} style={{ marginTop: 16, alignItems: "center" }}>
            <Text style={{ color: C.muted }}>Belum punya akun? <Text style={{ color: C.primary, fontWeight: "800" }}>Daftar</Text></Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
