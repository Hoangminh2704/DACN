import React, { useState, useEffect, useCallback } from "react";
import "./Customer.scss";
import AdminLoading from "../../../../components/AdminLoading/AdminLoading";
import CustomerDetailModal from "../components/CustomerDetailModal/CustomerDetailModal";
import {
  getCustomers,
  updateCustomerStatus,
} from "../../../../services/adminCustomerApi";

// 1. Đổi tên Interface để không trùng với tên Component
export interface ICustomer {
  id: string;
  name: string | null;
  email: string;
  phone: string | null;
  joinDate: string | Date;
  totalOrders: number;
  totalSpent: number;
  status: "ACTIVE" | "BLOCKED";
}

const Customer: React.FC = () => {
  // State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<ICustomer | null>(
    null,
  );
  const [customers, setCustomers] = useState<ICustomer[]>([]);

  // Loading & Error
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Pagination & Search
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCustomers, setTotalCustomers] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchDebounce, setSearchDebounce] = useState("");

  const limit = 10;

  // Debounce logic
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchDebounce(searchQuery);
      setCurrentPage(1); // Reset về trang 1 khi search thay đổi
    }, 500);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // 2. Dùng useCallback để tối ưu hàm fetchCustomers
  const fetchCustomers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await getCustomers({
        page: currentPage,
        limit,
        search: searchDebounce || undefined,
      });
      setCustomers(response.data);
      setTotalPages(response.totalPages);
      setTotalCustomers(response.total);
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Failed to load customers";
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [currentPage, searchDebounce]);

  // Gọi API khi page hoặc searchDebounce thay đổi
  useEffect(() => {
    fetchCustomers();
  }, [fetchCustomers]);

  const handleViewCustomer = (customer: ICustomer) => {
    setSelectedCustomer(customer);
    setIsModalOpen(true);
  };

  const handleBlockCustomer = async (
    customerId: string,
    currentStatus: string,
  ) => {
    // Optimistic UI Update: Cập nhật giao diện trước khi gọi API để cảm giác nhanh hơn (Optional)
    // Nhưng ở đây ta giữ logic an toàn là gọi API xong mới load lại
    try {
      const newStatus = currentStatus === "ACTIVE" ? "BLOCKED" : "ACTIVE";
      await updateCustomerStatus(customerId, newStatus as "ACTIVE" | "BLOCKED");

      // Load lại danh sách để cập nhật trạng thái mới nhất
      await fetchCustomers();
      alert(
        `Customer ${
          newStatus === "BLOCKED" ? "blocked" : "unblocked"
        } successfully!`,
      );
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Failed to update customer status";
      alert(errorMessage);
    }
  };

  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };

  // Helper formatting functions
  const formatDate = (date: string | Date): string => {
    if (!date) return "N/A";
    const d = new Date(date);
    return d.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const formatCurrency = (amount: number): string => {
    return new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
    }).format(amount);
  };

  return (
    <div className="customer-content">
      {/* Header */}
      <div className="page-header">
        <div className="header-content">
          <h1 className="page-title">Customers</h1>
          <p className="page-subtitle">
            Manage your customer base ({totalCustomers} total)
          </p>
        </div>
        <div className="header-actions">
          <button className="btn-refresh" onClick={fetchCustomers}>
            <span className="material-icons-outlined">refresh</span>
            Refresh
          </button>
        </div>
      </div>

      {/* Search Box */}
      <div className="search-card">
        <div className="search-box">
          <span className="material-icons-outlined search-icon">search</span>
          <input
            type="text"
            placeholder="Search by name, email, or phone..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      {/* Table Card */}
      <div className="customer-card">
        {loading ? (
          <AdminLoading
            message="Loading customers..."
            wrapperClassName="customer-content"
          />
        ) : error ? (
          <div className="error-container">
            <span className="material-icons-outlined">error_outline</span>
            <p>{error}</p>
            <button onClick={fetchCustomers}>Try Again</button>
          </div>
        ) : (
          <>
            <div className="table-container">
              <table className="customer-table">
                <thead>
                  <tr>
                    <th className="checkbox-col">
                      <input title="Select All Customers" type="checkbox" />
                    </th>
                    <th>Customer Info</th>
                    <th>Phone Number</th>
                    <th>Join Date</th>
                    <th>Total Orders</th>
                    <th>Total Spent</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {customers.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="empty-state">
                        <span className="material-icons-outlined">
                          people_outline
                        </span>
                        <p>No customers found</p>
                        {searchQuery && (
                          <small>Try adjusting your search criteria</small>
                        )}
                      </td>
                    </tr>
                  ) : (
                    customers.map((customer) => (
                      <tr key={customer.id}>
                        <td className="checkbox-col">
                          <input
                            title={`Select ${customer.name || customer.email}`}
                            type="checkbox"
                          />
                        </td>
                        <td
                          onClick={() => handleViewCustomer(customer)}
                          className="clickable"
                        >
                          <div className="user-info">
                            <div className="avatar-placeholder">
                              {(customer.name ||
                                customer.email ||
                                "?")[0].toUpperCase()}
                            </div>
                            <div>
                              <p className="name">{customer.name || "N/A"}</p>
                              <p className="email">{customer.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="text-secondary">
                          {customer.phone || "N/A"}
                        </td>
                        <td className="text-secondary">
                          {formatDate(customer.joinDate)}
                        </td>
                        <td>
                          <span className="badge-orders">
                            {customer.totalOrders}
                          </span>
                        </td>
                        <td className="text-bold">
                          {formatCurrency(customer.totalSpent)}
                        </td>
                        <td>
                          <span
                            className={`badge-status ${customer.status.toLowerCase()}`}
                          >
                            {customer.status}
                          </span>
                        </td>
                        <td>
                          <div className="actions">
                            <button
                              className="btn-icon view"
                              onClick={() => handleViewCustomer(customer)}
                              title="View Details"
                            >
                              <span className="material-icons-outlined">
                                visibility
                              </span>
                            </button>
                            <button
                              className={`btn-icon ${
                                customer.status === "ACTIVE"
                                  ? "block"
                                  : "unblock"
                              }`}
                              onClick={() =>
                                handleBlockCustomer(
                                  customer.id,
                                  customer.status,
                                )
                              }
                              title={
                                customer.status === "ACTIVE"
                                  ? "Block Customer"
                                  : "Unblock Customer"
                              }
                            >
                              <span className="material-icons-outlined">
                                {customer.status === "ACTIVE"
                                  ? "block"
                                  : "check_circle"}
                              </span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="pagination-wrapper">
                <nav className="pagination">
                  <button
                    className="page-btn"
                    onClick={() => handlePageChange(currentPage - 1)}
                    disabled={currentPage === 1}
                  >
                    Previous
                  </button>

                  {/* Logic render số trang đơn giản */}
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                    (page) => (
                      // Chỉ hiển thị trang nếu tổng trang ít, hoặc logic hiển thị ... (rút gọn ở đây cho đơn giản)
                      <button
                        key={page}
                        className={`page-btn ${
                          currentPage === page ? "active" : ""
                        }`}
                        onClick={() => handlePageChange(page)}
                      >
                        {page}
                      </button>
                    ),
                  )}

                  <button
                    className="page-btn"
                    onClick={() => handlePageChange(currentPage + 1)}
                    disabled={currentPage === totalPages}
                  >
                    Next
                  </button>
                </nav>
                <div className="pagination-info">
                  Showing page {currentPage} of {totalPages}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* 3. Truyền đúng type, không dùng "as any" */}
      {selectedCustomer && (
        <CustomerDetailModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          customer={selectedCustomer}
        />
      )}
    </div>
  );
};

export default Customer;
