// ── Shared API types that mirror backend models ──────────────────────────────

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface User {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  role: 'shopper' | 'seller' | 'admin';
  avatar_url?: string;
  email_verified?: boolean;
  email_verified_at?: string | null;
  is_active?: boolean;
  seller_requested_at?: string | null;
  created_at: string;
}

export interface AuthTokens {
  accessToken: string;
  user: User;
  must_change_password?: boolean;
}

export interface AdminPaymentListItem {
  payment_id?: string | null;
  razorpay_order_id?: string | null;
  source: 'order' | 'subscription';
  ref_id: string;
  amount: number;
  status: 'paid' | 'failed' | 'refunded' | 'pending';
  raw_status?: string;
  customer_name?: string | null;
  customer_email?: string | null;
  shop_name?: string | null;
  created_at: string;
}

export interface AdminPaymentsSummary {
  total: number;
  paid_count: number;
  failed_count: number;
  refunded_count: number;
  collected: number;
}

export interface AdminRazorpayPaymentDetail {
  id: string;
  status: string;
  method: string;
  amount: number;
  fee: number;
  tax: number;
  currency: string;
  captured: boolean;
  refundStatus: string | null;
  amountRefunded: number;
  createdAt: string | null;
  email: string | null;
  contact: string | null;
  orderId: string | null;
  instrumentLabel: string | null;
  errorCode: string | null;
  errorDescription: string | null;
}

export interface AdminPaymentRefund {
  id: string;
  amount: number;
  status: string;
  createdAt: string | null;
  reason: string | null;
}

export interface AdminPaymentDetailResponse {
  local: AdminPaymentListItem | null;
  razorpay: AdminRazorpayPaymentDetail | null;
  refunds: AdminPaymentRefund[];
  razorpayError: string | null;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  icon_name: string;
  description?: string;
  parent_id?: string | null;
  owner_id?: string | null;
  created_by?: 'admin' | 'seller';
  level?: 'platform' | 'seller';
  parent_name?: string | null;
  owner_name?: string | null;
  owner_shop_name?: string | null;
  is_active?: boolean;
  sort_order?: number;
  product_count?: number;
  sub_count?: number;
  created_at?: string;
}
export interface SellerCategoryOptions {
  platform: Category[];
  subcategories: Category[];
}
export interface AdminPayout {
  id: string;
  shop_id: string;
  shop_name?: string;
  shop_city?: string;
  amount: number;
  commission: number;
  net: number;
  status: string;
  processed_at?: string | null;
  created_at: string;
}

export interface CouponOffer {
  code: string;
  title: string;
  discount_type: 'percent' | 'flat';
  discount_value: number;
  min_order: number;
  max_discount?: number | null;
}

export interface ShopVerificationDocument {
  id?: string;
  doc_type: 'shop_front' | 'pan_card' | 'aadhaar_card' | 'bank_proof' | string;
  file_url: string | null;
  status: string;
  created_at?: string;
  preview_unavailable?: boolean;
}

export interface Shop {
  id: string;
  owner_id?: string;
  name: string;
  category_id?: string;
  category_name?: string;
  category_slug?: string;
  phone?: string;
  address?: string;
  city?: string;
  pincode?: string;
  lat?: number;
  lng?: number;
  photo_url?: string;
  rating?: number;
  reviews_count?: number;
  distance_label?: string;
  distance_km?: number | null;
  state?: string;
  description?: string;
  status: 'pending' | 'approved' | 'rejected' | 'suspended';
  has_delivery: boolean;
  has_pickup: boolean;
  open_time?: string;
  close_time?: string;
  commission_rate?: number;
  owner_name?: string;
  owner_email?: string;
  owner_phone?: string;
  owner_avatar?: string;
  owner_is_active?: boolean;
  owner_created_at?: string;
  products_count?: number;
  total_products_count?: number;
  orders_count?: number;
  total_revenue?: number;
  docs_count?: number;
  verified_docs_count?: number;
  offers?: CouponOffer[];
  gstin?: string;
  pan_number?: string;
  aadhaar_number?: string;
  bank_account?: string;
  bank_name?: string;
  ifsc_code?: string;
  verification_documents?: ShopVerificationDocument[];
  created_at: string;
}

