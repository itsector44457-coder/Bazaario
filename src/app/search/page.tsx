'use client';

import React, { useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Navbar from '@/components/navbar/Navbar';
import SearchResultsView from '@/components/search/SearchResultsView';
import SearchFooter from '@/components/search/SearchFooter';
import CartDrawer, { CartDrawerItem } from '@/components/modals/CartDrawer';
import OrdersModal from '@/components/modals/OrdersModal';
import SellerModal from '@/components/modals/SellerModal';
import { SearchProductItem } from '@/components/search/SearchProductCard';
import { useMarketplaceCart } from '@/lib/hooks/useCart';

function SearchPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryParam = searchParams.get('q') || '';
  const categoryParam = searchParams.get('category') || '';
  const cart = useMarketplaceCart();

  const [cartOpen, setCartOpen] = useState(false);
  const [ordersOpen, setOrdersOpen] = useState(false);
  const [sellerModalOpen, setSellerModalOpen] = useState(false);

  const drawerItems: CartDrawerItem[] = cart.items.map((item) => ({
    id: item.product_id,
    name: item.name,
    seller: item.shop_name,
    price: Number(item.price),
    originalPrice: item.original_price ? Number(item.original_price) : undefined,
    quantity: item.quantity,
    image:
      item.image ||
      'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=300&q=80',
  }));

  const handleAddToCart = async (product: SearchProductItem) => {
    await cart.addItem({
      product_id: product.id,
      quantity: 1,
      name: product.name,
      price: product.price,
      original_price: product.originalPrice,
      image: product.image,
      shop_name: product.storeName,
    });
    setCartOpen(true);
  };

  return (
    <div className="min-h-screen bg-[#fcfdfd] text-gray-900 flex flex-col justify-between">
      <Navbar
        initialSearchQuery={queryParam}
        cartCount={cart.totalCount}
        onOpenCart={() => setCartOpen(true)}
        onOpenOrders={() => setOrdersOpen(true)}
        onOpenMessages={() => router.push('/messages')}
        onOpenSellerModal={() => setSellerModalOpen(true)}
      />

      <main className="flex-1">
        <SearchResultsView
          searchQuery={queryParam}
          initialCategory={categoryParam}
          onAddToCart={handleAddToCart}
          onVisitShop={(shopId) => router.push(`/shop?id=${encodeURIComponent(shopId)}`)}
        />
      </main>

      <SearchFooter onOpenSellerModal={() => setSellerModalOpen(true)} />

      <CartDrawer
        isOpen={cartOpen}
        onClose={() => setCartOpen(false)}
        items={drawerItems}
        onUpdateQuantity={(id, qty) => void cart.updateQuantity(id, qty)}
        onRemoveItem={(id) => void cart.removeItem(id)}
        onCheckout={() => {
          setCartOpen(false);
          router.push('/cart');
        }}
      />

      <OrdersModal isOpen={ordersOpen} onClose={() => setOrdersOpen(false)} />
      <SellerModal isOpen={sellerModalOpen} onClose={() => setSellerModalOpen(false)} />
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-gray-50 text-gray-500 font-medium text-sm">
          Loading Bazaario Search...
        </div>
      }
    >
      <SearchPageContent />
    </Suspense>
  );
}
