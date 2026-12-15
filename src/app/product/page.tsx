'use client';

import React, { Suspense, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import Navbar from '@/components/navbar/Navbar';
import ProductDetailView from '@/components/product-detail/ProductDetailView';
import ProductDetailFooter from '@/components/product-detail/ProductDetailFooter';
import CartDrawer, { CartDrawerItem } from '@/components/modals/CartDrawer';
import OrdersModal from '@/components/modals/OrdersModal';
import SellerModal from '@/components/modals/SellerModal';
import { useMarketplaceCart } from '@/lib/hooks/useCart';

function ProductDetailContent() {
  const router = useRouter();
  const params = useParams<{ id?: string }>();
  const searchParams = useSearchParams();
  const productId = params?.id || searchParams.get('id') || undefined;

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

  const handleAddToCart = async (product: {
    id: string;
    name: string;
    price: number;
    originalPrice?: number;
    quantity: number;
    image?: string;
    shopName?: string;
    shopId?: string;
  }) => {
    await cart.addItem({
      product_id: product.id,
      quantity: product.quantity,
      name: product.name,
      price: product.price,
      original_price: product.originalPrice,
      image: product.image,
      shop_name: product.shopName,
      shop_id: product.shopId,
    });
    setIsCartOpen(true);
  };

  const handleBuyNow = async (product: {
    id: string;
    name: string;
    price: number;
    originalPrice?: number;
    quantity: number;
    image?: string;
    shopName?: string;
    shopId?: string;
  }) => {
    await cart.addItem({
      product_id: product.id,
      quantity: product.quantity,
      name: product.name,
      price: product.price,
      original_price: product.originalPrice,
      image: product.image,
      shop_name: product.shopName,
      shop_id: product.shopId,
    });
    router.push('/checkout');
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
        <ProductDetailView
          productId={productId}
          onAddToCart={handleAddToCart}
          onBuyNow={handleBuyNow}
          onSelectMoreProduct={(prod) => router.push(`/product?id=${encodeURIComponent(prod.id)}`)}
        />
      </main>

      <ProductDetailFooter onOpenSellerModal={() => setIsSellerOpen(true)} />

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

export default function ProductDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#fcfdfd] text-sm text-gray-500">
          Loading product...
        </div>
      }
    >
      <ProductDetailContent />
    </Suspense>
  );
}
