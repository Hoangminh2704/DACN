import React, { useState, useEffect } from "react";
import "./Customer.scss";
import CustomerDetailModal from "../components/CustomerDetailModal/CustomerDetailModal";
import { useAdmin } from "@shared/contexts/AdminContext";

// Định nghĩa kiểu dữ liệu Khách hàng
interface Customer {
  id: string;
  username: string;
  email: string;
  phoneNumber: string;
  address: string;
  createdAt: string;
  totalOrders: number;
  totalSpent: number;
  lastOrderDate: string | null;
}

const Customer: React.FC = () => {
  const { shop } = useAdmin();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(
    null
  );
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    if (shop?.id) {
      fetchCustomers();
    }
  }, [shop?.id]);

  const fetchCustomers = async () => {
    try {
      setLoading(true);
      const response = await fetch(
        `http://localhost:4000/api/stores/${shop?.id}/customers`
      );
      if (!response.ok) throw new Error("Failed to fetch customers");
      const data = await response.json();
      setCustomers(data);
      setError(null);
    } catch (err) {
      console.error("Error fetching customers:", err);
      setError("Không thể tải danh sách khách hàng");
    } finally {
      setLoading(false);
    }
  };

  const handleViewCustomer = (customer: Customer) => {
    setSelectedCustomer(customer);
    setIsModalOpen(true);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("vi-VN", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
    }).format(amount);
  };

  const filteredCustomers = customers.filter((customer) => {
    const searchLower = searchQuery.toLowerCase();
    return (
      customer.username.toLowerCase().includes(searchLower) ||
      customer.email.toLowerCase().includes(searchLower) ||
      customer.phoneNumber.includes(searchQuery)
    );
  });

  return (
    <div className="customer-content">
      <div className="customer-card">
        {/* --- Toolbar: Search & Actions --- */}
        <div className="toolbar">
          <div className="left-actions">
            <div className="search-box">
              <span className="material-icons-outlined search-icon">
                search
              </span>
              <input
                type="text"
                placeholder="Tìm kiếm khách hàng..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <button className="btn-filter">
              <span className="material-icons-outlined">filter_list</span>
              Filter
            </button>
          </div>
          <button className="btn-export">
            <span className="material-icons-outlined">download</span>
            Export CSV
          </button>
        </div>

        {/* Loading / Error State */}
        {loading && (
          <div className="loading-state">
            <p>Đang tải danh sách khách hàng...</p>
          </div>
        )}

        {error && (
          <div className="error-state">
            <p>{error}</p>
            <button onClick={fetchCustomers}>Thử lại</button>
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && filteredCustomers.length === 0 && (
          <div className="empty-state">
            <p>
              {searchQuery
                ? "Không tìm thấy khách hàng phù hợp"
                : "Chưa có khách hàng nào"}
            </p>
          </div>
        )}

        {/* --- Data Table --- */}
        {!loading && !error && filteredCustomers.length > 0 && (
          <>
            <div className="table-container">
              <table className="customer-table">
                <thead>
                  <tr>
                    <th className="checkbox-col">
                      <input title="Select All Customers" type="checkbox" />
                    </th>
                    <th>Thông tin khách hàng</th>
                    <th>Số điện thoại</th>
                    <th>Ngày tham gia</th>
                    <th>Tổng đơn</th>
                    <th>Tổng chi tiêu</th>
                    <th>Đơn gần nhất</th>
                    <th>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCustomers.map((customer) => (
                    <tr key={customer.id}>
                      <td className="checkbox-col">
                        <input
                          title={`Select ${customer.username}`}
                          type="checkbox"
                        />
                      </td>
                      <td
                        onClick={() => handleViewCustomer(customer)}
                        style={{ cursor: "pointer" }}
                      >
                        <div className="user-info">
                          <div className="avatar-placeholder">
                            {customer.username.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <p className="name">{customer.username}</p>
                            <p className="email">{customer.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="text-secondary">{customer.phoneNumber}</td>
                      <td className="text-secondary">
                        {formatDate(customer.createdAt)}
                      </td>
                      <td>
                        <span className="badge-orders">
                          {customer.totalOrders}
                        </span>
                      </td>
                      <td className="text-bold">
                        {formatCurrency(customer.totalSpent)}
                      </td>
                      <td className="text-secondary">
                        {customer.lastOrderDate
                          ? formatDate(customer.lastOrderDate)
                          : "Chưa có"}
                      </td>
                      <td>
                        <div className="actions">
                          <button
                            className="btn-icon view"
                            onClick={() => handleViewCustomer(customer)}
                            title="Xem chi tiết"
                          >
                            <span className="material-icons-outlined">
                              visibility
                            </span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* --- Pagination --- */}
            <div className="pagination-wrapper">
              <div className="showing-info">
                Hiển thị {filteredCustomers.length} khách hàng
              </div>
            </div>
          </>
        )}
      </div>

      {/* Customer Detail Modal */}
      <CustomerDetailModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        customer={selectedCustomer}
      />
    </div>
  );
};

export default Customer;
