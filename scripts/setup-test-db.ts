import { execSync } from 'child_process';
import * as path from 'path';
import * as fs from 'fs';
import * as dotenv from 'dotenv';

// Load .env.test
const envPath = path.join(__dirname, '..', '.env.test');
const envConfig = dotenv.parse(fs.readFileSync(envPath));
Object.assign(process.env, envConfig);

async function setupTestDB() {
  try {
    console.log('🔄 Setting up test database...');
    console.log(`📍 Database: ${process.env.DATABASE_URL}`);

    // Use Prisma's migration system to set up the schema
    // For test database, we use db push with force-reset for a clean slate
    console.log('📦 Applying schema to database...');
    execSync('npx prisma db push --skip-generate --force-reset --accept-data-loss', {
      cwd: path.join(__dirname, '..'),
      stdio: 'inherit',
      env: process.env,
    });

    // Seed database
    console.log('🌱 Seeding test database...');
    execSync('npx ts-node prisma/seed.ts', {
      cwd: path.join(__dirname, '..'),
      stdio: 'inherit',
      env: process.env,
    });

    console.log('✅ Test database setup completed!');
  } catch (error) {
    console.error('❌ Setup failed:', error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
}

setupTestDB();
