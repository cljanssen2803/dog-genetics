/**
 * HOME
 *
 * The list of breeding projects. Starting a new project never disturbs an
 * existing one, so several can run side by side.
 */

import { useEffect, useRef, useState } from 'react';
import { BookImage, FlaskConical, MoreHorizontal, Palette } from 'lucide-react';
import { Wordmark } from '../Wordmark';
import { Button, Card, Chip, Empty, Section, Sheet } from '../components';
import { BreedGallerySheet } from './BreedGallery';
import {
  type ProjectSummary,
  deleteProject,
  downloadBackup,
  renameSavedProject,
  estimateStorage,
  exportAll,
  importBackup,
  loadIndex,
  requestPersistence,
} from '../../game/storage';

export function Home({
  onOpen,
  onNew,
  onLab,
  onPlayground,
  onQuickStart,
}: {
  onPlayground: () => void;
  onOpen: (id: string) => void;
  onNew: () => void;
  onLab: () => void;
  /** Start the gentlest preset straight from here, with no wizard. */
  onQuickStart: () => void;
}) {
  const [projects, setProjects] = useState<ProjectSummary[] | null>(null);
  const [backupOpen, setBackupOpen] = useState(false);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [managing, setManaging] = useState<ProjectSummary | null>(null);

  const reload = () => {
    void loadIndex().then(setProjects);
  };

  useEffect(reload, []);

  return (
    <div className="paper min-h-full" data-world="today">
      <div className="safe-top" style={{ background: 'var(--world)' }} />
      <header className="border-b-[3px] border-[var(--ink)] text-[var(--on-world)]" style={{ background: 'var(--world)' }}>
        <div className="max-w-lg mx-auto px-4 pt-5 pb-6">
          <Wordmark />
          <p className="text-[13px] leading-relaxed mt-3 max-w-[32ch] text-[var(--on-world)] opacity-90">
            Design the dog you want — a whole breed, or one special puppy. Then actually create it,
            a generation at a time, without wrecking the gene pool on the way.
          </p>
        </div>
      </header>
      <div className="bunting" aria-hidden="true" />
      <div className="max-w-lg mx-auto px-4 pt-6 pb-24">

        <Section title="My breeding projects">
          {projects === null ? (
            <Empty>Loading…</Empty>
          ) : projects.length === 0 ? (
            <>
              <Empty>
                Nothing here yet. The Hearthdog is the gentlest introduction: a calm, low-shedding
                family dog, with the game telling you what to do next at every step.
              </Empty>
              <Button full onClick={onQuickStart} className="mb-2">
                Start a Hearthdog project
              </Button>
              <Button full tone="secondary" onClick={onNew}>
                Or choose something else
              </Button>
            </>
          ) : (
            projects.map((p) => (
              <Card key={p.id} className="mb-2">
                <div className="flex items-center gap-3">
                  <button onClick={() => onOpen(p.id)} className="flex-1 min-w-0 text-left">
                    <div className="display font-semibold text-[16px] truncate">{p.name}</div>
                    <div className="text-[12px] text-[var(--text-soft)]">
                      Generation {p.generation} · {p.dogCount} dogs recorded · year{' '}
                      {(p.month / 12).toFixed(1)}
                    </div>
                    {p.sandbox ? (
                      <div className="mt-1.5"><Chip tone="info">free play</Chip></div>
                    ) : (
                    <div className="mt-1.5 flex items-center gap-2">
                      <div className="h-1.5 flex-1 rounded-full bg-[var(--bg-2)] overflow-hidden">
                        <div
                          className="h-full bg-[var(--brand)] rounded-full"
                          style={{ width: `${p.standardisation}%` }}
                        />
                      </div>
                      <span className="text-[11px] text-[var(--text-soft)] tabular-nums">
                        {p.goal === 'oneDog' ? `${p.standardisation}% of the wish list` : `${p.standardisation}%`}
                      </span>
                    </div>
                    )}
                  </button>
                  <button
                    onClick={() => setManaging(p)}
                    className="flex-none h-9 w-9 rounded-full border border-[var(--line)] flex items-center justify-center text-[var(--text-soft)]"
                    aria-label={`Rename or delete ${p.name}`}
                  >
                    <MoreHorizontal size={18} />
                  </button>
                </div>
              </Card>
            ))
          )}
        </Section>

        <Button full onClick={onNew} className="mb-3">
          + New breeding project
        </Button>

        <Card onClick={onPlayground} className="mb-3">
          <div className="flex items-center gap-3">
            <Palette size={26} strokeWidth={1.8} className="text-[var(--brand)]" />
            <div className="flex-1">
              <div className="display font-semibold text-[16px]">The Playground</div>
              <div className="text-[12px] text-[var(--text-faint)] leading-snug">
                Make any dog, cross any two, see the puppies instantly. No kennel, no clock, no score.
              </div>
            </div>
            <span className="text-[var(--text-faint)] text-[20px]">›</span>
          </div>
        </Card>

        <Card onClick={onLab} className="mb-3">
          <div className="flex items-center gap-3">
            <FlaskConical size={26} strokeWidth={1.8} className="text-[var(--brand)]" />
            <div className="flex-1">
              <div className="display font-semibold text-[16px]">The Lab</div>
              <div className="text-[12px] text-[var(--text-faint)] leading-snug">
                Tick the features you want, see the dog, and find out which breeds carry the genes.
              </div>
            </div>
            <span className="text-[var(--text-faint)] text-[20px]">›</span>
          </div>
        </Card>

        <Card onClick={() => setGalleryOpen(true)} className="mb-3">
          <div className="flex items-center gap-3">
            <BookImage size={26} strokeWidth={1.8} className="text-[var(--brand)]" />
            <div className="flex-1">
              <div className="display font-semibold text-[16px]">Breed gallery</div>
              <div className="text-[12px] text-[var(--text-faint)] leading-snug">
                Every breed in the bank, drawn as it comes. Just to look through.
              </div>
            </div>
            <span className="text-[var(--text-faint)] text-[20px]">›</span>
          </div>
        </Card>

        <Button full tone="secondary" onClick={() => setBackupOpen(true)}>
          Backup and restore
        </Button>

        <p className="text-[12.5px] text-[var(--text-faint)] mt-6 leading-relaxed text-center">
          Everything is stored on this device only. Nothing is uploaded anywhere.
        </p>
      </div>

      {galleryOpen && <BreedGallerySheet onClose={() => setGalleryOpen(false)} />}
      {managing && (
        <ManageProjectSheet
          project={managing}
          onClose={() => setManaging(null)}
          onChanged={() => {
            setManaging(null);
            reload();
          }}
        />
      )}
      <BackupSheet
        open={backupOpen}
        onClose={() => {
          setBackupOpen(false);
          reload();
        }}
        onDeleted={reload}
      />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Backup
// ---------------------------------------------------------------------------

function BackupSheet({
  open,
  onClose,
  onDeleted,
}: {
  open: boolean;
  onClose: () => void;
  onDeleted: () => void;
}) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [storage, setStorage] = useState<{ usedMb: number; quotaMb: number } | null>(null);
  const [persisted, setPersisted] = useState<boolean | null>(null);

  useEffect(() => {
    if (!open) return;
    void estimateStorage().then(setStorage);
  }, [open]);

  const doExport = async () => {
    const backup = await exportAll();
    if (backup.projects.length === 0) {
      setStatus('There is nothing to back up yet.');
      return;
    }
    downloadBackup(backup);
    setStatus(`Saved a backup of ${backup.projects.length} project${backup.projects.length === 1 ? '' : 's'}.`);
  };

  const doImport = async (file: File) => {
    const text = await file.text();
    const result = await importBackup(text);
    if (result.errors.length > 0) {
      setStatus(result.errors[0]);
      return;
    }
    setStatus(`Restored ${result.added} new and ${result.replaced} updated project${result.replaced === 1 ? '' : 's'}.`);
    onDeleted();
  };

  if (!open) return null;

  return (
    <Sheet open onClose={onClose} title="Backup and restore">
      <div className="card p-3 mb-4">
        <p className="text-[13px] leading-relaxed text-[var(--text-soft)]">
          Your games live in this phone's browser storage. That is usually reliable, but iPhones can
          clear it if storage runs low or the app goes unused for a long stretch. A backup file
          protects against that — save it, then email it to yourself.
        </p>
      </div>

      {storage && (
        <div className="card p-3 mb-4">
          <div className="text-[12.5px] text-[var(--text-soft)]">
            Using {storage.usedMb.toFixed(1)} MB of roughly {storage.quotaMb.toFixed(0)} MB available.
          </div>
          {persisted === null ? (
            <Button
              small
              tone="secondary"
              className="mt-2"
              onClick={async () => setPersisted(await requestPersistence())}
            >
              Ask iOS to protect this data
            </Button>
          ) : (
            <Chip tone={persisted ? 'good' : 'warn'}>
              {persisted ? 'Protected storage granted' : 'iOS declined — keep backups'}
            </Chip>
          )}
        </div>
      )}

      <Button full onClick={doExport} className="mb-2">
        Save a backup file
      </Button>

      <Button full tone="secondary" onClick={() => fileInput.current?.click()} className="mb-4">
        Restore from a backup file
      </Button>
      <input
        ref={fileInput}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void doImport(file);
          e.target.value = '';
        }}
      />

      {status && (
        <div className="card p-3 mb-4 text-[13px] text-[var(--text-soft)]">{status}</div>
      )}

      <p className="text-[12px] text-[var(--text-soft)] leading-relaxed">
        To rename or delete a single project, tap the … button on its card on the home screen.
      </p>
    </Sheet>
  );
}

