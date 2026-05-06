import React, { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Outlet } from "react-router-dom";
import Sidebar from "../AdminSidebar/sidebar";
import Header from "../AdminHeader/header";
import "./AdminLayout.scss";

const AdminLayout: React.FC = () => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  useEffect(() => {
    document.body.classList.add("admin-page");
    return () => {
      document.body.classList.remove("admin-page");
    };
  }, []);

  return (
    <>
      <Helmet>
        <title>Quản Trị | ShopSphere - Dashboard</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      <div
        className={`admin-layout ${sidebarCollapsed ? "sidebar-collapsed" : ""}`}
      >
        <Sidebar collapsed={sidebarCollapsed} onToggle={setSidebarCollapsed} />
        <div className="admin-main">
          <Header />
          <main className="admin-content">
            <Outlet />
          </main>
        </div>
      </div>
    </>
  );
};

export default AdminLayout;
