import { useState } from "react";
import Header from "../../AdminHeader/header";
import Sidebar from "../../AdminSidebar/sidebar";
import Dashboard from "../../../dashboard/dashBoard/dashBoard";

function adminDashboard() {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <>
      <Header />
      <Sidebar collapsed={collapsed} onToggle={setCollapsed} />
      <Dashboard />
    </>
  );
}

export default adminDashboard;
