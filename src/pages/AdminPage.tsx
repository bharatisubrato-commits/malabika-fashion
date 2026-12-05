import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  Check,
  FolderTree,
  Globe,
  LogOut,
  Megaphone,
  MessageSquareQuote,
  Package,
  Plus,
  Printer,
  Shield,
  ShoppingCart,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { ProductVisual } from '../components/ProductVisual';
import { useStore } from '../context/StoreContext';
import { apiRequest, formatINR } from '../lib/api';
import type { Banner, Category, Coupon, Order, Product, Review, User } from '../types';

type AdminTab =
  | 'dashboard'
  | 'products'
  | 'categories'
  | 'orders'
  | 'customers'
  | 'marketing'
  | 'reviews'
  | 'website';

interface DashboardData {
  metrics: {
    totalRevenue: number;
    activeOrders: number;
    totalOrders: number;
    totalCustomers: number;
    totalProducts: number;
    subscriberCount: number;
  };
  recentOrders: Array<{
    id: number;
    order_number: string;
    customer_name: string;
    total_amount: number;
    payment_method: string;
    order_status: string;
    created_at: string;
  }>;
  salesSeries: Array<{ day: string; revenue: number; orders: number }>;
  categoryBreakdown: Array<{ category: string; productCount: number; stockTotal: number }>;
  lowStockProducts: Array<{ id: number; sku: string; name: string; stock: number; sale_price: number }>;
}

