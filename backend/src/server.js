import dns from 'dns';
if (dns.setDefaultResultOrder) {
  dns.setDefaultResultOrder('ipv4first');
}

import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import app from './app.js';
import connectDB from './config/database.js';
import logger from './utils/logger.js';
import validateEnv from './config/envValidator.js';
import { startStockCleanupCron } from './jobs/stockCleanupJob.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment configurations from backend/.env regardless of CWD
dotenv.config({ path: path.resolve(__dirname, '../.env') });
dotenv.config();

const PORT = process.env.PORT || 5000;

// Handle Uncaught Exceptions globally
process.on('uncaughtException', (err) => {
  console.error('UNCAUGHT EXCEPTION! 💥 Shutting down...');
  if (logger && logger.error) {
    logger.error(`${err.name}: ${err.message}`);
    logger.error(err.stack);
  } else {
    console.error(err);
  }
  process.exit(1);
});

const startServer = async () => {
  try {
    // 0. Validate core environment variables before establishing connections
    validateEnv();

    // 1. Await successful connection to MongoDB
    logger.info('[Server] Connecting to MongoDB...');
    await connectDB();

    // Auto-seed default luxury categories & subcategories if DB has <= 3 categories
    try {
      const CategoryService = (await import('./services/category.service.js')).default;
      const Category = (await import('./models/Category.model.js')).default;
      const catCount = await Category.countDocuments();
      if (catCount <= 3) {
        logger.info(`[Server] Detected ${catCount} categories, auto-seeding standard luxury categories and subcategories...`);
        await CategoryService.seedDefaultCategories();
        logger.info('[Server] Standard categories and subcategories auto-seeded successfully.');
      }
    } catch (seedErr) {
      logger.warn(`[Server] Auto-seed notice: ${seedErr.message}`);
    }

    // Auto-clean any wiped legacy image references from products so only real admin-uploaded images remain
    try {
      const Product = (await import('./models/Product.model.js')).default;
      const deadId = 'image-1793650768360-508253073.jpeg';
      const productsWithDeadImg = await Product.find({
        $or: [
          { 'images.publicId': deadId },
          { 'images.url': { $regex: deadId } },
          { 'thumbnail.url': { $regex: deadId } }
        ]
      });

      for (const prod of productsWithDeadImg) {
        prod.images = prod.images.filter(img => img.publicId !== deadId && !img.url?.includes(deadId));
        if (prod.images.length > 0) {
          prod.images[0].isPrimary = true;
          prod.images[0].displayOrder = 0;
          prod.thumbnail = prod.images[0];
        } else {
          prod.thumbnail = undefined;
        }
        await prod.save();
        logger.info(`[Server] Successfully purged ghost image reference from product: ${prod.name}`);
      }
    } catch (cleanErr) {
      logger.warn(`[Server] Product image cleanup notice: ${cleanErr.message}`);
    }

    // 2. Start listening on the specified port

    const server = app.listen(PORT, '0.0.0.0', () => {
      logger.info(`[Server] E-Commerce server running on port: ${PORT}`);
      logger.info(`[Server] Mode: ${process.env.NODE_ENV}`);
      logger.info(`[Server] Health check target: http://0.0.0.0:${PORT}/health`);

      // Initialize background stock cleanup daemon (every 15 minutes)
      startStockCleanupCron(15 * 60 * 1000);

      // Prevent Render instance from sleeping: Self-ping heartbeat every 8 minutes (Render sleeps after 15m)
      const primaryKeepAlive = process.env.RENDER_EXTERNAL_URL 
        ? `${process.env.RENDER_EXTERNAL_URL}/health` 
        : 'https://sakshi-clothing-backend.onrender.com/health';

      const pingTargets = [primaryKeepAlive];
      if (process.env.RENDER_EXTERNAL_URL && !pingTargets.includes('https://sakshi-clothing-backend.onrender.com/health')) {
        pingTargets.push('https://sakshi-clothing-backend.onrender.com/health');
      }

      const executeKeepAlive = () => {
        pingTargets.forEach(target => {
          fetch(target, { headers: { 'User-Agent': 'Sakshi-KeepAlive-Cron/1.0.3' } })
            .then(r => logger.info(`[KeepAlive Heartbeat] Pinged ${target} -> status ${r.status}`))
            .catch(err => logger.warn(`[KeepAlive Heartbeat] Ping warning for ${target}: ${err.message}`));
        });
      };

      // Trigger first ping 30s after startup, then every 8 minutes
      const keepAliveInitialTimer = setTimeout(executeKeepAlive, 30 * 1000);
      const keepAliveInterval = setInterval(executeKeepAlive, 8 * 60 * 1000);

      // Lightweight memory monitoring every 30s for Render Free (512 MB RAM)
      const logMemoryUsage = () => {
        const mem = process.memoryUsage();
        const rssMb = Math.round(mem.rss / 1024 / 1024);
        const heapUsedMb = Math.round(mem.heapUsed / 1024 / 1024);
        const heapTotalMb = Math.round(mem.heapTotal / 1024 / 1024);
        const externalMb = Math.round(mem.external / 1024 / 1024);
        const arrayBuffersMb = Math.round((mem.arrayBuffers || 0) / 1024 / 1024);
        const msg = `[Memory] RSS: ${rssMb}MB | Heap: ${heapUsedMb}/${heapTotalMb}MB | Ext: ${externalMb}MB | ArrayBuf: ${arrayBuffersMb}MB`;
        if (rssMb > 400) {
          logger.warn(`${msg} (approaching 512 MB limit)`);
        } else {
          logger.info(msg);
        }
      };
      const memoryInterval = setInterval(logMemoryUsage, 30 * 1000);

      const cleanupTimers = () => {
        clearTimeout(keepAliveInitialTimer);
        clearInterval(keepAliveInterval);
        clearInterval(memoryInterval);
      };
      process.once('SIGTERM', cleanupTimers);
      process.once('SIGINT', cleanupTimers);
    });

    // Handle Unhandled Rejections
    process.on('unhandledRejection', (err) => {
      logger.error('UNHANDLED REJECTION! 💥 Shutting down...');
      logger.error(`${err.name}: ${err.message}`);
      server.close(() => {
        process.exit(1);
      });
    });
    
    // Graceful Shutdown for SIGTERM
    process.on('SIGTERM', () => {
      logger.info('SIGTERM RECEIVED. Shutting down gracefully');
      server.close(() => {
        logger.info('Process terminated!');
      });
    });

  } catch (error) {
    if (logger && logger.error) {
      logger.error(`[Server] Bootstrapping failed to launch server: ${error.message}`);
    } else {
      console.error(`[Server] Bootstrapping failed: ${error.message}`);
    }
    process.exit(1);
  }
};

startServer();
