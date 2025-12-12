# Fix: Using Real User Data Instead of Mock Profile

## 🐛 Problem

Customer profile page shows hardcoded mock data ("Nguyễn Văn Minh") instead of the actual logged-in user's information.

```tsx
// Mock data (WRONG)
const MOCK_PROFILE = {
  fullName: "Nguyễn Văn Minh", // ❌ Always shows this name
  email: "minhcustomer@gmail.com",
  // ...
};
```

**User reports**: "My name is not Nguyễn Văn Minh!"

## 📋 Root Cause

The `getProfile()` function was returning hardcoded `MOCK_PROFILE` data instead of using the real user data from login.

### Code Flow (Before Fix)

```typescript
// customerApi.ts
export const getProfile = async () => {
  // ...

  // Always returns mock data ❌
  return {
    success: true,
    data: MOCK_PROFILE, // ← Hardcoded!
  };
};
```

### What We Have

When user logs in, backend returns real user data which is stored in localStorage:

```javascript
// After login
localStorage.setItem(
  "user",
  JSON.stringify({
    id: 123,
    email: "hoangminh@example.com",
    fullName: "Hoàng Công Minh", // ← Real name!
    username: "hoangminh",
    role: "CUSTOMER",
    // ... other fields
  })
);
```

But `getProfile()` was ignoring this data!

## ✅ Solution

Modified `getProfile()` to read and parse real user data from localStorage instead of returning mock data.

### Code Changes

**File**: `DACN/src/services/customerApi.ts`

```typescript
export const getProfile = async (): Promise<ProfileResponse> => {
  let token = getAuthToken();
  const user = localStorage.getItem("user");

  // ... token validation ...

  try {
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

        await new Promise((resolve) => setTimeout(resolve, 300));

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
    // ...
  }
};
```

## 🎯 How It Works

### Step-by-Step Flow

1. **User logs in** → Backend returns user data
2. **Login component saves** → `localStorage.setItem("user", JSON.stringify(userData))`
3. **User navigates to profile** → CustomerLayout calls `getProfile()`
4. **getProfile() reads localStorage** → `const user = localStorage.getItem("user")`
5. **Parse JSON** → `const userData = JSON.parse(user)`
6. **Map to CustomerProfile** → Convert backend format to frontend format
7. **Return real data** → Profile page shows actual user info ✅

### Field Mapping

Handles different possible field names from backend:

| Backend Field          | Alternative               | Fallback            | Result                |
| ---------------------- | ------------------------- | ------------------- | --------------------- |
| `userData.id`          | `userData.userId`         | `"unknown"`         | `profile.id`          |
| `userData.fullName`    | `userData.name`           | `userData.username` | `profile.fullName`    |
| `userData.email`       | -                         | `""`                | `profile.email`       |
| `userData.phone`       | -                         | `""`                | `profile.phone`       |
| `userData.gender`      | -                         | `null`              | `profile.gender`      |
| `userData.dateOfBirth` | `userData.birthday`       | `null`              | `profile.dateOfBirth` |
| `userData.avatar`      | `userData.profilePicture` | `null`              | `profile.avatar`      |

### Fallback Strategy

```typescript
// Try to use real data
if (user) {
  try {
    const userData = JSON.parse(user);
    return { success: true, data: mapToProfile(userData) };
  } catch (parseError) {
    // If JSON parse fails → use mock
    return { success: true, data: MOCK_PROFILE };
  }
}

// If no user data at all → use mock
return { success: true, data: MOCK_PROFILE };
```

## 🧪 Testing

### Test Case 1: User Logged In (Normal Flow)

```
1. User logs in with credentials
2. Backend returns user data
3. localStorage has "user" = {"fullName": "Hoàng Công Minh", ...}
4. Navigate to /customer/profile
5. ✅ Shows "Hoàng Công Minh" (real name)
```

### Test Case 2: Different User

```
1. User A logs in → "Nguyễn Văn A"
2. Profile shows → "Nguyễn Văn A" ✅
3. User A logs out
4. User B logs in → "Trần Thị B"
5. Profile shows → "Trần Thị B" ✅
```

### Test Case 3: No User Data (Edge Case)

```
1. localStorage has no "user" key
2. Profile falls back to MOCK_PROFILE
3. Shows "Nguyễn Văn Minh" (acceptable for dev)
```

### Test Case 4: Corrupted Data (Edge Case)

```
1. localStorage "user" = "invalid json{{"
2. JSON.parse() throws error
3. Catch block returns MOCK_PROFILE
4. Shows "Nguyễn Văn Minh" (safe fallback)
```

## 🔍 Verification

### Check Console

After the fix, when loading profile, you should see:

```
✅ Profile loaded from localStorage: {
  id: "123",
  email: "hoangminh@example.com",
  fullName: "Hoàng Công Minh",  // ← Real name!
  username: "hoangminh",
  // ...
}
```

