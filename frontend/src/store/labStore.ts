import { create } from 'zustand'
import type { Scenario, LabSession, EvalResult } from '../api/client'
interface LabStore {
  activeScenario: any; setActiveScenario: (s: any) => void
  session: LabSession|null; setSession: (s: LabSession|null) => void
  serviceStatuses: Record<string,string>; setServiceStatuses: (s: Record<string,string>) => void
  evalResult: EvalResult|null; setEvalResult: (r: EvalResult|null) => void
  isStartingLab: boolean; setIsStartingLab: (v: boolean) => void
  isChecking: boolean; setIsChecking: (v: boolean) => void
  hintsRevealed: number; revealHint: () => void; resetHints: () => void
}
export const useLabStore = create<LabStore>((set) => ({
  activeScenario: null, setActiveScenario: (s) => set({ activeScenario: s, evalResult: null, hintsRevealed: 0 }),
  session: null, setSession: (s) => set({ session: s }),
  serviceStatuses: {}, setServiceStatuses: (s) => set({ serviceStatuses: s }),
  evalResult: null, setEvalResult: (r) => set({ evalResult: r }),
  isStartingLab: false, setIsStartingLab: (v) => set({ isStartingLab: v }),
  isChecking: false, setIsChecking: (v) => set({ isChecking: v }),
  hintsRevealed: 0,
  revealHint: () => set((state) => ({ hintsRevealed: state.hintsRevealed + 1 })),
  resetHints: () => set({ hintsRevealed: 0 }),
}))
