import { X509Certificate } from "crypto";
import { getCaCert, getCaSubjectPem } from "../config/mtls.js";
// import { logAuthenticationEvent } from "../services/auditService.js"; // TODO: uncomment when auditService is ready

// mTLS Required middleware - validates client certificate strictly
export const mtlsRequired = async (req, res, next) => {
  try {
    const clientCertPem = req.socket.getPeerCertificate
      ? req.socket.getPeerCertificate().raw
      : null;

    if (!clientCertPem) {
      // No client certificate presented
      // logAuthenticationEvent(req, null, "no-certificate", "none", "rejected", null, req.path, 401, "missing-client-certificate");
      return res.status(401).json({
        success: false,
        error: "Missing client certificate. mTLS required for this endpoint.",
      });
    }

    const clientCert = new X509Certificate(clientCertPem);

    // 1. Verify certificate chain against our trusted CA
    const isValidChain = clientCert.checkIssuer(getCaCert());
    if (!isValidChain) {
      // logAuthenticationEvent(
      //   req, clientCert.getSerialNumber(), "untrusted", clientCert.getSubject(),
      //   clientCert.getIssuer(), "rejected", null, req.path, 401, "untrusted-certificate-chain"
      // );
      return res.status(401).json({
        success: false,
        error:
          "Certificate chain not trusted. Certificate not signed by authorized CA.",
      });
    }

    // 2. Validate certificate expiration
    const now = new Date();
    const notBefore = clientCert.getNotBefore();
    const notAfter = clientCert.getNotAfter();

    if (notBefore > now) {
      // logAuthenticationEvent(
      //   req, clientCert.getSerialNumber(), "expired-future", clientCert.getSubject(),
      //   clientCert.getIssuer(), "rejected", null, req.path, 401, "certificate-not-yet-valid"
      // );
      return res
        .status(401)
        .json({ success: false, error: "Certificate is not yet valid." });
    }

    if (notAfter < now) {
      // logAuthenticationEvent(
      //   req, clientCert.getSerialNumber(), "expired", clientCert.getSubject(),
      //   clientCert.getIssuer(), "rejected", null, req.path, 401, "certificate-expired"
      // );
      return res
        .status(401)
        .json({ success: false, error: "Certificate has expired." });
    }

    // 3. Validate certificate identity (CN)
    const cn = clientCert.getCommonName();
    if (!cn) {
      // logAuthenticationEvent(
      //   req, clientCert.getSerialNumber(), "no-identity", clientCert.getSubject(),
      //   clientCert.getIssuer(), "rejected", null, req.path, 401, "missing-certificate-common-name"
      // );
      return res.status(401).json({
        success: false,
        error: "Certificate missing Common Name (CN).",
      });
    }

    // 4. Attach certificate info to request for downstream use
    req.clientCertificate = {
      fingerprint: clientCert.getFingerprint("sha256"),
      subject: clientCert.getSubject(),
      issuer: clientCert.getIssuer(),
      serial: clientCert.getSerialNumber(),
      notBefore: clientCert.getNotBefore(),
      notAfter: clientCert.getNotAfter(),
      cn: cn,
    };

    // 5. Log successful certificate validation (disabled for now - reenable when auditService ready)
    // logAuthenticationEvent(
    //   req, clientCert.getSerialNumber(), "valid", cn,
    //   clientCert.getIssuer(), "accepted", req.user?.id || null, req.path, 200, null
    // );

    // Continue to next middleware (JWT verification)
    next();
  } catch (error) {
    console.error("mTLS Middleware Error:", error.message);
    // logAuthenticationEvent(req, null, "validation-error", "none", "error", null, req.path, 500, error.message);
    return res.status(500).json({
      success: false,
      error: "Certificate validation failed due to internal error.",
    });
  }
};

// mTLS Optional middleware - cert presented but not required
export const mtlsOptional = async (req, res, next) => {
  try {
    const clientCertPem = req.socket.getPeerCertificate?.raw;

    if (clientCertPem) {
      const clientCert = new X509Certificate(clientCertPem);
      req.clientCertificate = {
        fingerprint: clientCert.getFingerprint("sha256"),
        subject: clientCert.getSubject(),
        cn: clientCert.getCommonName(),
      };
    }

    next();
  } catch (error) {
    // If cert validation fails, continue without cert (optional)
    next();
  }
};
