USE tixtix;

-- Data referensi acara mendatang.
-- Harga dan kuota 0: belum tersedia untuk transaksi TicketTixora.
-- Tidak membuat kategori tiket palsu.

INSERT INTO concerts
(
  eo_id, title, artist, genre, location, venue,
  description, image_url, event_date, event_time,
  price, available_tickets, status, source_url, ticket_url
)
SELECT
  NULL,
  '5 Seconds of Summer - Everyone''s a Star World Tour',
  '5 Seconds of Summer',
  'Pop',
  'Jakarta',
  'Indonesia Arena',
  'Referensi acara 5 Seconds of Summer di Jakarta pada 14 November 2026. Informasi tiket TicketTixora belum tersedia.',
  NULL,
  '2026-11-14',
  NULL,
  0,
  0,
  'PUBLISHED',
  'https://enjoy.jakarta.go.id/events',
  NULL
WHERE NOT EXISTS (
  SELECT 1 FROM concerts
  WHERE title = '5 Seconds of Summer - Everyone''s a Star World Tour'
    AND event_date = '2026-11-14'
);

INSERT INTO concerts
(
  eo_id, title, artist, genre, location, venue,
  description, image_url, event_date, event_time,
  price, available_tickets, status, source_url, ticket_url
)
SELECT
  NULL,
  'D.O. Concert Tour - Day Off in Jakarta',
  'D.O. (Doh Kyung Soo)',
  'K-Pop',
  'Jakarta',
  'Istora Senayan',
  'Referensi acara D.O. Concert Tour di Jakarta pada 21 November 2026. Informasi tiket TicketTixora belum tersedia.',
  NULL,
  '2026-11-21',
  NULL,
  0,
  0,
  'PUBLISHED',
  'https://enjoy.jakarta.go.id/events',
  NULL
WHERE NOT EXISTS (
  SELECT 1 FROM concerts
  WHERE title = 'D.O. Concert Tour - Day Off in Jakarta'
    AND event_date = '2026-11-21'
);

INSERT INTO concerts
(
  eo_id, title, artist, genre, location, venue,
  description, image_url, event_date, event_time,
  price, available_tickets, status, source_url, ticket_url
)
SELECT
  NULL,
  'Guns N'' Roses Live in Jakarta',
  'Guns N'' Roses',
  'Rock',
  'Jakarta',
  'Indonesia Arena',
  'Referensi acara Guns N'' Roses di Jakarta pada 21 November 2026. Informasi tiket TicketTixora belum tersedia.',
  NULL,
  '2026-11-21',
  NULL,
  0,
  0,
  'PUBLISHED',
  'https://enjoy.jakarta.go.id/events/guns-n-roses-live-in-jakarta',
  'https://gnrjakarta.com/'
WHERE NOT EXISTS (
  SELECT 1 FROM concerts
  WHERE title = 'Guns N'' Roses Live in Jakarta'
    AND event_date = '2026-11-21'
);

INSERT INTO concerts
(
  eo_id, title, artist, genre, location, venue,
  description, image_url, event_date, event_time,
  price, available_tickets, status, source_url, ticket_url
)
SELECT
  NULL,
  'My Chemical Romance Live in Jakarta',
  'My Chemical Romance',
  'Rock',
  'Jakarta',
  'Jakarta International Stadium',
  'Referensi acara My Chemical Romance di Jakarta pada 22 November 2026. Informasi tiket TicketTixora belum tersedia.',
  NULL,
  '2026-11-22',
  NULL,
  0,
  0,
  'PUBLISHED',
  'https://enjoy.jakarta.go.id/events/my-chemical-romance-live-in-jakarta',
  'https://mcrjakarta.com/'
WHERE NOT EXISTS (
  SELECT 1 FROM concerts
  WHERE title = 'My Chemical Romance Live in Jakarta'
    AND event_date = '2026-11-22'
);

INSERT INTO concerts
(
  eo_id, title, artist, genre, location, venue,
  description, image_url, event_date, event_time,
  price, available_tickets, status, source_url, ticket_url
)
SELECT
  NULL,
  'Simple Plan - The Bigger Than You Think Tour',
  'Simple Plan',
  'Rock',
  'Jakarta',
  'Tennis Indoor Senayan',
  'Referensi acara Simple Plan di Jakarta pada 27 November 2026. Informasi tiket TicketTixora belum tersedia.',
  NULL,
  '2026-11-27',
  NULL,
  0,
  0,
  'PUBLISHED',
  'https://enjoy.jakarta.go.id/events/simple-plan-in-jakarta',
  'https://simpleplanindonesia.com/'
WHERE NOT EXISTS (
  SELECT 1 FROM concerts
  WHERE title = 'Simple Plan - The Bigger Than You Think Tour'
    AND event_date = '2026-11-27'
);

INSERT INTO concerts
(
  eo_id, title, artist, genre, location, venue,
  description, image_url, event_date, event_time,
  price, available_tickets, status, source_url, ticket_url
)
SELECT
  NULL,
  'Djakarta Warehouse Project 2026',
  'DWP',
  'EDM',
  'Jakarta',
  'Jakarta International Expo',
  'Referensi festival Djakarta Warehouse Project pada 11 sampai 13 Desember 2026. Informasi tiket TicketTixora belum tersedia.',
  NULL,
  '2026-12-11',
  NULL,
  0,
  0,
  'PUBLISHED',
  'https://dwpfest.com/',
  'https://dwpfest.com/'
WHERE NOT EXISTS (
  SELECT 1 FROM concerts
  WHERE title = 'Djakarta Warehouse Project 2026'
    AND event_date = '2026-12-11'
);

-- Periksa hasil data konser.
SELECT id, title, artist, genre, event_date, venue, status, price, available_tickets
FROM concerts
WHERE status = 'PUBLISHED'
  AND event_date >= CURDATE()
ORDER BY event_date ASC;
