# 🏗️ Frontend Code Restructure Plan

## 📊 Phân tích vấn đề hiện tại

### ❌ Các vấn đề chính:

1. **Component vs Pages trùng lặp**

   - `Component/Cart/` và `Pages/Cart/`
   - `Component/Contact/` và `Pages/Contact/`
   - `Component/ProductDetail/` và `Pages/ProductDetail/`
   - → Không rõ component nào là page, component nào là UI component

2. **Naming không nhất quán**

   - Có cả `Page/` và `Pages/` (2 thư mục khác nhau!)
   - `Component/` chứa cả UI components lẫn page components
   - Mix snake_case (`Description__Detail`) và PascalCase

3. **Thiếu phân cấp logic**

   - Tất cả components nằm chung 1 folder
   - Không phân biệt: shared components, feature components, layout components
   - Admin components nằm trong `Component/admin/` nhưng admin pages lại ở `Pages/admin/`

4. **Feature-specific code không được group**

   - Product-related: `Product/`, `ProductDetail/`, `ProductGrid/`, `PromoProduct/`
   - Cart-related: `Cart/`, `CartItem/`, `CheckCart/`, `PopupHoverCart/`
   - → Nên group theo feature

5. **Tên folder không rõ nghĩa**
   - `Utils/` chứa gì? (cartUtils, semanticSearch, Color.scss - không consistent)
   - `Data/` chứa JSON files (nên là `mocks/` hoặc `fixtures/`)

---

## ✅ Cấu trúc mới đề xuất (Best Practices)

### 🎯 Nguyên tắc thiết kế:

1. **Feature-based organization** (group theo tính năng)
2. **Clear separation of concerns** (tách biệt rõ ràng)
3. **Consistent naming** (PascalCase cho folders, camelCase cho files)
4. **Scalable structure** (dễ mở rộng)

### 📁 Cấu trúc mới:

