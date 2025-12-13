import type {
  CustomerProfile,
  Address,
  ProfileUpdateData,
  AddressFormData,
  PasswordChangeData,
  ProfileResponse,
  AddressListResponse,
  AddressResponse,
  PasswordChangeResponse,
} from "../types/customer";

// const API_BASE_URL = "http://localhost:4000/api";

/**
 * Get authentication token from localStorage
 */
const getAuthToken = (): string | null => {
  return localStorage.getItem("auth_token");
};

// ==========================================
// MOCK DATA (Replace with real API calls later)
// ==========================================

const MOCK_PROFILE: CustomerProfile = {
  id: "user-123",
  email: "minhcustomer@gmail.com",
  username: "minhcustomer",
  fullName: "Nguyễn Văn Minh",
  phone: "0987654321",
  gender: "male",
  dateOfBirth: "1995-06-15",
  avatar: null,
  role: "CUSTOMER",
  createdAt: "2024-01-01T00:00:00.000Z",
};

const MOCK_ADDRESSES: Address[] = [
  {
    id: "addr-1",
    customerId: "user-123",
    name: "Nguyễn Văn Minh",
    phone: "0987654321",
    province: "TP. Hồ Chí Minh",
    district: "Quận 1",
    ward: "Phường Bến Nghé",
    street: "123 Đường Lê Lợi",
    fullAddress: "123 Đường Lê Lợi, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh",
    type: "home",
    isDefault: true,
    createdAt: "2024-01-01T00:00:00.000Z",
  },
  {
    id: "addr-2",
    customerId: "user-123",
    name: "Nguyễn Văn Minh",
    phone: "0987654321",
    province: "TP. Hồ Chí Minh",
    district: "Quận 3",
    ward: "Phường 1",
    street: "456 Đường Võ Văn Tần",
    fullAddress: "456 Đường Võ Văn Tần, Phường 1, Quận 3, TP. Hồ Chí Minh",
    type: "office",
    isDefault: false,
    createdAt: "2024-02-01T00:00:00.000Z",
  },
];

// ==========================================
// PROFILE API
// ==========================================

/**
 * Get customer profile
 */
export const getProfile = async (): Promise<ProfileResponse> => {
  let token = getAuthToken();
  const user = localStorage.getItem("user");

  // Development Fix: If user exists but no token, create a mock token
  // This handles cases where user logged in before token was implemented
  if (!token && user) {
    console.warn(
      "⚠️ User exists but no token found. Creating mock token for development."
    );
    const mockToken = `mock_token_${Date.now()}`;
    localStorage.setItem("auth_token", mockToken);
    token = mockToken;
  }

  // If still no token and no user, user is not logged in
  if (!token && !user) {
    return {
      success: false,
      error: "No authentication token found. Please login first.",
    };
  }

  try {
    // TODO: When backend has /api/customer/profile endpoint, use this:
    // const response = await axios.get<ProfileResponse>(`${API_BASE_URL}/customer/profile`, {
    //   headers: { Authorization: `Bearer ${token}` }
    // });
    // return response.data;

    // For now: Use real user data from localStorage (from login response)
    if (user) {
      try {
        const userData = JSON.parse(user);

        // Map backend user data to CustomerProfile format
        const profile: CustomerProfile = {
          id: userData.id || userData.userId || "unknown",
          email: userData.email || "",
          username: userData.username || userData.email?.split("@")[0] || "",
          fullName:
            userData.fullName || userData.name || userData.username || "",
          phone: userData.phone || "",
          gender: userData.gender || null,
          dateOfBirth: userData.dateOfBirth || userData.birthday || null,
          avatar: userData.avatar || userData.profilePicture || null,
          role: userData.role || "CUSTOMER",
          createdAt: userData.createdAt || new Date().toISOString(),
        };

        await new Promise((resolve) => setTimeout(resolve, 300)); // Small delay for UX

        console.log("✅ Profile loaded from localStorage:", profile);

        return {
          success: true,
          data: profile,
        };
      } catch (parseError) {
        console.error("Error parsing user data:", parseError);
        // Fallback to mock if parse fails
        return {
          success: true,
          data: MOCK_PROFILE,
        };
      }
    }

    // Fallback to mock if no user data
    return {
      success: true,
      data: MOCK_PROFILE,
    };
  } catch (error) {
    console.error("Error fetching profile:", error);
    return {
      success: false,
      error: "Failed to load profile",
    };
  }
};

