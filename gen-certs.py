#!/usr/bin/env python3
"""Generate self-signed certificates for mTLS development."""

import os
import sys
from datetime import datetime, timedelta, timezone

import ipaddress

from cryptography import x509
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import rsa
from cryptography.x509.oid import NameOID
from cryptography.hazmat.backends import default_backend

certs_dir = r"C:\Users\PRAJWAL\OneDrive\Desktop\SKILLS\PROJECTS\Finance Data Processing and Access Control\backend\certs"
os.makedirs(certs_dir, exist_ok=True)

print(f"Generating certificates in: {certs_dir}\n")

# ============================================================
# 1. Generate Root CA key pair
# ============================================================
print("1. Generating Root CA key pair...")
ca_key = rsa.generate_private_key(public_exponent=65537, key_size=2048,)

# Create CA certificate subject
ca_subject = x509.Name([
    x509.NameAttribute(NameOID.COUNTRY_NAME, "US"),
    x509.NameAttribute(NameOID.STATE_OR_PROVINCE_NAME, "State"),
    x509.NameAttribute(NameOID.LOCALITY_NAME, "City"),
    x509.NameAttribute(NameOID.ORGANIZATION_NAME, "Finance Data Processing"),
    x509.NameAttribute(NameOID.COMMON_NAME, "Finance Root CA"),
])

# Create CA certificate (self-signed, valid 10 years)
ca_cert = x509.CertificateBuilder().subject_name(
    ca_subject
).issuer_name(
    ca_subject
).public_key(
    ca_key.public_key()
).serial_number(
    x509.random_serial_number()
).not_valid_before(
    datetime.now(timezone.utc)
).not_valid_after(
    datetime.now(timezone.utc) + timedelta(days=3650)
).sign(ca_key, hashes.SHA256())

# Write CA certificate and key
with open(os.path.join(certs_dir, "ca.crt"), "wb") as f:
    f.write(ca_cert.public_bytes(serialization.Encoding.PEM))

with open(os.path.join(certs_dir, "ca.key"), "wb") as f:
    f.write(ca_key.private_bytes(
        serialization.Encoding.PEM,
        serialization.PrivateFormat.PKCS8,
        serialization.NoEncryption(),
    ))

print("   [OK] Root CA generated: ca.crt, ca.key")

# ============================================================
# 2. Generate Server Certificate
# ============================================================
print("2. Generating Server Certificate...")

server_key = rsa.generate_private_key(public_exponent=65537, key_size=2048,)

server_subject = x509.Name([
    x509.NameAttribute(NameOID.COMMON_NAME, "finance-api.local"),
])

# Add SANs for localhost mTLS testing
server_extensions = [
    x509.SubjectAlternativeName([
        x509.DNSName("finance-api.local"),
        x509.DNSName("localhost"),
        x509.IPAddress(ipaddress.IPv4Address("127.0.0.1")),
    ])
]

server_cert = x509.CertificateBuilder().subject_name(
    server_subject
).issuer_name(
    ca_subject  # Signed by CA
).public_key(
    server_key.public_key()
).serial_number(
    x509.random_serial_number()
).not_valid_before(
    datetime.now(timezone.utc)
).not_valid_after(
    datetime.now(timezone.utc) + timedelta(days=365)
).add_extension(
    server_extensions[0], critical=False
).sign(ca_key, hashes.SHA256())  # Signed by CA key

# Write server certificate and key
with open(os.path.join(certs_dir, "server.crt"), "wb") as f:
    f.write(server_cert.public_bytes(serialization.Encoding.PEM))

with open(os.path.join(certs_dir, "server.key"), "wb") as f:
    f.write(server_key.private_bytes(
        serialization.Encoding.PEM,
        serialization.PrivateFormat.PKCS8,
        serialization.NoEncryption(),
    ))

print("   [OK] Server Certificate generated: server.crt, server.key")
print("   [OK] SAN: finance-api.local, localhost, 127.0.0.1")

# ============================================================
# 3. Generate Client Certificate
# ============================================================
print("3. Generating Client Certificate...")

