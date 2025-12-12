# Cart Address Selection UI Improvements (Cải Thiện UI Chọn Địa Chỉ)

## 📋 Tổng Quan

Cải thiện UI phần "Thông tin giao hàng" trong giỏ hàng để:

- ✅ Dropdown chọn địa chỉ đẹp hơn với custom arrow icon
- ✅ Thông tin địa chỉ được hiển thị rõ ràng hơn với layout cải tiến
- ✅ Textarea ghi chú được styling riêng biệt
- ✅ Hover và focus states mượt mà hơn

---

## 🎨 UI Design Improvements

### Before (Trước)

```
❌ Label và icon lẫn lộn trong <label> tag
❌ Dropdown style mặc định của browser
❌ Box thông tin địa chỉ căn chỉnh không đẹp
❌ Ghi chú giao hàng chung chung
```

### After (Sau)

```
✅ Label và icon tách riêng, semantic đúng
✅ Custom dropdown với arrow icon SVG
✅ Box thông tin địa chỉ có border-bottom cho từng row
✅ Textarea ghi chú có style riêng biệt với validation states
```

---

## 🎨 New UI Layout

```
┌────────────────────────────────────────────────────────┐
│ Thông tin giao hàng                                    │
├────────────────────────────────────────────────────────┤
│                                                        │
│ 📍 Chọn địa chỉ giao hàng:                            │
│ ┌────────────────────────────────────────────────┐▼  │
│ │ 123 Đường Lê Lợi... (Mặc định)                 │   │
│ └────────────────────────────────────────────────┘   │
│                                                        │
│ ┌──────────────────────────────────────────────────┐ │
│ │ Người nhận:     Nguyễn Văn Minh                  │ │
│ │ ─────────────────────────────────────────────── │ │
│ │ Số điện thoại:  0987654321                       │ │
│ │ ─────────────────────────────────────────────── │ │
│ │ Địa chỉ:                                         │ │
│ │ 123 Đường Lê Lợi, Phường Bến Nghé...            │ │
│ └──────────────────────────────────────────────────┘ │
│                                                        │
│ ┌────────────────────────────────────────────────┐   │
│ │ Ghi chú giao hàng                              │   │
│ │                                                 │   │
│ │                                                 │   │
│ └────────────────────────────────────────────────┘   │
└────────────────────────────────────────────────────────┘
```

---

## 🔧 Chi Tiết Thay Đổi

### 1. Cart.tsx - JSX Structure Changes

#### A. Thay đổi class names

**Before:**

```tsx
<div className="Customer__address-input">
  <div className="Customer__address-selector">
    <label className="Customer__address-selector-label">
      <span className="material-symbols-outlined">location_on</span>
      Chọn địa chỉ giao hàng:
    </label>
    <select>...</select>
  </div>

  <div className="Customer__address-selected">
    <div className="Customer__address-selected-item">...</div>
  </div>

  <textarea className="Customer__address-input-note" />
</div>
```

**After:**

```tsx
<div className="Customer__address-content">
  <div className="Customer__address-selector">
    <div className="Customer__address-selector-label">
      <span className="material-symbols-outlined">location_on</span>
      <span className="label-text">Chọn địa chỉ giao hàng:</span>
    </div>
    <select>...</select>
  </div>

  <div className="Customer__address-info">
    <div className="Customer__address-info-row">...</div>
    <div className="Customer__address-info-row">...</div>
    <div className="Customer__address-info-row address-full">...</div>
  </div>

  <div className="Customer__address-note">
    <textarea className="Customer__address-note-input" />
  </div>
</div>
```

#### B. Key Changes

1. **Container:** `Customer__address-input` → `Customer__address-content`
2. **Label:** `<label>` → `<div>` (semantic improvement)
3. **Info Box:** `Customer__address-selected` → `Customer__address-info`
4. **Info Items:** `Customer__address-selected-item` → `Customer__address-info-row`
5. **Note Wrapper:** Added `Customer__address-note` wrapper
6. **Note Input:** `Customer__address-input-note` → `Customer__address-note-input`

---

### 2. Cart.scss - Style Improvements

#### A. Address Container

```scss
&__address {
  display: flex;
  flex-direction: column;
  gap: 20px; // Reduced from 26px
  width: 100%;

  &-content {
    display: flex;
    flex-direction: column;
    gap: 20px; // Consistent spacing
  }
}
```

---

#### B. Selector Label (Icon + Text)

```scss
&-selector {
  display: flex;
  flex-direction: column;
  gap: 12px;

  &-label {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 14px;
    font-weight: 500;
    color: rgba(71, 87, 101, 1);

    .material-symbols-outlined {
      font-size: 20px;
      color: rgba(2, 105, 135, 1); // Teal color
    }

    .label-text {
      color: rgba(71, 87, 101, 1);
    }
  }
}
```

**Improvements:**

- ✅ Icon và text tách riêng
- ✅ Font size giảm xuống 14px (compact hơn)
- ✅ Color scheme consistent

---

#### C. Custom Dropdown Styling

