const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const certsDir = path.join(__dirname, "backend", "certs");

// Create certs directory if it doesn't exist
if (!fs.existsSync(certsDir)) {
  fs.mkdirSync(certsDir, { recursive: true });
  console.log(`Created certs directory: ${certsDir}`);
}

// ============================================================
// 1. Generate Root CA Key Pair (Sync)
// ============================================================
console.log("Generating Root CA Key Pair...");

const caKeyPair = crypto.generateKeyPairSync("rsa", {
  modulusLength: 2048,
  publicKeyEncoding: {
    type: "spki",
    format: "pem",
  },
  privateKeyEncoding: {
    type: "pkcs8",
    format: "pem",
  },
});

// Root CA self-signed certificate (valid for 10 years)
const caSubject = { C: "US", ST: "State", L: "City", O: "Finance Data Processing", CN: "Finance Root CA" };

const caCertificate = crypto.createCertificate({
  subject: caSubject,
  issuer: caSubject,
  key: caKeyPair.privateKey,
  saltLength: 0,
});

fs.writeFileSync(
  path.join(certsDir, "ca.key"),
  caKeyPair.privateKey.export({ type: "pkcs8", format: "pem" })
);
fs.writeFileSync(
  path.join(certsDir, "ca.crt"),
  caCertificate.export({ type: "pem", format: "pem" })
);

console.log("✓ Root CA generated:");
console.log("  - ca.key");
console.log("  - ca.crt");

// ============================================================
// 2. Generate Server Key Pair
// ============================================================
console.log("\nGenerating Server Key Pair...");

const serverKeyPair = crypto.generateKeyPairSync("rsa", {
  modulusLength: 2048,
  publicKeyEncoding: {
    type: "spki",
    format: "pem",
  },
  privateKeyEncoding: {
    type: "pkcs8",
    format: "pem",
  },
};

// Server certificate signed by CA
const serverSubject = { CN: "finance-api.local" };

const serverCertificate = crypto.createCertificate({
  subject: serverSubject,
  issuer: caSubject,
  key: serverKeyPair.privateKey,
  saltLength: 0,
});

// Add SAN for localhost and 127.0.0.1
const sanExtension = crypto.createExtension({
  id: "subjectAltName",
  critical: false,
  buffer: Buffer.from(
    'DNS:finance-api.local,DNS:localhost,IP:127.0.0.1',
    "utf-8"
  ),
});

serverCertificate.addExtension(sanExtension);

fs.writeFileSync(
  path.join(certsDir, "server.key"),
  serverKeyPair.privateKey.export({ type: "pkcs8", format: "pem" })
);
fs.writeFileSync(
  path.join(certsDir, "server.crt"),
  serverCertificate.export({ type: "pem", format: "pem" })
);

console.log("✓ Server Certificate generated:");
console.log("  - server.key");
console.log("  - server.crt (SAN: finance-api.local, localhost, 127.0.0.1)");

// ============================================================
// 3. Generate Client Key Pair
// ============================================================
console.log("\nGenerating Client Key Pair...");

const clientKeyPair = crypto.generateKeyPairSync("rsa", {
  modulusLength: 2048,
  publicKeyEncoding: {
    type: "spki",
    format: "pem",
  },
  privateKeyEncoding: {
    type: "pkcs8",
    format: "pem",
  },
};

// Client certificate signed by CA
const clientSubject = { CN: "finance-browser-client" };

const clientCertificate = crypto.createCertificate({
  subject: clientSubject,
  issuer: caSubject,
  key: clientKeyPair.privateKey,
  saltLength: 0,
});

fs.writeFileSync(
  path.join(certsDir, "client.key"),
  clientKeyPair.privateKey.export({ type: "pkcs8", format: "pem" })
);
fs.writeFileSync(
  path.join(certsDir, "client.crt"),
  clientCertificate.export({ type: "pem", format: "pem" })
);

console.log("✓ Client Certificate generated:");
console.log("  - client.key");
console.log("  - client.crt (CN: finance-browser-client)");

// ============================================================
// 4. Generate CRL (Certificate Revocation List)
// ============================================================
console.log("\nGenerating CRL...");

const crl = crypto.createCRL({
  key: caKeyPair.privateKey,
  issuer: caCertificate,
});

fs.writeFileSync(
  path.join(certsDir, "crl.pem"),
  crl.export({ type: "pem", format: "pem" })
);

console.log("✓ CRL generated:");
console.log("  - crl.pem");

// ============================================================
// 5. Summary
// ============================================================
console.log("\n=== Certificate Generation Summary ===");
console.log(`Certs directory: ${certsDir}`);
console.log("\nFiles created:");
const files = fs.readdirSync(certsDir);
files.forEach((f) => console.log(`  - ${f}`));

console.log("\n=== Next Steps ===");
console.log("1. Update backend/.env if needed to point to cert paths");
console.log("2. Run: node backend/server.js");
console.log("3. Import ca.crt into your browser for mTLS trust");
console.log("4. Use client.crt + client.key for browser mTLS testing");