import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { Project, Generation } from '../types';
import { mockProjects, mockGenerations } from '../data/mockData';

interface ProjectState {
  // State
  projects: Project[];
  generations: Generation[];
  isLoading: boolean;
  error: string | null;
  selectedProject: Project | null;

  // Actions
  fetchProjects: () => Promise<void>;
  createProject: (project: Omit<Project, 'id' | 'createdAt' | 'updatedAt' | 'segmentCount' | 'totalDuration'>) => Promise<Project>;
  updateProject: (id: number, updates: Partial<Project>) => Promise<Project | null>;
  deleteProject: (id: number) => Promise<boolean>;
  getProjectById: (id: number) => Project | undefined;
  getProjectGenerations: (projectId: number) => Generation[];
  setSelectedProject: (project: Project | null) => void;
  addGenerationToProject: (generation: Generation) => void;
  removeGenerationFromProject: (generationId: number) => void;
  reorderGenerations: (projectId: number, generationIds: number[]) => void;
}

export const useProjectStore = create<ProjectState>()(
  persist(
    (set, get) => ({
      // Initial state
      projects: mockProjects,
      generations: mockGenerations,
      isLoading: false,
      error: null,
      selectedProject: null,

      // Fetch all projects
      fetchProjects: async () => {
        set({ isLoading: true, error: null });

        try {
          await new Promise(resolve => setTimeout(resolve, 300));
          set({ projects: mockProjects, isLoading: false });
        } catch (error) {
          set({ error: 'Failed to fetch projects', isLoading: false });
        }
      },

      // Create new project
      createProject: async (projectData) => {
        set({ isLoading: true, error: null });

        try {
          await new Promise(resolve => setTimeout(resolve, 400));

          const newProject: Project = {
            ...projectData,
            id: Date.now(),
            segmentCount: 0,
            totalDuration: 0,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };

          set(state => ({
            projects: [...state.projects, newProject],
            isLoading: false,
          }));

          return newProject;
        } catch (error) {
          set({ error: 'Failed to create project', isLoading: false });
          throw error;
        }
      },

      // Update project
      updateProject: async (id, updates) => {
        set({ isLoading: true, error: null });

        try {
          await new Promise(resolve => setTimeout(resolve, 300));

          let updatedProject: Project | null = null;

          set(state => ({
            projects: state.projects.map(p => {
              if (p.id === id) {
                updatedProject = {
                  ...p,
                  ...updates,
                  updatedAt: new Date().toISOString(),
                };
                return updatedProject;
              }
              return p;
            }),
            selectedProject: state.selectedProject?.id === id && updatedProject 
              ? updatedProject 
              : state.selectedProject,
            isLoading: false,
          }));

          return updatedProject;
        } catch (error) {
          set({ error: 'Failed to update project', isLoading: false });
          return null;
        }
      },

      // Delete project
      deleteProject: async (id) => {
        set({ isLoading: true, error: null });

        try {
          await new Promise(resolve => setTimeout(resolve, 300));

          set(state => ({
            projects: state.projects.filter(p => p.id !== id),
            generations: state.generations.filter(g => g.projectId !== id),
            selectedProject: state.selectedProject?.id === id ? null : state.selectedProject,
            isLoading: false,
          }));

          return true;
        } catch (error) {
          set({ error: 'Failed to delete project', isLoading: false });
          return false;
        }
      },

      // Get project by ID
      getProjectById: (id) => {
        return get().projects.find(p => p.id === id);
      },

      // Get generations for a project
      getProjectGenerations: (projectId) => {
        return get()
          .generations
          .filter(g => g.projectId === projectId)
          .sort((a, b) => a.segmentOrder - b.segmentOrder);
      },

      // Set selected project
      setSelectedProject: (project) => {
        set({ selectedProject: project });
      },

      // Add generation to project
      addGenerationToProject: (generation) => {
        set(state => {
          const newGenerations = [...state.generations, generation];
          
          // Update project stats
          const projectGenerations = newGenerations.filter(g => g.projectId === generation.projectId);
          const totalDuration = projectGenerations.reduce((sum, g) => sum + (g.durationSeconds || 0), 0);
          
          return {
            generations: newGenerations,
            projects: state.projects.map(p => 
              p.id === generation.projectId 
                ? { ...p, segmentCount: projectGenerations.length, totalDuration }
                : p
            ),
          };
        });
      },

      // Remove generation from project
      removeGenerationFromProject: (generationId) => {
        const generation = get().generations.find(g => g.id === generationId);
        if (!generation) return;

        set(state => {
          const newGenerations = state.generations.filter(g => g.id !== generationId);
          
          if (generation.projectId) {
            const projectGenerations = newGenerations.filter(g => g.projectId === generation.projectId);
            const totalDuration = projectGenerations.reduce((sum, g) => sum + (g.durationSeconds || 0), 0);
            
            return {
              generations: newGenerations,
              projects: state.projects.map(p => 
                p.id === generation.projectId 
                  ? { ...p, segmentCount: projectGenerations.length, totalDuration }
                  : p
              ),
            };
          }

          return { generations: newGenerations };
        });
      },

      // Reorder generations in a project
      reorderGenerations: (projectId, generationIds) => {
        set(state => ({
          generations: state.generations.map(g => {
            if (g.projectId === projectId) {
              const newOrder = generationIds.indexOf(g.id);
              return newOrder >= 0 ? { ...g, segmentOrder: newOrder } : g;
            }
            return g;
          }),
        }));
      },
    }),
    {
      name: 'fishvoice-projects',
      partialize: (state) => ({
        projects: state.projects,
        generations: state.generations,
      }),
    }
  )
);
