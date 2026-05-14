import { useState, useEffect, useCallback } from 'react';
import { toast } from 'react-hot-toast';
import { ChevronDown, ChevronUp, Package, Edit3, Truck } from 'lucide-react';
import { adminAPI } from '../../services/api';
import StatusBadge from '../../components/StatusBadge';
import Modal from '../../components/Modal';

const STATUSES = ['received', 'shipped', 'delivered', 'cancelled'];

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('');
  const [page, setPage] = useState(1);
  const [expanded, setExpanded] = useState(null);
  const [statusModal, setStatusModal] = useState(null); // order
  const [trackModal, setTrackModal] = useState(null);   // order
  const [newStatus, setNewStatus] = useState('');
  const [trackNote, setTrackNote] = useState('');
  const [saving, setSaving] = useState(false);
  const LIMIT = 30;

  const fetchOrders = useCallback(async () => {
    try {
      setLoading(true);
      const params = { page, limit: LIMIT };
      if (filterStatus) params.status = filterStatus;
      const { data } = await adminAPI.getAllOrders(params);
      setOrders(data.orders);
      setTotal(data.total);
    } catch (err) { toast.error(err.message); }
    finally { setLoading(false); }
  }, [page, filterStatus]);

  useEffect(() => { fetchOrders(); }, [fetchOrders]);

  const handleStatusSave = async () => {
    if (!newStatus) { toast.error('Select a status.'); return; }
    try {
      setSaving(true);
      await adminAPI.updateStatus(statusModal.id, newStatus);
      toast.success(`Order #${statusModal.order_number} → ${newStatus}`);
      setStatusModal(null);
      fetchOrders();
    } catch (err) { toast.error(err.message); }
    finally { setSaving(false); }
  };

  const handleTrackSave = async () => {
    if (!trackNote.trim()) { toast.error('Tracking note cannot be empty.'); return; }
    try {
      setSaving(true);
      await adminAPI.updateTracking(trackModal.id, trackNote.trim());
      toast.success('Tracking note updated!');
      setTrackModal(null);
      fetchOrders();
    } catch (err) { toast.error(err.message); }
    finally { setSaving(false); }
  };

  const totalPages = Math.ceil(total / LIMIT);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">All Orders</h1>
          <p className="page-subtitle">{total} total orders</p>
        </div>
        {/* Status filter */}
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          {['', ...STATUSES].map((s) => (
            <button key={s} id={`filter-${s || 'all'}`} onClick={() => { setFilterStatus(s); setPage(1); }}
              className="btn btn-sm"
              style={{ background: filterStatus === s ? 'var(--accent)' : 'transparent', color: filterStatus === s ? 'white' : 'var(--text-secondary)', border: `1px solid ${filterStatus === s ? 'var(--accent)' : 'var(--border)'}`, textTransform: 'capitalize' }}>
              {s || 'All'}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="loading-overlay"><div className="spinner" /></div>
      ) : orders.length === 0 ? (
        <div className="empty-state"><Package size={48} /><p>No orders found.</p></div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
          {orders.map((order) => (
            <div key={order.id} className="card" style={{ padding: 0, overflow: 'hidden' }}>
              {/* Row header */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1rem 1.25rem', flexWrap: 'wrap' }}>
                <div
                  style={{ flex: 1, minWidth: 0, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.75rem' }}
                  onClick={() => setExpanded(expanded === order.id ? null : order.id)}
                >
                  {expanded === order.id ? <ChevronUp size={15} style={{ flexShrink: 0, color: 'var(--text-secondary)' }} /> : <ChevronDown size={15} style={{ flexShrink: 0, color: 'var(--text-secondary)' }} />}
                  <div>
                    <span style={{ fontWeight: 700, fontFamily: 'monospace', fontSize: '0.9rem' }}>#{order.order_number}</span>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{order.customer_name} · {order.email}</div>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                  <StatusBadge status={order.status} />
                  <span style={{ fontWeight: 700 }}>₹{parseFloat(order.total).toLocaleString('en-IN')}</span>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                    {new Date(order.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </span>
                  <button id={`status-btn-${order.id}`} className="btn btn-secondary btn-sm"
                    onClick={() => { setNewStatus(order.status); setStatusModal(order); }}>
                    <Edit3 size={13} /> Status
                  </button>
                  <button id={`track-btn-${order.id}`} className="btn btn-secondary btn-sm"
                    onClick={() => { setTrackNote(order.tracking_note || ''); setTrackModal(order); }}>
                    <Truck size={13} /> Track
                  </button>
                </div>
              </div>

              {/* Expanded */}
              {expanded === order.id && (
                <div style={{ borderTop: '1px solid var(--border)', padding: '1rem 1.25rem', background: 'rgba(0,0,0,0.15)', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div>
                    <p style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.5rem' }}>Items</p>
                    {(order.items || []).filter(Boolean).map((item, i) => (
                      <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8125rem', marginBottom: '0.35rem' }}>
                        <span style={{ color: 'var(--text-secondary)' }}>{item.product_name} ×{item.quantity}</span>
                        <span style={{ fontWeight: 600 }}>₹{(parseFloat(item.price_at_time) * item.quantity).toLocaleString('en-IN')}</span>
                      </div>
                    ))}
                  </div>
                  <div>
                    <p style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.5rem' }}>Delivery Address</p>
                    <p style={{ fontSize: '0.8125rem', color: 'var(--text-primary)', lineHeight: 1.7 }}>
                      {order.address_line}, {order.city}<br />
                      {order.state} – {order.pincode}<br />
                      📞 {order.phone}
                    </p>
                    {order.tracking_note && (
                      <div style={{ marginTop: '0.75rem', padding: '0.625rem 0.75rem', background: 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.2)', borderRadius: '0.375rem', fontSize: '0.8rem', color: 'var(--accent-light)' }}>
                        🚚 {order.tracking_note}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'center', gap: '0.5rem', marginTop: '1.5rem', flexWrap: 'wrap' }}>
          <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(page - 1)}>← Prev</button>
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
            <button key={p} onClick={() => setPage(p)} className="btn btn-sm"
              style={{ background: p === page ? 'var(--accent)' : 'transparent', color: p === page ? 'white' : 'var(--text-secondary)', border: `1px solid ${p === page ? 'var(--accent)' : 'var(--border)'}` }}>{p}</button>
          ))}
          <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => setPage(page + 1)}>Next →</button>
        </div>
      )}

      {/* Status Modal */}
      {statusModal && (
        <Modal title={`Update Status — #${statusModal.order_number}`} onClose={() => setStatusModal(null)}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1.25rem' }}>
            {STATUSES.map((s) => (
              <label key={s} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.875rem 1rem', borderRadius: '0.5rem', border: `1px solid ${newStatus === s ? 'var(--accent)' : 'var(--border)'}`, cursor: 'pointer', background: newStatus === s ? 'rgba(99,102,241,0.08)' : 'transparent', transition: 'all 0.2s', textTransform: 'capitalize' }}>
                <input type="radio" name="status" value={s} checked={newStatus === s} onChange={() => setNewStatus(s)} style={{ accentColor: 'var(--accent)' }} />
                <StatusBadge status={s} />
              </label>
            ))}
          </div>
          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
            <button className="btn btn-secondary" onClick={() => setStatusModal(null)}>Cancel</button>
            <button id="confirm-status" className="btn btn-primary" onClick={handleStatusSave} disabled={saving}>{saving ? 'Saving…' : 'Update Status'}</button>
          </div>
        </Modal>
      )}

      {/* Tracking Modal */}
      {trackModal && (
        <Modal title={`Tracking Note — #${trackModal.order_number}`} onClose={() => setTrackModal(null)}>
          <div className="form-group" style={{ marginBottom: '1.25rem' }}>
            <label className="form-label">Tracking Note</label>
            <textarea id="tracking-note-input" className="form-input" rows={4} placeholder="e.g. Shipped via Delhivery, AWB: 123456789"
              value={trackNote} onChange={(e) => setTrackNote(e.target.value)} style={{ resize: 'vertical' }} />
          </div>
          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
            <button className="btn btn-secondary" onClick={() => setTrackModal(null)}>Cancel</button>
            <button id="confirm-tracking" className="btn btn-primary" onClick={handleTrackSave} disabled={saving}>{saving ? 'Saving…' : 'Save Note'}</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
