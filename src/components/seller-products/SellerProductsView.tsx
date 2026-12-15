'use client';
import { useSellerProducts, useBulkUpdateSellerStock } from '@/lib/hooks/useSeller';
import { useCreateProduct, useUpdateProduct, useDeleteProduct } from '@/lib/hooks/useProducts';
import { useAuthStore } from '@/lib/store/authStore';
import type { Product } from '@/lib/api/types';

function mapCategoryToSlug(cat: string): string {
  const lower = cat.toLowerCase();
  if (lower.includes('grocer') || lower.includes('staple')) return 'grocery';
  if (lower.includes('fashion') || lower.includes('apparel') || lower.includes('shoe') || lower.includes('footwear')) return 'fashion';
  if (lower.includes('home') || lower.includes('kitchen')) return 'home';
  if (lower.includes('health') || lower.includes('pharm')) return 'health';
  if (lower.includes('food') || lower.includes('baker')) return 'food';
  if (lower.includes('sport')) return 'sports';
  if (lower.includes('book')) return 'books';
  return 'electronics';
}

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Plus,
  Search,
  ChevronDown,
  X,
} from 'lucide-react';
import SellerProductsTable, { SellerProductItem, ProductStatusType } from './SellerProductsTable';

type FilterTabKey = 'all' | 'active' | 'draft' | 'out_of_stock' | 'under_review';

interface SellerProductsViewProps {
  onOpenAddProduct?: () => void;
  className?: string;
}

