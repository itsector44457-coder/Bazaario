'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/navbar/Navbar';
import Footer from '@/components/footer/Footer';
import CartDrawer, { CartDrawerItem } from '@/components/modals/CartDrawer';
import OrdersModal from '@/components/modals/OrdersModal';
import SellerModal from '@/components/modals/SellerModal';
import LocalMarketplaceView from '@/components/local/LocalMarketplaceView';
import { useMarketplaceCart } from '@/lib/hooks/useCart';

export default function LocalMarketplacePage() {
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
    image: item.image || undefined,
    seller: item.shop_name,
  }));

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
        <LocalMarketplaceView
          onAddToCart={async (product) => {
            await cart.addItem({
              product_id: product.id,
              quantity: 1,
              name: product.name,
              price: product.price,
              original_price: product.originalPrice,
              image: product.image,
              shop_name: product.storeName,
              shop_id: product.shopId,
            });
            setIsCartOpen(true);
          }}
        />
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
      <SellerModal isOpen={isSellerOpen} onClose={() => setIsSellerOpen(false)} />
    </div>
  );
}
