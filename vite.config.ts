import { defineConfig } from "vite";

export default defineConfig({
    base: "/",
    build: {
        outDir: "docs",
        chunkSizeWarningLimit: 550
    },
    define: {
        "import.meta.env.VITE_BUILD_TIME": JSON.stringify(new Date().toISOString())
    }
});