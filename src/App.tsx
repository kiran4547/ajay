import React, { useEffect, useRef, useState } from 'react';
import { Play, Pause, SkipForward, SkipBack, Volume2, VolumeX } from 'lucide-react';

// Dummy AI Music Tracks
const TRACKS = [
  { id: 1, title: 'NEURAL_NETWORK_DREAM.mp3', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3' },
  { id: 2, title: 'SYNTHETIC_CONSCIOUSNESS.wav', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3' },
  { id: 3, title: 'ALGORITHMIC_PULSE.ogg', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3' },
];

const GRID_SIZE = 20;
const CANVAS_SIZE = 400;
const TILE_COUNT = CANVAS_SIZE / GRID_SIZE;

export default function App() {
  // Game State
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [gameStarted, setGameStarted] = useState(false);

  // Audio State
  const audioRef = useRef<HTMLAudioElement>(null);
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [visualizerHeights, setVisualizerHeights] = useState<number[]>(Array(12).fill(10));

  // Game Logic Refs
  const snakeRef = useRef([{ x: 10, y: 10 }]);
  const velocityRef = useRef({ x: 0, y: 0 });
  const appleRef = useRef({ x: 15, y: 15 });
  const gameLoopRef = useRef<number>(0);
  const lastRenderTimeRef = useRef(0);
  const SNAKE_SPEED = 10; // Moves per second

  // Audio Controls
  const togglePlay = () => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
      } else {
        audioRef.current.play();
      }
      setIsPlaying(!isPlaying);
    }
  };

  const skipTrack = (direction: 1 | -1) => {
    let newIndex = currentTrackIndex + direction;
    if (newIndex >= TRACKS.length) newIndex = 0;
    if (newIndex < 0) newIndex = TRACKS.length - 1;
    setCurrentTrackIndex(newIndex);
  };

  useEffect(() => {
    if (audioRef.current && isPlaying) {
      audioRef.current.play().catch(() => setIsPlaying(false));
    }
  }, [currentTrackIndex]);

  const toggleMute = () => {
    if (audioRef.current) {
      audioRef.current.muted = !isMuted;
      setIsMuted(!isMuted);
    }
  };

  useEffect(() => {
    let interval: number;
    if (isPlaying) {
      interval = window.setInterval(() => {
        setVisualizerHeights(Array.from({ length: 12 }, () => Math.random() * 80 + 20));
      }, 150);
    } else {
      setVisualizerHeights(Array(12).fill(10));
    }
    return () => clearInterval(interval);
  }, [isPlaying]);

  // Game Loop
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Prevent default scrolling for arrow keys
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        e.preventDefault();
      }

      if (!gameStarted && !gameOver && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        setGameStarted(true);
      }

      switch (e.key) {
        case 'ArrowUp':
          if (velocityRef.current.y === 1) break;
          velocityRef.current = { x: 0, y: -1 };
          break;
        case 'ArrowDown':
          if (velocityRef.current.y === -1) break;
          velocityRef.current = { x: 0, y: 1 };
          break;
        case 'ArrowLeft':
          if (velocityRef.current.x === 1) break;
          velocityRef.current = { x: -1, y: 0 };
          break;
        case 'ArrowRight':
          if (velocityRef.current.x === -1) break;
          velocityRef.current = { x: 1, y: 0 };
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown, { passive: false });
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameStarted, gameOver]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const drawGame = (currentTime: number) => {
      gameLoopRef.current = requestAnimationFrame(drawGame);

      const secondsSinceLastRender = (currentTime - lastRenderTimeRef.current) / 1000;
      if (secondsSinceLastRender < 1 / SNAKE_SPEED) return;

      lastRenderTimeRef.current = currentTime;

      update();
      draw(ctx);
    };

    const update = () => {
      if (gameOver || !gameStarted) return;

      const snake = snakeRef.current;
      const velocity = velocityRef.current;

      // Move snake
      const head = { x: snake[0].x + velocity.x, y: snake[0].y + velocity.y };

      // Wall collision
      if (head.x < 0 || head.x >= TILE_COUNT || head.y < 0 || head.y >= TILE_COUNT) {
        setGameOver(true);
        return;
      }

      // Self collision
      for (let i = 0; i < snake.length; i++) {
        if (head.x === snake[i].x && head.y === snake[i].y) {
          setGameOver(true);
          return;
        }
      }

      snake.unshift(head);

      // Apple collision
      if (head.x === appleRef.current.x && head.y === appleRef.current.y) {
        setScore((s) => s + 10);
        appleRef.current = {
          x: Math.floor(Math.random() * TILE_COUNT),
          y: Math.floor(Math.random() * TILE_COUNT),
        };
      } else {
        snake.pop();
      }
    };

    const draw = (ctx: CanvasRenderingContext2D) => {
      // Clear canvas
      ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

      // Draw grid
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.02)';
      for (let i = 0; i < TILE_COUNT; i++) {
        ctx.beginPath();
        ctx.moveTo(i * GRID_SIZE, 0);
        ctx.lineTo(i * GRID_SIZE, CANVAS_SIZE);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i * GRID_SIZE);
        ctx.lineTo(CANVAS_SIZE, i * GRID_SIZE);
        ctx.stroke();
      }

      // Draw apple
      ctx.fillStyle = '#ff00ff';
      ctx.shadowBlur = 15;
      ctx.shadowColor = '#ff00ff';
      ctx.beginPath();
      ctx.arc(appleRef.current.x * GRID_SIZE + GRID_SIZE / 2, appleRef.current.y * GRID_SIZE + GRID_SIZE / 2, GRID_SIZE / 2 - 2, 0, 2 * Math.PI);
      ctx.fill();

      // Draw snake
      snakeRef.current.forEach((segment, index) => {
        if (index === 0) {
          ctx.fillStyle = '#fff'; // Head
          ctx.shadowBlur = 15;
          ctx.shadowColor = '#fff';
        } else {
          ctx.fillStyle = '#39ff14'; // Body
          ctx.shadowBlur = 10;
          ctx.shadowColor = '#39ff14';
        }
        ctx.fillRect(segment.x * GRID_SIZE + 1, segment.y * GRID_SIZE + 1, GRID_SIZE - 2, GRID_SIZE - 2);
      });
      ctx.shadowBlur = 0; // Reset shadow
    };

    gameLoopRef.current = requestAnimationFrame(drawGame);

    return () => {
      if (gameLoopRef.current) cancelAnimationFrame(gameLoopRef.current);
    };
  }, [gameOver, gameStarted]);

  const resetGame = () => {
    snakeRef.current = [{ x: 10, y: 10 }];
    velocityRef.current = { x: 0, y: 0 };
    appleRef.current = { x: 15, y: 15 };
    setScore(0);
    setGameOver(false);
    setGameStarted(false);
  };

  return (
    <div className="h-screen w-screen border-4 border-line flex flex-col overflow-hidden bg-bg text-text-main font-mono relative">
      <div className="scanlines"></div>
      <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr_280px] grid-rows-[80px_1fr_80px] h-full w-full relative z-10">
        
        {/* Header */}
        <header className="col-span-full border-b border-line flex justify-between items-center px-10 bg-[#141414]/80">
          <div 
            className="text-3xl font-bold text-neon-cyan drop-shadow-[0_0_10px_var(--color-neon-cyan)] tracking-[4px] glitch-text"
            data-text="SYSTEM_OVERRIDE // SNAKE_SYNTH"
          >
            SYSTEM_OVERRIDE // SNAKE_SYNTH
          </div>
          <div className="flex gap-10">
            <div className="text-right">
              <div className="text-[12px] uppercase text-neon-pink mb-1 tracking-widest">Score</div>
              <div className="text-2xl text-neon-cyan">{score.toString().padStart(6, '0')}</div>
            </div>
            <div className="text-right">
              <div className="text-[12px] uppercase text-neon-pink mb-1 tracking-widest">Hi-Score</div>
              <div className="text-2xl text-neon-cyan">009,800</div>
            </div>
          </div>
        </header>

        {/* Sidebar Left (Playlist) */}
        <aside className="border-r border-line p-6 flex flex-col gap-5 overflow-y-auto bg-black/40">
          <div className="text-sm text-neon-pink border-b border-neon-pink/30 pb-2 uppercase tracking-[4px]">Tracklist_DB</div>
          {TRACKS.map((track, index) => (
            <div 
              key={track.id}
              onClick={() => setCurrentTrackIndex(index)}
              className={`p-3 border cursor-pointer transition-all duration-200 ${currentTrackIndex === index ? 'border-neon-cyan bg-neon-cyan/10 text-neon-cyan' : 'border-line text-[#888] hover:border-neon-pink/50'}`}
            >
              <div className="text-[16px] mb-1 truncate">{track.title}</div>
              <div className="text-[12px] opacity-70">AI_GEN // SECTOR {index + 1}</div>
            </div>
          ))}
        </aside>

        {/* Main Stage */}
        <main className="bg-[radial-gradient(circle_at_center,#111_0%,#050505_100%)] flex justify-center items-center relative">
          <div className="w-[440px] h-[440px] border-2 border-neon-cyan bg-black relative shadow-[0_0_30px_rgba(0,255,255,0.15)]">
            <canvas
              ref={canvasRef}
              width={CANVAS_SIZE}
              height={CANVAS_SIZE}
              className="absolute inset-0 w-full h-full"
            />
            {!gameStarted && !gameOver && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/80 backdrop-blur-sm">
                <p className="text-neon-cyan animate-pulse text-2xl tracking-[0.3em] text-center px-4 glitch-text" data-text="INITIALIZING... PRESS ARROW KEY">INITIALIZING...<br/><br/>PRESS ARROW KEY</p>
              </div>
            )}

            {gameOver && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/90 backdrop-blur-md border border-neon-pink">
                <h2 className="text-5xl font-bold text-neon-pink mb-4 glitch-text" data-text="CRITICAL_FAILURE">CRITICAL_FAILURE</h2>
                <p className="text-neon-cyan mb-8 text-2xl tracking-widest">DATA_LOST: {score}</p>
                <button 
                  onClick={resetGame}
                  className="px-8 py-3 border-2 border-neon-cyan text-neon-cyan hover:bg-neon-cyan hover:text-black transition-colors duration-200 uppercase tracking-[0.3em] font-bold text-xl"
                >
                  REBOOT_SEQUENCE
                </button>
              </div>
            )}
          </div>
        </main>

        {/* Sidebar Right (Player Info) */}
        <aside className="border-l border-line p-6 flex flex-col justify-between overflow-y-auto bg-black/40">
          <div className="album-info">
            <div className="text-sm text-neon-pink border-b border-neon-pink/30 pb-2 uppercase tracking-[4px]">Audio_Stream</div>
            <div className="w-full aspect-square bg-[#0a0a0a] border border-neon-cyan/30 flex items-center justify-center relative my-5 shadow-[inset_0_0_20px_rgba(0,255,255,0.1)]">
              <div className="w-[80%] h-[80%] border-2 border-dashed border-neon-pink rounded-full flex items-center justify-center animate-[spin_10s_linear_infinite]">
                <div className="w-[40%] h-[40%] border border-neon-cyan rounded-full flex items-center justify-center animate-[spin_5s_linear_infinite_reverse]">
                   <div className="w-[20%] h-[20%] bg-neon-cyan rounded-full"></div>
                </div>
              </div>
            </div>
            <div className="text-xl text-center truncate px-2 text-neon-cyan">{TRACKS[currentTrackIndex].title}</div>
            <div className="text-[12px] text-center text-neon-pink mt-2 tracking-widest">SUBSYSTEM_ACTIVE</div>
          </div>
          
          <div className="game-controls">
            <div className="text-sm text-neon-pink border-b border-neon-pink/30 pb-2 uppercase tracking-[4px]">Manual_Override</div>
            <div className="text-[14px] leading-[1.8] mt-4 text-neon-cyan/70 tracking-wide">
              [ARROWS] - Navigate Entity<br/>
              [PLAY/PAUSE] - Audio Control<br/>
              [MUTE] - Toggle Stream
            </div>
          </div>
        </aside>

        {/* Footer Controls */}
        <footer className="col-span-full border-t border-line bg-[#0a0a0a] flex items-center px-10">
          <div className="flex-1 flex items-center gap-7">
            <button 
              onClick={() => skipTrack(-1)}
              className="bg-transparent border border-neon-cyan/30 text-neon-cyan w-12 h-12 flex items-center justify-center text-xl cursor-pointer hover:border-neon-cyan hover:bg-neon-cyan/10 transition-colors"
            >
              <SkipBack size={24} />
            </button>
            <button 
              onClick={togglePlay}
              className="bg-transparent border border-neon-cyan/30 text-neon-cyan w-12 h-12 flex items-center justify-center text-xl cursor-pointer hover:border-neon-cyan hover:bg-neon-cyan/10 transition-colors"
              style={isPlaying ? { color: 'var(--color-neon-pink)', borderColor: 'var(--color-neon-pink)', backgroundColor: 'rgba(255,0,255,0.1)' } : {}}
            >
              {isPlaying ? <Pause size={24} /> : <Play size={24} />}
            </button>
            <button 
              onClick={() => skipTrack(1)}
              className="bg-transparent border border-neon-cyan/30 text-neon-cyan w-12 h-12 flex items-center justify-center text-xl cursor-pointer hover:border-neon-cyan hover:bg-neon-cyan/10 transition-colors"
            >
              <SkipForward size={24} />
            </button>
            
            <div className="flex-[2] h-1 bg-[#222] relative mx-10 hidden md:block">
              <div className="w-[45%] h-full bg-neon-cyan shadow-[0_0_15px_var(--color-neon-cyan)]"></div>
            </div>

            <div className="flex items-end gap-[2px] h-[40px] w-[150px]">
              {visualizerHeights.map((height, i) => (
                <div 
                  key={i}
                  className="flex-1 bg-neon-pink min-h-[2px] shadow-[0_0_10px_var(--color-neon-pink)]"
                  style={{
                    height: `${height}%`,
                    transition: 'height 0.1s ease'
                  }}
                ></div>
              ))}
            </div>

            <button onClick={toggleMute} className="ml-6 bg-transparent border border-neon-cyan/30 text-neon-cyan w-12 h-12 flex items-center justify-center text-xl cursor-pointer hover:border-neon-cyan hover:bg-neon-cyan/10 transition-colors">
              {isMuted ? <VolumeX size={24} /> : <Volume2 size={24} />}
            </button>
          </div>
          <audio 
            ref={audioRef} 
            src={TRACKS[currentTrackIndex].url}
            onEnded={() => skipTrack(1)}
            className="hidden"
          />
        </footer>
      </div>
    </div>
  );
}
