import React from "react";
import "./AboutField.scss";
import { useStore } from "@shared/contexts/StoreContext";
import {
  // Old icons (for backward compatibility)
  AboutControlIcon,
  AboutLightIcon,
  AboutConditionerIcon,
  AboutCurtainIcon,
  AboutHomeShieldIcon,
  AboutFireAlarmIcon,
  AboutGardenIcon,
  AboutElectronicIcon,
  // New Field icons
  FieldWifiIcon,
  FieldBluetoothIcon,
  FieldCameraIcon,
  FieldSpeakerIcon,
  FieldTvIcon,
  FieldSmartphoneIcon,
  FieldWatchIcon,
  FieldThermometerIcon,
  FieldSunIcon,
  FieldMoonIcon,
  FieldCloudIcon,
  FieldDropletIcon,
  FieldZapIcon,
  FieldBatteryIcon,
  FieldLockIcon,
  FieldUnlockIcon,
  FieldEyeIcon,
  FieldBellIcon,
  FieldMusicIcon,
  FieldMicIcon,
  FieldVolumeIcon,
  FieldSettingsIcon,
  FieldToolIcon,
  FieldCpuIcon,
  FieldServerIcon,
  FieldDatabaseIcon,
  FieldGlobeIcon,
  FieldMapPinIcon,
  FieldNavigationIcon,
  FieldTruckIcon,
  FieldCartIcon,
  FieldCreditCardIcon,
  FieldDollarIcon,
  FieldGiftIcon,
  FieldCalendarIcon,
  FieldClockIcon,
  FieldUsersIcon,
  FieldUserIcon,
  FieldHeartIcon,
  FieldStarIcon,
  FieldBookmarkIcon,
  FieldFlagIcon,
  FieldAwardIcon,
  FieldTargetIcon,
  FieldTrendingUpIcon,
  FieldBarChartIcon,
  FieldPieChartIcon,
  FieldLayersIcon,
  FieldBoxIcon,
  FieldBriefcaseIcon,
} from "@assets/svg/svg";

// Icon mapping for dynamic rendering
const iconMap: Record<string, React.FC<{ className?: string }>> = {
  // Old icons
  AboutControlIcon,
  AboutLightIcon,
  AboutConditionerIcon,
  AboutCurtainIcon,
  AboutHomeShieldIcon,
  AboutFireAlarmIcon,
  AboutGardenIcon,
  AboutElectronicIcon,
  // New Field icons
  FieldWifiIcon,
  FieldBluetoothIcon,
  FieldCameraIcon,
  FieldSpeakerIcon,
  FieldTvIcon,
  FieldSmartphoneIcon,
  FieldWatchIcon,
  FieldThermometerIcon,
  FieldSunIcon,
  FieldMoonIcon,
  FieldCloudIcon,
  FieldDropletIcon,
  FieldZapIcon,
  FieldBatteryIcon,
  FieldLockIcon,
  FieldUnlockIcon,
  FieldEyeIcon,
  FieldBellIcon,
  FieldMusicIcon,
  FieldMicIcon,
  FieldVolumeIcon,
  FieldSettingsIcon,
  FieldToolIcon,
  FieldCpuIcon,
  FieldServerIcon,
  FieldDatabaseIcon,
  FieldGlobeIcon,
  FieldMapPinIcon,
  FieldNavigationIcon,
  FieldTruckIcon,
  FieldCartIcon,
  FieldCreditCardIcon,
  FieldDollarIcon,
  FieldGiftIcon,
  FieldCalendarIcon,
  FieldClockIcon,
  FieldUsersIcon,
  FieldUserIcon,
  FieldHeartIcon,
  FieldStarIcon,
  FieldBookmarkIcon,
  FieldFlagIcon,
  FieldAwardIcon,
  FieldTargetIcon,
  FieldTrendingUpIcon,
  FieldBarChartIcon,
  FieldPieChartIcon,
  FieldLayersIcon,
  FieldBoxIcon,
  FieldBriefcaseIcon,
};

// Default items if store has no configuration
const defaultItems = [
  { icon: "AboutControlIcon", text: "Tiện ích điều khiển từ xa" },
  { icon: "AboutLightIcon", text: "Tiện ích điều khiển hệ thống chiếu sáng" },
  {
    icon: "AboutConditionerIcon",
    text: "Tự động điều chỉnh nhiệt độ máy lạnh",
  },
  { icon: "AboutCurtainIcon", text: "Tiện ích điều khiển rèm cửa tự động" },
  { icon: "AboutHomeShieldIcon", text: "Kiểm soát cảnh báo hệ thống an ninh" },
  {
    icon: "AboutFireAlarmIcon",
    text: "Cảnh báo cháy, khói kết hợp rò rỉ khí ga",
  },
  { icon: "AboutGardenIcon", text: "Tiện ích tưới nước tự động" },
  {
    icon: "AboutElectronicIcon",
    text: "Quản lý thiết bị điện và tiết kiệm điện",
  },
];

const AboutField: React.FC = () => {
  const { store } = useStore();

  // Get description from store or use default
  const description =
    store?.introFieldDescription ||
    "V SMART IDEARS cung cấp cho hệ thống nhà thông minh những sản phẩm đa dạng với giá thành ưu đãi nhất, nhiều tiện ích tiện lợi nhất đảm bảo chất lượng cho người sử dụng.";

  // Get field items from store or use defaults
  const fieldItems =
    store?.introFieldItems && Array.isArray(store.introFieldItems)
      ? store.introFieldItems
      : defaultItems;

  return (
    <div className="aboutField">
      <div className="aboutField__title">
        <div className="aboutField__title-header">Lĩnh vực kinh doanh</div>
        <div className="aboutField__title-description">{description}</div>
      </div>
      <div className="aboutField__items">
        {fieldItems.map((item, index) => {
          const IconComponent = iconMap[item.icon] || FieldSettingsIcon;
          return (
            <div key={index} className="aboutField__items-category">
              <IconComponent className="aboutField__items-category-icon" />
              <div className="aboutField__items-category-name">{item.text}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default AboutField;
