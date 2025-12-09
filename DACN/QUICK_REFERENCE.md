# 🚀 Quick Reference - Frontend Restructure

## 📁 Folder Cheat Sheet

| Khi bạn muốn...                       | Đặt ở đây                                                                       |
| ------------------------------------- | ------------------------------------------------------------------------------- |
| Tạo page mới cho customer             | `features/storefront/[feature-name]/`                                           |
| Tạo page admin                        | `features/admin/[feature-name]/`                                                |
| Tạo UI component dùng chung           | `shared/components/ui/`                                                         |
| Tạo layout component (header, footer) | `shared/components/layout/`                                                     |
| Tạo custom hook                       | `shared/hooks/` (if shared) hoặc `features/[name]/hooks/` (if feature-specific) |
| Tạo API service                       | `shared/services/`                                                              |
| Thêm utility function                 | `shared/utils/`                                                                 |
| Thêm constant                         | `shared/constants/`                                                             |
| Thêm TypeScript type                  | `shared/types/` (if shared) hoặc `features/[name]/types/` (if specific)         |
| Thêm global context                   | `shared/contexts/`                                                              |
| Thêm mock data                        | `mocks/`                                                                        |
| Thêm global style                     | `styles/`                                                                       |

---

## 🎯 Path Aliases

```typescript
@app/*       →  src/app/*
@features/*  →  src/features/*
@shared/*    →  src/shared/*
@assets/*    →  src/assets/*
@styles/*    →  src/styles/*
@mocks/*     →  src/mocks/*
@config/*    →  src/config/*
```

**Examples:**

```typescript
// ❌ Old way
import Header from "../../../Component/Header/Header";

// ✅ New way
import Header from "@shared/components/layout/Header/Header";
```

---

## 📝 Naming Rules

| Item                 | Convention                            | Example             |
| -------------------- | ------------------------------------- | ------------------- |
| **Folders**          | PascalCase                            | `ProductCard/`      |
| **React Components** | PascalCase                            | `ProductCard.tsx`   |
| **Styles**           | Match component                       | `ProductCard.scss`  |
| **Hooks**            | camelCase + use                       | `useAuth.ts`        |
| **Utils**            | camelCase                             | `formatDate.ts`     |
| **Services**         | camelCase + Service                   | `productService.ts` |
| **Constants**        | camelCase file, UPPER_SNAKE_CASE vars | `apiEndpoints.ts`   |

---

## 🔄 Quick Migration Commands

### Step 1: Backup

```bash
git add .
git commit -m "Backup before restructure"
```

### Step 2: Run migration

```bash
chmod +x migrate.sh
./migrate.sh
```

### Step 3: Update imports

```bash
# Search & replace in VS Code
# Old: from "../../Component/
# New: from "@shared/components/
```

### Step 4: Test

```bash
npm run dev
```

---

## 🏗️ Feature Structure Template

```
feature-name/
├── components/           # Feature-specific components
│   ├── ComponentA/
│   │   ├── ComponentA.tsx
│   │   └── ComponentA.scss
│   └── ComponentB/
├── hooks/                # Feature-specific hooks (optional)
│   └── useFeatureName.ts
├── types/                # Feature-specific types (optional)
│   └── featureTypes.ts
├── utils/                # Feature-specific utils (optional)
│   └── featureHelpers.ts
└── FeatureNamePage.tsx   # Main page component
```

---

## 🎨 Component Structure Template

```
ComponentName/
├── ComponentName.tsx     # Component logic
├── ComponentName.scss    # Component styles
├── index.ts              # Export (optional)
└── __tests__/            # Tests (optional)
    └── ComponentName.test.tsx
```

---

## 📦 Import Order (Best Practice)

```typescript
// 1. External libraries
import React, { useState } from "react";
import { Link } from "react-router-dom";

// 2. Path aliases (@app, @features, @shared)
import { useStore } from "@shared/contexts/StoreContext";
import { Product } from "@shared/types/product";
import Header from "@shared/components/layout/Header/Header";

// 3. Relative imports (same feature only)
import ProductCard from "./components/ProductCard/ProductCard";

// 4. Styles
import "./ProductListPage.scss";
```

---

## 🚫 Common Mistakes

### ❌ DON'T

```typescript
// Don't use deep relative imports for shared code
import Header from "../../../shared/components/layout/Header/Header"

// Don't mix feature code with shared code
shared/components/ProductCard/  ← This is feature-specific!

// Don't create generic names
utils/helpers.ts  ← Too vague!
utils/utils.ts    ← What is this?!
```

### ✅ DO

```typescript
// Use path aliases
import Header from "@shared/components/layout/Header/Header";

// Put feature code in features/
features /
  storefront /
  products /
  components /
  ProductCard /
  // Use descriptive names
  utils /
  dateFormatters.ts;
utils / priceCalculators.ts;
```

---

## 🔍 Finding Files

### Old way (confusing):

```
"Where is ProductCard?"
→ Component/Product?
→ Component/ProductDetail?
→ Component/Card?
→ Who knows! 🤷
```

### New way (logical):

```
"Where is ProductCard?"
→ Product-related → features/storefront/products/components/ProductCard/
→ Found in 2 seconds! ✨
```

---

## 📚 Documentation Files

1. **RESTRUCTURE_SUMMARY.md** - Start here (overview)
2. **RESTRUCTURE_PLAN.md** - Detailed migration plan
3. **FRONTEND_STRUCTURE.md** - Complete documentation
4. **VISUAL_COMPARISON.md** - Before/after visual guide
5. **QUICK_REFERENCE.md** - This file (cheat sheet)
6. **migrate.sh** - Automated migration script

---

## ✅ Checklist: Restructure Complete?

- [ ] Backup created (git commit)
- [ ] New structure created
- [ ] Files moved to new locations
- [ ] Path aliases configured (tsconfig.json, vite.config.ts)
- [ ] Imports updated (use path aliases)
- [ ] App runs without errors (npm run dev)
- [ ] All features tested
- [ ] Old folders deleted
- [ ] Documentation updated
- [ ] Team informed

---

## 🆘 Need Help?

**Problem:** Import not found after restructure
**Solution:**

1. Check if file was moved correctly
2. Check path alias in tsconfig.json
3. Restart dev server

**Problem:** Too many files to update manually
**Solution:**

1. Use VS Code search & replace
2. Use regex: `from ['"](\.\.\/)+` → `from "@shared/`

**Problem:** Don't know where to put new code
**Solution:**

1. Is it shared? → `shared/`
2. Is it feature-specific? → `features/[feature-name]/`
3. Still unsure? Ask in team chat!

---

**Last Updated:** December 9, 2025  
**Version:** 1.0
