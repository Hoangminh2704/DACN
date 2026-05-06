import React, { useEffect } from "react";
import { Helmet } from "react-helmet-async";
import MyOrders from "../../orders/MyOrders/MyOrders";
import "./OrderHistory.scss";

/**
 * OrderHistory Component
 *
 * Wrapper component that integrates the existing MyOrders component
 * into the customer account layout.
 *
 * IMPORTANT: MyOrders component has its own useEffect that removes no-header-padding
 * when it unmounts. This causes the class to be removed when switching between
 * customer pages. We need to re-add it here to prevent this issue.
 */
const OrderHistory: React.FC = () => {
  // Re-ensure no-header-padding class is present
  // This is needed because MyOrders removes it on unmount
  useEffect(() => {
    // Add class when this component mounts
    document.body.classList.add("no-header-padding");

    // Don't remove it here - let CustomerLayout handle the cleanup
    // when user leaves the entire /customer section
  }, []);

  return (
    <>
      <Helmet>
        <title>Lịch Sử Đơn Hàng | ShopSphere - Xem đơn hàng đã mua</title>
        <meta name="description" content="Xem lịch sử đơn hàng của bạn tại ShopSphere. Theo dõi trạng thái và chi tiết các đơn hàng đã đặt." />
      </Helmet>
      <div className="order-history">
      {/* Reuse existing MyOrders component */}
      <MyOrders showBackButton={false} />
    </div>
    </>
  );
};

export default OrderHistory;
