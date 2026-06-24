import { create } from "zustand";

const BACKEND_URL = "http://localhost:3001/api";

export const useGameStore = create((set, get) => ({
  // --- 1. DATA STATE ---
  linesOfCode: parseInt(localStorage.getItem("loc_count"), 10) || 0,
  scripts: parseInt(localStorage.getItem("loc_scripts"), 10) || 0,
  devs: parseInt(localStorage.getItem("loc_devs"), 10) || 0,
  techDebt: parseFloat(localStorage.getItem("loc_debt")) || 0,
  
  // Visual connection trackers
  syncStatus: "Synced", 

  // --- 2. CALCULATIONS (GETTERS) ---
  getScriptCost: () => Math.floor(15 * Math.pow(1.15, get().scripts)),
  getDevCost: () => Math.floor(100 * Math.pow(1.15, get().devs)),
  getEfficiency: () => Math.max(0.1, 1 - (get().techDebt * 0.009)),
  getRawPassiveIncome: () => (get().scripts * 1) + (get().devs * 8),
  getPassiveIncome: () => Math.floor(get().getRawPassiveIncome() * get().getEfficiency()),
  getRefactorCost: () => Math.floor(50 + (get().techDebt * 2)),

  // --- 3. CLOUD NETWORK ACTIONS ---
  saveToCloud: async () => {
    set({ syncStatus: "Saving to Cloud..." });
    const { linesOfCode, scripts, devs, techDebt } = get();
    
    try {
      const response = await fetch(`${BACKEND_URL}/save`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ linesOfCode, scripts, devs, techDebt }),
      });
      
      if (response.ok) {
        set({ syncStatus: "Cloud Save Verified!" });
      } else {
        set({ syncStatus: "Sync Failed (Server Error)" });
      }
    } catch (error) {
      console.error("Network Error on Save:", error);
      set({ syncStatus: "Offline Mode (Server unreachable)" });
    }
  },

  loadFromCloud: async () => {
    set({ syncStatus: "Fetching cloud profile..." });
    try {
      const response = await fetch(`${BACKEND_URL}/load`);
      if (!response.ok) throw new Error("No remote profile found");
      
      const data = await response.json();
      
      // Update store state values with verified cloud data
      set({
        linesOfCode: data.linesOfCode ?? 0,
        scripts: data.scripts ?? 0,
        devs: data.devs ?? 0,
        techDebt: data.techDebt ?? 0,
        syncStatus: "Cloud Profile Loaded!"
      });
    } catch (error) {
      console.log("Initialization fallback: Booting via local backup system.");
      set({ syncStatus: "Using Local Profile" });
    }
  },

  // --- 4. ENGINE CORE MUTATORS ---
  writeCodeManually: () => set((state) => {
    const newCount = state.linesOfCode + 1;
    localStorage.setItem("loc_count", newCount);
    return { linesOfCode: newCount };
  }),

  runGameTick: () => set((state) => {
    const income = get().getPassiveIncome();
    let debtGrowth = (state.scripts * 0.05) + (state.devs * 0.25);
    const nextDebt = Math.min(100, state.techDebt + debtGrowth);
    const newCount = state.linesOfCode + income;

    localStorage.setItem("loc_count", newCount);
    localStorage.setItem("loc_debt", nextDebt.toFixed(2));
    
    return { linesOfCode: newCount, techDebt: nextDebt };
  }),

  buyScript: () => {
    const cost = get().getScriptCost();
    if (get().linesOfCode >= cost) {
      set((state) => {
        const nextLines = state.linesOfCode - cost;
        const nextScripts = state.scripts + 1;
        localStorage.setItem("loc_count", nextLines);
        localStorage.setItem("loc_scripts", nextScripts);
        return { linesOfCode: nextLines, scripts: nextScripts };
      });
    }
  },

  buyDev: () => {
    const cost = get().getDevCost();
    if (get().linesOfCode >= cost) {
      set((state) => {
        const nextLines = state.linesOfCode - cost;
        const nextDevs = state.devs + 1;
        localStorage.setItem("loc_count", nextLines);
        localStorage.setItem("loc_devs", nextDevs);
        return { linesOfCode: nextLines, devs: nextDevs };
      });
    }
  },

  refactorCode: () => {
    const cost = get().getRefactorCost();
    if (get().linesOfCode >= cost && get().techDebt > 0) {
      set((state) => {
        const nextLines = state.linesOfCode - cost;
        localStorage.setItem("loc_count", nextLines);
        localStorage.setItem("loc_debt", 0);
        return { linesOfCode: nextLines, techDebt: 0 };
      });
    }
  },

  purgeSave: () => {
    if (window.confirm("Delete all simulation profile records?")) {
      localStorage.clear();
      set({ linesOfCode: 0, scripts: 0, devs: 0, techDebt: 0, syncStatus: "Profile Cleared" });
    }
  }
}));