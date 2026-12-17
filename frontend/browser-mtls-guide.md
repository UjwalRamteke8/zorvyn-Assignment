# Browser mTLS Setup Guide

## Overview

This project uses **reverse proxy mTLS** architecture for browser-based mutual TLS. 

**Key Point**: JavaScript `fetch()` cannot attach client private keys. The browser handles client certificate selection during the OS-level TLS handshake, mediated by the reverse proxy.

## Architecture Diagram

```
┌────────────────────┐          ┌────────────────────┐
│   User's Browser   │  HTTPS   │   nginx Reverse    │
│  (Chrome/Firefox)  │ ───────► │  Proxy (mTLS Term) │
┌────────────────────┐          └────────────────────┘
│ 1. Root CA trusted │          │ 2. Client cert     │
│    (installed once)│          │    presented at    │
│ 3. Select client   │          │    TLS handshake   │
│    cert per session│          │ 3. Proxy forwards  │
│ 4. Session to      │          │    to Node.js      │
│    backend API     │          │    backend (HTTPS)│
└────────────────────┘          └────────────────────┘
                                   ▲
                                   │ 4. Node.js verifies
                                      cert chain + JWT + RBAC
```

## Development: Browser Certificate Installation

### Step 1: Install Root CA Certificate

**Windows (Chrome/Edge):**
1. Open `certmgr.msc` (Certificates Manager)
2. Right-click "Trusted Root Certification Authorities" → All Tasks → Import
3. Select `backend/certs/ca.crt`
4. Click "Place all certificates in the following store" → Browse → "Trusted Root Certification Authorities"
5. Click OK/Finish

**Windows (Firefox):**
1. Open Firefox → Settings → Privacy & Security → Certificates → View Certificates
2. Authorities tab → Import
3. Select `backend/certs/ca.crt`
4. Check "Trust this CA to identify websites" → OK

**macOS:**
1. Double-click `backend/certs/ca.crt`
2. Keychain Access opens → Select "System" as keychain
3. Right-click the cert → Get Info → "When trusted by basic X.509 trust settings" → Always Trust
4. Close Keychain Access

### Step 2: Run the Development Server

```bash
# From the project root
cd Finance-Data-Processing-and-Access-Control
npm run dev  # Vite dev server (port 5173)
# OR
cd backend
node server.js  # HTTPS server (port 5000)
```

### Step 3: Select Client Certificate per Session

When you access `https://localhost:5000/api/...` (or the nginx proxy URL):

**Chrome/Edge:**
1. The browser will show a certificate selection dialog
2. Choose the "Finance Browser Client" certificate (client.crt)
3. If prompted for a password, use the client key password (or leave empty if unencrypted)
4. The page will load with mTLS established

**Firefox:**
1. Certificate selection may happen automatically or via a dialog
2. Ensure the client certificate is selected for the finance-api connection

## Production: Certificate Provisioning

### Managed PKI (Recommended)

For production, use a managed PKI solution:

| Service | Feature | Cost |
|---------|---------|------|
| **AWS ACM Private CA** | Private Certificate Authority within AWS | Pay per CA + cert |
| **HashiCorp Vault** | Full PKI with lease/renewal functionality | Open source / hosted |
| **DigiCert / Sectigo** | Commercial CA with browser trust | Annual subscription |

### Browser Certificate Distribution

1. **Enterprise Environment**: Deploy Root CA via GPO (Group Policy) or MDM
2. **Client Certificates**: Issue per-user or per-service certificates
3. **Trust Chain**: Browser trusts Root CA → trusts issued client certs
4. **Revocation**: Use CRL or OCSP for revocation checking

### nginx Production Configuration Snippet

