import { useState, useEffect, useCallback } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext.tsx';
import { api } from './lib/api.ts';
import { Product, Customer, Order } from './types.ts';

// View components
import LoginScreen from './components/LoginScreen.tsx';
import Dashboard from './components/Dashboard.tsx';
import ProductManager from './components/ProductManager.tsx';
import CustomerManager from './components/CustomerManager.tsx';
import OrderManager from './components/OrderManager.tsx';

// Icons
import {
  Boxes,
  Database,
  LogOut,
  RefreshCw,
  LayoutDashboard,
  Archive,
  Users,
  ShoppingCart
} from 'lucide-react';

function AppContent() {
  const { user, token, loading, signOut, getIdToken } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard');

  // State variables for application data
  const [products, setProducts] = useState<Product[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);

  const [fetching, setFetching] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);

  // Synchronize token state right in localStorage for detailed fetch subqueries
  useEffect(() => {
    if (token) {
      localStorage.setItem('auth_token', token);
    } else {
      localStorage.removeItem('auth_token');
    }
  }, [token]);

  // Load all items atomic helper
  const pullConfiguration = useCallback(async (authToken: string | null) => {
    if (!authToken) return;
    setFetching(true);
    setSyncError(null);
    try {
      const [prodsData, custsData, ordsData] = await Promise.all([
        api.getProducts(authToken),
        api.getCustomers(authToken),
        api.getOrders(authToken),
      ]);
      setProducts(prodsData);
      setCustomers(custsData);
      setOrders(ordsData);
    } catch (err: any) {
      console.error('Data pull error:', err);
      setSyncError(err?.message || 'Database sync lost. Retrying standard credentials...');
    } finally {
      setFetching(false);
    }
  }, []);

  // Fetch when token is loaded or changed
  useEffect(() => {
    if (token) {
      pullConfiguration(token);
    }
  }, [token, pullConfiguration]);

  // Helper trigger to verify token and execute refresh
  const triggerRefresh = async () => {
    const refreshedToken = await getIdToken(true);
    if (refreshedToken) {
      await pullConfiguration(refreshedToken);
    }
  };

  // Event handlers
  const handleAddProduct = async (data: Partial<Product>) => {
    const currentToken = await getIdToken();
    await api.createProduct(currentToken, data);
    await pullConfiguration(currentToken);
  };

  const handleUpdateProduct = async (id: number, data: Partial<Product>) => {
    const currentToken = await getIdToken();
    await api.updateProduct(currentToken, id, data);
    await pullConfiguration(currentToken);
  };

  const handleRestockProduct = async (id: number, newStock: number) => {
    const currentToken = await getIdToken();
    const productRecord = products.find(p => p.id === id);
    if (!productRecord) return;
    await api.updateProduct(currentToken, id, {
      ...productRecord,
      stock: newStock,
    });
    await pullConfiguration(currentToken);
  };

  const handleDeleteProduct = async (id: number) => {
    const currentToken = await getIdToken();
    await api.deleteProduct(currentToken, id);
    await pullConfiguration(currentToken);
  };

  const handleAddCustomer = async (data: Partial<Customer>) => {
    const currentToken = await getIdToken();
    await api.createCustomer(currentToken, data);
    await pullConfiguration(currentToken);
  };

  const handleUpdateCustomer = async (id: number, data: Partial<Customer>) => {
    const currentToken = await getIdToken();
    await api.updateCustomer(currentToken, id, data);
    await pullConfiguration(currentToken);
  };

  const handleDeleteCustomer = async (id: number) => {
    const currentToken = await getIdToken();
    await api.deleteCustomer(currentToken, id);
    await pullConfiguration(currentToken);
  };

  const handlePlaceOrder = async (orderPayload: { customerId: number; items: { productId: number; quantity: number }[] }) => {
    const currentToken = await getIdToken();
    await api.createOrder(currentToken, orderPayload);
    await pullConfiguration(currentToken);
  };

  const handleCancelOrder = async (id: number) => {
    const currentToken = await getIdToken();
    await api.cancelOrder(currentToken, id);
    await pullConfiguration(currentToken);
  };

  if (loading) {
    return (
      <div className="flex flex-col justify-center items-center h-screen bg-slate-900 font-sans gap-4 text-slate-400">
        <div id="loading-spinner" className="w-10 h-10 border-4 border-emerald-400 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-sm font-semibold tracking-wider">Syncing Cloud Sandbox Console...</p>
      </div>
    );
  }

  if (!user) {
    return <LoginScreen />;
  }

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col font-sans antialiased">
      {/* Upper Navigation Shell */}
      <header className="bg-slate-850/70 border-b border-slate-800/80 sticky top-0 backdrop-blur-md z-40">
        <div className="max-w-7xl mx-auto px-6 py-4 flex flex-col sm:flex-row justify-between items-center gap-4">
          {/* Logo Brand */}
          <div className="flex items-center gap-2.5">
            <div className="bg-emerald-500 text-slate-950 p-2 rounded-xl shadow-md">
              <Boxes className="w-5 h-5" />
            </div>
            <div>
              <span className="text-lg font-black tracking-tight text-white block leading-none">StockFlow</span>
              <span className="text-[10px] text-slate-400 leading-none">Cloud PostgreSQL Warehouse Console</span>
            </div>
          </div>

          {/* Connected state & database coordinates */}
          <div className="flex items-center gap-3">
            <div className="hidden md:flex items-center gap-1.5 px-3 py-1.5 bg-slate-800/80 border border-slate-700/60 rounded-xl text-xs text-emerald-400 font-semibold shadow-inner">
              <Database className="w-3.5 h-3.5" />
              <span>PostgreSQL Connected</span>
            </div>

            <button
              onClick={triggerRefresh}
              disabled={fetching}
              className="p-2 bg-slate-800/50 hover:bg-slate-700/80 active:scale-95 text-slate-300 hover:text-white rounded-xl transition-all border border-slate-700/40 disabled:opacity-50"
              title="Manual Poll Database Records"
            >
              <RefreshCw className={`w-4 h-4 ${fetching ? 'animate-spin' : ''}`} />
            </button>

            {/* Profile Drop with Logout */}
            <div className="flex items-center gap-3 pl-3 border-l border-slate-800">
              <div className="text-right">
                <p className="text-xs font-bold text-slate-200">{user.displayName || 'Warehouse Admin'}</p>
                <p className="text-[10px] text-slate-400 truncate max-w-[140px]">{user.email}</p>
              </div>
              <button
                onClick={signOut}
                className="p-2 bg-rose-500/5 hover:bg-rose-500/15 border border-rose-500/10 hover:text-rose-300 text-slate-400 rounded-xl transition-all"
                title="Disconnect Operator"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* View Selector / Tabs */}
      <nav id="navbar-sub" className="bg-slate-850 border-b border-slate-800/50 py-3.5 px-6">
        <div className="max-w-7xl mx-auto flex gap-2 overflow-x-auto pb-0.5">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl text-xs font-bold transition-all whitespace-nowrap active:scale-[0.98] ${activeTab === 'dashboard' ? 'bg-emerald-400 text-slate-950 shadow-lg shadow-emerald-500/10' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'}`}
          >
            <LayoutDashboard className="w-4 h-4" /> Dashboard
          </button>

          <button
            onClick={() => setActiveTab('products')}
            className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl text-xs font-bold transition-all whitespace-nowrap active:scale-[0.98] ${activeTab === 'products' ? 'bg-emerald-400 text-slate-950 shadow-lg shadow-emerald-500/10' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'}`}
          >
            <Archive className="w-4 h-4" /> Products Catalog
          </button>

          <button
            onClick={() => setActiveTab('customers')}
            className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl text-xs font-bold transition-all whitespace-nowrap active:scale-[0.98] ${activeTab === 'customers' ? 'bg-emerald-400 text-slate-950 shadow-lg shadow-emerald-500/10' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'}`}
          >
            <Users className="w-4 h-4" /> Customers Registry
          </button>

          <button
            onClick={() => setActiveTab('orders')}
            className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl text-xs font-bold transition-all whitespace-nowrap active:scale-[0.98] ${activeTab === 'orders' ? 'bg-emerald-400 text-slate-950 shadow-lg shadow-emerald-500/10' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'}`}
          >
            <ShoppingCart className="w-4 h-4" /> Sales Orders
          </button>
        </div>
      </nav>

      {/* Main Body Stage */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-6 md:p-8">
        {syncError && (
          <div className="mb-6 p-4 bg-amber-500/15 border border-amber-500/30 text-amber-300 rounded-2xl flex justify-between items-center animate-fadeIn text-sm">
            <span>{syncError}</span>
            <button
              onClick={triggerRefresh}
              className="font-bold underline text-xs hover:text-amber-100"
            >
              Reconnect
            </button>
          </div>
        )}

        {/* View Switch routing */}
        {activeTab === 'dashboard' && (
          <Dashboard
            products={products}
            customers={customers}
            orders={orders}
            onNavigate={(tab) => setActiveTab(tab)}
            onRestock={handleRestockProduct}
            token={token}
          />
        )}

        {activeTab === 'products' && (
          <ProductManager
            products={products}
            onAddProduct={handleAddProduct}
            onUpdateProduct={handleUpdateProduct}
            onDeleteProduct={handleDeleteProduct}
          />
        )}

        {activeTab === 'customers' && (
          <CustomerManager
            customers={customers}
            onAddCustomer={handleAddCustomer}
            onUpdateCustomer={handleUpdateCustomer}
            onDeleteCustomer={handleDeleteCustomer}
          />
        )}

        {activeTab === 'orders' && (
          <OrderManager
            orders={orders}
            products={products}
            customers={customers}
            onPlaceOrder={handlePlaceOrder}
            onCancelOrder={handleCancelOrder}
            token={token}
            onRefreshAll={getIdToken}
          />
        )}
      </main>

      {/* Footer credits */}
      <footer className="border-t border-slate-800/60 py-6 text-center text-[10px] text-slate-500 bg-slate-950/20">
        <p>StockFlow Console Workspace • Powered by Google Cloud SQL & Firebase Auth Sandbox</p>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
