import { useState, useEffect, useCallback } from 'react';
import { toast } from 'react-hot-toast';
import { Plus, Pencil, Trash2, Package, Search } from 'lucide-react';
import { productsAPI } from '../../services/api';
import Modal from '../../components/Modal';

const EMPTY = { name: '', price: '', category: '', stock: '', description: '', image_url: '', slug: '' };

export default function AdminProductsPage() {
  const [products, setProducts] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const LIMIT = 20;

  const [modal, setModal] = useState(null); // null | 'add' | 'edit'
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(null);

  const fetchProducts = useCallback(async () => {
    try {
      setLoading(true);
      const { data } = await productsAPI.getAll({ page, limit: LIMIT });
      setProducts(data.products);
      setTotal(data.total);
    } catch (err) { toast.error(err.message); }
    finally { setLoading(false); }
  }, [page]);

  useEffect(() => { fetchProducts(); }, [fetchProducts]);

  const openAdd = () => { setForm(EMPTY); setEditing(null); setModal('add'); };
  const openEdit = (p) => { setForm({ name: p.name, price: p.price, category: p.category || '', stock: p.stock, description: p.description || '', image_url: p.image_url || '', slug: p.slug }); setEditing(p); setModal('edit'); };
  const closeModal = () => { setModal(null); setEditing(null); };
  const handleChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name || !form.price || !form.stock) { toast.error('Name, price, and stock are required.'); return; }
    try {
      setSaving(true);
      if (modal === 'add') {
        await productsAPI.create(form);
        toast.success('Product created!');
      } else {
        await productsAPI.update(editing.id, form);
        toast.success('Product updated!');
      }
      closeModal();
      fetchProducts();
    } catch (err) { toast.error(err.message); }
    finally { setSaving(false); }
  };

  const handleDelete = async (p) => {
    if (!window.confirm(`Delete "${p.name}"? This cannot be undone.`)) return;
    try {
      setDeleting(p.id);
      await productsAPI.delete(p.id);
      toast.success(`"${p.name}" deleted.`);
      fetchProducts();
    } catch (err) { toast.error(err.message); }
    finally { setDeleting(null); }
  };

  const filtered = products.filter((p) =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    (p.category || '').toLowerCase().includes(search.toLowerCase())
  );
  const totalPages = Math.ceil(total / LIMIT);

  const FormField = ({ id, name, label, type = 'text', placeholder, span2 }) => (
    <div className="form-group" style={span2 ? { gridColumn: 'span 2' } : {}}>
      <label className="form-label">{label}</label>
      <input id={id} name={name} type={type} className="form-input" placeholder={placeholder} value={form[name]} onChange={handleChange} />
    </div>
  );

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Products</h1>
          <p className="page-subtitle">{total} total products</p>
        </div>
        <button id="add-product-btn" className="btn btn-primary" onClick={openAdd}>
          <Plus size={16} /> Add Product
        </button>
      </div>

      {/* Search */}
      <div style={{ position: 'relative', maxWidth: 360, marginBottom: '1.25rem' }}>
        <Search size={15} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
        <input id="product-search" type="text" className="form-input" placeholder="Search products…" value={search}
          onChange={(e) => setSearch(e.target.value)} style={{ paddingLeft: '2.25rem' }} />
      </div>

      {loading ? (
        <div className="loading-overlay"><div className="spinner" /></div>
      ) : (
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Product</th>
                <th>Category</th>
                <th>Price</th>
                <th>Stock</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => (
                <tr key={p.id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      {p.image_url
                        ? <img src={p.image_url} alt={p.name} style={{ width: 40, height: 40, objectFit: 'cover', borderRadius: '0.375rem', background: 'var(--bg-secondary)' }} />
                        : <div style={{ width: 40, height: 40, borderRadius: '0.375rem', background: 'rgba(99,102,241,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Package size={18} style={{ color: 'var(--text-secondary)' }} /></div>
                      }
                      <div>
                        <div style={{ fontWeight: 600, fontSize: '0.875rem' }}>{p.name}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontFamily: 'monospace' }}>{p.slug}</div>
                      </div>
                    </div>
                  </td>
                  <td style={{ color: 'var(--text-secondary)', textTransform: 'capitalize', fontSize: '0.8125rem' }}>{p.category || '—'}</td>
                  <td style={{ fontWeight: 600 }}>₹{parseFloat(p.price).toLocaleString('en-IN')}</td>
                  <td>
                    <span style={{ fontWeight: 600, color: p.stock > 0 ? 'var(--success)' : 'var(--danger)' }}>{p.stock}</span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button id={`edit-${p.id}`} className="btn btn-secondary btn-sm" onClick={() => openEdit(p)}><Pencil size={13} /> Edit</button>
                      <button id={`del-${p.id}`} className="btn btn-danger btn-sm" onClick={() => handleDelete(p)} disabled={deleting === p.id}>
                        {deleting === p.id ? '…' : <><Trash2 size={13} /> Del</>}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan={5} style={{ textAlign: 'center', padding: '2.5rem', color: 'var(--text-secondary)' }}>No products found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'center', gap: '0.5rem', marginTop: '1.5rem' }}>
          <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(page - 1)}>← Prev</button>
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
            <button key={p} onClick={() => setPage(p)} className="btn btn-sm"
              style={{ background: p === page ? 'var(--accent)' : 'transparent', color: p === page ? 'white' : 'var(--text-secondary)', border: `1px solid ${p === page ? 'var(--accent)' : 'var(--border)'}` }}>{p}</button>
          ))}
          <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => setPage(page + 1)}>Next →</button>
        </div>
      )}

      {/* Add / Edit Modal */}
      {modal && (
        <Modal title={modal === 'add' ? 'Add New Product' : 'Edit Product'} onClose={closeModal}>
          <form onSubmit={handleSave} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            {FormField({ id: 'pf-pname', name: 'name', label: 'Product Name *', placeholder: 'Silk Saree', span2: true })}
            {FormField({ id: 'pf-price', name: 'price', label: 'Price (₹) *', type: 'number', placeholder: '1299' })}
            {FormField({ id: 'pf-stock', name: 'stock', label: 'Stock *', type: 'number', placeholder: '50' })}
            {FormField({ id: 'pf-cat', name: 'category', label: 'Category', placeholder: 'saree' })}
            {FormField({ id: 'pf-slug', name: 'slug', label: 'Slug (auto if blank)', placeholder: 'silk-saree' })}
            {FormField({ id: 'pf-img', name: 'image_url', label: 'Image URL', placeholder: 'https://...', span2: true })}
            <div className="form-group" style={{ gridColumn: 'span 2' }}>
              <label className="form-label">Description</label>
              <textarea id="pf-desc" name="description" className="form-input" rows={3} placeholder="Product description…"
                value={form.description} onChange={handleChange} style={{ resize: 'vertical' }} />
            </div>
            <div style={{ gridColumn: 'span 2', display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-secondary" onClick={closeModal}>Cancel</button>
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
