#!/usr/bin/env bash
set -euo pipefail

KEYS_DIR="$(cd "$(dirname "$0")/.." && pwd)/apps/api/keys"
mkdir -p "$KEYS_DIR"

openssl genrsa -out "$KEYS_DIR/private.pem" 2048
openssl rsa -in "$KEYS_DIR/private.pem" -pubout -out "$KEYS_DIR/public.pem"

echo "RSA keys generated in $KEYS_DIR"
echo "Add to .env:"
echo "JWT_PRIVATE_KEY_PATH=./apps/api/keys/private.pem"
echo "JWT_PUBLIC_KEY_PATH=./apps/api/keys/public.pem"
