# Layout Manager Component - Documentation

## 📋 Tổng Quan

Component React cho phép admin quản lý layout động của trang chủ. Sử dụng Tailwind CSS và Lucide React icons.

---

## ✨ Tính Năng

### 1. **Hiển thị danh sách sections**

- Mỗi section được hiển thị dưới dạng card
- Có số thứ tự, tên, và ID
- Visual feedback cho trạng thái visible/hidden

### 2. **Toggle Visibility**

- Switch button để bật/tắt hiển thị section
- Section tắt: màu xám, không hiển thị trên trang chủ
- Section bật: màu xanh, hiển thị trên trang chủ

### 3. **Sắp xếp thứ tự**

- Nút mũi tên lên: di chuyển section lên 1 vị trí
- Nút mũi tên xuống: di chuyển section xuống 1 vị trí
- Tự động vô hiệu hóa nút khi ở đầu/cuối danh sách

### 4. **Lưu cấu hình**

- Gọi API PUT để lưu thay đổi
- Hiển thị loading state khi đang lưu
- Thông báo success/error sau khi lưu

---

## 🎨 UI Components

### Section Card Structure

```
┌─────────────────────────────────────────────────────┐
│  [1]  🎨 Hero Banner        [Toggle] [↑] [↓]       │
│       ID: hero-banner                               │
└─────────────────────────────────────────────────────┘
```

### Color States

- **Active (visible: true)**: Blue background (`bg-blue-50`, `border-blue-200`)
- **Inactive (visible: false)**: Gray background (`bg-gray-50`, `border-gray-200`)

---

## 🔧 Technical Implementation

### State Management

```typescript
interface LayoutSection {
  id: string;
  visible: boolean;
  order: number;
}

const [sections, setSections] = useState<LayoutSection[]>([]);
```

### Key Functions

#### 1. Load Layout

```typescript
useEffect(() => {
  // Fetch from: GET /api/store/:storeId/layout
  // Sort by order and set state
}, [storeId]);
```

#### 2. Toggle Visibility

```typescript
const toggleVisibility = (id: string) => {
  // Toggle visible property for matching section
};
```

#### 3. Move Up

```typescript
const moveUp = (index: number) => {
  // Swap with previous item
  // Update order numbers (1, 2, 3, ...)
};
```

#### 4. Move Down

```typescript
const moveDown = (index: number) => {
  // Swap with next item
  // Update order numbers
};
```

#### 5. Save Configuration

```typescript
const handleSave = async () => {
  // PUT /api/store/:storeId/layout
  // Body: sections array
  // Header: Authorization Bearer token
};
```

---

## 📡 API Integration

### GET Layout

```http
GET /api/store/:storeId/layout

Response:
{
  "success": true,
  "data": [
    { "id": "hero-banner", "visible": true, "order": 1 },
    { "id": "new-arrivals", "visible": true, "order": 2 },
    ...
  ]
}
```

### PUT Layout

```http
PUT /api/store/:storeId/layout
Authorization: Bearer TOKEN
Content-Type: application/json

Body:
[
  { "id": "hero-banner", "visible": true, "order": 1 },
  { "id": "featured-products", "visible": false, "order": 2 },
  ...
]

Response:
{
  "success": true,
  "message": "Layout configuration updated successfully",
  "data": [...]
}
```

---

## 🎯 Usage Example

### 1. Import Component

```tsx
import LayoutManager from "@/features/admin/settings/layout/LayoutManager";
```

### 2. Use in Admin Route

```tsx
// In your admin router
<Route path="/admin/settings/layout" element={<LayoutManager />} />
```

### 3. Add to Admin Menu

```tsx
<NavLink to="/admin/settings/layout">
  <LayoutIcon />
  <span>Quản lý Layout</span>
</NavLink>
```

---

## 🔐 Authentication

Component requires:

- `storeId` in localStorage
- `token` in localStorage (JWT token from login)

If missing:

- GET endpoint: Works without auth (public)
- PUT endpoint: Returns 401 Unauthorized

---

## 📦 Dependencies

```json
{
  "lucide-react": "^0.562.0", // Icons
  "tailwindcss": "^3.x", // Styling
  "react": "^18.x" // React
}
```

---

## 🎨 Tailwind Classes Used

### Layout

- `max-w-4xl`, `mx-auto`, `p-6` - Container
- `space-y-3`, `mb-6` - Spacing

### Cards

- `bg-white`, `border`, `rounded-lg`, `p-4`, `shadow-sm`
- `border-blue-200`, `bg-blue-50` - Active state
- `border-gray-200`, `bg-gray-50` - Inactive state

### Buttons

- `p-2`, `rounded-lg`, `transition-colors`
- `bg-blue-600`, `hover:bg-blue-700`, `text-white` - Primary
- `bg-gray-100`, `text-gray-400`, `cursor-not-allowed` - Disabled

### Toggle Switch

- `w-11`, `h-6`, `rounded-full`
- `bg-blue-600` - Active
- `bg-gray-300` - Inactive

---

## 🐛 Error Handling

### Network Errors

```tsx
try {
  // API call
} catch (err) {
  setError("Lỗi khi tải/lưu cấu hình layout");
}
```

### Validation Errors

- Missing storeId → "Store ID không tồn tại"
- Missing token → "Vui lòng đăng nhập để tiếp tục"
- API error → Display error message from response

---

## 🌐 Internationalization (Future)

Current: Vietnamese only

To add i18n:

```tsx
const sectionNames: Record<string, string> = {
  "hero-banner": t("sections.heroBanner"),
  "new-arrivals": t("sections.newArrivals"),
  ...
};
```

---

## ♿ Accessibility

- `aria-label` on all buttons
- Keyboard navigation support
- Focus ring on interactive elements
- Disabled state clearly indicated

---

## 📱 Responsive Design

Current: Desktop-first (max-w-4xl)

Mobile improvements needed:

- Stack controls vertically on small screens
- Touch-friendly button sizes
- Simplified layout for mobile

---

## 🚀 Performance

- **Optimizations applied:**

  - useState for local state management
  - useEffect with dependencies for data fetching
  - Conditional rendering for loading/error states

- **Future improvements:**
  - Add debounce to API calls
  - Implement optimistic UI updates
  - Add undo/redo functionality

---

## 🧪 Testing

### Manual Test Checklist

- [ ] Load layout configuration on mount
- [ ] Toggle section visibility
- [ ] Move section up (not at top)
- [ ] Move section down (not at bottom)
- [ ] Save configuration successfully
- [ ] Display error messages correctly
- [ ] Handle missing auth token
- [ ] Handle network errors

### Unit Tests (To be added)

```tsx
describe("LayoutManager", () => {
  it("should load layout on mount", async () => {
    // Test implementation
  });

  it("should toggle section visibility", () => {
    // Test implementation
  });

  it("should move section up correctly", () => {
    // Test implementation
  });
});
```

---

## 📄 License

Part of DACN project - Internal use only
