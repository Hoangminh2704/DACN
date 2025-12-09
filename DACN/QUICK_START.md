# 🚀 Quick Start Guide - Feature-Based Architecture

## 📂 Project Structure Overview

```
src/
├── app/                 # Application core (routing, pages)
├── features/            # Business features (self-contained modules)
├── shared/              # Shared code (components, utils, types)
├── assets/              # Static files (images, fonts, icons)
├── mocks/               # Mock/test data
├── config/              # App configuration
├── context/             # Global contexts (legacy - to migrate)
├── hooks/               # Global hooks (legacy - to migrate)
├── styles/              # Global styles
└── types/               # Global types (legacy - to migrate)
```

---

## 🎯 Quick Commands

### Development

```bash
# Start dev server
cd /Users/admin/Documents/Intern/DACN/DACN
npm run dev
# → http://localhost:5173/

# Start backend
cd /Users/admin/Documents/Intern/DACN/backend
npm run serve
# → http://localhost:4000/
```

### Build & Test

```bash
# Build for production
npm run build

# Check types
npx tsc --noEmit

# Preview production build
npm run preview
```

### Database

```bash
# Prisma Studio (DB GUI)
npm run prisma:studio
# → http://localhost:5555

# Seed database
npm run prisma:seed
```

---

## ✨ Path Aliases (Import Shortcuts)

Use these instead of relative paths (`../../../`):

```typescript
// ❌ DON'T USE:
import Product from "../../../Component/Product/Product";

// ✅ USE INSTEAD:
import Product from "@features/storefront/products/components/Product";
import Button from "@shared/components/ui/Button";
import logo from "@assets/image/logo.png";
import mockData from "@mocks/Data/products.json";
import { API_URL } from "@config/api";
```

### Available Aliases

- `@app` → `src/app/`
- `@features` → `src/features/`
- `@shared` → `src/shared/`
- `@assets` → `src/assets/`
- `@mocks` → `src/mocks/`
- `@config` → `src/config/`
- `@styles` → `src/styles/`

---

## 📁 How to Add New Code

### 1. Adding a New Feature

```bash
# Create feature folder structure
mkdir -p src/features/my-feature/{components,hooks,types}
touch src/features/my-feature/MyFeaturePage.tsx

# File structure:
# features/
# └── my-feature/
#     ├── MyFeaturePage.tsx       # Main page component
#     ├── components/             # Feature-specific components
#     ├── hooks/                  # Feature-specific hooks
#     └── types/                  # Feature-specific types
```

**Example** (`MyFeaturePage.tsx`):

```typescript
import React from "react";
import Header from "@shared/components/layout/Header";
import Footer from "@shared/components/layout/Footer";

const MyFeaturePage: React.FC = () => {
  return (
    <div className="my-feature">
      <Header />
      <main>
        <h1>My New Feature</h1>
        {/* Your content */}
      </main>
      <Footer />
    </div>
  );
};

export default MyFeaturePage;
```

**Add to Router** (`App.tsx`):

```typescript
import MyFeaturePage from "@features/my-feature/MyFeaturePage";

// In routes:
<Route path="/my-feature" element={<MyFeaturePage />} />;
```

---

### 2. Adding a Shared Component

```bash
# Create in shared/components/ui/
mkdir -p src/shared/components/ui/Button
touch src/shared/components/ui/Button/{Button.tsx,Button.scss}
```

**Example** (`Button.tsx`):

```typescript
import React from "react";
import "./Button.scss";

interface ButtonProps {
  children: React.ReactNode;
  onClick?: () => void;
  variant?: "primary" | "secondary";
}

const Button: React.FC<ButtonProps> = ({
  children,
  onClick,
  variant = "primary",
}) => {
  return (
    <button className={`btn btn--${variant}`} onClick={onClick}>
      {children}
    </button>
  );
};

export default Button;
```

**Use anywhere**:

```typescript
import Button from "@shared/components/ui/Button";

<Button variant="primary" onClick={() => alert("Clicked!")}>
  Click Me
</Button>;
```

---

### 3. Adding Mock Data

```bash
# Add JSON file to mocks/Data/
touch src/mocks/Data/my-data.json
```

**Example** (`my-data.json`):

```json
[
  {
    "id": 1,
    "name": "Product 1",
    "price": 100000
  },
  {
    "id": 2,
    "name": "Product 2",
    "price": 200000
  }
]
```

**Use in component**:

```typescript
import mockData from "@mocks/Data/my-data.json";

const MyComponent = () => {
  const [data, setData] = useState(mockData);
  // ...
};
```

---

### 4. Adding a Utility Function

```bash
# Create in shared/utils/
touch src/shared/utils/myUtil.ts
```

**Example** (`myUtil.ts`):

```typescript
export const formatPrice = (price: number): string => {
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
  }).format(price);
};

export const slugify = (text: string): string => {
  return text
    .toLowerCase()
    .replace(/[^\w ]+/g, "")
    .replace(/ +/g, "-");
};
```

**Use in component**:

```typescript
import { formatPrice, slugify } from "@shared/utils/myUtil";

const price = formatPrice(100000); // "100.000 ₫"
const slug = slugify("Hello World!"); // "hello-world"
```

---

## 🎨 Styling Guide

### Option 1: Component-Scoped SCSS

```scss
// Button.scss
.btn {
  padding: 10px 20px;
  border-radius: 4px;

  &--primary {
    background: #007bff;
    color: white;
  }

  &--secondary {
    background: #6c757d;
    color: white;
  }
}
```

