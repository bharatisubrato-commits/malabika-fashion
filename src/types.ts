export interface Category {
  id: number;
  name: string;
  slug: string;
  parent_id: number | null;
  description: string;
  display_order: number;
  product_count?: number;
}

export interface ProductImage {
  id: number;
  url: string;
  alt_text: string;
  variant_label: string;
  sort_order: number;
}

export interface ProductVariant {
  id: number;
  size: string;
  color: string;
  model: string;
  sku_suffix: string;
  price_delta: number;
  stock: number;
}

export interface Product {
  id: number;
  sku: string;
  name: string;
  slug: string;
  category_id: number;
  category_name?: string;
  category_slug?: string;
  subcategory: string;
  description: string;
  mrp: number;
  sale_price: number;
  stock: number;
  rating: number;
  review_count: number;
  is_featured: boolean;
  status: 'active' | 'draft' | 'archived';
  specifications: Record<string, string>;
  seo_title: string;
  seo_description: string;
  images: ProductImage[];
  variants: ProductVariant[];
  created_at: string;
}

export interface Review {
  id: number;
  product_id: number;
  product_name?: string;
  product_slug?: string;
  sku?: string;
  author_name: string;
  rating: number;
  title: string;
  comment: string;
  image_url?: string;
  status: 'pending' | 'approved' | 'rejected';
  verified_purchase: number;
  created_at: string;
}

export interface CartItem {
  productId: number;
  sku: string;
  name: string;
  slug: string;
  imageUrl: string;
  variantId: number | null;
  variantLabel: string;
  unitPrice: number;
  mrp: number;
  quantity: number;
}

export interface User {
  id: number;
  name: string;
  email: string;
  phone?: string;
  role: 'customer' | 'admin' | 'manager';
  status?: string;
  created_at?: string;
}

export interface Address {
  id: number;
  label: string;
  full_name: string;
  phone: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  postal_code: string;
  country: string;
  is_default: number;
}

export interface OrderItem {
  id: number;
  product_id: number;
  product_name: string;
  sku: string;
  variant_label: string;
  unit_price: number;
  quantity: number;
  line_total: number;
}

export interface Order {
  id: number;
  order_number: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  shipping_address_json: string;
  subtotal: number;
  discount_amount: number;
  shipping_fee: number;
  tax_amount: number;
  total_amount: number;
  coupon_code: string;
  payment_method: 'UPI' | 'Razorpay' | 'COD';
  payment_status: 'pending' | 'paid' | 'refunded' | 'failed';
  payment_reference: string;
  order_status: 'Confirmed' | 'Processing' | 'Shipped' | 'Out for Delivery' | 'Delivered' | 'Cancelled' | 'Refunded';
  tracking_note: string;
  created_at: string;
  updated_at: string;
  items: OrderItem[];
}

export interface Banner {
  id: number;
  title: string;
  subtitle: string;
  cta_label: string;
  cta_link: string;
  placement: string;
  active: number;
}

export interface Coupon {
  id: number;
  code: string;
  description: string;
  discount_type: 'percent' | 'flat';
  discount_value: number;
  min_order_amount: number;
  max_discount: number;
  active: number;
  usage_count: number;
}

export interface BlogPost {
  id: number;
  title: string;
  slug: string;
  category: string;
  excerpt: string;
  content: string;
  author: string;
  read_time: string;
  published_at: string;
}
