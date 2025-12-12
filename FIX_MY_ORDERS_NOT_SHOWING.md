# FIX: Customer Order Not Showing in My Orders

## Vấn đề

- Đặt hàng thành công ✅
- Nhưng khi vào `/my-orders` không hiển thị đơn hàng ❌

## Nguyên nhân

Khi đặt hàng từ Cart, **KHÔNG GỬI AUTH TOKEN** trong headers → Backend không biết `customerId` → Đơn hàng được tạo nhưng `customerId = null` → API `/my-orders` không tìm thấy đơn hàng của user

## Các sửa đổi đã thực hiện

### 1. Fix Transaction Timeout (OrderService.ts) ✅

```typescript
// Tăng timeout và tối ưu stock update
const result = await prisma.$transaction(
  async (tx) => {
    // ... create order

    // Update stock song song thay vì tuần tự
    const stockUpdates = items
      .filter((item) => item.id)
      .map((item) =>
        tx.product.update({
          where: { id: Number(item.id) },
          data: { quantity: { decrement: Number(item.quantity) } },
        })
      );
    await Promise.all(stockUpdates);

    return newOrder;
  },
  {
    maxWait: 10000, // 10 seconds
    timeout: 15000, // 15 seconds
  }
);
```

### 2. Thêm Authorization Token vào Cart Checkout (Cart.tsx) ✅

**Trước:**

```typescript
const response = await fetch("http://localhost:4000/api/orders", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
  },
  body: JSON.stringify(orderData),
});
```

**Sau:**

```typescript
// Lấy token từ localStorage (nếu user đã đăng nhập)
const authToken = localStorage.getItem("auth_token");

// Tạo headers
const headers: HeadersInit = {
  "Content-Type": "application/json",
};

// Thêm Authorization header nếu có token
if (authToken) {
  headers["Authorization"] = `Bearer ${authToken}`;
  console.log("🔐 Sending with auth token");
} else {
  console.log("👤 Guest checkout (no token)");
}

const response = await fetch("http://localhost:4000/api/orders", {
  method: "POST",
  headers,
  body: JSON.stringify(orderData),
});
```

### 3. Thêm address vào orderData ✅

```typescript
const orderData = {
  storeId: store.id,
  customerName,
  customerPhone,
  customerEmail,
  address: "Địa chỉ giao hàng", // TODO: Cần thêm input field
  total: cartTotal + 20000,
  items: checkedItems.map((item) => ({
    id: item.id,
    productName: item.productName,
    price: item.price,
    quantity: item.quantity,
    color: item.selectedColor || "",
    size: item.selectedSize || "",
  })),
};
```

### 4. Thêm Debug Logs vào MyOrders Component ✅

```typescript
useEffect(() => {
  const fetchOrders = async () => {
    try {
      setLoading(true);
      setError(null);

      // Debug: Check if user is logged in
      const token = localStorage.getItem("auth_token");
      const user = localStorage.getItem("user");
      console.log("🔐 Auth Token:", token);
      console.log("👤 User:", user);

      const response = await getMyOrders();
      console.log("📦 API Response:", response);

      if (response.success && response.orders) {
        console.log("✅ Orders found:", response.orders.length);
        setOrders(response.orders);
      } else {
        console.log("❌ No orders or error:", response.error);
        setError(response.error || "Failed to load orders");
      }
    } catch (err) {
      console.error("❌ Error fetching orders:", err);
      setError(
        err instanceof Error ? err.message : "An unknown error occurred"
      );
    } finally {
      setLoading(false);
    }
  };

  fetchOrders();
}, []);
```

## Cách test lại

### Bước 1: Đảm bảo đã đăng nhập

```bash
# Check localStorage trong browser console
localStorage.getItem("auth_token")
localStorage.getItem("user")
```

### Bước 2: Đặt hàng mới

1. Thêm sản phẩm vào giỏ hàng
2. Vào `/shop/:slug/cart`
3. Nhập thông tin khách hàng
4. Ấn "Đặt hàng"
5. Kiểm tra console:
   - ✅ Phải thấy: `🔐 Sending with auth token`
   - ❌ KHÔNG được thấy: `👤 Guest checkout (no token)`

### Bước 3: Kiểm tra My Orders

1. Navigate to `/my-orders`
2. Kiểm tra console:
   - Phải thấy token và user info
   - Phải thấy API response với orders array
3. Đơn hàng vừa tạo phải hiển thị trong danh sách

### Bước 4: Kiểm tra Database

```bash
# Mở Prisma Studio
cd backend
npx prisma studio
```

- Vào bảng `Order`
- Tìm order vừa tạo (theo customerPhone hoặc createdAt)
- **Kiểm tra field `customerId`** phải có giá trị (UUID), KHÔNG được NULL

## Kết quả mong đợi

### Nếu đã đăng nhập:

- ✅ Order có `customerId` (UUID)
- ✅ Hiển thị trong `/my-orders`
- ✅ Console log: `🔐 Sending with auth token`

### Nếu chưa đăng nhập (Guest):

- ✅ Order có `customerId = null`
- ❌ KHÔNG hiển thị trong `/my-orders` (đúng như mong đợi)
- ✅ Console log: `👤 Guest checkout (no token)`

## Files đã thay đổi

1. `/backend/src/services/OrderService.ts` - Fix transaction timeout
2. `/DACN/src/features/storefront/cart/components/Cart/Cart.tsx` - Thêm Authorization header
3. `/DACN/src/features/orders/MyOrders/MyOrders.tsx` - Thêm debug logs

## Backend Status

✅ Server đang chạy: `http://localhost:4000`
✅ Prisma Client đã generate mới
✅ Migration đã apply (customerId + address fields)

## Next Steps

- [ ] Test đặt hàng mới với user đã đăng nhập
- [ ] Verify order xuất hiện trong `/my-orders`
- [ ] Thêm input field cho address (hiện tại hardcode)
- [ ] Xóa các đơn hàng test có `customerId = null` trong database

---

**Created:** 2024-12-12
**Status:** ✅ READY FOR TESTING
