import React, { useEffect } from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "../../Component/admin/sidebar/sidebar";
import Header from "../../Component/admin/header/header";
import "./AdminLayout.scss";

const AdminLayout: React.FC = () => {
  useEffect(() => {
    document.body.classList.add("admin-page");
    return () => {
      document.body.classList.remove("admin-page");
    };
  }, []);

  return (
    <div className="admin-layout">
      <Sidebar />
      <div className="admin-main">
        <Header />
        <main className="admin-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
