import { defineConfig } from "vite";
import react from "@vitejs/plugin-react"; // 或 @vitejs/plugin-react-swc
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
});
