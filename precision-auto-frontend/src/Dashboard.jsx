import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from './context/useAuth';
import { bookingApi, recordApi, billingApi } from './services/api';
import { LoadingSpinner, ErrorBanner, StatCard, StatusBadge, EmptyState } from './components/CommonUI';
import './Dashboard.css';
import { isStaffRole } from './utils/roles';

export default function Dashboard() {
  const { user } = useAuth();
  const isTechnician = isStaffRole(user?.role);
  const isAdmin = user?.role === 'ADMIN';

  const [bookings, setBookings] = useState([]);
  const [records, setRecords] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const visibleBookings = isTechnician
  ? bookings
  : bookings.filter(
      (b) => b.customerName === user?.username
    );

const visibleRecords = isTechnician
  ? records
  : records.filter(
      (r) => r.customerName === user?.username
    );

const visibleInvoices = isTechnician
  ? invoices
  : invoices.filter(
      (i) => i.customerName === user?.username
    );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedVehicle, setSelectedVehicle] = useState('ALL');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');

    const [bRes, rRes, iRes] = await Promise.allSettled([
      bookingApi.getAll(),
      recordApi.getAll(),
      billingApi.getAll(),
    ]);

    if (bRes.status === 'fulfilled') {
      setBookings(Array.isArray(bRes.value) ? bRes.value : []);
    }
    if (rRes.status === 'fulfilled') {
      setRecords(Array.isArray(rRes.value) ? rRes.value : []);
    }
    if (iRes.status === 'fulfilled') {
      setInvoices(Array.isArray(iRes.value) ? iRes.value : []);
    }

    const failed = [bRes, rRes, iRes].filter((x) => x.status === 'rejected');
    if (failed.length === 3) {
      setError('Unable to reach PrecisionAuto microservices via API Gateway.');
    } else if (failed.length > 0) {
      setError(`${failed.length} backend services currently unavailable. Showing available data.`);
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    let ignore = false;
    Promise.allSettled([
      bookingApi.getAll(),
      recordApi.getAll(),
      billingApi.getAll(),
    ]).then(([bRes, rRes, iRes]) => {
      if (ignore) return;
      if (bRes.status === 'fulfilled') {
        setBookings(Array.isArray(bRes.value) ? bRes.value : []);
      }
      if (rRes.status === 'fulfilled') {
        setRecords(Array.isArray(rRes.value) ? rRes.value : []);
      }
      if (iRes.status === 'fulfilled') {
        setInvoices(Array.isArray(iRes.value) ? iRes.value : []);
      }

      const failed = [bRes, rRes, iRes].filter((x) => x.status === 'rejected');
      if (failed.length === 3) {
        setError('Unable to reach PrecisionAuto microservices via API Gateway.');
      } else if (failed.length > 0) {
        setError(`${failed.length} backend services currently unavailable. Showing available data.`);
      }
      setLoading(false);
    });

    return () => {
      ignore = true;
    };
  }, []);

  // Statistics calculation
  const activeBookings =
  visibleBookings.filter((b) => b.status === 'BOOKED').length;

