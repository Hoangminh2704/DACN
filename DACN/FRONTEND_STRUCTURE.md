# 📁 Frontend Code Structure Documentation

## 🎯 Overview

Dự án sử dụng **Feature-Based Architecture** để tổ chức code một cách khoa học, dễ maintain và scale.

## 🏗️ Cấu trúc tổng quan

```
src/
├── app/              # Application core
├── features/         # Feature modules (business logic)
├── shared/           # Shared code (reusable across features)
├── assets/           # Static files
├── styles/           # Global styles
├── mocks/            # Mock data
└── config/           # Configuration
```

## 📂 Chi tiết từng folder

### 🔷 `app/` - Application Core

Chứa setup app-level: routing, providers, config chính.

```
app/
├── App.tsx           # Main app component
├── router.tsx        # Route definitions
└── providers.tsx     # Context providers wrapper
```

**Khi nào thêm file vào đây:**

- App configuration
- Global setup
- Root-level providers

---

### 🔷 `features/` - Feature Modules

**Nguyên tắc:** Mỗi feature = 1 folder độc lập với components, pages, hooks riêng.

```
features/
├── landing/          # Landing page (platform marketing)
├── auth/             # Authentication (login, register)
├── storefront/       # Shop customer-facing pages
├── admin/            # Admin dashboard
└── chatbot/          # Chatbot widget
```

#### Cấu trúc 1 feature điển hình:

```
feature-name/
├── components/       # Feature-specific components
├── pages/            # Page components (if multiple pages)
├── hooks/            # Feature-specific hooks
├── utils/            # Feature-specific utilities
├── types/            # Feature-specific TypeScript types
└── FeaturePage.tsx   # Main page component
```

#### Ví dụ: `features/storefront/products/`

```
products/
├── components/
│   ├── ProductCard/
│   │   ├── ProductCard.tsx
│   │   └── ProductCard.scss
│   ├── ProductGrid/
│   └── BrandSort/
├── ProductListPage.tsx
├── ProductDetailPage.tsx
└── hooks/
    └── useProductFilters.ts
```

**Khi nào thêm feature mới:**

- Feature có nhiều hơn 2-3 components
- Feature có logic business riêng
- Feature cần tái sử dụng ở nhiều nơi

---

### 🔷 `shared/` - Shared Code

Code được sử dụng **chung** bởi nhiều features.

```
shared/
├── components/       # Reusable UI components
├── hooks/            # Custom hooks
├── contexts/         # Global contexts
├── services/         # API services
├── utils/            # Utility functions
├── constants/        # App constants
└── types/            # Shared TypeScript types
```

#### `shared/components/` Structure:

```
components/
├── ui/               # Basic UI elements
│   ├── Button/
│   ├── Card/
│   ├── Input/
│   └── Modal/
├── layout/           # Layout components
│   ├── Header/
│   ├── Footer/
│   └── MobileMenu/
└── feedback/         # Notifications, alerts
    ├── Notification/
    └── Toast/
```

**Nguyên tắc shared component:**

- ✅ Được dùng ở >= 2 features
- ✅ Không chứa business logic cụ thể
- ✅ Highly reusable & configurable

---

### 🔷 `assets/` - Static Assets

```
assets/
├── images/
│   ├── common/       # App-wide images
│   ├── products/     # Product images
│   └── branding/     # Logos, banners
├── icons/
└── fonts/
```

**Tips:**

- Group images theo feature/category
- Optimize images trước khi commit
- Sử dụng lazy loading cho large images

---

### 🔷 `styles/` - Global Styles

```
styles/
├── index.css         # Main stylesheet
├── variables.scss    # SCSS variables (colors, spacing)
├── mixins.scss       # SCSS mixins (responsive, flex)
└── reset.scss        # CSS reset
```

**Nguyên tắc:**

- Global styles chỉ ở đây
- Component-specific styles ở cùng folder với component
- Sử dụng SCSS variables cho consistency

---

## 🎨 Naming Conventions

### Files & Folders

| Type           | Convention             | Example                          |
| -------------- | ---------------------- | -------------------------------- |
| **Folders**    | PascalCase             | `ProductCard/`, `UserProfile/`   |
| **Components** | PascalCase             | `ProductCard.tsx`                |
| **Styles**     | Same as component      | `ProductCard.scss`               |
| **Hooks**      | camelCase + use prefix | `useAuth.ts`, `useCart.ts`       |
| **Utils**      | camelCase              | `formatDate.ts`, `validators.ts` |
| **Constants**  | camelCase              | `routes.ts`, `apiEndpoints.ts`   |
| **Types**      | PascalCase             | `Product.ts`, `Order.ts`         |

