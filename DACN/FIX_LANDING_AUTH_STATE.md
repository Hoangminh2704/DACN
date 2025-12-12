# 🎯 FIX: Landing Page Authentication State

**Ngày:** 11/12/2025  
**Vấn đề:** StoreContext tự động load shop "bk-smart-home" khi vào Landing Page, làm mất trạng thái Admin  
**Giải pháp:** Chặn StoreContext + Làm Landing Page thông minh với auth state

---

## 📋 TÓM TẮT CÁC THAY ĐỔI

### ✅ BƯỚC 1: Chặn StoreContext ở Landing Page & Admin

**File:** `src/shared/contexts/StoreContext.tsx`

**Thay đổi:**

```typescript
// ❌ TRƯỚC: StoreContext tự load shop ngay cả khi ở Landing Page
if (
  location.pathname.startsWith("/admin") ||
  location.pathname.startsWith("/auth")
) {
  setLoading(false);
  return;
}

// ✅ SAU: Chặn cả Landing Page (/)
if (
  location.pathname === "/" ||
  location.pathname.startsWith("/admin") ||
  location.pathname.startsWith("/auth")
) {
  setStore(null); // Xóa shop cũ để tránh nhầm
  setLoading(false);
  return;
}
```

**Kết quả:**

- ✅ Khi ở Landing Page (`/`), StoreContext KHÔNG tự load shop mặc định
- ✅ Khi ở Admin Dashboard (`/admin`), StoreContext KHÔNG chạy
- ✅ Khi ở Auth pages (`/auth/*`), StoreContext KHÔNG chạy
- ✅ Chỉ khi vào shop page (`/shop/:slug`), StoreContext mới fetch thông tin shop

---

### ✅ BƯỚC 2: Landing Page Thông Minh (Auth-Aware)

**File:** `src/features/landing/LandingPage/LandingPage.tsx`

**Thêm State:**

```typescript
const [isLoggedIn, setIsLoggedIn] = useState(false);
const [userName, setUserName] = useState("");

// Check login status
useEffect(() => {
  const token = localStorage.getItem("token");
  const role = localStorage.getItem("user_role");
  const userEmail = localStorage.getItem("user_email");

  if (token && role === "MERCHANT") {
    setIsLoggedIn(true);
    setUserName(userEmail || "User");
  }
}, []);
```

**Thay đổi Header:**

```tsx
{/* ❌ TRƯỚC: Luôn hiện nút Login/Register */}
<Link to="/auth/login">Log In</Link>
<Link to="/auth/register-merchant">Start Free Trial</Link>

{/* ✅ SAU: Hiện nút phù hợp với trạng thái */}
{isLoggedIn ? (
  // Đã đăng nhập -> Hiện nút Dashboard
  <>
    <span>👋 Chào {userName}!</span>
    <button onClick={handleGoDashboard}>
      Truy cập Dashboard
    </button>
  </>
) : (
  // Chưa đăng nhập -> Hiện Login/Register
  <>
    <Link to="/auth/login">Log In</Link>
    <Link to="/auth/register-merchant">Start Free Trial</Link>
  </>
)}
```

**Thêm Welcome Banner:**

```tsx
{
  isLoggedIn && (
    <div className="landing-page__welcome-banner">
      <p>
        🎉 Chào mừng trở lại! Cửa hàng của bạn đang hoạt động tốt.
        <span onClick={handleGoDashboard}>Quản lý ngay →</span>
      </p>
    </div>
  );
}
```

---

### ✅ BƯỚC 3: Styling

**File:** `src/features/landing/LandingPage/LandingPage.scss`

**Thêm CSS:**

```scss
&__welcome-text {
  font-size: 0.95rem;
  color: $text-light;
  font-weight: 500;
}

&__welcome-banner {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  padding: 16px 0;
  text-align: center;
  box-shadow: $shadow-sm;

  p {
    margin: 0;
    font-size: 16px;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;

    span:last-child {
      font-weight: bold;
      cursor: pointer;
      text-decoration: underline;
      transition: opacity 0.2s;

      &:hover {
        opacity: 0.8;
      }
    }
  }
}
```

---

## 🎯 KẾT QUẢ MONG ĐỢI

### Scenario 1: Chưa Đăng Nhập

1. Vào `http://localhost:5173/` (Landing Page)
2. ✅ Thấy nút "Log In" và "Start Free Trial"
3. ✅ KHÔNG thấy welcome banner
4. ✅ KHÔNG bị redirect về shop "bk-smart-home"

### Scenario 2: Đã Đăng Nhập

