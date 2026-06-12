import React, { useState } from 'react';
import { Product } from '../types.ts';
import { Plus, Search, RotateCcw, Edit2, Trash2, X, Archive, Info, BadgeAlert } from 'lucide-react';

interface ProductManagerProps {
  products: Product[];
  onAddProduct: (data: Partial<Product>) => Promise<void>;
  onUpdateProduct: (id: number, data: Partial<Product>) => Promise<void>;
  onDeleteProduct: (id: number) => Promise<void>;
}

export default function ProductManager({ products, onAddProduct, onUpdateProduct, onDeleteProduct }: ProductManagerProps) {
  const [search, setSearch] = useState('');
  const [skuFilter, setSkuFilter] = useState('');

  // Form states
  const [showForm, setShowForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [formData, setFormData] = useState({
    sku: '',
    name: '',
    description: '',
    priceDollar: '',
    stock: '0',
  });

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Filter products
  const filteredProducts = products.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(search.toLowerCase()) || p.sku.toLowerCase().includes(search.toLowerCase());
    return matchesSearch;
  });

  const handleOpenCreate = () => {
    setEditingProduct(null);
    setFormData({ sku: '', name: '', description: '', priceDollar: '', stock: '0' });
    setErrorMessage(null);
    setShowForm(true);
  };

  const handleOpenEdit = (p: Product) => {
    setEditingProduct(p);
    setFormData({
      sku: p.sku,
      name: p.name,
      description: p.description || '',
      priceDollar: (p.price / 100).toFixed(2),
      stock: String(p.stock),
    });
    setErrorMessage(null);
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setActionLoading(true);

    try {
      // Validate inputs
      const skuClean = formData.sku.trim().toUpperCase();
      const nameClean = formData.name.trim();
      const descClean = formData.description.trim() || null;
      const parsedPrice = Math.round(parseFloat(formData.priceDollar) * 100);
      const parsedStock = parseInt(formData.stock);

      if (!skuClean || !nameClean) throw new Error('SKU and Name are required fields.');
      if (isNaN(parsedPrice) || parsedPrice < 0) throw new Error('Price must be a valid positive amount.');
      if (isNaN(parsedStock) || parsedStock < 0) throw new Error('Stock must be a positive integer.');

      const payload = {
        sku: skuClean,
        name: nameClean,
        description: descClean,
        price: parsedPrice,
        stock: parsedStock,
      };

      if (editingProduct) {
        await onUpdateProduct(editingProduct.id, payload);
      } else {
        await onAddProduct(payload);
      }

      setShowForm(false);
    } catch (err: any) {
      console.error(err);
      setErrorMessage(err.message || 'An error occurred while saving the product.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this product from the inventory database?')) return;
    setErrorMessage(null);
    try {
      await onDeleteProduct(id);
    } catch (err: any) {
      setErrorMessage(err.message || 'Error occurred. Make sure the product is not linked in active sales orders.');
    }
  };

  const formatPrice = (cents: number) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(cents / 100);
  };

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* Top action header */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 bg-slate-800 border border-slate-700/60 rounded-3xl p-6 shadow-xl">
        <div>
          <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
            <Archive className="text-emerald-400 w-5 h-5" />
            <span>Warehouse Inventory Registry</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">Manage physical stocks, assign unique SKU keys, and check stock statuses.</p>
        </div>
        <button
          onClick={handleOpenCreate}
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-emerald-400 hover:bg-emerald-300 transition-colors shadow-lg shadow-emerald-500/10 text-slate-950 font-bold text-sm"
        >
          <Plus className="w-4 h-4" /> Assemble New Product
        </button>
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex justify-center items-center z-50 p-4 animate-fadeIn">
          <div className="bg-slate-800 border border-slate-700 rounded-3xl p-6 shadow-2xl w-full max-w-lg relative">
            <button
              onClick={() => setShowForm(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white p-2"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-lg font-bold text-slate-100 mb-6">
              {editingProduct ? `Edit Catalog Details: ${editingProduct.sku}` : 'Assemble New Inventory Profile'}
            </h3>

            {errorMessage && (
              <div className="mb-4 p-4 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs flex gap-2 items-center">
                <BadgeAlert className="w-5 h-5 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-widest mb-1.5">Unique SKU Key</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. LAPTOP-PRO-15"
                  value={formData.sku}
                  onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-700/60 rounded-xl px-4 py-2.5 text-slate-100 focus:ring-1 focus:ring-emerald-400 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-widest mb-1.5">Product Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. MacBook Pro 15 inch"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-700/60 rounded-xl px-4 py-2.5 text-slate-100 focus:ring-1 focus:ring-emerald-400 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-widest mb-1.5">Stock Quantity</label>
                <input
                  type="number"
                  required
                  min="0"
                  placeholder="0"
                  value={formData.stock}
                  onChange={(e) => setFormData({ ...formData, stock: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-700/60 rounded-xl px-4 py-2.5 text-slate-100 focus:ring-1 focus:ring-emerald-400 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-widest mb-1.5">Retail Price (USD)</label>
                <div className="relative">
                  <span className="absolute left-4 top-2.5 text-slate-500">$</span>
                  <input
                    type="number"
                    step="0.01"
                    required
                    min="0"
                    placeholder="299.99"
                    value={formData.priceDollar}
                    onChange={(e) => setFormData({ ...formData, priceDollar: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-700/60 rounded-xl pl-8 pr-4 py-2.5 text-slate-100 focus:ring-1 focus:ring-emerald-400 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-widest mb-1.5">Description (Optional)</label>
                <textarea
                  rows={3}
                  placeholder="Full specifications, color models, or warehouse location info..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-700/60 rounded-xl px-4 py-2.5 text-slate-100 focus:ring-1 focus:ring-emerald-400 outline-none resize-none"
                />
              </div>

              <div className="pt-4 border-t border-slate-700/50 flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="flex-1 py-3 text-sm font-semibold text-slate-400 hover:text-slate-200 hover:bg-slate-700/20 rounded-2xl transition-colors border border-slate-700/60"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="flex-1 py-3 bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-bold text-sm rounded-2xl transition-all shadow-lg shadow-emerald-500/10 flex justify-center items-center"
                >
                  {actionLoading ? (
                    <div className="w-5 h-5 border-2 border-slate-950 border-t-transparent rounded-full animate-spin"></div>
                  ) : (
                    <span>Save Catalog Profile</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Global alert box to show errors during catalog list operations (e.g. foreign key fails on delete) */}
      {errorMessage && !showForm && (
        <div className="p-4 bg-rose-500/15 border border-rose-500/30 rounded-2xl text-rose-300 text-sm flex gap-3 items-center">
          <BadgeAlert className="w-5 h-5 shrink-0" />
          <div className="flex-1">
            <span className="font-semibold">Operation Blocked:</span> {errorMessage}
          </div>
          <button onClick={() => setErrorMessage(null)} className="text-slate-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Database Search Filter */}
      <div className="bg-slate-800 border border-slate-700/40 rounded-3xl p-5 shadow-lg flex items-center gap-3">
        <Search className="text-slate-500 w-5 h-5 shrink-0" />
        <input
          type="text"
          placeholder="Filter catalog by SKU key or Product name..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full bg-transparent text-slate-200 outline-none text-sm placeholder-slate-500"
        />
        {search && (
          <button
            onClick={() => setSearch('')}
            className="text-slate-500 hover:text-slate-300 cursor-pointer text-xs uppercase tracking-wider font-semibold"
          >
            Clear
          </button>
        )}
      </div>

      {/* Grid listing */}
      {filteredProducts.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProducts.map(p => (
            <div
              key={p.id}
              className="bg-slate-800/60 border border-slate-700/50 hover:border-slate-600/50 rounded-3xl p-6 shadow-md transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex justify-between items-start mb-4">
                  <span className="bg-slate-900 border border-slate-700 text-emerald-400 font-mono text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-widest shadow-inner">
                    {p.sku}
                  </span>
                  <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${p.stock === 0 ? 'bg-rose-500/10 text-rose-400 border border-rose-500/10' : p.stock < 15 ? 'bg-amber-500/10 text-amber-400 border border-amber-500/10' : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/10'}`}>
                    {p.stock === 0 ? 'Out of Stock' : `${p.stock} units`}
                  </span>
                </div>

                <h4 className="text-base font-bold text-slate-100">{p.name}</h4>
                <p className="text-xs text-slate-400 mt-2 line-clamp-2 h-8">
                  {p.description || <em className="text-slate-500 font-normal">No instructions or description added.</em>}
                </p>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-700/40 flex justify-between items-center">
                <div>
                  <label className="text-[10px] font-semibold text-slate-500 uppercase tracking-widest block">MSRP Price</label>
                  <span className="text-lg font-black text-slate-100">{formatPrice(p.price)}</span>
                </div>
                <div className="flex gap-1.5">
                  <button
                    onClick={() => handleOpenEdit(p)}
                    className="p-2.5 bg-slate-900 hover:bg-slate-700 text-slate-300 hover:text-white rounded-xl transition-all border border-slate-700/40"
                    title="Edit Item Details"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(p.id)}
                    className="p-2.5 bg-rose-500/5 hover:bg-rose-500/15 text-rose-400 hover:text-rose-300 rounded-xl transition-all border border-rose-500/10"
                    title="Delete Item"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-slate-800/40 border border-slate-700/20 rounded-3xl py-12 px-6 text-center text-slate-500">
          <Info className="w-8 h-8 text-slate-500 mx-auto mb-3" />
          <p className="text-sm">No products found matching your filter credentials.</p>
        </div>
      )}
    </div>
  );
}
