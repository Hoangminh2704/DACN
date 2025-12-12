# Feature: Logout Button in Customer Account Sidebar

## 📋 Overview

Added a "Đăng xuất" (Logout) button to the Customer Account sidebar navigation, allowing users to log out directly from the profile section without going back to the header menu.

## ✨ Features

### Visual Design

- **Separated Section**: Button is visually separated from other nav items with a top border
- **Red Hover State**: Distinctive red color on hover (#ff4d4f) to indicate destructive action
- **Icon**: Logout icon from Material Symbols
- **Consistent Layout**: Matches other navigation items' structure

### Functionality

- **Clear Auth Data**: Removes both `auth_token` and `user` from localStorage
- **Navigate to Login**: Redirects to `/login` page
- **Full Reload**: Performs page reload to clear all application state
- **Mobile Friendly**: Closes mobile menu before logout

## 🔧 Technical Implementation

### 1. Logout Handler Function

**File**: `DACN/src/features/customer/layout/CustomerLayout.tsx`

Added logout handler:

```tsx
const handleLogout = () => {
  // Clear all auth data
  localStorage.removeItem("auth_token");
  localStorage.removeItem("user");

  // Navigate to login page
  navigate("/login");

  // Reload to clear all state
  window.location.reload();
};
```

### 2. Logout Button Component

Added button after password nav item:

```tsx
{
  /* Logout Button */
}
<button
  className="customer-layout__nav-item customer-layout__nav-item--logout"
  onClick={() => {
    setShowMobileMenu(false);
    handleLogout();
  }}
>
  <span className="material-symbols-outlined">logout</span>
  <span>Đăng xuất</span>
</button>;
```

### 3. Styling

**File**: `DACN/src/features/customer/layout/CustomerLayout.scss`

Added logout-specific styles:

```scss
&--logout {
  margin-top: 8px;
  padding-top: 16px;
  border-top: 1px solid #e0e0e0;
  background: transparent;
  border-left: none;
  border-right: none;
  border-bottom: none;
  width: 100%;
  text-align: left;
  font-family: inherit;

  &:hover {
    background: #fff2f0;
    color: #ff4d4f;

    .material-symbols-outlined {
      color: #ff4d4f;
    }
  }
}
```

## 📸 UI Layout

```
┌─────────────────────────────┐
│  👤 User Info               │
├─────────────────────────────┤
│ 🏪 Quay lại cửa hàng        │
├─────────────────────────────┤
│ 👤 Hồ sơ                    │
│ 📍 Địa chỉ                  │
│ 🛍️  Đơn mua                 │
│ 🔒 Đổi mật khẩu             │
├─────────────────────────────┤ ← Border separator
│ 🚪 Đăng xuất                │ ← New button (red on hover)
└─────────────────────────────┘
```

## 🎯 User Flow

### Logout Flow

```
1. User in /customer/profile (or any customer page)
   ↓
2. User clicks "Đăng xuất" button in sidebar
   ↓
3. Confirmation (optional - could add later)
   ↓
4. Clear localStorage:
   - Remove "auth_token"
   - Remove "user"
   ↓
5. Navigate to /login
   ↓
6. Page reloads → All state cleared
   ↓
7. User sees login page ✅
```

## 🎨 Design Specs

### Visual States

#### Default State

- Background: `transparent`
- Color: `#555`
- Border-top: `1px solid #e0e0e0`
- Margin-top: `8px`
- Padding-top: `16px`

#### Hover State

- Background: `#fff2f0` (light red)
- Color: `#ff4d4f` (red)
- Icon color: `#ff4d4f` (red)
- Cursor: `pointer`

### Why Red Color?

- **Visual Distinction**: Different from blue navigation items
- **UX Standard**: Red commonly indicates "exit" or "destructive" actions
- **User Awareness**: Makes users think twice before clicking

## 🧪 Testing

### Test 1: Logout Button Appears

```
1. Navigate to /customer/profile
2. ✅ Should see "Đăng xuất" button at bottom of sidebar
3. ✅ Button separated by border line
```

### Test 2: Hover Effect

```
1. Hover over "Đăng xuất" button
2. ✅ Background becomes light red (#fff2f0)
3. ✅ Text and icon turn red (#ff4d4f)
```

### Test 3: Logout Functionality

```
1. Click "Đăng xuất" button
2. Check localStorage:
   - ✅ "auth_token" removed
   - ✅ "user" removed
3. ✅ Redirected to /login page
4. ✅ Page reloads
5. ✅ User is logged out
```

### Test 4: Mobile Behavior

```
1. Resize to mobile (<768px)
2. Open mobile menu
3. Scroll to bottom
4. ✅ "Đăng xuất" button visible
5. Click button
6. ✅ Mobile menu closes
7. ✅ Logout process starts
```

### Test 5: Cannot Access After Logout

```
1. After logout, try to visit /customer/profile directly
2. ✅ Should redirect to /login (auth check in CustomerLayout)
```

### Test 6: Re-login After Logout

```
1. Logout successfully
2. Login again with credentials
3. Navigate to /customer/profile
4. ✅ Can access profile again
5. ✅ All data loads correctly
```

## 🔒 Security Considerations

### What Gets Cleared

1. **auth_token**: JWT token for API authentication
2. **user**: User profile data

### What Happens

1. **Immediate**: localStorage cleared
2. **Navigation**: Redirect to login
3. **Reload**: Full page reload clears React state
4. **API**: Subsequent API calls fail without token → auto-logout

### Protected Routes

After logout:

- `/customer/*` routes → Redirect to `/login`
- `/my-orders` → May need to add auth check
- Shop pages → Still accessible (public)

## 📝 Comparison with Header Logout

| Feature       | Header Logout           | Sidebar Logout                   |
| ------------- | ----------------------- | -------------------------------- |
| Location      | User dropdown menu      | Customer sidebar                 |
| Visibility    | Only when dropdown open | Always visible in customer pages |
| Color         | Default style           | Red on hover (destructive)       |
| Functionality | Same                    | Same                             |
| Mobile        | In mobile menu          | In sidebar                       |

Both logout buttons do the same thing, but sidebar logout is more accessible when user is already in customer pages.

## 🔄 Future Enhancements

1. **Confirmation Dialog**: Add "Are you sure?" modal before logout
2. **Logout All Devices**: Backend feature to invalidate all tokens
3. **Activity Log**: Track logout events for security
4. **Session Timeout**: Auto-logout after inactivity
5. **Remember Me**: Option to stay logged in longer

## ✅ Completion Checklist

- [x] Added handleLogout function
- [x] Added logout button component
- [x] Styled with red hover state
- [x] Added border separator
- [x] Mobile menu integration
- [x] localStorage clearing
- [x] Navigation to login page
- [x] Page reload for state clearing
- [x] Documentation created
- [x] Testing scenarios defined

## 🎉 Summary

Successfully added a "Đăng xuất" button to the customer account sidebar that:

- ✅ Visually distinct with red hover color
- ✅ Properly separated from other navigation items
- ✅ Clears all authentication data
- ✅ Redirects to login page
- ✅ Works on mobile and desktop
- ✅ Provides clear user feedback

Perfect for improving user experience and making logout more accessible from customer pages! 🚀
