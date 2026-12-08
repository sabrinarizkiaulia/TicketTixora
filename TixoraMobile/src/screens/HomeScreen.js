
import React, { useCallback, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  Image,
  TouchableOpacity,
  RefreshControl,
  TextInput,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { customerApi } from "../api";
import { useAuth } from "../auth";
import { C } from "../theme";
import { rupiah, getList, imageUrl, fmtDate } from "../utils";

const PURPLE = "#7541A6";
const DARK = "#241332";
const LIGHT = "#F7F3FB";

export default function HomeScreen({ navigation }) {
  const { user: me } = useAuth();
  const [concerts, setConcerts] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");

  const load = async () => {
    try {
      const response = await customerApi.getConcerts();
      setConcerts(getList(response));
    } catch (error) {
      console.log("Load concerts:", error.message);
    }
  };

  useFocusEffect(
    useCallback(() => {
      load();
    }, [])
  );

  const firstName = (me?.name || "Sobat Tixora").split(" ")[0];

  const filtered = concerts.filter((event) =>
    String(event.title || "")
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const openEvent = (event) => {
    navigation.navigate("EventDetail", { id: event.id });
  };

  return (
    <SafeAreaView
      edges={["top"]}
      style={{ flex: 1, backgroundColor: "#FFFFFF" }}
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={async () => {
              setRefreshing(true);
              await load();
              setRefreshing(false);
            }}
            tintColor={PURPLE}
          />
        }
      >
        {/* Header */}
        <View
          style={{
            backgroundColor: DARK,
            paddingHorizontal: 22,
            paddingTop: 15,
            paddingBottom: 28,
            borderBottomLeftRadius: 28,
            borderBottomRightRadius: 28,
          }}
        >
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <View>
              <Text
                style={{
                  color: "#CDB5E8",
                  fontSize: 11,
                  fontWeight: "800",
                  letterSpacing: 2,
                }}
              >
                TIXORA
              </Text>
              <Text
                style={{
                  color: "#FFFFFF",
                  fontSize: 23,
                  fontWeight: "900",
                  marginTop: 7,
                }}
              >
                Hai, {firstName}!
              </Text>
              <Text style={{ color: "#D6C9E4", marginTop: 5 }}>
                Temukan konser favoritmu.
              </Text>
            </View>

            <TouchableOpacity
              onPress={() => navigation.navigate("Akun")}
              style={{
                width: 46,
                height: 46,
                borderRadius: 23,
                backgroundColor: "#4B315F",
                borderWidth: 1,
                borderColor: "#72558C",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Ionicons name="person-outline" size={22} color="#FFFFFF" />
            </TouchableOpacity>
          </View>

          {/* Search */}
          <TouchableOpacity
            activeOpacity={1}
            onPress={() => navigation.navigate("Konser")}
            style={{
              marginTop: 23,
              height: 50,
              borderRadius: 15,
              backgroundColor: "#FFFFFF",
              flexDirection: "row",
              alignItems: "center",
              paddingHorizontal: 15,
            }}
          >
            <Ionicons name="search-outline" size={20} color={PURPLE} />
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Cari konser atau artis..."
              placeholderTextColor="#A49AAA"
              style={{
                flex: 1,
                paddingHorizontal: 10,
                color: DARK,
                fontSize: 13,
              }}
              returnKeyType="search"
              onFocus={() => navigation.navigate("Konser")}
            />
            <Ionicons name="options-outline" size={19} color={PURPLE} />
          </TouchableOpacity>
        </View>

        <View style={{ paddingTop: 24, paddingBottom: 25 }}>
          {/* Shortcut */}
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-around",
              paddingHorizontal: 12,
            }}
          >
            {[
              {
                label: "Cari Konser",
                icon: "musical-notes-outline",
                target: "Konser",
              },
              {
                label: "Favorit",
                icon: "heart-outline",
                target: "Favorit",
              },
              {
                label: "Pesanan",
                icon: "receipt-outline",
                target: "Pesanan",
              },
              {
                label: "E-Tiket",
                icon: "ticket-outline",
                target: "Tickets",
              },
            ].map((item) => (
              <TouchableOpacity
                key={item.label}
                onPress={() => navigation.navigate(item.target)}
                style={{ alignItems: "center", width: 75 }}
              >
                <View
                  style={{
                    width: 53,
                    height: 53,
                    borderRadius: 18,
                    backgroundColor: LIGHT,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Ionicons name={item.icon} size={23} color={PURPLE} />
                </View>
                <Text
                  style={{
                    color: "#51465B",
                    fontSize: 11,
                    fontWeight: "700",
                    marginTop: 8,
                  }}
                >
                  {item.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Event */}
          <View
            style={{
              marginTop: 30,
              paddingHorizontal: 20,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <View>
              <Text style={{ fontSize: 19, fontWeight: "900", color: DARK }}>
                Konser Pilihan
              </Text>
              <Text style={{ fontSize: 12, color: "#8A8093", marginTop: 4 }}>
                Temukan pengalaman musik berikutnya
              </Text>
            </View>

            <TouchableOpacity onPress={() => navigation.navigate("Konser")}>
              <Text style={{ color: PURPLE, fontWeight: "800", fontSize: 12 }}>
                Lihat Semua
              </Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16 }}
          >
            {filtered.slice(0, 8).map((event) => {
              const uri = imageUrl(event);

              return (
                <TouchableOpacity
                  key={event.id}
                  onPress={() => openEvent(event)}
                  activeOpacity={0.9}
                  style={{
                    width: 225,
                    marginRight: 15,
                    borderRadius: 19,
                    overflow: "hidden",
                    backgroundColor: "#FFFFFF",
                    borderWidth: 1,
                    borderColor: "#EEE7F3",
                  }}
                >
                  {uri ? (
                    <Image
                      source={{ uri }}
                      style={{ width: "100%", height: 145 }}
                      resizeMode="cover"
                    />
                  ) : (
                    <View
                      style={{
                        height: 145,
                        backgroundColor: "#E9DDF4",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Ionicons
                        name="musical-notes"
                        size={42}
                        color="#A17BC2"
                      />
                    </View>
                  )}

                  <View style={{ padding: 13 }}>
                    <Text
                      numberOfLines={1}
                      style={{
                        fontSize: 10,
                        color: PURPLE,
                        fontWeight: "900",
                        letterSpacing: 1,
                      }}
                    >
                      {(event.artist || event.genre || "LIVE MUSIC").toUpperCase()}
                    </Text>

                    <Text
                      numberOfLines={1}
                      style={{
                        fontSize: 15,
                        color: DARK,
                        fontWeight: "900",
                        marginTop: 5,
                      }}
                    >
                      {event.title}
                    </Text>

                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        marginTop: 8,
                      }}
                    >
                      <Ionicons
                        name="calendar-outline"
                        size={13}
                        color="#93869F"
                      />
                      <Text
                        numberOfLines={1}
                        style={{
                          fontSize: 11,
                          color: "#93869F",
                          marginLeft: 5,
                        }}
                      >
                        {fmtDate(event.event_date)}
                      </Text>
                    </View>

                    {(event.price ?? event.min_price) != null && (
                      <Text
                        style={{
                          fontWeight: "900",
                          color: PURPLE,
                          marginTop: 9,
                        }}
                      >
                        {rupiah(event.price ?? event.min_price)}
                      </Text>
                    )}
                  </View>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {filtered.length === 0 && (
            <View
              style={{
                marginHorizontal: 20,
                marginTop: 18,
                padding: 25,
                borderRadius: 18,
                backgroundColor: LIGHT,
                alignItems: "center",
              }}
            >
              <Ionicons
                name="musical-notes-outline"
                size={32}
                color="#A78BC4"
              />
              <Text
                style={{
                  fontWeight: "800",
                  color: DARK,
                  marginTop: 10,
                }}
              >
                Belum ada konser
              </Text>
              <Text
                style={{
                  fontSize: 12,
                  color: "#8A8093",
                  marginTop: 5,
                  textAlign: "center",
                }}
              >
                Konser yang tersedia akan muncul di sini.
              </Text>
            </View>
          )}

          {/* Promo banner */}
          <TouchableOpacity
            onPress={() => navigation.navigate("Konser")}
            style={{
              marginHorizontal: 20,
              marginTop: 28,
              padding: 20,
              borderRadius: 22,
              backgroundColor: "#F1E8FA",
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text
                style={{
                  fontSize: 10,
                  color: PURPLE,
                  fontWeight: "900",
                  letterSpacing: 1,
                }}
              >
                YOUR NEXT LIVE EXPERIENCE
              </Text>
              <Text
                style={{
                  color: DARK,
                  fontSize: 18,
                  fontWeight: "900",
                  marginTop: 7,
                }}
              >
                Musik, momen, dan cerita baru.
              </Text>
              <Text
                style={{
                  color: "#776582",
                  fontSize: 12,
                  marginTop: 5,
                }}
              >
                Cari konser dan pesan tiketmu.
              </Text>
            </View>

            <View
              style={{
                width: 45,
                height: 45,
                borderRadius: 15,
                backgroundColor: PURPLE,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Ionicons name="arrow-forward" size={22} color="#FFFFFF" />
            </View>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
