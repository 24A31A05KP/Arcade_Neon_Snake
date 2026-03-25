import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Trophy, RefreshCw, Pause, Play, ChevronUp, ChevronDown, ChevronLeft, ChevronRight, Zap, Shield, Clock, AlertTriangle } from 'lucide-react';
import { Difficulty, ThemeColor, GameMode, PowerUp, Obstacle } from '../types';

const GRID_SIZE = 20;
const INITIAL_SNAKE = [{ x: 10, y: 10 }, { x: 10, y: 11 }, { x: 10, y: 12 }];
const INITIAL_AI_SNAKE = [{ x: 5, y: 5 }, { x: 5, y: 6 }, { x: 5, y: 7 }];

const DIFFICULTY_BASE_SPEEDS = { Easy: 200, Medium: 120, Hard: 70 };

interface Particle {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
}

interface SnakeGameProps {
  difficulty: Difficulty;
  theme: ThemeColor;
  mode: GameMode;
  onGameOver: (score: number) => void;
  onExit: () => void;
}

export const SnakeGame: React.FC<SnakeGameProps> = ({ difficulty, theme, mode, onGameOver, onExit }) => {
  const [snake, setSnake] = useState(INITIAL_SNAKE);
  const [aiSnake, setAiSnake] = useState(INITIAL_AI_SNAKE);
  const [food, setFood] = useState({ x: 5, y: 5 });
  const [bonusFood, setBonusFood] = useState<{ x: number, y: number, expires: number } | null>(null);
  const [direction, setDirection] = useState({ x: 0, y: -1 });
  const [isGameOver, setIsGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(() => parseInt(localStorage.getItem('snake_high_score') || '0'));
  const [isPaused, setIsPaused] = useState(true);
  const [particles, setParticles] = useState<Particle[]>([]);
  const [obstacles, setObstacles] = useState<Obstacle[]>([]);
  const [powerUp, setPowerUp] = useState<PowerUp | null>(null);
  const [activePowerUp, setActivePowerUp] = useState<{ type: string, expires: number } | null>(null);
  const [screenShake, setScreenShake] = useState(false);
  const [hue, setHue] = useState(0);

  const gameLoopRef = useRef<NodeJS.Timeout | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const playSound = (freq: number, type: OscillatorType, duration: number) => {
    if (!audioCtxRef.current) audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    const ctx = audioCtxRef.current;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    osc.connect(gain);
    gain.connect(ctx.destination);
    gain.gain.setValueAtTime(0.1, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  };

  const createParticles = (x: number, y: number, color: string) => {
    const newParticles = Array.from({ length: 15 }).map(() => ({
      id: Math.random(),
      x: x * 20 + 10,
      y: y * 20 + 10,
      vx: (Math.random() - 0.5) * 12,
      vy: (Math.random() - 0.5) * 12,
      life: 1,
      color
    }));
    setParticles(prev => [...prev, ...newParticles]);
  };

  const generatePos = useCallback(() => {
    while (true) {
      const pos = { x: Math.floor(Math.random() * GRID_SIZE), y: Math.floor(Math.random() * GRID_SIZE) };
      const occupied = [...snake, ...aiSnake, ...obstacles].some(p => p.x === pos.x && p.y === pos.y);
      if (!occupied) return pos;
    }
  }, [snake, aiSnake, obstacles]);

  const resetGame = () => {
    setSnake(INITIAL_SNAKE);
    setAiSnake(INITIAL_AI_SNAKE);
    setDirection({ x: 0, y: -1 });
    setFood(generatePos());
    setBonusFood(null);
    setObstacles([]);
    setPowerUp(null);
    setActivePowerUp(null);
    setIsGameOver(false);
    setScore(0);
    setIsPaused(false);
  };

  const triggerShake = () => {
    setScreenShake(true);
    setTimeout(() => setScreenShake(false), 300);
  };

  const moveSnake = useCallback(() => {
    if (isGameOver || isPaused) return;

    setHue(h => (h + 2) % 360);

    // AI Logic
    if (mode === 'VersusAI') {
      setAiSnake(prevAi => {
        const head = prevAi[0];
        const target = powerUp || bonusFood || food;
        const diffX = target.x - head.x;
        const diffY = target.y - head.y;
        
        let aiDir = { x: 0, y: 0 };
        if (Math.abs(diffX) > Math.abs(diffY)) aiDir.x = diffX > 0 ? 1 : -1;
        else aiDir.y = diffY > 0 ? 1 : -1;

        // Simple avoidance
        const nextX = (head.x + aiDir.x + GRID_SIZE) % GRID_SIZE;
        const nextY = (head.y + aiDir.y + GRID_SIZE) % GRID_SIZE;
        const willHit = prevAi.some(s => s.x === nextX && s.y === nextY) || obstacles.some(o => o.x === nextX && o.y === nextY);
        
        if (willHit) {
          // Try another direction
          if (aiDir.x !== 0) { aiDir.x = 0; aiDir.y = 1; }
          else { aiDir.y = 0; aiDir.x = 1; }
        }

        const newHead = { x: (head.x + aiDir.x + GRID_SIZE) % GRID_SIZE, y: (head.y + aiDir.y + GRID_SIZE) % GRID_SIZE };
        const newSnake = [newHead, ...prevAi];
        
        if ((newHead.x === food.x && newHead.y === food.y) || 
            (bonusFood && newHead.x === bonusFood.x && newHead.y === bonusFood.y)) {
          if (newHead.x === food.x) setFood(generatePos());
          else setBonusFood(null);
        } else {
          newSnake.pop();
        }
        return newSnake;
      });
    }

    setSnake(prevSnake => {
      const head = prevSnake[0];
      const newHead = { x: (head.x + direction.x + GRID_SIZE) % GRID_SIZE, y: (head.y + direction.y + GRID_SIZE) % GRID_SIZE };

      // Collision Detection
      const hitSelf = prevSnake.some(s => s.x === newHead.x && s.y === newHead.y);
      const hitObstacle = obstacles.some(o => o.x === newHead.x && o.y === newHead.y);
      const hitAI = mode === 'VersusAI' && aiSnake.some(s => s.x === newHead.x && s.y === newHead.y);
      
      if ((hitSelf || hitObstacle || hitAI) && activePowerUp?.type !== 'Invincible') {
        setIsGameOver(true);
        triggerShake();
        playSound(100, 'sawtooth', 0.5);
        if (score > highScore) {
          setHighScore(score);
          localStorage.setItem('snake_high_score', score.toString());
        }
        onGameOver(score);
        return prevSnake;
      }

      const newSnake = [newHead, ...prevSnake];
      let points = 10;
      if (activePowerUp?.type === 'DoubleScore') points *= 2;

      // Eating Logic
      if (newHead.x === food.x && newHead.y === food.y) {
        setScore(s => s + points);
        playSound(880, 'sine', 0.1);
        createParticles(food.x, food.y, `hsl(${hue}, 100%, 50%)`);
        setFood(generatePos());
        // Randomly spawn bonus food or powerup
        if (Math.random() > 0.8) setBonusFood({ ...generatePos(), expires: Date.now() + 5000 });
        if (Math.random() > 0.9) setPowerUp({ type: ['SlowMo', 'Invincible', 'DoubleScore'][Math.floor(Math.random() * 3)] as any, ...generatePos(), expiresAt: Date.now() + 7000 });
        // Add obstacle every 50 points
        if (score % 50 === 0) setObstacles(prev => [...prev, generatePos()]);
      } else if (bonusFood && newHead.x === bonusFood.x && newHead.y === bonusFood.y) {
        setScore(s => s + points * 3);
        playSound(1200, 'sine', 0.2);
        createParticles(bonusFood.x, bonusFood.y, '#fff');
        setBonusFood(null);
      } else if (powerUp && newHead.x === powerUp.x && newHead.y === powerUp.y) {
        setActivePowerUp({ type: powerUp.type, expires: Date.now() + 10000 });
        playSound(1500, 'square', 0.3);
        setPowerUp(null);
      } else {
        newSnake.pop();
      }

      return newSnake;
    });
  }, [direction, food, bonusFood, powerUp, activePowerUp, isGameOver, isPaused, score, highScore, generatePos, mode, aiSnake, obstacles, hue, onGameOver]);

  useEffect(() => {
    const timer = setInterval(() => {
      setParticles(prev => prev.map(p => ({ ...p, x: p.x + p.vx, y: p.y + p.vy, life: p.life - 0.05 })).filter(p => p.life > 0));
      if (bonusFood && bonusFood.expires < Date.now()) setBonusFood(null);
      if (powerUp && powerUp.expiresAt < Date.now()) setPowerUp(null);
      if (activePowerUp && activePowerUp.expires < Date.now()) setActivePowerUp(null);
    }, 50);
    return () => clearInterval(timer);
  }, [bonusFood, powerUp, activePowerUp]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isPaused || isGameOver) return;
      const keys: Record<string, { x: number, y: number }> = {
        ArrowUp: { x: 0, y: -1 }, ArrowDown: { x: 0, y: 1 }, ArrowLeft: { x: -1, y: 0 }, ArrowRight: { x: 1, y: 0 },
        w: { x: 0, y: -1 }, s: { x: 0, y: 1 }, a: { x: -1, y: 0 }, d: { x: 1, y: 0 }
      };
      if (keys[e.key]) {
        const newDir = keys[e.key];
        setDirection(prev => (newDir.x !== 0 && prev.x === 0) || (newDir.y !== 0 && prev.y === 0) ? newDir : prev);
      }

      if (e.key === ' ') setIsPaused(p => !p);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isPaused, isGameOver]);

  useEffect(() => {
    const baseSpeed = DIFFICULTY_BASE_SPEEDS[difficulty];
    let currentSpeed = Math.max(50, baseSpeed - Math.floor(score / 50) * 5);
    if (activePowerUp?.type === 'SlowMo') currentSpeed *= 2;
    
    if (!isPaused && !isGameOver) {
      gameLoopRef.current = setInterval(moveSnake, currentSpeed);
    } else {
      if (gameLoopRef.current) clearInterval(gameLoopRef.current);
    }
    return () => { if (gameLoopRef.current) clearInterval(gameLoopRef.current); };
  }, [moveSnake, isPaused, isGameOver, difficulty, score, activePowerUp]);

  const themeColors: Record<ThemeColor, string> = {
    cyan: 'rgba(34, 211, 238, 1)',
    fuchsia: 'rgba(232, 121, 249, 1)',
    amber: 'rgba(245, 158, 11, 1)',
    emerald: 'rgba(16, 185, 129, 1)',
    violet: 'rgba(139, 92, 246, 1)'
  };

  const handleInput = (newDir: { x: number, y: number }) => {
    if (isGameOver || isPaused) return;
    setDirection(prev => (newDir.x !== 0 && prev.x === 0) || (newDir.y !== 0 && prev.y === 0) ? newDir : prev);
  };

  return (
    <div className={`flex flex-col items-center gap-6 transition-transform duration-300 ${screenShake ? 'translate-x-2' : ''}`}>
      <div className="flex justify-between items-end w-full max-w-[400px] px-4">
        <div className="flex flex-col">
          <span className="text-[10px] uppercase tracking-widest opacity-60 font-mono">Score</span>
          <span className="text-2xl font-mono" style={{ color: themeColors[theme], textShadow: `0 0 10px ${themeColors[theme]}` }}>
            {score.toString().padStart(4, '0')}
          </span>
        </div>
        
        <div className="flex gap-2">
          {activePowerUp && (
            <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="p-2 rounded-xl bg-white/10 border border-white/20 text-yellow-400">
              {activePowerUp.type === 'SlowMo' && <Clock size={20} />}
              {activePowerUp.type === 'Invincible' && <Shield size={20} />}
              {activePowerUp.type === 'DoubleScore' && <Zap size={20} />}
            </motion.div>
          )}
          <button onClick={() => setIsPaused(p => !p)} className="p-2 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition-all">
            {isPaused ? <Play size={20} fill="currentColor" /> : <Pause size={20} fill="currentColor" />}
          </button>
        </div>

        <div className="flex flex-col items-end">
          <span className="text-[10px] uppercase tracking-widest opacity-60 font-mono">Best</span>
          <span className="text-2xl font-mono text-white/80">{highScore.toString().padStart(4, '0')}</span>
        </div>
      </div>

      <div 
        className="relative bg-black/60 border-2 rounded-xl overflow-hidden backdrop-blur-sm"
        style={{ width: 400, height: 400, borderColor: themeColors[theme], boxShadow: `0 0 ${20 + score/5}px ${themeColors[theme]}33` }}
      >
        {/* Animated Grid */}
        <div className="absolute inset-0 pointer-events-none">
          <motion.div 
            animate={{ backgroundPosition: ['0px 0px', '20px 20px'] }}
            transition={{ repeat: Infinity, duration: 2, ease: 'linear' }}
            className="absolute inset-0 opacity-20"
            style={{ backgroundImage: `linear-gradient(${themeColors[theme]}33 1px, transparent 1px), linear-gradient(90deg, ${themeColors[theme]}33 1px, transparent 1px)`, backgroundSize: '20px 20px' }}
          />
        </div>

        {/* Particles */}
        {particles.map(p => (
          <div key={p.id} className="absolute w-1 h-1 rounded-full pointer-events-none" style={{ left: p.x, top: p.y, backgroundColor: p.color, opacity: p.life, boxShadow: `0 0 8px ${p.color}` }} />
        ))}

        {/* Obstacles */}
        {obstacles.map((o, i) => (
          <div key={i} className="absolute w-5 h-5 flex items-center justify-center" style={{ left: o.x * 20, top: o.y * 20 }}>
            <AlertTriangle size={16} className="text-red-500/50" />
            <div className="absolute inset-0 bg-red-500/20 blur-sm rounded-sm" />
          </div>
        ))}

        {/* AI Snake */}
        {mode === 'VersusAI' && aiSnake.map((s, i) => (
          <div key={i} className="absolute w-5 h-5 bg-red-500/40 border border-red-500/20 rounded-sm" style={{ left: s.x * 20, top: s.y * 20, opacity: 1 - i/aiSnake.length }} />
        ))}

        {/* Player Snake */}
        {snake.map((segment, i) => (
          <motion.div
            key={`${i}-${segment.x}-${segment.y}`}
            initial={false}
            animate={{ x: segment.x * 20, y: segment.y * 20 }}
            transition={{ type: 'spring', stiffness: 500, damping: 30 }}
            className="absolute w-5 h-5 rounded-sm z-10"
            style={{ 
              backgroundColor: `hsl(${(hue + i * 10) % 360}, 100%, 50%)`,
              boxShadow: i === 0 ? `0 0 ${20 + score/2}px hsl(${hue}, 100%, 50%)` : 'none',
              opacity: Math.max(0.3, 1 - i / snake.length),
              filter: `blur(${i * 0.2}px)`
            }}
          />
        ))}

        {/* Food & Powerups */}
        <motion.div animate={{ scale: [1, 1.3, 1], rotate: 360 }} transition={{ repeat: Infinity, duration: 2 }} className="absolute w-5 h-5 p-1" style={{ left: food.x * 20, top: food.y * 20 }}>
          <div className="w-full h-full rounded-sm rotate-45 shadow-[0_0_20px_white]" style={{ backgroundColor: themeColors[theme] }} />
        </motion.div>

        {bonusFood && (
          <motion.div animate={{ scale: [1, 1.5, 1] }} transition={{ repeat: Infinity, duration: 0.5 }} className="absolute w-5 h-5 p-1" style={{ left: bonusFood.x * 20, top: bonusFood.y * 20 }}>
            <div className="w-full h-full bg-yellow-400 rounded-full shadow-[0_0_20px_yellow]" />
          </motion.div>
        )}

        {powerUp && (
          <div className="absolute w-5 h-5 flex items-center justify-center" style={{ left: powerUp.x * 20, top: powerUp.y * 20 }}>
            <div className="text-white animate-bounce">
              {powerUp.type === 'SlowMo' && <Clock size={16} />}
              {powerUp.type === 'Invincible' && <Shield size={16} />}
              {powerUp.type === 'DoubleScore' && <Zap size={16} />}
            </div>
          </div>
        )}

        {/* Overlays */}
        <AnimatePresence>
          {(isGameOver || isPaused) && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-black/80 backdrop-blur-md flex flex-col items-center justify-center z-20">
              {isGameOver ? (
                <>
                  <h2 className="text-4xl font-mono font-black text-red-500 mb-2 tracking-tighter uppercase italic">System Failure</h2>
                  <p className="text-white/40 font-mono text-sm mb-8">Final Score: {score}</p>
                  <div className="flex gap-4">
                    <button onClick={resetGame} className="group flex items-center gap-3 bg-white/5 hover:bg-white/10 border border-white/20 px-8 py-3 rounded-full transition-all">
                      <RefreshCw size={18} className="group-hover:rotate-180 transition-transform duration-500" />
                      <span className="font-mono uppercase tracking-widest text-sm text-white">Reboot</span>
                    </button>
                    <button onClick={onExit} className="flex items-center gap-3 bg-white/5 hover:bg-white/10 border border-white/20 px-8 py-3 rounded-full transition-all">
                      <span className="font-mono uppercase tracking-widest text-sm text-white/60">Menu</span>
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <h2 className="text-4xl font-mono font-black text-cyan-400 mb-8 tracking-tighter uppercase italic">Halted</h2>
                  <div className="flex gap-4">
                    <button onClick={() => setIsPaused(false)} className="bg-white/5 hover:bg-white/10 border border-white/20 px-10 py-3 rounded-full transition-all">
                      <span className="font-mono uppercase tracking-widest text-sm text-white">Resume</span>
                    </button>
                    <button onClick={onExit} className="bg-white/5 hover:bg-white/10 border border-white/20 px-10 py-3 rounded-full transition-all">
                      <span className="font-mono uppercase tracking-widest text-sm text-white/60">Menu</span>
                    </button>
                  </div>
                </>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Mobile Controls */}
      <div className="grid grid-cols-3 gap-2 lg:hidden">
        <div />
        <button onClick={() => handleInput({ x: 0, y: -1 })} className="w-12 h-12 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center"><ChevronUp /></button>
        <div />
        <button onClick={() => handleInput({ x: -1, y: 0 })} className="w-12 h-12 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center"><ChevronLeft /></button>
        <button onClick={() => handleInput({ x: 0, y: 1 })} className="w-12 h-12 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center"><ChevronDown /></button>
        <button onClick={() => handleInput({ x: 1, y: 0 })} className="w-12 h-12 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center"><ChevronRight /></button>
      </div>
    </div>
  );
};
