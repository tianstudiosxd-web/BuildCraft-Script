import { Cloud, FolderOpen, HardDrive, Plus, Trash2, X } from 'lucide-react';
import { STARTER_TEMPLATES, type BuilderProject } from '../lib/projects';

interface ProjectsModalProps {
  open: boolean;
  onClose: () => void;
  projects: BuilderProject[];
  activeProjectId: string;
  storageMode: 'cloud' | 'local';
  loading: boolean;
  onCreateNew: () => void;
  onLoadProject: (project: BuilderProject) => void;
  onDeleteProject: (id: string) => void;
  onLoadTemplate: (templateId: string) => void;
}

export function ProjectsModal({
  open,
  onClose,
  projects,
  activeProjectId,
  storageMode,
  loading,
  onCreateNew,
  onLoadProject,
  onDeleteProject,
  onLoadTemplate,
}: ProjectsModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-700 bg-[#162033] text-slate-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-700 bg-[#1b273d] px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <FolderOpen className="h-5 w-5 text-sky-400" />
            <h2 className="font-display text-lg font-bold text-white">Projects & Templates</h2>
            <span className="flex items-center gap-1 text-xs text-slate-400">
              {storageMode === 'cloud' ? (
                <>
                  <Cloud className="h-3.5 w-3.5 text-sky-400" />
                  Firebase Cloud
                </>
              ) : (
                <>
                  <HardDrive className="h-3.5 w-3.5 text-amber-400" />
                  Local Storage
                </>
              )}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="studio-scroll flex-1 space-y-6 overflow-y-auto p-5">
          <div>
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-xs font-semibold tracking-wide text-slate-400">
                Saved Projects ({projects.length})
              </h3>
              <button
                type="button"
                onClick={() => {
                  onCreateNew();
                  onClose();
                }}
                className="flex cursor-pointer items-center gap-1.5 rounded-lg bg-sky-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-sky-400"
              >
                <Plus className="h-3.5 w-3.5" />
                New Project
              </button>
            </div>

            {loading ? (
              <div className="py-8 text-center text-xs text-slate-400">
                Loading saved projects...
              </div>
            ) : projects.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-700 bg-slate-900/40 py-7 text-center text-xs text-slate-400">
                No saved projects yet. Click <strong>Save</strong> in the top bar to save your build.
              </div>
            ) : (
              <div className="space-y-2">
                {projects.map((proj) => {
                  const isActive = proj.id === activeProjectId;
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
                      className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 transition-colors ${
                        isActive
                          ? 'border-sky-400 bg-sky-500/15'
                          : 'border-slate-700/80 bg-slate-800/50 hover:border-slate-600'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onLoadProject(proj);
                          onClose();
                        }}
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
                        title="Delete project"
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

          <div>
            <h3 className="mb-3 text-xs font-semibold tracking-wide text-slate-400">
              Starter Templates
            </h3>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {STARTER_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => {
                    onLoadTemplate(tpl.id);
                    onClose();
                  }}
                  className="flex cursor-pointer flex-col items-start rounded-xl border border-slate-700 bg-slate-800/60 p-3.5 text-left transition-colors hover:border-amber-400 hover:bg-slate-800"
                >
                  <span className="font-display text-sm font-semibold text-amber-300">
                    {tpl.title}
                  </span>
                  <span className="mt-1 text-[11px] leading-relaxed text-slate-300">
                    {tpl.description}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
