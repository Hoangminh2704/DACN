import React from "react";
import "./Order.scss";

// --- Interface & Mock Data (Giả lập dữ liệu từ API) ---
interface OrderItem {
  id: number;
  name: string;
  detail: string;
  sku: string;
  price: number;
  quantity: number;
  image: string;
}

const orderData = {
  id: "#123456",
  date: "March 15, 2024 at 2:30 PM",
  status: "Pending",
  customer: {
    name: "Sarah Johnson",
    email: "sarah.johnson@email.com",
    phone: "+1 (555) 123-4567",
    since: "Jan 2023",
    totalOrders: 12,
    avatar: "https://i.pravatar.cc/150?img=1", // Placeholder avatar
    address: [
      "123 Main Street",
      "Apt 4B",
      "New York, NY 10001",
      "United States",
    ],
  },
  items: [
    {
      id: 1,
      name: "Wireless Bluetooth Headphones",
      detail: "Color: Black",
      sku: "WBH-001",
      price: 159.98,
      quantity: 2,
      image: "https://placehold.co/60x60?text=Headphone",
    },
    {
      id: 2,
      name: "Protective Phone Case",
      detail: "Model: iPhone 14 Pro",
      sku: "PPC-014",
      price: 29.99,
      quantity: 1,
      image: "https://placehold.co/60x60?text=Case",
    },
    {
      id: 3,
      name: "Wireless Charging Pad",
      detail: "Color: White",
      sku: "WCP-002",
      price: 39.99,
      quantity: 1,
      image: "https://placehold.co/60x60?text=Charger",
    },
  ] as OrderItem[],
  payment: {
    subtotal: 229.96,
    shipping: 9.99,
    tax: 19.2,
    total: 259.15,
    method: "Visa ending in 4242",
    date: "March 15, 2024",
  },
};

const Order: React.FC = () => {
  return (
    <div className="order-detail-content">
      {/* --- Top Bar: Title & Actions --- */}
      <div className="order-header-card">
        <div className="header-left">
          <h3 className="order-id">Order {orderData.id}</h3>
          <p className="order-date">Placed on {orderData.date}</p>
        </div>

        <div className="header-actions">
          <div className="status-select-wrapper">
            <label>Status:</label>
            <div className="select-box">
              <select defaultValue={orderData.status}>
                <option>Pending</option>
                <option>Processing</option>
                <option>Shipped</option>
                <option>Delivered</option>
                <option>Cancelled</option>
              </select>
              <span className="material-symbols-outlined arrow-icon">
                expand_more
              </span>
            </div>
          </div>

          <button className="btn-print">
            <span className="material-symbols-outlined">print</span>
            Print Invoice
          </button>
        </div>
      </div>

      {/* --- Main Layout Grid --- */}
      <div className="order-grid-layout">
        {/* --- LEFT COLUMN (Customer Info) --- */}
        <div className="left-column">
          {/* Customer Info Card */}
          <div className="card customer-card">
            <h4 className="card-title">Customer Information</h4>
            <div className="customer-profile">
              <img
                src={orderData.customer.avatar}
                alt="Avatar"
                className="avatar"
              />
              <div className="info">
                <p className="name">{orderData.customer.name}</p>
                <p className="email">{orderData.customer.email}</p>
              </div>
            </div>
            <div className="customer-details">
              <div className="detail-row">
                <span className="material-symbols-outlined">call</span>
                <span>{orderData.customer.phone}</span>
              </div>
              <div className="detail-row">
                <span className="material-symbols-outlined">
                  calendar_today
                </span>
                <span>Customer since: {orderData.customer.since}</span>
              </div>
              <div className="detail-row">
                <span className="material-symbols-outlined">shopping_bag</span>
                <span>Total orders: {orderData.customer.totalOrders}</span>
              </div>
            </div>
          </div>

          {/* Shipping Address Card */}
          <div className="card address-card">
            <h4 className="card-title">Shipping Address</h4>
            <div className="address-text">
              {orderData.customer.address.map((line, index) => (
                <p key={index}>{line}</p>
              ))}
            </div>
            <hr className="divider" />
            <div className="shipping-method">
              <span className="material-symbols-outlined">local_shipping</span>
              <span>Standard Delivery (3-5 business days)</span>
            </div>
          </div>
        </div>

        {/* --- RIGHT COLUMN (Items & Payment) --- */}
        <div className="right-column">
          {/* Order Items Card */}
          <div className="card items-card">
            <h4 className="card-title">Order Items</h4>
            <div className="items-list">
              {orderData.items.map((item) => (
                <div className="item-row" key={item.id}>
                  <div className="item-info">
                    <div className="item-image">
                      <img src={item.image} alt={item.name} />
                    </div>
                    <div className="item-text">
                      <p className="product-name">{item.name}</p>
                      <p className="product-detail">{item.detail}</p>
                      <p className="product-detail">SKU: {item.sku}</p>
                    </div>
                  </div>
                  <div className="item-price-qty">
                    <p className="price">${item.price}</p>
                    <p className="qty">Qty: {item.quantity}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Payment Summary Card */}
          <div className="card payment-card">
            <h4 className="card-title">Payment Summary</h4>
            <div className="summary-rows">
              <div className="row">
                <span>Subtotal</span>
                <span className="value">${orderData.payment.subtotal}</span>
              </div>
              <div className="row">
                <span>Shipping</span>
                <span className="value">${orderData.payment.shipping}</span>
              </div>
              <div className="row">
                <span>Tax</span>
                <span className="value">${orderData.payment.tax}</span>
              </div>
            </div>
            <hr className="divider" />
            <div className="total-row">
              <span>Total</span>
              <span>${orderData.payment.total}</span>
            </div>

            <div className="payment-method">
              <span className="material-symbols-outlined card-icon">
                credit_card
              </span>
              <div className="method-info">
                <p className="card-name">{orderData.payment.method}</p>
                <p className="payment-date">Paid on {orderData.payment.date}</p>
              </div>
            </div>

            <div className="action-buttons-group">
              <button className="btn-update">Update Status</button>
              <button className="btn-mail">
                <span className="material-symbols-outlined">mail</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Order;
