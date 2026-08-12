import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { 
  Search, ClipboardList, X, Edit3, Truck, User, 
  MapPin, CheckCircle, ShieldAlert
} from 'lucide-react';
import { adminAPI } from '../../services/api';
import StatusBadge from '../../components/StatusBadge';
import Modal from '../../components/Modal';

const FILTERS = [
  { key: 'all', label: 'All Orders' },
  { key: 'pending', label: 'Pending' },
  { key: 'paid', label: 'Paid' },
  { key: 'processing', label: 'Processing' },
  { key: 'shipped', label: 'Shipped' },
  { key: 'delivered', label: 'Delivered' },
  { key: 'cancelled', label: 'Cancelled' },
  { key: 'failed_payment', label: 'Failed Payment' }
];

export default function AdminOrdersPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');
  const [page, setPage] = useState(1);
  const LIMIT = 30;

  const [selectedOrder, setSelectedOrder] = useState(null);
  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [trackingModalOpen, setTrackingModalOpen] = useState(false);
  
  const [newStatus, setNewStatus] = useState('');
  const [trackNote, setTrackNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [verificationResult, setVerificationResult] = useState(null);
  const [verifying, setVerifying] = useState(false);

  const handleVerifyPayment = async (paymentId) => {
    try {
      setVerifying(true);
      const res = await adminAPI.verifyRazorpayPayment(paymentId);
      if (res.data?.verified) {
        setVerificationResult(res.data.data);
      } else {
        toast.error('Could not verify payment.');
      }
    } catch (err) {
      toast.error(err.message || 'Error communicating with Razorpay.');
    } finally {
      setVerifying(false);
    }
  };

  const fetchOrders = useCallback(async () => {
    try {
      setLoading(true);
      // Fetch up to 1000 orders to allow responsive sorting, client search, and grouping
      const { data } = await adminAPI.getAllOrders({ limit: 1000 });
      setOrders(data.orders || []);
    } catch (err) { 
      toast.error(err.message || 'Failed to fetch orders'); 
    } finally { 
      setLoading(false); 
    }
  }, []);

  useEffect(() => { 
    Promise.resolve().then(() => {
      fetchOrders(); 
    });
  }, [fetchOrders]);

  // Synchronize drawer state with route parameter :id
  useEffect(() => {
    if (id && orders.length > 0) {
      const found = orders.find(o => String(o.id) === String(id));
      Promise.resolve().then(() => {
        if (found) {
          setSelectedOrder(found);
        } else {
          toast.error('Order not found');
          navigate('/admin/orders', { replace: true });
        }
      });
    } else {
      Promise.resolve().then(() => {
        setSelectedOrder(null);
      });
    }
  }, [id, orders, navigate]);

  // Handle order status updates
  const handleStatusSave = async () => {
    if (!newStatus) return;
    try {
      setSaving(true);
      await adminAPI.updateStatus(selectedOrder.id, newStatus);
      toast.success(`Order status updated to "${newStatus}"`);
      setStatusModalOpen(false);
      
      // Update local state to prevent full reload
      setOrders(prev => prev.map(o => o.id === selectedOrder.id ? { ...o, status: newStatus } : o));
      setSelectedOrder(prev => ({ ...prev, status: newStatus }));
      fetchOrders();
    } catch (err) { 
      toast.error(err.message || 'Failed to update status'); 
    } finally { 
      setSaving(false); 
    }
  };

  // Handle tracking note updates
  const handleTrackingSave = async () => {
    if (!trackNote.trim()) {
      toast.error('Tracking note cannot be empty');
      return;
    }
    try {
      setSaving(true);
      await adminAPI.updateTracking(selectedOrder.id, trackNote.trim());
      toast.success('Tracking note updated!');
      setTrackingModalOpen(false);
      
      // Update local state
      setOrders(prev => prev.map(o => o.id === selectedOrder.id ? { ...o, tracking_note: trackNote.trim() } : o));
      setSelectedOrder(prev => ({ ...prev, tracking_note: trackNote.trim() }));
      fetchOrders();
    } catch (err) { 
      toast.error(err.message || 'Failed to update tracking'); 
    } finally { 
      setSaving(false); 
    }
  };

  // Filter & Search calculations
  const searchedOrders = orders.filter(o => 
    o.order_number.toLowerCase().includes(search.toLowerCase()) ||
    o.customer_name.toLowerCase().includes(search.toLowerCase()) ||
    o.email.toLowerCase().includes(search.toLowerCase()) ||
    (o.phone && o.phone.includes(search))
  );

  const filteredOrders = searchedOrders.filter(o => {
    const method = (o.payment_method || '').toLowerCase();
    switch (activeFilter) {
      case 'pending':
        return o.status === 'received' || o.status === 'pending_payment';
      case 'paid':
        return method.includes('razorpay') && ['received', 'shipped', 'delivered'].includes(o.status);
      case 'processing':
        return o.status === 'received';
      case 'shipped':
        return o.status === 'shipped';
      case 'delivered':
        return o.status === 'delivered';
      case 'cancelled':
        return o.status === 'cancelled';
      case 'failed_payment':
        return o.status === 'payment_failed' || o.status === 'pending_payment';
      default:
        return true;
    }
  });

  // Client pagination
  const totalPages = Math.ceil(filteredOrders.length / LIMIT);
  const paginatedOrders = filteredOrders.slice((page - 1) * LIMIT, page * LIMIT);

  const handleFilterClick = (filterKey) => {
    setActiveFilter(filterKey);
    setPage(1);
  };

  // Helper: determine payment status text
  const getPaymentStatus = (order) => {
    const isRazorpay = (order.payment_method || '').toLowerCase().includes('razorpay');
    if (order.status === 'cancelled') return { text: 'Voided', color: '#b71c1c' };
    if (order.status === 'payment_failed') return { text: 'Failed', color: '#ef4444' };
    if (isRazorpay) {
      return ['received', 'shipped', 'delivered'].includes(order.status)
        ? { text: 'Paid (Razorpay)', color: '#1b5e20' }
        : { text: 'Payment Pending', color: '#f59e0b' };
    } else {
      return order.status === 'delivered'
        ? { text: 'Collected (COD)', color: '#1b5e20' }
        : { text: 'Pending COD Cash', color: '#706259' };
    }
  };

  return (
    <div style={{ position: 'relative', minHeight: '80vh' }}>
      
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Fulfillment Center</h1>
          <p className="page-subtitle">Process incoming handicraft orders, configure tracking, and manage refunds.</p>
        </div>
      </div>

      {/* Control Bar (Search + Filters) */}
      <div className="card" style={{ marginBottom: '1.5rem', padding: '1.25rem' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {/* Search bar */}
          <div style={{ position: 'relative', maxWidth: '420px' }}>
            <Search size={16} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
            <input 
              id="order-search"
              type="text"
              className="form-input"
              placeholder="Search by order #, customer name, email, phone..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              style={{ paddingLeft: '2.25rem' }}
            />
          </div>

          {/* Filters List */}
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            {FILTERS.map(f => (
              <button 
                key={f.key}
                id={`filter-${f.key}`}
                className="btn btn-sm"
                onClick={() => handleFilterClick(f.key)}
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

      {/* Main Grid: Left is Table List, Right is Details Drawer */}
      <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'flex-start' }}>
        
        {/* Table list of orders */}
        <div style={{ flex: 1, minWidth: 0 }}>
          {loading ? (
            <div className="loading-overlay"><div className="spinner" /></div>
          ) : paginatedOrders.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '4rem 2rem', color: 'var(--text-secondary)' }}>
              <ClipboardList size={40} style={{ margin: '0 auto 1rem', opacity: 0.3 }} />
              <p style={{ fontWeight: 600 }}>No orders match the selected filters.</p>
              <p style={{ fontSize: '0.8125rem', marginTop: '0.25rem' }}>Try clearing the search or picking another status.</p>
            </div>
          ) : (
            <>
              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>Order #</th>
                      <th>Customer</th>
                      <th>Date</th>
                      <th>Items</th>
                      <th>Total Amount</th>
                      <th>Method</th>
                      <th>Fulfillment</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedOrders.map((o) => {
                      const pay = getPaymentStatus(o);
                      const isSelected = selectedOrder && selectedOrder.id === o.id;
                      return (
                        <tr 
                          key={o.id} 
                          onClick={() => navigate(`/admin/orders/${o.id}`)}
                          style={{ 
                            cursor: 'pointer',
                            background: isSelected ? 'rgba(192, 92, 54, 0.06)' : '',
                            borderLeft: isSelected ? '3px solid var(--accent)' : ''
                          }}
                        >
                          <td style={{ fontWeight: 700, fontFamily: 'monospace' }}>#{o.order_number}</td>
                          <td>
                            <div style={{ fontWeight: 600 }}>{o.customer_name}</div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{o.email}</div>
                          </td>
                          <td style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>
                            {new Date(o.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                          </td>
                          <td style={{ fontSize: '0.8125rem' }}>
                            {o.items?.length || 0} {o.items?.length === 1 ? 'item' : 'items'}
                          </td>
                          <td>
                            <div style={{ fontWeight: 700 }}>₹{parseFloat(o.total).toLocaleString('en-IN')}</div>
                            <div style={{ fontSize: '0.7rem', color: pay.color, fontWeight: 600 }}>{pay.text}</div>
                          </td>
                          <td style={{ textTransform: 'uppercase', fontSize: '0.75rem', fontWeight: 600 }}>
                            {o.payment_method === 'cod' ? '💵 COD' : '💳 Razorpay'}
                          </td>
                          <td><StatusBadge status={o.status} /></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div style={{ display: 'flex', justifyContent: 'center', gap: '0.5rem', marginTop: '1.5rem' }}>
                  <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(page - 1)}>← Prev</button>
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                    <button 
                      key={p} 
                      onClick={() => setPage(p)} 
                      className="btn btn-sm"
                      style={{ 
                        background: p === page ? 'var(--accent)' : 'transparent', 
                        color: p === page ? 'white' : 'var(--text-secondary)', 
                        border: `1px solid ${p === page ? 'var(--accent)' : 'var(--border)'}` 
                      }}
                    >
                      {p}
                    </button>
                  ))}
                  <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => setPage(page + 1)}>Next →</button>
                </div>
              )}
            </>
          )}
        </div>

        {/* Side Drawer Overlay for Order details */}
        {selectedOrder && (
          <div 
            style={{ 
              width: '420px', 
              flexShrink: 0,
              position: 'sticky',
              top: '1rem',
              background: 'var(--bg-card)',
              border: '1px solid var(--border)',
              borderRadius: '0.75rem',
              boxShadow: '-4px 4px 20px rgba(0,0,0,0.08)',
              overflow: 'hidden'
            }}
          >
            {/* Drawer Header */}
            <div style={{ padding: '1.25rem', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'var(--bg-secondary)' }}>
              <div>
                <span style={{ fontSize: '0.7rem', color: 'var(--accent)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Order Specifications</span>
                <h2 style={{ fontSize: '1.1rem', fontWeight: 700, fontFamily: 'monospace' }}>#{selectedOrder.order_number}</h2>
              </div>
              <button 
                onClick={() => navigate('/admin/orders')}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)' }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Drawer Content */}
            <div style={{ padding: '1.25rem', overflowY: 'auto', maxHeight: 'calc(100vh - 120px)', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              
              {/* Status Section */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(112, 98, 89, 0.05)', padding: '0.85rem', borderRadius: '0.5rem', border: '1px solid var(--border)' }}>
                <div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Fulfillment Status</div>
                  <div style={{ marginTop: '0.2rem' }}><StatusBadge status={selectedOrder.status} /></div>
                </div>
                <button 
                  id="status-update-action"
                  className="btn btn-secondary btn-sm"
                  onClick={() => { setNewStatus(selectedOrder.status); setStatusModalOpen(true); }}
                >
                  <Edit3 size={13} /> Update Status
                </button>
              </div>

              {/* Customer Contact */}
              <div>
                <h3 style={{ fontSize: '0.8125rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-secondary)', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  <User size={13} /> Customer Details
                </h3>
                <div style={{ paddingLeft: '1rem', borderLeft: '2px solid var(--border)' }}>
                  <p style={{ fontWeight: 600, fontSize: '0.875rem' }}>{selectedOrder.customer_name}</p>
                  <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>{selectedOrder.email}</p>
                  <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>📞 {selectedOrder.phone || 'No phone recorded'}</p>
                </div>
              </div>

              {/* Shipping Address */}
              <div>
                <h3 style={{ fontSize: '0.8125rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-secondary)', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  <MapPin size={13} /> Delivery Destination
                </h3>
                <div style={{ paddingLeft: '1rem', borderLeft: '2px solid var(--border)', fontSize: '0.8125rem', lineHeight: 1.6 }}>
                  <p>{selectedOrder.address_line}</p>
                  <p>{selectedOrder.city}, {selectedOrder.state}</p>
                  <p style={{ fontWeight: 600 }}>PIN: {selectedOrder.pincode}</p>
                </div>
              </div>

              {/* Products Table */}
              <div>
                <h3 style={{ fontSize: '0.8125rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
                  Items Invoice
                </h3>
                <div style={{ border: '1px solid var(--border)', borderRadius: '0.5rem', overflow: 'hidden' }}>
                  {(selectedOrder.items || []).filter(Boolean).map((item, idx) => (
                    <div 
                      key={idx} 
                      style={{ 
                        display: 'flex', 
                        justifyContent: 'space-between', 
                        alignItems: 'center',
                        padding: '0.75rem', 
                        borderBottom: idx < selectedOrder.items.length - 1 ? '1px solid var(--border)' : '',
                        fontSize: '0.8125rem'
                      }}
                    >
                      <div style={{ maxWidth: '75%' }}>
                        <div style={{ fontWeight: 600 }}>{item.product_name}</div>
                        <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>Qty: {item.quantity} × ₹{parseFloat(item.price_at_time).toLocaleString('en-IN')}</div>
                      </div>
                      <div style={{ fontWeight: 700 }}>
                        ₹{(parseFloat(item.price_at_time) * item.quantity).toLocaleString('en-IN')}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Billing Breakdown */}
              <div style={{ borderTop: '1px solid var(--border)', paddingTop: '0.75rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8125rem', marginBottom: '0.35rem' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Subtotal</span>
                  <span>₹{parseFloat(selectedOrder.subtotal || selectedOrder.total).toLocaleString('en-IN')}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8125rem', marginBottom: '0.35rem' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Shipping Cost</span>
                  <span>₹{parseFloat(selectedOrder.shipping_cost || 0).toLocaleString('en-IN')}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', fontWeight: 700, marginTop: '0.5rem', borderTop: '1px dashed var(--border)', paddingTop: '0.5rem' }}>
                  <span>Grand Total</span>
                  <span style={{ color: 'var(--accent)' }}>₹{parseFloat(selectedOrder.total).toLocaleString('en-IN')}</span>
                </div>
              </div>

              {/* Payment details audit */}
              <div style={{ borderTop: '1px solid var(--border)', paddingTop: '0.75rem', fontSize: '0.8125rem' }}>
                <h3 style={{ fontSize: '0.8125rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
                  Gateway Log
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                  <div>Method: <strong style={{ textTransform: 'uppercase' }}>{selectedOrder.payment_method}</strong></div>
                  
                  {selectedOrder.razorpay_order_id && (
                    <div style={{ fontFamily: 'monospace', fontSize: '0.75rem', wordBreak: 'break-all' }}>
                      RZP Order: {selectedOrder.razorpay_order_id}
                    </div>
                  )}
                  {selectedOrder.razorpay_payment_id && (
                    <>
                      <div style={{ fontFamily: 'monospace', fontSize: '0.75rem', wordBreak: 'break-all' }}>
                        RZP Payment: {selectedOrder.razorpay_payment_id}
                      </div>
                      <div style={{ marginTop: '0.35rem' }}>
                        <button
                          className="btn btn-secondary btn-sm"
                          style={{ padding: '0.2rem 0.5rem', fontSize: '0.725rem' }}
                          onClick={() => handleVerifyPayment(selectedOrder.razorpay_payment_id)}
                        >
                          Verify with Razorpay
                        </button>
                      </div>
                    </>
                  )}
                  
                  <div>Payment Status: <span style={{ color: getPaymentStatus(selectedOrder).color, fontWeight: 700 }}>{getPaymentStatus(selectedOrder).text}</span></div>
                </div>
              </div>

              {/* Tracking / Timeline */}
              <div style={{ borderTop: '1px solid var(--border)', paddingTop: '0.75rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                  <h3 style={{ fontSize: '0.8125rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-secondary)' }}>
                    Fulfillment Tracking
                  </h3>
                  <button 
                    id="tracking-update-action"
                    className="btn btn-secondary btn-sm"
                    onClick={() => { setTrackNote(selectedOrder.tracking_note || ''); setTrackingModalOpen(true); }}
                  >
                    <Truck size={13} /> Set Tracking
                  </button>
                </div>
                
                {selectedOrder.tracking_note ? (
                  <div style={{ padding: '0.75rem', background: 'rgba(192, 92, 54, 0.05)', border: '1px solid rgba(192, 92, 54, 0.15)', borderRadius: '0.375rem', fontSize: '0.8rem', color: 'var(--accent)' }}>
                    🚚 {selectedOrder.tracking_note}
                  </div>
                ) : (
                  <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', fontStyle: 'italic' }}>No courier tracking details set.</p>
                )}

                {/* Timeline */}
                <div style={{ marginTop: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                  <div style={{ display: 'flex', gap: '0.75rem', fontSize: '0.75rem' }}>
                    <CheckCircle size={14} style={{ color: '#1b5e20', flexShrink: 0 }} />
                    <div>
                      <div style={{ fontWeight: 600 }}>Order Placed</div>
                      <div style={{ color: 'var(--text-secondary)' }}>{new Date(selectedOrder.created_at).toLocaleString('en-IN')}</div>
                    </div>
                  </div>

                  {selectedOrder.shipped_at && (
                    <div style={{ display: 'flex', gap: '0.75rem', fontSize: '0.75rem' }}>
                      <Truck size={14} style={{ color: '#0277bd', flexShrink: 0 }} />
                      <div>
                        <div style={{ fontWeight: 600 }}>Courier Handover</div>
                        <div style={{ color: 'var(--text-secondary)' }}>{new Date(selectedOrder.shipped_at).toLocaleString('en-IN')}</div>
                      </div>
                    </div>
                  )}

                  {selectedOrder.delivered_at && (
                    <div style={{ display: 'flex', gap: '0.75rem', fontSize: '0.75rem' }}>
                      <CheckCircle size={14} style={{ color: '#1b5e20', flexShrink: 0 }} />
                      <div>
                        <div style={{ fontWeight: 600 }}>Delivered to Recipient</div>
                        <div style={{ color: 'var(--text-secondary)' }}>{new Date(selectedOrder.delivered_at).toLocaleString('en-IN')}</div>
                      </div>
                    </div>
                  )}

                  {selectedOrder.status === 'cancelled' && (
                    <div style={{ display: 'flex', gap: '0.75rem', fontSize: '0.75rem' }}>
                      <ShieldAlert size={14} style={{ color: '#b71c1c', flexShrink: 0 }} />
                      <div>
                        <div style={{ fontWeight: 600, color: '#b71c1c' }}>Order Cancelled</div>
                        <div style={{ color: 'var(--text-secondary)' }}>Fulfillment terminated.</div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

            </div>
          </div>
        )}
      </div>

      {/* Status Modal */}
      {statusModalOpen && selectedOrder && (
        <Modal title={`Update Order State — #${selectedOrder.order_number}`} onClose={() => setStatusModalOpen(false)}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1.25rem' }}>
            {['received', 'shipped', 'delivered', 'cancelled'].map((s) => (
              <label 
                key={s} 
                style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: '0.75rem', 
                  padding: '0.875rem 1rem', 
                  borderRadius: '0.5rem', 
                  border: `1px solid ${newStatus === s ? 'var(--accent)' : 'var(--border)'}`, 
                  cursor: 'pointer', 
                  background: newStatus === s ? 'rgba(192, 92, 54, 0.05)' : 'transparent', 
                  transition: 'all 0.2s', 
                  textTransform: 'capitalize' 
                }}
              >
                <input 
                  type="radio" 
                  name="status" 
                  value={s} 
                  checked={newStatus === s} 
                  onChange={() => setNewStatus(s)} 
                  style={{ accentColor: 'var(--accent)' }} 
                />
                <StatusBadge status={s} />
              </label>
            ))}
          </div>
          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
            <button className="btn btn-secondary" onClick={() => setStatusModalOpen(false)}>Cancel</button>
            <button id="confirm-status" className="btn btn-primary" onClick={handleStatusSave} disabled={saving}>
              {saving ? 'Saving…' : 'Update Status'}
            </button>
          </div>
        </Modal>
      )}

      {/* Tracking Modal */}
      {trackingModalOpen && selectedOrder && (
        <Modal title={`Tracking Manifest — #${selectedOrder.order_number}`} onClose={() => setTrackingModalOpen(false)}>
          <div className="form-group" style={{ marginBottom: '1.25rem' }}>
            <label className="form-label">Tracking Number & Courier Details</label>
            <textarea 
              id="tracking-note-input" 
              className="form-input" 
              rows={4} 
              placeholder="e.g. Shipped via Delhivery, AWB: 123456789"
              value={trackNote} 
              onChange={(e) => setTrackNote(e.target.value)} 
              style={{ resize: 'vertical' }} 
            />
          </div>
          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
            <button className="btn btn-secondary" onClick={() => setTrackingModalOpen(false)}>Cancel</button>
            <button id="confirm-tracking" className="btn btn-primary" onClick={handleTrackingSave} disabled={saving}>
              {saving ? 'Saving…' : 'Save Details'}
            </button>
          </div>
        </Modal>
      )}
      {/* Razorpay Gateway Verification Modal */}
      {verificationResult && (
        <div style={{
          position: 'fixed',
          top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.6)',
          zIndex: 9999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '1rem'
        }}>
          <div style={{
            background: 'var(--bg-card)',
            border: '1px solid var(--border)',
            borderRadius: '1.5rem',
            width: '100%',
            maxWidth: '500px',
            padding: '2rem',
            position: 'relative',
            boxShadow: '0 20px 25px -5px rgba(0,0,0,0.3)',
            animation: 'fadeIn 0.2s ease-out'
          }}>
            <button
              onClick={() => setVerificationResult(null)}
              style={{
                position: 'absolute',
                top: '1.25rem',
                right: '1.25rem',
                background: 'none',
                border: 'none',
                color: 'var(--text-secondary)',
                cursor: 'pointer'
              }}
            >
              <X size={20} />
            </button>

            <h3 style={{ fontFamily: 'Playfair Display, serif', fontSize: '1.5rem', color: 'var(--accent)', marginBottom: '1rem' }}>
              Razorpay Gateway Verification
            </h3>
            
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '0.75rem 1rem',
              borderRadius: '0.75rem',
              background: verificationResult.status === 'captured' ? 'rgba(27, 94, 32, 0.1)' : 'rgba(245, 158, 11, 0.1)',
              border: `1px solid ${verificationResult.status === 'captured' ? 'rgba(27, 94, 32, 0.2)' : 'rgba(245, 158, 11, 0.2)'}`,
              color: verificationResult.status === 'captured' ? '#1b5e20' : '#f59e0b',
              fontWeight: 700,
              fontSize: '0.9rem',
              marginBottom: '1.5rem',
              textTransform: 'uppercase'
            }}>
              Status: {verificationResult.status} (Verified)
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.9rem', marginBottom: '1.5rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '130px 1fr', gap: '0.25rem' }}>
                <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>Payment ID:</span>
                <span style={{ color: 'var(--text-primary)', fontFamily: 'monospace' }}>{verificationResult.id}</span>

                <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>Amount Charged:</span>
                <span style={{ color: 'var(--text-primary)', fontWeight: 700 }}>₹{verificationResult.amount.toLocaleString('en-IN')}</span>

                <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>Currency:</span>
                <span style={{ color: 'var(--text-primary)' }}>{verificationResult.currency}</span>

                <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>Payment Method:</span>
                <span style={{ color: 'var(--text-primary)', textTransform: 'capitalize' }}>{verificationResult.method}</span>

                <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>Customer Email:</span>
                <span style={{ color: 'var(--text-primary)' }}>{verificationResult.email || 'N/A'}</span>

                <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>Customer Contact:</span>
                <span style={{ color: 'var(--text-primary)' }}>{verificationResult.contact || 'N/A'}</span>

                <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>Gateway Created:</span>
                <span style={{ color: 'var(--text-secondary)' }}>{new Date(verificationResult.created_at).toLocaleString('en-IN')}</span>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button
                className="btn btn-primary"
                onClick={() => setVerificationResult(null)}
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Loading Overlay for Verifying */}
      {verifying && (
        <div style={{
          position: 'fixed',
          top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.4)',
          zIndex: 9999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'white'
        }}>
          <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', padding: '2rem', borderRadius: '1rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
            <div className="spinner" />
            <p style={{ color: 'var(--text-primary)', fontWeight: 600 }}>Verifying with Razorpay...</p>
          </div>
        </div>
      )}
    </div>
  );
}