export default function SellerProductsView({
  onOpenAddProduct,
  className = '',
}: SellerProductsViewProps) {
  const router = useRouter();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState<FilterTabKey>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All categories');
  const [sortBy, setSortBy] = useState('Recently updated');
  const [currentPage, setCurrentPage] = useState(1);

  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const serverStatus = activeTab === 'all' ? undefined : activeTab;
  const serverSort: Record<string, string> = {
    'Recently updated': 'newest',
    'Price low to high': 'price_asc',
    'Price high to low': 'price_desc',
    Stock: 'stock_asc',
  };
  const {
    data: sellerProductsData,
    isLoading,
    isError,
    error,
    refetch,
  } = useSellerProducts({
    limit: 20,
    page: currentPage,
    status: serverStatus,
    q: searchQuery.trim() || undefined,
    category: selectedCategory === 'All categories' ? undefined : selectedCategory,
    sort: serverSort[sortBy],
  });
  const createProductMutation = useCreateProduct();
  const updateProductMutation = useUpdateProduct();
  const deleteProductMutation = useDeleteProduct();
  const bulkStockMutation = useBulkUpdateSellerStock();
  const [editingProduct, setEditingProduct] = React.useState<SellerProductItem | null>(null);
  const [editForm, setEditForm] = React.useState({
    name: '',
    price: '',
    originalPrice: '',
    stock: '',
  });
  const [apiFeedback, setApiFeedback] = React.useState<string | null>(null);
  const products: SellerProductItem[] = React.useMemo(() => {
    if (!isAuthenticated || !sellerProductsData) return [];
    return sellerProductsData.products.map((p: Product) => {
      const stock = Number(p.stock_count ?? 0);
      const isActive = p.is_active;
      const status: ProductStatusType =
        (p.status as ProductStatusType) ||
        (stock <= 0 ? 'out_of_stock' : stock <= 3 ? 'low_stock' : 'active');
      return {
        id: p.id,
        name: p.name,
        sku: p.sku || '',
        category: p.category_name || p.category_slug || '',
        price: Number(p.price),
        originalPrice: p.original_price ? Number(p.original_price) : undefined,
        stock,
        isVisible: Boolean(isActive),
        status,
        image: p.images?.[0],
      };
    });
  }, [isAuthenticated, sellerProductsData]);

  const isUuid = (id: string) =>
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);

  const handleLiveToggleVisibility = async (id: string) => {
    if (!isAuthenticated) {
      router.push('/seller/login');
      return;
    }
    const target = products.find((p) => p.id === id);
    if (!target || !isUuid(id)) return;
    try {
      const nextVisible = !target.isVisible;
      await updateProductMutation.mutateAsync({
        id,
        data: {
          is_active: nextVisible,
          status: nextVisible ? (target.stock <= 0 ? 'out_of_stock' : target.stock <= 3 ? 'low_stock' : 'active') : 'draft',
        },
      });
      setApiFeedback('Product visibility updated.');
    } catch (err) {
      setApiFeedback(err instanceof Error ? err.message : 'Failed to update visibility');
    }
  };

  const handleLiveDeleteProduct = async (id: string) => {
    if (!isAuthenticated) {
      router.push('/seller/login');
      return;
    }
    if (!isUuid(id)) return;
    try {
      await deleteProductMutation.mutateAsync(id);
      setSelectedIds((prev) => prev.filter((selectedId) => selectedId !== id));
      setApiFeedback('Product deleted.');
    } catch (err) {
      setApiFeedback(err instanceof Error ? err.message : 'Failed to delete product');
    }
  };

  const handleLiveBulkHide = async () => {
    if (!isAuthenticated) {
      router.push('/seller/login');
      return;
    }
    const uuidIds = selectedIds.filter(isUuid);
    try {
      await Promise.all(
        uuidIds.map((id) =>
          updateProductMutation.mutateAsync({
            id,
            data: { is_active: false, status: 'draft' } as Partial<Product>,
          })
        )
      );
      setSelectedIds([]);
      setApiFeedback('Selected products are hidden.');
    } catch (err) {
      setApiFeedback(err instanceof Error ? err.message : 'Failed to hide selected products');
    }
  };

  const handleLiveBulkDelete = async () => {
    if (!isAuthenticated) {
      router.push('/seller/login');
      return;
    }
    const uuidIds = selectedIds.filter(isUuid);
    try {
      await Promise.all(uuidIds.map((id) => deleteProductMutation.mutateAsync(id)));
      setSelectedIds([]);
      setApiFeedback('Selected products deleted.');
    } catch (err) {
      setApiFeedback(err instanceof Error ? err.message : 'Failed to delete selected products');
    }
  };

  const handleLiveApplyStock = async () => {
    if (!isAuthenticated) {
      router.push('/seller/login');
      return;
    }
    const uuidIds = selectedIds.filter(isUuid);
    if (uuidIds.length === 0) return;
    try {
      await bulkStockMutation.mutateAsync({ productIds: uuidIds, stockCount: newStockValue });
      setSelectedIds([]);
      setIsStockModalOpen(false);
      setApiFeedback('Stock updated for selected products.');
    } catch (err) {
      setApiFeedback(err instanceof Error ? err.message : 'Failed to update stock');
    }
  };

  const handleLiveCreateProduct = async (e: React.FormEvent) => {
    if (!isAuthenticated) {
      e.preventDefault();
      router.push('/seller/login');
      return;
    }
    e.preventDefault();
    setApiFeedback(null);
    if (!newProductForm.name.trim() || Number(newProductForm.price) <= 0) {
      setApiFeedback('Enter a product name and a price greater than zero.');
      return;
    }
    try {
      const stockCount = Math.max(0, Number(newProductForm.stock || 0));
      await createProductMutation.mutateAsync({
        name: newProductForm.name.trim(),
        category: mapCategoryToSlug(newProductForm.category),
        sku: newProductForm.sku.trim() || undefined,
        price: Number(newProductForm.price || 0),
        original_price: newProductForm.originalPrice
          ? Number(newProductForm.originalPrice)
          : undefined,
        stock_count: stockCount,
        images: [],
      });
      setIsAddModalOpen(false);
      setNewProductForm({
        name: '',
        category: 'Headphones',
        sku: '',
        price: '',
        originalPrice: '',
        stock: '10',
      });
      setApiFeedback('Product published successfully.');
    } catch (err) {
      setApiFeedback(err instanceof Error ? err.message : 'Could not create product');
    }
  };

  const openEditModal = (p: SellerProductItem) => {
    setEditingProduct(p);
    setEditForm({
      name: p.name,
      price: String(p.price),
      originalPrice: p.originalPrice ? String(p.originalPrice) : '',
      stock: String(p.stock),
    });
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    if (!isAuthenticated || !isUuid(editingProduct.id)) {
      router.push('/seller/login');
      return;
    }
    const priceNum = Number(editForm.price || 0);
    const origNum = editForm.originalPrice ? Number(editForm.originalPrice) : undefined;
    const stockNum = Math.max(0, Number(editForm.stock || 0));

    try {
      await updateProductMutation.mutateAsync({
        id: editingProduct.id,
        data: {
          name: editForm.name.trim(),
          price: priceNum,
          original_price: origNum ?? null,
          stock_count: stockNum,
        },
      });
      setApiFeedback('Product updated.');
      setEditingProduct(null);
    } catch (err) {
      setApiFeedback(err instanceof Error ? err.message : 'Update failed');
    }
  };

  // Modals state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isStockModalOpen, setIsStockModalOpen] = useState(false);
  const [newStockValue, setNewStockValue] = useState<number>(20);
  const [newProductForm, setNewProductForm] = useState({
    name: '',
    category: 'Headphones',
    price: '',
    originalPrice: '',
    stock: '',
    sku: '',
  });

  const counts = sellerProductsData?.counts;
  const filterTabs: { key: FilterTabKey; label: string; count: number }[] = [
    { key: 'all', label: 'All', count: counts?.all ?? 0 },
    { key: 'active', label: 'Active', count: (counts?.active ?? 0) + (counts?.low_stock ?? 0) },
    { key: 'draft', label: 'Drafts', count: counts?.draft ?? 0 },
    { key: 'out_of_stock', label: 'Out of stock', count: counts?.out_of_stock ?? 0 },
    { key: 'under_review', label: 'Under review', count: counts?.under_review ?? 0 },
  ];

  // Selection handlers
  const handleToggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleToggleSelectAll = () => {
    if (selectedIds.length === filteredProducts.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredProducts.map((p) => p.id));
    }
  };

  const handleBulkUpdateStock = () => {
    setIsStockModalOpen(true);
  };


  const filteredProducts = products;

  return (
    <div className={`space-y-6 select-none ${className}`}>
      {/* 1. Page Header Title + Action Buttons */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-950 tracking-tight">
            Products
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
            Manage your catalogue, prices and stock
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              if (onOpenAddProduct) {
                onOpenAddProduct();
              } else {
                router.push('/seller/add-product');
              }
            }}
            className="px-4 py-2.5 rounded-xl bg-[#10b981] hover:bg-[#059669] active:scale-98 text-white text-xs font-bold shadow-xs transition flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Add product</span>
          </button>
        </div>
      </div>

      {/* 2. Filter Tabs Strip */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        {filterTabs.map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                setActiveTab(tab.key);
                setCurrentPage(1);
              }}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                isActive
                  ? 'bg-[#064e3b] text-white shadow-xs'
                  : 'bg-white hover:bg-gray-100 text-gray-600 border border-gray-100'
              }`}
            >
              <span>{tab.label}</span>
              <span className="ml-1.5 opacity-80">{tab.count}</span>
            </button>
          );
        })}
      </div>

      {/* 3. Search & Filter Bar */}
      <div className="bg-white rounded-2xl border border-gray-100 p-3 sm:p-4 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        {/* Search Input */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 stroke-[2.2]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Search by name or SKU"
            className="w-full pl-9 pr-3 py-2 bg-[#f8faf9] border border-gray-200/90 rounded-xl text-xs text-gray-900 placeholder-gray-400 outline-none focus:border-[#059669] focus:ring-1 focus:ring-[#059669]/20 transition"
          />
        </div>

        {/* Filters: Category & Sort Dropdowns */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {/* Category Dropdown */}
          <div className="relative flex-1 sm:flex-initial">
            <select
              value={selectedCategory}
              onChange={(e) => {
                setSelectedCategory(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full appearance-none bg-white border border-gray-200/90 rounded-xl px-3 py-2 pr-8 text-xs font-semibold text-gray-700 outline-none focus:border-[#059669] cursor-pointer"
            >
              <option value="All categories">All categories</option>
              <option value="Electronics">Electronics</option>
              <option value="Grocery">Grocery</option>
              <option value="Fashion">Fashion</option>
              <option value="Home">Home</option>
              <option value="Headphones">Headphones</option>
              <option value="Smartwatches">Smartwatches</option>
              <option value="Chargers">Chargers</option>
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-gray-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          {/* Sort Dropdown */}
          <div className="relative flex-1 sm:flex-initial">
            <select
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full appearance-none bg-white border border-gray-200/90 rounded-xl px-3 py-2 pr-8 text-xs font-semibold text-gray-700 outline-none focus:border-[#059669] cursor-pointer"
            >
              <option value="Recently updated">Sort: Recently updated</option>
              <option value="Price low to high">Sort: Price: Low to High</option>
              <option value="Price high to low">Sort: Price: High to Low</option>
              <option value="Stock">Sort: Low stock first</option>
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-gray-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>
      </div>

      {!isAuthenticated && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Sign in with your seller account to view and manage your products.{' '}
          <button type="button" onClick={() => router.push('/seller/login')} className="font-bold underline">
            Sign in
          </button>
        </div>
      )}

      {apiFeedback && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold px-4 py-2.5 rounded-xl flex items-center justify-between">
          <span>{apiFeedback}</span>
          <button
            type="button"
            onClick={() => setApiFeedback(null)}
            className="text-emerald-700 hover:text-emerald-950 font-bold ml-3"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* 4. Products Table */}
      {isError ? (
        <div className="rounded-2xl border border-red-100 bg-red-50 px-5 py-8 text-center" role="alert">
          <p className="font-bold text-slate-900">Could not load your products</p>
          <p className="mt-1 text-sm text-slate-600">
            {error instanceof Error ? error.message : 'Please try again in a moment.'}
          </p>
          <button type="button" onClick={() => refetch()} className="mt-3 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-bold text-white">
            Try again
          </button>
        </div>
      ) : isLoading ? (
        <div className="rounded-2xl border border-gray-100 bg-white px-5 py-12 text-center text-sm font-semibold text-gray-500" aria-live="polite">
          Loading your products...
        </div>
      ) : (
        <SellerProductsTable
          products={filteredProducts}
          selectedIds={selectedIds}
          onToggleSelect={handleToggleSelect}
          onToggleSelectAll={handleToggleSelectAll}
          onToggleVisibility={handleLiveToggleVisibility}
          onEditProduct={openEditModal}
          onDeleteProduct={handleLiveDeleteProduct}
          onBulkUpdateStock={handleBulkUpdateStock}
          onBulkHide={handleLiveBulkHide}
          onBulkDelete={handleLiveBulkDelete}
          currentPage={currentPage}
          totalPages={sellerProductsData?.meta?.totalPages ?? 1}
          onPageChange={(page) => {
            setSelectedIds([]);
            setCurrentPage(page);
          }}
        />
      )}

      {/* 5. Add Product Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-xs"
            onClick={() => setIsAddModalOpen(false)}
          />
          <div className="relative bg-white rounded-3xl shadow-2xl max-w-lg w-full p-6 z-10 space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h3 className="text-base font-extrabold text-gray-900">
                Add New Product
              </h3>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="p-1.5 rounded-xl hover:bg-gray-100 text-gray-400 hover:text-gray-700 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleLiveCreateProduct} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Product Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Wireless ANC Headphones"
                  value={newProductForm.name}
                  onChange={(e) =>
                    setNewProductForm({ ...newProductForm, name: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs text-gray-900 outline-none focus:border-[#059669]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Category *
                  </label>
                  <select
                    value={newProductForm.category}
                    onChange={(e) =>
                      setNewProductForm({ ...newProductForm, category: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs text-gray-900 outline-none focus:border-[#059669]"
                  >
                    <option value="Headphones">Headphones</option>
                    <option value="Smartwatches">Smartwatches</option>
                    <option value="Chargers">Chargers</option>
                    <option value="Mobiles">Mobiles</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    SKU Code
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. SKU SE-HP-0145"
                    value={newProductForm.sku}
                    onChange={(e) =>
                      setNewProductForm({ ...newProductForm, sku: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs text-gray-900 outline-none focus:border-[#059669]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Selling Price (₹) *
                  </label>
                  <input
                    type="number"
                    required
                    placeholder="2499"
                    value={newProductForm.price}
                    onChange={(e) =>
                      setNewProductForm({ ...newProductForm, price: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs text-gray-900 outline-none focus:border-[#059669]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    MRP (₹)
                  </label>
                  <input
                    type="number"
                    placeholder="3199"
                    value={newProductForm.originalPrice}
                    onChange={(e) =>
                      setNewProductForm({ ...newProductForm, originalPrice: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs text-gray-900 outline-none focus:border-[#059669]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Stock Quantity *
                  </label>
                  <input
                    type="number"
                    required
                    placeholder="10"
                    value={newProductForm.stock}
                    onChange={(e) =>
                      setNewProductForm({ ...newProductForm, stock: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs text-gray-900 outline-none focus:border-[#059669]"
                  />
                </div>
              </div>

              <div className="pt-3 flex items-center justify-end gap-2 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-gray-600 hover:bg-gray-100 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#10b981] hover:bg-[#059669] text-white text-xs font-bold shadow-xs transition"
                >
                  Save & Publish Product
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 6. Bulk Stock Update Modal */}
      {isStockModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-xs"
            onClick={() => setIsStockModalOpen(false)}
          />
          <div className="relative bg-white rounded-3xl shadow-2xl max-w-sm w-full p-6 z-10 space-y-4">
            <h3 className="text-base font-extrabold text-gray-900">
              Update Stock for {selectedIds.length} Items
            </h3>
            <p className="text-xs text-gray-500">
              Set new inventory count for all selected products:
            </p>

            <input
              type="number"
              min={0}
              value={newStockValue}
              onChange={(e) => setNewStockValue(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm font-bold text-gray-900 outline-none focus:border-[#059669]"
            />

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsStockModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-gray-600 hover:bg-gray-100 transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleLiveApplyStock}
                className="px-5 py-2 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-xs font-bold shadow-xs transition"
              >
                Apply Stock
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 7. Edit Product Modal */}
      {editingProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-xs"
            onClick={() => setEditingProduct(null)}
          />
          <div className="relative bg-white rounded-3xl shadow-2xl max-w-md w-full p-6 z-10 space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h3 className="text-base font-extrabold text-gray-900">Edit Product</h3>
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="p-1.5 rounded-xl hover:bg-gray-100 text-gray-400 hover:text-gray-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Product Name *</label>
                <input
                  type="text"
                  required
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs text-gray-900 outline-none focus:border-[#059669]"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Price (₹) *</label>
                  <input
                    type="number"
                    required
                    value={editForm.price}
                    onChange={(e) => setEditForm({ ...editForm, price: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs text-gray-900 outline-none focus:border-[#059669]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">MRP (₹)</label>
                  <input
                    type="number"
                    value={editForm.originalPrice}
                    onChange={(e) => setEditForm({ ...editForm, originalPrice: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs text-gray-900 outline-none focus:border-[#059669]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Stock *</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={editForm.stock}
                    onChange={(e) => setEditForm({ ...editForm, stock: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs text-gray-900 outline-none focus:border-[#059669]"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setEditingProduct(null)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-gray-600 hover:bg-gray-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-xs font-bold shadow-xs"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

