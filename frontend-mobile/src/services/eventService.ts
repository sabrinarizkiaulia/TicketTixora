
import api from './api';

export interface Concert {
  id: number;
  eo_id?: number;
  title: string;
  artist?: string | null;
  genre?: string | null;
  location?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  venue?: string | null;
  description?: string | null;
  image_url?: string | null;
  venue_image?: string | null;
  event_date?: string | null;
  event_time?: string | null;
  price?: number | string | null;
  available_tickets?: number | null;
  status?: string;
  ticket_url?: string | null;
  source_url?: string | null;
}

interface ConcertListResponse {
  success: boolean;
  message: string;
  total?: number;
  data: Concert[];
}

interface ConcertDetailResponse {
  success: boolean;
  message: string;
  data: Concert;
}

const eventService = {
  getAll: async (): Promise<Concert[]> => {
    const response = await api.get<ConcertListResponse>(
      '/concerts'
    );

    return response.data.data ?? [];
  },

  getById: async (id: number | string): Promise<Concert | null> => {
    const response = await api.get<ConcertDetailResponse>(
      `/concerts/${id}`
    );

    return response.data.data ?? null;
  },
};

export default eventService;
