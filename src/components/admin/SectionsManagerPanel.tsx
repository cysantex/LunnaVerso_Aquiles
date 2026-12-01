import { useState } from 'react';
import { ArrowDown, ArrowUp, Edit3, Eye, EyeOff, Plus, Trash2 } from 'lucide-react';
import { LIMITS } from '../../lib/firebase';
import type { SectionInput } from '../../lib/portalService';
import type { PortalSection } from '../../types/portal';

const GROUPING_SUGGESTIONS = [
  'Épocas',
  'Períodos',
  'Acontecimentos',
  'Categorias',
  'Arcos',
  'Capítulos Extras',
];

interface SectionsManagerPanelProps {
  groupingLabel: string;
  sections: PortalSection[];
  chronicleCountBySection: Record<string, number>;
  busy: boolean;
  onSaveGroupingLabel: (nextLabel: string) => Promise<void>;
  onCreateSection: (input: SectionInput) => Promise<void>;
  onUpdateSection: (sectionId: string, input: SectionInput) => Promise<void>;
  onRequestDeleteSection: (section: PortalSection) => void;
}

export function SectionsManagerPanel({
  groupingLabel,
  sections,
  chronicleCountBySection,
  busy,
  onSaveGroupingLabel,
  onCreateSection,
  onUpdateSection,
  onRequestDeleteSection,
}: SectionsManagerPanelProps) {
  const [labelDraft, setLabelDraft] = useState(groupingLabel);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [timeframeLabel, setTimeframeLabel] = useState('');
  const [description, setDescription] = useState('');
  const [visible, setVisible] = useState(true);
  const [statusNote, setStatusNote] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setTimeframeLabel('');
    setDescription('');
    setVisible(true);
    setErrorMsg('');
  };

  const handleLabelSave = async (nextVal: string) => {
    const clean = nextVal.trim();
    if (!clean) return;
    setLabelDraft(clean);
    setStatusNote('');
    try {
      await onSaveGroupingLabel(clean);
      setStatusNote(`Modo de organização atualizado para "${clean}".`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao atualizar organização.');
    }
  };

  const handleSubmitSection = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setStatusNote('');
    if (!name.trim()) {
      setErrorMsg('Digite um nome para esta divisão.');
      return;
    }

    try {
      if (editingId) {
        const current = sections.find((s) => s.id === editingId);
        await onUpdateSection(editingId, {
          name,
          timeframeLabel,
          description,
          orderIndex: current?.orderIndex ?? sections.length + 1,
          visible,
        });
        setStatusNote('Divisão atualizada.');
      } else {
        const maxOrder = sections.reduce((max, s) => Math.max(max, s.orderIndex), 0);
        await onCreateSection({
          name,
          timeframeLabel,
          description,
          orderIndex: maxOrder + 1,
          visible,
        });
        setStatusNote('Nova divisão criada.');
      }
      resetForm();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Não foi possível salvar a divisão.');
    }
  };

  const handleMove = async (index: number, delta: -1 | 1) => {
    const targetIdx = index + delta;
    if (targetIdx < 0 || targetIdx >= sections.length) return;
    const current = sections[index];
    const swap = sections[targetIdx];
    await onUpdateSection(current.id, {
      name: current.name,
      timeframeLabel: current.timeframeLabel,
      description: current.description,
      orderIndex: swap.orderIndex,
      visible: current.visible,
    });
    await onUpdateSection(swap.id, {
      name: swap.name,
      timeframeLabel: swap.timeframeLabel,
      description: swap.description,
      orderIndex: current.orderIndex,
      visible: swap.visible,
    });
  };

  return (
    <div className="space-y-8">
      {/* Flexible Organization Concept Switcher */}
      <div
        className="p-6 border space-y-4"
        style={{
          borderColor: 'var(--portal-border)',
          backgroundColor: 'var(--portal-bg)',
        }}
      >
        <div>
          <h3 className="font-serif text-2xl font-medium">Como você quer dividir o portal?</h3>
          <p className="text-xs mt-1 leading-relaxed" style={{ color: 'var(--portal-muted)' }}>
            Você pode mudar esse nome quando quiser — o menu e os filtros dos leitores se adaptam
            automaticamente (por época, períodos, acontecimentos, categorias ou qualquer título).
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {GROUPING_SUGGESTIONS.map((suggestion) => {
            const active = groupingLabel.toLowerCase() === suggestion.toLowerCase();
            return (
              <button
                key={suggestion}
                type="button"
                disabled={busy}
                onClick={() => void handleLabelSave(suggestion)}
                className="px-3.5 py-1.5 text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap"
                style={{
                  backgroundColor: active ? 'var(--portal-accent)' : 'transparent',
                  color: active ? 'var(--portal-accent-fg)' : 'var(--portal-text)',
                  borderColor: active ? 'var(--portal-accent)' : 'var(--portal-border-strong)',
                }}
              >
                {suggestion}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 pt-1">
          <input
            type="text"
            value={labelDraft}
            maxLength={LIMITS.groupingLabel}
            onChange={(e) => setLabelDraft(e.target.value)}
            placeholder="Ou escreva um termo personalizado..."
            className="flex-1 min-w-[200px] px-3.5 py-2 text-sm border bg-transparent focus:outline-none"
            style={{
              borderColor: 'var(--portal-border-strong)',
              color: 'var(--portal-text)',
            }}
          />
          <button
            type="button"
            disabled={busy || !labelDraft.trim()}
            onClick={() => void handleLabelSave(labelDraft)}
            className="px-4 py-2 text-sm font-medium border transition-colors cursor-pointer whitespace-nowrap"
            style={{ borderColor: 'var(--portal-border-strong)' }}
          >
            Aplicar rótulo
          </button>
        </div>
      </div>

      {statusNote && (
        <p className="text-xs" style={{ color: 'var(--portal-accent)' }}>
          {statusNote}
        </p>
      )}
      {errorMsg && (
        <p className="text-xs text-red-400" role="alert">
          {errorMsg}
        </p>
      )}

      {/* Create / Edit Section Form */}
      <form
        onSubmit={(e) => void handleSubmitSection(e)}
        className="p-6 border space-y-4"
        style={{
          borderColor: 'var(--portal-border)',
          backgroundColor: 'var(--portal-bg)',
        }}
      >
        <div className="flex items-center justify-between gap-3">
          <h4 className="font-serif text-xl font-medium">
            {editingId ? `Editar item de ${groupingLabel}` : `Adicionar em ${groupingLabel}`}
          </h4>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs underline cursor-pointer"
              style={{ color: 'var(--portal-muted)' }}
            >
              Cancelar edição
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs mb-1.5" style={{ color: 'var(--portal-muted)' }}>
              Nome da divisão
            </label>
            <input
              type="text"
              value={name}
              maxLength={LIMITS.sectionName}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex.: O Circuito da Ponte, Noites em Tribeca..."
              className="w-full px-3.5 py-2 text-sm border bg-transparent focus:outline-none"
              style={{
                borderColor: 'var(--portal-border-strong)',
                color: 'var(--portal-text)',
              }}
            />
          </div>
          <div>
            <label className="block text-xs mb-1.5" style={{ color: 'var(--portal-muted)' }}>
              Subtítulo ou período fictício (opcional)
            </label>
            <input
              type="text"
              value={timeframeLabel}
              maxLength={LIMITS.sectionTimeframe}
              onChange={(e) => setTimeframeLabel(e.target.value)}
              placeholder="Ex.: Outubro · 3 semanas após a Parte I"
              className="w-full px-3.5 py-2 text-sm border bg-transparent focus:outline-none"
              style={{
                borderColor: 'var(--portal-border-strong)',
                color: 'var(--portal-text)',
              }}
            />
          </div>
        </div>

        <div>
          <label className="block text-xs mb-1.5" style={{ color: 'var(--portal-muted)' }}>
            Descrição editorial (opcional)
          </label>
          <textarea
            rows={2}
            value={description}
            maxLength={LIMITS.sectionDescription}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Breve resumo do que marcou este período ou acontecimento..."
            className="w-full px-3.5 py-2 text-sm border bg-transparent focus:outline-none"
            style={{
              borderColor: 'var(--portal-border-strong)',
              color: 'var(--portal-text)',
            }}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
          <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={visible}
              onChange={(e) => setVisible(e.target.checked)}
              className="w-4 h-4 accent-[var(--portal-accent)]"
            />
            <span>Visível para leitores</span>
          </label>

          <button
            type="submit"
            disabled={busy}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium transition-opacity hover:opacity-90 disabled:opacity-50 cursor-pointer whitespace-nowrap"
            style={{
              backgroundColor: 'var(--portal-accent)',
              color: 'var(--portal-accent-fg)',
            }}
          >
            <Plus className="w-4 h-4" />
            {editingId ? 'Salvar divisão' : 'Criar divisão'}
          </button>
        </div>
      </form>

      {/* Sections list */}
      <div className="space-y-3">
        <p className="text-xs font-medium" style={{ color: 'var(--portal-muted)' }}>
          {sections.length} {sections.length === 1 ? 'divisão cadastrada' : 'divisões cadastradas'}
        </p>

        {sections.length === 0 ? (
          <div
            className="p-8 border text-center text-sm"
            style={{
              borderColor: 'var(--portal-border)',
              color: 'var(--portal-muted)',
            }}
          >
            Nenhuma divisão criada ainda. Você pode criar acima ou publicar crônicas diretamente sem
            divisão.
          </div>
        ) : (
          sections.map((sec, idx) => {
            const count = chronicleCountBySection[sec.id] ?? 0;
            return (
              <div
                key={sec.id}
                className="p-4 sm:p-5 border flex flex-wrap items-center justify-between gap-4"
                style={{
                  borderColor: 'var(--portal-border)',
                  backgroundColor: 'var(--portal-bg)',
                }}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className="font-mono text-xs tabular-nums"
                      style={{ color: 'var(--portal-accent)' }}
                    >
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <h5 className="font-serif text-xl font-medium truncate">{sec.name}</h5>
                    {sec.timeframeLabel && (
                      <span className="text-xs" style={{ color: 'var(--portal-muted)' }}>
                        · {sec.timeframeLabel}
                      </span>
                    )}
                    <span className="text-xs tabular-nums" style={{ color: 'var(--portal-muted)' }}>
                      · {count} {count === 1 ? 'crônica' : 'crônicas'}
                    </span>
                    {!sec.visible && (
                      <span className="text-xs text-amber-400">· Oculta</span>
                    )}
                  </div>
                  {sec.description && (
                    <p
                      className="text-xs mt-1 line-clamp-2 leading-relaxed"
                      style={{ color: 'var(--portal-muted)' }}
                    >
                      {sec.description}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={busy || idx === 0}
                    onClick={() => void handleMove(idx, -1)}
                    aria-label="Mover para cima"
                    className="p-2 border disabled:opacity-30 cursor-pointer"
                    style={{ borderColor: 'var(--portal-border)' }}
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={busy || idx === sections.length - 1}
                    onClick={() => void handleMove(idx, 1)}
                    aria-label="Mover para baixo"
                    className="p-2 border disabled:opacity-30 cursor-pointer"
                    style={{ borderColor: 'var(--portal-border)' }}
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      void onUpdateSection(sec.id, {
                        name: sec.name,
                        timeframeLabel: sec.timeframeLabel,
                        description: sec.description,
                        orderIndex: sec.orderIndex,
                        visible: !sec.visible,
                      })
                    }
                    aria-label={sec.visible ? 'Ocultar divisão' : 'Tornar visível'}
                    className="p-2 border cursor-pointer"
                    style={{ borderColor: 'var(--portal-border)' }}
                  >
                    {sec.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(sec.id);
                      setName(sec.name);
                      setTimeframeLabel(sec.timeframeLabel);
                      setDescription(sec.description);
                      setVisible(sec.visible);
                    }}
                    aria-label="Editar divisão"
                    className="p-2 border cursor-pointer"
                    style={{ borderColor: 'var(--portal-border)' }}
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => onRequestDeleteSection(sec)}
                    aria-label="Excluir divisão"
                    className="p-2 border text-red-400 cursor-pointer"
                    style={{ borderColor: 'var(--portal-border)' }}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
