import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { emptyProgress, loadLocal, mergeProgress, openCloud, saveLocal, type Progress } from "../progress";

const Context = createContext<{ progress: Progress; gain: (more: Partial<Progress>) => void }>({
  progress: emptyProgress,
  gain: () => undefined,
});
export const useProgress = () => useContext(Context);

export function ProgressProvider({ children }: { children: ReactNode }) {
  const [progress, setProgress] = useState(loadLocal);
  const cloud = useRef<Awaited<ReturnType<typeof openCloud>>>(null);
  const saving = useRef(Promise.resolve());

  const gain = useCallback((more: Partial<Progress>) => {
    setProgress((current) => mergeProgress(current, { ...emptyProgress, ...more }));
  }, []);

  useEffect(() => {
    let active = true;
    void openCloud().then(async (doc) => {
      if (!doc || !active) return;
      const saved = await doc.get();
      if (!active) return;
      cloud.current = doc;
      // Merging also triggers a save, which sends anything only this device had.
      setProgress((current) => mergeProgress(current, saved.exists ? (saved.data() as Progress) : emptyProgress));
    }).catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    saveLocal(progress);
    const doc = cloud.current;
    // One write at a time, in order.
    if (doc) saving.current = saving.current.then(() => doc.set(progress)).then(() => undefined, () => undefined);
  }, [progress]);

  return <Context value={{ progress, gain }}>{children}</Context>;
}
