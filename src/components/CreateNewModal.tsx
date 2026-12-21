import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  AlertTriangle,
  Box,
  FolderOpen,
  HardDrive,
  LogOut,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { BuilderProject } from '../lib/projects';
import { STRUCTURE_TEMPLATES, type StructureTemplate } from '../lib/templates';
import {
  ensureTemplatePreviews,
  getTemplatePreviewUrl,
  hasTemplatePreviewFailed,
  subscribeTemplatePreviews,
} from '../lib/templatePreview';
import {
  getImportFileFormat,
  importStructureFile,
  UNSUPPORTED_FORMAT_ERROR,
  type ImportedStructure,
} from '../lib/structureImporter';

interface CreateNewModalProps {
  open: boolean;
  projects: BuilderProject[];
  onCreateNew: (title: string) => void;
  onSelectTemplate: (template: StructureTemplate) => void;
  onImportStructure: (imported: ImportedStructure) => void;
  onImportError?: (message: string) => void;
  onLoadProject: (project: BuilderProject) => void;
  onDeleteProject: (id: string) => void;
  onBackHome: () => void;
  onClose?: () => void;
}

function TemplatePreviewImage({ template }: { template: StructureTemplate }) {
  const [, setTick] = useState(0);

  useEffect(() => {
    const unsub = subscribeTemplatePreviews(() => setTick((n) => n + 1));
    ensureTemplatePreviews(STRUCTURE_TEMPLATES);
    return unsub;
  }, []);

  const previewUrl = getTemplatePreviewUrl(template.id);
  const failed = hasTemplatePreviewFailed();

  if (previewUrl) {
    return (
      <img
        src={previewUrl}
        alt={`3D preview of ${template.name}`}
        className="h-full w-full object-contain p-1 transition-transform duration-200 group-hover:scale-[1.04]"
        draggable={false}
      />
    );
  }

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-1 text-slate-900/75">
      <Box className="h-5 w-5 opacity-80" />
      <span className="text-[10px] font-semibold">
        {failed ? 'Preview Unavailable' : 'Loading 3D...'}
      </span>
    </div>
  );
}

