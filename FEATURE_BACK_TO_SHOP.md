# Feature: Back to Shop Button in Customer Account

## 📋 Overview

Added a "Quay lại cửa hàng" (Back to Shop) button in the Customer Account sidebar that allows users to quickly return to the shop they were just visiting.

## ✨ Features

### Visual Design

- **Gradient Button**: Purple gradient background (667eea → 764ba2)
- **Hover Effects**:
  - Gradient reverses on hover
  - Button lifts with shadow
  - Arrow icon slides right
- **Compact Layout**: Shows shop icon, label, shop name, and arrow
- **Responsive**: Works on mobile and desktop

### Functionality

- **Auto-detect Last Shop**: Reads from localStorage
- **Smart Display**: Only shows if user has visited a shop
- **One-click Navigation**: Returns to `/shop/{slug}/home`
- **Mobile Friendly**: Integrates with mobile menu

## 🔧 Technical Implementation

### 1. Store Context Update

**File**: `DACN/src/shared/contexts/StoreContext.tsx`

Added localStorage tracking when user visits a shop:

```tsx
// Save slug and name for "Back to Shop" button
localStorage.setItem("last_visited_shop_slug", newStoreData.slug);
localStorage.setItem("last_visited_shop_name", newStoreData.name);
```

### 2. Customer Layout Component

**File**: `DACN/src/features/customer/layout/CustomerLayout.tsx`

Added state to track last visited shop:

```tsx
const [lastShop, setLastShop] = useState<{
  slug: string;
  name: string;
} | null>(null);

// Get last visited shop from localStorage
useEffect(() => {
  const slug = localStorage.getItem("last_visited_shop_slug");
  const name = localStorage.getItem("last_visited_shop_name");
  if (slug && name) {
    setLastShop({ slug, name });
  }
}, []);
```

Added button in sidebar (between user info and navigation):

```tsx
{
  lastShop && (
    <div className="customer-layout__back-shop">
      <button
        className="customer-layout__back-shop-btn"
        onClick={() => {
          navigate(`/shop/${lastShop.slug}/home`);
          setShowMobileMenu(false);
        }}
      >
        <span className="material-symbols-outlined">storefront</span>
        <div className="customer-layout__back-shop-text">
          <span className="customer-layout__back-shop-label">
            Quay lại cửa hàng
          </span>
          <span className="customer-layout__back-shop-name">
            {lastShop.name}
          </span>
        </div>
        <span className="material-symbols-outlined customer-layout__back-shop-arrow">
          arrow_forward
        </span>
      </button>
    </div>
  );
}
```

### 3. Styling

**File**: `DACN/src/features/customer/layout/CustomerLayout.scss`

Added comprehensive styling:

```scss
&__back-shop {
  margin-bottom: 20px;
  padding-bottom: 20px;
  border-bottom: 1px solid #e0e0e0;

  &-btn {
    width: 100%;
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 12px 14px;
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    border: none;
    border-radius: 8px;
    cursor: pointer;
    transition: all 0.3s ease;

    &:hover {
      transform: translateY(-2px);
      box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
      // Gradient reverses
      // Arrow slides right
    }
  }
}
```

## 📸 UI Layout

```
┌─────────────────────────────┐
│  👤 User Avatar             │
│  Nguyễn Văn Minh            │
│  minhcustomer@gmail.com     │
├─────────────────────────────┤
│                             │
│ 🏪 Quay lại cửa hàng    →   │ ← New Button!
│    BK Smart Home            │
│                             │
├─────────────────────────────┤
│ 👤 Hồ sơ                    │
│ 📍 Địa chỉ                  │
│ 🛍️  Đơn mua                 │
│ 🔒 Đổi mật khẩu             │
└─────────────────────────────┘
```

## 🎯 User Flow

### Scenario 1: User visits shop then profile

```
1. User browses /shop/bk-smart-home/home
   → localStorage saves: slug="bk-smart-home", name="BK Smart Home"

2. User clicks avatar → Go to /customer/profile
   → "Quay lại cửa hàng" button appears showing "BK Smart Home"

3. User clicks button
   → Navigates back to /shop/bk-smart-home/home ✅
```

