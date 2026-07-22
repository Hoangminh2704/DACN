import React, { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link, useNavigate } from "react-router-dom";
import { getMyOrders } from "../../../services/orderApi";
import type { Order, OrderStatus } from "../../../types/order";
import "./MyOrders.scss";

interface MyOrdersProps {
  showBackButton?: boolean;
}

const MyOrders: React.FC<MyOrdersProps> = ({ showBackButton = true }) => {
  const navigate = useNavigate();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState<OrderStatus | "ALL">("ALL");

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
    const fetchOrders = async () => {
      try {
        setLoading(true);
        setError(null);

        // Debug: Check if user is logged in
        const token = localStorage.getItem("auth_token");
        const user = localStorage.getItem("user");
        console.log("🔐 Auth Token:", token);
        console.log("👤 User:", user);

        // Decode token để xem userId
        if (token) {
          try {
            const decoded = JSON.parse(atob(token));
            console.log("🔍 Decoded token:", decoded);
            console.log("👤 userId from token:", decoded.userId);
            console.log(
              "🏪 Looking for orders with customerId:",
              decoded.userId
            );
          } catch (e) {
            console.error("❌ Failed to decode token:", e);
          }
        }

        const response = await getMyOrders();
        console.log("📦 API Response:", response);

        if (response.success && response.orders) {
          console.log("✅ Orders found:", response.orders.length);
          setOrders(response.orders);
        } else {
          console.log("❌ No orders or error:", response.error);
          setError(response.error || "Failed to load orders");
        }
      } catch (err) {
        console.error("❌ Error fetching orders:", err);
        setError(
          err instanceof Error ? err.message : "An unknown error occurred"
        );
      } finally {
        setLoading(false);
      }
    };

    fetchOrders();
  }, []);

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

  const formatPrice = (price: number): string => {
    return new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
    }).format(price);
  };

  const formatDate = (dateString: string): string => {
    return new Date(dateString).toLocaleDateString("vi-VN", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const filteredOrders =
    filterStatus === "ALL"
      ? orders
      : orders.filter((order) => order.status === filterStatus);

  if (loading) {
    return (
      <div className="my-orders-container">
        <div className="loading">Đang tải đơn hàng...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="my-orders-container">
        <div className="error-message">{error}</div>
      </div>
    );
  }

  return (
    <>
      <Helmet>
        <title>Đơn Hàng Của Tôi | ShopSphere - Lịch sử mua hàng</title>
        <meta name="description" content="Xem toàn bộ đơn hàng của bạn tại ShopSphere. Theo dõi trạng thái, chi tiết sản phẩm và lịch sử mua hàng." />
      </Helmet>
      <div className="my-orders-container">
      <div className="my-orders-header">
        {showBackButton && (
          <button className="back-btn" onClick={() => navigate("/customer/orders")}>
            ← Quay lại
          </button>
        )}
        <h1>Đơn hàng của tôi</h1>
        <div className="filter-buttons">
          <button
            className={filterStatus === "ALL" ? "active" : ""}
            onClick={() => setFilterStatus("ALL")}
          >
            Tất cả ({orders.length})
          </button>
          <button
            className={filterStatus === "PENDING" ? "active" : ""}
            onClick={() => setFilterStatus("PENDING")}
          >
            Chờ xác nhận ({orders.filter((o) => o.status === "PENDING").length})
          </button>
          <button
            className={filterStatus === "CONFIRMED" ? "active" : ""}
            onClick={() => setFilterStatus("CONFIRMED")}
          >
            Đã xác nhận ({orders.filter((o) => o.status === "CONFIRMED").length}
            )
          </button>
          <button
            className={filterStatus === "SHIPPING" ? "active" : ""}
            onClick={() => setFilterStatus("SHIPPING")}
          >
            Đang giao ({orders.filter((o) => o.status === "SHIPPING").length})
          </button>
          <button
            className={filterStatus === "COMPLETED" ? "active" : ""}
            onClick={() => setFilterStatus("COMPLETED")}
          >
            Hoàn thành ({orders.filter((o) => o.status === "COMPLETED").length})
          </button>
          <button
            className={filterStatus === "CANCELLED" ? "active" : ""}
            onClick={() => setFilterStatus("CANCELLED")}
          >
            Đã hủy ({orders.filter((o) => o.status === "CANCELLED").length})
          </button>
        </div>
      </div>

      {filteredOrders.length === 0 ? (
        <div className="no-orders">
          <p>Không có đơn hàng nào</p>
        </div>
      ) : (
        <div className="orders-list">
          {filteredOrders.map((order) => (
            <div key={order.id} className="order-card">
              <div className="order-card-header">
                <div className="order-info">
                  <span className="order-id">Mã đơn: {order.id}</span>
                  {order.store && (
                    <span className="store-name">
                      Cửa hàng: {order.store.name}
                    </span>
                  )}
                </div>
                <span className={getStatusBadgeClass(order.status)}>
                  {getStatusText(order.status)}
                </span>
              </div>

              <div className="order-card-body">
                <div className="order-items">
                  {order.items.slice(0, 3).map((item) => (
                    <div key={item.id} className="order-item">
                      {item.product?.imageUrl && (
                        <img
                          src={item.product.imageUrl}
                          alt={item.productName}
                          className="item-image"
                        />
                      )}
                      <div className="item-details">
                        <span className="item-name">{item.productName}</span>
                        <span className="item-quantity">x{item.quantity}</span>
                      </div>
                      <span className="item-price">
                        {formatPrice(item.price)}
                      </span>
                    </div>
                  ))}
                  {order.items.length > 3 && (
                    <div className="more-items">
                      +{order.items.length - 3} sản phẩm khác
                    </div>
                  )}
                </div>
              </div>

              <div className="order-card-footer">
                <div className="order-date">
                  Ngày đặt: {formatDate(order.createdAt)}
                </div>
                <div className="order-total">
                  <span>Tổng tiền:</span>
                  <span className="total-amount">
                    {formatPrice(order.total)}
                  </span>
                </div>
                <Link to={`/my-orders/${order.id}`} className="view-detail-btn">
                  Xem chi tiết
                </Link>
              </div>
            </div>
          ))}
        </div>
        )}
    </div>
    </>
  );
};

export default MyOrders;
