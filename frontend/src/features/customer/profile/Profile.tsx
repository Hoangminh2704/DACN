import React, { useState, useRef, useEffect } from "react";
import { Helmet } from "react-helmet-async";
import { useOutletContext } from "react-router-dom";
import { updateProfile, uploadAvatar } from "../../../services/customerApi";
import type { CustomerProfile } from "../../../types/customer";
import {
  GENDER_OPTIONS,
  OCCUPATION_OPTIONS,
  INTEREST_OPTIONS,
} from "../../../types/customer";
import "./Profile.scss";

interface OutletContext {
  profile: CustomerProfile;
  setProfile: React.Dispatch<React.SetStateAction<CustomerProfile | null>>;
}

const Profile: React.FC = () => {
  const { profile, setProfile } = useOutletContext<OutletContext>();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [formData, setFormData] = useState({
    fullName: profile.fullName || "",
    phone: profile.phone || "",
    gender: profile.gender || null,
    dateOfBirth: profile.dateOfBirth || "",
    occupation: profile.occupation || null,
    interests: profile.interests || [],
  });

  const [avatarPreview, setAvatarPreview] = useState<string | null>(
    profile.avatar
  );
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Re-ensure no-header-padding class (in case MyOrders removed it)
  useEffect(() => {
    document.body.classList.add("no-header-padding");
  }, []);

  // Update form when profile changes
  useEffect(() => {
    setFormData({
      fullName: profile.fullName || "",
      phone: profile.phone || "",
      gender: profile.gender || null,
      dateOfBirth: profile.dateOfBirth || "",
      occupation: profile.occupation || null,
      interests: profile.interests || [],
    });
    setAvatarPreview(profile.avatar);
  }, [profile]);

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value === "" ? null : value,
    }));
  };

  const handleInterestToggle = (value: string) => {
    setFormData((prev) => ({
      ...prev,
      interests: prev.interests.includes(value)
        ? prev.interests.filter((i) => i !== value)
        : [...prev.interests, value],
    }));
  };

  const handleAvatarClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate file type
      if (!file.type.startsWith("image/")) {
        setMessage({
          type: "error",
          text: "Vui lòng chọn file ảnh",
        });
        return;
      }

      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        setMessage({
          type: "error",
          text: "Kích thước ảnh không được vượt quá 5MB",
        });
        return;
      }

      setSelectedFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setAvatarPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    try {
      // Upload avatar first if selected
      if (selectedFile) {
        const avatarResponse = await uploadAvatar(selectedFile);
        if (!avatarResponse.success) {
          throw new Error(avatarResponse.error || "Failed to upload avatar");
        }
      }

      // Update profile with all fields including new ones
      const response = await updateProfile({
        fullName: formData.fullName,
        phone: formData.phone,
        gender: formData.gender,
        dateOfBirth: formData.dateOfBirth,
        occupation: formData.occupation,
        interests: formData.interests,
      });

      if (response.success && response.data) {
        setProfile(response.data);
        setMessage({
          type: "success",
          text: "Cập nhật hồ sơ thành công!",
        });
        setSelectedFile(null);
      } else {
        throw new Error(response.error || "Failed to update profile");
      }
    } catch (error) {
      console.error("Error updating profile:", error);
      setMessage({
        type: "error",
        text: error instanceof Error ? error.message : "Có lỗi xảy ra",
      });
    } finally {
      setLoading(false);
    }
  };

  const getAvatarText = (): string => {
    return (
      formData.fullName?.charAt(0) ||
      profile.username?.charAt(0) ||
      profile.email?.charAt(0) ||
      "U"
    ).toUpperCase();
  };

  return (
    <>
      <Helmet>
        <title>Hồ Sơ Cá Nhân | ShopSphere - Quản lý thông tin</title>
        <meta name="description" content="Cập nhật và quản lý thông tin cá nhân của bạn trên ShopSphere. Bảo mật tài khoản và thông tin liên lạc." />
      </Helmet>
      <div className="profile">
      <div className="profile__header">
        <h1>Hồ sơ của tôi</h1>
        <p>Quản lý thông tin cá nhân để bảo mật tài khoản</p>
      </div>

      <form className="profile__form" onSubmit={handleSubmit}>
        <div className="profile__form-left">
          {/* Full Name */}
          <div className="profile__form-group">
            <label htmlFor="fullName">
              Họ và tên <span className="required">*</span>
            </label>
            <input
              type="text"
              id="fullName"
              name="fullName"
              value={formData.fullName}
              onChange={handleInputChange}
              placeholder="Nhập họ và tên"
              required
            />
          </div>

          {/* Email (Read-only) */}
          <div className="profile__form-group">
            <label htmlFor="email">Email</label>
            <input
              type="email"
              id="email"
              value={profile.email}
              disabled
              className="profile__form-input--disabled"
            />
            <small className="profile__form-help">
              Email không thể thay đổi
            </small>
          </div>

          {/* Phone */}
          <div className="profile__form-group">
            <label htmlFor="phone">
              Số điện thoại <span className="required">*</span>
            </label>
            <input
              type="tel"
              id="phone"
              name="phone"
              value={formData.phone}
              onChange={handleInputChange}
              placeholder="Nhập số điện thoại"
              pattern="[0-9]{10,11}"
              required
            />
          </div>

          {/* Gender */}
          <div className="profile__form-group">
            <label>Giới tính</label>
            <div className="profile__form-radio-group">
              <label className="profile__form-radio">
                <input
                  type="radio"
                  name="gender"
                  value="male"
                  checked={formData.gender === "male"}
                  onChange={handleInputChange}
                />
                <span>Nam</span>
              </label>
              <label className="profile__form-radio">
                <input
                  type="radio"
                  name="gender"
                  value="female"
                  checked={formData.gender === "female"}
                  onChange={handleInputChange}
                />
                <span>Nữ</span>
              </label>
              <label className="profile__form-radio">
                <input
                  type="radio"
                  name="gender"
                  value="other"
                  checked={formData.gender === "other"}
                  onChange={handleInputChange}
                />
                <span>Khác</span>
              </label>
            </div>
          </div>

          {/* Date of Birth */}
          <div className="profile__form-group">
            <label htmlFor="dateOfBirth">Ngày sinh</label>
            <input
              type="date"
              id="dateOfBirth"
              name="dateOfBirth"
              value={formData.dateOfBirth || ""}
              onChange={handleInputChange}
              max={new Date().toISOString().split("T")[0]}
            />
          </div>

          {/* Occupation */}
          <div className="profile__form-group">
            <label htmlFor="occupation">Nghề nghiệp</label>
            <select
              id="occupation"
              name="occupation"
              value={formData.occupation || ""}
              onChange={handleInputChange}
            >
              <option value="">Chọn nghề nghiệp</option>
              {OCCUPATION_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* Interests */}
          <div className="profile__form-group">
            <label>Sở thích</label>
            <div className="profile__interests">
              {INTEREST_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className={`profile__interest-tag ${
                    formData.interests.includes(opt.value) ? "selected" : ""
                  }`}
                  onClick={() => handleInterestToggle(opt.value)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Message */}
          {message && (
            <div
              className={`profile__message profile__message--${message.type}`}
            >
              {message.text}
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            className="profile__submit-btn"
            disabled={loading}
          >
            {loading ? "Đang lưu..." : "Lưu thay đổi"}
          </button>
        </div>

        {/* Avatar Section */}
        <div className="profile__form-right">
          <div className="profile__avatar-section">
            <div className="profile__avatar">
              {avatarPreview ? (
                <img src={avatarPreview} alt="Avatar" />
              ) : (
                <div className="profile__avatar-placeholder">
                  {getAvatarText()}
                </div>
              )}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              style={{ display: "none" }}
            />

            <button
              type="button"
              className="profile__avatar-btn"
              onClick={handleAvatarClick}
            >
              <span className="material-symbols-outlined">photo_camera</span>
              <span>Chọn ảnh</span>
            </button>

            <div className="profile__avatar-help">
              <p>Dung lượng file tối đa 5MB</p>
              <p>Định dạng: .JPEG, .PNG, .JPG</p>
            </div>
          </div>
        </div>
      </form>
    </div>
    </>
  );
};

export default Profile;
