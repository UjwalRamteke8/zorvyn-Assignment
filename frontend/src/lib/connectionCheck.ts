import { useState, useEffect, useCallback } from "react";

export type SecureConnectionStatus = "checking" | "ok" | "blocked" | "unreachable";

const DEFAULT_HEALTH_PATH = "/health";

function isTransportSecurityError(
  error: unknown,
): error is { name: "TransportSecurityError" } {
  return typeof error === "object" && error !== null && (error as any).name === "TransportSecurityError";
}

export async function connectionCheck(
  baseUrl: string,
  healthPath?: string,
): Promise<SecureConnectionStatus> {
  const path = healthPath || DEFAULT_HEALTH_PATH;
  const url = new URL(path, baseUrl).toString();

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);

    const response = await fetch(url, {
      method: "GET",
      signal: controller.signal,
      credentials: "include",
    });

    clearTimeout(timeoutId);

    if (response.ok) {
      return "ok";
    }

    if (response.status === 401) {
      return "blocked";
    }

    if (response.status >= 500) {
      return "unreachable";
    }

    return "blocked";
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      return "unreachable";
    }

    return "unreachable";
  }
}

export function useSecureConnection(
  baseUrl: string,
  healthPath?: string,
  checkIntervalMs = 15000,
) {
  const [status, setStatus] = useState<SecureConnectionStatus>("checking");
  const [lastError, setLastError] = useState<Error | null>(null);

  const healthPathValue = healthPath || DEFAULT_HEALTH_PATH;

  const check = useCallback(async () => {
    setStatus("checking");
    try {
      const result = await connectionCheck(baseUrl, healthPathValue);
      setStatus(result);
      setLastError(null);
    } catch (error) {
      if (isTransportSecurityError(error)) {
        setStatus("blocked");
        setLastError(error);
      } else {
        setStatus("unreachable");
        setLastError(
          error instanceof Error ? error : new Error(String(error)),
        );
      }
    }
  }, [baseUrl, healthPathValue]);

  useEffect(() => {
    check();

    const interval = setInterval(check, checkIntervalMs);

    return () => clearInterval(interval);
  }, [check]);

  return { status, check };
}

export { connectionCheck };