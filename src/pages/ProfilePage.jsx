import { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import { User, Save, MapPin } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { authAPI } from '../services/api';

export default function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const [form, setForm] = useState({ full_name: '', phone: '', address_line: '', city: '', state: '', pincode: '', country: '' });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) {
      Promise.resolve().then(() => {
        setForm({ full_name: user.full_name || '', phone: user.phone || '', address_line: user.address_line || '', city: user.city || '', state: user.state || '', pincode: user.pincode || '', country: user.country || '' });
      });
    }
  }, [user]);

  const handleChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      await authAPI.updateProfile(form);
      await refreshUser();
      toast.success('Profile updated successfully!');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  const renderF = ({ id, name, label, type = 'text', placeholder }) => (
    <div className="form-group" key={id}>
      <label className="form-label" htmlFor={id}>{label}</label>
      <input id={id} name={name} type={type} className="form-input" placeholder={placeholder} value={form[name]} onChange={handleChange} />
    </div>
  );

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">My Profile</h1>
          <p className="page-subtitle">Manage your account details</p>
        </div>
      </div>

      <div style={{ maxWidth: 640 }}>
        {/* Avatar card */}
        <div className="card" style={{ marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
          <div style={{ width: 64, height: 64, borderRadius: '50%', background: 'linear-gradient(135deg, var(--accent), #7c3aed)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.5rem', fontWeight: 700, color: 'white', flexShrink: 0 }}>
            {user?.full_name?.[0]?.toUpperCase() || user?.email?.[0]?.toUpperCase() || 'U'}
          </div>
          <div>
            <p style={{ fontWeight: 700, fontSize: '1rem' }}>{user?.full_name || 'Your Name'}</p>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>{user?.email}</p>
            <span className={`badge ${user?.role === 'admin' ? 'badge-admin' : 'badge-customer'}`} style={{ marginTop: '0.375rem' }}>
              {user?.role}
            </span>
          </div>
        </div>

        {/* Edit form */}
        <div className="card">
          <h2 style={{ fontWeight: 700, fontSize: '1rem', marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <User size={16} style={{ color: 'var(--accent)' }} /> Personal Information
          </h2>
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div style={{ gridColumn: 'span 2' }}>{renderF({ id: "pf-name", name: "full_name", label: "Full Name", placeholder: "Jane Doe" })}</div>
              {renderF({ id: "pf-phone", name: "phone", label: "Phone", type: "tel", placeholder: "+91 98765 43210" })}
              {renderF({ id: "pf-country", name: "country", label: "Country", placeholder: "India" })}
            </div>

            <hr className="divider" />
            <h3 style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <MapPin size={14} /> Default Delivery Address
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div style={{ gridColumn: 'span 2' }}>{renderF({ id: "pf-addr", name: "address_line", label: "Address Line", placeholder: "House/Flat, Street, Area" })}</div>
              {renderF({ id: "pf-city", name: "city", label: "City", placeholder: "Mumbai" })}
              {renderF({ id: "pf-state", name: "state", label: "State", placeholder: "Maharashtra" })}
              {renderF({ id: "pf-pin", name: "pincode", label: "Pincode", placeholder: "400001" })}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
              <button id="save-profile" type="submit" className="btn btn-primary" disabled={loading}>
                {loading
                  ? <><div style={{ width: 16, height: 16, border: '2px solid rgba(255,255,255,0.3)', borderTopColor: 'white', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} /> Saving...</>
                  : <><Save size={15} /> Save Changes</>
                }
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
