import { useEffect, useRef, useState, type FormEvent } from 'react';
import { FolderOpen, HardDrive, LogOut, Plus, Trash2, X } from 'lucide-react';
import type { BuilderProject } from '../lib/projects';

interface CreateNewModalProps {
  open: boolean;
  projects: BuilderProject[];
  onCreateNew: (title: string) => void;
  onLoadProject: (project: BuilderProject) => void;
  onDeleteProject: (id: string) => void;
  onBackHome: () => void;
  onClose?: () => void;
}

export function CreateNewModal({
  open,
  projects,
  onCreateNew,
  onLoadProject,
  onDeleteProject,
  onBackHome,
  onClose,
}: CreateNewModalProps) {
  const [name, setName] = useState('Untitled Build');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setName('Untitled Build');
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

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-slate-700 bg-[#162033] text-slate-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-700 bg-[#1b273d] px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-500/20 text-sky-400">
              <Plus className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold leading-tight text-white">
                Create New
              </h2>
              <div className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-400">
                <HardDrive className="h-3 w-3 text-amber-400" />
                <span>Local Storage</span>
              </div>
            </div>
          </div>

          {onClose ? (
            <button
              type="button"
              onClick={onClose}
              title="Close"
              className="cursor-pointer rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-800 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onBackHome}
              title="Back to Home"
              className="flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold text-slate-400 transition-colors hover:bg-slate-800 hover:text-white"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Back</span>
            </button>
          )}
        </div>

        <div className="studio-scroll flex-1 space-y-5 overflow-y-auto p-5">
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label
                htmlFor="new-structure-name"
                className="mb-1.5 block text-xs font-semibold text-slate-300"
              >
                Structure Name
              </label>
              <input
                ref={inputRef}
                id="new-structure-name"
                type="text"
                value={name}
                maxLength={60}
                onChange={(e) => setName(e.target.value)}
                onFocus={(e) => e.target.select()}
                placeholder="e.g. Modern House"
                className="w-full rounded-xl border border-slate-700 bg-slate-900/90 px-3.5 py-2.5 text-sm font-semibold text-white placeholder-slate-500 focus:border-sky-400 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-sky-500 px-4 py-2.5 font-display text-sm font-bold text-slate-950 shadow-[0_3px_0_#0369a1] transition-colors hover:bg-sky-400 active:translate-y-0.5"
            >
              <Plus className="h-4 w-4 stroke-[2.75]" />
              <span>Create New</span>
            </button>
          </form>

          <div className="border-t border-slate-700/80 pt-4">
            <div className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold text-slate-400">
              <FolderOpen className="h-3.5 w-3.5 text-sky-400" />
              <span>Saved Structures ({projects.length})</span>
            </div>

            {projects.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-700 bg-slate-900/40 px-4 py-5 text-center text-xs leading-relaxed text-slate-400">
                No structure created yet. Click <strong>Create New</strong> above to start building from scratch.
              </div>
            ) : (
              <div className="space-y-2">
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
                      className="flex items-center justify-between gap-3 rounded-xl border border-slate-700/80 bg-slate-800/50 px-3.5 py-2.5 transition-colors hover:border-sky-400/70 hover:bg-slate-800"
                    >
                      <button
                        type="button"
                        onClick={() => onLoadProject(proj)}
                        className="min-w-0 flex-1 cursor-pointer text-left"
                      >
                        <div className="truncate text-sm font-semibold text-white">
                          {proj.title}
                        </div>
                        <div className="mt-0.5 flex items-center gap-2 text-[11px] text-slate-400 tabular-nums">
                          <span>{blockCount} blocks</span>
                          <span>·</span>
                          <span>{dateLabel}</span>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteProject(proj.id)}
                        title="Delete structure"
                        className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/20 hover:text-rose-400"
                      >
                        <Trash2 className="h-4 w-4" />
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
