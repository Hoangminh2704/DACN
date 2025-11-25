// import React from "react";
import Header from "../../../Component/admin/header/header";
import Sidebar from "../../../Component/admin/sidebar/sidebar";
import Dashboard from "../../../Component/admin/content/dashBoard/dashBoard";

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
