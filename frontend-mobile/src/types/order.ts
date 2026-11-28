// types/order.ts
export interface OrderItem {
  id: number;
  order_id?: number;
  ticket_category_id: number;
  category_name: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
}

export interface ETicket {
  id: number;
  order_id: number;
  order_item_id: number;
  ticket_code: string;
  qr_token: string;
  status: 'VALID' | 'CHECKED_IN' | 'CANCELLED';
  checked_in_at?: string;
  created_at: string;
  category_name?: string;
  concert_title?: string;
  artist?: string;
  venue?: string;
  location?: string;
  event_date?: string;
  event_time?: string;
}

export interface Order {
  id: number;
  booking_code: string;
  user_id?: number;
  concert_id: number;
  total_amount: number;
  status: 'PENDING' | 'PAID' | 'EXPIRED' | 'CANCELLED';
  expires_at?: string;
  paid_at?: string;
  created_at: string;
  concert_title?: string;
  artist?: string;
  venue?: string;
  location?: string;
  event_date?: string;
  event_time?: string;
  items?: OrderItem[];
  payment?: any;
  tickets?: ETicket[];
}