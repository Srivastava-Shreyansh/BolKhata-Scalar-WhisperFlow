#!/bin/sh
set -e

echo "Running Prisma migrations..."
npx prisma migrate deploy

echo "Seeding demo data (idempotent)..."
node dist-seed/prisma/seed.js

echo "Starting BolKhata..."
exec node server.js
