import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import { Pool } from 'pg';
import { buildPoolConfig } from '../src/config/db';

dotenv.config();

const db = new Pool(buildPoolConfig(process.env.DATABASE_URL ?? ''));

async function upsertUser(params: {
  name: string;
  email: string;
  phone: string;
  passwordPlain: string;
  role: 'shopper' | 'seller' | 'admin';
}): Promise<string> {
  const existing = await db.query('SELECT id FROM users WHERE email = $1', [params.email]);
  const hash = await bcrypt.hash(params.passwordPlain, 10);
  if (existing.rowCount && existing.rowCount > 0) {
    await db.query('UPDATE users SET password_hash = $1, name = $2 WHERE id = $3', [
      hash,
      params.name,
      existing.rows[0].id,
    ]);
    return existing.rows[0].id as string;
  }

  const inserted = await db.query(
    `INSERT INTO users (name, email, phone, password_hash, role)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id`,
    [params.name, params.email, params.phone, hash, params.role]
  );
  return inserted.rows[0].id as string;
}

async function seed(): Promise<void> {
  console.log('🌱 Seeding Bazaario database...');

  // 1. Categories
  const categoryDefs = [
    { name: 'Grocery', slug: 'grocery', icon_name: 'ShoppingBasket', description: 'Fresh groceries & daily essentials' },
    { name: 'Electronics', slug: 'electronics', icon_name: 'Cpu', description: 'Mobiles, audio, smartwatches & accessories' },
    { name: 'Fashion', slug: 'fashion', icon_name: 'Shirt', description: 'Clothing, kurtas, bags & footwear' },
    { name: 'Home', slug: 'home', icon_name: 'Sofa', description: 'Home decor, kitchenware & lighting' },
    { name: 'Health', slug: 'health', icon_name: 'HeartPulse', description: 'Skincare, pharmacy & wellness' },
    { name: 'Food', slug: 'food', icon_name: 'UtensilsCrossed', description: 'Bakery, spices & gourmet local food' },
    { name: 'Sports', slug: 'sports', icon_name: 'Dumbbell', description: 'Running shoes, fitness & outdoor gear' },
    { name: 'Books', slug: 'books', icon_name: 'BookOpen', description: 'Books, stationery & office supplies' },
  ];

  const catMap = new Map<string, string>();
  for (const cat of categoryDefs) {
    const res = await db.query(
      `INSERT INTO categories (name, slug, icon_name, description)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name, icon_name = EXCLUDED.icon_name
       RETURNING id`,
      [cat.name, cat.slug, cat.icon_name, cat.description]
    );
    catMap.set(cat.slug, res.rows[0].id as string);
  }

  // 2. Users
  const adminId = await upsertUser({
    name: 'Bazaario Admin',
    email: 'admin@bazaario.com',
    phone: '9999999999',
    passwordPlain: 'Admin@1234',
    role: 'admin',
  });
  const shopperId = await upsertUser({
    name: 'Rahul Sharma',
    email: 'rahul@example.com',
    phone: '9820144518',
    passwordPlain: 'Test@1234',
    role: 'shopper',
  });
  const sellerSharmaId = await upsertUser({
    name: 'Rajesh Sharma',
    email: 'rajesh@sharmaelectronics.in',
    phone: '9833021045',
    passwordPlain: 'Test@1234',
    role: 'seller',
  });
  const sellerLibasId = await upsertUser({
    name: 'Farah Khan',
    email: 'farah@libasboutique.in',
    phone: '9821034512',
    passwordPlain: 'Test@1234',
    role: 'seller',
  });
  const sellerKiranaId = await upsertUser({
    name: 'Amit Gupta',
    email: 'amit@guptakirana.in',
    phone: '9819054321',
    passwordPlain: 'Test@1234',
    role: 'seller',
  });
  const sellerStepUpId = await upsertUser({
    name: 'Vikram Nair',
    email: 'vikram@stepupfootwear.in',
    phone: '9820411223',
    passwordPlain: 'Test@1234',
    role: 'seller',
  });
  const sellerCasaId = await upsertUser({
    name: 'Neha Mehta',
    email: 'neha@casadecor.in',
    phone: '9820987654',
    passwordPlain: 'Test@1234',
    role: 'seller',
  });
  const sellerPendingId = await upsertUser({
    name: 'Karan Joshi',
    email: 'karan@artisancraft.in',
    phone: '9811223344',
    passwordPlain: 'Test@1234',
    role: 'seller',
  });

  // Ensure shopper address exists
  const addrCount = await db.query('SELECT COUNT(*) FROM user_addresses WHERE user_id = $1', [shopperId]);
  if (parseInt(addrCount.rows[0].count as string, 10) === 0) {
    await db.query(
      `INSERT INTO user_addresses (user_id, label, address_line, city, pincode, is_default)
       VALUES
         ($1, 'Home', 'Flat 402, Sea Breeze Apartments, Lokhandwala Complex, Andheri West', 'Mumbai', '400053', true),
         ($1, 'Work', 'Floor 7, Bazaario Hub, Bandra Kurla Complex', 'Mumbai', '400051', false)`,
      [shopperId]
    );
  }

  // 3. Shops
  async function upsertShop(data: {
    ownerId: string;
    name: string;
    categorySlug: string;
    phone: string;
    address: string;
    city: string;
    pincode: string;
    photoUrl: string;
    status: 'approved' | 'pending';
    rating: number;
    reviewsCount: number;
    distanceLabel: string;
    description: string;
    commissionRate?: number;
  }): Promise<string> {
    const existing = await db.query('SELECT id FROM shops WHERE name = $1', [data.name]);
    if (existing.rowCount && existing.rowCount > 0) {
      return existing.rows[0].id as string;
    }
    const res = await db.query(
      `INSERT INTO shops (
         owner_id, name, category_id, phone, address, city, pincode,
         open_time, close_time, has_delivery, has_pickup, photo_url,
         status, commission_rate, rating, reviews_count, distance_label, description
       )
       VALUES ($1,$2,$3,$4,$5,$6,$7,'09:30','21:30',true,true,$8,$9,$10,$11,$12,$13,$14)
       RETURNING id`,
      [
        data.ownerId,
        data.name,
        catMap.get(data.categorySlug) ?? null,
        data.phone,
        data.address,
        data.city,
        data.pincode,
        data.photoUrl,
        data.status,
        data.commissionRate ?? 7.7,
        data.rating,
        data.reviewsCount,
        data.distanceLabel,
        data.description,
      ]
    );
    return res.rows[0].id as string;
  }

  const sharmaShopId = await upsertShop({
    ownerId: sellerSharmaId,
    name: 'Sharma Electronics',
    categorySlug: 'electronics',
    phone: '9833021045',
    address: 'Shop 14, Lokhandwala Market, Andheri West',
    city: 'Mumbai',
    pincode: '400053',
    photoUrl: 'https://images.unsplash.com/photo-1531297484001-80022131f5a1?auto=format&fit=crop&w=800&q=80',
    status: 'approved',
    rating: 4.8,
    reviewsCount: 342,
    distanceLabel: '1.2 km',
    description: 'Trusted Andheri electronics hub for genuine audio gear, smartwatches, and fast-charging accessories with same-day local delivery.',
    commissionRate: 8.0,
  });

  const libasShopId = await upsertShop({
    ownerId: sellerLibasId,
    name: 'Libas Boutique',
    categorySlug: 'fashion',
    phone: '9821034512',
    address: '21 Hill Road, Bandra West',
    city: 'Mumbai',
    pincode: '400050',
    photoUrl: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=800&q=80',
    status: 'approved',
    rating: 4.9,
    reviewsCount: 215,
    distanceLabel: '0.8 km',
    description: 'Handcrafted cotton ethnic wear, designer leather bags, and curated festive collections in Bandra.',
    commissionRate: 9.0,
  });

  const guptaShopId = await upsertShop({
    ownerId: sellerKiranaId,
    name: 'Gupta Kirana Store',
    categorySlug: 'grocery',
    phone: '9819054321',
    address: '45 Versova Link Road, Andheri West',
    city: 'Mumbai',
    pincode: '400061',
    photoUrl: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=800&q=80',
    status: 'approved',
    rating: 4.7,
    reviewsCount: 518,
    distanceLabel: '0.4 km',
    description: 'Neighborhood grocery delivering fresh staples, organic spices, and daily household essentials in 30 minutes.',
    commissionRate: 5.5,
  });

  const stepUpShopId = await upsertShop({
    ownerId: sellerStepUpId,
    name: 'StepUp Footwear',
    categorySlug: 'sports',
    phone: '9820411223',
    address: '88 Linking Road, Santacruz West',
    city: 'Mumbai',
    pincode: '400054',
    photoUrl: 'https://images.unsplash.com/photo-1556906781-9a412961c28c?auto=format&fit=crop&w=800&q=80',
    status: 'approved',
    rating: 4.6,
    reviewsCount: 164,
    distanceLabel: '2.1 km',
    description: 'Performance running sneakers, gym footwear, and athletic gear.',
    commissionRate: 7.5,
  });

  const casaShopId = await upsertShop({
    ownerId: sellerCasaId,
    name: 'Casa Decor & Wellness',
    categorySlug: 'home',
    phone: '9820987654',
    address: '12 Pali Hill, Bandra West',
    city: 'Mumbai',
    pincode: '400050',
    photoUrl: 'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=800&q=80',
    status: 'approved',
    rating: 4.8,
    reviewsCount: 129,
    distanceLabel: '2.4 km',
    description: 'Ceramic lighting, artisanal soy candles, steel cookware, and botanical skincare.',
    commissionRate: 7.7,
  });

  await upsertShop({
    ownerId: sellerPendingId,
    name: 'Artisan Craft Studio',
    categorySlug: 'home',
    phone: '9811223344',
    address: '7 Kala Ghoda Lane, Fort',
    city: 'Mumbai',
    pincode: '400001',
    photoUrl: 'https://images.unsplash.com/photo-1452860606245-08befc0ff44b?auto=format&fit=crop&w=800&q=80',
    status: 'pending',
    rating: 4.5,
    reviewsCount: 0,
    distanceLabel: '5.2 km',
    description: 'Handmade terracotta pottery and wooden home accents.',
    commissionRate: 7.7,
  });

  // 4. Products (full catalog across categories + deals + seller statuses + 1 flagged item for moderation)
  const productDefs = [
    {
      shopId: sharmaShopId,
      categorySlug: 'electronics',
      name: 'Wireless ANC Headphones – 40h Battery',
      sku: 'SE-HP-0142',
      brand: 'SoundForge',
      description: 'Immerse yourself in rich, balanced studio sound with hybrid active noise cancellation (38dB), 40 hours battery life, USB-C fast charging, and Bluetooth 5.3 dual-device pairing.',
      price: 2499,
      originalPrice: 3199,
      rating: 4.6,
      reviewsCount: 214,
      stockCount: 18,
      status: 'active',
      isActive: true,
      isFlagged: false,
      isFeatured: true,
      tag: 'Hot Deal',
      deliveryEta: '35 mins',
      dealExpiresHours: 6,
      images: [
        'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1583394838336-acd977736f90?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1484704849700-f032a568e944?auto=format&fit=crop&w=800&q=80',
      ],
      features: ['Hybrid 38dB Active Noise Cancellation', '40h playback + 10 min fast charge = 5h', 'Bluetooth 5.3 with Dual Pairing', '1 Year Local Store Warranty'],
      variants: [
        { id: 'black', name: 'Midnight Black', dotColor: '#171717' },
        { id: 'silver', name: 'Mist Silver', dotColor: '#d1d5db' },
        { id: 'emerald', name: 'Forest Green', dotColor: '#059669' },
      ],
      specs: { Driver: '40mm Neodymium', Bluetooth: 'v5.3', Battery: '40 Hours', Weight: '240g', Warranty: '1 Year' },
    },
    {
      shopId: sharmaShopId,
      categorySlug: 'electronics',
      name: 'Fit Pro AMOLED Smartwatch',
      sku: 'SE-SW-0088',
      brand: 'PulseTech',
      description: '1.43-inch Always-On AMOLED display, Bluetooth calling, SpO2 & 24x7 heart rate tracking, 100+ sports modes, and 7-day battery backup.',
      price: 3499,
      originalPrice: 4999,
      rating: 4.5,
      reviewsCount: 320,
      stockCount: 15,
      status: 'active',
      isActive: true,
      isFlagged: false,
      isFeatured: true,
      tag: 'Best Seller',
      deliveryEta: '35 mins',
      dealExpiresHours: 4,
      images: [
        'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1544117518-30df578096a4?auto=format&fit=crop&w=800&q=80',
      ],
      features: ['1.43" AMOLED 60Hz Display', 'Bluetooth Calling & Quick Replies', 'IP68 Water Resistant', '7 Days Battery'],
      variants: [
        { id: 'onyx', name: 'Onyx Black', dotColor: '#111827' },
        { id: 'rose', name: 'Champagne Gold', dotColor: '#d97706' },
      ],
      specs: { Display: '1.43" AMOLED', WaterResistance: 'IP68', Battery: '7 Days', Connectivity: 'BT 5.2' },
    },
    {
      shopId: sharmaShopId,
      categorySlug: 'electronics',
      name: 'Classic Wired Studio Monitor Headphones',
      sku: 'SE-HP-0097',
      brand: 'SoundForge',
      description: 'Reference closed-back studio monitor headphones with detachable coiled cable and memory foam ear cushions.',
      price: 4290,
      originalPrice: 4990,
      rating: 4.7,
      reviewsCount: 74,
      stockCount: 2,
      status: 'low_stock',
      isActive: true,
      isFlagged: false,
      isFeatured: false,
      tag: 'Trending',
      deliveryEta: '45 mins',
      dealExpiresHours: null,
      images: ['https://images.unsplash.com/photo-1583394838336-acd977736f90?auto=format&fit=crop&w=800&q=80'],
      features: ['50mm Studio Drivers', '3.5mm + 6.35mm Gold-plated Jack', 'Foldable Metal Hinges'],
      variants: [{ id: 'black', name: 'Studio Black', dotColor: '#171717' }],
      specs: { Impedance: '32 Ohm', Cable: '3m Coiled', Driver: '50mm' },
    },
    {
      shopId: sharmaShopId,
      categorySlug: 'electronics',
      name: 'GaN 65W USB-C Dual Port Fast Charger',
      sku: 'SE-CH-0210',
      brand: 'VoltEdge',
      description: 'Compact GaN PD 3.0 fast charger for laptops, tablets, and smartphones with surge & thermal protection.',
      price: 1199,
      originalPrice: 1799,
      rating: 4.6,
      reviewsCount: 148,
      stockCount: 30,
      status: 'active',
      isActive: true,
      isFlagged: false,
      isFeatured: false,
      tag: 'New Arrival',
      deliveryEta: '30 mins',
      dealExpiresHours: 12,
      images: ['https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=800&q=80'],
      features: ['65W USB-C PD 3.0', 'Dual USB-C + USB-A Ports', 'BIS Certified Surge Protection'],
      variants: [{ id: 'white', name: 'Pearl White', dotColor: '#f3f4f6' }],
      specs: { Output: '65W Max', Ports: '2x USB-C, 1x USB-A' },
    },
    {
      shopId: sharmaShopId,
      categorySlug: 'electronics',
      name: 'Active 2 Fitness Band',
      sku: 'SE-SW-0072',
      brand: 'PulseTech',
      description: 'Lightweight AMOLED fitness tracker with sleep score and 14-day battery.',
      price: 2199,
      originalPrice: 2699,
      rating: 4.2,
      reviewsCount: 63,
      stockCount: 0,
      status: 'out_of_stock',
      isActive: true,
      isFlagged: false,
      isFeatured: false,
      tag: null,
      deliveryEta: 'Out of Stock',
      dealExpiresHours: null,
      images: ['https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?auto=format&fit=crop&w=800&q=80'],
      features: ['14-Day Battery', '5ATM Waterproof'],
      variants: [],
      specs: { Display: '1.1" AMOLED', Battery: '14 Days' },
    },
    {
      shopId: sharmaShopId,
      categorySlug: 'electronics',
      name: 'Pro Studio Condenser USB Mic (Draft)',
      sku: 'SE-MIC-0301',
      brand: 'SoundForge',
      description: 'Cardioid podcasting USB microphone with built-in pop filter.',
      price: 3899,
      originalPrice: null,
      rating: 0,
      reviewsCount: 0,
      stockCount: 10,
      status: 'draft',
      isActive: false,
      isFlagged: false,
      isFeatured: false,
      tag: null,
      deliveryEta: '45 mins',
      dealExpiresHours: null,
      images: ['https://images.unsplash.com/photo-1590602847861-f357a9332bbc?auto=format&fit=crop&w=800&q=80'],
      features: ['Cardioid Pattern', 'Zero-Latency Monitoring'],
      variants: [],
      specs: { SampleRate: '96kHz/24-bit' },
    },
    {
      shopId: libasShopId,
      categorySlug: 'fashion',
      name: 'Hand-Block Printed Pure Cotton Kurta',
      sku: 'LB-KU-104',
      brand: 'Libas Heritage',
      description: 'Breathable 100% Jaipur hand-block printed pure cotton kurta tailored for everyday elegance and summer comfort.',
      price: 899,
      originalPrice: 1299,
      rating: 4.8,
      reviewsCount: 96,
      stockCount: 24,
      status: 'active',
      isActive: true,
      isFlagged: false,
      isFeatured: true,
      tag: 'Trending',
      deliveryEta: '40 mins',
      dealExpiresHours: 8,
      images: ['https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=800&q=80'],
      features: ['100% Pure Combed Cotton', 'Natural Vegetable Dyes', 'Pre-shrunk Easy Wash'],
      variants: [
        { id: 'indigo', name: 'Indigo Blue', dotColor: '#1d4ed8' },
        { id: 'sage', name: 'Sage Mint', dotColor: '#059669' },
      ],
      specs: { Fabric: '100% Cotton', Fit: 'Regular Fit', Care: 'Gentle Machine Wash' },
    },
    {
      shopId: libasShopId,
      categorySlug: 'fashion',
      name: 'Structured Full-Grain Leather Tote Bag',
      sku: 'LB-BG-209',
      brand: 'Libas Atelier',
      description: 'Handcrafted full-grain leather tote with padded 14-inch laptop sleeve, brass zippers, and spacious organizer pockets.',
      price: 1999,
      originalPrice: 2499,
      rating: 4.8,
      reviewsCount: 187,
      stockCount: 9,
      status: 'active',
      isActive: true,
      isFlagged: false,
      isFeatured: true,
      tag: 'Best Seller',
      deliveryEta: '45 mins',
      dealExpiresHours: 5,
      images: ['https://images.unsplash.com/photo-1590874103328-eac38a683ce7?auto=format&fit=crop&w=800&q=80'],
      features: ['Genuine Full-Grain Leather', 'Fits 14-inch Laptop', 'Water-resistant Lining'],
      variants: [
        { id: 'tan', name: 'Cognac Tan', dotColor: '#b45309' },
        { id: 'espresso', name: 'Espresso', dotColor: '#451a03' },
      ],
      specs: { Material: 'Full-Grain Leather', Dimensions: '38 x 28 x 13 cm' },
    },
    {
      shopId: guptaShopId,
      categorySlug: 'grocery',
      name: 'Aged Royal Basmati Rice 5 kg',
      sku: 'GK-RC-001',
      brand: 'India Gate Reserve',
      description: '2-year aged extra-long grain Himalayan basmati rice with rich aroma and non-sticky fluffy grains.',
      price: 549,
      originalPrice: 640,
      rating: 4.7,
      reviewsCount: 402,
      stockCount: 65,
      status: 'active',
      isActive: true,
      isFlagged: false,
      isFeatured: true,
      tag: 'Trending',
      deliveryEta: '25 mins',
      dealExpiresHours: 10,
      images: ['https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=800&q=80'],
      features: ['24-Month Aged Extra Long Grain', 'Zero Cholesterol & Gluten Free', '25 Min Express Kirana Delivery'],
      variants: [{ id: '5kg', name: '5 kg Pack', dotColor: '#059669' }],
      specs: { Weight: '5 kg', Origin: 'Punjab Foothills', ShelfLife: '18 Months' },
    },
    {
      shopId: guptaShopId,
      categorySlug: 'food',
      name: 'Organic Lakadong Turmeric Powder 250g',
      sku: 'GK-SP-019',
      brand: 'Spice Route India',
      description: 'Single-origin Meghalaya Lakadong turmeric with naturally high 7.5% curcumin content and vibrant golden aroma.',
      price: 380,
      originalPrice: 520,
      rating: 4.9,
      reviewsCount: 810,
      stockCount: 42,
      status: 'active',
      isActive: true,
      isFlagged: false,
      isFeatured: false,
      tag: 'Hot Deal',
      deliveryEta: '25 mins',
      dealExpiresHours: 3,
      images: ['https://images.unsplash.com/photo-1615485500704-8e990f9900f7?auto=format&fit=crop&w=800&q=80'],
      features: ['7.5% High Curcumin', '100% Certified Organic', 'Cold-Ground Small Batch'],
      variants: [{ id: '250g', name: '250g Glass Jar', dotColor: '#f59e0b' }],
      specs: { Weight: '250 g', Curcumin: '7.5%', Packaging: 'Airtight Glass Jar' },
    },
    {
      shopId: stepUpShopId,
      categorySlug: 'sports',
      name: 'Breeze Pro Knit Running Sneakers',
      sku: 'SU-SN-501',
      brand: 'StepUp Aero',
      description: 'Featherweight breathable knit upper with dual-density EVA cushioning built for Mumbai morning runs and all-day comfort.',
      price: 1799,
      originalPrice: 2299,
      rating: 4.5,
      reviewsCount: 158,
      stockCount: 19,
      status: 'active',
      isActive: true,
      isFlagged: false,
      isFeatured: true,
      tag: 'Hot Deal',
      deliveryEta: '45 mins',
      dealExpiresHours: 7,
      images: ['https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=80'],
      features: ['Dual-Density EVA Cushion', 'Anti-Skid Rubber Outsole', 'Washable Breathable Knit'],
      variants: [
        { id: 'crimson', name: 'Crimson Red', dotColor: '#dc2626' },
        { id: 'slate', name: 'Slate Gray', dotColor: '#475569' },
      ],
      specs: { Sole: 'EVA + Rubber', Upper: '3D Mesh Knit', Weight: '235g' },
    },
    {
      shopId: casaShopId,
      categorySlug: 'home',
      name: 'Nordic Ceramic Matte Table Lamp',
      sku: 'CD-LM-112',
      brand: 'Casa Atelier',
      description: 'Hand-thrown stoneware ceramic base paired with a warm linen drum shade and warm-white E27 LED bulb included.',
      price: 1299,
      originalPrice: 1699,
      rating: 4.7,
      reviewsCount: 61,
      stockCount: 12,
      status: 'active',
      isActive: true,
      isFlagged: false,
      isFeatured: true,
      tag: 'New Arrival',
      deliveryEta: '50 mins',
      dealExpiresHours: null,
      images: ['https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=800&q=80'],
      features: ['Handcrafted Ceramic Base', 'Includes Warm LED Bulb', 'Braided Cotton Cord with Switch'],
      variants: [
        { id: 'sand', name: 'Warm Sand', dotColor: '#d6d3d1' },
        { id: 'olive', name: 'Muted Olive', dotColor: '#4d7c0f' },
      ],
      specs: { Height: '36 cm', BulbType: 'E27 LED Included', Material: 'Stoneware & Linen' },
    },
    {
      shopId: casaShopId,
      categorySlug: 'home',
      name: 'Tri-Ply Stainless Steel Pressure Cooker 5L',
      sku: 'CD-CK-405',
      brand: 'Mehta Kitchen',
      description: 'Heavy-gauge induction-friendly tri-ply stainless steel 5-litre pressure cooker with cool-touch bakelite handles.',
      price: 1649,
      originalPrice: 2099,
      rating: 4.6,
      reviewsCount: 94,
      stockCount: 14,
      status: 'active',
      isActive: true,
      isFlagged: false,
      isFeatured: false,
      tag: 'Hot Deal',
      deliveryEta: '45 mins',
      dealExpiresHours: 9,
      images: ['https://images.unsplash.com/photo-1584990347449-39908cf8baee?auto=format&fit=crop&w=800&q=80'],
      features: ['Food-Grade 304 Stainless Steel', 'Gas & Induction Compatible', '5 Year Manufacturer Warranty'],
      variants: [{ id: 'steel', name: 'Brushed Steel', dotColor: '#9ca3af' }],
      specs: { Capacity: '5 Litres', Material: '304 Tri-Ply Steel', Warranty: '5 Years' },
    },
    {
      shopId: casaShopId,
      categorySlug: 'health',
      name: 'Vitamin C + Niacinamide Brightening Skincare Kit',
      sku: 'CD-SK-077',
      brand: 'Veda Botanicals',
      description: 'Dermatologically tested daily glow duo featuring 15% Vitamin C serum and barrier-repair niacinamide moisturizer.',
      price: 749,
      originalPrice: 1149,
      rating: 4.7,
      reviewsCount: 312,
      stockCount: 22,
      status: 'active',
      isActive: true,
      isFlagged: false,
      isFeatured: true,
      tag: 'Hot Deal',
      deliveryEta: '35 mins',
      dealExpiresHours: 5,
      images: ['https://images.unsplash.com/photo-1608248597359-5489f66456f9?auto=format&fit=crop&w=800&q=80'],
      features: ['15% Stable L-Ascorbic Acid', 'Paraben & Sulfate Free', 'Suitable for All Skin Types'],
      variants: [{ id: 'kit', name: '2-Piece Combo', dotColor: '#f59e0b' }],
      specs: { Volume: '30ml Serum + 50g Cream', SkinType: 'All Skin Types' },
    },
    {
      shopId: casaShopId,
      categorySlug: 'home',
      name: 'Artisanal Hand-Poured Botanical Soy Candle Trio',
      sku: 'CD-CN-092',
      brand: 'Botanica Atelier',
      description: 'Set of 3 slow-burning soy wax candles infused with eucalyptus, wild lavender, and roasted sandalwood.',
      price: 699,
      originalPrice: 899,
      rating: 4.8,
      reviewsCount: 118,
      stockCount: 25,
      status: 'active',
      isActive: true,
      isFlagged: false,
      isFeatured: false,
      tag: 'Best Seller',
      deliveryEta: '40 mins',
      dealExpiresHours: 14,
      images: ['https://images.unsplash.com/photo-1603006905003-be475563bc59?auto=format&fit=crop&w=800&q=80'],
      features: ['100% Natural Soy Wax', '45 Hours Total Burn Time', 'Lead-Free Cotton Wicks'],
      variants: [{ id: 'trio', name: 'Botanical Trio', dotColor: '#059669' }],
      specs: { BurnTime: '15 hrs each', Wax: '100% Soy' },
    },
    {
      shopId: guptaShopId,
      categorySlug: 'books',
      name: 'Dotted Hardcover Leatherette Journal & Pen Set',
      sku: 'GK-BK-801',
      brand: 'PaperCraft',
      description: '120gsm fountain-pen friendly ivory dotted notebook paired with a matte emerald metal rollerball pen.',
      price: 449,
      originalPrice: 599,
      rating: 4.7,
      reviewsCount: 84,
      stockCount: 35,
      status: 'active',
      isActive: true,
      isFlagged: false,
      isFeatured: false,
      tag: 'New Arrival',
      deliveryEta: '30 mins',
      dealExpiresHours: null,
      images: ['https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=800&q=80'],
      features: ['120gsm Acid-Free Ivory Paper', 'Lay-Flat Thread Binding', 'Includes Metal Pen'],
      variants: [{ id: 'emerald', name: 'Emerald Cover', dotColor: '#064e3b' }],
      specs: { Pages: '192 Dotted Pages', Size: 'A5' },
    },
    {
      shopId: sharmaShopId,
      categorySlug: 'electronics',
      name: 'Generic Unbranded Power Bank 50000mAh (Flagged Demo)',
      sku: 'SE-PB-999',
      brand: 'Unverified',
      description: 'Flagged sample listing for admin product moderation workflow testing.',
      price: 999,
      originalPrice: 3999,
      rating: 3.1,
      reviewsCount: 4,
      stockCount: 5,
      status: 'under_review',
      isActive: true,
      isFlagged: true,
      isFeatured: false,
      tag: null,
      deliveryEta: '45 mins',
      dealExpiresHours: null,
      images: ['https://images.unsplash.com/photo-1609091839311-d5365f9ff1c5?auto=format&fit=crop&w=800&q=80'],
      features: ['Pending BIS Safety Verification'],
      variants: [],
      specs: {},
    },
  ];

  const productIds: string[] = [];
  for (const p of productDefs) {
    const existing = await db.query('SELECT id FROM products WHERE sku = $1', [p.sku]);
    if (existing.rowCount && existing.rowCount > 0) {
      productIds.push(existing.rows[0].id as string);
      continue;
    }

    const dealExpires = p.dealExpiresHours
      ? new Date(Date.now() + p.dealExpiresHours * 3600 * 1000).toISOString()
      : null;

    const inserted = await db.query(
      `INSERT INTO products (
         shop_id, name, description, price, original_price, category_id,
         rating, reviews_count, in_stock, stock_count, images, features, tag,
         is_active, is_flagged, sku, brand, status, variants, specs, is_featured,
         deal_expires_at, delivery_eta
       )
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19::jsonb,$20::jsonb,$21,$22,$23)
       RETURNING id`,
      [
        p.shopId,
        p.name,
        p.description,
        p.price,
        p.originalPrice,
        catMap.get(p.categorySlug) ?? null,
        p.rating,
        p.reviewsCount,
        p.stockCount > 0,
        p.stockCount,
        p.images,
        p.features,
        p.tag,
        p.isActive,
        p.isFlagged,
        p.sku,
        p.brand,
        p.status,
        JSON.stringify(p.variants),
        JSON.stringify(p.specs),
        p.isFeatured,
        dealExpires,
        p.deliveryEta,
      ]
    );
    productIds.push(inserted.rows[0].id as string);
  }

  // 5. Coupons
  const couponDefs = [
    { code: 'BAZAARIO10', title: 'Flat 10% off up to ₹300 on local stores', discountType: 'percent', discountValue: 10, minOrder: 499, maxDiscount: 300 },
    { code: 'WELCOME100', title: '₹100 instant off on orders above ₹999', discountType: 'flat', discountValue: 100, minOrder: 999, maxDiscount: 100 },
    { code: 'LOCAL50', title: '₹50 off on neighborhood orders', discountType: 'flat', discountValue: 50, minOrder: 299, maxDiscount: 50 },
  ];

  for (const c of couponDefs) {
    await db.query(
      `INSERT INTO coupons (code, title, discount_type, discount_value, min_order, max_discount, is_active)
       VALUES ($1,$2,$3,$4,$5,$6,true)
       ON CONFLICT (code) DO NOTHING`,
      [c.code, c.title, c.discountType, c.discountValue, c.minOrder, c.maxDiscount]
    );
  }

  // 6. Reviews
  const reviewCount = await db.query('SELECT COUNT(*) FROM reviews');
  if (parseInt(reviewCount.rows[0].count as string, 10) === 0 && productIds.length > 0) {
    await db.query(
      `INSERT INTO reviews (user_id, shop_id, product_id, rating, title, comment, is_verified_purchase)
       VALUES
         ($1, $2, $3, 5, 'Super crisp ANC and local 30-min delivery!', 'Ordered from Sharma Electronics at 4 PM and received it by 4:35 PM. Sound quality & bass are fantastic for ₹2,499.', true),
         ($4, $2, $3, 4, 'Great battery backup', 'Lasted my entire Mumbai-Pune trip without charging. Very comfortable ear cups.', true),
         ($1, $5, $6, 5, 'Soft hand-block cotton fabric', 'Colors look exactly like the photos and stitching from Libas Boutique is super clean.', true)`,
      [shopperId, sharmaShopId, productIds[0], adminId, libasShopId, productIds[6]]
    );
  }

  // 7. Sample Orders (so Orders / Seller Orders / Admin Dashboard have realistic live data)
  const orderCount = await db.query('SELECT COUNT(*) FROM orders');
  if (parseInt(orderCount.rows[0].count as string, 10) === 0 && productIds.length > 1) {
    const order1 = await db.query(
      `INSERT INTO orders (shopper_id, status, subtotal, discount, delivery_charge, total, payment_method, payment_status, address_snapshot)
       VALUES ($1, 'delivered', 2499, 250, 0, 2249, 'upi', 'paid', $2::jsonb)
       RETURNING id`,
      [
        shopperId,
        JSON.stringify({
          name: 'Rahul Sharma',
          phone: '9820144518',
          address_line: 'Flat 402, Sea Breeze Apartments, Lokhandwala Complex, Andheri West',
          city: 'Mumbai',
          pincode: '400053',
        }),
      ]
    );
    await db.query(
      `INSERT INTO order_items (order_id, product_id, shop_id, name, price, quantity, image_url)
       VALUES ($1, $2, $3, $4, 2499, 1, $5)`,
      [
        order1.rows[0].id,
        productIds[0],
        sharmaShopId,
        'Wireless ANC Headphones – 40h Battery',
        'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80',
      ]
    );

    const order2 = await db.query(
      `INSERT INTO orders (shopper_id, status, subtotal, discount, delivery_charge, total, payment_method, payment_status, address_snapshot)
       VALUES ($1, 'out_for_delivery', 1448, 0, 0, 1448, 'cod', 'pending', $2::jsonb)
       RETURNING id`,
      [
        shopperId,
        JSON.stringify({
          name: 'Rahul Sharma',
          phone: '9820144518',
          address_line: 'Flat 402, Sea Breeze Apartments, Lokhandwala Complex, Andheri West',
          city: 'Mumbai',
          pincode: '400053',
        }),
      ]
    );
    await db.query(
      `INSERT INTO order_items (order_id, product_id, shop_id, name, price, quantity, image_url)
       VALUES
         ($1, $2, $3, 'Hand-Block Printed Pure Cotton Kurta', 899, 1, 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=800&q=80'),
         ($1, $4, $5, 'Aged Royal Basmati Rice 5 kg', 549, 1, 'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=800&q=80')`,
      [order2.rows[0].id, productIds[6], libasShopId, productIds[8], guptaShopId]
    );
  }

  // 8. Sample Messages
  const msgCount = await db.query('SELECT COUNT(*) FROM messages');
  if (parseInt(msgCount.rows[0].count as string, 10) === 0) {
    await db.query(
      `INSERT INTO messages (sender_id, receiver_id, shop_id, content, is_read)
       VALUES
         ($1, $2, $3, 'Hi, is the Wireless ANC Headphones available in Forest Green for pickup today?', true),
         ($2, $1, $3, 'Hello Rahul! Yes, we have 4 units in Forest Green ready at our Lokhandwala counter until 9:30 PM.', false)`,
      [shopperId, sellerSharmaId, sharmaShopId]
    );
  }

  // 9. Rental Items
  const rentalCount = await db.query('SELECT COUNT(*) FROM rental_items');
  if (parseInt(rentalCount.rows[0].count as string, 10) === 0) {
    await db.query(
      `INSERT INTO rental_items (shop_id, name, description, price_per_day, deposit, images, is_active)
       VALUES
         ($1, 'Sony Alpha A7 IV Mirrorless Camera Kit', '33MP full-frame sensor with 28-70mm f/2.8 lens, 2 batteries and 128GB SD card.', 1499, 5000, ARRAY['https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=800&q=80'], true),
         ($1, 'Bose S1 Pro Portable Party Speaker', '150W rechargeable Bluetooth PA speaker ideal for terrace parties & house events.', 899, 2500, ARRAY['https://images.unsplash.com/photo-1545454675-3531b543be5d?auto=format&fit=crop&w=800&q=80'], true),
         ($2, 'Bridal Designer Lehenga Ensemble', 'Hand-embroidered silk lehenga set available for 3-day event rentals with complimentary dry-clean.', 1899, 4000, ARRAY['https://images.unsplash.com/photo-1583391733956-6c78276477e2?auto=format&fit=crop&w=800&q=80'], true)`,
      [sharmaShopId, libasShopId]
    );
  }

  console.log('✅ Bazaario seed complete!');
  console.log('   Demo logins:');
  console.log('   • Shopper: rahul@example.com / Test@1234');
  console.log('   • Seller:  rajesh@sharmaelectronics.in / Test@1234');
  console.log('   • Admin:   admin@bazaario.com / Admin@1234');
  await db.end();
}

seed().catch((err: unknown) => {
  console.error('❌ Seed failed:', err);
  process.exit(1);
});
