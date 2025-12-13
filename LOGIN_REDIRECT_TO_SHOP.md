# Login Redirect to Shop (Đăng Nhập Quay Về Shop)

## 📋 Tổng Quan

Khi customer đăng nhập từ shop, sau khi đăng nhập thành công sẽ **quay lại shop đó** thay vì redirect về landing page.

**Use Case:**

- Customer đang browse sản phẩm ở Shop A
- Click "Đăng nhập" trên header
- Sau khi đăng nhập thành công → Quay lại Shop A để tiếp tục mua sắm
- **KHÔNG** đưa về landing page (trang tạo shop)

---

## 🎯 Vấn Đề Trước Đây

### Before (❌ Sai)

```
User đang ở Shop A (bk-smart-home)
    ↓
Click "Đăng nhập"
    ↓
Điền thông tin & submit
    ↓
✅ Login thành công
    ↓
❌ Redirect về Landing Page ("/")
    ↓
😞 User phải tìm lại shop và sản phẩm
```

**Vấn đề:**

- ❌ Customer bị "đá" ra khỏi shop
- ❌ Phải tìm lại shop và sản phẩm
- ❌ Trải nghiệm mua sắm bị gián đoạn
- ❌ Conversion rate giảm

---

## ✅ Giải Pháp Hiện Tại

### After (✅ Đúng)

```
User đang ở Shop A (bk-smart-home)
    ↓
StoreContext lưu: last_visited_shop_slug = "bk-smart-home"
    ↓
Click "Đăng nhập"
    ↓
Navigate đến /shop/bk-smart-home/auth
    ↓
Điền thông tin & submit
    ↓
✅ Login thành công
    ↓
Check localStorage.getItem("last_visited_shop_slug")
    ↓
    ┌─────────────┴──────────────┐
    │                            │
  Found                       Not Found
    │                            │
    ▼                            ▼
Navigate to                  Navigate to
/shop/bk-smart-home/home     "/" (Landing Page)
    ↓
😊 User tiếp tục mua sắm
```

**Lợi ích:**

- ✅ Customer ở lại shop
- ✅ Tiếp tục browse sản phẩm
- ✅ Trải nghiệm mượt mà
- ✅ Conversion rate cao hơn

---

## 🔧 Chi Tiết Thay Đổi

### 1. Login.tsx - Logic Redirect

#### Before (Old Code)

```tsx
} else {
  // Trường hợp 3: Là khách hàng mua sắm
  console.log("🛒 Customer Login -> Home");
  navigate("/"); // ❌ Luôn về landing page
}
```

#### After (New Code)

```tsx
} else {
  // Trường hợp 3: Là khách hàng mua sắm
  console.log("🛒 Customer Login -> Home");

  // Kiểm tra xem có đang ở trong shop không
  const lastVisitedShopSlug = localStorage.getItem("last_visited_shop_slug");

  if (lastVisitedShopSlug) {
    // Nếu đã từng vào shop nào đó → Quay lại shop đó
    console.log("🏪 Redirect to shop:", lastVisitedShopSlug);
    navigate(`/shop/${lastVisitedShopSlug}/home`);
  } else {
    // Nếu không có shop nào → Về landing page
    console.log("🏠 Redirect to landing page");
    navigate("/");
  }
}
```

**Key Changes:**

- ✅ Check `localStorage.getItem("last_visited_shop_slug")`
- ✅ Nếu có slug → Navigate đến `/shop/{slug}/home`
- ✅ Nếu không có slug → Navigate đến `/` (landing page)
- ✅ Console log để debug

---

### 2. StoreContext.tsx - Lưu Shop Slug (Đã có sẵn)

```tsx
// File: StoreContext.tsx (lines ~128)
localStorage.setItem("last_visited_shop_slug", newStoreData.slug);
localStorage.setItem("last_visited_shop_name", newStoreData.name);
```

**Logic:**

- Khi user navigate vào shop (dù URL thay đổi hay không)
- `StoreContext` tự động lưu `last_visited_shop_slug` vào localStorage
- Slug này sẽ được dùng để redirect sau khi login

---

### 3. Header.tsx - Navigate to Auth (Đã đúng)

