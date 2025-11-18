// stores/runStore.ts
import { create } from "zustand";
import { devtools, subscribeWithSelector } from "zustand/middleware";
import useProjectStore from "./ProjectStore"; // <-- import the store (not the hook)
import { RunEvent } from "../types/run-events";
import { fetchProjectDirect } from "../services/ProjectLoader";
import { normalizeProject } from "../services/ProjectLoader";
import { applyProjectToStore } from "./applyProject";

type StepState = "queued" | "running" | "done" | "failed";


type DoneEvent = { t: "done"; projectId?: string; project_id?: string };
let doneInflight = false; 

interface RunState {
  runId?: string;
  running: boolean;
  mockHtml: string;
  mockReady: boolean;
  steps: Record<string, StepState>;
  router?: { domain: string; confidence: number; rationale: string };
  logs: string[];
  last?: RunEvent;
  filesTree: string[];
  tests?: { compile_passed?: boolean; skipped?: boolean; errors?: number };
  artifactUrl?: string;
  reportUrl?: string;
  plan?: { count: number; byType: Record<string, number>; sample: string[]; acceptanceCriteria: string[]; testPlan: string };

  setRunId: (id: string) => void;
  getStep: (step: string) => string |  undefined;
  setRunning: (running: boolean) => void;
  appendLog: (line: string) => void;
  setStep: (step: string, state: StepState) => void;
  setRouter: (r: { domain: string; confidence: number; rationale: string }) => void;
  pushEvent: (e: RunEvent) => void;
  reset: () => void;
}

const initialRunState: Omit<RunState, "appendLog" | "setStep" | "setRouter" | "pushEvent" | "reset" | "setRunId" | "setRunning" | "getStep" > = {
  runId: undefined,
  running: false,
  mockHtml: "",
  mockReady: false,
  steps: {},
  logs: [],
  filesTree: [],
};

export const useRunStore = create<RunState>()(
  subscribeWithSelector(
    devtools((set, get) => ({
      ...initialRunState,

      reset: () => set(initialRunState),

      appendLog: (line) => set((s) => ({ logs: [...s.logs, line] })),

      setRunId: (id) => set({ runId: id }),

      getStep: (step) => get().steps[step],

      setStep: (step, state) =>
        set((s) => ({ steps: { ...s.steps, [step]: state } })),

      setRouter: (r) => set({ router: r }),

      setRunning: (running) => set({ running }),

      pushEvent: (e) => {
        console.log("Run event received:", e);
        if (e.t === "status" && typeof e.step === "string") get().setStep(e.step, e.state as StepState);
        if (e.t === "router.result")
          get().setRouter({
            domain: e.domain as string,
            confidence: e.confidence as number,
            rationale: e.rationale as string,
          });

        if (e.t === "log") {
          console.log("Run log event:", e);
          const line = typeof e.chunk === "string" ? e.chunk : "";
          get().appendLog(line);
          // Write chat into the *project* store (single source of truth)
          const addMsg = useProjectStore.getState().addMessage;
          addMsg(line, false);
        }
        if (e.t === "title.generated") {
          const projectStore = useProjectStore.getState();
          projectStore.renameProject(typeof e.title === "string" ? e.title : "Untitled Project");
        }
        if (e.t === "plan.ready") {
          set({ plan: { count: typeof e.files === "number" ? e.files : 0, byType: {}, sample: [], acceptanceCriteria: Array.isArray(e.acceptanceCriteria) ? e.acceptanceCriteria : [], testPlan: "" }});
        }
        if (e.t === "preview.mock.start") set({ mockHtml: "", mockReady: false });
        if (e.t === "preview.mock.delta") set((s) => ({ mockHtml: s.mockHtml + (e.chunk || "") }));
        if (e.t === "preview.mock.ready") set({ mockReady: true });
        if (e.t === "files.tree") set({ filesTree: Array.isArray(e.paths) ? e.paths as string[] : [] });
        if (e.t === "tests.summary")
          set({
            tests: {
              compile_passed: typeof e.compile_passed === "boolean" ? e.compile_passed : undefined,
              skipped: typeof e.skipped === "boolean" ? e.skipped : undefined,
              errors: typeof e.errors === "number" ? e.errors : undefined,
            }
          });
        if (e.t === "artifact.ready") set({ artifactUrl: "http://localhost:8000" + e.url });
        if (e.t === "report.ready") set({ reportUrl: "http://localhost:8000" + e.url });
        if (e.t === "done") {
          if (doneInflight) {
            get().appendLog("ℹ️ 'done' már folyamatban, kihagyva a duplikált trigger-t.");
            return;
          }
          doneInflight = true;

          get().setStep("done", "done");
          set({ running: false });

          const projectStore = useProjectStore.getState();
          projectStore.setReady(true);

          (async () => {
            try {
              projectStore.setIsPending(true);

              // 1) Project ID felvétele több névből is (backend rugalmasság)
              const projectId = get().runId ?? (e as DoneEvent).projectId ?? (e as DoneEvent).project_id;
              if (!projectId) throw new Error("Missing projectId in 'done' event");

              // 2) Lekérés + normalizálás
              const raw = await fetchProjectDirect(projectId);
              const normalized = normalizeProject(raw);

              // 3) Egy ponton, atomikusan ráöntjük a store-ra
              applyProjectToStore(normalized);

              get().appendLog(`✅ Projekt betöltve • id: ${normalized.id} • fájlok: ${normalized.files.length}`);
            } catch (err: unknown) {
              console.error(err);
              const msg = err instanceof Error ? err.message : String(err);
              get().appendLog(`❌ Projekt betöltése sikertelen: ${msg}`);
            } finally {
              projectStore.setIsPending(false);
              doneInflight = false;
            }
          })();
        }

        set({ last: e });
      },
    }))
  )
);
