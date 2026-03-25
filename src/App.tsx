import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Settings as SettingsIcon, Trophy, Music, Music2, Volume2, VolumeX, Gamepad2, Palette, Users, Cpu, Play, X, History, Zap } from 'lucide-react';
import { SnakeGame } from './components/SnakeGame';
import { MusicPlayer } from './components/MusicPlayer';
import { Difficulty, GameStats, ThemeColor, GameMode } from './types';

const App: React.FC = () => {
  const [gameState, setGameState] = useState<'Menu' | 'Playing'>('Menu');
  const [difficulty, setDifficulty] = useState<Difficulty>('Medium');
  const [theme, setTheme] = useState<ThemeColor>('cyan');
  const [mode, setMode] = useState<GameMode>('Single');
  const [musicEnabled, setMusicEnabled] = useState(true);
  const [showSettings, setShowSettings] = useState(false);
  const [stats, setStats] = useState<GameStats>(() => {
    const saved = localStorage.getItem('snake_stats');
    return saved ? JSON.parse(saved) : { highestScore: 0, lowestScore: 0, history: [] };
  });

  useEffect(() => {
    localStorage.setItem('snake_stats', JSON.stringify(stats));
  }, [stats]);

  const handleGameOver = (score: number) => {
    setStats(prev => ({
      highestScore: Math.max(prev.highestScore, score),
      lowestScore: prev.lowestScore === 0 ? score : Math.min(prev.lowestScore, score),
      history: [{ score, date: new Date().toLocaleString(), mode }, ...prev.history].slice(0, 10)
    }));
  };

  const themeColors: Record<ThemeColor, string> = {
    cyan: 'rgba(34, 211, 238, 1)',
    fuchsia: 'rgba(232, 121, 249, 1)',
    amber: 'rgba(245, 158, 11, 1)',
    emerald: 'rgba(16, 185, 129, 1)',
    violet: 'rgba(139, 92, 246, 1)'
  };

  return (
    <div className="min-h-screen bg-[#050505] text-white font-sans selection:bg-cyan-500/30 overflow-hidden">
      {/* Background Ambience */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-cyan-500/10 blur-[120px] rounded-full animate-pulse" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-fuchsia-500/10 blur-[120px] rounded-full animate-pulse" style={{ animationDelay: '2s' }} />
      </div>

      <MusicPlayer isEnabled={musicEnabled} />

      <div className="relative z-10 max-w-4xl mx-auto px-6 py-8 min-h-screen flex flex-col">
        {/* Header */}
        <header className="flex justify-between items-center mb-12">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-white/5 border border-white/10">
              <Gamepad2 className="text-cyan-400" size={24} />
            </div>
            <h1 className="text-2xl font-mono font-black tracking-tighter uppercase italic">
              Neon<span className="text-cyan-400">Snake</span>
            </h1>
          </div>

          <div className="flex gap-3">
            <button 
              onClick={() => setMusicEnabled(!musicEnabled)}
              className="p-3 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition-all text-white/60 hover:text-white"
            >
              {musicEnabled ? <Volume2 size={20} /> : <VolumeX size={20} />}
            </button>
            <button 
              onClick={() => setShowSettings(true)}
              className="p-3 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition-all text-white/60 hover:text-white"
            >
              <SettingsIcon size={20} />
            </button>
          </div>
        </header>

        <main className="flex-1 flex flex-col items-center justify-center">
          <AnimatePresence mode="wait">
            {gameState === 'Menu' ? (
              <motion.div 
                key="menu"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="w-full max-w-md flex flex-col gap-8"
              >
                <div className="text-center">
                  <motion.h2 
                    animate={{ textShadow: [`0 0 20px ${themeColors[theme]}66`, `0 0 40px ${themeColors[theme]}aa`, `0 0 20px ${themeColors[theme]}66`] }}
                    transition={{ repeat: Infinity, duration: 2 }}
                    className="text-6xl font-mono font-black italic uppercase tracking-tighter mb-2"
                    style={{ color: themeColors[theme] }}
                  >
                    Arcade
                  </motion.h2>
                  <p className="text-white/40 font-mono text-sm uppercase tracking-widest">Select your parameters</p>
                </div>

                <div className="grid grid-cols-1 gap-4">
                  {/* Mode Selection */}
                  <div className="bg-white/5 border border-white/10 p-4 rounded-2xl">
                    <div className="flex items-center gap-2 mb-3 opacity-60">
                      <Users size={14} />
                      <span className="text-[10px] uppercase tracking-widest font-mono">Game Mode</span>
                    </div>
                    <div className="flex gap-2">
                      {(['Single', 'VersusAI'] as GameMode[]).map(m => (
                        <button
                          key={m}
                          onClick={() => setMode(m)}
                          className={`flex-1 py-2 rounded-xl border transition-all font-mono text-xs uppercase tracking-widest ${mode === m ? 'bg-white/10 border-white/40 text-white' : 'bg-transparent border-white/10 text-white/40'}`}
                        >
                          {m === 'VersusAI' ? <div className="flex items-center justify-center gap-2"><Cpu size={12}/> AI</div> : m}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Difficulty Selection */}
                  <div className="bg-white/5 border border-white/10 p-4 rounded-2xl">
                    <div className="flex items-center gap-2 mb-3 opacity-60">
                      <Trophy size={14} />
                      <span className="text-[10px] uppercase tracking-widest font-mono">Difficulty</span>
                    </div>
                    <div className="flex gap-2">
                      {(['Easy', 'Medium', 'Hard'] as Difficulty[]).map(d => (
                        <button
                          key={d}
                          onClick={() => setDifficulty(d)}
                          className={`flex-1 py-2 rounded-xl border transition-all font-mono text-xs uppercase tracking-widest ${difficulty === d ? 'bg-white/10 border-white/40 text-white' : 'bg-transparent border-white/10 text-white/40'}`}
                        >
                          {d}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Theme Selection */}
                  <div className="bg-white/5 border border-white/10 p-4 rounded-2xl">
                    <div className="flex items-center gap-2 mb-3 opacity-60">
                      <Palette size={14} />
                      <span className="text-[10px] uppercase tracking-widest font-mono">Visual Theme</span>
                    </div>
                    <div className="flex gap-3 justify-center">
                      {(['cyan', 'fuchsia', 'amber', 'emerald', 'violet'] as ThemeColor[]).map(c => (
                        <button
                          key={c}
                          onClick={() => setTheme(c)}
                          className={`w-8 h-8 rounded-full border-2 transition-all ${theme === c ? 'scale-125 border-white' : 'border-transparent opacity-40 hover:opacity-100'}`}
                          style={{ backgroundColor: themeColors[c] }}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                <button 
                  onClick={() => setGameState('Playing')}
                  className="group relative w-full py-5 rounded-2xl bg-white text-black font-mono font-black uppercase tracking-[0.2em] overflow-hidden transition-transform active:scale-95"
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-black/5 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
                  <div className="flex items-center justify-center gap-3">
                    <Play size={20} fill="black" />
                    Initialize
                  </div>
                </button>
              </motion.div>
            ) : (
              <motion.div 
                key="game"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="w-full flex flex-col items-center"
              >
                <SnakeGame 
                  difficulty={difficulty} 
                  theme={theme}
                  mode={mode}
                  onGameOver={handleGameOver} 
                  onExit={() => setGameState('Menu')}
                />
                <button 
                  onClick={() => setGameState('Menu')}
                  className="mt-8 text-[10px] uppercase tracking-[0.3em] text-white/20 hover:text-white/60 transition-colors font-mono"
                >
                  Return to Terminal
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </main>

        {/* Footer */}
        <footer className="mt-12 flex justify-between items-center text-[10px] font-mono uppercase tracking-widest text-white/20">
          <div className="flex gap-6">
            <span>Ver 2.5.0</span>
            <span>Status: Operational</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-1.5 h-1.5 rounded-full bg-cyan-500 animate-pulse" />
            <span>Encrypted Connection</span>
          </div>
        </footer>
      </div>

      {/* Settings Modal */}
      <AnimatePresence>
        {showSettings && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/80 backdrop-blur-xl"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              className="w-full max-w-md bg-[#0a0a0a] border border-white/10 rounded-[2rem] p-8"
            >
              <div className="flex justify-between items-center mb-8">
                <h3 className="text-xl font-mono font-bold uppercase tracking-tight">Archives & Config</h3>
                <button onClick={() => setShowSettings(false)} className="text-white/40 hover:text-white">Close</button>
              </div>

              <div className="space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-white/5 p-4 rounded-2xl border border-white/5">
                    <span className="text-[10px] uppercase tracking-widest opacity-40 block mb-1">Peak Score</span>
                    <span className="text-2xl font-mono text-cyan-400">{stats.highestScore}</span>
                  </div>
                  <div className="bg-white/5 p-4 rounded-2xl border border-white/5">
                    <span className="text-[10px] uppercase tracking-widest opacity-40 block mb-1">Min Score</span>
                    <span className="text-2xl font-mono text-fuchsia-400">{stats.lowestScore}</span>
                  </div>
                </div>

                <div>
                  <span className="text-[10px] uppercase tracking-widest opacity-40 block mb-3">Recent Missions</span>
                  <div className="space-y-2 max-h-48 overflow-y-auto pr-2 custom-scrollbar">
                    {stats.history.length === 0 ? (
                      <div className="text-center py-8 text-white/20 font-mono text-xs">No records found</div>
                    ) : (
                      stats.history.map((h, i) => (
                        <div key={i} className="flex justify-between items-center p-3 rounded-xl bg-white/5 border border-white/5">
                          <div className="flex flex-col">
                            <span className="text-xs font-mono">{h.mode}</span>
                            <span className="text-[8px] opacity-40">{h.date}</span>
                          </div>
                          <span className="font-mono text-cyan-400">+{h.score}</span>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="pt-4 border-t border-white/10">
                  <button 
                    onClick={() => {
                      if(confirm('Wipe all local data?')) {
                        setStats({ highestScore: 0, lowestScore: 0, history: [] });
                        localStorage.removeItem('snake_stats');
                        localStorage.removeItem('snake_high_score');
                      }
                    }}
                    className="w-full py-3 rounded-xl border border-red-500/20 text-red-500/60 hover:bg-red-500/10 transition-all text-xs font-mono uppercase tracking-widest"
                  >
                    Purge Database
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default App;