```scss
&-dropdown {
  padding: 12px 16px;
  padding-right: 40px; // Space for custom arrow
  width: 100%;
  font-size: 14px;
  line-height: 22px;
  color: rgba(31, 59, 83, 1);
  border: 2px solid rgba(226, 231, 237, 1); // Thicker border
  border-radius: 8px;
  outline: none;
  background-color: white;

  // Custom arrow icon (SVG data URI)
  background-image: url("data:image/svg+xml,%3Csvg width='12' height='8' viewBox='0 0 12 8' fill='none' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M1 1.5L6 6.5L11 1.5' stroke='%23475765' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: right 16px center;

  cursor: pointer;
  transition: border-color 0.3s ease;

  &:hover {
    border-color: rgba(2, 105, 135, 0.5); // Light teal on hover
  }

  &:focus {
    border-color: rgba(2, 105, 135, 1); // Full teal on focus
    box-shadow: 0 0 0 3px rgba(2, 105, 135, 0.1); // Focus ring
  }

  option {
    padding: 12px;
    font-size: 14px;
  }
}
```

**Key Improvements:**

- ✅ Custom SVG arrow thay vì default browser arrow
- ✅ Border dày hơn (2px) để nổi bật
- ✅ Hover state với teal color nhạt
- ✅ Focus state với shadow ring
- ✅ Padding-right 40px để tránh text đè lên arrow

---

#### D. Address Info Box (Replaced `&-selected`)

```scss
&-info {
  display: flex;
  flex-direction: column;
  gap: 0; // No gap, use border-bottom instead
  padding: 20px;
  background-color: rgba(240, 253, 244, 1); // Light green
  border: 1px solid rgba(34, 197, 94, 0.3); // Green border
  border-radius: 8px;

  &-row {
    display: flex;
    padding: 12px 0;
    border-bottom: 1px solid rgba(226, 231, 237, 0.5); // Divider

    &:last-child {
      border-bottom: none; // No border for last row
    }

    // Special case: Address full text (vertical layout)
    &.address-full {
      flex-direction: column;
      gap: 8px;
    }

    .label {
      font-size: 14px;
      font-weight: 600; // Bold label
      color: rgba(71, 87, 101, 1);
      min-width: 120px; // Fixed width for alignment
      flex-shrink: 0;
    }

    .value {
      font-size: 14px;
      font-weight: 400;
      color: rgba(31, 59, 83, 1);
      line-height: 22px;
    }
  }
}
```

**Key Improvements:**

- ✅ Border-bottom cho mỗi row thay vì gap
- ✅ Last child không có border
- ✅ Address full dùng flex-direction: column
- ✅ Label có min-width để căn chỉnh đẹp
- ✅ Font-weight 600 cho label (bold hơn)

---

#### E. Note Textarea (New Wrapper)

```scss
&-note {
  display: flex;
  flex-direction: column;
  gap: 8px;

  &-input {
    display: flex;
    padding: 12px;
    width: 100%;
    align-items: flex-start;
    font-weight: 400;
    font-size: 14px;
    line-height: 22px;
    color: rgba(31, 59, 83, 1);
    height: 100px; // Fixed height
    box-sizing: border-box;
    border: 2px solid rgba(226, 231, 237, 1); // Thicker border
    border-radius: 8px;
    outline: none;
    resize: vertical; // Allow vertical resize
    font-family: inherit;
    transition: border-color 0.3s ease;

    &::placeholder {
      color: rgba(142, 155, 166, 1);
      font-weight: 400;
      font-size: 14px;
      line-height: 22px;
    }

    &:hover {
      border-color: rgba(2, 105, 135, 0.5); // Light teal on hover
    }

    &:focus {
      border-color: rgba(2, 105, 135, 1); // Full teal on focus
      box-shadow: 0 0 0 3px rgba(2, 105, 135, 0.1); // Focus ring
    }
  }
}
```

**Key Improvements:**

- ✅ Wrapper `&-note` để group textarea
- ✅ Border dày hơn (2px) consistent với dropdown
- ✅ Resize: vertical (cho phép kéo dài)
- ✅ Hover và focus states giống dropdown
- ✅ Font-family: inherit để match với UI

---

## 🎨 Color Palette

### Primary Colors

- **Teal (Primary):** `rgba(2, 105, 135, 1)` - Icon, focus border
- **Teal Light:** `rgba(2, 105, 135, 0.5)` - Hover border
- **Teal Subtle:** `rgba(2, 105, 135, 0.1)` - Focus shadow

### Background Colors

- **White:** `white` - Dropdown, input backgrounds
- **Light Green:** `rgba(240, 253, 244, 1)` - Info box background
- **Border:** `rgba(226, 231, 237, 1)` - Default borders
- **Green Border:** `rgba(34, 197, 94, 0.3)` - Info box border

### Text Colors

- **Dark:** `rgba(31, 59, 83, 1)` - Main text, values
- **Medium:** `rgba(71, 87, 101, 1)` - Labels, secondary text
- **Light:** `rgba(142, 155, 166, 1)` - Placeholder text

---

## 📐 Spacing & Sizing

### Gaps