```
src/
├── app/                          # App-level configs & providers
│   ├── App.tsx                   # Main App component
│   ├── router.tsx                # Route configuration
│   └── providers.tsx             # Context providers wrapper
│
├── features/                     # Feature-based modules
│   ├── landing/                  # Landing page (platform marketing)
│   │   ├── components/
│   │   │   ├── Hero.tsx
│   │   │   ├── Features.tsx
│   │   │   ├── Pricing.tsx
│   │   │   └── Demo.tsx
│   │   ├── LandingPage.tsx
│   │   └── LandingPage.scss
│   │
│   ├── auth/                     # Authentication
│   │   ├── components/
│   │   │   ├── LoginForm.tsx
│   │   │   └── RegisterMerchantForm.tsx
│   │   ├── pages/
│   │   │   ├── LoginPage.tsx
│   │   │   └── RegisterPage.tsx
│   │   └── hooks/
│   │       └── useAuth.ts
│   │
│   ├── storefront/               # Shop customer-facing pages
│   │   ├── home/
│   │   │   ├── components/
│   │   │   │   ├── Banner.tsx
│   │   │   │   ├── BestSelling.tsx
│   │   │   │   ├── PromoSpecial.tsx
│   │   │   │   └── Slides.tsx
│   │   │   └── HomePage.tsx
│   │   │
│   │   ├── products/
│   │   │   ├── components/
│   │   │   │   ├── ProductCard.tsx
│   │   │   │   ├── ProductGrid.tsx
│   │   │   │   ├── BrandSort.tsx
│   │   │   │   └── ProductFilters.tsx
│   │   │   ├── ProductListPage.tsx
│   │   │   └── ProductDetailPage.tsx
│   │   │
│   │   ├── cart/
│   │   │   ├── components/
│   │   │   │   ├── CartItem.tsx
│   │   │   │   ├── CartSummary.tsx
│   │   │   │   ├── CheckoutForm.tsx
│   │   │   │   └── PopupHoverCart.tsx
│   │   │   ├── CartPage.tsx
│   │   │   └── hooks/
│   │   │       └── useCart.ts
│   │   │
│   │   ├── orders/
│   │   │   ├── components/
│   │   │   │   ├── OrderItem.tsx
│   │   │   │   └── DeliveryInfo.tsx
│   │   │   └── OrderPage.tsx
│   │   │
│   │   ├── about/
│   │   │   ├── components/
│   │   │   │   ├── AboutBanner.tsx
│   │   │   │   ├── AboutField.tsx
│   │   │   │   ├── AboutProcess.tsx
│   │   │   │   ├── AboutSlides.tsx
│   │   │   │   └── AboutSystem.tsx
│   │   │   └── AboutPage.tsx
│   │   │
│   │   ├── contact/
│   │   │   ├── components/
│   │   │   │   ├── ContactForm.tsx
│   │   │   │   └── LocationMap.tsx
│   │   │   └── ContactPage.tsx
│   │   │
│   │   └── promotion/
│   │       ├── components/
│   │       │   ├── PromoProduct.tsx
│   │       │   └── DiscountBanner.tsx
│   │       └── PromotionPage.tsx
│   │
│   ├── admin/                    # Admin dashboard
│   │   ├── dashboard/
│   │   │   ├── components/
│   │   │   │   ├── StatsCard.tsx
│   │   │   │   ├── SalesChart.tsx
│   │   │   │   └── RecentOrders.tsx
│   │   │   └── DashboardPage.tsx
│   │   │
│   │   ├── products/
│   │   │   ├── components/
│   │   │   │   ├── ProductManager.tsx
│   │   │   │   ├── AddProductPopup.tsx
│   │   │   │   └── ProductTable.tsx
│   │   │   └── ProductsPage.tsx
│   │   │
│   │   ├── orders/
│   │   │   ├── components/
│   │   │   │   ├── OrderList.tsx
│   │   │   │   └── OrderDetail.tsx
│   │   │   └── OrdersPage.tsx
│   │   │
│   │   ├── customers/
│   │   │   ├── components/
│   │   │   │   ├── CustomerList.tsx
│   │   │   │   └── CustomerDetailModal.tsx
│   │   │   └── CustomersPage.tsx
│   │   │
│   │   └── layout/
│   │       ├── AdminLayout.tsx
│   │       ├── AdminHeader.tsx
│   │       └── AdminSidebar.tsx
│   │
│   └── chatbot/                  # Chatbot widget
│       ├── ChatbotWidget.tsx
│       └── ChatbotWidget.css
│
├── shared/                       # Shared across features
│   ├── components/               # Reusable UI components
│   │   ├── ui/                   # Basic UI elements
│   │   │   ├── Button/
│   │   │   ├── Card/
│   │   │   ├── Input/
│   │   │   └── Modal/
│   │   │
│   │   ├── layout/               # Layout components
│   │   │   ├── Header/
│   │   │   │   ├── Header.tsx
│   │   │   │   └── Header.scss
│   │   │   ├── Footer/
│   │   │   │   ├── Footer.tsx
│   │   │   │   └── Footer.scss
│   │   │   └── MobileMenu/
│   │   │
│   │   └── feedback/             # Notifications, alerts
│   │       ├── Notification.tsx
│   │       └── Toast.tsx
│   │
│   ├── hooks/                    # Shared custom hooks
│   │   ├── useStore.ts
│   │   ├── useAuth.ts
│   │   └── useLocalStorage.ts
│   │
│   ├── contexts/                 # Global contexts
│   │   ├── StoreContext.tsx
│   │   ├── AdminContext.tsx
│   │   └── CartContext.tsx
│   │
│   ├── services/                 # API services
│   │   ├── api.ts                # Axios instance
│   │   ├── storeService.ts
│   │   ├── productService.ts
│   │   ├── orderService.ts
│   │   └── authService.ts
│   │
│   ├── utils/                    # Utility functions
│   │   ├── formatters.ts         # Date, currency formatters
│   │   ├── validators.ts
│   │   ├── cartUtils.ts
│   │   └── semanticSearch.ts
│   │
│   ├── constants/                # App constants
│   │   ├── routes.ts
│   │   ├── config.ts
│   │   └── colors.ts
│   │
│   └── types/                    # TypeScript types
│       ├── product.ts
│       ├── order.ts
│       ├── user.ts
│       └── store.ts
│
├── assets/                       # Static assets
│   ├── images/
│   │   ├── common/               # App-wide images
│   │   ├── products/             # Product images
│   │   └── branding/             # Logos, banners
│   ├── icons/
│   └── fonts/
│
├── styles/                       # Global styles
│   ├── index.css                 # Main stylesheet
│   ├── variables.scss            # SCSS variables
│   ├── mixins.scss               # SCSS mixins
│   └── reset.scss                # CSS reset
│
├── mocks/                        # Mock data for development
│   ├── products.json
│   └── stores.json
│
├── config/                       # Configuration files
│   └── env.ts                    # Environment variables
│
└── index.tsx                     # Entry point
```

