// src/features/storefront/contact/components/MapWidget/MapWidget.tsx
import React from "react";
import "./MapWidget.scss";

interface MapWidgetProps {
  address?: string | null;
  height?: number | string;
  className?: string;
}

/**
 * MapWidget - Google Maps Iframe Component (No API Key Required)
 *
 * Uses the Google Maps embed URL pattern to display a map
 * based on the provided address.
 */
const MapWidget: React.FC<MapWidgetProps> = ({
  address,
  height = 350,
  className = "",
}) => {
  // Default address if not provided
  const defaultAddress = "Ho Chi Minh City, Vietnam";
  const displayAddress = address?.trim() || defaultAddress;

  // Encode the address for URL
  const encodedAddress = encodeURIComponent(displayAddress);

  // Google Maps embed URL pattern
  const mapSrc = `https://maps.google.com/maps?q=${encodedAddress}&t=&z=15&ie=UTF8&iwloc=&output=embed`;

  return (
    <div className={`map-widget ${className}`}>
      <iframe
        src={mapSrc}
        width="100%"
        height={height}
        style={{ border: 0 }}
        allowFullScreen
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        title={`Map showing ${displayAddress}`}
      />
    </div>
  );
};

export default MapWidget;
