import React from "react";
import "./Footer.scss";
import { PhoneIcon, MailIcon, LocationIcon } from "@assets/svg/svg";
import { useStore } from "@shared/contexts/StoreContext";
const Footer: React.FC = () => {
  const { store, loading } = useStore();

  const brandName = store?.name || "BKU Shop";
  const description =
    store?.description ||
    "A clean storefront experience that adapts to each merchant.";
  const email = store?.email || "Chưa cập nhật";
  const address = store?.address || "Chưa cập nhật";

  return (
    <div className="Footer">
      <div className="Footer__content">
        <div className="Footer__content-contact">
          <div className="Footer__intro">
            <div className="Footer__intro-logo">
              {loading ? (
                <div
                  className="Footer__intro-logo-skeleton"
                  aria-hidden="true"
                />
              ) : store?.logoUrl ? (
                <img src={store.logoUrl} alt={brandName} />
              ) : (
                <div className="Footer__intro-logo-fallback">
                  {brandName.slice(0, 1).toUpperCase()}
                </div>
              )}
            </div>
            <div className="Footer__intro-description">
              {loading ? "Loading store information..." : description}
            </div>
          </div>
          <div className="Footer__detail">
            <div className="Footer__detail-item">
              <div className="Footer__detail-item-icon">
                <PhoneIcon className="Footer__detail-item-icon-svg" />
              </div>
              <div className="Footer__detail-item-content">
                {store?.phone || "Chưa cập nhật"}
              </div>
            </div>
            <div className="Footer__detail-item">
              <div className="Footer__detail-item-icon">
                <MailIcon className="Footer__detail-item-icon-svg" />
              </div>
              <div className="Footer__detail-item-content">{email}</div>
            </div>
            <div className="Footer__detail-item">
              <div className="Footer__detail-item-icon">
                <LocationIcon className="Footer__detail-item-icon-svg" />
              </div>
              <div className="Footer__detail-item-content">{address}</div>
            </div>
          </div>
        </div>
        <div className="Footer__content-info">
          <div className="Footer__about">
            <div className="Footer__about-header">Về chúng tôi</div>
            <div className="Footer__about-body">
              <a className="Footer__about-body-item" href="#" title="Trang chủ">
                Trang chủ
              </a>
              <a
                className="Footer__about-body-item"
                href="#"
                title="Giới thiệu"
              >
                {brandName}
              </a>
              <a className="Footer__about-body-item" href="#" title="Sản phẩm">
                Sản phẩm
              </a>
              <a className="Footer__about-body-item" href="#" title="Tin tức">
                Tin tức
              </a>
            </div>
          </div>
          <div className="Footer__support">
            <div className="Footer__support-header">Hỗ trợ</div>
            <div className="Footer__support-body">
              <a className="Footer__about-body-item" href="#" title="Tìm kiếm">
                Tìm kiếm
              </a>
              <a className="Footer__about-body-item" href="#" title="Đăng nhập">
                Đăng nhập
              </a>
              <a className="Footer__about-body-item" href="#" title="Đăng ký">
                Đăng ký
              </a>
              <a className="Footer__about-body-item" href="#" title="Giỏ hàng">
                Giỏ hàng
              </a>
            </div>
          </div>
          <div className="Footer__guide">
            <div className="Footer__guide-header">Hướng dẫn</div>
            <div className="Footer__guide-body">
              <a
                className="Footer__about-body-item"
                href="#"
                title="Hướng dẫn mua hàng"
              >
                Hướng dẫn mua hàng
              </a>
              <a
                className="Footer__about-body-item"
                href="#"
                title="Hướng dẫn thanh toán"
              >
                Hướng dẫn thanh toán
              </a>
              <a
                className="Footer__about-body-item"
                href="#"
                title="Hướng dẫn giao nhận"
              >
                Hướng dẫn giao nhận
              </a>
              <a
                className="Footer__about-body-item"
                href="#"
                title="Điều khoản dịch vụ"
              >
                Điều khoản dịch vụ
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Footer;
