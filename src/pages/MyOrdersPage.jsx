import { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import { ClipboardList, Package, ChevronDown, ChevronUp } from 'lucide-react';
import { ordersAPI } from '../services/api';
import StatusBadge from '../components/StatusBadge';

export default function MyOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState(null);

  useEffect(() => {
    ordersAPI.myOrders()
      .then(({ data }) => setOrders(data.orders))
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading-overlay"><div className="spinner" /></div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">My Orders</h1>
          <p className="page-subtitle">{orders.length} order{orders.length !== 1 ? 's' : ''} placed</p>
        </div>
      </div>

      {orders.length === 0 ? (
        <div className="empty-state">
          <ClipboardList size={56} />
          <p style={{ fontSize: '1.125rem', fontWeight: 600, marginBottom: '0.5rem' }}>No orders yet</p>
          <p style={{ fontSize: '0.875rem' }}>Your order history will appear here once you place an order.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {orders.map((order) => (
            <div key={order.id} className="card" style={{ padding: 0, overflow: 'hidden' }}>
              {/* Header row */}
              <div
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1rem 1.25rem', cursor: 'pointer', gap: '1rem', flexWrap: 'wrap' }}
                onClick={() => setExpanded(expanded === order.id ? null : order.id)}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                  <span style={{ fontWeight: 700, fontSize: '0.9375rem' }}>#{order.order_number}</span>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                    {new Date(order.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </span>
                </div>
                <StatusBadge status={order.status} />
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontWeight: 700, fontSize: '1rem' }}>₹{parseFloat(order.total).toLocaleString('en-IN')}</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{order.payment_method}</div>
                </div>
                {expanded === order.id ? <ChevronUp size={16} style={{ color: 'var(--text-secondary)' }} /> : <ChevronDown size={16} style={{ color: 'var(--text-secondary)' }} />}
              </div>

              {/* Expanded details */}
              {expanded === order.id && (
                <div style={{ borderTop: '1px solid var(--border)', padding: '1rem 1.25rem', background: 'rgba(0,0,0,0.15)' }}>
                  {/* Items */}
                  <h4 style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.75rem' }}>Items Ordered</h4>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '1rem' }}>
                    {(order.items || []).filter(Boolean).map((item, i) => (
                      <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem', alignItems: 'center' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <Package size={14} style={{ color: 'var(--text-secondary)' }} />
                          <span>{item.product_name} <span style={{ color: 'var(--text-secondary)' }}>×{item.quantity}</span></span>
                        </div>
                        <span style={{ fontWeight: 600 }}>₹{(parseFloat(item.price_at_time) * item.quantity).toLocaleString('en-IN')}</span>
                      </div>
                    ))}
                  </div>

                  {/* Pricing breakdown */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem 1.5rem', fontSize: '0.8125rem', color: 'var(--text-secondary)', borderTop: '1px solid var(--border)', paddingTop: '0.875rem', marginBottom: '0.875rem' }}>
                    <span>Subtotal</span><span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>₹{parseFloat(order.subtotal).toLocaleString('en-IN')}</span>
                    <span>Shipping</span><span style={{ color: parseFloat(order.shipping_cost) === 0 ? 'var(--success)' : 'var(--text-primary)', fontWeight: 600 }}>{parseFloat(order.shipping_cost) === 0 ? 'FREE' : `₹${order.shipping_cost}`}</span>
                    <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>Total</span><span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>₹{parseFloat(order.total).toLocaleString('en-IN')}</span>
                  </div>

                  {/* Tracking note */}
                  {order.tracking_note && (
                    <div style={{ padding: '0.75rem', borderRadius: '0.5rem', background: 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.2)', fontSize: '0.8125rem', color: 'var(--accent-light)' }}>
                      🚚 <strong>Tracking:</strong> {order.tracking_note}
                    </div>
                  )}

                  {/* Timestamps */}
                  <div style={{ display: 'flex', gap: '1.5rem', marginTop: '0.875rem', flexWrap: 'wrap' }}>
                    {order.shipped_at && <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Shipped: {new Date(order.shipped_at).toLocaleDateString('en-IN')}</span>}
                    {order.delivered_at && <span style={{ fontSize: '0.75rem', color: 'var(--success)' }}>Delivered: {new Date(order.delivered_at).toLocaleDateString('en-IN')}</span>}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
