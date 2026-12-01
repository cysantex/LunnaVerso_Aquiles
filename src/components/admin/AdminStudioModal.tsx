import { useMemo, useState } from 'react';
import {
  BookOpen,
  Edit3,
  Eye,
  EyeOff,
  FolderKanban,
  KeyRound,
  LogOut,
  Palette,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  addAdminMember,
  createChronicle,
  createSection,
  deleteChronicle,
  deleteSectionSafely,
  savePortalConfig,
  seedStarterPortalData,
  setAdminMemberActive,
  updateChronicle,
  updateSection,
  type ChronicleInput,
  type SectionInput,
} from '../../lib/portalService';
import {
  changePasswordWithCurrentPassword,
  formatAuthError,
  signOutAdmin,
} from '../../lib/firebase';
import type {
  AdminMember,
  Chronicle,
  PortalConfig,
  PortalSection,
} from '../../types/portal';
import { ConfirmDialog } from '../ConfirmDialog';
import { SmartIllustration } from '../SmartIllustration';
import { ChronicleEditorPanel } from './ChronicleEditorPanel';
import { SectionsManagerPanel } from './SectionsManagerPanel';
import { ThemeAndAccessPanel } from './ThemeAndAccessPanel';

type AdminTab = 'chronicles' | 'sections' | 'theme';

interface AdminStudioModalProps {
  open: boolean;
  user: User;
  isBootstrappedAdmin: boolean;
  config: PortalConfig;
  sections: PortalSection[];
  chronicles: Chronicle[];
  adminMembers: AdminMember[];
  hasFirestoreData: boolean;
  onClose: () => void;
}