export interface AdminShopDetail {
  shop: Shop;
  verification_documents: ShopVerificationDocument[];
  stats: {
    total_products: number;
    active_products: number;
    flagged_products: number;
    total_orders: number;
    delivered_orders: number;
    cancelled_orders: number;
    gross_revenue: number;
    total_commission: number;
    net_earnings: number;
    pending_payout: number;
    settled_payout: number;
    reviews_count: number;
    avg_rating: number;
    docs_count: number;
    verified_docs_count: number;
  };
  products: {
    id: string;
    name: string;
    price: number;
    original_price?: number | null;
    stock_count: number;
    in_stock: boolean;
    status?: string;
    is_active: boolean;
    is_flagged?: boolean;
    images: string[];
    sku?: string;
    rating?: number;
    reviews_count?: number;
    category_name?: string;
    created_at: string;
  }[];
  recent_orders: {
    id: string;
    status: string;
    payment_status: string;
    payment_method: string;
    created_at: string;
    shopper_name?: string;
    shopper_phone?: string;
    shopper_email?: string;
    shop_subtotal: number;
    item_count: number;
    items: {
      id: string;
      name: string;
      price: number;
      quantity: number;
      image_url?: string;
    }[];
  }[];
  payouts: {
    id: string;
    amount: number;
    commission: number;
    net: number;
    status: string;
    processed_at?: string | null;
    created_at: string;
  }[];
  reviews: {
    id: string;
    rating: number;
    comment?: string;
    created_at: string;
    user_name?: string;
    user_avatar?: string;
    product_name?: string;
  }[];
}

export interface ProductVariant {
  id: string;
  name: string;
  dotColor?: string;
}

export interface ProductReview {
  id: string;
  user_id: string;
  user_name?: string;
  avatar_url?: string;
  rating: number;
  title?: string;
  comment: string;
  is_verified_purchase?: boolean;
  created_at: string;
}

export interface Product {
  id: string;
  shop_id: string;
  shop_name?: string;
  shop_city?: string;
  shop_address?: string;
  shop_phone?: string;
  shop_rating?: number;
  shop_reviews_count?: number;
  shop_open_time?: string;
  shop_close_time?: string;
  shop_photo?: string;
  store_distance?: string;
  distance_km?: number | null;
  shop_state?: string;
  has_delivery?: boolean;
  has_pickup?: boolean;
  name: string;
  description?: string;
  price: number;
  original_price?: number | null;
  category_id?: string;
  category_name?: string;
  category_slug?: string;
  rating: number;
  reviews_count: number;
  in_stock: boolean;
  stock_count: number;
  images: string[];
  features?: string[];
  tag?: string | null;
  sku?: string;
  brand?: string;
  status?: 'active' | 'draft' | 'low_stock' | 'out_of_stock' | 'under_review';
  variants?: ProductVariant[];
  specs?: Record<string, string>;
  fulfillment?: {
    homeDelivery?: boolean;
    storePickup?: boolean;
    cod?: boolean;
    returns?: boolean;
  };
  is_featured?: boolean;
  is_flagged?: boolean;
  delivery_eta?: string;
  expires_in_minutes?: number;
  discount_percentage?: number;
  is_active: boolean;
  reviews?: ProductReview[];
  more_from_seller?: Product[];
  created_at: string;
}

export interface CartItem {
  id: string;
  product_id: string;
  quantity: number;
  name: string;
  price: number;
  original_price?: number;
  image?: string;
  shop_name?: string;
  shop_id?: string;
  store_distance?: string;
  distance_km?: number | null;
  shop_state?: string;
  delivery_eta?: string;
  in_stock?: boolean;
  stock_count?: number;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id?: string;
  shop_id: string;
  shop_name?: string;
  shop_photo_url?: string;
  shop_phone?: string;
  shop_address?: string;
  shop_city?: string;
  shop_pincode?: string;
  shop_gstin?: string;
  name: string;
  price: number;
  quantity: number;
  image_url?: string;
}

export interface Order {
  id: string;
  status: 'placed' | 'confirmed' | 'packed' | 'shipped' | 'out_for_delivery' | 'delivered' | 'cancelled';
  subtotal: number;
  discount: number;
  delivery_charge: number;
  total: number;
  payment_method: string;
  payment_status: 'pending' | 'paid' | 'failed' | 'refunded';
  coupon_code?: string;
  address_snapshot?: Record<string, unknown>;
  items?: OrderItem[];
  item_count?: number;
  shopper_name?: string;
  shopper_phone?: string;
  shopper_email?: string;
  created_at: string;
}

export interface OrderTracking {
  order: Order;
  timeline: {
    status: string;
    label: string;
    completed: boolean;
    current: boolean;
  }[];
}