```tsx
// File: Header.tsx (line ~109)
const handleLoginClick = () => {
  navigate(getShopLink("/auth")); // ✅ Đã dùng getShopLink
};

// Helper function (lines ~82-86)
const getShopLink = (path: string) => {
  if (slug) {
    return `/shop/${slug}${path}`; // /shop/bk-smart-home/auth
  }
  return path; // Fallback
};
```

**Logic:**

- User click "Đăng nhập" → Navigate đến `/shop/{slug}/auth`
- Route này tồn tại trong `App.tsx` (line 87)
- Auth page vẫn chung, nhưng URL có slug để maintain context

---

## 📊 Data Flow

### Full Flow (From Shop Browse to Login Redirect)

```
1. User vào Shop
   URL: /shop/bk-smart-home/home
   ↓
   StoreContext.useEffect() triggers
   ↓
   localStorage.setItem("last_visited_shop_slug", "bk-smart-home")
   localStorage.setItem("last_visited_shop_name", "BK Smart Home")

2. User click "Đăng nhập" (Header.tsx)
   ↓
   handleLoginClick()
   ↓
   navigate(getShopLink("/auth"))
   ↓
   navigate("/shop/bk-smart-home/auth")

3. User điền thông tin & submit (Login.tsx)
   ↓
   handleLogin()
   ↓
   API call: POST /api/auth/login
   ↓
   ✅ Success: { user, token }

4. Check user role
   ├─ MERCHANT → /admin or /auth/register-merchant
   └─ CUSTOMER → Check last_visited_shop_slug

5. Customer Redirect Logic
   const lastVisitedShopSlug = localStorage.getItem("last_visited_shop_slug");
   ↓
   ┌────────────┴───────────┐
   │                        │
 Exists                  Not Exists
   │                        │
   ▼                        ▼
 /shop/bk-smart-home/home   /
```

---

## 🧪 Test Cases

### Test Case 1: Login từ Shop → Quay lại Shop

**Precondition:**

- User chưa đăng nhập
- Đang browse ở Shop A (slug: "bk-smart-home")

**Steps:**

1. Navigate to `/shop/bk-smart-home/home`
2. Verify localStorage: `last_visited_shop_slug = "bk-smart-home"`
3. Click "Đăng nhập" trên header
4. Verify URL: `/shop/bk-smart-home/auth`
5. Điền thông tin: email, password
6. Click "Đăng nhập"

**Expected Result:**

- ✅ Login thành công
- ✅ URL: `/shop/bk-smart-home/home`
- ✅ Console log: "🏪 Redirect to shop: bk-smart-home"
- ✅ User vẫn ở Shop A, có thể tiếp tục mua sắm

---

### Test Case 2: Login từ Landing Page → Về Landing Page

**Precondition:**

- User chưa đăng nhập
- Đang ở Landing Page (/)
- localStorage không có `last_visited_shop_slug`

**Steps:**

1. Navigate to `/`
2. Click "Đăng nhập"
3. Điền thông tin: email, password
4. Click "Đăng nhập"

**Expected Result:**

- ✅ Login thành công
- ✅ URL: `/`
- ✅ Console log: "🏠 Redirect to landing page"
- ✅ User ở landing page

---

### Test Case 3: Login từ Shop A → Browse Shop B → Quay lại Shop B

**Precondition:**

- User chưa đăng nhập
- Browse Shop A → Click Shop B → Click "Đăng nhập"

**Steps:**

1. Navigate to `/shop/shop-a/home`
2. localStorage: `last_visited_shop_slug = "shop-a"`
3. Navigate to `/shop/shop-b/home`
4. localStorage: `last_visited_shop_slug = "shop-b"` (overwrite)
5. Click "Đăng nhập"
6. Login thành công

**Expected Result:**

- ✅ URL: `/shop/shop-b/home`
- ✅ Console log: "🏪 Redirect to shop: shop-b"
- ✅ User quay về Shop B (shop mới nhất)

---

### Test Case 4: Merchant Login → Vẫn về Admin

**Precondition:**

- User là Merchant
- Đang browse ở shop khác

**Steps:**

1. Navigate to `/shop/some-shop/home`
2. Click "Đăng nhập"
3. Login với merchant account

**Expected Result:**

- ✅ URL: `/admin` (hoặc `/auth/register-merchant` nếu chưa có shop)
- ✅ Console log: "👑 Merchant Login -> Dashboard"
- ✅ Logic customer redirect **KHÔNG** áp dụng

