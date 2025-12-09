#!/bin/bash

# 🏗️ Frontend Restructure Migration Script
# This script helps migrate files from old structure to new structure
# Run this from the DACN root directory

set -e  # Exit on error

echo "🚀 Starting Frontend Restructure Migration..."
echo "================================================"
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check if we're in the right directory
if [ ! -f "package.json" ]; then
    echo -e "${RED}Error: package.json not found. Please run this script from the DACN root directory.${NC}"
    exit 1
fi

# Backup current state
echo -e "${YELLOW}📦 Creating backup...${NC}"
BACKUP_DIR="backup_$(date +%Y%m%d_%H%M%S)"
mkdir -p "../$BACKUP_DIR"
cp -r src "../$BACKUP_DIR/"
echo -e "${GREEN}✓ Backup created at ../$BACKUP_DIR${NC}"
echo ""

# Phase 1: Create new directory structure
echo -e "${YELLOW}📁 Phase 1: Creating new directory structure...${NC}"

# Create main folders
mkdir -p src/app
mkdir -p src/features/{landing,auth,storefront,admin,chatbot}
mkdir -p src/shared/{components,hooks,contexts,services,utils,constants,types}
mkdir -p src/styles
mkdir -p src/mocks
mkdir -p src/config

# Create feature subfolders
mkdir -p src/features/auth/{components,pages,hooks}
mkdir -p src/features/storefront/{home,products,cart,orders,about,contact,promotion}
mkdir -p src/features/storefront/home/components
mkdir -p src/features/storefront/products/components
mkdir -p src/features/storefront/cart/components
mkdir -p src/features/storefront/orders/components
mkdir -p src/features/storefront/about/components
mkdir -p src/features/storefront/contact/components
mkdir -p src/features/storefront/promotion/components
mkdir -p src/features/admin/{dashboard,products,orders,customers,layout}
mkdir -p src/features/admin/dashboard/components
mkdir -p src/features/admin/products/components
mkdir -p src/features/admin/orders/components
mkdir -p src/features/admin/customers/components

# Create shared subfolders
mkdir -p src/shared/components/{ui,layout,feedback}

echo -e "${GREEN}✓ Directory structure created${NC}"
echo ""

# Phase 2: Move files
echo -e "${YELLOW}📦 Phase 2: Moving files...${NC}"

# Function to safely move files
safe_move() {
    local src=$1
    local dest=$2
    
    if [ -e "$src" ]; then
        mkdir -p "$(dirname "$dest")"
        cp -r "$src" "$dest"
        echo -e "${GREEN}  ✓ Moved: $src → $dest${NC}"
        return 0
    else
        echo -e "${YELLOW}  ⚠ Skipped (not found): $src${NC}"
        return 1
    fi
}

# App Level
echo "  Moving app-level files..."
safe_move "src/App.tsx" "src/app/App.tsx"

# Chatbot
echo "  Moving chatbot..."
safe_move "src/Component/ChatbotWidget.tsx" "src/features/chatbot/ChatbotWidget.tsx"
safe_move "src/Component/ChatbotWidget.css" "src/features/chatbot/ChatbotWidget.css"

# Landing Page
echo "  Moving landing page..."
safe_move "src/Pages/LandingPage" "src/features/landing"

# Auth
echo "  Moving auth components..."
safe_move "src/Component/Login" "src/features/auth/components/LoginForm"
safe_move "src/Component/Register" "src/features/auth/components/RegisterMerchantForm"
safe_move "src/Pages/Auth" "src/features/auth/pages"

# Storefront - Home
echo "  Moving home components..."
safe_move "src/Pages/Home" "src/features/storefront/home"
safe_move "src/Component/Banner" "src/features/storefront/home/components/Banner"
safe_move "src/Component/BestSellingProduct" "src/features/storefront/home/components/BestSelling"
safe_move "src/Component/Slides" "src/features/storefront/home/components/Slides"
safe_move "src/Component/PromoSpecial" "src/features/storefront/home/components/PromoSpecial"
safe_move "src/Component/Horizontal_banner" "src/features/storefront/home/components/HorizontalBanner"

