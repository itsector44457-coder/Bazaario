'use client';

import React, { useState } from 'react';
import Navbar from '@/components/navbar/Navbar';
import HeroSection from '@/components/hero/HeroSection';
import CategoryIconBar from '@/components/categories/CategoryIconBar';
import PopularShops from '@/components/shops/PopularShops';
import FilterSidebar, { FilterState } from '@/components/filters/FilterSidebar';
import TrendingProductsGrid from '@/components/products/TrendingProductsGrid';
import DealsOfDay from '@/components/deals/DealsOfDay';
import BusinessCtaBanner from '@/components/banners/BusinessCtaBanner';
import MarketplaceShowcase from '@/components/banners/MarketplaceShowcase';
import Footer from '@/components/footer/Footer';
import CartDrawer, { CartDrawerItem } from '@/components/modals/CartDrawer';
import OrdersModal from '@/components/modals/OrdersModal';
import SellerModal from '@/components/modals/SellerModal';
import JsonLd from '@/components/seo/JsonLd';
import { useRouter } from 'next/navigation';
import { useMarketplaceCart } from '@/lib/hooks/useCart';
import { useLocationStore } from '@/lib/store/locationStore';

const ORGANIZATION_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'Bazaario',
  url: 'https://bazaario.online',
  logo: 'https://bazaario.online/Images/logo-cropped.png',
  description:
    "Mumbai's hyperlocal marketplace — shop from local stores near you with fast delivery and real-time tracking.",
  sameAs: ['https://twitter.com/bazaario'],
  contactPoint: {
    '@type': 'ContactPoint',
    contactType: 'customer support',
    email: 'connect@bazaario.online',
    availableLanguage: ['English', 'Hindi'],
  },
};

const WEBSITE_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: 'Bazaario',
  url: 'https://bazaario.online',
  potentialAction: {
    '@type': 'SearchAction',
    target: {
      '@type': 'EntryPoint',
      urlTemplate: 'https://bazaario.online/search?q={search_term_string}',
    },
    'query-input': 'required name=search_term_string',
  },
};

export default function HomePage() {
  const router = useRouter();
  const cart = useMarketplaceCart();
  const { location, setLocation } = useLocationStore();

  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sidebarFilters, setSidebarFilters] = useState<Partial<FilterState>>({});

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isOrdersOpen, setIsOrdersOpen] = useState(false);
  const [isSellerOpen, setIsSellerOpen] = useState(false);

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

  return (
    <div className="min-h-screen bg-[#f8fafc] flex flex-col font-sans text-slate-900 antialiased">
      <JsonLd data={ORGANIZATION_SCHEMA} />
      <JsonLd data={WEBSITE_SCHEMA} />

      <Navbar
        cartCount={cart.totalCount}
        currentLocation={location}
        onLocationChange={setLocation}
        selectedCategory={selectedCategory}
        onSelectCategory={(catId) => setSelectedCategory(catId)}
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
      />

      <main className="flex-1 max-w-[1720px] mx-auto px-4 sm:px-6 lg:px-8 2xl:px-12 py-6 w-full space-y-6 sm:space-y-8">
        <HeroSection
          onExploreDeals={() => router.push('/deals')}
          onNearbyShops={() => router.push('/search?q=nearby')}
          onShopGroceries={() => router.push('/search?category=grocery')}
          onRegisterShop={() => setIsSellerOpen(true)}
        />

        <CategoryIconBar
          activeCategoryId={selectedCategory}
          onSelectCategory={(catId) => {
            if (catId === 'more') {
              router.push('/search');
            } else {
              setSelectedCategory(catId);
              router.push(`/search?category=${encodeURIComponent(catId)}`);
            }
          }}
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-7 items-start">
          <div className="hidden lg:block lg:col-span-3 2xl:col-span-2">
            <FilterSidebar
              onApplyFilters={(filters) => {
                setSelectedCategory(filters.category);
                setSidebarFilters(filters);
              }}
            />
          </div>

          <div className="col-span-full lg:col-span-9 2xl:col-span-10 space-y-8">
            <PopularShops
              onSelectShop={(shop) => router.push(`/shop?id=${encodeURIComponent(shop.id)}`)}
              onViewAllShops={() => router.push('/search?q=shops')}
            />

            <TrendingProductsGrid
              activeCategoryId={selectedCategory}
              searchQuery={searchQuery}
              maxPrice={sidebarFilters.maxPrice}
              minRating={sidebarFilters.minRating}
              homeDelivery={sidebarFilters.homeDelivery}
              storePickup={sidebarFilters.storePickup}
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

            <MarketplaceShowcase onExplore={() => router.push('/search')} />

            <BusinessCtaBanner onRegisterShop={() => setIsSellerOpen(true)} />
          </div>
        </div>
      </main>

      <Footer
        onOpenOrders={() => setIsOrdersOpen(true)}
        onOpenMessages={() => router.push('/messages')}
        onRegisterShop={() => setIsSellerOpen(true)}
      />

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

      <OrdersModal isOpen={isOrdersOpen} onClose={() => setIsOrdersOpen(false)} />
      <SellerModal
        isOpen={isSellerOpen}
        onClose={() => setIsSellerOpen(false)}
        onProductCreated={() => {}}
      />
    </div>
  );
}
