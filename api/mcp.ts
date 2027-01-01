import type { IncomingMessage, ServerResponse } from 'node:http';
import { handleMcpRequest } from '../server/mcpOAuth.ts';

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  await handleMcpRequest(req, res);
}
