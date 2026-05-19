import React from "react";
import "./AdminLoading.scss";

interface Props {
  message?: string;
  small?: boolean;
  inline?: boolean;
  wrapperClassName?: string;
}

const AdminLoading: React.FC<Props> = ({
  message = "Loading...",
  small = false,
  inline = false,
  wrapperClassName = "",
}) => {
  const content = (
    <div
      className={`admin-loading ${small ? "small" : ""}`}
      role="status"
      aria-live="polite"
    >
      <div className="loader" aria-hidden />
      <p className="loading-text">{message}</p>
    </div>
  );

  if (inline) {
    return content;
  }

  return (
    <div className={`admin-loading-shell ${wrapperClassName}`.trim()}>
      {content}
    </div>
  );
};

export default AdminLoading;
