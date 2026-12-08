import React from "react";
import { View, Text, Image, TouchableOpacity, ActivityIndicator } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { C } from "../theme";
import { fmtDate, imageUrl } from "../utils";

export default function ConcertCard({ concert, onPress, isFavorite, onToggleFav, favLoading }) {
  const uri = imageUrl(concert);
  return (
    <TouchableOpacity activeOpacity={0.9} onPress={onPress}
      style={{ height: 300, borderRadius: 26, overflow: "hidden", backgroundColor: C.dark, marginBottom: 18 }}>
      {uri ? <Image source={{ uri }} style={{ position: "absolute", width: "100%", height: "100%" }} resizeMode="cover" />
           : <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}><Ionicons name="image" size={48} color="#6B4A8A" /></View>}
      <View style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0, backgroundColor: "rgba(15,5,24,0.45)" }} />
      <View style={{ position: "absolute", left: 16, top: 16, backgroundColor: "rgba(255,255,255,0.18)", paddingHorizontal: 12, paddingVertical: 6, borderRadius: 99 }}>
        <Text style={{ color: "#fff", fontSize: 10, fontWeight: "800", letterSpacing: 1 }}>{(concert.genre || "Music Event").toUpperCase()}</Text>
      </View>
      {onToggleFav && (
        <TouchableOpacity onPress={onToggleFav} disabled={favLoading}
          style={{ position: "absolute", right: 16, top: 16, width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(255,255,255,0.18)", alignItems: "center", justifyContent: "center" }}>
          {favLoading ? <ActivityIndicator color="#fff" /> :
            <Ionicons name={isFavorite ? "heart" : "heart-outline"} size={20} color={isFavorite ? "#F43F5E" : "#fff"} />}
        </TouchableOpacity>
      )}
      <View style={{ position: "absolute", left: 18, right: 18, bottom: 18 }}>
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <Ionicons name="calendar" size={13} color="#D8B4FE" />
          <Text style={{ color: "#D8B4FE", fontWeight: "800", fontSize: 11, marginLeft: 6 }}>{fmtDate(concert.event_date).toUpperCase()}</Text>
        </View>
        <Text numberOfLines={2} style={{ color: "#fff", fontSize: 22, fontWeight: "900", marginTop: 6 }}>{concert.title || "Untitled Concert"}</Text>
        {concert.venue || concert.location ? (
          <Text numberOfLines={1} style={{ color: "#CBD5E1", marginTop: 4, fontSize: 12 }}>{concert.venue || concert.location}</Text>
        ) : null}
      </View>
    </TouchableOpacity>
  );
}