```nginx
# Trust CA issued by your managed PKI
ssl_client_certificate /etc/nginx/ssl/ca.crt;
ssl_verify_client on;
ssl_verify_client_depth 2;

# Optional: CRL checking
# ssl_crl /etc/nginx/ssl/crl.pem;

# Pass client cert info to backend
location /api/ {
    proxy_set_header X-Client-Cert-Subject $ssl_client_s_dn;
    proxy_set_header X-Client-Cert-Fingerprint $ssl_client_fingerprint;
    proxy_set_header X-Client-Cert-Issuer $ssl_client_s_issuer;
    proxy_pass http://backend:5000;
}
```

## Frontend Configuration

### Update `.env.example` with HTTPS URL

The frontend already uses `import.meta.env.VITE_API_BASE_URL`. Update it to use HTTPS:

```env
# frontend/.env.example
VITE_API_BASE_URL=https://api.finance.example.com/api  # HTTPS (with nginx mTLS)
# OR for development:
# VITE_API_BASE_URL=https://localhost:5000/api  # Direct HTTPS with mTLS
```

### Frontend API Client (No Changes Needed)

The existing `frontend/src/api/client.ts` handles authentication via:
- Bearer JWT tokens (from Firebase)
- No client private keys embedded
- Axios interceptors for token management

**The frontend remains unchanged** - it connects to the HTTPS API endpoint, and the nginx proxy handles mTLS.

## mTLS + Firebase + RBAC Sequence (Browser)

```
Browser Action
    │
    ├─ User selects client certificate in browser TLS dialog
    │
    ├─ TLS handshake with client cert → nginx verifies cert chain
    │   │
    │   ├─ Cert valid → nginx adds X-Client-Cert-* headers
    │   └─ Cert invalid → 401, request rejected
    │
    ├─ HTTPS request to nginx → nginx → Node.js backend
    │
    ├─ Node.js mTLS middleware checks req.clientCertificate
    │   │
    │   ├─ Valid cert → continue to JWT verification
    │   └─ No/invalid cert → 401 "Missing client certificate"
    │
    ├─ JWT verification (Firebase ID token or local JWT)
    │   │
    │   ├─ Valid token → proceed to RBAC
    │   └─ Invalid/expired → 401
    │
    ├─ RBAC authorization (authorizeRoles middleware)
    │   │
    │   ├─ Correct role → 200 OK
    │   └─ Wrong role → 403
    │
    └─ API response returned to browser
```

## Troubleshooting

### Common Issues

| Problem | Cause | Fix |
|---------|-------|-----|
| "Missing client certificate" | Browser not showing cert selection | Ensure Root CA is trusted in browser |
| "Certificate chain not trusted" | Root CA not trusted | Import `ca.crt` as trusted root certificate |
| "Certificate has expired" | Cert past `notAfter` date | Renew certificates (valid for 1 year in dev) |
| "Forbidden: Insufficient permissions" | Wrong RBAC role | Ensure user role matches route requirements |
| "Network error (net::ERR_CERT_AUTHORITY_INVALID)" | Root CA not trusted system-wide | Install cert in OS certificate store, not just browser |
| Frontend shows mixed content warning | HTTP resources on HTTPS page | Ensure all API calls use `https://` |

### Certificate Rotation

To rotate certificates without downtime:

1. **New CA**: Issue new Root CA certificate
2. **New Server Cert**: Deploy new server certificate to nginx
3. **New Client Certs**: Issue new client certificates to users/browsers
4. **Update Trust**: Update browser trust to new Root CA
5. **Revoke Old**: Old certs remain valid until expiration, then retire
6. **Zero Downtime**: Old and new certs can coexist during transition period

## Security Notes

✅ **Never** bundle client private keys in Vite assets or frontend bundle  
✅ **Never** store private keys in `localStorage`, `sessionStorage`, or frontend env vars  
✅ **Do** install Root CA in browser once (persistent trust)  
✅ **Do** select client certificate per session in browser TLS dialog  
✅ **Do** use nginx reverse proxy to handle mTLS complexity  
✅ **Do** keep Firebase/JWT authentication as the user identity layer  
✅ **Do** log certificate fingerprints (not private keys) in audit logs  