/**
 * Update customer profile
 */
export const updateProfile = async (
  data: ProfileUpdateData
): Promise<ProfileResponse> => {
  const token = getAuthToken();

  if (!token) {
    return {
      success: false,
      error: "No authentication token found. Please login first.",
    };
  }

  try {
    // TODO: Replace with real API call
    // const response = await axios.put<ProfileResponse>(`${API_BASE_URL}/customer/profile`, data, {
    //   headers: { Authorization: `Bearer ${token}` }
    // });
    // return response.data;

    // Mock response
    await new Promise((resolve) => setTimeout(resolve, 800));
    return {
      success: true,
      data: { ...MOCK_PROFILE, ...data },
    };
  } catch (error) {
    console.error("Error updating profile:", error);
    return {
      success: false,
      error: "Failed to update profile",
    };
  }
};

/**
 * Upload avatar
 */
export const uploadAvatar = async (file: File): Promise<ProfileResponse> => {
  const token = getAuthToken();

  if (!token) {
    return {
      success: false,
      error: "No authentication token found. Please login first.",
    };
  }

  try {
    // TODO: Replace with real API call
    // const formData = new FormData();
    // formData.append('avatar', file);
    // const response = await axios.post<ProfileResponse>(`${API_BASE_URL}/customer/avatar`, formData, {
    //   headers: {
    //     'Authorization': `Bearer ${token}`,
    //     'Content-Type': 'multipart/form-data'
    //   }
    // });
    // return response.data;

    // Mock response - Create preview URL
    await new Promise((resolve) => setTimeout(resolve, 1000));
    const avatarUrl = URL.createObjectURL(file);
    return {
      success: true,
      data: { ...MOCK_PROFILE, avatar: avatarUrl },
    };
  } catch (error) {
    console.error("Error uploading avatar:", error);
    return {
      success: false,
      error: "Failed to upload avatar",
    };
  }
};

// ==========================================
// ADDRESS API
// ==========================================

/**
 * Get all addresses
 */
export const getAddresses = async (): Promise<AddressListResponse> => {
  const token = getAuthToken();

  if (!token) {
    return {
      success: false,
      error: "No authentication token found. Please login first.",
    };
  }

  try {
    // TODO: Replace with real API call
    // const response = await axios.get<AddressListResponse>(`${API_BASE_URL}/customer/addresses`, {
    //   headers: { Authorization: `Bearer ${token}` }
    // });
    // return response.data;

    // Mock response
    await new Promise((resolve) => setTimeout(resolve, 500));
    return {
      success: true,
      data: MOCK_ADDRESSES,
    };
  } catch (error) {
    console.error("Error fetching addresses:", error);
    return {
      success: false,
      error: "Failed to load addresses",
    };
  }
};

/**
 * Create new address
 */
export const createAddress = async (
  data: AddressFormData
): Promise<AddressResponse> => {
  const token = getAuthToken();

  if (!token) {
    return {
      success: false,
      error: "No authentication token found. Please login first.",
    };
  }

  try {
    // TODO: Replace with real API call
    // const response = await axios.post<AddressResponse>(`${API_BASE_URL}/customer/addresses`, data, {
    //   headers: { Authorization: `Bearer ${token}` }
    // });
    // return response.data;

    // Mock response
    await new Promise((resolve) => setTimeout(resolve, 800));
    const newAddress: Address = {
      id: `addr-${Date.now()}`,
      customerId: "user-123",
      ...data,
      fullAddress: `${data.street}, ${data.ward}, ${data.district}, ${data.province}`,
      createdAt: new Date().toISOString(),
    };

    MOCK_ADDRESSES.push(newAddress);

    return {
      success: true,
      data: newAddress,
      message: "Địa chỉ đã được thêm thành công",
    };
  } catch (error) {
    console.error("Error creating address:", error);
    return {
      success: false,
      error: "Failed to create address",
    };
  }
};

/**
 * Update address
 */
