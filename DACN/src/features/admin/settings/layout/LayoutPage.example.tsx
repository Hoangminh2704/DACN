// Test/Demo Page for Layout Manager
// File: src/pages/admin/settings/LayoutPage.tsx
// This is a complete page wrapper for the LayoutManager component

import React from "react";
import LayoutManager from "@/features/admin/settings/layout/LayoutManager";

const LayoutPage: React.FC = () => {
  return (
    <div className="layout-page">
      {/* Page Container */}
      <div className="min-h-screen bg-gray-100">
        {/* Header/Breadcrumb (Optional) */}
        <div className="bg-white border-b">
          <div className="max-w-7xl mx-auto px-4 py-4">
            <nav className="flex items-center space-x-2 text-sm text-gray-600">
              <a href="/admin" className="hover:text-blue-600">
                Admin
              </a>
              <span>/</span>
              <a href="/admin/settings" className="hover:text-blue-600">
                Settings
              </a>
              <span>/</span>
              <span className="text-gray-900 font-semibold">
                Layout Manager
              </span>
            </nav>
          </div>
        </div>

        {/* Main Content */}
        <div className="py-8">
          <LayoutManager />
        </div>

        {/* Footer (Optional) */}
        <footer className="bg-white border-t mt-12">
          <div className="max-w-7xl mx-auto px-4 py-6 text-center text-sm text-gray-500">
            <p>© 2025 DACN Project. Layout Manager v1.0</p>
          </div>
        </footer>
      </div>
    </div>
  );
};

export default LayoutPage;

// ==============================================================
// Alternative: Minimal Page Wrapper
// ==============================================================

export const MinimalLayoutPage: React.FC = () => {
  return (
    <div className="p-4 md:p-8 bg-gray-50 min-h-screen">
      <LayoutManager />
    </div>
  );
};

// ==============================================================
// Alternative: With Sidebar Layout
// ==============================================================

import { Settings, Layout, Store, Users } from "lucide-react";
import { NavLink } from "react-router-dom";

export const LayoutPageWithSidebar: React.FC = () => {
  return (
    <div className="flex min-h-screen bg-gray-100">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r">
        <div className="p-4">
          <h2 className="text-lg font-bold text-gray-900 mb-4">
            Admin Settings
          </h2>
          <nav className="space-y-2">
            <NavLink
              to="/admin/settings/general"
              className={({ isActive }) =>
                `flex items-center space-x-3 px-3 py-2 rounded-lg ${
                  isActive
                    ? "bg-blue-50 text-blue-600"
                    : "text-gray-700 hover:bg-gray-50"
                }`
              }
            >
              <Settings className="w-5 h-5" />
              <span>General</span>
            </NavLink>

            <NavLink
              to="/admin/settings/appearance"
              className={({ isActive }) =>
                `flex items-center space-x-3 px-3 py-2 rounded-lg ${
                  isActive
                    ? "bg-blue-50 text-blue-600"
                    : "text-gray-700 hover:bg-gray-50"
                }`
              }
            >
              <Store className="w-5 h-5" />
              <span>Appearance</span>
            </NavLink>

            <NavLink
              to="/admin/settings/layout"
              className={({ isActive }) =>
                `flex items-center space-x-3 px-3 py-2 rounded-lg ${
                  isActive
                    ? "bg-blue-50 text-blue-600"
                    : "text-gray-700 hover:bg-gray-50"
                }`
              }
            >
              <Layout className="w-5 h-5" />
              <span>Layout Manager</span>
            </NavLink>

            <NavLink
              to="/admin/settings/users"
              className={({ isActive }) =>
                `flex items-center space-x-3 px-3 py-2 rounded-lg ${
                  isActive
                    ? "bg-blue-50 text-blue-600"
                    : "text-gray-700 hover:bg-gray-50"
                }`
              }
            >
              <Users className="w-5 h-5" />
              <span>Users</span>
            </NavLink>
          </nav>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto">
        <div className="p-8">
          <LayoutManager />
        </div>
      </main>
    </div>
  );
};

// ==============================================================
// Route Configuration Example
// ==============================================================

/*
// Add to your router:

import { Routes, Route } from "react-router-dom";
import LayoutPage from "@/pages/admin/settings/LayoutPage";

<Routes>
  <Route path="/admin/settings">
    <Route path="layout" element={<LayoutPage />} />
    // or
    <Route path="layout" element={<MinimalLayoutPage />} />
    // or
    <Route path="layout" element={<LayoutPageWithSidebar />} />
  </Route>
</Routes>

*/
