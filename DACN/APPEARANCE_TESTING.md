# 🧪 Testing the Store Appearance Feature

## Prerequisites

1. ✅ Backend server running on `http://localhost:4000`
2. ✅ Frontend dev server running
3. ✅ Database with at least one store
4. ✅ User logged in as admin
5. ✅ Store slug saved in localStorage

---

## 🚀 Quick Start Testing

### Step 1: Start the Backend

```bash
cd /Users/admin/Documents/Intern/DACN/backend
npm run dev
```

### Step 2: Start the Frontend

```bash
cd /Users/admin/Documents/Intern/DACN/DACN
npm run dev
```

### Step 3: Navigate to Appearance Page

1. Open browser: `http://localhost:5173`
2. Login as admin
3. Select your shop
4. Navigate to `/admin/appearance`

---

## ✅ Test Cases

### Test 1: Page Loads Successfully

**Expected:**

- ✅ Page renders without errors
- ✅ Shop name is pre-filled
- ✅ Shop description is pre-filled
- ✅ Existing logo/banner shown (if any)

**How to Verify:**

1. Navigate to `/admin/appearance`
2. Check console for any errors
3. Verify form fields are populated

---

### Test 2: Update Shop Name

**Steps:**

1. Change the shop name field
2. Click "Save Changes"

**Expected:**

- ✅ Save button shows "Saving..." state
- ✅ Success message appears
- ✅ Data persists after page reload

**Console Output:**

```
📝 Updating store: <store-id>
📝 Update data: { name: "New Name", ... }
✅ Store updated successfully: New Name
```

---

### Test 3: Update Shop Description

**Steps:**

1. Change the shop description
2. Click "Save Changes"

**Expected:**

- ✅ Save successful
- ✅ Description persists

---

### Test 4: Upload Logo

**Steps:**

1. Click "Upload Logo"
2. Select an image file (PNG/JPG, < 5MB)
3. Verify preview appears immediately
4. Click "Save Changes"

**Expected:**

- ✅ Image preview shows instantly
- ✅ Save button works
- ✅ Success message appears

**Edge Cases to Test:**

- ❌ Try uploading a non-image file → Should show error alert
- ❌ Try uploading a file > 5MB → Should show error alert

---

### Test 5: Upload Banner

**Steps:**

1. Click "Upload Banner"
2. Select an image file (PNG/JPG, < 10MB)
3. Verify preview appears immediately
4. Click "Save Changes"

**Expected:**

- ✅ Image preview shows instantly (wide format)
- ✅ Save successful

**Edge Cases to Test:**

- ❌ Non-image file → Error alert
- ❌ File > 10MB → Error alert

---

### Test 6: Remove Logo

**Steps:**

1. Upload a logo first
2. Click "Remove" button
3. Verify preview is cleared

**Expected:**

- ✅ Preview removed
- ✅ Placeholder shown
- ✅ File cleared from state

---

### Test 7: Remove Banner

**Steps:**

1. Upload a banner first
2. Click "Remove" button

**Expected:**

- ✅ Preview removed
- ✅ Placeholder shown

---

### Test 8: Error Handling - Invalid Store ID

**Steps:**

1. Manually change shop ID in localStorage to invalid value
2. Try to save

**Expected:**

- ✅ Error message: "Store not found"
- ✅ No crash

---

### Test 9: Network Error Handling

**Steps:**

1. Stop the backend server
2. Try to save changes

**Expected:**

- ✅ Error alert appears
- ✅ Message: "Failed to save changes" or similar
- ✅ No crash

---

### Test 10: Responsive Design

**Steps:**

1. Open browser dev tools
2. Test on different screen sizes:
   - Mobile (375px)
   - Tablet (768px)
   - Desktop (1200px+)

**Expected:**

- ✅ Layout adapts properly
- ✅ Buttons full-width on mobile
- ✅ Images stack on mobile
- ✅ All elements readable

---

## 🐛 Common Issues & Solutions

### Issue 1: "Shop information not found"

**Cause:** No shop slug in localStorage  
**Solution:**

```javascript
// In browser console:
localStorage.setItem("admin_shop_slug", "your-shop-slug");
```

### Issue 2: CORS Error

**Cause:** Backend not configured for CORS  
**Solution:** Check backend has CORS middleware enabled

### Issue 3: Images Not Uploading

