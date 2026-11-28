import { useState, useEffect, useCallback } from 'react';
import { billingApi } from '../services/api';
import { useAuth } from '../context/useAuth';
import { LoadingSpinner, ErrorBanner, EmptyState, StatusBadge, StatCard, Modal } from '../components/CommonUI';
import './Invoices.css';
import { isStaffRole } from '../utils/roles';

export default function Invoices() {
  const { user } = useAuth();
  const isStaff = isStaffRole(user?.role);
  const isAdmin = user?.role === 'ADMIN';
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  // Modals
  const [receiptInvoice, setReceiptInvoice] = useState(null);
  const [isGenerateModalOpen, setIsGenerateModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState('');

  // New Invoice Form
  const [newBill, setNewBill] = useState({
    vehicleNumber: '',
    customerName: user?.username || '',
    serviceType: 'General Service',
    serviceCharge: 1500,
    serviceRecordId: 1,
  });

  const fetchInvoices = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await billingApi.getAll();
      setInvoices(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to load invoices:', err);
      setError('Unable to load service invoices from Billing microservice.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let ignore = false;
    billingApi.getAll()
      .then((data) => {
        if (!ignore) {
          setInvoices(Array.isArray(data) ? data : []);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!ignore) {
          console.error('Failed to load invoices:', err);
          setError('Unable to load service invoices from Billing microservice.');
          setLoading(false);
        }
      });

    return () => {
      ignore = true;
    };
  }, []);

  // Calculations
  const calculatedTax = (Number(newBill.serviceCharge || 0) * 0.18).toFixed(2);
  const calculatedTotal = (Number(newBill.serviceCharge || 0) + Number(calculatedTax)).toFixed(2);

  const totalBilled = invoices.reduce((s, inv) => s + Number(inv.totalAmount || 0), 0);
  const totalTax = invoices.reduce((s, inv) => s + Number(inv.tax || 0), 0);

  const handleCreateInvoice = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await billingApi.create({
        vehicleNumber: newBill.vehicleNumber.trim().toUpperCase(),
        customerName: newBill.customerName.trim(),
        serviceType: newBill.serviceType,
        serviceCharge: Number(newBill.serviceCharge),
        serviceRecordId: Number(newBill.serviceRecordId || 1),
      });

      setIsGenerateModalOpen(false);
      setToast('Invoice generated successfully with 18% GST calculation!');
      // Reset
      setNewBill({
        vehicleNumber: '',
        customerName: user?.username || '',
        serviceType: 'General Service',
        serviceCharge: 1500,
        serviceRecordId: 1,
      });
      await fetchInvoices();
    } catch (err) {
      console.error('Failed to generate invoice:', err);
      alert('Failed to generate invoice: ' + (err.response?.data || err.message));
    } finally {
      setSubmitting(false);
      setTimeout(() => setToast(''), 4000);
    }
  };

  const handleDeleteInvoice = async (id) => {
    if (!window.confirm(`Are you sure you want to delete invoice #INV-${id}?`)) return;
    try {
      await billingApi.delete(id);
      setToast(`Invoice #INV-${id} removed.`);
      await fetchInvoices();
    } catch (err) {
      alert('Failed to delete invoice: ' + (err.response?.data || err.message));
    }
  };

  const filteredInvoices = invoices.filter((inv) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      inv.vehicleNumber?.toLowerCase().includes(q) ||
      inv.customerName?.toLowerCase().includes(q) ||
      inv.serviceType?.toLowerCase().includes(q) ||
      String(inv.id).includes(q)
    );
  });

  const formatCurrency = (val) => {
    return `₹${Number(val || 0).toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    try {
      const d = new Date(dateStr);
      return isNaN(d.getTime()) ? dateStr : d.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="invoices-page">
      <div className="invoices-topbar">
        <div className="invoices-title-area">
          <h1>Invoices &amp; Service Billing</h1>
          <p>Transparent billing breakdowns, GST summaries, and itemized service receipts.</p>
        </div>
        {isStaff && (
          <button className="btn btn-primary" onClick={() => setIsGenerateModalOpen(true)}>
            + Generate New Invoice
          </button>
        )}
      </div>

      {toast && (
        <div className="badge badge-completed" style={{ padding: '12px 18px', fontSize: '0.9rem', width: '100%', borderRadius: 8 }}>
          <span>✓</span> {toast}
        </div>
      )}

      {error && <ErrorBanner message={error} onRetry={fetchInvoices} />}

      {/* Metrics Row */}
      <div className="stats-grid">
        <StatCard
          title="Total Billed"
          value={formatCurrency(totalBilled)}
          icon="💳"
          subtext="Net cumulative service charges"
        />
        <StatCard
          title="18% Tax Collected"
          value={formatCurrency(totalTax)}
          icon="🏛️"
          subtext="Automated GST compliance"
        />
        <StatCard
          title="Generated Invoices"
          value={invoices.length}
          icon="🧾"
          subtext="Completed billings"
        />
        <StatCard
          title="Average Ticket"
          value={formatCurrency(invoices.length ? totalBilled / invoices.length : 0)}
          icon="📈"
          subtext="Per vehicle service average"
        />
      </div>

      {/* Invoices List Panel */}
      <div className="invoices-panel">
        <div className="invoices-controls">
          <div className="search-box" style={{ maxWidth: 380 }}>
            <span className="search-icon">🔍</span>
            <input
              className="search-input"
              type="text"
              placeholder="Search by invoice #, plate, customer..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <span className="history-count-tag">
            Showing {filteredInvoices.length} of {invoices.length} invoices
          </span>
        </div>

        {loading ? (
          <LoadingSpinner message="Retrieving service invoices from Billing microservice..." />
        ) : filteredInvoices.length === 0 ? (
          <EmptyState
            icon="🧾"
            title="No Invoices Found"
            description={
              search
                ? 'No invoices match your filter criteria.'
                : 'No service invoices have been generated yet.'
            }
            actionText={isStaff ? '+ Generate First Invoice' : undefined}
            onAction={isStaff ? () => setIsGenerateModalOpen(true) : undefined}
          />
        ) : (
          <div className="data-table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Invoice ID</th>
                  <th>Vehicle Plate</th>
                  <th>Customer</th>
                  <th>Service Type</th>
                  <th style={{ textAlign: 'right' }}>Labor / Parts</th>
                  <th style={{ textAlign: 'right' }}>18% Tax</th>
                  <th style={{ textAlign: 'right' }}>Total Amount</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredInvoices.map((inv) => (
                  <tr key={inv.id}>
                    <td className="mono" style={{ color: 'var(--accent-primary)', fontWeight: 600 }}>
                      #INV-{inv.id}
                    </td>
                    <td>
                      <span className="vehicle-pill">{inv.vehicleNumber || '—'}</span>
                    </td>
                    <td>{inv.customerName || '—'}</td>
                    <td>{inv.serviceType || 'General Service'}</td>
                    <td className="mono" style={{ textAlign: 'right', color: 'var(--text-secondary)' }}>
                      {formatCurrency(inv.serviceCharge)}
                    </td>
                    <td className="mono" style={{ textAlign: 'right', color: 'var(--accent-amber)' }}>
                      {formatCurrency(inv.tax)}
                    </td>
                    <td className="mono" style={{ textAlign: 'right', fontWeight: 700, color: '#ffffff' }}>
                      {formatCurrency(inv.totalAmount)}
                    </td>
                    <td>{formatDate(inv.invoiceDate)}</td>
                    <td>
                      <StatusBadge status={inv.status || 'GENERATED'} />
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: 8 }}>
                        <button
                          className="btn btn-sm btn-secondary"
                          onClick={() => setReceiptInvoice(inv)}
                        >
                          Receipt
                        </button>
                        {isAdmin && (
                          <button
                            className="btn btn-sm btn-danger"
                            onClick={() => handleDeleteInvoice(inv.id)}
                            title="Delete invoice"
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Invoice Receipt Modal */}
      <Modal
        isOpen={!!receiptInvoice}
        title={`Tax Invoice Receipt #INV-${receiptInvoice?.id}`}
        onClose={() => setReceiptInvoice(null)}
        footer={
          <div style={{ display: 'flex', gap: 12 }}>
            <button className="btn btn-secondary btn-sm" onClick={() => setReceiptInvoice(null)}>
              Close
            </button>
            <button className="btn btn-primary btn-sm" onClick={() => window.print()}>
              🖨️ Print Receipt
            </button>
          </div>
        }
      >
        {receiptInvoice && (
          <div className="receipt-paper">
            <div className="receipt-header">
              <div className="receipt-brand">
                <h2>🚗 PrecisionAuto</h2>
                <span>Precision Vehicle Service &amp; Diagnostics</span>
                <span>GSTIN: 36AAACP1234F1Z5</span>
              </div>
              <div className="receipt-meta">
                <span className="inv-number">INVOICE #INV-{receiptInvoice.id}</span>
                <span>Date: {formatDate(receiptInvoice.invoiceDate)}</span>
                <div style={{ marginTop: 4 }}>
                  <StatusBadge status={receiptInvoice.status || 'GENERATED'} />
                </div>
              </div>
            </div>

            <div className="receipt-grid">
              <div className="receipt-field">
                <span className="receipt-field-label">Billed To</span>
                <span className="receipt-field-value">{receiptInvoice.customerName || 'Valued Customer'}</span>
              </div>
              <div className="receipt-field">
                <span className="receipt-field-label">Vehicle Registration</span>
                <span className="receipt-field-value mono">{receiptInvoice.vehicleNumber || '—'}</span>
              </div>
              <div className="receipt-field">
                <span className="receipt-field-label">Service Rendered</span>
                <span className="receipt-field-value">{receiptInvoice.serviceType}</span>
              </div>
              <div className="receipt-field">
                <span className="receipt-field-label">Record Reference</span>
                <span className="receipt-field-value mono">REC #{receiptInvoice.serviceRecordId || receiptInvoice.id}</span>
              </div>
              {receiptInvoice.technicianName && (
                <div className="receipt-field">
                  <span className="receipt-field-label">Servicing Technician</span>
                  <span className="receipt-field-value">{receiptInvoice.technicianName}</span>
                </div>
              )}
            </div>

            <table className="calc-table">
              <thead>
                <tr>
                  <th>Description</th>
                  <th className="num">Rate / Amount</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>
                    <strong>{receiptInvoice.serviceType}</strong>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      Complete multi-point diagnostic check, technician labor, and service supplies.
                    </div>
                  </td>
                  <td className="num">{formatCurrency(receiptInvoice.serviceCharge)}</td>
                </tr>
              </tbody>
            </table>

            <div className="calc-summary">
              <div className="calc-row">
                <span style={{ color: 'var(--text-muted)' }}>Subtotal (Taxable):</span>
                <span className="mono">{formatCurrency(receiptInvoice.serviceCharge)}</span>
              </div>
              <div className="calc-row">
                <span style={{ color: 'var(--text-muted)' }}>CGST + SGST (18%):</span>
                <span className="mono" style={{ color: 'var(--accent-amber)' }}>
                  {formatCurrency(receiptInvoice.tax)}
                </span>
              </div>
              <div className="calc-row total">
                <span>Total Amount Payable:</span>
                <span className="mono">{formatCurrency(receiptInvoice.totalAmount)}</span>
              </div>
            </div>

            <div className="receipt-footer-note">
              Thank you for trusting PrecisionAuto Care. All repairs backed by our 12-month / 15,000 km warranty.
            </div>
          </div>
        )}
      </Modal>

      {/* Generate Invoice Modal */}
      <Modal
        isOpen={isGenerateModalOpen}
        title="Generate Service Invoice"
        onClose={() => setIsGenerateModalOpen(false)}
      >
        <form onSubmit={handleCreateInvoice} className="record-form-grid">
          <div className="booking-form-group">
            <label htmlFor="invVehicle">Vehicle Registration Number *</label>
            <input
              id="invVehicle"
              className="booking-input mono"
              placeholder="e.g. AP39XY7890"
              value={newBill.vehicleNumber}
              onChange={(e) => setNewBill({ ...newBill, vehicleNumber: e.target.value })}
              required
            />
          </div>

          <div className="booking-form-group">
            <label htmlFor="invCustomer">Customer Name *</label>
            <input
              id="invCustomer"
              className="booking-input"
              placeholder="e.g. John Doe"
              value={newBill.customerName}
              onChange={(e) => setNewBill({ ...newBill, customerName: e.target.value })}
              required
            />
          </div>

          <div className="booking-form-group">
            <label htmlFor="invService">Service Package *</label>
            <select
              id="invService"
              className="booking-select"
              value={newBill.serviceType}
              onChange={(e) => setNewBill({ ...newBill, serviceType: e.target.value })}
            >
              <option value="General Service">General Service (Inspection &amp; Filter)</option>
              <option value="Full Periodic Maintenance">Full Periodic Maintenance</option>
              <option value="Engine Oil & Filter Change">Engine Oil &amp; Filter Change</option>
              <option value="Brake System Overhaul">Brake System Overhaul</option>
              <option value="Transmission & Clutch Care">Transmission &amp; Clutch Care</option>
              <option value="Wheel Alignment & Balancing">Wheel Alignment &amp; Balancing</option>
              <option value="AC Servicing & Gas Refill">AC Servicing &amp; Gas Refill</option>
              <option value="Electrical & Battery Diagnostics">Electrical &amp; Battery Diagnostics</option>
            </select>
          </div>

          <div className="booking-form-group">
            <label htmlFor="invCharge">Base Service Charge (₹) *</label>
            <input
              id="invCharge"
              type="number"
              min="100"
              step="50"
              className="booking-input mono"
              placeholder="e.g. 1500"
              value={newBill.serviceCharge}
              onChange={(e) => setNewBill({ ...newBill, serviceCharge: e.target.value })}
              required
            />
          </div>

          {/* Real-time tax preview */}
          <div style={{
            background: 'rgba(255,255,255,0.03)',
            padding: 16,
            borderRadius: 8,
            border: '1px solid var(--border-subtle)',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
            fontSize: '0.88rem'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-muted)' }}>Base Service:</span>
              <span className="mono">₹{Number(newBill.serviceCharge || 0).toFixed(2)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-muted)' }}>18% Standard GST:</span>
              <span className="mono" style={{ color: 'var(--accent-amber)' }}>₹{calculatedTax}</span>
            </div>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              borderTop: '1px solid var(--border-subtle)',
              paddingTop: 8,
              fontWeight: 700,
              color: 'white'
            }}>
              <span>Estimated Total:</span>
              <span className="mono" style={{ color: 'var(--accent-green)' }}>₹{calculatedTotal}</span>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12, marginTop: 8 }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setIsGenerateModalOpen(false)}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary btn-sm"
              disabled={submitting}
            >
              {submitting ? 'Generating Bill…' : 'Generate & Issue Invoice'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
