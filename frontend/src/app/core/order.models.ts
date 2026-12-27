export interface Order {
  id: number;
  status: string;
  total_paise: number;
  created_at: string;
  expires_at: string | null;
  items: {
    id: string;
    name: string;
    size: string;
    custom_name: string | null;
    custom_number: string | null;
    quantity: number;
    unit_price_paise: number;
  }[];
}
