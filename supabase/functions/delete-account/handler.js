const headers = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, x-client-info, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Cache-Control': 'no-store'
};

export async function deleteAccount(request, getClients) {
  const reply = (status) => Response.json({ deleted: status === 200 }, { status, headers });
  if (request.method === 'OPTIONS') return new Response(null, { headers });
  if (request.method !== 'POST') return reply(405);
  const token = request.headers.get('authorization')?.match(/^Bearer (\S+)$/i)?.[1];
  if (!token) return reply(401);
  const body = await request.json().catch(() => null);
  if (body?.confirmation !== 'APAGAR' || !body.accountId) return reply(400);

  try {
    const { auth, admin } = getClients();
    const { data: { user }, error } = await auth.getUser(token);
    if (error || !user?.id || user.is_anonymous) return reply(401);
    // A conta exibida na confirmação pode ter mudado em outra aba.
    if (body.accountId !== user.id) return reply(409);
    const result = await admin.deleteUser(user.id);
    return reply(result.error ? 500 : 200);
  } catch {
    return reply(500);
  }
}
