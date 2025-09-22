#!/bin/bash
# Generate SSL certificates for local development
# These certificates are for localhost only and should NEVER be committed to git

set -e

CERT_DIR="certs"
mkdir -p "$CERT_DIR"

echo "Generating SSL certificates for local development..."

# Check if mkcert is available (recommended for trusted local certificates)
if command -v mkcert >/dev/null 2>&1; then
    echo "Using mkcert for trusted local certificates..."
    mkcert -install
    mkcert -cert-file "$CERT_DIR/dev.crt" -key-file "$CERT_DIR/dev.key" localhost 127.0.0.1 ::1
    echo "✅ Trusted certificates generated successfully"
else
    echo "mkcert not found. Generating self-signed certificates..."
    openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
        -keyout "$CERT_DIR/dev.key" -out "$CERT_DIR/dev.crt" \
        -subj "/C=US/ST=Local/L=Local/O=Local Dev/OU=Dev/CN=localhost"
    echo "⚠️  Self-signed certificates generated. You may need to accept security warnings in your browser."
fi

echo ""
echo "Certificates created:"
echo "  CRT: $CERT_DIR/dev.crt"
echo "  KEY: $CERT_DIR/dev.key"
echo ""
echo "⚠️  IMPORTANT: These certificates are for LOCAL DEVELOPMENT ONLY"
echo "⚠️  NEVER commit these files to version control"
echo "⚠️  These certificates should only be used on localhost"
