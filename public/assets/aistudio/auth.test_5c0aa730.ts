import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import test from 'node:test';

process.env.MCP_OAUTH_SECRET = 'test-secret-0123456789-0123456789';
delete process.env.SUPABASE_URL;
const { handleLocalAuth } = await import('../server/mcpOAuth');

async function call(body: Record<string, unknown>) {
  const req = Object.assign(Readable.from([Buffer.from(JSON.stringify(body))]), {
    method: 'POST', url: '/api/auth/local', headers: {}, socket: { remoteAddress: '1.1.1.1' },
  });
  let status = 0;
  let data: any = {};
  const res = {
    setHeader() {},
    writeHead(code: number) { status = code; return this; },
    end(text: string) { data = JSON.parse(text); },
  };
  await handleLocalAuth(req as never, res as never);
  return { status, data };
}

test('PIN tạo mới phải từ 6 ký tự', async () => {
  assert.equal((await call({ mode: 'register', username: 'Lan', pin: '1234' })).status, 400);
});
test('token tài khoản không đọc được salt hay hash', async () => {
  const { data } = await call({ mode: 'register', username: 'Minh', pin: '482913' });
  const plain = data.accountToken.split(/[._]/).map((p: string) => Buffer.from(p, 'base64url').toString()).join('');
  assert.ok(data.accountToken.startsWith('vmu_e1.'));
  assert.doesNotMatch(plain, /salt|hash|Minh/);
  assert.equal((await call({ mode: 'login', username: 'Minh', pin: '482913' })).status, 200);
});
test('thử sai quá 8 lần thì bị khóa', async () => {
  await call({ mode: 'register', username: 'Hoa', pin: '111222' });
  for (let i = 0; i < 8; i++) assert.equal((await call({ mode: 'login', username: 'Hoa', pin: '000000' })).status, 401);
  assert.equal((await call({ mode: 'login', username: 'Hoa', pin: '111222' })).status, 429);
});
