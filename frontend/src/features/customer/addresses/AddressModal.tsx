import React, { useState, useEffect } from "react";
import { createAddress, updateAddress } from "../../../services/customerApi";
import type { Address, AddressFormData } from "../../../types/customer";
import "./AddressModal.scss";

interface AddressModalProps {
  address: Address | null;
  onClose: () => void;
  onSuccess: () => void;
}

const AddressModal: React.FC<AddressModalProps> = ({
  address,
  onClose,
  onSuccess,
}) => {
  const [formData, setFormData] = useState<AddressFormData>({
    name: "",
    phone: "",
    province: "",
    district: "",
    ward: "",
    street: "",
    type: "home",
    isDefault: false,
  });
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (address) {
      // Parse fullAddress back to individual fields (simplified)
      // In real app, you'd have separate fields or use address API
      setFormData({
        name: address.name,
        phone: address.phone,
        province: address.province || "",
        district: address.district || "",
        ward: address.ward || "",
        street: address.street || "",
        type: address.type,
        isDefault: address.isDefault,
      });
    }
  }, [address]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value, type } = e.target;

    if (type === "checkbox") {
      const checked = (e.target as HTMLInputElement).checked;
      setFormData((prev) => ({ ...prev, [name]: checked }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Validation
    if (
      !formData.name ||
      !formData.phone ||
      !formData.province ||
      !formData.district ||
      !formData.street
    ) {
      setError("Vui lòng điền đầy đủ thông tin bắt buộc");
      return;
    }

    try {
      setLoading(true);
      let response;

      if (address) {
        // Update existing
        response = await updateAddress(address.id, formData);
      } else {
        // Create new
        response = await createAddress(formData);
      }

      if (response.success) {
        onSuccess();
      } else {
        setError(response.error || "Có lỗi xảy ra");
      }
    } catch (err) {
      console.error("Error saving address:", err);
      setError("Có lỗi xảy ra khi lưu địa chỉ");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="address-modal">
      <div className="address-modal__overlay" onClick={onClose} />
      <div className="address-modal__content">
        <div className="address-modal__header">
          <h2>{address ? "Sửa địa chỉ" : "Thêm địa chỉ mới"}</h2>
          <button
            className="address-modal__close"
            onClick={onClose}
            aria-label="Đóng"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <form className="address-modal__form" onSubmit={handleSubmit}>
          {error && <div className="address-modal__error">{error}</div>}

          <div className="address-modal__form-row">
            <div className="address-modal__form-group">
              <label htmlFor="name">
                Họ và tên <span className="required">*</span>
              </label>
              <input
                type="text"
                id="name"
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="Nhập họ và tên"
                required
              />
            </div>

            <div className="address-modal__form-group">
              <label htmlFor="phone">
                Số điện thoại <span className="required">*</span>
              </label>
              <input
                type="tel"
                id="phone"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                placeholder="Nhập số điện thoại"
                pattern="[0-9]{10,11}"
                required
              />
            </div>
          </div>

          <div className="address-modal__form-row">
            <div className="address-modal__form-group">
              <label htmlFor="province">
                Tỉnh/Thành phố <span className="required">*</span>
              </label>
              <input
                type="text"
                id="province"
                name="province"
                value={formData.province}
                onChange={handleChange}
                placeholder="Ví dụ: TP. Hồ Chí Minh"
                required
              />
            </div>

            <div className="address-modal__form-group">
              <label htmlFor="district">
                Quận/Huyện <span className="required">*</span>
              </label>
              <input
                type="text"
                id="district"
                name="district"
                value={formData.district}
                onChange={handleChange}
                placeholder="Ví dụ: Quận 1"
                required
              />
            </div>
          </div>

          <div className="address-modal__form-group">
            <label htmlFor="ward">Phường/Xã</label>
            <input
              type="text"
              id="ward"
              name="ward"
              value={formData.ward}
              onChange={handleChange}
              placeholder="Ví dụ: Phường Bến Nghé"
            />
          </div>

          <div className="address-modal__form-group">
            <label htmlFor="street">
              Địa chỉ cụ thể <span className="required">*</span>
            </label>
            <input
              type="text"
              id="street"
              name="street"
              value={formData.street}
              onChange={handleChange}
              placeholder="Số nhà, tên đường"
              required
            />
          </div>

          <div className="address-modal__form-group">
            <label htmlFor="type">Loại địa chỉ</label>
            <select
              id="type"
              name="type"
              value={formData.type}
              onChange={handleChange}
            >
              <option value="home">Nhà riêng</option>
              <option value="office">Văn phòng</option>
            </select>
          </div>

          <div className="address-modal__form-group address-modal__form-group--checkbox">
            <label>
              <input
                type="checkbox"
                name="isDefault"
                checked={formData.isDefault}
                onChange={handleChange}
              />
              <span>Đặt làm địa chỉ mặc định</span>
            </label>
          </div>

          <div className="address-modal__actions">
            <button
              type="button"
              className="address-modal__btn address-modal__btn--cancel"
              onClick={onClose}
              disabled={loading}
            >
              Hủy
            </button>
            <button
              type="submit"
              className="address-modal__btn address-modal__btn--submit"
              disabled={loading}
            >
              {loading ? "Đang lưu..." : "Lưu địa chỉ"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddressModal;
