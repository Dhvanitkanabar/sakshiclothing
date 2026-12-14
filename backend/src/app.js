import dns from 'dns';
if (dns.setDefaultResultOrder) {
  dns.setDefaultResultOrder('ipv4first');
}

import express from 'express';
import helmet from 'helmet';
import compression from 'compression';
import cors from 'cors';
import mongoSanitize from 'express-mongo-sanitize';
import hpp from 'hpp';
import cookieParser from 'cookie-parser';
import xss from 'xss';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import swaggerJsDoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Import Custom Middlewares
import notFound from './middlewares/notFound.js';
import errorHandler from './middlewares/errorHandler.js';
import { requestLogger } from './middlewares/requestLogger.js';

// Import Route Handlers
import healthRouter from './routes/health.routes.js';
import authRouter from './routes/auth.routes.js';
import productRouter from './routes/product.routes.js';
import categoryRouter from './routes/category.routes.js';

import cmsRouter from './routes/cms.routes.js';
import orderRouter from './routes/order.routes.js';
import reviewRouter from './routes/review.routes.js';
import cartRouter from './routes/cart.routes.js';
import wishlistRouter from './routes/wishlist.routes.js';
import dashboardRouter from './routes/dashboard.routes.js';
import uploadRouter from './routes/upload.routes.js';
import addressRouter from './routes/address.routes.js';
import userRouter from './routes/user.routes.js';
import searchRouter from './routes/search.routes.js';
import couponRouter from './routes/coupon.routes.js';
import notificationRouter from './routes/notification.routes.js';
import subscriberRouter from './routes/subscriber.routes.js';

import paymentRouter from './routes/payment.routes.js';
import { createStandardOrder, verifyStandardPayment } from './controllers/payment.controller.js';
import { getLoyaltyPoints } from './controllers/user.controller.js';
import { optionalAuth } from './middlewares/auth.middleware.js';
import { getSitemapXml } from './controllers/sitemap.controller.js';
import { checkHealth } from './controllers/health.controller.js';

// Initialize dotenv in application scope
dotenv.config();

const app = express();

// Enable trust proxy for Render, Cloudflare, and reverse proxies (ensures req.ip uses X-Forwarded-For)
app.set('trust proxy', 1);

// =========================================================================
// Swagger Configuration
// =========================================================================
const swaggerOptions = {
  swaggerDefinition: {
    openapi: '3.0.0',
    info: {
      title: 'Sakshi Clothing API',
      version: '1.0.0',
      description: 'API documentation for Sakshi Clothing E-commerce Platform',
    },
    servers: [
      {
        url: process.env.API_URL || 'http://localhost:5000',
        description: 'Development server',
      },
    ],
    components: {
      securitySchemes: {
        cookieAuth: {
          type: 'apiKey',
          in: 'cookie',
          name: 'token',
        },
      },
    },
    security: [{ cookieAuth: [] }],
  },
  apis: ['./src/routes/*.js'],
};

const swaggerDocs = swaggerJsDoc(swaggerOptions);
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocs));

import rateLimit from 'express-rate-limit';

// =========================================================================
// Global Middlewares Setup
// =========================================================================

// Set security HTTP headers with strict policies
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" },
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true
  },
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  frameguard: { action: 'sameorigin' },
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'", "https://js.stripe.com", "https://checkout.razorpay.com"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      imgSrc: ["'self'", "data:", "https://res.cloudinary.com"],
      connectSrc: ["'self'", "https://api.stripe.com", "https://api.razorpay.com", "https://clerk.com", "https://*.clerk.accounts.dev"],
      frameSrc: ["'self'", "https://js.stripe.com", "https://checkout.razorpay.com"]
    }
  }
}));

// Rate limiting
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 1000, // Limit each IP to 1000 requests per `window`
  standardHeaders: 'draft-7', // draft-6: `RateLimit-*` headers; draft-7: combined `RateLimit` header
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
});

app.use('/api/', apiLimiter);

