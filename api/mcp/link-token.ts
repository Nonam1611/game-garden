import type { IncomingMessage, ServerResponse } from 'node:http';
import { handleCreateLinkToken } from '../../server/mcpOAuth.ts';

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  await handleCreateLinkToken(req, res);
}
