import {useEffect, useState} from "react";
import { useGameStore } from "./useGameStore";

export default function App() {

  const {
    gameState, syncStatus, token, username,
    writeCodeManually, runGameTick, buyScript, buyDev, buySeniorDev, buyLeadDev, buyAutoRefactor, refactorCode, logoutUser,
    loadFromCloud, saveToCloud, registerUser, loginUser,
    getScriptCost, getDevCost, getSeniorDevCost, getLeadDevCost, getAutoRefactorCost, getPassiveIncome, getEfficiency, getRefactorCost, formatNumber, getDebtDelta
  } = useGameStore();

  const { linesOfCode, techDebt, assets } = gameState;
  const { scripts, devs, seniorDevs, leadDevs, autoRefactors } = assets;

  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [formUser, setFormUser] = useState("");
  const [formPass, setFormPass] = useState("");

  const netDebtSec = getDebtDelta();

  // 1. Initial Launch Engine Mounting Hook
  useEffect(() => {
    if (token) loadFromCloud();
  }, [token, loadFromCloud]);

  useEffect(() => {
    let tickCounter = 0;
    const gameLoop = setInterval(() => {
      runGameTick();
      if (token) {
        tickCounter++;
        if (tickCounter >= 600) {
          saveToCloud();
          tickCounter = 0;
        }
      }
    }, 100);

    return () => clearInterval(gameLoop);
  }, [runGameTick]);

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    if (!formUser || !formPass) return;

    if (isRegisterMode) {
      const result = await registerUser(formUser, formPass);
      if (result.success) setIsRegisterMode(false);
    } else {
      await loginUser(formUser, formPass);
    }
    setFormUser("");
    setFormPass("");
  };

  if (!token) {
    // --- AUTHENTICATION FORM ---
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-center p-6 font-sans">
        <div className="w-full max-w-md bg-slate-900 border border-slate-800 p-8 rounded-2xl shadow-2xl">
          <h1 className="text-3xl font-extrabold text-emerald-400 text-center mb-2 tracking-tight">
            Tech Debt Simulator
          </h1>
          <p className="text-xs text-slate-400 text-center uppercase tracking-widest mb-8">
            {isRegisterMode ? "Create Studio Identity" : "Access Control Node"}
          </p>

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            <div>
              <label className="block text-xs uppercase tracking-wider font-semibold text-slate-400 mb-2">Username</label>
              <input
                type="text" value={formUser} onChange={(e) => setFormUser(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-4 py-3 text-sm focus:outline-none transition-all text-white"
                placeholder="developer_name"
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-wider font-semibold text-slate-400 mb-2">Password</label>
              <input 
                type="password" value={formPass} onChange={(e) => setFormPass(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-4 py-3 text-sm focus:outline-none transition-all text-white"
                placeholder="••••••••"
              />
            </div>
            <button type="submit" className="w-full py-3 bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-bold text-sm rounded-xl cursor-pointer shadow-lg hover:from-emerald-400 hover:to-teal-500 transition-all">
              {isRegisterMode ? "Complete Registration" : "Establish Secure Session"}
            </button>
          </form>

          <div className="mt-6 text-center">
            <button onClick={() => setIsRegisterMode(!isRegisterMode)} className="text-xs text-slate-400 hover:text-emerald-400 transition-colors cursor-pointer underline">
              {isRegisterMode ? "Already have an account? Log in" : "Need an account? Register here"}
            </button>
          </div>
          <div className="mt-6 border-t border-slate-800 pt-4 text-center text-xs font-mono text-cyan-400">
            System status: {syncStatus}
          </div>
        </div>
      </div>
    );
  }

  const efficiencyPct = Math.floor(getEfficiency() * 100);
  const formattedDebt = techDebt.toFixed(1);

  // --------------------------------------------------
  // Tailwind UI Rendering
  // --------------------------------------------------
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-center p-6 font-sans">
      
      {/* SYSTEM META DASHBOARD ROW */}
      <div className="w-full max-w-4xl flex justify-between items-center mb-6 bg-slate-900 border border-slate-800 px-6 py-3 rounded-2xl shadow-md text-xs font-mono">
        <div className="flex items-center gap-3">
          <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
          Console Session: <span className="text-emerald-400 font-bold">{username}</span>
        </div>
        <div className="text-slate-400 hidden sm:block">Status: <span className="text-cyan-400">{syncStatus}</span></div>
        <button onClick={logoutUser} className="text-rose-400 hover:text-rose-300 transition-colors font-bold cursor-pointer uppercase tracking-wider text-[10px]">
          Disconnect ✖
        </button>
      </div>

      {/* SYSTEM INTEGRITY STATUS PANEL */}
      <section className="w-full max-w-4xl bg-slate-900 border border-slate-800 p-5 rounded-2xl mb-8 shadow-xl grid grid-cols-1 sm:grid-cols-3 gap-6 items-center">
        <div>
          <div className="text-xs font-semibold uppercase text-slate-400 tracking-wider mb-1">System Efficiency</div>
          <div className={`text-3xl font-mono font-bold ${efficiencyPct > 70 ? 'text-emerald-400' : efficiencyPct > 40 ? 'text-amber-400' : 'text-rose-500'}`}>
            {efficiencyPct}%
          </div>
        </div>
        <div className="sm:col-span-2">
          <div className="flex justify-between text-xs font-semibold uppercase text-slate-400 tracking-wider mb-2">
            <span>Repository Tech Debt</span>
            <span>{formattedDebt} / 100.0</span>
          </div>
          <div className="w-full bg-slate-950 h-4 rounded-full overflow-hidden border border-slate-800 p-[2px]">
            <div 
              className={`h-full rounded-full transition-all duration-300 ${techDebt > 70 ? 'bg-gradient-to-r from-orange-500 to-rose-600' : 'bg-gradient-to-r from-emerald-500 to-amber-500'}`}
              style={{ width: `${techDebt}%` }}
            />
          </div>
          <div className="mt-2 text-right text-[11px] font-mono">
            Stability Trend:{" "}
            <span className={netDebtSec > 0 ? "text-rose-400 font-bold" : netDebtSec < 0 ? "text-cyan-400 font-bold" : "text-slate-400" }>
              {netDebtSec > 0 ? `+${netDebtSec.toFixed(2)}% debt/sec` : `${netDebtSec.toFixed(2)}% debt/sec`}
            </span>
          </div>
        </div>
      </section>

      <main className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
        {/* Production Column */}
        <section className="space-y-4">
          <div className="bg-slate-900 border border-slate-800 p-8 rounded-2xl shadow-xl flex flex-col items-center text-center">
            <span className="text-xs font-semibold bg-emerald-500/10 text-emerald-400 px-3 py-1 rounded-full mb-6">Production Output</span>
            <div className="text-5xl font-mono font-bold text-white mb-2 select-none">{formatNumber(linesOfCode)}</div>
            <p className="text-slate-400 text-sm mb-6">Lines of Code Written</p>
            <div className="text-sm text-slate-400 mb-8 font-medium">
              Generating <span className="text-emerald-400 font-bold">{formatNumber(getPassiveIncome())}</span> LoC / sec
            </div>
            <button onClick={writeCodeManually} className="w-full py-5 bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-bold text-lg rounded-xl shadow-lg hover:from-emerald-400 hover:to-teal-500 active:scale-[0.98] transition-all cursor-pointer mb-2">
              💻 Write 1 Line of Code
            </button>
          </div>
          <button onClick={saveToCloud} className="w-full py-3 bg-slate-900 border border-slate-800 hover:border-cyan-800 text-cyan-400 hover:text-cyan-300 hover:bg-cyan-950/20 rounded-xl text-sm font-bold transition-all cursor-pointer flex items-center justify-center gap-2">
            ☁️ Save Progress to Relational Account
          </button>
        </section>

        {/* Upgrades Operations Column */}
        <section className="space-y-4">
          <h2 className="text-xl font-bold text-slate-200 tracking-wide px-1">Operations Matrix</h2>

          {/* Refactor Action Module */}
          <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex items-center justify-between">
            <div>
              <h3 className="font-bold text-rose-400 text-base">Run Code Refactor</h3>
              <p className="text-xs text-slate-400">Flushes repository technical debt to 0%</p>
            </div>
            <button onClick={refactorCode} disabled={linesOfCode < getRefactorCost() || techDebt === 0} className={`px-5 py-3 rounded-lg font-bold text-sm transition-all cursor-pointer ${linesOfCode >= getRefactorCost() && techDebt > 0 ? "bg-rose-950/60 border border-rose-800 text-rose-300 hover:bg-rose-600 hover:text-white" : "bg-slate-950 text-slate-600 border border-transparent cursor-not-allowed"}`}>
              Cost: {formatNumber(getRefactorCost())}
            </button>
          </div>

          {/* Asset 1: Bash Scripts */}
          <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex items-center justify-between">
            <div>
              <h3 className="font-bold text-white text-base">Bash Scripts</h3>
              <p className="text-xs text-slate-400">Generates +1 base LoC/sec</p>
              <p className="text-xs text-slate-500 mt-1 font-semibold">Owned: {scripts}</p>
            </div>
            <button onClick={buyScript} disabled={linesOfCode < getScriptCost()} className={`px-5 py-3 rounded-lg font-bold text-sm transition-all cursor-pointer ${linesOfCode >= getScriptCost() ? "bg-slate-800 text-emerald-400 hover:bg-emerald-500 hover:text-white" : "bg-slate-950 text-slate-600 cursor-not-allowed"}`}>
              Cost: {formatNumber(getScriptCost())}
            </button>
          </div>

          {/* Asset 2: Junior Dev Bots */}
          <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex items-center justify-between">
            <div>
              <h3 className="font-bold text-white text-base">Junior Dev Bots</h3>
              <p className="text-xs text-slate-400">Generates +8 base LoC/sec</p>
              <p className="text-xs text-slate-500 mt-1 font-semibold">Owned: {devs}</p>
            </div>
            <button onClick={buyDev} disabled={linesOfCode < getDevCost()} className={`px-5 py-3 rounded-lg font-bold text-sm transition-all cursor-pointer ${linesOfCode >= getDevCost() ? "bg-slate-800 text-emerald-400 hover:bg-emerald-500 hover:text-white" : "bg-slate-950 text-slate-600 cursor-not-allowed"}`}>
              Cost: {formatNumber(getDevCost())}
            </button>
          </div>

          {/* NEW Asset 3: Senior AI Dev Upgrade */}
          <div className="bg-slate-900 border border-purple-900/50 p-4 rounded-xl flex items-center justify-between shadow-lg shadow-purple-950/20">
            <div>
              <h3 className="font-bold text-purple-400 text-base">Senior AI Devs</h3>
              <p className="text-xs text-slate-400">Yields +40 LoC/sec & dampens Junior Dev debt by 15%</p>
              <p className="text-xs text-purple-500 mt-1 font-semibold">Owned: {seniorDevs}</p>
            </div>
            <button 
              onClick={buySeniorDev} 
              disabled={linesOfCode < getSeniorDevCost()} 
              className={`px-5 py-3 rounded-lg font-bold text-sm transition-all cursor-pointer ${linesOfCode >= getSeniorDevCost() ? "bg-purple-900/40 border border-purple-700 text-purple-300 hover:bg-purple-600 hover:text-white shadow-md" : "bg-slate-950 text-slate-600 cursor-not-allowed"}`}
            >
              Cost: {formatNumber(getSeniorDevCost())} 
            </button>
          </div>

          <div className="bg-slate-900 border border-green-900/50 p-4 rounded-xl flex items-center justify-between shadow-lg shadow-green-950/20">
            <div>
              <h3 className="font-bold text-green-400 text-base">Lead AI Devs</h3>
              <p className="text-xs text-slate-400">Yields +120 LoC/sec & passively flushes out -0.15% tec debt/sec</p>
              <p className="text-xs text-green-500 mt-1 font-semibold">Promoted: {leadDevs}</p>
            </div>
            <button
              onClick={buyLeadDev}
              disabled={linesOfCode < getLeadDevCost() }
              className={`px-5 py-3 rounded-lg font-bold text-sm transition-all cursor-pointer ${linesOfCode >= getLeadDevCost() ? "bg-green-900/40 border border-green-700 text-green-300 hover:bg-green-600 hover:text-white shadow-md" : "bg-slate-950 text-slate-600 cursor-not-allowed"}`}
            >
              Cost: {formatNumber(getLeadDevCost())}
            </button>
          </div>

          <div className="bg-slate-900 border border-cyan-950 p-4 rounded-xl flex items-center justify-between shadow-lg">
            <div>
              <h3 className="font-bold text-cyan-400 text-base">Auto-Refactor Cores</h3>
              <p className="text-xs text-slate-400">Passively flushes out -0.15% tech debt/sec</p>
              <p className="text-xs text-cyan-500 mt-1 font-semibold">Online: {autoRefactors}</p>
            </div>
            <button
              onClick={buyAutoRefactor}
              disabled={linesOfCode < getAutoRefactorCost()}
              className={`px-5 py-3 rounded-lg font-bold text-sm transition-all cursor-pointer ${linesOfCode >= getAutoRefactorCost() ? "bg-cyan-950/60 border border-cyan-700 text-cyan-300 hover:bg-cyan-600 hover:text-white" : "bg-slate-950 text-slate-600 cursor-not-allowed"}`}
            >
            Cost: {formatNumber(getAutoRefactorCost())}
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}