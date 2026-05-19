import { PrismaClient } from "@prisma/client";
import { fakerVI as faker } from "@faker-js/faker";

// eslint-disable-next-line @typescript-eslint/no-var-requires
const laptopSeedData = require("./laptop_seed");

const prisma = new PrismaClient();

async function main() {
  console.log("🚀 Bắt đầu quá trình Bơm dữ liệu (Seeding)...");

  // Tự động tìm cửa hàng đầu tiên trong Database
  console.log("🏪 Đang lấy thông tin Cửa hàng (Store)...");
  const store = await prisma.store.findFirst();

  if (!store) {
    console.error("❌ LỖI: Không tìm thấy Cửa hàng nào trong Database!");
    console.log(
      "💡 Hướng xử lý: Hãy lên giao diện Web, tạo ít nhất 1 cửa hàng (Store) rồi mới chạy lại lệnh seed này nhé.",
    );
    process.exit(1);
  }

  const storeId = store.id;
  console.log(`✅ Đã tìm thấy cửa hàng: ${store.name || storeId}`);

  // 0. SEED LAPTOP DATA
  console.log("💻 Đang seed danh sách laptop mẫu...");
  for (const item of laptopSeedData as Array<Record<string, any>>) {
    const resolvedStoreId = item.storeId || storeId;
    const existing = await prisma.product.findFirst({
      where: {
        storeId: resolvedStoreId,
        OR: [
          item.sku ? { sku: item.sku } : undefined,
          { productName: item.productName },
        ].filter(Boolean) as Array<Record<string, any>>,
      },
    });

    if (existing) {
      await prisma.product.update({
        where: { id: existing.id },
        data: {
          storeId: resolvedStoreId,
          sku: item.sku,
          productName: item.productName,
          category: item.category,
          price: item.price,
          oldPrice: item.oldPrice,
          quantity: item.quantity ?? 0,
          imageUrl: item.imageUrl,
          description: item.description,
          ratingRate: item.ratingRate,
          ratingCount: item.ratingCount,
          attributes: item.attributes,
        },
      });
    } else {
      await prisma.product.create({
        data: {
          storeId: resolvedStoreId,
          sku: item.sku,
          productName: item.productName,
          category: item.category,
          price: item.price,
          oldPrice: item.oldPrice,
          quantity: item.quantity ?? 0,
          imageUrl: item.imageUrl,
          description: item.description,
          ratingRate: item.ratingRate,
          ratingCount: item.ratingCount,
          attributes: item.attributes,
        },
      });
    }
  }

  // 1. TẠO SẢN PHẨM MẪU (Sửa 'name' thành 'productName')
  console.log("📦 Đang tạo sản phẩm mẫu...");
  const techProductsData = [
    {
      productName: "Laptop Gaming Acer Nitro 5",
      price: 20000000,
      category: "Công nghệ",
    },
    {
      productName: "Chuột không dây Logitech G304",
      price: 800000,
      category: "Công nghệ",
    },
    {
      productName: "Bàn phím cơ Keychron K2",
      price: 1500000,
      category: "Công nghệ",
    },
    { productName: "Lót chuột cỡ lớn", price: 150000, category: "Công nghệ" },
  ];

  const fashionProductsData = [
    {
      productName: "Áo thun form rộng Unisex",
      price: 250000,
      category: "Thời trang",
    },
    {
      productName: "Quần Jeans ống suông",
      price: 400000,
      category: "Thời trang",
    },
    {
      productName: "Giày Sneaker trắng cơ bản",
      price: 600000,
      category: "Thời trang",
    },
    {
      productName: "Túi đeo chéo nam/nữ",
      price: 300000,
      category: "Thời trang",
    },
  ];

  const createdTech = [];
  for (const item of techProductsData) {
    const p = await prisma.product.create({
      data: {
        storeId,
        productName: item.productName,
        price: item.price,
        category: item.category,
        sku: faker.string.numeric(10), // Random SKU
        quantity: 100, // Thêm số lượng tồn kho
      },
    });
    createdTech.push(p);
  }

  const createdFashion = [];
  for (const item of fashionProductsData) {
    const p = await prisma.product.create({
      data: {
        storeId,
        productName: item.productName,
        price: item.price,
        category: item.category,
        sku: faker.string.numeric(10),
        quantity: 100,
      },
    });
    createdFashion.push(p);
  }

  // 2. TẠO USER KHÁCH HÀNG
  console.log("👤 Đang tạo 50 User giả lập...");
  const users = [];
  const roles = ["Sinh viên", "Nhân viên văn phòng", "Freelancer"];
  const interestGroups = [
    ["Công nghệ", "Gaming"],
    ["Thời trang", "Làm đẹp"],
    ["Tối giản", "Đồ gia dụng"],
  ];

  for (let i = 0; i < 50; i++) {
    const isMale = faker.datatype.boolean();
    const groupIndex = faker.number.int({ min: 0, max: 2 });

    const user = await prisma.user.create({
      data: {
        username: faker.internet.username(),
        email: faker.internet.email(),
        passwordHash: "hashed_password_mock",
        fullName: faker.person.fullName({ sex: isMale ? "male" : "female" }),
        phoneNumber: faker.phone.number(), // Thêm sđt
        address: faker.location.streetAddress(), // Thêm địa chỉ
        gender: isMale ? "Male" : "Female",
        // Thay thế dòng dob: ... bằng dòng này:
        dateOfBirth: faker.date
          .birthdate({ min: 18, max: 40, mode: "age" })
          .toISOString(),
        occupation: faker.helpers.arrayElement(roles),
        interests: interestGroups[groupIndex],
        isProfileCompleted: true,
      },
    });
    users.push(user);
  }

  // 3. TẠO ĐƠN HÀNG (Cập nhật field cho khớp bảng Order)
  console.log("🛒 Đang tạo đơn hàng theo logic sở thích...");

  for (const user of users) {
    const numOrders = faker.number.int({ min: 2, max: 4 });

    for (let j = 0; j < numOrders; j++) {
      const isTechFan = user.interests.includes("Công nghệ");
      let chosenProducts = [];
      let totalAmount = 0;

      // Logic: Tech fan -> Mua sản phẩm Tech
      if (isTechFan) {
        // Lấy random 2 sản phẩm công nghệ
        chosenProducts = faker.helpers.arrayElements(createdTech, 2);
      } else {
        // Fashion fan -> Mua sản phẩm Fashion
        chosenProducts = faker.helpers.arrayElements(createdFashion, 2);
      }

      // Tính tổng tiền
      chosenProducts.forEach((p) => {
        totalAmount += p.price;
      });

      // Lưu ý: Tôi đang giả định bảng OrderItem của bạn tên là 'OrderItem' (hoặc 'orderItems' trong Prisma relation)
      await prisma.order.create({
        data: {
          id: `ORD-${faker.string.numeric(12)}`, // Định dạng ORD-123456... giống trong ảnh
          storeId: storeId,
          customerId: user.id, // Sửa từ userId thành customerId
          customerName: user.fullName || "Test Customer",
          customerPhone: user.phoneNumber || "0987654321",
          customerEmail: user.email || "test@gmail.com",
          address: user.address || "HCM",
          total: totalAmount,
          status: "DELIVERED", // Giả lập đã giao hàng thành công
          // Gắn OrderItems
          // Đã sửa thành "items" và bổ sung "productName"
          items: {
            create: chosenProducts.map((p) => ({
              productId: p.id,
              productName: p.productName, // Trường bắt buộc theo schema
              quantity: 1,
              price: p.price,
            })),
          },
        },
      });
    }
  }

  console.log("🎉 Seeding hoàn tất! Bạn có thể kiểm tra Data trên Supabase.");
}

main()
  .catch((e) => {
    console.error("Lỗi khi seed data:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
