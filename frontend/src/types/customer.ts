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
  createdAt: string;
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
