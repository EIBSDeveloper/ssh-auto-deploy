import 'dotenv/config';
import { z } from 'zod';

const BOOLEAN_VALUES = ['true', 'false', '1', '0', 'yes', 'no', 'on', 'off'];
const bool = (fallback) => z.preprocess((value) => {
  if (value === undefined || value === null || value === '') return fallback ? 'true' : 'false';
  return String(value).trim().toLowerCase();
}, z.enum(BOOLEAN_VALUES).transform((value) => ['true', '1', 'yes', 'on'].includes(value)));

const optionalEmail = z.preprocess((value) => {
  if (value === undefined || value === null) return '';
  return String(value).trim().toLowerCase();
}, z.union([z.string().email(), z.literal('')])).default('');

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'staging', 'production']).default('development'),
  APP_NAME: z.string().trim().min(1).max(100).default('Penguin Apparel RMS'),
  APP_TIMEZONE: z.string().trim().min(1).default('Asia/Kolkata'),
  HOST: z.string().trim().min(1).default('0.0.0.0'),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  API_PREFIX: z.string().trim().regex(/^\/[a-zA-Z0-9/_-]*$/).transform((value) => value.length > 1 ? value.replace(/\/+$/, '') : value).default('/api/v1'),
  FRONTEND_ORIGINS: z.string().trim().min(1).default('http://localhost:5173'),

  MONGODB_URI: z.string().trim().min(1).default('mongodb://127.0.0.1:27017/penguin_rms'),
  MONGODB_DB_NAME: z.string().trim().min(1).default('penguin_rms'),
  MONGODB_MIN_POOL_SIZE: z.coerce.number().int().min(0).max(100).default(2),
  MONGODB_MAX_POOL_SIZE: z.coerce.number().int().min(1).max(500).default(20),
  MONGODB_SERVER_SELECTION_TIMEOUT_MS: z.coerce.number().int().min(1000).max(120000).default(10000),
  MONGODB_CONNECT_TIMEOUT_MS: z.coerce.number().int().min(1000).max(120000).default(10000),
  MONGODB_SOCKET_TIMEOUT_MS: z.coerce.number().int().min(1000).max(600000).default(45000),
  MONGODB_MAX_IDLE_TIME_MS: z.coerce.number().int().min(1000).max(600000).default(60000),

  JWT_ACCESS_SECRET: z.string().min(32).default('development-access-secret-change-before-deploy-0001'),
  JWT_REFRESH_SECRET: z.string().min(32).default('development-refresh-secret-change-before-deploy-0002'),
  JWT_ACCESS_TTL: z.string().trim().regex(/^\d+(s|m|h|d)$/i).default('15m'),
  JWT_REFRESH_TTL_DAYS: z.coerce.number().int().min(1).max(365).default(30),
  JWT_ISSUER: z.string().trim().min(1).default('penguin-rms'),
  JWT_AUDIENCE: z.string().trim().min(1).default('penguin-rms-web'),
  COOKIE_SECURE: bool(false),
  COOKIE_SAME_SITE: z.enum(['strict', 'lax', 'none']).default('lax'),

  AUTO_MIGRATE: bool(true),
  AUTO_SEED_ENABLED: bool(true),
  BOOTSTRAP_ADMIN_NAME: z.string().trim().min(1).max(150).default('Super Admin'),
  BOOTSTRAP_ADMIN_EMAIL: optionalEmail,
  BOOTSTRAP_ADMIN_PASSWORD: z.string().default(''),
  BOOTSTRAP_ADMIN_EMPLOYEE_ID: z.string().trim().max(80).default('PENG-ADM-001'),

  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().max(86400000).default(900000),
  RATE_LIMIT_MAX: z.coerce.number().int().positive().max(100000).default(300),
  AUTH_RATE_LIMIT_MAX: z.coerce.number().int().positive().max(10000).default(10),
  MAX_BODY_SIZE: z.string().trim().regex(/^\d+(kb|mb|gb)$/i).default('2mb'),
  UPLOAD_MAX_FILE_SIZE_MB: z.coerce.number().int().positive().max(250).default(10),
  UPLOAD_DIR: z.string().trim().min(1).default('storage/uploads'),

  HTTP_REQUEST_TIMEOUT_MS: z.coerce.number().int().positive().max(600000).default(120000),
  HTTP_HEADERS_TIMEOUT_MS: z.coerce.number().int().positive().max(120000).default(65000),
  HTTP_KEEP_ALIVE_TIMEOUT_MS: z.coerce.number().int().positive().max(120000).default(5000),
  SHUTDOWN_TIMEOUT_MS: z.coerce.number().int().positive().max(120000).default(15000),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info')
}).superRefine((value, ctx) => {
  if (value.MONGODB_MAX_POOL_SIZE < value.MONGODB_MIN_POOL_SIZE) {
    ctx.addIssue({ code: 'custom', path: ['MONGODB_MAX_POOL_SIZE'], message: 'MongoDB max pool size must be greater than or equal to min pool size.' });
  }
  if (value.JWT_ACCESS_SECRET === value.JWT_REFRESH_SECRET) {
    ctx.addIssue({ code: 'custom', path: ['JWT_REFRESH_SECRET'], message: 'Access and refresh JWT secrets must be different.' });
  }
  if (value.BOOTSTRAP_ADMIN_PASSWORD && value.BOOTSTRAP_ADMIN_PASSWORD.length < 4) {
    ctx.addIssue({ code: 'custom', path: ['BOOTSTRAP_ADMIN_PASSWORD'], message: 'Bootstrap administrator password must contain at least 12 characters.' });
  }
  if (value.COOKIE_SAME_SITE === 'none' && !value.COOKIE_SECURE) {
    ctx.addIssue({ code: 'custom', path: ['COOKIE_SECURE'], message: 'SameSite=None cookies require COOKIE_SECURE=true.' });
  }
  if (value.HTTP_HEADERS_TIMEOUT_MS <= value.HTTP_KEEP_ALIVE_TIMEOUT_MS) {
    ctx.addIssue({ code: 'custom', path: ['HTTP_HEADERS_TIMEOUT_MS'], message: 'HTTP headers timeout must be greater than the keep-alive timeout.' });
  }

  const origins = value.FRONTEND_ORIGINS.split(',').map((origin) => origin.trim()).filter(Boolean);
  for (const origin of origins) {
    try {
      const parsed = new URL(origin);
      if (!['http:', 'https:'].includes(parsed.protocol) || parsed.origin !== origin.replace(/\/$/, '')) {
        ctx.addIssue({ code: 'custom', path: ['FRONTEND_ORIGINS'], message: `Invalid frontend origin: ${origin}` });
      }
    } catch {
      ctx.addIssue({ code: 'custom', path: ['FRONTEND_ORIGINS'], message: `Invalid frontend origin: ${origin}` });
    }
  }

  if (value.NODE_ENV === 'production') {
    if (value.JWT_ACCESS_SECRET.startsWith('development-') || value.JWT_REFRESH_SECRET.startsWith('development-')) {
      ctx.addIssue({ code: 'custom', path: ['JWT_ACCESS_SECRET'], message: 'Production JWT secrets must be strong, unique values and cannot use development defaults.' });
    }
    if (/^mongodb:\/\/(localhost|127\.0\.0\.1)(:|\/)/i.test(value.MONGODB_URI)) {
      ctx.addIssue({ code: 'custom', path: ['MONGODB_URI'], message: 'Production must use a non-local MongoDB connection.' });
    }
    if (origins.some((origin) => origin === '*' || /localhost|127\.0\.0\.1/i.test(origin))) {
      ctx.addIssue({ code: 'custom', path: ['FRONTEND_ORIGINS'], message: 'Production CORS origins must be explicit deployed frontend origins.' });
    }
  }
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  const details = parsed.error.flatten().fieldErrors;
  console.error('[CONFIG] Invalid environment configuration:', details);
  throw new Error('Invalid environment configuration. Correct the reported variables before starting the RMS backend.');
}

const raw = parsed.data;
const origins = raw.FRONTEND_ORIGINS.split(',').map((origin) => origin.trim().replace(/\/$/, '')).filter(Boolean);
const isProduction = raw.NODE_ENV === 'production';
const isStaging = raw.NODE_ENV === 'staging';

function getString(name, defaultValue = undefined) {
  const value = process.env[name];

  if (value === undefined ||value === null ||value.trim() === '') {
    return defaultValue;
  }

  return value.trim();
}


const appUrl = getString('APP_URL', 'http://localhost:4000');
const apiPrefix = getString('API_PREFIX', '/api/v1').replace(/^\/+/, '').replace(/\/+$/, '');

function buildApiUrl(origin) {
  const normalizedOrigin = String(origin || '').replace(/\/+$/, '');
  const prefix = `/${apiPrefix}`;
  const withoutDuplicatePrefix = normalizedOrigin.replace(new RegExp(`${prefix}(?:/)?$`, 'i'), '');
  return `${withoutDuplicatePrefix}${prefix}`;
}

const apiUrl = buildApiUrl(appUrl);

const env = {
   app: {
    name: raw.APP_NAME,
    environment: raw.NODE_ENV,
    timezone: raw.APP_TIMEZONE,
    apiUrl: apiUrl,
    host: raw.HOST,
    port: raw.PORT,
    isProduction,
    isStaging,
    isTest: raw.NODE_ENV === 'test'
  },
  api: { prefix: raw.API_PREFIX },
  cors: { origins },
  database: {
    uri: raw.MONGODB_URI,
    name: raw.MONGODB_DB_NAME,
    minPoolSize: raw.MONGODB_MIN_POOL_SIZE,
    maxPoolSize: raw.MONGODB_MAX_POOL_SIZE,
    serverSelectionTimeoutMs: raw.MONGODB_SERVER_SELECTION_TIMEOUT_MS,
    connectTimeoutMs: raw.MONGODB_CONNECT_TIMEOUT_MS,
    socketTimeoutMs: raw.MONGODB_SOCKET_TIMEOUT_MS,
    maxIdleTimeMs: raw.MONGODB_MAX_IDLE_TIME_MS
  },
  jwt: {
    accessSecret: raw.JWT_ACCESS_SECRET,
    refreshSecret: raw.JWT_REFRESH_SECRET,
    accessTtl: raw.JWT_ACCESS_TTL,
    refreshTtlDays: raw.JWT_REFRESH_TTL_DAYS,
    issuer: raw.JWT_ISSUER,
    audience: raw.JWT_AUDIENCE
  },
  cookies: {
    secure: raw.COOKIE_SECURE || isProduction,
    sameSite: raw.COOKIE_SAME_SITE
  },
  bootstrap: {
    adminName: raw.BOOTSTRAP_ADMIN_NAME,
    adminEmail: raw.BOOTSTRAP_ADMIN_EMAIL,
    adminPassword: raw.BOOTSTRAP_ADMIN_PASSWORD,
    employeeId: raw.BOOTSTRAP_ADMIN_EMPLOYEE_ID
  },
  migrations: { auto: process.env.AUTO_MIGRATE === undefined ? !isProduction : raw.AUTO_MIGRATE },
  seeding: { auto: raw.AUTO_SEED_ENABLED },
  rateLimit: { windowMs: raw.RATE_LIMIT_WINDOW_MS, max: raw.RATE_LIMIT_MAX, authMax: raw.AUTH_RATE_LIMIT_MAX },
  uploads: {
    maxBodySize: raw.MAX_BODY_SIZE,
    maxFileSizeBytes: raw.UPLOAD_MAX_FILE_SIZE_MB * 1024 * 1024,
    directory: raw.UPLOAD_DIR
  },
  http: {
    trustProxy: isProduction || isStaging ? 1 : false,
    requestTimeoutMs: raw.HTTP_REQUEST_TIMEOUT_MS,
    headersTimeoutMs: raw.HTTP_HEADERS_TIMEOUT_MS,
    keepAliveTimeoutMs: raw.HTTP_KEEP_ALIVE_TIMEOUT_MS,
    shutdownTimeoutMs: raw.SHUTDOWN_TIMEOUT_MS
  },
  logging: { level: raw.LOG_LEVEL }
};

export default Object.freeze(env);
