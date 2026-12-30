import bcrypt from 'bcryptjs';
import { db } from '../../config/db';
import { cacheDel } from '../../config/redis';

/**
 * Demo catalogue — Super Admin ek click me 6 shops + 54 products add kar sakta hai.
 * Bilkul idempotent hai: dobara click karne par duplicate nahi banta.
 * Demo seller: demo.seller@bazaario.online / DemoSeller@123 (baad me delete kar sakte ho).
 */

const img = (id: string) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=900&q=80`;

export interface DemoProduct {
  name: string;
  price: number;
  original_price?: number;
  description: string;
  features: string[];
  tag?: string;
  brand?: string;
  rating: number;
  reviews_count: number;
  stock_count: number;
  image: string;
  is_featured?: boolean;
  is_deal?: boolean;
}

export interface DemoShop {
  name: string;
  category_slug: string;
  phone: string;
  address: string;
  city: string;
  pincode: string;
  description: string;
  photo_url: string;
  products: DemoProduct[];
}

export const DEMO_SELLER_EMAIL = 'demo.seller@bazaario.online';

export const DEMO_CATALOG: DemoShop[] = [
  {
    name: 'Sharma General Store',
    category_slug: 'grocery',
    phone: '9826000001',
    address: 'Sharma General Store, MP Nagar Zone-II, Bhopal',
    city: 'Bhopal',
    pincode: '462011',
    description: 'Roz ka saaman, kirana, dairy aur snacks — sab kuch ek hi jagah, Bhopal me tezi se delivery.',
    photo_url: img('1542838132-92c53300491e'),
    products: [
      { name: 'Tata Sampann Toor Dal 1kg', price: 149, original_price: 185, description: 'Premium unpolished toor dal, protein-rich aur har khane ke saath perfect.', features: ['Unpolished dal', 'High protein', '1kg pack'], brand: 'Tata Sampann', rating: 4.6, reviews_count: 212, stock_count: 120, image: img('1540420773420-3366772f4999'), tag: 'Bestseller', is_featured: true },
      { name: 'Fortune Sunlite Oil 1L', price: 139, original_price: 160, description: 'Halka sunlite refined oil — roz ki cooking ke liye healthy choice.', features: ['Low absorption', 'Vitamin-rich', '1 litre'], brand: 'Fortune', rating: 4.5, reviews_count: 340, stock_count: 200, image: img('1474979266404-7eaacbcd87c5'), is_deal: true },
      { name: 'Aashirvaad Atta 10kg', price: 465, original_price: 540, description: '100% shudh gehun ka atta — soft rotis har baar.', features: ['100% whole wheat', '10kg pack', 'Soft rotis'], brand: 'Aashirvaad', rating: 4.7, reviews_count: 512, stock_count: 85, image: img('1509440159596-0249088772ff'), tag: 'Bestseller', is_featured: true },
      { name: 'Fresh Farm Bananas (1 dozen)', price: 68, original_price: 85, description: 'Roz subah mandi se aayi taazi kele — energy ka best source.', features: ['Farm fresh', '1 dozen', 'No artificial ripening'], rating: 4.4, reviews_count: 98, stock_count: 60, image: img('1571771894821-ce9b6c11b08e') },
      { name: 'Amul Taaza Milk 1L', price: 66, description: 'Roz ki taazi toned milk — chai, coffee aur sehat ke liye.', features: ['Daily fresh', '1 litre', 'Toned milk'], brand: 'Amul', rating: 4.8, reviews_count: 760, stock_count: 150, image: img('1550583724-b2692b85b150'), tag: 'Daily Essential' },
      { name: 'MDH Garam Masala 100g', price: 92, original_price: 110, description: 'Asli masalon ka perfect blend — har sabzi me dhaba-style swad.', features: ['12 masalo ka blend', '100g pack'], brand: 'MDH', rating: 4.6, reviews_count: 430, stock_count: 180, image: img('1596040033229-a9821ebd058d') },
      { name: 'Surf Excel Easy Wash 1kg', price: 115, original_price: 138, description: 'Ziddi daghon par asar — safed kapde chamkein.', features: ['Stain removal', '1kg pack'], brand: 'Surf Excel', rating: 4.5, reviews_count: 289, stock_count: 140, image: img('1610557892470-55d9e80c0bce'), is_deal: true },
      { name: 'Organic Desi Ghee 500ml', price: 349, original_price: 425, description: 'Bilona paddhati ka shudh desi ghee — khushboo aur swad dono.', features: ['Bilona method', 'No preservatives', '500ml'], rating: 4.9, reviews_count: 176, stock_count: 45, image: img('1631452180519-c014fe946bc7'), tag: 'Premium', is_featured: true },
      { name: 'Fresh Mixed Vegetables Basket 2kg', price: 199, original_price: 260, description: 'Aaj ki taazi sabzi basket — tamatar, aloo, pyaaz, hari mirch sab shamil.', features: ['Same-day fresh', '2kg basket', 'Mandi rate'], rating: 4.3, reviews_count: 64, stock_count: 40, image: img('1542838132-92c53300491e'), is_deal: true },
    ],
  },
  {
    name: 'TechHub Electronics',
    category_slug: 'electronics',
    phone: '9826000002',
    address: 'TechHub Electronics, New Market, Bhopal',
    city: 'Bhopal',
    pincode: '462003',
    description: 'Mobile, audio, smartwatch aur accessories — genuine products, sahi daam, warranty ke saath.',
    photo_url: img('1498049794561-7780e7231661'),
    products: [
      { name: 'boAt Airdopes 141 Wireless Earbuds', price: 1299, original_price: 4490, description: '42 ghante playback, ENx noise cancellation aur gaming mode.', features: ['42H playtime', 'Low latency gaming mode', '1 year warranty'], brand: 'boAt', rating: 4.3, reviews_count: 1240, stock_count: 75, image: img('1606220945770-b5b6c2c55bf1'), tag: 'Bestseller', is_featured: true, is_deal: true },
      { name: 'Noise ColorFit Pro 5 Smartwatch', price: 2799, original_price: 7999, description: 'AMOLED display, Bluetooth calling aur health tracking ke saath.', features: ['AMOLED display', 'Bluetooth calling', 'SpO2 + heart rate'], brand: 'Noise', rating: 4.4, reviews_count: 680, stock_count: 40, image: img('1546868871-7041f2a55e12'), is_featured: true },
      { name: 'Samsung Galaxy M35 5G (8GB, 128GB)', price: 17499, original_price: 22999, description: '6000mAh battery, 120Hz AMOLED aur 5 saal ke security updates.', features: ['128GB storage', '6000mAh battery', '5G ready'], brand: 'Samsung', rating: 4.5, reviews_count: 920, stock_count: 25, image: img('1511707171634-5f897ff02aa9'), tag: 'Trending' },
      { name: 'HP Victus Gaming Laptop (Ryzen 5, 16GB)', price: 62990, original_price: 78990, description: '144Hz display aur RTX graphics — gaming aur kaam dono ke liye power.', features: ['16GB RAM', '512GB SSD', '144Hz display'], brand: 'HP', rating: 4.6, reviews_count: 310, stock_count: 12, image: img('1496181133206-80ce9b88a853') },
      { name: 'JBL Go 3 Portable Bluetooth Speaker', price: 2499, original_price: 3999, description: 'Pocket-size speaker, bada sound aur waterproof design.', features: ['IP67 waterproof', '5H playtime'], brand: 'JBL', rating: 4.5, reviews_count: 540, stock_count: 60, image: img('1608043152269-423dbba4e7e1'), is_deal: true },
      { name: 'Mi 20000mAh Power Bank 22.5W', price: 1199, original_price: 2199, description: 'Fast charging power bank — phone 3-4 baar full charge.', features: ['20000mAh', '22.5W fast charge'], brand: 'Mi', rating: 4.4, reviews_count: 830, stock_count: 110, image: img('1609091839311-d5365f9ff1c5') },
      { name: 'Logitech B170 Wireless Mouse', price: 795, original_price: 1095, description: '12 mahine battery life — office aur ghar dono ke liye perfect.', features: ['12-month battery', 'Plug & play'], brand: 'Logitech', rating: 4.6, reviews_count: 2100, stock_count: 180, image: img('1527864550417-7fd91fc51a46'), tag: 'Bestseller' },
      { name: 'Sony WH-CH720N Noise Cancelling Headphones', price: 8990, original_price: 14990, description: '35 ghante battery aur crystal-clear sound — safar ho ya kaam.', features: ['Active noise cancellation', '35H battery'], brand: 'Sony', rating: 4.7, reviews_count: 460, stock_count: 30, image: img('1505740420928-5e560c06d30e'), is_featured: true },
      { name: 'SanDisk 128GB microSD Card (Class 10)', price: 899, original_price: 1499, description: 'Phone aur camera ke liye fast storage — photos videos safe.', features: ['128GB', 'UHS-I speed'], brand: 'SanDisk', rating: 4.5, reviews_count: 1750, stock_count: 220, image: img('1618410320928-25228d811631'), is_deal: true },
    ],
  },
  {
    name: 'Ethnic Threads Fashion',
    category_slug: 'fashion',
    phone: '9826000003',
    address: 'Ethnic Threads, Gulmohar Colony, Bhopal',
    city: 'Bhopal',
    pincode: '462039',
    description: 'Kurta, saree, t-shirts aur footwear — roz ke fashion se tyohar ke special tak.',
    photo_url: img('1445205170230-053b83016050'),
    products: [
      { name: 'Men Cotton Kurta — Festive Collection', price: 899, original_price: 1599, description: 'Soft cotton festive kurta, tyohar aur shaadiyon ke liye perfect.', features: ['Pure cotton', 'Sizes S-XXL', 'Festive design'], rating: 4.5, reviews_count: 320, stock_count: 55, image: img('1597983073512-90f1efdf91f3'), tag: 'Trending', is_featured: true },
      { name: 'Women Anarkali Kurti Set', price: 1299, original_price: 2199, description: 'Floral print anarkali kurti with dupatta — elegant aur comfortable.', features: ['Rayon fabric', 'With dupatta', 'Sizes S-XXL'], rating: 4.4, reviews_count: 210, stock_count: 38, image: img('1583391733956-6c78276477e2'), is_deal: true },
      { name: 'Round Neck Cotton T-Shirt (Pack of 2)', price: 599, original_price: 1198, description: 'Roz pehenne ke liye soft cotton tees — 2 ka combo pack.', features: ['Pack of 2', '180 GSM cotton'], rating: 4.3, reviews_count: 890, stock_count: 150, image: img('1521572163474-6864fbedcffd'), tag: 'Bestseller' },
      { name: 'Running Sports Shoes', price: 1499, original_price: 2999, description: 'Halke aur comfortable running shoes — subah ki sair se gym tak.', features: ['Breathable mesh', 'Anti-skid sole'], rating: 4.4, reviews_count: 560, stock_count: 70, image: img('1542291026-7eec264c27ff'), is_featured: true, is_deal: true },
      { name: 'Banarasi Silk Saree — Maroon', price: 2499, original_price: 4999, description: 'Traditional Banarasi weave — shaadi aur tyohar ke liye shandaar.', features: ['Silk blend', 'With blouse piece'], rating: 4.7, reviews_count: 145, stock_count: 22, image: img('1610189844806-e37a461a9d52'), tag: 'Premium' },
      { name: 'Canvas Travel Backpack 30L', price: 1099, original_price: 1999, description: 'College, office aur safar ke liye mazboot 30 litre backpack.', features: ['30L capacity', 'Laptop sleeve'], rating: 4.5, reviews_count: 430, stock_count: 65, image: img('1553062407-98eeb64c6a62') },
      { name: 'Women Block Heel Sandals', price: 799, original_price: 1499, description: 'Comfortable block heels — saree, kurti sab ke saath match.', features: ['Comfort sole', 'Sizes 36-41'], rating: 4.2, reviews_count: 198, stock_count: 80, image: img('1543163521-1bf539c55dd2'), is_deal: true },
      { name: 'Denim Slim Fit Jeans', price: 1199, original_price: 1999, description: 'Premium denim jeans — roz ke style ke liye perfect fit.', features: ['Slim fit', 'Fade-resistant'], rating: 4.4, reviews_count: 610, stock_count: 90, image: img('1542272604-787c3835535d') },
      { name: 'Winter Hoodie — Unisex', price: 999, original_price: 1799, description: 'Andar fleece lining wali garam hoodie — sardiyon ke liye best.', features: ['Fleece lining', 'Kangaroo pocket'], rating: 4.6, reviews_count: 275, stock_count: 48, image: img('1556821840-3a63f95609a7'), tag: 'Seasonal' },
    ],
  },
  {
    name: 'HomeKart Living',
    category_slug: 'home',
    phone: '9826000004',
    address: 'HomeKart Living, Arera Colony, Bhopal',
    city: 'Bhopal',
    pincode: '462016',
    description: 'Ghar sajane ka saaman, kitchenware aur lighting — ghar ko ghar banaye.',
    photo_url: img('1586023492125-27b2c045efd7'),
    products: [
      { name: 'Modern Table Lamp with Fabric Shade', price: 1199, original_price: 2199, description: 'Warm light wala elegant table lamp — bedroom aur study ke liye.', features: ['Warm LED included', 'Fabric shade'], rating: 4.5, reviews_count: 230, stock_count: 35, image: img('1507473885765-e6ed057f782c'), is_featured: true },
      { name: 'Non-Stick Cookware Set (5 Pc)', price: 1999, original_price: 3499, description: 'Kadhi, tawa, saucer — poora 5 piece set roz ki cooking ke liye.', features: ['5 pc set', 'Gas + induction'], rating: 4.4, reviews_count: 410, stock_count: 44, image: img('1584990347449-a2d4c2c6a1a1'), is_deal: true },
      { name: 'Ceramic Dinner Set (18 Pc)', price: 2499, original_price: 3999, description: 'Family dinner set — 6 logo ke liye plates, bowls aur mugs.', features: ['18 pieces', 'Microwave safe'], rating: 4.6, reviews_count: 180, stock_count: 28, image: img('1603199506016-b9a594b593c0') },
      { name: 'Cotton Bedsheet King Size with 2 Covers', price: 899, original_price: 1599, description: 'Soft cotton king bedsheet — neend me poori raahat.', features: ['King size', '2 pillow covers'], rating: 4.3, reviews_count: 520, stock_count: 75, image: img('1522771739844-6a9f6d5f14af'), tag: 'Bestseller' },
      { name: 'Wall Photo Frame Set (6 Pc)', price: 649, original_price: 1199, description: 'Location ke hisaab se diwar sajao — 6 frames ka set.', features: ['6 frames', 'Ready to hang'], rating: 4.2, reviews_count: 96, stock_count: 60, image: img('1513519245088-0e12902e35a6'), is_deal: true },
      { name: 'Electric Kettle 1.8L Stainless Steel', price: 849, original_price: 1399, description: '2 minute me chai ke liye paani garam — auto cut-off ke saath.', features: ['1.8 litre', 'Auto shut-off'], rating: 4.5, reviews_count: 740, stock_count: 95, image: img('1594213114663-d94db9b17125') },
      { name: 'Indoor Plant with Ceramic Pot', price: 399, original_price: 699, description: 'Ghar me hariyali — easy-care indoor plant ceramic pot me.', features: ['Air purifying', 'Ceramic pot'], rating: 4.4, reviews_count: 140, stock_count: 50, image: img('1485955900006-10f4d324d411') },
      { name: 'Storage Organizer Boxes (Pack of 4)', price: 749, original_price: 1299, description: 'Almari aur kitchen organize karo — foldable storage boxes.', features: ['Pack of 4', 'Foldable'], rating: 4.3, reviews_count: 265, stock_count: 88, image: img('1595428774223-ef52624120d2'), is_deal: true },
      { name: 'Accent Lounge Chair', price: 5999, original_price: 9999, description: 'Comfortable lounge chair — padhne aur aaram ke liye perfect corner.', features: ['Ergonomic design', 'Easy assembly'], rating: 4.6, reviews_count: 78, stock_count: 10, image: img('1592078615290-033ee584e267'), tag: 'Premium', is_featured: true },
    ],
  },
  {
    name: 'Spice Route Foods',
    category_slug: 'food',
    phone: '9826000005',
    address: 'Spice Route Foods, Old City, Bhopal',
    city: 'Bhopal',
    pincode: '462001',
    description: 'Bhopal ka asli swad — masale, namkeen, mithaas aur regional khane.',
    photo_url: img('1504674900247-0877df9cc836'),
    products: [
      { name: 'Bhopali Special Poha Chivda 500g', price: 149, original_price: 190, description: 'Bhopal ka mashhoor poha chivda — chai ke saath perfect.', features: ['Local recipe', '500g pack'], rating: 4.8, reviews_count: 620, stock_count: 120, image: img('1601050690597-df0568f70950'), tag: 'Local Favourite', is_featured: true },
      { name: 'Premium Garam Masala Blend 200g', price: 199, original_price: 260, description: 'Ghar jaisi khushboo — 11 masalon ka khaas blend.', features: ['Stone-ground', '200g pack'], rating: 4.7, reviews_count: 285, stock_count: 90, image: img('1596040033229-a9821ebd058d') },
      { name: 'Aam Ka Achar — Ghar Jaisa 500g', price: 229, original_price: 299, description: 'Khatta-meetha aam ka achar — roti-paratha ke saath maza.', features: ['Homemade style', '500g jar'], rating: 4.6, reviews_count: 190, stock_count: 65, image: img('1474979266404-7eaacbcd87c5') },
      { name: 'Roasted Makhana — Peri Peri 200g', price: 179, original_price: 240, description: 'Healthy snacking — roasted makhana peri peri flavour me.', features: ['Roasted, not fried', 'High protein'], rating: 4.4, reviews_count: 330, stock_count: 140, image: img('1504674900247-0877df9cc836'), is_deal: true },
      { name: 'Kesar Badam Milk Masala 200g', price: 349, original_price: 449, description: 'Doodh me milao, kesar-badam ka shaandaar swad pao.', features: ['Real kesar', '200g pack'], rating: 4.5, reviews_count: 120, stock_count: 55, image: img('1550583724-b2692b85b150'), tag: 'Premium' },
      { name: 'Dal Bafla Ready Mix 400g', price: 129, description: 'MP ka garv — dal bafla ab ghar par aasaani se.', features: ['Ready mix', '400g pack'], rating: 4.6, reviews_count: 240, stock_count: 100, image: img('1585937421612-70a008356fbe'), tag: 'MP Special' },
      { name: 'Organic Jaggery (Gud) 1kg', price: 119, original_price: 150, description: 'Chemical-free shudh gud — chai aur mithaas ke liye.', features: ['Chemical-free', '1kg block'], rating: 4.5, reviews_count: 175, stock_count: 85, image: img('1587049352846-4a222e784d38'), is_deal: true },
      { name: 'Special Bhopali Seekh Masala Kit', price: 299, original_price: 399, description: 'Bhopali seekh kebab ghar par — poori kit ek pack me.', features: ['Serves 4-5', 'Step-by-step recipe'], rating: 4.7, reviews_count: 88, stock_count: 40, image: img('1555939594-58d7cb561ad1'), is_featured: true },
      { name: 'Mixed Dry Fruits Gift Pack 750g', price: 899, original_price: 1299, description: 'Tyohar gift ke liye premium dry fruits — badam, kaju, kishmish.', features: ['750g', 'Gift packing'], rating: 4.8, reviews_count: 310, stock_count: 33, image: img('1596591606975-97ee5cef3a1e'), tag: 'Gift Pack' },
    ],
  },
  {
    name: 'FitZone Sports',
    category_slug: 'sports',
    phone: '9826000006',
    address: 'FitZone Sports, Shahpura, Bhopal',
    city: 'Bhopal',
    pincode: '462016',
    description: 'Fitness, cricket, running aur outdoor gear — sehat ke saathi saaman.',
    photo_url: img('1571019613454-1cb2f99b2d8b'),
    products: [
      { name: 'Adjustable Dumbbell Set 10kg', price: 1899, original_price: 2999, description: 'Ghar par gym — adjustable plates ke saath 10kg set.', features: ['Adjustable weights', 'Anti-rust coating'], rating: 4.5, reviews_count: 420, stock_count: 36, image: img('1638536532686-d610adfc8e5c'), is_featured: true },
      { name: 'Anti-Skid Yoga Mat 6mm', price: 799, original_price: 1399, description: '6mm thick anti-skid yoga mat — roz ke yoga ke liye perfect.', features: ['6mm thick', 'Carry strap free'], rating: 4.4, reviews_count: 610, stock_count: 95, image: img('1601925260368-ae2f83cf8b7f'), tag: 'Bestseller' },
      { name: 'English Willow Cricket Bat', price: 2499, original_price: 3999, description: 'Grade-1 English willow — season ball ke liye ready bat.', features: ['English willow', 'Knocked-in ready'], rating: 4.6, reviews_count: 150, stock_count: 18, image: img('1531415074968-036ba1b575da') },
      { name: 'Resistance Bands Set (5 Pc)', price: 599, original_price: 999, description: 'Ghar workout ke liye 5 levels ke bands — poora body workout.', features: ['5 strength levels', 'Carry bag'], rating: 4.3, reviews_count: 980, stock_count: 160, image: img('1598289431512-b97b0917affc'), is_deal: true },
      { name: 'Smart Skipping Rope — Counter ke saath', price: 449, original_price: 799, description: 'Digital counter wali skipping rope — calories track karo.', features: ['Digital counter', 'Steel rope'], rating: 4.2, reviews_count: 230, stock_count: 120, image: img('1434682881908-b43d0467b798') },
      { name: 'Sports Water Bottle 1L — Insulated', price: 549, original_price: 899, description: '24 ghante thanda paani — gym aur outdoor ke liye.', features: ['1 litre', 'Vacuum insulated'], rating: 4.5, reviews_count: 340, stock_count: 140, image: img('1523362628745-0c100150b504'), is_deal: true },
      { name: 'Football Size 5 — Street Turf', price: 999, original_price: 1699, description: 'Mazboot machine-stitched football — turf aur ground dono ke liye.', features: ['Size 5', 'Machine stitched'], rating: 4.4, reviews_count: 210, stock_count: 45, image: img('1579952363873-27f3bade9f55') },
      { name: 'Gym Gloves with Wrist Support', price: 399, original_price: 699, description: 'Workout me grip aur wrist protection — unisex gloves.', features: ['Wrist support', 'Breathable'], rating: 4.3, reviews_count: 520, stock_count: 200, image: img('1517836357463-d25dfeac3438') },
      { name: 'Badminton Racket Pair with Shuttle', price: 1199, original_price: 1999, description: 'Lightweight graphite rackets — 2 racket + 3 shuttlecock set.', features: ['Graphite shaft', '3 shuttlecocks'], rating: 4.5, reviews_count: 165, stock_count: 52, image: img('1626224583764-f87db24ac4ea'), tag: 'Combo', is_featured: true },
    ],
  },
];

export const DEMO_PRODUCT_COUNT = DEMO_CATALOG.reduce((n, s) => n + s.products.length, 0);

async function ensureDemoSeller(): Promise<string> {
  const existing = await db.query('SELECT id FROM users WHERE email = $1', [DEMO_SELLER_EMAIL]);
  if (existing.rowCount) return existing.rows[0].id as string;
  const hash = await bcrypt.hash('DemoSeller@123', 10);
  const res = await db.query(
    `INSERT INTO users (phone, email, name, role, password_hash)
     VALUES ($1,$2,$3,'seller',$4) RETURNING id`,
    ['9826000000', DEMO_SELLER_EMAIL, 'Bazaario Demo Seller', hash]
  );
  return res.rows[0].id as string;
}

async function categoryIdBySlug(slug: string): Promise<string | null> {
  const res = await db.query('SELECT id FROM categories WHERE slug = $1', [slug]);
  return res.rowCount ? (res.rows[0].id as string) : null;
}

/** 6 demo shops + 54 products add karta hai (idempotent). */
export async function seedDemoCatalog() {
  const sellerId = await ensureDemoSeller();
  let shopsCreated = 0;
  let shopsExisting = 0;
  let productsCreated = 0;
  let productsExisting = 0;
  const perShop: { shop: string; products_added: number; products_existing: number }[] = [];

  for (const shopDef of DEMO_CATALOG) {
    const categoryId = await categoryIdBySlug(shopDef.category_slug);
    let shopId: string;
    const existingShop = await db.query('SELECT id FROM shops WHERE owner_id = $1 AND name = $2', [
      sellerId, shopDef.name,
    ]);
    if (existingShop.rowCount) {
      shopId = existingShop.rows[0].id as string;
      shopsExisting++;
    } else {
      const res = await db.query(
        `INSERT INTO shops
           (owner_id, name, category_id, phone, address, city, pincode,
            open_time, close_time, has_delivery, has_pickup, photo_url,
            description, status, commission_rate, rating, reviews_count, distance_label)
         VALUES ($1,$2,$3,$4,$5,$6,$7,'09:00','21:00',true,true,$8,$9,'approved',7.70,4.60,120,'1.2 km')
         RETURNING id`,
        [
          sellerId, shopDef.name, categoryId, shopDef.phone, shopDef.address,
          shopDef.city, shopDef.pincode, shopDef.photo_url, shopDef.description,
        ]
      );
      shopId = res.rows[0].id as string;
      shopsCreated++;
    }

    let added = 0;
    let skipped = 0;
    for (const [i, p] of shopDef.products.entries()) {
      const exists = await db.query('SELECT id FROM products WHERE shop_id = $1 AND name = $2', [shopId, p.name]);
      if (exists.rowCount) {
        skipped++;
        continue;
      }
      await db.query(
        `INSERT INTO products
           (shop_id, name, description, price, original_price, category_id,
            rating, reviews_count, in_stock, stock_count, images, features, tag,
            sku, brand, status, variants, specs,
            fulfillment, is_featured, is_deal, delivery_eta, is_active)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,'active','[]'::jsonb,'{}'::jsonb,$16::jsonb,$17,$18,'30-45 mins',true)`,
        [
          shopId, p.name, p.description, p.price, p.original_price ?? null, categoryId,
          p.rating, p.reviews_count, p.stock_count > 0, p.stock_count,
          [p.image], p.features, p.tag ?? null,
          `BZ-DEMO-${shopDef.category_slug.slice(0, 3).toUpperCase()}-${i + 1}`,
          p.brand ?? null,
          JSON.stringify({ homeDelivery: true, storePickup: true, cod: true, returns: true }),
          Boolean(p.is_featured), Boolean(p.is_deal ?? false),
        ]
      );
      added++;
    }
    productsCreated += added;
    productsExisting += skipped;
    perShop.push({ shop: shopDef.name, products_added: added, products_existing: skipped });
  }

  for (const key of ['products:trending:all', 'products:deals:all:20', 'products:deals:all:10']) {
    try { await cacheDel(key); } catch { /* redis optional */ }
  }

  return {
    demo_seller_email: DEMO_SELLER_EMAIL,
    demo_seller_password: 'DemoSeller@123',
    shops_created: shopsCreated,
    shops_existing: shopsExisting,
    products_created: productsCreated,
    products_existing: productsExisting,
    total_catalog_products: DEMO_PRODUCT_COUNT,
    per_shop: perShop,
  };
}
