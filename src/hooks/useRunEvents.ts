import { useEffect, useRef } from "react";
import { useRunStore } from "../state/runStore"; // <- tényleg stores
import type { RunEvent } from "../types/run-events";

export function useRunEvents(runId?: string) {
  const pushEvent = useRunStore(s => s.pushEvent);
  const esRef = useRef<EventSource | null>(null);

  useEffect(() => {
    if (!runId) return;

    const url = `http://localhost:8000/runs/${encodeURIComponent(runId)}/events`;
    const es = new EventSource(url, { withCredentials: false }); // ha nincs cookie-auth
    esRef.current = es;

    es.onopen = () => console.info("[SSE] open", url);
    es.onmessage = (msg) => {
      try {
        const e: RunEvent = JSON.parse(msg.data);
        pushEvent(e);
      } catch (err) {
        console.warn("[SSE] non-JSON", msg.data);
        console.error(err);
      }
    };
    es.onerror = (ev) => console.error("[SSE] error", ev);

    return () => {
      es.close();
      esRef.current = null;
      console.info("[SSE] closed");
    };
  }, [runId, pushEvent]);
}