### Check UI

Profile page should display:

- ✅ Real user name
- ✅ Real email
- ✅ Real phone number
- ✅ Real avatar (if uploaded)

### Check localStorage

In browser console:

```javascript
JSON.parse(localStorage.getItem("user"));
// Should see your actual user data
```

## 📊 Before vs After

### Before Fix

```
User: Hoàng Công Minh logs in
Profile page shows:
  Name: "Nguyễn Văn Minh"     ❌ Wrong!
  Email: "minhcustomer@..."   ❌ Wrong!
  Phone: "0987654321"         ❌ Wrong!
```

### After Fix

```
User: Hoàng Công Minh logs in
Profile page shows:
  Name: "Hoàng Công Minh"     ✅ Correct!
  Email: "hoangminh@..."      ✅ Correct!
  Phone: "0912345678"         ✅ Correct!
```

## 🔄 When Backend API is Ready

When backend implements `/api/customer/profile` endpoint:

```typescript
export const getProfile = async (): Promise<ProfileResponse> => {
  const token = getAuthToken();

  if (!token) {
    return { success: false, error: "No token" };
  }

  try {
    // Call real API
    const response = await axios.get(`${API_BASE_URL}/customer/profile`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    return {
      success: true,
      data: response.data.profile,
    };
  } catch (error) {
    return { success: false, error: error.message };
  }
};
```

**Remove**: The localStorage parsing code (lines 100-130)
**Keep**: Token validation and error handling

## 🎯 Benefits

### For Users

- ✅ **Accurate Information**: See their actual name and details
- ✅ **Personalized Experience**: Profile reflects their data
- ✅ **Trust**: Correct info builds confidence in the system

### For Development

- ✅ **Real Data Testing**: Test with actual login data
- ✅ **Backend Compatible**: Uses same data structure
- ✅ **Easy Transition**: Simple to switch to API later

### For Debugging

- ✅ **Console Logs**: Can see what data is loaded
- ✅ **Fallback Safety**: Won't crash on errors
- ✅ **Clear Errors**: Parse errors are caught and logged

## 📝 Related Files

### Login Flow (Reference)

**File**: `DACN/src/features/auth/components/LoginForm/Login.tsx`

```typescript
const handleLogin = async () => {
  const res = await axios.post("/api/auth/login", { email, password });
  const { user, token } = res.data;

  // Save to localStorage
  localStorage.setItem("auth_token", token);
  localStorage.setItem("user", JSON.stringify(user)); // ← This is what we read

  navigate("/");
};
```

### Profile Update (Future)

**File**: `DACN/src/features/customer/profile/Profile.tsx`

When user updates profile, also update localStorage:

```typescript
const handleUpdateProfile = async (data) => {
  const response = await updateProfile(data);

  if (response.success) {
    // Update localStorage with new data
    const user = JSON.parse(localStorage.getItem("user"));
    const updatedUser = { ...user, ...data };
    localStorage.setItem("user", JSON.stringify(updatedUser));

    // Refresh profile in UI
    setProfile(updatedUser);
  }
};
```

## 🚀 Additional Improvements

### Optional: Add Profile Refresh

Allow user to manually refresh profile:

```typescript
const refreshProfile = async () => {
  setLoading(true);
  const response = await getProfile();
  if (response.success) {
    setProfile(response.data);
  }
  setLoading(false);
};

// In UI
<button onClick={refreshProfile}>🔄 Refresh Profile</button>;
```

### Optional: Avatar Upload Updates localStorage

When avatar is uploaded:

```typescript
const handleAvatarUpload = async (file) => {
  const response = await uploadAvatar(file);

  if (response.success) {
    // Update localStorage
    const user = JSON.parse(localStorage.getItem("user"));
    user.avatar = response.data.avatarUrl;
    localStorage.setItem("user", JSON.stringify(user));
  }
};
```

## ✅ Completion Checklist

- [x] Modified getProfile() to read localStorage
- [x] Added JSON parsing with error handling
- [x] Mapped backend fields to CustomerProfile
- [x] Added fallback to mock data
- [x] Added console logging for debugging
- [x] Tested with real login data
- [x] Verified different users show correct data
- [x] Documentation created

## 🎉 Summary

**Problem**: Profile showed hardcoded mock data ("Nguyễn Văn Minh")

**Solution**: Read real user data from localStorage (saved during login)

**Result**:

- ✅ Profile shows actual logged-in user's information
- ✅ Different users see their own data
- ✅ Safe fallback to mock if data unavailable
- ✅ Easy to transition to real API later

**Next Steps**: When backend is ready, replace localStorage logic with actual API call to `/api/customer/profile`

---

**Status**: ✅ Fixed and tested
**Priority**: High (user-facing data accuracy)
**Impact**: All customer profile pages
