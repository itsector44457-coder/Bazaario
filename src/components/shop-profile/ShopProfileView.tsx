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

  const { data: shopsList } = useShops({ limit: 1 });
  const resolvedShopId = shopId || shopsList?.shops?.[0]?.id || '';

  const { data: shop } = useShop(resolvedShopId);
  const { data: shopProductsData } = useShopProducts(resolvedShopId);
  const { data: shopReviewsData } = useShopReviews(resolvedShopId);

  const mappedProducts: ShopCatalogProduct[] | undefined = useMemo(() => {
    if (!shopProductsData?.products || shopProductsData.products.length === 0) return undefined;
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
        rating: Number(p.rating) || 4.6,
        reviewsCount: Number(p.reviews_count) || 0,
        image:
          p.images?.[0] ||
          'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=600&q=80',
        bgColor: '#edf5f0',
      };
    });
  }, [shopProductsData]);

  const avatarInitials = (shop?.name || 'SE')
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
            rating={Number(shop?.rating) || 4.7}
            reviewsCount={Number(shop?.reviews_count) || 0}
            reviews={shopReviewsData?.reviews}
          />
        );
      default:
        return null;
    }
  };

  return (
    <main className={`relative mx-auto w-full max-w-[1440px] px-3 py-4 sm:px-6 sm:py-6 lg:px-8 lg:py-7 2xl:px-12 ${className}`}>
      <div className="space-y-5 sm:space-y-6">
        <section aria-label="Shop profile">
          <ShopProfileHeader
            shopName={shop?.name || 'Sharma Electronics'}
            avatarText={avatarInitials}
            isVerified={shop?.status === 'approved'}
            address={shop?.address ? `${shop.address}, ${shop.city || 'Mumbai'}` : undefined}
            distance={shop?.distance_label || '1.2 km'}
            rating={Number(shop?.rating) || 4.7}
            reviewsCount={`${shop?.reviews_count ?? 342} reviews`}
            productsCount={mappedProducts?.length ?? shop?.products_count ?? 12}
            coverImage={shop?.photo_url}
            openStatusText={
              shop?.close_time ? `Open · till ${shop.close_time.slice(0, 5)}` : 'Open · till 9:30 PM'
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
            productsCount={mappedProducts?.length ?? shop?.products_count ?? 12}
            offersCount={shop?.offers?.length ?? 3}
            reviewsCount={String(shop?.reviews_count ?? 342)}
            onTabChange={setActiveTab}
          />
        </section>

        <section aria-label="Shop promotions">
          <ShopPromoBanner />
        </section>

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