export function AdminStudioModal({
  open,
  user,
  isBootstrappedAdmin,
  config,
  sections,
  chronicles,
  adminMembers,
  hasFirestoreData,
  onClose,
}: AdminStudioModalProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('chronicles');
  const [editingChronicle, setEditingChronicle] = useState<Chronicle | null | 'new'>(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState('');

  // Optional password change dialog for email/password authors
  const isPasswordUser = user.providerData.some((p) => p.providerId === 'password');
  const [passwordDialogOpen, setPasswordDialogOpen] = useState(false);
  const [currentPwd, setCurrentPwd] = useState('');
  const [nextPwd, setNextPwd] = useState('');
  const [confirmNextPwd, setConfirmNextPwd] = useState('');
  const [pwdError, setPwdError] = useState('');
  const [pwdSuccess, setPwdSuccess] = useState('');

  const [pendingDelete, setPendingDelete] = useState<
    | { type: 'chronicle'; item: Chronicle }
    | { type: 'section'; item: PortalSection }
    | { type: 'deactivateAdmin'; item: AdminMember }
    | null
  >(null);

  const sectionMap = useMemo(() => {
    const map: Record<string, PortalSection> = {};
    for (const sec of sections) map[sec.id] = sec;
    return map;
  }, [sections]);

  const chronicleCountBySection = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const c of chronicles) {
      if (c.sectionId) {
        counts[c.sectionId] = (counts[c.sectionId] ?? 0) + 1;
      }
    }
    return counts;
  }, [chronicles]);

  if (!open) return null;

  const handleSaveChronicle = async (input: ChronicleInput) => {
    setBusy(true);
    setActionError('');
    try {
      if (editingChronicle && editingChronicle !== 'new') {
        await updateChronicle(editingChronicle.id, input);
      } else {
        await createChronicle(input, user.uid);
      }
      setEditingChronicle(null);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Erro ao salvar crônica.');
      throw err;
    } finally {
      setBusy(false);
    }
  };

  const handleTogglePublished = async (item: Chronicle) => {
    setBusy(true);
    setActionError('');
    try {
      await updateChronicle(item.id, {
        title: item.title,
        description: item.description,
        fictionalDate: item.fictionalDate,
        illustrationUrl: item.illustrationUrl,
        illustrationDriveFileId: item.illustrationDriveFileId,
        illustrationCaption: item.illustrationCaption,
        content: item.content,
        sectionId: item.sectionId,
        featured: item.featured,
        published: !item.published,
        orderIndex: item.orderIndex,
      });
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Erro ao atualizar publicação.');
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    setBusy(true);
    setActionError('');
    try {
      if (pendingDelete.type === 'chronicle') {
        await deleteChronicle(pendingDelete.item.id);
      } else if (pendingDelete.type === 'section') {
        await deleteSectionSafely(pendingDelete.item.id, chronicles);
      } else if (pendingDelete.type === 'deactivateAdmin') {
        await setAdminMemberActive(pendingDelete.item.uid, false);
      }
      setPendingDelete(null);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Erro ao concluir ação.');
    } finally {
      setBusy(false);
    }
  };

  const handleUpdateOwnPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdError('');
    setPwdSuccess('');
    if (nextPwd.length < 8) {
      setPwdError('A nova senha precisa ter pelo menos 8 caracteres.');
      return;
    }
    if (nextPwd !== confirmNextPwd) {
      setPwdError('As novas senhas não coincidem.');
      return;
    }
    setBusy(true);
    try {
      await changePasswordWithCurrentPassword(currentPwd, nextPwd);
      setCurrentPwd('');
      setNextPwd('');
      setConfirmNextPwd('');
      setPwdSuccess('Senha atualizada com sucesso.');
    } catch (err) {
      setPwdError(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleSeedStarter = async () => {
    setBusy(true);
    setActionError('');
    try {
      await seedStarterPortalData(user.uid);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Erro ao publicar exemplos iniciais.');
    } finally {
      setBusy(false);
    }
  };

  const handleSignOutAll = async () => {
    setBusy(true);
    try {
      await signOutAdmin();
      onClose();
    } finally {
      setBusy(false);
    }
  };

  const nextOrderIndex =
    chronicles.reduce((max, item) => Math.max(max, item.orderIndex || 0), 0) + 1;

  return (
    <div
      className="fixed inset-0 z-[65] flex flex-col"
      style={{ backgroundColor: 'var(--portal-bg)' }}
      role="dialog"
      aria-modal="true"
      aria-label="Painel Editorial da Autora"
    >
      {/* Top Studio Bar */}
      <header
        className="flex items-center justify-between gap-4 px-5 sm:px-8 py-4 border-b shrink-0"
        style={{
          backgroundColor: 'var(--portal-surface)',
          borderColor: 'var(--portal-border)',
        }}
      >
        <div className="min-w-0">
          <h2 className="font-serif text-2xl font-medium truncate">Estúdio Editorial</h2>
          <p className="text-xs truncate" style={{ color: 'var(--portal-muted)' }}>
            {user.email}
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {isPasswordUser && (
            <button
              type="button"
              onClick={() => {
                setPwdError('');
                setPwdSuccess('');
                setPasswordDialogOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs border cursor-pointer whitespace-nowrap"
              style={{
                borderColor: 'var(--portal-border-strong)',
                color: 'var(--portal-muted)',
              }}
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Alterar senha</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => void handleSignOutAll()}
            disabled={busy}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs border cursor-pointer whitespace-nowrap"
            style={{
              borderColor: 'var(--portal-border-strong)',
              color: 'var(--portal-muted)',
            }}
          >
            <LogOut className="w-3.5 h-3.5" />
            Sair
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium cursor-pointer whitespace-nowrap"
            style={{
              backgroundColor: 'var(--portal-accent)',
              color: 'var(--portal-accent-fg)',
            }}
          >
            <span>Ver portal</span>
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* Studio Tabs */}
      <div
        className="px-5 sm:px-8 border-b flex items-center gap-6 overflow-x-auto shrink-0"
        style={{
          backgroundColor: 'var(--portal-surface)',
          borderColor: 'var(--portal-border)',
        }}
      >
        <button
          type="button"
          onClick={() => {
            setActiveTab('chronicles');
            setEditingChronicle(null);
          }}
          className="inline-flex items-center gap-2 py-3.5 text-sm font-medium border-b-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          style={{
            borderColor: activeTab === 'chronicles' ? 'var(--portal-accent)' : 'transparent',
            color: activeTab === 'chronicles' ? 'var(--portal-text)' : 'var(--portal-muted)',
          }}
        >
          <BookOpen className="w-4 h-4" />
          Crônicas &amp; Ilustrações ({chronicles.length})
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab('sections');
            setEditingChronicle(null);
          }}
          className="inline-flex items-center gap-2 py-3.5 text-sm font-medium border-b-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          style={{
            borderColor: activeTab === 'sections' ? 'var(--portal-accent)' : 'transparent',
            color: activeTab === 'sections' ? 'var(--portal-text)' : 'var(--portal-muted)',
          }}
        >
          <FolderKanban className="w-4 h-4" />
          Organização · {config.groupingLabel} ({sections.length})
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab('theme');
            setEditingChronicle(null);
          }}
          className="inline-flex items-center gap-2 py-3.5 text-sm font-medium border-b-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          style={{
            borderColor: activeTab === 'theme' ? 'var(--portal-accent)' : 'transparent',
            color: activeTab === 'theme' ? 'var(--portal-text)' : 'var(--portal-muted)',
          }}
        >
          <Palette className="w-4 h-4" />
          Tema, Instagram &amp; Acessos
        </button>
      </div>

      {/* Main Scrollable Content */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-5xl mx-auto px-5 sm:px-8 py-8">
          {actionError && (
            <div
              className="mb-6 p-4 text-xs border text-red-400"
              style={{ borderColor: 'rgba(239,68,68,0.4)' }}
              role="alert"
            >
              {actionError}
            </div>
          )}

          {/* TAB 1: CHRONICLES */}
          {activeTab === 'chronicles' &&
            (editingChronicle ? (
              <ChronicleEditorPanel
                initial={editingChronicle === 'new' ? null : editingChronicle}
                sections={sections}
                groupingLabel={config.groupingLabel}
                defaultOrderIndex={nextOrderIndex}
                saving={busy}
                onSave={handleSaveChronicle}
                onCancel={() => setEditingChronicle(null)}
              />
            ) : (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h3 className="font-serif text-3xl font-medium">Arquivo de Crônicas</h3>
                    <p className="text-xs mt-1" style={{ color: 'var(--portal-muted)' }}>
                      Adicione novas crônicas, ilustrações por link público do Google Drive ou
                      rascunhos a qualquer momento.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    {!hasFirestoreData && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleSeedStarter()}
                        className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap"
                        style={{ borderColor: 'var(--portal-border-strong)' }}
                      >
                        <Sparkles className="w-3.5 h-3.5" style={{ color: 'var(--portal-accent)' }} />
                        Publicar exemplos de Manhattan
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setEditingChronicle('new')}
                      className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium transition-opacity hover:opacity-90 cursor-pointer whitespace-nowrap"
                      style={{
                        backgroundColor: 'var(--portal-accent)',
                        color: 'var(--portal-accent-fg)',
                      }}
                    >
                      <Plus className="w-4 h-4" />
                      Nova crônica
                    </button>
                  </div>
                </div>

                {!hasFirestoreData && (
                  <div
                    className="p-5 border text-sm leading-relaxed"
                    style={{
                      borderColor: 'var(--portal-border)',
                      backgroundColor: 'var(--portal-surface)',
                    }}
                  >
                    <p className="font-medium mb-1">Seu banco de dados ainda está vazio</p>
                    <p className="text-xs" style={{ color: 'var(--portal-muted)' }}>
                      Enquanto você não publica o primeiro registro, a página inicial exibe uma
                      vitrine ilustrativa de Manhattan. Clique em{' '}
                      <strong>Nova crônica</strong> para criar do zero ou em{' '}
                      <strong>Publicar exemplos de Manhattan</strong> para salvar os modelos no seu
                      banco e editá-los livremente.
                    </p>
                  </div>
                )}

                {chronicles.length > 0 && (
                  <div className="space-y-3">
                    {chronicles.map((item, idx) => {
                      const sec = item.sectionId ? sectionMap[item.sectionId] : undefined;
                      const displayTitle =
                        item.title ||
                        item.fictionalDate ||
                        (item.illustrationUrl ? 'Ilustração sem título' : 'Fragmento sem título');

                      return (
                        <div
                          key={item.id}
                          className="p-4 border flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                          style={{
                            borderColor: 'var(--portal-border)',
                            backgroundColor: 'var(--portal-surface)',
                          }}
                        >
                          <div className="flex items-center gap-4 min-w-0 flex-1">
                            {item.illustrationUrl && (
                              <div className="w-16 h-12 border overflow-hidden shrink-0" style={{ borderColor: 'var(--portal-border)' }}>
                                <SmartIllustration
                                  src={item.illustrationUrl}
                                  driveFileId={item.illustrationDriveFileId}
                                  alt={displayTitle}
                                />
                              </div>
                            )}

                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2 text-xs mb-1" style={{ color: 'var(--portal-muted)' }}>
                                <span
                                  className="font-mono tabular-nums"
                                  style={{ color: 'var(--portal-accent)' }}
                                >
                                  {String(idx + 1).padStart(2, '0')}
                                </span>
                                {item.fictionalDate && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="font-mono tabular-nums">
                                      {item.fictionalDate}
                                    </span>
                                  </>
                                )}
                                {sec && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span>{sec.name}</span>
                                  </>
                                )}
                                <span aria-hidden="true">·</span>
                                <span className={item.published ? '' : 'text-amber-400'}>
                                  {item.published ? 'Publicada' : 'Rascunho privado'}
                                </span>
                                {item.featured && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span>Destaque</span>
                                  </>
                                )}
                              </div>

                              <h4 className="font-serif text-xl font-medium truncate">
                                {displayTitle}
                              </h4>
                              {item.description && (
                                <p
                                  className="text-xs truncate mt-0.5"
                                  style={{ color: 'var(--portal-muted)' }}
                                >
                                  {item.description}
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleTogglePublished(item)}
                              title={item.published ? 'Mover para rascunho' : 'Publicar'}
                              aria-label={item.published ? 'Mover para rascunho' : 'Publicar'}
                              className="p-2 border cursor-pointer"
                              style={{ borderColor: 'var(--portal-border-strong)' }}
                            >
                              {item.published ? (
                                <Eye className="w-4 h-4" />
                              ) : (
                                <EyeOff className="w-4 h-4 text-amber-400" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingChronicle(item)}
                              aria-label="Editar crônica"
                              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs border cursor-pointer whitespace-nowrap"
                              style={{ borderColor: 'var(--portal-border-strong)' }}
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              Editar
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => setPendingDelete({ type: 'chronicle', item })}
                              aria-label="Excluir crônica"
                              className="p-2 border text-red-400 cursor-pointer"
                              style={{ borderColor: 'var(--portal-border-strong)' }}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}

          {/* TAB 2: SECTIONS / ORGANIZATION */}
          {activeTab === 'sections' && (
            <SectionsManagerPanel
              groupingLabel={config.groupingLabel}
              sections={sections}
              chronicleCountBySection={chronicleCountBySection}
              busy={busy}
              onSaveGroupingLabel={async (nextLabel) => {
                setBusy(true);
                try {
                  await savePortalConfig({ ...config, groupingLabel: nextLabel }, user.uid);
                } finally {
                  setBusy(false);
                }
              }}
              onCreateSection={async (input: SectionInput) => {
                setBusy(true);
                try {
                  await createSection(input, user.uid);
                } finally {
                  setBusy(false);
                }
              }}
              onUpdateSection={async (id, input) => {
                setBusy(true);
                try {
                  await updateSection(id, input);
                } finally {
                  setBusy(false);
                }
              }}
              onRequestDeleteSection={(item) => setPendingDelete({ type: 'section', item })}
            />
          )}

          {/* TAB 3: THEME & INSTAGRAM & ACCESS */}
          {activeTab === 'theme' && (
            <ThemeAndAccessPanel
              config={config}
              isBootstrappedAdmin={isBootstrappedAdmin}
              adminMembers={adminMembers}
              saving={busy}
              onSaveConfig={async (next) => {
                setBusy(true);
                try {
                  await savePortalConfig(next, user.uid);
                } finally {
                  setBusy(false);
                }
              }}
              onAddAdmin={async (email, label) => {
                setBusy(true);
                try {
                  return await addAdminMember(email, label, user.uid);
                } finally {
                  setBusy(false);
                }
              }}
              onRequestDeactivateAdmin={(item) =>
                setPendingDelete({ type: 'deactivateAdmin', item })
              }
              onReactivateAdmin={async (item) => {
                setBusy(true);
                try {
                  await setAdminMemberActive(item.uid, true);
                } finally {
                  setBusy(false);
                }
              }}
            />
          )}
        </div>
      </div>

      {/* Voluntary Password Change Dialog for Email/Password Users */}
      {passwordDialogOpen && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center p-4"
          style={{ backgroundColor: 'var(--portal-scrim)' }}
          role="dialog"
          aria-modal="true"
          aria-label="Alterar senha"
        >
          <div
            className="w-full max-w-md border p-6 sm:p-7 space-y-5"
            style={{
              backgroundColor: 'var(--portal-surface)',
              borderColor: 'var(--portal-border-strong)',
            }}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-mono mb-1" style={{ color: 'var(--portal-accent)' }}>
                  Segurança da conta
                </p>
                <h3 className="font-serif text-2xl font-medium">Alterar minha senha</h3>
              </div>
              <button
                type="button"
                onClick={() => setPasswordDialogOpen(false)}
                aria-label="Fechar"
                className="p-1 opacity-70 hover:opacity-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={(e) => void handleUpdateOwnPassword(e)} className="space-y-4">
              {pwdError && (
                <p className="text-xs text-red-400" role="alert">
                  {pwdError}
                </p>
              )}
              {pwdSuccess && (
                <p className="text-xs font-medium" style={{ color: 'var(--portal-accent)' }}>
                  {pwdSuccess}
                </p>
              )}

              <div>
                <label className="block text-xs mb-1.5" style={{ color: 'var(--portal-muted)' }}>
                  Senha atual
                </label>
                <input
                  type="password"
                  required
                  autoComplete="current-password"
                  value={currentPwd}
                  onChange={(e) => setCurrentPwd(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border bg-transparent focus:outline-none"
                  style={{
                    borderColor: 'var(--portal-border-strong)',
                    color: 'var(--portal-text)',
                  }}
                />
              </div>

              <div>
                <label className="block text-xs mb-1.5" style={{ color: 'var(--portal-muted)' }}>
                  Nova senha (mínimo 8 caracteres)
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={nextPwd}
                  onChange={(e) => setNextPwd(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border bg-transparent focus:outline-none"
                  style={{
                    borderColor: 'var(--portal-border-strong)',
                    color: 'var(--portal-text)',
                  }}
                />
              </div>

              <div>
                <label className="block text-xs mb-1.5" style={{ color: 'var(--portal-muted)' }}>
                  Confirmar nova senha
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={confirmNextPwd}
                  onChange={(e) => setConfirmNextPwd(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border bg-transparent focus:outline-none"
                  style={{
                    borderColor: 'var(--portal-border-strong)',
                    color: 'var(--portal-text)',
                  }}
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setPasswordDialogOpen(false)}
                  className="px-4 py-2 text-xs border cursor-pointer"
                  style={{ borderColor: 'var(--portal-border-strong)' }}
                >
                  Fechar
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="px-5 py-2 text-xs font-medium cursor-pointer disabled:opacity-50"
                  style={{
                    backgroundColor: 'var(--portal-accent)',
                    color: 'var(--portal-accent-fg)',
                  }}
                >
                  {busy ? 'Salvando...' : 'Atualizar senha'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Explicit Confirmation Dialog for destructive / revocation actions */}
      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title={
          pendingDelete?.type === 'chronicle'
            ? 'Excluir crônica?'
            : pendingDelete?.type === 'section'
            ? 'Excluir divisão?'
            : 'Desativar acesso da autora?'
        }
        description={
          pendingDelete?.type === 'chronicle'
            ? `Esta ação removerá permanentemente "${pendingDelete.item.title || 'esta crônica'}" do portal.`
            : pendingDelete?.type === 'section'
            ? `A divisão "${pendingDelete.item.name}" será excluída. As crônicas vinculadas a ela continuarão salvas no arquivo geral.`
            : pendingDelete?.type === 'deactivateAdmin'
            ? `O acesso de ${pendingDelete.item.email} ao Painel ADM será bloqueado imediatamente. Você poderá reativar este mesmo e-mail quando quiser, sem precisar recriar a conta.`
            : ''
        }
        confirmLabel={pendingDelete?.type === 'deactivateAdmin' ? 'Desativar' : 'Excluir'}
        destructive
        busy={busy}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
