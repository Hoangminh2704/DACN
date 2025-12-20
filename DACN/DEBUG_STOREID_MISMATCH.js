// ================================
// 🔍 DEBUG SCRIPT: Compare storeId
// ================================
// Copy và paste vào Console để kiểm tra

console.log("=== 🔍 STOREID COMPARISON DEBUG ===\n");

// 1. StoreId từ localStorage
const localStorageStoreId = localStorage.getItem("storeId");
console.log("1️⃣ localStorage storeId:", localStorageStoreId);

// 2. StoreId từ user data
const userStr = localStorage.getItem("user");
if (userStr) {
  const user = JSON.parse(userStr);
  console.log("2️⃣ user.shop?.id:", user.shop?.id);
  console.log("3️⃣ user.storeId:", user.storeId);
}

// 3. StoreId đúng từ database (theo screenshot)
const correctStoreId = "55f1c67b-4c56-44d0-9e2b-ed909544d555";
console.log("4️⃣ Correct storeId (from database):", correctStoreId);

// 4. So sánh chi tiết từng ký tự
console.log("\n=== 📊 CHARACTER COMPARISON ===");
if (localStorageStoreId) {
  console.log("Local:", localStorageStoreId);
  console.log("DB:   ", correctStoreId);
  console.log(
    "Match:",
    localStorageStoreId === correctStoreId ? "✅ YES" : "❌ NO"
  );

  if (localStorageStoreId !== correctStoreId) {
    console.log("\n⚠️ MISMATCH DETECTED!");
    console.log("Differences:");
    for (
      let i = 0;
      i < Math.max(localStorageStoreId.length, correctStoreId.length);
      i++
    ) {
      if (localStorageStoreId[i] !== correctStoreId[i]) {
        console.log(
          `  Position ${i}: '${localStorageStoreId[i]}' !== '${correctStoreId[i]}'`
        );
      }
    }
  }
}

// 5. Fix nếu cần
console.log("\n=== 🔧 AUTO-FIX ===");
if (localStorageStoreId !== correctStoreId) {
  console.log("Fixing storeId...");
  localStorage.setItem("storeId", correctStoreId);

  // Also fix in user data
  if (userStr) {
    const user = JSON.parse(userStr);
    if (user.shop) {
      user.shop.id = correctStoreId;
      localStorage.setItem("user", JSON.stringify(user));
      console.log("✅ Fixed user.shop.id");
    }
  }

  console.log("✅ Fixed localStorage storeId");
  console.log("\n🔄 Please REFRESH the page!");
} else {
  console.log("✅ StoreId is correct, no fix needed");
}

console.log("\n=== 🔍 DEBUG END ===");