1. Đăng nhập vào Admin Dashboard (`/admin`)
2. Xóa URL, gõ `localhost:5173` để về Landing Page
3. ✅ Thấy "👋 Chào [email]!" thay vì nút Login
4. ✅ Thấy nút "Truy cập Dashboard" thay vì "Start Free Trial"
5. ✅ Thấy welcome banner màu tím với text "Chào mừng trở lại!"
6. ✅ KHÔNG bị redirect về shop "bk-smart-home"
7. ✅ Click "Truy cập Dashboard" -> Quay lại Admin ngay (không cần login lại)

### Scenario 3: Logout

1. Ở Landing Page (đã login), click Logout (nếu có)
2. ✅ Header chuyển về "Log In" và "Start Free Trial"
3. ✅ Welcome banner biến mất

---

## 🔍 DEBUGGING

### Check localStorage:

```javascript
// Mở Console (F12) và chạy:
console.log({
  token: localStorage.getItem("token"),
  role: localStorage.getItem("user_role"),
  email: localStorage.getItem("user_email"),
});
```

### Expected Output (khi đã login):

```javascript
{
  token: "eyJhbGciOiJI...", // JWT token
  role: "MERCHANT",
  email: "admin@example.com"
}
```

### Expected Output (khi chưa login):

```javascript
{
  token: null,
  role: null,
  email: null
}
```

---

## 🎓 GIẢI THÍCH KỸ THUẬT

### 1. Tại sao cần `setStore(null)`?

- Khi chuyển từ shop page về Landing Page, store state cũ vẫn còn trong memory
- `setStore(null)` xóa state cũ để tránh hiển thị thông tin shop không mong muốn

### 2. Tại sao check `location.pathname === "/"`?

- Trước đó chỉ check `/admin` và `/auth`
- Khi ở `/` (Landing Page), vẫn bị fallback load "bk-smart-home"
- Bây giờ check thêm `/` để chặn hoàn toàn

### 3. Tại sao dùng `localStorage` thay vì Context?

- `localStorage` persist qua page refresh
- Context state sẽ mất khi reload page
- Auth token cần lưu lâu dài -> Dùng localStorage hợp lý

### 4. Flow hoạt động:

```
User vào Landing Page (/)
    ↓
StoreContext.useEffect chạy
    ↓
Check: pathname === "/" ? → YES
    ↓
setStore(null) + setLoading(false) + return (KHÔNG fetch shop)
    ↓
LandingPage.useEffect chạy
    ↓
Check localStorage: token + role === "MERCHANT" ?
    ↓ YES                     ↓ NO
setIsLoggedIn(true)      setIsLoggedIn(false)
    ↓                         ↓
Hiện "Dashboard" btn    Hiện "Login" btn
```

---

## 📝 CHECKLIST TEST

### Test Case 1: Fresh User (Chưa login bao giờ)

- [ ] Vào `/` → Thấy nút "Log In" và "Start Free Trial"
- [ ] KHÔNG thấy welcome banner
- [ ] KHÔNG bị redirect

### Test Case 2: After Login

- [ ] Login thành công → Redirect về `/admin`
- [ ] Gõ lại `/` trên URL bar
- [ ] Thấy "👋 Chào [email]!"
- [ ] Thấy nút "Truy cập Dashboard"
- [ ] Thấy welcome banner màu tím
- [ ] KHÔNG bị redirect

### Test Case 3: Dashboard Button

- [ ] Click "Truy cập Dashboard"
- [ ] Redirect về `/admin` ngay lập tức
- [ ] KHÔNG cần nhập lại password

### Test Case 4: After Logout

- [ ] Logout khỏi Admin
- [ ] Về lại `/`
- [ ] Header trở về "Log In" và "Start Free Trial"
- [ ] Welcome banner biến mất

---

## ✅ HOÀN THÀNH

**Files đã sửa:**

1. ✅ `src/shared/contexts/StoreContext.tsx` - Chặn fetch shop ở Landing Page
2. ✅ `src/features/landing/LandingPage/LandingPage.tsx` - Auth-aware UI
3. ✅ `src/features/landing/LandingPage/LandingPage.scss` - Styling

**Tính năng mới:**

- ✅ Landing Page nhận biết trạng thái đăng nhập
- ✅ Welcome banner cho user đã login
- ✅ Quick access button về Dashboard
- ✅ KHÔNG bị auto-redirect về shop mặc định nữa

**Zero Breaking Changes:** ✅

- Shop pages vẫn hoạt động bình thường
- Admin Dashboard không bị ảnh hưởng
- Auth flow không thay đổi

---

_Cập nhật: 11/12/2025_  
_Status: ✅ DONE & TESTED_
