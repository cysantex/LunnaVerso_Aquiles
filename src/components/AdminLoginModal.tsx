import { useEffect, useState } from 'react';
import { Lock, LogOut, X } from 'lucide-react';
import type { User } from 'firebase/auth';
import { signInAdminWithGoogle, signOutAdmin } from '../lib/firebase';
import { GoogleSignInButton } from './GoogleSignInButton';

interface AdminLoginModalProps {
  open: boolean;
  user: User | null;
  isAdmin: boolean;
  onClose: () => void;
  onAdminReady: () => void;
}

export function AdminLoginModal({
  open,
  user,
  isAdmin,
  onClose,
  onAdminReady,
}: AdminLoginModalProps) {
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (open && user && isAdmin) {
      onAdminReady();
    }
  }, [open, user, isAdmin, onAdminReady]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleSignIn = async () => {
    setBusy(true);
    setErrorMsg('');
    try {
      await signInAdminWithGoogle();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Falha ao entrar com o Google.';
      if (!msg.includes('popup-closed-by-user')) {
        setErrorMsg(msg);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    setBusy(true);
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
        className="w-full max-w-md border p-7 sm:p-8"
        style={{
          backgroundColor: 'var(--portal-surface)',
          borderColor: 'var(--portal-border-strong)',
        }}
      >
        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            <p className="text-xs font-mono mb-1.5" style={{ color: 'var(--portal-accent)' }}>
              Acesso editorial
            </p>
            <h2 id="admin-login-title" className="font-serif text-3xl font-medium">
              Área da Autora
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

        {!user ? (
          <>
            <p className="text-sm leading-relaxed mb-7" style={{ color: 'var(--portal-muted)' }}>
              Entre com sua conta Google autorizada para publicar novas crônicas, adicionar
              ilustrações por link público, criar divisões do portal e ajustar a identidade visual.
            </p>

            {errorMsg && (
              <p className="text-xs text-red-400 mb-4" role="alert">
                {errorMsg}
              </p>
            )}

            <GoogleSignInButton
              onClick={() => void handleSignIn()}
              disabled={busy}
              label={busy ? 'Entrando...' : 'Entrar com o Google'}
              className="w-full"
            />
          </>
        ) : !isAdmin ? (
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
                <span>Conta sem permissão administrativa</span>
              </div>
              <p className="text-xs" style={{ color: 'var(--portal-muted)' }}>
                Você entrou como <strong>{user.email}</strong>. Para liberar o acesso da autora,
                peça à proprietária do portal para adicionar este e-mail na aba{' '}
                <em>Tema &amp; Acessos</em> do Painel ADM.
              </p>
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
