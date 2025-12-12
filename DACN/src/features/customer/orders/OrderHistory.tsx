import React, { useEffect } from "react";
import MyOrders from "../../orders/MyOrders/MyOrders";
import "./OrderHistory.scss";

/**
 * OrderHistory Component
 *
 * Wrapper component that integrates the existing MyOrders component
 * into the customer account layout.
 *
 * This component:
 * - Reuses the existing MyOrders component for consistency
 * - Manages the no-header-padding class (since it's inside customer layout)
 * - Can be enhanced with additional filtering/sorting in the future
 */
const OrderHistory: React.FC = () => {
  useEffect(() => {
    // Add no-header-padding class when component mounts
    document.body.classList.add("no-header-padding");

    // Remove when component unmounts
    return () => {
      document.body.classList.remove("no-header-padding");
    };
  }, []);

  return (
    <div className="order-history">
      {/* Reuse existing MyOrders component */}
      <MyOrders />
    </div>
  );
};

export default OrderHistory;
