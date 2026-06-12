import React, { useState } from 'react';
import { Order, Product, Customer } from '../types.ts';
import { Plus, Search, Eye, Trash2, X, ShoppingCart, BadgeAlert, Info, User, Package, Calendar, CheckCircle, Ban, ArrowRight, Table } from 'lucide-react';

interface OrderManagerProps {
  orders: Order[];
  products: Product[];
  customers: Customer[];
  onPlaceOrder: (data: { customerId: number; items: { productId: number; quantity: number }[] }) => Promise<void>;
  onCancelOrder: (id: number) => Promise<void>;
  token: string | null;
  onRefreshAll: () => Promise<void>;
}

export default function OrderManager({ orders, products, customers, onPlaceOrder, onCancelOrder, onRefreshAll }: OrderManagerProps) {
  const [search, setSearch] = useState('');
  const [orderDetailId, setOrderDetailId] = useState<number | null>(null);
  const [detailedOrderState, setDetailedOrderState] = useState<Order | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  // Form states to create dynamic sales orders
  const [showForm, setShowForm] = useState(false);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');
  const [lineItems, setLineItems] = useState<{ productId: string; quantity: string }[]>([
    { productId: '', quantity: '1' }
  ]);

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Filter orders
  const filteredOrders = orders.filter(o => {
    const term = search.toLowerCase();
    return (
      String(o.id).includes(term) ||
      o.customerName.toLowerCase().includes(term) ||
      o.customerEmail.toLowerCase().includes(term) ||
      o.status.toLowerCase().includes(term)
    );
  });

  const handleOpenCreate = () => {
    if (customers.length === 0) {
      alert('Please register at least one customer before creating orders.');
      return;
    }
    if (products.length === 0) {
      alert('Please register products before tracking inventory orders.');
      return;
    }
    setSelectedCustomerId(String(customers[0].id));
    setLineItems([{ productId: String(products[0].id), quantity: '1' }]);
    setErrorMessage(null);
    setShowForm(true);
  };

  const handleAddLine = () => {
    setLineItems([...lineItems, { productId: String(products[0].id), quantity: '1' }]);
  };

  const handleRemoveLine = (idx: number) => {
    if (lineItems.length === 1) return;
    setLineItems(lineItems.filter((_, i) => i !== idx));
  };

  const handleLineChange = (idx: number, field: 'productId' | 'quantity', value: string) => {
    const updated = [...lineItems];
    updated[idx][field] = value;
    setLineItems(updated);
  };

  // Live Invoice Calculator
  const calculateLiveTotal = () => {
    return lineItems.reduce((acc, item) => {
      const pId = parseInt(item.productId);
      const qty = parseInt(item.quantity);
      if (isNaN(pId) || isNaN(qty) || qty <= 0) return acc;
      const found = products.find(p => p.id === pId);
      return acc + (found ? found.price * qty : 0);
    }, 0);
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setActionLoading(true);

    try {
      const cId = parseInt(selectedCustomerId);
      if (isNaN(cId)) throw new Error('Please select a valid customer.');

      const itemsPayload = lineItems.map((item, i) => {
        const pId = parseInt(item.productId);
        const qty = parseInt(item.quantity);
        if (isNaN(pId)) throw new Error(`Line #${i + 1} has an invalid product selected.`);
        if (isNaN(qty) || qty <= 0) throw new Error(`Line #${i + 1} must have a quantity greater than zero.`);

        // Client-side quick stock check
        const targetProduct = products.find(p => p.id === pId);
        if (targetProduct && targetProduct.stock < qty) {
          throw new Error(`Insufficient stock for "${targetProduct.name}" (SKU: ${targetProduct.sku}). Requested: ${qty}, Available only: ${targetProduct.stock}.`);
        }

        return { productId: pId, quantity: qty };
      });

      // Submit to backend transactional routine
      await onPlaceOrder({
        customerId: cId,
        items: itemsPayload,
      });

      setShowForm(false);
    } catch (err: any) {
      console.error(err);
      setErrorMessage(err.message || 'Server error occurred during order composition.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleViewDetails = async (orderId: number) => {
    setDetailLoading(true);
    setOrderDetailId(orderId);
    setDetailedOrderState(null);
    try {
      const response = await fetch(`/api/orders/${orderId}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('auth_token') || await onRefreshAll()}`
        }
      });
      const data = await response.json();
      if (response.ok) {
        setDetailedOrderState(data);
      } else {
        alert(data.error || 'Failed to retrieve nested details.');
      }
    } catch (err) {
      console.error('Error fetching details:', err);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleCancel = async (id: number) => {
    if (!confirm('Are you authorized to CANCEL this order? Restoring item stocks will trigger.')) return;
    try {
      await onCancelOrder(id);
      if (orderDetailId === id) {
        // refresh detailed modal
        handleViewDetails(id);
      }
    } catch (err: any) {
      alert(err.message || 'Failed to rollback transaction.');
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
          <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2.5">
            <ShoppingCart className="text-purple-400 w-5 h-5" />
            <span>Sales Orders Workspace</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">Place shipping items, manage live transactional accounts, check ledger lines, and cancel/refund items.</p>
        </div>
        <button
          onClick={handleOpenCreate}
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-purple-500 hover:bg-purple-400 hover:shadow-purple-500/10 transition-colors shadow-lg text-white font-bold text-sm"
        >
          <Plus className="w-4 h-4" /> Place New Sales Order
        </button>
      </div>

      {/* Place Order Modal Form */}
      {showForm && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex justify-center items-center z-50 p-4 animate-fadeIn">
          <div className="bg-slate-800 border border-slate-700 rounded-3xl p-6 shadow-2xl w-full max-w-2xl relative max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setShowForm(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white p-2"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-lg font-bold text-slate-100 mb-6 flex items-center gap-2">
              <ShoppingCart className="text-purple-400 w-5 h-5" />
              <span>Compose Secure Order Invoice</span>
            </h3>

            {errorMessage && (
              <div className="mb-4 p-4 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs flex gap-2 items-center">
                <BadgeAlert className="w-5 h-5 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            <form onSubmit={handleSubmitOrder} className="space-y-6">
              {/* Customer selection */}
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-widest mb-1.5">Customer Client</label>
                <select
                  required
                  value={selectedCustomerId}
                  onChange={(e) => setSelectedCustomerId(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700/60 rounded-xl px-4 py-2.5 text-slate-100 focus:ring-1 focus:ring-purple-500 outline-none"
                >
                  {customers.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.email})
                    </option>
                  ))}
                </select>
              </div>

              {/* Order line items */}
              <div>
                <div className="flex justify-between items-center mb-3">
                  <span className="text-xs font-semibold text-slate-400 uppercase tracking-widest">Order Ledger Profile</span>
                  <button
                    type="button"
                    onClick={handleAddLine}
                    className="text-xs font-bold text-purple-400 hover:text-purple-300 flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Append Item
                  </button>
                </div>

                <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
                  {lineItems.map((line, idx) => {
                    const targetProduct = products.find(p => p.id === parseInt(line.productId));
                    return (
                      <div key={idx} className="flex gap-3 items-center bg-slate-900/60 p-4 rounded-2xl border border-slate-700/30">
                        <div className="flex-1">
                          <label className="block text-[10px] text-slate-500 font-bold mb-1 uppercase tracking-wider">Product Catalog</label>
                          <select
                            required
                            value={line.productId}
                            onChange={(e) => handleLineChange(idx, 'productId', e.target.value)}
                            className="w-full bg-slate-900 text-xs font-semibold border border-slate-700/50 rounded-xl px-3 py-2 text-slate-100 focus:ring-1 focus:ring-purple-500 outline-none"
                          >
                            {products.map(p => (
                              <option key={p.id} value={p.id}>
                                {p.name} [{p.sku}] — {formatPrice(p.price)} (Stock: {p.stock})
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="w-24">
                          <label className="block text-[10px] text-slate-500 font-bold mb-1 uppercase tracking-wider">Quantity</label>
                          <input
                            type="number"
                            required
                            min="1"
                            value={line.quantity}
                            onChange={(e) => handleLineChange(idx, 'quantity', e.target.value)}
                            className="w-full bg-slate-900 text-xs text-center border border-slate-700/50 rounded-xl px-3 py-2 text-slate-100 focus:ring-1 focus:ring-purple-500 outline-none"
                          />
                        </div>

                        <div className="pt-5">
                          <button
                            type="button"
                            onClick={() => handleRemoveLine(idx)}
                            className="text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 p-2.5 rounded-xl border border-rose-500/10 transition-colors"
                            title="Remove line"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Total Summary */}
              <div className="p-4 bg-slate-950/40 rounded-2xl border border-slate-700/30 flex justify-between items-center">
                <div>
                  <span className="text-xs font-semibold text-slate-500 uppercase tracking-widest block">Accumulating Invoice Total</span>
                  <span className="text-[10px] font-medium text-purple-400">Database atomic processing enabled</span>
                </div>
                <div className="text-right">
                  <span className="text-2xl font-black text-slate-100">{formatPrice(calculateLiveTotal())}</span>
                </div>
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
                  className="flex-1 py-3 bg-purple-500 hover:bg-purple-400 text-white font-bold text-sm rounded-2xl transition-all shadow-lg flex justify-center items-center"
                >
                  {actionLoading ? (
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  ) : (
                    <span>Authenticate Order Ledger</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Details Modal */}
      {orderDetailId !== null && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex justify-center items-center z-50 p-4 animate-fadeIn">
          <div className="bg-slate-800 border border-slate-700 rounded-3xl p-6 shadow-2xl w-full max-w-2xl relative max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setOrderDetailId(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white p-2"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-lg font-bold text-slate-100 mb-6 flex items-center gap-2">
              <Table className="text-emerald-400 w-5 h-5" />
              <span>Sales Bill #{orderDetailId} detailed analysis</span>
            </h3>

            {detailLoading ? (
              <div className="py-20 text-center flex flex-col justify-center items-center gap-3">
                <div className="w-8 h-8 border-2 border-emerald-400 border-t-transparent rounded-full animate-spin"></div>
                <span className="text-slate-400 text-sm">Querying database rows...</span>
              </div>
            ) : detailedOrderState ? (
              <div className="space-y-6">
                {/* Meta details */}
                <div className="grid grid-cols-2 gap-4 bg-slate-900/40 p-4 rounded-2xl border border-slate-700/30 text-sm">
                  <div>
                    <span className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Client Profile</span>
                    <span className="text-slate-100 font-bold block">{detailedOrderState.customerName}</span>
                    <span className="text-slate-400 text-xs">{detailedOrderState.customerEmail}</span>
                  </div>
                  <div>
                    <span className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Invoice Meta</span>
                    <span className="text-slate-100 font-mono text-xs block">Order date: {new Date(detailedOrderState.orderDate).toLocaleString()}</span>
                    <span className={`inline-block mt-1 font-bold text-xs uppercase ${detailedOrderState.status === 'cancelled' ? 'text-rose-400' : 'text-emerald-400'}`}>
                      ● {detailedOrderState.status}
                    </span>
                  </div>
                </div>

                {/* Line Items Table */}
                <div>
                  <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-widest mb-3">Invoice Ledger Lines</h4>
                  <div className="overflow-x-auto bg-slate-900/10 rounded-2xl border border-slate-700/30">
                    <table className="w-full text-left text-xs text-slate-300">
                      <thead>
                        <tr className="bg-slate-900/40 border-b border-slate-700/50 text-slate-400 font-bold text-[10px] uppercase tracking-wider">
                          <th className="py-3 px-4">SKU</th>
                          <th className="py-3 px-4">Item</th>
                          <th className="py-3 px-4 text-center">Unit Price</th>
                          <th className="py-3 px-4 text-center">Qty</th>
                          <th className="py-3 px-4 text-right">Row Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-700/20">
                        {detailedOrderState.items?.map(item => (
                          <tr key={item.id} className="hover:bg-slate-700/10 transition-colors">
                            <td className="py-3.5 px-4 font-mono font-bold text-emerald-400 text-[10px]">{item.productSku}</td>
                            <td className="py-3.5 px-4 font-semibold text-slate-200">{item.productName}</td>
                            <td className="py-3.5 px-4 text-center">{formatPrice(item.pricePerUnit)}</td>
                            <td className="py-3.5 px-4 text-center font-bold text-slate-100">{item.quantity}</td>
                            <td className="py-3.5 px-4 text-right font-black text-slate-100">{formatPrice(item.pricePerUnit * item.quantity)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Foot price and cancel */}
                <div className="flex justify-between items-center p-4 bg-slate-950/40 rounded-2xl border border-slate-700/30">
                  <div className="text-left">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block">GRAND TOTAL</label>
                    <span className="text-2xl font-black text-slate-100">{formatPrice(detailedOrderState.totalPrice)}</span>
                  </div>

                  {detailedOrderState.status !== 'cancelled' && (
                    <button
                      onClick={() => handleCancel(detailedOrderState.id)}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 rounded-xl border border-rose-500/20 font-bold hover:text-rose-100 text-xs transition-colors"
                    >
                      <Ban className="w-3.5 h-3.5" /> Void Ledger (Restore Stocks)
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="text-center text-slate-500 py-10">
                Failed to inspect database coordinates.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Database Search Filter */}
      <div className="bg-slate-800 border border-slate-700/40 rounded-3xl p-5 shadow-lg flex items-center gap-3">
        <Search className="text-slate-500 w-5 h-5 shrink-0" />
        <input
          type="text"
          placeholder="Lookup ledger logs by Order ID, client name, email contact, or order status..."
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
      {filteredOrders.length > 0 ? (
        <div className="bg-slate-800/40 border border-slate-700/40 rounded-3xl overflow-hidden shadow-xl table-auto w-full">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-slate-300 text-sm">
              <thead>
                <tr className="bg-slate-800 border-b border-slate-700/60 text-slate-400 font-bold text-xs uppercase tracking-wider">
                  <th className="py-4 px-6 text-center">Invoice ID</th>
                  <th className="py-4 px-6">Customer Client</th>
                  <th className="py-4 px-6">Timestamp Info</th>
                  <th className="py-4 px-6 text-right">Invoice Total</th>
                  <th className="py-4 px-6 text-center">Execution Status</th>
                  <th className="py-4 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700/30">
                {filteredOrders.map(o => (
                  <tr key={o.id} className="hover:bg-slate-700/20 transition-all font-sans">
                    <td className="py-4 px-6 text-center font-mono text-slate-400 font-bold text-xs">#{o.id}</td>
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-2">
                        <User className="w-3.5 h-3.5 text-slate-500" />
                        <span className="font-semibold text-slate-200 block">{o.customerName}</span>
                      </div>
                      <span className="text-xs text-slate-400 mt-0.5 block pl-5">{o.customerEmail}</span>
                    </td>
                    <td className="py-4 px-6 text-slate-400 font-mono text-xs">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-slate-500" />
                        <span>{new Date(o.orderDate).toLocaleString()}</span>
                      </div>
                    </td>
                    <td className="py-4 px-6 text-right font-black text-slate-100">{formatPrice(o.totalPrice)}</td>
                    <td className="py-4 px-6 text-center">
                      <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${o.status === 'cancelled' ? 'bg-rose-500/10 text-rose-400 border border-rose-500/10' : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/10'}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${o.status === 'cancelled' ? 'bg-rose-400' : 'bg-emerald-400'}`}></span>
                        <span className="capitalize">{o.status}</span>
                      </span>
                    </td>
                    <td className="py-4 px-6 text-right">
                      <div className="flex gap-2 justify-end items-center">
                        <button
                          onClick={() => handleViewDetails(o.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-700 border border-slate-700/60 hover:text-white rounded-xl transition-all text-xs font-semibold text-slate-300"
                        >
                          <Eye className="w-3.5 h-3.5" /> Analyze Bill
                        </button>
                        {o.status !== 'cancelled' && (
                          <button
                            onClick={() => handleCancel(o.id)}
                            className="inline-flex items-center gap-1 px-2 py-1.5 hover:bg-rose-500/10 text-rose-400 hover:text-rose-300 rounded-xl transition-all border border-transparent hover:border-rose-500/20"
                            title="Void and cancel Order"
                          >
                            <Ban className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-slate-800/40 border border-slate-700/20 rounded-3xl py-12 px-6 text-center text-slate-500">
          <Info className="w-8 h-8 text-slate-500 mx-auto mb-3" />
          <p className="text-sm">No sales order bills located under these search parameters.</p>
        </div>
      )}
    </div>
  );
}
