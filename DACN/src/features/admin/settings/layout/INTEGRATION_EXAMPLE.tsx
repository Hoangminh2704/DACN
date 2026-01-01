// Example: How to integrate LayoutManager into your Admin Router

// 1. Import the component
import LayoutManager from "@/features/admin/settings/layout/LayoutManager";

// 2. Add route to your admin router (React Router v6)
import { Routes, Route } from "react-router-dom";

export const AdminSettingsRoutes = () => {
  return (
    <Routes>
      {/* Existing routes */}
      <Route path="/appearance" element={<AppearanceSettings />} />
      <Route path="/general" element={<GeneralSettings />} />
      
      {/* NEW: Layout Manager Route */}
      <Route path="/layout" element={<LayoutManager />} />
    </Routes>
  );
};

// 3. Add to Admin Navigation Menu
// File: src/features/admin/components/Sidebar.tsx

import { Layout, Settings, Store } from "lucide-react";
import { NavLink } from "react-router-dom";

export const AdminSidebar = () => {
  return (
    <aside className="sidebar">
      <nav>
        <ul>
          <li>
            <NavLink to="/admin/settings/general">
              <Settings className="w-5 h-5" />
              <span>General Settings</span>
            </NavLink>
          </li>
          
          <li>
            <NavLink to="/admin/settings/appearance">
              <Store className="w-5 h-5" />
              <span>Appearance</span>
            </NavLink>
          </li>
          
          {/* NEW: Layout Manager Link */}
          <li>
            <NavLink 
              to="/admin/settings/layout"
              className={({ isActive }) => 
                isActive ? "active-link" : "link"
              }
            >
              <Layout className="w-5 h-5" />
              <span>Layout Manager</span>
            </NavLink>
          </li>
        </ul>
      </nav>
    </aside>
  );
};

// 4. Protected Route Example (with authentication)
import { Navigate } from "react-router-dom";

const ProtectedLayoutRoute = () => {
  const token = localStorage.getItem("token");
  const userRole = localStorage.getItem("userRole");
  
  if (!token || userRole !== "MERCHANT") {
    return <Navigate to="/login" replace />;
  }
  
  return <LayoutManager />;
};

// Then use in router:
// <Route path="/layout" element={<ProtectedLayoutRoute />} />

// 5. Full Integration Example
// File: src/App.tsx or src/Router.tsx

import { BrowserRouter, Routes, Route } from "react-router-dom";
import AdminLayout from "@/features/admin/components/AdminLayout";
import LayoutManager from "@/features/admin/settings/layout/LayoutManager";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public routes */}
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        
        {/* Admin routes */}
        <Route path="/admin" element={<AdminLayout />}>
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="settings">
            <Route path="general" element={<GeneralSettings />} />
            <Route path="appearance" element={<AppearanceSettings />} />
            <Route path="layout" element={<LayoutManager />} />
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;

// 6. With TypeScript Path Aliases
// tsconfig.json:
{
  "compilerOptions": {
    "paths": {
      "@/*": ["./src/*"],
      "@features/*": ["./src/features/*"],
      "@components/*": ["./src/components/*"]
    }
  }
}

// Then import:
// import LayoutManager from "@features/admin/settings/layout/LayoutManager";

// 7. Lazy Loading for Better Performance
import { lazy, Suspense } from "react";

const LayoutManager = lazy(() => 
  import("@/features/admin/settings/layout/LayoutManager")
);

// Use with Suspense:
<Route 
  path="/layout" 
  element={
    <Suspense fallback={<LoadingSpinner />}>
      <LayoutManager />
    </Suspense>
  } 
/>

// 8. Breadcrumb Example
import { Link } from "react-router-dom";

export const LayoutManagerPage = () => {
  return (
    <div>
      <nav className="breadcrumb">
        <Link to="/admin">Admin</Link>
        <span>/</span>
        <Link to="/admin/settings">Settings</Link>
        <span>/</span>
        <span>Layout Manager</span>
      </nav>
      
      <LayoutManager />
    </div>
  );
};