- Container gap: `20px`
- Selector gap: `12px`
- Info rows: `0` (use border-bottom)
- Note gap: `8px`

### Padding

- Dropdown: `12px 16px` (right: 40px for arrow)
- Info box: `20px`
- Info rows: `12px 0`
- Textarea: `12px`

### Heights

- Dropdown: Auto (based on content)
- Textarea: `100px` (with vertical resize)

### Borders

- Default: `2px solid rgba(226, 231, 237, 1)`
- Hover: `2px solid rgba(2, 105, 135, 0.5)`
- Focus: `2px solid rgba(2, 105, 135, 1)` + shadow

### Border Radius

- All elements: `8px`

---

## 🎭 Interactive States

### Dropdown

```scss
// Default
border: 2px solid rgba(226, 231, 237, 1)

// Hover
border-color: rgba(2, 105, 135, 0.5)

// Focus
border-color: rgba(2, 105, 135, 1)
box-shadow: 0 0 0 3px rgba(2, 105, 135, 0.1)
```

### Textarea

```scss
// Default
border: 2px solid rgba(226, 231, 237, 1)

// Hover
border-color: rgba(2, 105, 135, 0.5)

// Focus
border-color: rgba(2, 105, 135, 1)
box-shadow: 0 0 0 3px rgba(2, 105, 135, 0.1)
```

---

## 🔄 Layout Structure Comparison

### Before

```
Customer__address
  ├── Customer__address-header
  └── Customer__address-input
      ├── Customer__address-selector
      │   ├── Customer__address-selector-label (label tag)
      │   └── Customer__address-selector-dropdown
      ├── Customer__address-selected
      │   └── Customer__address-selected-item (x3)
      └── Customer__address-input-note (textarea)
```

### After

```
Customer__address
  ├── Customer__address-header
  └── Customer__address-content
      ├── Customer__address-selector
      │   ├── Customer__address-selector-label (div)
      │   │   ├── icon
      │   │   └── label-text
      │   └── Customer__address-selector-dropdown
      ├── Customer__address-info
      │   ├── Customer__address-info-row (x2)
      │   └── Customer__address-info-row.address-full
      └── Customer__address-note
          └── Customer__address-note-input (textarea)
```

---

## 📱 Responsive Design

### Mobile (<768px)

```scss
@include xs {
  &__address {
    &-selector-dropdown {
      font-size: 13px; // Slightly smaller
      padding: 10px 12px;
      padding-right: 36px;
    }

    &-info {
      padding: 16px; // Less padding

      &-row {
        flex-direction: column; // Stack label and value
        gap: 4px;

        .label {
          min-width: auto; // Remove fixed width
        }
      }
    }

    &-note-input {
      height: 80px; // Shorter on mobile
    }
  }
}
```

---

## ✅ Benefits

### UX Improvements

- ✅ **Clearer visual hierarchy** với border-bottom separators
- ✅ **Better focus states** với shadow rings
- ✅ **Consistent hover effects** across all inputs
- ✅ **Custom dropdown arrow** thay vì browser default
- ✅ **Textarea resize** cho phép user điều chỉnh

### Code Quality

- ✅ **Semantic HTML** (div thay vì label cho non-input elements)
- ✅ **Better class naming** (content, info, note - descriptive)
- ✅ **Modular structure** (mỗi section có wrapper riêng)
- ✅ **Consistent spacing** (20px gap throughout)

### Visual Design

- ✅ **Modern look** với thick borders và subtle shadows
- ✅ **Color consistency** với teal theme
- ✅ **Clean layout** với proper alignment
- ✅ **Professional finish** với custom SVG icons

---

## 🧪 Testing Checklist

- [x] Dropdown hiển thị đúng danh sách địa chỉ
- [x] Custom arrow icon xuất hiện
- [x] Hover state cho dropdown hoạt động
- [x] Focus state với shadow ring hiển thị
- [x] Info box hiển thị đúng 3 rows
- [x] Border-bottom cho mỗi row (trừ last child)
- [x] Address full dùng vertical layout
- [x] Textarea có thể resize vertical
- [x] Hover/focus states cho textarea hoạt động
- [x] Responsive trên mobile
- [x] No console errors

---

## 📝 Related Files

### Modified Files

- ✏️ `DACN/src/features/storefront/cart/components/Cart/Cart.tsx`
- ✏️ `DACN/src/features/storefront/cart/components/Cart/Cart.scss`

### Related Documentation

- 📄 `CART_ADDRESS_SELECTION.md` (Original feature)
- 📄 `CART_AUTO_FILL_USER_INFO.md` (Customer info feature)

---

## 🎉 Kết Luận

UI phần chọn địa chỉ giao hàng đã được cải thiện toàn diện:

- 🎨 **Visual Design:** Modern, clean, professional
- 🎭 **Interactions:** Smooth hover/focus effects
- 📐 **Layout:** Proper spacing, alignment, hierarchy
- 💻 **Code Quality:** Semantic, modular, maintainable

**Status:** ✅ **COMPLETED** - Production Ready

---

**Date:** December 12, 2025  
**Feature:** Cart Address Selection UI Improvements  
**Status:** ✅ Completed
