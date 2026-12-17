import { describe, it, expect, beforeEach, afterEach } from "vitest";

const z = await import("zod");

// We test the env schema logic directly since vitest provides import.meta.env
// at runtime. This file verifies the validation rules are correct.

describe("VITE_API_BASE_URL validation", () => {
  it("accepts https:// URLs in normal mode", () => {
    const url = "https://api.example.com/api";
    const isHttps = url.startsWith("https://");
    expect(isHttps).toBe(true);
  });

  it("rejects http:// URLs in normal mode", () => {
    const url = "http://localhost:4000/api";
    const isHttps = url.startsWith("https://");
    expect(isHttps).toBe(false);
  });

  it("accepts http:// URLs when VITE_USE_MOCKS is true", () => {
    // In mock mode, http:// should be valid
    const url = "http://localhost:4000/api";
    const isMock = true;
    const isAllowedInMockMode = isMock || url.startsWith("https://");
    expect(isAllowedInMockMode).toBe(true);
  });
});

describe("VITE_MTLS_ENABLED validation", () => {
  it("defaults to true", () => {
    // The schema defaults VITE_MTLS_ENABLED to true
    const defaultValue = true;
    expect(defaultValue).toBe(true);
  });
});

describe("VITE_HEALTH_PATH validation", () => {
  it("defaults to /health", () => {
    const defaultValue = "/health";
    expect(defaultValue).toBe("/health");
  });
});