# 🔍 Debug: Page Not Found Issue

## Problem

When accessing `/admin/appearance`, you see "Page Not Found".

## Root Cause

The route is **protected** and requires:

1. ✅ Authentication (`auth_token` + `user` in localStorage)
2. ✅ Admin role (`user.role === "admin"` or `"merchant"`)
3. ✅ Selected shop (`admin_shop_slug` in localStorage)

If ANY of these are missing, you'll be redirected or see "Page Not Found".

---

## 🛠️ Quick Fix Steps

### Step 1: Check Browser Console

Open DevTools Console (F12) and look for these messages:

```
🔍 Auth Check - Token: exists/null
🔍 Auth Check - User: exists/null
❌ Not authenticated, redirecting to login
❌ Not admin, redirecting to login
⚠️ Admin has no shop selected, redirecting to shop selection
```

### Step 2: Check localStorage

Open DevTools > Application > Local Storage > localhost:5173

**Required Keys:**

```javascript
auth_token: "your-jwt-token"
user: {"id":"...","email":"...","role":"merchant"}
admin_shop_slug: "your-shop-slug"
```

### Step 3: Manual Fix (For Testing)

If you want to bypass authentication for testing, paste this in the browser console:

```javascript
// Set fake authentication
localStorage.setItem("auth_token", "test-token-123");
localStorage.setItem(
  "user",
  JSON.stringify({
    id: "test-user-id",
    email: "test@example.com",
    role: "merchant",
    username: "Test User",
  })
);
localStorage.setItem("admin_shop_slug", "bk-smart-home");

// Reload page
window.location.reload();
```

Then navigate to: `http://localhost:5173/admin/appearance`

---

## 🔐 Proper Login Flow

### Option A: Use the Login Page

1. Navigate to: `http://localhost:5173/login`
2. Enter your credentials
3. After successful login, you'll be redirected to shop selection
4. Select your shop
5. Now you can access `/admin/appearance`

### Option B: Use Register (if no account)

1. Navigate to: `http://localhost:5173/register`
2. Register as a merchant
3. Complete the registration
4. Login with your new credentials
5. Select/create your shop
6. Access `/admin/appearance`

---

## ✅ Verification Checklist

After logging in, verify these in localStorage:

**Check 1: Authentication Token**

```javascript
console.log("Token:", localStorage.getItem("auth_token"));
// Should show a JWT token
```

**Check 2: User Data**

```javascript
console.log("User:", JSON.parse(localStorage.getItem("user")));
// Should show: { id, email, role: "merchant", ... }
```

**Check 3: Shop Slug**

```javascript
console.log("Shop:", localStorage.getItem("admin_shop_slug"));
// Should show: "your-shop-slug"
```

**All green?** Navigate to `/admin/appearance` ✅

---

## 🐛 Debugging the Route

If the page still shows "Page Not Found" after authentication:

### Check 1: Verify the route exists

```bash
# In the project, search for the Appearance component
grep -r "path=\"appearance\"" src/App.tsx
```

**Expected output:**

```tsx
<Route path="appearance" element={<Appearance />} />
```

### Check 2: Check console for ProtectedRoute logs

Look for these in console:

```
✅ Authenticated
✅ Is Admin
✅ Has shop selected
```

### Check 3: Verify AdminLayout renders Outlet

The AdminLayout component MUST include `<Outlet />` to render child routes.

---

## 🎯 Quick Test (Without Backend)

To test the UI without a real backend:

```javascript
// 1. Set mock auth (paste in console)
localStorage.setItem("auth_token", "mock-token");
localStorage.setItem(
  "user",
  JSON.stringify({
    id: "mock-123",
    email: "test@test.com",
    role: "merchant",
  })
);
localStorage.setItem("admin_shop_slug", "test-shop");

// 2. Reload
window.location.href = "http://localhost:5173/admin/appearance";
```

The page should load, but you'll see "Store information not found" because there's no real shop data. That's OK - it means the route is working!

---

## 🔄 Common Issues & Solutions

### Issue: "Page Not Found" immediately

**Cause:** Not authenticated  
**Fix:** Login first at `/login`

### Issue: Redirected to `/login`

**Cause:** Missing `auth_token` or `user` in localStorage  
**Fix:** Complete the login flow

### Issue: Redirected to `/admin/select-shop`

**Cause:** Missing `admin_shop_slug`  
**Fix:** Select a shop from the shop selection page

### Issue: "Store information not found"

**Cause:** Shop data doesn't exist in database  
**Fix:** This is NORMAL if testing with mock data. The UI loaded successfully!

---

## 🚀 Recommended Testing Flow

1. **Start Backend** (if you have one):

   ```bash
   cd backend
   npm run dev
   ```

2. **Start Frontend**:

   ```bash
   cd DACN
   npm run dev
   ```

3. **Open Browser**: `http://localhost:5173`

4. **Login Flow**:

   - Click "Login" or navigate to `/login`
   - Enter credentials (or register first)
   - Select your shop
   - Navigate to "Appearance" in sidebar OR go to `/admin/appearance`

5. **Verify UI Loads**:
   - You should see the Appearance page
   - Form fields should be visible
   - No "Page Not Found" error

---

## 📞 Still Not Working?

### Check these:

1. **Is dev server running?**

   ```bash
   npm run dev
   # Should show: VITE v6.x.x ready at http://localhost:5173
   ```

2. **Check browser console for errors**

   - Press F12
   - Go to Console tab
   - Look for red errors

3. **Check Network tab**

   - Is the app trying to fetch `/api/store/...`?
   - Are there 404 errors?

4. **Verify React Router is working**
   - Can you access `/admin/products`?
   - Can you access `/admin/orders`?
   - If those work but `/admin/appearance` doesn't, there's an import issue

---

## 🎉 Expected Result

Once authenticated and shop selected, you should see:

```
┌─────────────────────────────────────────┐
│ Store Appearance                        │
│ Customize your storefront branding      │
├─────────────────────────────────────────┤
│                                         │
│ 📋 General Information                  │
│                                         │
│ Shop Name *                             │
│ [Your Shop Name              ]          │
│                                         │
│ Shop Description                        │
│ [Your shop description...    ]          │
│                                         │
│ 🎨 Branding & Assets                    │
│                                         │
│ [Logo Upload Section]                   │
│ [Banner Upload Section]                 │
│                                         │
│                    [💾 Save Changes]    │
└─────────────────────────────────────────┘
```

---

**Updated:** December 10, 2025  
**Issue:** Page Not Found at `/admin/appearance`  
**Solution:** Proper authentication required
