import { useMutation } from "@tanstack/react-query";
import useProjectStore from "../state/ProjectStore";
import useAuthStore from "../state/useAuthStore";
import { twBuiltCss } from "../util/twBuiltCss"; // String.raw`...` big string

type FullProjectResponse = {
  id: string;
  title: string;
  files: { name: string; content: string | object }[];
  messages: { id: number; content: string; fromUser: boolean }[];
};

async function fetchProject(projectId: string): Promise<FullProjectResponse> {
  const { token } = useAuthStore.getState();
  const res = await fetch(`http://localhost:8000/database/get_project/${projectId}`, {
    headers: { Authorization: `Bearer ${token ?? ""}` },
  });
  if (!res.ok) {
    let detail = "";
    try { const d = await res.json(); detail = typeof d?.detail === "string" ? ` (${d.detail})` : ""; } catch { /* empty */ }
    throw new Error(`Failed to fetch project: HTTP ${res.status}${detail}`);
  }
  return res.json();
}

// --- NEW: inline the CSS into <head> as <style id="tw-built"> ---
function ensureInlineTw(html: string | undefined, css: string): string {
  const styleBlock = `<style id="tw-built">${css}</style>`;
  if (!html) {
    return `<!doctype html><html><head>${styleBlock}
<meta charset="UTF-8"/><meta name="viewport" content="width=device-width, initial-scale=1.0"/>
<title>App</title></head><body>
<div id="root"></div>
<script type="module" src="/src/main.tsx"></script>
</body></html>`;
  }
  if (html.includes('id="tw-built"')) return html;           // already injected
  if (/<head[^>]*>/i.test(html)) {
    return html.replace(/<head[^>]*>/i, (m) => `${m}\n${styleBlock}`);
  }
  // fallback: create a head and inject
  return `<!doctype html><html><head>${styleBlock}</head>${html.replace(/<!doctype html>/i, "").replace(/<html[^>]*>/i, "").replace(/<\/html>/i, "")}</html>`;
}

export default function useFetchProject() {
  const getProjectStore = useProjectStore;

  const mutation = useMutation<FullProjectResponse, Error, string>({
    mutationFn: fetchProject,

    onMutate: () => getProjectStore.getState().setIsPending(true),

    onSuccess: (data) => {
      const store = getProjectStore.getState();
      if (!data) return;

      try {
        // normalize files (NO leading "/")
        const files = (data.files ?? []).map((f) => {
          const content = typeof f.content === "object"
            ? JSON.stringify(f.content, null, 2)
            : (f.content ?? "");
          return { name: f.name, content };
        });

        // ensure index.html exists + INLINE Tailwind
        const idx = files.findIndex(f => f.name.endsWith("index.html"));
        if (idx >= 0) {
          files[idx] = { ...files[idx], content: ensureInlineTw(files[idx].content, twBuiltCss) };
        } else {
          files.push({ name: "index.html", content: ensureInlineTw(undefined, twBuiltCss) });
        }

        // IMPORTANT: do NOT add "styles/tw-built.css" file and do NOT add a <link> tag

        // single atomic update
        store.setFiles(files);
        store.setActiveFile(files[0]?.name ?? null);
        store.renameProject(data.title);
        store.setId(data.id);
        store.setMessages(data.messages ?? []);
        store.setReady(true);
      } catch (e) {
        console.error("❌ Failed to apply project response:", e);
      }
    },

    onError: (error) => {
      console.error("❌ Error loading project:", error);
    },

    onSettled: () => getProjectStore.getState().setIsPending(false),
  });

  return {
    isPending: mutation.isPending,
    getProject: mutation.mutate,
    getProjectAsync: mutation.mutateAsync,
  };
}
