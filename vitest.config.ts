import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "happy-dom",
    include: ["src/**/*.test.ts"],
  },
  define: {
    __PACKAGE_VERSION__: JSON.stringify("0.0.0-test"),
  },
});
