import React, { useState, useEffect } from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { getDashboardStats } from "../../../../services/adminStatsApi";
import type { DashboardStats } from "../../../../services/adminStatsApi";
import "./Dashboard.scss";
import AdminLoading from "../../../../components/AdminLoading/AdminLoading";

const Dashboard: React.FC = () => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchDashboardStats();
  }, []);

  const fetchDashboardStats = async () => {
    try {
      setLoading(true);
      const data = await getDashboardStats();
      setStats(data);
      setError(null);
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Failed to load dashboard stats";
      setError(errorMessage);
      console.error("Error fetching dashboard stats:", err);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (value: number): string => {
    return new Intl.NumberFormat("vi-VN").format(value) + " VNĐ";
  };

  const formatCurrencyShort = (value: number): string => {
    return new Intl.NumberFormat("vi-VN").format(value);
  };

  const formatGrowth = (growth: number): string => {
    const sign = growth >= 0 ? "+" : "";
    return `${sign}${growth.toFixed(1)}%`;
  };

  const getGrowthColor = (growth: number): string => {
    if (growth > 0) return "green";
    if (growth < 0) return "red";
    return "gray";
  };

  if (loading) {
    return (
      <AdminLoading
        message="Loading dashboard..."
        wrapperClassName="dashboard-content"
      />
    );
  }

  if (error) {
    return (
      <div className="dashboard-content">
        <div className="error-state">
          <span className="material-icons-outlined">error_outline</span>
          <p>{error}</p>
          <button onClick={fetchDashboardStats} className="retry-btn">
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (!stats) return null;

  return (
    <div className="dashboard-content">
      {/* Stats Grid */}
      <div className="stats-grid">
        {/* Total Revenue */}
        <div className="stat-card">
          <div className="stat-header">
            <span className="stat-label">Total Revenue</span>
            <span
              className={`growth-badge ${getGrowthColor(stats.revenueGrowth)}`}
            >
              {formatGrowth(stats.revenueGrowth)}
            </span>
          </div>
          <p className="stat-value">{formatCurrency(stats.totalRevenue)}</p>
          <p className="stat-desc">Last 30 days</p>
        </div>

        {/* Total Orders */}
        <div className="stat-card">
          <div className="stat-header">
            <span className="stat-label">Orders</span>
            <span
              className={`growth-badge ${getGrowthColor(stats.ordersGrowth)}`}
            >
              {formatGrowth(stats.ordersGrowth)}
            </span>
          </div>
          <p className="stat-value">{stats.totalOrders.toLocaleString()}</p>
          <p className="stat-desc">Last 30 days</p>
        </div>

        {/* Total Products */}
        <div className="stat-card">
          <div className="stat-header">
            <span className="stat-label">Products</span>
            <span
              className={`growth-badge ${getGrowthColor(stats.productsGrowth)}`}
            >
              {formatGrowth(stats.productsGrowth)}
            </span>
          </div>
          <p className="stat-value">{stats.totalProducts.toLocaleString()}</p>
          <p className="stat-desc">Active listings</p>
        </div>

        {/* Total Customers */}
        <div className="stat-card">
          <div className="stat-header">
            <span className="stat-label">Customers</span>
            <span
              className={`growth-badge ${getGrowthColor(
                stats.customersGrowth,
              )}`}
            >
              {formatGrowth(stats.customersGrowth)}
            </span>
          </div>
          <p className="stat-value">{stats.totalCustomers.toLocaleString()}</p>
          <p className="stat-desc">Last 30 days</p>
        </div>
      </div>

      {/* Main Content Split: Chart + Recent Orders */}
      <div className="content-split">
        {/* Left: Sales Chart */}
        <div className="chart-section card">
          <div className="section-header">
            <div>
              <h2>Revenue Analytics</h2>
              <p>Last 7 days performance</p>
            </div>
          </div>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={stats.salesOverTime}>
                <defs>
                  <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0f766e" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#0f766e" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  dataKey="name"
                  stroke="#64748b"
                  style={{ fontSize: "12px" }}
                />
                <YAxis
                  stroke="#64748b"
                  style={{ fontSize: "12px" }}
                  tickFormatter={(value) =>
                    new Intl.NumberFormat("vi-VN").format(value)
                  }
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#fff",
                    border: "1px solid #e2e8f0",
                    borderRadius: "8px",
                    padding: "12px",
                  }}
                  formatter={(value: number | undefined) =>
                    value !== undefined
                      ? [formatCurrencyShort(value) + " VNĐ", "Sales"]
                      : ["0 VNĐ", "Sales"]
                  }
                />
                <Area
                  type="monotone"
                  dataKey="sales"
                  stroke="#0f766e"
                  strokeWidth={2}
                  fill="url(#colorSales)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Right: Recent Orders */}
        <div className="recent-orders-section card">
          <h2>Recent Orders</h2>
          <div className="orders-list">
            {stats.recentOrders.length === 0 ? (
              <div className="empty-state">
                <span className="material-icons-outlined">shopping_bag</span>
                <p>No orders yet</p>
              </div>
            ) : (
              stats.recentOrders.map((order) => (
                <div className="order-item" key={order.id}>
                  <div className="order-info">
                    <p className="order-id">{order.id}</p>
                    <p className="customer-name">{order.customerName}</p>
                  </div>
                  <div className="order-meta">
                    <p className="order-total">{formatCurrency(order.total)}</p>
                    <span
                      className={`status-badge ${order.status.toLowerCase()}`}
                    >
                      {order.status}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
