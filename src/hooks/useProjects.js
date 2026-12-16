import { useState, useEffect } from 'react';
import featuredFallback from '../data/featuredFallback.json';

const API_BASE_URL = import.meta.env.VITE_API_URL || '';

export function useProjects() {
  const [projects, setProjects] = useState(featuredFallback);
  const [isSyncing, setIsSyncing] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const controller = new AbortController();

    async function loadProjects() {
      try {
        const response = await fetch(`${API_BASE_URL}/api/projects`, {
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error(`Failed to fetch projects (${response.status})`);
        }

        const data = await response.json();
        if (Array.isArray(data) && data.length > 0) {
          setProjects(data);
        }
      } catch (err) {
        if (err.name !== 'AbortError') {
          setError(err.message);
          // Fallback data remains rendered, so the UI stays usable
        }
      } finally {
        setIsSyncing(false);
      }
    }

    loadProjects();
    return () => controller.abort();
  }, []);

  return { projects, isSyncing, error };
}
