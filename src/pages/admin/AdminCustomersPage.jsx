import { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import { Search, Users, X, ShoppingBag, Mail, Phone, Calendar } from 'lucide-react';
import { adminAPI } from '../../services/api';
import StatusBadge from '../../components/StatusBadge';

export default function AdminCustomersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  
  // Drawer state
  const [selectedCustomer, setSelectedCustomer] = useState(null);

  useEffect(() => {
    adminAPI.getAllOrders({ limit: 1000 })
      .then(res => setOrders(res.data.orders || []))
      .catch(err => toast.error(err.message || 'Failed to load customer registry'))
      .finally(() => setLoading(false));
  }, []);

  // Group orders by email to extract customer profiles
  const customersMap = orders.reduce((acc, order) => {
    const emailKey = (order.email || '').toLowerCase().trim();
    if (!emailKey) return acc;

    const orderAmount = parseFloat(order.total || 0);
    const orderValid = order.status !== 'cancelled' && order.status !== 'payment_failed';

    if (!acc[emailKey]) {
      acc[emailKey] = {
        name: order.customer_name || 'Guest User',
        email: emailKey,
        phone: order.phone || '—',
        ordersCount: 1,
        totalSpent: orderValid ? orderAmount : 0,
        lastOrderDate: order.created_at,
        ordersList: [order]
      };
    } else {
      const current = acc[emailKey];
      // Keep latest order name/phone if current one is default/empty
      if (order.customer_name && current.name === 'Guest User') {
        current.name = order.customer_name;
      }
      if (order.phone && current.phone === '—') {
        current.phone = order.phone;
      }
      current.ordersCount += 1;
      if (orderValid) current.totalSpent += orderAmount;
      if (new Date(order.created_at) > new Date(current.lastOrderDate)) {
        current.lastOrderDate = order.created_at;
      }
      current.ordersList.push(order);
    }
    return acc;
  }, {});

  const customersList = Object.values(customersMap);

  // Search filter
  const filteredCustomers = customersList.filter(c => 
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.email.toLowerCase().includes(search.toLowerCase()) ||
    c.phone.includes(search)
  );

  return (
    <div style={{ paddingBottom: '3rem' }}>
      
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Customer Registry</h1>
          <p className="page-subtitle">Aggregate customer data, transaction values, and historic records from order logs.</p>
        </div>
      </div>

      {/* Control bar */}
      <div className="card" style={{ marginBottom: '1.5rem', padding: '1.25rem' }}>
        <div style={{ position: 'relative', maxWidth: '420px' }}>
          <Search size={16} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
          <input 
            id="customer-search"
            type="text"
            className="form-input"
            placeholder="Search by name, email or phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ paddingLeft: '2.25rem' }}
          />
        </div>
      </div>

      {/* Main layout */}
      <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'flex-start' }}>
        
        {/* Customers Table */}
        <div style={{ flex: 1, minWidth: 0 }}>
          {loading ? (
            <div className="loading-overlay"><div className="spinner" /></div>
          ) : filteredCustomers.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '4rem 2rem', color: 'var(--text-secondary)' }}>
              <Users size={40} style={{ margin: '0 auto 1rem', opacity: 0.3 }} />
              <p style={{ fontWeight: 600 }}>No customers found matching search.</p>
            </div>
          ) : (
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Customer</th>
                    <th>Phone</th>
                    <th>Orders Count</th>
                    <th>Value Delivered</th>
                    <th>Last Order Placed</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCustomers.map((c) => {
                    const isSelected = selectedCustomer && selectedCustomer.email === c.email;
                    return (
                      <tr 
                        key={c.email} 
                        onClick={() => setSelectedCustomer(c)}
                        style={{ 
                          cursor: 'pointer',
                          background: isSelected ? 'rgba(192, 92, 54, 0.06)' : '',
                          borderLeft: isSelected ? '3px solid var(--accent)' : ''
                        }}
                      >
                        <td>
                          <div style={{ fontWeight: 600 }}>{c.name}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{c.email}</div>
                        </td>
                        <td style={{ fontSize: '0.8125rem' }}>{c.phone}</td>
                        <td style={{ fontWeight: 600 }}>{c.ordersCount} orders</td>
                        <td style={{ fontWeight: 700 }}>₹{Math.round(c.totalSpent).toLocaleString('en-IN')}</td>
                        <td style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>
                          {new Date(c.lastOrderDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Customer Detail Drawer */}
        {selectedCustomer && (
          <div 
            style={{ 
              width: '400px', 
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
                <span style={{ fontSize: '0.7rem', color: 'var(--accent)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Customer Profile</span>
                <h2 style={{ fontSize: '1.1rem', fontWeight: 700 }}>{selectedCustomer.name}</h2>
              </div>
              <button 
                onClick={() => setSelectedCustomer(null)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)' }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Drawer Body */}
            <div style={{ padding: '1.25rem', overflowY: 'auto', maxHeight: 'calc(100vh - 120px)', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              
              {/* Contact Card */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8125rem' }}>
                  <Mail size={14} style={{ color: 'var(--text-secondary)' }} />
                  <span>{selectedCustomer.email}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8125rem' }}>
                  <Phone size={14} style={{ color: 'var(--text-secondary)' }} />
                  <span>{selectedCustomer.phone}</span>
                </div>
              </div>

              {/* Statistics Grid */}
              <div style={{ display: 'flex', gap: '0.75rem' }}>
                <div style={{ flex: 1, padding: '0.75rem', background: 'rgba(112, 98, 89, 0.05)', border: '1px solid var(--border)', borderRadius: '0.5rem', textAlign: 'center' }}>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 600 }}>Orders Count</div>
                  <div style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--accent)', marginTop: '0.15rem' }}>{selectedCustomer.ordersCount}</div>
                </div>
                <div style={{ flex: 1, padding: '0.75rem', background: 'rgba(192, 92, 54, 0.05)', border: '1px solid var(--border)', borderRadius: '0.5rem', textAlign: 'center' }}>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 600 }}>Valued Purchase</div>
                  <div style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--accent)', marginTop: '0.15rem' }}>₹{Math.round(selectedCustomer.totalSpent).toLocaleString('en-IN')}</div>
                </div>
              </div>

              {/* Order History Timeline */}
              <div>
                <h3 style={{ fontSize: '0.8125rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-secondary)', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  <ShoppingBag size={13} /> Order History Timeline
                </h3>
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {selectedCustomer.ordersList.map((order) => (
                    <div 
                      key={order.id} 
                      style={{ 
                        padding: '0.75rem', 
                        background: 'var(--bg-card)', 
                        border: '1px solid var(--border)', 
                        borderRadius: '0.5rem',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.35rem'
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontWeight: 700, fontFamily: 'monospace', fontSize: '0.8125rem' }}>#{order.order_number}</span>
                        <StatusBadge status={order.status} />
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                          <Calendar size={11} />
                          {new Date(order.created_at).toLocaleDateString('en-IN')}
                        </span>
                        <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                          ₹{parseFloat(order.total).toLocaleString('en-IN')}
                        </span>
                      </div>
                      {order.items && (
                        <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', borderTop: '1px dotted var(--border)', paddingTop: '0.25rem', marginTop: '0.25rem' }}>
                          {order.items.map(item => item?.product_name).filter(Boolean).join(', ')}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

            </div>
          </div>
        )}

      </div>

    </div>
  );
}
