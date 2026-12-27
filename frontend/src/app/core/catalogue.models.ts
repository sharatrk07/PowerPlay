export interface Product {
  id: string;
  name: string;
  category_code: string;
  team_code: string | null;
  team_name: string | null;
  price_paise: number;
  image_url: string;
}
export interface ProductPage {
  items: Product[];
  total: number;
}
export interface ProductDetail extends Product {
  description: string;
  variants: { id: string; size: string; colour: string; stock: number }[];
  images: { url: string }[];
}
export interface Option {
  code: string;
  name: string;
}

export const CATEGORY_LIST = [
  { code: 'jersey', name: 'Jerseys', art: '/gear/blaze-fanjersey.svg' },
  { code: 'tee', name: 'Tees', art: '/gear/tide-logotee.svg' },
  { code: 'hoodie', name: 'Hoodies and Jackets', art: '/gear/cobras-hoodie.svg' },
  { code: 'shorts', name: 'Shorts', art: '/gear/embers-matchshorts.svg' },
  { code: 'bat', name: 'Bats', art: '/gear/volt-probat.svg' },
  { code: 'accessory', name: 'Accessories', art: '/gear/thunder-cap.svg' },
];
