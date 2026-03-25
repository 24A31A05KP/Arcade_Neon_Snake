import React, { useState, useRef, useEffect } from 'react';
import { Play, Pause, SkipForward, SkipBack, Volume2, Music } from 'lucide-react';
import { motion } from 'motion/react';

const TRACKS = [
  {
    id: 1,
    title: "Neon Horizon",
    artist: "SynthAI",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
    color: "cyan"
  },
  {
    id: 2,
    title: "Cyber Pulse",
    artist: "GlitchMind",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3",
    color: "fuchsia"
  },
  {
    id: 3,
    title: "Digital Rain",
    artist: "BitStream",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3",
    color: "amber"
  }
];

const colorMap = {
  cyan: {
    bg: 'bg-cyan-500',
    bgLight: 'bg-cyan-500/20',
    bgMedium: 'bg-cyan-500/40',
    text: 'text-cyan-400',
    border: 'border-cyan-500/30',
    shadow: 'shadow-[0_0_20px_rgba(34,211,238,0.3)]',
    progress: 'bg-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.5)]'
  },
  fuchsia: {
    bg: 'bg-fuchsia-500',
    bgLight: 'bg-fuchsia-500/20',
    bgMedium: 'bg-fuchsia-500/40',
    text: 'text-fuchsia-400',
    border: 'border-fuchsia-500/30',
    shadow: 'shadow-[0_0_20px_rgba(232,121,249,0.3)]',
    progress: 'bg-fuchsia-400 shadow-[0_0_10px_rgba(232,121,249,0.5)]'
  },
  amber: {
    bg: 'bg-amber-500',
    bgLight: 'bg-amber-500/20',
    bgMedium: 'bg-amber-500/40',
    text: 'text-amber-400',
    border: 'border-amber-500/30',
    shadow: 'shadow-[0_0_20px_rgba(245,158,11,0.3)]',
    progress: 'bg-amber-400 shadow-[0_0_10px_rgba(245,158,11,0.5)]'
  }
};

export const MusicPlayer: React.FC<{ isEnabled: boolean }> = ({ isEnabled }) => {
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const currentTrack = TRACKS[currentTrackIndex];

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (isEnabled) {
      audio.play().catch(e => console.log("Autoplay blocked or error:", e));
    } else {
      audio.pause();
    }
  }, [isEnabled, currentTrackIndex]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handleEnded = () => {
      setCurrentTrackIndex((prev) => (prev + 1) % TRACKS.length);
    };

    audio.addEventListener('ended', handleEnded);
    return () => audio.removeEventListener('ended', handleEnded);
  }, []);

  return (
    <audio 
      ref={audioRef} 
      src={currentTrack.url} 
      loop={false}
      style={{ display: 'none' }}
    />
  );
};
