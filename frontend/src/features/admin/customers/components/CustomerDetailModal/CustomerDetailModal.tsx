import React from "react";
import "./CustomerDetailModal.scss";

// Import ICustomer từ Customer.tsx để đồng bộ type
import type { ICustomer } from "../../customer/Customer";

interface CustomerDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  customer: ICustomer | null;
}

const CustomerDetailModal: React.FC<CustomerDetailModalProps> = ({
  isOpen,
  onClose,
  customer,
}) => {
  if (!isOpen || !customer) return null;

  // Mock Data: Lịch sử đơn hàng (Giả lập lấy từ API)
  const recentOrders = [
    {
      id: "#ORD-2024-156",
      date: "Dec 15, 2024",
      amount: 299.99,
      status: "Delivered",
    },
    {
      id: "#ORD-2024-142",
      date: "Dec 8, 2024",
      amount: 159.5,
      status: "Shipped",
    },
    {
      id: "#ORD-2024-128",
      date: "Nov 28, 2024",
      amount: 89.99,
      status: "Delivered",
    },
  ];

  return (
    <div className="customer-modal-overlay" onClick={onClose}>
      <div
        className="customer-modal-container"
        onClick={(e) => e.stopPropagation()}
      >
        {/* --- Header --- */}
        <div className="modal-header">
          <div className="header-left">
            {/* Avatar placeholder thay vì image */}
            <div className="avatar-large">
              {(customer.name || customer.email || "?")[0].toUpperCase()}
            </div>
            <div>
              <h1 className="customer-name">{customer.name || "N/A"}</h1>
              <div className="customer-meta">
                <span
                  className={`status-badge ${customer.status.toLowerCase()}`}
                >
                  {customer.status}
                </span>
                <span className="customer-id">Customer ID: {customer.id}</span>
              </div>
            </div>
          </div>
          <div className="header-actions">
            <button className="btn-edit">
              <span className="material-icons-outlined">edit</span>
              <span>Edit Profile</span>
            </button>
            <button className="btn-close" onClick={onClose}>
              <span className="material-icons-outlined">close</span>
            </button>
          </div>
        </div>

        {/* --- Stats Grid --- */}
        <div className="stats-grid">
          <div className="stat-card">
            <div>
              <p className="label">Total Spent</p>
              <p className="value">${customer.totalSpent.toLocaleString()}</p>
            </div>
            <div className="icon-box green">
              <span className="material-icons-outlined">attach_money</span>
            </div>
          </div>
          <div className="stat-card">
            <div>
              <p className="label">Total Orders</p>
              <p className="value">{customer.totalOrders}</p>
            </div>
            <div className="icon-box blue">
              <span className="material-icons-outlined">shopping_bag</span>
            </div>
          </div>
          <div className="stat-card">
            <div>
              <p className="label">Avg. Order Value</p>
              <p className="value">
                $
                {customer.totalOrders > 0
                  ? Math.round(customer.totalSpent / customer.totalOrders)
                  : 0}
              </p>
            </div>
            <div className="icon-box purple">
              <span className="material-icons-outlined">show_chart</span>
            </div>
          </div>
        </div>

        {/* --- Content Split --- */}
        <div className="content-split">
          {/* Left: Contact Info */}
          <div className="contact-section">
            <h2 className="section-title">Contact Information</h2>
            <div className="info-list">
              <div className="info-item">
                <div className="icon-circle">
                  <span className="material-icons-outlined">email</span>
                </div>
                <div>
                  <p className="label">Email Address</p>
                  <p className="val">{customer.email}</p>
                </div>
              </div>
              <div className="info-item">
                <div className="icon-circle">
                  <span className="material-icons-outlined">phone</span>
                </div>
                <div>
                  <p className="label">Phone Number</p>
                  <p className="val">{customer.phone || "N/A"}</p>
                </div>
              </div>
              <div className="info-item">
                <div className="icon-circle">
                  <span className="material-icons-outlined">location_on</span>
                </div>
                <div>
                  <p className="label">Shipping Address</p>
                  <p className="val">123 Main Street, New York, NY 10001</p>
                </div>
              </div>
              <div className="info-item">
                <div className="icon-circle">
                  <span className="material-icons-outlined">
                    calendar_today
                  </span>
                </div>
                <div>
                  <p className="label">Registration Date</p>
                  <p className="val">
                    {new Date(customer.joinDate).toLocaleDateString("en-US", {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                    })}
                  </p>
                </div>
              </div>

              <div className="status-select-group">
                <label htmlFor="customer-status">Customer Status</label>
                <select id="customer-status" defaultValue={customer.status}>
                  <option>Active</option>
                  <option>Blocked</option>
                  <option>Pending</option>
                </select>
              </div>
            </div>
          </div>

          {/* Right: Recent Orders */}
          <div className="orders-section">
            <h2 className="section-title">Recent Orders</h2>
            <div className="table-wrapper">
              <table className="orders-table">
                <thead>
                  <tr>
                    <th>Order ID</th>
                    <th>Date</th>
                    <th>Amount</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {recentOrders.map((order) => (
                    <tr key={order.id}>
                      <td className="text-primary font-medium">{order.id}</td>
                      <td className="text-gray">{order.date}</td>
                      <td className="font-medium">${order.amount}</td>
                      <td>
                        <span
                          className={`status-pill ${order.status.toLowerCase()}`}
                        >
                          {order.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <button className="btn-view-all">View All Orders</button>
          </div>
        </div>

        {/* --- Footer --- */}
        <div className="modal-footer">
          <button className="btn-cancel" onClick={onClose}>
            Cancel
          </button>
          <button className="btn-save">Save Changes</button>
        </div>
      </div>
    </div>
  );
};

export default CustomerDetailModal;
