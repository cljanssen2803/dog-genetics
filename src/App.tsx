/**
 * Top level: decides whether we are looking at the project list, the new
 * project wizard, or a game in progress.
 *
 * It also owns two things that outlive any single project: the little message
 * that pops up at the bottom of the screen (which can carry an Undo button),
 * and the nerd-mode preference, which is a setting about the player rather
 * than about one kennel.
 */

import { useCallback, useEffect, useState } from 'react';
import { Toast, type ToastAction } from './ui/components';
import { SpriteFilters } from './ui/DogSprite';
import { GameProvider } from './ui/GameContext';
import { Home } from './ui/screens/Home';
import { NewProject } from './ui/screens/NewProject';
import { Game } from './ui/screens/Game';
import { Lab } from './ui/screens/Lab';
import { Playground } from './ui/screens/Playground';
import { createProject, type Project } from './game/project';
import { HEARTHDOG } from './engine/standard';
import { assessEstablishment } from './game/analytics';
import { loadCustomBreeds, loadProject, loadSettings, saveProject, saveSettings } from './game/storage';

type Route =
  | { name: 'home' }
  | { name: 'new' }
  /** The Lab, either as a sketchpad or as the front door of a project. */
  | { name: 'lab'; goal?: 'breed' | 'oneDog' }
  | { name: 'playground' }
  | { name: 'game'; project: Project };

export default function App() {
  const [route, setRoute] = useState<Route>({ name: 'home' });
  const [toast, setToast] = useState<{ message: string; action?: ToastAction } | null>(null);
  const [booting, setBooting] = useState(true);
  const [nerdMode, setNerdModeState] = useState(false);

  // On first load, reopen whatever project was last being played.
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      // The player's own breeds must be in the bank before any project opens.
      await loadCustomBreeds();
      const settings = await loadSettings();
      if (!cancelled) setNerdModeState(settings.nerdMode);
      if (settings.lastProjectId) {
        const project = await loadProject(settings.lastProjectId);
        if (project && !cancelled) {
          setRoute({ name: 'game', project });
        }
      }
      if (!cancelled) setBooting(false);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const open = useCallback(async (id: string) => {
    const project = await loadProject(id);
    if (!project) {
      setToast({ message: 'That project could not be opened.' });
      return;
    }
    const settings = await loadSettings();
    await saveSettings({ ...settings, lastProjectId: id });
    setRoute({ name: 'game', project });
  }, []);

  const exit = useCallback(async () => {
    const settings = await loadSettings();
    await saveSettings({ ...settings, lastProjectId: undefined });
    setRoute({ name: 'home' });
  }, []);

  const say = useCallback((message: string, action?: ToastAction) => setToast({ message, action }), []);

  /**
   * Nerd mode is a preference about the player, not about one kennel, so it is
   * remembered once and applies everywhere. (It used to be stored on each
   * project, which meant turning it on again in every new one.)
   */
  const setNerdMode = useCallback((on: boolean) => {
    setNerdModeState(on);
    void (async () => {
      const settings = await loadSettings();
      await saveSettings({ ...settings, nerdMode: on });
    })();
  }, []);

  /**
   * The home screen's empty state used to name the Hearthdog preset without
   * offering it. This starts one directly, skipping the wizard.
   */
  const quickStart = useCallback(async () => {
    const project = createProject({ name: 'Hearthdog', standard: structuredClone(HEARTHDOG) });
    await saveProject(project, assessEstablishment(project).standardisation);
    await open(project.id);
  }, [open]);

  if (booting) {
    return (
      <div className="paper min-h-full flex items-center justify-center">
        <div className="text-[14px] text-[var(--text-faint)]">Loading…</div>
      </div>
    );
  }

  return (
    <>
      <SpriteFilters />
      {route.name === 'home' && (
        <Home
          onOpen={(id) => void open(id)}
          onNew={() => setRoute({ name: 'new' })}
          onLab={() => setRoute({ name: 'lab' })}
          onPlayground={() => setRoute({ name: 'playground' })}
          onQuickStart={() => void quickStart()}
        />
      )}

      {route.name === 'new' && (
        <NewProject
          onCreated={(id) => void open(id)}
          onCancel={() => setRoute({ name: 'home' })}
          onLab={(goal) => setRoute({ name: 'lab', goal })}
        />
      )}

      {route.name === 'playground' && (
        <Playground onBack={() => setRoute({ name: 'home' })} onCreated={(id) => void open(id)} onToast={say} />
      )}

      {route.name === 'lab' && (
        <Lab goal={route.goal} onBack={() => setRoute({ name: 'home' })} onCreated={(id) => void open(id)} />
      )}

      {route.name === 'game' && (
        <GameProvider
          key={route.project.id}
          project={route.project}
          onToast={say}
          nerdMode={nerdMode}
          onNerdMode={setNerdMode}
        >
          <Game onExit={() => void exit()} />
        </GameProvider>
      )}

      <Toast
        message={toast?.message ?? null}
        action={toast?.action}
        onDone={() => setToast(null)}
      />
    </>
  );
}
