#!/bin/bash
# Setup test database with migrations

set -e

echo "🔄 Setting up test database..."

# Load test env
export $(cat .env.test | grep -v '#' | xargs)

echo "📦 Running migrations on test database..."
npx prisma migrate deploy --skip-generate

echo "🌱 Seeding test database..."
npx ts-node prisma/seed.ts

echo "✅ Test database setup completed!"
