import { CartDrawer } from './components/CartDrawer';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { StoreProvider, useStore } from './context/StoreContext';
import { AccountPage, AuthPage, OrderTrackingPage, WishlistPage } from './pages/AccountPages';
import { AdminPage } from './pages/AdminPage';
import { CartPage, CheckoutPage } from './pages/CartAndCheckoutPages';
import { AboutPage, BlogPage, ContactPage, FaqPage, PolicyPage } from './pages/EditorialPages';
import { HomePage } from './pages/HomePage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { ShopPage } from './pages/ShopPage';

function RouterView() {
  const { path } = useStore();
  const [pathname, searchStr = ''] = path.split('?');
  const cleanPath = pathname.replace(/\/+$/, '') || '/';
  const query = new URLSearchParams(searchStr);

  if (cleanPath === '/admin' || cleanPath.startsWith('/admin/')) {
    return <AdminPage />;
  }

  let content = <HomePage />;

  if (cleanPath === '/' || cleanPath === '/home') {
    content = <HomePage />;
  } else if (cleanPath === '/shop') {
    content = <ShopPage initialCategory="all" />;
  } else if (cleanPath.startsWith('/category/')) {
    const slug = cleanPath.replace('/category/', '');
    content = <ShopPage initialCategory={slug} />;
  } else if (cleanPath === '/search') {
    content = <ShopPage initialCategory="all" initialSearch={query.get('q') || ''} />;
  } else if (cleanPath.startsWith('/product/')) {
    const slug = cleanPath.replace('/product/', '');
    content = <ProductDetailPage slug={slug} />;
  } else if (cleanPath === '/cart') {
    content = <CartPage />;
  } else if (cleanPath === '/checkout') {
    content = <CheckoutPage />;
  } else if (cleanPath === '/login') {
    content = <AuthPage mode="login" />;
  } else if (cleanPath === '/register') {
    content = <AuthPage mode="register" />;
  } else if (cleanPath === '/account') {
    content = <AccountPage />;
  } else if (cleanPath === '/wishlist') {
    content = <WishlistPage />;
  } else if (cleanPath === '/track-order') {
    content = <OrderTrackingPage initialOrder={query.get('order') || ''} />;
  } else if (cleanPath === '/about') {
    content = <AboutPage />;
  } else if (cleanPath === '/contact') {
    content = <ContactPage />;
  } else if (cleanPath === '/faq') {
    content = <FaqPage />;
  } else if (cleanPath === '/blog') {
    content = <BlogPage />;
  } else if (cleanPath.startsWith('/blog/')) {
    content = <BlogPage slug={cleanPath.replace('/blog/', '')} />;
  } else if (
    cleanPath === '/privacy-policy' ||
    cleanPath === '/terms' ||
    cleanPath === '/shipping-policy' ||
    cleanPath === '/return-refund-policy'
  ) {
    content = <PolicyPage type={cleanPath.slice(1)} />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FFFDF5] text-[#14532D]">
      <Header />
      <main className="flex-1">{content}</main>
      <Footer />
      <CartDrawer />
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <RouterView />
    </StoreProvider>
  );
}
