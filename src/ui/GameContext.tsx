/**
 * Shared game state for the whole interface.
 *
 * The engine deliberately changes a project in place (it is a big object and
 * copying it every turn would be wasteful on a phone). React does not notice
 * in-place changes, so after anything that alters the world we call `refresh`,
 * which bumps a counter and re-renders. `refresh` also schedules an autosave.
 */

import {
  type ReactNode,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { Project } from '../game/project';
import { saveProject } from '../game/storage';
import { assessEstablishment } from '../game/analytics';
import type { ToastAction } from './components';

interface GameContextValue {
  project: Project;
  /** Call after any change to the project. */
  refresh: () => void;
  /**
   * Show a short message at the bottom of the screen. The optional second
   * argument puts a button in it — used for Undo after a one-way decision.
   */
  say: (message: string, action?: ToastAction) => void;
  nerdMode: boolean;
  setNerdMode: (on: boolean) => void;
  /** Increments on every refresh; useful as a dependency for memos. */
  version: number;
}

const GameContext = createContext<GameContextValue | null>(null);

export function GameProvider({
  project,
  children,
  onToast,
  nerdMode,
  onNerdMode,
}: {
  project: Project;
  children: ReactNode;
  onToast: (message: string, action?: ToastAction) => void;
  nerdMode: boolean;
  onNerdMode: (on: boolean) => void;
}) {
  const [version, setVersion] = useState(0);
  const saveTimer = useRef<number | null>(null);
  /**
   * The last `updatedAt` we wrote to disk. Saving a twenty-year project means
   * re-serialising a few megabytes, and the game used to do that after every
   * tap — including taps that changed nothing at all, like opening a sheet.
   * Comparing the stamp first means a save only happens when the world really
   * moved.
   */
  const savedAt = useRef<number>(project.updatedAt);

  const write = useCallback(() => {
    if (project.updatedAt === savedAt.current) return;
    // saveProject stamps updatedAt itself, so the stamp to remember is the
    // one it leaves behind, not the one we came in with.
    void saveProject(project, assessEstablishment(project).standardisation).then(() => {
      savedAt.current = project.updatedAt;
    });
  }, [project]);

  const refresh = useCallback(() => {
    setVersion((v) => v + 1);

    // Autosave, but not on every single keystroke — wait for a quiet moment.
    if (saveTimer.current) window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(write, 1200);
  }, [write]);

  // Make sure the last change is written if the player closes the app.
  useEffect(() => {
    const flush = () => {
      if (saveTimer.current) window.clearTimeout(saveTimer.current);
      write();
    };
    const onHidden = () => {
      if (document.visibilityState === 'hidden') flush();
    };
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', onHidden);
    return () => {
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', onHidden);
    };
  }, [write]);

  const setNerdMode = useCallback(
    (on: boolean) => {
      // Kept on the project too, so an old save that had it on still does.
      project.nerdMode = on;
      onNerdMode(on);
      refresh();
    },
    [project, onNerdMode, refresh],
  );

  const value = useMemo<GameContextValue>(
    () => ({
      project,
      refresh,
      say: onToast,
      nerdMode,
      setNerdMode,
      version,
    }),
    [project, refresh, onToast, nerdMode, setNerdMode, version],
  );

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

/** Like useGame, but returns null outside a game — for components that are
 * also rendered on screens with no project, such as the portrait gallery. */
export function useGameMaybe(): GameContextValue | null {
  return useContext(GameContext);
}

export function useGame(): GameContextValue {
  const context = useContext(GameContext);
  if (!context) throw new Error('useGame must be used inside a GameProvider');
  return context;
}
