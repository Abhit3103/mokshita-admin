import { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import { 
  TrendingUp, BarChart2, DollarSign, ShoppingBag, 
  Percent, Award, CreditCard, Layers
} from 'lucide-react';
import { adminAPI, productsAPI } from '../../services/api';

export default function AdminAnalyticsPage() {
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      adminAPI.getAllOrders({ limit: 1000 }),
      productsAPI.getAll({ limit: 1000 }),
    ])
      .then(([ordersRes, productsRes]) => {
        setOrders(ordersRes.data.orders || []);
        setProducts(productsRes.data.products || []);
      })
      .catch(err => toast.error(err.message || 'Failed to load analytics data'))
      .finally(() => setLoading(false));
  }, []);

  // Filter valid transactions
  const validOrders = orders.filter(
    o => o.status !== 'cancelled' && o.status !== 'payment_failed' && o.status !== 'pending_payment'
  );

  // Overall statistics
  const totalRevenue = validOrders.reduce((sum, o) => sum + parseFloat(o.total || 0), 0);
  const totalOrders = validOrders.length;
  const averageOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

  // 1. Group Sales & Orders by Day (Last 10 Days)
  const salesByDate = {};
  const ordersByDate = {};
  const dateLabels = [];

  for (let i = 9; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateStr = d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
    salesByDate[dateStr] = 0;
    ordersByDate[dateStr] = 0;
    dateLabels.push(dateStr);
  }

  validOrders.forEach(o => {
    const oDateStr = new Date(o.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
    if (salesByDate[oDateStr] !== undefined) {
      salesByDate[oDateStr] += parseFloat(o.total || 0);
      ordersByDate[oDateStr] += 1;
    }
  });

  const revenueValues = dateLabels.map(d => salesByDate[d]);
  const orderCountValues = dateLabels.map(d => ordersByDate[d]);

  const maxRevenue = Math.max(...revenueValues, 500);
  const maxOrders = Math.max(...orderCountValues, 5);

  // 2. Best-Selling Products calculations
  const productSalesMap = {};
  validOrders.forEach(o => {
    (o.items || []).filter(Boolean).forEach(item => {
      const name = item.product_name || 'Unknown Product';
      const qty = parseInt(item.quantity || 0);
      const rev = qty * parseFloat(item.price_at_time || 0);
      
      if (!productSalesMap[name]) {
        productSalesMap[name] = {
          name,
          quantity: qty,
          revenue: rev
        };
      } else {
        productSalesMap[name].quantity += qty;
        productSalesMap[name].revenue += rev;
      }
    });
  });

  const bestSellers = Object.values(productSalesMap)
    .sort((a, b) => b.quantity - a.quantity)
    .slice(0, 5);

  // 3. Category Sales Performance
  const categorySalesMap = {};
  validOrders.forEach(o => {
    (o.items || []).filter(Boolean).forEach(item => {
      // Find category from products inventory lookup
      const matchedProd = products.find(p => p.id === item.product_id || p.name === item.product_name);
      const categoryName = matchedProd?.category || 'Uncategorized';
      const qty = parseInt(item.quantity || 0);
      const rev = qty * parseFloat(item.price_at_time || 0);

      if (!categorySalesMap[categoryName]) {
        categorySalesMap[categoryName] = {
          category: categoryName,
          revenue: rev,
          units: qty
        };
      } else {
        categorySalesMap[categoryName].revenue += rev;
        categorySalesMap[categoryName].units += qty;
      }
    });
  });

  const categoriesAnalytics = Object.values(categorySalesMap)
    .sort((a, b) => b.revenue - a.revenue);

  const maxCategoryRevenue = Math.max(...categoriesAnalytics.map(c => c.revenue), 100);

  // 4. Payment modes breakdown
  const paymentBreakdown = validOrders.reduce(
    (acc, o) => {
      const method = (o.payment_method || 'cod').toLowerCase();
      const amount = parseFloat(o.total || 0);
      if (method.includes('razorpay')) {
        acc.razorpayCount++;
        acc.razorpayRev += amount;
      } else {
        acc.codCount++;
        acc.codRev += amount;
      }
      return acc;
    },
    { razorpayCount: 0, razorpayRev: 0, codCount: 0, codRev: 0 }
  );



  // SVG Chart parameters
  const svgWidth = 600;
  const svgHeight = 220;
  const padX = 50;
  const padY = 30;
  const cWidth = svgWidth - padX * 2;
  const cHeight = svgHeight - padY * 2;

  // Points for Revenue Line Chart
  const revenuePoints = revenueValues.map((val, idx) => {
    const x = padX + (idx * cWidth) / (revenueValues.length - 1);
    const y = padY + cHeight - (val * cHeight) / maxRevenue;
    return `${x},${y}`;
  }).join(' ');

  // Points for Orders Line Chart
  const orderPoints = orderCountValues.map((val, idx) => {
    const x = padX + (idx * cWidth) / (orderCountValues.length - 1);
    const y = padY + cHeight - (val * cHeight) / maxOrders;
    return `${x},${y}`;
  }).join(' ');

  if (loading) return <div className="loading-overlay"><div className="spinner" /></div>;

  return (
    <div style={{ paddingBottom: '3rem' }}>
      
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Operations & Sales Analytics</h1>
          <p className="page-subtitle">Historical statistics, category sales, and transaction performance indexes.</p>
        </div>
      </div>

      {/* Cards row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1.25rem', marginBottom: '2rem' }}>
        
        {/* Rev */}
        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1.25rem' }}>
          <div style={{ width: 48, height: 48, borderRadius: '0.5rem', background: 'rgba(192, 92, 54, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <DollarSign size={22} style={{ color: 'var(--accent)' }} />
          </div>
          <div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 600, textTransform: 'uppercase' }}>Historical Volume</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 700 }}>₹{Math.round(totalRevenue).toLocaleString('en-IN')}</div>
          </div>
        </div>

        {/* Orders */}
        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1.25rem' }}>
          <div style={{ width: 48, height: 48, borderRadius: '0.5rem', background: 'rgba(2, 119, 189, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <ShoppingBag size={22} style={{ color: '#0277bd' }} />
          </div>
          <div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 600, textTransform: 'uppercase' }}>Fulfilled Orders</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 700 }}>{totalOrders} orders</div>
          </div>
        </div>

        {/* AOV */}
        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1.25rem' }}>
          <div style={{ width: 48, height: 48, borderRadius: '0.5rem', background: 'rgba(27, 94, 32, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Percent size={22} style={{ color: '#1b5e20' }} />
          </div>
          <div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 600, textTransform: 'uppercase' }}>Average Order Value</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 700 }}>₹{Math.round(averageOrderValue).toLocaleString('en-IN')}</div>
          </div>
        </div>

      </div>

      {/* Line Charts Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(420px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
        
        {/* Revenue Trend Line */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column' }}>
          <h2 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <TrendingUp size={18} style={{ color: 'var(--accent)' }} /> Revenue Trend (Last 10 Days)
          </h2>
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} width="100%" height="100%" style={{ overflow: 'visible' }}>
              <line x1={padX} y1={padY} x2={svgWidth - padX} y2={padY} stroke="var(--border)" strokeDasharray="3 3" />
              <line x1={padX} y1={padY + cHeight / 2} x2={svgWidth - padX} y2={padY + cHeight / 2} stroke="var(--border)" strokeDasharray="3 3" />
              <line x1={padX} y1={padY + cHeight} x2={svgWidth - padX} y2={padY + cHeight} stroke="var(--border)" />

              <text x={padX - 8} y={padY + 4} textAnchor="end" fill="var(--text-secondary)" fontSize="9" fontFamily="sans-serif">₹{Math.round(maxRevenue).toLocaleString('en-IN')}</text>
              <text x={padX - 8} y={padY + cHeight / 2 + 4} textAnchor="end" fill="var(--text-secondary)" fontSize="9" fontFamily="sans-serif">₹{Math.round(maxRevenue / 2).toLocaleString('en-IN')}</text>
              <text x={padX - 8} y={padY + cHeight + 4} textAnchor="end" fill="var(--text-secondary)" fontSize="9" fontFamily="sans-serif">₹0</text>

              {revenueValues.length > 0 && (
                <path
                  d={`M ${padX} ${padY + cHeight} 
                      ${revenueValues.map((val, idx) => {
                        const x = padX + (idx * cWidth) / (revenueValues.length - 1);
                        const y = padY + cHeight - (val * cHeight) / maxRevenue;
                        return `L ${x} ${y}`;
                      }).join(' ')} 
                      L ${padX + cWidth} ${padY + cHeight} Z`}
                  fill="rgba(192, 92, 54, 0.06)"
                />
              )}

              {revenueValues.length > 0 && (
                <polyline
                  fill="none"
                  stroke="var(--accent)"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={revenuePoints}
                />
              )}

              {revenueValues.map((val, idx) => {
                const x = padX + (idx * cWidth) / (revenueValues.length - 1);
                const y = padY + cHeight - (val * cHeight) / maxRevenue;
                return (
                  <circle key={idx} cx={x} cy={y} r="4" fill="var(--bg-card)" stroke="var(--accent)" strokeWidth="2" />
                );
              })}

              {dateLabels.map((date, idx) => {
                const x = padX + (idx * cWidth) / (revenueValues.length - 1);
                return (
                  <text key={idx} x={x} y={svgHeight - 8} textAnchor="middle" fill="var(--text-secondary)" fontSize="9" fontFamily="sans-serif">
                    {date}
                  </text>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Orders Count Trend */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column' }}>
          <h2 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <BarChart2 size={18} style={{ color: '#0277bd' }} /> Order Frequencies (Last 10 Days)
          </h2>
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} width="100%" height="100%" style={{ overflow: 'visible' }}>
              <line x1={padX} y1={padY} x2={svgWidth - padX} y2={padY} stroke="var(--border)" strokeDasharray="3 3" />
              <line x1={padX} y1={padY + cHeight / 2} x2={svgWidth - padX} y2={padY + cHeight / 2} stroke="var(--border)" strokeDasharray="3 3" />
              <line x1={padX} y1={padY + cHeight} x2={svgWidth - padX} y2={padY + cHeight} stroke="var(--border)" />

              <text x={padX - 8} y={padY + 4} textAnchor="end" fill="var(--text-secondary)" fontSize="9" fontFamily="sans-serif">{Math.round(maxOrders)}</text>
              <text x={padX - 8} y={padY + cHeight / 2 + 4} textAnchor="end" fill="var(--text-secondary)" fontSize="9" fontFamily="sans-serif">{Math.round(maxOrders / 2)}</text>
              <text x={padX - 8} y={padY + cHeight + 4} textAnchor="end" fill="var(--text-secondary)" fontSize="9" fontFamily="sans-serif">0</text>

              {orderCountValues.length > 0 && (
                <polyline
                  fill="none"
                  stroke="#0277bd"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={orderPoints}
                />
              )}

              {orderCountValues.map((val, idx) => {
                const x = padX + (idx * cWidth) / (orderCountValues.length - 1);
                const y = padY + cHeight - (val * cHeight) / maxOrders;
                return (
                  <circle key={idx} cx={x} cy={y} r="4" fill="var(--bg-card)" stroke="#0277bd" strokeWidth="2" />
                );
              })}

              {dateLabels.map((date, idx) => {
                const x = padX + (idx * cWidth) / (orderCountValues.length - 1);
                return (
                  <text key={idx} x={x} y={svgHeight - 8} textAnchor="middle" fill="var(--text-secondary)" fontSize="9" fontFamily="sans-serif">
                    {date}
                  </text>
                );
              })}
            </svg>
          </div>
        </div>

      </div>

      {/* Best-sellers and category performance */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '1.5rem' }}>
        
        {/* Best sellers */}
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '1.25rem', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Award size={18} style={{ color: 'var(--accent)' }} />
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Best-Selling Handicrafts</h2>
          </div>
          <div className="table-wrapper" style={{ border: 'none', borderRadius: 0 }}>
            <table>
              <thead>
                <tr>
                  <th>Product Title</th>
                  <th>Units Handed Over</th>
                  <th>Reconciled Revenue</th>
                </tr>
              </thead>
              <tbody>
                {bestSellers.map((item, idx) => (
                  <tr key={idx}>
                    <td style={{ fontWeight: 600 }}>{item.name}</td>
                    <td style={{ fontWeight: 700, color: 'var(--accent)' }}>{item.quantity} units</td>
                    <td style={{ fontWeight: 700 }}>₹{Math.round(item.revenue).toLocaleString('en-IN')}</td>
                  </tr>
                ))}
                {bestSellers.length === 0 && (
                  <tr>
                    <td colSpan={3} style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-secondary)' }}>No items sold yet.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Category breakdown */}
        <div className="card">
          <h2 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Layers size={18} style={{ color: 'var(--accent)' }} /> Category Performance
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {categoriesAnalytics.map((cat, idx) => {
              const widthPct = Math.round((cat.revenue / maxCategoryRevenue) * 100);
              return (
                <div key={idx}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8125rem', marginBottom: '0.25rem', textTransform: 'capitalize' }}>
                    <span style={{ fontWeight: 600 }}>{cat.category}</span>
                    <span style={{ color: 'var(--text-secondary)' }}>₹{Math.round(cat.revenue).toLocaleString('en-IN')} ({cat.units} units)</span>
                  </div>
                  <div style={{ height: '10px', background: 'var(--border)', borderRadius: '5px', overflow: 'hidden' }}>
                    <div style={{ width: `${widthPct}%`, height: '100%', background: 'var(--accent)', borderRadius: '5px' }} />
                  </div>
                </div>
              );
            })}
            {categoriesAnalytics.length === 0 && (
              <p style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '2rem' }}>No category details recorded.</p>
            )}
          </div>
        </div>

        {/* Payment mode breakdown */}
        <div className="card">
          <h2 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <CreditCard size={18} style={{ color: 'var(--accent)' }} /> Reconciled Payment Modes
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div style={{ padding: '0.85rem', background: 'rgba(112, 98, 89, 0.05)', borderRadius: '0.5rem', border: '1px solid var(--border)' }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 600 }}>Cash on Delivery (COD)</div>
              <div style={{ fontSize: '1.25rem', fontWeight: 700, marginTop: '0.15rem' }}>₹{Math.round(paymentBreakdown.codRev).toLocaleString('en-IN')}</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.1rem' }}>{paymentBreakdown.codCount} transactions</div>
            </div>
            <div style={{ padding: '0.85rem', background: 'rgba(192, 92, 54, 0.05)', borderRadius: '0.5rem', border: '1px solid var(--border)' }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 600 }}>Razorpay Online Gateway</div>
              <div style={{ fontSize: '1.25rem', fontWeight: 700, marginTop: '0.15rem' }}>₹{Math.round(paymentBreakdown.razorpayRev).toLocaleString('en-IN')}</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.1rem' }}>{paymentBreakdown.razorpayCount} transactions</div>
            </div>
          </div>
        </div>

      </div>

    </div>
  );
}
