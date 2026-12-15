'use client';

import React, { Suspense, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import Navbar from '@/components/navbar/Navbar';
import ShopProfileView from '@/components/shop-profile/ShopProfileView';
import ShopFooter from '@/components/shop-profile/ShopFooter';
import CartDrawer, { CartDrawerItem } from '@/components/modals/CartDrawer';
import OrdersModal from '@/components/modals/OrdersModal';
import SellerModal from '@/components/modals/SellerModal';
import { ShopCatalogProduct } from '@/components/shop-profile/ShopProductCard';
import { useMarketplaceCart } from '@/lib/hooks/useCart';

function ShopProfileContent() {
  const router = useRouter();
  const params = useParams<{ id?: string }>();
  const searchParams = useSearchParams();
  const shopId = params?.id || searchParams.get('id') || undefined;
  const cart = useMarketplaceCart();

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isOrdersOpen, setIsOrdersOpen] = useState(false);
  const [isSellerOpen, setIsSellerOpen] = useState(false);

  const drawerItems: CartDrawerItem[] = cart.items.map((item) => ({
    id: item.product_id,
    name: item.name,
    seller: item.shop_name,
    price: Number(item.price),
    originalPrice: item.original_price ? Number(item.original_price) : undefined,
    quantity: item.quantity,
    image:
      item.image ||
      'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=400&q=80',
  }));

  const handleAddToCart = async (
    product: ShopCatalogProduct & { shopId?: string; shopName?: string }
  ) => {
    await cart.addItem({
      product_id: product.id,
      quantity: 1,
      name: product.name,
      price: product.price,
      original_price: product.originalPrice,
      image: product.image,
      shop_name: product.shopName || 'Local Store',
      shop_id: product.shopId,
    });
    setIsCartOpen(true);
  };

  return (
    <div className="min-h-screen bg-[#fcfdfd] text-gray-900 flex flex-col justify-between">
      <Navbar
        cartCount={cart.totalCount}
        onSearch={(q) => router.push(`/search?q=${encodeURIComponent(q)}`)}
        onOpenCart={() => setIsCartOpen(true)}
        onOpenOrders={() => setIsOrdersOpen(true)}
        onOpenMessages={() => router.push('/messages')}
        onOpenSellerModal={() => setIsSellerOpen(true)}
      />

      <main className="flex-1">
        <ShopProfileView shopId={shopId} onAddToCart={handleAddToCart} />
      </main>

      <ShopFooter />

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
      <SellerModal isOpen={isSellerOpen} onClose={() => setIsSellerOpen(false)} />
    </div>
  );
}

export default function ShopProfilePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#fcfdfd] text-sm text-gray-500">
          Loading store profile...
        </div>
      }
    >
      <ShopProfileContent />
    </Suspense>
  );
}
