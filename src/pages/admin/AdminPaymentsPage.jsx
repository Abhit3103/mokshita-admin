import { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import { Search, CreditCard, DollarSign, ShieldAlert, X } from 'lucide-react';
import { adminAPI } from '../../services/api';

const PAYMENT_FILTERS = [
  { key: 'all', label: 'All Transactions' },
  { key: 'razorpay', label: 'Razorpay Online' },
  { key: 'cod', label: 'Cash on Delivery' },
  { key: 'paid', label: 'Paid / Collected' },
  { key: 'failed', label: 'Failed Payments' }
];

export default function AdminPaymentsPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');
  const [verificationResult, setVerificationResult] = useState(null);
  const [verifying, setVerifying] = useState(false);

  useEffect(() => {
    adminAPI.getAllOrders({ limit: 1000 })
      .then(res => setOrders(res.data.orders || []))
      .catch(err => toast.error(err.message || 'Failed to fetch payment records'))
      .finally(() => setLoading(false));
  }, []);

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

  // Map orders to payment audits
  const paymentsList = orders.map(o => {
    const method = (o.payment_method || 'cod').toLowerCase();
    const isRazorpay = method.includes('razorpay');
    
    // Status resolution logic
    let statusText;
    let statusColor;
    let isSuccess = false;
    let isFailed = false;

    if (o.status === 'cancelled') {
      statusText = 'Voided / Cancelled';
      statusColor = '#b71c1c';
      isFailed = true;
    } else if (o.status === 'payment_failed') {
      statusText = 'Failed Payment';
      statusColor = '#ef4444';
      isFailed = true;
    } else if (isRazorpay) {
      if (['received', 'shipped', 'delivered'].includes(o.status)) {
        statusText = 'Paid (Razorpay)';
        statusColor = '#1b5e20';
        isSuccess = true;
      } else {
        statusText = 'Processing Payment';
        statusColor = '#f59e0b';
      }
    } else {
      // COD
      if (o.status === 'delivered') {
        statusText = 'Collected Cash (COD)';
        statusColor = '#1b5e20';
        isSuccess = true;
      } else {
        statusText = 'Pending Cash (COD)';
        statusColor = '#706259';
      }
    }

    return {
      orderId: o.id,
      orderNumber: o.order_number,
      customerName: o.customer_name,
      email: o.email,
      date: o.created_at,
      amount: parseFloat(o.total || 0),
      paymentMethod: isRazorpay ? 'Razorpay' : 'COD',
      razorpayOrderId: o.razorpay_order_id || null,
      razorpayPaymentId: o.razorpay_payment_id || null,
      statusText,
      statusColor,
      isSuccess,
      isFailed
    };
  });

  // Filters & Search
  const searchedPayments = paymentsList.filter(p => 
    p.orderNumber.toLowerCase().includes(search.toLowerCase()) ||
    p.customerName.toLowerCase().includes(search.toLowerCase()) ||
    p.email.toLowerCase().includes(search.toLowerCase()) ||
    (p.razorpayOrderId && p.razorpayOrderId.toLowerCase().includes(search.toLowerCase())) ||
    (p.razorpayPaymentId && p.razorpayPaymentId.toLowerCase().includes(search.toLowerCase()))
  );

  const filteredPayments = searchedPayments.filter(p => {
    switch (activeFilter) {
      case 'razorpay':
        return p.paymentMethod === 'Razorpay';
      case 'cod':
        return p.paymentMethod === 'COD';
      case 'paid':
        return p.isSuccess;
      case 'failed':
        return p.isFailed;
      default:
        return true;
    }
  });

  // Totals calculations
  const totalVolume = paymentsList.reduce((sum, p) => p.isSuccess ? sum + p.amount : sum, 0);
  const totalRazorpay = paymentsList.reduce((sum, p) => (p.paymentMethod === 'Razorpay' && p.isSuccess) ? sum + p.amount : sum, 0);
  const totalCod = paymentsList.reduce((sum, p) => (p.paymentMethod === 'COD' && p.isSuccess) ? sum + p.amount : sum, 0);
  const failedCount = paymentsList.filter(p => p.isFailed).length;

  return (
    <div style={{ paddingBottom: '3rem' }}>
      
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Payment Ledger</h1>
          <p className="page-subtitle">Audit online gateways, cash on delivery transactions, and reconcile settlements.</p>
        </div>
      </div>

      {/* Financial Analytics Summary widgets */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '1.25rem', marginBottom: '2rem' }}>
        
        {/* Total volume */}
        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1rem 1.25rem' }}>
          <div style={{ width: 44, height: 44, borderRadius: '0.5rem', background: 'rgba(192, 92, 54, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <DollarSign size={20} style={{ color: 'var(--accent)' }} />
          </div>
          <div>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', fontWeight: 600, textTransform: 'uppercase' }}>Audited Revenue</div>
            <div style={{ fontSize: '1.375rem', fontWeight: 700 }}>₹{Math.round(totalVolume).toLocaleString('en-IN')}</div>
          </div>
        </div>

        {/* Razorpay */}
        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1rem 1.25rem' }}>
          <div style={{ width: 44, height: 44, borderRadius: '0.5rem', background: 'rgba(2, 119, 189, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <CreditCard size={20} style={{ color: '#0277bd' }} />
          </div>
          <div>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', fontWeight: 600, textTransform: 'uppercase' }}>Razorpay Settled</div>
            <div style={{ fontSize: '1.375rem', fontWeight: 700 }}>₹{Math.round(totalRazorpay).toLocaleString('en-IN')}</div>
          </div>
        </div>

        {/* COD */}
        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1rem 1.25rem' }}>
          <div style={{ width: 44, height: 44, borderRadius: '0.5rem', background: 'rgba(27, 94, 32, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <DollarSign size={20} style={{ color: '#1b5e20' }} />
          </div>
          <div>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', fontWeight: 600, textTransform: 'uppercase' }}>COD Collected</div>
            <div style={{ fontSize: '1.375rem', fontWeight: 700 }}>₹{Math.round(totalCod).toLocaleString('en-IN')}</div>
          </div>
        </div>

        {/* Failed */}
        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1rem 1.25rem', borderColor: failedCount > 0 ? 'rgba(183, 28, 28, 0.3)' : 'var(--border)' }}>
          <div style={{ width: 44, height: 44, borderRadius: '0.5rem', background: 'rgba(183, 28, 28, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <ShieldAlert size={20} style={{ color: '#b71c1c' }} />
          </div>
          <div>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', fontWeight: 600, textTransform: 'uppercase' }}>Rejects & Failures</div>
            <div style={{ fontSize: '1.375rem', fontWeight: 700, color: failedCount > 0 ? '#b71c1c' : 'inherit' }}>{failedCount} orders</div>
          </div>
        </div>

      </div>

      {/* Control bar */}
      <div className="card" style={{ marginBottom: '1.5rem', padding: '1.25rem' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          
          {/* Search bar */}
          <div style={{ position: 'relative', maxWidth: '420px' }}>
            <Search size={16} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
            <input 
              id="payment-search"
              type="text"
              className="form-input"
              placeholder="Search by order #, email, RZP order/payment ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ paddingLeft: '2.25rem' }}
            />
          </div>

          {/* Filters List */}
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            {PAYMENT_FILTERS.map(f => (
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

      {/* Payments Ledger table */}
      {loading ? (
        <div className="loading-overlay"><div className="spinner" /></div>
      ) : filteredPayments.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '4rem 2rem', color: 'var(--text-secondary)' }}>
          <CreditCard size={40} style={{ margin: '0 auto 1rem', opacity: 0.3 }} />
          <p style={{ fontWeight: 600 }}>No matching transactions found.</p>
        </div>
      ) : (
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Order Number</th>
                <th>Purchaser</th>
                <th>Mode</th>
                <th>Gateway Identifiers</th>
                <th>Date</th>
                <th>Charge Total</th>
                <th>Ledger Status</th>
                <th>Gateway Verification</th>
              </tr>
            </thead>
            <tbody>
              {filteredPayments.map((p, idx) => (
                <tr key={idx} style={p.isFailed ? { background: 'rgba(183, 28, 28, 0.02)' } : {}}>
                  <td style={{ fontWeight: 700, fontFamily: 'monospace' }}>#{p.orderNumber}</td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{p.customerName}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{p.email}</div>
                  </td>
                  <td style={{ textTransform: 'uppercase', fontSize: '0.75rem', fontWeight: 700 }}>
                    {p.paymentMethod === 'COD' ? '💵 COD' : '💳 RZP'}
                  </td>
                  <td>
                    {p.paymentMethod === 'Razorpay' ? (
                      <div style={{ fontFamily: 'monospace', fontSize: '0.725rem', display: 'flex', flexDirection: 'column', gap: '0.15rem' }}>
                        {p.razorpayOrderId && <span style={{ color: 'var(--text-secondary)' }}>Ord: {p.razorpayOrderId}</span>}
                        {p.razorpayPaymentId && <span style={{ color: 'var(--accent)' }}>Pay: {p.razorpayPaymentId}</span>}
                        {!p.razorpayOrderId && !p.razorpayPaymentId && <span style={{ fontStyle: 'italic', color: 'var(--text-secondary)' }}>No RZP identifiers</span>}
                      </div>
                    ) : (
                      <span style={{ fontStyle: 'italic', color: 'var(--text-secondary)', fontSize: '0.75rem' }}>Cash Collect on Delivery</span>
                    )}
                  </td>
                  <td style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>
                    {new Date(p.date).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                  </td>
                  <td style={{ fontWeight: 700 }}>₹{p.amount.toLocaleString('en-IN')}</td>
                  <td>
                    <span 
                      style={{ 
                        fontSize: '0.725rem', 
                        fontWeight: 700, 
                        color: p.statusColor,
                        padding: '0.2rem 0.5rem',
                        borderRadius: '0.25rem',
                        background: `${p.statusColor}1A`,
                        border: `1px solid ${p.statusColor}33`,
                        display: 'inline-block',
                        textTransform: 'uppercase'
                      }}
                    >
                      {p.statusText}
                    </span>
                  </td>
                  <td>
                    {p.paymentMethod === 'Razorpay' && p.razorpayPaymentId ? (
                      <button
                        className="btn btn-secondary btn-sm"
                        style={{ padding: '0.2rem 0.5rem', fontSize: '0.725rem' }}
                        onClick={() => handleVerifyPayment(p.razorpayPaymentId)}
                      >
                        Verify Gateway
                      </button>
                    ) : (
                      <span style={{ color: 'var(--text-secondary)', fontSize: '0.75rem' }}>—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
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
