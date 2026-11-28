
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  SafeAreaView,
  useWindowDimensions,
} from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import api from '../../../../services/api';

const PRIMARY = '#243B99';
const BACKGROUND = '#F6F7FB';

type Ticket = {
  id_jenis_tiket: number;
  nama_tiket: string;
  harga: number;
  jumlah: number;
  id_kursi?: number[];
  kode_kursi?: string[];
};

type Zone = {
  id_jenis_tiket: number;
  id_zona: number;
  nama_zona: string;
};

type Seat = {
  id_layout: number;
  nama_layout: string;
  lebar_layout: number;
  tinggi_layout: number;
  id_zona: number;
  nama_zona: string;
  kode_zona: string;
  warna: string;
  kapasitas: number;
  id_baris: number;
  nama_baris: string;
  nomor_baris: string | number;
  jumlah_kursi: number;
  id_kursi: number | null;
  nomor_kursi: number;
  kode_kursi: string;
  nama_kursi: string;
  posisi_x: number | null;
  posisi_y: number | null;
  status_kursi: string;
};

export default function SeatSelectionScreen() {
  const params = useLocalSearchParams<{
    id: string;
    selected_tickets: string;
    total: string;
    tipe_event: string;
  }>();

  const eventId = String(params.id || '');

  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [activeTicketId, setActiveTicketId] = useState<number | null>(null);

  const [seatMap, setSeatMap] = useState<Seat[]>([]);
  const [layoutSize, setLayoutSize] = useState({
    width: 1000,
    height: 700,
  });
  const { width: screenWidth } = useWindowDimensions();
  const [ticketZones, setTicketZones] = useState<Record<number, Zone[]>>({});
  const [selectedSeats, setSelectedSeats] = useState<Record<number, Seat[]>>({});

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const activeTicket = tickets.find(
    ticket => ticket.id_jenis_tiket === activeTicketId
  );

  const formatRupiah = (value: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(Number(value || 0));
  };

  const loadSeatData = useCallback(async () => {
    try {
      setLoading(true);
      setError('');

      if (!eventId) {
        throw new Error('ID event tidak ditemukan.');
      }

      if (!params.selected_tickets) {
        throw new Error('Data tiket yang dipilih tidak ditemukan.');
      }

      const parsedTickets: Ticket[] = JSON.parse(
        String(params.selected_tickets)
      );

      if (!Array.isArray(parsedTickets) || parsedTickets.length === 0) {
        throw new Error('Daftar tiket tidak valid.');
      }

      setTickets(parsedTickets);
      setActiveTicketId(parsedTickets[0].id_jenis_tiket);

      // Ambil denah kursi berdasarkan event.
      const seatResponse = await api.get(
        `/seats/event/${eventId}/layout`
      );

      const seatData: Seat[] = seatResponse.data?.data ?? [];

      if (!Array.isArray(seatData) || seatData.length === 0) {
        throw new Error(
          'Denah kursi belum tersedia untuk event ini.'
        );
      }

      setSeatMap(
        seatData.filter(seat => seat.id_kursi !== null)
      );

      // Ukuran kanvas mengikuti ukuran layout yang dibuat EO di web.
      const layoutData = seatData[0];
      setLayoutSize({
        width: Math.max(Number(layoutData?.lebar_layout) || 1000, 300),
        height: Math.max(Number(layoutData?.tinggi_layout) || 700, 250),
      });

      // Ambil zona yang diperbolehkan untuk setiap jenis tiket.
      const zoneResults = await Promise.all(
        parsedTickets.map(async ticket => {
          const response = await api.get(
            `/ticket-types/${ticket.id_jenis_tiket}/zones`
          );

          return {
            ticketId: ticket.id_jenis_tiket,
            zones: response.data?.data ?? [],
          };
        })
      );

      const zoneMap: Record<number, Zone[]> = {};

      zoneResults.forEach(result => {
        zoneMap[result.ticketId] = result.zones;
      });

      setTicketZones(zoneMap);

    } catch (err: any) {
      console.log(
        'Load seat data error:',
        err?.response?.data || err
      );

      setError(
        err?.response?.data?.message ||
        err?.message ||
        'Gagal memuat denah kursi.'
      );
    } finally {
      setLoading(false);
    }
  }, [eventId, params.selected_tickets]);

  useEffect(() => {
    loadSeatData();
  }, [loadSeatData]);

  // Semua kursi yang sudah dipilih untuk jenis tiket lain.
  const seatsUsedByOtherTickets = useMemo(() => {
    return Object.entries(selectedSeats)
      .filter(([ticketId]) => Number(ticketId) !== activeTicketId)
      .flatMap(([, seats]) => seats.map(seat => seat.id_kursi));
  }, [selectedSeats, activeTicketId]);

  // Zona yang boleh digunakan oleh jenis tiket aktif.
  const allowedZones = activeTicketId
    ? ticketZones[activeTicketId] || []
    : [];

  // Kelompokkan kursi berdasarkan zona, tetapi pertahankan koordinat layout.
  const zoneGroups = useMemo(() => {
    return allowedZones.map(zone => {
      const zoneSeats = seatMap
        .filter(
          seat => Number(seat.id_zona) === Number(zone.id_zona)
        )
        .sort((a, b) => {
          const rowCompare = Number(a.nomor_baris) - Number(b.nomor_baris);
          if (rowCompare !== 0) return rowCompare;
          return Number(a.nomor_kursi) - Number(b.nomor_kursi);
        });

      return {
        ...zone,
        seats: zoneSeats,
        color:
          zoneSeats.find(seat => seat.warna)?.warna || PRIMARY,
      };
    });
  }, [allowedZones, seatMap]);

  const currentSelectedSeats = activeTicketId
    ? selectedSeats[activeTicketId] || []
    : [];

  const toggleSeat = (seat: Seat) => {
    if (!activeTicket) return;

    if (!seat.id_kursi) return;

    const ticketId = activeTicket.id_jenis_tiket;

    const currentSeats = selectedSeats[ticketId] || [];

    const alreadySelected = currentSeats.some(
      item => item.id_kursi === seat.id_kursi
    );

    if (alreadySelected) {
      setSelectedSeats(previous => ({
        ...previous,
        [ticketId]: previous[ticketId].filter(
          item => item.id_kursi !== seat.id_kursi
        ),
      }));

      return;
    }

    if (seat.status_kursi !== 'tersedia') {
      Alert.alert(
        'Kursi tidak tersedia',
        'Kursi ini sudah dipesan atau tidak dapat dipilih.'
      );
      return;
    }

    if (seatsUsedByOtherTickets.includes(seat.id_kursi)) {
      Alert.alert(
        'Kursi sudah dipilih',
        'Kursi ini sudah digunakan untuk jenis tiket lain.'
      );
      return;
    }

    if (currentSeats.length >= Number(activeTicket.jumlah)) {
      Alert.alert(
        'Batas pilihan kursi',
        `Kamu hanya dapat memilih ${activeTicket.jumlah} kursi untuk ${activeTicket.nama_tiket}.`
      );
      return;
    }

    setSelectedSeats(previous => ({
      ...previous,
      [ticketId]: [...(previous[ticketId] || []), seat],
    }));
  };

  const totalSelected = Object.values(selectedSeats).reduce(
    (total, seats) => total + seats.length,
    0
  );

  const totalTickets = tickets.reduce(
    (total, ticket) => total + Number(ticket.jumlah),
    0
  );

  const totalPrice = tickets.reduce(
    (total, ticket) =>
      total + Number(ticket.harga) * Number(ticket.jumlah),
    0
  );

  // Skala kanvas agar proporsi denah web tetap terjaga di layar HP.
  // Kanvas dapat digeser horizontal jika layout lebih lebar dari layar.
  const availableMapWidth = Math.max(screenWidth - 64, 280);
  const mapScale = Math.min(0.85, Math.max(0.55, availableMapWidth / layoutSize.width));
  const mapWidth = layoutSize.width * mapScale;
  const mapHeight = layoutSize.height * mapScale;

  const handleContinue = () => {
    const incompleteTicket = tickets.find(ticket => {
      const selected = selectedSeats[ticket.id_jenis_tiket] || [];
      return selected.length !== Number(ticket.jumlah);
    });

    if (incompleteTicket) {
      const selected =
        selectedSeats[incompleteTicket.id_jenis_tiket] || [];

      Alert.alert(
        'Pilihan belum lengkap',
        `Pilih ${incompleteTicket.jumlah} kursi untuk ${incompleteTicket.nama_tiket}. Saat ini baru ${selected.length} kursi dipilih.`
      );
      return;
    }

    const selectedData = tickets.map(ticket => {
      const seats = selectedSeats[ticket.id_jenis_tiket] || [];

      return {
        id_jenis_tiket: ticket.id_jenis_tiket,
        nama_tiket: ticket.nama_tiket,
        harga: Number(ticket.harga),
        jumlah: Number(ticket.jumlah),
        id_kursi: seats.map(seat => seat.id_kursi),
        kode_kursi: seats.map(seat => seat.kode_kursi),
      };
    });

    router.push({
      pathname: '/user/checkout/[id]',
      params: {
        id: eventId,
        selected_tickets: JSON.stringify(selectedData),
        total: String(totalPrice),
        tipe_event: 'reserved_seating',
      },
    });
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator size="large" color={PRIMARY} />
        <Text style={styles.loadingText}>
          Memuat denah kursi...
        </Text>
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.stateContainer}>
          <Ionicons
            name="alert-circle-outline"
            size={48}
            color="#D9534F"
          />

          <Text style={styles.stateTitle}>
            Denah Kursi Tidak Tersedia
          </Text>

          <Text style={styles.stateDescription}>
            {error}
          </Text>

          <TouchableOpacity
            style={styles.primaryButton}
            onPress={loadSeatData}
          >
            <Text style={styles.primaryButtonText}>
              Coba Lagi
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.backTextButton}
          >
            <Text style={styles.backText}>Kembali</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* HEADER */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Ionicons
              name="arrow-back"
              size={20}
              color="#FFFFFF"
            />
            <Text style={styles.backButtonText}>Kembali</Text>
          </TouchableOpacity>

          <Text style={styles.eyebrow}>
            TICKETWAVE EXPERIENCE
          </Text>

          <Text style={styles.headerTitle}>
            Pilih Kursi
          </Text>

          <Text style={styles.headerSubtitle}>
            Pilih kursi sesuai jenis tiket yang telah kamu pesan.
          </Text>

          <View style={styles.progress}>
            <Text style={styles.progressText}>
              1. Pilih Tiket
            </Text>
            <Ionicons
              name="arrow-forward"
              size={15}
              color="#FFFFFF"
            />
            <Text style={styles.progressActive}>
              2. Pilih Kursi
            </Text>
            <Ionicons
              name="arrow-forward"
              size={15}
              color="#FFFFFF"
            />
            <Text style={styles.progressText}>
              3. Pembayaran
            </Text>
          </View>
        </View>

        {/* TICKET SELECTOR */}
        <Text style={styles.sectionTitle}>
          Jenis Tiket
        </Text>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.ticketTabs}
        >
          {tickets.map(ticket => {
            const active =
              activeTicketId === ticket.id_jenis_tiket;

            const count =
              selectedSeats[ticket.id_jenis_tiket]?.length || 0;

            return (
              <TouchableOpacity
                key={ticket.id_jenis_tiket}
                onPress={() =>
                  setActiveTicketId(ticket.id_jenis_tiket)
                }
                style={[
                  styles.ticketTab,
                  active && styles.ticketTabActive,
                ]}
              >
                <Text
                  style={[
                    styles.ticketTabName,
                    active && styles.ticketTabNameActive,
                  ]}
                >
                  {ticket.nama_tiket}
                </Text>

                <Text
                  style={[
                    styles.ticketTabCount,
                    active && styles.ticketTabNameActive,
                  ]}
                >
                  {count}/{ticket.jumlah} kursi
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* ACTIVE TICKET */}
        {activeTicket && (
          <View style={styles.activeTicketCard}>
            <View>
              <Text style={styles.activeTicketLabel}>
                JENIS TIKET AKTIF
              </Text>
              <Text style={styles.activeTicketName}>
                {activeTicket.nama_tiket}
              </Text>
              <Text style={styles.activeTicketPrice}>
                {formatRupiah(Number(activeTicket.harga))}
              </Text>
            </View>

            <View style={styles.ticketQuantityBadge}>
              <Text style={styles.ticketQuantityNumber}>
                {currentSelectedSeats.length}/{activeTicket.jumlah}
              </Text>
              <Text style={styles.ticketQuantityLabel}>
                Kursi dipilih
              </Text>
            </View>
          </View>
        )}

        {/* SEAT LEGEND */}
        <View style={styles.legendCard}>
          <Text style={styles.legendTitle}>
            Keterangan Kursi
          </Text>

          <View style={styles.legendItems}>
            <Legend color="#DCE7FF" label="Tersedia" />
            <Legend color={PRIMARY} label="Dipilih" />
            <Legend color="#D8DCE5" label="Tidak tersedia" />
          </View>
        </View>

        {/* STAGE */}
        <View style={styles.stage}>
          <Ionicons
            name="musical-notes"
            size={18}
            color="#FFFFFF"
          />
          <Text style={styles.stageText}>
            PANGGUNG
          </Text>
        </View>

        {/* ZONES - POSISI KURSI MENGIKUTI KOORDINAT LAYOUT WEB */}
        {zoneGroups.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons
              name="grid-outline"
              size={38}
              color="#9AA4B5"
            />
            <Text style={styles.emptyTitle}>
              Zona Belum Tersedia
            </Text>
            <Text style={styles.emptyDescription}>
              Belum ada zona kursi yang terhubung dengan jenis tiket ini.
            </Text>
          </View>
        ) : (
          zoneGroups.map(zone => {
            const rowIds = Array.from(
              new Set(zone.seats.map(seat => seat.id_baris))
            );

            return (
              <View
                key={zone.id_zona}
                style={styles.zoneCard}
              >
                <View style={styles.zoneHeader}>
                  <View
                    style={[
                      styles.zoneColor,
                      { backgroundColor: zone.color },
                    ]}
                  />

                  <View style={{ flex: 1 }}>
                    <Text style={styles.zoneName}>
                      {zone.nama_zona}
                    </Text>
                    <Text style={styles.zoneSubtitle}>
                      Pilih kursi pada zona ini
                    </Text>
                  </View>
                </View>

                {zone.seats.length === 0 ? (
                  <Text style={styles.emptyZone}>
                    Belum ada kursi pada zona ini.
                  </Text>
                ) : (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator
                    nestedScrollEnabled
                    style={styles.mapViewport}
                    contentContainerStyle={{ minWidth: mapWidth }}
                  >
                    <View
                      style={[
                        styles.mapCanvas,
                        { width: mapWidth, height: mapHeight },
                      ]}
                    >
                      {zone.seats.map((seat, index) => {
                        const isSelected =
                          currentSelectedSeats.some(
                            item => item.id_kursi === seat.id_kursi
                          );

                        const isUsedByOther =
                          seatsUsedByOtherTickets.includes(seat.id_kursi);

                        const unavailable =
                          seat.status_kursi !== 'tersedia' ||
                          isUsedByOther;

                        const rawX = Number(seat.posisi_x);
                        const rawY = Number(seat.posisi_y);
                        const hasCoordinates =
                          seat.posisi_x !== null &&
                          seat.posisi_y !== null &&
                          Number.isFinite(rawX) &&
                          Number.isFinite(rawY);

                        // Fallback hanya untuk kursi yang belum memiliki koordinat.
                        const rowIndex = Math.max(
                          0,
                          rowIds.indexOf(seat.id_baris)
                        );
                        const seatsInRow = zone.seats.filter(
                          item => item.id_baris === seat.id_baris
                        );
                        const columnIndex = seatsInRow.findIndex(
                          item => item.id_kursi === seat.id_kursi
                        );

                        const left = hasCoordinates
                          ? rawX * mapScale
                          : (24 + Math.max(columnIndex, 0) * 34) * mapScale;
                        const top = hasCoordinates
                          ? rawY * mapScale
                          : (24 + rowIndex * 40) * mapScale;

                        const seatSize = 26 * mapScale;

                        return (
                          <TouchableOpacity
                            key={seat.id_kursi}
                            onPress={() => toggleSeat(seat)}
                            disabled={unavailable && !isSelected}
                            activeOpacity={0.75}
                            style={[
                              styles.mapSeat,
                              {
                                left,
                                top,
                                width: seatSize,
                                height: seatSize,
                                borderColor: zone.color,
                              },
                              isSelected && styles.seatSelected,
                              unavailable &&
                                !isSelected &&
                                styles.seatUnavailable,
                            ]}
                          >
                            <Text
                              style={[
                                styles.mapSeatText,
                                isSelected && styles.seatTextSelected,
                                unavailable &&
                                  !isSelected &&
                                  styles.seatTextUnavailable,
                              ]}
                            >
                              {seat.nomor_kursi}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </ScrollView>
                )}
              </View>
            );
          })
        )}

        {/* SELECTED SEATS */}
        <View style={styles.selectedCard}>
          <Text style={styles.selectedTitle}>
            Kursi yang Dipilih
          </Text>

          {currentSelectedSeats.length === 0 ? (
            <Text style={styles.emptySelected}>
              Belum ada kursi yang dipilih.
            </Text>
          ) : (
            <View style={styles.selectedList}>
              {currentSelectedSeats.map(seat => (
                <View
                  key={seat.id_kursi}
                  style={styles.selectedSeatItem}
                >
                  <View>
                    <Text style={styles.selectedSeatCode}>
                      {seat.kode_kursi}
                    </Text>
                    <Text style={styles.selectedSeatZone}>
                      {seat.nama_zona}
                    </Text>
                  </View>

                  <TouchableOpacity
                    onPress={() => toggleSeat(seat)}
                  >
                    <Ionicons
                      name="close-circle"
                      size={23}
                      color="#D9534F"
                    />
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* ORDER SUMMARY */}
        <View style={styles.summaryCard}>
          <Text style={styles.summaryEyebrow}>
            YOUR ORDER
          </Text>

          <Text style={styles.summaryTitle}>
            Ringkasan Pesanan
          </Text>

          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>
              Total tiket
            </Text>
            <Text style={styles.summaryValue}>
              {totalTickets} tiket
            </Text>
          </View>

          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>
              Kursi dipilih
            </Text>
            <Text style={styles.summaryValue}>
              {totalSelected}/{totalTickets}
            </Text>
          </View>

          <View style={styles.summaryDivider} />

          {tickets.map(ticket => {
            const seats =
              selectedSeats[ticket.id_jenis_tiket] || [];

            return (
              <View
                key={ticket.id_jenis_tiket}
                style={styles.summaryTicket}
              >
                <Text style={styles.summaryTicketName}>
                  {ticket.nama_tiket}
                </Text>
                <Text style={styles.summaryTicketDetail}>
                  {seats.length}/{ticket.jumlah} kursi
                  {seats.length > 0
                    ? ` • ${seats.map(seat => seat.kode_kursi).join(', ')}`
                    : ''}
                </Text>
              </View>
            );
          })}

          <View style={styles.summaryDivider} />

          <Text style={styles.totalLabel}>
            Total Pembayaran
          </Text>

          <Text style={styles.totalPrice}>
            {formatRupiah(totalPrice)}
          </Text>

          <TouchableOpacity
            style={[
              styles.continueButton,
              totalSelected !== totalTickets &&
                styles.continueDisabled,
            ]}
            onPress={handleContinue}
            disabled={totalSelected !== totalTickets}
          >
            <Text style={styles.continueText}>
              Lanjut ke Checkout
            </Text>

            <Ionicons
              name="arrow-forward"
              size={19}
              color={PRIMARY}
            />
          </TouchableOpacity>

          <Text style={styles.summaryNote}>
            Pastikan seluruh kursi sudah dipilih sebelum melanjutkan.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Legend({
  color,
  label,
}: {
  color: string;
  label: string;
}) {
  return (
    <View style={styles.legendItem}>
      <View
        style={[
          styles.legendDot,
          { backgroundColor: color },
        ]}
      />
      <Text style={styles.legendText}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BACKGROUND,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: BACKGROUND,
  },
  loadingText: {
    marginTop: 12,
    color: '#64708A',
    fontFamily: 'Poppins_500Medium',
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 35,
  },
  header: {
    backgroundColor: PRIMARY,
    borderRadius: 22,
    padding: 21,
    marginBottom: 24,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 25,
  },
  backButtonText: {
    color: '#FFFFFF',
    marginLeft: 7,
    fontSize: 11,
    fontFamily: 'Poppins_500Medium',
  },
  eyebrow: {
    color: '#BBC9FF',
    fontSize: 9,
    letterSpacing: 2,
    fontFamily: 'Poppins_700Bold',
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 29,
    marginTop: 7,
    fontFamily: 'Poppins_700Bold',
  },
  headerSubtitle: {
    color: '#E0E6FF',
    fontSize: 11,
    lineHeight: 19,
    marginTop: 6,
    fontFamily: 'Poppins_400Regular',
  },
  progress: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 20,
    padding: 11,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  progressText: {
    color: '#D0D9FF',
    fontSize: 8,
    fontFamily: 'Poppins_400Regular',
  },
  progressActive: {
    color: '#FFFFFF',
    fontSize: 8,
    fontFamily: 'Poppins_700Bold',
  },
  sectionTitle: {
    color: PRIMARY,
    fontSize: 18,
    marginBottom: 12,
    fontFamily: 'Poppins_700Bold',
  },
  ticketTabs: {
    gap: 10,
    paddingBottom: 15,
  },
  ticketTab: {
    minWidth: 125,
    padding: 13,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E3E8F4',
  },
  ticketTabActive: {
    backgroundColor: PRIMARY,
    borderColor: PRIMARY,
  },
  ticketTabName: {
    color: '#33436F',
    fontSize: 11,
    fontFamily: 'Poppins_700Bold',
  },
  ticketTabNameActive: {
    color: '#FFFFFF',
  },
  ticketTabCount: {
    color: '#8490AA',
    fontSize: 9,
    marginTop: 5,
    fontFamily: 'Poppins_500Medium',
  },
  activeTicketCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 15,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#E3E8F4',
  },
  activeTicketLabel: {
    color: '#8A96AD',
    fontSize: 8,
    letterSpacing: 1,
    fontFamily: 'Poppins_700Bold',
  },
  activeTicketName: {
    color: PRIMARY,
    fontSize: 16,
    marginTop: 5,
    fontFamily: 'Poppins_700Bold',
  },
  activeTicketPrice: {
    color: '#7885A0',
    fontSize: 10,
    marginTop: 4,
    fontFamily: 'Poppins_500Medium',
  },
  ticketQuantityBadge: {
    backgroundColor: '#EEF1FF',
    borderRadius: 12,
    padding: 11,
    alignItems: 'center',
  },
  ticketQuantityNumber: {
    color: PRIMARY,
    fontSize: 17,
    fontFamily: 'Poppins_700Bold',
  },
  ticketQuantityLabel: {
    color: '#7885A0',
    fontSize: 8,
    fontFamily: 'Poppins_500Medium',
  },
  legendCard: {
    backgroundColor: '#FFFFFF',
    padding: 15,
    borderRadius: 13,
    marginBottom: 18,
  },
  legendTitle: {
    color: '#33436F',
    fontSize: 11,
    marginBottom: 12,
    fontFamily: 'Poppins_700Bold',
  },
  legendItems: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 13,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  legendDot: {
    width: 12,
    height: 12,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#D5DCEB',
  },
  legendText: {
    color: '#7885A0',
    fontSize: 8,
    fontFamily: 'Poppins_500Medium',
  },
  stage: {
    backgroundColor: '#263B80',
    height: 43,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 9,
    marginBottom: 20,
    elevation: 3,
  },
  stageText: {
    color: '#FFFFFF',
    fontSize: 11,
    letterSpacing: 3,
    fontFamily: 'Poppins_700Bold',
  },
  zoneCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 15,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#E4E9F5',
  },
  zoneHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 17,
    gap: 10,
  },
  zoneColor: {
    width: 12,
    height: 32,
    borderRadius: 5,
  },
  zoneName: {
    color: PRIMARY,
    fontSize: 14,
    fontFamily: 'Poppins_700Bold',
  },
  zoneSubtitle: {
    color: '#929BAD',
    fontSize: 9,
    marginTop: 3,
    fontFamily: 'Poppins_400Regular',
  },
  mapViewport: {
    width: '100%',
    marginTop: 5,
  },
  mapCanvas: {
    position: 'relative',
    backgroundColor: '#F8FAFF',
    borderWidth: 1,
    borderColor: '#DCE3F2',
    borderRadius: 10,
    overflow: 'hidden',
  },
  mapSeat: {
    position: 'absolute',
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },
  mapSeatText: {
    color: '#334B91',
    fontSize: 9,
    fontFamily: 'Poppins_600SemiBold',
  },

  seatRow: {
    marginBottom: 17,
  },
  rowLabel: {
    color: '#66738F',
    fontSize: 10,
    textAlign: 'center',
    marginBottom: 9,
    fontFamily: 'Poppins_700Bold',
  },
  seatGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 7,
  },
  seat: {
    width: 36,
    height: 34,
    borderRadius: 8,
    backgroundColor: '#DCE7FF',
    borderWidth: 1,
    borderColor: '#B9C9F1',
    justifyContent: 'center',
    alignItems: 'center',
  },
  seatSelected: {
    backgroundColor: PRIMARY,
    borderColor: PRIMARY,
  },
  seatUnavailable: {
    backgroundColor: '#D8DCE5',
    borderColor: '#D8DCE5',
  },
  seatText: {
    color: '#334B91',
    fontSize: 9,
    fontFamily: 'Poppins_600SemiBold',
  },
  seatTextSelected: {
    color: '#FFFFFF',
  },
  seatTextUnavailable: {
    color: '#8D95A5',
  },
  emptyZone: {
    color: '#929BAD',
    textAlign: 'center',
    fontSize: 10,
    paddingVertical: 15,
    fontFamily: 'Poppins_400Regular',
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    padding: 25,
    borderRadius: 15,
    alignItems: 'center',
  },
  emptyTitle: {
    color: PRIMARY,
    fontSize: 14,
    marginTop: 10,
    fontFamily: 'Poppins_700Bold',
  },
  emptyDescription: {
    color: '#929BAD',
    textAlign: 'center',
    fontSize: 10,
    marginTop: 5,
    fontFamily: 'Poppins_400Regular',
  },
  selectedCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 15,
    padding: 17,
    marginTop: 5,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#E4E9F5',
  },
  selectedTitle: {
    color: PRIMARY,
    fontSize: 14,
    marginBottom: 12,
    fontFamily: 'Poppins_700Bold',
  },
  emptySelected: {
    color: '#929BAD',
    fontSize: 10,
    fontFamily: 'Poppins_400Regular',
  },
  selectedList: {
    gap: 10,
  },
  selectedSeatItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 10,
    backgroundColor: '#F4F6FC',
    borderRadius: 9,
  },
  selectedSeatCode: {
    color: PRIMARY,
    fontSize: 11,
    fontFamily: 'Poppins_700Bold',
  },
  selectedSeatZone: {
    color: '#8490AA',
    fontSize: 9,
    marginTop: 3,
    fontFamily: 'Poppins_400Regular',
  },
  summaryCard: {
    backgroundColor: '#1B307A',
    borderRadius: 19,
    padding: 20,
    marginTop: 5,
  },
  summaryEyebrow: {
    color: '#BBC9FF',
    fontSize: 9,
    letterSpacing: 1.5,
    fontFamily: 'Poppins_700Bold',
  },
  summaryTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    marginTop: 5,
    marginBottom: 17,
    fontFamily: 'Poppins_700Bold',
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  summaryLabel: {
    color: '#D0D9FF',
    fontSize: 10,
    fontFamily: 'Poppins_400Regular',
  },
  summaryValue: {
    color: '#FFFFFF',
    fontSize: 10,
    fontFamily: 'Poppins_700Bold',
  },
  summaryDivider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.2)',
    marginVertical: 14,
  },
  summaryTicket: {
    marginBottom: 11,
  },
  summaryTicketName: {
    color: '#FFFFFF',
    fontSize: 10,
    fontFamily: 'Poppins_700Bold',
  },
  summaryTicketDetail: {
    color: '#C7D1FF',
    fontSize: 9,
    marginTop: 4,
    fontFamily: 'Poppins_400Regular',
  },
  totalLabel: {
    color: '#D0D9FF',
    fontSize: 10,
    fontFamily: 'Poppins_500Medium',
  },
  totalPrice: {
    color: '#FFFFFF',
    fontSize: 24,
    marginTop: 5,
    fontFamily: 'Poppins_700Bold',
  },
  continueButton: {
    backgroundColor: '#FFFFFF',
    borderRadius: 11,
    padding: 14,
    marginTop: 19,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  continueDisabled: {
    opacity: 0.45,
  },
  continueText: {
    color: PRIMARY,
    fontSize: 11,
    fontFamily: 'Poppins_700Bold',
  },
  summaryNote: {
    color: '#D0D9FF',
    fontSize: 9,
    textAlign: 'center',
    marginTop: 11,
    fontFamily: 'Poppins_400Regular',
  },
  stateContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 25,
  },
  stateTitle: {
    color: PRIMARY,
    fontSize: 17,
    marginTop: 15,
    fontFamily: 'Poppins_700Bold',
  },
  stateDescription: {
    color: '#8490AA',
    fontSize: 11,
    textAlign: 'center',
    marginTop: 8,
    fontFamily: 'Poppins_400Regular',
  },
  primaryButton: {
    backgroundColor: PRIMARY,
    paddingHorizontal: 25,
    paddingVertical: 12,
    borderRadius: 10,
    marginTop: 20,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontFamily: 'Poppins_700Bold',
  },
  backTextButton: {
    padding: 12,
    marginTop: 5,
  },
  backText: {
    color: PRIMARY,
    fontSize: 11,
    fontFamily: 'Poppins_600SemiBold',
  },
});
