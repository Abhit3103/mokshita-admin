import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { 
  TrendingUp, ShoppingCart, Package, Users, AlertTriangle, 
  ArrowUpRight, DollarSign, Calendar, CreditCard
} from 'lucide-react';
import { adminAPI, productsAPI } from '../../services/api';
import StatusBadge from '../../components/StatusBadge';

export default function AdminOverviewPage() {
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [productCount, setProductCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      adminAPI.getAllOrders({ limit: 1000 }),
      productsAPI.getAll({ limit: 1000 }),
    ])
      .then(([ordersRes, productsRes]) => {
        setOrders(ordersRes.data.orders || []);
        setProducts(productsRes.data.products || []);
        setProductCount(productsRes.data.total || 0);
      })
      .catch((err) => toast.error(err.message || 'Failed to load dashboard data'))
      .finally(() => setLoading(false));
  }, []);

  // Safe statistics calculations
  const totalOrders = orders.length;
  
  const completedOrders = orders.filter(
    (o) => o.status !== 'cancelled' && o.status !== 'payment_failed' && o.status !== 'pending_payment'
  );
  
  const totalRevenue = completedOrders.reduce((sum, o) => sum + parseFloat(o.total || 0), 0);
  
  const pendingOrders = orders.filter(
    (o) => o.status === 'received' || o.status === 'pending_payment'
  ).length;

  const uniqueCustomers = new Set(orders.map((o) => o.email.toLowerCase().trim())).size;

  const lowStockCount = products.filter(
    (p) => parseInt(p.stock) >= 0 && parseInt(p.stock) < 10
  ).length;

  const averageOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

  // 7-Day sales overview grouping
  const salesByDate = {};
  const last7Days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateStr = d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
    salesByDate[dateStr] = 0;
    last7Days.push(dateStr);
  }

  orders.forEach((o) => {
    if (o.status !== 'cancelled' && o.status !== 'payment_failed' && o.status !== 'pending_payment') {
      const oDateStr = new Date(o.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
      if (salesByDate[oDateStr] !== undefined) {
        salesByDate[oDateStr] += parseFloat(o.total || 0);
      }
    }
  });

  const salesValues = last7Days.map(date => salesByDate[date]);
  const maxSales = Math.max(...salesValues, 500);

  // SVG Chart Layout
  const svgWidth = 500;
  const svgHeight = 220;
  const paddingX = 45;
  const paddingY = 30;
  const chartWidth = svgWidth - paddingX * 2;
  const chartHeight = svgHeight - paddingY * 2;

  const points = salesValues.map((val, idx) => {
    const x = paddingX + (idx * chartWidth) / (salesValues.length - 1);
    const y = paddingY + chartHeight - (val * chartHeight) / maxSales;
    return `${x},${y}`;
  }).join(' ');

  // Payment Breakdown
  const paymentsBreakdown = orders.reduce(
    (acc, o) => {
      const method = (o.payment_method || 'cod').toLowerCase();
      const amount = parseFloat(o.total || 0);
      if (o.status !== 'cancelled' && o.status !== 'payment_failed') {
        if (method.includes('razorpay')) {
          acc.razorpayCount++;
          acc.razorpayValue += amount;
        } else {
          acc.codCount++;
          acc.codValue += amount;
        }
      }
      return acc;
    },
    { razorpayCount: 0, razorpayValue: 0, codCount: 0, codValue: 0 }
  );

  const totalPaymentCount = paymentsBreakdown.razorpayCount + paymentsBreakdown.codCount || 1;
  const razorpayPercent = Math.round((paymentsBreakdown.razorpayCount / totalPaymentCount) * 100);
  const codPercent = Math.round((paymentsBreakdown.codCount / totalPaymentCount) * 100);

  // Order status breakdown
  const statusCounts = orders.reduce((acc, o) => {
    acc[o.status] = (acc[o.status] || 0) + 1;
    return acc;
  }, {});

  const statusProgressColors = {
    received: '#e65100',
    shipped: '#0277bd',
    delivered: '#1b5e20',
    cancelled: '#b71c1c',
    pending_payment: '#f59e0b',
    payment_failed: '#ef4444'
  };

  const statCards = [
    { label: 'Total Revenue', value: `₹${totalRevenue.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`, desc: 'Completed sales', icon: DollarSign, color: '#C05C36', bg: 'rgba(192,92,54,0.1)' },
    { label: 'Total Orders', value: totalOrders, desc: 'Across all channels', icon: ShoppingCart, color: '#0277bd', bg: 'rgba(2,119,189,0.1)' },
    { label: 'Pending Orders', value: pendingOrders, desc: 'Needs fulfillment', icon: AlertTriangle, color: '#e65100', bg: 'rgba(230,81,0,0.1)', alert: pendingOrders > 0 },
    { label: 'Total Products', value: productCount, desc: 'Active in catalog', icon: Package, color: '#6366f1', bg: 'rgba(99,102,241,0.1)' },
    { label: 'Total Customers', value: uniqueCustomers, desc: 'Registered & guest checkout', icon: Users, color: '#1b5e20', bg: 'rgba(27,94,32,0.1)' },
    { label: 'Avg Order Value', value: `₹${Math.round(averageOrderValue).toLocaleString('en-IN')}`, desc: 'Average transaction size', icon: TrendingUp, color: '#6d28d9', bg: 'rgba(109,40,217,0.1)' },
    { label: 'Low Stock Alerts', value: lowStockCount, desc: 'Products under 10 stock', icon: Package, color: '#b71c1c', bg: 'rgba(183,28,28,0.1)', alert: lowStockCount > 0 },
  ];

  if (loading) return <div className="loading-overlay"><div className="spinner" /></div>;

  return (
    <div style={{ paddingBottom: '3rem' }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard Overview</h1>
          <p className="page-subtitle">Real-time performance metrics and operations audit for Mokshita Handicrafts.</p>
        </div>
        <div style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: '0.5rem', padding: '0.5rem 0.875rem', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>
          <Calendar size={14} />
          <span>Last 1,000 Transactions Analytics</span>
        </div>
      </div>

      {/* Grid of Stat Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '1.25rem', marginBottom: '2rem' }}>
        {statCards.map(({ label, value, desc, icon: Icon, color, bg, alert }) => (
          <div key={label} className="stat-card" style={alert ? { borderColor: 'rgba(239, 68, 68, 0.4)' } : {}}>
            <div className="stat-icon" style={{ background: bg }}>
              <Icon size={20} style={{ color }} />
            </div>
            <div>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{label}</p>
              <p style={{ fontSize: '1.625rem', fontWeight: 700, color: 'var(--text-primary)', marginTop: '0.15rem', fontFamily: 'var(--text-primary)' }}>{value}</p>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.1rem' }}>{desc}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Analytics Charts Section */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
        
        {/* Sales Overview SVG Line Chart */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column' }}>
          <h2 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '1.25rem' }}>Sales Trend (Last 7 Days)</h2>
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} width="100%" height="100%" style={{ overflow: 'visible' }}>
              {/* Grid Lines */}
              <line x1={paddingX} y1={paddingY} x2={svgWidth - paddingX} y2={paddingY} stroke="var(--border)" strokeDasharray="3 3" />
              <line x1={paddingX} y1={paddingY + chartHeight / 2} x2={svgWidth - paddingX} y2={paddingY + chartHeight / 2} stroke="var(--border)" strokeDasharray="3 3" />
              <line x1={paddingX} y1={paddingY + chartHeight} x2={svgWidth - paddingX} y2={paddingY + chartHeight} stroke="var(--border)" />

              {/* Y Axis Labels */}
              <text x={paddingX - 8} y={paddingY + 4} textAnchor="end" fill="var(--text-secondary)" fontSize="10" fontFamily="sans-serif">₹{Math.round(maxSales).toLocaleString('en-IN')}</text>
              <text x={paddingX - 8} y={paddingY + chartHeight / 2 + 4} textAnchor="end" fill="var(--text-secondary)" fontSize="10" fontFamily="sans-serif">₹{Math.round(maxSales / 2).toLocaleString('en-IN')}</text>
              <text x={paddingX - 8} y={paddingY + chartHeight + 4} textAnchor="end" fill="var(--text-secondary)" fontSize="10" fontFamily="sans-serif">₹0</text>

              {/* Area path */}
              {salesValues.length > 0 && (
                <path
                  d={`M ${paddingX} ${paddingY + chartHeight} 
                      ${salesValues.map((val, idx) => {
                        const x = paddingX + (idx * chartWidth) / (salesValues.length - 1);
                        const y = paddingY + chartHeight - (val * chartHeight) / maxSales;
                        return `L ${x} ${y}`;
                      }).join(' ')} 
                      L ${paddingX + chartWidth} ${paddingY + chartHeight} Z`}
                  fill="rgba(192, 92, 54, 0.08)"
                />
              )}

              {/* Line path */}
              {salesValues.length > 0 && (
                <polyline
                  fill="none"
                  stroke="var(--accent)"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={points}
                />
              )}

              {/* Interactive Dots */}
              {salesValues.map((val, idx) => {
                const x = paddingX + (idx * chartWidth) / (salesValues.length - 1);
                const y = paddingY + chartHeight - (val * chartHeight) / maxSales;
                return (
                  <g key={idx}>
                    <circle cx={x} cy={y} r="5" fill="var(--bg-card)" stroke="var(--accent)" strokeWidth="2.5" />
                    <text x={x} y={y - 10} textAnchor="middle" fill="var(--text-primary)" fontWeight="600" fontSize="10" fontFamily="sans-serif">
                      {val > 0 ? `₹${Math.round(val / 100) / 10}k` : ''}
                    </text>
                  </g>
                );
              })}

              {/* X Axis Labels */}
              {last7Days.map((date, idx) => {
                const x = paddingX + (idx * chartWidth) / (salesValues.length - 1);
                return (
                  <text key={idx} x={x} y={svgHeight - 8} textAnchor="middle" fill="var(--text-secondary)" fontSize="10" fontFamily="sans-serif">
                    {date}
                  </text>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Operational Breakdowns (Status & Payments) */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {/* Order Status Breakdown */}
          <div className="card" style={{ flex: 1 }}>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '1rem' }}>Order Fulfillment</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              {Object.keys(statusProgressColors).map((status) => {
                const count = statusCounts[status] || 0;
                const percentage = totalOrders > 0 ? Math.round((count / totalOrders) * 100) : 0;
                return (
                  <div key={status}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8125rem', marginBottom: '0.25rem', textTransform: 'capitalize' }}>
                      <span style={{ fontWeight: 500 }}>{status.replace('_', ' ')}</span>
                      <span style={{ color: 'var(--text-secondary)' }}>{count} ({percentage}%)</span>
                    </div>
                    <div style={{ height: '8px', background: 'var(--border)', borderRadius: '4px', overflow: 'hidden' }}>
                      <div style={{ width: `${percentage}%`, height: '100%', background: statusProgressColors[status] || 'var(--accent)', borderRadius: '4px' }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Payment Method Breakdown */}
          <div className="card">
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '1rem' }}>Payment Audit Overview</h2>
            <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
              {/* COD block */}
              <div style={{ flex: 1, padding: '0.875rem', background: 'rgba(112, 98, 89, 0.05)', borderRadius: '0.5rem', border: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
                  <DollarSign size={16} style={{ color: '#e65100' }} />
                  <span style={{ fontSize: '0.8125rem', fontWeight: 600 }}>Cash on Delivery</span>
                </div>
                <div style={{ fontSize: '1.25rem', fontWeight: 700 }}>₹{paymentsBreakdown.codValue.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.15rem' }}>{paymentsBreakdown.codCount} payments ({codPercent}%)</div>
              </div>
              
              {/* Razorpay block */}
              <div style={{ flex: 1, padding: '0.875rem', background: 'rgba(192, 92, 54, 0.05)', borderRadius: '0.5rem', border: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
                  <CreditCard size={16} style={{ color: 'var(--accent)' }} />
                  <span style={{ fontSize: '0.8125rem', fontWeight: 600 }}>Razorpay Online</span>
                </div>
                <div style={{ fontSize: '1.25rem', fontWeight: 700 }}>₹{paymentsBreakdown.razorpayValue.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.15rem' }}>{paymentsBreakdown.razorpayCount} payments ({razorpayPercent}%)</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Orders Table */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '1.25rem 1.5rem', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <h2 style={{ fontWeight: 700, fontSize: '1.1rem' }}>Fulfillment Queue</h2>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.15rem' }}>Recent orders needing packaging, shipping, or verification.</p>
          </div>
          <Link to="/admin/orders" className="btn btn-secondary btn-sm" style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
            Fulfillment Center <ArrowUpRight size={13} />
          </Link>
        </div>
        <div className="table-wrapper" style={{ border: 'none', borderRadius: 0 }}>
          <table>
            <thead>
              <tr>
                <th>Order #</th>
                <th>Customer</th>
                <th>Payment Mode</th>
                <th>Total</th>
                <th>Fulfillment Status</th>
                <th>Order Placed</th>
              </tr>
            </thead>
            <tbody>
              {orders.slice(0, 6).map((o) => (
                <tr key={o.id}>
                  <td style={{ fontWeight: 600, fontFamily: 'monospace' }}>
                    <Link to={`/admin/orders/${o.id}`} style={{ color: 'var(--accent)', textDecoration: 'none' }}>
                      #{o.order_number}
                    </Link>
                  </td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{o.customer_name}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{o.email}</div>
                  </td>
                  <td style={{ textTransform: 'uppercase', fontSize: '0.8125rem', fontWeight: 600 }}>
                    {o.payment_method === 'cod' ? '💵 COD' : '💳 Razorpay'}
                  </td>
                  <td style={{ fontWeight: 700 }}>₹{parseFloat(o.total).toLocaleString('en-IN')}</td>
                  <td><StatusBadge status={o.status} /></td>
                  <td style={{ color: 'var(--text-secondary)', fontSize: '0.8125rem' }}>
                    {new Date(o.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                  </td>
                </tr>
              ))}
              {orders.length === 0 && (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-secondary)' }}>No recent orders found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
