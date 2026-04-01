import { useEffect, useMemo, useState } from 'react';
import {
  BrowserRouter,
  Link,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from 'react-router-dom';
import http from './api/http';
import './App.css';
import SplashPage from './SplashPage';
import LandingPage from './LandingPage';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5001/api';
const API_ORIGIN = new URL(API_BASE, window.location.origin).origin;
const FLASK_ORIGIN = import.meta.env.VITE_FLASK_BASE_URL || 'http://localhost:5000';

const MEN_FILTERS = ['tshirt', 'shirts', 'jackets'];
const WOMEN_FILTERS = ['dresses', 'jackets', 'tops'];
const EMPTY_CART = { items: [], totalAmount: 0 };

const HOME_SLIDES = [
  {
    image: '/assets/mens/tshirts/tshirt-1.jpg',
    title: 'Elevated Everyday Fits',
    subtitle: 'AI-first styling with premium comfort.',
  },
  {
    image: '/assets/mens/jackets/jacket1.png',
    title: 'Smart Layered Looks',
    subtitle: 'Sharper silhouettes for modern wardrobes.',
  },
  {
    image: '/assets/women/tops/06429_00.jpg',
    title: 'Refined Minimal Elegance',
    subtitle: 'Beautiful staples designed to stand out.',
  },
];

const toAssetUrl = (path) => {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  if (path.startsWith('/uploads/')) return `${FLASK_ORIGIN}${path}`;
  return `${API_ORIGIN}${path}`;
};

const starsFromRating = (rating = 0) => {
  const rounded = Math.round(Number(rating) || 0);
  return '★'.repeat(Math.max(0, rounded)).padEnd(5, '☆');
};

const ORDER_STEPS = ['placed', 'processing', 'shipped', 'delivered'];

function ProtectedRoute({ token, children, message = 'Please login to access this feature.' }) {
  const location = useLocation();
  if (!token) {
    return <Navigate to="/login" replace state={{ protectedMessage: message, from: location.pathname }} />;
  }
  return children;
}

function AdminRoute({ token, user, children }) {
  const location = useLocation();
  if (!token) {
    return <Navigate to="/admin/login" replace state={{ protectedMessage: 'Please login as admin.' }} />;
  }
  if (!user) {
    return <div className="mx-auto max-w-5xl px-4 pt-8">Loading admin profile...</div>;
  }
  if (user.role !== 'admin') {
    return <Navigate to="/" replace state={{ protectedMessage: 'Admin access required.', from: location.pathname }} />;
  }
  return children;
}

function App() {
  return (
    <BrowserRouter>
      <StoreApp />
    </BrowserRouter>
  );
}

function StoreApp() {
  const navigate = useNavigate();
  const location = useLocation();

  const [token, setToken] = useState(localStorage.getItem('auth_token'));
  const [user, setUser] = useState(null);
  const [cart, setCart] = useState(EMPTY_CART);
  const [orders, setOrders] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [featured, setFeatured] = useState([]);
  const [message, setMessage] = useState('');

  /* ── Splash redirect: only on first visit of the session ── */
  useEffect(() => {
    const seen = sessionStorage.getItem('fitmatch_splash_seen');
    if (!seen && location.pathname === '/') {
      sessionStorage.setItem('fitmatch_splash_seen', '1');
      navigate('/splash', { replace: true });
    }
  }, []);

  const cartCount = useMemo(
    () => cart.items.reduce((sum, item) => sum + Number(item.quantity || 0), 0),
    [cart.items]
  );

  const loadMe = async () => {
    if (!token) {
      setUser(null);
      return;
    }
    const { data } = await http.get('/auth/me');
    setUser(data.user || null);
  };

  const loadFeatured = async () => {
    const { data } = await http.get('/products?limit=8');
    setFeatured(data.items || []);
  };

  const loadCart = async () => {
    if (!token) {
      setCart(EMPTY_CART);
      return;
    }
    const { data } = await http.get('/cart');
    setCart(data || EMPTY_CART);
  };

  const loadFavorites = async () => {
    if (!token) {
      setFavorites([]);
      return;
    }
    const { data } = await http.get('/favorites');
    setFavorites(data.items || []);
  };

  const loadOrders = async () => {
    if (!token) {
      setOrders([]);
      return;
    }
    const { data } = await http.get('/orders/my');
    setOrders(data.items || []);
  };

  useEffect(() => {
    loadFeatured().catch(() => { });
  }, []);

  useEffect(() => {
    if (!token) {
      setUser(null);
      setCart(EMPTY_CART);
      setOrders([]);
      setFavorites([]);
      return;
    }

    Promise.all([loadMe(), loadCart(), loadFavorites(), loadOrders()]).catch(() => {
      localStorage.removeItem('auth_token');
      setToken(null);
      setMessage('Session expired. Please login again.');
    });
  }, [token]);

  useEffect(() => {
    if (!message) return undefined;
    const timeoutHandle = setTimeout(() => {
      setMessage('');
    }, 3000);
    return () => clearTimeout(timeoutHandle);
  }, [message]);

  const onAuthSuccess = (payload) => {
    localStorage.setItem('auth_token', payload.token);
    setToken(payload.token);
    setUser(payload.user || null);
    setMessage(payload.user?.role === 'admin' ? 'Admin login successful' : 'Logged in successfully');
  };

  const logout = () => {
    localStorage.removeItem('auth_token');
    setToken(null);
    setUser(null);
    setCart(EMPTY_CART);
    setOrders([]);
    setFavorites([]);
    setMessage('Logged out');
    navigate('/login');
  };

  const isFavorite = (productId) => favorites.some((item) => item.product?._id === productId);

  const toggleFavorite = async (productId) => {
    if (!token) {
      setMessage('Please login to access this feature.');
      navigate('/login', { state: { protectedMessage: 'Please login to access this feature.' } });
      return;
    }

    try {
      const exists = isFavorite(productId);
      const { data } = exists
        ? await http.delete(`/favorites/${productId}`)
        : await http.post(`/favorites/${productId}`);
      setFavorites(data.items || []);
      setMessage(exists ? 'Removed from wishlist' : 'Saved to wishlist');
    } catch {
      setMessage('Unable to update wishlist right now.');
    }
  };

  const addToCart = async (productId, size = 'M') => {
    if (!token) {
      setMessage('Please login to access this feature.');
      navigate('/login', { state: { protectedMessage: 'Please login to access this feature.' } });
      return false;
    }

    try {
      const { data } = await http.post('/cart/items', { productId, size, quantity: 1 });
      setCart(data || EMPTY_CART);
      setMessage('Added to cart');
      return true;
    } catch {
      setMessage('Unable to add product to cart.');
      return false;
    }
  };

  const updateCartItem = async (itemId, action) => {
    try {
      const { data } = await http.patch(`/cart/items/${itemId}`, { action });
      setCart(data || EMPTY_CART);
    } catch {
      setMessage('Unable to update cart.');
    }
  };

  const removeCartItem = async (itemId) => {
    try {
      const { data } = await http.delete(`/cart/items/${itemId}`);
      setCart(data || EMPTY_CART);
    } catch {
      setMessage('Unable to remove item.');
    }
  };

  const checkout = async (paymentMethod, transactionRef, couponCode = '', shippingAddress) => {
    const { data } = await http.post('/orders/checkout', { paymentMethod, transactionRef, couponCode, shippingAddress });
    setMessage(data.message || 'Order placed successfully');
    await loadCart();
    await loadOrders();
    return data.order;
  };

  const hideNavbar = ['/login', '/register', '/admin/login', '/admin/register', '/splash', '/landing'].includes(location.pathname);

  return (
    <div className="min-h-screen bg-black text-white">
      {!hideNavbar && (
        <header className="sticky top-0 z-50 border-b border-white/10 bg-black/70 backdrop-blur-2xl shadow-[0_1px_0_rgba(255,255,255,0.06)]">
          <nav className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
            <Link to="/landing" className="text-xl font-black tracking-tight text-white group">
              <span className="bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent group-hover:from-cyan-400 group-hover:to-blue-400 transition-all duration-500">Fitmatch</span>
              <span className="ml-1 text-white/90">AI</span>
            </Link>
            <div className="flex flex-wrap items-center gap-3 text-sm">
              <Link className="nav-link" to="/">Home</Link>
              <Link className="nav-link" to="/men">Men</Link>
              <Link className="nav-link" to="/women">Women</Link>
              <Link className="nav-link" to="/favorites">wishlist ({favorites.length})</Link>
              <Link className="nav-link" to="/cart">Cart ({cartCount})</Link>
              {token && <Link className="nav-link" to="/orders">Orders</Link>}
              {token && <Link className="nav-link" to="/addresses">Addresses</Link>}
              {!token ? (
                <Link className="nav-link font-semibold text-white/90" to="/login">Login</Link>
              ) : (
                <>
                  <Link className="nav-link" to="/profile">Profile</Link>
                  {user?.role === 'admin' && <Link className="nav-link text-emerald-300" to="/admin">Dashboard</Link>}
                  <button type="button" className="nav-link text-red-400" onClick={logout}>Logout</button>
                </>
              )}
            </div>
          </nav>
        </header>
      )}

      {message && (
        <div className="flex items-center gap-3">
          <span className="h-2 w-2 rounded-full bg-cyan-400 animate-pulse" />
          {message}
        </div>
      )}

      <main className="pb-12">
        <Routes>
          <Route path="/splash" element={<SplashPage />} />
          <Route
            path="/landing"
            element={
              <LandingPage
                cartCount={cartCount}
                token={token}
                logout={logout}
              />
            }
          />
          <Route
            path="/"
            element={(
              <HomePage
                featured={featured}
                token={token}
                addToCart={addToCart}
                toggleFavorite={toggleFavorite}
                isFavorite={isFavorite}
              />
            )}
          />
          <Route path="/login" element={<AuthPage mode="login" onSuccess={onAuthSuccess} />} />
          <Route path="/register" element={<AuthPage mode="register" onSuccess={onAuthSuccess} />} />
          <Route path="/admin/login" element={<AuthPage mode="login" adminMode onSuccess={onAuthSuccess} />} />
          <Route path="/admin/register" element={<AuthPage mode="register" adminMode onSuccess={onAuthSuccess} />} />

          <Route
            path="/men"
            element={(
              <CollectionPage
                gender="men"
                filters={MEN_FILTERS}
                token={token}
                addToCart={addToCart}
                toggleFavorite={toggleFavorite}
                isFavorite={isFavorite}
              />
            )}
          />

          <Route
            path="/women"
            element={(
              <CollectionPage
                gender="women"
                filters={WOMEN_FILTERS}
                token={token}
                addToCart={addToCart}
                toggleFavorite={toggleFavorite}
                isFavorite={isFavorite}
              />
            )}
          />

          <Route
            path="/product/:id"
            element={(
              <ProductDetailsPage
                token={token}
                addToCart={addToCart}
                toggleFavorite={toggleFavorite}
                isFavorite={isFavorite}
              />
            )}
          />

          <Route
            path="/favorites"
            element={(
              <ProtectedRoute token={token}>
                <FavoritesPage favorites={favorites} addToCart={addToCart} toggleFavorite={toggleFavorite} />
              </ProtectedRoute>
            )}
          />

          <Route
            path="/cart"
            element={(
              <ProtectedRoute token={token}>
                <CartPage cart={cart} updateCartItem={updateCartItem} removeCartItem={removeCartItem} />
              </ProtectedRoute>
            )}
          />

          <Route
            path="/checkout"
            element={(
              <ProtectedRoute token={token}>
                <CheckoutPage cart={cart} user={user} onCheckout={checkout} />
              </ProtectedRoute>
            )}
          />

          <Route
            path="/orders"
            element={(
              <ProtectedRoute token={token}>
                <OrdersPage orders={orders} />
              </ProtectedRoute>
            )}
          />

          <Route
            path="/admin"
            element={(
              <AdminRoute token={token} user={user}>
                <AdminDashboard />
              </AdminRoute>
            )}
          />

          <Route
            path="/profile"
            element={(
              <ProtectedRoute token={token}>
                <ProfilePage user={user} setUser={setUser} />
              </ProtectedRoute>
            )}
          />

          <Route
            path="/addresses"
            element={(
              <ProtectedRoute token={token}>
                <AddressesPage user={user} setUser={setUser} />
              </ProtectedRoute>
            )}
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      {!hideNavbar && (
        <footer className="border-t border-white/6 bg-[#030308] py-8 text-center text-sm text-white/30">
          <p>© 2026 Fitmatch AI. All rights reserved.</p>
          <p className="mt-1 text-xs text-white/20">Powered by MERN + Flask AI + Three.js</p>
        </footer>
      )}
    </div>
  );
}

function HomePage({ featured, token, addToCart, toggleFavorite, isFavorite }) {
  const navigate = useNavigate();
  const [activeSlide, setActiveSlide] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % HOME_SLIDES.length);
    }, 3600);
    return () => clearInterval(timer);
  }, []);

  const slide = HOME_SLIDES[activeSlide];

  return (
    <div className="mx-auto max-w-7xl px-6 pt-12">
      <section className="group relative grid gap-6 rounded-[2rem] border border-white/10 bg-gradient-to-br from-blue-950/40 to-black p-8 shadow-2xl overflow-hidden md:grid-cols-2 lg:p-12">
        <div className="absolute -top-40 -left-40 h-80 w-80 rounded-full bg-blue-600/20 blur-[100px]" />

        <div className="relative z-10 flex flex-col justify-center space-y-6">
          <p className="text-xs font-semibold uppercase tracking-widest text-cyan-400">Premium Virtual Fitting</p>
          <h1 className="text-5xl font-black leading-tight tracking-tight md:text-6xl text-white">
            Try Clothes with AI,
            <span className="block mt-2 bg-gradient-to-r from-blue-400 via-cyan-400 to-indigo-400 bg-clip-text text-transparent">Look Premium.</span>
          </h1>
          <p className="max-w-md text-base leading-relaxed text-white/50">Upload your photo, preview outfits, get body measurements, and receive accurate size recommendations.</p>
          <div className="flex flex-wrap gap-4 pt-4">
            <Link to="/men" className="group relative inline-flex items-center gap-2 overflow-hidden rounded-full bg-gradient-to-r from-blue-600 to-cyan-600 px-8 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-500/25 transition-all hover:scale-105">
              <span>Shop Men</span>
            </Link>
            <Link to="/women" className="inline-flex rounded-full border border-white/15 bg-white/5 px-8 py-3.5 text-sm font-bold text-white backdrop-blur transition hover:bg-white/10 hover:border-white/30">
              Shop Women
            </Link>
          </div>
        </div>

        <div className="relative z-10 overflow-hidden rounded-3xl border border-white/10 bg-black/40 p-2 shadow-2xl backdrop-blur-sm">
          <img src={toAssetUrl(slide.image)} alt={slide.title} className="h-[400px] w-full rounded-[1.25rem] object-cover transition-transform duration-700 hover:scale-105" />
          <div className="absolute bottom-6 left-6 right-6 rounded-2xl border border-white/10 bg-black/60 p-4 backdrop-blur-md">
            <p className="mb-1 text-[10px] font-bold uppercase tracking-widest text-blue-300">Featured Style</p>
            <h3 className="text-lg font-bold text-white">{slide.title}</h3>
            <p className="mt-1 text-xs text-white/60">{slide.subtitle}</p>
          </div>
        </div>
      </section>

      <section className="mt-20">
        <div className="mb-10 flex items-end justify-between">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-cyan-400">Discover</p>
            <h2 className="text-3xl font-black text-white">Featured Products</h2>
          </div>
          <Link to="/men" className="text-sm font-semibold text-white/50 hover:text-cyan-400 transition-colors">View All →</Link>
        </div>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {featured.slice(0, 8).map((product) => (
            <article key={product._id} className="group relative overflow-hidden rounded-3xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm transition-all duration-500 hover:-translate-y-2 hover:border-white/20 hover:bg-white/10 hover:shadow-2xl hover:shadow-blue-500/20">
              <Link to={`/product/${product._id}`} className="block relative overflow-hidden rounded-2xl bg-black">
                <img src={toAssetUrl(product.image)} alt={product.name} className="h-72 w-full object-cover opacity-90 transition-all duration-700 group-hover:scale-110 group-hover:opacity-100" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
              </Link>
              <div className="mt-5 px-1">
                <p className="mb-1 text-[10px] font-bold uppercase tracking-widest text-cyan-400/80">{product.brand}</p>
                <Link to={`/product/${product._id}`}>
                  <h3 className="line-clamp-1 text-base font-bold text-white transition-colors group-hover:text-cyan-300">{product.name}</h3>
                </Link>
                <div className="mt-2 flex items-center justify-between">
                  <p className="text-xl font-black text-white">₹{product.price}</p>
                  <p className="flex items-center gap-1 text-xs font-medium text-yellow-400">
                    ★ {Number(product.rating || 0).toFixed(1)}
                  </p>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3 opacity-0 translate-y-4 transition-all duration-300 group-hover:opacity-100 group-hover:translate-y-0">
                <button
                  type="button"
                  className="flex items-center justify-center rounded-xl bg-gradient-to-r from-blue-600 to-cyan-600 py-2.5 text-xs font-bold text-white shadow-lg shadow-blue-500/25 transition hover:scale-[1.02]"
                  onClick={() => {
                    if (!token) {
                      navigate('/login', { state: { protectedMessage: 'Please login to access this feature.' } });
                      return;
                    }
                    navigate(`/product/${product._id}`);
                  }}
                >
                  AI Try-On
                </button>
                <button type="button" className="flex items-center justify-center rounded-xl border border-white/20 bg-white/5 py-2.5 text-xs font-bold text-white transition hover:bg-white/15" onClick={() => addToCart(product._id, 'M')}>
                  Add to Cart
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}

function AuthPage({ mode, onSuccess, adminMode = false }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '', confirmPassword: '' });
  const [error, setError] = useState(location.state?.protectedMessage || '');
  const [loading, setLoading] = useState(false);

  const onSubmit = async (event) => {
    event.preventDefault();
    setError('');

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(form.email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }

    if (!form.password || form.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    if (mode === 'register' && form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const endpoint = adminMode
        ? mode === 'login'
          ? '/auth/login-admin'
          : '/auth/register-admin'
        : mode === 'login'
          ? '/auth/login'
          : '/auth/register';
      const { data } = await http.post(endpoint, {
        email: form.email.trim(),
        password: form.password,
      });
      onSuccess(data);
      if (adminMode) {
        navigate('/admin');
      } else {
        navigate('/');
      }
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto grid min-h-[85vh] max-w-5xl place-items-center px-4 relative">
      {/* Background glow */}
      <div className="absolute top-1/2 left-1/2 h-[500px] w-[500px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-blue-600/10 blur-[120px] pointer-events-none" />

      <div className="relative w-full max-w-md overflow-hidden rounded-[2rem] border border-white/10 bg-black/60 p-8 shadow-2xl backdrop-blur-2xl">
        {/* Card accent line */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 to-cyan-500" />

        <h2 className="text-center text-3xl font-black text-white">
          {adminMode ? (mode === 'login' ? 'Admin Gateway' : 'Setup Admin') : (mode === 'login' ? 'Welcome Back' : 'Join Fitmatch AI')}
        </h2>
        <p className="mt-2 text-center text-sm font-medium text-white/50">
          {adminMode
            ? (mode === 'login' ? 'Secure access for store management' : 'Initialise a new administrator')
            : (mode === 'login' ? 'Enter your details to continue' : 'Unlock the full virtual try-on experience')}
        </p>

        {error && (
          <div className="mt-6 flex items-center gap-3 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm font-medium text-red-200">
            <span className="text-base">⚠️</span> {error}
          </div>
        )}

        <form className="mt-8 space-y-4" onSubmit={onSubmit}>
          <div className="space-y-4">
            <input className="w-full rounded-2xl border border-white/10 bg-white/5 px-5 py-3.5 text-sm text-white placeholder-white/30 outline-none transition-all placeholder:font-medium focus:border-cyan-500/50 focus:bg-white/10" type="email" placeholder="Email Address" value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} />
            <input className="w-full rounded-2xl border border-white/10 bg-white/5 px-5 py-3.5 text-sm text-white placeholder-white/30 outline-none transition-all placeholder:font-medium focus:border-cyan-500/50 focus:bg-white/10" type="password" placeholder="Password" value={form.password} onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))} />
            {mode === 'register' && (
              <input className="w-full rounded-2xl border border-white/10 bg-white/5 px-5 py-3.5 text-sm text-white placeholder-white/30 outline-none transition-all placeholder:font-medium focus:border-cyan-500/50 focus:bg-white/10" type="password" placeholder="Confirm Password" value={form.confirmPassword} onChange={(e) => setForm((p) => ({ ...p, confirmPassword: e.target.value }))} />
            )}
          </div>
          <button className="mt-6 w-full rounded-2xl bg-gradient-to-r from-blue-600 to-cyan-600 py-4 text-sm font-bold text-white shadow-lg shadow-blue-500/25 transition-all hover:scale-[1.02] hover:shadow-blue-500/40 disabled:opacity-50 disabled:hover:scale-100" type="submit" disabled={loading}>
            {loading ? 'Processing...' : mode === 'login' ? 'Sign In' : 'Create Account'}
          </button>
        </form>

        <div className="mt-8 flex flex-col items-center gap-4 border-t border-white/10 pt-6">
          <p className="text-sm font-medium text-white/50">
            {mode === 'login' ? 'New here?' : 'Already have an account?'}{' '}
            <Link
              className="text-cyan-400 hover:text-cyan-300 hover:underline transition-colors"
              to={adminMode ? (mode === 'login' ? '/admin/register' : '/admin/login') : (mode === 'login' ? '/register' : '/login')}
            >
              {mode === 'login' ? 'Create an account' : 'Sign in instead'}
            </Link>
          </p>

          <Link className="text-[10px] font-bold uppercase tracking-widest text-white/20 hover:text-white/50 transition-colors" to={adminMode ? '/login' : '/admin/login'}>
            {adminMode ? 'Return to User Login' : 'Admin Access'}
          </Link>
        </div>
      </div>
    </div>
  );
}

