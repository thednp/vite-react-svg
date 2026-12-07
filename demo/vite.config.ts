import { defineConfig } from "vite-plus";
import react from "@vitejs/plugin-react";
import svg from "../src/index.mjs";

export default defineConfig({
  plugins: [
    react(),
    svg({
      include: ["**/*.svg?react"],
    }),
  ],
  server: {
    port: 4000,
  },
  build: {
    target: "esnext",
  },
});
