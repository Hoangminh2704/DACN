import React from "react";
import "./Role.scss";
import {
  Transit,
  Guarantee,
  HoursIcon,
  Headset,
  ShieldIcon,
  GiftIcon,
  CreditCardIcon,
  RefreshIcon,
  TruckIcon,
  ClockIcon,
  SupportIcon,
  StarIcon,
  AwardIcon,
  PackageIcon,
} from "@assets/svg/svg";
import { useStore } from "@shared/contexts/StoreContext";

// Icon mapping - includes both original and new icons
const iconMap: Record<string, React.FC<{ className?: string }>> = {
  transit: Transit,
  guarantee: Guarantee,
  hours: HoursIcon,
  headset: Headset,
  shield: ShieldIcon,
  gift: GiftIcon,
  creditcard: CreditCardIcon,
  refresh: RefreshIcon,
  truck: TruckIcon,
  clock: ClockIcon,
  support: SupportIcon,
  star: StarIcon,
  award: AwardIcon,
  package: PackageIcon,
};

const Role: React.FC = () => {
  const { store } = useStore();

  // Default items if no horizontal banner
  const defaultItems = [
    {
      icon: "transit",
      title: "Giao hàng toàn quốc",
      description: "Thanh toán khi nhận hàng",
    },
    {
      icon: "guarantee",
      title: "Cam kết chính hãng",
      description: "Đảm bảo chất lượng 100%",
    },
    {
      icon: "hours",
      title: "Giao hàng hỏa tốc",
      description: "Áp dụng tại Thanh Hóa",
    },
    {
      icon: "headset",
      title: "Thời gian làm việc",
      description: "Thứ 2-Chủ Nhật: 8h30 - 18h30",
    },
  ];

  const items = store?.horizontalBanner || defaultItems;

  return (
    <div className="role">
      <div className="role__content">
        {items.map((item, index) => {
          const IconComponent = iconMap[item.icon] || Transit;
          return (
            <div key={index} className="role__item">
              <div className="role__item-icon">
                <IconComponent className="role__item-icon-svg" />
              </div>
              <div className="role__item-description">
                <div className="role__item-description-title">{item.title}</div>
                <div className="role__item-description-text">
                  {item.description}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
export default Role;
