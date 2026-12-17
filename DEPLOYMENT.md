# Deployment and DevSecOps Guide

## Overview

This document provides the deployment configuration, security checklist, and operational procedures for the mTLS-enhanced Finance Data Processing and Access Control system.

## 1. Development HTTPS Setup

### Prerequisites

- Root CA certificate installed in browser (`backend/certs/ca.crt`)
- Server certificate (`backend/certs/server.crt`)
- Server private key (`backend/certs/server.key`)
- Client certificate (`backend/certs/client.crt`) - for browser mTLS testing
- Client private key (`backend/certs/client.key`)
- CRL file (`backend/certs/crl.pem`) - for revocation checking

### Start the Server

```bash
# From the backend directory
cd backend
node server.js
```

### Expected Output

```
[dotenv@17.3.1] injecting env (12) from .env -- tip: 🛡️ auth for agents: https://vestauth.com
Firebase Admin SDK Initialized Successfully
🔒 Secure HTTPS Server running on port 5000
🔐 mTLS enforcement active - client certificates required
📜 CA trust: ./certs/ca.crt
```

### Access the Application

- **HTTP (no mTLS)**: `https://localhost:5000/api/auth/me` - works without client cert (development mode)
- **HTTPS with mTLS**: `https://localhost:5000/api/dashboard/summary` - requires valid client certificate
- **Import ca.crt** in your browser to trust the Root CA
- **Select client.crt+client.key** when browser prompts for certificate

### Change mTLS Enforcement

To switch from development to production mode:

1. Edit `backend/server.js`
2. Change `app.use(mtlsOptional)` to `app.use(mtlsRequired)`
3. Restart the server

### Development Certificate Rotation

To rotate development certificates:

```bash
# Re-run the certificate generation script
python gen-certs.py

# Restart the server
node backend/server.js
```

### Browser Certificate Management (Development)

1. **Install Root CA once**: `certmgr.msc` → Trusted Root Certification Authorities → Import `backend/certs/ca.crt`
2. **Select client cert per session**: When accessing HTTPS URLs, browser will prompt for client certificate
3. **Test certificates**: `backend/certs/client.crt` + `backend/certs/client.key`
4. **Revoke test cert**: Delete `client.crt`/`client.key` and regenerate with `python gen-certs.py`

## 2. Production TLS Architecture

### Managed PKI (Recommended)

For production deployments, use a managed PKI solution instead of self-signed certificates:

| Option | Provider | Key Features | Cost |
|--------|----------|--------------|------|
| **AWS ACM Private CA** | Amazon Web Services | Private CA within AWS, integrated with ACM, automatic renewal | Pay per CA + cert issuance |
| **HashiCorp Vault** | Self-hosted or Cloud | Full PKI with lease/renewal, CRL/OCSP, dynamic certs | Open source / Vault pricing |
| **DigiCert / Sectigo** | Commercial CA | Browser-trusted certificates, insurance, warranty | Annual subscription |

### Production Certificate Paths

Update `backend/.env` with production paths:

```env
# Production: Point to your managed PKI deployed certificates
MTLS_CA_CERT_PATH=/etc/pki/ca.crt
MTLS_SERVER_CERT_PATH=/etc/pki/server.crt
MTLS_SERVER_KEY_PATH=/etc/pki/server.key
MTLS_CLIENT_CERT_PATH=/etc/pki/client.crt
MTLS_CRL_PATH=/etc/pki/crl.pem
```

### nginx Reverse Proxy Production Configuration

```nginx
# mTLS Termination
ssl_client_certificate /etc/nginx/ssl/ca.crt;
ssl_verify_client on;
ssl_verify_client_depth 2;
# Optional: ssl_crl /etc/nginx/ssl/crl.pem;

# Server TLS (provided by ACM or CA)
ssl_certificate /etc/nginx/ssl/server.crt;
ssl_certificate_key /etc/nginx/ssl/server.key;

# Pass client cert info to backend
location /api/ {
    proxy_set_header X-Client-Cert-Subject $ssl_client_s_dn;
    proxy_set_header X-Client-Cert-Fingerprint $ssl_client_fingerprint;
    proxy_set_header X-Client-Cert-Issuer $ssl_client_s_issuer;
    proxy_pass http://backend:5000;
}

# Health check (no mTLS required)
location /health {
    proxy_pass http://backend:5000;
}
```

