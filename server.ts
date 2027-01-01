import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import express from 'express';
import cookieParser from 'cookie-parser';
import { createServer as createViteServer } from 'vite';
import {
  handleCreateLinkToken,
  handleGardenSave,
  handleLocalAuth,
  handleMcpRequest,
  handleOAuthApprove,
  handleOAuthAuthorizationServer,
  handleOAuthAuthorize,
  handleOAuthProtectedResource,
  handleOAuthRegister,
  handleOAuthRevoke,
  handleOAuthToken,
} from './server/mcpOAuth.ts';

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(cookieParser());

  // OAuth 2.1 Discovery Metadata (RFC 9728 & RFC 8414)
  app.get('/.well-known/oauth-protected-resource', (_req, res) => {
    handleOAuthProtectedResource(res);
  });
  app.get('/.well-known/oauth-protected-resource/mcp', (_req, res) => {
    handleOAuthProtectedResource(res);
  });
  app.get('/.well-known/oauth-authorization-server', (_req, res) => {
    handleOAuthAuthorizationServer(res);
  });

  // OAuth 2.1 Endpoints (Dynamic Registration, Consent, PKCE Token Exchange, Revoke)
  app.all('/oauth/register', (req, res) => {
    void handleOAuthRegister(req, res);
  });
  app.get('/oauth/authorize', (req, res) => {
    handleOAuthAuthorize(req, res);
  });
  app.post('/oauth/authorize/approve', (req, res) => {
    void handleOAuthApprove(req, res);
  });
  app.all('/oauth/token', (req, res) => {
    void handleOAuthToken(req, res);
  });
  app.post('/oauth/revoke', (_req, res) => {
    handleOAuthRevoke(res);
  });

  // Local Username + PIN auth endpoint (GET restores HttpOnly session, POST registers/logs in/logs out)
  app.all('/api/auth/local', (req, res) => {
    void handleLocalAuth(req, res);
  });

  // Supabase cloud save/load for local Username + PIN accounts
  app.all('/api/garden/save', (req, res) => {
    void handleGardenSave(req, res);
  });

  // Signed-in user link token endpoint (accepts local session token or Firebase ID token)
  app.post('/api/mcp/link-token', (req, res) => {
    void handleCreateLinkToken(req, res);
  });

  // Streamable HTTP MCP Endpoint
  app.all(['/mcp', '/mcp/'], (req, res) => {
    void handleMcpRequest(req, res);
  });

  const httpServer = http.createServer(app);
  const distDir = path.resolve(process.cwd(), 'dist');
  const isProd = process.env['NODE_ENV'] === 'production' && fs.existsSync(distDir);

  if (isProd) {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const enableHmr = process.env['ENABLE_HMR'] === 'true' && process.env['DISABLE_HMR'] !== 'true';
    if (!enableHmr) {
      app.get('/@vite/client', (_req, res) => {
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store');
        res.send(`
const sheets = new Map();
export function updateStyle(id, content) {
  let style = sheets.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
    sheets.set(id, style);
  } else {
    style.textContent = content;
  }
}
export function removeStyle(id) {
  const style = sheets.get(id);
  if (style) {
    style.remove();
    sheets.delete(id);
  }
}
export function injectQuery(url, queryToInject) {
  if (!url || !queryToInject) return url;
  return url.includes('?') ? url + '&' + queryToInject : url + '?' + queryToInject;
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    invalidate() {},
    decline() {},
    on() {},
    off() {},
    send() {},
  };
}
export class ErrorOverlay extends HTMLElement {}
`);
      });
    }
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: enableHmr ? { server: httpServer } : false,
        ws: enableHmr ? undefined : false,
        watch: enableHmr ? {} : null,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const port = Number(process.env['PORT'] || 3000);
  httpServer.listen(port, '0.0.0.0', () => {
    console.log(`Vườn Mầm server listening on http://localhost:${port}`);
  });
}

void startServer();