// ---------------------------------------------------------------------------
// Rename or delete one project
// ---------------------------------------------------------------------------

/**
 * Deleting a project used to live inside "Backup and restore", behind a
 * browser confirm() dialog — which an installed web app can suppress
 * entirely, making the button silently do nothing. It lives on the project
 * itself now, with its own confirm step drawn in the game.
 */
function ManageProjectSheet({
  project,
  onClose,
  onChanged,
}: {
  project: ProjectSummary;
  onClose: () => void;
  onChanged: () => void;
}) {
  const [name, setName] = useState(project.name);
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  const save = async () => {
    setBusy(true);
    const problem = await renameSavedProject(project.id, name);
    setBusy(false);
    if (problem) {
      setError(problem);
      return;
    }
    onChanged();
  };

  return (
    <Sheet open onClose={onClose} title={project.name}>
      <Section title="Rename this project" subtitle="Two projects from the same preset otherwise look identical.">
        <div className="flex gap-2">
          <input
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setError(null);
            }}
            className="flex-1 rounded-xl border border-[var(--line)] bg-[var(--card)] px-3 py-2.5 text-[15px]"
          />
          <Button small onClick={() => void save()} disabled={busy || name.trim() === project.name}>
            Save
          </Button>
        </div>
        {error && <p className="text-[12.5px] text-berry mt-2">{error}</p>}
      </Section>

      <Section title="Delete this project" subtitle="Everything in it goes. This cannot be undone.">
        {confirming ? (
          <div className="card p-3">
            <p className="text-[13px] leading-relaxed mb-3">
              Delete <b>{project.name}</b> and all {project.dogCount} dogs in it? There is no way back
              unless you have a backup file.
            </p>
            <div className="flex gap-2">
              <Button small tone="secondary" full onClick={() => setConfirming(false)}>
                Keep it
              </Button>
              <Button
                small
                tone="danger"
                full
                onClick={async () => {
                  await deleteProject(project.id);
                  onChanged();
                }}
              >
                Yes, delete it
              </Button>
            </div>
          </div>
        ) : (
          <Button full tone="danger" onClick={() => setConfirming(true)}>
            Delete {project.name}
          </Button>
        )}
      </Section>
    </Sheet>
  );
}
