// MainLayout.tsx
import Header from "./components/Header";
import { NewRun } from "./newRun";
import { RunShell } from "./RunShell";
import { RunView } from "./runView";
import { useRunStore } from "./state/runStore";

import { useAppView } from "./hooks/useAppView";
import { newProject, startGeneration } from "./hooks/appController";

export default function MainLayout() {
  const runId = useRunStore(s => s.runId); // csak a Header-nek kell
  const view = useAppView();

  return (
    <div className="h-dvh flex flex-col">
      <Header
        // ⛔️ NEM adunk át hookot! (pl. useGetProject) 
        // onSelectProject-t hagyd ki, a Header a saját hookjával tölti be.
        runId={runId}
        onNewProject={() => newProject("Undefined Project")}
      />

      <main className="flex-1 overflow-hidden">
        {view === "new"  && (
          <NewRun
            onReady={(rid) => {
              // indul a generálás (SSE később tölti a Store-okat)
              startGeneration(rid);
            }}
          />
        )}

        {view === "run"  && <RunView />}

        {view === "shell" && <RunShell />}
      </main>
    </div>
  );
}
