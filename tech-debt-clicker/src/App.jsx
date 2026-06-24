import {useEffect} from "react";
import { useGameStore } from "./useGameStore";

export default function App() {

  const {
    linesOfCode, scripts, devs, techDebt, syncStatus,
    writeCodeManually, runGameTick, buyScript, buyDev, refactorCode, purgeSave,
    saveToCloud, loadFromCloud,
    getScriptCost, getDevCost, getPassiveIncome, getEfficiency, getRefactorCost
  } = useGameStore();

  // 1. Initial Launch Engine Mounting Hook
  useEffect(() => {
    loadFromCloud();
  }, [loadFromCloud]);

  useEffect(() => {
    const gameLoop = setInterval(() => {
      runGameTick();
    }, 1000);

    return () => clearInterval(gameLoop);
  }, [runGameTick]);

  const efficiencyPct = Math.floor(getEfficiency() * 100);
  const formattedDebt = techDebt.toFixed(1);

  // --------------------------------------------------
  // Tailwind UI Rendering
  // --------------------------------------------------
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-center p-6 font-sans">
      
      {/* GLOBAL NETWORK CONNECTION HEADER BAR */}
      <div className="mb-6 bg-slate-900 border border-slate-800 px-4 py-2 rounded-full text-xs font-mono flex items-center gap-3 shadow-md">
        <span className="flex h-2 w-2 relative">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-500"></span>
        </span>
        Network State: <span className="text-cyan-400 font-bold">{syncStatus}</span>
      </div>

      <header className="text-center mb-8">
        <h1 className="text-4xl font-extrabold tracking-tight text-emerald-400 mb-2">
          Tech Debt Simulator
        </h1>
        <p className="text-sm text-slate-400 uppercase tracking-widest">Full-Stack Cloud Architecture</p>
      </header>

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
        </div>
      </section>

      <main className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
        {/* Production Dashboard */}
        <section className="space-y-4">
          <div className="bg-slate-900 border border-slate-800 p-8 rounded-2xl shadow-xl flex flex-col items-center text-center">
            <span className="text-xs font-semibold bg-emerald-500/10 text-emerald-400 px-3 py-1 rounded-full mb-6">
              Production Output
            </span>
            <div className="text-5xl font-mono font-bold text-white mb-2 select-none">
              {linesOfCode.toLocaleString()}
            </div>
            <p className="text-slate-400 text-sm mb-6">Lines of Code Written</p>
            <div className="text-sm text-slate-400 mb-8 font-medium">
              Generating <span className="text-emerald-400 font-bold">{getPassiveIncome()}</span> LoC / sec
            </div>
            <button
              onClick={writeCodeManually}
              className="w-full py-5 bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-bold text-lg rounded-xl shadow-lg hover:from-emerald-400 hover:to-teal-500 active:scale-[0.98] transition-all cursor-pointer mb-3"
            >
              💻 Write 1 Line of Code
            </button>
          </div>

          {/* CLOUD SAVE SYSTEM OPERATION COMPONENT */}
          <button
            onClick={saveToCloud}
            className="w-full py-3 bg-slate-900 border border-slate-800 hover:border-cyan-800 text-cyan-400 hover:text-cyan-300 hover:bg-cyan-950/20 rounded-xl text-sm font-bold transition-all cursor-pointer flex items-center justify-center gap-2"
          >
            ☁️ Back Up Current Session to Server Cloud
          </button>
        </section>

        {/* Upgrades Column */}
        <section className="space-y-4">
          <h2 className="text-xl font-bold text-slate-200 tracking-wide px-1">Operations Matrix</h2>

          {/* Refactor Module */}
          <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex items-center justify-between">
            <div>
              <h3 className="font-bold text-rose-400 text-base">Run Code Refactor</h3>
              <p className="text-xs text-slate-400">Flushes technical debt to 0%</p>
            </div>
            <button
              onClick={refactorCode}
              disabled={linesOfCode < getRefactorCost() || techDebt === 0}
              className={`px-5 py-3 rounded-lg font-bold text-sm transition-all cursor-pointer ${
                linesOfCode >= getRefactorCost() && techDebt > 0
                  ? "bg-rose-950/60 border border-rose-800 text-rose-300 hover:bg-rose-600 hover:text-white"
                  : "bg-slate-950 text-slate-600 border border-transparent cursor-not-allowed"
              }`}
            >
              Cost: {getRefactorCost()}
            </button>
          </div>

          {/* Bash Scripts */}
          <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex items-center justify-between">
            <div>
              <h3 className="font-bold text-white text-base">Bash Scripts</h3>
              <p className="text-xs text-slate-400">Generates +1 base LoC/sec</p>
              <p className="text-xs text-slate-500 mt-1 font-semibold">Owned: {scripts}</p>
            </div>
            <button
              onClick={buyScript}
              disabled={linesOfCode < getScriptCost()}
              className={`px-5 py-3 rounded-lg font-bold text-sm transition-all cursor-pointer ${
                linesOfCode >= getScriptCost()
                  ? "bg-slate-800 text-emerald-400 hover:bg-emerald-500 hover:text-white"
                  : "bg-slate-950 text-slate-600 cursor-not-allowed"
              }`}
            >
              Cost: {getScriptCost()}
            </button>
          </div>

          {/* Junior Dev Bots */}
          <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex items-center justify-between">
            <div>
              <h3 className="font-bold text-white text-base">Junior Dev Bots</h3>
              <p className="text-xs text-slate-400">Generates +8 base LoC/sec</p>
              <p className="text-xs text-slate-500 mt-1 font-semibold">Owned: {devs}</p>
            </div>
            <button
              onClick={buyDev}
              disabled={linesOfCode < getDevCost()}
              className={`px-5 py-3 rounded-lg font-bold text-sm transition-all cursor-pointer ${
                linesOfCode >= getDevCost()
                  ? "bg-slate-800 text-emerald-400 hover:bg-emerald-500 hover:text-white"
                  : "bg-slate-950 text-slate-600 cursor-not-allowed"
              }`}
            >
              Cost: {getDevCost()}
            </button>
          </div>
        </section>
      </main>

      <footer className="mt-12">
        <button onClick={purgeSave} className="text-xs font-semibold text-slate-600 hover:text-rose-400 transition-colors cursor-pointer tracking-wider uppercase">
          ☢️ Purge Simulation Data
        </button>
      </footer>
    </div>
  );

}