// src/app/page.js
import { query } from "@/lib/db";
import LandingClient from "./LandingClient";

export const revalidate = 60;

export default async function LandingPage() {
  let concerts = [];
  let genreRows = [];
  let categories = [];

  try {
    concerts = await query(
      `SELECT id, title, artist, genre, location, venue, image_url, event_date, price, available_tickets 
       FROM concerts 
       WHERE status = 'PUBLISHED' AND event_date >= CURDATE() 
       ORDER BY event_date ASC LIMIT 6`
    );

    genreRows = await query(
      `SELECT DISTINCT genre FROM concerts 
       WHERE status = 'PUBLISHED' AND genre IS NOT NULL AND genre <> '' 
       ORDER BY genre ASC`
    );

    const concertIds = concerts.map((c) => c.id);
    if (concertIds.length > 0) {
      categories = await query(
        `SELECT id, concert_id, name, price, quota FROM ticket_categories 
         WHERE concert_id IN (${concertIds.map(() => "?").join(",")}) 
         ORDER BY price ASC`,
        concertIds
      );
    }
  } catch (error) {
    console.error("Gagal mengambil data dari database:", error);
  }

  const events = (concerts || []).map((c) => {
    const cats = (categories || []).filter((cat) => cat.concert_id === c.id);
    const minPrice = cats.length > 0 
      ? Math.min(...cats.map((cat) => Number(cat.price))) 
      : Number(c.price);

    return {
      id: c.id,
      title: c.title,
      artist: c.artist,
      genre: c.genre || "Lainnya",
      location: c.location,
      venue: c.venue || "",
      date: c.event_date,
      image: c.image_url || "https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?q=80&w=800&auto=format&fit=crop",
      minPrice,
      categories: cats.map((cat) => ({
        id: cat.id,
        name: cat.name,
        price: Number(cat.price),
        quota: cat.quota,
      })),
    };
  });

  const genres = (genreRows || []).map((g) => g.genre);

  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* Navbar sudah dipindah ke dalam LandingClient */}
      <main className="flex-1">
        <LandingClient events={events} genres={genres} />
      </main>
    </div>
  );
}