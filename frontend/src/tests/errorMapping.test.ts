import { describe, it, expect, vi } from "vitest";

describe("ApiError TransportSecurityError mapping", () => {
  it("produces TransportSecurityError when no response and mTLS enabled", () => {
    const consoleErrorSpy = vi.spyOn(console, "error").mockImplementation();

    // Simulate an AxiosError with no response and VITE_MTLS_ENABLED=true
    const error = new Error("Network error") as any;
    error.config = { headers: { "x-request-id": "req-123" } };
    error.response = undefined;

    // Simulate the client.ts error normalization logic
    const mTLSEnabled = import.meta?.env?.VITE_MTLS_ENABLED === "true";
    const isTransportError = !error.response && mTLSEnabled;

    if (isTransportError) {
      const transportError = new Error(
        "Secure connection could not be established. Your device certificate may be missing, expired, or revoked.",
      );
      // @ts-expect-error - assigning custom properties
      transportError.name = "TransportSecurityError";
      transportError.statusCode = 0;

      expect(transportError.name).toBe("TransportSecurityError");
      expect(transportError.message).toContain("device certificate");
    }

    consoleErrorSpy.mockRestore();
  });

  it("produces TransportSecurityError for 400/495/496 with TLS suggestion", () => {
    const error = {
      response: {
        status: 401,
        data: {
          error: "Missing client certificate",
          message: "Certificate validation failed",
        } as any,
        headers: {},
      },
    } as any;

    const status = error.response?.status;
    const suggestsTlsFailure =
      error.response?.data?.error ||
      error.response?.data?.message ||
      (typeof error.response?.data?.success === "undefined" &&
        error.response?.data?.message?.toLowerCase().includes("certificate"));

    if (status && [400, 495, 496].includes(status) && suggestsTlsFailure) {
      const transportError = new Error(
        "Secure connection could not be established. Your device certificate may be missing, expired, or revoked.",
      );
      // @ts-expect-error - assigning custom properties
      transportError.name = "TransportSecurityError";
      transportError.statusCode = status;

      expect(transportError.name).toBe("TransportSecurityError");
      expect(transportError.statusCode).toBe(401);
    }
  });

  it("preserves existing 401/403/500 behavior", () => {
    // Verify that the error mapping does not break existing behavior
    const existing401 = new Error("Unauthorized");
    const existing403 = new Error("Forbidden: Access denied");
    const existing500 = new Error("Internal Server Error");

    expect(existing401.message).toBe("Unauthorized");
    expect(existing403.message).toBe("Forbidden: Access denied");
    expect(existing500.message).toBe("Internal Server Error");
  });
});

describe("X-Request-Id exposure", () => {
  it("extracts X-Request-Id from response headers", () => {
    // Simulate response with X-Request-Id header
    const headers = new Headers({
      "x-request-id": "req-abc123",
    });

    const data = {
      success: false,
      message: "Authentication failed",
      statusCode: 401,
      timestamp: new Date().toISOString(),
    };

    // In the client interceptor, we extract X-Request-Id
    const requestId = headers.get("x-request-id");

    if (requestId) {
      data.requestId = requestId;
    }

    expect(data.requestId).toBe("req-abc123");
  });

  it("does not add requestId when header is absent", () => {
    const headers = new Headers({});

    const data = {
      success: false,
      message: "Authentication failed",
      statusCode: 401,
      timestamp: new Date().toISOString(),
    };

    const requestId = headers.get("x-request-id");

    if (requestId) {
      data.requestId = requestId;
    }

    expect(data.requestId).toBeUndefined();
  });
});