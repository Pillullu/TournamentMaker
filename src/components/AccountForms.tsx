'use client';

import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, ArrowRight, LockKeyhole, Mail, UserRound, LogIn, UserPlus, ArrowLeft } from 'lucide-react';
import PhotoPicker from './PhotoPicker';
import { stagePhoto } from './ProfileProvider';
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

function PasswordField({ mode, confirm = false, onRecover }: {
  mode: Mode;
  confirm?: boolean;
  onRecover?: () => void;
}) {
  const [visible, setVisible] = useState(false);
  const login = mode === 'login';
  const id = confirm ? 'confirm' : 'password';
  const label = confirm ? 'Confirmar senha' : mode === 'reset' ? 'Nova senha' : 'Senha';
  return <div className="auth-field">
    <div className="field-heading">
      <label htmlFor={id}>{label}</label>
      {login && <button type="button" className="auth-link" onClick={onRecover}>Esqueci minha senha</button>}
    </div>
    <div className="input-wrap password-input">
      <LockKeyhole size={18} aria-hidden="true" />
      <input type={visible ? 'text' : 'password'} name={id} id={id} required
        minLength={login ? 1 : 8} autoComplete={login ? 'current-password' : 'new-password'}
        placeholder={confirm ? 'Repita a senha' : login ? 'Sua senha' : 'Mín. de 8 caracteres'} />
      <button type="button" className="icon-action reveal-button"
        aria-label={(visible ? 'Ocultar ' : 'Mostrar ') + (confirm ? 'confirmação de senha' : 'senha')}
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
  const [crest, setCrest] = useState<string>();
  const [reading, setReading] = useState(false);
  const signup = mode === 'signup';
  const forgot = mode === 'forgot';

  function changeMode(next: Mode) {
    setError('');
    setMessage('');
    setCrest(undefined);
    setMode(next);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || reading) return;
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
          let tip = '';
          if (crest && result.data.user) {
            try {
              stagePhoto(result.data.user.id, crest);
              tip = ' Entre neste navegador em até 24 horas para salvar a foto.';
            } catch { tip = ' Adicione sua foto em Editar perfil após entrar.'; }
          }
          changeMode('login');
          setMessage('Confira seu e-mail para confirmar o cadastro. Se já tem conta, use sua senha para entrar.' + tip);
        } else if (crest) {
          const { error } = await supabase().from('tm_perfis').upsert({ usuario: result.data.session.user.id, nome: name, foto: crest });
          if (!error) window.location.reload();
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
    if (busy || reading) return;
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

  return <section className="account-card auth-panel">
    {forgot || reset
      ? <h2>{reset ? 'Escolha uma nova senha' : 'Recuperar senha'}</h2>
      : <div className="auth-switch" role="group" aria-label="Acesso à conta">
        <button type="button" aria-pressed={!signup} disabled={busy || reading} onClick={() => changeMode('login')}>
          <LogIn size={18} aria-hidden="true" />Entrar
        </button>
        <button type="button" aria-pressed={signup} disabled={busy || reading} onClick={() => changeMode('signup')}>
          <UserPlus size={18} aria-hidden="true" />Cadastrar
        </button>
      </div>}
    <form key={mode} className="auth-form" onSubmit={submit}>
      <fieldset className="auth-form" disabled={busy || reading}>
        {forgot && <p className="tm-muted">Informe o e-mail da sua conta para receber o link de recuperação.</p>}
        {signup && <PhotoPicker profile name="perfil" crest={crest} disabled={busy || reading}
          reading={reading} setReading={setReading} setCrest={setCrest} setError={setError} />}
        {signup && <label>Nome de usuário
          <span className="input-wrap">
            <UserRound size={18} aria-hidden="true" />
            <input required name="name" maxLength={48} autoComplete="nickname" placeholder="Seu nome ou apelido" />
          </span>
        </label>}
        {!reset && <label>E-mail
          <span className="input-wrap">
            <Mail size={18} aria-hidden="true" />
            <input required name="email" type="email" autoComplete="email" placeholder="voce@exemplo.com" />
          </span>
        </label>}
        {!forgot && <PasswordField mode={mode} onRecover={() => changeMode('forgot')} />}
        {(signup || reset) && <PasswordField mode={mode} confirm />}
      </fieldset>
      {error && <p role="alert" className="tm-error">{error}</p>}
      {message && <p role="status">{message}</p>}
      <button type="submit" className="tm-primary" disabled={busy || reading}>
        {busy ? 'Aguarde…' : labels[mode]} <ArrowRight size={18} aria-hidden="true" />
      </button>
    </form>
    {forgot && <button className="auth-link" disabled={busy || reading} onClick={() => changeMode('login')}>
      <ArrowLeft size={16} aria-hidden="true" />Voltar para o login
    </button>}
    {!forgot && !reset && <>
      <div className="auth-divider">ou</div>
      <button type="button" disabled={busy || reading} className="tm-secondary discord-button" onClick={() => socialLogin('discord')}>
        <DiscordLogo />{signup ? 'Cadastrar com Discord' : 'Entrar com Discord'}
      </button>
      {googleEnabled && <button type="button" disabled={busy || reading} className="tm-secondary" onClick={() => socialLogin('google')}>Entrar com Google</button>}
      {signup && <p className="tm-muted social-tip">Já tem uma conta? Entre nela e escolha <strong>Vincular Discord</strong> para manter seus campeonatos.</p>}
    </>}
  </section>;
}
