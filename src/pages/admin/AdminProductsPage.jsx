import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, useLocation, Link } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { 
  Plus, Pencil, Trash2, Package, Search, Filter, 
  Image as ImageIcon
} from 'lucide-react';
import { productsAPI, categoriesAPI } from '../../services/api';
import Modal from '../../components/Modal';

const EMPTY = { 
  name: '', 
  price: '', 
  compare_price: '', 
  category: '', 
  category_id: '',
  stock: '', 
  description: '', 
  image_url: '', 
  slug: '',
  status: 'active'
};

export default function AdminProductsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const [products, setProducts] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [dbCategories, setDbCategories] = useState([]);

  // Filters & Search
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedStockStatus, setSelectedStockStatus] = useState('All');
  
  // Modals & Form
  const [modal, setModal] = useState(null); // null | 'add' | 'edit'
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(null);

  const fetchProducts = useCallback(async () => {
    try {
      setLoading(true);
      // Fetch up to 1000 products for complete client-side operations (search, filter, valuation)
      const { data } = await productsAPI.getAll({ limit: 1000 });
      setProducts(data.products || []);
      setTotal(data.total || 0);
    } catch (err) { 
      toast.error(err.message || 'Failed to fetch products'); 
    } finally { 
      setLoading(false); 
    }
  }, []);

  useEffect(() => { 
    Promise.resolve().then(() => {
      fetchProducts(); 
      categoriesAPI.getAll()
        .then(res => setDbCategories(res.data.categories || []))
        .catch(() => {});
    });
  }, [fetchProducts]);

  // Sync route param with form modal state
  useEffect(() => {
    if (location.pathname === '/admin/products/new') {
      Promise.resolve().then(() => {
        setForm(EMPTY);
        setEditing(null);
        setModal('add');
      });
    } else if (id && products.length > 0) {
      const found = products.find(p => String(p.id) === String(id));
      Promise.resolve().then(() => {
        if (found) {
          setForm({
            name: found.name || '',
            price: found.price || '',
            compare_price: found.compare_price || '',
            category: found.category || '',
            category_id: found.category_id || '',
            stock: found.stock || 0,
            description: found.description || '',
            image_url: found.image_url || '',
            slug: found.slug || '',
            status: found.status || 'active'
          });
          setEditing(found);
          setModal('edit');
        } else {
          toast.error('Product not found');
          navigate('/admin/products', { replace: true });
        }
      });
    } else {
      Promise.resolve().then(() => {
        setModal(null);
        setEditing(null);
      });
    }
  }, [id, location.pathname, products, navigate]);


  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(f => {
      const updated = { ...f, [name]: value };
      // Auto-update category string if category_id matches
      if (name === 'category_id') {
        const matched = dbCategories.find(c => String(c.id) === String(value));
        if (matched) {
          updated.category = matched.name;
        }
      }
      return updated;
    });
  };

  // Create or update product
  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name || !form.price || form.stock === '') { 
      toast.error('Product Name, Price, and Stock are required.'); 
      return; 
    }

    try {
      setSaving(true);
      const payload = {
        ...form,
        price: parseFloat(form.price),
        compare_price: form.compare_price ? parseFloat(form.compare_price) : null,
        stock: parseInt(form.stock)
      };

      if (modal === 'add') {
        await productsAPI.create(payload);
        toast.success(`"${form.name}" created successfully!`);
      } else {
        await productsAPI.update(editing.id, payload);
        toast.success(`"${form.name}" updated successfully!`);
      }
      navigate('/admin/products');
      fetchProducts();
    } catch (err) { 
      toast.error(err.message || 'Failed to save product'); 
    } finally { 
      setSaving(false); 
    }
  };

  // Safe delete handler
  const handleDelete = async (product) => {
    const confirmText = `Are you sure you want to permanently delete "${product.name}"?\nThis cannot be undone.`;
    if (!window.confirm(confirmText)) return;

    try {
      setDeleting(product.id);
      await productsAPI.delete(product.id);
      toast.success(`"${product.name}" deleted successfully.`);
      fetchProducts();
    } catch (err) { 
      toast.error(err.message || 'Deletion failed. Check database constraints.'); 
    } finally { 
      setDeleting(null); 
    }
  };

  // Active/draft toggle
  const handleStatusToggle = async (product) => {
    const targetStatus = product.status === 'active' ? 'draft' : 'active';
    try {
      setSaving(true);
      await productsAPI.update(product.id, { status: targetStatus });
      toast.success(`Product is now ${targetStatus === 'active' ? 'Active' : 'Deactivated'}`);
      setProducts(prev => prev.map(p => p.id === product.id ? { ...p, status: targetStatus } : p));
    } catch (err) {
      toast.error(err.message || 'Failed to toggle status');
    } finally {
      setSaving(false);
    }
  };

  // Extract unique category names for filter dropdown
  const categoriesList = ['All', ...new Set(products.map(p => p.category).filter(Boolean))];

  // Filtering calculations
  const filtered = products.filter(p => {
    const matchesSearch = 
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      (p.slug || '').toLowerCase().includes(search.toLowerCase()) ||
      (p.description || '').toLowerCase().includes(search.toLowerCase());

    const matchesCategory = selectedCategory === 'All' || p.category === selectedCategory;

    let matchesStock = true;
    const stockVal = parseInt(p.stock);
    if (selectedStockStatus === 'in_stock') {
      matchesStock = stockVal > 0;
    } else if (selectedStockStatus === 'low_stock') {
      matchesStock = stockVal > 0 && stockVal < 10;
    } else if (selectedStockStatus === 'out_of_stock') {
      matchesStock = stockVal === 0;
    }

    return matchesSearch && matchesCategory && matchesStock;
  });

  // Calculate discount percentage
  const getDiscount = (price, comparePrice) => {
    const p = parseFloat(price);
    const cp = parseFloat(comparePrice);
    if (cp && cp > p) {
      return Math.round(((cp - p) / cp) * 100);
    }
    return 0;
  };

  return (
    <div style={{ paddingBottom: '3rem' }}>
      
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Product Catalog</h1>
          <p className="page-subtitle">{total} unique products listed in database</p>
        </div>
        <Link id="add-product-btn" to="/admin/products/new" className="btn btn-primary">
          <Plus size={16} /> Add Product
        </Link>
      </div>

      {/* Filters Card */}
      <div className="card" style={{ marginBottom: '1.5rem', padding: '1.25rem' }}>
        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center' }}>
          
          {/* Search bar */}
          <div style={{ position: 'relative', flex: 1, minWidth: '240px' }}>
            <Search size={16} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
            <input 
              id="product-search" 
              type="text" 
              className="form-input" 
              placeholder="Search by name, slug, description..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)} 
              style={{ paddingLeft: '2.25rem' }} 
            />
          </div>

          {/* Category Filter */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Filter size={14} style={{ color: 'var(--text-secondary)' }} />
            <select
              id="product-category-filter"
              className="form-input"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              style={{ width: 'auto', minWidth: '140px' }}
            >
              {categoriesList.map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          {/* Stock Filter */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Stock:</span>
            <select
              id="product-stock-filter"
              className="form-input"
              value={selectedStockStatus}
              onChange={(e) => setSelectedStockStatus(e.target.value)}
              style={{ width: 'auto', minWidth: '140px' }}
            >
              <option value="All">All Stock Levels</option>
              <option value="in_stock">In Stock</option>
              <option value="low_stock">Low Stock (&lt;10)</option>
              <option value="out_of_stock">Out of Stock</option>
            </select>
          </div>

        </div>
      </div>

      {/* Catalog Table */}
      {loading ? (
        <div className="loading-overlay"><div className="spinner" /></div>
      ) : filtered.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '4rem 2rem', color: 'var(--text-secondary)' }}>
          <Package size={40} style={{ margin: '0 auto 1rem', opacity: 0.3 }} />
          <p style={{ fontWeight: 600 }}>No products found matching filters.</p>
        </div>
      ) : (
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Product Specs</th>
                <th>Taxonomy</th>
                <th>Price Details</th>
                <th>Stock Availability</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => {
                const discount = getDiscount(p.price, p.compare_price);
                return (
                  <tr key={p.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        {p.image_url ? (
                          <img 
                            src={p.image_url} 
                            alt={p.name} 
                            style={{ width: 44, height: 44, objectFit: 'cover', borderRadius: '0.375rem', border: '1px solid var(--border)' }} 
                          />
                        ) : (
                          <div style={{ width: 44, height: 44, borderRadius: '0.375rem', background: 'rgba(192, 92, 54, 0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <ImageIcon size={18} style={{ color: 'var(--accent)' }} />
                          </div>
                        )}
                        <div>
                          <div style={{ fontWeight: 600, fontSize: '0.875rem' }}>{p.name}</div>
                          <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', fontFamily: 'monospace' }}>ID: {p.id}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 500, fontSize: '0.8125rem', textTransform: 'capitalize' }}>{p.category || '—'}</div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>/{p.slug}</div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 700 }}>₹{parseFloat(p.price).toLocaleString('en-IN')}</div>
                      {p.compare_price && parseFloat(p.compare_price) > parseFloat(p.price) && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.75rem' }}>
                          <span style={{ textDecoration: 'line-through', color: 'var(--text-secondary)' }}>
                            ₹{parseFloat(p.compare_price).toLocaleString('en-IN')}
                          </span>
                          <span style={{ color: 'var(--danger)', fontWeight: 600 }}>
                            ({discount}% off)
                          </span>
                        </div>
                      )}
                    </td>
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.15rem' }}>
                        <span style={{ 
                          fontWeight: 700, 
                          color: parseInt(p.stock) === 0 ? 'var(--danger)' : parseInt(p.stock) < 10 ? 'var(--warning)' : 'var(--success)' 
                        }}>
                          {p.stock} units
                        </span>
                        <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>
                          {parseInt(p.stock) === 0 ? 'Out of stock' : parseInt(p.stock) < 10 ? 'Restock immediately' : 'Optimal level'}
                        </span>
                      </div>
                    </td>
                    <td>
                      <button
                        className={`btn btn-sm ${p.status === 'active' ? 'btn-success' : 'btn-secondary'}`}
                        onClick={() => handleStatusToggle(p)}
                        style={{ padding: '0.2rem 0.5rem', fontSize: '0.7rem', textTransform: 'uppercase' }}
                      >
                        {p.status === 'active' ? 'Active' : 'Draft'}
                      </button>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <Link 
                          id={`edit-${p.id}`} 
                          to={`/admin/products/${p.id}`} 
                          className="btn btn-secondary btn-sm"
                        >
                          <Pencil size={13} /> Edit
                        </Link>
                        <button 
                          id={`del-${p.id}`} 
                          className="btn btn-danger btn-sm" 
                          onClick={() => handleDelete(p)} 
                          disabled={deleting === p.id}
                        >
                          {deleting === p.id ? '…' : <Trash2 size={13} />}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Add / Edit Modal */}
      {modal && (
        <Modal title={modal === 'add' ? 'Launch New Product' : 'Configure Product Details'} onClose={() => navigate('/admin/products')}>
          <form onSubmit={handleSave} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            
            {/* Name */}
            <div className="form-group" style={{ gridColumn: 'span 2' }}>
              <label className="form-label">Product Title *</label>
              <input 
                id="pf-pname" 
                name="name" 
                type="text" 
                className="form-input" 
                placeholder="Carved Earthen Clay Vase" 
                value={form.name} 
                onChange={handleChange} 
              />
            </div>

            {/* Price */}
            <div className="form-group">
              <label className="form-label">Sale Price (₹) *</label>
              <input 
                id="pf-price" 
                name="price" 
                type="number" 
                className="form-input" 
                placeholder="1299" 
                value={form.price} 
                onChange={handleChange} 
              />
            </div>

            {/* Compare Price */}
            <div className="form-group">
              <label className="form-label">Original Price (₹ - for discount)</label>
              <input 
                id="pf-compare-price" 
                name="compare_price" 
                type="number" 
                className="form-input" 
                placeholder="1899" 
                value={form.compare_price} 
                onChange={handleChange} 
              />
            </div>

            {/* Stock */}
            <div className="form-group">
              <label className="form-label">Stock Quantity *</label>
              <input 
                id="pf-stock" 
                name="stock" 
                type="number" 
                className="form-input" 
                placeholder="25" 
                value={form.stock} 
                onChange={handleChange} 
              />
            </div>

            {/* Category selection */}
            <div className="form-group">
              <label className="form-label">Category</label>
              {dbCategories.length > 0 ? (
                <select
                  id="pf-cat-select"
                  name="category_id"
                  className="form-input"
                  value={form.category_id}
                  onChange={handleChange}
                >
                  <option value="">Select a Category</option>
                  {dbCategories.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              ) : (
                <input 
                  id="pf-cat" 
                  name="category" 
                  type="text" 
                  className="form-input" 
                  placeholder="e.g. decor, saree" 
                  value={form.category} 
                  onChange={handleChange} 
                />
              )}
            </div>

            {/* Slug */}
            <div className="form-group">
              <label className="form-label">Slug URL Identifier</label>
              <input 
                id="pf-slug" 
                name="slug" 
                type="text" 
                className="form-input" 
                placeholder="clay-vase (auto if blank)" 
                value={form.slug} 
                onChange={handleChange} 
              />
            </div>

            {/* Active Status */}
            <div className="form-group">
              <label className="form-label">Publishing Status</label>
              <select
                id="pf-status"
                name="status"
                className="form-input"
                value={form.status}
                onChange={handleChange}
              >
                <option value="active">Active (Visible in Shop)</option>
                <option value="draft">Draft (Hidden)</option>
              </select>
            </div>

            {/* Image URL */}
            <div className="form-group" style={{ gridColumn: 'span 2' }}>
              <label className="form-label">Primary Image URL</label>
              <input 
                id="pf-img" 
                name="image_url" 
                type="text" 
                className="form-input" 
                placeholder="https://images.unsplash.com/..." 
                value={form.image_url} 
                onChange={handleChange} 
              />
            </div>

            {/* Description */}
            <div className="form-group" style={{ gridColumn: 'span 2' }}>
              <label className="form-label">Marketing Description</label>
              <textarea 
                id="pf-desc" 
                name="description" 
                className="form-input" 
                rows={3} 
                placeholder="A detail of this handcrafted masterpiece..."
                value={form.description} 
                onChange={handleChange} 
                style={{ resize: 'vertical' }} 
              />
            </div>

            {/* Actions */}
            <div style={{ gridColumn: 'span 2', display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', borderTop: '1px solid var(--border)', paddingTop: '1rem', marginTop: '0.5rem' }}>
              <button type="button" className="btn btn-secondary" onClick={() => navigate('/admin/products')}>
                Cancel
              </button>
              <button id="save-product" type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Saving…' : modal === 'add' ? 'Create Product' : 'Save Changes'}
              </button>
            </div>

          </form>
        </Modal>
      )}

    </div>
  );
}
