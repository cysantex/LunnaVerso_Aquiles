import { useState } from 'react';
import { Check, Image as ImageIcon, Link2, Trash2, X } from 'lucide-react';
import { normalizeIllustrationInput } from '../../lib/driveClient';
import { LIMITS } from '../../lib/firebase';
import { CURATED_GALLERY } from '../../lib/starterData';
import type { ChronicleInput } from '../../lib/portalService';
import type { Chronicle, PortalSection } from '../../types/portal';
import { SmartIllustration } from '../SmartIllustration';

interface ChronicleEditorPanelProps {
  initial?: Chronicle | null;
  sections: PortalSection[];
  groupingLabel: string;
  defaultOrderIndex: number;
  saving: boolean;
  onSave: (input: ChronicleInput) => Promise<void>;
  onCancel: () => void;
}

export function ChronicleEditorPanel({
  initial,
  sections,
  groupingLabel,
  defaultOrderIndex,
  saving,
  onSave,
  onCancel,
}: ChronicleEditorPanelProps) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [fictionalDate, setFictionalDate] = useState(initial?.fictionalDate ?? '');
  const [illustrationUrl, setIllustrationUrl] = useState(initial?.illustrationUrl ?? '');
  const [illustrationDriveFileId, setIllustrationDriveFileId] = useState(
    initial?.illustrationDriveFileId ?? ''
  );
  const [illustrationCaption, setIllustrationCaption] = useState(
    initial?.illustrationCaption ?? ''
  );
  const [content, setContent] = useState(initial?.content ?? '');
  const [sectionId, setSectionId] = useState(initial?.sectionId ?? '');
  const [featured, setFeatured] = useState(initial?.featured ?? false);
  const [published, setPublished] = useState(initial?.published ?? true);
  const [orderIndex, setOrderIndex] = useState<number>(
    initial?.orderIndex ?? defaultOrderIndex
  );

  const [showGalleryPresets, setShowGalleryPresets] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const wordCount = content.trim() ? content.trim().split(/\s+/).length : 0;

  const handleIllustrationUrlChange = (raw: string) => {
    const normalized = normalizeIllustrationInput(raw);
    setIllustrationDriveFileId(normalized.driveFileId);
    setIllustrationUrl(normalized.url);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const hasAnyContent = Boolean(
      title.trim() ||
        description.trim() ||
        fictionalDate.trim() ||
        illustrationUrl.trim() ||
        content.trim()
    );

    if (!hasAnyContent) {
      setErrorMsg(
        'Preencha ao menos um detalhe (título, descrição, data fictícia, ilustração ou texto) para salvar.'
      );
      return;
    }

    try {
      await onSave({
        title,
        description,
        fictionalDate,
        illustrationUrl,
        illustrationDriveFileId,
        illustrationCaption,
        content,
        sectionId,
        featured,
        published,
        orderIndex,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao salvar crônica.');
    }
  };

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="space-y-7">
      <div
        className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b"
        style={{ borderColor: 'var(--portal-border)' }}
      >
        <div>
          <h3 className="font-serif text-3xl font-medium">
            {initial ? 'Editar crônica' : 'Nova crônica ou ilustração'}
          </h3>
          <p className="text-xs mt-1" style={{ color: 'var(--portal-muted)' }}>
            Nenhum campo é obrigatório — publique uma crônica completa, um fragmento ou apenas uma
            ilustração.
          </p>
        </div>

        <button
          type="button"
          onClick={onCancel}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs border cursor-pointer whitespace-nowrap"
          style={{ borderColor: 'var(--portal-border-strong)' }}
        >
          <X className="w-3.5 h-3.5" />
          Voltar à lista
        </button>
      </div>

      {errorMsg && (
        <div
          className="p-3.5 text-xs border text-red-400"
          style={{ borderColor: 'rgba(239,68,68,0.4)' }}
          role="alert"
        >
          {errorMsg}
        </div>
      )}

      {/* Row 1: Title + Fictional Date */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
        <div className="md:col-span-8">
          <label className="block text-xs font-medium mb-2" style={{ color: 'var(--portal-muted)' }}>
            Título (opcional)
          </label>
          <input
            type="text"
            value={title}
            maxLength={LIMITS.chronicleTitle}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Ex.: Três segundos antes da curva da Queensboro"
            className="w-full px-3.5 py-2.5 text-sm border bg-transparent focus:outline-none"
            style={{
              borderColor: 'var(--portal-border-strong)',
              color: 'var(--portal-text)',
            }}
          />
        </div>

        <div className="md:col-span-4">
          <label className="block text-xs font-medium mb-2" style={{ color: 'var(--portal-muted)' }}>
            Data fictícia do fato (opcional)
          </label>
          <input
            type="text"
            value={fictionalDate}
            maxLength={LIMITS.chronicleFictionalDate}
            onChange={(e) => setFictionalDate(e.target.value)}
            placeholder="Ex.: 14 de Outubro · 02h40"
            className="w-full px-3.5 py-2.5 text-sm font-mono border bg-transparent focus:outline-none"
            style={{
              borderColor: 'var(--portal-border-strong)',
              color: 'var(--portal-text)',
            }}
          />
        </div>
      </div>

      {/* Row 2: Section + Sequence Order */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
        <div className="md:col-span-8">
          <label className="block text-xs font-medium mb-2" style={{ color: 'var(--portal-muted)' }}>
            {groupingLabel} (opcional)
          </label>
          <select
            value={sectionId}
            onChange={(e) => setSectionId(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm border focus:outline-none"
            style={{
              borderColor: 'var(--portal-border-strong)',
              backgroundColor: 'var(--portal-bg)',
              color: 'var(--portal-text)',
            }}
          >
            <option value="">Sem divisão específica (arquivo geral)</option>
            {sections.map((sec) => (
              <option key={sec.id} value={sec.id}>
                {sec.name}
                {sec.timeframeLabel ? ` — ${sec.timeframeLabel}` : ''}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-4">
          <label className="block text-xs font-medium mb-2" style={{ color: 'var(--portal-muted)' }}>
            Ordem na linha do tempo
          </label>
          <input
            type="number"
            min={0}
            max={100000}
            value={orderIndex}
            onChange={(e) => setOrderIndex(Number(e.target.value) || 0)}
            className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums border bg-transparent focus:outline-none"
            style={{
              borderColor: 'var(--portal-border-strong)',
              color: 'var(--portal-text)',
            }}
          />
        </div>
      </div>

      {/* Row 3: Description */}
      <div>
        <label className="block text-xs font-medium mb-2" style={{ color: 'var(--portal-muted)' }}>
          Descrição ou epígrafe (opcional)
        </label>
        <textarea
          rows={2}
          value={description}
          maxLength={LIMITS.chronicleDescription}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Um breve gancho editorial, sinopse ou frase marcante da cena..."
          className="w-full px-3.5 py-2.5 text-sm border bg-transparent focus:outline-none resize-y"
          style={{
            borderColor: 'var(--portal-border-strong)',
            color: 'var(--portal-text)',
          }}
        />
      </div>

      {/* Row 4: Illustration via Public Google Drive Link, Image URL, or Curated Gallery */}
      <div
        className="p-5 border space-y-4"
        style={{
          borderColor: 'var(--portal-border)',
          backgroundColor: 'var(--portal-bg)',
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium">Ilustração (opcional)</p>
            <p className="text-xs mt-0.5" style={{ color: 'var(--portal-muted)' }}>
              Cole o link público da imagem no Google Drive (ou qualquer URL de imagem) — sem
              precisar conectar sua conta do Drive.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowGalleryPresets((v) => !v)}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap"
            style={{ borderColor: 'var(--portal-border-strong)' }}
          >
            <ImageIcon className="w-3.5 h-3.5" />
            Galeria Manhattan
          </button>
        </div>

        {showGalleryPresets && (
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-2">
            {CURATED_GALLERY.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setIllustrationUrl(item.url);
                  setIllustrationDriveFileId('');
                  setShowGalleryPresets(false);
                }}
                className="group text-left border overflow-hidden cursor-pointer"
                style={{
                  borderColor:
                    illustrationUrl === item.url
                      ? 'var(--portal-accent)'
                      : 'var(--portal-border)',
                }}
              >
                <div className="aspect-[4/3] overflow-hidden">
                  <img
                    src={item.url}
                    alt={item.label}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </div>
                <p className="text-[11px] p-1.5 truncate" style={{ color: 'var(--portal-muted)' }}>
                  {item.label}
                </p>
              </button>
            ))}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
          <div className="md:col-span-8 space-y-3">
            <div>
              <label
                className="flex items-center gap-1.5 text-xs mb-1.5"
                style={{ color: 'var(--portal-muted)' }}
              >
                <Link2 className="w-3.5 h-3.5" />
                Link público do Google Drive ou URL da imagem
              </label>
              <input
                type="text"
                value={illustrationUrl}
                maxLength={LIMITS.chronicleIllustrationUrl}
                onChange={(e) => handleIllustrationUrlChange(e.target.value)}
                placeholder="https://drive.google.com/file/d/.../view?usp=sharing"
                className="w-full px-3 py-2 text-xs font-mono border bg-transparent focus:outline-none"
                style={{
                  borderColor: 'var(--portal-border-strong)',
                  color: 'var(--portal-text)',
                }}
              />
              <p className="text-[11px] mt-1.5 leading-relaxed" style={{ color: 'var(--portal-muted)' }}>
                No Google Drive: clique com o botão direito na imagem → <strong>Compartilhar</strong>{' '}
                → altere para <strong>“Qualquer pessoa com o link (Leitor)”</strong> →{' '}
                <strong>Copiar link</strong> e cole aqui.
              </p>
              {illustrationDriveFileId && (
                <p
                  className="inline-flex items-center gap-1.5 text-[11px] mt-1.5 font-medium"
                  style={{ color: 'var(--portal-accent)' }}
                >
                  <Check className="w-3.5 h-3.5 shrink-0" />
                  Link do Google Drive reconhecido e pronto para exibição pública.
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs mb-1.5" style={{ color: 'var(--portal-muted)' }}>
                Legenda ou crédito da ilustração (opcional)
              </label>
              <input
                type="text"
                value={illustrationCaption}
                maxLength={LIMITS.chronicleIllustrationCaption}
                onChange={(e) => setIllustrationCaption(e.target.value)}
                placeholder="Ex.: Ilustração por @artista · Cena da Ponte Queensboro"
                className="w-full px-3 py-2 text-xs border bg-transparent focus:outline-none"
                style={{
                  borderColor: 'var(--portal-border-strong)',
                  color: 'var(--portal-text)',
                }}
              />
            </div>
          </div>

          <div className="md:col-span-4">
            {illustrationUrl ? (
              <div className="relative border overflow-hidden aspect-[4/3]" style={{ borderColor: 'var(--portal-border)' }}>
                <SmartIllustration
                  src={illustrationUrl}
                  driveFileId={illustrationDriveFileId}
                  alt="Prévia da ilustração"
                  fallbackTitle="Prévia"
                />
                <button
                  type="button"
                  onClick={() => {
                    setIllustrationUrl('');
                    setIllustrationDriveFileId('');
                  }}
                  aria-label="Remover ilustração"
                  className="absolute top-2 right-2 p-1.5 backdrop-blur-sm border cursor-pointer"
                  style={{
                    backgroundColor: 'var(--portal-scrim)',
                    borderColor: 'var(--portal-border-strong)',
                    color: '#FFFFFF',
                  }}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div
                className="aspect-[4/3] border border-dashed flex items-center justify-center p-4 text-center text-xs"
                style={{
                  borderColor: 'var(--portal-border-strong)',
                  color: 'var(--portal-muted)',
                }}
              >
                Sem ilustração anexada
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Row 5: Chronicle Text */}
      <div>
        <div className="flex items-center justify-between gap-3 mb-2">
          <label className="text-xs font-medium" style={{ color: 'var(--portal-muted)' }}>
            Texto da crônica (opcional)
          </label>
          <span className="text-xs font-mono tabular-nums" style={{ color: 'var(--portal-muted)' }}>
            {wordCount} {wordCount === 1 ? 'palavra' : 'palavras'}
          </span>
        </div>
        <textarea
          rows={11}
          value={content}
          maxLength={LIMITS.chronicleContent}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Escreva aqui a crônica... Separe parágrafos com uma linha em branco."
          className="w-full px-4 py-3 text-sm leading-relaxed border bg-transparent focus:outline-none resize-y"
          style={{
            borderColor: 'var(--portal-border-strong)',
            color: 'var(--portal-text)',
          }}
        />
      </div>

      {/* Row 6: Flags & Save */}
      <div
        className="pt-5 border-t flex flex-wrap items-center justify-between gap-4"
        style={{ borderColor: 'var(--portal-border)' }}
      >
        <div className="flex flex-wrap items-center gap-6">
          <label className="inline-flex items-center gap-2.5 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={published}
              onChange={(e) => setPublished(e.target.checked)}
              className="w-4 h-4 accent-[var(--portal-accent)]"
            />
            <span>Publicada para leitores</span>
          </label>

          <label className="inline-flex items-center gap-2.5 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={featured}
              onChange={(e) => setFeatured(e.target.checked)}
              className="w-4 h-4 accent-[var(--portal-accent)]"
            />
            <span>Destaque editorial (card amplo)</span>
          </label>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={saving}
            className="px-4 py-2.5 text-sm border cursor-pointer whitespace-nowrap"
            style={{ borderColor: 'var(--portal-border-strong)' }}
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 text-sm font-medium transition-opacity hover:opacity-90 disabled:opacity-50 cursor-pointer whitespace-nowrap"
            style={{
              backgroundColor: 'var(--portal-accent)',
              color: 'var(--portal-accent-fg)',
            }}
          >
            {saving ? 'Salvando...' : initial ? 'Salvar alterações' : 'Publicar no arquivo'}
          </button>
        </div>
      </div>

    </form>
  );
}
