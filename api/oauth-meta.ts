import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  handleOAuthAuthorizationServer,
  handleOAuthProtectedResource,
} from '../server/mcpOAuth.ts';

export default function handler(req: IncomingMessage, res: ServerResponse) {
  const url = new URL(req.url || '/', 'http://localhost');
  const kind = url.searchParams.get('kind') || '';
  if (kind === 'resource' || url.pathname.includes('oauth-protected-resource')) {
    handleOAuthProtectedResource(res);
    return;
  }
  handleOAuthAuthorizationServer(res);
}
