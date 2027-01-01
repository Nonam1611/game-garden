import type { IncomingMessage, ServerResponse } from 'node:http';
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
} from '../server/mcpOAuth.ts';

/**
 * Single consolidated Vercel serverless entry point for all API, OAuth 2.1,
 * discovery metadata, and MCP routes so they share one Node.js runtime,
 * signing secret, local session store, and garden snapshot cache.
 */
export default async function handler(req: IncomingMessage, res: ServerResponse) {
  try {
    const url = new URL(req.url || '/', 'http://localhost');
    const route = url.searchParams.get('route') || '';
    const pathname = url.pathname;

    if (route === 'auth-local' || pathname === '/api/auth/local') {
      await handleLocalAuth(req, res);
      return;
    }
    if (route === 'garden-save' || pathname === '/api/garden/save') {
      await handleGardenSave(req, res);
      return;
    }
    if (route === 'link-token' || pathname === '/api/mcp/link-token') {
      await handleCreateLinkToken(req, res);
      return;
    }
    if (
      route === 'meta-resource' ||
      pathname === '/.well-known/oauth-protected-resource' ||
      pathname === '/.well-known/oauth-protected-resource/mcp'
    ) {
      handleOAuthProtectedResource(res);
      return;
    }
    if (route === 'meta-server' || pathname === '/.well-known/oauth-authorization-server') {
      handleOAuthAuthorizationServer(res);
      return;
    }
    if (route === 'oauth-register' || pathname === '/oauth/register') {
      await handleOAuthRegister(req, res);
      return;
    }
    if (route === 'oauth-authorize' || pathname === '/oauth/authorize') {
      handleOAuthAuthorize(req, res);
      return;
    }
    if (route === 'oauth-approve' || pathname === '/oauth/authorize/approve') {
      await handleOAuthApprove(req, res);
      return;
    }
    if (route === 'oauth-token' || pathname === '/oauth/token') {
      await handleOAuthToken(req, res);
      return;
    }
    if (route === 'oauth-revoke' || pathname === '/oauth/revoke') {
      handleOAuthRevoke(res);
      return;
    }
    if (route === 'mcp' || pathname === '/mcp' || pathname === '/mcp/') {
      await handleMcpRequest(req, res);
      return;
    }

    res.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ error: 'not_found' }));
  } catch (err) {
    console.error('[api/index] unhandled error:', err instanceof Error ? err.message : 'unknown');
    if (!res.headersSent) {
      res.writeHead(500, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
      });
    }
    if (!res.writableEnded) {
      res.end(
        JSON.stringify({
          error: 'internal_error',
          message: 'Lỗi máy chủ tạm thời. Vui lòng thử lại sau.',
        })
      );
    }
  }
}