export function AdminPage() {
  const { adminToken, adminUser, setAdminSession, navigate, notify, refreshBootstrap, updateSeo } = useStore();

  const [setupStatus, setSetupStatus] = useState<{ hasAdmin: boolean; hasEnvPasscode: boolean } | null>(null);
  const [authName, setAuthName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authPasscode, setAuthPasscode] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [tab, setTab] = useState<AdminTab>('dashboard');
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<Array<User & { order_count: number; total_spent: number }>>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [subscribers, setSubscribers] = useState<Array<{ id: number; email: string; created_at: string }>>([]);
  const [emailLogs, setEmailLogs] = useState<Array<{ id: number; recipient_email: string; subject: string; body_summary: string; created_at: string }>>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [siteSettings, setSiteSettings] = useState<Record<string, string>>({});
  const [team, setTeam] = useState<User[]>([]);

  // Product Editor State
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [showProductForm, setShowProductForm] = useState(false);
  const [prodSku, setProdSku] = useState('');
  const [prodName, setProdName] = useState('');
  const [prodCatId, setProdCatId] = useState<number>(1);
  const [prodSubcat, setProdSubcat] = useState('');
  const [prodDesc, setProdDesc] = useState('');
  const [prodMrp, setProdMrp] = useState(999);
  const [prodSale, setProdSale] = useState(799);
  const [prodStock, setProdStock] = useState(25);
  const [prodFeatured, setProdFeatured] = useState(false);
  const [prodSeoTitle, setProdSeoTitle] = useState('');
  const [prodSeoDesc, setProdSeoDesc] = useState('');
  const [prodImages, setProdImages] = useState<Array<{ url: string; altText: string; variantLabel: string }>>([]);
  const [prodVariants, setProdVariants] = useState<Array<{ size: string; color: string; model: string; priceDelta: number; stock: number }>>([]);
  const [newImgUrl, setNewImgUrl] = useState('');

  // Category Form State
  const [catName, setCatName] = useState('');
  const [catParentId, setCatParentId] = useState<string>('');
  const [catDesc, setCatDesc] = useState('');

  // Order Invoice Modal
  const [invoiceOrder, setInvoiceOrder] = useState<Order | null>(null);

  // Coupon & Banner Forms
  const [cpCode, setCpCode] = useState('');
  const [cpDesc, setCpDesc] = useState('');
  const [cpType, setCpType] = useState<'percent' | 'flat'>('percent');
  const [cpVal, setCpVal] = useState(10);
  const [cpMin, setCpMin] = useState(999);

  const [bnTitle, setBnTitle] = useState('');
  const [bnSub, setBnSub] = useState('');
  const [bnCta, setBnCta] = useState('Shop Now');
  const [bnLink, setBnLink] = useState('/shop');
  const [bnPlace, setBnPlace] = useState<'promo_bar' | 'hero'>('promo_bar');

  // Security Profile & Team Forms
  const [teamName, setTeamName] = useState('');
  const [teamEmail, setTeamEmail] = useState('');
  const [teamPassword, setTeamPassword] = useState('');
  const [teamRole, setTeamRole] = useState<'admin' | 'manager'>('manager');

  const [myAdminName, setMyAdminName] = useState(adminUser?.name || '');
  const [myCurrPass, setMyCurrPass] = useState('');
  const [myNewPass, setMyNewPass] = useState('');

  useEffect(() => {
    updateSeo('Admin Studio | Malabika Fashion', 'Role-based store management console for Malabika Fashion.');
  }, [updateSeo]);

  const fetchSetupStatus = () => {
    apiRequest<{ hasAdmin: boolean; hasEnvPasscode: boolean }>('/api/admin/setup-status')
      .then(setSetupStatus)
      .catch(() => setSetupStatus({ hasAdmin: true, hasEnvPasscode: false }));
  };

  useEffect(() => {
    if (!adminToken) {
      fetchSetupStatus();
    } else {
      setMyAdminName(adminUser?.name || '');
      loadTabData(tab);
    }
  }, [adminToken, tab]);

  const loadTabData = async (activeTab: AdminTab) => {
    if (!adminToken) return;
    try {
      if (activeTab === 'dashboard') {
        const res = await apiRequest<DashboardData>('/api/admin/dashboard', { token: adminToken });
        setDashboard(res);
      } else if (activeTab === 'products') {
        const [pRes, cRes] = await Promise.all([
          apiRequest<{ products: Product[] }>('/api/products?includeAll=true', { token: adminToken }),
          apiRequest<{ categories: Category[] }>('/api/admin/categories', { token: adminToken }),
        ]);
        setProducts(pRes.products);
        setCategories(cRes.categories);
      } else if (activeTab === 'categories') {
        const cRes = await apiRequest<{ categories: Category[] }>('/api/admin/categories', { token: adminToken });
        setCategories(cRes.categories);
      } else if (activeTab === 'orders') {
        const oRes = await apiRequest<{ orders: Order[] }>('/api/admin/orders', { token: adminToken });
        setOrders(oRes.orders);
      } else if (activeTab === 'customers') {
        const cuRes = await apiRequest<{ customers: Array<User & { order_count: number; total_spent: number }> }>('/api/admin/customers', { token: adminToken });
        setCustomers(cuRes.customers);
      } else if (activeTab === 'marketing') {
        const mRes = await apiRequest<{
          coupons: Coupon[];
          banners: Banner[];
          subscribers: Array<{ id: number; email: string; created_at: string }>;
          emailLogs: Array<{ id: number; recipient_email: string; subject: string; body_summary: string; created_at: string }>;
        }>('/api/admin/marketing', { token: adminToken });
        setCoupons(mRes.coupons);
        setBanners(mRes.banners);
        setSubscribers(mRes.subscribers);
        setEmailLogs(mRes.emailLogs);
      } else if (activeTab === 'reviews') {
        const rRes = await apiRequest<{ reviews: Review[] }>('/api/admin/reviews', { token: adminToken });
        setReviews(rRes.reviews);
      } else if (activeTab === 'website') {
        const wRes = await apiRequest<{ settings: Record<string, string>; team: User[] }>('/api/admin/settings', {
          token: adminToken,
        });
        setSiteSettings(wRes.settings);
        setTeam(wRes.team);
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load admin data', 'error');
    }
  };

  // Auth Handlers
  const handleBootstrapAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    try {
      const res = await apiRequest<{ token: string; user: User }>('/api/admin/bootstrap', {
        method: 'POST',
        body: { name: authName, email: authEmail, password: authPassword },
      });
      setAdminSession(res.token, res.user);
      notify('Administrator workspace initialized');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to claim admin account', 'error');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    try {
      const res = await apiRequest<{ token: string; user: User }>('/api/admin/login', {
        method: 'POST',
        body: setupStatus?.hasEnvPasscode && authPasscode
          ? { passcode: authPasscode }
          : { email: authEmail, password: authPassword },
      });
      setAdminSession(res.token, res.user);
      notify(`Signed in as ${res.user.name}`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Invalid admin credentials', 'error');
    } finally {
      setAuthLoading(false);
    }
  };

  // Product Editor Helpers
  const openProductEditor = (prod: Product | null) => {
    setEditingProduct(prod);
    if (prod) {
      setProdSku(prod.sku);
      setProdName(prod.name);
      setProdCatId(prod.category_id);
      setProdSubcat(prod.subcategory || '');
      setProdDesc(prod.description);
      setProdMrp(prod.mrp);
      setProdSale(prod.sale_price);
      setProdStock(prod.stock);
      setProdFeatured(prod.is_featured);
      setProdSeoTitle(prod.seo_title || '');
      setProdSeoDesc(prod.seo_description || '');
      setProdImages(prod.images.map((i) => ({ url: i.url, altText: i.alt_text, variantLabel: i.variant_label })));
      setProdVariants(
        prod.variants.map((v) => ({
          size: v.size,
          color: v.color,
          model: v.model,
          priceDelta: v.price_delta,
          stock: v.stock,
        }))
      );
    } else {
      setProdSku(`B0MLBK${Date.now().toString().slice(-4)}`);
      setProdName('');
      setProdCatId(categories[0]?.id || 1);
      setProdSubcat('');
      setProdDesc('');
      setProdMrp(1499);
      setProdSale(1199);
      setProdStock(25);
      setProdFeatured(false);
      setProdSeoTitle('');
      setProdSeoDesc('');
      setProdImages([]);
      setProdVariants([{ size: 'Standard', color: 'Signature', model: 'Edition I', priceDelta: 0, stock: 25 }]);
    }
    setShowProductForm(true);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1.5 * 1024 * 1024) {
      notify('Please select an image under 1.5 MB', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setProdImages((prev) => [...prev, { url: reader.result as string, altText: prodName || file.name, variantLabel: '' }]);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    const payload = {
      sku: prodSku,
      name: prodName,
      categoryId: Number(prodCatId),
      subcategory: prodSubcat,
      description: prodDesc,
      mrp: Number(prodMrp),
      salePrice: Number(prodSale),
      stock: Number(prodStock),
      isFeatured: prodFeatured,
      status: 'active',
      seoTitle: prodSeoTitle,
      seoDescription: prodSeoDesc,
      images: prodImages,
      variants: prodVariants,
    };
    try {
      if (editingProduct) {
        await apiRequest(`/api/admin/products/${editingProduct.id}`, {
          method: 'PUT',
          token: adminToken,
          body: payload,
        });
        notify('Product updated');
      } else {
        await apiRequest('/api/admin/products', {
          method: 'POST',
          token: adminToken,
          body: payload,
        });
        notify('New product published');
      }
      setShowProductForm(false);
      loadTabData('products');
      refreshBootstrap();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to save product', 'error');
    }
  };

  const handleDeleteProduct = async (id: number) => {
    if (!adminToken) return;
    try {
      await apiRequest(`/api/admin/products/${id}`, { method: 'DELETE', token: adminToken });
      notify('Product removed / archived');
      loadTabData('products');
      refreshBootstrap();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to delete product', 'error');
    }
  };

  // If NOT authenticated as Admin yet
  if (!adminToken || !adminUser) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center px-4 py-12 bg-[#FFFDF5]">
        <div className="w-full max-w-md bg-white border border-[#E6DFC5] p-8 space-y-6">
          <div>
            <p className="text-xs font-medium uppercase tracking-widest text-[#B91C1C]">Malabika Management Console</p>
            <h1 className="font-display text-3xl font-medium text-[#14532D] mt-1">
              {setupStatus && !setupStatus.hasAdmin && !setupStatus.hasEnvPasscode
                ? 'Initialize Admin Workspace'
                : 'Administrator Sign In'}
            </h1>
            <p className="text-xs text-[#15803D] mt-1.5 leading-relaxed">
              {setupStatus && !setupStatus.hasAdmin && !setupStatus.hasEnvPasscode
                ? 'Create the primary administrator account for Malabika Fashion. This one-time setup locks automatically once claimed.'
                : 'Protected role-based management portal for catalog, orders, and site settings.'}
            </p>
          </div>

          {setupStatus && !setupStatus.hasAdmin && !setupStatus.hasEnvPasscode ? (
            <form onSubmit={handleBootstrapAdmin} className="space-y-4">
              <input
                type="text"
                required
                value={authName}
                onChange={(e) => setAuthName(e.target.value)}
                placeholder="Administrator Full Name"
                className="w-full border border-[#E6DFC5] bg-[#FEF9E7] px-3.5 py-2.5 text-sm"
              />
              <input
                type="email"
                required
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
                placeholder="Admin Email Address"
                className="w-full border border-[#E6DFC5] bg-[#FEF9E7] px-3.5 py-2.5 text-sm"
              />
              <input
                type="password"
                required
                minLength={8}
                value={authPassword}
                onChange={(e) => setAuthPassword(e.target.value)}
                placeholder="Choose Strong Password (min 8 chars)"
                className="w-full border border-[#E6DFC5] bg-[#FEF9E7] px-3.5 py-2.5 text-sm"
              />
              <button
                type="submit"
                disabled={authLoading}
                className="w-full py-3.5 bg-[#B91C1C] text-white text-xs font-medium uppercase tracking-wider hover:bg-[#14532D] transition-colors"
              >
                {authLoading ? 'Claiming Workspace...' : 'Claim Admin Account'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleAdminLogin} className="space-y-4">
              {setupStatus?.hasEnvPasscode && (
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[#14532D]">Admin Access Passcode</label>
                  <input
                    type="password"
                    value={authPasscode}
                    onChange={(e) => setAuthPasscode(e.target.value)}
                    placeholder="Enter server ADMIN_PASSCODE"
                    className="w-full border border-[#E6DFC5] bg-[#FEF9E7] px-3.5 py-2.5 text-sm"
                  />
                </div>
              )}

              {(!setupStatus?.hasEnvPasscode || setupStatus?.hasAdmin) && (
                <>
                  <input
                    type="email"
                    required={!authPasscode}
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                    placeholder="Admin Email"
                    className="w-full border border-[#E6DFC5] bg-[#FEF9E7] px-3.5 py-2.5 text-sm"
                  />
                  <input
                    type="password"
                    required={!authPasscode}
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    placeholder="Password"
                    className="w-full border border-[#E6DFC5] bg-[#FEF9E7] px-3.5 py-2.5 text-sm"
                  />
                </>
              )}

              <button
                type="submit"
                disabled={authLoading}
                className="w-full py-3.5 bg-[#B91C1C] text-white text-xs font-medium uppercase tracking-wider hover:bg-[#14532D] transition-colors"
              >
                {authLoading ? 'Verifying...' : 'Enter Admin Console'}
              </button>
            </form>
          )}

          <button type="button" onClick={() => navigate('/')} className="text-xs text-[#15803D] hover:text-[#B91C1C] block mx-auto">
            ← Return to Storefront
          </button>
        </div>
      </div>
    );
  }

  const navItems: Array<{ id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'dashboard', label: 'Dashboard', icon: BarChart3 },
    { id: 'products', label: 'Products', icon: Package },
    { id: 'categories', label: 'Categories', icon: FolderTree },
    { id: 'orders', label: 'Orders', icon: ShoppingCart },
    { id: 'customers', label: 'Customers', icon: Users },
    { id: 'marketing', label: 'Marketing', icon: Megaphone },
    { id: 'reviews', label: 'Reviews', icon: MessageSquareQuote },
    { id: 'website', label: 'Website & Security', icon: Globe },
  ];

  const maxRev = dashboard?.salesSeries.reduce((m, s) => Math.max(m, s.revenue), 1) || 1;

  return (
    <div className="min-h-[85vh] bg-[#FFFDF5] flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="w-full lg:w-64 bg-[#14532D] text-[#FEF9C3] shrink-0 flex flex-col justify-between border-r-2 border-[#EAB308]">
        <div>
          <div className="p-5 border-b border-[#166534]">
            <p className="font-display text-2xl text-[#FEF08A]">Malabika Admin</p>
            <p className="text-xs text-[#FDE047]/80 mt-0.5 capitalize">{adminUser.role} · {adminUser.name}</p>
          </div>
          <nav className="p-3 flex lg:flex-col gap-1 overflow-x-auto">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`flex items-center gap-2.5 px-3.5 py-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active ? 'bg-[#B91C1C] text-white' : 'text-[#FEF9C3]/85 hover:text-white hover:bg-[#166534]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-[#166534] flex items-center justify-between gap-2">
          <button type="button" onClick={() => navigate('/')} className="text-xs text-[#FEF08A] hover:text-white">
            View Store →
          </button>
          <button
            type="button"
            onClick={() => {
              setAdminSession(null, null);
              notify('Admin session ended');
            }}
            className="text-xs text-[#FCA5A5] hover:text-white flex items-center gap-1"
          >
            <LogOut className="w-3.5 h-3.5" />
            Exit
          </button>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex-1 p-5 sm:p-8 overflow-x-hidden space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#E6DFC5]">
          <div>
            <p className="text-xs text-[#15803D]">Malabika Fashion / Admin / <span className="capitalize text-[#14532D] font-medium">{tab}</span></p>
            <h1 className="font-display text-3xl font-medium text-[#14532D] capitalize mt-0.5">{tab}</h1>
          </div>
          {tab === 'products' && (
            <button
              type="button"
              onClick={() => openProductEditor(null)}
              className="px-4 py-2.5 bg-[#B91C1C] text-white text-xs font-medium flex items-center gap-1.5 hover:bg-[#14532D] transition-colors"
            >
              <Plus className="w-3.5 h-3.5" /> Add Product
            </button>
          )}
        </div>

        {/* 1. DASHBOARD */}
        {tab === 'dashboard' && dashboard && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
              <div className="bg-white border border-[#E6DFC5] p-5">
                <p className="text-xs text-[#15803D]">Total Revenue</p>
                <p className="text-2xl font-semibold text-[#14532D] mt-1 tabular-nums">{formatINR(dashboard.metrics.totalRevenue)}</p>
              </div>
              <div className="bg-white border border-[#E6DFC5] p-5">
                <p className="text-xs text-[#15803D]">Total Orders</p>
                <p className="text-2xl font-semibold text-[#14532D] mt-1 tabular-nums">{dashboard.metrics.totalOrders}</p>
              </div>
              <div className="bg-white border border-[#E6DFC5] p-5">
                <p className="text-xs text-[#15803D]">Registered Clients</p>
                <p className="text-2xl font-semibold text-[#14532D] mt-1 tabular-nums">{dashboard.metrics.totalCustomers}</p>
              </div>
              <div className="bg-white border border-[#E6DFC5] p-5">
                <p className="text-xs text-[#15803D]">Active SKUs</p>
                <p className="text-2xl font-semibold text-[#14532D] mt-1 tabular-nums">{dashboard.metrics.totalProducts}</p>
              </div>
              <div className="bg-white border border-[#E6DFC5] p-5">
                <p className="text-xs text-[#15803D]">Newsletter List</p>
                <p className="text-2xl font-semibold text-[#14532D] mt-1 tabular-nums">{dashboard.metrics.subscriberCount}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Sales Chart */}
              <div className="lg:col-span-7 bg-white border border-[#E6DFC5] p-6">
                <h2 className="text-sm font-semibold text-[#14532D] mb-5">Revenue Velocity (INR)</h2>
                <div className="h-52 flex items-end gap-4 pt-4 border-b border-[#E6DFC5]">
                  {dashboard.salesSeries.map((pt, idx) => {
                    const heightPct = Math.max(12, Math.round((pt.revenue / maxRev) * 100));
                    return (
                      <div key={pt.day} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                        <span className="text-[11px] font-mono tabular-nums text-[#374151]">{formatINR(pt.revenue)}</span>
                        <div className={`w-full max-w-[48px] ${idx % 2 === 0 ? 'bg-[#EAB308]' : 'bg-[#B91C1C]'}`} style={{ height: `${heightPct}%` }} />
                        <span className="text-[10px] font-mono text-[#15803D] pb-2">{pt.day.slice(5)}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Low Stock & Category Breakdown */}
              <div className="lg:col-span-5 bg-white border border-[#E6DFC5] p-6 space-y-4">
                <h2 className="text-sm font-semibold text-[#14532D]">Inventory Watchlist</h2>
                <div className="divide-y divide-[#FEF3C7] text-xs">
                  {dashboard.lowStockProducts.map((p) => (
                    <div key={p.id} className="py-2.5 flex items-center justify-between gap-2">
                      <div>
                        <p className="font-medium text-[#14532D]">{p.name}</p>
                        <p className="font-mono text-[#15803D]">{p.sku}</p>
                      </div>
                      <span className={`font-mono tabular-nums font-semibold ${p.stock <= 20 ? 'text-[#B91C1C]' : 'text-[#14532D]'}`}>
                        {p.stock} left
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Recent Orders */}
            <div className="bg-white border border-[#E6DFC5] overflow-x-auto">
              <div className="p-5 border-b border-[#E6DFC5]">
                <h2 className="text-sm font-semibold text-[#14532D]">Recent Orders</h2>
              </div>
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FEF9E7] text-[#15803D] border-b border-[#E6DFC5]">
                  <tr>
                    <th className="py-3 px-4">Order</th>
                    <th className="py-3 px-4">Client</th>
                    <th className="py-3 px-4">Method</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#FEF3C7]">
                  {dashboard.recentOrders.map((o) => (
                    <tr key={o.id} className="hover:bg-[#FEF9E7]">
                      <td className="py-3 px-4 font-mono font-medium text-[#14532D]">{o.order_number}</td>
                      <td className="py-3 px-4 text-[#374151]">{o.customer_name}</td>
                      <td className="py-3 px-4 text-[#374151]">{o.payment_method}</td>
                      <td className="py-3 px-4 font-medium text-[#B91C1C]">{o.order_status}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-[#14532D]">{formatINR(o.total_amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 2. PRODUCTS */}
        {tab === 'products' && (
          <div className="space-y-6">
            {showProductForm && (
              <form onSubmit={handleSaveProduct} className="bg-white border border-[#E6DFC5] p-6 space-y-5">
                <div className="flex items-center justify-between pb-3 border-b border-[#E6DFC5]">
                  <h2 className="font-display text-2xl text-[#14532D]">
                    {editingProduct ? `Edit: ${editingProduct.name}` : 'Add New Product'}
                  </h2>
                  <button type="button" onClick={() => setShowProductForm(false)} className="text-[#15803D] hover:text-[#B91C1C]">
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                  <input type="text" required value={prodSku} onChange={(e) => setProdSku(e.target.value)} placeholder="SKU (e.g. B0DEMO0012)" className="border border-[#E6DFC5] px-3 py-2 font-mono" />
                  <input type="text" required value={prodName} onChange={(e) => setProdName(e.target.value)} placeholder="Product Name" className="sm:col-span-2 border border-[#E6DFC5] px-3 py-2" />
                  <select value={prodCatId} onChange={(e) => setProdCatId(Number(e.target.value))} className="border border-[#E6DFC5] px-3 py-2">
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                  <input type="text" value={prodSubcat} onChange={(e) => setProdSubcat(e.target.value)} placeholder="Subcategory" className="border border-[#E6DFC5] px-3 py-2" />
                  <label className="flex items-center gap-2 text-xs font-medium px-3 py-2 border border-[#E6DFC5]">
                    <input type="checkbox" checked={prodFeatured} onChange={(e) => setProdFeatured(e.target.checked)} />
                    Featured on Homepage
                  </label>
                  <div>
                    <label className="block text-[11px] text-[#15803D] mb-1">MRP (₹)</label>
                    <input type="number" required value={prodMrp} onChange={(e) => setProdMrp(Number(e.target.value))} className="w-full border border-[#E6DFC5] px-3 py-2 tabular-nums" />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#15803D] mb-1">Sale Price (₹)</label>
                    <input type="number" required value={prodSale} onChange={(e) => setProdSale(Number(e.target.value))} className="w-full border border-[#E6DFC5] px-3 py-2 tabular-nums" />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#15803D] mb-1">Stock Units</label>
                    <input type="number" required value={prodStock} onChange={(e) => setProdStock(Number(e.target.value))} className="w-full border border-[#E6DFC5] px-3 py-2 tabular-nums" />
                  </div>
                </div>

                <textarea required rows={3} value={prodDesc} onChange={(e) => setProdDesc(e.target.value)} placeholder="Luxury product description..." className="w-full border border-[#E6DFC5] px-3 py-2 text-sm" />

                {/* Multi-image manager */}
                <div className="space-y-2 border-t border-[#E6DFC5] pt-4">
                  <p className="text-xs font-semibold text-[#14532D]">Product Gallery ({prodImages.length})</p>
                  <div className="flex flex-wrap gap-3">
                    {prodImages.map((img, i) => (
                      <div key={i} className="relative w-20 h-20 border border-[#E6DFC5] bg-[#FEF3C7]">
                        <ProductVisual url={img.url} alt={img.altText || prodName} />
                        <button
                          type="button"
                          onClick={() => setProdImages((prev) => prev.filter((_, idx) => idx !== i))}
                          className="absolute -top-2 -right-2 w-5 h-5 bg-[#B91C1C] text-white flex items-center justify-center text-[10px]"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-2 pt-2">
                    <label className="px-3.5 py-2 border border-[#14532D] text-[#14532D] text-xs font-medium cursor-pointer flex items-center gap-1.5 hover:bg-[#FEF9E7]">
                      <Upload className="w-3.5 h-3.5" />
                      Upload Image File
                      <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                    </label>
                    <input
                      type="text"
                      value={newImgUrl}
                      onChange={(e) => setNewImgUrl(e.target.value)}
                      placeholder="Or paste image path / studio://..."
                      className="flex-1 min-w-[200px] border border-[#E6DFC5] px-3 py-2 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (newImgUrl.trim()) {
                          setProdImages((prev) => [...prev, { url: newImgUrl.trim(), altText: prodName, variantLabel: '' }]);
                          setNewImgUrl('');
                        }
                      }}
                      className="px-3.5 py-2 bg-[#FEF3C7] border border-[#E6DFC5] text-[#14532D] text-xs font-medium"
                    >
                      Add URL
                    </button>
                  </div>
                </div>

                {/* SEO Meta */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 border-t border-[#E6DFC5] pt-4">
                  <input type="text" value={prodSeoTitle} onChange={(e) => setProdSeoTitle(e.target.value)} placeholder="SEO Title" className="border border-[#E6DFC5] px-3 py-2 text-xs" />
                  <input type="text" value={prodSeoDesc} onChange={(e) => setProdSeoDesc(e.target.value)} placeholder="SEO Meta Description" className="border border-[#E6DFC5] px-3 py-2 text-xs" />
                </div>

                <div className="flex gap-3">
                  <button type="submit" className="px-6 py-2.5 bg-[#B91C1C] text-white text-xs font-medium hover:bg-[#14532D] transition-colors">
                    Save Product
                  </button>
                  <button type="button" onClick={() => setShowProductForm(false)} className="px-6 py-2.5 border border-[#E6DFC5] text-xs text-[#374151]">
                    Cancel
                  </button>
                </div>
              </form>
            )}

            <div className="bg-white border border-[#E6DFC5] overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FEF9E7] text-[#15803D] border-b border-[#E6DFC5]">
                  <tr>
                    <th className="py-3 px-4">SKU</th>
                    <th className="py-3 px-4">Product</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4 text-right">MRP</th>
                    <th className="py-3 px-4 text-right">Sale</th>
                    <th className="py-3 px-4 text-right">Stock</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#FEF3C7]">
                  {products.map((p) => (
                    <tr key={p.id} className="hover:bg-[#FEF9E7]">
                      <td className="py-3 px-4 font-mono text-[#14532D]">{p.sku}</td>
                      <td className="py-3 px-4 font-medium text-[#14532D]">{p.name}</td>
                      <td className="py-3 px-4 text-[#374151]">{p.category_name}</td>
                      <td className="py-3 px-4 text-right tabular-nums text-[#6B7280]">{formatINR(p.mrp)}</td>
                      <td className="py-3 px-4 text-right tabular-nums font-semibold text-[#14532D]">{formatINR(p.sale_price)}</td>
                      <td className="py-3 px-4 text-right tabular-nums text-[#14532D]">{p.stock}</td>
                      <td className="py-3 px-4 text-right space-x-3 whitespace-nowrap">
                        <button type="button" onClick={() => openProductEditor(p)} className="text-[#15803D] hover:text-[#14532D] hover:underline font-medium">
                          Edit
                        </button>
                        <button type="button" onClick={() => handleDeleteProduct(p.id)} className="text-[#B91C1C] hover:underline">
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 3. CATEGORIES */}
        {tab === 'categories' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white border border-[#E6DFC5] overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FEF9E7] text-[#15803D] border-b border-[#E6DFC5]">
                  <tr>
                    <th className="py-3 px-4">Name</th>
                    <th className="py-3 px-4">Slug</th>
                    <th className="py-3 px-4 text-right">Products</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#FEF3C7]">
                  {categories.map((c) => (
                    <tr key={c.id}>
                      <td className="py-3 px-4 font-medium text-[#14532D]">
                        {c.parent_id ? `↳ ${c.name}` : c.name}
                      </td>
                      <td className="py-3 px-4 font-mono text-[#15803D]">{c.slug}</td>
                      <td className="py-3 px-4 text-right tabular-nums">{c.product_count ?? 0}</td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await apiRequest(`/api/admin/categories/${c.id}`, { method: 'DELETE', token: adminToken });
                              loadTabData('categories');
                              refreshBootstrap();
                              notify('Category removed');
                            } catch (err) {
                              notify(err instanceof Error ? err.message : 'Cannot delete category', 'error');
                            }
                          }}
                          className="text-[#B91C1C] hover:underline"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  await apiRequest('/api/admin/categories', {
                    method: 'POST',
                    token: adminToken,
                    body: { name: catName, parentId: catParentId ? Number(catParentId) : null, description: catDesc },
                  });
                  setCatName('');
                  setCatDesc('');
                  loadTabData('categories');
                  refreshBootstrap();
                  notify('Category created');
                } catch (err) {
                  notify(err instanceof Error ? err.message : 'Failed to create category', 'error');
                }
              }}
              className="lg:col-span-5 bg-white border border-[#E6DFC5] p-6 space-y-4 h-fit"
            >
              <h2 className="font-display text-2xl text-[#14532D]">Create Category / Subcategory</h2>
              <input type="text" required value={catName} onChange={(e) => setCatName(e.target.value)} placeholder="Category Name" className="w-full border border-[#E6DFC5] px-3 py-2 text-sm" />
              <select value={catParentId} onChange={(e) => setCatParentId(e.target.value)} className="w-full border border-[#E6DFC5] px-3 py-2 text-sm">
                <option value="">Top-Level Category</option>
                {categories.filter((c) => !c.parent_id).map((c) => (
                  <option key={c.id} value={c.id}>Subcategory under {c.name}</option>
                ))}
              </select>
              <textarea rows={2} value={catDesc} onChange={(e) => setCatDesc(e.target.value)} placeholder="Description" className="w-full border border-[#E6DFC5] px-3 py-2 text-sm" />
              <button type="submit" className="px-5 py-2.5 bg-[#14532D] text-[#FEF08A] text-xs font-medium hover:bg-[#B91C1C] hover:text-white transition-colors">
                Save Category
              </button>
            </form>
          </div>
        )}

        {/* 4. ORDERS */}
        {tab === 'orders' && (
          <div className="space-y-4">
            {invoiceOrder && (
              <div className="bg-white border border-[#14532D] p-6 space-y-4">
                <div className="flex justify-between items-start border-b border-[#E6DFC5] pb-4">
                  <div>
                    <p className="font-display text-2xl font-semibold text-[#14532D]">Malabika Fashion — Tax Invoice</p>
                    <p className="text-xs text-[#15803D]">14 Junction Mall Promenade, City Centre, Durgapur, WB 713217</p>
                  </div>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => window.print()} className="px-3 py-1.5 border border-[#14532D] text-[#14532D] text-xs flex items-center gap-1">
                      <Printer className="w-3.5 h-3.5" /> Print
                    </button>
                    <button type="button" onClick={() => setInvoiceOrder(null)} className="px-3 py-1.5 text-xs text-[#B91C1C]">Close</button>
                  </div>
                </div>
                <div className="grid grid-cols-2 text-xs gap-4">
                  <div>
                    <p className="font-semibold text-[#14532D]">Billed To: {invoiceOrder.customer_name}</p>
                    <p className="text-[#374151]">{invoiceOrder.customer_email} · {invoiceOrder.customer_phone}</p>
                  </div>
                  <div className="text-right font-mono text-[#14532D]">
                    <p>Invoice #: {invoiceOrder.order_number}</p>
                    <p>Date: {invoiceOrder.created_at.slice(0, 10)}</p>
                    <p>Payment: {invoiceOrder.payment_method} ({invoiceOrder.payment_status})</p>
                  </div>
                </div>
                <table className="w-full text-xs border-t border-b border-[#E6DFC5]">
                  <thead>
                    <tr className="text-[#15803D]">
                      <th className="py-2 text-left">Item</th>
                      <th className="py-2 text-right">Qty</th>
                      <th className="py-2 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {invoiceOrder.items.map((it) => (
                      <tr key={it.id} className="border-t border-[#FEF3C7]">
                        <td className="py-2">{it.product_name} ({it.sku})</td>
                        <td className="py-2 text-right tabular-nums">{it.quantity}</td>
                        <td className="py-2 text-right tabular-nums">{formatINR(it.line_total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div className="text-right text-xs space-y-1 tabular-nums text-[#14532D]">
                  <p>Subtotal: {formatINR(invoiceOrder.subtotal)}</p>
                  <p>GST: {formatINR(invoiceOrder.tax_amount)}</p>
                  <p className="text-sm font-semibold">Grand Total: {formatINR(invoiceOrder.total_amount)}</p>
                </div>
              </div>
            )}

            <div className="bg-white border border-[#E6DFC5] overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FEF9E7] text-[#15803D] border-b border-[#E6DFC5]">
                  <tr>
                    <th className="py-3 px-4">Order #</th>
                    <th className="py-3 px-4">Customer</th>
                    <th className="py-3 px-4">Payment</th>
                    <th className="py-3 px-4 text-right">Total</th>
                    <th className="py-3 px-4">Update Status</th>
                    <th className="py-3 px-4 text-right">Invoice</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#FEF3C7]">
                  {orders.map((ord) => (
                    <tr key={ord.id}>
                      <td className="py-3 px-4 font-mono font-semibold text-[#14532D]">{ord.order_number}</td>
                      <td className="py-3 px-4">
                        <p className="font-medium text-[#14532D]">{ord.customer_name}</p>
                        <p className="text-[#15803D]">{ord.customer_email}</p>
                      </td>
                      <td className="py-3 px-4">{ord.payment_method} · {ord.payment_status}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-[#14532D]">{formatINR(ord.total_amount)}</td>
                      <td className="py-3 px-4">
                        <select
                          value={ord.order_status}
                          onChange={async (e) => {
                            try {
                              await apiRequest(`/api/admin/orders/${ord.id}`, {
                                method: 'PATCH',
                                token: adminToken,
                                body: { orderStatus: e.target.value },
                              });
                              loadTabData('orders');
                              notify(`Order ${ord.order_number} updated`);
                            } catch (err) {
                              notify(err instanceof Error ? err.message : 'Update failed', 'error');
                            }
                          }}
                          className="border border-[#E6DFC5] px-2.5 py-1.5 bg-[#FEF9E7]"
                        >
                          {['Confirmed', 'Processing', 'Shipped', 'Out for Delivery', 'Delivered', 'Cancelled', 'Refunded'].map((st) => (
                            <option key={st} value={st}>{st}</option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button type="button" onClick={() => setInvoiceOrder(ord)} className="text-[#B91C1C] hover:underline font-medium">
                          Invoice
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 5. CUSTOMERS */}
        {tab === 'customers' && (
          <div className="bg-white border border-[#E6DFC5] overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FEF9E7] text-[#15803D] border-b border-[#E6DFC5]">
                <tr>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Email</th>
                  <th className="py-3 px-4 text-right">Orders</th>
                  <th className="py-3 px-4 text-right">Total Spent</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#FEF3C7]">
                {customers.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-[#15803D]">No registered customer accounts yet.</td>
                  </tr>
                ) : (
                  customers.map((c) => (
                    <tr key={c.id}>
                      <td className="py-3 px-4 font-medium text-[#14532D]">{c.name}</td>
                      <td className="py-3 px-4 text-[#374151]">{c.email}</td>
                      <td className="py-3 px-4 text-right tabular-nums">{c.order_count}</td>
                      <td className="py-3 px-4 text-right tabular-nums font-semibold text-[#14532D]">{formatINR(c.total_spent)}</td>
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={async () => {
                            const next = c.status === 'active' ? 'suspended' : 'active';
                            await apiRequest(`/api/admin/customers/${c.id}`, {
                              method: 'PATCH',
                              token: adminToken,
                              body: { status: next },
                            });
                            loadTabData('customers');
                            notify(`Customer set to ${next}`);
                          }}
                          className="px-2.5 py-1 border border-[#E6DFC5] text-xs capitalize text-[#14532D]"
                        >
                          {c.status}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* 6. MARKETING */}
        {tab === 'marketing' && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 bg-white border border-[#E6DFC5] p-6 space-y-4">
                <h2 className="text-sm font-semibold text-[#14532D]">Active Coupons</h2>
                <div className="divide-y divide-[#FEF3C7] text-xs">
                  {coupons.map((cp) => (
                    <div key={cp.id} className="py-3 flex items-center justify-between gap-4">
                      <div>
                        <p className="font-mono font-semibold text-[#14532D]">{cp.code} ({cp.discount_type === 'percent' ? `${cp.discount_value}%` : formatINR(cp.discount_value)})</p>
                        <p className="text-[#15803D]">{cp.description} · Used {cp.usage_count} times</p>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          await apiRequest(`/api/admin/coupons/${cp.id}`, { method: 'DELETE', token: adminToken });
                          loadTabData('marketing');
                        }}
                        className="text-[#B91C1C]"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await apiRequest('/api/admin/coupons', {
                    method: 'POST',
                    token: adminToken,
                    body: { code: cpCode, description: cpDesc, discountType: cpType, discountValue: Number(cpVal), minOrderAmount: Number(cpMin) },
                  });
                  setCpCode('');
                  setCpDesc('');
                  loadTabData('marketing');
                  notify('Coupon created');
                }}
                className="lg:col-span-5 bg-white border border-[#E6DFC5] p-6 space-y-3"
              >
                <h2 className="text-sm font-semibold text-[#14532D]">Create Coupon</h2>
                <input type="text" required value={cpCode} onChange={(e) => setCpCode(e.target.value)} placeholder="Code (e.g. FESTIVE20)" className="w-full border border-[#E6DFC5] px-3 py-2 text-xs uppercase font-mono" />
                <input type="text" required value={cpDesc} onChange={(e) => setCpDesc(e.target.value)} placeholder="Description" className="w-full border border-[#E6DFC5] px-3 py-2 text-xs" />
                <div className="grid grid-cols-3 gap-2">
                  <select value={cpType} onChange={(e) => setCpType(e.target.value as 'percent' | 'flat')} className="border border-[#E6DFC5] px-2 py-2 text-xs">
                    <option value="percent">% Off</option>
                    <option value="flat">Flat ₹</option>
                  </select>
                  <input type="number" required value={cpVal} onChange={(e) => setCpVal(Number(e.target.value))} placeholder="Value" className="border border-[#E6DFC5] px-2 py-2 text-xs" />
                  <input type="number" required value={cpMin} onChange={(e) => setCpMin(Number(e.target.value))} placeholder="Min ₹" className="border border-[#E6DFC5] px-2 py-2 text-xs" />
                </div>
                <button type="submit" className="px-4 py-2 bg-[#B91C1C] text-white text-xs font-medium hover:bg-[#14532D] transition-colors">Add Coupon</button>
              </form>
            </div>

            {/* Banners */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 bg-white border border-[#E6DFC5] p-6 space-y-3">
                <h2 className="text-sm font-semibold text-[#14532D]">Storefront Banners ({banners.length})</h2>
                {banners.map((b) => (
                  <div key={b.id} className="p-3 border border-[#E6DFC5] flex justify-between items-center text-xs">
                    <div>
                      <p className="font-semibold text-[#14532D]">{b.title}</p>
                      <p className="text-[#15803D]">{b.placement} → {b.cta_link}</p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await apiRequest(`/api/admin/banners/${b.id}`, { method: 'DELETE', token: adminToken });
                        loadTabData('marketing');
                        refreshBootstrap();
                      }}
                      className="text-[#B91C1C]"
                    >
                      Delete
                    </button>
                  </div>
                ))}
              </div>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await apiRequest('/api/admin/banners', {
                    method: 'POST',
                    token: adminToken,
                    body: { title: bnTitle, subtitle: bnSub, ctaLabel: bnCta, ctaLink: bnLink, placement: bnPlace },
                  });
                  setBnTitle('');
                  setBnSub('');
                  loadTabData('marketing');
                  refreshBootstrap();
                  notify('Banner added');
                }}
                className="lg:col-span-5 bg-white border border-[#E6DFC5] p-6 space-y-3"
              >
                <h2 className="text-sm font-semibold text-[#14532D]">Add Storefront Banner</h2>
                <input type="text" required value={bnTitle} onChange={(e) => setBnTitle(e.target.value)} placeholder="Banner Title" className="w-full border border-[#E6DFC5] px-3 py-2 text-xs" />
                <input type="text" value={bnSub} onChange={(e) => setBnSub(e.target.value)} placeholder="Subtitle" className="w-full border border-[#E6DFC5] px-3 py-2 text-xs" />
                <div className="grid grid-cols-3 gap-2">
                  <select value={bnPlace} onChange={(e) => setBnPlace(e.target.value as 'promo_bar' | 'hero')} className="border border-[#E6DFC5] px-2 py-2 text-xs">
                    <option value="promo_bar">Top Bar</option>
                    <option value="hero">Hero</option>
                  </select>
                  <input type="text" value={bnCta} onChange={(e) => setBnCta(e.target.value)} placeholder="CTA" className="border border-[#E6DFC5] px-2 py-2 text-xs" />
                  <input type="text" value={bnLink} onChange={(e) => setBnLink(e.target.value)} placeholder="/shop" className="border border-[#E6DFC5] px-2 py-2 text-xs" />
                </div>
                <button type="submit" className="px-4 py-2 bg-[#14532D] text-[#FEF08A] text-xs font-medium hover:bg-[#B91C1C] hover:text-white transition-colors">Publish Banner</button>
              </form>
            </div>

            {/* Newsletter Subscribers & Outbound Email Log */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white border border-[#E6DFC5] p-6 space-y-3">
                <h2 className="text-sm font-semibold text-[#14532D]">Newsletter Subscribers ({subscribers.length})</h2>
                <div className="divide-y divide-[#FEF3C7] text-xs max-h-56 overflow-y-auto">
                  {subscribers.map((s) => (
                    <div key={s.id} className="py-2 flex justify-between">
                      <span className="text-[#14532D]">{s.email}</span>
                      <span className="text-[#15803D] tabular-nums">{s.created_at.slice(0, 10)}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="bg-white border border-[#E6DFC5] p-6 space-y-3">
                <h2 className="text-sm font-semibold text-[#14532D]">Email Notification Dispatch Log</h2>
                <div className="divide-y divide-[#FEF3C7] text-xs max-h-56 overflow-y-auto">
                  {emailLogs.map((e) => (
                    <div key={e.id} className="py-2">
                      <p className="font-medium text-[#14532D]">{e.subject}</p>
                      <p className="text-[#15803D]">To: {e.recipient_email} · {e.created_at.slice(0, 16)}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 7. REVIEWS */}
        {tab === 'reviews' && (
          <div className="bg-white border border-[#E6DFC5] divide-y divide-[#FEF3C7]">
            {reviews.map((r) => (
              <div key={r.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
                <div className="space-y-1">
                  <p className="font-semibold text-[#14532D]">{r.title} ({r.rating}★) — {r.product_name}</p>
                  <p className="text-[#374151]">{r.comment}</p>
                  <p className="text-[#15803D]">By {r.author_name} · Status: <span className="font-medium uppercase">{r.status}</span></p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={async () => {
                      await apiRequest(`/api/admin/reviews/${r.id}`, { method: 'PATCH', token: adminToken, body: { status: 'approved' } });
                      loadTabData('reviews');
                    }}
                    className="px-3 py-1.5 border border-[#15803D] text-[#15803D] flex items-center gap-1"
                  >
                    <Check className="w-3 h-3" /> Approve
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await apiRequest(`/api/admin/reviews/${r.id}`, { method: 'PATCH', token: adminToken, body: { status: 'rejected' } });
                      loadTabData('reviews');
                    }}
                    className="px-3 py-1.5 border border-[#E6DFC5] text-[#374151]"
                  >
                    Reject
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await apiRequest(`/api/admin/reviews/${r.id}`, { method: 'DELETE', token: adminToken });
                      loadTabData('reviews');
                    }}
                    className="px-3 py-1.5 text-[#B91C1C]"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* 8. WEBSITE & SECURITY */}
        {tab === 'website' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await apiRequest('/api/admin/settings', { method: 'PUT', token: adminToken, body: siteSettings });
                refreshBootstrap();
                notify('Storefront settings saved');
              }}
              className="lg:col-span-7 bg-white border border-[#E6DFC5] p-6 space-y-4 text-xs"
            >
              <h2 className="text-sm font-semibold text-[#14532D]">Storefront, Shipping, Tax & SEO Metadata</h2>
              {Object.entries(siteSettings).map(([key, val]) => (
                <div key={key} className="space-y-1">
                  <label className="block font-medium text-[#374151] uppercase">{key.replace(/_/g, ' ')}</label>
                  <input
                    type="text"
                    value={val}
                    onChange={(e) => setSiteSettings((prev) => ({ ...prev, [key]: e.target.value }))}
                    className="w-full border border-[#E6DFC5] bg-[#FEF9E7] px-3 py-2 text-sm"
                  />
                </div>
              ))}
              <button type="submit" className="px-5 py-2.5 bg-[#B91C1C] text-white text-xs font-medium hover:bg-[#14532D] transition-colors">
                Save Website Settings
              </button>
            </form>

            <div className="lg:col-span-5 space-y-6">
              {adminUser.id !== 0 && (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    try {
                      await apiRequest('/api/admin/profile', {
                        method: 'PATCH',
                        token: adminToken,
                        body: { name: myAdminName, ...(myNewPass ? { currentPassword: myCurrPass, newPassword: myNewPass } : {}) },
                      });
                      setMyCurrPass('');
                      setMyNewPass('');
                      notify('Admin profile updated');
                    } catch (err) {
                      notify(err instanceof Error ? err.message : 'Update failed', 'error');
                    }
                  }}
                  className="bg-white border border-[#E6DFC5] p-6 space-y-3 text-xs"
                >
                  <h2 className="text-sm font-semibold text-[#14532D] flex items-center gap-1.5"><Shield className="w-4 h-4 text-[#B91C1C]" /> My Admin Profile & Password</h2>
                  <input type="text" required value={myAdminName} onChange={(e) => setMyAdminName(e.target.value)} placeholder="Name" className="w-full border border-[#E6DFC5] px-3 py-2" />
                  <input type="password" value={myCurrPass} onChange={(e) => setMyCurrPass(e.target.value)} placeholder="Current Password" className="w-full border border-[#E6DFC5] px-3 py-2" />
                  <input type="password" minLength={8} value={myNewPass} onChange={(e) => setMyNewPass(e.target.value)} placeholder="New Password (optional)" className="w-full border border-[#E6DFC5] px-3 py-2" />
                  <button type="submit" className="px-4 py-2 bg-[#14532D] text-[#FEF08A] font-medium hover:bg-[#B91C1C] hover:text-white transition-colors">Update Security</button>
                </form>
              )}

              <div className="bg-white border border-[#E6DFC5] p-6 space-y-4 text-xs">
                <h2 className="text-sm font-semibold text-[#14532D]">Team Roles ({team.length})</h2>
                <div className="divide-y divide-[#FEF3C7]">
                  {team.map((m) => (
                    <div key={m.id} className="py-2 flex justify-between">
                      <div>
                        <p className="font-medium text-[#14532D]">{m.name}</p>
                        <p className="text-[#15803D]">{m.email}</p>
                      </div>
                      <span className="uppercase font-mono text-[#B91C1C]">{m.role}</span>
                    </div>
                  ))}
                </div>
                {adminUser.role === 'admin' && (
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      try {
                        await apiRequest('/api/admin/team', {
                          method: 'POST',
                          token: adminToken,
                          body: { name: teamName, email: teamEmail, password: teamPassword, role: teamRole },
                        });
                        setTeamName('');
                        setTeamEmail('');
                        setTeamPassword('');
                        loadTabData('website');
                        notify('Team member added');
                      } catch (err) {
                        notify(err instanceof Error ? err.message : 'Unable to add member', 'error');
                      }
                    }}
                    className="space-y-2.5 pt-3 border-t border-[#E6DFC5]"
                  >
                    <p className="font-semibold text-[#14532D]">Add Admin / Manager</p>
                    <input type="text" required value={teamName} onChange={(e) => setTeamName(e.target.value)} placeholder="Full Name" className="w-full border border-[#E6DFC5] px-3 py-2" />
                    <input type="email" required value={teamEmail} onChange={(e) => setTeamEmail(e.target.value)} placeholder="Email" className="w-full border border-[#E6DFC5] px-3 py-2" />
                    <div className="grid grid-cols-2 gap-2">
                      <input type="password" required minLength={8} value={teamPassword} onChange={(e) => setTeamPassword(e.target.value)} placeholder="Password (8+ chars)" className="border border-[#E6DFC5] px-3 py-2" />
                      <select value={teamRole} onChange={(e) => setTeamRole(e.target.value as 'admin' | 'manager')} className="border border-[#E6DFC5] px-3 py-2">
                        <option value="manager">Manager</option>
                        <option value="admin">Admin</option>
                      </select>
                    </div>
                    <button type="submit" className="px-4 py-2 bg-[#14532D] text-[#FEF08A] font-medium hover:bg-[#B91C1C] hover:text-white transition-colors">Invite Member</button>
                  </form>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
