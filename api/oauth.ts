import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  handleOAuthApprove,
  handleOAuthAuthorize,
  handleOAuthRegister,
  handleOAuthRevoke,
  handleOAuthToken,
} from '../server/mcpOAuth.ts';

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  const url = new URL(req.url || '/', 'http://localhost');
  const action = url.searchParams.get('action') || '';

  if (action === 'register') {
    await handleOAuthRegister(req, res);
    return;
  }
  if (action === 'authorize') {
    handleOAuthAuthorize(req, res);
    return;
  }
  if (action === 'approve') {
    await handleOAuthApprove(req, res);
    return;
  }
  if (action === 'token') {
    await handleOAuthToken(req, res);
    return;
  }
  if (action === 'revoke') {
    handleOAuthRevoke(res);
    return;
  }

  res.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify({ error: 'not_found' }));
}
