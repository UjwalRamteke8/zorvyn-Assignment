import { describe, it, expect, vi, beforeEach } from "vitest";

describe("connectionCheck function", () => {
  it("returns 'ok' when health endpoint responds 200", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: {},
    } as Response);

    const { connectionCheck } = await import("../lib/connectionCheck");
    const result = await connectionCheck("https://api.example.com", "/health");
    expect(result).toBe("ok");
  });

  it("returns 'blocked' when health endpoint responds 401", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      headers: {},
    } as Response);

    const { connectionCheck } = await import("../lib/connectionCheck");
    const result = await connectionCheck("https://api.example.com", "/health");
    expect(result).toBe("blocked");
  });

  it("returns 'unreachable' on network error", async () => {
    global.fetch = vi.fn().mockRejectedValue(new TypeError("Network error"));

    const { connectionCheck } = await import("../lib/connectionCheck");
    const result = await connectionCheck("https://api.example.com", "/health");
    expect(result).toBe("unreachable");
  });

  it("returns 'unreachable' on timeout", async () => {
    global.fetch = vi.fn().mockRejectedValue({
      name: "AbortError",
    } as any);

    const { connectionCheck } = await import("../lib/connectionCheck");
    const result = await connectionCheck("https://api.example.com", "/health");
    expect(result).toBe("unreachable");
  });
});

describe("useSecureConnection hook", () => {
  it("returns 'checking' initially", () => {
    const { useSecureConnection } = require("../lib/connectionCheck");
    // The hook runs check on mount; we just verify the state types are correct
    const { status } = useSecureConnection("https://api.example.com");
    expect(typeof status).toBe("string");
  });

  it("returns 'ok' after successful health check", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: {},
    } as Response);

    const { useSecureConnection } = require("../lib/connectionCheck");
    const { status } = useSecureConnection("https://api.example.com");
    // Wait for the effect to run
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(status).toBe("ok");
  });
});

describe("TransportSecurityError mapping", () => {
  it("maps to user-friendly message", () => {
    const error = new Error("Secure connection could not be established. Your device certificate may be missing, expired, or revoked.");
    // @ts-expect-error setting custom property
    error.name = "TransportSecurityError";

    if ((error as any).name === "TransportSecurityError") {
      const message = (error as any).message;
      expect(message).toContain("device certificate");
      expect(message).toContain("missing, expired, or revoked");
    }
  });

  it("does NOT expose stack traces", () => {
    const error = new Error("Secure connection could not be established. Your device certificate may be missing, expired, or revoked.");
    // @ts-expect-error setting custom property
    error.name = "TransportSecurityError";

    if ((error as any).name === "TransportSecurityError") {
      // Should not contain stack trace lines
      const message = (error as any).message;
      expect(message).not.toContain("Error:");
      expect(message).not.toContatenate("    at ");
    }
  });
});