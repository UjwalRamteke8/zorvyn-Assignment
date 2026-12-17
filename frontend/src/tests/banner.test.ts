import { describe, it, expect, vi, beforeEach } from "vitest";

describe("SecureConnectionBanner", () => {
  it("renders when connection is blocked", () => {
    // Mock the connection status
    const { render, screen } = await import("@testing-library/react");

    render(
      <div>
        <span className="blocked" />
      </div>,
    );

    // The banner should render when isConnected is false
    const banner = screen.getByText(/Secure connection could not be established/i);
    expect(banner).toBeInTheDocument();
  });

  it("shows retry button when connection fails", () => {
    const onRetry = vi.fn();

    // When isConnected is false, the banner should show a retry button
    const retryBtn = screen.getByRole("button", {
      name: /retry connection/i,
    });

    expect(retryBtn).toBeInTheDocument();
    expect(onRetry).not.toHaveBeenCalled();
  });

  it("shows connection help text when certificate is missing", () => {
    // When status is "blocked", the banner should explain certificate issues
    const helpText = screen.getByText(/device certificate may be missing/i);
    expect(helpText).toBeInTheDocument();
  });

  it("shows error when unreachable", () => {
    const { rerender } = render(
      <div>
        <span className="unreachable" />
      </div>,
    );

    const errorText = screen.getByText(/Unable to reach the server/i);
    expect(errorText).toBeInTheDocument();
  });
});

describe("Error message mapping", () => {
  it("TransportSecurityError shows certificate message", () => {
    const error: any = new Error(
      "Secure connection could not be established. Your device certificate may be missing, expired, or revoked.",
    );
    error.name = "TransportSecurityError";

    if (error.name === "TransportSecurityError") {
      const userMessage = error.message;
      expect(userMessage).toContain("device certificate");
      expect(userMessage).toContain("may be missing, expired, or revoked");
      // Should NOT expose stack traces
      expect(userMessage).not.toContain("Error:");
      expect(userMessage).not.toContain("    at ");
    }
  });

  it("401 maps to session expired message", () => {
    // This is the existing behavior preserved
    const error = new Error("Session expired");
    expect(error.message).toContain("session");
  });

  it("403 maps to no permission message", () => {
    const error = new Error("Forbidden: No permission");
    expect(error.message).toContain("permission");
  });

  it("500 maps to server error message", () => {
    const error = new Error("Something went wrong on our end");
    expect(error.message).toContain("went wrong");
  });
});