---

## 🔄 Migration Steps

### Phase 1: Tạo cấu trúc mới

```bash
# Tạo folders mới
mkdir -p src/app
mkdir -p src/features/{landing,auth,storefront,admin,chatbot}
mkdir -p src/shared/{components,hooks,contexts,services,utils,constants,types}
mkdir -p src/styles
mkdir -p src/mocks
mkdir -p src/config
```

### Phase 2: Di chuyển files theo mapping

#### App Level

```
Component/ChatbotWidget.tsx → features/chatbot/ChatbotWidget.tsx
App.tsx → app/App.tsx
```

#### Landing Page

```
Pages/LandingPage/ → features/landing/
```

#### Auth

```
Component/Login/ → features/auth/components/LoginForm/
Component/Register/ → features/auth/components/RegisterMerchantForm/
Pages/Auth/ → features/auth/pages/
```

#### Storefront Features

```
# Home
Pages/Home/ → features/storefront/home/HomePage.tsx
Component/Banner/ → features/storefront/home/components/Banner/
Component/BestSellingProduct/ → features/storefront/home/components/BestSelling/
Component/Slides/ → features/storefront/home/components/Slides/
Component/PromoSpecial/ → features/storefront/home/components/PromoSpecial/
Component/Horizontal_banner/ → features/storefront/home/components/HorizontalBanner/

# Products
Pages/Production/ → features/storefront/products/ProductListPage.tsx
Pages/ProductDetail/ → features/storefront/products/ProductDetailPage.tsx
Component/Product/ → features/storefront/products/components/ProductCard/
Component/ProductGrid/ → features/storefront/products/components/ProductGrid/
Component/ProductDetail/ → features/storefront/products/components/ProductDetail/
Component/BrandSort/ → features/storefront/products/components/BrandSort/
Component/Brand/ → features/storefront/products/components/Brand/
Component/PromoProduct/ → features/storefront/products/components/PromoProduct/
Component/RelativeProduct/ → features/storefront/products/components/RelativeProduct/

# Cart
Pages/Cart/ → features/storefront/cart/CartPage.tsx
Component/Cart/ → features/storefront/cart/components/Cart/
Component/CartItem/ → features/storefront/cart/components/CartItem/
Component/CheckCart/ → features/storefront/cart/components/CheckCart/
Component/PopupHoverCart/ → features/storefront/cart/components/PopupHoverCart/

# Orders
Pages/Order/ → features/storefront/orders/OrderPage.tsx
Component/Order/ → features/storefront/orders/components/OrderItem/
Component/DeliveryOrder/ → features/storefront/orders/components/DeliveryInfo/

# About
Pages/About/ → features/storefront/about/AboutPage.tsx
Component/AboutBanner/ → features/storefront/about/components/AboutBanner/
Component/AboutField/ → features/storefront/about/components/AboutField/
Component/AboutProcess/ → features/storefront/about/components/AboutProcess/
Component/AboutSlides/ → features/storefront/about/components/AboutSlides/
Component/AboutSystem/ → features/storefront/about/components/AboutSystem/

# Contact
Pages/Contact/ → features/storefront/contact/ContactPage.tsx
Component/Contact/ → features/storefront/contact/components/ContactForm/
Component/Direction/ → features/storefront/contact/components/LocationMap/

# Promotion
Pages/Promotion/ → features/storefront/promotion/PromotionPage.tsx
Component/Discount/ → features/storefront/promotion/components/DiscountBanner/
```