### Scenario 2: User switches shops

```
1. User at /shop/bk-smart-home/home
   → localStorage: slug="bk-smart-home"

2. User visits /shop/abc-store/home
   → localStorage updates: slug="abc-store", name="ABC Store"

3. User goes to /customer/profile
   → Button shows "ABC Store" (latest shop) ✅
```

### Scenario 3: Direct profile visit (no shop)

```
1. User goes directly to /customer/profile
   → No shop in localStorage
   → Button doesn't appear ✅
```

## 🧪 Testing

### Test 1: Button Appears

```
1. Visit any shop: /shop/bk-smart-home/home
2. Click user avatar → "Hồ sơ"
3. ✅ Should see button "Quay lại cửa hàng - BK Smart Home"
```

### Test 2: Button Navigation

```
1. In customer profile, click "Quay lại cửa hàng" button
2. ✅ Should navigate to /shop/bk-smart-home/home
3. ✅ Shop page loads correctly
```

### Test 3: Shop Name Updates

```
1. Visit Shop A
2. Go to profile → button shows Shop A
3. Go back → visit Shop B
4. Go to profile → button shows Shop B ✅
```

### Test 4: Button Not Shown

```
1. Clear localStorage: localStorage.clear()
2. Visit /customer/profile directly
3. ✅ Button should not appear
```

### Test 5: Mobile Behavior

```
1. Resize to mobile (<768px)
2. Click "Menu tài khoản"
3. ✅ Button appears in mobile menu
4. Click button
5. ✅ Mobile menu closes and navigates to shop
```

### Test 6: Hover Effects

```
1. Desktop: hover over button
2. ✅ Button lifts slightly
3. ✅ Shadow appears
4. ✅ Arrow icon slides right
5. ✅ Gradient reverses smoothly
```

## 🎨 Design Specs

### Colors

- Background: `linear-gradient(135deg, #667eea 0%, #764ba2 100%)`
- Hover: Gradient reverses
- Text: White (`#ffffff`)
- Label: 90% white opacity (`rgba(255, 255, 255, 0.9)`)

### Spacing

- Padding: `12px 14px`
- Gap between elements: `12px`
- Margin bottom: `20px`
- Border bottom: `1px solid #e0e0e0`

### Typography

- Label: `12px`, 500 weight
- Shop name: `14px`, 600 weight
- Icons: `24px` (store), `20px` (arrow)

### Animations

- Transform: `translateY(-2px)` on hover
- Shadow: `0 4px 12px rgba(102, 126, 234, 0.4)` on hover
- Arrow: `translateX(4px)` on hover
- All transitions: `0.3s ease`

## 📦 localStorage Keys

| Key                      | Value             | Purpose                    |
| ------------------------ | ----------------- | -------------------------- |
| `last_visited_shop_slug` | `"bk-smart-home"` | Shop slug for navigation   |
| `last_visited_shop_name` | `"BK Smart Home"` | Shop name for display      |
| `current_store_id`       | `"store-123"`     | Store ID (already existed) |

## 🔄 Future Enhancements

1. **Shop Logo**: Show shop logo instead of generic icon
2. **Recent Shops**: Dropdown showing last 3 visited shops
3. **Shop Favorites**: Allow users to bookmark favorite shops
4. **Visit History**: Track and show shop visit statistics
5. **Quick Actions**: Add "View Products", "Check Orders" for that shop

## ✅ Completion Checklist

- [x] localStorage tracking in StoreContext
- [x] Button component in CustomerLayout
- [x] Styling with gradient and animations
- [x] Mobile responsive design
- [x] Click handler with navigation
- [x] Conditional rendering (only if shop exists)
- [x] Mobile menu integration
- [x] Hover effects and transitions
- [x] Documentation created
- [x] Testing scenarios defined

## 🎉 Summary

Successfully added a beautiful "Back to Shop" button that:

- ✅ Auto-detects last visited shop
- ✅ Shows shop name dynamically
- ✅ Beautiful gradient design with animations
- ✅ Mobile friendly
- ✅ One-click navigation
- ✅ Smart display (only when applicable)

Perfect for improving user experience and navigation flow! 🚀
