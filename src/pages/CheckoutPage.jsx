import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { MapPin, User, Phone, Mail, CreditCard, CheckCircle } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { ordersAPI } from '../services/api';

export default function CheckoutPage() {
  const { items, subtotal, clearCartLocally } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    customer_name: user?.full_name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    address_line: user?.address_line || '',
    city: user?.city || '',
    state: user?.state || '',
    pincode: user?.pincode || '',
    payment_method: 'COD',
  });

  const shippingCost = parseFloat(subtotal) >= 999 ? 0 : 80;
  const total = (parseFloat(subtotal) + shippingCost).toFixed(2);

  const handleChange = (e) =>
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (items.length === 0) { toast.error('Your cart is empty.'); return; }
    const required = ['customer_name', 'email', 'phone', 'address_line', 'city', 'state', 'pincode'];
    for (const key of required) {
      if (!form[key]?.trim()) {
        toast.error(`Please fill in: ${key.replace(/_/g, ' ')}`);
        return;
      }
    }
    try {
      setLoading(true);
      const orderItems = items.map((i) => ({ product_id: i.product_id, quantity: i.quantity }));
      const { data } = await ordersAPI.checkout({ ...form, items: orderItems });
      clearCartLocally();
      toast.success(`Order #${data.order.order_number} placed! 🎉`);
      navigate('/orders');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  const F = ({ id, name, label, type = 'text', placeholder, icon: Icon, half }) => (
    <div className="form-group" style={half ? { gridColumn: 'span 1' } : {}}>
      <label className="form-label" htmlFor={id}>{label}</label>
      <div style={{ position: 'relative' }}>
        {Icon && <Icon size={15} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />}
        <input id={id} name={name} type={type} className="form-input" placeholder={placeholder}
          value={form[name]} onChange={handleChange}
          style={Icon ? { paddingLeft: '2.25rem' } : {}} />
      </div>
    </div>
  );

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Checkout</h1>
          <p className="page-subtitle">Complete your order</p>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 340px', gap: '1.5rem', alignItems: 'start' }}>

          {/* Left – address form */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div className="card">
              <h2 style={{ fontWeight: 700, fontSize: '1rem', marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <User size={16} style={{ color: 'var(--accent)' }} /> Customer Details
              </h2>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div style={{ gridColumn: 'span 2' }}>
                  {F({ id: 'co-name', name: 'customer_name', label: 'Full Name', placeholder: 'Jane Doe', icon: User })}
                </div>
                {F({ id: 'co-email', name: 'email', label: 'Email', type: 'email', placeholder: 'you@example.com', icon: Mail })}
                {F({ id: 'co-phone', name: 'phone', label: 'Phone', type: 'tel', placeholder: '+91 98765 43210', icon: Phone })}
              </div>
            </div>

            <div className="card">
              <h2 style={{ fontWeight: 700, fontSize: '1rem', marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <MapPin size={16} style={{ color: 'var(--accent)' }} /> Delivery Address
              </h2>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div style={{ gridColumn: 'span 2' }}>
                  {F({ id: 'co-addr', name: 'address_line', label: 'Address Line', placeholder: 'House/Flat, Street, Area', icon: MapPin })}
                </div>
                {F({ id: 'co-city', name: 'city', label: 'City', placeholder: 'Mumbai' })}
                {F({ id: 'co-state', name: 'state', label: 'State', placeholder: 'Maharashtra' })}
                {F({ id: 'co-pin', name: 'pincode', label: 'Pincode', placeholder: '400001' })}
              </div>
            </div>

            <div className="card">
              <h2 style={{ fontWeight: 700, fontSize: '1rem', marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <CreditCard size={16} style={{ color: 'var(--accent)' }} /> Payment Method
              </h2>
              {['COD', 'UPI', 'Card'].map((pm) => (
                <label key={pm} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.875rem 1rem', borderRadius: '0.5rem', border: `1px solid ${form.payment_method === pm ? 'var(--accent)' : 'var(--border)'}`, marginBottom: '0.5rem', cursor: 'pointer', background: form.payment_method === pm ? 'rgba(99,102,241,0.07)' : 'transparent', transition: 'all 0.2s' }}>
                  <input type="radio" name="payment_method" value={pm} checked={form.payment_method === pm} onChange={handleChange} style={{ accentColor: 'var(--accent)' }} />
                  <span style={{ fontWeight: 600, fontSize: '0.875rem' }}>
                    {pm === 'COD' ? '💵 Cash on Delivery' : pm === 'UPI' ? '📱 UPI' : '💳 Card'}
                  </span>
                </label>
              ))}
            </div>
          </div>

          {/* Right – order summary */}
          <div className="card" style={{ position: 'sticky', top: '1rem' }}>
            <h2 style={{ fontWeight: 700, fontSize: '1rem', marginBottom: '1.25rem' }}>Order Summary</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1.25rem', maxHeight: 250, overflowY: 'auto' }}>
              {items.map((item) => (
                <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8125rem', alignItems: 'flex-start', gap: '0.5rem' }}>
                  <span style={{ color: 'var(--text-secondary)', flex: 1 }}>{item.name} <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>×{item.quantity}</span></span>
                  <span style={{ fontWeight: 600, flexShrink: 0 }}>₹{(parseFloat(item.price) * item.quantity).toLocaleString('en-IN')}</span>
                </div>
              ))}
            </div>
            <hr className="divider" style={{ margin: '0 0 0.875rem' }} />
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '1rem', fontSize: '0.875rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)' }}>
                <span>Subtotal</span><span>₹{parseFloat(subtotal).toLocaleString('en-IN')}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)' }}>
                <span>Shipping</span>
                <span style={{ color: shippingCost === 0 ? 'var(--success)' : 'inherit' }}>
                  {shippingCost === 0 ? 'FREE' : `₹${shippingCost}`}
                </span>
              </div>
            </div>
            <hr className="divider" style={{ margin: '0 0 0.875rem' }} />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: '1.125rem', marginBottom: '1.25rem' }}>
              <span>Total</span><span>₹{parseFloat(total).toLocaleString('en-IN')}</span>
            </div>
            <button id="place-order" type="submit" className="btn btn-primary btn-lg" style={{ width: '100%' }} disabled={loading || items.length === 0}>
              {loading
                ? <><div style={{ width: 18, height: 18, border: '2px solid rgba(255,255,255,0.3)', borderTopColor: 'white', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} /> Placing Order...</>
                : <><CheckCircle size={16} /> Place Order</>
              }
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
