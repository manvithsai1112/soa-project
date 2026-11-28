import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { bookingApi } from '../services/api';
import { useAuth } from '../context/useAuth';
import {
  LoadingSpinner,
  ErrorBanner,
  EmptyState,
  StatusBadge,
  Modal
} from '../components/CommonUI';
import './MyBookings.css';
import { isStaffRole } from '../utils/roles';

export default function MyBookings() {

  const { user } = useAuth();

  const isTechnician = isStaffRole(user?.role);

  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Cancel modal
  const [cancellingBooking, setCancellingBooking] = useState(null);

  // Complete service modal
  const [completingBooking, setCompletingBooking] = useState(null);
  const [technicianName, setTechnicianName] = useState('');
  const [serviceDescription, setServiceDescription] = useState('');
  const [nextRecommendedServiceDate, setNextRecommendedServiceDate] = useState('');
  const [serviceCharge, setServiceCharge] = useState('1000');

  const getDefaultCharge = (serviceType) => {
    const charges = {
      'General Service': '1500',
      'Full Periodic Maintenance': '3500',
      'Engine Oil & Filter Change': '1200',
      'Brake System Overhaul': '2800',
      'Transmission & Clutch Care': '4500',
      'Wheel Alignment & Balancing': '900',
      'AC Servicing & Gas Refill': '1800',
      'Electrical & Battery Diagnostics': '1100',
    };
    return charges[serviceType] || '1000';
  };

  const [actionLoading, setActionLoading] = useState(false);
  const [successToast, setSuccessToast] = useState('');


  // ================= FETCH BOOKINGS =================

  const fetchBookings = useCallback(async () => {

    setLoading(true);
    setError('');

    try {

      const data = await bookingApi.getAll();

      setBookings(
        Array.isArray(data) ? data : []
      );

    } catch (err) {

      console.error('Failed to load bookings:', err);

      setError(
        'Unable to load service bookings from API Gateway. Please check backend connectivity.'
      );

    } finally {

      setLoading(false);

    }

  }, []);


  useEffect(() => {

    let ignore = false;

    bookingApi.getAll()

      .then((data) => {

        if (!ignore) {

          setBookings(
            Array.isArray(data) ? data : []
          );

          setLoading(false);

        }

      })

      .catch((err) => {

        if (!ignore) {

          console.error(
            'Failed to load bookings:',
            err
          );

          setError(
            'Unable to load service bookings from API Gateway.'
          );

          setLoading(false);

        }

      });

    return () => {
      ignore = true;
    };

  }, []);


  // ================= CANCEL BOOKING =================

  const handleCancelConfirm = async () => {

    if (!cancellingBooking) return;

    setActionLoading(true);

    try {

      await bookingApi.cancel(
        cancellingBooking.id
      );

      setSuccessToast(
        `Booking #${cancellingBooking.id} (${cancellingBooking.vehicleNumber}) has been cancelled.`
      );

      setCancellingBooking(null);

      await fetchBookings();

    } catch (err) {

      console.error(
        'Failed to cancel booking:',
        err
      );

      alert(
        'Could not cancel booking: ' +
        (err.response?.data || err.message)
      );

    } finally {

      setActionLoading(false);

      setTimeout(
        () => setSuccessToast(''),
        4000
      );

    }

  };


  // ================= COMPLETE SERVICE =================

  const handleCompleteService = async () => {

    if (!completingBooking) return;

    if (!technicianName.trim()) {

      alert('Please enter the technician name.');

      return;

    }

    if (!serviceDescription.trim()) {

      alert('Please enter a service description.');

      return;

    }

    setActionLoading(true);

    try {

      await bookingApi.complete(
        completingBooking.id,
        {
          vehicleNumber:
            completingBooking.vehicleNumber,

          customerName:
            completingBooking.customerName,

          serviceType:
            completingBooking.serviceType,

          serviceDate:
            completingBooking.appointmentDate,

          technicianName:
            technicianName.trim(),

          serviceDescription:
            serviceDescription.trim(),

          ...(nextRecommendedServiceDate
            ? { nextRecommendedServiceDate }
            : {}),

          ...(Number(serviceCharge) > 0
            ? { serviceCharge: Number(serviceCharge) }
            : {})
        }
      );

      setSuccessToast(
        `Service for ${completingBooking.vehicleNumber} completed — service record & invoice generated.`
      );

      setCompletingBooking(null);

      setTechnicianName('');
      setServiceDescription('');
      setNextRecommendedServiceDate('');
      setServiceCharge('1000');

      await fetchBookings();

    } catch (err) {

      console.error(
        'Failed to complete service:',
        err
      );

      alert(
        'Could not complete service: ' +
        (err.response?.data || err.message)
      );

    } finally {

      setActionLoading(false);

      setTimeout(
        () => setSuccessToast(''),
        5000
      );

    }

  };


  // ================= FILTER =================

  const filteredBookings = bookings.filter((b) => {

    const q =
      search.trim().toLowerCase();

    const matchSearch =
      !q ||
      b.vehicleNumber?.toLowerCase().includes(q) ||
      b.customerName?.toLowerCase().includes(q) ||
      b.serviceType?.toLowerCase().includes(q) ||
      b.bayNumber?.toLowerCase().includes(q);

    const matchStatus =
      statusFilter === 'ALL' ||
      b.status?.toUpperCase() === statusFilter;

    return matchSearch && matchStatus;

  });


  // ================= DATE FORMAT =================

  const formatDate = (dateStr) => {

    if (!dateStr) return '—';

    try {

      const d = new Date(dateStr);

      return isNaN(d.getTime())
        ? dateStr
        : d.toLocaleDateString(
            'en-IN',
            {
              day: '2-digit',
              month: 'short',
              year: 'numeric'
            }
          );

    } catch {

      return dateStr;

    }

  };


  return (

    <div className="my-bookings-page">

      {/* ================= HEADER ================= */}

      <div className="bookings-topbar">

        <div className="bookings-title-area">

          <h1>
            {isTechnician ? 'Service Operations Queue' : 'My Service Bookings'}
          </h1>

          <p>
            {isTechnician
              ? 'Review the workshop schedule, complete service jobs, and create maintenance records.'
              : 'Track your upcoming and past service appointments across PrecisionAuto bays.'}
          </p>

        </div>

        {!isTechnician && (
          <Link to="/book" className="btn btn-primary">
            ⚡ Book New Service
          </Link>
        )}

      </div>


      {/* ================= SUCCESS ================= */}

      {successToast && (

        <div
          className="badge badge-completed"
          style={{
            padding: '12px 18px',
            fontSize: '0.9rem',
            width: '100%',
            borderRadius: 8
          }}
        >
          <span>✓</span> {successToast}
        </div>

      )}


      {/* ================= ERROR ================= */}

      {error && (

        <ErrorBanner
          message={error}
          onRetry={fetchBookings}
        />

      )}


      {/* ================= FILTER BAR ================= */}

      <div className="bookings-filter-bar">

        <div className="search-box">

          <span className="search-icon">
            🔍
          </span>

          <input
            className="search-input"
            type="text"
            placeholder="Search by plate, service, bay..."
            value={search}
            onChange={(e) =>
              setSearch(e.target.value)
            }
          />

        </div>


        <div className="status-filters">

          <button
            className={`filter-btn ${
              statusFilter === 'ALL'
                ? 'active'
                : ''
            }`}
            onClick={() =>
              setStatusFilter('ALL')
            }
          >
            All ({bookings.length})
          </button>


          <button
            className={`filter-btn ${
              statusFilter === 'BOOKED'
                ? 'active'
                : ''
            }`}
            onClick={() =>
              setStatusFilter('BOOKED')
            }
          >
            Booked (
            {
              bookings.filter(
                (b) => b.status === 'BOOKED'
              ).length
            }
            )
          </button>


          <button
            className={`filter-btn ${
              statusFilter === 'CANCELLED'
                ? 'active'
                : ''
            }`}
            onClick={() =>
              setStatusFilter('CANCELLED')
            }
          >
            Cancelled (
            {
              bookings.filter(
                (b) => b.status === 'CANCELLED'
              ).length
            }
            )
          </button>


          {isTechnician && (

            <button
              className={`filter-btn ${
                statusFilter === 'COMPLETED'
                  ? 'active'
                  : ''
              }`}
              onClick={() =>
                setStatusFilter('COMPLETED')
              }
            >
              Completed (
              {
                bookings.filter(
                  (b) => b.status === 'COMPLETED'
                ).length
              }
              )
            </button>

          )}

        </div>

      </div>


      {/* ================= BOOKINGS ================= */}

      <div className="bookings-list-panel">

        {loading ? (

          <LoadingSpinner
            message="Retrieving appointments from booking service..."
          />

        ) : filteredBookings.length === 0 ? (

          <EmptyState
            icon="📅"
            title="No Bookings Match Your Filter"
            description={
              search || statusFilter !== 'ALL'
                ? 'Try adjusting your search criteria or resetting filters.'
                : "You haven't scheduled any vehicle services yet."
            }
            {...(!isTechnician && {
              actionText: "Book a Service",
              onAction: () => window.location.href = '/book',
            })}
          />

        ) : (

          <div className="bookings-grid">

            {filteredBookings.map((booking) => {

              const isBooked =
                booking.status === 'BOOKED';

              return (

                <div
                  key={booking.id}
                  className="booking-item-card"
                >

                  {/* HEADER */}

                  <div className="booking-item-header">

                    <div className="vehicle-info">

                      <span className="vehicle-plate">
                        {
                          booking.vehicleNumber ||
                          'NO PLATE'
                        }
                      </span>

                      <span className="customer-subname">
                        Customer:{' '}
                        {
                          booking.customerName ||
                          '—'
                        }
                      </span>

                    </div>

                    <StatusBadge
                      status={booking.status}
                    />

                  </div>


                  {/* DETAILS */}

                  <div className="booking-details-list">

                    <div className="detail-row">

                      <span className="detail-label">
                        Service Type
                      </span>

                      <span className="detail-value">
                        {
                          booking.serviceType ||
                          'General Service'
                        }
                      </span>

                    </div>


                    <div className="detail-row">

                      <span className="detail-label">
                        Assigned Bay
                      </span>

                      <span
                        className="detail-value mono"
                        style={{
                          color:
                            'var(--accent-primary)'
                        }}
                      >
                        {
                          booking.bayNumber ||
                          'BAY-1'
                        }
                      </span>

                    </div>


                    <div className="detail-row">

                      <span className="detail-label">
                        Appointment Date
                      </span>

                      <span className="detail-value">
                        {
                          formatDate(
                            booking.appointmentDate
                          )
                        }
                      </span>

                    </div>


                    <div className="detail-row">

                      <span className="detail-label">
                        Time Window
                      </span>

                      <span className="detail-value mono">

                        {
                          booking.startTime?.slice(0, 5) ||
                          '10:00'
                        }

                        {' – '}

                        {
                          booking.endTime?.slice(0, 5) ||
                          '12:00'
                        }

                      </span>

                    </div>

                  </div>


                  {/* ACTIONS */}

                  <div className="booking-item-footer">

                    <span className="booking-id-tag">
                      REF #BK-{booking.id}
                    </span>


                    <div
                      style={{
                        display: 'flex',
                        gap: '8px'
                      }}
                    >

                      {/* CUSTOMER */}

                      {!isTechnician && isBooked && (

                        <button
                          className="btn btn-sm btn-danger"
                          onClick={() =>
                            setCancellingBooking(
                              booking
                            )
                          }
                        >
                          Cancel Booking
                        </button>

                      )}


                      {/* TECHNICIAN */}

                      {isTechnician && isBooked && (

                        <button
                          className="btn btn-sm btn-primary"
                          onClick={() => {

                            setCompletingBooking(
                              booking
                            );

                            setTechnicianName(
                              user?.username || ''
                            );

                            setServiceDescription('');
                            setNextRecommendedServiceDate('');
                            setServiceCharge(getDefaultCharge(booking.serviceType));

                          }}
                        >
                          ✓ Complete Service
                        </button>

                      )}

                    </div>

                  </div>

                </div>

              );

            })}

          </div>

        )}

      </div>


      {/* ================= CANCEL MODAL ================= */}

      <Modal
        isOpen={!!cancellingBooking}
        title="Cancel Service Appointment?"
        onClose={() =>
          setCancellingBooking(null)
        }
        footer={

          <>

            <button
              className="btn btn-secondary btn-sm"
              onClick={() =>
                setCancellingBooking(null)
              }
              disabled={actionLoading}
            >
              Keep Appointment
            </button>

            <button
              className="btn btn-danger btn-sm"
              onClick={handleCancelConfirm}
              disabled={actionLoading}
            >
              {
                actionLoading
                  ? 'Cancelling…'
                  : 'Yes, Cancel Appointment'
              }
            </button>

          </>

        }
      >

        <p
          style={{
            color: 'var(--text-secondary)',
            marginBottom: 14
          }}
        >
          Are you sure you want to cancel
          the service booking for vehicle{' '}

          <strong style={{ color: 'white' }}>
            {
              cancellingBooking?.vehicleNumber
            }
          </strong>

          {' '}scheduled on{' '}

          <strong style={{ color: 'white' }}>
            {
              formatDate(
                cancellingBooking?.appointmentDate
              )
            }
          </strong>

          {' '}at{' '}

          <strong style={{ color: 'white' }}>
            {
              cancellingBooking?.bayNumber
            }
          </strong>
          ?
        </p>

        <p
          style={{
            fontSize: '0.85rem',
            color: 'var(--text-muted)'
          }}
        >
          This will free up the service bay in
          the Booking Service so other customers
          can book it.
        </p>

      </Modal>


      {/* ================= COMPLETE SERVICE MODAL ================= */}

      <Modal
        isOpen={!!completingBooking}
        title="Complete Vehicle Service"
        onClose={() => {

          if (!actionLoading) {

            setCompletingBooking(null);
            setTechnicianName('');
            setServiceDescription('');
            setNextRecommendedServiceDate('');

          }

        }}
        footer={

          <>

            <button
              className="btn btn-secondary btn-sm"
              onClick={() => {

                setCompletingBooking(null);
                setTechnicianName('');
                setServiceDescription('');
                setNextRecommendedServiceDate('');

              }}
              disabled={actionLoading}
            >
              Cancel
            </button>

            <button
              className="btn btn-primary btn-sm"
              onClick={handleCompleteService}
              disabled={actionLoading}
            >
              {
                actionLoading
                  ? 'Completing…'
                  : 'Complete Service'
              }
            </button>

          </>

        }
      >

        <p
          style={{
            color: 'var(--text-secondary)',
            marginBottom: 18
          }}
        >
          Complete the service for vehicle{' '}

          <strong style={{ color: 'white' }}>
            {
              completingBooking?.vehicleNumber
            }
          </strong>

          {' '}and generate the service record
          and invoice.
        </p>


        <div style={{ marginBottom: 16 }}>

          <label
            style={{
              display: 'block',
              marginBottom: 7,
              color: 'var(--text-secondary)',
              fontSize: '0.85rem'
            }}
          >
            Technician Name
          </label>

          <input
            type="text"
            value={technicianName}
            onChange={(e) =>
              setTechnicianName(e.target.value)
            }
            placeholder="Enter technician name"
            disabled={actionLoading}
            style={{
              width: '100%',
              padding: '10px 12px',
              borderRadius: 7,
              border:
                '1px solid var(--border-color)',
              background:
                'var(--bg-secondary)',
              color: 'white'
            }}
          />

        </div>


        <div>

          <label
            style={{
              display: 'block',
              marginBottom: 7,
              color: 'var(--text-secondary)',
              fontSize: '0.85rem'
            }}
          >
            Service Description
          </label>

          <textarea
            value={serviceDescription}
            onChange={(e) =>
              setServiceDescription(e.target.value)
            }
            placeholder="Describe the work completed..."
            rows={4}
            disabled={actionLoading}
            style={{
              width: '100%',
              padding: '10px 12px',
              borderRadius: 7,
              border:
                '1px solid var(--border-color)',
              background:
                'var(--bg-secondary)',
              color: 'white',
              resize: 'vertical'
            }}
          />

        </div>

        <div style={{ marginTop: 16 }}>

          <label
            style={{
              display: 'block',
              marginBottom: 7,
              color: 'var(--text-secondary)',
              fontSize: '0.85rem'
            }}
          >
            Next Recommended Service Date (Optional)
          </label>

          <input
            type="date"
            value={nextRecommendedServiceDate}
            onChange={(e) =>
              setNextRecommendedServiceDate(e.target.value)
            }
            disabled={actionLoading}
            style={{
              width: '100%',
              padding: '10px 12px',
              borderRadius: 7,
              border:
                '1px solid var(--border-color)',
              background:
                'var(--bg-secondary)',
              color: 'white'
            }}
          />

        </div>

        <div style={{ marginTop: 16 }}>

          <label
            style={{
              display: 'block',
              marginBottom: 7,
              color: 'var(--text-secondary)',
              fontSize: '0.85rem'
            }}
          >
            Service Charge (₹) — 18% GST added automatically
          </label>

          <input
            type="number"
            min="1"
            step="1"
            value={serviceCharge}
            onChange={(e) =>
              setServiceCharge(e.target.value)
            }
            disabled={actionLoading}
            style={{
              width: '100%',
              padding: '10px 12px',
              borderRadius: 7,
              border:
                '1px solid var(--border-color)',
              background:
                'var(--bg-secondary)',
              color: 'white'
            }}
          />

          <div
            style={{
              marginTop: 8,
              fontSize: '0.82rem',
              color: '#93c5fd',
              display: 'flex',
              justifyContent: 'space-between'
            }}
          >
            <span>
              GST (18%): ₹{(Number(serviceCharge || 0) * 0.18).toFixed(2)}
            </span>
            <strong>
              Total Bill: ₹{(Number(serviceCharge || 0) * 1.18).toFixed(2)}
            </strong>
          </div>

        </div>

      </Modal>

    </div>

  );

}