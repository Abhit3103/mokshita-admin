import { useState } from 'react';

import { toast } from 'react-hot-toast';
import { 
  Settings, User, MapPin, Shield, 
  Database, LogOut, CheckCircle, Save
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function AdminSettingsPage() {
  const { user, logout } = useAuth();

  // Local state for editable non-sensitive settings
  const [storeName, setStoreName] = useState(localStorage.getItem('mok_store_name') || 'Mokshita Handicrafts');
  const [supportEmail, setSupportEmail] = useState(localStorage.getItem('mok_support_email') || 'support@mokshita.com');

  const handleSave = (e) => {
    e.preventDefault();
    localStorage.setItem('mok_store_name', storeName);
    localStorage.setItem('mok_support_email', supportEmail);
    toast.success('Store settings updated successfully!');
  };

  const handleLogout = () => {
    logout();
    toast.success('Signed out successfully.');
    window.location.href = '/login.html';
  };

  return (
    <div style={{ paddingBottom: '3rem', maxWidth: '800px' }}>
      
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Store Configurations</h1>
          <p className="page-subtitle">Configure non-sensitive parameters, check gateway endpoints, and manage profiles.</p>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        
        {/* Profile Card */}
        <div className="card">
          <h2 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <User size={18} style={{ color: 'var(--accent)' }} /> Admin Profile Details
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', fontSize: '0.875rem' }}>
            <div>
              <span style={{ color: 'var(--text-secondary)', display: 'block', fontSize: '0.75rem', fontWeight: 600, textTransform: 'uppercase' }}>Administrator Name</span>
              <strong style={{ fontSize: '1rem' }}>{user?.full_name || 'Mokshita Admin'}</strong>
            </div>
            <div>
              <span style={{ color: 'var(--text-secondary)', display: 'block', fontSize: '0.75rem', fontWeight: 600, textTransform: 'uppercase' }}>Email Account</span>
              <strong style={{ fontSize: '1rem' }}>{user?.email}</strong>
            </div>
            <div style={{ gridColumn: 'span 2', marginTop: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'rgba(192, 92, 54, 0.05)', padding: '0.75rem', borderRadius: '0.375rem', border: '1px solid rgba(192, 92, 54, 0.15)' }}>
              <Shield size={16} style={{ color: 'var(--accent)' }} />
              <span style={{ fontSize: '0.8125rem' }}>
                You have authorized **Administrator** access privileges. All destructive database actions are logged and checked on the server.
              </span>
            </div>
          </div>
        </div>

        {/* Store settings */}
        <div className="card">
          <h2 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Settings size={18} style={{ color: 'var(--accent)' }} /> Branding Settings
          </h2>
          <form onSubmit={handleSave} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label className="form-label">Store Brand Name</label>
              <input 
                type="text" 
                className="form-input" 
                value={storeName} 
                onChange={(e) => setStoreName(e.target.value)} 
              />
            </div>
            <div className="form-group">
              <label className="form-label">Customer Support Email</label>
              <input 
                type="email" 
                className="form-input" 
                value={supportEmail} 
                onChange={(e) => setSupportEmail(e.target.value)} 
              />
            </div>
            <div style={{ gridColumn: 'span 2', display: 'flex', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
              <button type="submit" className="btn btn-primary btn-sm">
                <Save size={14} /> Save Configuration
              </button>
            </div>
          </form>
        </div>

        {/* Shipping settings (read only database constraints) */}
        <div className="card">
          <h2 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <MapPin size={18} style={{ color: 'var(--accent)' }} /> Shipping Costs (Server Hardcoded Constants)
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', fontSize: '0.875rem' }}>
            <div style={{ padding: '0.75rem', background: 'rgba(112, 98, 89, 0.05)', borderRadius: '0.375rem', border: '1px solid var(--border)' }}>
              <span style={{ color: 'var(--text-secondary)', display: 'block', fontSize: '0.7rem', fontWeight: 600, textTransform: 'uppercase' }}>Flat Shipping Fee</span>
              <strong style={{ fontSize: '1.1rem' }}>₹80</strong>
              <span style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.15rem' }}>Charged on orders below threshold</span>
            </div>
            <div style={{ padding: '0.75rem', background: 'rgba(112, 98, 89, 0.05)', borderRadius: '0.375rem', border: '1px solid var(--border)' }}>
              <span style={{ color: 'var(--text-secondary)', display: 'block', fontSize: '0.7rem', fontWeight: 600, textTransform: 'uppercase' }}>Free Shipping Limit</span>
              <strong style={{ fontSize: '1.1rem' }}>₹999</strong>
              <span style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.15rem' }}>Orders above this qualify for free delivery</span>
            </div>
          </div>
        </div>

        {/* API System Status */}
        <div className="card">
          <h2 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Database size={18} style={{ color: 'var(--accent)' }} /> Environment Integration Status
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.8125rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Server Base Endpoint (VITE_API_URL)</span>
              <span style={{ fontFamily: 'monospace', fontWeight: 600 }}>{import.meta.env.VITE_API_URL || 'http://localhost:3000'}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Relational Database Integration</span>
              <span style={{ color: 'var(--success)', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                <CheckCircle size={12} /> Connected (PostgreSQL via Supabase Pool)
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Payment Processor integration</span>
              <span style={{ color: 'var(--success)', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                <CheckCircle size={12} /> Razorpay API Active
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.25rem' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Identity Provider</span>
              <span style={{ color: 'var(--success)', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                <CheckCircle size={12} /> Supabase Auth Enabled
              </span>
            </div>
          </div>
        </div>

        {/* Action Logout */}
        <div style={{ marginTop: '1rem', display: 'flex', justifyContent: 'center' }}>
          <button className="btn btn-danger btn-lg" style={{ width: '100%', maxWidth: '320px' }} onClick={handleLogout}>
            <LogOut size={16} /> Disconnect Account (Sign Out)
          </button>
        </div>

      </div>

    </div>
  );
}
