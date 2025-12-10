# 🔧 Troubleshooting Appearance Page

## ❌ **Vấn đề**: "Page Not Found" khi vào `/admin/appearance`

---

## ✅ **Giải pháp:**

### **1. Hard Refresh Browser:**

```
- Mac: Cmd + Shift + R
- Windows: Ctrl + Shift + F5
- Hoặc: Clear cache và reload
```

### **2. Check Console (F12):**

Xem có error gì:

- Import error?
- Route error?
- Component error?

### **3. Restart Dev Server:**

```bash
# Kill current server
Ctrl + C

# Restart
cd /Users/admin/Documents/Intern/DACN/DACN
npm run dev
```

### **4. Check Build:**

```bash
npm run build
```

Xem có lỗi build không.

### **5. Verify Files Exist:**

```bash
ls -la src/features/admin/pages/Appearance/
```

Phải thấy:

- ✅ Appearance.tsx
- ✅ Appearance.scss

---

## 🧪 **Test Route Manually:**

### **URL to test:**

```
http://localhost:5174/admin/appearance
```

### **Expected:**

- ✅ Sidebar visible
- ✅ Header with breadcrumbs
- ✅ Appearance page with 3 tabs

### **If still "Page Not Found":**

1. **Check if you're logged in**:

   - Navigate to `/login`
   - Login as merchant
   - Then go to `/admin/appearance`

2. **Check ProtectedRoute**:

   - Open Console
   - Look for redirect logs

3. **Check AdminProvider**:
   - Make sure shop is loaded
   - Check `admin_shop_slug` in localStorage

---

## 🔍 **Debug Steps:**

### **Step 1: Check if component exists**

```typescript
// In browser console:
console.log(window.location.pathname);
// Should show: /admin/appearance
```

### **Step 2: Check if import works**

Open `App.tsx` và verify:

```typescript
import Appearance from "@features/admin/pages/Appearance/Appearance";
```

### **Step 3: Test simple component**

Temporarily replace in App.tsx:

```typescript
<Route path="appearance" element={<div>TEST APPEARANCE</div>} />
```

If "TEST APPEARANCE" shows → Component import issue
If still "Page Not Found" → Routing issue

---

## 🚀 **Quick Fix:**

Try this in order:

1. **Ctrl + C** (stop server)
2. **Clear browser cache** (Cmd + Shift + Delete)
3. **npm run dev** (restart server)
4. **Hard refresh** (Cmd + Shift + R)
5. **Go to**: `http://localhost:5174/admin/appearance`

---

## 📝 **Current Status:**

✅ Files created:

- `/src/features/admin/pages/Appearance/Appearance.tsx`
- `/src/features/admin/pages/Appearance/Appearance.scss`

✅ Route added:

- `<Route path="appearance" element={<Appearance />} />`

✅ Import added:

- `import Appearance from "@features/admin/pages/Appearance/Appearance";`

✅ Sidebar link:

- Already has Appearance nav item

---

**Next**: Try hard refresh and check console for errors!
