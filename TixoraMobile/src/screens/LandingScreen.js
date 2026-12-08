
import React, { useMemo, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Image,
  ImageBackground,
  TouchableOpacity,
  TextInput,
  StatusBar,
  Dimensions,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

const { width } = Dimensions.get("window");

const COLORS = {
  primary: "#6410C8",
  primaryDark: "#421080",
  purple: "#8B45D6",
  lightPurple: "#F2E8FF",
  dark: "#241332",
  text: "#30243D",
  muted: "#8A8194",
  background: "#FAF8FC",
  white: "#FFFFFF",
  border: "#EEE7F4",
};

const banners = [
  {
    id: "1",
    title: "Musik Menyatukan Kita",
    subtitle: "Temukan konser favoritmu dan rasakan pengalaman yang berbeda.",
    image:
      "https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=1200",
  },
  {
    id: "2",
    title: "Make Your Moment",
    subtitle: "Nikmati momen spesial bersama musisi favoritmu.",
    image:
      "https://images.unsplash.com/photo-1501386761578-eac5c94b800a?w=1200",
  },
  {
    id: "3",
    title: "Live The Music",
    subtitle: "Jangan lewatkan konser yang paling kamu tunggu.",
    image:
      "https://images.unsplash.com/photo-1506157786151-b8491531f063?w=1200",
  },
];

const categories = [
  { id: "all", name: "Semua", icon: "apps-outline" },
  { id: "pop", name: "Pop", icon: "musical-notes-outline" },
  { id: "rock", name: "Rock", icon: "flash-outline" },
  { id: "jazz", name: "Jazz", icon: "headset-outline" },
  { id: "kpop", name: "K-Pop", icon: "star-outline" },
  { id: "festival", name: "Festival", icon: "ticket-outline" },
];

const concerts = [
  {
    id: "1",
    title: "Soundverse Festival 2026",
    artist: "Various Artists",
    date: "20 Desember 2026",
    location: "ICE BSD, Tangerang",
    price: 150000,
    category: "festival",
    image:
      "https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=800",
    badge: "Popular",
  },
  {
    id: "2",
    title: "The Midnight Memories",
    artist: "Live Music Experience",
    date: "15 Desember 2026",
    location: "Jakarta",
    price: 200000,
    category: "pop",
    image:
      "https://images.unsplash.com/photo-1501386761578-eac5c94b800a?w=800",
    badge: "Trending",
  },
  {
    id: "3",
    title: "Rock On Stage",
    artist: "Rock Music Festival",
    date: "27 Desember 2026",
    location: "Jakarta",
    price: 175000,
    category: "rock",
    image:
      "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=800",
    badge: "New",
  },
  {
    id: "4",
    title: "Jazz In The Evening",
    artist: "Jazz Orchestra",
    date: "29 Desember 2026",
    location: "Bandung",
    price: 125000,
    category: "jazz",
    image:
      "https://images.unsplash.com/photo-1511192336575-5a79af67a629?w=800",
    badge: null,
  },
  {
    id: "5",
    title: "K-Pop Universe",
    artist: "K-Pop Celebration",
    date: "10 Januari 2027",
    location: "Jakarta",
    price: 250000,
    category: "kpop",
    image:
      "https://images.unsplash.com/photo-1506157786151-b8491531f063?w=800",
    badge: "Coming Soon",
  },
  {
    id: "6",
    title: "Summer Music Festival",
    artist: "Festival Experience",
    date: "18 Januari 2027",
    location: "Yogyakarta",
    price: 180000,
    category: "festival",
    image:
      "https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?w=800",
    badge: null,
  },
];

const artists = [
  {
    id: "1",
    name: "Music Collective",
    image:
      "https://images.unsplash.com/photo-1524368535928-5b5e00ddc76b?w=500",
  },
  {
    id: "2",
    name: "Live Performers",
    image:
      "https://images.unsplash.com/photo-1516280440614-37939bbacd81?w=500",
  },
  {
    id: "3",
    name: "Stage Artists",
    image:
      "https://images.unsplash.com/photo-1501612780327-45045538702b?w=500",
  },
  {
    id: "4",
    name: "The Musicians",
    image:
      "https://images.unsplash.com/photo-1524368535928-5b5e00ddc76b?w=500",
  },
];

const formatPrice = (price) =>
  "Rp" + Number(price).toLocaleString("id-ID");

export default function LandingScreen({ navigation }) {
  const [bannerIndex, setBannerIndex] = useState(0);
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [search, setSearch] = useState("");

  const filteredConcerts = useMemo(() => {
    return concerts.filter((concert) => {
      const categoryMatch =
        selectedCategory === "all" ||
        concert.category === selectedCategory;

      const searchMatch =
        concert.title.toLowerCase().includes(search.toLowerCase()) ||
        concert.artist.toLowerCase().includes(search.toLowerCase()) ||
        concert.location.toLowerCase().includes(search.toLowerCase());

      return categoryMatch && searchMatch;
    });
  }, [selectedCategory, search]);

  const navigate = (screen, params) => {
    if (navigation?.navigate) {
      navigation.navigate(screen, params);
    }
  };

  const openConcert = (concert) => {
    navigate("EventDetail", { event: concert });
  };

  const nextBanner = () => {
    setBannerIndex((current) => (current + 1) % banners.length);
  };

  const previousBanner = () => {
    setBannerIndex((current) =>
      current === 0 ? banners.length - 1 : current - 1
    );
  };

  const renderSectionHeader = (title, subtitle, action, onPress) => (
    <View style={styles.sectionHeader}>
      <View style={styles.sectionHeading}>
        <Text style={styles.sectionTitle}>{title}</Text>
        {subtitle ? <Text style={styles.sectionSubtitle}>{subtitle}</Text> : null}
      </View>

      {action ? (
        <TouchableOpacity onPress={onPress} style={styles.seeAll}>
          <Text style={styles.seeAllText}>{action}</Text>
          <Ionicons name="chevron-forward" size={15} color={COLORS.primary} />
        </TouchableOpacity>
      ) : null}
    </View>
  );

  const renderConcertCard = (concert) => (
    <TouchableOpacity
      key={concert.id}
      style={styles.concertCard}
      activeOpacity={0.85}
      onPress={() => openConcert(concert)}
    >
      <View style={styles.concertImageContainer}>
        <Image
          source={{ uri: concert.image }}
          style={styles.concertImage}
          resizeMode="cover"
        />

        {concert.badge ? (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{concert.badge}</Text>
          </View>
        ) : null}

        <TouchableOpacity style={styles.heartButton}>
          <Ionicons name="heart-outline" size={19} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      <View style={styles.concertInfo}>
        <Text numberOfLines={2} style={styles.concertTitle}>
          {concert.title}
        </Text>

        <Text numberOfLines={1} style={styles.concertArtist}>
          {concert.artist}
        </Text>

        <View style={styles.concertMeta}>
          <Ionicons
            name="calendar-outline"
            size={14}
            color={COLORS.muted}
          />
          <Text style={styles.concertMetaText}>{concert.date}</Text>
        </View>

        <View style={styles.concertMeta}>
          <Ionicons
            name="location-outline"
            size={14}
            color={COLORS.muted}
          />
          <Text numberOfLines={1} style={styles.concertMetaText}>
            {concert.location}
          </Text>
        </View>

        <View style={styles.priceRow}>
          <View>
            <Text style={styles.priceLabel}>Mulai dari</Text>
            <Text style={styles.concertPrice}>
              {formatPrice(concert.price)}
            </Text>
          </View>

          <View style={styles.arrowCircle}>
            <Ionicons name="arrow-forward" size={16} color={COLORS.white} />
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <StatusBar
        backgroundColor={COLORS.white}
        barStyle="dark-content"
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* HEADER */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.brand}
            onPress={() => setBannerIndex(0)}
          >
            <View style={styles.logoBox}>
              <Ionicons name="ticket" size={23} color="#FFFFFF" />
            </View>

            <Text style={styles.brandText}>
              TIXO<Text style={styles.brandAccent}>RA</Text>
            </Text>
          </TouchableOpacity>

          <View style={styles.headerActions}>
            <TouchableOpacity
              style={styles.loginButton}
              onPress={() => navigate("Login")}
            >
              <Text style={styles.loginText}>Masuk</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.registerButton}
              onPress={() => navigate("Register")}
            >
              <Text style={styles.registerText}>Daftar</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* HERO */}
        <View style={styles.heroContainer}>
          <ImageBackground
            source={{ uri: banners[bannerIndex].image }}
            style={styles.hero}
            imageStyle={styles.heroImage}
          >
            <View style={styles.heroOverlay} />

            <View style={styles.heroContent}>
              <View style={styles.heroLabel}>
                <Ionicons name="musical-notes" size={13} color="#FFFFFF" />
                <Text style={styles.heroLabelText}>LIVE YOUR MOMENT</Text>
              </View>

              <Text style={styles.heroTitle}>
                {banners[bannerIndex].title}
              </Text>

              <Text style={styles.heroSubtitle}>
                {banners[bannerIndex].subtitle}
              </Text>

              <TouchableOpacity
                style={styles.heroButton}
                onPress={() => navigate("Events")}
              >
                <Text style={styles.heroButtonText}>Jelajahi Konser</Text>
                <Ionicons
                  name="arrow-forward"
                  size={17}
                  color={COLORS.primary}
                />
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={[styles.bannerArrow, styles.bannerArrowLeft]}
              onPress={previousBanner}
            >
              <Ionicons name="chevron-back" size={20} color="#FFFFFF" />
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.bannerArrow, styles.bannerArrowRight]}
              onPress={nextBanner}
            >
              <Ionicons name="chevron-forward" size={20} color="#FFFFFF" />
            </TouchableOpacity>

            <View style={styles.bannerDots}>
              {banners.map((banner, index) => (
                <TouchableOpacity
                  key={banner.id}
                  onPress={() => setBannerIndex(index)}
                  style={[
                    styles.bannerDot,
                    bannerIndex === index && styles.bannerDotActive,
                  ]}
                />
              ))}
            </View>
          </ImageBackground>
        </View>

        {/* BENEFITS */}
        <View style={styles.benefits}>
          <Benefit
            icon="shield-checkmark-outline"
            title="Pembayaran Aman"
            subtitle="Transaksi terpercaya"
          />
          <Benefit
            icon="ticket-outline"
            title="E-Ticket Praktis"
            subtitle="Tiket digital"
          />
          <Benefit
            icon="flash-outline"
            title="Booking Mudah"
            subtitle="Tanpa ribet"
          />
        </View>

        {/* PROMO BANNER */}
        <View style={styles.promoBanner}>
          <View style={styles.promoContent}>
            <View style={styles.promoLabel}>
              <Text style={styles.promoLabelText}>SPECIAL PROMO</Text>
            </View>

            <Text style={styles.promoTitle}>
              Saatnya menikmati{ "\n" }musik lebih hemat!
            </Text>

            <Text style={styles.promoDescription}>
              Temukan event seru dan pengalaman tak terlupakan.
            </Text>

            <TouchableOpacity
              style={styles.promoButton}
              onPress={() => navigate("Events")}
            >
              <Text style={styles.promoButtonText}>Lihat Event</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.promoDecoration}>
            <Ionicons name="ticket" size={100} color="#FFFFFF" />
          </View>
        </View>

        {/* SEARCH */}
        <View style={styles.searchSection}>
          <Text style={styles.searchTitle}>Cari konser favoritmu</Text>
          <Text style={styles.searchSubtitle}>
            Temukan event yang cocok dengan musikmu.
          </Text>

          <View style={styles.searchBox}>
            <Ionicons
              name="search-outline"
              size={21}
              color={COLORS.muted}
            />

            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Cari konser, artis, atau lokasi..."
              placeholderTextColor="#A49AAE"
              style={styles.searchInput}
              returnKeyType="search"
            />

            {search.length > 0 ? (
              <TouchableOpacity onPress={() => setSearch("")}>
                <Ionicons
                  name="close-circle"
                  size={20}
                  color={COLORS.muted}
                />
              </TouchableOpacity>
            ) : null}
          </View>
        </View>

        {/* CATEGORIES */}
        <View style={styles.categorySection}>
          {renderSectionHeader(
            "Jelajahi Kategori",
            "Musik favorit dalam satu tempat"
          )}

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categoryList}
          >
            {categories.map((category) => {
              const active = selectedCategory === category.id;

              return (
                <TouchableOpacity
                  key={category.id}
                  style={styles.categoryItem}
                  onPress={() => setSelectedCategory(category.id)}
                  activeOpacity={0.8}
                >
                  <View
                    style={[
                      styles.categoryIcon,
                      active && styles.categoryIconActive,
                    ]}
                  >
                    <Ionicons
                      name={category.icon}
                      size={25}
                      color={active ? "#FFFFFF" : COLORS.primary}
                    />
                  </View>

                  <Text
                    style={[
                      styles.categoryName,
                      active && styles.categoryNameActive,
                    ]}
                  >
                    {category.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* POPULAR CONCERTS */}
        <View style={styles.popularSection}>
          {renderSectionHeader(
            "Konser Populer",
            "Event yang sedang banyak diminati",
            "Lihat Semua",
            () => navigate("Events")
          )}

          {filteredConcerts.length > 0 ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.concertList}
            >
              {filteredConcerts.map(renderConcertCard)}
            </ScrollView>
          ) : (
            <View style={styles.emptySearch}>
              <Ionicons
                name="search-outline"
                size={35}
                color={COLORS.muted}
              />
              <Text style={styles.emptySearchText}>
                Konser tidak ditemukan.
              </Text>
            </View>
          )}
        </View>

        {/* UPCOMING EVENTS */}
        <View style={styles.upcomingSection}>
          {renderSectionHeader(
            "Segera Hadir",
            "Jangan sampai ketinggalan event berikutnya",
            "Lihat Semua",
            () => navigate("Events")
          )}

          {concerts.slice(2, 5).map((concert) => (
            <TouchableOpacity
              key={concert.id}
              style={styles.upcomingCard}
              onPress={() => openConcert(concert)}
              activeOpacity={0.85}
            >
              <Image
                source={{ uri: concert.image }}
                style={styles.upcomingImage}
              />

              <View style={styles.upcomingInfo}>
                <Text style={styles.upcomingDate}>{concert.date}</Text>

                <Text style={styles.upcomingTitle} numberOfLines={2}>
                  {concert.title}
                </Text>

                <View style={styles.upcomingLocation}>
                  <Ionicons
                    name="location-outline"
                    size={14}
                    color={COLORS.muted}
                  />
                  <Text style={styles.upcomingLocationText}>
                    {concert.location}
                  </Text>
                </View>

                <Text style={styles.upcomingPrice}>
                  {formatPrice(concert.price)}
                </Text>
              </View>

              <View style={styles.upcomingArrow}>
                <Ionicons
                  name="chevron-forward"
                  size={20}
                  color={COLORS.primary}
                />
              </View>
            </TouchableOpacity>
          ))}
        </View>

        {/* PROMO SECONDARY */}
        <View style={styles.secondaryPromo}>
          <View style={styles.secondaryPromoText}>
            <Text style={styles.secondaryPromoEyebrow}>
              YOUR NEXT EXPERIENCE
            </Text>

            <Text style={styles.secondaryPromoTitle}>
              Buat setiap{ "\n" }momen lebih berarti.
            </Text>

            <Text style={styles.secondaryPromoDesc}>
              Cari konser, pilih tiket, dan bersiap untuk pengalaman seru.
            </Text>

            <TouchableOpacity
              style={styles.secondaryPromoButton}
              onPress={() => navigate("Events")}
            >
              <Text style={styles.secondaryPromoButtonText}>
                Temukan Konser
              </Text>
            </TouchableOpacity>
          </View>

          <Image
            source={{
              uri: "https://images.unsplash.com/photo-1506157786151-b8491531f063?w=700",
            }}
            style={styles.secondaryPromoImage}
          />
        </View>

        {/* ARTISTS */}
        <View style={styles.artistSection}>
          {renderSectionHeader(
            "Discover The Artists",
            "Musik dan penampilan yang menginspirasi"
          )}

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.artistList}
          >
            {artists.map((artist) => (
              <TouchableOpacity
                key={artist.id}
                style={styles.artistItem}
                onPress={() => navigate("Events")}
              >
                <Image
                  source={{ uri: artist.image }}
                  style={styles.artistImage}
                />

                <Text style={styles.artistName}>{artist.name}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* WHY TIXORA */}
        <View style={styles.whySection}>
          <View style={styles.centerSectionHeading}>
            <Text style={styles.sectionTitle}>Kenapa Tixora?</Text>
            <Text style={styles.sectionSubtitle}>
              Pengalaman membeli tiket yang lebih mudah.
            </Text>
          </View>

          <View style={styles.whyGrid}>
            <WhyCard
              icon="checkmark-circle-outline"
              title="Terpercaya"
              description="Nikmati proses pembelian tiket dengan pengalaman transaksi yang aman."
            />

            <WhyCard
              icon="phone-portrait-outline"
              title="Serba Digital"
              description="Tiket digital praktis yang bisa diakses kapan saja."
            />

            <WhyCard
              icon="time-outline"
              title="Hemat Waktu"
              description="Pilih event dan pesan tiket tanpa proses yang rumit."
            />

            <WhyCard
              icon="musical-notes-outline"
              title="Banyak Pilihan"
              description="Temukan berbagai event dan genre musik favoritmu."
            />
          </View>
        </View>

        {/* REGISTER CTA */}
        <View style={styles.registerCTA}>
          <View style={styles.ctaIcon}>
            <Ionicons name="ticket" size={30} color="#FFFFFF" />
          </View>

          <Text style={styles.ctaTitle}>
            Siap menikmati pengalaman konser?
          </Text>

          <Text style={styles.ctaDescription}>
            Buat akun Tixora dan mulai temukan event favoritmu.
          </Text>

          <TouchableOpacity
            style={styles.ctaButton}
            onPress={() => navigate("Register")}
          >
            <Text style={styles.ctaButtonText}>Buat Akun Sekarang</Text>
            <Ionicons
              name="arrow-forward"
              size={17}
              color={COLORS.primary}
            />
          </TouchableOpacity>
        </View>

        {/* FOOTER UNGU */}
        <View style={styles.footer}>
          <View style={styles.footerMain}>
            <View style={styles.footerBrand}>
              <View style={styles.footerLogo}>
                <Ionicons name="ticket" size={23} color={COLORS.primary} />
              </View>

              <Text style={styles.footerBrandText}>
                TIXO<Text style={styles.footerBrandAccent}>RA</Text>
              </Text>
            </View>

            <Text style={styles.footerDescription}>
              Tixora adalah tempat untuk menemukan pengalaman musik,
              konser, dan event yang tidak terlupakan.
            </Text>

            <View style={styles.footerSocials}>
              <SocialButton icon="logo-instagram" />
              <SocialButton icon="logo-facebook" />
              <SocialButton icon="logo-tiktok" />
              <SocialButton icon="logo-youtube" />
            </View>
          </View>

          <View style={styles.footerLinksRow}>
            <View style={styles.footerColumn}>
              <Text style={styles.footerHeading}>Tixora</Text>
              <FooterLink title="Tentang Kami" />
              <FooterLink title="Cara Kerja" />
              <FooterLink title="Hubungi Kami" />
            </View>

            <View style={styles.footerColumn}>
              <Text style={styles.footerHeading}>Bantuan</Text>
              <FooterLink title="Pusat Bantuan" />
              <FooterLink title="FAQ" />
              <FooterLink title="Panduan Pembelian" />
            </View>
          </View>

          <View style={styles.footerDivider} />

          <View style={styles.footerLegal}>
            <Text style={styles.footerCopyright}>
              © 2026 Tixora. All rights reserved.
            </Text>

            <View style={styles.footerLegalLinks}>
              <Text style={styles.footerLegalText}>Privacy Policy</Text>
              <Text style={styles.footerLegalText}>Terms of Service</Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

function Benefit({ icon, title, subtitle }) {
  return (
    <View style={styles.benefitItem}>
      <View style={styles.benefitIcon}>
        <Ionicons name={icon} size={22} color={COLORS.primary} />
      </View>

      <Text style={styles.benefitTitle}>{title}</Text>
      <Text style={styles.benefitSubtitle}>{subtitle}</Text>
    </View>
  );
}

function WhyCard({ icon, title, description }) {
  return (
    <View style={styles.whyCard}>
      <View style={styles.whyIcon}>
        <Ionicons name={icon} size={25} color={COLORS.primary} />
      </View>

      <Text style={styles.whyTitle}>{title}</Text>
      <Text style={styles.whyDescription}>{description}</Text>
    </View>
  );
}

function SocialButton({ icon }) {
  return (
    <TouchableOpacity style={styles.socialButton}>
      <Ionicons name={icon} size={19} color="#FFFFFF" />
    </TouchableOpacity>
  );
}

function FooterLink({ title }) {
  return (
    <TouchableOpacity style={styles.footerLink}>
      <Text style={styles.footerLinkText}>{title}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  scrollContent: {
    paddingBottom: 0,
  },

  header: {
    height: 72,
    paddingHorizontal: 20,
    backgroundColor: COLORS.white,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },

  brand: {
    flexDirection: "row",
    alignItems: "center",
  },

  logoBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },

  brandText: {
    marginLeft: 9,
    fontSize: 23,
    fontWeight: "900",
    color: COLORS.dark,
    letterSpacing: -0.8,
  },

  brandAccent: {
    color: COLORS.primary,
  },

  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
  },

  loginButton: {
    paddingHorizontal: 14,
    paddingVertical: 10,
  },

  loginText: {
    color: COLORS.primary,
    fontSize: 13,
    fontWeight: "700",
  },

  registerButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 17,
    paddingVertical: 11,
    borderRadius: 10,
  },

  registerText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: "700",
  },

  heroContainer: {
    marginTop: 16,
    marginHorizontal: 16,
  },

  hero: {
    height: 300,
    borderRadius: 20,
    overflow: "hidden",
    justifyContent: "center",
  },

  heroImage: {
    borderRadius: 20,
  },

  heroOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(25, 9, 43, 0.62)",
  },

  heroContent: {
    paddingHorizontal: 25,
    paddingRight: 45,
  },

  heroLabel: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.18)",
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 20,
    marginBottom: 15,
    gap: 6,
  },

  heroLabelText: {
    fontSize: 10,
    color: COLORS.white,
    fontWeight: "800",
    letterSpacing: 1,
  },

  heroTitle: {
    fontSize: 31,
    lineHeight: 38,
    fontWeight: "900",
    color: COLORS.white,
    marginBottom: 10,
  },

  heroSubtitle: {
    fontSize: 13,
    lineHeight: 21,
    color: "#F1E9FA",
    maxWidth: 290,
    marginBottom: 20,
  },

  heroButton: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    backgroundColor: COLORS.white,
    borderRadius: 11,
    paddingHorizontal: 16,
    paddingVertical: 13,
    gap: 9,
  },

  heroButtonText: {
    color: COLORS.primary,
    fontWeight: "800",
    fontSize: 13,
  },

  bannerArrow: {
    position: "absolute",
    top: "46%",
    width: 33,
    height: 33,
    borderRadius: 17,
    backgroundColor: "rgba(255,255,255,0.22)",
    alignItems: "center",
    justifyContent: "center",
  },

  bannerArrowLeft: {
    left: 8,
  },

  bannerArrowRight: {
    right: 8,
  },

  bannerDots: {
    position: "absolute",
    bottom: 15,
    alignSelf: "center",
    flexDirection: "row",
    gap: 7,
  },

  bannerDot: {
    width: 7,
    height: 7,
    borderRadius: 5,
    backgroundColor: "rgba(255,255,255,0.55)",
  },

  bannerDotActive: {
    width: 20,
    backgroundColor: COLORS.white,
  },

  benefits: {
    marginHorizontal: 16,
    marginTop: 20,
    paddingVertical: 18,
    backgroundColor: COLORS.white,
    borderRadius: 16,
    flexDirection: "row",
    justifyContent: "space-around",
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  benefitItem: {
    flex: 1,
    alignItems: "center",
    paddingHorizontal: 4,
  },

  benefitIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: COLORS.lightPurple,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 9,
  },

  benefitTitle: {
    fontSize: 11,
    fontWeight: "800",
    color: COLORS.text,
    textAlign: "center",
  },

  benefitSubtitle: {
    marginTop: 4,
    fontSize: 9,
    color: COLORS.muted,
    textAlign: "center",
  },

  promoBanner: {
    marginHorizontal: 16,
    marginTop: 25,
    borderRadius: 18,
    overflow: "hidden",
    backgroundColor: COLORS.primary,
    minHeight: 190,
    flexDirection: "row",
  },

  promoContent: {
    flex: 1,
    padding: 20,
    zIndex: 2,
  },

  promoLabel: {
    alignSelf: "flex-start",
    backgroundColor: "rgba(255,255,255,0.2)",
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 6,
    marginBottom: 11,
  },

  promoLabelText: {
    fontSize: 9,
    color: "#FFFFFF",
    fontWeight: "900",
    letterSpacing: 1,
  },

  promoTitle: {
    color: "#FFFFFF",
    fontSize: 22,
    lineHeight: 28,
    fontWeight: "900",
  },

  promoDescription: {
    color: "#E8D7FF",
    fontSize: 11,
    lineHeight: 17,
    marginTop: 8,
    maxWidth: 220,
  },

  promoButton: {
    marginTop: 15,
    backgroundColor: "#FFFFFF",
    borderRadius: 9,
    paddingVertical: 10,
    paddingHorizontal: 14,
    alignSelf: "flex-start",
  },

  promoButtonText: {
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: "800",
  },

  promoDecoration: {
    position: "absolute",
    right: -17,
    bottom: -10,
    transform: [{ rotate: "-20deg" }],
    opacity: 0.16,
  },

  searchSection: {
    marginTop: 30,
    paddingHorizontal: 20,
  },

  searchTitle: {
    fontSize: 21,
    fontWeight: "900",
    color: COLORS.dark,
  },

  searchSubtitle: {
    fontSize: 12,
    color: COLORS.muted,
    marginTop: 6,
  },

  searchBox: {
    height: 51,
    marginTop: 16,
    borderRadius: 12,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 15,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },

  searchInput: {
    flex: 1,
    color: COLORS.text,
    fontSize: 12,
    paddingVertical: 0,
  },

  categorySection: {
    marginTop: 32,
  },

  sectionHeader: {
    paddingHorizontal: 20,
    marginBottom: 17,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  sectionHeading: {
    flex: 1,
  },

  sectionTitle: {
    color: COLORS.dark,
    fontSize: 20,
    fontWeight: "900",
    letterSpacing: -0.4,
  },

  sectionSubtitle: {
    marginTop: 5,
    fontSize: 11,
    color: COLORS.muted,
    lineHeight: 17,
  },

  seeAll: {
    flexDirection: "row",
    alignItems: "center",
    marginLeft: 8,
  },

  seeAllText: {
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: "800",
  },

  categoryList: {
    paddingHorizontal: 20,
    gap: 19,
  },

  categoryItem: {
    width: 62,
    alignItems: "center",
  },

  categoryIcon: {
    width: 56,
    height: 56,
    borderRadius: 17,
    backgroundColor: COLORS.lightPurple,
    alignItems: "center",
    justifyContent: "center",
  },

  categoryIconActive: {
    backgroundColor: COLORS.primary,
  },

  categoryName: {
    marginTop: 9,
    fontSize: 11,
    color: COLORS.muted,
    fontWeight: "600",
  },

  categoryNameActive: {
    color: COLORS.primary,
    fontWeight: "900",
  },

  popularSection: {
    marginTop: 34,
  },

  concertList: {
    paddingHorizontal: 20,
    gap: 14,
    paddingBottom: 5,
  },

  concertCard: {
    width: width * 0.64,
    backgroundColor: COLORS.white,
    borderRadius: 16,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  concertImageContainer: {
    height: 155,
    position: "relative",
  },

  concertImage: {
    width: "100%",
    height: "100%",
  },

  badge: {
    position: "absolute",
    top: 11,
    left: 11,
    backgroundColor: COLORS.primary,
    borderRadius: 7,
    paddingHorizontal: 9,
    paddingVertical: 6,
  },

  badgeText: {
    fontSize: 9,
    color: COLORS.white,
    fontWeight: "800",
  },

  heartButton: {
    position: "absolute",
    right: 11,
    top: 11,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "rgba(35,20,50,0.45)",
    alignItems: "center",
    justifyContent: "center",
  },

  concertInfo: {
    padding: 13,
  },

  concertTitle: {
    color: COLORS.dark,
    fontSize: 14,
    fontWeight: "900",
    lineHeight: 19,
    minHeight: 38,
  },

  concertArtist: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 4,
  },

  concertMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 9,
  },

  concertMetaText: {
    flex: 1,
    color: COLORS.muted,
    fontSize: 10,
  },

  priceRow: {
    marginTop: 15,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  priceLabel: {
    color: COLORS.muted,
    fontSize: 9,
  },

  concertPrice: {
    marginTop: 4,
    fontSize: 14,
    color: COLORS.primary,
    fontWeight: "900",
  },

  arrowCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },

  emptySearch: {
    alignItems: "center",
    paddingVertical: 35,
  },

  emptySearchText: {
    color: COLORS.muted,
    marginTop: 10,
    fontSize: 12,
  },

  upcomingSection: {
    marginTop: 35,
    paddingHorizontal: 20,
  },

  upcomingSection: {
    marginTop: 35,
  },

  upcomingCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.white,
    borderRadius: 15,
    padding: 11,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  upcomingImage: {
    width: 100,
    height: 112,
    borderRadius: 11,
  },

  upcomingInfo: {
    flex: 1,
    paddingHorizontal: 12,
  },

  upcomingDate: {
    fontSize: 10,
    color: COLORS.primary,
    fontWeight: "800",
  },

  upcomingTitle: {
    marginTop: 6,
    color: COLORS.dark,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "900",
  },

  upcomingLocation: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 7,
    gap: 4,
  },

  upcomingLocationText: {
    color: COLORS.muted,
    fontSize: 10,
  },

  upcomingPrice: {
    marginTop: 9,
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: "900",
  },

  upcomingArrow: {
    paddingRight: 3,
  },

  secondaryPromo: {
    marginHorizontal: 20,
    marginTop: 28,
    minHeight: 205,
    backgroundColor: "#EDE1FF",
    borderRadius: 18,
    overflow: "hidden",
    flexDirection: "row",
  },

  secondaryPromoText: {
    flex: 1,
    padding: 19,
    zIndex: 2,
  },

  secondaryPromoEyebrow: {
    fontSize: 9,
    color: COLORS.primary,
    fontWeight: "900",
    letterSpacing: 1,
  },

  secondaryPromoTitle: {
    marginTop: 9,
    color: COLORS.dark,
    fontSize: 21,
    fontWeight: "900",
    lineHeight: 27,
  },

  secondaryPromoDesc: {
    marginTop: 8,
    fontSize: 10,
    color: "#6F617F",
    lineHeight: 16,
  },

  secondaryPromoButton: {
    marginTop: 13,
    alignSelf: "flex-start",
    backgroundColor: COLORS.primary,
    borderRadius: 9,
    paddingHorizontal: 13,
    paddingVertical: 10,
  },

  secondaryPromoButtonText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "800",
  },

  secondaryPromoImage: {
    position: "absolute",
    right: 0,
    top: 0,
    bottom: 0,
    width: "43%",
    opacity: 0.75,
  },

  artistSection: {
    marginTop: 35,
  },

  artistList: {
    paddingHorizontal: 20,
    gap: 15,
  },

  artistItem: {
    width: 115,
    alignItems: "center",
  },

  artistImage: {
    width: 105,
    height: 105,
    borderRadius: 53,
    borderWidth: 3,
    borderColor: "#E8D6FF",
  },

  artistName: {
    marginTop: 10,
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.text,
    textAlign: "center",
  },

  whySection: {
    marginTop: 38,
    paddingHorizontal: 20,
  },

  centerSectionHeading: {
    alignItems: "center",
    marginBottom: 20,
  },

  whyGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: 12,
  },

  whyCard: {
    width: "48%",
    backgroundColor: COLORS.white,
    borderRadius: 15,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  whyIcon: {
    width: 43,
    height: 43,
    borderRadius: 13,
    backgroundColor: COLORS.lightPurple,
    alignItems: "center",
    justifyContent: "center",
  },

  whyTitle: {
    marginTop: 13,
    color: COLORS.dark,
    fontSize: 13,
    fontWeight: "900",
  },

  whyDescription: {
    marginTop: 7,
    color: COLORS.muted,
    fontSize: 10,
    lineHeight: 16,
  },

  registerCTA: {
    marginHorizontal: 20,
    marginTop: 35,
    marginBottom: 35,
    paddingHorizontal: 22,
    paddingVertical: 28,
    alignItems: "center",
    borderRadius: 20,
    backgroundColor: COLORS.primary,
  },

  ctaIcon: {
    width: 55,
    height: 55,
    borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.18)",
    alignItems: "center",
    justifyContent: "center",
  },

  ctaTitle: {
    marginTop: 16,
    color: "#FFFFFF",
    fontSize: 20,
    fontWeight: "900",
    textAlign: "center",
  },

  ctaDescription: {
    marginTop: 9,
    color: "#E9D9FF",
    fontSize: 11,
    lineHeight: 18,
    textAlign: "center",
  },

  ctaButton: {
    marginTop: 19,
    backgroundColor: "#FFFFFF",
    paddingVertical: 13,
    paddingHorizontal: 18,
    borderRadius: 11,
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
  },

  ctaButtonText: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: "900",
  },

  /* FOOTER */
  footer: {
    backgroundColor: "#6410C8",
    paddingHorizontal: 23,
    paddingTop: 30,
    paddingBottom: 25,
  },

  footerMain: {
    marginBottom: 25,
  },

  footerBrand: {
    flexDirection: "row",
    alignItems: "center",
  },

  footerLogo: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },

  footerBrandText: {
    marginLeft: 9,
    color: "#FFFFFF",
    fontSize: 23,
    fontWeight: "900",
    letterSpacing: -0.8,
  },

  footerBrandAccent: {
    color: "#E2C6FF",
  },

  footerDescription: {
    marginTop: 15,
    color: "#E8D7FF",
    fontSize: 12,
    lineHeight: 20,
    maxWidth: 300,
  },

  footerSocials: {
    marginTop: 18,
    flexDirection: "row",
    gap: 10,
  },

  socialButton: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: "rgba(255,255,255,0.15)",
    alignItems: "center",
    justifyContent: "center",
  },

  footerLinksRow: {
    flexDirection: "row",
    gap: 50,
    marginBottom: 22,
  },

  footerColumn: {
    flex: 1,
  },

  footerHeading: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "900",
    marginBottom: 12,
  },

  footerLink: {
    marginBottom: 11,
  },

  footerLinkText: {
    color: "#E8D7FF",
    fontSize: 11,
  },

  footerDivider: {
    height: 1,
    backgroundColor: "rgba(255,255,255,0.22)",
    marginBottom: 18,
  },

  footerLegal: {
    gap: 12,
  },

  footerCopyright: {
    color: "#DCC5F8",
    fontSize: 10,
    lineHeight: 16,
  },

  footerLegalLinks: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 18,
  },

  footerLegalText: {
    color: "#FFFFFF",
    fontSize: 10,
  },
});