// Configure CORS strictly using an explicit allow-list
const envOrigins = (process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map(url => url.trim())
  .filter(Boolean);

const defaultAllowedOrigins = [
  process.env.CLIENT_URL,
  process.env.ADMIN_URL,
  'https://www.sakshiclothing.store',
  'https://sakshiclothing.store',
  'https://staging.sakshiclothing.store',
  'https://admin.sakshiclothing.store',
  'https://admin-staging.sakshiclothing.store',
  'https://sakshi-clothing-customer.vercel.app',
  'https://sakshi-clothing-admin.vercel.app',
  'http://localhost:5173',
  'http://localhost:3000',
  'http://localhost:3001',
  'https://localhost',
  'capacitor://localhost',
  'http://localhost'
].filter(Boolean);

const allowedOriginsList = Array.from(new Set([...envOrigins, ...defaultAllowedOrigins]));

const corsOptions = {
  origin: function (origin, callback) {
    // Allow non-browser requests (mobile apps, server-to-server, curl) with no Origin header
    if (!origin) {
      return callback(null, true);
    }

    // Check exact whitelist match
    if (allowedOriginsList.includes(origin)) {
      return callback(null, true);
    }

    // Allow Capacitor mobile webview origins explicitly
    if (origin === 'https://localhost' || origin === 'capacitor://localhost' || origin === 'http://localhost') {
      return callback(null, true);
    }

    // Check verified production subdomains
    try {
      const url = new URL(origin);
      if (
        url.hostname === 'sakshiclothing.store' ||
        url.hostname.endsWith('.sakshiclothing.store') ||
        (process.env.NODE_ENV !== 'production' && (url.hostname === 'localhost' || url.hostname === '127.0.0.1'))
      ) {
        return callback(null, true);
      }
    } catch {}

    // Reject all unauthorized origins
    return callback(new Error(`CORS blocked: Origin ${origin} is not allowed`));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'X-App-Version', 'x-razorpay-signature', 'svix-id', 'svix-timestamp', 'svix-signature'],
  optionsSuccessStatus: 204
};
app.use(cors(corsOptions));

import webhookRouter from './routes/webhook.routes.js';
// Mount webhooks before express.json to parse raw body
app.use('/api/v1/webhooks', webhookRouter);

// Stripe and Razorpay require the raw body for signature verification.
// We'll capture it in `req.rawBody` before express.json() parses it.
app.use(express.json({
  limit: '15mb',
  verify: (req, res, buf) => {
    if (req.originalUrl && req.originalUrl.includes('webhook')) {
      req.rawBody = buf;
    }
  }
}));
app.use(express.urlencoded({ extended: true, limit: '15mb' }));
app.use(cookieParser());

// Data sanitization against NoSQL query injection
app.use(mongoSanitize({
  replaceWith: '_'
}));

// Custom XSS protection middleware using xss
app.use((req, res, next) => {
  if (req.body) {
    for (const key in req.body) {
      if (typeof req.body[key] === 'string') {
        req.body[key] = xss(req.body[key]);
      }
    }
  }
  next();
});

// Prevent parameter pollution
app.use(hpp());

// Compression
app.use(compression());

// Request logging
app.use(requestLogger);

// Static files and persistent uploads handler
import fs from 'fs';
import Upload from './models/Upload.model.js';

app.get(['/uploads/:filename(*)', '/api/v1/uploads/file/:filename(*)'], async (req, res, next) => {
  const rawParam = req.params.filename || req.params[0] || '';
  const filename = path.basename(rawParam);

  if (!filename) {
    return res.status(404).send('Not Found');
  }

  const localCandidates = [
    path.join(__dirname, '../uploads', filename),
    path.join(process.cwd(), 'uploads', filename),
    path.join(process.cwd(), 'backend/uploads', filename),
  ];

  for (const candidate of localCandidates) {
    if (fs.existsSync(candidate)) {
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      return res.sendFile(path.resolve(candidate));
    }
  }

  // Fallback to MongoDB Atlas if Render container disk was wiped on redeploy
  try {
    const record = await Upload.findOne({
      $or: [
        { publicId: filename },
        { publicId: rawParam },
        { secureUrl: { $regex: filename, $options: 'i' } }
      ]
    }).lean();

    if (record && record.data) {
      const buffer = Buffer.isBuffer(record.data) ? record.data : Buffer.from(record.data.buffer || record.data);
      // Cache back to local disk
      try {
        const destDir = path.join(process.cwd(), 'uploads');
        if (!fs.existsSync(destDir)) fs.mkdirSync(destDir, { recursive: true });
        await fs.promises.writeFile(path.join(destDir, filename), buffer);
      } catch {}

      res.setHeader('Content-Type', record.contentType || (record.format ? `image/${record.format}` : 'image/jpeg'));
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      return res.send(buffer);
    }
  } catch (err) {
    console.error('[Upload Persistent Handler Error]:', err.message);
  }

  // If the file does not exist, return a neutral brand SVG placeholder instead of redirecting to an external photo
  const neutralSvg = 
    `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800" viewBox="0 0 600 800">` +
    `<rect width="100%" height="100%" fill="#f4ece1"/>` +
    `<text x="50%" y="48%" dominant-baseline="middle" text-anchor="middle" fill="#78716c" font-family="system-ui, sans-serif" font-size="20" font-weight="600" letter-spacing="4">SAKSHI</text>` +
    `<text x="50%" y="53%" dominant-baseline="middle" text-anchor="middle" fill="#a8a29e" font-family="system-ui, sans-serif" font-size="12" letter-spacing="2">ATELIER</text>` +
    `</svg>`;
  res.setHeader('Content-Type', 'image/svg+xml');
  res.setHeader('Cache-Control', 'no-cache');
  return res.status(200).send(neutralSvg);
});

app.use('/uploads', express.static(path.join(__dirname, '../uploads')));
app.use('/uploads', express.static(path.join(process.cwd(), 'backend/uploads')));
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));

