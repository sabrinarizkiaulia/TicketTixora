import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Animated,
  Easing,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import api from '../../services/api';

type NotificationItem = {
  id_notifikasi?: number;
  id_notification?: number;
  id?: number;
  judul?: string;
  title?: string;
  pesan?: string;
  message?: string;
  isi_notifikasi?: string;
  tipe?: string;
  jenis_notifikasi?: string;
  status_dibaca?: string | number | boolean;
  sudah_dibaca?: boolean | number;
  is_read?: boolean | number;
  created_at?: string;
  data?: any;
};

const unwrapList = (response: any): NotificationItem[] => {
  const payload = response?.data?.data ?? response?.data;
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.notifications)) return payload.notifications;
  if (Array.isArray(payload?.notifikasi)) return payload.notifikasi;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
};

const getId = (item: NotificationItem) =>
  Number(item.id_notifikasi ?? item.id_notification ?? item.id);

const isRead = (item: NotificationItem) => {
  const value = item.is_read ?? item.sudah_dibaca ?? item.status_dibaca;
  return value === true || value === 1 || value === '1' || value === 'dibaca' || value === 'read';
};

const getTitle = (item: NotificationItem) =>
  item.judul || item.title || 'Notifikasi TicketWave';

const getMessage = (item: NotificationItem) =>
  item.pesan || item.message || item.isi_notifikasi || 'Ada informasi terbaru untuk akunmu.';

const getIcon = (item: NotificationItem): keyof typeof Ionicons.glyphMap => {
  const type = `${item.tipe || ''} ${item.jenis_notifikasi || ''}`.toLowerCase();
  if (type.includes('payment') || type.includes('pembayaran')) return 'card-outline';
  if (type.includes('ticket') || type.includes('tiket')) return 'ticket-outline';
  if (type.includes('cancel') || type.includes('batal') || type.includes('refund')) return 'alert-circle-outline';
  if (type.includes('event')) return 'calendar-outline';
  return 'notifications-outline';
};

