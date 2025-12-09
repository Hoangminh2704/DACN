# 🛍️ ShopSphere - Multi-Tenant E-Commerce SaaS Platform

> A modern, scalable e-commerce platform built with React, TypeScript, and Prisma. Create your online store in 30 seconds!

[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-blue.svg)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-19.x-61dafb.svg)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-6.x-646cff.svg)](https://vite.dev/)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

---

## 📋 Table of Contents

- [Features](#-features)
- [Tech Stack](#-tech-stack)
- [Project Structure](#-project-structure)
- [Getting Started](#-getting-started)
- [Development](#-development)
- [Documentation](#-documentation)
- [Contributing](#-contributing)

---

## ✨ Features

### 🏪 Multi-Tenant Architecture

- **Store Isolation**: Each merchant gets their own isolated store
- **Custom Domains**: Support for custom domain per store
- **Independent Inventory**: Product and order management per store

### 🛒 E-Commerce Functionality

- **Product Catalog**: Browse products with filters and search
- **Shopping Cart**: Add to cart, update quantities, checkout
- **Order Management**: Track orders, view order history
- **Payment Integration**: Support for multiple payment methods

### 👨‍💼 Admin Dashboard

- **Store Analytics**: Sales reports, product performance
- **Product Management**: Add, edit, delete products
- **Order Processing**: View and manage customer orders
- **Customer Management**: View customer profiles and purchase history

### 🤖 AI Chatbot

- **Product Recommendations**: AI-powered product search
- **Policy Information**: Return policy and store policies
- **Customer Support**: 24/7 automated customer service

### 🎨 Modern UI/UX

- **Responsive Design**: Mobile-first approach
- **Fast Performance**: Optimized with Vite
- **Smooth Animations**: Polished user experience
- **Dark Mode Ready**: Theme support (coming soon)

---

## 🛠️ Tech Stack

### Frontend

- **React 19** - UI library with latest features
- **TypeScript 5** - Type-safe JavaScript
- **Vite 6** - Lightning-fast build tool
- **React Router v7** - Client-side routing
- **SCSS** - Enhanced CSS with BEM methodology

### Backend

- **Node.js** - JavaScript runtime
- **Express** - Web framework
- **Prisma** - Type-safe ORM
- **PostgreSQL** - Relational database

### Tools & Libraries

- **ESLint** - Code linting
- **Prettier** - Code formatting
- **Git** - Version control

---

## 📁 Project Structure

```
DACN/
├── src/
│   ├── app/                    # Application core
│   │   └── pages/              # Page-level components
│   │
│   ├── features/               # Feature modules (feature-based architecture)
│   │   ├── admin/              # Admin dashboard
│   │   │   ├── dashboard/
│   │   │   ├── products/
│   │   │   ├── orders/
│   │   │   ├── customers/
│   │   │   └── layout/
│   │   │
│   │   ├── auth/               # Authentication
│   │   │   ├── components/
│   │   │   └── pages/
│   │   │
│   │   ├── chatbot/            # AI Chatbot
│   │   │   └── components/
│   │   │
│   │   ├── landing/            # Landing page
│   │   │   └── LandingPage/
│   │   │
│   │   └── storefront/         # E-commerce storefront
│   │       ├── home/           # Home page
│   │       ├── products/       # Product catalog
│   │       ├── cart/           # Shopping cart
│   │       ├── orders/         # Order management
│   │       ├── about/          # About page
│   │       ├── contact/        # Contact page
│   │       └── promotion/      # Promotions
│   │
│   ├── shared/                 # Shared code (cross-cutting concerns)
│   │   ├── components/         # Reusable UI components
│   │   │   ├── layout/         # Header, Footer, etc.
│   │   │   ├── ui/             # Buttons, Cards, etc.
│   │   │   └── feedback/       # Notifications, Modals
│   │   ├── constants/          # App constants
│   │   ├── contexts/           # React contexts
│   │   ├── hooks/              # Custom React hooks
│   │   ├── services/           # API services
│   │   ├── types/              # TypeScript types
│   │   └── utils/              # Utility functions
│   │
│   ├── assets/                 # Static assets
│   │   ├── fonts/
│   │   ├── icons/
│   │   └── image/
│   │
│   ├── mocks/                  # Mock data for development
│   │   └── Data/
│   │
│   ├── config/                 # App configuration
│   ├── styles/                 # Global styles
│   └── types/                  # Global TypeScript types
│
├── backend/                    # Backend API
│   ├── src/
│   │   ├── routes/
│   │   └── server.ts
│   └── prisma/
│       ├── schema.prisma
│       └── seed.ts
│
├── public/                     # Public static files
├── dist/                       # Build output
└── node_modules/               # Dependencies
```

### 🎯 Architecture Highlights

**Feature-Based Architecture**: Code is organized by features (admin, auth, storefront), not by type (components, pages). This improves:

- **Scalability**: Easy to add new features
- **Maintainability**: Related code lives together
- **Team Collaboration**: Features can be developed independently

**Path Aliases**: Use `@features`, `@shared`, `@assets` instead of `../../../`

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** >= 18.x
- **npm** >= 9.x
- **PostgreSQL** >= 14.x

### Installation

1. **Clone the repository**

```bash
git clone https://github.com/Hoangminh2704/DACN.git
cd DACN/DACN
```

2. **Install dependencies**

```bash
npm install
```

3. **Set up environment variables**

```bash
cp .env.example .env
```

Edit `.env` and configure:

```env
VITE_API_URL=http://localhost:4000
DATABASE_URL="postgresql://user:password@localhost:5432/shopsphere"
```

4. **Set up database**

```bash
# Navigate to backend
cd ../backend

# Install backend dependencies
npm install

# Run Prisma migrations
npx prisma migrate dev

# Seed database with sample data
npm run prisma:seed
```

5. **Start development servers**

**Terminal 1 - Frontend:**

```bash
cd DACN
npm run dev
# → http://localhost:5173/
```

**Terminal 2 - Backend:**

```bash
cd backend
npm run serve
# → http://localhost:4000/
```

6. **Open your browser**

```
http://localhost:5173/
```

---

## 💻 Development

### Available Scripts

#### Frontend

```bash
# Start dev server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview

# Type checking
npx tsc --noEmit

# Linting
npm run lint
```

#### Backend

```bash
# Start backend server
npm run serve

# Run Prisma Studio (DB GUI)
npm run prisma:studio

# Seed database
npm run prisma:seed

# Create migration
npx prisma migrate dev --name your_migration_name
```

### Path Aliases

Use these shortcuts instead of relative paths:

```typescript
// ❌ Don't use:
import Product from "../../../Component/Product/Product";

// ✅ Use instead:
import Product from "@features/storefront/products/components/Product";
import Header from "@shared/components/layout/Header";
import logo from "@assets/image/logo.png";
import mockData from "@mocks/Data/products.json";
```

**Available aliases:**

- `@app` → `src/app/`
- `@features` → `src/features/`
- `@shared` → `src/shared/`
- `@assets` → `src/assets/`
- `@mocks` → `src/mocks/`
- `@config` → `src/config/`
- `@styles` → `src/styles/`

### Adding a New Feature

```bash
# 1. Create feature folder
mkdir -p src/features/my-feature/{components,hooks,types}

# 2. Create page component
touch src/features/my-feature/MyFeaturePage.tsx

# 3. Add to App.tsx
# Import and add route
```

---

## 📚 Documentation

Detailed documentation is available in these files:

- **[QUICK_START.md](QUICK_START.md)** - Quick start guide for developers
- **[FINAL_SUMMARY.md](FINAL_SUMMARY.md)** - Complete architecture overview
- **[CLEANUP_COMPLETE.md](CLEANUP_COMPLETE.md)** - Migration and cleanup details
- **[CHECKLIST.md](CHECKLIST.md)** - Verification checklist

### API Documentation

#### Products API

```bash
# Get products by store
GET /api/products?storeId={UUID}&limit=10&page=1

# Get product by ID
GET /api/products/{productId}

# Create product (admin)
POST /api/products
```

#### Store API

```bash
# Get store by slug
GET /api/store/{slug}

# Get store by ID
GET /api/store/id/{storeId}
```

#### Orders API

```bash
# Get orders by store
GET /api/orders?storeId={UUID}

# Create order
POST /api/orders
```

---

## 🏗️ Architecture Decisions

### Why Feature-Based Architecture?

Traditional type-based structure:

```
src/
├── components/  (100+ mixed files)
├── pages/
└── utils/
```

**Problems:**

- Hard to find related code
- Unclear ownership
- Difficult to scale

Our feature-based structure:

```
src/
├── features/
│   ├── products/
│   │   ├── components/
│   │   ├── hooks/
│   │   └── ProductPage.tsx
│   └── cart/
│       ├── components/
│       └── CartPage.tsx
└── shared/
    └── components/
```

**Benefits:**

- ✅ Related code grouped together
- ✅ Clear feature boundaries
- ✅ Easy to add new features
- ✅ Better team collaboration

### Tech Stack Choices

- **React 19**: Latest features, best performance
- **TypeScript**: Type safety, better DX
- **Vite**: Fast HMR, optimized builds
- **Prisma**: Type-safe database access
- **PostgreSQL**: Reliable, scalable RDBMS
- **SCSS**: Enhanced CSS, BEM methodology

---

## 🧪 Testing

### Run Tests

```bash
# Unit tests (coming soon)
npm test

# E2E tests (coming soon)
npm run test:e2e
```

### Manual Testing Checklist

- [ ] Products load on home page
- [ ] Search functionality works
- [ ] Add to cart works
- [ ] Checkout process completes
- [ ] Admin dashboard accessible
- [ ] Product CRUD operations work
- [ ] Order management works

---

## 🐛 Troubleshooting

### Common Issues

**1. Build fails with import errors**

```bash
# Clear cache and rebuild
rm -rf dist node_modules/.vite
npm install
npm run build
```

**2. API returns 404**

- Check backend is running on port 4000
- Verify `vite.config.ts` proxy settings
- Ensure storeId is a valid UUID

**3. Database connection error**

- Check PostgreSQL is running
- Verify DATABASE_URL in `.env`
- Run `npx prisma migrate dev`

**4. Images not loading**

- Ensure images are in `src/assets/image/`
- Use `@assets` path alias
- Check file extensions match imports

---

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

### Coding Standards

- Use TypeScript for all new files
- Follow ESLint rules
- Use path aliases (`@features`, `@shared`, etc.)
- Write meaningful commit messages
- Add comments for complex logic
- Keep components small and focused

---

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

## 👥 Authors

- **Hoang Minh** - [GitHub](https://github.com/Hoangminh2704)

---

## 🙏 Acknowledgments

- React team for the amazing library
- Vite team for the blazing-fast build tool
- Prisma team for the excellent ORM
- All open-source contributors

---

## 📞 Support

For questions and support:

- **Email**: your.email@example.com
- **Issues**: [GitHub Issues](https://github.com/Hoangminh2704/DACN/issues)
- **Discussions**: [GitHub Discussions](https://github.com/Hoangminh2704/DACN/discussions)

---

## 🗺️ Roadmap

### ✅ Completed (v1.0)

- [x] Multi-tenant architecture
- [x] Product catalog
- [x] Shopping cart
- [x] Admin dashboard
- [x] AI chatbot
- [x] Feature-based architecture migration

### 🚧 In Progress (v1.1)

- [ ] Unit tests
- [ ] E2E tests
- [ ] Performance optimization

### 📋 Planned (v2.0)

- [ ] Dark mode
- [ ] Mobile app (React Native)
- [ ] Advanced analytics
- [ ] Multi-language support
- [ ] Payment gateway integration
- [ ] Email notifications
- [ ] SEO optimization

---

## 📊 Project Stats

- **Lines of Code**: ~15,000+
- **Components**: 50+
- **Features**: 7 major features
- **Tech Stack**: 10+ technologies
- **Architecture**: Feature-based
- **Build Time**: ~2.3s
- **Dev Server Startup**: ~180ms

---

**⭐ If you found this project helpful, please give it a star!**

---

<div align="center">

**Built with ❤️ using React, TypeScript, and modern web technologies**

[Report Bug](https://github.com/Hoangminh2704/DACN/issues) ·
[Request Feature](https://github.com/Hoangminh2704/DACN/issues) ·
[View Demo](http://localhost:5173/)

</div>
