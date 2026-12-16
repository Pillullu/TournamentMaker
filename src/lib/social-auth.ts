import type { User } from '@supabase/supabase-js';

export function discordIdentity(user: User) {
  return user.identities?.find(identity => identity.provider === 'discord');
}

export function socialError(code?: string) {
  switch (code) {
    case 'manual_linking_disabled': return 'A vinculação de contas ainda está desativada no Supabase.';
    case 'identity_already_exists': return 'Essa conta já está vinculada a um perfil. Use outro login ou entre no perfil vinculado.';
    case 'provider_disabled':
    case 'oauth_provider_not_supported': return 'Este método de login ainda não está ativo no Supabase.';
    case 'access_denied': return 'Autorização cancelada. Você pode tentar novamente.';
    case 'provider_email_needs_verification': return 'Confirme seu e-mail no provedor antes de continuar.';
    default: return '';
  }
}
