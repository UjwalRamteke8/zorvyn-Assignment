import { Navigate, Route, Routes, useNavigate, useEffect, useState } from "react-router-dom";
import { useEffect as useHookEffect } from "react";

import { DesignSystemPage } from "@/pages/DesignSystemPage";
import { SecureConnectionHelpPage } from "@/pages/SecureConnectionHelpPage";
import { useSecureConnection } from "@/lib/connectionCheck";
import { SecureConnectionBanner } from "@/components/common/SecureConnectionBanner";

export function App() {
  const navigate = useNavigate();
  const { status, check } = useSecureConnection(
    import.meta.env.VITE_API_BASE_URL || "https://api.example.com/api",
    import.meta.env.VITE_HEALTH_PATH
      ? (import.meta.env.VITE_HEALTH_PATH as string)
      : "/health",
  );

  // Initial check: run immediately and wait for result
  useHookEffect(() => {
    check();
  }, []);

  useHookEffect(() => {
    // After the initial check completes, decide where to go
    if (status === "ok") {
      navigate("/design-system", { replace: true });
    } else if (status === "blocked" || status === "unreachable") {
      navigate("/login", { replace: true });
    }
  }, [status, navigate]);

  // If still checking, show a quick loading screen then decide
  useHookEffect(() => {
    const timer = setTimeout(() => {
      if (status === "ok") {
        navigate("/design-system", { replace: true });
      } else if (status === "blocked" || status === "unreachable") {
        navigate("/login", { replace: true });
      }
    }, 3000);
    return () => clearTimeout(timer);
  }, [status, navigate]);

  return (
    <Routes>
      <Route path="/design-system" element={<DesignSystemPage />} />

      <Route path="/secure-connection-help" element={<SecureConnectionHelpPage />} />

      <Route
        path="/login"
        element={
          status === "ok"
            ? (
              // If check passed but user went to login somehow, go to design system
              <Navigate to="/design-system" replace={true} />
            )
            : status === "checking"
            ? (
              <div className="min-h-screen flex items-center justify-center p-4">
                <p className="text-muted-foreground">Loading...</p>
              </div>
            )
            : (
              <div className="min-h-screen flex flex-col items-center justify-center p-4">
                <SecureConnectionBanner
                  isConnected={status === "ok"}
                  onRetry={check}
                />
                {status === "blocked" && (
                  <p className="mt-2 text-sm text-error text-center">
                    Your device certificate may be missing, expired, or revoked.
                  </p>
                )}
                {status === "unreachable" && (
                  <p className="mt-2 text-sm text-error text-center">
                    Unable to reach the server. Please check your network.
                  </p>
                )}
                <Button
                  variant="secondary"
                  onClick={() => navigate("/secure-connection-help", { replace: true })}
                  className="mt-4"
                >
                  Connection Help
                </Button>
              </div>
            )
        }
      />
    </Routes>
  );
}