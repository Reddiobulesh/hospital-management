import { X } from "lucide-react";

function DetailModal({ open, title, subtitle, badge, badgeTone = "green", items = [], onClose, footerAction }) {
    if (!open) return null;

    return (
        <div className="rzp-overlay" role="dialog" aria-modal="true" aria-label={title} onClick={onClose}>
            <div className="detail-modal-card" onClick={(e) => e.stopPropagation()}>
                <div className="detail-modal-head">
                    <div>
                        {badge && (
                            <span className={`module-badge ${badgeTone}`} style={{ marginBottom: 6 }}>
                                {badge}
                            </span>
                        )}
                        <h3>{title}</h3>
                        {subtitle && <p>{subtitle}</p>}
                    </div>
                    <button
                        type="button"
                        className="icon-action-btn"
                        onClick={onClose}
                        aria-label="Close details popup"
                    >
                        <X size={17} />
                    </button>
                </div>

                <div className="detail-modal-grid">
                    {items.map((field) => (
                        <div
                            key={field.label}
                            className={`detail-field-box ${field.full ? "full" : ""}`}
                        >
                            <span>{field.label}</span>
                            <strong>{field.value || "—"}</strong>
                        </div>
                    ))}
                </div>

                <div className="detail-modal-foot">
                    {footerAction}
                    <button type="button" className="btn btn-primary btn-sm" onClick={onClose}>
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
}

export default DetailModal;