# Storefront - Products
echo "  Moving product components..."
safe_move "src/Pages/Production" "src/features/storefront/products"
safe_move "src/Pages/ProductDetail" "src/features/storefront/products/detail"
safe_move "src/Component/Product" "src/features/storefront/products/components/ProductCard"
safe_move "src/Component/ProductGrid" "src/features/storefront/products/components/ProductGrid"
safe_move "src/Component/ProductDetail" "src/features/storefront/products/components/ProductDetail"
safe_move "src/Component/BrandSort" "src/features/storefront/products/components/BrandSort"
safe_move "src/Component/Brand" "src/features/storefront/products/components/Brand"
safe_move "src/Component/PromoProduct" "src/features/storefront/products/components/PromoProduct"
safe_move "src/Component/RelativeProduct" "src/features/storefront/products/components/RelativeProduct"
safe_move "src/Component/Description__Detail" "src/features/storefront/products/components/DescriptionDetail"

# Storefront - Cart
echo "  Moving cart components..."
safe_move "src/Pages/Cart" "src/features/storefront/cart"
safe_move "src/Component/Cart" "src/features/storefront/cart/components/Cart"
safe_move "src/Component/CartItem" "src/features/storefront/cart/components/CartItem"
safe_move "src/Component/CheckCart" "src/features/storefront/cart/components/CheckCart"
safe_move "src/Component/PopupHoverCart" "src/features/storefront/cart/components/PopupHoverCart"

# Storefront - Orders
echo "  Moving order components..."
safe_move "src/Pages/Order" "src/features/storefront/orders"
safe_move "src/Component/Order" "src/features/storefront/orders/components/OrderItem"
safe_move "src/Component/DeliveryOrder" "src/features/storefront/orders/components/DeliveryInfo"

# Storefront - About
echo "  Moving about components..."
safe_move "src/Pages/About" "src/features/storefront/about"
safe_move "src/Component/AboutBanner" "src/features/storefront/about/components/AboutBanner"
safe_move "src/Component/AboutField" "src/features/storefront/about/components/AboutField"
safe_move "src/Component/AboutProcess" "src/features/storefront/about/components/AboutProcess"
safe_move "src/Component/AboutSlides" "src/features/storefront/about/components/AboutSlides"
safe_move "src/Component/AboutSystem" "src/features/storefront/about/components/AboutSystem"

# Storefront - Contact
echo "  Moving contact components..."
safe_move "src/Pages/Contact" "src/features/storefront/contact"
safe_move "src/Component/Contact" "src/features/storefront/contact/components/ContactForm"
safe_move "src/Component/Direction" "src/features/storefront/contact/components/LocationMap"

# Storefront - Promotion
echo "  Moving promotion components..."
safe_move "src/Pages/Promotion" "src/features/storefront/promotion"
safe_move "src/Component/Discount" "src/features/storefront/promotion/components/DiscountBanner"

# Admin
echo "  Moving admin components..."
safe_move "src/Pages/admin" "src/features/admin/layout"
safe_move "src/Component/admin/header" "src/features/admin/layout/AdminHeader"
safe_move "src/Component/admin/sidebar" "src/features/admin/layout/AdminSidebar"
safe_move "src/Component/admin/content/dashBoard" "src/features/admin/dashboard"
safe_move "src/Component/admin/content/productManager" "src/features/admin/products"
safe_move "src/Component/admin/content/order" "src/features/admin/orders"
safe_move "src/Component/admin/content/customer" "src/features/admin/customers"

# Shared Components
echo "  Moving shared components..."
safe_move "src/Component/Header" "src/shared/components/layout/Header"
safe_move "src/Component/Footer" "src/shared/components/layout/Footer"
safe_move "src/Component/Card" "src/shared/components/ui/Card"
safe_move "src/Component/Notification" "src/shared/components/feedback/Notification"
safe_move "src/Component/Role" "src/shared/components/ui/Role"
safe_move "src/Component/Chat" "src/shared/components/feedback/Chat"

# Contexts
echo "  Moving contexts..."
safe_move "src/context/StoreContext.tsx" "src/shared/contexts/StoreContext.tsx"
safe_move "src/context/AdminContext.tsx" "src/shared/contexts/AdminContext.tsx"
safe_move "src/context/CartContext.tsx" "src/shared/contexts/CartContext.tsx"

