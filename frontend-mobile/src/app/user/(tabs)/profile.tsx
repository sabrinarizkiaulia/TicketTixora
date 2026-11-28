// app/user/(tabs)/profile.tsx
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../../context/AuthContext';
import CustomButton from '../../../components/common/CustomButton';
import { colors, radius, spacing, gradients } from '../../../constants/colors';

export default function ProfileScreen() {
  const router = useRouter();
  const { user, logout } = useAuth();

  const onLogout = () => {
    Alert.alert('Logout', 'Yakin ingin keluar dari akun?', [
      { text: 'Batal', style: 'cancel' },
      { text: 'Keluar', style: 'destructive', onPress: async () => {
        await logout();
        router.replace('/auth/login');
      } },
    ]);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: spacing.md, paddingBottom: 100 }}>
      <LinearGradient colors={gradients.primary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.profileCard}>
        <View style={styles.avatar}><Text style={styles.avatarText}>{user?.name?.[0]?.toUpperCase() ?? '?'}</Text></View>
        <Text style={styles.name}>{user?.name}</Text>
        <Text style={styles.email}>{user?.email}</Text>
        <View style={styles.roleBadge}><Text style={styles.roleText}>{user?.role}</Text></View>
      </LinearGradient>

      <View style={styles.menu}>
        <MenuItem icon="person-outline" label="Edit Profil" onPress={() => {}} />
        <MenuItem icon="lock-closed-outline" label="Ubah Password" onPress={() => {}} />
        <MenuItem icon="receipt-outline" label="Pesanan Saya" onPress={() => router.push('/user/(tabs)/orders')} />
        <MenuItem icon="ticket-outline" label="E-Ticket" onPress={() => router.push('/user/(tabs)/tickets')} />
        <MenuItem icon="heart-outline" label="Favorit" onPress={() => router.push('/user/(tabs)/favorites')} />
      </View>

      <CustomButton title="Logout" onPress={onLogout} variant="outline" style={{ marginTop: spacing.lg }} />
    </ScrollView>
  );
}

function MenuItem({ icon, label, onPress }: { icon: keyof typeof Ionicons.glyphMap; label: string; onPress: () => void }) {
  return (
    <TouchableOpacity onPress={onPress} style={styles.menuItem}>
      <Ionicons name={icon} size={20} color={colors.primaryLight} />
      <Text style={styles.menuLabel}>{label}</Text>
      <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  profileCard: {
    borderRadius: radius.xl, padding: spacing.lg, alignItems: 'center',
    marginBottom: spacing.lg,
  },
  avatar: { width: 80, height: 80, borderRadius: 40, backgroundColor: 'rgba(255,255,255,0.25)', alignItems: 'center', justifyContent: 'center', marginBottom: spacing.md },
  avatarText: { color: colors.white, fontSize: 32, fontWeight: '800' },
  name: { color: colors.white, fontSize: 20, fontWeight: '800' },
  email: { color: 'rgba(255,255,255,0.85)', fontSize: 13, marginTop: 2 },
  roleBadge: { marginTop: spacing.sm, paddingHorizontal: 12, paddingVertical: 4, borderRadius: 8, backgroundColor: 'rgba(255,255,255,0.25)' },
  roleText: { color: colors.white, fontSize: 11, fontWeight: '800' },
  menu: { backgroundColor: colors.surface, borderRadius: radius.md, overflow: 'hidden', borderWidth: 1, borderColor: colors.border },
  menuItem: { flexDirection: 'row', alignItems: 'center', padding: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border, gap: spacing.md },
  menuLabel: { flex: 1, color: colors.text, fontSize: 15, fontWeight: '600' },
});