---

## 🔐 Security & Edge Cases

### Edge Case 1: localStorage bị clear

```tsx
// localStorage.clear() hoặc user xóa data
const lastVisitedShopSlug = localStorage.getItem("last_visited_shop_slug");
// → null

if (lastVisitedShopSlug) {
  // Not executed
} else {
  navigate("/"); // ✅ Fallback to landing page
}
```

---

### Edge Case 2: Shop slug không tồn tại

```tsx
// User manipulate localStorage
localStorage.setItem("last_visited_shop_slug", "non-existent-shop");

// Login redirect
navigate(`/shop/non-existent-shop/home`);
// → 404 hoặc "Shop not found" page

// TODO: Add validation
const response = await axios.get(`/api/stores/${slug}`);
if (response.status === 200) {
  navigate(`/shop/${slug}/home`);
} else {
  navigate("/"); // Fallback
}
```

**Recommendation:** Add shop validation trước khi redirect

---

### Edge Case 3: Multiple tabs

```
Tab 1: Browse Shop A
Tab 2: Browse Shop B (localStorage overwrite)
Tab 1: Login → Redirect to Shop B (not Shop A)
```

**Behavior:** Theo shop mới nhất (expected)

---

## 💡 Future Enhancements

### 1. Remember Last URL (Not Just Shop)

```tsx
// Lưu full URL thay vì chỉ slug
localStorage.setItem("last_visited_url", window.location.pathname);

// Redirect
const lastUrl = localStorage.getItem("last_visited_url");
if (lastUrl) {
  navigate(lastUrl); // /shop/bk-smart-home/products?category=lights
}
```

**Benefit:** Quay về đúng trang product category, không chỉ home

---

### 2. Redirect to Cart (Nếu có sản phẩm trong giỏ)

```tsx
const cartItems = getCartFromStorage();
const lastVisitedShopSlug = localStorage.getItem("last_visited_shop_slug");

if (cartItems.length > 0 && lastVisitedShopSlug) {
  navigate(`/shop/${lastVisitedShopSlug}/cart`); // Về giỏ hàng
} else if (lastVisitedShopSlug) {
  navigate(`/shop/${lastVisitedShopSlug}/home`);
} else {
  navigate("/");
}
```

**Benefit:** Checkout flow mượt mà hơn

---

### 3. Show "Continue Shopping" Notification

```tsx
// Sau khi login thành công
toast.success(`Chào mừng trở lại! Tiếp tục mua sắm tại ${shopName} 🛒`);
```

**Benefit:** User experience tốt hơn

---

## 📝 Related Files

### Modified Files

- ✏️ `DACN/src/features/auth/components/LoginForm/Login.tsx` (lines 68-82)

### Related Files (No changes needed)

- 📄 `DACN/src/shared/contexts/StoreContext.tsx` (Already saves slug)
- 📄 `DACN/src/shared/components/layout/Header/Header.tsx` (Already uses getShopLink)
- 📄 `DACN/src/app/App.tsx` (Route `/shop/:slug/auth` exists)

---

## ✅ Checklist

- [x] Thêm logic check `last_visited_shop_slug` trong Login.tsx
- [x] Redirect về `/shop/{slug}/home` nếu có slug
- [x] Fallback về `/` nếu không có slug
- [x] Console log để debug
- [x] Test với user đăng nhập từ shop
- [x] Test với user đăng nhập từ landing page
- [x] Test với merchant (vẫn về /admin)
- [x] Verify localStorage có slug sau khi vào shop
- [x] Tạo documentation

---

## 🎉 Kết Luận

Feature này cải thiện đáng kể trải nghiệm mua sắm cho customer:

- ✅ **Seamless flow:** Đăng nhập không gián đoạn shopping journey
- ✅ **Better UX:** Không cần tìm lại shop và sản phẩm
- ✅ **Higher conversion:** User có thể checkout ngay sau khi login
- ✅ **Smart fallback:** Vẫn hoạt động tốt nếu không có shop context

**Status:** ✅ **COMPLETED** - Production Ready

---

**Date:** December 13, 2025  
**Feature:** Login Redirect to Shop  
**Status:** ✅ Completed  
**Priority:** 🔥 High (UX Critical)