client_key = rsa.generate_private_key(public_exponent=65537, key_size=2048,)

client_subject = x509.Name([
    x509.NameAttribute(NameOID.COMMON_NAME, "finance-browser-client"),
])

client_cert = x509.CertificateBuilder().subject_name(
    client_subject
).issuer_name(
    ca_subject  # Signed by CA
).public_key(
    client_key.public_key()
).serial_number(
    x509.random_serial_number()
).not_valid_before(
    datetime.now(timezone.utc)
).not_valid_after(
    datetime.now(timezone.utc) + timedelta(days=365)
).sign(ca_key, hashes.SHA256())  # Signed by CA key

# Write client certificate and key
with open(os.path.join(certs_dir, "client.crt"), "wb") as f:
    f.write(client_cert.public_bytes(serialization.Encoding.PEM))

with open(os.path.join(certs_dir, "client.key"), "wb") as f:
    f.write(client_key.private_bytes(
        serialization.Encoding.PEM,
        serialization.PrivateFormat.PKCS8,
        serialization.NoEncryption(),
    ))

print("   [OK] Client Certificate generated: client.crt, client.key")
print("   [OK] CN: finance-browser-client")

# ============================================================
# 4. Generate CRL
# ============================================================
print("4. Generating CRL...")

try:
    crl_builder = x509.CertificateRevocationListBuilder()
    crl_builder = crl_builder.subject_name(ca_subject)
    crl_builder = crl_builder.issuer_name(ca_subject)
    crl_builder = crl_builder.last_update(datetime.now(timezone.utc))
    crl_builder = crl_builder.next_update(datetime.now(timezone.utc) + timedelta(days=30))
    crl = crl_builder.sign(ca_key, hashes.SHA256())

    with open(os.path.join(certs_dir, "crl.pem"), "wb") as f:
        f.write(crl.public_bytes(serialization.Encoding.PEM))
    print("   [OK] CRL generated: crl.pem")
except Exception as e:
    print(f"   [WARN] CRL generation error (non-critical): {e}")
    # Create minimal CRL placeholder
    try:
        empty_crl = x509.CertificateRevocationListBuilder()
        empty_crl = empty_crl.subject_name(ca_subject)
        empty_crl = empty_crl.issuer_name(ca_subject)
        empty_crl = empty_crl.last_update(datetime.now(timezone.utc))
        empty_crl = empty_crl.next_update(datetime.now(timezone.utc) + timedelta(days=30))
        empty_crl = empty_crl.sign(ca_key, hashes.SHA256())
        with open(os.path.join(certs_dir, "crl.pem"), "wb") as f:
            f.write(empty_crl.public_bytes(serialization.Encoding.PEM))
        print("   [OK] Empty CRL placeholder generated: crl.pem")
    except Exception as e2:
        print(f"   [WARN] Could not create CRL placeholder: {e2}")

# ============================================================
# 5. Summary
# ============================================================
print("\n" + "="*50)
print("=== Certificate Generation Summary ===")
print(f"Certs directory: {certs_dir}")
print("\nFiles created:")
created_files = sorted(os.listdir(certs_dir))
for f in created_files:
    size = os.path.getsize(os.path.join(certs_dir, f))
    print(f"   - {f} ({size} bytes)")

print("\n=== Configuration ===")
print("MTLS_CA_CERT_PATH=./certs/ca.crt")
print("MTLS_SERVER_CERT_PATH=./certs/server.crt")
print("MTLS_SERVER_KEY_PATH=./certs/server.key")
print("MTLS_CLIENT_CERT_PATH=./certs/client.crt")
print("MTLS_CLIENT_KEY_PATH=./certs/client.key")
print("MTLS_CRL_PATH=./certs/crl.pem")

print("\n=== Browser Instructions ===")
print("1. Import ca.crt into your browser's trusted certificates")
print("2. For browser mTLS: Select client.crt + client.key when prompted")
print("3. Connect to: https://localhost:5000/api/...")

print("\n=== Server Startup ===")
print("Run: node backend/server.js")
print("Visit: https://localhost:5000 (with client cert for mTLS)")