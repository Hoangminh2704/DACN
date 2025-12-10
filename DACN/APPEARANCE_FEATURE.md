# Store Appearance Feature - Documentation

## 📋 Overview

The **Store Appearance** page allows shop owners to customize their storefront branding including:

- Shop name
- Shop description/slogan
- Logo (circular preview, 200x200px recommended)
- Banner (wide banner, 1920x400px recommended)

## 🛠️ Tech Stack

- **React** with TypeScript
- **SCSS** with BEM methodology
- **Material Symbols Outlined** for icons
- **Axios** for API calls
- **AdminContext** for state management

## 📁 File Structure

```
src/features/admin/pages/Appearance/
├── Appearance.tsx       # Main component logic
└── Appearance.scss      # Styling with BEM syntax
```

## 🎨 Design Principles

- **Clean & Minimalist**: White card layout with subtle shadows
- **Professional**: Consistent spacing, typography, and colors
- **Responsive**: Mobile-friendly design
- **User-Friendly**: Instant preview of images before upload

## 🔧 Features Implemented

### 1. General Information Section

- **Shop Name** input field (required)
- **Shop Description** textarea for slogan/tagline
- Both fields auto-populate with existing store data

### 2. Branding & Assets Section

- **Logo Upload**:
  - Circular preview (150x150px)
  - File validation (image type, max 5MB)
  - Instant preview with `URL.createObjectURL()`
  - Remove functionality
- **Banner Upload**:
  - Wide rectangular preview (500x160px)
  - File validation (image type, max 10MB)
  - Instant preview
  - Remove functionality

### 3. Save Functionality

- Validates shop exists
- Sends FormData to backend API
- Shows success/error alerts
- Loading state with disabled button
- Auto-dismisses success message after 3 seconds

## 🌐 API Integration

### Backend Endpoint

```typescript
PUT /api/store/:id
```

**Request Body:**

```typescript
{
  name: string;
  description: string;
  logoUrl?: string | null;
  bannerUrl?: string | null;
}
```

**Response:**

```typescript
{
  id: string;
  name: string;
  slug: string;
  logoUrl?: string | null;
  bannerUrl?: string | null;
  description?: string | null;
}
```

## 📝 Component Structure

### State Management

```typescript
// Form data
const [formData, setFormData] = useState<FormData>({
  name: "",
  description: "",
  logoUrl: null,
  bannerUrl: null,
});

// Preview URLs (for local file previews)
const [logoPreview, setLogoPreview] = useState<string | null>(null);
const [bannerPreview, setBannerPreview] = useState<string | null>(null);

// File objects (to send to backend)
const [logoFile, setLogoFile] = useState<File | null>(null);
const [bannerFile, setBannerFile] = useState<File | null>(null);

// UI states
const [isSaving, setIsSaving] = useState(false);
const [saveSuccess, setSaveSuccess] = useState(false);
const [saveError, setSaveError] = useState<string | null>(null);
```

### Key Functions

#### `handleLogoUpload()`

- Validates file type and size
- Creates preview URL
- Updates state

#### `handleBannerUpload()`

- Validates file type and size
- Creates preview URL
- Updates state

#### `handleSave()`

- Creates FormData object
- Appends text fields and files
- Sends PUT request to backend
- Handles success/error states

## 🎨 SCSS Structure (BEM)

### Block

`.store-appearance` - Root container

### Elements

- `__header` - Page header section
- `__title` - Main page title
- `__subtitle` - Description text
- `__alert` - Success/error messages
- `__content` - Main content area
- `__section` - Content sections
- `__card` - White card containers
- `__form-group` - Form field wrapper
- `__label` - Field labels
- `__input` - Text inputs
- `__textarea` - Text areas
- `__upload-area` - Upload container
- `__preview` - Image preview box
- `__btn` - Buttons
- `__footer` - Action bar with save button

### Modifiers

- `--success` - Success alert styling
- `--error` - Error alert styling
- `--logo` - Logo preview (circular)
- `--banner` - Banner preview (rectangular)
- `--primary` - Primary button (save)
- `--upload` - Upload button
- `--remove` - Remove button
- `--loading` - Loading state
- `--error` - Error state

## 🔐 AdminContext Integration

The component uses `AdminContext` to:

1. Get current shop data (`shop.id`, `shop.name`, etc.)
2. Show loading state while fetching
3. Handle shop-not-found scenarios

```typescript
const { shop, loading } = useAdmin();
```

## 📱 Responsive Design

- Mobile-first approach
- Breakpoint at 768px
- Stacked layout on mobile
- Full-width buttons on mobile
- Adjusted padding and spacing

## ✅ Validation

### Client-side

- File type validation (must be image)
- File size validation (logo: 5MB, banner: 10MB)
- Required field validation (shop name)

### Server-side

- Store existence check
- Update permissions (to be added with auth)

## 🚀 Future Enhancements

1. **Image Upload to Cloud Storage**
   - Integrate with AWS S3, Cloudinary, or similar
   - Generate permanent URLs
2. **Image Cropping**

   - Allow users to crop/resize images
   - Ensure proper aspect ratios

3. **Theme Colors**

   - Add color picker for primary/secondary colors
   - Preview theme in real-time

4. **Undo/Reset**
   - Reset form to original values
   - Confirm before discarding changes

## 🐛 Known Issues

- Currently uses mock file uploads (FormData sent but not processed)
- Need to implement actual file storage on backend
- No image optimization/compression

## 📚 Dependencies

```json
{
  "axios": "^1.13.2",
  "react": "^19.1.0",
  "react-dom": "^19.1.0"
}
```

## 🎯 Usage Example

```tsx
import Appearance from "@features/admin/pages/Appearance/Appearance";

// Inside AdminLayout with AdminProvider
<Route path="appearance" element={<Appearance />} />;
```

## 🔗 Related Files

- `/src/context/AdminContext.tsx` - Admin state management
- `/backend/src/routes/stores.ts` - Store API routes
- `/backend/prisma/schema.prisma` - Database schema

---

**Created:** December 10, 2025  
**Author:** Senior React Frontend Developer  
**Version:** 1.0.0
