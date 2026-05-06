import React, { useState, useEffect } from "react";
import { Helmet } from "react-helmet-async";
import {
  getAddresses,
  deleteAddress,
  setDefaultAddress,
} from "../../../services/customerApi";
import type { Address } from "../../../types/customer";
import AddressModal from "./AddressModal";
import "./AddressList.scss";

const AddressList: React.FC = () => {
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState<boolean>(false);
  const [editingAddress, setEditingAddress] = useState<Address | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  // Re-ensure no-header-padding class (in case MyOrders removed it)
  useEffect(() => {
    document.body.classList.add("no-header-padding");
  }, []);

  useEffect(() => {
    fetchAddresses();
  }, []);

  const fetchAddresses = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await getAddresses();

      if (response.success && response.data) {
        setAddresses(response.data);
      } else {
        setError(response.error || "Failed to load addresses");
      }
    } catch (err) {
      console.error("Error fetching addresses:", err);
      setError("Có lỗi xảy ra khi tải địa chỉ");
    } finally {
      setLoading(false);
    }
  };

  const handleAddNew = () => {
    setEditingAddress(null);
    setShowModal(true);
  };

  const handleEdit = (address: Address) => {
    setEditingAddress(address);
    setShowModal(true);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Bạn có chắc chắn muốn xóa địa chỉ này?")) {
      return;
    }

    try {
      setActionLoading(id);
      const response = await deleteAddress(id);

      if (response.success) {
        setAddresses((prev) => prev.filter((addr) => addr.id !== id));
      } else {
        alert(response.error || "Không thể xóa địa chỉ");
      }
    } catch (error) {
      console.error("Error deleting address:", error);
      alert("Có lỗi xảy ra khi xóa địa chỉ");
    } finally {
      setActionLoading(null);
    }
  };

  const handleSetDefault = async (id: string) => {
    try {
      setActionLoading(id);
      const response = await setDefaultAddress(id);

      if (response.success) {
        // Update local state
        setAddresses((prev) =>
          prev.map((addr) => ({
            ...addr,
            isDefault: addr.id === id,
          }))
        );
      } else {
        alert(response.error || "Không thể đặt làm địa chỉ mặc định");
      }
    } catch (error) {
      console.error("Error setting default address:", error);
      alert("Có lỗi xảy ra");
    } finally {
      setActionLoading(null);
    }
  };

  const handleModalSuccess = () => {
    setShowModal(false);
    setEditingAddress(null);
    fetchAddresses();
  };

  if (loading) {
    return (
      <div className="address-list">
        <div className="address-list__loading">Đang tải...</div>
      </div>
    );
  }

  return (
    <>
      <Helmet>
        <title>Địa Chỉ Giao Hàng | ShopSphere - Quản lý địa chỉ</title>
        <meta name="description" content="Thêm, chỉnh sửa và xóa địa chỉ giao hàng trên ShopSphere. Quản lý danh sách địa chỉ nhận hàng của bạn." />
      </Helmet>
      <div className="address-list">
      <div className="address-list__header">
        <div>
          <h1>Địa chỉ của tôi</h1>
          <p>Quản lý địa chỉ giao hàng</p>
        </div>
        <button className="address-list__add-btn" onClick={handleAddNew}>
          <span className="material-symbols-outlined">add</span>
          <span>Thêm địa chỉ mới</span>
        </button>
      </div>

      {error && <div className="address-list__error">{error}</div>}

      {addresses.length === 0 ? (
        <div className="address-list__empty">
          <span className="material-symbols-outlined">location_off</span>
          <p>Chưa có địa chỉ nào</p>
          <button className="address-list__empty-btn" onClick={handleAddNew}>
            Thêm địa chỉ đầu tiên
          </button>
        </div>
      ) : (
        <div className="address-list__grid">
          {addresses.map((address) => (
            <div key={address.id} className="address-card">
              {/* Header */}
              <div className="address-card__header">
                <div className="address-card__name">{address.name}</div>
                <div className="address-card__badges">
                  {address.isDefault && (
                    <span className="address-card__badge address-card__badge--default">
                      Mặc định
                    </span>
                  )}
                  <span
                    className={`address-card__badge address-card__badge--${address.type}`}
                  >
                    {address.type === "home" ? "Nhà riêng" : "Văn phòng"}
                  </span>
                </div>
              </div>

              {/* Body */}
              <div className="address-card__body">
                <div className="address-card__info">
                  <span className="material-symbols-outlined">phone</span>
                  <span>{address.phone}</span>
                </div>
                <div className="address-card__info">
                  <span className="material-symbols-outlined">location_on</span>
                  <span>{address.fullAddress}</span>
                </div>
              </div>

              {/* Footer */}
              <div className="address-card__footer">
                <button
                  className="address-card__action"
                  onClick={() => handleEdit(address)}
                  disabled={actionLoading === address.id}
                >
                  <span className="material-symbols-outlined">edit</span>
                  <span>Sửa</span>
                </button>
                {!address.isDefault && (
                  <button
                    className="address-card__action"
                    onClick={() => handleDelete(address.id)}
                    disabled={actionLoading === address.id}
                  >
                    <span className="material-symbols-outlined">delete</span>
                    <span>Xóa</span>
                  </button>
                )}
                {!address.isDefault && (
                  <button
                    className="address-card__action address-card__action--primary"
                    onClick={() => handleSetDefault(address.id)}
                    disabled={actionLoading === address.id}
                  >
                    {actionLoading === address.id ? (
                      <span>Đang xử lý...</span>
                    ) : (
                      <>
                        <span className="material-symbols-outlined">
                          check_circle
                        </span>
                        <span>Thiết lập mặc định</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Address Modal */}
      {showModal && (
        <AddressModal
          address={editingAddress}
          onClose={() => {
            setShowModal(false);
            setEditingAddress(null);
          }}
          onSuccess={handleModalSuccess}
        />
      )}
    </div>
    </>
  );
};

export default AddressList;
