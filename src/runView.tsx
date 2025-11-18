// components/RunView.tsx
import  { useMemo } from "react";
import { useRunStore } from "../src/state/runStore";
import useProjectStore from "../src/state/ProjectStore";
import { JSX } from "react/jsx-runtime";
import { Chat } from "./chat/Chat";
import { useRunEvents } from "./hooks/useRunEvents";
import { useKillRun } from "./hooks/useKillRun";


type StepKey = "router" | "planner" | "implement" | "test" | "done";

const STEP_ORDER: StepKey[] = ["router", "planner", "implement", "test", "done"];

export function RunView() {
  const { steps, runId } = useRunStore();
  const { project } = useProjectStore();
  const { killRun, isPending } = useKillRun();
  useRunEvents(runId!); // start listening to events for this run
  // Determine readiness and active step
  const readiness = useMemo(() => {
    const readyMap: Record<StepKey, boolean> = {
      router: steps?.router === "done",
      planner: steps?.planner === "done",
      implement: steps?.implement === "done",
      test: steps?.test === "done",
      done: steps?.done === "done",
    };
    const activeIndex = STEP_ORDER.findIndex(step => steps?.[step] === "running") || 
                      STEP_ORDER.findIndex(step => !readyMap[step]);
                      
    const active = STEP_ORDER[Math.max(0, Math.min(activeIndex, STEP_ORDER.length - 1))];
    return { readyMap, active };
  }, [steps]);

  return (
    <div className="min-h-screen w-full bg-neutral-900 text-neutral-100">
      <div className="mx-auto max-w-6xl px-4 py-6 space-y-6 pt-6">

        {/* Connected steps header */}
        <nav className="flex items-center justify-center gap-3 pt-20">
          {STEP_ORDER.map((key, i) => {
            const isReady = readiness.readyMap[key];
            const isActive = readiness.active === key && !isReady;
            return (
              <div key={key} className="flex items-center justify-center gap-3">
                <StepPill
                  label={labelFor(key)}
                  icon={iconFor(key)}
                  active={isActive}
                  done={isReady}
                />
                {i < STEP_ORDER.length - 1 && (
                  <span className="text-neutral-500 select-none">—</span>
                )}
              </div>
            );
          })}
        </nav>

        {/* Chat feed */}
        <div className="h-[calc(100vh-16rem)] overflow-y-auto">
          <Chat messages={project?.messages ?? []} isPending={true} />
        </div>
        <button
          disabled={isPending}
          onClick={() => killRun(runId || "")}
          className="px-3 py-1.5 rounded bg-red-600 text-sm text-white"
        >
          {isPending ? "Stopping…" : "Stop run"}
        </button>
      </div>
    </div>
  );
}

/* --- UI bits --- */

function StepPill({
  label,
  icon,
  active,
  done,
}: {
  label: string;
  icon: JSX.Element;
  active?: boolean;
  done?: boolean;
}) {
  // states:
  // - active: big + green ring + subtle glow
  // - done: normal size, muted/gray icon, label brighter
  // - pending: dimmer
  const base =
    "inline-flex items-center gap-2 rounded-full px-3 py-1 transition";
  const state = active
    ? "ring-2 ring-green-500/80 bg-green-900/20 text-green-300 scale-105 shadow-[0_0_0.5rem_rgba(34,197,94,0.35)]"
    : done
    ? "bg-neutral-800/60 text-neutral-200"
    : "bg-neutral-800/40 text-neutral-400";

  return (
    <span className={`${base} ${state}`}>
      <span
        className={`grid place-items-center rounded-full ${
          active ? "h-7 w-7" : "h-6 w-6"
        }`}
      >
        {icon}
      </span>
      <span className={`text-sm ${active ? "font-semibold" : ""}`}>
        {label}
      </span>
    </span>
  );
}

/*function ChatBubble({ text }: { text: string }) {
  // very light parsing: mark agent ↔ system content if present
  const isAgent =
    /^\s*(agent|planner|implement|test|router)/i.test(text) ||
    text.startsWith("→") ||
    text.startsWith("✓");

  return (
    <div
      className={`max-w-[85%] ${
        isAgent ? "ml-auto" : ""
      } flex items-start gap-2`}
    >
      <div
        className={`rounded-2xl px-3 py-2 text-sm leading-relaxed whitespace-pre-wrap ${
          isAgent
            ? "bg-neutral-300 text-neutral-100"
            : "bg-neutral-400 text-neutral-200"
        } border border-neutral-800`}
      >
        {text}
      </div>
    </div>
  );
}*/

/* --- helpers --- */

function labelFor(step: StepKey) {
  switch (step) {
    case "router":
      return "Route";
    case "planner":
      return "Plan";
    case "implement":
      return "Build";
    case "test":
      return "Test";
    case "done":
      return "Done";
  }
}

function iconFor(step: StepKey) {
  switch (step) {
    case "router":
      // compass
      return (
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="9" />
          <path d="M14.5 9.5l-4 2-2 4 4-2 2-4z" />
        </svg>
      );
    case "planner":
      // chat bubble
      return (
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M21 12a8 8 0 1 1-3.6-6.7L21 5v7z" />
        </svg>
      );
    case "implement":
      // cube
      return (
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M12 2l8 4-8 4-8-4 8-4z" />
          <path d="M4 6v8l8 4 8-4V6" />
        </svg>
      );
    case "test":
      // beaker
      return (
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M9 3h6M10 3v6l-5 8h14l-5-8V3" />
        </svg>
      );
    case "done":
      // check
      return (
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M20 6L9 17l-5-5" />
        </svg>
      );
  }
}
