// import { defineConfig } from "vite";
// import fs from "fs";
// import path from "path";
// function getEntriesFromDir(dirPath: string): Record<string, string> {
//   return Object.fromEntries(
//     fs
//       .readdirSync(dirPath)
//       .filter((name) => fs.statSync(path.join(dirPath, name)).isDirectory())
//       .map((name) => [name, path.join(dirPath, name, `${name}.tsx`)])
//   );
// }

// export default defineConfig({
//   build: {
//     rollupOptions: {
//       input: getEntriesFromDir(path.resolve(__dirname, "src/Component")),
//       output: { entryFileNames: "[name]/[name].[format].js" },
//     },
//   },
// });
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react"; // Đừng quên plugin react nếu chưa có

export default defineConfig({
  plugins: [react()],
  // Proxy API calls to backend during development so `/api/*` hits the backend
  server: {
    proxy: {
      "/api": {
        target: "http://localhost:4000",
        changeOrigin: true,
        secure: false,
      },
    },
  },
  // Không cần custom rollupOptions.input trừ khi bạn biết rõ mình đang làm Multi-page App
});
