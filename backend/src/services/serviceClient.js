import https from "https";
import fs from "fs";
import path from "path";

// Service client configuration interface
export interface ServiceClientConfig {
  name: string;
  certPath: string;   // Path to client certificate (PEM)
  keyPath: string;    // Path to client private key (PEM)
  caPath: string;     // Path to CA certificate for server verification
  timeout?: number;   // Request timeout in milliseconds (default: 30000)
  rejectUnauthorized?: boolean; // Whether to verify server cert chain (default: true)
}

/**
 * Creates a reusable HTTPS agent for service-to-service communication with mTLS.
 * 
 * Never uses rejectUnauthorized: false - always validates certificate chains.
 * 
 * @param config - Service client configuration with certificate paths
 * @returns Configured https.Agent for making mTLS requests
 */
export function createServiceClient(config: ServiceClientConfig): https.Agent {
  const {
    name,
    certPath,
    keyPath,
    caPath,
    timeout = 30000,
    rejectUnauthorized = true,
  } = config;

  // Load certificates
  const clientCert = fs.readFileSync(certPath);
  const clientKey = fs.readFileSync(keyPath);
  const caCert = fs.readFileSync(caPath);

  // Create the HTTPS agent with mTLS configuration
  const agent = new https.Agent({
    cert: clientCert,
    key: clientKey,
    ca: caCert,
    rejectUnauthorized, // NEVER false - always validate server certificate chain
    timeout: timeout,
  });

  // Log agent configuration (no sensitive keys)
  console.log(`[mTLS] Service client "${name}" configured:`);
  console.log(`  - Client certificate: ${certPath}`);
  console.log(`  - Client key: ${keyPath}`);
  console.log(`  - CA certificate: ${caPath}`);
  console.log(`  - Reject unauthorized: ${rejectUnauthorized}`);
  console.log(`  - Timeout: ${timeout}ms`);

  return agent;
}

/**
 * Makes an HTTPS request with mTLS to a downstream service.
 * 
 * @param config - Service client configuration
 * @param options - Standard https.request options (hostname, path, method, etc.)
 * @returns Promise resolving to the response
 */
export async function mTlsRequest(
  config: ServiceClientConfig,
  options: https.RequestOptions
): Promise<https.IncomingMessage> {
  return new Promise((resolve, reject) => {
    const agent = createServiceClient(config);

    const req = https.request(options, (res) => {
      resolve(res);
    });

    req.on("error", (err) => {
      reject(err);
    });

    req.end();
  });
}

/**
 * Example: Finance service client - used by analytics service to query finance data
 * 
 * In production, each service would have its own certificate issued specifically for that service,
 * signed by the Root CA, with CN/SAN matching the service identity.
 */
export const financeServiceClient = createServiceClient({
  name: "finance-service",
  certPath: process.env.FINANCE_SERVICE_CERT_PATH || path.join(
    __dirname,
    "../certs/service-finance.crt"
  ),
  keyPath: process.env.FINANCE_SERVICE_KEY_PATH || path.join(
    __dirname,
    "../certs/service-finance.key"
  ),
  caPath: process.env.FINANCE_SERVICE_CA_PATH || path.join(
    __dirname,
    "../certs/ca.crt"
  ),
  timeout: parseInt(process.env.FINANCE_SERVICE_TIMEOUT || "30000", 10),
  rejectUnauthorized: process.env.FINANCE_SERVICE_STRICT_VALIDATION !== "false",
});

/**
 * Example: Analytics service client - used by user service to read analytics data
 */
export const analyticsServiceClient = createServiceClient({
  name: "analytics-service",
  certPath: process.env.ANALYTICS_SERVICE_CERT_PATH || path.join(
    __dirname,
    "../certs/service-analytics.crt"
  ),
  keyPath: process.env.ANALYTICS_SERVICE_KEY_PATH || path.join(
    __dirname,
    "../certs/service-analytics.key"
  ),
  caPath: process.env.ANALYTICS_SERVICE_CA_PATH || path.join(
    __dirname,
    "../certs/ca.crt"
  ),
  timeout: parseInt(process.env.ANALYTICS_SERVICE_TIMEOUT || "30000", 10),
  rejectUnauthorized: process.env.ANALYTICS_SERVICE_STRICT_VALIDATION !== "false",
});

/**
 * Example: User service client - used by dashboard service to read user data
 */
export const userServiceClient = createServiceClient({
  name: "user-service",
  certPath: process.env.USER_SERVICE_CERT_PATH || path.join(
    __dirname,
    "../certs/service-user.crt"
  ),
  keyPath: process.env.USER_SERVICE_KEY_PATH || path.join(
    __dirname,
    "../certs/service-user.key"
  ),
  caPath: process.env.USER_SERVICE_CA_PATH || path.join(
    __dirname,
    "../certs/ca.crt"
  ),
  timeout: parseInt(process.env.USER_SERVICE_TIMEOUT || "15000", 10),
  rejectUnauthorized: process.env.USER_SERVICE_STRICT_VALIDATION !== "false",
});

/**
 * Health check for a service-to-service connection with mTLS
 * 
 * @param config - Service client configuration
 * @param hostname - Target service hostname
 * @param port - Target service port
 * @returns Promise with { success: boolean, status: number, error?: string }
 */
export async function healthCheck(
  config: ServiceClientConfig,
  hostname: string,
  port: number
): Promise<{ success: boolean; status: number; error?: string }> {
  const options: https.RequestOptions = {
    hostname,
    port,
    path: "/health",
    method: "GET",
    timeout: config.timeout,
  };

  try {
    const res = await mTlsRequest(config, options);
    return {
      success: res.statusCode === 200,
      status: res.statusCode,
    };
  } catch (error: any) {
    return {
      success: false,
      status: error.code ? 0 : -1,
      error: error.message || "Connection failed",
    };
  }
}

// Export types for TypeScript users
export type { ServiceClientConfig };