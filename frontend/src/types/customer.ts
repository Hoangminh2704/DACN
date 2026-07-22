// Customer Profile Types

export interface CustomerProfile {
  id: string;
  email: string;
  username: string;
  fullName: string;
  phone: string;
  gender: "male" | "female" | "other" | null;
  dateOfBirth: string | null; // ISO date string
  avatar: string | null;
  role: string;
  isProfileCompleted: boolean;
  occupation: string | null;
  interests: string[];
  createdAt: string;
}

export interface WelcomeVoucher {
  code: string;
  discountPercent: number;
  minOrderAmount: number;
  description: string;
  expiresAt: string;
}

export interface Address {
  id: string;
  customerId: string;
  name: string;
  phone: string;
  province: string;
  district: string;
  ward: string;
  street: string;
  fullAddress: string; // Combined address
  type: "home" | "office";
  isDefault: boolean;
  createdAt: string;
}

export interface ProfileUpdateData {
  fullName: string;
  phone: string;
  gender: "male" | "female" | "other" | null;
  dateOfBirth: string | null;
  avatar?: string | null;
  occupation?: string | null;
  interests?: string[];
}

export interface AddressFormData {
  name: string;
  phone: string;
  province: string;
  district: string;
  ward: string;
  street: string;
  type: "home" | "office";
  isDefault: boolean;
}

export interface PasswordChangeData {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

// API Response Types
export interface ProfileResponse {
  success: boolean;
  data?: CustomerProfile;
  error?: string;
}

export interface ProfileCompleteResponse {
  success: boolean;
  data?: CustomerProfile;
  voucher?: WelcomeVoucher;
  message?: string;
  error?: string;
}

export interface AddressListResponse {
  success: boolean;
  data?: Address[];
  error?: string;
}

export interface AddressResponse {
  success: boolean;
  data?: Address;
  message?: string;
  error?: string;
}

export interface PasswordChangeResponse {
  success: boolean;
  message?: string;
  error?: string;
}

// Select options for profile
export const GENDER_OPTIONS = [
  { value: "male", label: "Nam" },
  { value: "female", label: "Nữ" },
  { value: "other", label: "Khác" },
];

export const OCCUPATION_OPTIONS = [
  { value: "STUDENT", label: "Sinh viên" },
  { value: "OFFICE_WORKER", label: "Nhân viên văn phòng" },
  { value: "FREELANCER", label: "Freelancer" },
  { value: "SELF_EMPLOYED", label: "Kinh doanh tự do" },
  { value: "OTHER", label: "Khác" },
];

export const INTEREST_OPTIONS = [
  { value: "TECHNOLOGY", label: "Công nghệ" },
  { value: "FASHION", label: "Thời trang" },
  { value: "HOME_APPLIANCES", label: "Đồ gia dụng" },
  { value: "GAMING", label: "Gaming" },
  { value: "MINIMALIST", label: "Tối giản" },
  { value: "HEALTHCARE", label: "Chăm sóc sức khỏe" },
];