# Utils & Constants
echo "  Moving utils and constants..."
safe_move "src/Utils" "src/shared/utils"
safe_move "src/types" "src/shared/types"
safe_move "src/Component/Constants.ts" "src/shared/constants/constants.ts"
safe_move "src/Component/Constants.tsx" "src/shared/constants/constants.tsx"

# Data/Mocks
echo "  Moving mock data..."
safe_move "src/Data" "src/mocks"

# Styles
echo "  Moving styles..."
if [ -f "src/Utils/Color.scss" ]; then
    cp "src/Utils/Color.scss" "src/styles/variables.scss"
    echo -e "${GREEN}  ✓ Moved: src/Utils/Color.scss → src/styles/variables.scss${NC}"
fi
safe_move "src/index.css" "src/styles/index.css"

# Assets
echo "  Moving assets..."
# Assets are already in src/assets, just ensure structure
mkdir -p src/assets/{images,icons,fonts}

echo -e "${GREEN}✓ Files moved${NC}"
echo ""

# Phase 3: Update index.tsx
echo -e "${YELLOW}📝 Phase 3: Updating index.tsx...${NC}"

cat > src/index.tsx << 'EOF'
import React from "react";
import ReactDOM from "react-dom/client";
import App from "./app/App";
import "./styles/index.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
EOF

echo -e "${GREEN}✓ index.tsx updated${NC}"
echo ""

# Phase 4: Create path aliases configuration
echo -e "${YELLOW}⚙️  Phase 4: Updating tsconfig.json with path aliases...${NC}"

# Backup original tsconfig.json
cp tsconfig.json tsconfig.json.backup

# Add path aliases to tsconfig.json (this is a simplified version)
# In a real scenario, you might want to use jq or a more robust JSON parser
echo -e "${YELLOW}  ℹ️  Please manually add path aliases to tsconfig.json:${NC}"
echo ""
echo '  "compilerOptions": {'
echo '    "baseUrl": ".",'
echo '    "paths": {'
echo '      "@app/*": ["src/app/*"],'
echo '      "@features/*": ["src/features/*"],'
echo '      "@shared/*": ["src/shared/*"],'
echo '      "@assets/*": ["src/assets/*"],'
echo '      "@styles/*": ["src/styles/*"],'
echo '      "@mocks/*": ["src/mocks/*"],'
echo '      "@config/*": ["src/config/*"]'
echo '    }'
echo '  }'
echo ""

# Update vite.config.ts with path aliases
echo -e "${YELLOW}⚙️  Updating vite.config.ts...${NC}"

cat > vite.config.ts << 'EOF'
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@app": path.resolve(__dirname, "./src/app"),
      "@features": path.resolve(__dirname, "./src/features"),
      "@shared": path.resolve(__dirname, "./src/shared"),
      "@assets": path.resolve(__dirname, "./src/assets"),
      "@styles": path.resolve(__dirname, "./src/styles"),
      "@mocks": path.resolve(__dirname, "./src/mocks"),
      "@config": path.resolve(__dirname, "./src/config"),
    },
  },
});
EOF

echo -e "${GREEN}✓ vite.config.ts updated with path aliases${NC}"
echo ""

# Summary
echo ""
echo "================================================"
echo -e "${GREEN}✅ Migration Complete!${NC}"
echo "================================================"
echo ""
echo -e "${YELLOW}Next Steps:${NC}"
echo ""
echo "1. Review the new structure in src/"
echo "2. Update imports in all files (use path aliases)"
echo "3. Update tsconfig.json manually with path aliases (see above)"
echo "4. Test the application: npm run dev"
echo "5. Fix any import errors that appear"
echo "6. Once everything works, delete old folders:"
echo "   - src/Component/"
echo "   - src/Pages/"
echo "   - src/Page/"
echo "   - src/context/"
echo "   - src/Utils/"
echo "   - src/Data/"
echo ""
echo -e "${GREEN}Backup location: ../$BACKUP_DIR${NC}"
echo ""
echo "⚠️  IMPORTANT: Review RESTRUCTURE_PLAN.md for detailed migration guide"
echo ""
