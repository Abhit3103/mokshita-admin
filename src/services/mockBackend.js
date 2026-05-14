import MockAdapter from 'axios-mock-adapter';
import api from './api';

// Create mock instance with a slight delay to simulate network latency
const mock = new MockAdapter(api, { delayResponse: 600 });

// ── MOCK DATABASE ──────────────────────────────────────────
let users = [
  { id: 1, name: 'Admin User', email: 'admin@mokshita.com', password: 'password', role: 'admin' },
  { id: 2, name: 'Test User', email: 'test@example.com', password: 'password', role: 'customer' }
];

let products = [
  { id: '1', slug: 'terracotta-vase', name: 'Handcrafted Terracotta Vase', description: 'A beautiful earthen vase.', price: 1299, image_url: 'https://images.unsplash.com/photo-1610701596007-11502861dcfa?auto=format&fit=crop&q=80&w=800', category: 'Decor', stock_quantity: 15 },
  { id: '2', slug: 'brass-diya', name: 'Antique Brass Diya', description: 'Traditional brass oil lamp.', price: 850, image_url: 'https://images.unsplash.com/photo-1605335719946-444f6f26487e?auto=format&fit=crop&q=80&w=800', category: 'Lighting', stock_quantity: 50 },
  { id: '3', slug: 'silk-cushion', name: 'Raw Silk Cushion Cover', description: 'Handwoven silk cover.', price: 1599, image_url: 'https://images.unsplash.com/photo-1584100936595-c0654b355040?auto=format&fit=crop&q=80&w=800', category: 'Textiles', stock_quantity: 20 },
  { id: '4', slug: 'wooden-tray', name: 'Carved Teakwood Tray', description: 'Premium serving tray.', price: 2100, image_url: 'https://images.unsplash.com/photo-1596280453303-3a5c0b8b60f2?auto=format&fit=crop&q=80&w=800', category: 'Dining', stock_quantity: 10 },
];

let cart = [];
let orders = [];
let nextOrderId = 1000;

// ── UTILS ──────────────────────────────────────────────────
const getToken = (headers) => {
  const auth = headers.Authorization || '';
  return auth.replace('Bearer ', '');
};

const getUser = (token) => users.find(u => u.email === token); // Using email as fake token

// ── AUTH ENDPOINTS ─────────────────────────────────────────
mock.onPost('/api/auth/login').reply((config) => {
  const { email, password } = JSON.parse(config.data);
  const user = users.find(u => u.email === email && u.password === password);
  if (!user) return [401, { message: 'Invalid credentials. Try test@example.com / password' }];
  
  // Return user and a fake token (we'll just use email as token for mocking)
  return [200, { token: user.email, user }];
});

mock.onPost('/api/auth/register').reply((config) => {
  const { name, email, password } = JSON.parse(config.data);
  if (users.find(u => u.email === email)) return [400, { message: 'Email already exists' }];
  
  const newUser = { id: users.length + 1, name, email, password, role: 'customer' };
  users.push(newUser);
  return [201, { token: newUser.email, user: newUser }];
});

mock.onGet('/api/auth/me').reply((config) => {
  const user = getUser(getToken(config.headers));
  if (!user) return [401, { message: 'Unauthorized' }];
  return [200, { user }];
});

// ── PRODUCT ENDPOINTS ──────────────────────────────────────
mock.onGet('/api/products').reply(200, {
  products,
  total: products.length,
  page: 1,
  totalPages: 1
});

mock.onPost('/api/products').reply((config) => {
  const data = JSON.parse(config.data);
  const newProduct = { ...data, id: String(Date.now()), slug: data.name.toLowerCase().replace(/ /g, '-') };
  products.push(newProduct);
  return [201, { product: newProduct }];
});

mock.onPut(/\/api\/products\/\d+/).reply((config) => {
  const id = config.url.split('/').pop();
  const data = JSON.parse(config.data);
  const idx = products.findIndex(p => p.id === id);
  if (idx === -1) return [404, { message: 'Not found' }];
  products[idx] = { ...products[idx], ...data };
  return [200, { product: products[idx] }];
});

mock.onDelete(/\/api\/products\/\d+/).reply((config) => {
  const id = config.url.split('/').pop();
  products = products.filter(p => p.id !== id);
  return [200, { message: 'Deleted' }];
});

// ── CART ENDPOINTS ─────────────────────────────────────────
mock.onGet('/api/cart').reply((config) => {
  const user = getUser(getToken(config.headers));
  if (!user) return [401, { message: 'Unauthorized' }];
  
  const userCart = cart.filter(c => c.user_id === user.id);
  const total = userCart.reduce((sum, item) => sum + (item.product.price * item.quantity), 0);
  
  return [200, { items: userCart, summary: { total, subtotal: total, shipping_cost: total > 999 ? 0 : 99 } }];
});