### Component Types

```typescript
// ✅ Page Component (feature-level)
export default function ProductListPage() {}

// ✅ Reusable Component
export function ProductCard() {}

// ✅ Layout Component
export function AdminLayout() {}

// ❌ Avoid default export for small components
```

---

## 📦 Import Path Aliases

Sử dụng path aliases để imports ngắn gọn, dễ maintain:

```typescript
// ❌ Relative imports (avoid)
import Header from "../../../shared/components/layout/Header/Header";

// ✅ Path aliases (preferred)
import Header from "@shared/components/layout/Header/Header";
```

### Available Aliases:

```typescript
@app/*       → src/app/*
@features/*  → src/features/*
@shared/*    → src/shared/*
@assets/*    → src/assets/*
@styles/*    → src/styles/*
@mocks/*     → src/mocks/*
@config/*    → src/config/*
```

Configuration trong `tsconfig.json` và `vite.config.ts`.

---

## 🔄 Adding New Code

### Adding a new feature:

1. Create folder in `features/`
2. Add `components/`, `pages/`, `hooks/` as needed
3. Create main page component
4. Update router in `app/router.tsx`

```bash
# Example: Adding "reviews" feature
mkdir -p src/features/reviews/{components,pages}
touch src/features/reviews/ReviewsPage.tsx
```

### Adding a shared component:

1. Create folder in `shared/components/[category]/`
2. Add component file + styles
3. Export from index if needed

```bash
# Example: Adding "Badge" component
mkdir -p src/shared/components/ui/Badge
touch src/shared/components/ui/Badge/Badge.tsx
touch src/shared/components/ui/Badge/Badge.scss
```

---

## 🧪 Testing Structure

```
src/
├── features/
│   └── products/
│       ├── ProductCard.tsx
│       └── __tests__/
│           └── ProductCard.test.tsx
└── shared/
    └── components/
        └── ui/
            └── Button/
                ├── Button.tsx
                └── __tests__/
                    └── Button.test.tsx
```

**Nguyên tắc:**

- Test files cùng folder với component
- Naming: `ComponentName.test.tsx`
- Mock data trong `mocks/`

---

## 📋 File Organization Example

### Before (Old Structure) ❌

```
Component/
├── Product/
├── ProductDetail/
├── ProductGrid/
├── Cart/
├── CartItem/
└── Header/

Pages/
├── Production/
├── ProductDetail/
└── Cart/

# Issues:
# - Component vs Pages unclear
# - Hard to find related files
# - No feature grouping
```

### After (New Structure) ✅

```
features/
└── storefront/
    ├── products/
    │   ├── components/
    │   │   ├── ProductCard/
    │   │   ├── ProductGrid/
    │   │   └── ProductDetail/
    │   ├── ProductListPage.tsx
    │   └── ProductDetailPage.tsx
    └── cart/
        ├── components/
        │   ├── CartItem/
        │   └── CartSummary/
        └── CartPage.tsx

shared/
└── components/
    └── layout/
        └── Header/

# Benefits:
# ✓ Clear feature boundaries
# ✓ Easy to navigate
# ✓ Scalable structure
```

---

## ✅ Best Practices

### DO ✅

- Group by feature, not by type
- Use path aliases for imports
- Keep component files focused (< 300 lines)
- Colocate related files (component + styles + tests)
- Use TypeScript types
- Follow naming conventions

### DON'T ❌

- Don't create deep nesting (max 3-4 levels)
- Don't mix feature code with shared code
- Don't use relative imports for shared code
- Don't put everything in one file
- Don't create generic names like `utils.ts`, `helpers.ts`

---

## 🚀 Migration from Old Structure

See `RESTRUCTURE_PLAN.md` for detailed migration guide.

Quick migration:

```bash
chmod +x migrate.sh
./migrate.sh
```

---

## 📚 Further Reading

- [React File Structure Best Practices](https://react.dev/learn)
- [Feature-Sliced Design](https://feature-sliced.design/)
- [Bulletproof React](https://github.com/alan2207/bulletproof-react)

---

## 🤝 Contributing

When adding new code:

1. Follow this structure guide
2. Use path aliases
3. Update this README if needed
4. Add tests for new features

---

**Last Updated:** December 9, 2025
