import { useEffect, useState } from 'react';
import {
  Check,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  changeCurrentUserPassword,
  FIREBASE_CONSOLE_AUTH_PROVIDERS_URL,
  formatAuthError,
  requestPasswordReset,
  signInAdminWithEmail,
  signInAdminWithGoogle,
  signOutAdmin,
} from '../lib/firebase';
import { completeInitialPasswordChange } from '../lib/portalService';
import { GoogleSignInButton } from './GoogleSignInButton';

interface AdminLoginModalProps {
  open: boolean;
  user: User | null;
  isAdmin: boolean;
  isDeactivated?: boolean;
  mustChangePassword: boolean;
  onClose: () => void;
  onAdminReady: () => void;
  onPasswordSetupComplete: () => void;
}

export function AdminLoginModal({
  open,
  user,
  isAdmin,
  isDeactivated = false,
  mustChangePassword,
  onClose,
  onAdminReady,
  onPasswordSetupComplete,
}: AdminLoginModalProps) {
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  // Email + Password sign-in fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [resetMode, setResetMode] = useState(false);

  // Forced first-login password setup fields
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);

  useEffect(() => {
    if (open && user && isAdmin && !mustChangePassword) {
      onAdminReady();
    }
  }, [open, user, isAdmin, mustChangePassword, onAdminReady]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !(user && isAdmin && mustChangePassword)) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose, user, isAdmin, mustChangePassword]);

  if (!open) return null;

  const showProviderSetupHint = errorMsg.includes('Firebase Console');

  const handleEmailSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrorMsg('');
    setInfoMsg('');
    try {
      await signInAdminWithEmail(email, password);
      setPassword('');
    } catch (err) {
      setErrorMsg(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handlePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrorMsg('');
    setInfoMsg('');
    try {
      await requestPasswordReset(email);
      setInfoMsg(
        'Se este e-mail estiver cadastrado, enviamos um link para você redefinir sua senha. Confira também a caixa de spam.'
      );
    } catch (err) {
      setErrorMsg(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setBusy(true);
    setErrorMsg('');
    setInfoMsg('');
    try {
      await signInAdminWithGoogle();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Falha ao entrar com o Google.';
      if (!msg.includes('popup-closed-by-user')) {
        setErrorMsg(formatAuthError(err));
      }
    } finally {
      setBusy(false);
    }
  };

  const handleCompletePasswordSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setErrorMsg('');

    if (newPassword.length < 8) {
      setErrorMsg('Escolha uma senha com pelo menos 8 caracteres.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg('As duas senhas não coincidem. Verifique e tente novamente.');
      return;
    }

    setBusy(true);
    try {
      await changeCurrentUserPassword(newPassword);
      await completeInitialPasswordChange(user.uid);
      setNewPassword('');
      setConfirmPassword('');
      onPasswordSetupComplete();
    } catch (err) {
      setErrorMsg(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    setBusy(true);
    setErrorMsg('');
    setInfoMsg('');
    try {
      await signOutAdmin();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[75] flex items-center justify-center p-4"
      style={{ backgroundColor: 'var(--portal-scrim)' }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-login-title"
    >
      <div
        className="w-full max-w-md border p-7 sm:p-8 max-h-[92vh] overflow-y-auto"
        style={{
          backgroundColor: 'var(--portal-surface)',
          borderColor: 'var(--portal-border-strong)',
        }}
      >
        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            <p className="text-xs font-mono mb-1.5" style={{ color: 'var(--portal-accent)' }}>
              {user && isAdmin && mustChangePassword ? 'Primeiro acesso' : 'Acesso editorial'}
            </p>
            <h2 id="admin-login-title" className="font-serif text-3xl font-medium">
              {user && isAdmin && mustChangePassword
                ? 'Crie sua senha pessoal'
                : 'Área da Autora'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="p-1.5 opacity-70 hover:opacity-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* STATE 1: NOT SIGNED IN -> EMAIL + PASSWORD PRIMARY, GOOGLE SECONDARY FOR OWNER */}
        {!user ? (
          resetMode ? (
            <form onSubmit={(e) => void handlePasswordReset(e)} className="space-y-4">
              <p className="text-sm leading-relaxed" style={{ color: 'var(--portal-muted)' }}>
                Informe o e-mail cadastrado no portal para receber um link de redefinição de senha.
              </p>

              {errorMsg && (
                <p className="text-xs text-red-400 leading-relaxed" role="alert">
                  {errorMsg}
                </p>
              )}
              {infoMsg && (
                <div
                  className="p-3.5 border text-xs leading-relaxed flex items-start gap-2"
                  style={{
                    borderColor: 'var(--portal-border-strong)',
                    backgroundColor: 'var(--portal-bg)',
                  }}
                >
                  <Check
                    className="w-4 h-4 shrink-0 mt-0.5"
                    style={{ color: 'var(--portal-accent)' }}
                  />
                  <span>{infoMsg}</span>
                </div>
              )}

              <div>
                <label
                  htmlFor="reset-email"
                  className="block text-xs font-medium mb-1.5"
                  style={{ color: 'var(--portal-muted)' }}
                >
                  E-mail cadastrado
                </label>
                <input
                  id="reset-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="autora@email.com"
                  className="w-full px-3.5 py-2.5 text-sm border bg-transparent focus:outline-none"
                  style={{
                    borderColor: 'var(--portal-border-strong)',
                    color: 'var(--portal-text)',
                  }}
                />
              </div>

              <div className="flex items-center justify-between gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setResetMode(false);
                    setErrorMsg('');
                    setInfoMsg('');
                  }}
                  className="text-xs underline cursor-pointer"
                  style={{ color: 'var(--portal-muted)' }}
                >
                  Voltar ao login
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium transition-opacity hover:opacity-90 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                  style={{
                    backgroundColor: 'var(--portal-accent)',
                    color: 'var(--portal-accent-fg)',
                  }}
                >
                  <Mail className="w-4 h-4" />
                  {busy ? 'Enviando...' : 'Enviar link'}
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-6">
              <p className="text-sm leading-relaxed" style={{ color: 'var(--portal-muted)' }}>
                Entre com seu e-mail cadastrado e a senha criada pelo link enviado para a sua caixa
                de entrada — sem precisar vincular sua conta do Google.
              </p>

              <form onSubmit={(e) => void handleEmailSignIn(e)} className="space-y-4">
                {errorMsg && (
                  <div
                    className="p-3.5 border text-xs text-red-400 leading-relaxed space-y-2"
                    style={{ borderColor: 'rgba(239,68,68,0.4)' }}
                    role="alert"
                  >
                    <p>{errorMsg}</p>
                    {showProviderSetupHint && (
                      <a
                        href={FIREBASE_CONSOLE_AUTH_PROVIDERS_URL}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 underline font-medium text-[#EDE6D8]"
                      >
                        Abrir configuração no Firebase Console
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                )}

                <div>
                  <label
                    htmlFor="login-email"
                    className="block text-xs font-medium mb-1.5"
                    style={{ color: 'var(--portal-muted)' }}
                  >
                    E-mail
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="seuemail@exemplo.com"
                    className="w-full px-3.5 py-2.5 text-sm border bg-transparent focus:outline-none"
                    style={{
                      borderColor: 'var(--portal-border-strong)',
                      color: 'var(--portal-text)',
                    }}
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="login-password"
                      className="text-xs font-medium"
                      style={{ color: 'var(--portal-muted)' }}
                    >
                      Senha
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setResetMode(true);
                        setErrorMsg('');
                        setInfoMsg('');
                      }}
                      className="text-[11px] hover:underline cursor-pointer"
                      style={{ color: 'var(--portal-muted)' }}
                    >
                      Esqueci minha senha
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Digite sua senha"
                      className="w-full pl-3.5 pr-10 py-2.5 text-sm border bg-transparent focus:outline-none"
                      style={{
                        borderColor: 'var(--portal-border-strong)',
                        color: 'var(--portal-text)',
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 opacity-70 hover:opacity-100 cursor-pointer"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium transition-opacity hover:opacity-90 disabled:opacity-50 cursor-pointer"
                  style={{
                    backgroundColor: 'var(--portal-accent)',
                    color: 'var(--portal-accent-fg)',
                  }}
                >
                  <KeyRound className="w-4 h-4" />
                  {busy ? 'Entrando...' : 'Entrar com e-mail e senha'}
                </button>
              </form>

              <div className="pt-4 border-t space-y-3" style={{ borderColor: 'var(--portal-border)' }}>
                <p className="text-[11px] text-center" style={{ color: 'var(--portal-muted)' }}>
                  Proprietária do portal? Entre com sua conta administrativa:
                </p>
                <GoogleSignInButton
                  onClick={() => void handleGoogleSignIn()}
                  disabled={busy}
                  label={busy ? 'Entrando...' : 'Entrar com o Google'}
                  className="w-full"
                />
              </div>
            </div>
          )
        ) : isAdmin && mustChangePassword ? (
          /* STATE 2: FIRST-LOGIN MANDATORY PERSONAL PASSWORD SETUP */
          <form onSubmit={(e) => void handleCompletePasswordSetup(e)} className="space-y-4">
            <div
              className="p-4 border text-xs leading-relaxed flex items-start gap-2.5"
              style={{
                borderColor: 'var(--portal-border)',
                backgroundColor: 'var(--portal-bg)',
              }}
            >
              <ShieldCheck
                className="w-4 h-4 shrink-0 mt-0.5"
                style={{ color: 'var(--portal-accent)' }}
              />
              <div>
                <p className="font-medium mb-0.5" style={{ color: 'var(--portal-text)' }}>
                  Bem-vinda, {user.email}
                </p>
                <p style={{ color: 'var(--portal-muted)' }}>
                  Você acessou com a senha inicial temporária. Defina agora a sua própria senha
                  secreta para liberar o Estúdio Editorial.
                </p>
              </div>
            </div>

            {errorMsg && (
              <p className="text-xs text-red-400 leading-relaxed" role="alert">
                {errorMsg}
              </p>
            )}

            <div>
              <label
                htmlFor="new-personal-password"
                className="block text-xs font-medium mb-1.5"
                style={{ color: 'var(--portal-muted)' }}
              >
                Sua nova senha (mínimo 8 caracteres)
              </label>
              <div className="relative">
                <input
                  id="new-personal-password"
                  type={showNewPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Crie uma senha só sua"
                  className="w-full pl-3.5 pr-10 py-2.5 text-sm border bg-transparent focus:outline-none"
                  style={{
                    borderColor: 'var(--portal-border-strong)',
                    color: 'var(--portal-text)',
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword((v) => !v)}
                  aria-label={showNewPassword ? 'Ocultar senha' : 'Mostrar senha'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 opacity-70 hover:opacity-100 cursor-pointer"
                >
                  {showNewPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="confirm-personal-password"
                className="block text-xs font-medium mb-1.5"
                style={{ color: 'var(--portal-muted)' }}
              >
                Confirmar nova senha
              </label>
              <input
                id="confirm-personal-password"
                type={showNewPassword ? 'text' : 'password'}
                required
                minLength={8}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repita a nova senha"
                className="w-full px-3.5 py-2.5 text-sm border bg-transparent focus:outline-none"
                style={{
                  borderColor: 'var(--portal-border-strong)',
                  color: 'var(--portal-text)',
                }}
              />
            </div>

            <div className="flex items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={() => void handleSignOut()}
                disabled={busy}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs border cursor-pointer whitespace-nowrap"
                style={{ borderColor: 'var(--portal-border-strong)' }}
              >
                <LogOut className="w-3.5 h-3.5" />
                Sair
              </button>
              <button
                type="submit"
                disabled={busy}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium transition-opacity hover:opacity-90 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                style={{
                  backgroundColor: 'var(--portal-accent)',
                  color: 'var(--portal-accent-fg)',
                }}
              >
                {busy ? 'Salvando senha...' : 'Salvar senha e entrar'}
              </button>
            </div>
          </form>
        ) : !isAdmin ? (
          /* STATE 3: SIGNED IN WITHOUT ADMIN PERMISSION */
          <>
            <div
              className="p-4 border mb-6 text-sm leading-relaxed"
              style={{
                borderColor: 'var(--portal-border)',
                backgroundColor: 'var(--portal-bg)',
              }}
            >
              <div className="flex items-center gap-2 font-medium mb-1.5">
                <Lock className="w-4 h-4" style={{ color: 'var(--portal-accent)' }} />
                <span>
                  {isDeactivated
                    ? 'Acesso temporariamente desativado'
                    : 'Conta sem permissão administrativa'}
                </span>
              </div>
              {isDeactivated ? (
                <p className="text-xs" style={{ color: 'var(--portal-muted)' }}>
                  O acesso de <strong>{user.email}</strong> foi desativado temporariamente pela
                  proprietária do portal. Caso precise voltar a editar, peça para reativá-lo na aba{' '}
                  <em>Tema, Instagram &amp; Acessos</em> do Painel ADM.
                </p>
              ) : (
                <p className="text-xs" style={{ color: 'var(--portal-muted)' }}>
                  Você entrou como <strong>{user.email}</strong>. Para liberar o acesso da autora,
                  peça à proprietária do portal para cadastrar este e-mail na aba{' '}
                  <em>Tema, Instagram &amp; Acessos</em> do Painel ADM.
                </p>
              )}
            </div>

            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => void handleSignOut()}
                disabled={busy}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm border cursor-pointer whitespace-nowrap"
                style={{ borderColor: 'var(--portal-border-strong)' }}
              >
                <LogOut className="w-4 h-4" />
                Sair desta conta
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium cursor-pointer whitespace-nowrap"
                style={{
                  backgroundColor: 'var(--portal-accent)',
                  color: 'var(--portal-accent-fg)',
                }}
              >
                Voltar à leitura
              </button>
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}
