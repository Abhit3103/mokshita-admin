import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard, Package, ShoppingCart, ClipboardList,
  LogOut, Menu, X, User, Shield, Users, CreditCard, Warehouse, BarChart2, Settings, MessageSquare
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

const adminNav = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/orders', label: 'Orders', icon: ClipboardList },
  { to: '/admin/products', label: 'Products', icon: Package },
  { to: '/admin/customers', label: 'Customers', icon: Users },
  { to: '/admin/payments', label: 'Payments', icon: CreditCard },
  { to: '/admin/inventory', label: 'Inventory', icon: Warehouse },
  { to: '/admin/analytics', label: 'Analytics', icon: BarChart2 },
  { to: '/admin/queries', label: 'Queries / Leads', icon: MessageSquare },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
  { to: '/admin/cms', label: 'CMS Layout', icon: LayoutDashboard },
];


const userNav = [
  { to: '/shop', label: 'Shop', icon: Package, end: true },
  { to: '/cart', label: 'Cart', icon: ShoppingCart },
  { to: '/orders', label: 'My Orders', icon: ClipboardList },
  { to: '/profile', label: 'Profile', icon: User },
];

export default function Sidebar() {
  const { user, logout } = useAuth();
  const { totalQty } = useCart();
  const [open, setOpen] = useState(false);

  const isAdmin = user?.role === 'admin';
  const navItems = isAdmin ? adminNav : userNav;

  const handleLogout = () => {
    logout();
    window.location.href = '/login.html';
  };

  const SidebarContent = () => (
    <>
      <div className="sidebar-logo">
        <h1>Mokshita</h1>
        <span>{isAdmin ? '⚡ Admin Panel' : '🛍️ Customer Portal'}</span>
      </div>

      <nav className="sidebar-nav">
        {isAdmin && <div className="nav-section-label">Admin</div>}
        {!isAdmin && <div className="nav-section-label">Navigation</div>}

        {navItems.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            onClick={() => setOpen(false)}
          >
            <Icon size={16} />
            <span>{label}</span>
            {label === 'Cart' && totalQty > 0 && (
              <span
                style={{
                  marginLeft: 'auto',
                  background: 'var(--accent)',
                  color: 'white',
                  borderRadius: '9999px',
                  fontSize: '0.7rem',
                  fontWeight: 700,
                  minWidth: '20px',
                  height: '20px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '0 5px',
                }}
              >
                {totalQty}
              </span>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-footer">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            padding: '0.75rem',
            borderRadius: '0.5rem',
            background: 'rgba(255,255,255,0.03)',
            border: '1px solid var(--border)',
            marginBottom: '0.75rem',
          }}
        >
          <div
            style={{
              width: 32,
              height: 32,
              borderRadius: '50%',
              background: 'linear-gradient(135deg, var(--accent), #7c3aed)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '0.8rem',
              fontWeight: 700,
              color: 'white',
              flexShrink: 0,
            }}
          >
            {user?.full_name?.[0]?.toUpperCase() || user?.email?.[0]?.toUpperCase() || 'U'}
          </div>
          <div style={{ overflow: 'hidden' }}>
            <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {user?.full_name || user?.email}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
              {isAdmin ? <Shield size={10} /> : <User size={10} />}
              <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>
                {isAdmin ? 'Administrator' : 'Customer'}
              </span>
            </div>
          </div>
        </div>

        <button className="btn btn-secondary" style={{ width: '100%' }} onClick={handleLogout}>
          <LogOut size={14} />
          Sign Out
        </button>
      </div>
    </>
  );

  return (
    <>
      {/* Mobile hamburger */}
      <button className="hamburger" onClick={() => setOpen(!open)}>
        {open ? <X size={20} /> : <Menu size={20} />}
      </button>

      {/* Mobile backdrop */}
      {open && (
        <div className="sidebar-backdrop show" onClick={() => setOpen(false)} />
      )}

      {/* Desktop sidebar */}
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        {SidebarContent()}
      </aside>
    </>
  );
}
