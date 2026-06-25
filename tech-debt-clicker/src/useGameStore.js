import { create } from "zustand";

const BACKEND_URL = "http://localhost:3001/api";

export const useGameStore = create((set, get) => ({
  // --- 1. DATA STATE ---
  linesOfCode: 0,
  scripts: 0,
  devs: 0,
  seniorDevs: 0,
  autoRefactors: 0,
  techDebt: 0,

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
  getScriptCost: () => Math.floor(15 * Math.pow(1.15, get().scripts)),
  getDevCost: () => Math.floor(100 * Math.pow(1.15, get().devs)),
  getSeniorDevCost: () => Math.floor(1000 * Math.pow(1.30, get().seniorDevs)),
  getAutoRefactorCost: () => Math.floor(500 * Math.pow(1.45, get().autoRefactors)),
  getEfficiency: () => Math.max(0.1, 1 - (get().techDebt * 0.009)),
  getRawPassiveIncome: () => (get().scripts * 1) + (get().devs * 8) + (get().seniorDevs * 40),
  getPassiveIncome: () => (get().getRawPassiveIncome() * get().getEfficiency()),
  getRefactorCost: () => Math.floor(50 + (get().techDebt * 2)),

  getDebtDelta: () => {
    const juniorDebtBase = get().devs * 0.10;
    const juniorDebtDampened = juniorDebtBase * Math.pow(0.85, get().seniorDevs);
    const positiveGrowth = (get().scripts * 0.01) + juniorDebtDampened;

    const negativeReduction = get().autoRefactors * 0.15 + get().seniorDevs * 0.15;
    return positiveGrowth - negativeReduction;
  },

  // --- 3. SECURITY & AUTH ACTIONS ---
  registerUser: async (username, password) => {
    set({ syncStatus: "Registering Account..." });
    try {
      const response = await fetch(`${BACKEND_URL}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Registration failed");

      set({ syncStatus: "Registration successful. Please log in." });
      return { success: true };
    } catch (error) {
      set({ syncStatus: error.message });
      return { success: false, error: error.message };
    }
  },

  loginUser: async (username, password) => {
    set({ syncStatus: "Authenticating..." });
    try {
      const response = await fetch(`${BACKEND_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Login failed");
      
      localStorage.setItem("auth_token", data.token);
      localStorage.setItem("auth_username", data.username);

      set({
        token: data.token,
        username: data.username,
        syncStatus: "Login successful!"
      });

      await get().loadFromCloud();
      return { success: true };
    } catch (error) {
      set({ syncStatus: error.message });
      return { success: false, error: error.message };
    }
  },

  logoutUser: () => {
    localStorage.clear();
    set({
      linesOfCode: 0,
      scripts: 0,
      devs: 0,
      seniorDevs: 0,
      techDebt: 0,
      token: null,
      username: null,
      syncStatus: "Logged out safely."
    });
  },

  // --- 4. CLOUD SYNC ACTIONS ---
  saveToCloud: async () => {
    const { token, linesOfCode, scripts, devs, seniorDevs, autoRefactors, techDebt } = get();
    if (!token) return set({ syncStatus: "Cannot save: Unauthenticated" });

    try {
      const response = await fetch(`${BACKEND_URL}/save`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({ linesOfCode, scripts, devs, seniorDevs, autoRefactors, techDebt }),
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
        linesOfCode: data.linesOfCode || 0,
        scripts: data.scripts || 0,
        devs: data.devs || 0,
        seniorDevs: data.seniorDevs || 0,
        autoRefactors: data.autoRefactors || 0, // <-- Load State
        techDebt: data.techDebt || 0,
        syncStatus: `Profile loaded: ${get().username}`
      });
    } catch (error) {
      set({ syncStatus: "Error syncing user profile grid." });
    }
  },

  // ---  ENGINE CORE MUTATORS ---
  writeCodeManually: () => set((state) => ({ linesOfCode: state.linesOfCode + 1 })),

  runGameTick: () => set((state) => {
    if (!state.token) return {};
    const incomePerTick = get().getPassiveIncome() / 10;
    const newCount = state.linesOfCode + incomePerTick;

    const netDebtChangePerTick = get().getDebtDelta() / 10;

    const nextDebt = Math.max(0, Math.min(100, state.techDebt + netDebtChangePerTick));
    
    return { linesOfCode: newCount, techDebt: nextDebt };
  }),

  buyScript: () => {
    const cost = get().getScriptCost();
    if (get().linesOfCode >= cost) {
      set((state) => ({ linesOfCode: state.linesOfCode - cost, scripts: state.scripts + 1 }));
    }
  },

  buyDev: () => {
    const cost = get().getDevCost();
    if (get().linesOfCode >= cost) {
      set((state) => ({ linesOfCode: state.linesOfCode - cost, devs: state.devs + 1 }));
    }
  },

  buySeniorDev: () => {
    const cost = get().getSeniorDevCost();
    if (get().linesOfCode >= cost && get().devs >= 1) {
      set((state) => ({
        linesOfCode: state.linesOfCode - cost,
        devs: state.devs - 1,
        seniorDevs: state.seniorDevs + 1
      }));
    }
  },

  buyAutoRefactor: () => {
    const cost = get().getAutoRefactorCost();
    if (get().linesOfCode >= cost) {
      set((state) => ({
        linesOfCode: state.linesOfCode - cost,
        autoRefactors: state.autoRefactors + 1
      }));
    }
  },

  refactorCode: () => {
    const cost = get().getRefactorCost();
    if (get().linesOfCode >= cost && get().techDebt > 0) {
      set((state) => ({ linesOfCode: state.linesOfCode - cost, techDebt: 0 }));
    }
  },

}));