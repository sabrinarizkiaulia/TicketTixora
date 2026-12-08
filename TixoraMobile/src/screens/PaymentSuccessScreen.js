import React from "react";
import { View, Text } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Btn } from "../components/UI";
import { C } from "../theme";

export default function PaymentSuccessScreen({ route, navigation }) {
  const { orderId } = route.params;
  const go = (screen, params) => navigation.reset({ index: 1, routes: [{ name: "Tabs", params: { screen } }, ...(params ? [params] : [])] });
  return (
    <View style={{ flex: 1, backgroundColor: C.bg, alignItems: "center", justifyContent: "center", padding: 24 }}>
      <View style={{ backgroundColor: "#fff", borderRadius: 28, padding: 28, alignItems: "center", width: "100%", borderWidth: 1, borderColor: C.border }}>
        <View style={{ width: 90, height: 90, borderRadius: 45, backgroundColor: C.greenBg, alignItems: "center", justifyContent: "center" }}>
          <Ionicons name="checkmark-circle" size={56} color="#10B981" />
        </View>
        <Text style={{ fontSize: 26, fontWeight: "900", color: C.ink, marginTop: 18 }}>Pembayaran Diproses!</Text>
        <Text style={{ color: C.muted, textAlign: "center", marginTop: 10, lineHeight: 20 }}>
          Terima kasih! Jika pembayaran sudah berhasil, E-Tiket kamu akan aktif otomatis. Cek status di detail pesanan.
        </Text>
        <Btn title="Lihat Detail Pesanan" icon="receipt" style={{ width: "100%", marginTop: 24 }}
          onPress={() => navigation.reset({ index: 1, routes: [{ name: "Tabs" }, { name: "OrderDetail", params: { id: orderId } }] })} />
        <Btn title="Lihat E-Tiket Saya" variant="outline" style={{ width: "100%", marginTop: 10 }} onPress={() => go("Tiket")} />
        <Btn title="Kembali ke Beranda" variant="outline" style={{ width: "100%", marginTop: 10 }} onPress={() => go("Beranda")} />
      </View>
    </View>
  );
}
