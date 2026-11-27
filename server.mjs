import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { app as complianceApp } from './src/server/complianceApi.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = parseInt(process.env.PORT || '8080', 10);

const server = express();

// Security Headers with explicit Google Charts compatibility in Content Security Policy (CSP)
server.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: [
          "'self'",
          "'unsafe-inline'", // Needed for inline scripts / module loader
          "'unsafe-eval'",   // Needed for Google Charts dynamic evaluation
          "https://www.gstatic.com",
          "https://gstatic.com"
        ],
        styleSrc: [
          "'self'",
          "'unsafe-inline'", // Needed for Google Charts SVG styles and Tailwind
          "https://www.gstatic.com",
          "https://gstatic.com"
        ],
        fontSrc: ["'self'", "data:", "https://fonts.gstatic.com"],
        imgSrc: ["'self'", "data:", "https://www.gstatic.com", "https://gstatic.com"],
        connectSrc: [
          "'self'",
          "https://www.gstatic.com",
          "https://gstatic.com"
        ],
        objectSrc: ["'none'"],
        upgradeInsecureRequests: [],
      },
    },
    crossOriginEmbedderPolicy: false,
  })
);

// Basic Rate Limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
});
server.use(limiter);

// Mount compliance API routes
server.use(complianceApp);

// Serve static frontend assets from dist/
const distPath = path.join(__dirname, 'dist');
server.use(express.static(distPath));

// Also explicitly serve PROMPT_LOG.md if requested directly
server.get('/PROMPT_LOG.md', (req, res) => {
  res.sendFile(path.join(__dirname, 'PROMPT_LOG.md'));
});

// SPA routing fallback
server.get('*', (req, res) => {
  res.sendFile(path.join(distPath, 'index.html'));
});

const instance = server.listen(PORT, '0.0.0.0', () => {
  console.log(`[ShieldMask] Static Server + Metadata Compliance API listening on port ${PORT}`);
});

// Handle SIGTERM gracefully for Cloud Run
process.on('SIGTERM', () => {
  console.log('[ShieldMask] Received SIGTERM signal, shutting down gracefully...');
  instance.close(() => {
    console.log('[ShieldMask] Closed all active connections. Exiting process.');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('[ShieldMask] Received SIGINT signal, closing server.');
  instance.close(() => {
    process.exit(0);
  });
});

export { server, instance };
