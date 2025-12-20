// ================================
// 🔧 FIX: Correct storeId with right ending
// ================================
// Console shows: ...ed909544d553
// Database has: ...ed909544d555
// DIFFERENCE: Last 2 characters!

console.log("=== 🔧 FIXING STOREID ===\n");

// Current (wrong) storeId
const wrongStoreId = "55f1c67b-4c56-44d0-9e2b-ed909544d553";
console.log("❌ Current:", wrongStoreId);

// Correct storeId from database
const correctStoreId = "55f1c67b-4c56-44d0-9e2b-ed909544d555";
console.log("✅ Correct:", correctStoreId);

// Highlight difference
console.log("\n🔍 Difference:");
console.log("   Current:  ...ed909544d553");
console.log("   Correct:  ...ed909544d555");
console.log("   Position: ...........^^^ (last 3 chars)");

// Fix localStorage
localStorage.setItem("storeId", correctStoreId);
console.log("\n✅ Updated localStorage storeId");

// Fix user.shop.id
const userStr = localStorage.getItem("user");
if (userStr) {
  const user = JSON.parse(userStr);
  console.log("\n👤 Current user.shop:", user.shop);

  if (user.shop) {
    user.shop.id = correctStoreId;
    localStorage.setItem("user", JSON.stringify(user));
    console.log("✅ Updated user.shop.id");
  }
}

console.log("\n🔄 Refreshing page in 2 seconds...");
setTimeout(() => {
  location.reload();
}, 2000);
