import { useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import { cmsAPI } from '../../services/api';
import { GripVertical, ArrowUp, ArrowDown, Save } from 'lucide-react';

const DEFAULT_LAYOUT = [
  'hero',
  'trust-strip',
  'explore-cards',
  'artisan-shop',
  'experiences',
  'our-story',
  'testimonials',
  'newsletter'
];

const SECTION_LABELS = {
  'hero': 'Hero Section (Banners & Title)',
  'trust-strip': 'Artisan Trust Features',
  'explore-cards': 'Category Exploration Cards',
  'artisan-shop': 'Featured Products / Best Sellers',
  'experiences': 'Travel Experiences',
  'our-story': 'Brand Story & Philosophy',
  'testimonials': 'Customer Reviews',
  'newsletter': 'Newsletter Signup'
};

export default function AdminCMSPage() {
  const [layout, setLayout] = useState([]);
  const [hero, setHero] = useState({ eyebrow: '', title: '', subtitle: '' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const fetchCMS = useCallback(async () => {
    try {
      setLoading(true);
      const res = await cmsAPI.getHomepage();
      const data = res.data?.data || {};
      
      setLayout(data.layout || DEFAULT_LAYOUT);
      setHero(data.hero || { eyebrow: '', title: '', subtitle: '' });
    } catch (err) {
      toast.error(err.message || 'Failed to load CMS data');
      setLayout(DEFAULT_LAYOUT);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(() => {
      fetchCMS();
    });
  }, [fetchCMS]);

  const moveItem = (index, direction) => {
    const newLayout = [...layout];
    if (direction === 'up' && index > 0) {
      [newLayout[index - 1], newLayout[index]] = [newLayout[index], newLayout[index - 1]];
    } else if (direction === 'down' && index < newLayout.length - 1) {
      [newLayout[index + 1], newLayout[index]] = [newLayout[index], newLayout[index + 1]];
    }
    setLayout(newLayout);
  };

  const handleSaveLayout = async () => {
    try {
      setSaving(true);
      await cmsAPI.updateSection('homepage_layout', layout);
      toast.success('Homepage layout updated successfully!');
    } catch (err) {
      toast.error(err.message || 'Failed to update layout');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveHero = async () => {
    try {
      setSaving(true);
      await cmsAPI.updateSection('homepage_hero', hero);
      toast.success('Hero section updated successfully!');
    } catch (err) {
      toast.error(err.message || 'Failed to update hero');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="page-container">Loading CMS data...</div>;
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Content Management (CMS)</h1>
          <p className="page-desc">Configure your homepage layout, banners, and featured sections.</p>
        </div>
      </div>

      <div style={{ display: 'grid', gap: '2rem', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))' }}>
        
        {/* HOMEPAGE SECTION ORDERING */}
        <div className="card">
          <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 className="card-title">Homepage Layout Ordering</h2>
            <button className="btn btn-primary btn-sm" onClick={handleSaveLayout} disabled={saving}>
              <Save size={14} style={{ marginRight: '6px' }} />
              Save Layout
            </button>
          </div>
          <div className="card-body">
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginBottom: '1rem' }}>
              Reorder the sections as they will appear on the public storefront homepage.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {layout.map((item, idx) => (
                <div 
                  key={item} 
                  style={{ 
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    padding: '0.75rem', background: 'var(--bg-secondary)', 
                    border: '1px solid var(--border)', borderRadius: '0.5rem'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <GripVertical size={16} color="var(--text-secondary)" />
                    <span style={{ fontWeight: 600 }}>{SECTION_LABELS[item] || item}</span>
                    <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', background: 'rgba(255,255,255,0.05)', padding: '2px 6px', borderRadius: '4px' }}>
                      #{item}
                    </span>
                  </div>
                  <div style={{ display: 'flex', gap: '0.25rem' }}>
                    <button 
                      className="btn btn-secondary btn-sm" 
                      onClick={() => moveItem(idx, 'up')}
                      disabled={idx === 0}
                      style={{ padding: '0.4rem' }}
                    >
                      <ArrowUp size={14} />
                    </button>
                    <button 
                      className="btn btn-secondary btn-sm" 
                      onClick={() => moveItem(idx, 'down')}
                      disabled={idx === layout.length - 1}
                      style={{ padding: '0.4rem' }}
                    >
                      <ArrowDown size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* HERO BANNER EDITING */}
        <div className="card">
          <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 className="card-title">Hero Section Config</h2>
            <button className="btn btn-primary btn-sm" onClick={handleSaveHero} disabled={saving}>
              <Save size={14} style={{ marginRight: '6px' }} />
              Save Hero
            </button>
          </div>
          <div className="card-body">
            <div className="form-group" style={{ marginBottom: '1rem' }}>
              <label className="form-label">Eyebrow Text</label>
              <input 
                type="text" 
                className="form-input" 
                value={hero.eyebrow || ''} 
                onChange={(e) => setHero({ ...hero, eyebrow: e.target.value })}
                placeholder="e.g. Real artisans • Real craftsmanship..."
              />
            </div>
            <div className="form-group" style={{ marginBottom: '1rem' }}>
              <label className="form-label">Main Title</label>
              <textarea 
                className="form-input" 
                rows="3"
                value={hero.title || ''} 
                onChange={(e) => setHero({ ...hero, title: e.target.value })}
                placeholder="Crafted by Hands."
              />
              <small style={{ color: 'var(--text-secondary)' }}>You can use HTML tags like &lt;em&gt; or &lt;br/&gt; here.</small>
            </div>
            <div className="form-group">
              <label className="form-label">Subtitle</label>
              <textarea 
                className="form-input" 
                rows="3"
                value={hero.subtitle || ''} 
                onChange={(e) => setHero({ ...hero, subtitle: e.target.value })}
                placeholder="Every purchase directly supports..."
              />
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