const formatDate = (value?: string) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export default function NotificationsScreen() {
  const router = useRouter();
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState<number | null>(null);
  const [markingAll, setMarkingAll] = useState(false);
  const entrance = React.useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    Animated.timing(entrance, {
      toValue: 1,
      duration: 620,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
    return () => entrance.stopAnimation();
  }, [entrance]);

  const loadNotifications = useCallback(async (refresh = false) => {
    try {
      if (refresh) setRefreshing(true);
      else setLoading(true);
      setError('');

      const response = await api.get('/notifications');
      if (response.data?.success === false) {
        throw new Error(response.data?.message || 'Gagal memuat notifikasi.');
      }
      setItems(unwrapList(response));
    } catch (err: any) {
      console.log('Load notifications error:', err?.response?.data || err);
      setError(
        err?.response?.data?.message ||
          err?.message ||
          'Tidak dapat memuat notifikasi.'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadNotifications();
    }, [loadNotifications])
  );

  const markAsRead = async (item: NotificationItem) => {
    const id = getId(item);
    if (!Number.isFinite(id) || id <= 0 || isRead(item)) return;

    try {
      setBusyId(id);
      await api.put(`/notifications/${id}/read`);
      setItems(current =>
        current.map(notification =>
          getId(notification) === id
            ? { ...notification, is_read: true, sudah_dibaca: true, status_dibaca: 'dibaca' }
            : notification
        )
      );
    } catch (err: any) {
      Alert.alert(
        'Gagal',
        err?.response?.data?.message || err?.message || 'Notifikasi belum berhasil ditandai dibaca.'
      );
    } finally {
      setBusyId(null);
    }
  };

  const markAllAsRead = async () => {
    const unread = items.filter(item => !isRead(item));
    if (unread.length === 0) return;

    try {
      setMarkingAll(true);
      await api.put('/notifications/read-all');
      setItems(current =>
        current.map(item => ({
          ...item,
          is_read: true,
          sudah_dibaca: true,
          status_dibaca: 'dibaca',
        }))
      );
    } catch (err: any) {
      Alert.alert(
        'Gagal',
        err?.response?.data?.message || err?.message || 'Gagal menandai semua notifikasi.'
      );
    } finally {
      setMarkingAll(false);
    }
  };

  const deleteNotification = (item: NotificationItem) => {
    const id = getId(item);
    if (!Number.isFinite(id) || id <= 0) return;

    Alert.alert('Hapus notifikasi?', 'Notifikasi ini akan dihapus dari daftar.', [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          try {
            setBusyId(id);
            await api.delete(`/notifications/${id}`);
            setItems(current => current.filter(notification => getId(notification) !== id));
          } catch (err: any) {
            Alert.alert(
              'Gagal menghapus',
              err?.response?.data?.message || err?.message || 'Notifikasi belum berhasil dihapus.'
            );
          } finally {
            setBusyId(null);
          }
        },
      },
    ]);
  };

  const unreadCount = items.filter(item => !isRead(item)).length;

  const renderItem = ({ item }: { item: NotificationItem }) => {
    const id = getId(item);
    const read = isRead(item);
    const busy = busyId === id;

    return (
      <TouchableOpacity
        activeOpacity={0.85}
        style={[styles.card, !read && styles.unreadCard]}
        onPress={() => markAsRead(item)}
      >
        <View style={[styles.iconWrap, !read && styles.iconUnread]}>
          <Ionicons name={getIcon(item)} size={21} color={PRIMARY} />
        </View>
        <View style={styles.body}>
          <View style={styles.titleRow}>
            <Text style={styles.itemTitle} numberOfLines={2}>{getTitle(item)}</Text>
            {!read && <View style={styles.unreadDot} />}
          </View>
          <Text style={styles.message}>{getMessage(item)}</Text>
          <Text style={styles.date}>{formatDate(item.created_at)}</Text>
          {!read && (
            <Text style={styles.tapHint}>Ketuk untuk menandai sudah dibaca</Text>
          )}
        </View>
        <TouchableOpacity
          style={styles.deleteButton}
          onPress={() => deleteNotification(item)}
          disabled={busy}
        >
          {busy ? (
            <ActivityIndicator size="small" color="#A0A8B8" />
          ) : (
            <Ionicons name="trash-outline" size={17} color="#A0A8B8" />
          )}
        </TouchableOpacity>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.screen}>
      <Animated.View style={[styles.header, {
        opacity: entrance,
        transform: [{ translateY: entrance.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }],
      }]}>
        <View>
          <Text style={styles.eyebrow}>TICKETWAVE</Text>
          <Text style={styles.heading}>Notifikasi</Text>
          <Text style={styles.subheading}>
            {unreadCount > 0 ? `${unreadCount} belum dibaca` : 'Kamu sudah membaca semua notifikasi'}
          </Text>
        </View>
        <View style={styles.headerIcon}>
          <Ionicons name="notifications-outline" size={24} color={PRIMARY} />
          {unreadCount > 0 && <View style={styles.headerDot} />}
        </View>
      </Animated.View>

      <View style={styles.toolbar}>
        <Text style={styles.sectionTitle}>Aktivitas Terbaru</Text>
        <TouchableOpacity
          onPress={markAllAsRead}
          disabled={unreadCount === 0 || markingAll}
        >
          {markingAll ? (
            <ActivityIndicator size="small" color={PRIMARY} />
          ) : (
            <Text style={[styles.markAllText, unreadCount === 0 && styles.disabledText]}>
              Tandai semua dibaca
            </Text>
          )}
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={PRIMARY} />
          <Text style={styles.helper}>Memuat notifikasi...</Text>
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Ionicons name="cloud-offline-outline" size={42} color="#A0A8B8" />
          <Text style={styles.emptyTitle}>Notifikasi belum dapat dimuat</Text>
          <Text style={styles.helper}>{error}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={() => loadNotifications()}>
            <Text style={styles.retryText}>Coba Lagi</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item, index) => String(getId(item) || index)}
          renderItem={({ item, index }) => (
            <Animated.View style={{
              opacity: entrance,
              transform: [{ translateY: entrance.interpolate({ inputRange: [0, 1], outputRange: [14 + Math.min(index, 5) * 2, 0] }) }],
            }}>
              {renderItem({ item })}
            </Animated.View>
          )}
          contentContainerStyle={[styles.list, items.length === 0 && styles.emptyList]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadNotifications(true)}
              tintColor={PRIMARY}
            />
          }
          ListEmptyComponent={
            <View style={styles.center}>
              <View style={styles.emptyIcon}>
                <Ionicons name="notifications-off-outline" size={36} color="#98A4C1" />
              </View>
              <Text style={styles.emptyTitle}>Belum Ada Notifikasi</Text>
              <Text style={styles.helper}>
                Informasi pembayaran, penerbitan tiket, dan perubahan event akan muncul di sini.
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const PRIMARY = '#243B99';
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F7F8FC', paddingHorizontal: 17 },
  header: {
    paddingTop: 22, paddingBottom: 22, flexDirection: 'row',
    alignItems: 'center', justifyContent: 'space-between',
  },
  eyebrow: { color: '#7889C9', fontSize: 10, fontWeight: '900', letterSpacing: 1.8 },
  heading: { color: '#26376F', fontSize: 25, fontWeight: '900', marginTop: 5 },
  subheading: { color: '#8993AA', fontSize: 11, marginTop: 5 },
  headerIcon: {
    width: 54, height: 54, borderRadius: 18, backgroundColor: '#EDEFFF', borderWidth: 1, borderColor: '#E1E6FF',
    alignItems: 'center', justifyContent: 'center',
  },
  headerDot: {
    position: 'absolute', top: 8, right: 8, width: 8, height: 8,
    borderRadius: 4, backgroundColor: '#E54869',
  },
  toolbar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    marginBottom: 13,
  },
  sectionTitle: { color: '#303D70', fontSize: 14, fontWeight: '900' },
  markAllText: { color: PRIMARY, fontSize: 10, fontWeight: '800' },
  disabledText: { color: '#A0A8B8' },
  list: { paddingBottom: 30, gap: 10 },
  emptyList: { flexGrow: 1 },
  card: {
    backgroundColor: '#FFFFFF', borderRadius: 17, borderWidth: 1,
    borderColor: '#E8EBF4', padding: 15, elevation: 2, shadowColor: '#243B99', shadowOpacity: 0.045, shadowRadius: 9, shadowOffset: { width: 0, height: 4 }, flexDirection: 'row',
    alignItems: 'flex-start', gap: 10,
  },
  unreadCard: { borderColor: '#CBD4FF', backgroundColor: '#FBFCFF' },
  iconWrap: {
    width: 39, height: 39, borderRadius: 12, backgroundColor: '#F0F2F8',
    alignItems: 'center', justifyContent: 'center',
  },
  iconUnread: { backgroundColor: '#E9EDFF' },
  body: { flex: 1 },
  titleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 7 },
  itemTitle: { color: '#303D70', fontSize: 12, lineHeight: 18, fontWeight: '900', flex: 1 },
  unreadDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#E54869', marginTop: 5 },
  message: { color: '#77829B', fontSize: 11, lineHeight: 17, marginTop: 5 },
  date: { color: '#A0A8B8', fontSize: 9, marginTop: 8 },
  tapHint: { color: PRIMARY, fontSize: 9, fontWeight: '700', marginTop: 6 },
  deleteButton: { padding: 5 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 25 },
  helper: { color: '#8993AA', fontSize: 11, lineHeight: 18, textAlign: 'center', marginTop: 8 },
  emptyIcon: {
    width: 72, height: 72, borderRadius: 23, backgroundColor: '#EEF1F8',
    alignItems: 'center', justifyContent: 'center', marginBottom: 12,
  },
  emptyTitle: { color: '#34436C', fontSize: 15, fontWeight: '900', textAlign: 'center', marginTop: 10 },
  retryButton: { backgroundColor: PRIMARY, paddingHorizontal: 18, paddingVertical: 10, borderRadius: 9, marginTop: 16 },
  retryText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
});
