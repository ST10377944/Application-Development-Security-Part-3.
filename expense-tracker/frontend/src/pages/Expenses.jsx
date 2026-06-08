// pages/Expenses.jsx
import { useState, useEffect, useRef } from 'react';
import api from '../utils/api';
import { formatCurrency, formatDate, todayISO, CATEGORIES } from '../utils/format';
import toast from 'react-hot-toast';

const PAGE_SIZE = 15;
const defaultForm = { amount: '', category: 'Food', description: '', date: todayISO(), is_recurring: false, recurring_interval: 'monthly' };

export default function Expenses() {
  const [expenses, setExpenses]     = useState([]);
  const [loading,  setLoading]      = useState(false);
  const [showForm, setShowForm]     = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [form, setForm]             = useState(defaultForm);
  const [receipt, setReceipt]       = useState(null);
  const [receiptPreview, setReceiptPreview] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors]         = useState([]);
  const [filter, setFilter]         = useState({ from: todayISO().slice(0, 7) + '-01', to: todayISO(), category: '' });
  const [viewReceipt, setViewReceipt] = useState(null);
  const [page, setPage]             = useState(1);
  const fileRef = useRef();

  const load = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ from: filter.from, to: filter.to });
      if (filter.category) params.set('category', filter.category);
      const { data } = await api.get(`/expenses?${params}`);
      setExpenses(data.expenses);
      setPage(1);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [filter]);

  // Pagination
  const totalPages  = Math.max(1, Math.ceil(expenses.length / PAGE_SIZE));
  const paginated   = expenses.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const total       = expenses.reduce((s, e) => s + e.amount, 0);

  const openAdd = () => {
    setForm(defaultForm); setEditTarget(null);
    setReceipt(null); setReceiptPreview(null); setErrors([]);
    setShowForm(true);
  };

  const openEdit = (e) => {
    setForm({
      amount: e.amount, category: e.category,
      description: e.description || '', date: e.date,
      is_recurring: !!e.is_recurring, recurring_interval: e.recurring_interval || 'monthly',
    });
    setEditTarget(e); setReceipt(null); setReceiptPreview(null); setErrors([]);
    setShowForm(true);
  };

  const handleFile = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    setReceipt(f);
    setReceiptPreview(URL.createObjectURL(f));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true); setErrors([]);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      if (receipt) fd.append('receipt', receipt);
      const cfg = { headers: { 'Content-Type': 'multipart/form-data' } };

      if (editTarget) {
        await api.put(`/expenses/${editTarget.id}`, fd, cfg);
        toast.success('Expense updated');
      } else {
        await api.post('/expenses', fd, cfg);
        toast.success('Expense added');
      }
      setShowForm(false);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this expense?')) return;
    try { await api.delete(`/expenses/${id}`); toast.success('Deleted'); load(); }
    catch (err) { toast.error(err.message); }
  };

  const handleExport = () => {
    window.open(`/api/expenses/export?from=${filter.from}&to=${filter.to}`, '_blank');
  };

  return (
    <div className="fade-up" style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: '2rem' }}>Expenses</h1>
          <p style={{ marginTop: 4 }}>Track and manage your spending</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn btn-secondary btn-sm" onClick={handleExport}>⬇ Export CSV</button>
          <button className="btn btn-primary" onClick={openAdd}>+ Add Expense</button>
        </div>
      </div>

      {/* Filters */}
      <div className="card" style={{ padding: '16px 20px' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, alignItems: 'flex-end' }}>
          <div className="form-group" style={{ flex: '1 1 140px' }}>
            <label className="form-label">From</label>
            <input className="form-input" type="date" value={filter.from}
              onChange={e => setFilter(f => ({ ...f, from: e.target.value }))} />
          </div>
          <div className="form-group" style={{ flex: '1 1 140px' }}>
            <label className="form-label">To</label>
            <input className="form-input" type="date" value={filter.to}
              onChange={e => setFilter(f => ({ ...f, to: e.target.value }))} />
          </div>
          <div className="form-group" style={{ flex: '1 1 140px' }}>
            <label className="form-label">Category</label>
            <select className="form-select" value={filter.category}
              onChange={e => setFilter(f => ({ ...f, category: e.target.value }))}>
              <option value="">All Categories</option>
              {CATEGORIES.map(c => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div style={{ paddingBottom: 2 }}>
            <div style={{ fontSize: '11px', color: 'var(--text3)', marginBottom: 3, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              {expenses.length} records
            </div>
            <div style={{ fontFamily: 'var(--font-head)', fontWeight: 800, fontSize: '1.3rem' }}>
              {formatCurrency(total)}
            </div>
          </div>
        </div>
      </div>

      {/* Expense Table */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 48 }}><div className="spinner" /></div>
        ) : expenses.length === 0 ? (
          <div style={{ padding: 48, textAlign: 'center', color: 'var(--text3)' }}>
            No expenses found for the selected period.
          </div>
        ) : (
          <>
            <div style={{ overflowX: 'auto' }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Description</th>
                    <th>Category</th>
                    <th>Date</th>
                    <th>Receipt</th>
                    <th style={{ textAlign: 'right' }}>Amount</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {paginated.map(e => (
                    <tr key={e.id}>
                      <td style={{ color: 'var(--text)', maxWidth: 200 }}>
                        <span style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {e.description || <span style={{ color: 'var(--text3)' }}>—</span>}
                        </span>
                        {e.is_recurring ? (
                          <span style={{ fontSize: '11px', color: 'var(--accent2)', fontWeight: 600 }}>
                            ↻ {e.recurring_interval}
                          </span>
                        ) : null}
                      </td>
                      <td><span className={`cat-chip cat-${e.category}`}>{e.category}</span></td>
                      <td style={{ color: 'var(--text2)', fontSize: '13px', whiteSpace: 'nowrap' }}>
                        {formatDate(e.date)}
                      </td>
                      <td>
                        {e.receipt_path ? (
                          <button
                            className="btn btn-ghost btn-sm"
                            style={{ padding: '4px 8px', fontSize: '12px' }}
                            onClick={() => setViewReceipt(e.receipt_path)}
                          >
                            🧾 View
                          </button>
                        ) : (
                          <span style={{ color: 'var(--text3)', fontSize: '12px' }}>—</span>
                        )}
                      </td>
                      <td style={{ textAlign: 'right', fontWeight: 700, fontFamily: 'var(--font-head)', whiteSpace: 'nowrap' }}>
                        {formatCurrency(e.amount)}
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                          <button className="btn btn-ghost btn-sm" onClick={() => openEdit(e)}>✏</button>
                          <button className="btn btn-danger btn-sm" onClick={() => handleDelete(e.id)}>✕</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="pagination">
                <button className="page-btn" onClick={() => setPage(1)} disabled={page === 1}>«</button>
                <button className="page-btn" onClick={() => setPage(p => p - 1)} disabled={page === 1}>‹</button>

                {Array.from({ length: totalPages }, (_, i) => i + 1)
                  .filter(p => p === 1 || p === totalPages || Math.abs(p - page) <= 1)
                  .reduce((acc, p, i, arr) => {
                    if (i > 0 && p - arr[i - 1] > 1) acc.push('...');
                    acc.push(p);
                    return acc;
                  }, [])
                  .map((p, i) =>
                    p === '...' ? (
                      <span key={`dots-${i}`} style={{ color: 'var(--text3)', padding: '0 4px' }}>…</span>
                    ) : (
                      <button key={p} className={`page-btn${p === page ? ' active' : ''}`} onClick={() => setPage(p)}>{p}</button>
                    )
                  )
                }

                <button className="page-btn" onClick={() => setPage(p => p + 1)} disabled={page === totalPages}>›</button>
                <button className="page-btn" onClick={() => setPage(totalPages)} disabled={page === totalPages}>»</button>
                <span style={{ fontSize: '12px', color: 'var(--text3)', marginLeft: 6 }}>
                  {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, expenses.length)} of {expenses.length}
                </span>
              </div>
            )}
          </>
        )}
      </div>

      {/* Add / Edit Modal */}
      {showForm && (
        <div
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)', zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}
          onClick={e => { if (e.target === e.currentTarget) setShowForm(false); }}
        >
          <div className="card fade-up" style={{ width: '100%', maxWidth: 500, maxHeight: '92vh', overflowY: 'auto' }}>
            <h3 style={{ marginBottom: 20 }}>{editTarget ? 'Edit Expense' : 'Add Expense'}</h3>
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                <div className="form-group">
                  <label className="form-label">Amount (R)</label>
                  <input className="form-input" type="number" step="0.01" min="0.01" placeholder="0.00"
                    value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Category</label>
                  <select className="form-select" value={form.category}
                    onChange={e => setForm(f => ({ ...f, category: e.target.value }))}>
                    {CATEGORIES.map(c => <option key={c}>{c}</option>)}
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Description</label>
                <input className="form-input" type="text" placeholder="What did you spend on?"
                  value={form.description} maxLength={255}
                  onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
              </div>

              <div className="form-group">
                <label className="form-label">Date</label>
                <input className="form-input" type="date" value={form.date}
                  onChange={e => setForm(f => ({ ...f, date: e.target.value }))} required />
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <input type="checkbox" id="recurring" checked={form.is_recurring}
                  onChange={e => setForm(f => ({ ...f, is_recurring: e.target.checked }))} />
                <label htmlFor="recurring" style={{ fontSize: '14px', color: 'var(--text2)', cursor: 'pointer' }}>
                  Recurring expense
                </label>
              </div>

              {form.is_recurring && (
                <div className="form-group">
                  <label className="form-label">Interval</label>
                  <select className="form-select" value={form.recurring_interval}
                    onChange={e => setForm(f => ({ ...f, recurring_interval: e.target.value }))}>
                    <option value="monthly">Monthly</option>
                    <option value="weekly">Weekly</option>
                  </select>
                </div>
              )}

              <div className="form-group">
                <label className="form-label">Receipt Photo (optional)</label>
                <input ref={fileRef} type="file" accept="image/*" onChange={handleFile} style={{ display: 'none' }} />
                <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => fileRef.current.click()}>
                    📎 Choose File
                  </button>
                  {receipt && <span style={{ fontSize: '13px', color: 'var(--text2)' }}>{receipt.name}</span>}
                  {editTarget?.receipt_path && !receipt && (
                    <span style={{ fontSize: '13px', color: 'var(--green)' }}>✓ Receipt attached</span>
                  )}
                </div>
                {receiptPreview && (
                  <img src={receiptPreview} alt="preview"
                    style={{ marginTop: 10, maxHeight: 120, borderRadius: 8, border: '1px solid var(--border)' }} />
                )}
              </div>

              {errors.length > 0 && (
                <div style={{ background: 'rgba(255,77,106,0.1)', border: '1px solid rgba(255,77,106,0.3)', borderRadius: 8, padding: 12 }}>
                  {errors.map((e, i) => <div key={i} style={{ fontSize: '13px', color: 'var(--red)' }}>• {e.msg || e}</div>)}
                </div>
              )}

              <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 4 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowForm(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? <span className="spinner" style={{ width: 16, height: 16 }} /> : (editTarget ? 'Update' : 'Add Expense')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Receipt Viewer Modal */}
      {viewReceipt && (
        <div
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.88)', zIndex: 300, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}
          onClick={() => setViewReceipt(null)}
        >
          <div onClick={e => e.stopPropagation()}
            style={{ maxWidth: 600, maxHeight: '90vh', background: 'var(--surface)', borderRadius: 'var(--radius-lg)', overflow: 'hidden', border: '1px solid var(--border)' }}>
            <div style={{ padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)' }}>
              <h4>Receipt</h4>
              <button className="btn btn-ghost btn-sm" onClick={() => setViewReceipt(null)}>✕</button>
            </div>
            <img src={viewReceipt} alt="receipt"
              style={{ display: 'block', maxWidth: '100%', maxHeight: '80vh', objectFit: 'contain' }} />
          </div>
        </div>
      )}
    </div>
  );
}
