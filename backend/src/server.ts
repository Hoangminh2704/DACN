import { config } from "dotenv";
import path from "path";

config({ path: path.resolve(__dirname, "../.env") });

import createApp from "./app";
import prisma from "./utils/prisma";
import QdrantVectorService from "./services/QdrantVectorService";

const PORT = Number(process.env.PORT || 4000);

async function startServer() {
  try {
    await prisma.$connect();
    console.log("✅ Database connected successfully");

    try {
      await QdrantVectorService.initializeCollection();
      console.log("✅ Qdrant Vector DB initialized successfully");
    } catch (error) {
      console.error("⚠️ Qdrant initialization failed:", error);
      console.log(
        "⚠️ Real-time product sync will not work until Qdrant is configured",
      );
    }

    const app = createApp();
    app.listen(PORT, () => {
      console.log(`🚀 Backend server running on http://localhost:${PORT}`);
      console.log(`📊 Environment: ${process.env.NODE_ENV || "development"}`);
      console.log(`⏰ Started at: ${new Date().toISOString()}`);
    });
  } catch (error) {
    console.error("❌ Failed to start server:", error);
    process.exit(1);
  }
}

process.on("SIGTERM", async () => {
  console.log("⚠️ SIGTERM received, shutting down gracefully...");
  await prisma.$disconnect();
  process.exit(0);
});

process.on("SIGINT", async () => {
  console.log("⚠️ SIGINT received, shutting down gracefully...");
  await prisma.$disconnect();
  process.exit(0);
});

startServer();