function AdminDashboard() {
  const [products, setProducts] = useState([]);
  const [allOrders, setAllOrders] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [users, setUsers] = useState([]);
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(false);
  const [savingId, setSavingId] = useState('');
  const [orderSavingId, setOrderSavingId] = useState('');
  const [infoOpenId, setInfoOpenId] = useState('');
  const [edits, setEdits] = useState({});
  const [orderEdits, setOrderEdits] = useState({});
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponForm, setCouponForm] = useState({
    code: '',
    type: 'percent',
    value: '',
    minOrderAmount: '',
    maxDiscountAmount: '',
    usageLimit: '',
    expiresAt: '',
  });
  const [form, setForm] = useState({
    name: '',
    brand: 'StyleHub',
    price: '',
    image: '',
    gender: 'women',
    category: 'dresses',
    quantity: '',
    sizes: 'S,M,L,XL',
  });

  const loadProducts = async () => {
    const { data } = await http.get('/products?limit=100');
    const items = data.items || [];
    setProducts(items);
    const nextEdits = {};
    items.forEach((item) => {
      nextEdits[item._id] = {
        price: String(item.price ?? ''),
        quantity: String(item.quantity ?? 0),
        image: String(item.image ?? ''),
      };
    });
    setEdits(nextEdits);
  };

  const loadAllOrders = async () => {
    try {
      const { data } = await http.get('/orders/admin');
      const items = data.items || [];
      setAllOrders(items);
      const nextStatus = {};
      items.forEach((order) => {
        nextStatus[order._id] = order.status;
      });
      setOrderEdits(nextStatus);
    } catch (error) {
      console.error('Failed to load orders:', error);
      setStatus('Failed to load orders. Please check your admin permissions.');
      setAllOrders([]);
    }
  };

  const loadCoupons = async () => {
    const { data } = await http.get('/coupons');
    setCoupons(data.items || []);
  };

  const loadUsers = async () => {
    const { data } = await http.get('/auth/users');
    setUsers(data.items || []);
  };

  useEffect(() => {
    Promise.all([loadProducts(), loadAllOrders(), loadCoupons(), loadUsers()]).catch(() => setStatus('Unable to load admin data.'));
  }, []);

  const onCreate = async (event) => {
    event.preventDefault();
    if (!form.name.trim() || !form.image.trim()) {
      setStatus('Name and image are required.');
      return;
    }

    setLoading(true);
    setStatus('');
    try {
      await http.post('/products', {
        name: form.name.trim(),
        brand: form.brand.trim() || 'StyleHub',
        price: Number(form.price),
        image: form.image.trim(),
        gender: form.gender,
        category: form.category.trim().toLowerCase() || 'dresses',
        quantity: Math.max(Number(form.quantity) || 0, 0),
        sizes: form.sizes.split(',').map((size) => size.trim()).filter(Boolean),
      });

      setForm((prev) => ({
        ...prev,
        name: '',
        price: '',
        image: '',
        quantity: '',
      }));
      await loadProducts();
      setStatus('Product added successfully.');
    } catch (error) {
      setStatus(error.response?.data?.message || 'Unable to add product.');
    } finally {
      setLoading(false);
    }
  };

  const updatePricingAndStock = async (productId) => {
    const edit = edits[productId] || {};
    setSavingId(productId);
    try {
      await http.patch(`/products/${productId}`, {
        price: Number(edit.price),
        quantity: Math.max(Number(edit.quantity) || 0, 0),
        image: String(edit.image || '').trim(),
      });
      setStatus('Product updated successfully.');
      await loadProducts();
    } catch (error) {
      setStatus(error.response?.data?.message || 'Unable to update product.');
    } finally {
      setSavingId('');
    }
  };

  const deleteProduct = async (productId) => {
    try {
      await http.delete(`/products/${productId}`);
      setStatus('Product deleted successfully.');
      await loadProducts();
    } catch (error) {
      setStatus(error.response?.data?.message || 'Unable to delete product.');
    }
  };

  const updateOrderStatus = async (orderId) => {
    setOrderSavingId(orderId);
    try {
      await http.patch(`/orders/${orderId}/status`, {
        status: orderEdits[orderId] || 'placed',
      });
      setStatus('Order status updated successfully.');
      await loadAllOrders();
    } catch (error) {
      setStatus(error.response?.data?.message || 'Unable to update order status.');
    } finally {
      setOrderSavingId('');
    }
  };

  const createCoupon = async (event) => {
    event.preventDefault();
    if (!couponForm.code.trim() || !couponForm.value) {
      setStatus('Coupon code and value are required.');
      return;
    }

    setCouponLoading(true);
    try {
      await http.post('/coupons', {
        code: couponForm.code.trim(),
        type: couponForm.type,
        value: Number(couponForm.value),
        minOrderAmount: couponForm.minOrderAmount ? Number(couponForm.minOrderAmount) : 0,
        maxDiscountAmount: couponForm.maxDiscountAmount ? Number(couponForm.maxDiscountAmount) : null,
        usageLimit: couponForm.usageLimit ? Number(couponForm.usageLimit) : null,
        expiresAt: couponForm.expiresAt || null,
      });

      setCouponForm({
        code: '',
        type: 'percent',
        value: '',
        minOrderAmount: '',
        maxDiscountAmount: '',
        usageLimit: '',
        expiresAt: '',
      });
      await loadCoupons();
      setStatus('Coupon created successfully.');
    } catch (error) {
      setStatus(error.response?.data?.message || 'Unable to create coupon.');
    } finally {
      setCouponLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 pt-10 pb-20">
      <div className="mb-8 rounded-[2rem] border border-white/10 bg-gradient-to-br from-blue-950/40 to-black p-8 backdrop-blur-2xl shadow-2xl relative overflow-hidden">
        <div className="absolute -top-40 -left-40 h-80 w-80 rounded-full bg-cyan-600/10 blur-[100px]" />
        <h2 className="text-4xl font-black text-white relative z-10">Admin Control Panel</h2>
        <p className="mt-2 text-white/50 relative z-10">Manage inventory, orders, and promotional codes.</p>
      </div>

      <div className="space-y-8">
        <section className="rounded-[2rem] border border-white/10 bg-black/40 p-8 shadow-2xl backdrop-blur-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 h-40 w-40 rounded-full bg-blue-600/10 blur-[80px]" />
          <h3 className="mb-6 text-xl font-bold text-white relative z-10">Add New Product</h3>
          <form className="relative z-10 grid gap-4 md:grid-cols-2 lg:grid-cols-3" onSubmit={onCreate}>
            <div>
              <label className="mb-1 block text-[10px] font-bold uppercase tracking-widest text-white/50">Product Name</label>
              <input required className="w-full rounded-xl border border-white/10 bg-black/50 px-4 py-3 text-sm text-white outline-none focus:border-cyan-500/50 transition-colors" value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} />
            </div>
            <div>
              <label className="mb-1 block text-[10px] font-bold uppercase tracking-widest text-white/50">Brand</label>
              <input className="w-full rounded-xl border border-white/10 bg-black/50 px-4 py-3 text-sm text-white outline-none focus:border-cyan-500/50 transition-colors" placeholder="e.g. StyleHub" value={form.brand} onChange={(e) => setForm((p) => ({ ...p, brand: e.target.value }))} />
            </div>
            <div>
              <label className="mb-1 block text-[10px] font-bold uppercase tracking-widest text-white/50">Image URL</label>
              <input required className="w-full rounded-xl border border-white/10 bg-black/50 px-4 py-3 text-sm text-white outline-none focus:border-cyan-500/50 transition-colors" value={form.image} onChange={(e) => setForm((p) => ({ ...p, image: e.target.value }))} />
            </div>
            <div>
              <label className="mb-1 block text-[10px] font-bold uppercase tracking-widest text-white/50">Price (₹)</label>
              <input required type="number" min="0" className="w-full rounded-xl border border-white/10 bg-black/50 px-4 py-3 text-sm text-white outline-none focus:border-cyan-500/50 transition-colors" value={form.price} onChange={(e) => setForm((p) => ({ ...p, price: e.target.value }))} />
            </div>
            <div>
              <label className="mb-1 block text-[10px] font-bold uppercase tracking-widest text-white/50">Quantity</label>
              <input type="number" min="0" className="w-full rounded-xl border border-white/10 bg-black/50 px-4 py-3 text-sm text-white outline-none focus:border-cyan-500/50 transition-colors" value={form.quantity} onChange={(e) => setForm((p) => ({ ...p, quantity: e.target.value }))} />
            </div>
            <div>
              <label className="mb-1 block text-[10px] font-bold uppercase tracking-widest text-white/50">Sizes (comma separated)</label>
              <input className="w-full rounded-xl border border-white/10 bg-black/50 px-4 py-3 text-sm text-white outline-none focus:border-cyan-500/50 transition-colors" placeholder="e.g. S,M,L" value={form.sizes} onChange={(e) => setForm((p) => ({ ...p, sizes: e.target.value }))} />
            </div>
            <div>
              <label className="mb-1 block text-[10px] font-bold uppercase tracking-widest text-white/50">Gender</label>
              <select className="w-full rounded-xl border border-white/10 bg-black/50 px-4 py-3 text-sm font-medium text-white outline-none focus:border-cyan-500/50 transition-colors" value={form.gender} onChange={(e) => setForm((p) => ({ ...p, gender: e.target.value }))}>
                <option value="women">Women</option>
                <option value="men">Men</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[10px] font-bold uppercase tracking-widest text-white/50">Category</label>
              <select className="w-full rounded-xl border border-white/10 bg-black/50 px-4 py-3 text-sm font-medium text-white outline-none focus:border-cyan-500/50 transition-colors" value={form.category} onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}>
                <option value="dresses">Dresses</option>
                <option value="tops">Tops</option>
                <option value="bottoms">Bottoms</option>
              </select>
            </div>
            <div className="md:col-span-2 lg:col-span-1 lg:mt-5">
              <button disabled={loading} className="w-full rounded-xl bg-gradient-to-r from-blue-600 to-cyan-600 px-6 py-3 font-bold text-white shadow-xl shadow-blue-500/25 transition-all hover:scale-[1.02] hover:shadow-blue-500/40 disabled:opacity-50 disabled:hover:scale-100" type="submit">
                {loading ? 'Adding Product...' : 'Add Product'}
              </button>
            </div>
          </form>
        </section>


        <section className="rounded-[2rem] border border-white/10 bg-black/40 p-8 shadow-2xl backdrop-blur-2xl">
          <h3 className="mb-6 text-xl font-bold text-white">Manage Inventory</h3>
          <div className="space-y-4">
            {products.map((item) => (
              <article key={item._id} className="relative overflow-hidden rounded-3xl border border-white/10 bg-white/5 p-6 backdrop-blur-xl transition hover:border-white/20 hover:bg-white/10">
                <div className="grid gap-4 md:grid-cols-[1fr_auto_auto_auto] md:items-end">
                  <div>
                    <p className="mb-1 text-[10px] font-bold uppercase tracking-widest text-cyan-400/80">{item.brand}</p>
                    <h4 className="text-xl font-bold text-white mb-1">{item.name}</h4>
                    <p className="text-sm font-semibold text-white/50">{item.gender} • {item.category}</p>
                  </div>
                  <div>
                    <label className="mb-1 block text-[10px] font-bold uppercase tracking-widest text-white/50">Price (₹)</label>
                    <input
                      className="w-full rounded-xl border border-white/10 bg-black/50 px-4 py-2 text-sm font-bold text-white outline-none focus:border-cyan-500/50 transition-colors md:w-32"
                      type="number"
                      min="0"
                      value={edits[item._id]?.price ?? ''}
                      onChange={(e) => setEdits((prev) => ({ ...prev, [item._id]: { ...prev[item._id], price: e.target.value } }))}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[10px] font-bold uppercase tracking-widest text-white/50">Stock</label>
                    <input
                      className="w-full rounded-xl border border-white/10 bg-black/50 px-4 py-2 text-sm font-bold text-white outline-none focus:border-cyan-500/50 transition-colors md:w-32"
                      type="number"
                      min="0"
                      value={edits[item._id]?.quantity ?? ''}
                      onChange={(e) => setEdits((prev) => ({ ...prev, [item._id]: { ...prev[item._id], quantity: e.target.value } }))}
                    />
                  </div>
                  <div className="flex flex-wrap gap-2 mt-2 md:mt-0">
                    <button
                      type="button"
                      className="rounded-xl border border-white/20 bg-white/10 px-4 py-2 text-[10px] font-bold uppercase tracking-widest text-white transition hover:bg-white/20"
                      onClick={() => setInfoOpenId((prev) => (prev === item._id ? '' : item._id))}
                    >
                      Image/Info
                    </button>
                    <button
                      type="button"
                      className="rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-2 text-[10px] font-bold uppercase tracking-widest text-red-400 transition hover:bg-red-500/20"
                      onClick={() => {
                        if (window.confirm('Delete this product?')) deleteProduct(item._id);
                      }}
                    >
                      Delete
                    </button>
                    <button
                      type="button"
                      className="rounded-xl bg-gradient-to-r from-blue-600 to-cyan-600 px-6 py-2 text-[10px] font-bold uppercase tracking-widest text-white shadow-lg shadow-blue-500/25 transition-all hover:scale-[1.02] hover:shadow-blue-500/40 disabled:opacity-50 disabled:hover:scale-100"
                      disabled={savingId === item._id}
                      onClick={() => updatePricingAndStock(item._id)}
                    >
                      {savingId === item._id ? 'Saving...' : 'Save'}
                    </button>
                  </div>
                </div>

                {infoOpenId === item._id && (
                  <div className="mt-6 rounded-2xl border border-white/10 bg-black/40 p-4">
                    <div className="flex gap-4">
                      <img src={toAssetUrl(item._id === infoOpenId && edits[item._id]?.image ? edits[item._id].image : item.image)} alt={item.name} className="h-24 w-24 rounded-xl object-cover border border-white/10" />
                      <div className="flex-1">
                        <label className="mb-1 block text-[10px] font-bold uppercase tracking-widest text-white/50">Image URL</label>
                        <input
                          className="w-full rounded-xl border border-white/10 bg-black/50 px-4 py-3 text-sm text-white outline-none focus:border-cyan-500/50 transition-colors"
                          type="text"
                          value={edits[item._id]?.image ?? ''}
                          onChange={(e) => setEdits((prev) => ({ ...prev, [item._id]: { ...prev[item._id], image: e.target.value } }))}
                        />
                        <p className="mt-2 text-xs text-white/40">Product ID: {item._id}</p>
                      </div>
                    </div>
                  </div>
                )}
              </article>
            ))}
          </div>
        </section>

        <section className="rounded-[2rem] border border-white/10 bg-black/40 p-8 shadow-2xl backdrop-blur-2xl">
          <h3 className="mb-6 text-xl font-bold text-white">Manage Orders ({allOrders.length})</h3>
          {allOrders.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-white/5 p-8 text-center backdrop-blur-xl">
              <p className="text-white/50">No orders found. Orders will appear here when customers place orders.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {allOrders.map((order) => (
                <article key={order._id} className="relative overflow-hidden rounded-3xl border border-white/10 bg-white/5 p-6 backdrop-blur-xl transition hover:border-white/20 hover:bg-white/10">
                  <div className="grid gap-4 md:grid-cols-[1fr_auto_auto] md:items-start">
                    <div>
                      <p className="mb-1 text-[10px] font-bold uppercase tracking-widest text-cyan-400">
                        Order #{order._id.slice(-8)}
                        <span className="ml-3 inline-flex rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-widest bg-blue-500/20 text-blue-300 border border-blue-500/30">
                          {order.status}
                        </span>
                      </p>
                      <p className="text-lg font-bold text-white mt-1">{order.user?.email || 'Guest User'}</p>
                      <div className="mt-2 flex flex-wrap gap-3 text-sm text-white/50">
                        <span className="font-semibold">Total: <span className="text-white">₹{order.totalAmount}</span></span>
                        <span>• {order.items?.length || 0} item(s)</span>
                        <span>• {order.paymentMethod}</span>
                        {order.couponCode && <span className="text-green-400">• Coupon: {order.couponCode}</span>}
                      </div>
                      <p className="mt-1 text-xs text-white/40">
                        {new Date(order.createdAt).toLocaleString('en-IN', { 
                          dateStyle: 'medium', 
                          timeStyle: 'short' 
                        })}
                      </p>

                      {/* Order Details Toggle */}
                      <button
                        type="button"
                        className="mt-3 text-xs font-semibold text-cyan-400 hover:text-cyan-300 transition"
                        onClick={() => setInfoOpenId((prev) => (prev === order._id ? '' : order._id))}
                      >
                        {infoOpenId === order._id ? '▼ Hide Details' : '▶ View Items & Address'}
                      </button>

                      {/* Expanded Order Details */}
                      {infoOpenId === order._id && (
                        <div className="mt-4 rounded-2xl border border-white/10 bg-black/40 p-4 space-y-4">
                          {/* Order Items */}
                          <div>
                            <h4 className="text-xs font-bold uppercase tracking-widest text-white/70 mb-2">Order Items</h4>
                            <div className="space-y-2">
                              {order.items?.map((item, idx) => (
                                <div key={idx} className="flex justify-between text-sm">
                                  <span className="text-white">{item.name} ({item.size}) × {item.quantity}</span>
                                  <span className="text-white/50">₹{item.unitPrice * item.quantity}</span>
                                </div>
                              ))}
                            </div>
                          </div>

                          {/* Shipping Address */}
                          <div>
                            <h4 className="text-xs font-bold uppercase tracking-widest text-white/70 mb-2">Shipping Address</h4>
                            <p className="text-sm text-white/80 leading-relaxed">
                              {order.shippingAddress?.location}<br />
                              PIN: {order.shippingAddress?.pincode}
                            </p>
                          </div>

                          {/* Payment Info */}
                          {order.transactionRef && (
                            <div>
                              <h4 className="text-xs font-bold uppercase tracking-widest text-white/70 mb-2">Payment Reference</h4>
                              <p className="text-sm text-white/60 font-mono">{order.transactionRef}</p>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    <div>
                      <label className="mb-1 block text-[10px] font-bold uppercase tracking-widest text-white/50">Status</label>
                      <select
                        className="w-full rounded-xl border border-white/10 bg-black/50 px-4 py-3 text-sm font-bold text-white outline-none focus:border-cyan-500/50 transition-colors md:w-48 capitalize"
                        value={orderEdits[order._id] || order.status}
                        onChange={(e) => setOrderEdits((prev) => ({ ...prev, [order._id]: e.target.value }))}
                      >
                        <option value="placed">Placed</option>
                        <option value="processing">Processing</option>
                        <option value="shipped">Shipped</option>
                        <option value="delivered">Delivered</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    </div>

                    <div className="md:mt-5">
                      <button
                        type="button"
                        className="w-full rounded-xl bg-gradient-to-r from-blue-600 to-cyan-600 px-6 py-3 text-xs font-bold uppercase tracking-widest text-white shadow-lg shadow-blue-500/25 transition-all hover:scale-[1.02] hover:shadow-blue-500/40 disabled:opacity-50 disabled:hover:scale-100"
                        disabled={orderSavingId === order._id || !orderEdits[order._id] || orderEdits[order._id] === order.status}
                        onClick={() => updateOrderStatus(order._id)}
                      >
                        {orderSavingId === order._id ? 'Updating...' : 'Update Status'}
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-[2rem] border border-white/10 bg-black/40 p-8 shadow-2xl backdrop-blur-2xl">
          <h3 className="mb-6 text-xl font-bold text-white">Coupons & Discounts</h3>
          <form className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4 items-end" onSubmit={createCoupon}>
            <div>
              <label className="mb-1 block text-[10px] font-bold uppercase tracking-widest text-white/50">Code</label>
              <input required className="w-full rounded-xl border border-white/10 bg-black/50 px-4 py-3 text-sm text-white outline-none focus:border-cyan-500/50 transition-colors uppercase" placeholder="e.g. SAVE20" value={couponForm.code} onChange={(e) => setCouponForm((prev) => ({ ...prev, code: e.target.value.toUpperCase() }))} />
            </div>
            <div>
              <label className="mb-1 block text-[10px] font-bold uppercase tracking-widest text-white/50">Type</label>
              <select className="w-full rounded-xl border border-white/10 bg-black/50 px-4 py-3 text-sm font-medium text-white outline-none focus:border-cyan-500/50 transition-colors" value={couponForm.type} onChange={(e) => setCouponForm((prev) => ({ ...prev, type: e.target.value }))}>
                <option value="percent">Percent (%)</option>
                <option value="fixed">Fixed (₹)</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[10px] font-bold uppercase tracking-widest text-white/50">Value</label>
              <input required type="number" min="1" className="w-full rounded-xl border border-white/10 bg-black/50 px-4 py-3 text-sm text-white outline-none focus:border-cyan-500/50 transition-colors" value={couponForm.value} onChange={(e) => setCouponForm((prev) => ({ ...prev, value: e.target.value }))} />
            </div>
            <div>
              <label className="mb-1 block text-[10px] font-bold uppercase tracking-widest text-white/50">Min Order (₹)</label>
              <input type="number" min="0" className="w-full rounded-xl border border-white/10 bg-black/50 px-4 py-3 text-sm text-white outline-none focus:border-cyan-500/50 transition-colors" value={couponForm.minOrderAmount} onChange={(e) => setCouponForm((prev) => ({ ...prev, minOrderAmount: e.target.value }))} />
            </div>
            <div>
              <label className="mb-1 block text-[10px] font-bold uppercase tracking-widest text-white/50">Max Discount (₹)</label>
              <input type="number" min="0" className="w-full rounded-xl border border-white/10 bg-black/50 px-4 py-3 text-sm text-white outline-none focus:border-cyan-500/50 transition-colors" value={couponForm.maxDiscountAmount} onChange={(e) => setCouponForm((prev) => ({ ...prev, maxDiscountAmount: e.target.value }))} />
            </div>
            <div>
              <label className="mb-1 block text-[10px] font-bold uppercase tracking-widest text-white/50">Usage Limit</label>
              <input type="number" min="1" className="w-full rounded-xl border border-white/10 bg-black/50 px-4 py-3 text-sm text-white outline-none focus:border-cyan-500/50 transition-colors" value={couponForm.usageLimit} onChange={(e) => setCouponForm((prev) => ({ ...prev, usageLimit: e.target.value }))} />
            </div>
            <div>
              <label className="mb-1 block text-[10px] font-bold uppercase tracking-widest text-white/50">Expiry Date</label>
              <input type="datetime-local" className="w-full rounded-xl border border-white/10 bg-black/50 px-4 py-3 text-sm text-white outline-none focus:border-cyan-500/50 transition-colors" value={couponForm.expiresAt} onChange={(e) => setCouponForm((prev) => ({ ...prev, expiresAt: e.target.value }))} />
            </div>
            <div>
              <button className="w-full rounded-xl bg-white px-6 py-3 text-xs font-bold uppercase tracking-widest text-black transition-all hover:bg-neutral-200 disabled:opacity-50" type="submit" disabled={couponLoading}>
                {couponLoading ? 'Creating...' : 'Create Coupon'}
              </button>
            </div>
          </form>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {coupons.length === 0 && <p className="text-white/50 md:col-span-2 lg:col-span-3">No active coupons found.</p>}
            {coupons.map((coupon) => (
              <article key={coupon._id} className="relative overflow-hidden rounded-3xl border border-white/10 bg-white/5 p-6 backdrop-blur-xl">
                <div className="absolute top-0 right-0 rounded-bl-2xl bg-black/40 px-3 py-1.5 backdrop-blur-md border-b border-l border-white/10">
                  <span className={`text-[10px] font-bold uppercase tracking-widest ${coupon.isActive ? 'text-emerald-400' : 'text-red-400'}`}>
                    {coupon.isActive ? 'Active' : 'Inactive'}
                  </span>
                </div>
                <h4 className="text-2xl font-black text-white">{coupon.code}</h4>
                <div className="mt-2 inline-flex rounded-xl bg-gradient-to-r from-blue-600 to-cyan-600 px-3 py-1 text-xs font-bold text-white shadow-lg shadow-blue-500/20">
                  {coupon.type === 'percent' ? `${coupon.value}% OFF` : `₹${coupon.value} OFF`}
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
                  {coupon.minOrderAmount > 0 && (
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-widest text-white/50">Min Order</p>
                      <p className="font-semibold text-white">₹{coupon.minOrderAmount}</p>
                    </div>
                  )}
                  {coupon.maxDiscountAmount > 0 && (
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-widest text-white/50">Max Disc</p>
                      <p className="font-semibold text-white">₹{coupon.maxDiscountAmount}</p>
                    </div>
                  )}
                </div>

                <div className="mt-4 flex justify-between items-end border-t border-white/10 pt-4">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-white/50">Usage</p>
                    <p className="text-sm font-semibold text-white">{coupon.usedCount} <span className="text-white/50">{coupon.usageLimit ? `/ ${coupon.usageLimit}` : 'total'}</span></p>
                  </div>
                  {coupon.expiresAt && (
                    <div className="text-right">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-white/50">Expires</p>
                      <p className="text-xs font-semibold text-white/80">{new Date(coupon.expiresAt).toLocaleDateString()}</p>
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="rounded-[2rem] border border-white/10 bg-black/40 p-8 shadow-2xl backdrop-blur-2xl">
          <h3 className="mb-6 text-xl font-bold text-white">Registered Users</h3>
          <div className="space-y-4">
            {users.length === 0 && <p className="text-white/50">No registered users found.</p>}
            {users.map((user) => (
              <article key={user._id} className="relative overflow-hidden rounded-3xl border border-white/10 bg-white/5 p-6 backdrop-blur-xl transition hover:border-white/20 hover:bg-white/10">
                <div className="grid gap-4">
                  <div>
                    <p className="mb-1 text-[10px] font-bold uppercase tracking-widest text-cyan-400">User Email</p>
                    <p className="text-lg font-bold text-white">{user.email}</p>
                    <p className="text-sm font-semibold text-white/50 mt-1">
                      Joined: {new Date(user.createdAt).toLocaleDateString()}
                      {user.age && ` • Age: ${user.age}`}
                    </p>
                  </div>

                  {user.addresses && user.addresses.length > 0 && (
                    <div>
                      <p className="mb-2 text-[10px] font-bold uppercase tracking-widest text-white/50">Saved Addresses</p>
                      <div className="space-y-2">
                        {user.addresses.map((address, idx) => (
                          <div key={idx} className="rounded-2xl border border-white/10 bg-black/40 p-4">
                            {address.isDefault && (
                              <span className="mb-2 inline-block rounded-full bg-emerald-500/20 px-2 py-1 text-[10px] font-bold uppercase tracking-widest text-emerald-400">
                                Default
                              </span>
                            )}
                            <p className="text-sm text-white leading-relaxed">
                              {address.flat}, {address.street}
                              <br />
                              {address.city}, {address.state} - {address.pincode}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {(!user.addresses || user.addresses.length === 0) && (
                    <p className="text-xs text-white/40 italic">No addresses saved</p>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>

      {status && (
        <div className="fixed bottom-8 left-1/2 -translate-x-1/2 rounded-2xl border border-white/10 bg-black/80 px-6 py-4 backdrop-blur-2xl shadow-2xl z-50 transition-all animate-pulse">
          <p className="text-sm font-bold text-white">{status}</p>
        </div>
      )}
    </div>
  );
}

function CollectionPage({ gender, filters, token, addToCart, toggleFavorite, isFavorite }) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [selectedCategories, setSelectedCategories] = useState(filters);
  const [sortBy, setSortBy] = useState('highToLow');
  const [sizes, setSizes] = useState({});
  const [error, setError] = useState('');

  useEffect(() => {
    http
      .get(`/products?gender=${gender}&limit=50`)
      .then(({ data }) => setProducts(data.items || []))
      .catch(() => setError('Unable to load products right now.'));
  }, [gender]);

  useEffect(() => {
    const category = (searchParams.get('category') || '').toLowerCase();
    if (!category) {
      setSelectedCategories(filters);
      return;
    }
    const normalized = category === 'tshirts' ? 'tshirt' : category;
    if (filters.includes(normalized)) {
      setSelectedCategories([normalized]);
    }
  }, [searchParams, filters]);

  const visibleProducts = useMemo(() => {
    const scoped = products.filter((item) => selectedCategories.includes(item.category));
    return scoped.sort((a, b) =>
      sortBy === 'highToLow' ? Number(b.price) - Number(a.price) : Number(a.price) - Number(b.price)
    );
  }, [products, selectedCategories, sortBy]);

  const onTryOn = (productId) => {
    if (!token) {
      setError('Please login to use Virtual Try-On.');
      navigate('/login', { state: { protectedMessage: 'Please login to use Virtual Try-On.' } });
      return;
    }
    navigate(`/product/${productId}`);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 pt-6">
      <div className="mb-8 overflow-hidden rounded-[2rem] border border-white/10 bg-gradient-to-br from-blue-950/40 to-black p-8 backdrop-blur-2xl shadow-2xl relative">
        <div className="absolute -top-40 -right-40 h-80 w-80 rounded-full bg-cyan-600/20 blur-[100px]" />
        <h2 className="text-4xl font-black text-white relative z-10">{gender === 'men' ? 'Men Collection' : 'Women Collection'}</h2>
        <p className="mt-2 text-white/50 relative z-10">Choose styles, save favorites, and launch instant try-on.</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
        <aside className="rounded-3xl border border-white/10 bg-black/40 p-6 backdrop-blur-2xl shadow-xl h-fit">
          <h3 className="mb-3 font-semibold">Filters</h3>
          <div className="space-y-2 text-sm">
            {filters.map((category) => (
              <label className="flex items-center gap-2" key={category}>
                <input
                  type="checkbox"
                  checked={selectedCategories.includes(category)}
                  onChange={() =>
                    setSelectedCategories((prev) =>
                      prev.includes(category) ? prev.filter((item) => item !== category) : [...prev, category]
                    )
                  }
                />
                <span className="capitalize">{category}</span>
              </label>
            ))}
          </div>

          <h4 className="mt-4 font-semibold">Price</h4>
          <div className="mt-2 space-y-1 text-sm">
            <label className="flex items-center gap-2">
              <input type="radio" checked={sortBy === 'highToLow'} onChange={() => setSortBy('highToLow')} />
              High to Low
            </label>
            <label className="flex items-center gap-2">
              <input type="radio" checked={sortBy === 'lowToHigh'} onChange={() => setSortBy('lowToHigh')} />
              Low to High
            </label>
          </div>
        </aside>

        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 items-start content-start">
          {visibleProducts.map((product) => (
            <article key={product._id} className="group relative overflow-hidden flex flex-col rounded-3xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm transition-all duration-500 hover:-translate-y-2 hover:border-white/20 hover:bg-white/10 hover:shadow-2xl hover:shadow-blue-500/20">
              <Link to={`/product/${product._id}`} className="block relative overflow-hidden rounded-2xl bg-black mb-4">
                <img src={toAssetUrl(product.image)} alt={product.name} className="h-72 w-full object-cover opacity-90 transition-all duration-700 group-hover:scale-110 group-hover:opacity-100" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
              </Link>
              <div className="flex flex-col flex-1 px-1">
                <p className="mb-1 text-[10px] font-bold uppercase tracking-widest text-cyan-400/80">{product.brand}</p>
                <Link to={`/product/${product._id}`}>
                  <h3 className="line-clamp-1 text-lg font-bold text-white transition-colors group-hover:text-cyan-300">{product.name}</h3>
                </Link>
                <p className="mt-1 flex items-center gap-1 text-xs font-medium text-yellow-400">
                  ★ {Number(product.rating || 0).toFixed(1)}
                </p>

                <div className="mt-3 flex items-center justify-between">
                  <p className="text-2xl font-black text-white">₹{product.price}</p>
                  <p className="text-[10px] font-bold tracking-widest uppercase text-white/40">In Stock: {Number(product.quantity || 0)}</p>
                </div>

                <div className="mt-4 flex gap-2 w-full">
                  <select
                    className="flex-1 rounded-xl border border-white/10 bg-black/50 px-3 py-2.5 text-xs font-bold text-white outline-none focus:border-cyan-500/50"
                    value={sizes[product._id] || ''}
                    onChange={(event) => setSizes((prev) => ({ ...prev, [product._id]: event.target.value }))}
                  >
                    <option value="">Size</option>
                    {(product.sizes || ['S', 'M', 'L', 'XL']).map((size) => (
                      <option key={size} value={size}>{size}</option>
                    ))}
                  </select>
                  <button type="button" className="flex items-center justify-center rounded-xl border border-white/10 bg-black/50 px-4 transition hover:bg-white/10 hover:text-cyan-400" onClick={() => toggleFavorite(product._id)}>
                    {isFavorite(product._id) ? '★' : '☆'}
                  </button>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button type="button" className="flex items-center justify-center rounded-xl border border-white/20 bg-white/5 py-2.5 text-xs font-bold text-white transition hover:bg-white/15" onClick={() => addToCart(product._id, sizes[product._id] || 'M')}>
                    Add to Cart
                  </button>
                  <button type="button" className="flex items-center justify-center rounded-xl bg-gradient-to-r from-blue-600 to-cyan-600 py-2.5 text-xs font-bold text-white shadow-lg shadow-blue-500/25 transition hover:scale-[1.02]" onClick={() => onTryOn(product._id)}>
                    AI Try-On
                  </button>
                </div>
              </div>
            </article>
          ))}
        </section>
      </div>

      {visibleProducts.length === 0 && <p className="mt-4 text-neutral-200">No products found for selected filters.</p>}
      {error && <p className="mt-4 rounded-xl border border-neutral-600 bg-neutral-900 px-3 py-2 text-sm text-white">{error}</p>}
    </div>
  );
}

function ProductDetailsPage({ token, addToCart, toggleFavorite, isFavorite }) {
  const navigate = useNavigate();
  const { id } = useParams();

  const [product, setProduct] = useState(null);
  const [selectedSize, setSelectedSize] = useState('');
  const [avatarFile, setAvatarFile] = useState(null);
  const [result, setResult] = useState(null);
  const [showInfo, setShowInfo] = useState(false);
  const [error, setError] = useState('');
  const [processing, setProcessing] = useState(false);
  const [selectUploadPercent, setSelectUploadPercent] = useState(0);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [step, setStep] = useState(1);
  const [moreClothes, setMoreClothes] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [reviewForm, setReviewForm] = useState({ rating: '5', comment: '' });
  const [reviewLoading, setReviewLoading] = useState(false);
  const [reviewStatus, setReviewStatus] = useState('');

  useEffect(() => {
    http
      .get(`/products/${id}`)
      .then(({ data }) => setProduct(data))
      .catch(() => setError('Unable to load product details.'));
  }, [id]);

  const loadReviews = async () => {
    const { data } = await http.get(`/products/${id}/reviews`);
    setReviews(data.items || []);
  };

  useEffect(() => {
    loadReviews().catch(() => setReviews([]));
  }, [id]);

  useEffect(() => {
    if (!product?.gender) return;
    http
      .get(`/products?gender=${product.gender}&limit=8`)
      .then(({ data }) => {
        const items = (data.items || []).filter((item) => item._id !== product._id);
        setMoreClothes(items.slice(0, 6));
      })
      .catch(() => setMoreClothes([]));
  }, [product?._id, product?.gender]);

  const toProductFile = async () => {
    const response = await fetch(toAssetUrl(product.image));
    if (!response.ok) {
      throw new Error('Unable to load clothing image for try-on.');
    }
    const blob = await response.blob();
    return new File([blob], 'clothing-image.jpg', { type: blob.type || 'image/jpeg' });
  };

  const runTryOn = async () => {
    if (!token) {
      setError('Please login to use Virtual Try-On.');
      navigate('/login', { state: { protectedMessage: 'Please login to use Virtual Try-On.' } });
      return;
    }

    if (!avatarFile) {
      setError('Please upload a clear photo.');
      return;
    }

    const allowedMimeTypes = ['image/jpeg', 'image/jpg', 'image/png'];
    if (!allowedMimeTypes.includes(avatarFile.type)) {
      setError('Only JPG, JPEG, and PNG files are allowed.');
      return;
    }

    if (avatarFile.size > 5 * 1024 * 1024) {
      setError('Image size should be 5MB or smaller.');
      return;
    }

    setError('');
    setResult(null);
    setShowInfo(false);
    setProcessing(true);
    setUploadProgress(0);
    setStep(3);

    try {
      const clothingFile = await toProductFile();

      const tryOnForm = new FormData();
      tryOnForm.append('clothing_image', clothingFile);
      tryOnForm.append('avatar_image', avatarFile);

      const tryOnResponse = await http.post('/inference/try-on', tryOnForm, {
        timeout: 180000,
        onUploadProgress: (progressEvent) => {
          const total = progressEvent.total || 0;
          if (total > 0) {
            const percent = Math.min(100, Math.round((progressEvent.loaded * 100) / total));
            setUploadProgress(percent);
          }
        },
      });

      const payload = tryOnResponse.data || {};
      if (!payload.success) {
        throw new Error(payload.error || 'Unable to process image. Please try another photo.');
      }

      const imagePath = payload.result_image;
      if (!imagePath) {
        throw new Error('No output image returned by AI service.');
      }

      const prediction = {
        estimated_size: payload.estimated_size || payload.recommended_size || 'N/A',
        recommended_size: payload.recommended_size || payload.estimated_size || 'N/A',
        gender: (() => {
          const rawGender = (payload.gender || payload.predicted_gender || '').toString().toLowerCase();
          if (rawGender === 'male' || rawGender === 'female') return rawGender;
          const maleProb = Number(payload.gender_probabilities?.male ?? 50);
          const femaleProb = Number(payload.gender_probabilities?.female ?? 50);
          return maleProb >= femaleProb ? 'male' : 'female';
        })(),
        gender_confidence: Number(payload.gender_confidence ?? payload.confidence ?? 0),
        measurements: {
          height_cm: payload.height ?? payload.measurements?.height_cm ?? null,
          chest_cm: payload.chest ?? payload.measurements?.chest_cm ?? null,
          waist_cm: payload.waist ?? payload.measurements?.waist_cm ?? null,
          hip_cm: payload.hip ?? payload.measurements?.hip_cm ?? null,
        },
      };

      setResult({
        imageUrl: toAssetUrl(imagePath),
        prediction,
        selectedSize: prediction.estimated_size || prediction.recommended_size || 'N/A',
      });

      setShowInfo(true);
      setUploadProgress(100);
      setStep(4);
    } catch (runError) {
      const isTimeout = runError?.code === 'ECONNABORTED' || String(runError?.message || '').toLowerCase().includes('timeout');
      setError(
        (isTimeout
          ? 'Upload is taking longer than expected. Please wait and try again in a moment.'
          : null) ||
        runError?.response?.data?.error ||
        runError?.response?.data?.message ||
        runError?.message ||
        'Unable to process image. Please try another photo.'
      );
      setStep(2);
      setUploadProgress(0);
    } finally {
      setProcessing(false);
    }
  };

  const submitReview = async (event) => {
    event.preventDefault();

    if (!token) {
      setReviewStatus('Please login to submit a review.');
      navigate('/login', { state: { protectedMessage: 'Please login to submit a review.' } });
      return;
    }

    setReviewLoading(true);
    setReviewStatus('');
    try {
      await http.post(`/products/${id}/reviews`, {
        rating: Number(reviewForm.rating),
        comment: reviewForm.comment.trim(),
      });

      const { data: productData } = await http.get(`/products/${id}`);
      setProduct(productData);
      await loadReviews();
      setReviewForm((prev) => ({ ...prev, comment: '' }));
      setReviewStatus('Review submitted successfully.');
    } catch (requestError) {
      setReviewStatus(requestError.response?.data?.message || 'Unable to submit review.');
    } finally {
      setReviewLoading(false);
    }
  };

  if (!product) {
    return <div className="mx-auto max-w-5xl px-4 pt-8">Loading product...</div>;
  }

  const measurements = result?.prediction?.measurements || {};
  const genderRaw = (result?.prediction?.gender || 'male').toString().toLowerCase();
  const genderLabel = genderRaw === 'female' ? 'Female' : 'Male';
  const genderConfidence = Number(result?.prediction?.gender_confidence ?? 0);

  return (
    <div className="mx-auto max-w-6xl px-4 pt-8">
      <section className="grid gap-6 rounded-3xl border border-neutral-700 bg-neutral-950 p-5 shadow-sm lg:grid-cols-2">
        <div className="overflow-hidden rounded-[2rem] border border-white/10 bg-black/40">
          <img src={toAssetUrl(product.image)} alt={product.name} className="h-[560px] w-full object-cover transition-transform duration-700 hover:scale-105" />
        </div>

        <div className="flex flex-col justify-center">
          <p className="text-[10px] font-bold uppercase tracking-widest text-cyan-400">{product.brand}</p>
          <h2 className="mt-2 text-4xl font-black text-white">{product.name}</h2>
          <p className="mt-3 flex items-center gap-2 text-sm font-medium text-yellow-400">
            ★ {Number(product.rating || 0).toFixed(1)} <span className="text-white/30">•</span> <span className="text-white/40">Verified Reviews</span>
          </p>
          <p className="mt-6 text-4xl font-black text-white">₹{product.price}</p>

          <div className="mt-8 flex items-center justify-between">
            <label className="text-xs font-bold uppercase tracking-widest text-white/50">Select Size</label>
            <p className="text-[10px] font-bold tracking-widest uppercase text-white/30">{Number(product.quantity || 0)} In Stock</p>
          </div>

          <div className="mt-2 grid grid-cols-4 gap-2">
            {(product.sizes || ['S', 'M', 'L', 'XL']).map((size) => {
              const selected = selectedSize === size;
              return (
                <button
                  key={size}
                  type="button"
                  className={`rounded-xl border border-white/10 px-3 py-3 text-sm font-bold transition-all ${selected
                    ? 'bg-gradient-to-r from-blue-600 to-cyan-600 text-white shadow-lg shadow-blue-500/25 scale-105 border-transparent'
                    : 'bg-white/5 text-white/70 hover:bg-white/10 hover:text-white'
                    }`}
                  onClick={() => setSelectedSize(size)}
                >
                  {size}
                </button>
              );
            })}
          </div>

          <div className="mt-8 rounded-3xl border border-white/10 bg-white/5 p-6 backdrop-blur">
            <h3 className="text-xs font-bold uppercase tracking-widest text-cyan-400">Product Description</h3>
            <p className="mt-4 text-sm leading-relaxed text-white/60">
              Elevate your wardrobe with the {product.name} from {product.brand}. Designed for both comfort and premium style, this piece features high-quality materials tailored for a modern fit. Whether you're dressing up or keeping it casual, its versatile design makes it a perfect addition to your collection.
            </p>
            <ul className="mt-4 list-inside list-disc text-sm text-white/50 space-y-2">
              <li>Premium, breathable fabric</li>
              <li>Modern, tailored styling</li>
              <li>Machine washable</li>
            </ul>
          </div>

          <label className="mt-4 block text-sm">Upload Photo</label>
          <input
            className="mt-1 w-full rounded-xl border border-neutral-600 bg-black px-3 py-2 text-white"
            type="file"
            accept="image/png,image/jpeg,image/jpg"
            onChange={(e) => {
              const selectedFile = e.target.files?.[0] || null;
              setAvatarFile(selectedFile);
              setSelectUploadPercent(0);
              setResult(null);
              setShowInfo(false);
              if (selectedFile) {
                setStep(2);
                setError('');

                const fileReader = new FileReader();
                fileReader.onprogress = (event) => {
                  if (event.lengthComputable) {
                    const percent = Math.min(100, Math.round((event.loaded * 100) / event.total));
                    setSelectUploadPercent(percent);
                  }
                };
                fileReader.onloadend = () => setSelectUploadPercent(100);
                fileReader.readAsArrayBuffer(selectedFile);
              }
            }}
          />

          {avatarFile && (
            <div className="mt-3 rounded-xl border border-neutral-700 bg-black p-3">
              <div className="mb-1 flex items-center justify-between text-xs text-neutral-200">
                <span>Photo Upload</span>
                <span>{selectUploadPercent}%</span>
              </div>
              <div className="h-2 w-full rounded-full bg-neutral-700">
                <div className="h-2 rounded-full bg-white transition-all" style={{ width: `${selectUploadPercent}%` }} />
              </div>
            </div>
          )}

          <div className="mt-3 rounded-xl border border-neutral-700 bg-black p-3 text-xs text-neutral-300">
            <p className={step >= 1 ? 'text-white' : ''}>Step 1: Upload your photo.</p>
            <p className={step >= 2 ? 'text-white' : ''}>Step 2: Click process to start AI analysis.</p>
            <p className={step >= 3 ? 'text-white' : ''}>Step 3: Wait while we process virtual try-on.</p>
            <p className={step >= 4 ? 'text-white' : ''}>Step 4: View result and measurements below.</p>
          </div>

          {processing && (
            <div className="mt-3 rounded-xl border border-neutral-700 bg-black p-3">
              <div className="mb-1 flex items-center justify-between text-xs text-neutral-200">
                <span>Try-On Processing Upload</span>
                <span>{uploadProgress}%</span>
              </div>
              <div className="h-2 w-full rounded-full bg-neutral-700">
                <div className="h-2 rounded-full bg-white transition-all" style={{ width: `${uploadProgress}%` }} />
              </div>
            </div>
          )}

          <div className="mt-8 grid grid-cols-2 gap-3">
            <button type="button" className="rounded-xl border border-white/20 bg-white/5 px-4 py-3.5 text-sm font-bold text-white transition-all hover:bg-white/10" onClick={() => toggleFavorite(product._id)}>
              {isFavorite(product._id) ? '★ Saved to Wishlist' : '☆ Save Item'}
            </button>
            <button type="button" className="rounded-xl border border-white/20 bg-white/10 px-4 py-3.5 text-sm font-bold text-white transition-all hover:bg-white/20" onClick={() => addToCart(product._id, selectedSize || 'M')}>
              Add to Cart
            </button>
            <button
              type="button"
              className="col-span-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-600 px-4 py-4 text-sm font-bold text-white shadow-xl shadow-blue-500/30 transition-all hover:scale-[1.02] hover:shadow-blue-500/50 disabled:opacity-50 disabled:hover:scale-100 disabled:hover:shadow-none mt-2"
              disabled={processing || !avatarFile}
              onClick={runTryOn}
            >
              {processing ? (
                <span className="inline-flex items-center justify-center gap-3">
                  <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/20 border-t-white" />
                  Generating Try-On...
                </span>
              ) : 'Process Virtual Try-On'}
            </button>
          </div>

          {error && <p className="mt-4 rounded-xl border border-neutral-500 bg-neutral-900 px-3 py-2 text-sm text-white">{error}</p>}
        </div>
      </section>

      {result && (
        <section className="mt-6 rounded-3xl border border-neutral-600 bg-neutral-900 overflow-hidden shadow-2xl">
          <div className="bg-gradient-to-r from-blue-600 to-cyan-600 px-5 py-4">
            <h3 className="text-xl font-bold text-white">Your Virtual Try-On Result</h3>
            <p className="text-xs text-white/80">AI-generated preview</p>
          </div>
          <div className="p-5 flex flex-col items-center">
            <img src={result.imageUrl} alt="Try-on result" className="max-h-[600px] w-full max-w-2xl rounded-2xl object-contain bg-black shadow-lg" />

            <div className="mt-6 w-full max-w-2xl rounded-2xl border border-neutral-700 bg-black p-5">
              <div className="flex items-center gap-4">
                <img src={toAssetUrl(product.image)} alt={product.name} className="h-20 w-20 rounded-xl object-cover" />
                <div>
                  <p className="text-xl font-bold text-white">{product.name}</p>
                  <p className="mt-1 inline-block rounded-full bg-neutral-800 px-3 py-1 text-sm text-neutral-200">
                    <span className="text-cyan-400 font-semibold">AI Recommended Size:</span> {result.selectedSize}
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="mt-3 rounded-xl border border-neutral-500 bg-neutral-900 px-3 py-2 text-sm text-white"
                onClick={() => setShowInfo((prev) => !prev)}
              >
                {showInfo ? 'Hide Info' : 'Info'}
              </button>
            </div>

            {showInfo && (
              <>
                <h4 className="mt-4 text-lg font-semibold">Estimated Measurements</h4>
                <p className="mt-2 text-sm text-neutral-200">
                  Gender: {genderLabel}{Number.isFinite(genderConfidence) && genderConfidence > 0 ? ` (${genderConfidence.toFixed(1)}%)` : ''}
                </p>
                <div className="mt-2 grid gap-2 text-sm sm:grid-cols-2">
                  <p>Height: {measurements.height_cm ?? 'N/A'} cm</p>
                  <p>Chest: {measurements.chest_cm ?? 'N/A'} cm</p>
                  <p>Waist: {measurements.waist_cm ?? 'N/A'} cm</p>
                  <p>Hip: {measurements.hip_cm ?? 'N/A'} cm</p>
                </div>

                <p className="mt-3 text-base font-bold text-white">Recommended Size: {result.prediction.estimated_size || 'N/A'}</p>
              </>
            )}
          </div>
        </section>
      )}

      <section className="mt-6 rounded-3xl border border-neutral-700 bg-neutral-950 p-5 shadow-sm">
        <h4 className="text-xl font-bold">Verified Buyer Reviews</h4>

        <form className="mt-3 grid gap-2" onSubmit={submitReview}>
          <div className="grid gap-2 sm:grid-cols-[140px_1fr]">
            <select
              className="rounded-xl border border-neutral-600 bg-black px-3 py-2 text-white"
              value={reviewForm.rating}
              onChange={(e) => setReviewForm((prev) => ({ ...prev, rating: e.target.value }))}
            >
              <option value="5">5 - Excellent</option>
              <option value="4">4 - Very Good</option>
              <option value="3">3 - Good</option>
              <option value="2">2 - Fair</option>
              <option value="1">1 - Poor</option>
            </select>
            <input
              className="rounded-xl border border-neutral-600 bg-black px-3 py-2 text-white"
              type="text"
              maxLength={300}
              placeholder="Write your review (verified buyers only)"
              value={reviewForm.comment}
              onChange={(e) => setReviewForm((prev) => ({ ...prev, comment: e.target.value }))}
            />
          </div>
          <button
            type="submit"
            className="w-fit rounded-xl border border-white bg-white px-4 py-2 font-semibold text-black"
            disabled={reviewLoading}
          >
            {reviewLoading ? 'Submitting...' : 'Submit Review'}
          </button>
        </form>

        {reviewStatus && (
          <p className="mt-2 rounded-xl border border-neutral-700 bg-black px-3 py-2 text-sm text-white">{reviewStatus}</p>
        )}

        <div className="mt-4 space-y-2">
          {reviews.map((review) => (
            <article key={review._id} className="rounded-xl border border-neutral-700 bg-black p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold">{review.user?.email || 'User'}</p>
                <p className="text-sm text-neutral-300">{starsFromRating(review.rating)} <span className="text-xs">({Number(review.rating || 0).toFixed(1)})</span></p>
              </div>
              {review.verifiedBuyer && (
                <p className="mt-1 text-xs uppercase tracking-wide text-emerald-300">Verified Buyer</p>
              )}
              <p className="mt-2 text-sm text-neutral-200">{review.comment || 'No comment provided.'}</p>
            </article>
          ))}
          {reviews.length === 0 && <p className="text-sm text-neutral-300">No reviews yet.</p>}
        </div>
      </section>

      <section className="mt-6 rounded-3xl border border-neutral-700 bg-neutral-950 p-5 shadow-sm">
        <h5 className="text-base font-semibold">More Clothes</h5>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {moreClothes.map((item) => (
            <article key={item._id} className="rounded-xl border border-neutral-700 bg-black p-2">
              <img src={toAssetUrl(item.image)} alt={item.name} className="h-36 w-full rounded-lg object-cover" />
              <p className="mt-2 line-clamp-1 text-sm font-semibold">{item.name}</p>
              <p className="text-xs text-neutral-300">₹{item.price}</p>
              <div className="mt-2 grid grid-cols-3 gap-1">
                <button type="button" className="rounded-lg border border-neutral-500 bg-neutral-900 px-2 py-1 text-[11px] text-white" onClick={() => toggleFavorite(item._id)}>Save</button>
                <button type="button" className="rounded-lg bg-white px-2 py-1 text-[11px] text-black" onClick={() => navigate(`/product/${item._id}`)}>Try</button>
                <button type="button" className="rounded-lg border border-neutral-500 bg-black px-2 py-1 text-[11px] text-white" onClick={() => addToCart(item._id, 'M')}>Add</button>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}

function FavoritesPage({ favorites, addToCart, toggleFavorite }) {
  const [sizes, setSizes] = useState({});

  return (
    <div className="mx-auto max-w-7xl px-4 pt-6">
      <h2 className="mb-4 text-3xl font-black">Your Wishlist</h2>
      {favorites.length === 0 && <p className="text-neutral-300">No saved products yet.</p>}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {favorites.map((entry) => {
          const product = entry.product;
          if (!product) return null;

          return (
            <article key={entry._id} className="group relative overflow-hidden flex flex-col rounded-3xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm transition-all duration-500 hover:-translate-y-2 hover:border-white/20 hover:bg-white/10 hover:shadow-2xl hover:shadow-cyan-500/20">
              <Link to={`/product/${product._id}`} className="block relative overflow-hidden rounded-2xl bg-black mb-4">
                <img src={toAssetUrl(product.image)} alt={product.name} className="h-72 w-full object-cover opacity-90 transition-all duration-700 group-hover:scale-110 group-hover:opacity-100" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
              </Link>
              <div className="flex flex-col flex-1 px-1">
                <p className="mb-1 text-[10px] font-bold uppercase tracking-widest text-cyan-400/80">{product.brand}</p>
                <Link to={`/product/${product._id}`}>
                  <h3 className="line-clamp-1 text-lg font-bold text-white transition-colors group-hover:text-cyan-300">{product.name}</h3>
                </Link>

                <div className="mt-3 flex items-center justify-between">
                  <p className="text-2xl font-black text-white">₹{product.price}</p>
                </div>

                <div className="mt-4 flex gap-2 w-full">
                  <select
                    className="flex-1 rounded-xl border border-white/10 bg-black/50 px-3 py-2.5 text-xs font-bold text-white outline-none focus:border-cyan-500/50"
                    value={sizes[product._id] || ''}
                    onChange={(e) => setSizes((p) => ({ ...p, [product._id]: e.target.value }))}
                  >
                    <option value="">Size</option>
                    {(product.sizes || ['S', 'M', 'L', 'XL']).map((size) => (
                      <option key={size} value={size}>{size}</option>
                    ))}
                  </select>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button type="button" className="flex items-center justify-center rounded-xl border border-white/20 bg-white/5 py-2.5 text-xs font-bold text-white transition hover:bg-white/15 hover:text-red-400" onClick={() => toggleFavorite(product._id)}>
                    Remove
                  </button>
                  <button type="button" className="flex items-center justify-center rounded-xl bg-gradient-to-r from-blue-600 to-cyan-600 py-2.5 text-xs font-bold text-white shadow-lg shadow-blue-500/25 transition hover:scale-[1.02]" onClick={() => addToCart(product._id, sizes[product._id] || 'M')}>
                    Add to Cart
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

function CartPage({ cart, updateCartItem, removeCartItem }) {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-8">
      <div className="mb-8 rounded-[2rem] border border-white/10 bg-gradient-to-br from-blue-950/40 to-black p-8 backdrop-blur-2xl shadow-2xl">
        <h2 className="text-4xl font-black text-white">Your Cart</h2>
        <p className="mt-2 text-white/50">Review your items and proceed to checkout.</p>
      </div>

      {cart.items.length === 0 ? (
        <div className="rounded-3xl border border-white/10 bg-black/40 p-12 text-center backdrop-blur-xl">
          <p className="text-lg text-white/60">Your cart is empty.</p>
          <Link to="/" className="mt-6 inline-block rounded-xl bg-white/10 px-6 py-3 font-bold text-white transition hover:bg-white/20 hover:text-cyan-400">
            Continue Shopping
          </Link>
        </div>
      ) : (
        <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
          <div className="space-y-4">
            {cart.items.map((item) => (
              <article key={item._id} className="group flex flex-col gap-4 rounded-3xl border border-white/10 bg-white/5 p-4 backdrop-blur-md transition hover:border-white/20 hover:bg-white/10 sm:flex-row sm:items-center">
                <div className="relative overflow-hidden rounded-2xl bg-black sm:w-32 sm:shrink-0">
                  <img src={toAssetUrl(item.product?.image)} alt={item.product?.name || 'product'} className="h-32 w-full object-cover transition-transform duration-500 group-hover:scale-110" />
                </div>
                <div className="flex flex-1 flex-col justify-between">
                  <div>
                    <h3 className="text-lg font-bold text-white transition group-hover:text-cyan-300">{item.product?.name}</h3>
                    <p className="mt-1 text-xs font-bold uppercase tracking-widest text-cyan-400/80">Size: {item.size}</p>
                  </div>
                  <div className="mt-4 flex items-center justify-between">
                    <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-black/50 p-1">
                      <button type="button" className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/5 text-white transition hover:bg-white/20" onClick={() => updateCartItem(item._id, 'dec')}>-</button>
                      <span className="w-8 text-center text-sm font-bold text-white">{item.quantity}</span>
                      <button type="button" className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/5 text-white transition hover:bg-white/20" onClick={() => updateCartItem(item._id, 'inc')}>+</button>
                    </div>
                    <div className="text-right">
                      <p className="text-xl font-black text-white">₹{item.subtotal}</p>
                    </div>
                  </div>
                </div>
                <button type="button" className="absolute right-4 top-4 text-white/40 transition hover:text-red-400 sm:static sm:self-start sm:p-2" onClick={() => removeCartItem(item._id)}>
                  ✕
                </button>
              </article>
            ))}
          </div>

          <aside className="rounded-3xl border border-white/10 bg-black/40 p-6 backdrop-blur-2xl shadow-xl h-fit">
            <h3 className="mb-4 text-xl font-bold text-white">Order Summary</h3>
            <div className="space-y-3 text-sm text-white/70">
              <div className="flex justify-between">
                <span>Subtotal ({cart.items.length} items)</span>
                <span className="font-semibold text-white">₹{cart.totalAmount || 0}</span>
              </div>
              <div className="flex justify-between">
                <span>Shipping</span>
                <span className="font-semibold text-green-400">Free</span>
              </div>
            </div>
            <div className="my-6 h-px w-full bg-white/10" />
            <div className="flex items-end justify-between">
              <span className="text-sm font-bold uppercase tracking-widest text-white/50">Total</span>
              <span className="text-3xl font-black text-white">₹{cart.totalAmount || 0}</span>
            </div>

            <Link to="/checkout" className="mt-8 block w-full rounded-xl bg-gradient-to-r from-blue-600 to-cyan-600 px-6 py-4 text-center font-bold text-white shadow-xl shadow-blue-500/25 transition-all hover:scale-[1.02] hover:shadow-blue-500/40 hover:from-cyan-500 hover:to-blue-500">
              Proceed to Secure Checkout
            </Link>
            <p className="mt-4 text-center text-xs font-semibold uppercase tracking-widest text-white/30">
              Free Shipping • Secure Payment
            </p>
          </aside>
        </div>
      )}
    </div>
  );
}

function CheckoutPage({ cart, user, onCheckout }) {
  const navigate = useNavigate();
  const [paymentMethod, setPaymentMethod] = useState('COD');
  const [transactionRef, setTransactionRef] = useState('');

  const defaultAddress = user?.addresses?.find(a => a.isDefault) || null;
  const addresses = user?.addresses || [];

  const [addressForm, setAddressForm] = useState(defaultAddress || {
    flat: '', street: '', city: '', state: '', pincode: ''
  });
  const [usingSaved, setUsingSaved] = useState(!!defaultAddress);
  const [couponCode, setCouponCode] = useState('');
  const [couponInfo, setCouponInfo] = useState(null);
  const [applyingCoupon, setApplyingCoupon] = useState(false);
  const [status, setStatus] = useState('');
  const [razorpayLoading, setRazorpayLoading] = useState(false);

  const subtotal = Number(cart.totalAmount || 0);
  const discountAmount = Number(couponInfo?.discountAmount || 0);
  const finalTotal = Math.max(subtotal - discountAmount, 0);

  const INDIAN_PINCODE = /^[1-9][0-9]{5}$/;

  const validateAddress = () => {
    if (!addressForm.flat.trim() || !addressForm.street.trim() || !addressForm.city.trim() || !addressForm.state.trim()) {
      setStatus('Please provide a complete shipping address.'); return false;
    }
    if (!INDIAN_PINCODE.test(addressForm.pincode.trim())) {
      setStatus('Please enter a valid 6-digit Indian PIN code (e.g. 400001).'); return false;
    }
    return true;
  };

  const handleAddressSelect = (e) => {
    const val = e.target.value;
    if (val === 'new') { setAddressForm({ flat: '', street: '', city: '', state: '', pincode: '' }); setUsingSaved(false); }
    else { const sel = addresses.find(a => a._id === val); if (sel) { setAddressForm(sel); setUsingSaved(true); } }
  };

  const applyCoupon = async () => {
    if (!couponCode.trim()) { setStatus('Enter coupon code first.'); return; }
    setApplyingCoupon(true);
    try {
      const { data } = await http.post('/coupons/validate', { code: couponCode.trim(), subtotal });
      setCouponInfo(data); setStatus(`Coupon ${data.code} applied — ₹${data.discountAmount} off!`);
    } catch (error) { setCouponInfo(null); setStatus(error.response?.data?.message || 'Invalid coupon code.'); }
    finally { setApplyingCoupon(false); }
  };

  const placeOrder = async () => {
    if (!cart.items.length) { setStatus('Cart is empty.'); return; }
    if (!validateAddress()) return;
    if (paymentMethod !== 'COD' && !transactionRef.trim()) {
      setStatus('Please enter transaction reference for online payment.');
      return;
    }
    setRazorpayLoading(true);
    setStatus('Placing your order...');
    try {
      await onCheckout(paymentMethod, transactionRef, couponCode.trim(), {
        flat: addressForm.flat.trim(), street: addressForm.street.trim(),
        city: addressForm.city.trim(), state: addressForm.state.trim(), pincode: addressForm.pincode.trim(),
      });
      setStatus('✓ Order placed successfully!');
      setTransactionRef('');
      setCouponCode('');
      setCouponInfo(null);
      setTimeout(() => navigate('/orders'), 800);
    } catch (error) {
      console.error('Order placement error:', error);
      setStatus(error.response?.data?.message || 'Checkout failed. Please try again.');
    } finally {
      setRazorpayLoading(false);
    }
  };

  const loadRazorpayScript = () => new Promise((resolve) => {
    if (document.getElementById('razorpay-checkout-js')) { resolve(true); return; }
    const script = document.createElement('script');
    script.id = 'razorpay-checkout-js';
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true); script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });

  const payWithRazorpay = async () => {
    if (!cart.items.length) { setStatus('Cart is empty.'); return; }
    if (!validateAddress()) return;
    if (finalTotal <= 0) { setStatus('Order total must be greater than ₹0.'); return; }
    setRazorpayLoading(true); setStatus('');
    try {
      const scriptLoaded = await loadRazorpayScript();
      if (!scriptLoaded) { setStatus('Failed to load Razorpay. Check your internet connection.'); return; }
      const { data: rpOrder } = await http.post('/payment/create-order', { amount: finalTotal, receipt: `cart_${Date.now()}` });
      const options = {
        key: rpOrder.key_id, amount: rpOrder.amount, currency: rpOrder.currency || 'INR',
        name: 'Fitmatch AI', description: 'Fitmatch Order Payment', order_id: rpOrder.order_id,
        theme: { color: '#ffffff' },
        prefill: { name: user?.name || '', email: user?.email || '', contact: user?.phone || '' },
        handler: async (response) => {
          setRazorpayLoading(true);
          setStatus('Verifying payment...');
          try {
            // Step 1: Verify payment signature
            await http.post('/payment/verify', {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            
            setStatus('Payment verified! Creating your order...');
            
            // Step 2: Place the order
            await onCheckout('Razorpay', response.razorpay_payment_id, couponCode.trim(), {
              flat: addressForm.flat.trim(), street: addressForm.street.trim(),
              city: addressForm.city.trim(), state: addressForm.state.trim(), pincode: addressForm.pincode.trim(),
            });
            
            setStatus('✓ Payment successful! Order placed.');
            setCouponCode('');
            setCouponInfo(null);
            
            // Navigate after a brief delay to show success message
            setTimeout(() => navigate('/orders'), 1000);
          } catch (err) {
            console.error('Razorpay order placement error:', err);
            const errorMsg = err.response?.data?.message || err.message || 'Payment verified but order placement failed.';
            setStatus(`❌ Error: ${errorMsg}. Your payment was successful. Payment ID: ${response.razorpay_payment_id}. Please contact support with this ID.`);
          } finally {
            setRazorpayLoading(false);
          }
        },
        modal: { ondismiss: () => { setStatus('Payment cancelled by user.'); setRazorpayLoading(false); } },
      };
      const rzp = new window.Razorpay(options); rzp.open();
    } catch (err) { setStatus(err.response?.data?.message || 'Unable to initiate Razorpay payment.'); }
    finally { setRazorpayLoading(false); }
  };

  return (
    <div className="mx-auto grid max-w-6xl gap-8 px-4 pt-8 lg:grid-cols-[1fr_400px]">
      <section className="rounded-[2rem] border border-white/10 bg-black/40 p-8 backdrop-blur-2xl shadow-2xl relative overflow-hidden">
        <div className="absolute -top-40 -left-40 h-80 w-80 rounded-full bg-blue-600/10 blur-[100px]" />

        <h2 className="text-3xl font-black text-white relative z-10 mb-8">Secure Checkout</h2>

        <div className="mt-4 space-y-6 relative z-10">

          {addresses.length > 0 && (
            <div className="space-y-2 rounded-2xl border border-white/5 bg-white/5 p-5">
              <label className="text-[10px] font-bold uppercase tracking-widest text-cyan-400/80">Saved Address</label>
              <select className="w-full rounded-xl border border-white/10 bg-black/50 px-4 py-3 text-sm font-semibold text-white outline-none focus:border-cyan-500/50" onChange={handleAddressSelect} defaultValue="new">
                <option value="new">Use New Address</option>
                {addresses.map((addr) => (
                  <option key={addr._id} value={addr._id}>{addr.flat}, {addr.street}, {addr.city} – {addr.pincode}</option>
                ))}
              </select>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            {[['flat', 'Flat / House No.', 'e.g. Flat 4B'], ['street', 'Street', 'e.g. Fashion Ave'], ['city', 'City', 'e.g. Mumbai'], ['state', 'State', 'e.g. Maharashtra']].map(([field, label, ph]) => (
              <div key={field} className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase tracking-widest text-white/50">{label}</label>
                <input disabled={usingSaved} className="w-full rounded-xl border border-white/10 bg-black/50 px-4 py-3 text-sm text-white outline-none focus:border-cyan-500/50 disabled:opacity-50 disabled:bg-black/30 transition-colors" type="text" placeholder={ph} value={addressForm[field]} onChange={(e) => setAddressForm(p => ({ ...p, [field]: e.target.value }))} />
              </div>
            ))}
          </div>

          <div className="space-y-1.5 sm:col-span-2 sm:max-w-[50%]">
            <label className="text-[10px] font-bold uppercase tracking-widest text-white/50">PIN Code</label>
            <input disabled={usingSaved} className="w-full rounded-xl border border-white/10 bg-black/50 px-4 py-3 text-sm text-white outline-none focus:border-cyan-500/50 disabled:opacity-50 disabled:bg-black/30 transition-colors" type="text" placeholder="e.g. 400001" maxLength={6} inputMode="numeric" value={addressForm.pincode} onChange={(e) => setAddressForm(p => ({ ...p, pincode: e.target.value.replace(/\D/g, '').slice(0, 6) }))} />
          </div>

          <div className="my-6 h-px w-full bg-white/10" />

          <div className="grid grid-cols-[1fr_auto] gap-3">
            <input className="w-full rounded-xl border border-white/10 bg-black/50 px-4 py-3 text-sm text-white outline-none focus:border-cyan-500/50 transition-colors" type="text" placeholder="Got a coupon code?" value={couponCode} onChange={(e) => setCouponCode(e.target.value.toUpperCase())} />
            <button type="button" className="rounded-xl border border-transparent bg-white/10 px-6 py-3 text-sm font-bold text-white transition hover:bg-white/20 hover:text-cyan-400" onClick={applyCoupon} disabled={applyingCoupon}>{applyingCoupon ? '...' : 'Apply'}</button>
          </div>

          <div className="my-6 h-px w-full bg-white/10" />

          {/* Primary: Razorpay */}
          <button type="button" id="btn-pay-razorpay" className="relative w-full overflow-hidden rounded-xl bg-gradient-to-r from-blue-700 to-indigo-800 px-6 py-4 font-bold text-white shadow-xl shadow-blue-900/40 transition-all hover:scale-[1.02] hover:shadow-blue-900/60 disabled:opacity-60 disabled:hover:scale-100" onClick={payWithRazorpay} disabled={razorpayLoading}>
            <div className="absolute inset-0 bg-white/10 opacity-0 transition-opacity hover:opacity-100" />
            <span className="relative z-10 flex items-center justify-center gap-2">
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="5" width="20" height="14" rx="2" /><line x1="2" y1="10" x2="22" y2="10" /></svg>
              {razorpayLoading ? 'Initiating Secure Payment...' : 'Pay securely with Razorpay'}
            </span>
          </button>

          <div className="flex items-center gap-4 text-[10px] font-bold uppercase tracking-widest text-white/30">
            <div className="h-px flex-1 bg-white/10" /> OR PAY MANUALLY <div className="h-px flex-1 bg-white/10" />
          </div>

          {/* Manual: COD / UPI / Card */}
          <div className="rounded-2xl border border-white/5 bg-white/5 p-5 space-y-4">
            <select className="w-full rounded-xl border border-white/10 bg-black/50 px-4 py-3 text-sm font-semibold text-white outline-none focus:border-cyan-500/50" value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
              <option value="COD">Cash on Delivery</option>
              <option value="UPI">UPI</option>
              <option value="Card">Card</option>
            </select>
            {(paymentMethod === 'UPI' || paymentMethod === 'Card') && (
              <input className="w-full rounded-xl border border-white/10 bg-black/50 px-4 py-3 text-sm text-white outline-none focus:border-cyan-500/50" type="text" placeholder="Transaction / UTR reference" value={transactionRef} onChange={(e) => setTransactionRef(e.target.value)} />
            )}
            <button type="button" id="btn-place-order" className="w-full rounded-xl border border-white/10 bg-white/10 px-6 py-3.5 text-sm font-bold text-white transition hover:bg-white/20 hover:text-cyan-400 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-white/10" onClick={placeOrder} disabled={razorpayLoading}>
              {razorpayLoading ? 'Processing...' : `Complete Order (${paymentMethod})`}
            </button>
          </div>
        </div>

        {status && (
          <div className={`mt-6 rounded-xl border px-4 py-3 text-sm font-medium ${
            status.includes('✓') || status.toLowerCase().includes('success') || status.toLowerCase().includes('applied') 
              ? 'border-green-500/30 bg-green-500/10 text-green-400' 
              : status.includes('❌') || status.toLowerCase().includes('error') || status.toLowerCase().includes('failed') || status.toLowerCase().includes('invalid')
              ? 'border-red-500/30 bg-red-500/10 text-red-400'
              : 'border-blue-500/30 bg-blue-500/10 text-blue-400'
          }`}>
            {status}
          </div>
        )}
      </section>

      <section className="rounded-[2rem] border border-white/10 bg-black/40 p-8 backdrop-blur-2xl shadow-xl h-fit">
        <h3 className="text-xl font-bold text-white">Order Summary</h3>
        <div className="mt-6 space-y-4">
          {cart.items.map((item) => (
            <div key={item._id} className="group flex items-center gap-4 rounded-2xl border border-white/5 bg-white/5 p-3 transition hover:border-white/10 hover:bg-white/10">
              <img src={toAssetUrl(item.product?.image)} alt={item.product?.name || 'product'} className="h-16 w-16 rounded-xl object-cover" />
              <div className="flex-1">
                <p className="text-sm font-bold text-white line-clamp-1 group-hover:text-cyan-300 transition-colors">{item.product?.name}</p>
                <p className="mt-1 text-[10px] font-bold uppercase tracking-widest text-cyan-400/80">Size: {item.size} • Qty: {item.quantity}</p>
              </div>
              <p className="font-black text-white">₹{item.subtotal}</p>
            </div>
          ))}
        </div>

        <div className="my-6 h-px w-full bg-white/10" />

        <div className="space-y-3 text-sm text-white/70">
          <div className="flex justify-between">
            <span>Subtotal</span>
            <span className="font-semibold text-white">₹{subtotal}</span>
          </div>
          <div className="flex justify-between">
            <span>Shipping</span>
            <span className="font-semibold text-green-400">Free</span>
          </div>
          {discountAmount > 0 && (
            <div className="flex justify-between text-cyan-400">
              <span>Discount applied</span>
              <span className="font-semibold">-₹{discountAmount}</span>
            </div>
          )}
        </div>

        <div className="my-6 h-px w-full bg-white/10" />

        <div className="flex items-end justify-between">
          <span className="text-sm font-bold uppercase tracking-widest text-white/50">Total Pay</span>
          <span className="text-4xl font-black text-white">₹{finalTotal}</span>
        </div>
        <p className="mt-6 flex items-center justify-center gap-2 text-[10px] font-bold uppercase tracking-widest text-white/30">
          <svg className="h-4 w-4 text-green-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></svg>
          256-bit Encrypted Checkout
        </p>
      </section>
    </div>
  );
}

function OrdersPage({ orders }) {
  const [itemRatings, setItemRatings] = useState({});
  const [itemComments, setItemComments] = useState({});
  const [itemMessages, setItemMessages] = useState({});
  const [ratingLoadingKey, setRatingLoadingKey] = useState('');

  const getItemKey = (orderId, item, idx) => `${orderId}-${item.product}-${item.size}-${idx}`;

  const submitItemRating = async (orderId, item, idx) => {
    const key = getItemKey(orderId, item, idx);
    const rawValue = itemRatings[key] ?? '';
    const numericRating = Number(rawValue);
    const productId = typeof item.product === 'string' ? item.product : item.product?._id;

    if (!productId) {
      setItemMessages((prev) => ({ ...prev, [key]: 'Invalid product reference.' }));
      return;
    }

    if (!Number.isFinite(numericRating) || numericRating < 1 || numericRating > 5) {
      setItemMessages((prev) => ({ ...prev, [key]: 'Rating must be between 1 and 5.' }));
      return;
    }

    if (Math.round(numericRating * 10) !== numericRating * 10) {
      setItemMessages((prev) => ({ ...prev, [key]: 'Use up to 1 decimal place only (e.g. 3.2).' }));
      return;
    }

    setRatingLoadingKey(key);
    try {
      await http.post(`/products/${productId}/reviews`, {
        rating: numericRating,
        comment: String(itemComments[key] || '').trim(),
      });
      setItemMessages((prev) => ({ ...prev, [key]: 'Rating saved successfully.' }));
    } catch (error) {
      setItemMessages((prev) => ({
        ...prev,
        [key]: error.response?.data?.message || 'Unable to submit rating.',
      }));
    } finally {
      setRatingLoadingKey('');
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 pt-8">
      <div className="mb-8 rounded-[2rem] border border-white/10 bg-gradient-to-br from-blue-950/40 to-black p-8 backdrop-blur-2xl shadow-2xl relative overflow-hidden">
        <div className="absolute -bottom-40 -right-40 h-80 w-80 rounded-full bg-cyan-600/10 blur-[100px]" />
        <h2 className="text-4xl font-black text-white relative z-10">My Orders</h2>
        <p className="mt-2 text-white/50 relative z-10">Track, manage, and review your purchases.</p>
      </div>

      {orders.length === 0 ? (
        <div className="rounded-3xl border border-white/10 bg-black/40 p-12 text-center backdrop-blur-xl">
          <p className="text-lg text-white/60">No orders found.</p>
          <Link to="/" className="mt-6 inline-block rounded-xl bg-white/10 px-6 py-3 font-bold text-white transition hover:bg-white/20 hover:text-cyan-400">
            Start Shopping
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {orders.map((order) => (
            <article key={order._id} className="rounded-3xl border border-white/10 bg-black/40 p-6 backdrop-blur-xl shadow-xl transition hover:border-white/20">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between pb-6 border-b border-white/10">
                <div>
                  <div className="flex items-center gap-3">
                    <p className="text-xs font-bold uppercase tracking-widest text-cyan-400">Order ID:</p>
                    <p className="font-mono text-sm text-white/80">{order._id}</p>
                  </div>
                  <p className="mt-2 text-sm text-white/60">Placed on: {new Date(order.createdAt).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}</p>

                  {order.shippingAddress?.location && (
                    <div className="mt-4 max-w-sm rounded-2xl border border-white/5 bg-white/5 p-4">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-white/40">Shipping Address</p>
                      <p className="mt-1 text-sm text-white/90 leading-relaxed">{order.shippingAddress.location}</p>
                      <p className="mt-1 text-xs font-mono text-cyan-400/80">PIN: {order.shippingAddress.pincode}</p>
                    </div>
                  )}
                </div>

                <div className="flex flex-col gap-3 min-w-[200px]">
                  <div className="rounded-2xl border border-white/5 bg-white/5 p-4 text-sm">
                    <div className="flex justify-between text-white/60 mb-1">
                      <span>Subtotal</span>
                      <span>₹{order.subtotalAmount || order.totalAmount}</span>
                    </div>
                    {order.discountAmount > 0 && (
                      <div className="flex justify-between text-cyan-400 mb-1">
                        <span>Discount {order.couponCode ? `(${order.couponCode})` : ''}</span>
                        <span>-₹{order.discountAmount}</span>
                      </div>
                    )}
                    <div className="my-2 h-px w-full bg-white/10" />
                    <div className="flex justify-between text-base font-black text-white">
                      <span>Total</span>
                      <span>₹{order.totalAmount}</span>
                    </div>
                    <p className="mt-2 text-[10px] font-bold uppercase tracking-widest text-white/40 text-right">Payment: {order.paymentMethod}</p>
                  </div>
                  <div className="flex justify-end">
                    <span className="inline-flex rounded-full border border-blue-500/30 bg-blue-500/10 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-blue-400 shadow-[0_0_15px_rgba(59,130,246,0.2)]">
                      {order.status}
                    </span>
                  </div>
                </div>
              </div>

              {order.status !== 'cancelled' ? (
                <div className="mt-3 rounded-xl border border-neutral-700 bg-black p-3">
                  <div className="grid grid-cols-4 gap-2 text-center text-xs relative z-10">
                    {ORDER_STEPS.map((step, index) => {
                      const currentIndex = ORDER_STEPS.indexOf(order.status);
                      const active = currentIndex >= index;
                      const isPast = currentIndex > index;

                      // Add some simulated timeline flavor
                      const dateObj = new Date(order.createdAt);
                      dateObj.setDate(dateObj.getDate() + index * 2);

                      return (
                        <div key={`${order._id}-${step}`} className="space-y-2 flex flex-col items-center">
                          <div className={`flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold transition-colors ${active ? 'bg-gradient-to-r from-blue-500 to-cyan-400 text-white shadow-[0_0_10px_rgba(6,182,212,0.5)]'
                            : 'bg-neutral-800 text-neutral-500 border border-neutral-700'
                            }`}>
                            {isPast ? '✓' : index + 1}
                          </div>
                          <div>
                            <p className={`font-semibold capitalize ${active ? 'text-white' : 'text-neutral-500'}`}>{step}</p>
                            <p className={`text-[10px] ${active ? 'text-neutral-300' : 'text-neutral-600'}`}>
                              {active ? dateObj.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : 'Pending'}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div className="relative -mt-9 mb-6 h-1 w-full rounded-full bg-neutral-800">
                    <div
                      className="absolute h-full rounded-full bg-gradient-to-r from-blue-500 to-cyan-400 transition-all duration-700"
                      style={{ width: `${(Math.max(ORDER_STEPS.indexOf(order.status), 0) / (ORDER_STEPS.length - 1)) * 100}%` }}
                    />
                  </div>
                </div>
              ) : (
                <p className="mt-3 rounded-xl border border-red-500/50 bg-red-500/10 px-3 py-2 text-xs text-red-200">This order has been cancelled.</p>
              )}

              <div className="mt-6 space-y-3">
                <p className="text-xs font-bold uppercase tracking-widest text-white/50 mb-4">Order Items</p>
                {(order.items || []).map((item, idx) => (
                  <div key={`${order._id}-${item.product}-${idx}`} className="rounded-2xl border border-white/5 bg-white/5 p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-bold text-white text-lg">{item.name}</p>
                        <p className="text-xs font-bold uppercase tracking-widest text-cyan-400/80 mt-1">Size {item.size} • Qty: {item.quantity}</p>
                      </div>
                    </div>

                    {order.status === 'delivered' && (
                      <div className="mt-4 rounded-xl border border-white/10 bg-black/40 p-4 backdrop-blur">
                        <p className="text-xs font-bold uppercase tracking-widest text-emerald-400 mb-3 flex items-center gap-2">
                          <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" /></svg>
                          Delivered — Rate this item
                        </p>
                        <div className="grid gap-3 sm:grid-cols-[120px_1fr_auto]">
                          <input
                            className="rounded-xl border border-white/10 bg-black/50 px-4 py-3 text-sm font-bold text-white outline-none focus:border-cyan-500/50 transition-colors"
                            type="number"
                            min="1"
                            max="5"
                            step="0.1"
                            placeholder="★ 1-5"
                            value={itemRatings[getItemKey(order._id, item, idx)] ?? ''}
                            onChange={(e) => setItemRatings((prev) => ({
                              ...prev,
                              [getItemKey(order._id, item, idx)]: e.target.value,
                            }))}
                          />
                          <input
                            className="rounded-xl border border-white/10 bg-black/50 px-4 py-3 text-sm text-white outline-none focus:border-cyan-500/50 transition-colors"
                            type="text"
                            maxLength={300}
                            placeholder="What did you think? (Optional)"
                            value={itemComments[getItemKey(order._id, item, idx)] ?? ''}
                            onChange={(e) => setItemComments((prev) => ({
                              ...prev,
                              [getItemKey(order._id, item, idx)]: e.target.value,
                            }))}
                          />
                          <button
                            type="button"
                            className="rounded-xl bg-gradient-to-r from-blue-600 to-cyan-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-blue-500/25 transition-all hover:scale-[1.02] hover:shadow-blue-500/40 disabled:opacity-50 disabled:hover:scale-100"
                            disabled={ratingLoadingKey === getItemKey(order._id, item, idx)}
                            onClick={() => submitItemRating(order._id, item, idx)}
                          >
                            {ratingLoadingKey === getItemKey(order._id, item, idx) ? 'Saving...' : 'Submit Review'}
                          </button>
                        </div>
                        {itemMessages[getItemKey(order._id, item, idx)] && (
                          <p className="mt-2 text-xs text-neutral-300">{itemMessages[getItemKey(order._id, item, idx)]}</p>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

function ProfilePage({ user, setUser }) {
  const [age, setAge] = useState(user?.age || '');
  const [location, setLocation] = useState(user?.location || '');
  const [pincode, setPincode] = useState(user?.pincode || '');
  const [status, setStatus] = useState('');

  const handleUpdate = async (e) => {
    e.preventDefault();
    const INDIAN_PINCODE = /^[1-9][0-9]{5}$/;
    if (pincode && !INDIAN_PINCODE.test(pincode.trim())) {
      setStatus('Please enter a valid 6-digit Indian PIN code (e.g. 400001).');
      return;
    }
    try {
      const { data } = await http.put('/auth/profile', {
        age: age ? Number(age) : undefined,
        location,
        pincode,
      });
      setUser(data.user);
      setStatus('Profile updated successfully.');
      setTimeout(() => setStatus(''), 3000);
    } catch (error) {
      setStatus(error.response?.data?.message || 'Failed to update profile.');
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 pt-10">
      <div className="overflow-hidden rounded-[2rem] border border-white/10 bg-black/40 shadow-2xl backdrop-blur-2xl relative">
        <div className="absolute -top-40 -left-40 h-80 w-80 rounded-full bg-blue-600/10 blur-[100px]" />

        {/* Header styling for premium look */}
        <div className="bg-gradient-to-r from-blue-900/20 to-transparent px-8 py-8 border-b border-white/10">
          <h2 className="text-3xl font-black tracking-wide text-white">Your Profile</h2>
          <p className="mt-2 text-sm text-cyan-400/80 font-semibold uppercase tracking-widest">Manage your shipping info and details</p>
        </div>

        <form onSubmit={handleUpdate} className="space-y-6 p-8">
          <div>
            <label className="mb-2 block text-[10px] font-bold uppercase tracking-widest text-white/50">Email Address</label>
            <input
              type="email"
              value={user?.email || ''}
              disabled
              className="w-full cursor-not-allowed rounded-xl border border-white/5 bg-white/5 px-4 py-3.5 text-white/40"
            />
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-[10px] font-bold uppercase tracking-widest text-white/50">Age</label>
              <input
                type="number"
                value={age}
                onChange={(e) => setAge(e.target.value)}
                placeholder="e.g. 24"
                className="w-full rounded-xl border border-white/10 bg-black/50 px-4 py-3.5 text-white outline-none focus:border-cyan-500/50 transition-colors"
              />
            </div>
            <div>
              <label className="mb-2 block text-[10px] font-bold uppercase tracking-widest text-white/50">PIN Code (India)</label>
              <input
                type="text"
                value={pincode}
                maxLength={6}
                inputMode="numeric"
                onChange={(e) => setPincode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="e.g. 400001"
                className="w-full rounded-xl border border-white/10 bg-black/50 px-4 py-3.5 text-white outline-none focus:border-cyan-500/50 transition-colors"
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-[10px] font-bold uppercase tracking-widest text-white/50">Full Shipping Address (India)</label>
            <textarea
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g. Flat 4B, Andheri West, Mumbai, Maharashtra"
              rows={3}
              className="w-full resize-none rounded-xl border border-white/10 bg-black/50 px-4 py-3.5 text-white outline-none focus:border-cyan-500/50 transition-colors"
            />
          </div>

          <div className="pt-4">
            <button
              type="submit"
              className="w-full rounded-xl bg-gradient-to-r from-blue-600 to-cyan-600 px-6 py-4 font-bold tracking-wide text-white shadow-xl shadow-blue-500/25 transition-all hover:scale-[1.02] hover:shadow-blue-500/40 active:scale-[0.98]"
            >
              Save Profile Changes
            </button>
          </div>

          {status && (
            <div className={`rounded-xl border px-4 py-3 text-sm text-center font-medium ${status.includes('successfully') ? 'border-green-500/30 bg-green-500/10 text-green-400' : 'border-red-500/30 bg-red-500/10 text-red-400'}`}>
              {status}
            </div>
          )}
        </form>
      </div>
    </div>
  );
}

function AddressesPage({ user, setUser }) {
  const [form, setForm] = useState({ flat: '', street: '', city: '', state: '', pincode: '' });
  const [status, setStatus] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const addresses = user?.addresses || [];

  const handleSave = async (e) => {
    e.preventDefault();
    const INDIAN_PINCODE = /^[1-9][0-9]{5}$/;
    if (!form.flat.trim() || !form.street.trim() || !form.city.trim() || !form.state.trim()) {
      setStatus('Please fill out all address fields.');
      return;
    }
    if (!INDIAN_PINCODE.test(form.pincode)) {
      setStatus('Please enter a valid 6-digit Indian PIN code.');
      return;
    }

    try {
      const newAddresses = [...addresses];
      if (addresses.length === 0) {
        newAddresses.push({ ...form, isDefault: true });
      } else {
        newAddresses.push({ ...form, isDefault: false });
      }

      const { data } = await http.put('/auth/profile', { addresses: newAddresses });
      setUser(data.user);
      setForm({ flat: '', street: '', city: '', state: '', pincode: '' });
      setIsEditing(false);
      setStatus('Address added successfully.');
      setTimeout(() => setStatus(''), 3000);
    } catch (error) {
      setStatus(error.response?.data?.message || 'Failed to save address.');
    }
  };

  const removeAddress = async (indexStr) => {
    const idx = Number(indexStr);
    const newAddresses = addresses.filter((_, i) => i !== idx);
    if (newAddresses.length > 0 && addresses[idx].isDefault) {
      newAddresses[0].isDefault = true;
    }

    try {
      const { data } = await http.put('/auth/profile', { addresses: newAddresses });
      setUser(data.user);
    } catch {
      setStatus('Failed to remove address.');
    }
  };

  const setDefault = async (indexStr) => {
    const idx = Number(indexStr);
    const newAddresses = addresses.map((addr, i) => ({ ...addr, isDefault: i === idx }));
    try {
      const { data } = await http.put('/auth/profile', { addresses: newAddresses });
      setUser(data.user);
    } catch {
      setStatus('Failed to set default address.');
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 pt-10">
      <div className="mb-8 rounded-[2rem] border border-white/10 bg-gradient-to-br from-blue-950/40 to-black p-8 backdrop-blur-2xl shadow-2xl relative overflow-hidden">
        <div className="absolute -top-40 -left-40 h-80 w-80 rounded-full bg-cyan-600/10 blur-[100px]" />
        <h2 className="text-4xl font-black text-white relative z-10">Saved Addresses</h2>
        <p className="mt-2 text-white/50 relative z-10">Manage where you want your orders delivered.</p>
      </div>

      <div className="grid gap-8 lg:grid-cols-[1fr_400px]">
        <div className="space-y-4">
          {addresses.length === 0 && (
            <div className="rounded-3xl border border-white/10 bg-black/40 p-12 text-center backdrop-blur-xl">
              <p className="text-lg text-white/60">You don't have any saved addresses yet.</p>
            </div>
          )}

          {addresses.map((addr, idx) => (
            <article key={addr._id || idx} className="group relative overflow-hidden rounded-3xl border border-white/10 bg-black/40 p-6 backdrop-blur-xl shadow-xl transition hover:border-white/20 hover:bg-white/5">
              <div className="flex items-center gap-4 mb-4 pb-4 border-b border-white/10">
                <h3 className="font-bold text-white uppercase tracking-widest">{addr.city} Address</h3>
                {addr.isDefault && <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-emerald-400">Default</span>}
              </div>
              <p className="text-sm text-white/80 leading-relaxed">{addr.flat}, {addr.street}</p>
              <p className="mt-1 text-sm text-white/80">{addr.city}, {addr.state} - <span className="text-cyan-400 font-mono">{addr.pincode}</span></p>

              <div className="mt-6 flex flex-wrap gap-3">
                {!addr.isDefault && (
                  <button type="button" className="rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-[10px] font-bold uppercase tracking-widest text-white transition hover:bg-white/10 hover:text-cyan-400" onClick={() => setDefault(idx)}>Set as Default</button>
                )}
                <button type="button" className="rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-2 text-[10px] font-bold uppercase tracking-widest text-red-400 transition hover:bg-red-500/20" onClick={() => removeAddress(idx)}>Remove</button>
              </div>
            </article>
          ))}
        </div>

        <aside className="h-fit">
          <div className="rounded-[2rem] border border-white/10 bg-black/40 p-8 shadow-2xl backdrop-blur-2xl">
            <h3 className="mb-6 text-xl font-bold text-white">Add New Address</h3>
            <form onSubmit={handleSave} className="space-y-5">
              <div>
                <label className="mb-1 block text-[10px] font-bold uppercase tracking-widest text-white/50">Flat / House No.</label>
                <input required type="text" value={form.flat} onChange={(e) => setForm(p => ({ ...p, flat: e.target.value }))} className="w-full rounded-xl border border-white/10 bg-black/50 px-4 py-3 text-sm text-white outline-none focus:border-cyan-500/50 transition-colors" />
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-bold uppercase tracking-widest text-white/50">Street Name</label>
                <input required type="text" value={form.street} onChange={(e) => setForm(p => ({ ...p, street: e.target.value }))} className="w-full rounded-xl border border-white/10 bg-black/50 px-4 py-3 text-sm text-white outline-none focus:border-cyan-500/50 transition-colors" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-[10px] font-bold uppercase tracking-widest text-white/50">City</label>
                  <input required type="text" value={form.city} onChange={(e) => setForm(p => ({ ...p, city: e.target.value }))} className="w-full rounded-xl border border-white/10 bg-black/50 px-4 py-3 text-sm text-white outline-none focus:border-cyan-500/50 transition-colors" />
                </div>
                <div>
                  <label className="mb-1 block text-[10px] font-bold uppercase tracking-widest text-white/50">State</label>
                  <input required type="text" value={form.state} onChange={(e) => setForm(p => ({ ...p, state: e.target.value }))} className="w-full rounded-xl border border-white/10 bg-black/50 px-4 py-3 text-sm text-white outline-none focus:border-cyan-500/50 transition-colors" />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-bold uppercase tracking-widest text-white/50">PIN Code (India)</label>
                <input required type="text" maxLength={6} inputMode="numeric" value={form.pincode} onChange={(e) => setForm(p => ({ ...p, pincode: e.target.value.replace(/\D/g, '').slice(0, 6) }))} className="w-full rounded-xl border border-white/10 bg-black/50 px-4 py-3 text-sm text-white outline-none focus:border-cyan-500/50 transition-colors" />
              </div>
              <button type="submit" className="mt-4 w-full rounded-xl bg-gradient-to-r from-blue-600 to-cyan-600 px-6 py-4 font-bold text-white shadow-xl shadow-blue-500/25 transition-all hover:scale-[1.02] hover:shadow-blue-500/40">Save Address</button>
              {status && <p className="mt-2 text-xs text-red-300 text-center">{status}</p>}
            </form>
          </div>
        </aside>
      </div>
    </div>
  );
}

export default App;
