import React, { useState } from 'react';
import { Product, Customer, Order } from '../types.ts';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Legend } from 'recharts';
import { Package, Users, ShoppingCart, DollarSign, AlertTriangle, ArrowRight, RefreshCw, Layers } from 'lucide-react';

interface DashboardProps {
  products: Product[];
  customers: Customer[];
  orders: Order[];
  onNavigate: (tab: string) => void;
  onRestock: (productId: number, newStock: number) => Promise<void>;
  token: string | null;
}

export default function Dashboard({ products, customers, orders, onNavigate, onRestock }: DashboardProps) {
  const [restockingId, setRestockingId] = useState<number | null>(null);
  const [restockAmount, setRestockAmount] = useState<string>('');

  // 1. Calculations
  const activeProducts = products.length;
  const activeCustomers = customers.length;
  const processedOrders = orders.filter(o => o.status !== 'cancelled').length;

  const totalInventoryStock = products.reduce((acc, p) => acc + p.stock, 0);
  const totalInventoryValue = products.reduce((acc, p) => acc + (p.price * p.stock), 0);

  const totalRevenue = orders
    .filter(o => o.status === 'completed' || o.status === 'processing')
    .reduce((acc, o) => acc + o.totalPrice, 0);

  // 2. Identify Low Stock Products (threshold < 15 units)
  const LOW_STOCK_THRESHOLD = 15;
  const lowStockItems = products.filter(p => p.stock < LOW_STOCK_THRESHOLD);

  // 3. Prepare Chart Data
  // Stock by Product (top 8 products)
  const stockChartData = products
    .slice(0, 8)
    .map(p => ({
      name: p.name.length > 12 ? p.name.substring(0, 12) + '...' : p.name,
      stock: p.stock,
      value: (p.price * p.stock) / 100,
    }));

  // Orders and Revenue Chart Data (by recent orders)
  const revenueChartData = [...orders]
    .reverse()
    .slice(-10)
    .map((o, idx) => ({
      index: `#${o.id}`,
      amount: o.status !== 'cancelled' ? o.totalPrice / 100 : 0,
      customer: o.customerName,
    }));

  const formatPrice = (cents: number) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(cents / 100);
  };

  const handleQuickRestockSubmit = async (e: React.FormEvent, productId: number) => {
    e.preventDefault();
    const amount = parseInt(restockAmount);
    if (isNaN(amount) || amount < 0) return;
    try {
      await onRestock(productId, amount);
      setRestockingId(null);
      setRestockAmount('');
    } catch (err) {
      alert('Failed to restock product.');
    }
  };

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Overview Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-slate-800 border border-slate-700/60 rounded-3xl p-6 shadow-xl flex items-center gap-5">
          <div className="p-4 bg-emerald-500/10 text-emerald-400 rounded-2xl">
            <Package className="w-7 h-7" />
          </div>
          <div>
            <p className="text-xs text-slate-400 font-medium uppercase tracking-wider">Inventory Value</p>
            <p className="text-2xl font-bold text-slate-100 mt-1">{formatPrice(totalInventoryValue)}</p>
            <p className="text-xs text-slate-500 mt-0.5">{totalInventoryStock} total units in stock</p>
          </div>
        </div>

        <div className="bg-slate-800 border border-slate-700/60 rounded-3xl p-6 shadow-xl flex items-center gap-5">
          <div className="p-4 bg-blue-500/10 text-blue-400 rounded-2xl">
            <ShoppingCart className="w-7 h-7" />
          </div>
          <div>
            <p className="text-xs text-slate-400 font-medium uppercase tracking-wider">Total Sales</p>
            <p className="text-2xl font-bold text-slate-100 mt-1">{formatPrice(totalRevenue)}</p>
            <p className="text-xs text-slate-500 mt-0.5">{processedOrders} successful orders</p>
          </div>
        </div>

        <div className="bg-slate-800 border border-slate-700/60 rounded-3xl p-6 shadow-xl flex items-center gap-5">
          <div className="p-4 bg-purple-500/10 text-purple-400 rounded-2xl">
            <Layers className="w-7 h-7" />
          </div>
          <div>
            <p className="text-xs text-slate-400 font-medium uppercase tracking-wider">Unique SKUs</p>
            <p className="text-2xl font-bold text-slate-100 mt-1">{activeProducts}</p>
            <p className="text-xs text-slate-500 mt-0.5">Catalogued products</p>
          </div>
        </div>

        <div className="bg-slate-800 border border-slate-700/60 rounded-3xl p-6 shadow-xl flex items-center gap-5">
          <div className="p-4 bg-amber-500/10 text-amber-400 rounded-2xl">
            <Users className="w-7 h-7" />
          </div>
          <div>
            <p className="text-xs text-slate-400 font-medium uppercase tracking-wider">Registered Client Accounts</p>
            <p className="text-2xl font-bold text-slate-100 mt-1">{activeCustomers}</p>
            <p className="text-xs text-slate-500 mt-0.5">Active profiles</p>
          </div>
        </div>
      </div>

      {/* Visualizers Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Stock Chart */}
        <div className="bg-slate-800/60 border border-slate-700/40 rounded-3xl p-6 shadow-xl">
          <h3 className="text-lg font-semibold text-slate-200 mb-6 flex items-center gap-2">
            <span>Product Stock Distribution</span>
            <span className="text-xs font-normal text-slate-500">(Top catalog items)</span>
          </h3>
          <div className="h-72 w-full">
            {stockChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stockChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.3} />
                  <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                  <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#1e293b', borderColor: '#475569', borderRadius: '12px' }}
                    labelStyle={{ color: '#f1f5f9', fontWeight: 'bold' }}
                  />
                  <Bar dataKey="stock" fill="#10b981" radius={[6, 6, 0, 0]} name="Stock Units" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-slate-500 text-sm">
                No products found. Go to Products to build your warehouse.
              </div>
            )}
          </div>
        </div>

        {/* Sales Chart */}
        <div className="bg-slate-800/60 border border-slate-700/40 rounded-3xl p-6 shadow-xl">
          <h3 className="text-lg font-semibold text-slate-200 mb-6 flex items-center gap-2">
            <span>Recent Order Volumes</span>
            <span className="text-xs font-normal text-slate-500">(Timeline of past 10 orders)</span>
          </h3>
          <div className="h-72 w-full">
            {revenueChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={revenueChartData}>
                  <defs>
                    <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.3} />
                  <XAxis dataKey="index" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                  <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} unit="$" />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#1e293b', borderColor: '#475569', borderRadius: '12px' }}
                    labelStyle={{ color: '#f1f5f9', fontWeight: 'bold' }}
                  />
                  <Area type="monotone" dataKey="amount" stroke="#3b82f6" fillOpacity={1} fill="url(#colorValue)" name="Invoice (USD)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-slate-500 text-sm">
                No orders compiled yet. Register customers and place orders to track sales.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Critical Items (Low stock alerts) and System Shortcuts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Low Stock Watch */}
        <div className="bg-slate-800 border border-slate-700/60 rounded-3xl p-6 shadow-xl lg:col-span-2">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-lg font-semibold text-slate-200 flex items-center gap-2.5">
              <AlertTriangle className="w-5 h-5 text-amber-400" />
              <span>Low Stock Diagnostics</span>
            </h3>
            <span className="bg-amber-500/10 text-amber-400 font-medium text-xs px-3 py-1 rounded-full border border-amber-500/20">
              {lowStockItems.length} items flagged
            </span>
          </div>

          {lowStockItems.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-slate-300">
                <thead>
                  <tr className="border-b border-slate-700/50 text-slate-400 text-xs uppercase tracking-wider font-semibold">
                    <th className="py-3 px-4">SKU</th>
                    <th className="py-3 px-4">Product</th>
                    <th className="py-3 px-4 text-center">Remaining Stock</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-700/30">
                  {lowStockItems.map(item => (
                    <tr key={item.id} className="hover:bg-slate-700/20 transition-all">
                      <td className="py-4 px-4 font-mono text-xs font-semibold text-amber-300">{item.sku}</td>
                      <td className="py-4 px-4">
                        <div className="font-semibold text-slate-200">{item.name}</div>
                        <div className="text-xs text-slate-400 font-normal">{formatPrice(item.price)} each</div>
                      </td>
                      <td className="py-4 px-4 text-center">
                        <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold leading-5 ${item.stock === 0 ? 'bg-rose-500/15 text-rose-400 border border-rose-500/20' : 'bg-amber-500/15 text-amber-400 border border-amber-500/20'}`}>
                          {item.stock} left
                        </span>
                      </td>
                      <td className="py-4 px-4 text-right">
                        {restockingId === item.id ? (
                          <form onSubmit={(e) => handleQuickRestockSubmit(e, item.id)} className="flex items-center justify-end gap-2 animate-fadeIn">
                            <input
                              type="number"
                              required
                              min="0"
                              value={restockAmount}
                              onChange={(e) => setRestockAmount(String(e.target.value))}
                              placeholder="New Stock"
                              className="w-24 bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-1 text-slate-100 text-xs focus:ring-1 focus:ring-emerald-400 outline-none"
                            />
                            <button
                              type="submit"
                              className="bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-bold px-3 py-1 rounded-xl text-xs transition-colors shrink-0"
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => setRestockingId(null)}
                              className="text-slate-400 hover:text-slate-200 text-xs shrink-0 px-1"
                            >
                              Cancel
                            </button>
                          </form>
                        ) : (
                          <button
                            onClick={() => {
                              setRestockingId(item.id);
                              setRestockAmount(String(item.stock + 50));
                            }}
                            className="inline-flex items-center gap-1.5 text-xs text-emerald-400 hover:text-emerald-300 bg-emerald-500/5 hover:bg-emerald-500/10 px-3 py-1.5 rounded-xl border border-emerald-500/10 transition-colors"
                          >
                            <RefreshCw className="w-3 h-3" /> Quick Restock (+50)
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="py-8 text-center text-slate-500 text-sm">
              All inventory levels are safe. Under control!
            </div>
          )}
        </div>

        {/* Shortcuts Panel */}
        <div className="bg-slate-800 border border-slate-700/60 rounded-3xl p-6 shadow-xl flex flex-col justify-between">
          <div>
            <h3 className="text-lg font-semibold text-slate-200 mb-6">Console Quick Links</h3>
            <div className="space-y-3">
              <button
                onClick={() => onNavigate('products')}
                className="w-full flex justify-between items-center p-4 bg-slate-900/40 rounded-2xl hover:bg-slate-700/30 border border-slate-700/30 transition-all text-slate-300 hover:text-white"
              >
                <div className="flex items-center gap-3">
                  <Package className="w-5 h-5 text-emerald-400" />
                  <span className="text-sm font-semibold">Catalogue Products</span>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400" />
              </button>

              <button
                onClick={() => onNavigate('customers')}
                className="w-full flex justify-between items-center p-4 bg-slate-900/40 rounded-2xl hover:bg-slate-700/30 border border-slate-700/30 transition-all text-slate-300 hover:text-white"
              >
                <div className="flex items-center gap-3">
                  <Users className="w-5 h-5 text-blue-400" />
                  <span className="text-sm font-semibold">Customers Registry</span>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400" />
              </button>

              <button
                onClick={() => onNavigate('orders')}
                className="w-full flex justify-between items-center p-4 bg-slate-900/40 rounded-2xl hover:bg-slate-700/30 border border-slate-700/30 transition-all text-slate-300 hover:text-white"
              >
                <div className="flex items-center gap-3">
                  <ShoppingCart className="w-5 h-5 text-purple-400" />
                  <span className="text-sm font-semibold">Sales Orders Workspace</span>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400" />
              </button>
            </div>
          </div>

          <div className="mt-6 p-4 bg-slate-900/30 rounded-2xl border border-slate-700/20">
            <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">System Health</h4>
            <div className="flex items-center gap-2 mt-2">
              <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-pulse"></span>
              <span className="text-xs text-slate-300">Connected to Cloud SQL PostgreSQL</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
