'use client';

import React, { useMemo, useState } from 'react';
import { X } from 'lucide-react';
import Navbar from '@/components/navbar/Navbar';
import HeroSection from '@/components/hero/HeroSection';
import CategoryIconBar from '@/components/categories/CategoryIconBar';
import CategoryDrawer, { FloatingCategoryButton } from '@/components/categories/CategoryDrawer';
import PopularShops from '@/components/shops/PopularShops';
import LocationScopeTabs from '@/components/location/LocationScopeTabs';
import FilterSidebar, { EMPTY_FILTERS, FilterState } from '@/components/filters/FilterSidebar';
import ActiveFiltersBar, { ActiveFilterItem } from '@/components/search/ActiveFiltersBar';
import TrendingProductsGrid from '@/components/products/TrendingProductsGrid';
import DealsOfDay from '@/components/deals/DealsOfDay';
import BusinessCtaBanner from '@/components/banners/BusinessCtaBanner';
import MarketplaceShowcase from '@/components/banners/MarketplaceShowcase';
import Footer from '@/components/footer/Footer';
import CartDrawer, { CartDrawerItem } from '@/components/modals/CartDrawer';
import OrdersModal from '@/components/modals/OrdersModal';
import SellerModal from '@/components/modals/SellerModal';
import StartupPopup from '@/components/modals/StartupPopup';
import JsonLd from '@/components/seo/JsonLd';
import { organizationSchema, websiteSchema } from '@/lib/seo/schema';
import { useRouter } from 'next/navigation';
import { useMarketplaceCart } from '@/lib/hooks/useCart';
import { useLocationStore } from '@/lib/store/locationStore';

const ORGANIZATION_SCHEMA = organizationSchema();
const WEBSITE_SCHEMA = websiteSchema();

