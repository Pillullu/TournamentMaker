import test from 'node:test';
import assert from 'node:assert/strict';
import { discordIdentity, socialError } from '../src/lib/social-auth.ts';

test('reconhece o Discord mesmo quando o e-mail é a identidade principal', () => {
  const discord = { provider: 'discord', identity_data: { preferred_username: 'teste' } };
  const user = { identities: [{ provider: 'email' }, discord] };
  assert.equal(discordIdentity(user), discord);
});

test('não confunde dados de perfil com identidade vinculada', () => {
  assert.equal(discordIdentity({ user_metadata: { provider: 'discord' } }), undefined);
  assert.equal(discordIdentity({ identities: [{ provider: 'google' }] }), undefined);
});

test('distingue cancelamento, conflito e configuração sem exibir o erro recebido', () => {
  assert.match(socialError('identity_already_exists'), /já está vinculada/);
  assert.match(socialError('access_denied'), /cancelada/);
  assert.match(socialError('manual_linking_disabled'), /vinculação/);
  assert.match(socialError('provider_disabled'), /ativo/);
  assert.equal(socialError('texto externo'), '');
});
