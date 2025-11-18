import { useMutation } from '@tanstack/react-query';
import useAuthStore from '../state/useAuthStore';
import useProjectStore from '../state/ProjectStore';
import { toast } from 'react-toastify';

export function useUpdateTitle() {
  const token = useAuthStore((s) => s.token);
  const getProjectStore = useProjectStore; // getter direkt

  return useMutation({
    mutationFn: async (newTitle: string): Promise<void> => {
      const { project } = getProjectStore.getState();

      if (!project) {
        throw new Error('❌ No project selected to save.');
      }

      console.log('📦 Saving project:', project.id);

      const response = await fetch(`http://localhost:8000/database/update_project_title/${project.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: newTitle
      });
      if (!response.ok) {
        const text = await response.text();
        throw new Error(`❌ Failed to save project: ${text}`);
      }
    },
    onSuccess: () => {
      
    },
    onError: (error: Error) => {
      toast.error(`🚨 Mentés sikertelen: ${error.message}`);
    },
  });
}