mock.onPost('/api/cart').reply((config) => {
  const user = getUser(getToken(config.headers));
  if (!user) return [401, { message: 'Unauthorized' }];
  
  const { product_id, quantity } = JSON.parse(config.data);
  const product = products.find(p => p.id === product_id);
  
  let existing = cart.find(c => c.user_id === user.id && c.product_id === product_id);
  if (existing) {
    existing.quantity += quantity;
  } else {
    cart.push({ id: String(Date.now()), user_id: user.id, product_id, quantity, product });
  }
  return [200, { message: 'Added to cart' }];
});

mock.onPut(/\/api\/cart\/item\/\d+/).reply((config) => {
  const itemId = config.url.split('/').pop();
  const { quantity } = JSON.parse(config.data);
  const item = cart.find(c => c.id === itemId);
  if (item) item.quantity = quantity;
  return [200, { message: 'Updated' }];
});

mock.onDelete(/\/api\/cart\/item\/\d+/).reply((config) => {
  const itemId = config.url.split('/').pop();
  cart = cart.filter(c => c.id !== itemId);
  return [200, { message: 'Removed' }];
});

mock.onPost('/api/cart/sync').reply((config) => {
  const user = getUser(getToken(config.headers));
  if (!user) return [401, { message: 'Unauthorized' }];
  
  const { items } = JSON.parse(config.data);
  items.forEach(reqItem => {
    const product = products.find(p => String(p.id) === String(reqItem.product_id));
    if (product) {
      let existing = cart.find(c => c.user_id === user.id && String(c.product_id) === String(product.id));
      if (existing) {
        existing.quantity += reqItem.quantity;
      } else {
        cart.push({ id: String(Date.now() + Math.random()), user_id: user.id, product_id: product.id, quantity: reqItem.quantity, product });
      }
    }
  });
  return [200, { message: 'Cart synced' }];
});

// ── ORDER ENDPOINTS ────────────────────────────────────────
mock.onPost('/api/orders/checkout').reply((config) => {
  const user = getUser(getToken(config.headers));
  if (!user) return [401, { message: 'Unauthorized' }];
  
  const data = JSON.parse(config.data);
  const userCartItems = cart.filter(c => c.user_id === user.id);
  
  const total = userCartItems.reduce((sum, item) => sum + (item.product.price * item.quantity), 0);
  const shipping = total > 999 ? 0 : 99;
  
  const newOrder = {
    id: String(Date.now()),
    order_number: `MOK-${nextOrderId++}`,
    user_id: user.id,
    customer_name: user.name,
    email: user.email,
    status: 'received',
    total: total + shipping,
    items: userCartItems.map(c => ({
      product_name: c.product.name,
      quantity: c.quantity,
      price_at_time: c.product.price
    })),
    created_at: new Date().toISOString(),
    ...data
  };
  
  orders.push(newOrder);
  cart = cart.filter(c => c.user_id !== user.id); // clear cart
  
  return [201, { order: newOrder }];
});

mock.onGet('/api/orders/my-orders').reply((config) => {
  const user = getUser(getToken(config.headers));
  if (!user) return [401, { message: 'Unauthorized' }];
  
  const userOrders = orders.filter(o => o.user_id === user.id).sort((a,b) => new Date(b.created_at) - new Date(a.created_at));
  return [200, { orders: userOrders }];
});

// ── ADMIN ENDPOINTS ────────────────────────────────────────
mock.onGet('/api/admin/orders').reply((config) => {
  const user = getUser(getToken(config.headers));
  if (!user || user.role !== 'admin') return [403, { message: 'Forbidden' }];
  
  return [200, { orders: [...orders].sort((a,b) => new Date(b.created_at) - new Date(a.created_at)), total: orders.length }];
});

mock.onPut(/\/api\/admin\/orders\/\d+\/status/).reply((config) => {
  const id = config.url.split('/')[4]; // /api/admin/orders/123/status
  const { status } = JSON.parse(config.data);
  const order = orders.find(o => o.id === id);
  if (order) order.status = status;
  return [200, { message: 'Status updated' }];
});

mock.onPut(/\/api\/admin\/orders\/\d+\/tracking/).reply((config) => {
  const id = config.url.split('/')[4];
  const { tracking_note } = JSON.parse(config.data);
  const order = orders.find(o => o.id === id);
  if (order) order.tracking_note = tracking_note;
  return [200, { message: 'Tracking updated' }];
});

// Log that mocks are active
console.log('✅ Mock Backend Active! All API requests will be intercepted locally.');

export default mock;