export function CreateNewModal({
  open,
  projects,
  onCreateNew,
  onSelectTemplate,
  onImportStructure,
  onImportError,
  onLoadProject,
  onDeleteProject,
  onBackHome,
  onClose,
}: CreateNewModalProps) {
  const [name, setName] = useState('Untitled Build');
  const [importError, setImportError] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setName('Untitled Build');
    setImportError(null);
    setImporting(false);
    ensureTemplatePreviews(STRUCTURE_TEMPLATES);
    const id = window.setTimeout(() => {
      inputRef.current?.focus();
      inputRef.current?.select();
    }, 0);
    return () => window.clearTimeout(id);
  }, [open]);

  if (!open) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onCreateNew(name.trim() || 'Untitled Build');
  };

  const handleImportClick = () => {
    setImportError(null);
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!getImportFileFormat(file.name)) {
      setImportError(UNSUPPORTED_FORMAT_ERROR);
      onImportError?.(UNSUPPORTED_FORMAT_ERROR);
      return;
    }

    setImporting(true);
    setImportError(null);
    try {
      const imported = await importStructureFile(file);
      onImportStructure(imported);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : UNSUPPORTED_FORMAT_ERROR;
      setImportError(message);
      onImportError?.(message);
    } finally {
      setImporting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/82 p-2.5 sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92dvh] w-full max-w-[540px] flex-col overflow-hidden rounded-2xl border border-slate-700 bg-[#162033] text-slate-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex shrink-0 items-center justify-between border-b border-slate-700 bg-[#1b273d] px-4 py-2.5 sm:px-5 sm:py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-sky-500/20 text-sky-400 sm:h-8 sm:w-8 sm:rounded-xl">
              <Plus className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display truncate text-sm font-bold leading-tight text-white sm:text-base">
                Create New
              </h2>
              <div className="flex items-center gap-1 text-[10px] text-slate-400 sm:text-[11px]">
                <HardDrive className="h-2.5 w-2.5 shrink-0 text-amber-400 sm:h-3 sm:w-3" />
                <span>Local Storage</span>
              </div>
            </div>
          </div>

          {onClose ? (
            <button
              type="button"
              onClick={onClose}
              title="Close"
              className="shrink-0 cursor-pointer rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-800 hover:text-white"
            >
              <X className="h-4 w-4 sm:h-5 sm:w-5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onBackHome}
              title="Back to Tools"
              className="flex shrink-0 cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-slate-400 transition-colors hover:bg-slate-800 hover:text-white"
            >
              <LogOut className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              <span className="hidden sm:inline">Back</span>
            </button>
          )}
        </div>

        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-hidden p-3.5 sm:gap-3.5 sm:p-4">
          <form onSubmit={handleSubmit} className="shrink-0 space-y-1.5">
            <label
              htmlFor="new-structure-name"
              className="block text-[11px] font-semibold text-slate-300 sm:text-xs"
            >
              Structure Name
            </label>
            <div className="flex items-stretch gap-1.5 sm:gap-2">
              <input
                ref={inputRef}
                id="new-structure-name"
                type="text"
                value={name}
                maxLength={60}
                onChange={(e) => setName(e.target.value)}
                onFocus={(e) => e.target.select()}
                placeholder="e.g. Modern House"
                className="min-w-0 flex-1 rounded-xl border border-slate-700 bg-slate-900/90 px-2.5 py-2 text-xs font-semibold text-white placeholder-slate-500 focus:border-sky-400 focus:outline-none sm:px-3 sm:text-sm"
              />
              <button
                type="submit"
                className="flex shrink-0 cursor-pointer items-center justify-center gap-1 rounded-xl bg-sky-500 px-2.5 py-2 font-display text-[11px] font-bold text-slate-950 shadow-[0_2px_0_#0369a1] transition-colors hover:bg-sky-400 active:translate-y-0.5 sm:gap-1.5 sm:px-3.5 sm:text-xs"
              >
                <Plus className="h-3.5 w-3.5 shrink-0 stroke-[2.75]" />
                <span className="whitespace-nowrap">Create</span>
              </button>
              <button
                type="button"
                onClick={handleImportClick}
                disabled={importing}
                title="Import .mcstructure or .js file"
                className="flex shrink-0 cursor-pointer items-center justify-center gap-1 rounded-xl bg-sky-500 px-2.5 py-2 font-display text-[11px] font-bold text-slate-950 shadow-[0_2px_0_#0369a1] transition-colors hover:bg-sky-400 active:translate-y-0.5 disabled:cursor-wait disabled:opacity-60 sm:gap-1.5 sm:px-3.5 sm:text-xs"
              >
                <Upload className="h-3.5 w-3.5 shrink-0 stroke-[2.5]" />
                <span className="whitespace-nowrap">
                  {importing ? '...' : 'Import'}
                </span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                onChange={handleFileChange}
                className="hidden"
                aria-label="Import structure file"
              />
            </div>
            {importError ? (
              <div
                role="alert"
                className="flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-amber-300"
              >
                <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                <span className="min-w-0 truncate">{importError}</span>
              </div>
            ) : null}
          </form>

          <div className="flex min-h-0 shrink-0 flex-col border-t border-slate-700/80 pt-3">
            <h3 className="font-mc-ten mb-2 shrink-0 text-lg leading-none font-normal tracking-wide text-white [text-shadow:0_2px_0_#1e1e1f] sm:text-xl">
              Templates
            </h3>

            <div className="studio-scroll grid max-h-[38dvh] grid-cols-2 gap-2 overflow-y-auto pr-0.5 sm:max-h-[42dvh] sm:gap-2.5">
              {STRUCTURE_TEMPLATES.map((template) => (
                <button
                  key={template.id}
                  type="button"
                  onClick={() => onSelectTemplate(template)}
                  className="group flex min-w-0 cursor-pointer flex-col overflow-hidden rounded-xl border border-slate-700/90 bg-slate-900/75 text-left transition-all hover:border-sky-400 hover:bg-slate-800/90 focus:border-sky-400 focus:outline-none active:translate-y-0.5"
                >
                  <div className="relative h-[86px] w-full shrink-0 overflow-hidden border-b border-slate-700/80 bg-gradient-to-b from-[#69a2e4] via-[#a8cdf2] to-[#c9e0f5] sm:h-[104px]">
                    <TemplatePreviewImage template={template} />
                  </div>
                  <div className="min-w-0 px-2 py-1.5 sm:px-2.5 sm:py-2">
                    <div className="truncate text-[11px] font-bold leading-snug text-white transition-colors group-hover:text-sky-300 sm:text-xs">
                      {template.name}
                    </div>
                    <div className="truncate text-[9.5px] leading-tight text-slate-400 tabular-nums sm:text-[10.5px]">
                      {template.blockCount.toLocaleString('en-US')} blocks · {template.size[0]}×{template.size[1]}×{template.size[2]}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="flex min-h-0 flex-1 flex-col border-t border-slate-700/80 pt-3">
            <div className="mb-1.5 flex shrink-0 items-center gap-1.5 text-[11px] font-semibold text-slate-400 sm:text-xs">
              <FolderOpen className="h-3.5 w-3.5 shrink-0 text-sky-400" />
              <span>Saved Structures ({projects.length})</span>
            </div>

            {projects.length === 0 ? (
              <div className="shrink-0 rounded-xl border border-dashed border-slate-700 bg-slate-900/40 px-3 py-3 text-center text-[11px] leading-snug text-slate-400">
                No structure created yet. Pick a template, import <strong>.mcstructure / .js</strong>, or click <strong>Create</strong> above.
              </div>
            ) : (
              <div className="studio-scroll min-h-0 flex-1 space-y-1.5 overflow-y-auto pr-0.5">
                {projects.map((proj) => {
                  const blockCount = Object.keys(proj.blocks).length;
                  const dateLabel = new Date(proj.updatedAt).toLocaleDateString('en-US', {
                    day: 'numeric',
                    month: 'short',
                    hour: '2-digit',
                    minute: '2-digit',
                  });
                  return (
                    <div
                      key={proj.id}
                      className="flex items-center justify-between gap-2.5 rounded-xl border border-slate-700/80 bg-slate-800/50 px-3 py-2 transition-colors hover:border-sky-400/70 hover:bg-slate-800"
                    >
                      <button
                        type="button"
                        onClick={() => onLoadProject(proj)}
                        className="min-w-0 flex-1 cursor-pointer text-left"
                      >
                        <div className="truncate text-xs font-semibold text-white sm:text-sm">
                          {proj.title}
                        </div>
                        <div className="mt-0.5 flex items-center gap-1.5 text-[10px] text-slate-400 tabular-nums sm:text-[11px]">
                          <span>{blockCount} blocks</span>
                          <span>·</span>
                          <span>{dateLabel}</span>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteProject(proj.id)}
                        title="Delete structure"
                        className="shrink-0 cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/20 hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
