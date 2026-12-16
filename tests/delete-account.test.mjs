import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deleteAccount } from '../supabase/functions/delete-account/handler.js';

const body = { accountId: 'current', confirmation: 'APAGAR' };
for (const [name, method, token, payload, status] of [
  ['preflight', 'OPTIONS', '', null, 200],
  ['método inválido', 'GET', '', null, 405],
  ['sem sessão', 'POST', '', body, 401],
  ['token inválido', 'POST', 'invalid', body, 401],
  ['outra conta', 'POST', 'valid', { ...body, accountId: 'another' }, 409],
  ['sem confirmação', 'POST', 'valid', { accountId: 'current' }, 400],
  ['conta confirmada', 'POST', 'valid', body, 200],
  ['erro do servidor', 'POST', 'valid', body, 500]
]) {
  test('exclusão de conta — ' + name, async () => {
    const deleted = [];
    const request = new Request('https://example.test', {
      method, headers: token ? { Authorization: 'Bearer ' + token } : {},
      body: payload ? JSON.stringify(payload) : undefined
    });
    const response = await deleteAccount(request, () => ({
      auth: { getUser: async jwt => ({ data: { user: jwt === 'valid' ? { id: 'current' } : null } }) },
      admin: { deleteUser: async id => { deleted.push(id); return { error: status === 500 }; } }
    }));
    assert.equal(response.status, status);
    assert.deepEqual(deleted, method === 'POST' && [200, 500].includes(status) ? ['current'] : []);
    if (method === 'POST') assert.equal((await response.json()).deleted, status === 200);
  });
}
