import { useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  KeyRound,
  Link2,
  RotateCcw,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { extractDriveFileIdFromUrl, normalizeIllustrationInput } from '../../lib/driveClient';
import {
  FIREBASE_CONSOLE_AUTH_PROVIDERS_URL,
  formatAuthError,
  LIMITS,
  requestPasswordReset,
} from '../../lib/firebase';
import type { CreatedAuthorCredentials } from '../../lib/portalService';
import { CURATED_GALLERY, DEFAULT_PORTAL_CONFIG } from '../../lib/starterData';
import { THEME_PRESETS } from '../../lib/themes';
import type { AdminMember, PortalConfig, ThemePresetId } from '../../types/portal';
import { SmartIllustration } from '../SmartIllustration';

interface ThemeAndAccessPanelProps {
  config: PortalConfig;
  isBootstrappedAdmin: boolean;
  adminMembers: AdminMember[];
  saving: boolean;
  onSaveConfig: (next: PortalConfig) => Promise<void>;
  onAddAdmin: (email: string, label: string) => Promise<CreatedAuthorCredentials>;
  onRequestRemoveAdmin: (member: AdminMember) => void;
}

export function ThemeAndAccessPanel({
  config,
  isBootstrappedAdmin,
  adminMembers,
  saving,
  onSaveConfig,
  onAddAdmin,
  onRequestRemoveAdmin,
}: ThemeAndAccessPanelProps) {
  const [draft, setDraft] = useState<PortalConfig>(config);
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminLabel, setNewAdminLabel] = useState('Autora');
  const [createdCredentials, setCreatedCredentials] =
    useState<CreatedAuthorCredentials | null>(null);
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [resettingEmail, setResettingEmail] = useState<string | null>(null);
  const [feedback, setFeedback] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback('');
    setErrorMsg('');
    try {
      await onSaveConfig(draft);
      setFeedback('Identidade visual e configurações do portal salvas.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao salvar configurações.');
    }
  };

  const handleInviteAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback('');
    setErrorMsg('');
    setCopiedInvite(false);
    try {
      const creds = await onAddAdmin(newAdminEmail, newAdminLabel);
      setCreatedCredentials(creds);
      setNewAdminEmail('');
      setNewAdminLabel('Autora');
      setFeedback(
        'Acesso criado! Copie a senha inicial abaixo e envie para a autora — ela definirá a própria senha no primeiro acesso.'
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Não foi possível cadastrar o acesso.');
    }
  };

  const handleCopyInvite = async () => {
    if (!createdCredentials) return;
    const portalUrl = typeof window !== 'undefined' ? window.location.origin : '';
    const inviteText = [
      `Seu acesso ao portal ${draft.siteTitle || 'Aquiles'} está pronto!`,
      portalUrl ? `Link: ${portalUrl}` : '',
      `Clique em "Área da Autora" e entre com:`,
      `E-mail: ${createdCredentials.email}`,
      `Senha inicial: ${createdCredentials.initialPassword}`,
      `(No primeiro acesso, o portal vai pedir para você criar uma senha pessoal só sua.)`,
    ]
      .filter(Boolean)
      .join('\n');
    try {
      await navigator.clipboard.writeText(inviteText);
      setCopiedInvite(true);
    } catch {
      setCopiedInvite(false);
    }
  };

  const handleSendReset = async (email: string) => {
    setResettingEmail(email);
    setErrorMsg('');
    setFeedback('');
    try {
      await requestPasswordReset(email);
      setFeedback(`Link de redefinição de senha enviado para ${email}.`);
    } catch (err) {
      setErrorMsg(formatAuthError(err));
    } finally {
      setResettingEmail(null);
    }
  };

  return (
    <div className="space-y-10">
      <form onSubmit={(e) => void handleSave(e)} className="space-y-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h3 className="font-serif text-3xl font-semibold tracking-tight">
              Identidade Visual &amp; Instagram
            </h3>
            <p className="text-xs mt-1 leading-relaxed" style={{ color: 'var(--portal-muted)' }}>
              Personalize a paleta para acompanhar o feed do Instagram da autora, ajuste os títulos da
              Parte 1 e Parte 2 e escolha a fotografia principal do portal.
            </p>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={() =>
              setDraft((prev) => ({
                ...prev,
                ...DEFAULT_PORTAL_CONFIG,
                groupingLabel: prev.groupingLabel || DEFAULT_PORTAL_CONFIG.groupingLabel,
              }))
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs border transition-colors cursor-pointer whitespace-nowrap shrink-0"
            style={{ borderColor: 'var(--portal-border-strong)' }}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Restaurar padrão Aquiles
          </button>
        </div>

        {feedback && (
          <p className="text-xs font-medium" style={{ color: 'var(--portal-accent)' }}>
            {feedback}
          </p>
        )}
        {errorMsg && (
          <p className="text-xs text-red-400" role="alert">
            {errorMsg}
          </p>
        )}

        {/* Curated Theme Presets */}
        <div className="space-y-3">
          <label className="block text-xs font-medium" style={{ color: 'var(--portal-muted)' }}>
            Paleta do portal
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {(Object.keys(THEME_PRESETS) as ThemePresetId[]).map((presetKey) => {
              const preset = THEME_PRESETS[presetKey];
              const selected = draft.themePreset === presetKey;
              return (
                <button
                  key={presetKey}
                  type="button"
                  onClick={() => setDraft((prev) => ({ ...prev, themePreset: presetKey }))}
                  className="text-left p-4 border transition-colors cursor-pointer"
                  style={{
                    borderColor: selected ? 'var(--portal-accent)' : 'var(--portal-border)',
                    backgroundColor: 'var(--portal-bg)',
                  }}
                >
                  <div className="flex items-center justify-between gap-3 mb-2">
                    <span className="font-serif text-lg font-medium">{preset.name}</span>
                    <div className="flex items-center gap-1.5" aria-hidden="true">
                      {preset.swatches.map((hex) => (
                        <span
                          key={hex}
                          className="w-4 h-4 rounded-full border border-white/20"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  </div>
                  <p className="text-xs leading-relaxed" style={{ color: 'var(--portal-muted)' }}>
                    {preset.subtitle}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Custom Instagram Accent Color */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label className="block text-xs font-medium mb-2" style={{ color: 'var(--portal-muted)' }}>
              Cor de destaque personalizada do Instagram (opcional, hex)
            </label>
            <div className="flex items-center gap-3">
              <input
                type="color"
                value={
                  /^#[0-9a-fA-F]{6}$/.test(draft.customAccentHex)
                    ? draft.customAccentHex
                    : THEME_PRESETS[draft.themePreset].accent
                }
                onChange={(e) => setDraft((prev) => ({ ...prev, customAccentHex: e.target.value }))}
                aria-label="Selecionar cor personalizada"
                className="w-11 h-10 p-1 border bg-transparent cursor-pointer shrink-0"
                style={{ borderColor: 'var(--portal-border-strong)' }}
              />
              <input
                type="text"
                value={draft.customAccentHex}
                maxLength={7}
                onChange={(e) => setDraft((prev) => ({ ...prev, customAccentHex: e.target.value }))}
                placeholder="Vazio usa a cor da paleta"
                className="flex-1 px-3 py-2 text-sm font-mono border bg-transparent focus:outline-none"
                style={{
                  borderColor: 'var(--portal-border-strong)',
                  color: 'var(--portal-text)',
                }}
              />
              {draft.customAccentHex && (
                <button
                  type="button"
                  onClick={() => setDraft((prev) => ({ ...prev, customAccentHex: '' }))}
                  className="text-xs underline cursor-pointer whitespace-nowrap"
                  style={{ color: 'var(--portal-muted)' }}
                >
                  Restaurar
                </button>
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium mb-2" style={{ color: 'var(--portal-muted)' }}>
              Nome do portal
            </label>
            <input
              type="text"
              value={draft.siteTitle}
              maxLength={LIMITS.siteTitle}
              onChange={(e) => setDraft((prev) => ({ ...prev, siteTitle: e.target.value }))}
              className="w-full px-3.5 py-2 text-sm border bg-transparent focus:outline-none"
              style={{
                borderColor: 'var(--portal-border-strong)',
                color: 'var(--portal-text)',
              }}
            />
          </div>
        </div>

        {/* Subtitle & Author */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label className="block text-xs font-medium mb-2" style={{ color: 'var(--portal-muted)' }}>
              Subtítulo principal
            </label>
            <input
              type="text"
              value={draft.siteSubtitle}
              maxLength={LIMITS.siteSubtitle}
              onChange={(e) => setDraft((prev) => ({ ...prev, siteSubtitle: e.target.value }))}
              className="w-full px-3.5 py-2 text-sm border bg-transparent focus:outline-none"
              style={{
                borderColor: 'var(--portal-border-strong)',
                color: 'var(--portal-text)',
              }}
            />
          </div>

          <div>
            <label className="block text-xs font-medium mb-2" style={{ color: 'var(--portal-muted)' }}>
              Nome da autora
            </label>
            <input
              type="text"
              value={draft.authorName}
              maxLength={LIMITS.authorName}
              onChange={(e) => setDraft((prev) => ({ ...prev, authorName: e.target.value }))}
              className="w-full px-3.5 py-2 text-sm border bg-transparent focus:outline-none"
              style={{
                borderColor: 'var(--portal-border-strong)',
                color: 'var(--portal-text)',
              }}
            />
          </div>
        </div>

        {/* Instagram Handle + Link */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label className="block text-xs font-medium mb-2" style={{ color: 'var(--portal-muted)' }}>
              @ do Instagram
            </label>
            <input
              type="text"
              value={draft.instagramHandle}
              maxLength={LIMITS.instagramHandle}
              onChange={(e) => setDraft((prev) => ({ ...prev, instagramHandle: e.target.value }))}
              placeholder="@autoralunna"
              className="w-full px-3.5 py-2 text-sm border bg-transparent focus:outline-none"
              style={{
                borderColor: 'var(--portal-border-strong)',
                color: 'var(--portal-text)',
              }}
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-2" style={{ color: 'var(--portal-muted)' }}>
              Link do perfil no Instagram
            </label>
            <input
              type="url"
              value={draft.instagramUrl}
              maxLength={LIMITS.instagramUrl}
              onChange={(e) => setDraft((prev) => ({ ...prev, instagramUrl: e.target.value }))}
              placeholder="https://www.instagram.com/autoralunna/"
              className="w-full px-3.5 py-2 text-sm border bg-transparent focus:outline-none"
              style={{
                borderColor: 'var(--portal-border-strong)',
                color: 'var(--portal-text)',
              }}
            />
          </div>
        </div>

        {/* Part I & Part II Labels */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label className="block text-xs font-medium mb-2" style={{ color: 'var(--portal-muted)' }}>
              Título da Parte I (já lançada)
            </label>
            <input
              type="text"
              value={draft.partOneTitle}
              maxLength={LIMITS.partOneTitle}
              onChange={(e) => setDraft((prev) => ({ ...prev, partOneTitle: e.target.value }))}
              className="w-full px-3.5 py-2 text-sm border bg-transparent focus:outline-none"
              style={{
                borderColor: 'var(--portal-border-strong)',
                color: 'var(--portal-text)',
              }}
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-2" style={{ color: 'var(--portal-muted)' }}>
              Título da Parte II (lançamento)
            </label>
            <input
              type="text"
              value={draft.partTwoTitle}
              maxLength={LIMITS.partTwoTitle}
              onChange={(e) => setDraft((prev) => ({ ...prev, partTwoTitle: e.target.value }))}
              className="w-full px-3.5 py-2 text-sm border bg-transparent focus:outline-none"
              style={{
                borderColor: 'var(--portal-border-strong)',
                color: 'var(--portal-text)',
              }}
            />
          </div>
        </div>

        {/* Hero Editorial Note */}
        <div>
          <label className="block text-xs font-medium mb-2" style={{ color: 'var(--portal-muted)' }}>
            Nota de abertura da autora
          </label>
          <textarea
            rows={3}
            value={draft.heroNote}
            maxLength={LIMITS.heroNote}
            onChange={(e) => setDraft((prev) => ({ ...prev, heroNote: e.target.value }))}
            className="w-full px-3.5 py-2.5 text-sm border bg-transparent focus:outline-none resize-y"
            style={{
              borderColor: 'var(--portal-border-strong)',
              color: 'var(--portal-text)',
            }}
          />
        </div>

        {/* Hero Cover Artwork */}
        <div
          className="p-5 border space-y-4"
          style={{
            borderColor: 'var(--portal-border)',
            backgroundColor: 'var(--portal-bg)',
          }}
        >
          <div>
            <label className="block text-sm font-medium">Imagem de capa da abertura</label>
            <p className="text-xs mt-0.5" style={{ color: 'var(--portal-muted)' }}>
              Cole o link público de uma imagem do Google Drive, qualquer URL ou escolha uma cena da
              galeria abaixo.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
            <div className="md:col-span-8 space-y-2">
              <label
                className="flex items-center gap-1.5 text-xs"
                style={{ color: 'var(--portal-muted)' }}
              >
                <Link2 className="w-3.5 h-3.5" />
                Link público do Google Drive ou URL da capa
              </label>
              <input
                type="text"
                value={draft.heroImageUrl}
                maxLength={LIMITS.heroImageUrl}
                onChange={(e) => {
                  const normalized = normalizeIllustrationInput(e.target.value);
                  setDraft((prev) => ({ ...prev, heroImageUrl: normalized.url }));
                }}
                placeholder="https://drive.google.com/file/d/.../view?usp=sharing"
                className="w-full px-3 py-2 text-xs font-mono border bg-transparent focus:outline-none"
                style={{
                  borderColor: 'var(--portal-border-strong)',
                  color: 'var(--portal-text)',
                }}
              />
              <p className="text-[11px] leading-relaxed" style={{ color: 'var(--portal-muted)' }}>
                No Google Drive, compartilhe a imagem como{' '}
                <strong>“Qualquer pessoa com o link (Leitor)”</strong> e cole o link acima.
              </p>
              {Boolean(extractDriveFileIdFromUrl(draft.heroImageUrl)) && (
                <p
                  className="inline-flex items-center gap-1.5 text-[11px] font-medium"
                  style={{ color: 'var(--portal-accent)' }}
                >
                  <Check className="w-3.5 h-3.5 shrink-0" />
                  Link do Google Drive reconhecido e pronto para exibição pública.
                </p>
              )}
            </div>

            <div className="md:col-span-4">
              {draft.heroImageUrl ? (
                <div
                  className="aspect-[16/10] border overflow-hidden"
                  style={{ borderColor: 'var(--portal-border)' }}
                >
                  <SmartIllustration
                    src={draft.heroImageUrl}
                    alt="Prévia da capa da abertura"
                    fallbackTitle="Prévia da capa"
                  />
                </div>
              ) : (
                <div
                  className="aspect-[16/10] border border-dashed flex items-center justify-center p-3 text-center text-xs"
                  style={{
                    borderColor: 'var(--portal-border-strong)',
                    color: 'var(--portal-muted)',
                  }}
                >
                  Sem capa selecionada
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-5 gap-2.5 pt-1">
            {CURATED_GALLERY.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setDraft((prev) => ({ ...prev, heroImageUrl: item.url }))}
                className="aspect-[16/10] border overflow-hidden cursor-pointer"
                style={{
                  borderColor:
                    draft.heroImageUrl === item.url
                      ? 'var(--portal-accent)'
                      : 'var(--portal-border)',
                }}
                title={item.label}
              >
                <img src={item.url} alt={item.label} className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 text-sm font-medium transition-opacity hover:opacity-90 disabled:opacity-50 cursor-pointer whitespace-nowrap"
            style={{
              backgroundColor: 'var(--portal-accent)',
              color: 'var(--portal-accent-fg)',
            }}
          >
            {saving ? 'Salvando...' : 'Salvar identidade do portal'}
          </button>
        </div>
      </form>

      {/* Co-Admin Access Management (Bootstrapped Admin Only) */}
      {isBootstrappedAdmin && (
        <div
          className="pt-8 border-t space-y-5"
          style={{ borderColor: 'var(--portal-border)' }}
        >
          <div>
            <h4 className="font-serif text-2xl font-medium">Acesso de Administradoras</h4>
            <p className="text-xs mt-1 leading-relaxed" style={{ color: 'var(--portal-muted)' }}>
              Cadastre o e-mail da autora para gerar uma senha inicial de acesso. Ela entra apenas
              com e-mail e senha (sem precisar usar conta do Google) e cadastra a própria senha
              pessoal logo no primeiro login.
            </p>
          </div>

          {errorMsg && errorMsg.includes('Firebase Console') && (
            <div
              className="p-4 border text-xs leading-relaxed space-y-2"
              style={{
                borderColor: 'rgba(239,68,68,0.4)',
                backgroundColor: 'var(--portal-bg)',
              }}
            >
              <p className="text-red-400">{errorMsg}</p>
              <a
                href={FIREBASE_CONSOLE_AUTH_PROVIDERS_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 underline font-medium"
                style={{ color: 'var(--portal-text)' }}
              >
                Ativar “E-mail/senha” no Firebase Console
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          )}

          <form onSubmit={(e) => void handleInviteAdmin(e)} className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <input
              type="email"
              required
              value={newAdminEmail}
              onChange={(e) => setNewAdminEmail(e.target.value)}
              placeholder="email.da.autora@exemplo.com"
              className="sm:col-span-6 px-3.5 py-2 text-sm border bg-transparent focus:outline-none"
              style={{
                borderColor: 'var(--portal-border-strong)',
                color: 'var(--portal-text)',
              }}
            />
            <input
              type="text"
              value={newAdminLabel}
              maxLength={LIMITS.adminLabel}
              onChange={(e) => setNewAdminLabel(e.target.value)}
              placeholder="Papel (ex.: Autora)"
              className="sm:col-span-3 px-3.5 py-2 text-sm border bg-transparent focus:outline-none"
              style={{
                borderColor: 'var(--portal-border-strong)',
                color: 'var(--portal-text)',
              }}
            />
            <button
              type="submit"
              disabled={saving}
              className="sm:col-span-3 inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium transition-opacity hover:opacity-90 disabled:opacity-50 cursor-pointer whitespace-nowrap"
              style={{
                backgroundColor: 'var(--portal-accent)',
                color: 'var(--portal-accent-fg)',
              }}
            >
              <UserPlus className="w-4 h-4" />
              Criar acesso
            </button>
          </form>

          {/* One-Time Temporary Initial Password Card */}
          {createdCredentials && (
            <div
              className="p-5 border space-y-4"
              style={{
                borderColor: 'var(--portal-accent)',
                backgroundColor: 'var(--portal-bg)',
              }}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p
                    className="text-xs font-mono uppercase tracking-wider mb-1"
                    style={{ color: 'var(--portal-accent)' }}
                  >
                    Senha inicial gerada (exibida apenas uma vez)
                  </p>
                  <p className="text-xs leading-relaxed" style={{ color: 'var(--portal-muted)' }}>
                    Envie os dados abaixo para <strong>{createdCredentials.email}</strong>. Por
                    segurança, esta senha não fica salva no banco de dados e será trocada
                    obrigatoriamente pela autora no primeiro acesso.
                  </p>
                </div>
              </div>

              <div
                className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 border font-mono text-xs"
                style={{
                  borderColor: 'var(--portal-border-strong)',
                  backgroundColor: 'var(--portal-surface)',
                }}
              >
                <div>
                  <span className="block text-[10px] uppercase opacity-60 mb-1">E-mail</span>
                  <span className="break-all select-all">{createdCredentials.email}</span>
                </div>
                <div>
                  <span className="block text-[10px] uppercase opacity-60 mb-1">
                    Senha inicial
                  </span>
                  <span
                    className="text-sm font-semibold tracking-wider select-all"
                    style={{ color: 'var(--portal-accent)' }}
                  >
                    {createdCredentials.initialPassword}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => void handleCopyInvite()}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium transition-opacity hover:opacity-90 cursor-pointer whitespace-nowrap"
                  style={{
                    backgroundColor: 'var(--portal-accent)',
                    color: 'var(--portal-accent-fg)',
                  }}
                >
                  {copiedInvite ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      Convite copiado!
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Copiar convite completo
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCreatedCredentials(null);
                    setCopiedInvite(false);
                  }}
                  className="text-xs underline cursor-pointer"
                  style={{ color: 'var(--portal-muted)' }}
                >
                  Já anotei, ocultar senha
                </button>
              </div>
            </div>
          )}

          {adminMembers.length > 0 && (
            <div className="space-y-2">
              {adminMembers.map((member) => (
                <div
                  key={member.uid}
                  className="px-4 py-3 border flex flex-wrap items-center justify-between gap-4"
                  style={{
                    borderColor: 'var(--portal-border)',
                    backgroundColor: 'var(--portal-bg)',
                  }}
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{member.email}</p>
                    <p className="text-xs flex flex-wrap items-center gap-2" style={{ color: 'var(--portal-muted)' }}>
                      <span>{member.label}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        style={{
                          color: member.mustChangePassword
                            ? 'var(--portal-accent)'
                            : 'var(--portal-muted)',
                        }}
                      >
                        {member.mustChangePassword
                          ? 'Aguardando definir senha pessoal'
                          : 'Senha pessoal ativa'}
                      </span>
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={resettingEmail === member.email}
                      onClick={() => void handleSendReset(member.email)}
                      title="Enviar e-mail de redefinição de senha"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs border cursor-pointer whitespace-nowrap disabled:opacity-50"
                      style={{ borderColor: 'var(--portal-border-strong)' }}
                    >
                      <KeyRound className="w-3.5 h-3.5" />
                      {resettingEmail === member.email ? 'Enviando...' : 'Redefinir senha'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onRequestRemoveAdmin(member)}
                      aria-label={`Remover ${member.email}`}
                      className="p-2 text-red-400 border cursor-pointer shrink-0"
                      style={{ borderColor: 'var(--portal-border)' }}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
