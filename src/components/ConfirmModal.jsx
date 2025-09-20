import React from "react";
import "../styles/components/ConfirmModal.css";

const ConfirmModal = ({
  open,
  title = "Confirm",
  message,
  onCancel,
  onConfirm,
  confirmLabel = "Delete",
}) => {
  if (!open) return null;

  return (
    <div className="modal-overlay">
      <div className="modal">
        <h3 className="modal-title">{title}</h3>
        <p className="modal-message">{message}</p>
        <div className="modal-actions">
          <button onClick={onCancel} className="btn cancel">
            Cancel
          </button>
          <button onClick={onConfirm} className="btn confirm">
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmModal;
