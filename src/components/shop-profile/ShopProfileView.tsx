'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ShoppingBag, Store, SlidersHorizontal, ChevronRight } from 'lucide-react';
import ShopProfileHeader from './ShopProfileHeader';
import ShopTabsNav, { ShopTabType } from './ShopTabsNav';
import ShopPromoBanner from './ShopPromoBanner';
import ShopCategorySidebar from './ShopCategorySidebar';
import ShopInfoCard from './ShopInfoCard';
import ShopProductGrid from './ShopProductGrid';
import ShopOffersView from './ShopOffersView';
import ShopAboutView from './ShopAboutView';
import ShopReviewsView from './ShopReviewsView';
import { ShopCatalogProduct } from './ShopProductCard';
import { useShop, useShopProducts, useShopReviews, useShops } from '@/lib/hooks/useShops';

const MOBILE_CATEGORIES = [
  { id: 'all', label: 'All', icon: ShoppingBag },
  { id: 'electronics', label: 'Electronics', icon: Store },
  { id: 'fashion', label: 'Fashion', icon: ShoppingBag },
  { id: 'grocery', label: 'Grocery', icon: Store },
  { id: 'home', label: 'Home', icon: SlidersHorizontal },
  { id: 'health', label: 'Health', icon: SlidersHorizontal },
  { id: 'sports', label: 'Sports', icon: Store },
];

interface ShopProfileViewProps {
  shopId?: string;
  onAddToCart?: (product: ShopCatalogProduct & { shopId?: string; shopName?: string }) => void;
  className?: string;
}

