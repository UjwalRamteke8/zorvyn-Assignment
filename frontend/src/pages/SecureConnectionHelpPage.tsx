import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import { useSecureConnection } from "../../lib/connectionCheck";
import { SecureConnectionBanner } from "@/components/common/SecureConnectionBanner";

import { X, ShieldCheck, ShieldXmark, RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function SecureConnectionHelpPage() {
  const location = useLocation();
  const navigate = useNavigate();

  const { status, check } = useSecureConnection(
    import.meta.env.VITE_API_BASE_URL || "https://api.example.com/api",
    import.meta.env.VITE_HEALTH_PATH ? import.meta.env.VITE_HEALTH_PATH as string : "/health",
  );

  useEffect(() => {
    check();
  }, [check]);

  const handleRetry = async () => {
    check();
    // After retry, if still blocked, stay on this page
  };

  if (status === "ok") {
    return null;
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="flex h-full flex-col items-center justify-center px-4 py-8">

        <div className="w-full max-w-xl space-y-6">
          <ShieldXmark className="h-12 w-12 text-error mx-auto mb-4" aria-hidden="true" />

          <h2 className="font-semibold text-2xl tracking-tight text-center">
            Secure Connection Required
          </h2>

          <p className="text-muted-foreground text-center">
            The app requires a client certificate to connect to the backend API.
            This certificate is provided by your administrator and is used for
            mutual TLS (mTLS) authentication.
          </p>

          <SecureConnectionBanner
            isConnected={status === "ok"}
            onRetry={handleRetry}
          />

          {status === "blocked" && (
            <div>
              <h3 className="font-medium">Certificate not found or invalid</h3>
              <p className="text-muted-foreground">
                The browser did not present a valid client certificate during the
                TLS handshake. This can happen if:
              </p>
              <ul className="list-disc list-inside text-left max-w-md mx-auto space-y-1">
                <li>
                  The client certificate has not been installed in your browser
                </li>
                <li>
                  The certificate has expired or been revoked
                </li>
                <li>
                  The root CA is not trusted in your browser
                </li>
              </ul>
            </div>
          )}

          {status === "unreachable" && (
            <div>
              <h3 className="font-medium">Unable to reach the server</h3>
              <p className="text-muted-foreground">
                The health check could not connect to the API endpoint. Please
                verify the network connection and that the backend server is
                running.
              </p>
            </div>
          )}

          <Button
            variant="primary"
            onClick={() => navigate("/login", { replace: true })}
            className="mt-4 w-full"
          >
            Go to Login
          </Button>
        </div>
      </div>
    </div>
  );
}