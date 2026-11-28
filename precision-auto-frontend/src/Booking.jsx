import { useState } from 'react';
import { useNavigate, Link, Navigate } from 'react-router-dom';
import { useAuth } from './context/useAuth';
import { bookingApi } from './services/api';
import './Booking.css';
import { isStaffRole } from './utils/roles';

export default function Booking() {
  const { user } = useAuth();
  const navigate = useNavigate();

  // Tomorrow as default date in YYYY-MM-DD format
  const todayStr = new Date().toISOString().split('T')[0];

  const [formData, setFormData] = useState({
    customerName: user?.username || '',
    vehicleNumber: '',
    serviceType: 'General Service',
    appointmentDate: todayStr,
    startTime: '10:00',
    endTime: '12:00',
    bayNumber: 'BAY-1',
  });

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Staff accounts manage service operations rather than customer bookings.
  if (isStaffRole(user?.role)) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    // Validation
    if (formData.startTime >= formData.endTime) {
      setError('End time must be after start time.');
      return;
    }

    setSubmitting(true);

    try {
      // Backend expects LocalTime formatted as HH:mm:ss or HH:mm
      const payload = {
        customerName: formData.customerName.trim(),
        vehicleNumber: formData.vehicleNumber.trim().toUpperCase(),
        serviceType: formData.serviceType,
        appointmentDate: formData.appointmentDate,
        startTime: formData.startTime.length === 5 ? `${formData.startTime}:00` : formData.startTime,
        endTime: formData.endTime.length === 5 ? `${formData.endTime}:00` : formData.endTime,
        bayNumber: formData.bayNumber,
      };

      await bookingApi.create(payload);
      setSuccess('Service appointment booked successfully! Redirecting to your bookings...');

      setTimeout(() => {
        navigate('/bookings');
      }, 1200);
    } catch (err) {
      console.error('Booking submission error:', err);
      if (err.response?.status === 409) {
        setError(`Conflict: Service bay ${formData.bayNumber} is already booked for this time window. Please choose another bay or adjust your scheduled hours.`);
      } else if (err.response?.data) {
        const d = err.response.data;
        setError(typeof d === 'string' ? d : d.message || 'Failed to create booking.');
      } else {
        setError('Cannot connect to Booking Service via API Gateway. Please check your network.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="booking-page">
      <div className="booking-header-bar">
        <div className="booking-title-area">
          <span>Vehicle Service Scheduling</span>
          <h1>Schedule Your Service Appointment</h1>
          <p>Select your vehicle, maintenance type, preferred bay, and appointment time slot.</p>
        </div>
        <Link to="/bookings" className="btn btn-secondary btn-sm">
          ← View Existing Bookings
        </Link>
      </div>

      <div className="booking-grid">
        {/* Form Card */}
        <div className="booking-form-card">
          {error && (
            <div className="error-banner" style={{ marginBottom: 24 }}>
              <div className="error-banner-content">
                <span>⚠️</span>
                <span>{error}</span>
              </div>
            </div>
          )}

          {success && (
            <div className="badge badge-completed" style={{ padding: '12px 16px', fontSize: '0.9rem', marginBottom: 24, width: '100%', borderRadius: 8 }}>
              <span>✓</span> {success}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            {/* Service & Vehicle Details */}
            <div className="form-section-title">
              <span>🚗</span> Vehicle &amp; Customer Information
            </div>

            <div className="form-row-2">
              <div className="booking-form-group">
                <label htmlFor="customerName">Customer Name *</label>
                <input
                  id="customerName"
                  name="customerName"
                  className="booking-input"
                  type="text"
                  placeholder="e.g. John Doe"
                  value={formData.customerName}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="booking-form-group">
                <label htmlFor="vehicleNumber">Vehicle Registration Number *</label>
                <input
                  id="vehicleNumber"
                  name="vehicleNumber"
                  className="booking-input mono"
                  type="text"
                  placeholder="e.g. AP39XY7890"
                  value={formData.vehicleNumber}
                  onChange={handleChange}
                  required
                  style={{ textTransform: 'uppercase' }}
                />
              </div>
            </div>

            <div className="booking-form-group">
              <label htmlFor="serviceType">Maintenance / Service Package *</label>
              <select
                id="serviceType"
                name="serviceType"
                className="booking-select"
                value={formData.serviceType}
                onChange={handleChange}
                required
              >
                <option value="General Service">General Service (Inspection &amp; Diagnostics)</option>
                <option value="Full Periodic Maintenance">Full Periodic Maintenance (Comprehensive)</option>
                <option value="Engine Oil & Filter Change">Engine Oil &amp; Filter Change</option>
                <option value="Brake System Overhaul">Brake System Overhaul &amp; Pad Replacement</option>
                <option value="Transmission & Clutch Care">Transmission &amp; Clutch Care</option>
                <option value="Wheel Alignment & Balancing">Wheel Alignment &amp; Dynamic Balancing</option>
                <option value="AC Servicing & Gas Refill">AC Servicing &amp; Refrigerant Refill</option>
                <option value="Electrical & Battery Diagnostics">Electrical &amp; Battery Diagnostics</option>
              </select>
            </div>

            {/* Scheduling & Bay Assignment */}
            <div className="form-section-title" style={{ marginTop: 24 }}>
              <span>⏱️</span> Schedule &amp; Service Bay
            </div>

            <div className="form-row-2">
              <div className="booking-form-group">
                <label htmlFor="appointmentDate">Appointment Date *</label>
                <input
                  id="appointmentDate"
                  name="appointmentDate"
                  className="booking-input"
                  type="date"
                  min={todayStr}
                  value={formData.appointmentDate}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="booking-form-group">
                <label htmlFor="bayNumber">Assigned Service Bay *</label>
                <select
                  id="bayNumber"
                  name="bayNumber"
                  className="booking-select mono"
                  value={formData.bayNumber}
                  onChange={handleChange}
                  required
                >
                  <option value="BAY-1">BAY-1 (Express Inspection Bay)</option>
                  <option value="BAY-2">BAY-2 (Mechanical Repair Bay)</option>
                  <option value="BAY-3">BAY-3 (Diagnostics &amp; Electrical Bay)</option>
                  <option value="BAY-4">BAY-4 (Heavy Overhaul Bay)</option>
                </select>
              </div>
            </div>

            <div className="form-row-2">
              <div className="booking-form-group">
                <label htmlFor="startTime">Start Time *</label>
                <input
                  id="startTime"
                  name="startTime"
                  className="booking-input mono"
                  type="time"
                  value={formData.startTime}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="booking-form-group">
                <label htmlFor="endTime">End Time *</label>
                <input
                  id="endTime"
                  name="endTime"
                  className="booking-input mono"
                  type="time"
                  value={formData.endTime}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="booking-form-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => navigate('/dashboard')}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={submitting}
              >
                {submitting ? 'Confirming with Bay System…' : 'Confirm Service Booking →'}
              </button>
            </div>
          </form>
        </div>

        {/* Live Interactive Summary Card */}
        <aside className="booking-summary-card">
          <div className="summary-header">
            <div className="summary-icon">🔧</div>
            <div>
              <h3>Booking Summary</h3>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Real-time schedule review</p>
            </div>
          </div>

          <p className="summary-intro">
            Your appointment will be reserved immediately upon confirmation.
          </p>

          <div className="summary-divider" />

          <div className="summary-row">
            <span className="summary-label">Customer</span>
            <span className="summary-value">{formData.customerName || '—'}</span>
          </div>

          <div className="summary-row">
            <span className="summary-label">Vehicle Plate</span>
            <span className="summary-value mono">
              {formData.vehicleNumber.toUpperCase() || 'Not specified'}
            </span>
          </div>

          <div className="summary-row">
            <span className="summary-label">Service</span>
            <span className="summary-value" style={{ maxWidth: '180px', textAlign: 'right' }}>
              {formData.serviceType}
            </span>
          </div>

          <div className="summary-row">
            <span className="summary-label">Bay Number</span>
            <span className="summary-value mono" style={{ color: 'var(--accent-primary)' }}>
              {formData.bayNumber}
            </span>
          </div>

          <div className="summary-row">
            <span className="summary-label">Date</span>
            <span className="summary-value">{formData.appointmentDate || '—'}</span>
          </div>

          <div className="summary-row">
            <span className="summary-label">Time Window</span>
            <span className="summary-value mono">
              {formData.startTime} – {formData.endTime}
            </span>
          </div>

          <div className="summary-tip">
            <span>💡</span>
            <span>All appointments include a multi-point digital diagnostic report.</span>
          </div>
        </aside>
      </div>
    </div>
  );
}