import React, { useState } from "react";
import "./Customer.scss";
import CustomerDetailModal from "../components/CustomerDetailModal/CustomerDetailModal";

// Định nghĩa kiểu dữ liệu Khách hàng
interface Customer {
  id: number;
  name: string;
  email: string;
  phone: string;
  joinDate: string;
  totalOrders: number;
  totalSpent: number;
  status: "Active" | "Blocked";
  avatar: string;
}

// Dữ liệu mẫu (Mock Data) lấy từ HTML của bạn
const mockCustomers: Customer[] = [
  {
    id: 1,
    name: "Sarah Johnson",
    email: "sarah.johnson@email.com",
    phone: "+1 (555) 123-4567",
    joinDate: "Mar 15, 2024",
    totalOrders: 24,
    totalSpent: 2340,
    status: "Active",
    avatar: "https://i.pravatar.cc/150?img=1",
  },
  {
    id: 2,
    name: "Michael Chen",
    email: "michael.chen@email.com",
    phone: "+1 (555) 987-6543",
    joinDate: "Feb 28, 2024",
    totalOrders: 18,
    totalSpent: 1850,
    status: "Blocked",
    avatar: "https://i.pravatar.cc/150?img=2",
  },
  {
    id: 3,
    name: "Emily Rodriguez",
    email: "emily.rodriguez@email.com",
    phone: "+1 (555) 456-7890",
    joinDate: "Jan 10, 2024",
    totalOrders: 31,
    totalSpent: 3120,
    status: "Active",
    avatar: "https://i.pravatar.cc/150?img=5",
  },
  {
    id: 4,
    name: "David Thompson",
    email: "david.thompson@email.com",
    phone: "+1 (555) 234-5678",
    joinDate: "Dec 20, 2023",
    totalOrders: 12,
    totalSpent: 980,
    status: "Active",
    avatar: "https://i.pravatar.cc/150?img=11",
  },
  {
    id: 5,
    name: "Lisa Anderson",
    email: "lisa.anderson@email.com",
    phone: "+1 (555) 345-6789",
    joinDate: "Nov 15, 2023",
    totalOrders: 27,
    totalSpent: 2750,
    status: "Active",
    avatar: "https://i.pravatar.cc/150?img=9",
  },
];

const Customer: React.FC = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(
    null
  );

  const handleViewCustomer = (customer: Customer) => {
    setSelectedCustomer(customer);
    setIsModalOpen(true);
  };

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
              <input type="text" placeholder="Search Customer..." />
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

        {/* --- Data Table --- */}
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
              {mockCustomers.map((customer) => (
                <tr key={customer.id}>
                  <td className="checkbox-col">
                    <input title={`Select ${customer.name}`} type="checkbox" />
                  </td>
                  <td
                    onClick={() => handleViewCustomer(customer)}
                    style={{ cursor: "pointer" }}
                  >
                    <div className="user-info">
                      <img
                        src={customer.avatar}
                        alt={customer.name}
                        className="avatar"
                      />
                      <div>
                        <p className="name">{customer.name}</p>
                        <p className="email">{customer.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="text-secondary">{customer.phone}</td>
                  <td className="text-secondary">{customer.joinDate}</td>
                  <td>
                    <span className="badge-orders">{customer.totalOrders}</span>
                  </td>
                  <td className="text-bold">
                    ${customer.totalSpent.toLocaleString()}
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
                      <button className="btn-icon edit">
                        <span className="material-icons-outlined">edit</span>
                      </button>
                      <button className="btn-icon delete">
                        <span className="material-icons-outlined">delete</span>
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
          <nav className="pagination">
            <button className="page-btn">Previous</button>
            <button className="page-btn active">1</button>
            <button className="page-btn">2</button>
            <button className="page-btn">3</button>
            <button className="page-btn">Next</button>
          </nav>
        </div>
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
