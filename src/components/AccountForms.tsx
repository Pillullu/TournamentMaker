'use client';

import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, ArrowRight } from 'lucide-react';
import DiscordLogo from './DiscordLogo';
import { socialError } from '@/lib/social-auth';
import { checkDiscordLogin, googleEnabled, supabase } from '@/lib/supabase';
import { useAccount } from './AccountProvider';

type Mode = 'login' | 'signup' | 'forgot' | 'reset';
const labels = {
  login: 'Entrar', signup: 'Criar conta', forgot: 'Enviar link de recuperação', reset: 'Salvar nova senha'
};

export function authMessage(error: unknown) {
  const code = (error as { code?: string })?.code;
  const message = socialError(code);
  if (message) return message;
  switch (code) {
    case 'invalid_credentials': return 'E-mail ou senha incorretos.';
    case 'email_not_confirmed': return 'Confirme seu e-mail antes de entrar.';
    case 'user_already_exists': return 'E-mail já cadastrado. Entre ou recupere sua senha.';
    case 'email_address_invalid': return 'Confira o endereço de e-mail.';
    case 'weak_password': return 'Escolha uma senha mais forte, combinando letras, números e símbolos.';
    case 'same_password': return 'Escolha uma senha diferente da anterior.';
    case 'over_email_send_rate_limit':
    case 'over_request_rate_limit': return 'Muitas tentativas. Aguarde um pouco e tente novamente.';
    case 'signup_disabled': return 'O cadastro está desativado neste projeto.';
    case 'otp_expired': return 'O link expirou. Solicite outro.';
    default: return 'Não foi possível concluir a operação. Confira a conexão e a configuração do Supabase.';
  }
}

function PasswordField({ mode }: { mode: Mode }) {
  const [visible, setVisible] = useState(false);
  const login = mode === 'login';
  return <div className="password-field">
    <label htmlFor="password">{mode === 'reset' ? 'Nova senha' : 'Senha'}</label>
    <div>
      <input type={visible ? 'text' : 'password'} name="password" id="password" required
        minLength={login ? 1 : 8} autoComplete={login ? 'current-password' : 'new-password'}
        placeholder={login ? 'Sua senha' : 'Pelo menos 8 caracteres'} />
      <button type="button" className="reveal-button" aria-label={visible ? 'Ocultar senha' : 'Mostrar senha'}
        onClick={() => setVisible(!visible)}>{visible ? <EyeOff size={18} /> : <Eye size={18} />}</button>
    </div>
  </div>;
}

export default function AccountForms({ reset = false }: { reset?: boolean }) {
  const { finishRecovery } = useAccount();
  const [mode, setMode] = useState<Mode>(reset ? 'reset' : 'login');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const signup = mode === 'signup';
  const forgot = mode === 'forgot';

  function changeMode(next: Mode) {
    setError('');
    setMessage('');
    setMode(next);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    const email = String(form.get('email') ?? '').trim();
    const name = String(form.get('name') ?? '').trim();
    const password = String(form.get('password') ?? '');
    const redirectTo = window.location.origin + '/conta';
    setError('');
    setMessage('');
    if (signup && !name) return setError('Preencha o nome de exibição.');
    if ((signup || reset) && password !== form.get('confirm')) return setError('As senhas precisam ser iguais.');
    setBusy(true);
    try {
      const auth = supabase().auth;
      if (signup) {
        const result = await auth.signUp({ email, password, options: {
          emailRedirectTo: redirectTo, data: { display_name: name }
        } });
        if (result.error) throw result.error;
        if (!result.data.session) {
          changeMode('login');
          setMessage('Confira seu e-mail para confirmar o cadastro. Se já tem conta, use sua senha para entrar.');
        }
      } else if (forgot) {
        const result = await auth.resetPasswordForEmail(email, { redirectTo });
        if (result.error) throw result.error;
        setMessage('Se o e-mail estiver cadastrado, você receberá um link para escolher uma nova senha.');
      } else if (reset) {
        const result = await auth.updateUser({ password });
        if (result.error) throw result.error;
        finishRecovery();
      } else {
        const result = await auth.signInWithPassword({ email, password });
        if (result.error) throw result.error;
      }
    } catch (failure) { setError(authMessage(failure)); }
    finally { setBusy(false); }
  }

  async function socialLogin(provider: 'discord' | 'google') {
    if (busy) return;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      if (provider === 'discord' && !await checkDiscordLogin()) {
        setError('O login com Discord ainda não foi ativado no Supabase. Use seu e-mail por enquanto.');
        setBusy(false);
        return;
      }
      const { error } = await supabase().auth.signInWithOAuth({
        provider, options: { redirectTo: window.location.origin + '/conta' }
      });
      if (error) throw error;
    } catch (failure) { setError(authMessage(failure)); setBusy(false); }
  }

  return <section className="panel tm-section auth-panel">
    {forgot || reset
      ? <h2>{reset ? 'Escolha uma nova senha' : 'Recuperar senha'}</h2>
      : <div className="auth-switch">
        <button type="button" aria-pressed={!signup} disabled={busy} onClick={() => changeMode('login')}>Entrar</button>
        <button type="button" aria-pressed={signup} disabled={busy} onClick={() => changeMode('signup')}>Cadastrar</button>
      </div>}
    <form key={mode} className="auth-form" onSubmit={submit}>
      {signup && <label>Nome de exibição<input required name="name" maxLength={48} autoComplete="nickname" /></label>}
      {!reset && <label>E-mail<input required name="email" type="email" autoComplete="email" placeholder="voce@exemplo.com" /></label>}
      {!forgot && <PasswordField mode={mode} />}
      {(signup || reset) && <label>Confirmar senha<input required name="confirm" type="password" autoComplete="new-password" minLength={8} /></label>}
      {mode === 'login' && <button type="button" className="text-action" onClick={() => changeMode('forgot')} disabled={busy}>Esqueci minha senha</button>}
      {error && <p role="alert" className="tm-error">{error}</p>}
      {message && <p role="status">{message}</p>}
      <button type="submit" className="tm-primary" disabled={busy}>
        {busy ? 'Aguarde…' : labels[mode]} <ArrowRight size={18}/>
      </button>
    </form>
    {forgot && <button className="text-action" disabled={busy} onClick={() => changeMode('login')}>Voltar para o login</button>}
    {!forgot && !reset && <>
      <div className="auth-divider">ou</div>
      <button type="button" disabled={busy} className="tm-secondary discord-button" onClick={() => socialLogin('discord')}>
        <DiscordLogo />{signup ? 'Cadastrar com Discord' : 'Entrar com Discord'}
      </button>
      {googleEnabled && <button type="button" disabled={busy} className="tm-secondary" onClick={() => socialLogin('google')}>Entrar com Google</button>}
      <p className="tm-muted social-tip">Já tem torneios em outra conta? Entre nela primeiro e escolha <strong>Vincular Discord</strong>.</p>
    </>}
  </section>;
}