### Option 2: Global Styles

```scss
// src/styles/variables.scss
$primary-color: #007bff;
$secondary-color: #6c757d;
$text-color: #333;
```

```typescript
// Import in component
import "@styles/variables.scss";
```

---

## 🔧 Common Patterns

### Fetching Data from API

```typescript
import { useEffect, useState } from "react";
import { useStore } from "@shared/contexts/StoreContext";

const MyComponent = () => {
  const { storeId } = useStore();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await fetch(
          `/api/products?storeId=${storeId}&limit=10`
        );
        const result = await response.json();
        setData(result.data);
      } catch (error) {
        console.error("Error fetching data:", error);
      } finally {
        setLoading(false);
      }
    };

    if (storeId) {
      fetchData();
    }
  }, [storeId]);

  if (loading) return <div>Loading...</div>;

  return (
    <div>
      {data.map((item) => (
        <div key={item.id}>{item.name}</div>
      ))}
    </div>
  );
};
```

---

### Using Context

```typescript
// 1. Import context
import { useStore } from "@shared/contexts/StoreContext";
import { useCart } from "@shared/contexts/CartContext";

// 2. Use in component
const MyComponent = () => {
  const { storeId, storeName } = useStore();
  const { cart, addToCart } = useCart();

  // Use context values...
};
```

---

### Navigation

```typescript
import { useNavigate, Link } from "react-router-dom";

const MyComponent = () => {
  const navigate = useNavigate();

  const handleClick = () => {
    navigate("/products");
  };

  return (
    <div>
      {/* Option 1: Using Link */}
      <Link to="/products">View Products</Link>

      {/* Option 2: Programmatic navigation */}
      <button onClick={handleClick}>Go to Products</button>
    </div>
  );
};
```

---

## 🐛 Debugging Tips

### Check Backend Connection

```bash
# Terminal 1: Start backend
cd backend && npm run serve

# Terminal 2: Test API
curl http://localhost:4000/api/products?storeId=YOUR_STORE_ID
```

### Check Dev Server

```bash
# Browser console (DevTools)
fetch('/api/products?storeId=YOUR_STORE_ID')
  .then(r => r.json())
  .then(console.log)
```

### Check Database

```bash
# Open Prisma Studio
npm run prisma:studio
# → Check if data exists
```

### Common Issues

**1. Import not found**

```typescript
// ❌ Wrong
import Product from "features/Product";

// ✅ Correct
import Product from "@features/storefront/products/components/Product";
```

**2. API 404 Error**

- Check backend is running on port 4000
- Check vite.config.ts proxy settings
- Check storeId is valid UUID

**3. Build Errors**

```bash
# Clear cache and rebuild
rm -rf dist node_modules/.vite
npm run build
```

---

## 📝 File Naming Conventions

### Components

- **PascalCase**: `ProductCard.tsx`, `Header.tsx`
- **Folder name = Component name**: `ProductCard/ProductCard.tsx`

### Styles

- **Same as component**: `ProductCard.scss`
- **Global styles**: `variables.scss`, `index.css`

### Utils

- **camelCase**: `cartUtils.ts`, `formatPrice.ts`

### Types

- **PascalCase for interfaces**: `ProductType.ts`
- **Export with type keyword**: `export type Product = { ... }`

### Constants

- **UPPER_SNAKE_CASE**: `const API_URL = '...'`

---

## 🎓 Best Practices

### 1. Keep Features Independent

```
✅ Good:
features/products/
  ├── components/ProductCard   # Product-specific
  └── hooks/useProducts        # Product-specific

❌ Bad:
features/products/
  └── components/Header        # Should be in shared/
```

### 2. Use Path Aliases

```typescript
✅ Good:
import Header from '@shared/components/layout/Header';

❌ Bad:
import Header from '../../../shared/components/layout/Header';
```

### 3. Co-locate Related Files

```
✅ Good:
ProductCard/
  ├── ProductCard.tsx
  ├── ProductCard.scss
  └── ProductCard.test.tsx

❌ Bad:
components/ProductCard.tsx
styles/ProductCard.scss
tests/ProductCard.test.tsx
```

### 4. Type Everything (TypeScript)

```typescript
✅ Good:
interface Product {
  id: string;
  name: string;
  price: number;
}

const ProductCard: React.FC<{ product: Product }> = ({ product }) => {
  // ...
};

❌ Bad:
const ProductCard = ({ product }: any) => {
  // ...
};
```

---

## 🔗 Helpful Resources

### Documentation

- **React**: https://react.dev/
- **TypeScript**: https://www.typescriptlang.org/
- **Vite**: https://vite.dev/
- **React Router**: https://reactrouter.com/
- **Prisma**: https://www.prisma.io/docs

### Project Files

- **Main README**: `/README.md`
- **Architecture**: `/FINAL_SUMMARY.md`
- **Cleanup Guide**: `/CLEANUP_COMPLETE.md`

---

## 🚨 Emergency Commands

### Server won't start?

```bash
# Kill all node processes
pkill -f node
pkill -f vite

# Restart
npm run dev
```

### Build failing?

```bash
# Clear everything
rm -rf dist node_modules/.vite

# Reinstall
npm install

# Try again
npm run build
```

### Database issues?

```bash
# Reset database
npm run prisma:migrate:reset

# Seed again
npm run prisma:seed
```

---

**📚 Keep this guide handy for quick reference!**

Last updated: December 9, 2025