export const updateAddress = async (
  id: string,
  data: AddressFormData
): Promise<AddressResponse> => {
  const token = getAuthToken();

  if (!token) {
    return {
      success: false,
      error: "No authentication token found. Please login first.",
    };
  }

  try {
    // TODO: Replace with real API call
    // const response = await axios.put<AddressResponse>(`${API_BASE_URL}/customer/addresses/${id}`, data, {
    //   headers: { Authorization: `Bearer ${token}` }
    // });
    // return response.data;

    // Mock response
    await new Promise((resolve) => setTimeout(resolve, 800));
    const index = MOCK_ADDRESSES.findIndex((addr) => addr.id === id);
    if (index !== -1) {
      MOCK_ADDRESSES[index] = {
        ...MOCK_ADDRESSES[index],
        ...data,
        fullAddress: `${data.street}, ${data.ward}, ${data.district}, ${data.province}`,
      };
      return {
        success: true,
        data: MOCK_ADDRESSES[index],
        message: "Địa chỉ đã được cập nhật",
      };
    }

    return {
      success: false,
      error: "Address not found",
    };
  } catch (error) {
    console.error("Error updating address:", error);
    return {
      success: false,
      error: "Failed to update address",
    };
  }
};

/**
 * Delete address
 */
export const deleteAddress = async (id: string): Promise<AddressResponse> => {
  const token = getAuthToken();

  if (!token) {
    return {
      success: false,
      error: "No authentication token found. Please login first.",
    };
  }

  try {
    // TODO: Replace with real API call
    // const response = await axios.delete<AddressResponse>(`${API_BASE_URL}/customer/addresses/${id}`, {
    //   headers: { Authorization: `Bearer ${token}` }
    // });
    // return response.data;

    // Mock response
    await new Promise((resolve) => setTimeout(resolve, 500));
    const index = MOCK_ADDRESSES.findIndex((addr) => addr.id === id);
    if (index !== -1) {
      MOCK_ADDRESSES.splice(index, 1);
      return {
        success: true,
        message: "Địa chỉ đã được xóa",
      };
    }

    return {
      success: false,
      error: "Address not found",
    };
  } catch (error) {
    console.error("Error deleting address:", error);
    return {
      success: false,
      error: "Failed to delete address",
    };
  }
};

/**
 * Set default address
 */
export const setDefaultAddress = async (
  id: string
): Promise<AddressResponse> => {
  const token = getAuthToken();

  if (!token) {
    return {
      success: false,
      error: "No authentication token found. Please login first.",
    };
  }

  try {
    // TODO: Replace with real API call
    // const response = await axios.put<AddressResponse>(`${API_BASE_URL}/customer/addresses/${id}/default`, {}, {
    //   headers: { Authorization: `Bearer ${token}` }
    // });
    // return response.data;

    // Mock response
    await new Promise((resolve) => setTimeout(resolve, 500));

    // Remove default from all addresses
    MOCK_ADDRESSES.forEach((addr) => {
      addr.isDefault = addr.id === id;
    });

    const address = MOCK_ADDRESSES.find((addr) => addr.id === id);
    if (address) {
      return {
        success: true,
        data: address,
        message: "Đã đặt làm địa chỉ mặc định",
      };
    }

    return {
      success: false,
      error: "Address not found",
    };
  } catch (error) {
    console.error("Error setting default address:", error);
    return {
      success: false,
      error: "Failed to set default address",
    };
  }
};

// ==========================================
// PASSWORD API
// ==========================================

/**
 * Change password
 */
export const changePassword = async (
  data: PasswordChangeData
): Promise<PasswordChangeResponse> => {
  const token = getAuthToken();

  if (!token) {
    return {
      success: false,
      error: "No authentication token found. Please login first.",
    };
  }

  try {
    // TODO: Replace with real API call
    // const response = await axios.put<PasswordChangeResponse>(`${API_BASE_URL}/customer/password`, data, {
    //   headers: { Authorization: `Bearer ${token}` }
    // });
    // return response.data;

    // Mock response
    await new Promise((resolve) => setTimeout(resolve, 1000));

    // Simple validation
    if (data.newPassword !== data.confirmPassword) {
      return {
        success: false,
        error: "Mật khẩu xác nhận không khớp",
      };
    }

    if (data.newPassword.length < 6) {
      return {
        success: false,
        error: "Mật khẩu phải có ít nhất 6 ký tự",
      };
    }

    return {
      success: true,
      message: "Đổi mật khẩu thành công",
    };
  } catch (error) {
    console.error("Error changing password:", error);
    return {
      success: false,
      error: "Failed to change password",
    };
  }
};