#### Admin

```
Pages/admin/AdminLayout.tsx → features/admin/layout/AdminLayout.tsx
Component/admin/header/ → features/admin/layout/AdminHeader/
Component/admin/sidebar/ → features/admin/layout/AdminSidebar/
Component/admin/content/dashBoard/ → features/admin/dashboard/
Component/admin/content/productManager/ → features/admin/products/
Component/admin/content/order/ → features/admin/orders/
Component/admin/content/customer/ → features/admin/customers/
```

#### Shared Components

```
Component/Header/ → shared/components/layout/Header/
Component/Footer/ → shared/components/layout/Footer/
Component/Card/ → shared/components/ui/Card/
Component/Notification/ → shared/components/feedback/Notification/
Component/Role/ → shared/components/ui/Role/
```

#### Contexts

```
context/StoreContext.tsx → shared/contexts/StoreContext.tsx
context/AdminContext.tsx → shared/contexts/AdminContext.tsx
context/CartContext.tsx → shared/contexts/CartContext.tsx
```

#### Utils & Types

```
Utils/ → shared/utils/
types/ → shared/types/
Data/ → mocks/
Component/Constants.ts → shared/constants/
Utils/Color.scss → styles/variables.scss
```

### Phase 3: Update imports

Tạo path aliases trong `tsconfig.json`:

```json
{
  "compilerOptions": {
    "baseUrl": ".",
    "paths": {
      "@app/*": ["src/app/*"],
      "@features/*": ["src/features/*"],
      "@shared/*": ["src/shared/*"],
      "@assets/*": ["src/assets/*"],
      "@styles/*": ["src/styles/*"],
      "@mocks/*": ["src/mocks/*"],
      "@config/*": ["src/config/*"]
    }
  }
}
```

Update imports:

```typescript
// Old
import Header from "../../Component/Header/Header";
import { useStore } from "../../context/StoreContext";

// New
import Header from "@shared/components/layout/Header/Header";
import { useStore } from "@shared/contexts/StoreContext";
```

---

## 📝 Naming Conventions

### Files & Folders

- **Folders**: PascalCase (`ProductCard/`, `UserProfile/`)
- **Components**: PascalCase (`ProductCard.tsx`, `UserProfile.tsx`)
- **Styles**: Same as component (`ProductCard.scss`)
- **Utils**: camelCase (`formatDate.ts`, `validators.ts`)
- **Constants**: UPPER_SNAKE_CASE (`API_ENDPOINTS.ts`)

### Components

```typescript
// Feature component (page)
export default function ProductListPage() {}

// Reusable component
export function ProductCard() {}

// Layout component
export function AdminLayout() {}
```

---

## ✅ Benefits of New Structure

1. **Clear separation**: Feature code vs Shared code
2. **Easy navigation**: Find files by feature, not by type
3. **Scalability**: Add new features without cluttering
4. **Maintainability**: Changes isolated to features
5. **Team collaboration**: Multiple devs can work on different features
6. **Import clarity**: Path aliases make imports clean
7. **Testing**: Easy to test features in isolation

---

## 🚀 Implementation Timeline

- **Week 1**: Create new structure, move shared code
- **Week 2**: Move feature code (storefront)
- **Week 3**: Move admin code, update imports
- **Week 4**: Testing, documentation, cleanup

---

## ⚠️ Important Notes

1. **Backup first**: Commit current code before restructuring
2. **Incremental migration**: Don't move everything at once
3. **Test after each move**: Ensure app still works
4. **Update imports gradually**: Fix broken imports step by step
5. **Document changes**: Update README with new structure

---

## 📚 References

- [React File Structure Best Practices](https://react.dev/learn/thinking-in-react)
- [Feature-Sliced Design](https://feature-sliced.design/)
- [Bulletproof React Structure](https://github.com/alan2207/bulletproof-react)