import { clerkMiddleware } from '@clerk/express';

// =========================================================================
// Health & Liveness Checks (Unconditional, ahead of third-party middlewares)
// =========================================================================

app.get(['/health', '/api/health', '/api/v1/health'], checkHealth);
app.use('/api/v1/health', healthRouter);
app.get(['/sitemap.xml', '/api/v1/sitemap.xml'], getSitemapXml);

app.get('/', (req, res) => {
  res.status(200).json({ status: 'ok', service: 'Sakshi Clothing API', active: true });
});

// Mount Clerk middleware safely if publishable key is configured
if (process.env.CLERK_PUBLISHABLE_KEY) {
  app.use(clerkMiddleware());
} else {
  app.use((req, res, next) => {
    req.auth = req.auth || { userId: null, sessionId: null };
    next();
  });
}
app.use('/api/v1/auth', authRouter);
app.use('/api/v1/products', productRouter);
app.use('/api/v1/categories', categoryRouter);

app.use('/api/v1/cms', cmsRouter);
app.get('/api/v1/app-version', (req, res, next) => {
  req.url = '/app-version';
  cmsRouter(req, res, next);
});
app.use('/api/v1/orders', orderRouter);
app.use('/api/v1/reviews', reviewRouter);
app.use('/api/v1/cart', cartRouter);
app.use('/api/v1/wishlist', wishlistRouter);
app.use('/api/v1/dashboard', dashboardRouter);
app.use('/api/v1/uploads', uploadRouter);
app.use('/api/v1/addresses', addressRouter);
app.use('/api/v1/users', userRouter);
app.use('/api/v1/search', searchRouter);
app.use('/api/v1/coupons', couponRouter);
app.use('/api/v1/notifications', notificationRouter);
app.use('/api/v1/subscribers', subscriberRouter);
app.use('/api/subscribers', subscriberRouter);

app.use('/api/v1/payments', paymentRouter);
app.get('/api/v1/loyalty', optionalAuth, getLoyaltyPoints);
app.post('/api/create-order', createStandardOrder);
app.post('/api/verify-payment', verifyStandardPayment);

// =========================================================================
// Fallback Error & Not Found Middlewares
// =========================================================================

app.use(notFound);
app.use(errorHandler);

export default app;
