import './CommonUI.css';

export function LoadingSpinner({ message = 'Loading...' }) {
  return (
    <div className="spinner-container">
      <div className="spinner" />
      <p>{message}</p>
    </div>
  );
}

export function ErrorBanner({ message, onRetry }) {
  if (!message) return null;
  return (
    <div className="error-banner">
      <div className="error-banner-content">
        <span className="error-banner-icon">⚠️</span>
        <span>{message}</span>
      </div>
      {onRetry && (
        <button className="btn btn-sm btn-secondary" onClick={onRetry}>
          Try Again
        </button>
      )}
    </div>
  );
}

export function EmptyState({ icon = '📋', title, description, actionText, onAction }) {
  return (
    <div className="empty-state">
      <div className="empty-state-icon">{icon}</div>
      <h3>{title}</h3>
      {description && <p>{description}</p>}
      {actionText && onAction && (
        <button className="btn btn-primary btn-sm" onClick={onAction}>
          {actionText}
        </button>
      )}
    </div>
  );
}

export function StatusBadge({ status }) {
  const s = String(status || 'PENDING').toUpperCase();
  let badgeClass = 'badge-blue';

  if (s.includes('BOOKED')) {
    badgeClass = 'badge-booked';
  } else if (s.includes('COMPLETE') || s.includes('PAID')) {
    badgeClass = 'badge-completed';
  } else if (s.includes('CANCEL')) {
    badgeClass = 'badge-cancelled';
  } else if (s.includes('GENERATE') || s.includes('PROGRESS')) {
    badgeClass = 'badge-generated';
  }

  return (
    <span className={`badge ${badgeClass}`}>
      <span className="badge-dot" />
      {s}
    </span>
  );
}

export function StatCard({ title, value, icon, subtext }) {
  return (
    <div className="stat-card">
      <div className="stat-card-header">
        <span className="stat-card-title">{title}</span>
        <div className="stat-card-icon">{icon}</div>
      </div>
      <div className="stat-card-value mono">{value}</div>
      {subtext && <div className="stat-card-subtext">{subtext}</div>}
    </div>
  );
}

export function Modal({ isOpen, title, onClose, children, footer }) {
  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{title}</h3>
          <button className="modal-close-btn" onClick={onClose} aria-label="Close modal">
            ✕
          </button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>
  );
}
