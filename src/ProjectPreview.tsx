import { useEffect, useRef, useState } from "react";
import useAuthStore from "./state/useAuthStore";

type Props = {
  runId: string;
};

export function ProjectPreview({ runId }: Props) {
  const [url, setUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isReloading, setIsReloading] = useState(false);

  const token = useAuthStore((state) => state.token);
  const lastRunIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!runId || !token) return;

    if (lastRunIdRef.current === runId && url) {
      return;
    }

    lastRunIdRef.current = runId;
    setLoading(true);
    setError(null);

    fetch(`http://localhost:8000/preview/${runId}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
      .then(async (res) => {
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.detail || `HTTP ${res.status}`);
        }
        return res.json();
      })
      .then((data: { url: string; port: number }) => {
        setUrl(data.url);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [runId, token, url]);

  const handleReload = () => {
    if (!runId || !token) return;

    setIsReloading(true);
    setError(null);

    fetch(`http://localhost:8000/preview/${runId}/reload`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
      .then(async (res) => {
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.detail || `HTTP ${res.status}`);
        }
        return res.json();
      })
      .then((data: { url: string; port: number }) => {
        setUrl(data.url);
      })
      .catch((err) => setError(err.message))
      .finally(() => setIsReloading(false));
  };

  if (loading) {
    return <div className="p-4 text-sm text-shadow-white">Preview starting...</div>;
  }

  if (error) {
    return <div className="p-4 text-xs text-red-500">Error: {error}</div>;
  }

  if (!url) return null;

  return (
    <div className="relative w-full h-full">
      <button
        type="button"
        onClick={handleReload}
        className="absolute bottom-3 right-3 z-10 w-8 h-8 rounded-full 
                  bg-transparent border border-white/20 
                  flex items-center justify-center text-white text-sm
                  hover:border-white/60 transition"
        title="Reload preview"
      >
        {isReloading ? (
          <span className="inline-block w-3 h-3 border-2 border-white/70 border-t-transparent rounded-full animate-spin" />
        ) : (
          "↻"
        )}
      </button>

      <iframe
        key={url}
        src={url}
        className="w-full h-full border-0"
        title="Live preview"
      />
    </div>
  );
}
