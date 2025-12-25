import React from "react";
import "./AboutBanner.scss";
import {
  AboutSettingIcon,
  AboutPhoneIcon,
  AboutRocketIcon,
  Guarantee,
  ShieldIcon,
  AwardIcon,
  StarIcon,
  Headset,
  SupportIcon,
  HoursIcon,
  TruckIcon,
  Transit,
  PackageIcon,
  GiftIcon,
  RefreshIcon,
  CreditCardIcon,
  ClockIcon,
} from "@assets/svg/svg";
import { useStore } from "@shared/contexts/StoreContext";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:4000";

// Icon mapping for dynamic features
const iconMap: { [key: string]: React.FC<{ className?: string }> } = {
  setting: AboutSettingIcon,
  phone: AboutPhoneIcon,
  rocket: AboutRocketIcon,
  guarantee: Guarantee,
  shield: ShieldIcon,
  award: AwardIcon,
  star: StarIcon,
  headset: Headset,
  support: SupportIcon,
  hours: HoursIcon,
  truck: TruckIcon,
  transit: Transit,
  package: PackageIcon,
  gift: GiftIcon,
  refresh: RefreshIcon,
  creditcard: CreditCardIcon,
  clock: ClockIcon,
};

// Default features if none configured
const defaultFeatures = [
  { icon: "setting", text: "100% guaranteed high quality" },
  { icon: "phone", text: "24/7 customer support" },
  { icon: "rocket", text: "Fast and secure delivery" },
];

const AboutBanner: React.FC = () => {
  const { store } = useStore();

  // Get cover image from store or use default
  // Check if URL is already a full URL (starts with http) or needs API_BASE prefix
  const coverImage = store?.introCoverUrl
    ? store.introCoverUrl.startsWith("http")
      ? store.introCoverUrl
      : `${API_BASE}${store.introCoverUrl}`
    : undefined;

  // Get headline from store or use default
  const headline = store?.introHeadline || "It's Time for Smart Living";

  // Get features from store or use defaults
  const features =
    store?.introCoverFeatures && Array.isArray(store.introCoverFeatures)
      ? store.introCoverFeatures
      : defaultFeatures;

  return (
    <div
      className="aboutBanner"
      style={coverImage ? { backgroundImage: `url(${coverImage})` } : undefined}
    >
      <div className="aboutBanner-content">
        <div className="aboutBanner-content-title">Welcome</div>
        <div className="aboutBanner-content-description">
          {headline.split("\n").map((line, index) => (
            <React.Fragment key={index}>
              {line}
              {index < headline.split("\n").length - 1 && <br />}
            </React.Fragment>
          ))}
        </div>
      </div>
      <div className="aboutBanner-features">
        {features.map(
          (feature: { icon: string; text: string }, index: number) => {
            const IconComponent = iconMap[feature.icon] || AboutSettingIcon;
            return (
              <div key={index} className="aboutBanner-features-item">
                <IconComponent className="aboutBanner-features-item-icon" />
                <div className="aboutBanner-features-item-text">
                  {feature.text}
                </div>
              </div>
            );
          }
        )}
      </div>
    </div>
  );
};

export default AboutBanner;
