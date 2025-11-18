// api/hooks/projects.ts
import { useMutation, UseMutationOptions, useQueryClient } from '@tanstack/react-query';
import useAuthStore from '../state/useAuthStore'; // <-- igazítsd az elérési utat!
// ---- Közös segéd ----
const API_BASE = 'http://localhost:8000/database'; // pl. process.env.NEXT_PUBLIC_API_BASE || ''
type Json = Record<string, unknown>;

async function apiFetch<T>(
  path: string,
  init?: RequestInit & { json?: Json }
): Promise<T> {
  const { json, headers, ...rest } = init ?? {};

  // token a store-ból (nem hook, hanem getState, így itt is használható)
  const { token } = useAuthStore.getState();

  // Authorization csak akkor kerül be innen, ha nincs már megadva a hívó oldalon
  const alreadyHasAuth =
    !!(headers as Record<string, unknown> | undefined)?.['Authorization'] ||
    !!(headers as Headers | undefined instanceof Headers && (headers as Headers).get?.('Authorization'));

  const authHeader =
    !alreadyHasAuth && token ? { Authorization: `Bearer ${token}` } : {};

  const res = await fetch(`${API_BASE}${path}`, {
    method: 'PATCH', // ezek az endpontok PATCH-ek
    headers: {
      'Content-Type': 'application/json',
      ...authHeader,
      ...(headers || {}),
    } as HeadersInit,
    body: json ? JSON.stringify(json) : undefined,
    // ha kizárólag Bearer-t használsz és nincs szükség cookie-ra, kiveheted:
    ...rest,
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(text || `HTTP ${res.status}`);
  }
  const ct = res.headers.get('content-type') ?? '';
  if (!ct.includes('application/json')) {
    return undefined as T;
  }
  return (await res.json()) as T;
}

// Opcionális: query key-ek egy projekthez
export const projectKey = (projectId: string) => ['project', projectId] as const;
export const projectFilesKey = (projectId: string) => ['project', projectId, 'files'] as const;

// ---- Típusok ----
export type AddFilePayload = {
  name: string;
  content: string;
};

export type DeleteFilePayload = {
  name: string;
};

export type RenameProjectPayload = {
  title: string;
};

// ---- Hook: fájl törlése ----
export function useDeleteFile(
  projectId: string,
  options?: UseMutationOptions<unknown, Error, DeleteFilePayload>
) {
  const qc = useQueryClient();
  return useMutation<unknown, Error, DeleteFilePayload>({
    mutationFn: (payload) =>
      apiFetch<unknown>(`/projects/${encodeURIComponent(projectId)}/files/delete`, {
        json: payload,
      }),
    onSuccess: (data, vars, ctx) => {
      qc.invalidateQueries({ queryKey: projectFilesKey(projectId) });
      qc.invalidateQueries({ queryKey: projectKey(projectId) });
      options?.onSuccess?.(data, vars, ctx as unknown);
    },
    onError: options?.onError,
    onSettled: options?.onSettled,
  });
}

// ---- Hook: fájl hozzáadása ----
export function useAddFile(
  projectId: string,
  options?: UseMutationOptions<unknown, Error, AddFilePayload>
) {
  const qc = useQueryClient();
  return useMutation<unknown, Error, AddFilePayload>({
    mutationFn: (payload) =>
      apiFetch<unknown>(`/projects/${encodeURIComponent(projectId)}/files/add`, {
        json: payload,
      }),
    onSuccess: (data, vars, ctx) => {
      qc.invalidateQueries({ queryKey: projectFilesKey(projectId) });
      qc.invalidateQueries({ queryKey: projectKey(projectId) });
      options?.onSuccess?.(data, vars, ctx as unknown);
    },
    onError: options?.onError,
    onSettled: options?.onSettled,
  });
}

// ---- Hook: projekt átnevezése ----
export function useRenameProject(
  projectId: string,
  options?: UseMutationOptions<unknown, Error, RenameProjectPayload>
) {
  const qc = useQueryClient();
  return useMutation<unknown, Error, RenameProjectPayload>({
    mutationFn: (payload) =>
      apiFetch<unknown>(`/projects/${encodeURIComponent(projectId)}/rename_project`, {
        json: payload,
      }),
    onSuccess: (data, vars, ctx) => {
      qc.invalidateQueries({ queryKey: projectKey(projectId) });
      options?.onSuccess?.(data, vars, ctx as unknown);
    },
    onError: options?.onError,
    onSettled: options?.onSettled,
  });
}
