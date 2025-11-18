import { useMutation } from "@tanstack/react-query";
import useAuthStore from "../state/useAuthStore";
import { useRunStore } from "../state/runStore";

export interface KillRunResponse {
  ok: boolean;
  kill_requested: boolean;
}

export function useKillRun(baseUrl: string = "http://localhost:8000") {
  const token = useAuthStore((state) => state.token);
  const { reset } = useRunStore();

  const mutation = useMutation<KillRunResponse, Error, string>({
    mutationFn: async (runId: string): Promise<KillRunResponse> => {
      if (!token) {
        throw new Error("No auth token available");
      }

      const res = await fetch(`${baseUrl}/runs/${runId}/kill`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      if (!res.ok) {
        const text = await res.text();
        throw new Error(`Failed to kill run: ${text}`);
      }

      return res.json();
    },
    onSuccess: () => {
      reset();
    }
  });

  return {
    ...mutation,
    killRun: mutation.mutate,         // callback style
    killRunAsync: mutation.mutateAsync, // promise style
  };
}
