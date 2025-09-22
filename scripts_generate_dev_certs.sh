#!/bin/bash
set -e
CERT_DIR="$(cd "$(dirname "$0")" && pwd)/certs"
# If run from project root
if [[ ! -d "$CERT_DIR" ]]; then
  CERT_DIR="$(pwd)/certs"
fi
mkdir -p "$CERT_DIR"
CERT_FILE="$CERT_DIR/dev.crt"
KEY_FILE="$CERT_DIR/dev.key"

if command -v mkcert >/dev/null 2>&1; then
  echo "Using mkcert to generate trusted local certs..."
  mkcert -install
  mkcert -cert-file "$CERT_FILE" -key-file "$KEY_FILE" localhost 127.0.0.1 ::1
else
  echo "mkcert not found. Falling back to openssl self-signed cert (you may need to trust it manually)."
  openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
    -keyout "$KEY_FILE" -out "$CERT_FILE" \
    -subj "/C=US/ST=Local/L=Local/O=Local Dev/OU=Dev/CN=localhost"
fi

echo "Certificates created:"
echo "  CRT: $CERT_FILE"
echo "  KEY: $KEY_FILE"
