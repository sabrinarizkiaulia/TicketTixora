// types/event.ts
export interface TicketCategory {
  id: number;
  concert_id: number;
  name: string;
  price: number;
  description?: string;
  benefits?: string;
  quota: number;
  sold_tickets?: number;
  pending_tickets?: number;
  available_quota?: number;
}

export interface Concert {
  id: number;
  eo_id: number;
  title: string;
  artist: string;
  genre?: string;
  location: string;
  venue: string;
  description?: string;
  image_url?: string;
  venue_image?: string;
  latitude?: number;
  longitude?: number;
  event_date: string;
  event_time: string;
  price: number;
  available_tickets: number;
  status: 'DRAFT' | 'PENDING_REVIEW' | 'PUBLISHED' | 'CANCELLED' | 'COMPLETED';
  ticket_url?: string;
  source_url?: string;
  created_at?: string;
  categories?: TicketCategory[];
}