// appController.ts
import { useRunStore } from "../state/runStore";
import useProjectStore from "../state/ProjectStore";

// Sima függvények, NINCS bennük React hook, ezért bármilyen onClick-be adhatók.
export const newProject = (title = "New Project") => {
  const run = useRunStore.getState();
  const proj = useProjectStore.getState();
  run.reset();
  proj.resetProject(title);      // => legyen üres projekt + ready = true
  run.setRunning(false);
};

export const startGeneration = (runId: string) => {
  const run = useRunStore.getState();
  const proj = useProjectStore.getState();
  // teljesen friss indulás
  run.reset();
  proj.resetProject("Generating…"); 
  run.setRunId(runId);
  run.setRunning(true);
};

export const finishGeneration = () => {
  const run = useRunStore.getState();
  run.setRunning(false);
  // a ProjectStore-t a SSE már feltölti; ha kell, itt is állíthatsz flaget
};