export default function ShopProfileView({
  shopId,
  onAddToCart,
  className = '',
}: ShopProfileViewProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<ShopTabType>('products');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const { data: shopsList, isLoading: shopsLoading } = useShops({ limit: 1 });
  const resolvedShopId = shopId || shopsList?.shops?.[0]?.id || '';

  const { data: shop, isLoading: shopLoading } = useShop(resolvedShopId);
  const { data: shopProductsData } = useShopProducts(resolvedShopId);
  const { data: shopReviewsData } = useShopReviews(resolvedShopId);

  const mappedProducts: ShopCatalogProduct[] = useMemo(() => {
    if (!shopProductsData?.products || shopProductsData.products.length === 0) return [];
    return shopProductsData.products.map((p) => {
      const orig = p.original_price ? Number(p.original_price) : undefined;
      const pct = orig && orig > p.price ? Math.round(((orig - p.price) / orig) * 100) : 0;
      return {
        id: p.id,
        name: p.name,
        category: p.category_slug || p.category_name?.toLowerCase() || 'general',
        price: Number(p.price),
        originalPrice: orig,
        discountPercentage: pct > 0 ? `-${pct}%` : undefined,
        badge:
          pct > 0
            ? { text: `-${pct}%`, variant: 'discount' as const }
            : p.stock_count > 0 && p.stock_count <= 3
            ? { text: `Only ${p.stock_count} left`, variant: 'stock' as const }
            : undefined,
        rating: Number(p.rating) || 0,
        reviewsCount: Number(p.reviews_count) || 0,
        image: p.images?.[0] || undefined,
        bgColor: '#edf5f0',
      };
    });
  }, [shopProductsData]);

  const shopCategories = useMemo(() => {
    const counts = new Map<string, { name: string; count: number }>();
    for (const p of mappedProducts) {
      const key = p.category || 'general';
      const current = counts.get(key) ?? {
        name: key.charAt(0).toUpperCase() + key.slice(1),
        count: 0,
      };
      current.count += 1;
      counts.set(key, current);
    }
    return [
      { id: 'all', name: 'All', count: mappedProducts.length },
      ...Array.from(counts.entries()).map(([id, info]) => ({
        id,
        name: info.name,
        count: info.count,
      })),
    ];
  }, [mappedProducts]);

  const avatarInitials = (shop?.name || 'BZ')
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const renderTabContent = () => {
    switch (activeTab) {
      case 'products':
        return (
          <ShopProductGrid
            products={mappedProducts}
            selectedCategory={selectedCategory}
            onAddToCart={(prod) =>
              onAddToCart?.({
                ...prod,
                shopId: shop?.id || resolvedShopId,
                shopName: shop?.name || 'Local Store',
              })
            }
          />
        );
      case 'offers':
        return <ShopOffersView offers={shop?.offers} />;
      case 'about':
        return (
          <div className="space-y-5">
            <ShopAboutView
              shopName={shop?.name}
              description={shop?.description}
              location={shop?.address ? `${shop.address}, ${shop.city || 'Mumbai'}` : undefined}
            />
            <div className="lg:hidden">
              <ShopInfoCard
                monSatTimings={
                  shop?.open_time && shop?.close_time
                    ? `${shop.open_time.slice(0, 5)} – ${shop.close_time.slice(0, 5)}`
                    : undefined
                }
                gstin={shop?.gstin}
              />
            </div>
          </div>
        );
      case 'reviews':
        return (
          <ShopReviewsView
            rating={Number(shop?.rating) || 0}
            reviewsCount={Number(shop?.reviews_count) || 0}
            reviews={shopReviewsData?.reviews}
          />
        );
      default:
        return null;
    }
  };

  if (!shopLoading && !shopsLoading && !resolvedShopId) {
    return (
      <main className={`mx-auto w-full max-w-[1440px] px-4 py-16 text-center ${className}`}>
        <div className="mx-auto max-w-md rounded-3xl border border-gray-200 bg-white p-8 space-y-2">
          <h2 className="text-lg font-black text-gray-950">No shops available yet</h2>
          <p className="text-xs text-gray-500">
            Approved stores registered through Bazaario will appear here.
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className={`relative mx-auto w-full max-w-[1440px] px-3 py-4 sm:px-6 sm:py-6 lg:px-8 lg:py-7 2xl:px-12 ${className}`}>
      <div className="space-y-5 sm:space-y-6">
        <section aria-label="Shop profile">
          <ShopProfileHeader
            shopName={shop?.name || (shopLoading ? 'Loading...' : 'Shop')}
            avatarText={avatarInitials}
            isVerified={shop?.status === 'approved'}
            address={shop?.address ? `${shop.address}${shop.city ? `, ${shop.city}` : ''}` : ''}
            distance={shop?.distance_label || ''}
            rating={Number(shop?.rating) || 0}
            reviewsCount={`${shop?.reviews_count ?? 0} reviews`}
            productsCount={mappedProducts.length}
            coverImage={shop?.photo_url}
            openStatusText={
              shop?.open_time && shop?.close_time
                ? `Open · ${shop.open_time.slice(0, 5)} – ${shop.close_time.slice(0, 5)}`
                : shop?.close_time
                ? `Open · till ${shop.close_time.slice(0, 5)}`
                : ''
            }
            onChat={() =>
              router.push(
                resolvedShopId ? `/messages?shopId=${encodeURIComponent(resolvedShopId)}` : '/messages'
              )
            }
          />
        </section>

        <section
          aria-label="Shop sections"
          className="relative z-20 -mx-3 bg-white/95 px-3 backdrop-blur-xl sm:mx-0 sm:rounded-xl sm:px-0"
        >
          <ShopTabsNav
            activeTab={activeTab}
            productsCount={mappedProducts.length}
            offersCount={shop?.offers?.length ?? 0}
            reviewsCount={String(shop?.reviews_count ?? 0)}
            onTabChange={setActiveTab}
          />
        </section>

        {shop?.offers && shop.offers.length > 0 && (
          <section aria-label="Shop promotions">
            <ShopPromoBanner
              title={shop.offers[0].title}
              description={
                shop.offers[0].discount_type === 'percent'
                  ? `${shop.offers[0].discount_value}% off (min ₹${shop.offers[0].min_order}) - Code`
                  : `₹${shop.offers[0].discount_value} off (min ₹${shop.offers[0].min_order}) - Code`
              }
              code={shop.offers[0].code}
            />
          </section>
        )}

        {activeTab === 'products' && (
          <section aria-label="Product categories" className="lg:hidden">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-extrabold tracking-tight text-slate-900">Browse Categories</h2>
                <p className="mt-0.5 text-[11px] text-slate-400">Find products by category</p>
              </div>
              <span className="flex items-center gap-1 text-[11px] font-semibold text-slate-400">
                Swipe <ChevronRight size={13} />
              </span>
            </div>
            <div className="-mx-3 flex snap-x snap-mandatory items-center gap-2 overflow-x-auto px-3 pb-2 scrollbar-hide">
              {MOBILE_CATEGORIES.map((category) => {
                const isActive = selectedCategory === category.id;
                const Icon = category.icon;
                return (
                  <button
                    key={category.id}
                    type="button"
                    onClick={() => setSelectedCategory(category.id)}
                    aria-pressed={isActive}
                    className={`group flex shrink-0 snap-start items-center gap-2 rounded-full border px-4 py-2.5 text-xs font-bold transition-all duration-200 ${
                      isActive
                        ? 'border-emerald-600 bg-emerald-600 text-white shadow-md shadow-emerald-600/20'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-emerald-300 hover:bg-emerald-50'
                    }`}
                  >
                    <Icon size={14} strokeWidth={2.2} />
                    {category.label}
                  </button>
                );
              })}
            </div>
          </section>
        )}

        <section aria-label="Shop content" className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-7">
          <aside className="hidden lg:flex flex-col gap-5 lg:sticky lg:top-5">
            {activeTab === 'products' && (
              <ShopCategorySidebar
                categories={shopCategories}
                selectedCategoryId={selectedCategory}
                onSelectCategory={setSelectedCategory}
              />
            )}
            <ShopInfoCard
              monSatTimings={
                shop?.open_time && shop?.close_time
                  ? `${shop.open_time.slice(0, 5)} – ${shop.close_time.slice(0, 5)}`
                  : undefined
              }
              gstin={shop?.gstin}
            />
          </aside>

          <div className="min-w-0 w-full" key={activeTab}>
            <div className="min-w-0">{renderTabContent()}</div>
          </div>
        </section>
      </div>
    </main>
  );
}
