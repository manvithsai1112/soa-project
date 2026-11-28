import { useState, useEffect, useCallback } from 'react';
import { recordApi } from '../services/api';
import { useAuth } from '../context/useAuth';
import { LoadingSpinner, ErrorBanner, EmptyState, StatusBadge, Modal } from '../components/CommonUI';
import './ServiceHistory.css';
import { isStaffRole } from '../utils/roles';

export default function ServiceHistory() {
  const { user } = useAuth();
  const isTechnician = isStaffRole(user?.role);
  const isAdmin = user?.role === 'ADMIN';
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [selectedVehicle, setSelectedVehicle] = useState('ALL');

  // Modals
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState('');

  // Form data for new record
  const todayStr = new Date().toISOString().split('T')[0];
  const [newRecord, setNewRecord] = useState({
    vehicleNumber: '',
    customerName: user?.username || '',
    serviceType: 'General Service',
    serviceDate: todayStr,
    technicianName: user?.role === 'TECHNICIAN' ? user.username : 'Master Tech Alex',
    serviceDescription: '',
    status: 'COMPLETED',
  });

  const fetchRecords = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await recordApi.getAll();
      setRecords(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to load service records:', err);
      setError('Unable to load vehicle service records from Service Record microservice.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let ignore = false;
    recordApi.getAll()
      .then((data) => {
        if (!ignore) {
          setRecords(Array.isArray(data) ? data : []);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!ignore) {
          console.error('Failed to load service records:', err);
          setError('Unable to load vehicle service records from Service Record microservice.');
          setLoading(false);
        }
      });

    return () => {
      ignore = true;
    };
  }, []);

  const handleCreateRecord = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await recordApi.create({
        ...newRecord,
        vehicleNumber: newRecord.vehicleNumber.trim().toUpperCase(),
        customerName: newRecord.customerName.trim(),
        technicianName: newRecord.technicianName.trim(),
        serviceDescription: newRecord.serviceDescription.trim(),
      });
      setIsAddModalOpen(false);
      setToast('Service record logged successfully!');
      // Reset form
      setNewRecord({
        vehicleNumber: '',
        customerName: user?.username || '',
        serviceType: 'General Service',
        serviceDate: todayStr,
        technicianName: user?.role === 'TECHNICIAN' ? user.username : 'Master Tech Alex',
        serviceDescription: '',
        status: 'COMPLETED',
      });
      await fetchRecords();
    } catch (err) {
      console.error('Create record failed:', err);
      alert('Failed to log service record: ' + (err.response?.data || err.message));
    } finally {
      setSubmitting(false);
      setTimeout(() => setToast(''), 4000);
    }
  };

  const handleDeleteRecord = async (id) => {
    if (!window.confirm(`Delete service record #${id}?`)) return;
    try {
      await recordApi.delete(id);
      setToast(`Service record #${id} removed.`);
      await fetchRecords();
    } catch (err) {
      alert('Delete failed: ' + (err.response?.data || err.message));
    }
  };

  const vehicles = Array.from(
    new Set(records.map((r) => r.vehicleNumber).filter(Boolean))
  );

  const filteredRecords = records.filter((r) => {
    if (selectedVehicle !== 'ALL' && r.vehicleNumber !== selectedVehicle) {
      return false;
    }
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      r.vehicleNumber?.toLowerCase().includes(q) ||
      r.customerName?.toLowerCase().includes(q) ||
      r.serviceType?.toLowerCase().includes(q) ||
      r.technicianName?.toLowerCase().includes(q) ||
      r.serviceDescription?.toLowerCase().includes(q)
    );
  });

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
    <div className="history-page">
      <div className="history-topbar">
        <div className="history-title-area">
          <h1>Vehicle Service History</h1>
          <p>Detailed maintenance logs, certified technician work notes, and vehicle histories.</p>
        </div>
       {isTechnician && (
  <button
    className="btn btn-primary"
    onClick={() => setIsAddModalOpen(true)}
  >
    + Log Service Record
  </button>
)}
      </div>

      {toast && (
        <div className="badge badge-completed" style={{ padding: '12px 18px', fontSize: '0.9rem', width: '100%', borderRadius: 8 }}>
          <span>✓</span> {toast}
        </div>
      )}

      {error && <ErrorBanner message={error} onRetry={fetchRecords} />}

      <div className="history-panel">
        <div className="history-controls">
          <div className="search-box" style={{ maxWidth: 400 }}>
            <span className="search-icon">🔍</span>
            <input
              className="search-input"
              type="text"
              placeholder="Search by vehicle plate, technician, description..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <span className="history-count-tag">
            Showing {filteredRecords.length} of {records.length} records
          </span>
        </div>

        {vehicles.length > 1 && (
          <div className="vehicle-filter-bar">
            <button
              type="button"
              className={`vehicle-filter-pill ${selectedVehicle === 'ALL' ? 'active' : ''}`}
              onClick={() => setSelectedVehicle('ALL')}
            >
              All Vehicles ({records.length})
            </button>
            {vehicles.map((plate) => (
              <button
                key={plate}
                type="button"
                className={`vehicle-filter-pill mono ${selectedVehicle === plate ? 'active' : ''}`}
                onClick={() => setSelectedVehicle(plate)}
              >
                {plate} ({records.filter((r) => r.vehicleNumber === plate).length})
              </button>
            ))}
          </div>
        )}

        {loading ? (
          <LoadingSpinner message="Retrieving vehicle service histories from Service Record service..." />
        ) : filteredRecords.length === 0 ? (
  isTechnician ? (
    <EmptyState
      icon="🔧"
      title="No Service Records Found"
      description={
        search
          ? 'No maintenance records match your search filter.'
          : 'No vehicle service records have been logged yet.'
      }
      actionText="+ Log First Service Record"
      onAction={() => setIsAddModalOpen(true)}
    />
  ) : (
    <EmptyState
      icon="🔧"
      title="No Service Records Found"
      description={
        search
          ? 'No maintenance records match your search filter.'
          : 'No vehicle service records are available yet.'
      }
    />
  )
        ) : (
          <div className="history-grid">
            {filteredRecords.map((r) => (
              <div key={r.id} className="history-card">
                <div className="history-card-top">
                  <div className="history-vehicle">
                    <span className="history-plate">{r.vehicleNumber || 'NO PLATE'}</span>
                    <span className="history-cust">Owner: {r.customerName || '—'}</span>
                  </div>
                  <StatusBadge status={r.status || 'COMPLETED'} />
                </div>

                <div className="history-service-badge">
                  <span>⚙️</span> {r.serviceType || 'General Service'}
                </div>

                <div className="history-description-box">
                  {r.serviceDescription || 'Routine vehicle health inspection and component checks performed.'}
                </div>

                <div className="history-meta-row">
                  <div>
                    <span>Serviced On: </span>
                    <strong style={{ color: 'var(--text-primary)' }}>{formatDate(r.serviceDate)}</strong>
                  </div>
                  <div className="tech-info">
                    <span>👨‍🔧</span>
                    <span>{r.technicianName || 'PrecisionAuto Tech'}</span>
                  </div>
                </div>

                {r.nextRecommendedServiceDate && (
                  <div className="history-next-service">
                    Next Recommended: <strong>{formatDate(r.nextRecommendedServiceDate)}</strong>
                  </div>
                )}

                <div className="history-card-footer">
                  <span className="booking-id-tag">REC #{r.id}</span>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button
                      className="btn btn-sm btn-secondary"
                      onClick={() => setSelectedRecord(r)}
                    >
                      View Notes
                    </button>
                   {isAdmin && (
  <button
    className="btn btn-sm btn-danger"
    onClick={() => handleDeleteRecord(r.id)}
    title="Delete this record"
  >
    Delete
  </button>
)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Record Inspection Notes Modal */}
      <Modal
        isOpen={!!selectedRecord}
        title={`Service Record #${selectedRecord?.id} - ${selectedRecord?.vehicleNumber}`}
        onClose={() => setSelectedRecord(null)}
        footer={
          <button className="btn btn-secondary btn-sm" onClick={() => setSelectedRecord(null)}>
            Close
          </button>
        }
      >
        {selectedRecord && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
              <div>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Vehicle Plate</span>
                <p className="mono" style={{ fontSize: '1.1rem', fontWeight: 700, color: 'white' }}>
                  {selectedRecord.vehicleNumber}
                </p>
              </div>
              <div>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Customer Name</span>
                <p style={{ color: 'white', fontWeight: 500 }}>{selectedRecord.customerName}</p>
              </div>
              <div>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Service Category</span>
                <p style={{ color: 'white', fontWeight: 500 }}>{selectedRecord.serviceType}</p>
              </div>
              <div>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Service Date</span>
                <p style={{ color: 'white', fontWeight: 500 }}>{formatDate(selectedRecord.serviceDate)}</p>
              </div>
              <div>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Assigned Technician</span>
                <p style={{ color: 'white', fontWeight: 500 }}>{selectedRecord.technicianName}</p>
              </div>
              <div>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Status</span>
                <div><StatusBadge status={selectedRecord.status || 'COMPLETED'} /></div>
              </div>
            </div>

            <div style={{ marginTop: 8 }}>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block', marginBottom: 6 }}>
                Technician Inspection Notes &amp; Work Description
              </span>
              <div style={{
                background: 'rgba(0,0,0,0.3)',
                padding: 16,
                borderRadius: 8,
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-secondary)',
                lineHeight: 1.6,
                fontSize: '0.9rem'
              }}>
                {selectedRecord.serviceDescription || 'Routine maintenance performed in accordance with manufacturer specifications.'}
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Add New Service Record Modal */}
      <Modal
        isOpen={isAddModalOpen}
        title="Log Vehicle Service Record"
        onClose={() => setIsAddModalOpen(false)}
      >
        <form onSubmit={handleCreateRecord} className="record-form-grid">
          <div className="booking-form-group">
            <label htmlFor="recVehicle">Vehicle Registration Number *</label>
            <input
              id="recVehicle"
              className="booking-input mono"
              placeholder="e.g. AP39XY7890"
              value={newRecord.vehicleNumber}
              onChange={(e) => setNewRecord({ ...newRecord, vehicleNumber: e.target.value })}
              required
            />
          </div>

          <div className="booking-form-group">
            <label htmlFor="recCustomer">Customer Name *</label>
            <input
              id="recCustomer"
              className="booking-input"
              placeholder="e.g. John Doe"
              value={newRecord.customerName}
              onChange={(e) => setNewRecord({ ...newRecord, customerName: e.target.value })}
              required
            />
          </div>

          <div className="booking-form-group">
            <label htmlFor="recService">Service Type *</label>
            <select
              id="recService"
              className="booking-select"
              value={newRecord.serviceType}
              onChange={(e) => setNewRecord({ ...newRecord, serviceType: e.target.value })}
            >
              <option value="General Service">General Service</option>
              <option value="Full Periodic Maintenance">Full Periodic Maintenance</option>
              <option value="Engine Oil & Filter Change">Engine Oil & Filter Change</option>
              <option value="Brake System Overhaul">Brake System Overhaul</option>
              <option value="Transmission & Clutch Care">Transmission & Clutch Care</option>
              <option value="Wheel Alignment & Balancing">Wheel Alignment & Balancing</option>
              <option value="AC Servicing & Gas Refill">AC Servicing & Gas Refill</option>
              <option value="Electrical & Battery Diagnostics">Electrical & Battery Diagnostics</option>
            </select>
          </div>

          <div className="form-row-2">
            <div className="booking-form-group">
              <label htmlFor="recDate">Service Date *</label>
              <input
                id="recDate"
                type="date"
                className="booking-input"
                value={newRecord.serviceDate}
                onChange={(e) => setNewRecord({ ...newRecord, serviceDate: e.target.value })}
                required
              />
            </div>

            <div className="booking-form-group">
              <label htmlFor="recTech">Technician Name *</label>
              <input
                id="recTech"
                className="booking-input"
                placeholder="e.g. Master Tech Alex"
                value={newRecord.technicianName}
                onChange={(e) => setNewRecord({ ...newRecord, technicianName: e.target.value })}
                required
              />
            </div>
          </div>

          <div className="booking-form-group">
            <label htmlFor="recDesc">Service Description &amp; Technician Notes *</label>
            <textarea
              id="recDesc"
              className="booking-input"
              rows={3}
              placeholder="Detail replacement parts, oil grade, brake pad thickness, test results..."
              value={newRecord.serviceDescription}
              onChange={(e) => setNewRecord({ ...newRecord, serviceDescription: e.target.value })}
              required
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12, marginTop: 8 }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setIsAddModalOpen(false)}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary btn-sm"
              disabled={submitting}
            >
              {submitting ? 'Saving Record…' : 'Save Service Record'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
