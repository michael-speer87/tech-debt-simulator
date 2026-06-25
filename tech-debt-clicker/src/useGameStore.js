import { create } from "zustand";

const BACKEND_URL = "http://localhost:3001/api";

export const useGameStore = create((set, get) => ({
  // --- 1. DATA STATE ---
  linesOfCode: 0,
  scripts: 0,
  devs: 0,
  techDebt: 0,

  token: localStorage.getItem("auth_token") || null,
  username: localStorage.getItem("auth_username") || null,
  syncStatus: localStorage.getItem("auth_token") ? "Ready to load profile" : "Authentication Required",

  // --- 2. CALCULATIONS (GETTERS) ---
  getScriptCost: () => Math.floor(15 * Math.pow(1.15, get().scripts)),
  getDevCost: () => Math.floor(100 * Math.pow(1.15, get().devs)),
  getEfficiency: () => Math.max(0.1, 1 - (get().techDebt * 0.009)),
  getRawPassiveIncome: () => (get().scripts * 1) + (get().devs * 8),
  getPassiveIncome: () => Math.floor(get().getRawPassiveIncome() * get().getEfficiency()),
  getRefactorCost: () => Math.floor(50 + (get().techDebt * 2)),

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
      techDebt: 0,
      token: null,
      username: null,
      syncStatus: "Logged out safely."
    });
  },

  // --- 4. CLOUD SYNC ACTIONS ---
  saveToCloud: async () => {
    const { token, linesOfCode, scripts, devs, techDebt } = get();
    if (!token) return set({ syncStatus: "Cannot save: Unauthenticated" });

    try {
      const response = await fetch(`${BACKEND_URL}/save`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({ linesOfCode, scripts, devs, techDebt }),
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
      const safeLinesOfCode = typeof data.linesOfCode === 'number' && Number.isFinite(data.linesOfCode) ? data.linesOfCode : 0;
      const safeScripts = typeof data.scripts === 'number' && Number.isFinite(data.scripts) ? data.scripts : 0;
      const safeDevs = typeof data.devs === 'number' && Number.isFinite(data.devs) ? data.devs : 0;
      const safeTechDebt = typeof data.techDebt === 'number' && Number.isFinite(data.techDebt) ? data.techDebt : 0;

      set({
        linesOfCode: safeLinesOfCode,
        scripts: safeScripts,
        devs: safeDevs,
        techDebt: safeTechDebt,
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
    const income = get().getPassiveIncome();
    let debtGrowth = (state.scripts * 0.05) + (state.devs * 0.25);
    const nextDebt = Math.min(100, state.techDebt + debtGrowth);
    return { linesOfCode: state.linesOfCode + income, techDebt: nextDebt };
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

  refactorCode: () => {
    const cost = get().getRefactorCost();
    if (get().linesOfCode >= cost && get().techDebt > 0) {
      set((state) => ({ linesOfCode: state.linesOfCode - cost, techDebt: 0 }));
    }
  },

}));