### Production Certificate Lifecycle

#### Certificate Issuance

1. **Order new certificates** from your PKI provider
2. **Validate domain ownership** (for end-entity certs)
3. **Receive certificates**: CA cert, server cert, client certs
4. **Store securely**: Hardware Security Module (HSM) or encrypted file storage

#### Certificate Validation (on every request)

1. **Chain validation**: Verify client cert chain leads to trusted CA
2. **Expiration check**: Ensure `notBefore <= now <= notAfter`
3. **Identity verification**: Match CN/SAN against expected service identity
4. **Revocation check**: Consult CRL or OCSP responder
5. **Fail closed**: If any check fails → reject connection (401)

#### Certificate Renewal

##### Automated Renewal (ACM Private CA, Vault)

1. **Set up renewal leases** before expiration
2. **Automatic issuance**: New certificates generated before old ones expire
3. **No downtime**: Old and new certs coexist during transition
4. **Update trust stores**: Browser/OS trusts updated automatically

##### Manual Renewal

1. **Monitor expiration**: Alert at 7 days, 3 days, 24 hours before expiry
2. **Issue new certificates** before old ones expire
3. **Deploy new certificates** to all endpoints
4. **Revoke old certificates** via CRL/OCSP
5. **Restart services** gracefully
6. **Monitor for issues** during transition

#### Certificate Revocation

##### CRL (Certificate Revocation List)

- **File-based**: `crl.pem` containing revoked serial numbers
- **Checked**: On each request (or cached for performance)
- **Updated**: When certificates are revoked
- **Pros**: Simple, file-based, works offline
- **Cons**: Stale data until next CRL download, doesn't support real-time revocation

##### OCSP (Online Certificate Status Protocol)

- **Real-time**: Query OCSP responder for certificate status
- **Pros**: Real-time revocation, smaller response files
- **Cons**: Requires always-on responder, network dependency

##### Hybrid Approach

- **CRL** for batch revocation (e.g., key compromise discovery)
- **OCSP** for individual certificate revocation
- **OCSP Stapling**: Server provides OCSP response to avoid client queries

### 3. Reverse Proxy Configuration

If using nginx as TLS termination point:

```bash
# Install nginx
# Ubuntu: sudo apt-get install nginx
# RHEL: sudo yum install nginx

# Place certificates
sudo cp backend/certs/ca.crt /etc/nginx/ssl/ca.crt
sudo cp backend/certs/server.crt /etc/nginx/ssl/server.crt
sudo cp backend/certs/server.key /etc/nginx/ssl/server.key
sudo cp backend/certs/client.crt /etc/nginx/ssl/client.crt  # optional, for client auth
sudo cp backend/certs/client.key /etc/nginx/ssl/client.key  # optional
sudo cp backend/certs/crl.pem /etc/nginx/ssl/crl.pem  # optional

# Configure nginx (see above for full config)
sudo ln -s /etc/nginx/sites-available/finance-mtls /etc/nginx/sites-enabled/finance-mtls
sudo nginx -t  # Verify configuration
sudo systemctl reload nginx
```

### 4. Environment Variable Documentation

#### Backend `.env` File

