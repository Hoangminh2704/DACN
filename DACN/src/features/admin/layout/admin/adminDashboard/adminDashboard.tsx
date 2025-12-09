// import React from "react";
import Header from "../../AdminHeader/header";
import Sidebar from "../../AdminSidebar/sidebar";
import Dashboard from "../../../dashboard/dashBoard/dashBoard";

function adminDashboard() {
  return (
    <>
      <Header />
      <Sidebar />
      <Dashboard />
    </>
  );
}

export default adminDashboard;
