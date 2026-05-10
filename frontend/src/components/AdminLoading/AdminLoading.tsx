import React from "react";
import "./AdminLoading.scss";

interface Props {
  message?: string;
  small?: boolean;
}

const AdminLoading: React.FC<Props> = ({
  message = "Loading...",
  small = false,
}) => {
  return (
    <div className={`admin-loading ${small ? "small" : ""}`}>
      <div className="loader" aria-hidden />
      <p className="loading-text">{message}</p>
    </div>
  );
};

export default AdminLoading;
