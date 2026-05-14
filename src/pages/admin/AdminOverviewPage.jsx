import { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import { ClipboardList, Package, TrendingUp, ShoppingCart } from 'lucide-react';
import { adminAPI, productsAPI } from '../../services/api';
import StatusBadge from '../../components/StatusBadge';

export default function AdminOverviewPage() {
  const [orders, setOrders] = useState([]);
  const [productCount, setProductCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      adminAPI.getAllOrders({ limit: 5 }),
      productsAPI.getAll({ limit: 1 }),
    ])
      .then(([ordersRes, productsRes]) => {
        setOrders(ordersRes.data.orders);
        setProductCount(productsRes.data.total);
      })
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  }, []);

  const totalRevenue = orders.reduce((sum, o) => sum + parseFloat(o.total || 0), 0);
  const statusCount = (s) => orders.filter((o) => o.status === s).length;

  const stats = [
    { label: 'Total Products', value: productCount, icon: Package, color: '#6366f1', bg: 'rgba(99,102,241,0.15)' },
    { label: 'Recent Orders', value: orders.length, icon: ClipboardList, color: '#10b981', bg: 'rgba(16,185,129,0.15)' },
    { label: 'Revenue (recent)', value: `₹${totalRevenue.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`, icon: TrendingUp, color: '#f59e0b', bg: 'rgba(245,158,11,0.15)' },
    { label: 'Pending Orders', value: statusCount('received'), icon: ShoppingCart, color: '#ef4444', bg: 'rgba(239,68,68,0.15)' },
  ];

  if (loading) return <div className="loading-overlay"><div className="spinner" /></div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Admin Overview</h1>
          <p className="page-subtitle">Welcome back! Here's what's happening.</p>
        </div>
      </div>

      {/* Stat cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
        {stats.map(({ label, value, icon: Icon, color, bg }) => (
          <div key={label} className="stat-card">
            <div className="stat-icon" style={{ background: bg }}>
              <Icon size={22} style={{ color }} />
            </div>
            <div>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{label}</p>
              <p style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--text-primary)', marginTop: '0.1rem' }}>{value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Recent orders table */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '1.25rem 1.5rem', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h2 style={{ fontWeight: 700, fontSize: '1rem' }}>Recent Orders</h2>
          <a href="/admin/orders" style={{ fontSize: '0.8125rem', color: 'var(--accent-light)', textDecoration: 'none', fontWeight: 600 }}>View all →</a>
        </div>
        <div className="table-wrapper" style={{ border: 'none', borderRadius: 0 }}>
          <table>
            <thead>
              <tr>
                <th>Order #</th>
                <th>Customer</th>
                <th>Total</th>
                <th>Status</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id}>
                  <td style={{ fontWeight: 600, fontFamily: 'monospace' }}>#{o.order_number}</td>
                  <td>
                    <div style={{ fontWeight: 500 }}>{o.customer_name}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{o.email}</div>
                  </td>
                  <td style={{ fontWeight: 600 }}>₹{parseFloat(o.total).toLocaleString('en-IN')}</td>
                  <td><StatusBadge status={o.status} /></td>
                  <td style={{ color: 'var(--text-secondary)', fontSize: '0.8125rem' }}>
                    {new Date(o.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
