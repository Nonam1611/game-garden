import type { IncomingMessage, ServerResponse } from 'node:http';
import { handleLocalAuth } from '../../server/mcpOAuth.ts';

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  await handleLocalAuth(req, res);
}
