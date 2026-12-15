'use client';

import React, { useState } from 'react';
import Navbar from '@/components/navbar/Navbar';
import Footer from '@/components/footer/Footer';
import CartDrawer, { CartDrawerItem } from '@/components/modals/CartDrawer';
import OrdersModal from '@/components/modals/OrdersModal';
import SellerModal from '@/components/modals/SellerModal';
import DealsPageView from '@/components/deals/DealsPageView';
import { useRouter } from 'next/navigation';
import { useMarketplaceCart } from '@/lib/hooks/useCart';

export default function DealsPage() {
  const router = useRouter();
  const cart = useMarketplaceCart();

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isOrdersOpen, setIsOrdersOpen] = useState(false);
  const [isSellerOpen, setIsSellerOpen] = useState(false);

  const drawerItems: CartDrawerItem[] = cart.items.map((item) => ({
    id: item.product_id,
    name: item.name,
    price: Number(item.price),
    originalPrice: item.original_price ? Number(item.original_price) : undefined,
    quantity: item.quantity,
    image:
      item.image ||
      'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=400&q=80',
    seller: item.shop_name,
  }));

  const handleAddToCart = async (item: CartDrawerItem) => {
    await cart.addItem({
      product_id: item.id,
      quantity: 1,
      name: item.name,
      price: item.price,
      original_price: item.originalPrice,
      image: item.image,
      shop_name: item.seller,
    });
    setIsCartOpen(true);
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] flex flex-col text-slate-900 antialiased">
      <Navbar
        cartCount={cart.totalCount}
        onSearch={(q) => router.push(`/search?q=${encodeURIComponent(q)}`)}
        onOpenCart={() => setIsCartOpen(true)}
        onOpenOrders={() => setIsOrdersOpen(true)}
        onOpenMessages={() => router.push('/messages')}
        onOpenSellerModal={() => setIsSellerOpen(true)}
      />

      <main className="flex-1">
        <DealsPageView onAddToCart={handleAddToCart} />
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
