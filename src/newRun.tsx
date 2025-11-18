// components/NewRun.tsx
import {  useEffect, useRef, useState } from "react";
import useProjectStore from "./state/ProjectStore";
import { useRunStore } from './state/runStore';
import useAuthStore from "./state/useAuthStore";

type Domain = "auto" | "games" | "webshop" | "website" | "general";

export function NewRun({ onReady }: { onReady: (runId: string) => void }) {
  const token = useAuthStore((s) => s.token);
  const [desc, setDesc] = useState("");
  const { setRunning, reset, setRunId } = useRunStore();
  const { addMessage, resetProject, setId } = useProjectStore()
  const [domain, setDomain] = useState<Domain>("auto");
  const [openDomain, setOpenDomain] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (!menuRef.current) return;
      if (!menuRef.current.contains(e.target as Node)) setOpenDomain(false);
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  async function handleStart() {

    if (!desc.trim()) return;
    const res = await fetch("http://localhost:8000/runs", { method: "POST" });
    const { run_id } = await res.json();
    onReady(run_id);
    await fetch(`http://localhost:8000/runs/${run_id}/start`, {
      method: "POST",
      headers: { "Content-Type": "application/json" ,
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ description: desc, domainOverride: domain }),
    });
    resetProject();
    if (addMessage) {
      addMessage( desc , true);
    }
    reset();
    setId(run_id);
    setRunId(run_id);
    setRunning(true);
  }

  return (
    <div className="min-h-screen w-full bg-neutral-900 text-neutral-100 flex items-center justify-center">
      <div className="w-full max-w-4xl px-6">
        {/* Title */}
        <h1 className="text-center text-3xl sm:text-5xl font-semibold mb-10 text-neutral-200">
          Mi a mai napirend?
        </h1>

        {/* Search pill */}
        <div className="relative">
          <div className="mx-auto flex items-center gap-3 rounded-full bg-neutral-800/70 backdrop-blur px-4 sm:px-6 py-3 sm:py-4 shadow-lg ring-1 ring-black/20 focus-within:ring-neutral-500 transition">
            {/* Left: + button (domain menu) */}
            <button
              type="button"
              aria-label="Choose domain"
              onClick={() => setOpenDomain((o) => !o)}
              className="shrink-0 inline-flex items-center justify-center h-9 w-9 rounded-full bg-neutral-700 hover:bg-neutral-600 transition"
            >
              {/* Plus icon */}
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" d="M4 8h10M4 16h16" />
                <circle cx="16" cy="8" r="2" />
                <circle cx="10" cy="16" r="2" />
              </svg>
            </button>

            {/* Input */}
            <input
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleStart()}
              placeholder="Kérdezz bármit… (írd le a projektet)"
              className="flex-1 bg-transparent placeholder-neutral-400 focus:outline-none text-base sm:text-lg"
            />


          </div>

          {/* Domain popover */}
          {openDomain && (
            <div
              ref={menuRef}
              className="absolute left-0 top-14 sm:top-16 z-20 w-56 rounded-xl bg-neutral-800 text-neutral-200 shadow-2xl ring-1 ring-black/30 overflow-hidden"
            >
              <div className="px-4 py-3 text-sm border-b border-neutral-700/60">
                <div className="opacity-70">Domain</div>
                <div className="text-xs opacity-50">Select a generator route</div>
              </div>
              <ul className="max-h-72 overflow-auto">
                {(["auto", "games", "webshop", "website", "general"] as Domain[]).map((d) => (
                  <li key={d}>
                    <button
                      type="button"
                      onClick={() => {
                        setDomain(d);
                        setOpenDomain(false);
                      }}
                      className={`w-full text-left px-4 py-3 text-sm hover:bg-neutral-700/60 ${
                        d === domain ? "bg-neutral-700/40" : ""
                      }`}
                    >
                      {labelFor(d)}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Tiny helper text */}
        <p className="mt-6 text-center text-sm text-neutral-400">
          Press <kbd className="px-1 py-0.5 rounded bg-neutral-800 border border-neutral-700">Enter</kbd> to start • Current domain:{" "}
          <span className="text-neutral-300 font-medium">{labelFor(domain)}</span>
        </p>
      </div>
    </div>
  );
}

function labelFor(d: Domain) {
  switch (d) {
    case "auto":
      return "Auto (router)";
    case "games":
      return "Games";
    case "webshop":
      return "Webshop";
    case "website":
      return "Website";
    case "general":
      return "General";
  }
}
