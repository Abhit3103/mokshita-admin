import { useState, useEffect, useCallback } from 'react';
import { toast } from 'react-hot-toast';
import { ShoppingBag, Search, Filter, Package } from 'lucide-react';
import { productsAPI } from '../services/api';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';

const CATEGORIES = ['All', 'saree', 'dupatta', 'kurti', 'fabric', 'accessories'];

export default function ShopPage() {
  const { user } = useAuth();
  const { addItem } = useCart();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(null); // product id being added
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [sortBy, setSortBy] = useState('created_at');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const LIMIT = 20;

  const fetchProducts = useCallback(async () => {
    try {
      setLoading(true);
      const params = { page, limit: LIMIT, sort: sortBy, order: 'desc' };
      if (category !== 'All') params.category = category;
      const { data } = await productsAPI.getAll(params);
      setProducts(data.products);
      setTotal(data.total);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [page, sortBy, category]);

  useEffect(() => {
    Promise.resolve().then(() => {
      fetchProducts();
    });
  }, [fetchProducts]);

  const filtered = products.filter((p) =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    (p.description || '').toLowerCase().includes(search.toLowerCase())
  );

  const handleAddToCart = async (product) => {
    if (!user) { toast.error('Please log in to add items to cart.'); return; }
    if (product.stock < 1) { toast.error('This product is out of stock.'); return; }
    try {
      setAdding(product.id);
      await addItem(product.id, 1);
      toast.success(`"${product.name}" added to cart!`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setAdding(null);
    }
  };

  const totalPages = Math.ceil(total / LIMIT);

  return (
    <div>
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Shop</h1>
          <p className="page-subtitle">{total} products available</p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <select
            id="shop-sort"
            className="form-input"
            value={sortBy}
            onChange={(e) => { setSortBy(e.target.value); setPage(1); }}
            style={{ width: 'auto' }}
          >
            <option value="created_at">Latest</option>
            <option value="price">Price ↑</option>
            <option value="name">Name</option>
          </select>
        </div>
      </div>

      {/* Search + Category Filter */}
      <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', flex: 1, minWidth: '200px' }}>
          <Search size={16} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
          <input
            id="shop-search"
            type="text"
            className="form-input"
            placeholder="Search products…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ paddingLeft: '2.25rem' }}
          />
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <Filter size={14} style={{ color: 'var(--text-secondary)' }} />
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              id={`cat-${cat}`}
              onClick={() => { setCategory(cat); setPage(1); }}
              className="btn btn-sm"
              style={{
                background: category === cat ? 'var(--accent)' : 'transparent',
                color: category === cat ? 'white' : 'var(--text-secondary)',
                border: `1px solid ${category === cat ? 'var(--accent)' : 'var(--border)'}`,
                textTransform: 'capitalize',
              }}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Grid */}
      {loading ? (
        <div className="loading-overlay"><div className="spinner" /></div>
      ) : filtered.length === 0 ? (
        <div className="empty-state">
          <Package size={48} />
          <p style={{ fontSize: '1.125rem', fontWeight: 600, marginBottom: '0.5rem' }}>No products found</p>
          <p style={{ fontSize: '0.875rem' }}>Try adjusting your search or filters.</p>
        </div>
      ) : (
        <div className="product-grid">
          {filtered.map((p) => (
            <div key={p.id} className="product-card">
              {p.image_url ? (
                <img src={p.image_url} alt={p.name} className="product-img" />
              ) : (
                <div className="product-img-placeholder">
                  <Package size={40} />
                </div>
              )}
              <div className="product-body">
                {p.category && (
                  <span style={{ fontSize: '0.7rem', fontWeight: 600, color: 'var(--accent-light)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    {p.category}
                  </span>
                )}
                <h3 style={{ fontSize: '0.9375rem', fontWeight: 600, color: 'var(--text-primary)', margin: '0.25rem 0', lineHeight: 1.4 }}>
                  {p.name}
                </h3>
                {p.description && (
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '0.75rem', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                    {p.description}
                  </p>
                )}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '0.75rem' }}>
                  <div>
                    <span style={{ fontSize: '1.125rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                      ₹{parseFloat(p.price).toLocaleString('en-IN')}
                    </span>
                    <div style={{ fontSize: '0.7rem', color: p.stock > 0 ? 'var(--success)' : 'var(--danger)', marginTop: '0.15rem' }}>
                      {p.stock > 0 ? `${p.stock} in stock` : 'Out of stock'}
                    </div>
                  </div>
                  <button
                    id={`add-to-cart-${p.id}`}
                    className="btn btn-primary btn-sm"
                    disabled={p.stock < 1 || adding === p.id}
                    onClick={() => handleAddToCart(p)}
                  >
                    {adding === p.id ? (
                      <div style={{ width: 14, height: 14, border: '2px solid rgba(255,255,255,0.3)', borderTopColor: 'white', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} />
                    ) : (
                      <ShoppingBag size={14} />
                    )}
                    Add
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'center', gap: '0.5rem', marginTop: '2rem', flexWrap: 'wrap' }}>
          <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(page - 1)}>← Prev</button>
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
            <button
              key={p}
              onClick={() => setPage(p)}
              className="btn btn-sm"
              style={{
                background: p === page ? 'var(--accent)' : 'transparent',
                color: p === page ? 'white' : 'var(--text-secondary)',
                border: `1px solid ${p === page ? 'var(--accent)' : 'var(--border)'}`,
              }}
            >
              {p}
            </button>
          ))}
          <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => setPage(page + 1)}>Next →</button>
        </div>
      )}
    </div>
  );
}