export interface Message {
  id: string;
  sender_id: string;
  receiver_id: string;
  shop_id: string;
  content: string;
  is_read: boolean;
  sender_name?: string;
  sender_avatar?: string;
  created_at: string;
}

export interface Conversation {
  shop_id: string;
  shop_name: string;
  shop_photo?: string;
  shop_owner_id?: string;
  other_user_id?: string;
  other_name?: string;
  other_avatar?: string;
  last_message: string;
  unread_count: number;
  created_at: string;
}

export interface SearchResult {
  results: Product[];
  meta: PaginationMeta;
}

export interface SellerDashboard {
  shop?: {
    id: string;
    name: string;
    status: string;
    commission_rate: number;
  };
  total_orders: number;
  total_revenue: number;
  pending_orders: number;
  total_products?: number;
  active_products?: number;
  low_stock_count?: number;
  status_counts?: {
    pending: number;
    in_progress: number;
    delivered: number;
    cancelled: number;
  };
  low_stock_products?: {
    id: string;
    name: string;
    stock_count: number;
    image?: string | null;
  }[];
}

export interface SellerProductsResponse {
  products: Product[];
  counts: {
    all: number;
    active: number;
    draft: number;
    out_of_stock: number;
    low_stock: number;
    under_review: number;
  };
  meta: PaginationMeta;
}

export interface SellerEarningsResponse {
  commission_rate: number;
  summary: {
    gross_revenue: number;
    total_commission: number;
    net_earnings: number;
    settled_earnings: number;
  };
  monthly: {
    month: string;
    revenue: number;
    commission: number;
    net_payout: number;
  }[];
  payouts: {
    id: string;
    amount: number;
    commission: number;
    net: number;
    status: string;
    processed_at?: string;
    created_at: string;
  }[];
}

export interface AdminDashboard {
  total_gmv: number;
  total_commission: number;
  active_shops: number;
  pending_shops: number;
  total_shoppers: number;
  total_orders: number;
  flagged_products: number;
  pending_payouts: number;
  pending_payouts_amount: number;
  monthly_chart: { month: string; gmv: number; orders: number }[];
  category_distribution: { name: string; value: number }[];
  top_shops: {
    id: string;
    name: string;
    city?: string;
    rating: number;
    commission_rate: number;
    category_name?: string;
    revenue: number;
    orders_count: number;
  }[];
}

export interface RazorpayOrder {
  razorpay_order_id: string;
  amount: number;
  currency: string;
  key: string;
}

export interface Address {
  id: string;
  user_id: string;
  label: string;
  address_line: string;
  city: string;
  pincode: string;
  lat?: number;
  lng?: number;
  is_default: boolean;
}

export interface RentalItem {
  id: string;
  shop_id: string;
  shop_name?: string;
  shop_city?: string;
  shop_address?: string;
  shop_phone?: string;
  store_distance?: string;
  distance_km?: number | null;
  shop_state?: string;
  name: string;
  description?: string;
  price_per_day: number;
  deposit: number;
  images: string[];
  available_from?: string;
  available_to?: string;
  is_active: boolean;
  created_at: string;
}

export interface RentalCartItem {
  id: string;
  rental_item_id: string;
  name: string;
  price_per_day: number;
  deposit: number;
  days: number;
  quantity: number;
  images: string[];
  shop_name?: string;
}

export interface RentalOrder {
  id: string;
  rental_item_id: string;
  name?: string;
  images?: string[];
  shop_name?: string;
  days: number;
  total: number;
  deposit: number;
  status: string;
  created_at: string;
}
export interface Notification {
  id: string;
  type: string;
  payload: Record<string, unknown>;
  is_read: boolean;
  created_at: string;
}

export interface SubscriptionPlan {
  id: string;
  name: string;
  price: number;
  billing_cycle: string;
  is_active: boolean;
  description?: string;
  created_at: string;
}

export interface SellerSubscription {
  id: string;
  seller_id: string;
  shop_id?: string;
  plan_id: string;
  payu_txn_id?: string;
  amount: number;
  status: 'pending' | 'paid' | 'failed' | 'refunded';
  created_at: string;
}

export interface SubscriptionStatus {
  is_active: boolean;
  plan?: { name: string; price: number; billing_cycle: string };
  subscription?: { id: string; txnid: string; amount: number; created_at: string };
}

export interface RazorpaySubscriptionOrder {
  razorpay_order_id: string;
  amount: number;
  currency: string;
  key: string;
  plan_name: string;
  subscription_id: string;
}
