import type {
  CustomerProfile,
  ProfileUpdateData,
  AddressFormData,
  PasswordChangeData,
  ProfileResponse,
  ProfileCompleteResponse,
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
      "⚠️ User exists but no token found. Creating mock token for development.",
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
    // Try to fetch from real API first
    if (token) {
      const response = await fetch("http://localhost:4000/api/customer/profile", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const result = await response.json();
        if (result.success && result.data) {
          return result;
        }
      }
    }

    // Fallback to localStorage user data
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
          isProfileCompleted: userData.isProfileCompleted || false,
          occupation: userData.occupation || null,
          interests: userData.interests || [],
          createdAt: userData.createdAt || new Date().toISOString(),
        };

        await new Promise((resolve) => setTimeout(resolve, 300)); // Small delay for UX

        console.log("✅ Profile loaded:", profile);

        return {
          success: true,
          data: profile,
        };
      } catch (parseError) {
        console.error("Error parsing user data:", parseError);
        return {
          success: false,
          error: "Failed to parse user data",
        };
      }
    }

    return {
      success: false,
      error: "No user data available",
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
 * Complete profile and get welcome voucher
 */
export const completeProfile = async (
  data: ProfileUpdateData,
): Promise<ProfileCompleteResponse> => {
  const token = getAuthToken();

  if (!token) {
    return {
      success: false,
      error: "No authentication token found. Please login first.",
    };
  }

  try {
    const response = await fetch("http://localhost:4000/api/customer/profile/complete", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    });

    const result = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: result.error || "Failed to complete profile",
      };
    }

    // Update localStorage user data
    if (result.data) {
      const currentUser = localStorage.getItem("user");
      if (currentUser) {
        try {
          const userData = JSON.parse(currentUser);
          const updatedUser = { ...userData, ...result.data };
          localStorage.setItem("user", JSON.stringify(updatedUser));
        } catch (e) {
          console.warn("Failed to update localStorage user");
        }
      }
    }

    return result;
  } catch (error) {
    console.error("Error completing profile:", error);
    return {
      success: false,
      error: "Failed to complete profile",
    };
  }
};

/**
 * Update customer profile
 */
export const updateProfile = async (
  data: ProfileUpdateData,
): Promise<ProfileResponse> => {
  const token = getAuthToken();

  if (!token) {
    return {
      success: false,
      error: "No authentication token found. Please login first.",
    };
  }

  try {
    const response = await fetch("http://localhost:4000/api/customer/profile", {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    });

    const result = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: result.error || "Failed to update profile",
      };
    }

    // Update localStorage user data
    if (result.data) {
      const currentUser = localStorage.getItem("user");
      if (currentUser) {
        try {
          const userData = JSON.parse(currentUser);
          const updatedUser = { ...userData, ...result.data };
          localStorage.setItem("user", JSON.stringify(updatedUser));
        } catch (e) {
          console.warn("Failed to update localStorage user");
        }
      }
    }

    return {
      success: true,
      data: result.data,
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
    const response = await fetch(
      "http://localhost:4000/api/customer/addresses",
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      },
    );

    const data = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: data.error || "Failed to load addresses",
      };
    }

    return data;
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
  data: AddressFormData,
): Promise<AddressResponse> => {
  const token = getAuthToken();

  if (!token) {
    return {
      success: false,
      error: "No authentication token found. Please login first.",
    };
  }

  try {
    const response = await fetch(
      "http://localhost:4000/api/customer/addresses",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      },
    );

    const result = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: result.error || "Failed to create address",
      };
    }

    return {
      success: true,
      data: result.data,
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
  data: AddressFormData,
): Promise<AddressResponse> => {
  const token = getAuthToken();

  if (!token) {
    return {
      success: false,
      error: "No authentication token found. Please login first.",
    };
  }

  try {
    const response = await fetch(
      `http://localhost:4000/api/customer/addresses/${id}`,
      {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      },
    );

    const result = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: result.error || "Failed to update address",
      };
    }

    return {
      success: true,
      data: result.data,
      message: "Địa chỉ đã được cập nhật",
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
    const response = await fetch(
      `http://localhost:4000/api/customer/addresses/${id}`,
      {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      },
    );

    const result = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: result.error || "Failed to delete address",
      };
    }

    return {
      success: true,
      message: "Địa chỉ đã được xóa",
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
  id: string,
): Promise<AddressResponse> => {
  const token = getAuthToken();

  if (!token) {
    return {
      success: false,
      error: "No authentication token found. Please login first.",
    };
  }

  try {
    const response = await fetch(
      `http://localhost:4000/api/customer/addresses/${id}/set-default`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      },
    );

    const result = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: result.error || "Failed to set default address",
      };
    }

    return {
      success: true,
      data: result.data,
      message: "Đã đặt làm địa chỉ mặc định",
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
  data: PasswordChangeData,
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
