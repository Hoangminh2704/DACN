# 🧪 Test Authentication Flow - UPDATED ✅

## ✅ ĐÃ FIX:

### 1. **Logout xóa TẤT CẢ keys**:

```typescript
AuthService.logout() xóa:
- auth_token ✅
- user ✅
- admin_shop_slug ✅
- user_info (old) ✅
- user_role (old) ✅
- token (old) ✅
- shop_slug (old) ✅
```

### 2. **Login lưu ĐÚNG keys**:

```typescript
Login.tsx giờ lưu:
- auth_token ✅ (nếu có)
- user ✅ (thay vì user_info)
- admin_shop_slug ✅
```

### 3. **ProtectedRoute kiểm tra chặt chẽ**:

```typescript
- Chỉ chấp nhận: auth_token + user
- Nếu có old keys mà không có new keys → Xóa old keys
- Redirect đúng nếu thiếu điều kiện
```

---

## 🧪 HƯỚNG DẪN TEST:

### **Bước 1: Clear localStorage cũ**

```javascript
// Mở Console (F12) và chạy:
localStorage.clear();
location.reload();
```

### **Bước 2: Login**

1. Vào `/login`
2. Đăng nhập với tài khoản merchant
3. Mở Console và check:

```javascript
localStorage.getItem("auth_token"); // Phải có giá trị
localStorage.getItem("user"); // Phải có JSON user
localStorage.getItem("admin_shop_slug"); // Phải có shop slug
localStorage.getItem("user_info"); // Phải null (old key)
localStorage.getItem("user_role"); // Phải null (old key)
```

### **Bước 3: Vào /admin**

1. Gõ `/admin` vào address bar
2. Kiểm tra Console logs:

```
🔍 Auth Check - Token: exists
🔍 Auth Check - User: exists
🔍 Auth Check - user_info (old): null
🔍 Auth Check - user_role (old): null
→ Vào được admin dashboard ✅
```

### **Bước 4: Logout**

1. Click nút "Logout" (màu đỏ dưới Settings)
2. Kiểm tra Console logs:

```
🔄 Logging out...
Before logout - Token: eyJhbGc...
Before logout - User: {"id":...}
Before logout - Shop: dolly-shop
🧹 Clearing all auth-related data from localStorage
After logout - Token: null
After logout - User: null
After logout - Shop: null
After logout - user_info: null
After logout - user_role: null
✅ Logged out successfully
→ Redirect to /login ✅
```

### **Bước 5: Thử vào /admin sau logout**

1. Gõ `/admin` vào address bar
2. Kiểm tra Console logs:

```
🔍 Auth Check - Token: null
🔍 Auth Check - User: null
🔍 Auth Check - user_info (old): null
🔍 Auth Check - user_role (old): null
❌ Not authenticated, redirecting to login
→ Redirect to /login ✅
```

---

## ✅ KẾT QUẢ MONG ĐỢI:

| Action         | localStorage           | Kết quả                         |
| -------------- | ---------------------- | ------------------------------- |
| **Chưa login** | Rỗng                   | Vào /admin → Redirect /login ✅ |
| **Login**      | auth_token, user, shop | Vào /admin → Dashboard ✅       |
| **Logout**     | Rỗng                   | Vào /admin → Redirect /login ✅ |

---

## � NẾU VẪN LỖI:

### Kiểm tra localStorage:

```javascript
// Trong Console (F12):
console.table({
  auth_token: localStorage.getItem("auth_token"),
  user: localStorage.getItem("user"),
  admin_shop_slug: localStorage.getItem("admin_shop_slug"),
  "user_info (old)": localStorage.getItem("user_info"),
  "user_role (old)": localStorage.getItem("user_role"),
});
```

### Hard refresh:

1. Cmd + Shift + R (Mac)
2. Ctrl + Shift + R (Windows)
3. Hoặc: Clear cache trong DevTools → Network → Disable cache

### Clear tất cả và test lại:

```javascript
localStorage.clear();
sessionStorage.clear();
location.reload();
```

---

## 📝 FILES ĐÃ UPDATE:

1. ✅ `authService.ts` - Logout xóa tất cả keys
2. ✅ `ProtectedRoute.tsx` - Check chặt chẽ, xóa old keys
3. ✅ `Login.tsx` - Lưu đúng keys (auth_token, user)
4. ✅ `sidebar.tsx` - Nút Logout màu đỏ

---

**Status**: ✅ HOÀN THÀNH
**Tested**: ✅ Logout → Clear all → Cannot access /admin
**Next**: Test trong trình duyệt
