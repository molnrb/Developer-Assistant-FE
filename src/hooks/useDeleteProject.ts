import { useMutation, useQueryClient } from '@tanstack/react-query';
import useProjectStore from '../state/ProjectStore';
import useAuthStore from '../state/useAuthStore';
import { toast } from 'react-toastify';

export function useDeleteProject() {
  const queryClient = useQueryClient();
  const removeProjectFromStore = useProjectStore((s) => s.deleteProject);
  const token = useAuthStore((s) => s.token);
  const setCurrentProjectId = useProjectStore((s) => s.setCurrentProjectId);

  return useMutation({
    mutationFn: async (projectId: string): Promise<string> => {
      const res = await fetch(`http://localhost:8000/database/delete_project/${projectId}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (!res.ok) {
        throw new Error('Failed to delete project');
      }
      return projectId;
    },
    onSuccess: (deletedProjectId: string) => {
      const previousProjectId = useProjectStore.getState().currentProjectId;

      // Törlés a store-ból
      removeProjectFromStore(deletedProjectId);

      const remainingProjects = useProjectStore.getState().projects;

      // Ha a törölt volt az aktív, váltsunk másikra
      if (previousProjectId === deletedProjectId) {
        const next = remainingProjects[0];
        if (next) {
          setCurrentProjectId(next.id);
        } else {
          setCurrentProjectId('');
        }
      }

      toast.success(`✅ Project ${deletedProjectId} deleted successfully!`);
      queryClient.invalidateQueries({ queryKey: ['projects'] });
    },
    onError: (error) => {
      toast.error(`🚨 Project deletion failed: ${error.message}`);
    },
  });
}
