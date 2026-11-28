
import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import api from '../../../services/api';

const PRIMARY = '#243B99';
const BACKGROUND = '#F5F7FC';

type Ticket = {
  id_jenis_tiket: number;
  nama_tiket: string;
  harga: number;
  jumlah: number;
  id_kursi?: number[];
  kode_kursi?: string[];
};

type PaymentData = {
  id_pembayaran: number;
  id_pesanan: number;
  nomor_pesanan?: string;
  order_id_midtrans?: string;
  bank: string;
  va_number: string;
  gross_amount: number;
  status_pembayaran: string;
  expiry_time?: string;
  batas_pembayaran?: string;
};

const BANKS = [
  { id: 'bca', name: 'BCA', color: '#1769AA' },
  { id: 'bni', name: 'BNI', color: '#F07825' },
  { id: 'bri', name: 'BRI', color: '#1765A8' },
  { id: 'permata', name: 'Permata', color: '#168A80' },
  { id: 'cimb', name: 'CIMB', color: '#D9272E' },
];

export default function CheckoutScreen() {
  const params = useLocalSearchParams<{
    id: string;
    selected_tickets: string;
    total: string;
    tipe_event: string;
  }>();

  const eventId = String(params.id || '');

  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [selectedBank, setSelectedBank] = useState('bca');

  const [loading, setLoading] = useState(true);
  const [creatingOrder, setCreatingOrder] = useState(false);
  const [creatingPayment, setCreatingPayment] = useState(false);

  const [orderId, setOrderId] = useState<number | null>(null);
  const [payment, setPayment] = useState<PaymentData | null>(null);
  const [checkingPayment, setCheckingPayment] = useState(false);
  const [paymentStatusMessage, setPaymentStatusMessage] = useState(
    'Menunggu konfirmasi pembayaran dari Midtrans...'
  );

  const isReservedSeating =
    params.tipe_event === 'reserved_seating';

  useEffect(() => {
    try {
      if (!eventId || !params.selected_tickets) {
        throw new Error('Data checkout tidak ditemukan.');
      }

      const parsed = JSON.parse(
        String(params.selected_tickets)
      );

      if (!Array.isArray(parsed) || parsed.length === 0) {
        throw new Error('Daftar tiket tidak valid.');
      }

      const validTickets = parsed.map((ticket: Ticket) => ({
        ...ticket,
        id_jenis_tiket: Number(ticket.id_jenis_tiket),
        jumlah: Number(ticket.jumlah),
        harga: Number(ticket.harga),
        id_kursi: Array.isArray(ticket.id_kursi)
          ? ticket.id_kursi.map(Number)
          : [],
        kode_kursi: Array.isArray(ticket.kode_kursi)
          ? ticket.kode_kursi
          : [],
      }));

      if (
        validTickets.some(
          (ticket: Ticket) =>
            !Number.isSafeInteger(ticket.id_jenis_tiket) ||
            ticket.id_jenis_tiket < 1 ||
            !Number.isSafeInteger(ticket.jumlah) ||
            ticket.jumlah < 1
        )
      ) {
        throw new Error('Informasi tiket tidak valid.');
      }

      if (
        isReservedSeating &&
        validTickets.some(
          (ticket: Ticket) =>
            ticket.id_kursi?.length !== ticket.jumlah
        )
      ) {
        throw new Error(
          'Pilihan kursi belum lengkap. Silakan pilih kursi kembali.'
        );
      }

      setTickets(validTickets);
    } catch (error: any) {
      Alert.alert(
        'Checkout tidak tersedia',
        error.message || 'Data checkout tidak valid.',
        [
          {
            text: 'Kembali',
            onPress: () => router.back(),
          },
        ]
      );
    } finally {
      setLoading(false);
    }
  }, [eventId, params.selected_tickets, isReservedSeating]);

  const totalTickets = useMemo(
    () =>
      tickets.reduce(
        (total, ticket) => total + ticket.jumlah,
        0
      ),
    [tickets]
  );

  const totalSeats = useMemo(
    () =>
      tickets.reduce(
        (total, ticket) =>
          total + (ticket.id_kursi?.length || 0),
        0
      ),
    [tickets]
  );

  const estimatedTotal = useMemo(
    () =>
      tickets.reduce(
        (total, ticket) =>
          total + ticket.harga * ticket.jumlah,
        0
      ),
    [tickets]
  );

  const formatRupiah = (value: number) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(Number(value || 0));

  const formatDate = (value?: string) => {
    if (!value) return '-';

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return value;

    return date.toLocaleString('id-ID', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  };

  // ========================================
  // BUAT PESANAN
  // ========================================

  const handleCreateOrder = async () => {
    if (creatingOrder || creatingPayment || orderId) return;

    try {
      setCreatingOrder(true);

      const orderData = {
        id_event: Number(eventId),
        id_promo: null,
        tickets: tickets.map(ticket => ({
          id_jenis_tiket: Number(ticket.id_jenis_tiket),
          jumlah: Number(ticket.jumlah),
          id_kursi: isReservedSeating
            ? ticket.id_kursi || []
            : [],
        })),
      };

      const response = await api.post('/orders', orderData);

      const result = response.data?.data;
      const createdOrderId = Number(result?.id_pesanan);

      if (
        !response.data?.success ||
        !Number.isSafeInteger(createdOrderId) ||
        createdOrderId < 1
      ) {
        throw new Error(
          response.data?.message ||
            'ID pesanan tidak ditemukan.'
        );
      }

      // Simpan ID agar tidak membuat pesanan kedua
      // jika proses pembayaran berikutnya gagal.
      setOrderId(createdOrderId);

      Alert.alert(
        'Pesanan berhasil',
        'Pesanan berhasil dibuat. Selanjutnya buat Virtual Account.'
      );
    } catch (error: any) {
      console.log(
        'Create order error:',
        error?.response?.data || error
      );

      Alert.alert(
        'Gagal membuat pesanan',
        error?.response?.data?.message ||
          error.message ||
          'Terjadi kesalahan saat membuat pesanan.'
      );
    } finally {
      setCreatingOrder(false);
    }
  };

  // ========================================
  // BUAT VIRTUAL ACCOUNT MIDTRANS
  // ========================================

  const handleCreatePayment = async () => {
    if (!orderId || creatingPayment || payment) return;

    try {
      setCreatingPayment(true);

      const response = await api.post(
        '/payments/create-midtrans',
        {
          id_pesanan: orderId,
          bank: selectedBank,
        }
      );

      const result = response.data?.data;

      if (
        !response.data?.success ||
        !result?.va_number
      ) {
        throw new Error(
          response.data?.message ||
            'Virtual Account gagal dibuat.'
        );
      }

      setPayment(result);

      Alert.alert(
        'Virtual Account berhasil dibuat',
        'Silakan lanjutkan pembayaran melalui bank yang dipilih.'
      );
    } catch (error: any) {
      console.log(
        'Create payment error:',
        error?.response?.data || error
      );

      Alert.alert(
        'Pembayaran belum berhasil dibuat',
        error?.response?.data?.message ||
          error.message ||
          'Silakan coba kembali.'
      );
    } finally {
      setCreatingPayment(false);
    }
  };

  // ========================================
  // CEK STATUS PEMBAYARAN DARI BACKEND
  // Webhook Midtrans yang menentukan status lunas.
  // ========================================

  useEffect(() => {
    if (!orderId || !payment) return;

    let active = true;
    let redirecting = false;
    let requestInProgress = false;

    const checkPaymentStatus = async () => {
      if (!active || redirecting || requestInProgress) return;
      requestInProgress = true;

      try {
        setCheckingPayment(true);

        const orderResponse = await api.get(`/orders/${orderId}`);
        const orderResult =
          orderResponse.data?.data ?? orderResponse.data;
        const orderData = orderResult?.order ?? orderResult;

        if (!active) return;

        if (orderData?.status_pesanan === 'dibayar') {
          setPaymentStatusMessage(
            'Pembayaran diterima. Memastikan tiket sudah diterbitkan...'
          );

          const ticketResponse = await api.get('/tickets/my-tickets');
          const ticketResult =
            ticketResponse.data?.data ?? ticketResponse.data;
          const allTickets = Array.isArray(ticketResult)
            ? ticketResult
            : Array.isArray(ticketResult?.tickets)
              ? ticketResult.tickets
              : [];

          const ticketsForOrder = allTickets.filter(
            (ticket: any) =>
              Number(ticket.id_pesanan) === Number(orderId)
          );

          // Pastikan tiket sudah benar-benar dibuat sebelum berpindah halaman.
          if (ticketsForOrder.length >= totalTickets) {
            redirecting = true;
            setPaymentStatusMessage('Tiket berhasil diterbitkan. Membuka Tiket Saya...');
            router.replace('/user/tickets');
          } else {
            setPaymentStatusMessage(
              'Pembayaran sudah diterima. Tiket sedang diproses, halaman akan diperiksa kembali otomatis.'
            );
          }
        } else if (
          orderData?.status_pesanan === 'dibatalkan' ||
          orderData?.status_pesanan === 'kadaluarsa'
        ) {
          setPaymentStatusMessage(
            `Pesanan berstatus ${orderData.status_pesanan}. Silakan periksa Pesanan Saya.`
          );
        } else {
          setPaymentStatusMessage(
            'Menunggu konfirmasi pembayaran dari Midtrans...'
          );
        }
      } catch (error: any) {
        console.log(
          'Check payment status error:',
          error?.response?.data || error
        );
        if (active) {
          setPaymentStatusMessage(
            'Belum dapat memeriksa status pembayaran. Aplikasi akan mencoba kembali.'
          );
        }
      } finally {
        requestInProgress = false;
        if (active) setCheckingPayment(false);
      }
    };

    checkPaymentStatus();
    const interval = setInterval(checkPaymentStatus, 5000);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [orderId, payment, totalTickets]);

  const handleCopyVA = async () => {
    if (!payment?.va_number) {
      Alert.alert('Gagal', 'Nomor Virtual Account tidak ditemukan.');
      return;
    }

    try {
      await Clipboard.setStringAsync(String(payment.va_number));
      Alert.alert(
        'Berhasil',
        'Nomor Virtual Account berhasil disalin. Kamu bisa langsung paste di aplikasi mobile banking.'
      );
    } catch (error) {
      console.log('Copy VA error:', error);
      Alert.alert(
        'Gagal menyalin VA',
        'Nomor Virtual Account belum berhasil disalin. Silakan coba lagi.'
      );
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator size="large" color={PRIMARY} />
        <Text style={styles.loadingText}>
          Menyiapkan checkout...
        </Text>
      </SafeAreaView>
    );
  }

  if (tickets.length === 0) {
    return (
      <SafeAreaView style={styles.center}>
        <Ionicons
          name="ticket-outline"
          size={48}
          color="#A0A8BD"
        />
        <Text style={styles.emptyTitle}>
          Data tiket tidak tersedia
        </Text>
        <TouchableOpacity
          style={styles.primaryButton}
          onPress={() => router.back()}
        >
          <Text style={styles.primaryButtonText}>
            Kembali
          </Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* HEADER */}

        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Ionicons
              name="arrow-back"
              size={21}
              color={PRIMARY}
            />
          </TouchableOpacity>

          <View style={{ flex: 1 }}>
            <Text style={styles.eyebrow}>
              TICKETWAVE EXPERIENCE
            </Text>
            <Text style={styles.headerTitle}>
              Checkout
            </Text>
            <Text style={styles.headerSubtitle}>
              Periksa pesanan sebelum melanjutkan pembayaran.
            </Text>
          </View>

          <Ionicons
            name="ticket"
            size={42}
            color="#526AC1"
          />
        </View>

        {/* PROGRESS */}

        <View style={styles.progressCard}>
          <ProgressStep number="1" label="Pilih Tiket" done />
          <View style={styles.progressLine} />
          <ProgressStep number="2" label="Checkout" active />
          <View style={styles.progressLine} />
          <ProgressStep number="3" label="Pembayaran" />
        </View>

        {/* EVENT INFORMATION */}

        <View style={styles.card}>
          <View style={styles.sectionHeading}>
            <View style={styles.iconBox}>
              <Ionicons
                name="calendar-outline"
                size={21}
                color={PRIMARY}
              />
            </View>
            <View>
              <Text style={styles.sectionTitle}>
                Informasi Pesanan
              </Text>
              <Text style={styles.sectionSubtitle}>
                Detail event yang akan dipesan
              </Text>
            </View>
          </View>

          <InfoRow
            label="ID Event"
            value={`#${eventId}`}
          />
          <InfoRow
            label="Tipe Event"
            value={
              isReservedSeating
                ? 'Reserved Seating'
                : 'General Admission'
            }
          />
          <InfoRow
            label="Jumlah Tiket"
            value={`${totalTickets} tiket`}
          />

          {isReservedSeating && (
            <InfoRow
              label="Jumlah Kursi"
              value={`${totalSeats} kursi`}
            />
          )}
        </View>

        {/* TICKET DETAILS */}

        <View style={styles.card}>
          <View style={styles.sectionHeading}>
            <View style={styles.iconBox}>
              <Ionicons
                name="ticket-outline"
                size={21}
                color={PRIMARY}
              />
            </View>
            <View>
              <Text style={styles.sectionTitle}>
                Detail Tiket
              </Text>
              <Text style={styles.sectionSubtitle}>
                Tiket yang kamu pilih
              </Text>
            </View>
          </View>

          {tickets.map((ticket, index) => (
            <View
              key={`${ticket.id_jenis_tiket}-${index}`}
              style={styles.ticketItem}
            >
              <View style={styles.ticketTop}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.ticketLabel}>
                    TIKET {index + 1}
                  </Text>
                  <Text style={styles.ticketName}>
                    {ticket.nama_tiket || 'Tiket Konser'}
                  </Text>
                  <Text style={styles.ticketQuantity}>
                    {ticket.jumlah} tiket ×{' '}
                    {formatRupiah(ticket.harga)}
                  </Text>
                </View>

                <Text style={styles.ticketPrice}>
                  {formatRupiah(
                    ticket.harga * ticket.jumlah
                  )}
                </Text>
              </View>

              {isReservedSeating &&
                ticket.kode_kursi &&
                ticket.kode_kursi.length > 0 && (
                  <View style={styles.seatBox}>
                    <Text style={styles.seatTitle}>
                      <Ionicons
                        name="grid-outline"
                        size={14}
                        color={PRIMARY}
                      />{' '}
                      Kursi pilihan
                    </Text>

                    <Text style={styles.seatText}>
                      {ticket.kode_kursi.join(', ')}
                    </Text>
                  </View>
                )}
            </View>
          ))}
        </View>

        {/* PAYMENT METHOD */}

        {!payment && (
          <View style={styles.card}>
            <View style={styles.sectionHeading}>
              <View style={styles.iconBox}>
                <Ionicons
                  name="wallet-outline"
                  size={21}
                  color={PRIMARY}
                />
              </View>
              <View>
                <Text style={styles.sectionTitle}>
                  Metode Pembayaran
                </Text>
                <Text style={styles.sectionSubtitle}>
                  Pilih bank Virtual Account
                </Text>
              </View>
            </View>

            <View style={styles.bankList}>
              {BANKS.map(bank => {
                const active = selectedBank === bank.id;

                return (
                  <TouchableOpacity
                    key={bank.id}
                    style={[
                      styles.bankItem,
                      active && styles.bankItemActive,
                    ]}
                    onPress={() => setSelectedBank(bank.id)}
                    disabled={Boolean(orderId)}
                  >
                    <View
                      style={[
                        styles.bankLogo,
                        { backgroundColor: bank.color },
                      ]}
                    >
                      <Text style={styles.bankLogoText}>
                        {bank.name === 'Permata'
                          ? 'P'
                          : bank.name.slice(0, 1)}
                      </Text>
                    </View>

                    <Text style={styles.bankName}>
                      {bank.name}
                    </Text>

                    <Ionicons
                      name={
                        active
                          ? 'radio-button-on'
                          : 'radio-button-off'
                      }
                      size={21}
                      color={active ? PRIMARY : '#AAB2C5'}
                    />
                  </TouchableOpacity>
                );
              })}
            </View>

            {orderId && (
              <Text style={styles.notice}>
                Pesanan sudah dibuat. Pilihan bank tidak dapat
                diubah setelah proses pembuatan pesanan dimulai.
              </Text>
            )}
          </View>
        )}

        {/* VIRTUAL ACCOUNT RESULT */}

        {payment && (
          <View style={styles.paymentCard}>
            <View style={styles.paymentSuccessIcon}>
              <Ionicons
                name="checkmark"
                size={30}
                color="#16865B"
              />
            </View>

            <Text style={styles.paymentTitle}>
              Virtual Account Berhasil Dibuat
            </Text>

            <Text style={styles.paymentSubtitle}>
              Selesaikan pembayaran menggunakan nomor VA berikut.
            </Text>

            <View style={styles.vaBox}>
              <Text style={styles.vaLabel}>
                BANK {payment.bank.toUpperCase()}
              </Text>

              <Text style={styles.vaNumber}>
                {payment.va_number}
              </Text>

              <TouchableOpacity
                style={styles.copyButton}
                onPress={handleCopyVA}
              >
                <Ionicons
                  name="copy-outline"
                  size={16}
                  color={PRIMARY}
                />
                <Text style={styles.copyText}>
                  Salin VA
                </Text>
              </TouchableOpacity>
            </View>

            <InfoRow
              label="Nominal Pembayaran"
              value={formatRupiah(
                Number(payment.gross_amount)
              )}
            />

            <InfoRow
              label="Status"
              value="Menunggu Pembayaran"
            />

            <InfoRow
              label="Batas Pembayaran"
              value={formatDate(
                payment.expiry_time ||
                  payment.batas_pembayaran
              )}
            />

            <View style={styles.paymentNote}>
              <View style={styles.paymentStatusRow}>
                {checkingPayment ? (
                  <ActivityIndicator size="small" color="#647C70" />
                ) : (
                  <Ionicons
                    name="time-outline"
                    size={15}
                    color="#647C70"
                  />
                )}
                <Text style={styles.paymentNoteText}>
                  {paymentStatusMessage}
                </Text>
              </View>
              <Text style={styles.paymentNoteText}>
                Aplikasi memeriksa status pesanan secara berkala.
                Tiket hanya ditampilkan setelah webhook Midtrans
                mengonfirmasi pembayaran dan backend menerbitkan tiket.
              </Text>
            </View>
          </View>
        )}

        {/* SUMMARY */}

        <View style={styles.summaryCard}>
          <Text style={styles.summaryHeading}>
            Ringkasan Pembayaran
          </Text>

          <InfoRow
            label="Total Tiket"
            value={`${totalTickets} tiket`}
          />

          <View style={styles.divider} />

          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>
              Estimasi Total
            </Text>
            <Text style={styles.totalPrice}>
              {formatRupiah(
                payment
                  ? Number(payment.gross_amount)
                  : estimatedTotal
              )}
            </Text>
          </View>

          {!orderId && (
            <TouchableOpacity
              style={[
                styles.primaryButton,
                creatingOrder && styles.disabledButton,
              ]}
              onPress={handleCreateOrder}
              disabled={creatingOrder}
            >
              {creatingOrder ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <>
                  <Text style={styles.primaryButtonText}>
                    Buat Pesanan
                  </Text>
                  <Ionicons
                    name="arrow-forward"
                    size={19}
                    color="#FFFFFF"
                  />
                </>
              )}
            </TouchableOpacity>
          )}

          {orderId && !payment && (
            <TouchableOpacity
              style={[
                styles.primaryButton,
                creatingPayment && styles.disabledButton,
              ]}
              onPress={handleCreatePayment}
              disabled={creatingPayment}
            >
              {creatingPayment ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <>
                  <Text style={styles.primaryButtonText}>
                    Buat Virtual Account
                  </Text>
                  <Ionicons
                    name="arrow-forward"
                    size={19}
                    color="#FFFFFF"
                  />
                </>
              )}
            </TouchableOpacity>
          )}

          {payment && (
            <View style={styles.pendingBadge}>
              <Ionicons
                name="time-outline"
                size={18}
                color="#946200"
              />
              <Text style={styles.pendingText}>
                Menunggu pembayaran
              </Text>
            </View>
          )}

          <Text style={styles.secureText}>
            <Ionicons
              name="shield-checkmark-outline"
              size={14}
              color="#16865B"
            />{' '}
            Pembayaran diproses melalui Midtrans
          </Text>
        </View>

        <Text style={styles.footer}>
          TICKETWAVE · YOUR CONCERT EXPERIENCE
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function ProgressStep({
  number,
  label,
  done,
  active,
}: {
  number: string;
  label: string;
  done?: boolean;
  active?: boolean;
}) {
  return (
    <View style={styles.progressStep}>
      <View
        style={[
          styles.stepCircle,
          (done || active) && styles.stepCircleActive,
        ]}
      >
        {done ? (
          <Ionicons
            name="checkmark"
            size={15}
            color="#FFFFFF"
          />
        ) : (
          <Text
            style={[
              styles.stepNumber,
              active && { color: '#FFFFFF' },
            ]}
          >
            {number}
          </Text>
        )}
      </View>

      <Text
        style={[
          styles.stepLabel,
          (done || active) && styles.stepLabelActive,
        ]}
      >
        {label}
      </Text>
    </View>
  );
}

function InfoRow({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BACKGROUND,
  },
  content: {
    padding: 18,
    paddingBottom: 40,
    gap: 17,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: BACKGROUND,
    padding: 24,
  },
  loadingText: {
    marginTop: 13,
    color: '#78839D',
    fontSize: 13,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#26365F',
    marginVertical: 18,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 19,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E5EAF6',
    gap: 13,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#EEF1FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  eyebrow: {
    color: '#6479C5',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.5,
  },
  headerTitle: {
    color: '#20336F',
    fontSize: 27,
    fontWeight: '900',
    marginTop: 4,
  },
  headerSubtitle: {
    color: '#8792AA',
    fontSize: 11,
    marginTop: 4,
    lineHeight: 17,
  },
  progressCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: '#E7EBF5',
  },
  progressStep: {
    alignItems: 'center',
    gap: 6,
  },
  stepCircle: {
    width: 29,
    height: 29,
    borderRadius: 15,
    backgroundColor: '#F0F2F8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepCircleActive: {
    backgroundColor: PRIMARY,
  },
  stepNumber: {
    color: '#8993AA',
    fontSize: 12,
    fontWeight: '800',
  },
  stepLabel: {
    color: '#9AA3B7',
    fontSize: 9,
    fontWeight: '600',
  },
  stepLabelActive: {
    color: PRIMARY,
    fontWeight: '800',
  },
  progressLine: {
    flex: 1,
    height: 2,
    backgroundColor: '#E6EAF4',
    marginHorizontal: 7,
    marginBottom: 15,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 19,
    padding: 19,
    borderWidth: 1,
    borderColor: '#E6EAF4',
  },
  sectionHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 19,
  },
  iconBox: {
    width: 43,
    height: 43,
    borderRadius: 13,
    backgroundColor: '#EEF1FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitle: {
    color: '#26376F',
    fontSize: 15,
    fontWeight: '800',
  },
  sectionSubtitle: {
    color: '#929BB0',
    fontSize: 10,
    marginTop: 4,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
    paddingVertical: 9,
  },
  infoLabel: {
    color: '#8993A9',
    fontSize: 11,
    flex: 1,
  },
  infoValue: {
    color: '#34436C',
    fontSize: 11,
    fontWeight: '700',
    textAlign: 'right',
    flex: 1.2,
  },
  ticketItem: {
    borderWidth: 1,
    borderColor: '#E6EAF5',
    borderRadius: 14,
    marginBottom: 12,
    overflow: 'hidden',
  },
  ticketTop: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    gap: 10,
  },
  ticketLabel: {
    color: '#7184CC',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.4,
  },
  ticketName: {
    color: '#26376F',
    fontSize: 15,
    fontWeight: '800',
    marginTop: 5,
  },
  ticketQuantity: {
    color: '#929BB0',
    fontSize: 10,
    marginTop: 5,
  },
  ticketPrice: {
    color: PRIMARY,
    fontSize: 12,
    fontWeight: '900',
  },
  seatBox: {
    backgroundColor: '#F1F4FF',
    padding: 12,
    borderTopWidth: 1,
    borderColor: '#E4E9FA',
  },
  seatTitle: {
    color: '#344A91',
    fontSize: 10,
    fontWeight: '800',
  },
  seatText: {
    color: '#5268B1',
    fontSize: 11,
    marginTop: 7,
    lineHeight: 19,
  },
  bankList: {
    gap: 10,
  },
  bankItem: {
    minHeight: 58,
    borderWidth: 1,
    borderColor: '#E6EAF4',
    borderRadius: 13,
    paddingHorizontal: 13,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  bankItemActive: {
    borderColor: PRIMARY,
    backgroundColor: '#F3F5FF',
  },
  bankLogo: {
    width: 37,
    height: 34,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bankLogoText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '900',
  },
  bankName: {
    flex: 1,
    color: '#34436C',
    fontSize: 12,
    fontWeight: '800',
  },
  notice: {
    color: '#8A6A25',
    backgroundColor: '#FFF8E8',
    padding: 11,
    borderRadius: 10,
    fontSize: 10,
    lineHeight: 16,
    marginTop: 12,
  },
  paymentCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 19,
    borderWidth: 1,
    borderColor: '#DDEEE6',
    padding: 19,
  },
  paymentSuccessIcon: {
    width: 55,
    height: 55,
    borderRadius: 28,
    backgroundColor: '#E7F7EF',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  paymentTitle: {
    color: '#244A3A',
    fontSize: 17,
    fontWeight: '900',
    textAlign: 'center',
    marginTop: 13,
  },
  paymentSubtitle: {
    color: '#829187',
    fontSize: 11,
    lineHeight: 18,
    textAlign: 'center',
    marginTop: 7,
    marginBottom: 18,
  },
  vaBox: {
    backgroundColor: '#F1F4FF',
    borderWidth: 1,
    borderColor: '#E0E6FF',
    borderRadius: 14,
    padding: 17,
    alignItems: 'center',
    marginBottom: 15,
  },
  vaLabel: {
    color: '#687DC7',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.5,
  },
  vaNumber: {
    color: '#243B99',
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: 1,
    marginVertical: 12,
  },
  copyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    padding: 9,
  },
  copyText: {
    color: PRIMARY,
    fontSize: 11,
    fontWeight: '800',
  },
  paymentNote: {
    backgroundColor: '#F5F8F6',
    borderRadius: 10,
    padding: 12,
    marginTop: 12,
    gap: 8,
  },
  paymentStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  paymentNoteText: {
    color: '#647C70',
    fontSize: 10,
    lineHeight: 17,
    flex: 1,
  },
  summaryCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 19,
    borderWidth: 1,
    borderColor: '#E3E8F5',
    padding: 19,
  },
  summaryHeading: {
    color: '#26376F',
    fontSize: 16,
    fontWeight: '900',
    marginBottom: 10,
  },
  divider: {
    height: 1,
    backgroundColor: '#E9EDF5',
    marginVertical: 8,
  },
  totalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 18,
  },
  totalLabel: {
    color: '#6F7B98',
    fontSize: 12,
    fontWeight: '700',
  },
  totalPrice: {
    color: PRIMARY,
    fontSize: 19,
    fontWeight: '900',
  },
  primaryButton: {
    minHeight: 52,
    borderRadius: 13,
    backgroundColor: PRIMARY,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 15,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '900',
  },
  disabledButton: {
    opacity: 0.6,
  },
  secureText: {
    color: '#82908A',
    fontSize: 10,
    textAlign: 'center',
    marginTop: 14,
  },
  pendingBadge: {
    backgroundColor: '#FFF6E2',
    borderRadius: 11,
    padding: 13,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  pendingText: {
    color: '#946200',
    fontSize: 12,
    fontWeight: '800',
  },
  footer: {
    color: '#A0A9BB',
    fontSize: 9,
    fontWeight: '800',
    textAlign: 'center',
    letterSpacing: 2,
    marginTop: 5,
  },
});
