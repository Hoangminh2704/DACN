import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  getOrderById,
  updateOrderStatus,
} from "../../../../services/adminOrderApi";
import type { Order, OrderStatus } from "../../../../types/order";
import "./OrderDetail.scss";

const OrderDetail: React.FC = () => {
  const { orderId } = useParams<{ orderId: string }>();
  const navigate = useNavigate();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  useEffect(() => {
    if (orderId) {
      fetchOrderDetail();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderId]);

  const fetchOrderDetail = async () => {
    if (!orderId) return;

    try {
      setLoading(true);
      setError(null);
      const orderData = await getOrderById(orderId);
      setOrder(orderData);
    } catch (err: any) {
      console.error("❌ Error fetching order:", err);
      setError(err.message || "Failed to load order details");
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (newStatus: OrderStatus) => {
    if (!order) return;

    try {
      setUpdatingStatus(true);
      const response = await updateOrderStatus(order.id, newStatus);

      if (response.success && response.order) {
        setOrder(response.order);
        alert(`Order status updated to ${newStatus}`);
      }
    } catch (err: any) {
      console.error("❌ Error updating status:", err);
      alert(err.message || "Failed to update order status");
    } finally {
      setUpdatingStatus(false);
    }
  };

  const getStatusBadgeClass = (status: OrderStatus): string => {
    const statusClasses: Record<OrderStatus, string> = {
      PENDING: "badge-pending",
      CONFIRMED: "badge-confirmed",
      SHIPPING: "badge-shipping",
      COMPLETED: "badge-completed",
      CANCELLED: "badge-cancelled",
    };
    return statusClasses[status] || "badge-default";
  };

  const getStatusText = (status: OrderStatus): string => {
    const statusText: Record<OrderStatus, string> = {
      PENDING: "Pending",
      CONFIRMED: "Confirmed",
      SHIPPING: "Shipping",
      COMPLETED: "Completed",
      CANCELLED: "Cancelled",
    };
    return statusText[status] || status;
  };

  const getNextStatuses = (currentStatus: OrderStatus): OrderStatus[] => {
    const statusFlow: Record<OrderStatus, OrderStatus[]> = {
      PENDING: ["CONFIRMED", "CANCELLED"],
      CONFIRMED: ["SHIPPING", "CANCELLED"],
      SHIPPING: ["COMPLETED", "CANCELLED"],
      COMPLETED: [],
      CANCELLED: [],
    };
    return statusFlow[currentStatus] || [];
  };

  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(date);
  };

  const formatCurrency = (amount: number): string => {
    return new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
    }).format(amount);
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    alert(`${label} copied to clipboard!`);
  };

  if (loading) {
    return (
      <div className="order-detail-container">
        <div className="loading-state">
          <span className="material-icons-outlined loading-icon">
            hourglass_empty
          </span>
          <p>Loading order details...</p>
        </div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="order-detail-container">
        <div className="error-state">
          <span className="material-icons-outlined error-icon">error</span>
          <p>{error || "Order not found"}</p>
          <button
            onClick={() => navigate("/admin/orders")}
            className="btn-back"
          >
            Back to Orders
          </button>
        </div>
      </div>
    );
  }

  const nextStatuses = getNextStatuses(order.status);
  const canUpdateStatus =
    nextStatuses.length > 0 &&
    order.status !== "COMPLETED" &&
    order.status !== "CANCELLED";

  return (
    <div className="order-detail-container">
      {/* Header */}
      <div className="order-detail-header">
        <div className="header-top">
          <button
            className="btn-back"
            onClick={() => navigate("/admin/orders")}
          >
            <span className="material-icons-outlined">arrow_back</span>
            Back to Orders
          </button>
        </div>

        <div className="header-main">
          <div className="header-left">
            <h1 className="page-title">Order #{order.id.slice(0, 8)}</h1>
            <p className="order-date">
              <span className="material-icons-outlined">schedule</span>
              Placed on {formatDate(order.createdAt)}
            </p>
          </div>

          <div className="header-right">
            <span
              className={`status-badge-large ${getStatusBadgeClass(
                order.status
              )}`}
            >
              {getStatusText(order.status)}
            </span>
          </div>
        </div>
      </div>

      {/* Status Controls */}
      {canUpdateStatus && (
        <div className="status-controls-card">
          <div className="controls-header">
            <span className="material-icons-outlined">update</span>
            <h3>Update Order Status</h3>
          </div>
          <div className="status-buttons">
            {nextStatuses.map((status) => (
              <button
                key={status}
                className={`btn-status btn-status-${status.toLowerCase()}`}
                onClick={() => handleStatusChange(status)}
                disabled={updatingStatus}
              >
                <span className="material-icons-outlined">
                  {status === "CONFIRMED" && "check_circle"}
                  {status === "SHIPPING" && "local_shipping"}
                  {status === "COMPLETED" && "done_all"}
                  {status === "CANCELLED" && "cancel"}
                </span>
                {updatingStatus
                  ? "Updating..."
                  : `Mark as ${getStatusText(status)}`}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Main Content Grid */}
      <div className="order-detail-grid">
        {/* Left Column - Customer Info */}
        <div className="left-column">
          {/* Customer Information */}
          <div className="detail-card">
            <div className="card-header">
              <h3 className="card-title">
                <span className="material-icons-outlined">person</span>
                Customer Information
              </h3>
            </div>
            <div className="card-content">
              <div className="info-row">
                <span className="info-label">Name:</span>
                <span className="info-value">{order.customerName}</span>
              </div>
              <div className="info-row">
                <span className="info-label">Phone:</span>
                <div className="info-value-with-action">
                  <span className="info-value">{order.customerPhone}</span>
                  <button
                    className="btn-copy"
                    onClick={() =>
                      copyToClipboard(order.customerPhone, "Phone number")
                    }
                    title="Copy phone number"
                  >
                    <span className="material-icons-outlined">
                      content_copy
                    </span>
                  </button>
                </div>
              </div>
              {order.customerEmail && (
                <div className="info-row">
                  <span className="info-label">Email:</span>
                  <div className="info-value-with-action">
                    <span className="info-value">{order.customerEmail}</span>
                    <button
                      className="btn-copy"
                      onClick={() =>
                        copyToClipboard(order.customerEmail!, "Email")
                      }
                      title="Copy email"
                    >
                      <span className="material-icons-outlined">
                        content_copy
                      </span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Shipping Address */}
          {order.address && (
            <div className="detail-card">
              <div className="card-header">
                <h3 className="card-title">
                  <span className="material-icons-outlined">location_on</span>
                  Shipping Address
                </h3>
              </div>
              <div className="card-content">
                <div className="address-text">
                  <p>{order.address}</p>
                </div>
                <button
                  className="btn-copy-full"
                  onClick={() => copyToClipboard(order.address!, "Address")}
                >
                  <span className="material-icons-outlined">content_copy</span>
                  Copy Address
                </button>
              </div>
            </div>
          )}

          {/* Store Information */}
          {order.store && (
            <div className="detail-card">
              <div className="card-header">
                <h3 className="card-title">
                  <span className="material-icons-outlined">store</span>
                  Store
                </h3>
              </div>
              <div className="card-content">
                <div className="store-info">
                  {order.store.logoUrl && (
                    <img
                      src={order.store.logoUrl}
                      alt={order.store.name}
                      className="store-logo"
                    />
                  )}
                  <div className="store-details">
                    <p className="store-name">{order.store.name}</p>
                    <p className="store-slug">@{order.store.slug}</p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Column - Order Items */}
        <div className="right-column">
          {/* Order Items Table */}
          <div className="detail-card">
            <div className="card-header">
              <h3 className="card-title">
                <span className="material-icons-outlined">shopping_cart</span>
                Order Items ({order.items.length})
              </h3>
            </div>
            <div className="card-content">
              <div className="items-table-wrapper">
                <table className="items-table">
                  <thead>
                    <tr>
                      <th className="col-product">Product</th>
                      <th className="col-variant">Variant</th>
                      <th className="col-price">Price</th>
                      <th className="col-qty">Qty</th>
                      <th className="col-total">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {order.items.map((item) => (
                      <tr key={item.id} className="item-row">
                        <td className="col-product">
                          <div className="product-cell">
                            {item.product?.imageUrl && (
                              <img
                                src={item.product.imageUrl}
                                alt={item.productName}
                                className="product-image"
                              />
                            )}
                            <div className="product-info">
                              <p className="product-name">{item.productName}</p>
                              {item.product?.brand && (
                                <p className="product-brand">
                                  {item.product.brand}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="col-variant">
                          {item.selectedColor || item.selectedSize ? (
                            <div className="variant-info">
                              {item.selectedColor && (
                                <span className="variant-tag variant-color">
                                  <span className="material-icons-outlined">
                                    palette
                                  </span>
                                  {item.selectedColor}
                                </span>
                              )}
                              {item.selectedSize && (
                                <span className="variant-tag variant-size">
                                  <span className="material-icons-outlined">
                                    straighten
                                  </span>
                                  {item.selectedSize}
                                </span>
                              )}
                            </div>
                          ) : (
                            <span className="no-variant">—</span>
                          )}
                        </td>
                        <td className="col-price">
                          <span className="price-text">
                            {formatCurrency(item.price)}
                          </span>
                        </td>
                        <td className="col-qty">
                          <span className="qty-badge">×{item.quantity}</span>
                        </td>
                        <td className="col-total">
                          <span className="total-text">
                            {formatCurrency(item.price * item.quantity)}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Order Summary */}
              <div className="order-summary">
                <div className="summary-row">
                  <span className="summary-label">Subtotal:</span>
                  <span className="summary-value">
                    {formatCurrency(
                      order.items.reduce(
                        (sum, item) => sum + item.price * item.quantity,
                        0
                      )
                    )}
                  </span>
                </div>
                <div className="summary-row summary-row-total">
                  <span className="summary-label">Total:</span>
                  <span className="summary-value-total">
                    {formatCurrency(order.total)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OrderDetail;
