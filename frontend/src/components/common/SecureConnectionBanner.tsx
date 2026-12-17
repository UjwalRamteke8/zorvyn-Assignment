import { X, ShieldCheck, ShieldXmark, RefreshCw } from "lucide-react";

import { Button } from "../ui/button";
import { cn } from "../../lib/utils";

export interface SecureConnectionBannerProps {
  isConnected: boolean;
  onRetry: () => void;
}

export function SecureConnectionBanner({
  isConnected,
  onRetry,
}: SecureConnectionBannerProps) {
  if (isConnected) {
    return null;
  }

  return (
    <div
      className={cn(
        "fixed top-0 left-0 right-0 z-50 bg-error/90 text-error-foreground border-y border-error/40",
        "backdrop-blur-md min-h-[60px] flex items-center justify-center pointer-events-auto",
      )}
    >
      <div className="flex items-center gap-3 w-full max-w-2xl px-4 text-center">
        <ShieldXmark className="h-5 w-5" aria-hidden="true" />
        <div>
          <p className="font-medium text-sm leading-none">
            Secure connection could not be established
          </p>
          <p className="text-[11px] opacity-90">
            Your device certificate may be missing, expired, or revoked.
          </p>
        </div>
      </div>
      <Button
        variant="outline"
        size="sm"
        onClick={onRetry}
        className="mt-2 justify-center w-full"
        title="Retry connection"
      >
        <RefreshCw className="h-3.5 w-3.5 mr-2" />
        Retry connection
      </Button>
    </div>
  );
}