export default function HomePage() {
  const router = useRouter();
  const cart = useMarketplaceCart();
  const { location, setLocation, setScope } = useLocationStore();

  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filters, setFilters] = useState<FilterState>({ ...EMPTY_FILTERS });
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isOrdersOpen, setIsOrdersOpen] = useState(false);
  const [isSellerOpen, setIsSellerOpen] = useState(false);
  const [isCategoryMenuOpen, setIsCategoryMenuOpen] = useState(false);

  const drawerItems: CartDrawerItem[] = cart.items.map((item) => ({
    id: item.product_id,
    name: item.name,
    price: Number(item.price),
    originalPrice: item.original_price ? Number(item.original_price) : undefined,
    quantity: item.quantity,
    image: item.image,
    seller: item.shop_name,
  }));

  const handleAdd = async (item: {
    id: string;
    name: string;
    price: number;
    originalPrice?: number;
    image?: string;
    seller?: string;
    shop_id?: string;
  }) => {
    await cart.addItem({
      product_id: item.id,
      quantity: 1,
      name: item.name,
      price: item.price,
      original_price: item.originalPrice,
      image: item.image,
      shop_name: item.seller,
      shop_id: item.shop_id,
    });
    setIsCartOpen(true);
  };

  const applyFilterState = (next: FilterState) => {
    setFilters(next);
    setSelectedCategory(next.category || 'all');
  };

  const activeFilterChips: ActiveFilterItem[] = useMemo(() => {
    const chips: ActiveFilterItem[] = [];
    if (selectedCategory && selectedCategory !== 'all') {
      chips.push({ id: 'category', label: `Category: ${selectedCategory}` });
    }
    for (const brand of filters.brands) {
      chips.push({ id: `brand:${brand}`, label: `Brand: ${brand}` });
    }
    if (filters.minPrice !== undefined) {
      chips.push({ id: 'minPrice', label: `From ₹${filters.minPrice}` });
    }
    if (filters.maxPrice !== undefined) {
      chips.push({ id: 'maxPrice', label: `Under ₹${filters.maxPrice}` });
    }
    if (filters.minRating > 0) {
      chips.push({ id: 'minRating', label: `${filters.minRating}★ & above` });
    }
    if (filters.dealsOnly) chips.push({ id: 'dealsOnly', label: 'Deals only' });
    if (filters.inStockOnly) chips.push({ id: 'inStockOnly', label: 'In stock' });
    if (filters.homeDelivery) chips.push({ id: 'homeDelivery', label: 'Home delivery' });
    if (filters.storePickup) chips.push({ id: 'storePickup', label: 'Store pickup' });
    if (filters.cod) chips.push({ id: 'cod', label: 'Cash on delivery' });
    if (filters.openNow) chips.push({ id: 'openNow', label: 'Open now' });
    if (filters.verifiedOnly) chips.push({ id: 'verifiedOnly', label: 'Verified shops' });
    return chips;
  }, [selectedCategory, filters]);

  const handleRemoveFilter = (id: string) => {
    if (id === 'category') {
      setSelectedCategory('all');
      setFilters((prev) => ({ ...prev, category: 'all' }));
      return;
    }
    if (id.startsWith('brand:')) {
      const brandName = id.slice(6);
      setFilters((prev) => ({ ...prev, brands: prev.brands.filter((b) => b !== brandName) }));
      return;
    }
    setFilters((prev) => ({
      ...prev,
      ...(id === 'minPrice' ? { minPrice: undefined } : {}),
      ...(id === 'maxPrice' ? { maxPrice: undefined } : {}),
      ...(id === 'minRating' ? { minRating: 0 } : {}),
      ...(id === 'dealsOnly' ? { dealsOnly: false } : {}),
      ...(id === 'inStockOnly' ? { inStockOnly: false } : {}),
      ...(id === 'homeDelivery' ? { homeDelivery: false } : {}),
      ...(id === 'storePickup' ? { storePickup: false } : {}),
      ...(id === 'cod' ? { cod: false } : {}),
      ...(id === 'openNow' ? { openNow: false } : {}),
      ...(id === 'verifiedOnly' ? { verifiedOnly: false } : {}),
    }));
  };

  const handleClearAllFilters = () => {
    setSelectedCategory('all');
    setFilters({ ...EMPTY_FILTERS });
  };

  const handleSelectCategory = (catId: string) => {
    setIsCategoryMenuOpen(false);
    if (catId === 'more') {
      router.push('/search');
    } else {
      setSelectedCategory(catId);
      setFilters((prev) => ({ ...prev, category: catId }));
      router.push(`/search?category=${encodeURIComponent(catId)}`);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] flex flex-col font-sans text-slate-900 antialiased pb-16 md:pb-0">
      <JsonLd data={ORGANIZATION_SCHEMA} />
      <JsonLd data={WEBSITE_SCHEMA} />

      <Navbar
        cartCount={cart.totalCount}
        currentLocation={location}
        onLocationChange={setLocation}
        selectedCategory={selectedCategory}
        onSelectCategory={(catId) => {
          setSelectedCategory(catId);
          setFilters((prev) => ({ ...prev, category: catId }));
        }}
        onSearch={(query) => {
          setSearchQuery(query);
          if (query.trim()) {
            router.push(`/search?q=${encodeURIComponent(query)}`);
          }
        }}
        onOpenCart={() => setIsCartOpen(true)}
        onOpenOrders={() => setIsOrdersOpen(true)}
        onOpenMessages={() => router.push('/messages')}
        onOpenSellerModal={() => setIsSellerOpen(true)}
        onOpenCategories={() => setIsCategoryMenuOpen(true)}
      />

      <main className="flex-1 max-w-[1720px] mx-auto px-3 sm:px-6 lg:px-8 2xl:px-12 py-4 sm:py-6 w-full space-y-5 sm:space-y-8">
        <HeroSection
          onExploreDeals={() => router.push('/deals')}
          onNearbyShops={() => { setScope('nearby'); document.getElementById('location-scope-tabs')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }}
          onShopGroceries={() => router.push('/search?category=grocery')}
          onRegisterShop={() => setIsSellerOpen(true)}
        />

        {/* Mobile par categories sticky patti me nahi — hamburger menu + floating button se khulti hain */}
        <CategoryIconBar
          activeCategoryId={selectedCategory}
          onSelectCategory={handleSelectCategory}
          className="hidden sm:block"
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-7 items-start">
          <div className="hidden lg:block lg:col-span-3 2xl:col-span-2">
            <FilterSidebar
              initialFilters={{ ...filters, category: selectedCategory }}
              onApplyFilters={applyFilterState}
            />
          </div>

          <div className="col-span-full lg:col-span-9 2xl:col-span-10 space-y-6 sm:space-y-8">
            <LocationScopeTabs />

            <PopularShops
              onSelectShop={(shop) => router.push(`/shop/${encodeURIComponent(shop.id)}`)}
              onViewAllShops={() => router.push('/search?q=shops')}
            />

            {activeFilterChips.length > 0 && (
              <ActiveFiltersBar
                filters={activeFilterChips}
                onRemoveFilter={handleRemoveFilter}
                onClearAll={handleClearAllFilters}
              />
            )}

            <TrendingProductsGrid
              activeCategoryId={selectedCategory}
              searchQuery={searchQuery}
              brands={filters.brands}
              minPrice={filters.minPrice}
              maxPrice={filters.maxPrice}
              minRating={filters.minRating}
              dealsOnly={filters.dealsOnly}
              inStockOnly={filters.inStockOnly}
              openNow={filters.openNow}
              homeDelivery={filters.homeDelivery}
              storePickup={filters.storePickup}
              cod={filters.cod}
              verifiedOnly={filters.verifiedOnly}
              activeFilterCount={activeFilterChips.length}
              onOpenFilters={() => setMobileFilterOpen(true)}
              onAddToCart={(product) => {
                void handleAdd({
                  id: product.id,
                  name: product.name,
                  price: product.price,
                  originalPrice: product.originalPrice,
                  image: product.image,
                  seller: product.storeName,
                  shop_id: product.shopId,
                });
              }}
            />

            <DealsOfDay
              onSelectDeal={(deal) => {
                void handleAdd({
                  id: deal.id,
                  name: deal.name,
                  price: deal.price,
                  originalPrice: deal.originalPrice,
                  image: deal.image,
                  seller: deal.storeName,
                });
              }}
              onSeeAll={() => router.push('/deals')}
            />

            <MarketplaceShowcase />

            <BusinessCtaBanner onRegisterShop={() => setIsSellerOpen(true)} />
          </div>
        </div>
      </main>

      <Footer
        onOpenOrders={() => setIsOrdersOpen(true)}
        onOpenMessages={() => router.push('/messages')}
        onRegisterShop={() => setIsSellerOpen(true)}
      />

      {/* Mobile Filters Drawer */}
      {mobileFilterOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setMobileFilterOpen(false)}
          />
          <div className="absolute right-0 top-0 bottom-0 w-80 max-w-[92vw] bg-[#f8fafc] flex flex-col shadow-2xl">
            <div className="flex items-center justify-between px-4 py-3 bg-white border-b border-gray-100 shrink-0">
              <span className="text-sm font-extrabold text-gray-900">Filter Products</span>
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                aria-label="Close filters"
                className="p-1.5 rounded-xl hover:bg-gray-100 transition"
              >
                <X className="w-5 h-5 text-gray-600" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              <FilterSidebar
                initialFilters={{ ...filters, category: selectedCategory }}
                onApplyFilters={(next) => {
                  applyFilterState(next);
                  setMobileFilterOpen(false);
                }}
              />
            </div>
          </div>
        </div>
      )}

      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        items={drawerItems}
        onUpdateQuantity={(id, qty) => void cart.updateQuantity(id, qty)}
        onRemoveItem={(id) => void cart.removeItem(id)}
        onCheckout={() => {
          setIsCartOpen(false);
          router.push('/cart');
        }}
      />

      <FloatingCategoryButton
        onClick={() => setIsCategoryMenuOpen(true)}
        activeCategoryId={selectedCategory}
      />
      <CategoryDrawer
        isOpen={isCategoryMenuOpen}
        onClose={() => setIsCategoryMenuOpen(false)}
        activeCategoryId={selectedCategory}
        onSelectCategory={handleSelectCategory}
      />

      <OrdersModal isOpen={isOrdersOpen} onClose={() => setIsOrdersOpen(false)} />
      <SellerModal
        isOpen={isSellerOpen}
        onClose={() => setIsSellerOpen(false)}
        onProductCreated={() => {}}
      />
      <StartupPopup />
    </div>
  );
}