```env
# ============================================================
# Server Configuration
# ============================================================
PORT=5000
NODE_ENV=development  # Set to "production" for prod deployments

# ============================================================
# Database
# ============================================================
MONGO_URI=mongodb+srv://adminUjwal:Ujwal873900@zorvyncluster.lhtgvmv.mongodb.net/

# ============================================================
# JWT Authentication
# ============================================================
JWT_SECRET=0604f3116550b53f0cb46ed0508f27170317359e7abec992a9fcbfe1678b7f55
JWT_EXPIRES_IN=7d

# ============================================================
# Firebase Configuration
# ============================================================
FIREBASE_PROJECT_ID=finance-data-processing
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-fbsvc@finance-data-processing.iam.gserviceaccount.com
FIREBASE_PRIVATE_KEY=-----BEGIN PRIVATE KEY-----\nMIIEvgIBADANBgkqhkiG9w0BAQEFAASCBKgwggSkAgEAAoIBAQCzzl2Fj6xs4ctL...\n-----END PRIVATE KEY-----

# ============================================================
# mTLS Configuration
# ============================================================
# Development: Paths relative to backend directory
MTLS_CA_CERT_PATH=./certs/ca.crt
MTLS_SERVER_CERT_PATH=./certs/server.crt
MTLS_SERVER_KEY_PATH=./certs/server.key
MTLS_CLIENT_CERT_PATH=./certs/client.crt

# Production: Point to your managed PKI deployed certificates
# MTLS_CA_CERT_PATH=/etc/pki/ca.crt
# MTLS_SERVER_CERT_PATH=/etc/pki/server.crt
# MTLS_SERVER_KEY_PATH=/etc/pki/server.key

# CRL Revocation List (production)
# MTLS_CRL_PATH=/etc/pki/crl.pem

# ============================================================
# Optional Service mTLS Configurations
# ============================================================
# Finance service mTLS
# FINANCE_SERVICE_CERT_PATH=/path/to/service-finance.crt
# FINANCE_SERVICE_KEY_PATH=/path/to/service-finance.key
# FINANCE_SERVICE_CA_PATH=/path/to/ca.crt

# Analytics service mTLS
# ANALYTICS_SERVICE_CERT_PATH=/path/to/service-analytics.crt
# ANALYTICS_SERVICE_KEY_PATH=/path/to/service-analytics.key

# User service mTLS
# USER_SERVICE_CERT_PATH=/path/to/service-user.crt
# USER_SERVICE_KEY_PATH=/path/to/service-user.key
```

#### Frontend `.env.example`

```env
# API Base URL (HTTPS with nginx mTLS termination)
VITE_API_BASE_URL=https://api.finance.example.com/api

# Firebase Configuration (from Firebase Console)
VITE_FIREBASE_API_KEY=your_firebase_api_key
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_APP_ID=1:000000000000:web:0000000000000000000000

# Development mode flag
VITE_USE_MOCKS=true
```

### 5. Health Checks

#### Endpoint: `GET /health`

```bash
curl -s https://localhost:5000/health
# Expected: {"status":"ok"} or similar health response
```

#### Endpoint: `GET /health/mtls`

```bash
# Test mTLS capability
curl -s --cert certs/client.crt --key certs/client.key --cacert certs/ca.crt https://localhost:5000/health/mtls
# Expected: mTLS status and certificate info
```

#### Health Check Implementation (add to server.js)

```javascript
// Add to your route definitions
app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    mTLS: {
      enforced: process.env.NODE_ENV === "production" ? "mtlsRequired" : "mtlsOptional",
      caPath: process.env.MTLS_CA_CERT_PATH,
    },
    firebase: {
      initialized: true,
    },
  });
});
```

#### Kubernetes Liveness Probe

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: finance-backend
spec:
  containers:
  - name: node-server
    image: your-node-image
    ports:
    - containerPort: 5000
    env:
    - name: NODE_ENV
      value: "production"
    - name: MTLS_CA_CERT_PATH
      value: "/etc/pki/ca.crt"
    - name: MTLS_SERVER_CERT_PATH
      value: "/etc/pki/server.crt"
    - name: MTLS_SERVER_KEY_PATH
      value: "/etc/pki/server.key"
    livenessProbe:
      httpGet:
        path: /health
        port: 5000
      initialDelaySeconds: 30
      periodSeconds: 10
    readinessProbe:
      httpGet:
        path: /health/mtls
        port: 5000
      initialDelaySeconds: 10
      periodSeconds: 5