**Cause:** Backend doesn't handle FormData  
**Note:** Currently this is expected - file upload to cloud storage not yet implemented.  
**Current Behavior:** Text fields update, but images are mock uploads.

### Issue 4: Build Warnings (SCSS darken() deprecated)

**Cause:** Old SCSS color functions in other files  
**Note:** This is in other files, not the Appearance component. Safe to ignore.

---

## 📸 Expected UI Behavior

### Initial Load

```
┌──────────────────────────────────────┐
│ Store Appearance                     │
│ Customize your storefront branding   │
└──────────────────────────────────────┘

┌──────────────────────────────────────┐
│ 📋 General Information               │
│                                      │
│ Shop Name *                          │
│ [BK Smart Home                    ]  │
│                                      │
│ Shop Description                     │
│ [Your one-stop shop...            ]  │
│ [                                 ]  │
└──────────────────────────────────────┘
```

### After Logo Upload

```
┌──────────────────────────────────────┐
│ 🎨 Branding & Assets                 │
│                                      │
│ Store Logo                           │
│ ┌─────┐  ┌─────────┐  ┌────────┐    │
│ │ [🖼] │  │ Change  │  │ Remove │    │
│ │     │  │ Logo    │  │        │    │
│ └─────┘  └─────────┘  └────────┘    │
└──────────────────────────────────────┘
```

### Saving State

```
┌──────────────────────────────────────┐
│                    ┌────────────────┐ │
│                    │ ⏳ Saving...   │ │
│                    └────────────────┘ │
└──────────────────────────────────────┘
```

### Success State

```
┌──────────────────────────────────────┐
│ ✅ Changes saved successfully!       │
└──────────────────────────────────────┘
```

### Error State

```
┌──────────────────────────────────────┐
│ ❌ Failed to save changes            │
└──────────────────────────────────────┘
```

---

## 🔍 Browser Console Checks

### Successful Flow

```javascript
🔄 Fetching admin shop: bk-smart-home
✅ Admin shop loaded: BK Smart Home
📝 Updating store: abc-123-xyz
📝 Update data: { name: "...", description: "..." }
✅ Store updated successfully: BK Smart Home
```

### Error Flow

```javascript
❌ BACKEND ERROR updating store: Error: ...
Error details: { message: "...", stack: "..." }
```

---

## 📱 Mobile Testing (iOS/Android)

### iOS Safari

1. Open in Safari
2. Test touch interactions
3. Verify file picker works
4. Check layout

### Android Chrome

1. Open in Chrome
2. Test file picker
3. Verify responsiveness

---

## 🎯 Acceptance Criteria

- ✅ Page loads without errors
- ✅ Form fields pre-populate
- ✅ Image uploads show instant preview
- ✅ File validation works
- ✅ Save button updates data
- ✅ Success/error messages show
- ✅ Responsive on all devices
- ✅ No TypeScript errors
- ✅ No SCSS compilation errors
- ✅ Build succeeds

---

## 📊 Performance Checks

### Load Time

- Initial render: < 100ms
- Image preview: Instant
- Save operation: < 2s (network dependent)

### Memory

- No memory leaks
- Image previews properly cleaned up with `URL.revokeObjectURL()`

---

## 🔐 Security Considerations

### Current Implementation

- ✅ Client-side file type validation
- ✅ Client-side file size validation
- ⚠️ No server-side validation yet (to be added)
- ⚠️ No authentication check on PUT endpoint (to be added)

### Recommended Additions

1. Add JWT authentication to PUT endpoint
2. Add server-side file validation
3. Implement rate limiting
4. Add CSRF protection

---

## ✨ Feature Completeness

| Feature            | Status | Notes            |
| ------------------ | ------ | ---------------- |
| Shop Name Update   | ✅     | Working          |
| Description Update | ✅     | Working          |
| Logo Preview       | ✅     | Working          |
| Banner Preview     | ✅     | Working          |
| File Validation    | ✅     | Working          |
| Save to DB         | ✅     | Text fields only |
| Cloud Upload       | ⏳     | Not implemented  |
| Error Handling     | ✅     | Working          |
| Success Feedback   | ✅     | Working          |
| Responsive Design  | ✅     | Working          |

---

**Testing Date:** December 10, 2025  
**Tester:** Senior React Developer  
**Status:** Ready for Manual Testing
