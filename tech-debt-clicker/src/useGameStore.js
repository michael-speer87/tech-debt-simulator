import { create } from "zustand";

const BACKEND_URL = "http://localhost:3001/api";

export const useGameStore = create((set, get) => ({
  // --- 1. DATA STATE ---
  gameState: {
    linesOfCode: 0,
    techDebt: 0,
    assets: {
      scripts: 0,
      devs: 0,
      seniorDevs: 0,
      leadDevs: 0,
      autoRefactors: 0,
    }  
  },

  token: localStorage.getItem("auth_token") || null,
  username: localStorage.getItem("auth_username") || null,
  syncStatus: localStorage.getItem("auth_token") ? "Ready to load profile" : "Authentication Required",

  // Formatting Tool
  formatNumber: (num) => {
    if (num === undefined || num === null || isNaN(num)) return "0";
    if (num < 1000000) return Math.floor(num).toLocaleString();
    return num.toExponential(2).replace("e+", "e");
  },

  // --- 2. CALCULATIONS (GETTERS) ---
  getScriptCost: () => Math.floor(15 * Math.pow(1.15, get().gameState.assets.scripts)),
  getDevCost: () => Math.floor(150 * Math.pow(1.14, get().gameState.assets.devs)),
  getSeniorDevCost: () => Math.floor(1200 * Math.pow(1.18, get().gameState.assets.seniorDevs)),
  getLeadDevCost: () => Math.floor(7500 * Math.pow(1.22, get().gameState.assets.leadDevs)),
  getAutoRefactorCost: () => Math.floor(4000 * Math.pow(1.30, get().gameState.assets.autoRefactors)),
  getEfficiency: () => Math.max(0.1, 1 - (get().gameState.techDebt * 0.009)),
  getRawPassiveIncome: () => {
    const { scripts, devs, seniorDevs, leadDevs } = get().gameState.assets;
    return (scripts * 1) + (devs * 8) + (seniorDevs * 40) + (leadDevs * 120);
  },
  getPassiveIncome: () => (get().getRawPassiveIncome() * get().getEfficiency()),
  getRefactorCost: () => Math.floor(50 + (get().gameState.techDebt * 2)),

  getDebtDelta: () => {
    const { scripts, devs, seniorDevs, leadDevs, autoRefactors } = get().gameState.assets;
    const juniorDebtBase = devs * 0.30;
    const juniorDebtDampened = juniorDebtBase * Math.pow(0.85, seniorDevs);
    const positiveGrowth = (scripts * 0.03) + juniorDebtDampened;
    const negativeReduction = (autoRefactors * 0.15) + (leadDevs * 0.15);
    return positiveGrowth - negativeReduction;
  },

  // --- 3. SECURITY & AUTH ACTIONS ---
  registerUser: async (username, password) => {
    try {
      const response = await fetch(`${BACKEND_URL}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      if (!response.ok) throw new Error();
      set({ syncStatus: "Account active. Please sign in." });
      return { success: true };
    } catch { return { success: false }; }
  },

  loginUser: async (username, password) => {
    try {
      const response = await fetch(`${BACKEND_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error();
      localStorage.setItem("auth_token", data.token);
      localStorage.setItem("auth_username", data.username);
      set({ token: data.token, username: data.username });
      await get().loadFromCloud();
      return { success: true };
    } catch { return { success: false }; }
  },

  logoutUser: () => {
    localStorage.clear();
    set({
      gameState: { linesOfCode: 0, techDebt: 0, assets: { 
        scripts: 0, devs: 0, seniorDevs: 0, leadDevs: 0, autoRefactors: 0 
      } },
      token: null, username: null, syncStatus: "Session disconnected."
    });
  },

  // --- 4. CLOUD SYNC ACTIONS ---
  saveToCloud: async () => {
    const { token, gameState } = get();
    if (!token) return set({ syncStatus: "Cannot save: Unauthenticated" });

    try {
      const response = await fetch(`${BACKEND_URL}/save`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({ gameState }),
      });

      if (response.ok) {
        set({ syncStatus: "Profile saved successfully!" });
      } else {
        set({ syncStatus: "Session expired. Please log in again." });
      }
    } catch (error) {
      set({ syncStatus: "Network error saving progress." });
    }
  },

  loadFromCloud: async () => {
    const { token } = get();
    if (!token) return;

    set({ syncStatus: "Fetching profile data..." });
    try {
      const response = await fetch(`${BACKEND_URL}/load`, {
        headers: { "Authorization": `Bearer ${token}` }
      });
      if (!response.ok) throw new Error("Could not retrieve cloud data");

      const data = await response.json();
      set({
        gameState: {
          linesOfCode: data.linesOfCode || 0,
          techDebt: data.techDebt || 0,
          assets: { ...get().gameState.assets, ...data.assets }
        },
        syncStatus: `Profile loaded: ${get().username}`
      });
    } catch (error) {
      set({ syncStatus: "Error syncing user profile grid." });
    }
  },

  // ---  ENGINE CORE MUTATORS ---
  writeCodeManually: () => set((state) => ({ 
    gameState: { ...state.gameState, linesOfCode: state.gameState.linesOfCode + 1 }
   })),

  runGameTick: () => set((state) => {
    if (!state.token) return {};
    const incomePerTick = get().getPassiveIncome() / 10;
    const netDebtChangePerTick = get().getDebtDelta() / 10;

    return {
      gameState: {
        ...state.gameState,
        linesOfCode: state.gameState.linesOfCode + incomePerTick,
        techDebt: Math.max(0, Math.min(100, state.gameState.techDebt + netDebtChangePerTick))
      }
    };
  }),

  buyScript: () => {
    const cost = get().getScriptCost();
    if (get().gameState.linesOfCode >= cost) {
      set((state) => ({
        gameState: {
          ...state.gameState,
          linesOfCode: state.gameState.linesOfCode - cost,
          assets: { ...state.gameState.assets, scripts: state.gameState.assets.scripts + 1 }
        }
      }));
    }
  },

  buyDev: () => {
    const cost = get().getDevCost();
    if (get().gameState.linesOfCode >= cost) {
      set((state) => ({
        gameState: {
          ...state.gameState,
          linesOfCode: state.gameState.linesOfCode - cost,
          assets: { ...state.gameState.assets, devs: state.gameState.assets.devs + 1 }
        }
      }));
    }
  },

  buySeniorDev: () => {
    const cost = get().getSeniorDevCost();
    const { linesOfCode, assets } = get().gameState;
    if (linesOfCode >= cost && assets.devs >= 1) {
      set((state) => ({
        gameState: {
          ...state.gameState,
          linesOfCode: state.gameState.linesOfCode - cost,
          assets: {
            ...state.gameState.assets,
            seniorDevs: state.gameState.assets.seniorDevs + 1
          }
        }
      }));
    }
  },

  buyLeadDev: () => {
    const cost = get().getLeadDevCost();
    const { linesOfCode, assets } = get().gameState;
    if (linesOfCode >= cost && assets.seniorDevs >= 1) {
      set((state) => ({
        gameState: {
          ...state.gameState,
          linesOfCode: state.gameState.linesOfCode - cost,
          assets: {
            ...state.gameState.assets,
            leadDevs: state.gameState.leadDevs + 1
          }
        }
      }));
    }
  },

  buyAutoRefactor: () => {
    const cost = get().getAutoRefactorCost();
    if (get().gameState.linesOfCode >= cost) {
      set((state) => ({
        gameState: {
          ...state.gameState,
          linesOfCode: state.gameState.linesOfCode - cost,
          assets: { ...state.gameState.assets, autoRefactors: state.gameState.assets.autoRefactors + 1 }
        }
      }));
    }
  },

  refactorCode: () => {
    const cost = get().getRefactorCost();
    if (get().gameState.linesOfCode >= cost && get().gameState.techDebt > 0) {
      set((state) => ({
        gameState: { ...state.gameState, linesOfCode: state.gameState.linesOfCode - cost, techDebt: 0 }
      }));
    }
  },

}));