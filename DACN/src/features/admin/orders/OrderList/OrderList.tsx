import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { getAllOrders } from "../../../../services/adminOrderApi";
import type { Order, OrderStatus } from "../../../../types/order";
import "./OrderList.scss";

const OrderList: React.FC = () => {
  const navigate = useNavigate();
  const [orders, setOrders] = useState<Order[]>([]);
  const [filteredOrders, setFilteredOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<OrderStatus | "ALL">("ALL");

  // Get storeId from localStorage or user's shop data
  const getUserStoreId = (): string => {
    // Priority 1: Check localStorage first
    const storedId = localStorage.getItem("storeId");
    if (storedId) {
      console.log("✅ [OrderList] Found storeId from localStorage:", storedId);
      return storedId;
    }

    // Priority 2: Parse from user data
    try {
      const userStr = localStorage.getItem("user");
      if (!userStr) {
        console.log("⚠️ [OrderList] No user data found in localStorage");
        return "";
      }

      const user = JSON.parse(userStr);

      // Check if user has storeId directly
      if (user.storeId) {
        console.log("✅ [OrderList] Found storeId from user:", user.storeId);
        return user.storeId;
      }

      // If user has shop object
      if (user.shop && user.shop.id) {
        console.log(
          "✅ [OrderList] Found storeId from user.shop:",
          user.shop.id
        );
        return user.shop.id;
      }

      console.log("⚠️ [OrderList] No storeId found in user data");
      return "";
    } catch (err) {
      console.error("❌ [OrderList] Error parsing user data:", err);
      return "";
    }
  };

  const storeId = getUserStoreId();

  useEffect(() => {
    fetchOrders();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    filterOrders();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, orders]);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      setError(null);

      // 🔍 DEBUG LOGGING
      console.log("=== 🔍 ORDER FETCH DEBUG START ===");
      console.log("1️⃣ Admin StoreId:", storeId);

      const userStr = localStorage.getItem("user");
      if (userStr) {
        const user = JSON.parse(userStr);
        console.log("2️⃣ User Role:", user.role);
        console.log("3️⃣ User Shop:", user.shop);
        console.log("4️⃣ User Shop ID:", user.shop?.id);
      }

      console.log("5️⃣ LocalStorage storeId:", localStorage.getItem("storeId"));
      console.log(
        "6️⃣ LocalStorage admin_shop_slug:",
        localStorage.getItem("admin_shop_slug")
      );

      // Validate storeId before API call
      if (!storeId) {
        console.error("❌ [OrderList] No storeId available");
        setError("Store not found. Please login again.");
        setLoading(false);
        return;
      }

      console.log("📥 [OrderList] Fetching orders for storeId:", storeId);
      const response = await getAllOrders({ storeId });

      console.log("7️⃣ API Response:", response);
      console.log("8️⃣ Orders count:", response.orders?.length || 0);

      if (response.orders && response.orders.length > 0) {
        console.log("9️⃣ Sample order:", response.orders[0]);
        console.log(
          "🔟 All order storeIds:",
          response.orders.map((o) => o.storeId)
        );
      }

      console.log("=== 🔍 ORDER FETCH DEBUG END ===");

      if (response.orders) {
        console.log("✅ [OrderList] Loaded orders:", response.orders.length);
        setOrders(response.orders);
      }
    } catch (err: any) {
      console.error("❌ [OrderList] Error fetching orders:", err);
      console.error("Error details:", err.response?.data);
      setError(err.message || "Failed to load orders");
    } finally {
      setLoading(false);
    }
  };

  const filterOrders = () => {
    if (activeTab === "ALL") {
      setFilteredOrders(orders);
    } else {
      setFilteredOrders(orders.filter((order) => order.status === activeTab));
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

  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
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

  const getTabCount = (status: OrderStatus | "ALL"): number => {
    if (status === "ALL") return orders.length;
    return orders.filter((order) => order.status === status).length;
  };

  const handleViewDetails = (orderId: string) => {
    navigate(`/admin/orders/${orderId}`);
  };

  const handleQuickConfirm = async (orderId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    // TODO: Implement quick confirm
    console.log("Quick confirm order:", orderId);
  };

  if (loading) {
    return (
      <div className="order-list-container">
        <div className="loading-state">
          <span className="material-icons-outlined loading-icon">
            hourglass_empty
          </span>
          <p>Loading orders...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="order-list-container">
        <div className="error-state">
          <span className="material-icons-outlined error-icon">error</span>
          <p>{error}</p>
          <button onClick={fetchOrders} className="btn-retry">
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="order-list-container">
      {/* Header */}
      <div className="order-list-header">
        <div className="header-left">
          <h1 className="page-title">
            <span className="material-icons-outlined">shopping_bag</span>
            Orders
          </h1>
          <p className="page-subtitle">Manage and fulfill customer orders</p>
        </div>
        <div className="header-actions">
          <button className="btn-refresh" onClick={fetchOrders}>
            <span className="material-icons-outlined">refresh</span>
            Refresh
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="order-tabs">
        <button
          className={`tab ${activeTab === "ALL" ? "active" : ""}`}
          onClick={() => setActiveTab("ALL")}
        >
          All Orders
          <span className="tab-count">{getTabCount("ALL")}</span>
        </button>
        <button
          className={`tab ${activeTab === "PENDING" ? "active" : ""}`}
          onClick={() => setActiveTab("PENDING")}
        >
          Pending
          <span className="tab-count">{getTabCount("PENDING")}</span>
        </button>
        <button
          className={`tab ${activeTab === "CONFIRMED" ? "active" : ""}`}
          onClick={() => setActiveTab("CONFIRMED")}
        >
          Confirmed
          <span className="tab-count">{getTabCount("CONFIRMED")}</span>
        </button>
        <button
          className={`tab ${activeTab === "SHIPPING" ? "active" : ""}`}
          onClick={() => setActiveTab("SHIPPING")}
        >
          Shipping
          <span className="tab-count">{getTabCount("SHIPPING")}</span>
        </button>
        <button
          className={`tab ${activeTab === "COMPLETED" ? "active" : ""}`}
          onClick={() => setActiveTab("COMPLETED")}
        >
          Completed
          <span className="tab-count">{getTabCount("COMPLETED")}</span>
        </button>
        <button
          className={`tab ${activeTab === "CANCELLED" ? "active" : ""}`}
          onClick={() => setActiveTab("CANCELLED")}
        >
          Cancelled
          <span className="tab-count">{getTabCount("CANCELLED")}</span>
        </button>
      </div>

      {/* Table */}
      <div className="order-table-card">
        {filteredOrders.length === 0 ? (
          <div className="empty-state">
            <span className="material-icons-outlined empty-icon">inbox</span>
            <p className="empty-text">No orders found</p>
            <p className="empty-hint">
              {activeTab === "ALL"
                ? "Orders will appear here once customers place them"
                : `No ${getStatusText(
                    activeTab as OrderStatus
                  ).toLowerCase()} orders`}
            </p>
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="order-table">
              <thead>
                <tr>
                  <th className="col-order-id">Order ID</th>
                  <th className="col-customer">Customer</th>
                  <th className="col-date">Date</th>
                  <th className="col-items">Items</th>
                  <th className="col-total">Total</th>
                  <th className="col-status">Status</th>
                  <th className="col-actions">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredOrders.map((order) => (
                  <tr
                    key={order.id}
                    className="order-row"
                    onClick={() => handleViewDetails(order.id)}
                  >
                    <td className="col-order-id">
                      <span className="order-id-text">
                        #{order.id.slice(0, 8)}
                      </span>
                    </td>
                    <td className="col-customer">
                      <div className="customer-info">
                        <span className="customer-name">
                          {order.customerName}
                        </span>
                        <span className="customer-phone">
                          {order.customerPhone}
                        </span>
                      </div>
                    </td>
                    <td className="col-date">
                      <span className="date-text">
                        {formatDate(order.createdAt)}
                      </span>
                    </td>
                    <td className="col-items">
                      <span className="items-count">
                        {order.items.length} item
                        {order.items.length > 1 ? "s" : ""}
                      </span>
                    </td>
                    <td className="col-total">
                      <span className="total-amount">
                        {formatCurrency(order.total)}
                      </span>
                    </td>
                    <td className="col-status">
                      <span
                        className={`status-badge ${getStatusBadgeClass(
                          order.status
                        )}`}
                      >
                        {getStatusText(order.status)}
                      </span>
                    </td>
                    <td className="col-actions">
                      <div className="action-buttons">
                        {order.status === "PENDING" && (
                          <button
                            className="btn-quick-action btn-confirm"
                            onClick={(e) => handleQuickConfirm(order.id, e)}
                            title="Confirm order"
                          >
                            <span className="material-icons-outlined">
                              check_circle
                            </span>
                          </button>
                        )}
                        <button
                          className="btn-quick-action btn-view"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleViewDetails(order.id);
                          }}
                          title="View details"
                        >
                          <span className="material-icons-outlined">
                            visibility
                          </span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default OrderList;