```

### 6. Logging Configuration

#### Audit Log Structure

Each audit log entry is a single line of JSON appended to `logs/authentication.log`:

```json
{"timestamp":"2024-01-15T10:30:45.123Z","requestId":"c1af8e5d","eventType":"authentication_success","certificateFingerprint":"a1b2c3d4...","certificateSubject":"CN=finance-browser-client","certificateIssuer":"CN=Finance Root CA","certificateValid":true,"jwtValid":true,"userIdentity":"user-123","userRole":"Admin","endpoint":"/api/dashboard/summary","httpMethod":"GET","httpStatus":200,"authResult":"accepted","failureReason":null,"additionalData":{"content-length":"0","user-agent":"Mozilla/5.0..."}}}
```

#### Log Rotation

```bash
# Daily rotation (add to cron or systemd timer)
0 0 * * * /usr/bin/logrotate /etc/logrotate.d/finance-audit

# /etc/logrotate.d/finance-audit
/var/www/finance/backend/logs/audit/authentication.log {
  daily
  rotate 90  # Keep 90 days of logs
  compress
  delaycompress
  missingok
  notifempty
  create 0640 root root
  postrotate
    # Reload or restart services if needed
    systemctl reload node-server 2>/dev/null || true
  endscript
}
```

#### Log Security

- **File permissions**: `0640` (owner read/write, group read, no others)
- **Directory permissions**: `0750` (owner rwx, group rx, others ---)
- **Ownership**: `root:root` or dedicated service account
- **Retention**: 30-90 days depending on compliance requirements
- **Write protection**: Append-only after initial creation
- **No sensitive data**: Private keys, passwords, JWT tokens, Firebase secrets never logged

#### Structured Logging (JSON)

All audit logs are JSON for easy parsing and analysis:

```bash
# Count failed authentications per day
jq '.eventType == "authentication_failure"' logs/authentication.log | wc -l

# Find all unique certificate issuers
jq -r '.certificateIssuer' logs/audit/authentication.log | sort -u

# Extract failed authentication timestamps
jq -r '.timestamp + " | " + .failureReason' logs/audit/authentication.log | grep -i "certificate"
```

### 6. Certificate Rotation Procedure

#### Planned Rotation (Zero Downtime)

**Phase 1: Preparation (1 week before)**

1. Order/new certificates from PKI provider
2. Generate new CA cert if rotating root
3. Inform stakeholders of planned maintenance
4. Update monitoring alert thresholds

**Phase 2: Deploy New Server Certificate**

1. Deploy new server certificate to nginx/HAProxy
2. Deploy new server private key (keep old key for a while)
3. Restart nginx (graceful restart: `nginx -s reload`)
4. Verify new cert is serving traffic

**Phase 3: Deploy New Client Certificates**

1. Issue new client certificates to users/browsers
2. Distribute via enterprise certificate store or manual installation
3. **Test**: Verify new certs work in staging environment
4. **Notify users**: "Please select your new client certificate on next login"

**Phase 4: Revoke Old Certificates**

1. Add old serial numbers to CRL
2. Update CRL file on all servers
3. Old certs remain valid until their `notAfter` date
4. Monitor for any old-cert usage

**Phase 5: Cleanup**

1. After old certs naturally expire, remove from CRL
2. Delete old certificate files from file system
3. Update monitoring to alert on old cert usage
4. Document the rotation in security runbook

**Phase 6: Verification**

1. All traffic uses new certificates
2. Old certificates rejected by CRL/expiry
3. No downtime experienced
4. Audit logs show smooth transition
5. Runbook updated with lessons learned

#### Emergency Rotation (Key Compromise)

1. **Immediately**: Revoke compromised certificates via CRL
2. **Immediately**: Invalidate related JWT secrets/tokens
3. **Within 24 hours**: Deploy new certificates to all endpoints
4. **Within 48 hours**: Update all trust stores and browsers
5. **Within 1 week**: Full audit of compromise scope
6. **Post-mortem**: Document root cause and prevention steps

### 7. Security Deployment Checklist

#### Pre-Deployment

- [ ] Private keys not committed to Git (verified via `git log --all --oneline --grep="-----BEGIN`)
- [ ] CA secrets protected (environment variables, not hardcoded)
- [ ] HTTPS enforced everywhere (HTTP → HTTPS redirect)
- [ ] mTLS middleware tested (all test scenarios pass)
- [ ] Firebase auth still works (existing routes functional)
- [ ] RBAC still enforces correctly (role-based access works)
- [ ] Audit logging enabled (logs/audit/authentication.log exists)
- [ ] Health checks passing (`/health`, `/health/mtls`)
- [ ] Rollback procedure documented (revert to previous certs/keys)
- [ ] Team notified of deployment (slack/email announcement)
- [ ] Backup of current certificates and keys