const totalDue =
  visibleInvoices.reduce(
    (sum, inv) => sum + Number(inv.totalAmount || 0),
    0
  );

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
        year: 'numeric'
      });
    } catch {
      return dateStr;
    }
  };

  const sortedRecords = [...visibleRecords].sort((a, b) => {
    const dateDiff = String(b.serviceDate || '').localeCompare(String(a.serviceDate || ''));
    if (dateDiff !== 0) return dateDiff;
    return Number(b.id || 0) - Number(a.id || 0);
  });

  const customerVehicles = Array.from(
    new Set(sortedRecords.map((r) => r.vehicleNumber).filter(Boolean))
  );

  const activeVehicleFilter =
    selectedVehicle !== 'ALL' && !customerVehicles.includes(selectedVehicle)
      ? 'ALL'
      : selectedVehicle;

  const filteredHistoryRecords =
    activeVehicleFilter === 'ALL'
      ? sortedRecords
      : sortedRecords.filter((r) => r.vehicleNumber === activeVehicleFilter);

  const latestService = filteredHistoryRecords[0] || null;

  return (
    <div className="dashboard-page">
      {/* Welcome Banner */}
      <section className="welcome-section">
        <div className="welcome-info">
          <div className="welcome-tag">
            <span>●</span> PrecisionAuto Service Hub
          </div>
          <h1 className="welcome-title">
            {isAdmin ? 'Operations overview' : isTechnician ? 'Workshop dashboard' : `Welcome back, ${user?.username || 'Valued Customer'}`}
          </h1>
          <p className="welcome-subtitle">
            {isAdmin
              ? 'Monitor service activity and manage account access across PrecisionAuto Care.'
              : isTechnician
                ? 'Manage the service queue, log completed maintenance, and review generated billing.'
                : 'Manage your service schedule, vehicle maintenance history, and invoices in one place.'}
          </p>
        </div>
        <div className="welcome-actions">
          <button className="btn btn-secondary btn-sm" onClick={loadData} disabled={loading}>
            {loading ? 'Refreshing…' : '🔄 Refresh Data'}
          </button>
          <Link to="/book" className="btn btn-primary">
            ⚡ Book Service
          </Link>
        </div>
      </section>

      {error && <ErrorBanner message={error} onRetry={loadData} />}

      {/* Metrics Row */}
      <section className="stats-grid">
        <StatCard
          title="Active Bookings"
          value={activeBookings}
          icon="📅"
          subtext="Upcoming scheduled services"
        />
        <StatCard
          title="Service Records"
          value={visibleRecords.length}
          icon="🔧"
          subtext="Completed maintenance jobs"
        />
        <StatCard
          title="Total Invoices"
          value={visibleInvoices.length}
          icon="🧾"
          subtext="Generated service bills"
        />
        <StatCard
          title="Total Billed"
          value={formatCurrency(totalDue)}
          icon="💳"
          subtext="Service charges & 18% GST"
        />
      </section>

      {/* Quick Navigation Features */}
      <section className="feature-cards-grid">
        {!isTechnician && (
        <Link to="/book" className="feature-card">
          <div className="feature-card-icon">⚡</div>
          <h3>Book a Service</h3>
          <p>Reserve an available service bay with instant conflict detection and date/time selection.</p>
          <div className="feature-card-link">Schedule Service →</div>
        </Link>
        )}

        <Link to="/bookings" className="feature-card">
          <div className="feature-card-icon">📅</div>
          <h3>My Bookings</h3>
          <p>Review active service appointments, check assigned bays, and cancel when needed.</p>
          <div className="feature-card-link">View All Bookings →</div>
        </Link>

        <Link to="/records" className="feature-card">
          <div className="feature-card-icon">🔧</div>
          <h3>Service History</h3>
          <p>Access technician service logs, inspection details, and performed work notes.</p>
          <div className="feature-card-link">View History →</div>
        </Link>

        <Link to="/invoices" className="feature-card">
          <div className="feature-card-icon">🧾</div>
          <h3>Invoices &amp; Billing</h3>
          <p>Inspect transparent invoices with automated 18% tax breakdown and printable receipts.</p>
          <div className="feature-card-link">Manage Invoices →</div>
        </Link>
        {isAdmin && (
          <Link to="/admin/users" className="feature-card admin-feature-card">
            <div className="feature-card-icon">🛡️</div>
            <h3>User &amp; Role Management</h3>
            <p>Manage customer and staff accounts with server-enforced access control.</p>
            <div className="feature-card-link">Manage access →</div>
          </Link>
        )}
      </section>

      {loading ? (
        <LoadingSpinner message="Fetching dashboard records..." />
      ) : (
        <div className="dashboard-grid">
          {/* Recent Bookings Panel */}
          <section className="dashboard-panel">
            <div className="panel-header">
              <h3>Recent Bookings</h3>
              <Link to="/bookings" className="panel-view-all">
                View All ({visibleBookings.length})
              </Link>
            </div>

            {visibleBookings.length === 0 ? (
              <EmptyState
                icon="📅"
                title="No Bookings Found"
                description="You don't have any vehicle appointments booked yet."
                actionText="Book First Service"
                onAction={() => window.location.href = '/book'}
              />
            ) : (
              <div className="data-table-wrapper">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Vehicle</th>
                      <th>Service</th>
                      <th>Bay</th>
                      <th>Date</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleBookings.slice(0, 5).map((b) => (
                      <tr key={b.id}>
                        <td>
                          <span className="vehicle-pill">{b.vehicleNumber || '—'}</span>
                        </td>
                        <td>{b.serviceType || 'General Service'}</td>
                        <td className="mono">{b.bayNumber || 'BAY-1'}</td>
                        <td>{formatDate(b.appointmentDate)}</td>
                        <td>
                          <StatusBadge status={b.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Recent Invoices Panel */}
          <section className="dashboard-panel">
            <div className="panel-header">
              <h3>Recent Invoices</h3>
              <Link to="/invoices" className="panel-view-all">
                View All ({visibleInvoices.length})
              </Link>
            </div>

            {visibleInvoices.length === 0 ? (
              <EmptyState
                icon="🧾"
                title="No Invoices Yet"
                description="Invoices will appear here once services are completed and billed."
              />
            ) : (
              <div className="data-table-wrapper">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Invoice ID</th>
                      <th>Vehicle</th>
                      <th>Amount</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleInvoices.slice(0, 5).map((inv) => (
                      <tr key={inv.id}>
                        <td className="mono">#INV-{inv.id}</td>
                        <td>
                          <span className="vehicle-pill">{inv.vehicleNumber || '—'}</span>
                        </td>
                        <td className="mono" style={{ fontWeight: 600 }}>
                          {formatCurrency(inv.totalAmount)}
                        </td>
                        <td>
                          <StatusBadge status={inv.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      {!loading && (
        <section className="dashboard-panel service-history-dashboard-panel">
          <div className="panel-header">
            <div>
              <h3>Vehicle Service History</h3>
              <p className="panel-subtitle">
                {customerVehicles.length > 1
                  ? 'Select a vehicle to view its latest servicing and previous maintenance history.'
                  : 'Your latest vehicle servicing details and previous maintenance logs.'}
              </p>
            </div>
            <Link to="/records" className="panel-view-all">
              View All ({sortedRecords.length})
            </Link>
          </div>

          {customerVehicles.length > 1 && (
            <div className="dashboard-vehicle-tabs">
              <button
                type="button"
                className={`dashboard-vehicle-tab ${activeVehicleFilter === 'ALL' ? 'active' : ''}`}
                onClick={() => setSelectedVehicle('ALL')}
              >
                All Vehicles ({sortedRecords.length})
              </button>
              {customerVehicles.map((plate) => (
                <button
                  key={plate}
                  type="button"
                  className={`dashboard-vehicle-tab mono ${activeVehicleFilter === plate ? 'active' : ''}`}
                  onClick={() => setSelectedVehicle(plate)}
                >
                  {plate} ({sortedRecords.filter((r) => r.vehicleNumber === plate).length})
                </button>
              ))}
            </div>
          )}

          {filteredHistoryRecords.length === 0 ? (
            <EmptyState
              icon="🔧"
              title="No Completed Services Yet"
              description="Once a technician completes your vehicle servicing, your service history and technician notes will appear here."
            />
          ) : (
            <>
              {latestService && (
                <div className="latest-service-card">
                  <div className="latest-service-header">
                    <div className="latest-service-title">
                      <span className="latest-service-label">Last Completed Service</span>
                      <span className="vehicle-pill">{latestService.vehicleNumber || '—'}</span>
                    </div>
                    <StatusBadge status={latestService.status || 'COMPLETED'} />
                  </div>

                  <div className="latest-service-grid">
                    <div className="latest-service-item">
                      <span className="item-label">Last Servicing Date</span>
                      <span className="item-value">{formatDate(latestService.serviceDate)}</span>
                    </div>
                    <div className="latest-service-item">
                      <span className="item-label">Service Type</span>
                      <span className="item-value">{latestService.serviceType || 'General Service'}</span>
                    </div>
                    <div className="latest-service-item">
                      <span className="item-label">Technician Name</span>
                      <span className="item-value">{latestService.technicianName || 'PrecisionAuto Tech'}</span>
                    </div>
                    {latestService.nextRecommendedServiceDate && (
                      <div className="latest-service-item">
                        <span className="item-label">Next Recommended Service</span>
                        <span className="item-value highlight-date">
                          {formatDate(latestService.nextRecommendedServiceDate)}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="latest-service-description">
                    <span className="item-label">Service Description</span>
                    <p>{latestService.serviceDescription || 'Routine vehicle inspection and servicing completed.'}</p>
                  </div>
                </div>
              )}

              <div className="data-table-wrapper">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Vehicle</th>
                      <th>Service Date</th>
                      <th>Service Type</th>
                      <th>Technician</th>
                      <th>Description</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredHistoryRecords.map((rec) => (
                      <tr key={rec.id}>
                        <td>
                          <span className="vehicle-pill">{rec.vehicleNumber || '—'}</span>
                        </td>
                        <td>{formatDate(rec.serviceDate)}</td>
                        <td>{rec.serviceType || 'General Service'}</td>
                        <td>{rec.technicianName || 'PrecisionAuto Tech'}</td>
                        <td className="history-desc-cell">
                          {rec.serviceDescription || '—'}
                        </td>
                        <td>
                          <StatusBadge status={rec.status || 'COMPLETED'} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>
      )}
    </div>
  );
}
