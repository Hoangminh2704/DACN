# ShopSphere Landing Page

Modern, high-converting landing page for the E-commerce SaaS Platform.

## 🎨 Features

- **Responsive Design**: Mobile-first approach with breakpoints for all devices
- **Modern UI**: Clean, professional design with gradient backgrounds
- **Material Symbols**: Uses Material Symbols Outlined for consistent iconography
- **BEM Methodology**: Clean and maintainable CSS architecture
- **Animation**: Smooth transitions and floating animations
- **SEO Ready**: Semantic HTML structure

## 📁 Structure

```
LandingPage/
├── LandingPage.tsx    # Main component
├── LandingPage.scss   # Styles (BEM naming)
└── README.md          # This file
```

## 🔧 Tech Stack

- **React 19** with TypeScript
- **SCSS** for styling
- **React Router** for navigation
- **Material Symbols Outlined** for icons

## 📱 Sections

### 1. Header/Navbar

- Sticky navigation with blur effect
- Logo + Navigation links (Features, Pricing, Resources)
- Auth buttons (Log In, Start Free Trial)
- Mobile-responsive menu

### 2. Hero Section

- Eye-catching headline with gradient text
- Sub-headline explaining the value proposition
- Main CTA button
- Trust indicators (10K+ stores, 99.9% uptime, 24/7 support)
- Dashboard mockup with floating animation

### 3. Features Section

- Grid layout (1 column mobile, 2 tablet, 3 desktop)
- 3 main features with icons:
  - Beautiful Storefront
  - Powerful Admin Dashboard (highlighted)
  - AI-Powered Assistant
- Checklist for each feature

### 4. Demo Section

- Gradient background
- Link to live demo shop (BK Smart Home)
- Visual indication of multi-device support

### 5. Pricing Section

- 3-tier pricing grid (Starter, Professional, Enterprise)
- Responsive layout (1→2→3 columns)
- "Most Popular" badge on Professional plan
- Feature lists with checkmarks
- Clear pricing: $0, $29, $99/month
- CTA buttons with hover effects
- Pricing note with SSL, uptime guarantee info

### 6. CTA Section

- Call-to-action box with gradient background
- Encourages sign-up

### 6. Footer

- Brand information
- Link columns (Product, Company, Resources)
- Social media links
- Copyright notice

## 📋 Complete Section List

1. **Header** - Sticky navbar with auth buttons
2. **Hero** - Main value proposition with CTA
3. **Features** - 3 core features (Storefront, Dashboard, AI)
4. **Pricing** - 3-tier plans (Starter, Professional, Enterprise) ⭐ NEW
5. **Demo** - Link to live demo shop
6. **CTA** - Final conversion push
7. **Footer** - Links and social media

## 🎨 Color Palette

```scss
Primary: #2563eb (Blue)
Primary Dark: #1d4ed8
Primary Light: #3b82f6
Secondary: #475569 (Slate)
Text Dark: #1e293b
Text Light: #64748b
Background: #ffffff
Background Light: #f8fafc
Success: #10b981 (Green)
```

## 📱 Breakpoints

```scss
Mobile: 480px
Tablet: 768px
Desktop: 1024px
Wide: 1280px
```

## 🚀 Usage

The component is already integrated into `App.tsx`:

```tsx
import LandingPage from "./Pages/LandingPage/LandingPage";

// In Routes
<Route path="/" element={<LandingPage />} />;
```

## 🔗 Navigation Links

- `/` - Landing Page
- `/auth/login` - Login page
- `/auth/register-merchant` - Merchant registration
- `/shop/bk-smart-home/home` - Demo shop

## 🎯 Conversion Optimization

1. **Clear Value Proposition**: "Launch Your Dream Store in 30 Seconds"
2. **Multiple CTAs**: Strategically placed throughout the page
3. **Social Proof**: Trust indicators (10K+ stores, 99.9% uptime)
4. **Feature Highlighting**: Most popular feature badge
5. **Visual Appeal**: Gradients, animations, modern design
6. **Low Friction**: "No credit card required" messaging

## 📝 Customization

### Change Colors

Edit variables in `LandingPage.scss`:

```scss
$primary-color: #your-color;
```

### Add/Remove Sections

Comment out sections in `LandingPage.tsx`:

```tsx
{
  /* <section className="landing-page__demo">...</section> */
}
```

### Modify Content

All text content is in `LandingPage.tsx` - easy to find and update.

## ✅ Best Practices

- ✅ Mobile-first responsive design
- ✅ BEM naming convention for CSS
- ✅ Semantic HTML
- ✅ Accessibility considerations
- ✅ Performance optimized (CSS animations)
- ✅ Cross-browser compatible (Safari prefixes added)

## 🐛 Known Issues

None currently. All Safari compatibility issues have been resolved.

## 📄 License

Part of the DACN SaaS project.
