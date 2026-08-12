import { useState, useEffect, useCallback } from 'react';
import { adminAPI } from '../../services/api';
import { toast } from 'react-hot-toast';
import { Search, Mail, Phone, Calendar, ArrowUpDown, Filter, Eye, X } from 'lucide-react';

export default function AdminQueriesPage() {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [filterInterest, setFilterInterest] = useState('all');
  const [selectedLead, setSelectedLead] = useState(null);
  const [sortOrder, setSortOrder] = useState('desc'); // 'asc' | 'desc'

  const fetchLeads = useCallback(async () => {
    try {
      setLoading(true);
      const res = await adminAPI.getLeads();
      setLeads(res.data?.leads || res.data || []);
    } catch (err) {
      toast.error(err.message || 'Failed to load inquiries.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(() => {
      fetchLeads();
    });
  }, [fetchLeads]);

  const handleSort = () => {
    setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc');
  };

  // Filter and Search logic
  const filteredLeads = leads
    .filter(lead => {
      const matchesSearch =
        (lead.name || '').toLowerCase().includes(search.toLowerCase()) ||
        (lead.email || '').toLowerCase().includes(search.toLowerCase()) ||
        (lead.phone || '').toLowerCase().includes(search.toLowerCase()) ||
        (lead.message || '').toLowerCase().includes(search.toLowerCase());

      const matchesInterest =
        filterInterest === 'all' ||
        (lead.interest || '').toLowerCase() === filterInterest.toLowerCase();

      return matchesSearch && matchesInterest;
    })
    .sort((a, b) => {
      const dateA = new Date(a.created_at || 0);
      const dateB = new Date(b.created_at || 0);
      return sortOrder === 'asc' ? dateA - dateB : dateB - dateA;
    });

  // Extract unique interest categories for filter buttons
  const uniqueInterests = ['all', ...new Set(leads.map(l => (l.interest || 'General').toLowerCase()))];

  const formatDate = (dateStr) => {
    if (!dateStr) return 'N/A';
    return new Date(dateStr).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div style={{ paddingBottom: '3rem' }}>
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Customer Inquiries</h1>
          <p className="page-subtitle">Manage queries and leads entered from the storefront contact forms</p>
        </div>
        <button className="btn btn-secondary" onClick={fetchLeads} disabled={loading}>
          Refresh
        </button>
      </div>

      {/* Stats Summary Cards */}
      <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', marginBottom: '2rem' }}>
        <div className="stat-card">
          <div className="stat-label">Total Inquiries</div>
          <div className="stat-value">{leads.length}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Handicraft Leads</div>
          <div className="stat-value">
            {leads.filter(l => (l.interest || '').toLowerCase() === 'handicrafts' || (l.interest || '').toLowerCase() === 'art').length}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Travel Leads</div>
          <div className="stat-value">
            {leads.filter(l => (l.interest || '').toLowerCase() === 'travel').length}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">General Inquiries</div>
          <div className="stat-value">
            {leads.filter(l => !['travel', 'handicrafts', 'art'].includes((l.interest || '').toLowerCase())).length}
          </div>
        </div>
      </div>

      {/* Filters & Search Control Bar */}
      <div style={{
        background: 'var(--bg-card)',
        border: '1px solid var(--border)',
        borderRadius: '1rem',
        padding: '1.25rem',
        marginBottom: '1.5rem',
        display: 'flex',
        flexWrap: 'wrap',
        gap: '1rem',
        alignItems: 'center',
        justifyContent: 'space-between'
      }}>
        {/* Search */}
        <div style={{ position: 'relative', flex: '1 1 300px' }}>
          <Search size={16} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
          <input
            type="text"
            className="form-input"
            placeholder="Search inquiries by sender, email, message..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ paddingLeft: '2.5rem', width: '100%' }}
          />
        </div>

        {/* Filter buttons */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
          <span style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginRight: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
            <Filter size={14} /> Filter:
          </span>
          {uniqueInterests.map((interest) => (
            <button
              key={interest}
              onClick={() => setFilterInterest(interest)}
              style={{
                padding: '0.5rem 1rem',
                borderRadius: '9999px',
                border: '1px solid',
                borderColor: filterInterest === interest ? 'var(--accent)' : 'var(--border)',
                background: filterInterest === interest ? 'var(--accent)' : 'transparent',
                color: filterInterest === interest ? 'white' : 'var(--text-primary)',
                fontSize: '0.75rem',
                fontWeight: 600,
                textTransform: 'capitalize',
                cursor: 'pointer',
                transition: 'all 0.2s'
              }}
            >
              {interest}
            </button>
          ))}
        </div>
      </div>

      {/* Queries Table Card */}
      <div className="table-card">
        {loading ? (
          <div style={{ textAlign: 'center', padding: '4rem 0' }}>
            <div className="spinner" style={{ margin: '0 auto 1rem' }} />
            <p style={{ color: 'var(--text-secondary)' }}>Loading inquiries from database...</p>
          </div>
        ) : filteredLeads.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '4rem 0', color: 'var(--text-secondary)' }}>
            No customer inquiries found matching filters.
          </div>
        ) : (
          <div className="table-responsive">
            <table className="table">
              <thead>
                <tr>
                  <th>Sender Info</th>
                  <th>Interest</th>
                  <th>Item Referenced</th>
                  <th>Message Preview</th>
                  <th style={{ cursor: 'pointer' }} onClick={handleSort}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                      Received <ArrowUpDown size={14} />
                    </div>
                  </th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredLeads.map((lead) => (
                  <tr key={lead.id}>
                    <td>
                      <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{lead.name}</div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: '0.125rem' }}><Mail size={12} /> {lead.email}</span>
                        {lead.phone && <span style={{ display: 'flex', alignItems: 'center', gap: '0.125rem' }}><Phone size={12} /> {lead.phone}</span>}
                      </div>
                    </td>
                    <td>
                      <span style={{
                        padding: '0.25rem 0.6rem',
                        borderRadius: '0.375rem',
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        background:
                          lead.interest?.toLowerCase() === 'travel' ? 'rgba(14, 165, 233, 0.15)' :
                          lead.interest?.toLowerCase() === 'handicrafts' ? 'rgba(249, 115, 22, 0.15)' :
                          'rgba(148, 163, 184, 0.15)',
                        color:
                          lead.interest?.toLowerCase() === 'travel' ? '#0ea5e9' :
                          lead.interest?.toLowerCase() === 'handicrafts' ? 'var(--accent)' :
                          'var(--text-secondary)',
                        textTransform: 'uppercase'
                      }}>
                        {lead.interest || 'General'}
                      </span>
                    </td>
                    <td>
                      <span style={{ fontSize: '0.875rem', color: 'var(--text-primary)' }}>
                        {lead.item || '—'}
                      </span>
                    </td>
                    <td>
                      <div style={{
                        maxWidth: '280px',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                        fontSize: '0.875rem',
                        color: 'var(--text-secondary)'
                      }}>
                        {lead.message}
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                        <Calendar size={14} />
                        {formatDate(lead.created_at)}
                      </div>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        className="btn btn-secondary btn-sm"
                        style={{ padding: '0.375rem 0.75rem' }}
                        onClick={() => setSelectedLead(lead)}
                      >
                        <Eye size={14} /> View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Inquiry Detail Modal */}
      {selectedLead && (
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
            maxWidth: '600px',
            padding: '2rem',
            position: 'relative',
            boxShadow: '0 20px 25px -5px rgba(0,0,0,0.3)',
            animation: 'fadeIn 0.2s ease-out'
          }}>
            <button
              onClick={() => setSelectedLead(null)}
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

            <h3 style={{ fontFamily: 'Playfair Display, serif', fontSize: '1.5rem', color: 'var(--accent)', marginBottom: '0.5rem' }}>
              Inquiry Details
            </h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginBottom: '1.5rem' }}>
              Received on {formatDate(selectedLead.created_at)}
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '1.5rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '100px 1fr', gap: '0.5rem', fontSize: '0.9rem' }}>
                <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>Sender:</span>
                <span style={{ color: 'var(--text-primary)', fontWeight: 700 }}>{selectedLead.name}</span>
                
                <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>Email:</span>
                <a href={`mailto:${selectedLead.email}`} style={{ color: 'var(--accent-light)', textDecoration: 'none' }}>{selectedLead.email}</a>
                
                {selectedLead.phone && (
                  <>
                    <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>Phone:</span>
                    <a href={`tel:${selectedLead.phone}`} style={{ color: 'var(--text-primary)', textDecoration: 'none' }}>{selectedLead.phone}</a>
                  </>
                )}

                <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>Interest:</span>
                <span style={{ color: 'var(--text-primary)', textTransform: 'capitalize' }}>{selectedLead.interest || 'General'}</span>

                {selectedLead.item && (
                  <>
                    <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>Item Ref:</span>
                    <span style={{ color: 'var(--text-primary)' }}>{selectedLead.item}</span>
                  </>
                )}
              </div>

              <div style={{
                background: 'var(--bg-body)',
                border: '1px solid var(--border)',
                borderRadius: '0.75rem',
                padding: '1.25rem',
                marginTop: '0.5rem'
              }}>
                <h4 style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginBottom: '0.5rem', fontWeight: 700 }}>
                  Message
                </h4>
                <p style={{
                  color: 'var(--text-primary)',
                  fontSize: '0.925rem',
                  lineHeight: '1.6',
                  whiteSpace: 'pre-wrap',
                  margin: 0
                }}>
                  {selectedLead.message}
                </p>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem' }}>
              <a
                href={`mailto:${selectedLead.email}?subject=Regarding your inquiry at Mokshita Enterprises`}
                className="btn btn-primary"
                style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}
              >
                <Mail size={16} /> Reply by Email
              </a>
              <button
                className="btn btn-secondary"
                onClick={() => setSelectedLead(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
