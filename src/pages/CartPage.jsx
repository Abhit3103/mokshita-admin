import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { ShoppingCart, Trash2, Plus, Minus, ArrowRight, ShoppingBag } from 'lucide-react';
import { useCart } from '../context/CartContext';

export default function CartPage() {
  const { items, totalQty, subtotal, loading, updateItem, removeItem } = useCart();
  const navigate = useNavigate();
  const [updating, setUpdating] = useState(null);

  const shippingCost = parseFloat(subtotal) >= 999 ? 0 : 80;
  const total = (parseFloat(subtotal) + shippingCost).toFixed(2);

  const handleQty = async (item, delta) => {
    const newQty = item.quantity + delta;
    if (newQty < 1) return;
    if (newQty > item.stock) { toast.error(`Only ${item.stock} in stock.`); return; }
    try {
      setUpdating(item.id);
      await updateItem(item.id, newQty);
    } catch (err) { toast.error(err.message); }
    finally { setUpdating(null); }
  };

  const handleRemove = async (item) => {
    try {
      setUpdating(item.id);
      await removeItem(item.id);
      toast.success(`"${item.name}" removed.`);
    } catch (err) { toast.error(err.message); }
    finally { setUpdating(null); }
  };

  if (loading) return <div className="loading-overlay"><div className="spinner" /></div>;

  if (items.length === 0) {
    return (
      <div>
        <div className="page-header"><h1 className="page-title">Your Cart</h1></div>
        <div className="empty-state">
          <ShoppingCart size={56} />
          <p style={{ fontSize: '1.125rem', fontWeight: 600, marginBottom: '0.5rem' }}>Your cart is empty</p>
          <p style={{ fontSize: '0.875rem', marginBottom: '1.5rem' }}>Browse our collection and add some items.</p>
          <button className="btn btn-primary" onClick={() => navigate('/shop')}>
            <ShoppingBag size={16} /> Start Shopping
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Your Cart</h1>
          <p className="page-subtitle">{totalQty} item{totalQty !== 1 ? 's' : ''}</p>
        </div>
        <button className="btn btn-secondary btn-sm" onClick={() => navigate('/shop')}>← Continue Shopping</button>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem', marginBottom: '1.5rem' }}>
        {items.map((item) => (
          <div key={item.id} className="cart-item">
            {item.image_url
              ? <img src={item.image_url} alt={item.name} style={{ width: 72, height: 72, objectFit: 'cover', borderRadius: '0.5rem', flexShrink: 0 }} />
              : <div style={{ width: 72, height: 72, borderRadius: '0.5rem', background: 'rgba(99,102,241,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><ShoppingBag size={24} style={{ color: 'var(--text-secondary)' }} /></div>
            }
            <div style={{ flex: 1, minWidth: 0 }}>
              <h3 style={{ fontSize: '0.9375rem', fontWeight: 600, marginBottom: '0.25rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.name}</h3>
              <p style={{ fontSize: '0.875rem', color: 'var(--accent-light)', fontWeight: 600 }}>₹{parseFloat(item.price).toLocaleString('en-IN')} each</p>
            </div>
            <div className="qty-control">
              <button id={`qty-dec-${item.id}`} className="qty-btn" onClick={() => handleQty(item, -1)} disabled={updating === item.id || item.quantity <= 1}><Minus size={12} /></button>
              <span style={{ minWidth: 28, textAlign: 'center', fontWeight: 600 }}>{updating === item.id ? '…' : item.quantity}</span>
              <button id={`qty-inc-${item.id}`} className="qty-btn" onClick={() => handleQty(item, 1)} disabled={updating === item.id || item.quantity >= item.stock}><Plus size={12} /></button>
            </div>
            <div style={{ textAlign: 'right', minWidth: 90 }}>
              <div style={{ fontWeight: 700, fontSize: '1rem', marginBottom: '0.5rem' }}>₹{(parseFloat(item.price) * item.quantity).toLocaleString('en-IN')}</div>
              <button id={`remove-${item.id}`} className="btn btn-danger btn-sm" onClick={() => handleRemove(item)} disabled={updating === item.id} style={{ padding: '0.3rem 0.6rem' }}><Trash2 size={13} /></button>
            </div>
          </div>
        ))}
      </div>

      {/* Summary */}
      <div className="card" style={{ maxWidth: 400, marginLeft: 'auto' }}>
        <h2 style={{ fontSize: '1.125rem', fontWeight: 700, marginBottom: '1.25rem' }}>Order Summary</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
            <span>Subtotal ({totalQty} items)</span><span>₹{parseFloat(subtotal).toLocaleString('en-IN')}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
            <span>Shipping</span>
            <span style={{ color: shippingCost === 0 ? 'var(--success)' : 'inherit' }}>{shippingCost === 0 ? 'FREE' : `₹${shippingCost}`}</span>
          </div>
        </div>
        <hr className="divider" style={{ margin: '0 0 1rem' }} />
        <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: '1.125rem', marginBottom: '1.25rem' }}>
          <span>Total</span><span>₹{parseFloat(total).toLocaleString('en-IN')}</span>
        </div>
        <button id="proceed-checkout" className="btn btn-primary btn-lg" style={{ width: '100%' }} onClick={() => navigate('/checkout')}>
          Proceed to Checkout <ArrowRight size={16} />
        </button>
      </div>
    </div>
  );
}