#### Post-Deployment

- [ ] Server starts with correct TLS configuration
- [ ] mTLS enforces client certificates (in production mode)
- [ ] Existing functionality works (Firebase login, RBAC, API endpoints)
- [ ] Audit logs being written to `logs/audit/authentication.log`
- [ ] Log file permissions correct (`0640`, directory `0750`)
- [ ] Certificate expiration dates monitored
- [ ] CRL accessible and valid (production mode)
- [ ] Team trained on certificate management procedures
- [ ] Rollback tested (can revert to previous configuration)

#### Security-Specific

- [ ] No private keys in process memory dumps (use secure execution)
- [ ] Certificate fingerprints logged, not full certificates or keys
- [ ] No JWT secrets in logs (verify `logs/audit/authentication.log` has no `JWT_SECRET`)
- [ ] Firebase tokens not logged (verify audit log format)
- [ ] Sensitive financial payloads not in audit logs
- [ ] Unauthorized access attempts logged and alarmed
- [ ] Certificate expiry monitoring configured (alerts at 7/3/1 days)
- [ ] CRL/OCSP configuration verified for production

### 8. Rollback Procedure

**If mTLS deployment causes issues:**

1. **Immediate (within 5 minutes)**:
   - Edit `backend/server.js`
   - Change `app.use(mtlsRequired)` back to `app.use(mtlsOptional)`
   - Restart: `kill $(pgrep -f "node server.js")` then `node server.js`

2. **Short-term (within 1 hour)**:
   - Replace certificates with previous ones
   - Update `.env` paths to previous cert locations
   - Restart server

3. **Medium-term (within 24 hours)**:
   - Full rollback of all configuration changes
   - Verify DNS/hostnames still point to correct endpoints
   - Confirm monitoring/alerting restored

4. **Long-term (within 1 week)**:
   - Review what went wrong in post-mortem
   - Update deployment checklist based on lessons learned
   - Schedule retry with revised approach after 2-week cooling off period

**Rollback Test (before production deployment):**

1. Deploy to staging environment
2. Switch to `mtlsRequired` mode
3. Verify all functionality works
4. Switch back to `mtlsOptional`
5. Document time taken and any issues encountered
5. Proceed to production with revised approach

## 9. Summary of Deliverables

### Created Files

| File | Purpose |
|------|---------|
| `backend/src/config/mtls.js` | mTLS configuration, CA cert loading |
| `backend/src/middleware/mtlsMiddleware.js` | `mtlsRequired` and `mtlsOptional` middleware |
| `backend/src/services/certificateService.js` | Certificate validation, revocation, identity mapping |
| `backend/src/services/auditService.js` | Structured security audit logging |
| `backend/server.js` | HTTPS server with mTLS enforcement |
| `backend/src/middleware/auth.middleware.js` | JWT verification after mTLS check |
| `backend/src/services/serviceClient.js` | Reusable service-to-service HTTP client with mTLS |
| `backend/certs/` | Generated certificates (CA, server, client, CRL) |
| `backend/nginx/nginx-mtls.conf` | nginx reverse proxy mTLS configuration |
| `frontend/browser-mtls-guide.md` | Browser mTLS setup instructions |
| `frontend/.env.example` | Updated with HTTPS API base URL |
| `DEPLOYMENT.md` | This deployment and DevSecOps guide |

### Modified Files

| File | Changes |
|------|---------|
| `backend/.env` | Added mTLS config paths |
| `backend/src/middleware/auth.middleware.js` | Integrated cert verification before JWT |
| `frontend/.env.example` | Changed `http://` to `https://` |

