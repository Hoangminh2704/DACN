import React, { useState } from "react";
import "./Dashboard.scss";

const Dashboard: React.FC = () => {
  const [showAllActivities, setShowAllActivities] = useState(false);

  const activities = [
    {
      icon: "check",
      color: "green",
      title: "New order received",
      subtitle: "Order #4521 - $234.00",
      time: "2 minutes ago",
    },
    {
      icon: "person",
      color: "blue",
      title: "New customer registered",
      subtitle: "Sarah Johnson joined",
      time: "15 minutes ago",
    },
    {
      icon: "inventory_2",
      color: "purple",
      title: "Product updated",
      subtitle: "Smart Watch Pro inventory",
      time: "1 hour ago",
    },
    {
      icon: "local_shipping",
      color: "orange",
      title: "Order shipped",
      subtitle: "Order #4518 dispatched",
      time: "2 hours ago",
    },
    {
      icon: "priority_high",
      color: "red",
      title: "Low stock alert",
      subtitle: "Wireless Earbuds - 5 left",
      time: "3 hours ago",
    },
    {
      icon: "star",
      color: "cyan",
      title: "New review posted",
      subtitle: "5-star review on Laptop Pro",
      time: "5 hours ago",
    },
  ];

  const displayedActivities = showAllActivities
    ? activities
    : activities.slice(0, 3);

  return (
    <div className="dashboard-content">
      {/* Search Bar */}
      <div className="search-section">
        <span className="material-icons-outlined search-icon">search</span>
        <input
          type="text"
          placeholder="Search products, orders, customers..."
          className="search-input"
        />
      </div>

      {/* Stats Grid */}
      <div className="stats-grid">
        {/* Card 1 */}
        <div className="stat-card">
          <div className="card-header">
            <div className="icon-box teal">
              <span className="material-icons-outlined">attach_money</span>
            </div>
            <div className="badge green">+12.5%</div>
          </div>
          <p className="stat-label">Total Sales</p>
          <p className="stat-value">$54,239</p>
          <p className="stat-desc">Last 30 days</p>
        </div>

        {/* Card 2 */}
        <div className="stat-card">
          <div className="card-header">
            <div className="icon-box teal">
              <span className="material-icons-outlined">shopping_bag</span>
            </div>
            <div className="badge green">+8.2%</div>
          </div>
          <p className="stat-label">New Orders</p>
          <p className="stat-value">1,428</p>
          <p className="stat-desc">Last 30 days</p>
        </div>

        {/* Card 3 */}
        <div className="stat-card">
          <div className="card-header">
            <div className="icon-box teal">
              <span className="material-icons-outlined">inventory</span>
            </div>
            <div className="badge blue">+24</div>
          </div>
          <p className="stat-label">Total Products</p>
          <p className="stat-value">892</p>
          <p className="stat-desc">Active listings</p>
        </div>

        {/* Card 4 */}
        <div className="stat-card">
          <div className="card-header">
            <div className="icon-box teal">
              <span className="material-icons-outlined">person_add</span>
            </div>
            <div className="badge green">+18.7%</div>
          </div>
          <p className="stat-label">Customer Growth</p>
          <p className="stat-value">3,842</p>
          <p className="stat-desc">Total customers</p>
        </div>
      </div>

      {/* Main Content Split: Chart + Activity */}
      <div className="content-split">
        {/* Left: Chart */}
        <div className="chart-section card">
          <div className="section-header">
            <div>
              <h2>Revenue Analytics</h2>
              <p>Last 30 days performance</p>
            </div>
            <div className="time-filter">
              <button className="active">30 Days</button>
              <button>90 Days</button>
            </div>
          </div>
          <div className="chart-placeholder">
            {/* Ở đây bạn có thể nhúng thư viện ChartJS hoặc Recharts sau này */}
            <img
              src="https://via.placeholder.com/800x300/f1f5f9/0f172a?text=Revenue+Chart+Placeholder"
              alt="Chart"
            />
          </div>
        </div>

        {/* Right: Recent Activity */}
        <div className="activity-section card">
          <h2>Recent Activity</h2>
          <div className="activity-list">
            {displayedActivities.map((activity, index) => (
              <div className="activity-item" key={index}>
                <div className={`icon-circle ${activity.color}`}>
                  <span className="material-icons-outlined">
                    {activity.icon}
                  </span>
                </div>
                <div className="item-content">
                  <p className="title">{activity.title}</p>
                  <p className="subtitle">{activity.subtitle}</p>
                  <p className="time">{activity.time}</p>
                </div>
              </div>
            ))}
          </div>
          <button
            className="view-all-btn"
            onClick={() => setShowAllActivities(!showAllActivities)}
          >
            {showAllActivities ? "Show Less" : "View All Activity"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
