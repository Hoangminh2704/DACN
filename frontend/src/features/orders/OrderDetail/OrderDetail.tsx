import React, { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { useParams, useNavigate } from "react-router-dom";
import { getOrderDetail, cancelOrder } from "../../../services/orderApi";
import type { Order, OrderStatus } from "../../../types/order";
import "./OrderDetail.scss";

const OrderDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState<boolean>(false);

  // Remove header padding for this page
  useEffect(() => {
    document.body.classList.add("no-header-padding");

    // Save shop context from URL if coming from shop page
    const referrer = document.referrer;

    // Try to extract shop slug from referrer URL
    if (referrer) {
      const shopMatch = referrer.match(new RegExp("/\\/shop\\/([^\\/]+)"));
      if (shopMatch && shopMatch[1]) {
        localStorage.setItem("last_visited_shop_slug", shopMatch[1]);
      }
    }

    return () => {
      document.body.classList.remove("no-header-padding");
    };
  }, []);

  useEffect(() => {
    const fetchOrderDetail = async () => {
      if (!id) {
        setError("Order ID is missing");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(null);
        const response = await getOrderDetail(id);

        if (response.success && response.order) {
          setOrder(response.order);
        } else {
          setError(response.error || "Failed to load order details");
        }
      } catch (err) {
        console.error("Error fetching order detail:", err);
        setError(
          err instanceof Error ? err.message : "An unknown error occurred"
        );
      } finally {
        setLoading(false);
      }
    };

    fetchOrderDetail();
  }, [id]);

  const handleCancelOrder = async () => {
    if (!id || !order) return;

    if (!window.confirm("Bạn có chắc chắn muốn hủy đơn hàng này?")) {
      return;
    }

    try {
      setCancelling(true);
      const response = await cancelOrder(id);

      if (response.success && response.order) {
        setOrder(response.order);
        alert(response.message || "Đơn hàng đã được hủy thành công");
      } else {
        alert(response.error || "Không thể hủy đơn hàng");
      }
    } catch (err) {
      console.error("Error cancelling order:", err);
      alert(err instanceof Error ? err.message : "Không thể hủy đơn hàng");
    } finally {
      setCancelling(false);
    }
  };

  const getStatusText = (status: OrderStatus): string => {
    switch (status) {
      case "PENDING":
        return "Chờ xác nhận";
      case "CONFIRMED":
        return "Đã xác nhận";
      case "SHIPPING":
        return "Đang giao hàng";
      case "COMPLETED":
        return "Hoàn thành";
      case "CANCELLED":
        return "Đã hủy";
      default:
        return status;
    }
  };

  const getStatusBadgeClass = (status: OrderStatus): string => {
    switch (status) {
      case "PENDING":
        return "status-badge status-pending";
      case "CONFIRMED":
        return "status-badge status-confirmed";
      case "SHIPPING":
        return "status-badge status-shipping";
      case "COMPLETED":
        return "status-badge status-completed";
      case "CANCELLED":
        return "status-badge status-cancelled";
      default:
        return "status-badge";
    }
  };

  const formatPrice = (price: number): string => {
    return new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
    }).format(price);
  };

  const formatDate = (dateString: string): string => {
    return new Date(dateString).toLocaleString("vi-VN", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  if (loading) {
    return (
      <div className="order-detail-container">
        <div className="loading">Đang tải thông tin đơn hàng...</div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="order-detail-container">
        <div className="error-message">
          {error || "Không tìm thấy đơn hàng"}
        </div>
        <button className="back-btn" onClick={() => navigate("/my-orders")}>
          Quay lại danh sách đơn hàng
        </button>
      </div>
    );
  }

  return (
    <>
      <Helmet>
        <title>Chi Tiết Đơn Hàng | ShopSphere - #{id}</title>
        <meta name="description" content={`Xem chi tiết đơn hàng #${id} tại ShopSphere. Thông tin sản phẩm, địa chỉ giao hàng và trạng thái đơn hàng.`} />
      </Helmet>
      <div className="order-detail-container">
      <div className="order-detail-header">
        <button className="back-btn" onClick={() => navigate("/my-orders")}>
          ← Quay lại
        </button>
        <h1>Chi tiết đơn hàng</h1>
      </div>

      <div className="order-detail-content">
        {/* Order Info Section */}
        <div className="order-info-section">
          <div className="section-header">
            <h2>Thông tin đơn hàng</h2>
            <span className={getStatusBadgeClass(order.status)}>
              {getStatusText(order.status)}
            </span>
          </div>

          <div className="info-grid">
            <div className="info-item">
              <span className="label">Mã đơn hàng:</span>
              <span className="value">{order.id}</span>
            </div>
            <div className="info-item">
              <span className="label">Ngày đặt:</span>
              <span className="value">{formatDate(order.createdAt)}</span>
            </div>
            {order.store && (
              <div className="info-item">
                <span className="label">Cửa hàng:</span>
                <span className="value">{order.store.name}</span>
              </div>
            )}
          </div>
        </div>

        {/* Customer Info Section */}
        <div className="customer-info-section">
          <h2>Thông tin người nhận</h2>
          <div className="info-grid">
            <div className="info-item">
              <span className="label">Họ tên:</span>
              <span className="value">{order.customerName}</span>
            </div>
            <div className="info-item">
              <span className="label">Số điện thoại:</span>
              <span className="value">{order.customerPhone}</span>
            </div>
            {order.customerEmail && (
              <div className="info-item">
                <span className="label">Email:</span>
                <span className="value">{order.customerEmail}</span>
              </div>
            )}
            {order.address && (
              <div className="info-item full-width">
                <span className="label">Địa chỉ:</span>
                <span className="value">{order.address}</span>
              </div>
            )}
          </div>
        </div>

        {/* Order Items Section */}
        <div className="order-items-section">
          <h2>Sản phẩm đã đặt</h2>
          <div className="items-list">
            {order.items.map((item) => (
              <div key={item.id} className="item-card">
                {item.product?.imageUrl && (
                  <img
                    src={item.product.imageUrl}
                    alt={item.productName}
                    className="item-image"
                  />
                )}
                <div className="item-info">
                  <h3 className="item-name">{item.productName}</h3>
                  {item.product && (
                    <div className="item-meta">
                      {item.product.brand && (
                        <span className="item-brand">
                          Thương hiệu: {item.product.brand}
                        </span>
                      )}
                      {item.product.category && (
                        <span className="item-category">
                          Danh mục: {item.product.category}
                        </span>
                      )}
                    </div>
                  )}
                  {(item.selectedColor || item.selectedSize) && (
                    <div className="item-variants">
                      {item.selectedColor && (
                        <span>Màu: {item.selectedColor}</span>
                      )}
                      {item.selectedSize && (
                        <span>Size: {item.selectedSize}</span>
                      )}
                    </div>
                  )}
                </div>
                <div className="item-pricing">
                  <div className="item-price">{formatPrice(item.price)}</div>
                  <div className="item-quantity">x{item.quantity}</div>
                  <div className="item-subtotal">
                    {formatPrice(item.price * item.quantity)}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="order-summary">
            <div className="summary-row">
              <span>Tổng cộng:</span>
              <span className="total-amount">{formatPrice(order.total)}</span>
            </div>
          </div>
        </div>

        {/* Actions Section */}
        {order.status === "PENDING" && (
          <div className="order-actions">
            <button
              className="cancel-order-btn"
              onClick={handleCancelOrder}
              disabled={cancelling}
            >
              {cancelling ? "Đang hủy..." : "Hủy đơn hàng"}
            </button>
          </div>
        )}
      </div>
      </div>
    </>
  );
};

export default OrderDetail;
