import 'dotenv/config'

export const config = {
  port: parseInt(process.env.APPVIEW_PORT || '3001', 10),
  publicUrl: process.env.PUBLIC_URL || 'http://localhost:3001',
  cookieSecret: process.env.COOKIE_SECRET || 'dev-secret-change-me',
  privateKey: process.env.PRIVATE_KEY,
  db: {
    url: process.env.DATABASE_URL || 'postgresql://roshi:roshi@localhost:5432/roshi',
  },
  tap: {
    url: process.env.TAP_URL || 'http://localhost:2480',
    adminPassword: process.env.TAP_ADMIN_PASSWORD,
  },
}
