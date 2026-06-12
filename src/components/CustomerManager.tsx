import React, { useState } from 'react';
import { Customer } from '../types.ts';
import { Plus, Search, Edit2, Trash2, X, Users, BadgeAlert, Info, MapPin, Mail, Phone } from 'lucide-react';

interface CustomerManagerProps {
  customers: Customer[];
  onAddCustomer: (data: Partial<Customer>) => Promise<void>;
  onUpdateCustomer: (id: number, data: Partial<Customer>) => Promise<void>;
  onDeleteCustomer: (id: number) => Promise<void>;
}

export default function CustomerManager({ customers, onAddCustomer, onUpdateCustomer, onDeleteCustomer }: CustomerManagerProps) {
  const [search, setSearch] = useState('');

  // Form states
  const [showForm, setShowForm] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    address: '',
  });

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Filter customers
  const filteredCustomers = customers.filter(c => {
    const term = search.toLowerCase();
    return c.name.toLowerCase().includes(term) || c.email.toLowerCase().includes(term) || (c.phone && c.phone.includes(term));
  });

  const handleOpenCreate = () => {
    setEditingCustomer(null);
    setFormData({ name: '', email: '', phone: '', address: '' });
    setErrorMessage(null);
    setShowForm(true);
  };

  const handleOpenEdit = (c: Customer) => {
    setEditingCustomer(c);
    setFormData({
      name: c.name,
      email: c.email,
      phone: c.phone || '',
      address: c.address || '',
    });
    setErrorMessage(null);
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setActionLoading(true);

    try {
      const nameClean = formData.name.trim();
      const emailClean = formData.email.trim().toLowerCase();
      const phoneClean = formData.phone.trim() || null;
      const addressClean = formData.address.trim() || null;

      if (!nameClean || !emailClean) throw new Error('Name and email are mandatory.');
      
      // Basic email regex
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailClean)) {
        throw new Error('Please enter a valid email format.');
      }

      const payload = {
        name: nameClean,
        email: emailClean,
        phone: phoneClean,
        address: addressClean,
      };

      if (editingCustomer) {
        await onUpdateCustomer(editingCustomer.id, payload);
      } else {
        await onAddCustomer(payload);
      }

      setShowForm(false);
    } catch (err: any) {
      console.error(err);
      setErrorMessage(err.message || 'An error occurred while saving the customer account.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you secure in deleting this customer record? Past transaction logs will block deletion.')) return;
    setErrorMessage(null);
    try {
      await onDeleteCustomer(id);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to delete customer profile. Make sure they have no past transaction listings under compiling sales.');
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* Top action header */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 bg-slate-800 border border-slate-700/60 rounded-3xl p-6 shadow-xl">
        <div>
          <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2.5">
            <Users className="text-blue-400 w-5 h-5" />
            <span>Customers Registry Directory</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">Register dynamic consumer demographics, compile ship-to addresses, and check credentials.</p>
        </div>
        <button
          onClick={handleOpenCreate}
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-blue-500 hover:bg-blue-400 hover:shadow-blue-500/10 transition-colors shadow-lg text-white font-bold text-sm"
        >
          <Plus className="w-4 h-4" /> Register New Account
        </button>
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex justify-center items-center z-50 p-4 animate-fadeIn">
          <div className="bg-slate-800 border border-slate-700 rounded-3xl p-6 shadow-2xl w-full max-w-lg relative animate-scaleUp">
            <button
              onClick={() => setShowForm(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white p-2"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-lg font-bold text-slate-100 mb-6">
              {editingCustomer ? `Modify Account: ${editingCustomer.name}` : 'Register New Client Profile'}
            </h3>

            {errorMessage && (
              <div className="mb-4 p-4 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs flex gap-2 items-center">
                <BadgeAlert className="w-5 h-5 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-widest mb-1.5">Full Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Alexander Pierce"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-700/60 rounded-xl px-4 py-2.5 text-slate-100 focus:ring-1 focus:ring-blue-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-widest mb-1.5">Email Address</label>
                <input
                  type="email"
                  required
                  placeholder="e.g. alex.pierce@company.com"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-700/60 rounded-xl px-4 py-2.5 text-slate-100 focus:ring-1 focus:ring-blue-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-widest mb-1.5">Phone Line</label>
                <input
                  type="text"
                  placeholder="e.g. +1 (555) 019-2834"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-700/60 rounded-xl px-4 py-2.5 text-slate-100 focus:ring-1 focus:ring-blue-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-widest mb-1.5">Shipping Address</label>
                <textarea
                  rows={2}
                  placeholder="e.g. 1024 Broadway St, New York, NY 10001"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-700/60 rounded-xl px-4 py-2.5 text-slate-100 focus:ring-1 focus:ring-blue-500 outline-none resize-none"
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
                  className="flex-1 py-3 bg-blue-500 hover:bg-blue-400 text-white font-bold text-sm rounded-2xl transition-all shadow-lg flex justify-center items-center"
                >
                  {actionLoading ? (
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  ) : (
                    <span>Commit Registry</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {errorMessage && !showForm && (
        <div className="p-4 bg-rose-500/15 border border-rose-500/30 rounded-2xl text-rose-300 text-sm flex gap-3 items-center animate-fadeIn">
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
          placeholder="Search profiles by name, email contact, or telephone details..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full bg-transparent text-slate-200 outline-none text-sm placeholder-slate-500"
        />
        {search && (
          <button
            onClick={() => setSearch('')}
            className="text-slate-500 hover:text-slate-300 pointer text-xs uppercase tracking-wider font-semibold"
          >
            Clear
          </button>
        )}
      </div>

      {/* Grid listing */}
      {filteredCustomers.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-6">
          {filteredCustomers.map(c => (
            <div
              key={c.id}
              className="bg-slate-800/60 border border-slate-700/50 hover:border-slate-600/50 rounded-3xl p-6 shadow-md transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex justify-between items-start mb-4">
                  <span className="bg-blue-500/10 text-blue-400 font-mono text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-wider shadow-inner border border-blue-500/10">
                    CID #{c.id}
                  </span>
                </div>

                <h4 className="text-lg font-bold text-slate-100">{c.name}</h4>

                <div className="mt-4 space-y-2.5 text-sm">
                  <div className="flex items-center gap-2.5 text-slate-300">
                    <Mail className="w-4 h-4 text-slate-400 shrink-0" />
                    <span className="truncate">{c.email}</span>
                  </div>

                  <div className="flex items-center gap-2.5 text-slate-300">
                    <Phone className="w-4 h-4 text-slate-400 shrink-0" />
                    <span>{c.phone || <em className="text-slate-500 font-normal">None recorded</em>}</span>
                  </div>

                  <div className="flex items-start gap-2.5 text-slate-300">
                    <MapPin className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                    <span className="text-xs line-clamp-2 leading-relaxed">
                      {c.address || <em className="text-slate-500 font-normal">No delivery address provided on registry compilation.</em>}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-700/40 flex justify-end gap-2 text-right">
                <button
                  onClick={() => handleOpenEdit(c)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-700 text-slate-300 hover:text-white rounded-xl transition-all border border-slate-700/40 text-xs font-semibold"
                >
                  <Edit2 className="w-3.5 h-3.5" /> Edit Profile
                </button>
                <button
                  onClick={() => handleDelete(c.id)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-rose-500/5 hover:bg-rose-500/15 text-rose-400 hover:text-rose-300 rounded-xl transition-all border border-rose-500/10 text-xs font-semibold"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-slate-800/40 border border-slate-700/20 rounded-3xl py-12 px-6 text-center text-slate-500">
          <Info className="w-8 h-8 text-slate-500 mx-auto mb-3" />
          <p className="text-sm">No customers currently logged in your registry filters.</p>
        </div>
      )}
    </div>
  );
}
