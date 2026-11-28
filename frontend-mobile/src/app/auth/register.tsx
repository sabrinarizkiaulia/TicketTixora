// src/app/auth/register.tsx
import React, { useState } from 'react';
import { View, Text, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { Link, useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext'; // PERHATIKAN PATH INI
import CustomInput from '../../components/common/CustomInput';
import CustomButton from '../../components/common/CustomButton';
import { colors, spacing, gradients, radius } from '../../constants/colors';

export default function RegisterScreen() {
  const router = useRouter();
  // KITA AMBIL FUNGSI 'register' DARI CONTEXT
  const { register } = useAuth(); 
  
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async () => {
    setError(null);
    if (!name || !email || !password) { setError('Semua field wajib diisi'); return; }
    if (password.length < 8) { setError('Password minimal 8 karakter'); return; }
    
    // PENGAMAN: Cek apakah 'register' benar-benar ada
    if (typeof register !== 'function') {
      console.log("CEK ERROR: register tidak ditemukan di context!");
      setError("Terjadi kesalahan sistem (register undefined). Cek AuthContext.");
      return;
    }

    setLoading(true);
    try {
      await register(name.trim(), email.trim(), password);
      router.replace('/user/(tabs)/dashboard');
    } catch (e: any) {
      setError(e?.message || 'Gagal registrasi');
    } finally { 
      setLoading(false); 
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.background }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.logoWrap}>
          <LinearGradient colors={gradients.primary} style={styles.logoCircle}>
            <Ionicons name="ticket" size={40} color={colors.white} />
          </LinearGradient>
          <Text style={styles.brand}>TicketTixora</Text>
        </View>

        <View style={styles.formCard}>
          <Text style={styles.title}>Buat Akun Baru</Text>
          <Text style={styles.subtitle}>Daftar gratis dan mulai pesan tiket konser.</Text>

          <CustomInput label="Nama Lengkap" placeholder="Nama kamu" value={name} onChangeText={setName} icon="person-outline" />
          <CustomInput label="Email" placeholder="email@example.com" autoCapitalize="none" keyboardType="email-address" value={email} onChangeText={setEmail} icon="mail-outline" />
          <CustomInput label="Password" placeholder="Minimal 8 karakter" secureTextEntry value={password} onChangeText={setPassword} icon="lock-closed-outline" />

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <CustomButton title="Daftar" onPress={onSubmit} loading={loading} />

          <View style={styles.footer}>
            <Text style={styles.footerText}>Sudah punya akun? </Text>
            <Link href="/auth/login" asChild>
              <TouchableOpacity>
                <Text style={styles.link}>Masuk</Text>
              </TouchableOpacity>
            </Link>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.lg, flexGrow: 1, justifyContent: 'center' },
  logoWrap: { alignItems: 'center', marginBottom: spacing.xl },
  logoCircle: { width: 72, height: 72, borderRadius: 22, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.md },
  brand: { color: colors.text, fontSize: 26, fontWeight: '800' },
  formCard: { backgroundColor: colors.surface, borderRadius: radius.xl, padding: spacing.lg, borderWidth: 1, borderColor: colors.border },
  title: { color: colors.text, fontSize: 22, fontWeight: '800', marginBottom: 4 },
  subtitle: { color: colors.textMuted, fontSize: 13, marginBottom: spacing.lg },
  error: { color: colors.danger, marginBottom: spacing.md, fontSize: 13 },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: spacing.lg },
  footerText: { color: colors.textMuted },
  link: { color: colors.primaryLight, fontWeight: '700' },
});