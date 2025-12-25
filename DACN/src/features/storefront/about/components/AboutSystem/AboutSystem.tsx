import React from "react";
import "./AboutSystem.scss";
import SystemImg from "@assets/image/system.png";
import { ContactLocationIcon, ContactPhoneIcon } from "@assets/svg/svg";
import { useStore } from "@shared/contexts/StoreContext";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:4000";

const AboutSystem: React.FC = () => {
  const { store } = useStore();

  // Get shop image from store or use default
  const shopImage = store?.introShopImage
    ? store.introShopImage.startsWith("http")
      ? store.introShopImage
      : `${API_BASE}${store.introShopImage}`
    : SystemImg;

  // Get title and description from store or use defaults
  const title = store?.introShopTitle || "Welcome to V smart Ideas";
  const description =
    store?.introShopDescription ||
    "Thiết bị thông minh được ra đời đã đóng góp thành tựu vô cùng to lớn đặc biệt đối với người sử dụng nhà thông minh. V SMART IDEARS cung cấp cho hệ thống nhà thông minh những sản phẩm đa dạng.";

  // Get contact info from store or use defaults
  const address =
    store?.address || "22/55 Nguyễn Huy Tự, phường Ngọc Trạo, Thanh Hóa";
  const phone = store?.phone || "0986 442 181";

  return (
    <div className="aboutSystem">
      <img className="aboutSystem__img" src={shopImage} alt="" />
      <div className="aboutSystem__content">
        <div className="aboutSystem__content-header">{title}</div>
        <div className="aboutSystem__content-description">{description}</div>
        <div className="aboutSystem__content-info">
          <div className="aboutSystem__content-info-location">
            <ContactLocationIcon className="aboutSystem__content-info-location-icon" />
            <div className="aboutSystem__content-info-location-text">
              {address}
            </div>
          </div>
          <div className="aboutSystem__content-info-phone">
            <ContactPhoneIcon className="aboutSystem__content-info-phone-icon" />
            <div className="aboutSystem__content-info-phone-text">{phone}</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AboutSystem;
