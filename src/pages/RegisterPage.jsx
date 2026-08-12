import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { Mail, Lock, User, Phone, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ full_name: '', email: '', phone: '', password: '', confirm: '' });
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.email || !form.password || !form.full_name) { toast.error('Name, email, and password are required.'); return; }
    if (form.password.length < 8) { toast.error('Password must be at least 8 characters.'); return; }
    if (form.password !== form.confirm) { toast.error('Passwords do not match.'); return; }

    try {
      setLoading(true);
      const { full_name, email, phone, password } = form;
      const result = await register({ full_name, email, phone, password });
      if (result.token) {
        toast.success('Account created! Welcome to Mokshita 🎉');
        navigate('/shop', { replace: true });
      } else {
        const message = 'Account created! Verify your email before signing in.';
        toast.success(message);
        navigate('/login', { replace: true, state: { info: message } });
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  const renderField = ({ id, name, label, type = 'text', placeholder, icon: Icon }) => (
    <div className="form-group" key={id}>
      <label className="form-label">{label}</label>
      <div style={{ position: 'relative' }}>
        <Icon size={16} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
        <input id={id} name={name} type={type} className="form-input" placeholder={placeholder}
          value={form[name]} onChange={handleChange} style={{ paddingLeft: '2.25rem' }} />
      </div>
    </div>
  );

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div style={{
            width: 56, height: 56, borderRadius: '1rem',
            background: 'linear-gradient(135deg, #10b981, #059669)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            margin: '0 auto 1rem', fontSize: '1.5rem',
          }}>✨</div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700 }}>Create Account</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginTop: '0.25rem' }}>
            Join the Mokshita community
          </p>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
          {renderField({ id: "reg-name", name: "full_name", label: "Full Name", placeholder: "Jane Doe", icon: User })}
          {renderField({ id: "reg-email", name: "email", label: "Email Address", type: "email", placeholder: "you@example.com", icon: Mail })}
          {renderField({ id: "reg-phone", name: "phone", label: "Phone (optional)", type: "tel", placeholder: "+91 98765 43210", icon: Phone })}
          {renderField({ id: "reg-password", name: "password", label: "Password", type: "password", placeholder: "Min. 8 characters", icon: Lock })}
          {renderField({ id: "reg-confirm", name: "confirm", label: "Confirm Password", type: "password", placeholder: "Re-enter password", icon: Lock })}

          <button id="reg-submit" type="submit" className="btn btn-primary btn-lg" disabled={loading} style={{ marginTop: '0.5rem' }}>
            {loading
              ? <><div style={{ width: 18, height: 18, border: '2px solid rgba(255,255,255,0.3)', borderTopColor: 'white', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} /> Creating account...</>
              : <><UserPlus size={16} /> Create Account</>
            }
          </button>
        </form>

        <hr className="divider" />
        <p style={{ textAlign: 'center', fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
          Already have an account?{' '}
          <Link to="/login" style={{ color: 'var(--accent-light)', fontWeight: 600, textDecoration: 'none' }}>Sign in</Link>
        </p>
      </div>
    </div>
  );
}