### Dependencies (No New NPM Packages)

The implementation uses only Node.js built-in modules:
- `https` - HTTPS server and client
- `fs` - File system for certificate reading
- `path` - Path manipulation
- `crypto` - X509Certificate, CRL operations
- `uuid` - Request ID generation
- `dotenv` - Environment variable loading (existing dependency)

### Architecture Summary

```
┌─────────────────────────────────────────────────────────────────┐
│                    FINANCE APPLICATION LAYER                    │
│                                                                 │
│  Frontend (React/Vite)                                        │
│  │                              │                              │
│  │  VITE_API_BASE_URL=https://api.example.com/api             │
│  │  Firebase Authentication                                   │
│  └───────────────────────────────┘                              │
│                                                                 │
│  ✅ Axios with Bearer JWT tokens                              │
│  ✅ No client private keys in frontend                        │
│  ✅ TLS handled by reverse proxy                              │
│  ✅ UI preserved (ThemeToggle, etc.)                          │
│                                                                 │
│  ┌───────────────────────────────────────────────────────────┐ │
│  │                    nginx REVERSE PROXY                      │ │
│  │  │  ssl_client_certificate  (Root CA)                      │ │ │
│  │  │  ssl_verify_client on                                  │ │ │
│  │  │  Client cert selection (browser TLS dialog)             │ │ │
│  │  │  X-Client-Cert-* headers → Node.js backend              │ │ │
│  │  │  TLS termination                                       │ │ │
│  │  └───────────────────────────────────────────────────────┘ │ │
│  │                                                           │ │
│  │  ✅ mTLS enforcement                                       │ │
│  │  ✅ Certificate identity verification                      │ │
│  │  ✅ CRL/OCSP revocation (production)                      │ │
│  │  ✅ No private keys in frontend                            │ │
│  │  ✅ Browser mTLS workflow                                  │ │
│  └───────────────────────────────────────────────────────────┘ │
│                                                                 │
│  ┌───────────────────────────────────────────────────────────┐ │
│  │                    NODE.JS BACKEND                          │ │
│  │  │  mtlsRequired/mtlsOptional middleware                   │ │ │
│  │  │  Certificate validation (chain, expiry, identity)       │ │ │
│  │  │  JWT verification (signature, expiration)               │ │ │
│  │  │  RBAC authorization (authorizeRoles)                    │ │ │
│  │  │  Audit logging (auditService)                           │ │ │
│  │  │  Service mTLS clients (serviceClient.js)                │ │ │
│  │  └───────────────────────────────────────────────────────┘ │ │
│  │                                                                 │
│  │  ✅ Fail-closed security                                  │ │
│  │  ✅ Modular, maintainable code                              │ │
│  │  ✅ All existing routes preserved                           │ │
│  │  ✅ Backward compatible (mtlsOptional for dev)              │ │
│  └───────────────────────────────────────────────────────────┘ │
│                                                                 │
│  ┌───────────────────────────────────────────────────────────┐ │
│  │                    MONGODB DATABASE                         │ │
│  │  │  User model: role, status, firebaseUid                  │ │ │
│  │  │  Financial records                                      │ │ │
│  │  └───────────────────────────────────────────────────────┘ │ │
│  └───────────────────────────────────────────────────────────┘ │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### Compliance Checklist

- [ ] PCI-DSS: No financial data in logs, TLS 1.2+ enforced
- [ ] SOC 2: Audit logs, access controls, certificate management
- [ ] ISO 27001: Key management, certificate lifecycle, encryption
- [ ] GDPR: No personal data exposed in logs, data minimization
- [ ] No secrets in Git history (verified via git scanning)
- [ ] Regular security reviews (quarterly)
- [ ] Incident response plan includes certificate compromise procedures

---
---

**Generated**: `$(date +%Y-%m-%d)`  
**Version**: 1.0.0  
**Maintainer**: Finance Data Processing and Access Control Team  
**Support**: Refer to this documentation for all mTLS, certificate, and deployment questions.