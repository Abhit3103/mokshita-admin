import { useState, useEffect, useCallback } from 'react';
import { toast } from 'react-hot-toast';
import { Search, Warehouse, Edit3, Save, X, AlertTriangle, AlertCircle, CheckCircle2 } from 'lucide-react';
import { productsAPI } from '../../services/api';

const INVENTORY_FILTERS = [
  { key: 'all', label: 'All Inventory' },
  { key: 'in_stock', label: 'In Stock' },
  { key: 'low_stock', label: 'Low Stock (< 10)' },
  { key: 'out_of_stock', label: 'Out of Stock' }
];

export default function AdminInventoryPage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');

  // Inline stock edit states
  const [editingId, setEditingId] = useState(null);
  const [editStockValue, setEditStockValue] = useState(0);
  const [savingId, setSavingId] = useState(null);

  const fetchProducts = useCallback(async () => {
    try {
      setLoading(true);
      const { data } = await productsAPI.getAll({ limit: 1000 });
      setProducts(data.products || []);
    } catch (err) { 
      toast.error(err.message || 'Failed to fetch inventory records'); 
    } finally { 
      setLoading(false); 
    }
  }, []);

  useEffect(() => { 
    Promise.resolve().then(() => {
      fetchProducts(); 
    });
  }, [fetchProducts]);

  const handleStartEdit = (prod) => {
    setEditingId(prod.id);
    setEditStockValue(prod.stock);
  };

  const handleCancelEdit = () => {
    setEditingId(null);
  };

  const handleSaveStock = async (prodId) => {
    if (editStockValue === '' || parseInt(editStockValue) < 0) {
      toast.error('Stock must be a non-negative integer.');
      return;
    }

    try {
      setSavingId(prodId);
      const stockInt = parseInt(editStockValue);
      await productsAPI.update(prodId, { stock: stockInt });
      toast.success('Inventory stock level updated successfully!');
      
      // Update local state
      setProducts(prev => prev.map(p => p.id === prodId ? { ...p, stock: stockInt } : p));
      setEditingId(null);
    } catch (err) {
      toast.error(err.message || 'Failed to update stock');
    } finally {
      setSavingId(null);
    }
  };

  // Inventory stats calculations
  const totalItemsCount = products.reduce((sum, p) => sum + parseInt(p.stock || 0), 0);
  
  const totalValuation = products.reduce(
    (sum, p) => sum + (parseInt(p.stock || 0) * parseFloat(p.price || 0)), 
    0
  );

  const outOfStockCount = products.filter(p => parseInt(p.stock) === 0).length;
  
  const lowStockCount = products.filter(
    p => parseInt(p.stock) > 0 && parseInt(p.stock) < 10
  ).length;

  // Search & Filter
  const searchedProducts = products.filter(p => 
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    (p.slug || '').toLowerCase().includes(search.toLowerCase()) ||
    (p.category || '').toLowerCase().includes(search.toLowerCase())
  );

  const filteredProducts = searchedProducts.filter(p => {
    const stockVal = parseInt(p.stock || 0);
    switch (activeFilter) {
      case 'in_stock':
        return stockVal > 0;
      case 'low_stock':
        return stockVal > 0 && stockVal < 10;
      case 'out_of_stock':
        return stockVal === 0;
      default:
        return true;
    }
  });

  return (
    <div style={{ paddingBottom: '3rem' }}>
      
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Inventory Controls</h1>
          <p className="page-subtitle">Monitor stock levels, analyze warehousing assets, and adjust units on hand.</p>
        </div>
      </div>

      {/* Warehousing Asset Analytics */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '1.25rem', marginBottom: '2rem' }}>
        
        {/* Inventory Value */}
        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1rem 1.25rem' }}>
          <div style={{ width: 44, height: 44, borderRadius: '0.5rem', background: 'rgba(192, 92, 54, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Warehouse size={20} style={{ color: 'var(--accent)' }} />
          </div>
          <div>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', fontWeight: 600, textTransform: 'uppercase' }}>Asset Valuation</div>
            <div style={{ fontSize: '1.375rem', fontWeight: 700 }}>₹{Math.round(totalValuation).toLocaleString('en-IN')}</div>
          </div>
        </div>

        {/* Total physical items */}
        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1rem 1.25rem' }}>
          <div style={{ width: 44, height: 44, borderRadius: '0.5rem', background: 'rgba(2, 119, 189, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Warehouse size={20} style={{ color: '#0277bd' }} />
          </div>
          <div>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', fontWeight: 600, textTransform: 'uppercase' }}>Total Stock Units</div>
            <div style={{ fontSize: '1.375rem', fontWeight: 700 }}>{totalItemsCount.toLocaleString('en-IN')} units</div>
          </div>
        </div>

        {/* Out of Stock alert */}
        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1rem 1.25rem', borderColor: outOfStockCount > 0 ? 'rgba(183, 28, 28, 0.3)' : 'var(--border)' }}>
          <div style={{ width: 44, height: 44, borderRadius: '0.5rem', background: 'rgba(183, 28, 28, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <AlertCircle size={20} style={{ color: '#b71c1c' }} />
          </div>
          <div>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', fontWeight: 600, textTransform: 'uppercase' }}>Out of Stock</div>
            <div style={{ fontSize: '1.375rem', fontWeight: 700, color: outOfStockCount > 0 ? '#b71c1c' : 'inherit' }}>{outOfStockCount} lines</div>
          </div>
        </div>

        {/* Low Stock alert */}
        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1rem 1.25rem', borderColor: lowStockCount > 0 ? 'rgba(230, 81, 0, 0.3)' : 'var(--border)' }}>
          <div style={{ width: 44, height: 44, borderRadius: '0.5rem', background: 'rgba(230, 81, 0, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <AlertTriangle size={20} style={{ color: '#e65100' }} />
          </div>
          <div>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', fontWeight: 600, textTransform: 'uppercase' }}>Low Stock Alert</div>
            <div style={{ fontSize: '1.375rem', fontWeight: 700, color: lowStockCount > 0 ? '#e65100' : 'inherit' }}>{lowStockCount} lines</div>
          </div>
        </div>

      </div>

      {/* Control bar */}
      <div className="card" style={{ marginBottom: '1.5rem', padding: '1.25rem' }}>
        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center' }}>
          
          {/* Search bar */}
          <div style={{ position: 'relative', flex: 1, minWidth: '240px' }}>
            <Search size={16} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
            <input 
              id="inventory-search"
              type="text"
              className="form-input"
              placeholder="Search by product name, category, or slug..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ paddingLeft: '2.25rem' }}
            />
          </div>

          {/* Filters List */}
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            {INVENTORY_FILTERS.map(f => (
              <button 
                key={f.key}
                id={`filter-${f.key}`}
                className="btn btn-sm"
                onClick={() => setActiveFilter(f.key)}
                style={{ 
                  background: activeFilter === f.key ? 'var(--accent)' : 'transparent', 
                  color: activeFilter === f.key ? 'white' : 'var(--text-secondary)',
                  border: `1px solid ${activeFilter === f.key ? 'var(--accent)' : 'var(--border)'}`,
                  fontSize: '0.75rem',
                  fontWeight: 600
                }}
              >
                {f.label}
              </button>
            ))}
          </div>

        </div>
      </div>

      {/* Inventory table */}
      {loading ? (
        <div className="loading-overlay"><div className="spinner" /></div>
      ) : filteredProducts.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '4rem 2rem', color: 'var(--text-secondary)' }}>
          <Warehouse size={40} style={{ margin: '0 auto 1rem', opacity: 0.3 }} />
          <p style={{ fontWeight: 600 }}>No products matched inventory filters.</p>
        </div>
      ) : (
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Product Specifications</th>
                <th>Category</th>
                <th>Retail Value</th>
                <th>Stock Valuation</th>
                <th>Status Alert</th>
                <th>Current Level</th>
              </tr>
            </thead>
            <tbody>
              {filteredProducts.map((p) => {
                const stockVal = parseInt(p.stock || 0);
                const priceVal = parseFloat(p.price || 0);
                const totalValue = stockVal * priceVal;
                
                const isEditing = editingId === p.id;
                
                return (
                  <tr key={p.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        {p.image_url ? (
                          <img 
                            src={p.image_url} 
                            alt={p.name} 
                            style={{ width: 36, height: 36, objectFit: 'cover', borderRadius: '0.25rem', border: '1px solid var(--border)' }} 
                          />
                        ) : (
                          <div style={{ width: 36, height: 36, borderRadius: '0.25rem', background: 'rgba(192, 92, 54, 0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <Warehouse size={16} style={{ color: 'var(--accent)' }} />
                          </div>
                        )}
                        <div>
                          <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>{p.name}</div>
                          <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', fontFamily: 'monospace' }}>SKU: {p.slug}</div>
                        </div>
                      </div>
                    </td>
                    <td style={{ textTransform: 'capitalize', fontSize: '0.8125rem' }}>{p.category || '—'}</td>
                    <td style={{ fontWeight: 600 }}>₹{priceVal.toLocaleString('en-IN')}</td>
                    <td style={{ fontWeight: 700 }}>₹{totalValue.toLocaleString('en-IN')}</td>
                    <td>
                      {stockVal === 0 ? (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.725rem', color: '#b71c1c', fontWeight: 700, padding: '0.15rem 0.5rem', background: 'rgba(183, 28, 28, 0.08)', border: '1px solid rgba(183, 28, 28, 0.15)', borderRadius: '0.25rem' }}>
                          <AlertCircle size={10} /> Out of stock
                        </span>
                      ) : stockVal < 10 ? (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.725rem', color: '#e65100', fontWeight: 700, padding: '0.15rem 0.5rem', background: 'rgba(230, 81, 0, 0.08)', border: '1px solid rgba(230, 81, 0, 0.15)', borderRadius: '0.25rem' }}>
                          <AlertTriangle size={10} /> Low stock alert
                        </span>
                      ) : (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.725rem', color: '#1b5e20', fontWeight: 700, padding: '0.15rem 0.5rem', background: 'rgba(27, 94, 32, 0.08)', border: '1px solid rgba(27, 94, 32, 0.15)', borderRadius: '0.25rem' }}>
                          <CheckCircle2 size={10} /> In stock
                        </span>
                      )}
                    </td>
                    <td>
                      {isEditing ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                          <input 
                            type="number" 
                            className="form-input" 
                            value={editStockValue}
                            onChange={(e) => setEditStockValue(e.target.value)}
                            style={{ width: '70px', padding: '0.25rem 0.5rem', fontSize: '0.8125rem', height: '30px' }}
                            min="0"
                            disabled={savingId === p.id}
                          />
                          <button 
                            id={`save-stock-${p.id}`}
                            className="btn btn-sm btn-success" 
                            onClick={() => handleSaveStock(p.id)}
                            style={{ padding: '0.25rem', minWidth: '30px', height: '30px' }}
                            disabled={savingId === p.id}
                          >
                            <Save size={13} />
                          </button>
                          <button 
                            className="btn btn-sm btn-secondary" 
                            onClick={handleCancelEdit}
                            style={{ padding: '0.25rem', minWidth: '30px', height: '30px' }}
                            disabled={savingId === p.id}
                          >
                            <X size={13} />
                          </button>
                        </div>
                      ) : (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <span style={{ fontWeight: 700, fontSize: '0.9rem', minWidth: '40px' }}>{stockVal}</span>
                          <button 
                            id={`edit-stock-${p.id}`}
                            className="btn btn-sm btn-secondary" 
                            onClick={() => handleStartEdit(p)}
                            style={{ padding: '0.25rem 0.5rem' }}
                          >
                            <Edit3 size={12} style={{ marginRight: '2px' }} /> Adjust
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

    </div>
  );
}
