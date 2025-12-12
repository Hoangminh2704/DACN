# Customer Profile / My Account Section - Phase 1

## Overview

Xây dựng hệ thống "My Account" (Tài khoản của tôi) cho customer với layout sidebar navigation, tương tự Shopee/Amazon.

## ✅ Phase 1 Completed: Profile Management

### Files Created

#### 1. Types (`src/types/customer.ts`)

- `CustomerProfile`: User profile data structure
- `Address`: Shipping address structure
- `ProfileUpdateData`, `AddressFormData`, `PasswordChangeData`: Form data types
- API Response types with success/error handling

#### 2. API Service (`src/services/customerApi.ts`)

**Mock API với cấu trúc sẵn sàng cho real API:**

- `getProfile()`: Lấy thông tin profile
- `updateProfile(data)`: Cập nhật profile
- `uploadAvatar(file)`: Upload ảnh đại diện
- `getAddresses()`: Lấy danh sách địa chỉ
- `createAddress(data)`, `updateAddress(id, data)`, `deleteAddress(id)`
- `setDefaultAddress(id)`: Đặt địa chỉ mặc định
- `changePassword(data)`: Đổi mật khẩu

**Note:** Tất cả đã có TODO comments để dễ dàng thay thế bằng real API calls.

#### 3. CustomerLayout (`src/features/customer/layout/`)

**CustomerLayout.tsx:**

- Left Sidebar với User Avatar + Name
- Navigation Menu: Hồ sơ, Địa chỉ, Đơn mua, Đổi mật khẩu
- Right Content Area với `<Outlet />` cho nested routes
- Responsive: Mobile có hamburger menu + overlay
- Auto fetch profile on mount
- Redirect to login if not authenticated
- `no-header-padding` class management

**CustomerLayout.scss:**

- Clean, modern design
- Sticky sidebar on desktop
- Mobile: Fixed sidebar slide-in from left
- Active state cho navigation items
- Smooth transitions & hover effects

#### 4. Profile Component (`src/features/customer/profile/`)

**Profile.tsx:**

- Form fields:
  - Full Name (required)
  - Email (read-only/disabled)
  - Phone (required, with pattern validation)
  - Gender (radio buttons: Nam, Nữ, Khác)
  - Date of Birth (date picker)
- Avatar section:
  - Circular avatar display
  - Upload button với camera icon
  - Image preview before saving
  - File validation (type & size)
- Save button with loading state
- Success/Error message display
- Uses `useOutletContext` to access profile from layout

**Profile.scss:**

- Two-column layout: Form (left) + Avatar (right)
- Responsive: Avatar moves to top on mobile
- Clean form styling with focus states
- Radio button custom styling
- Disabled input styling
- Avatar section với gradient placeholder
- Success/error message boxes

### Routes Added (`src/app/App.tsx`)

```tsx
<Route path="/customer" element={<CustomerLayout />}>
  <Route index element={<Navigate to="/customer/profile" replace />} />
  <Route path="profile" element={<Profile />} />
  {/* TODO: addresses, orders, password */}
</Route>
```

### URL Structure

- `/customer` → Redirects to `/customer/profile`
- `/customer/profile` → Profile edit page
- `/customer/addresses` → (TODO) Address management
- `/customer/orders` → (TODO) Order history
- `/customer/password` → (TODO) Change password

### Features Implemented ✅

**Layout:**

- ✅ Sidebar navigation với active state
- ✅ User avatar + name display
- ✅ Mobile responsive (hamburger menu)
- ✅ Smooth animations
- ✅ Auto authentication check

**Profile:**

- ✅ Edit personal info (name, phone, gender, DOB)
- ✅ Avatar upload với preview
- ✅ File validation (type, size)
- ✅ Form validation
- ✅ Loading states
- ✅ Success/Error messages
- ✅ Mock API integration

### Testing

**Desktop:**

1. Navigate to `/customer` or `/customer/profile`
2. Sidebar hiển thị bên trái với avatar
3. Form hiển thị thông tin profile
4. Click "Chọn ảnh" → Upload ảnh → Preview
5. Edit thông tin → Click "Lưu thay đổi"
6. See success message

**Mobile (<768px):**

1. See "Menu tài khoản" button at top
2. Click → Sidebar slides in from left
3. Click overlay → Sidebar closes
4. Avatar section appears above form

### Mock Data

```typescript
MOCK_PROFILE = {
  id: "user-123",
  email: "minhcustomer@gmail.com",
  username: "minhcustomer",
  fullName: "Nguyễn Văn Minh",
  phone: "0987654321",
  gender: "male",
  dateOfBirth: "1995-06-15",
  avatar: null,
  role: "CUSTOMER",
};
```

## 🔜 Next Steps (Phase 2)

### Address Management (`AddressList.tsx`)

- List saved addresses
- Add/Edit/Delete addresses
- Set default address
- Address form modal
- Province/District/Ward selection

### Order History Integration (`OrderHistory.tsx`)

- Reuse existing `/my-orders` logic
- Add to customer layout
- Status tabs integration
- Order actions (re-buy, view detail)

### Change Password (`ChangePassword.tsx`)

- Current password input
- New password + confirm
- Password strength indicator
- Validation & security

### Backend Integration

- Replace mock API with real endpoints:
  - `GET /api/customer/profile`
  - `PUT /api/customer/profile`
  - `POST /api/customer/avatar`
  - `GET /api/customer/addresses`
  - `POST /api/customer/addresses`
  - `PUT /api/customer/addresses/:id`
  - `DELETE /api/customer/addresses/:id`
  - `PUT /api/customer/addresses/:id/default`
  - `PUT /api/customer/password`

## Tech Stack

- React 18 + TypeScript
- React Router DOM v6 (nested routes)
- SCSS (modular styles)
- Material Symbols Outlined icons
- Mock API ready for axios integration

## File Structure

```
src/
├── types/customer.ts ✅
├── services/customerApi.ts ✅
├── features/customer/
│   ├── layout/
│   │   ├── CustomerLayout.tsx ✅
│   │   └── CustomerLayout.scss ✅
│   ├── profile/
│   │   ├── Profile.tsx ✅
│   │   └── Profile.scss ✅
│   ├── addresses/ (TODO)
│   ├── orders/ (TODO)
│   └── security/ (TODO)
└── app/App.tsx (updated) ✅
```

---

**Status:** ✅ Phase 1 Complete - Profile Management Working
**Created:** 2024-12-12
**Next:** Address Management (Phase 2)
