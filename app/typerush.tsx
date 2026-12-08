"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  BarChart3,
  Check,
  Flame,
  Heart,
  History,
  Home,
  Info,
  Keyboard,
  Medal,
  Moon,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  Star,
  Sun,
  Target,
  Timer,
  Trophy,
  Volume2,
  VolumeX,
  X,
  Zap,
} from "lucide-react";
import { CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from "react";

type Character = "ninja" | "robot" | "fox";
type Difficulty = "Easy" | "Medium" | "Hard";
type Section = "home" | "practice" | "leaderboard" | "about";
type Phase = "idle" | "countdown" | "racing" | "complete";
type Theme = "night" | "day";
type Entry = { character: string; correct: boolean };
type RaceResult = {
  wpm: number;
  accuracy: number;
  seconds: number;
  correct: number;
  incorrect: number;
  date: string;
  character: Character;
  difficulty: Difficulty;
  duration: number;
};
type PlayerStats = {
  bestWpm: number;
  bestAccuracy: number;
  totalRaces: number;
  history: RaceResult[];
};

const STORAGE_KEY = "typerush-player-v1";
const CHARACTER_OPTIONS: { id: Character; name: string; detail: string; color: string }[] = [
  { id: "ninja", name: "Ninja", detail: "Quick & quiet", color: "#b69aff" },
  { id: "robot", name: "Robot", detail: "Built to win", color: "#67d9ff" },
  { id: "fox", name: "Lil Fox", detail: "Clever & speedy", color: "#ffad72" },
];
const TIME_OPTIONS = [
  { seconds: 15, label: "15s" },
  { seconds: 30, label: "30s" },
  { seconds: 60, label: "1 min" },
  { seconds: 120, label: "2 min" },
  { seconds: 300, label: "5 min" },
  { seconds: 600, label: "10 min" },
];
const PARAGRAPHS: Record<Difficulty, string[]> = {
  Easy: [
    "The sun is warm and the sky is blue. A little fox runs through the green grass.",
    "Good things take time. Take a deep breath, find your rhythm, and enjoy the ride.",
    "My coffee is hot, the music is on, and today is a great day to go for a run.",
    "A small bird flew over the hill and landed near a bright yellow flower.",
  ],
  Medium: [
    "Every great journey begins with a single step. Keep your focus, trust your pace, and enjoy the miles ahead.",
    "The best way to get better is to show up, try something new, and keep moving forward.",
    "On a quiet morning, the city slowly wakes as sunlight spills across the streets.",
    "A good idea can come from anywhere, so stay curious and pay attention to the little things.",
  ],
  Hard: [
    "At 6:17 on a rainy Thursday, Mara found a brass key beneath the old station clock. Its tag read, \"Platform 9 - return before sunrise.\" She checked the timetable: no trains were due, and the ticket booth had been locked for years. Still, a low rumble rose beneath the floor. The key warmed in her palm; the clock's second hand stopped. Then a carriage slid from the fog, its windows glowing amber. A conductor leaned out and asked, \"Are you carrying anything unfinished?\" Mara thought of the letter in her coat, the apology she had postponed, and the promise she had made to call her brother. The doors opened with a soft hiss. She could step aboard, or walk home and tell the truth in daylight. Behind her, the station lights flickered once, twice, then went dark. Mara took a breath, folded the letter, and climbed aboard. The train moved at once; no whistle, no warning, just a steady click-click as the platform disappeared. When the doors opened again, the rain was gone, and the morning sky stretched bright above a town she had never seen.",
    "The research team had one rule: measure twice, publish once. At 08:42, however, the valley's sensors began reporting impossible numbers: wind at 190 kilometers per hour, pressure falling, and a temperature of 31 degrees below zero. Outside, the grass barely moved. \"Check the cables,\" said Imani. Jules inspected the nearest mast; its seal was intact, but a tiny blue light blinked beneath the panel. Someone had connected a second transmitter, an unregistered device that copied every reading and sent it somewhere else. They could shut it down immediately, or leave it running long enough to trace the signal. Their supervisor called: \"Do not touch anything until security arrives.\" Imani looked at the clock, then at the road; the storm was real now, and the service bridge would close in twelve minutes. She saved the logs, pulled the emergency lever, and watched the system switch to its backup network. The strange numbers vanished. A message appeared on the screen: \"Thank you for noticing.\" Nobody spoke. Jules photographed the device, Imani packed the data drive, and both left the lab together. Outside, a helicopter circled once, then turned toward the northern ridge.",
    "\"You have three minutes,\" the editor said, tapping the desk. \"The headline is wrong, the photograph is upside down, and somebody replaced every comma with a semicolon.\" Noor opened the draft and read it carefully. The first claim had no source; the second mixed up two different cities; the final paragraph quoted a witness who had never been there. She crossed out the headline, checked the public records, and called the reporter. \"I made a mistake,\" he admitted. \"I copied an old note without checking the date.\" Noor could publish a correction now, explain the delay, or quietly change the story and hope no one noticed. She chose the correction. The page went live at 4:58, with a clear note, a verified timeline, and a link to the original document. Her editor frowned, then nodded. \"That is slower,\" he said. \"It is also right.\" Outside, the evening traffic crawled past the windows; inside, the newsroom finally grew quiet. Noor saved a clean copy, marked the revision time, and added one reminder to tomorrow's checklist: accuracy first, even when the clock is loud.",
  ],
};
const EMPTY_STATS: PlayerStats = { bestWpm: 0, bestAccuracy: 0, totalRaces: 0, history: [] };
const CONFETTI_COLORS = ["#b7f36b", "#a78bfa", "#67d9ff", "#ffad72", "#ffffff"];

function getRandomParagraph(difficulty: Difficulty, exclude?: string) {
  const all = PARAGRAPHS[difficulty];
  const choices = all.length > 1 ? all.filter((text) => text !== exclude) : all;
  return choices[Math.floor(Math.random() * choices.length)] ?? all[0];
}

function formatTime(seconds: number) {
  const wholeSeconds = Math.floor(seconds);
  const minutes = Math.floor(wholeSeconds / 60);
  const remainder = wholeSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(remainder).padStart(2, "0")}`;
}

function formatDuration(seconds: number) {
  return seconds >= 60 ? `${seconds / 60} min` : `${seconds}s`;
}

function RacerAvatar({
  character,
  running = false,
  victory = false,
  size = 66,
  wpm = 0,
}: {
  character: Character;
  running?: boolean;
  victory?: boolean;
  size?: number;
  wpm?: number;
}) {
  const color = character === "ninja" ? "#a78bfa" : character === "robot" ? "#67d9ff" : "#ffad72";
  const stride = `${Math.max(0.19, Math.min(0.48, 0.48 - wpm * 0.0025))}s`;

  return (
    <svg
      aria-label={`${character} racer`}
      className={`runner-sprite ${running ? "is-running" : ""} ${victory ? "is-victory" : ""}`}
      height={size}
      role="img"
      style={{ "--stride": stride } as CSSProperties}
      viewBox="0 0 84 100"
      width={size}
    >
      <ellipse cx="42" cy="94" fill="rgba(0,0,0,.24)" rx="21" ry="4" />
      <g className="leg-back">
        <path d="M37 69 29 82 20 85" fill="none" stroke={character === "fox" ? "#bb7047" : "#77718b"} strokeLinecap="round" strokeWidth="8" />
        <path d="m20 85-7 2" fill="none" stroke="#f4f3f8" strokeLinecap="round" strokeWidth="5" />
      </g>
      <g className="leg-front">
        <path d="m49 69 8 13 9 2" fill="none" stroke={color} strokeLinecap="round" strokeWidth="9" />
        <path d="m66 84 7 3" fill="none" stroke="#f4f3f8" strokeLinecap="round" strokeWidth="5" />
      </g>
      <g className="arm-back">
        <path d="m34 46-12 9 4 9" fill="none" stroke={color} strokeLinecap="round" strokeWidth="8" />
        <circle cx="26" cy="64" fill="#f3c3a2" r="4" />
      </g>
      <g className="arm-front">
        <path d="m53 46 12-9-3-8" fill="none" stroke={color} strokeLinecap="round" strokeWidth="8" />
        <circle cx="62" cy="29" fill="#f3c3a2" r="4" />
      </g>
      {character === "robot" ? (
        <>
          <path d="M32 43v-4h20v4l6 23H27z" fill="#526280" stroke="#9eabc4" strokeWidth="2" />
          <path d="M34 22 30 12l8 6m12 4 4-10-9 6" fill={color} stroke="#526280" strokeWidth="2" />
          <rect fill="#d8e6f4" height="27" rx="9" width="38" x="23" y="12" />
          <rect fill="#1d2535" height="12" rx="5" width="28" x="28" y="20" />
          <circle cx="36" cy="26" fill={color} r="3" />
          <circle cx="48" cy="26" fill={color} r="3" />
          <path d="M39 32h6" stroke="#1d2535" strokeLinecap="round" strokeWidth="2" />
          <path d="M42 8V4m-3 0h6" stroke={color} strokeLinecap="round" strokeWidth="2" />
        </>
      ) : character === "fox" ? (
        <>
          <path d="M32 43v-4h20v4l6 23H27z" fill="#ed9562" />
          <path d="m24 24 1-19 14 12m6 0L60 5l1 19" fill="#ed9562" stroke="#ed9562" strokeLinejoin="round" strokeWidth="3" />
          <path d="m29 15 1-5 5 5m16 0 5-5 1 5" fill="#ffe2b8" />
          <ellipse cx="42" cy="28" fill="#f7ad78" rx="21" ry="18" />
          <path d="M30 33q12-15 24 0-5 10-12 10t-12-10" fill="#fff1df" />
          <circle cx="35" cy="27" fill="#29202a" r="2" />
          <circle cx="49" cy="27" fill="#29202a" r="2" />
          <path d="M40 34q2 2 4 0" fill="none" stroke="#51404a" strokeLinecap="round" strokeWidth="1.5" />
          <path d="M58 67q14 1 13-9" fill="none" stroke="#f7ad78" strokeLinecap="round" strokeWidth="7" />
          <path d="m68 58 4-1" stroke="#fff1df" strokeLinecap="round" strokeWidth="5" />
        </>
      ) : (
        <>
          <path d="M32 43v-4h20v4l6 23H27z" fill="#46405f" stroke="#c6b4ff" strokeWidth="1.5" />
          <path d="M25 25q0-18 17-18t17 18v6H25z" fill="#d9d4e5" />
          <path d="M24 24h36v8H24z" fill="#594a87" />
          <path d="m27 28 8-1m14 0 8 1" stroke="#211c30" strokeLinecap="round" strokeWidth="2" />
          <circle cx="35" cy="27" fill="#b7f36b" r="2" />
          <circle cx="49" cy="27" fill="#b7f36b" r="2" />
          <path d="M34 38q8 6 16 0" fill="none" stroke="#bba9e8" strokeLinecap="round" strokeWidth="2" />
        </>
      )}
    </svg>
  );
}

function Logo({ small = false }: { small?: boolean }) {
  return (
    <span className="display flex items-center gap-2.5 font-bold tracking-[-0.06em] text-white">
      <span className="grid h-8 w-8 place-items-center rounded-[10px] bg-[#b7f36b] text-[#11130d]">
        <Zap fill="currentColor" size={17} strokeWidth={2.5} />
      </span>
      <span className={small ? "text-lg" : "text-[21px]"}>Type<span className="text-[#b7f36b]">Rush</span></span>
    </span>
  );
}

function Metric({
  label,
  value,
  suffix,
  accent = "text-white",
}: {
  label: string;
  value: string | number;
  suffix?: string;
  accent?: string;
}) {
  return (
    <div>
      <p className="text-[11px] font-semibold uppercase tracking-[.13em] text-[#777987]">{label}</p>
      <p className={`mono mt-1.5 text-[25px] font-medium leading-none ${accent}`}>
        {value}<span className="ml-1 text-[13px] text-[#828391]">{suffix}</span>
      </p>
    </div>
  );
}

export default function TypeRush() {
  const [section, setSection] = useState<Section>("home");
  const [phase, setPhase] = useState<Phase>("idle");
  const [character, setCharacter] = useState<Character>("ninja");
  const [difficulty, setDifficulty] = useState<Difficulty>("Medium");
  const [duration, setDuration] = useState(30);
  const [paragraph, setParagraph] = useState(PARAGRAPHS.Medium[0]);
  const [typed, setTyped] = useState<Entry[]>([]);
  const [incorrect, setIncorrect] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [racePeakCorrect, setRacePeakCorrect] = useState(0);
  const [paragraphFinished, setParagraphFinished] = useState(false);
  const [countdown, setCountdown] = useState<number | "GO">(3);
  const [soundOn, setSoundOn] = useState(true);
  const [theme, setTheme] = useState<Theme>("night");
  const [stats, setStats] = useState<PlayerStats>(EMPTY_STATS);
  const [loaded, setLoaded] = useState(false);
  const [newRecord, setNewRecord] = useState(false);
  const startTimeRef = useRef(0);
  const audioRef = useRef<AudioContext | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const typingViewportRef = useRef<HTMLDivElement>(null);
  const currentCharacterRef = useRef<HTMLSpanElement>(null);

  const correct = useMemo(() => typed.reduce((total, entry) => total + (entry.correct ? 1 : 0), 0), [typed]);
  const attempted = correct + incorrect;
  const accuracy = attempted ? Math.round((correct / attempted) * 100) : 100;
  const wpm = elapsed > 0 ? Math.round((correct / 5) / (elapsed / 60)) : 0;
  const progress = paragraphFinished ? 100 : paragraph.length ? Math.min(100, Math.round((racePeakCorrect / paragraph.length) * 100)) : 0;
  const remaining = Math.max(0, duration - elapsed);

  useEffect(() => {
    const viewport = typingViewportRef.current;
    if (!viewport) return;
    if (phase === "idle" && typed.length === 0) viewport.scrollTop = 0;

    const cursor = currentCharacterRef.current;
    if (!cursor) return;
    const viewportBounds = viewport.getBoundingClientRect();
    const cursorBounds = cursor.getBoundingClientRect();
    const bottomLimit = viewportBounds.bottom - 8;
    const topLimit = viewportBounds.top + 8;
    if (cursorBounds.bottom > bottomLimit) {
      viewport.scrollTo({ top: viewport.scrollTop + cursorBounds.bottom - bottomLimit, behavior: "auto" });
    } else if (cursorBounds.top < topLimit) {
      viewport.scrollTo({ top: viewport.scrollTop - (topLimit - cursorBounds.top), behavior: "auto" });
    }
  }, [paragraph, phase, typed.length]);

  useEffect(() => {
    let savedDifficulty: Difficulty = "Medium";
    let previousParagraph: string | undefined;
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<PlayerStats> & {
          character?: Character;
          difficulty?: Difficulty;
          soundOn?: boolean;
          lastParagraph?: string;
          theme?: Theme;
        };
        setStats({
          bestWpm: Number(parsed.bestWpm) || 0,
          bestAccuracy: Number(parsed.bestAccuracy) || 0,
          totalRaces: Number(parsed.totalRaces) || 0,
          history: Array.isArray(parsed.history) ? parsed.history.slice(0, 10) : [],
        });
        if (parsed.character && CHARACTER_OPTIONS.some((option) => option.id === parsed.character)) {
          setCharacter(parsed.character);
        }
        if (parsed.difficulty && ["Easy", "Medium", "Hard"].includes(parsed.difficulty)) {
          savedDifficulty = parsed.difficulty;
          setDifficulty(savedDifficulty);
        }
        previousParagraph = parsed.lastParagraph;
        if (typeof parsed.soundOn === "boolean") setSoundOn(parsed.soundOn);
        if (parsed.theme === "day" || parsed.theme === "night") setTheme(parsed.theme);
      }
    } catch (error) {
      console.error("Could not load TypeRush player data.", error);
    } finally {
      setParagraph(getRandomParagraph(savedDifficulty, previousParagraph));
      setLoaded(true);
    }
  }, []);

  const playSound = useCallback((frequency = 620, durationMs = 55) => {
    if (!soundOn || typeof window === "undefined") return;
    try {
      const context = audioRef.current ?? new window.AudioContext();
      audioRef.current = context;
      if (context.state === "suspended") void context.resume();
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = "sine";
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0.06, context.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + durationMs / 1000);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start();
      oscillator.stop(context.currentTime + durationMs / 1000);
    } catch (error) {
      console.error("Could not play TypeRush sound.", error);
    }
  }, [soundOn]);

  const finishRace = useCallback((finalCorrect: number, finalIncorrect: number, finalSeconds: number, completedParagraph = false) => {
    setPhase("complete");
    setElapsed(finalSeconds);
    setParagraphFinished(completedParagraph);
    const totalAttempts = finalCorrect + finalIncorrect;
    const finalAccuracy = totalAttempts ? Math.round((finalCorrect / totalAttempts) * 100) : 0;
    const finalWpm = finalSeconds > 0 ? Math.round((finalCorrect / 5) / (finalSeconds / 60)) : 0;
    const result: RaceResult = {
      wpm: finalWpm,
      accuracy: finalAccuracy,
      seconds: finalSeconds,
      correct: finalCorrect,
      incorrect: finalIncorrect,
      date: new Date().toISOString(),
      character,
      difficulty,
      duration,
    };
    setNewRecord(finalWpm > stats.bestWpm);
    setStats((previous) => ({
      bestWpm: Math.max(previous.bestWpm, finalWpm),
      bestAccuracy: Math.max(previous.bestAccuracy, finalAccuracy),
      totalRaces: previous.totalRaces + 1,
      history: [result, ...previous.history].slice(0, 10),
    }));
    playSound(880, 260);
  }, [character, difficulty, duration, playSound, stats.bestWpm]);

  useEffect(() => {
    if (phase !== "countdown") return;
    const timeout = window.setTimeout(() => {
      if (countdown === 3) setCountdown(2);
      else if (countdown === 2) setCountdown(1);
      else if (countdown === 1) setCountdown("GO");
      else {
        startTimeRef.current = Date.now();
        setElapsed(0);
        setPhase("racing");
        playSound(740);
      }
    }, countdown === "GO" ? 500 : 700);
    return () => window.clearTimeout(timeout);
  }, [countdown, phase, playSound]);

  useEffect(() => {
    if (phase !== "racing") return;
    const interval = window.setInterval(() => {
      const nextElapsed = Math.min(duration, (Date.now() - startTimeRef.current) / 1000);
      setElapsed(nextElapsed);
      if (nextElapsed >= duration) {
        finishRace(correct, incorrect, duration);
      }
    }, 100);
    return () => window.clearInterval(interval);
  }, [correct, duration, finishRace, incorrect, phase]);

  const beginRace = useCallback((nextParagraph = paragraph) => {
    setParagraph(nextParagraph);
    setTyped([]);
    setIncorrect(0);
    setElapsed(0);
    setRacePeakCorrect(0);
    setParagraphFinished(false);
    setCountdown(3);
    setNewRecord(false);
    setSection("practice");
    setPhase("countdown");
  }, [paragraph]);

  const resetRace = useCallback(() => {
    setPhase("idle");
    setTyped([]);
    setIncorrect(0);
    setElapsed(0);
    setRacePeakCorrect(0);
    setParagraphFinished(false);
    setNewRecord(false);
  }, []);

  const processCharacters = useCallback((characters: string) => {
    if (phase !== "racing" || !characters) return;
    let nextTyped = typed;
    let nextIncorrect = incorrect;
    let nextCorrect = correct;

    for (const character of characters) {
      if (nextTyped.length >= paragraph.length) break;
      const isCorrect = character === paragraph[nextTyped.length];
      nextTyped = [...nextTyped, { character, correct: isCorrect }];
      if (isCorrect) nextCorrect += 1;
      else nextIncorrect += 1;
    }

    if (nextTyped.length === typed.length) return;
    setTyped(nextTyped);
    setIncorrect(nextIncorrect);
    setRacePeakCorrect((previous) => Math.max(previous, nextCorrect));
    playSound(520 + Math.min(wpm, 80) * 3, 35);

    if (nextTyped.length === paragraph.length) {
      const durationSeconds = Math.max(0.01, Math.min(duration, (Date.now() - startTimeRef.current) / 1000));
      finishRace(nextCorrect, nextIncorrect, durationSeconds, true);
    }
  }, [correct, duration, finishRace, incorrect, paragraph, phase, playSound, typed, wpm]);

  const handleKeyDown = useCallback((event: KeyboardEvent) => {
    if (phase !== "racing") return;
    if (event.key === "Escape") {
      resetRace();
      return;
    }
    if (event.target instanceof HTMLTextAreaElement) return;
    if (event.key === "Backspace") {
      event.preventDefault();
      setTyped((previous) => previous.slice(0, -1));
      return;
    }
    if (event.key.length !== 1 || event.ctrlKey || event.metaKey || event.altKey) return;
    event.preventDefault();
    processCharacters(event.key);
  }, [phase, processCharacters, resetRace]);

  useEffect(() => {
    if (phase !== "racing") return;
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown, phase]);

  useEffect(() => {
    if (loaded) {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...stats, character, difficulty, soundOn, theme, lastParagraph: paragraph }));
      } catch (error) {
        console.error("Could not save TypeRush preferences.", error);
      }
    }
  }, [character, difficulty, loaded, paragraph, soundOn, stats, theme]);

  function chooseDifficulty(next: Difficulty) {
    setDifficulty(next);
    setParagraph(getRandomParagraph(next, paragraph));
  }

  function newParagraph() {
    setParagraph(getRandomParagraph(difficulty, paragraph));
  }

  function selectSection(next: Section) {
    setSection(next);
    if (phase === "complete") setPhase("idle");
  }

  const navItems: { id: Section; label: string; icon: typeof Home }[] = [
    { id: "home", label: "Home", icon: Home },
    { id: "practice", label: "Practice", icon: Keyboard },
    { id: "leaderboard", label: "Leaderboard", icon: BarChart3 },
    { id: "about", label: "About", icon: Info },
  ];

  return (
    <main className="relative min-h-screen overflow-hidden" data-theme={theme}>
      <div aria-hidden className="grid-bg pointer-events-none absolute inset-x-0 top-0 h-[540px] opacity-70" />
      <div className="relative mx-auto max-w-[1180px] px-5 pb-12 sm:px-8">
        <header className="flex h-[78px] items-center justify-between border-b border-white/[.07]">
          <button aria-label="TypeRush home" className="border-0 bg-transparent p-0" onClick={() => selectSection("home")}>
            <Logo />
          </button>
          <nav aria-label="Main navigation" className="hidden items-center gap-1 sm:flex">
            {navItems.map(({ id, label }) => (
              <button
                aria-current={section === id ? "page" : undefined}
                className={`rounded-full px-4 py-2 text-[13px] font-medium transition ${
                  section === id ? "bg-white/[.09] text-white" : "text-[#898a98] hover:bg-white/[.05] hover:text-white"
                }`}
                key={id}
                onClick={() => selectSection(id)}
              >
                {label}
              </button>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <button
              aria-label={theme === "night" ? "Switch to day mode" : "Switch to night mode"}
              className="grid h-9 w-9 place-items-center rounded-full border border-white/[.09] bg-white/[.025] text-[#a3a4b0] transition hover:text-white"
              onClick={() => setTheme((previous) => previous === "night" ? "day" : "night")}
              title={theme === "night" ? "Switch to day mode" : "Switch to night mode"}
            >
              {theme === "night" ? <Sun size={16} /> : <Moon size={16} />}
            </button>
            <button
              aria-label={soundOn ? "Mute sound" : "Turn sound on"}
              className="grid h-9 w-9 place-items-center rounded-full border border-white/[.09] bg-white/[.025] text-[#a3a4b0] transition hover:text-white"
              onClick={() => setSoundOn((previous) => !previous)}
              title={soundOn ? "Mute sound effects" : "Enable sound effects"}
            >
              {soundOn ? <Volume2 size={16} /> : <VolumeX size={16} />}
            </button>
            <button
              className="hidden rounded-full border border-white/[.1] px-4 py-2 text-xs font-semibold text-[#d3d1db] transition hover:border-[#b7f36b]/50 hover:text-[#b7f36b] sm:block"
              onClick={() => selectSection("leaderboard")}
            >
              <span className="flex items-center gap-2"><Trophy size={14} /> Your stats</span>
            </button>
          </div>
        </header>

        <nav aria-label="Mobile navigation" className="flex justify-between gap-1 border-b border-white/[.06] py-2 sm:hidden">
          {navItems.map(({ id, label, icon: Icon }) => (
            <button
              aria-current={section === id ? "page" : undefined}
              className={`flex flex-1 flex-col items-center gap-1 rounded-xl py-2 text-[10px] ${section === id ? "text-[#b7f36b]" : "text-[#777987]"}`}
              key={id}
              onClick={() => selectSection(id)}
            >
              <Icon size={16} />{label}
            </button>
          ))}
        </nav>

        <AnimatePresence mode="wait">
          {section === "home" && phase === "idle" && (
            <motion.div
              animate={{ opacity: 1, y: 0 }}
              className="pb-6"
              exit={{ opacity: 0, y: -8 }}
              initial={{ opacity: 0, y: 8 }}
              key="home"
              transition={{ duration: 0.22 }}
            >
              <section className="relative grid min-h-[480px] items-center gap-8 overflow-hidden py-12 md:grid-cols-[1.05fr_.95fr] md:py-16">
                <div className="relative z-10 max-w-[570px]">
                  <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#b7f36b]/20 bg-[#b7f36b]/[.07] px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[.13em] text-[#c5f78c]">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#b7f36b]" /> YOUR KEYBOARD. YOUR RACE.
                  </div>
                  <h1 className="display max-w-[620px] text-[clamp(3.1rem,7vw,5.7rem)] font-bold leading-[.99] tracking-[-.075em] text-white">
                    Type Fast.<br />Run <span className="relative text-[#b7f36b]">Faster<span className="absolute -bottom-1 left-0 h-[3px] w-full rounded-full bg-[#b7f36b]/50" /></span>
                    <span className="text-[#b7f36b]">.</span>
                  </h1>
                  <p className="mt-6 max-w-[430px] text-base leading-7 text-[#9293a0] sm:text-[17px]">
                    Test your typing speed and race your way to victory. Every keystroke gets you closer to the finish.
                  </p>
                  <div className="mt-8 flex flex-wrap items-center gap-4">
                    <button
                      className="group flex items-center gap-3 rounded-xl bg-[#b7f36b] px-6 py-4 text-[13px] font-extrabold tracking-[.08em] text-[#151811] shadow-[0_8px_32px_rgba(183,243,107,.18)] transition hover:-translate-y-0.5 hover:bg-[#c8ff80] hover:shadow-[0_12px_42px_rgba(183,243,107,.25)]"
                      onClick={() => selectSection("practice")}
                    >
                      <Play fill="currentColor" size={15} /> START RACING <ArrowRight className="transition group-hover:translate-x-1" size={16} />
                    </button>
                    <span className="flex items-center gap-2 text-xs text-[#81828f]"><Keyboard size={14} /> No sign-up. Just type.</span>
                  </div>
                  <div className="mt-11 grid max-w-[480px] grid-cols-3 gap-3">
                    <div className="border-l border-white/[.1] pl-3.5"><p className="mono text-[22px] font-medium text-white">{stats.bestWpm || "—"}<span className="ml-1 text-[11px] text-[#8b8b98]">WPM</span></p><p className="mt-1 text-[10px] uppercase tracking-[.1em] text-[#777987]">Personal best</p></div>
                    <div className="border-l border-white/[.1] pl-3.5"><p className="mono text-[22px] font-medium text-white">{stats.totalRaces}</p><p className="mt-1 text-[10px] uppercase tracking-[.1em] text-[#777987]">Races completed</p></div>
                    <div className="border-l border-white/[.1] pl-3.5"><p className="mono text-[22px] font-medium text-white">{stats.bestAccuracy ? `${stats.bestAccuracy}%` : "—"}</p><p className="mt-1 text-[10px] uppercase tracking-[.1em] text-[#777987]">Best accuracy</p></div>
                  </div>
                </div>
                <div className="relative flex min-h-[330px] items-center justify-center">
                  <div className="absolute h-[330px] w-[330px] rounded-full border border-[#a78bfa]/10 bg-[radial-gradient(circle,rgba(167,139,250,.12),rgba(167,139,250,.015)_54%,transparent_70%)] sm:h-[390px] sm:w-[390px]" />
                  <div className="absolute right-[4%] top-[15%] h-2 w-2 rounded-full bg-[#b7f36b] shadow-[0_0_16px_#b7f36b]" />
                  <div className="absolute left-[8%] top-[28%] h-1.5 w-1.5 rounded-full bg-[#a78bfa] shadow-[0_0_12px_#a78bfa]" />
                  <div className="absolute right-[12%] bottom-[23%] h-1.5 w-1.5 rounded-full bg-[#67d9ff] shadow-[0_0_12px_#67d9ff]" />
                  <div className="relative w-full max-w-[440px] rotate-[-4deg] rounded-2xl border border-white/[.1] bg-[#12131d]/90 p-4 shadow-[0_32px_90px_rgba(0,0,0,.55)] backdrop-blur-xl">
                    <div className="mb-3 flex items-center justify-between">
                      <div className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-[#b7f36b]" /><span className="mono text-[10px] uppercase tracking-[.12em] text-[#9a9ba8]">LIVE RACE</span></div>
                      <span className="mono text-[10px] text-[#7b7c88]">01 / 03</span>
                    </div>
                    <div className="track-lines relative h-[125px] overflow-hidden rounded-xl border border-white/[.06] bg-[#171823]">
                      <div className="absolute inset-0 flex flex-col justify-center gap-[39px]">
                        <div className="h-px bg-white/[.05]" /><div className="h-px bg-white/[.05]" />
                      </div>
                      <div className="absolute bottom-3 left-[11%] text-[9px] font-bold text-white/20">START</div>
                      <div className="absolute bottom-3 right-[5%] h-[83px] border-l-2 border-dashed border-white/30" />
                      <motion.div animate={{ x: [0, 8, 0] }} className="absolute bottom-[34px] left-[28%]" transition={{ duration: .28, repeat: Infinity }}>
                        <RacerAvatar character="ninja" running size={65} wpm={76} />
                      </motion.div>
                      <div className="absolute right-[7%] top-3 rounded-md bg-[#b7f36b]/10 px-2 py-1 text-[9px] font-bold text-[#b7f36b]">FINISH</div>
                    </div>
                    <div className="mt-3 flex items-center justify-between rounded-lg border border-white/[.06] bg-[#0c0d13] px-3 py-2.5">
                      <span className="mono text-[11px] text-[#a8a9b5]">the quick brown fox jumps</span>
                      <Keyboard size={14} className="text-[#b7f36b]" />
                    </div>
                    <div className="mt-3 grid grid-cols-3 gap-2">
                      <div className="rounded-lg bg-white/[.035] p-2"><span className="mono text-[15px] text-white">76</span><span className="ml-1 text-[9px] text-[#858693]">WPM</span></div>
                      <div className="rounded-lg bg-white/[.035] p-2"><span className="mono text-[15px] text-[#b7f36b]">98%</span><span className="ml-1 text-[9px] text-[#858693]">ACC</span></div>
                      <div className="rounded-lg bg-white/[.035] p-2"><span className="mono text-[15px] text-white">62%</span><span className="ml-1 text-[9px] text-[#858693]">DONE</span></div>
                    </div>
                  </div>
                  <div className="absolute bottom-[7%] right-[4%] rounded-xl border border-white/[.08] bg-[#11121b] px-3 py-2 shadow-xl sm:right-[-2%]">
                    <span className="flex items-center gap-2 text-[11px] font-medium text-[#d6d5de]"><Flame className="text-[#ffad72]" size={14} /> Keep your streak alive</span>
                  </div>
                </div>
              </section>
              <section className="grid gap-3 border-t border-white/[.07] pt-6 sm:grid-cols-3">
                {[
                  { icon: Zap, title: "Type to accelerate", copy: "Every correct keystroke sends your racer forward." },
                  { icon: Target, title: "Find your flow", copy: "Build a steady rhythm and watch your speed climb." },
                  { icon: Trophy, title: "Beat your best", copy: "Track your progress and come back for a new record." },
                ].map(({ icon: Icon, title, copy }) => (
                  <div className="flex items-start gap-3 rounded-xl border border-white/[.055] bg-white/[.018] p-4" key={title}>
                    <div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#a78bfa]/10 text-[#b9a2ff]"><Icon size={16} /></div>
                    <div><h2 className="text-[13px] font-semibold text-[#e5e3eb]">{title}</h2><p className="mt-1 text-[11px] leading-5 text-[#838491]">{copy}</p></div>
                  </div>
                ))}
              </section>
            </motion.div>
          )}

          {section === "practice" && (
            <motion.section
              animate={{ opacity: 1, y: 0 }}
              className="mx-auto max-w-[980px] py-8 sm:py-11"
              exit={{ opacity: 0, y: -8 }}
              initial={{ opacity: 0, y: 8 }}
              key="practice"
              transition={{ duration: .22 }}
            >
              <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <div className="mb-2 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[.16em] text-[#b7f36b]"><span className="h-1.5 w-1.5 rounded-full bg-[#b7f36b]" /> THE TRACK IS YOURS</div>
                  <h1 className="display text-[32px] font-bold tracking-[-.055em] sm:text-[38px]">Ready, set, <span className="text-[#b7f36b]">type.</span></h1>
                </div>
                <div className="flex items-center gap-2 rounded-full border border-white/[.08] bg-white/[.025] px-3 py-2 text-[11px] text-[#9a9ba7]">
                  <Keyboard size={14} className="text-[#b7f36b]" /> Use your keyboard to move
                </div>
              </div>

              {phase === "idle" && (
                <div className="mb-4 grid gap-4 md:grid-cols-[1fr_1.25fr]">
                  <div className="rounded-2xl border border-white/[.08] bg-[#101119] p-4 sm:p-5">
                    <div className="mb-3 flex items-center justify-between"><h2 className="text-[12px] font-bold uppercase tracking-[.12em] text-[#adaeba]">Choose your racer</h2><Sparkles size={15} className="text-[#a78bfa]" /></div>
                    <div className="grid grid-cols-3 gap-2">
                      {CHARACTER_OPTIONS.map((option) => (
                        <button
                          aria-pressed={character === option.id}
                          className={`relative flex min-h-[112px] flex-col items-center justify-center rounded-xl border px-2 py-2 transition ${
                            character === option.id ? "border-[#b7f36b]/55 bg-[#b7f36b]/[.07]" : "border-white/[.07] bg-white/[.015] hover:border-white/[.17]"
                          }`}
                          key={option.id}
                          onClick={() => setCharacter(option.id)}
                        >
                          {character === option.id && <span className="absolute right-2 top-2 text-[#b7f36b]"><Check size={12} /></span>}
                          <RacerAvatar character={option.id} size={49} />
                          <span className="mt-1 text-[11px] font-bold text-[#e9e7ef]">{option.name}</span>
                          <span className="mt-0.5 text-[9px] text-[#7e7f8c]">{option.detail}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="rounded-2xl border border-white/[.08] bg-[#101119] p-4 sm:p-5">
                    <div className="mb-3 flex items-center justify-between"><h2 className="text-[12px] font-bold uppercase tracking-[.12em] text-[#adaeba]">Tune your race</h2><Timer size={15} className="text-[#a78bfa]" /></div>
                    <div className="mb-4 flex flex-wrap gap-2">
                      {TIME_OPTIONS.map(({ seconds, label }) => (
                        <button aria-pressed={duration === seconds} className={`rounded-lg border px-3 py-2 text-[11px] font-semibold transition ${duration === seconds ? "border-[#a78bfa]/50 bg-[#a78bfa]/10 text-[#d0c3ff]" : "border-white/[.07] text-[#999aa7] hover:border-white/20 hover:text-white"}`} key={seconds} onClick={() => setDuration(seconds)}>{label}</button>
                      ))}
                    </div>
                    <div className="mb-3 flex flex-wrap gap-2">
                      {(["Easy", "Medium", "Hard"] as const).map((level) => (
                        <button aria-pressed={difficulty === level} className={`rounded-lg border px-3 py-1.5 text-[10px] font-semibold transition ${difficulty === level ? "border-[#b7f36b]/45 bg-[#b7f36b]/[.08] text-[#c5f78c]" : "border-white/[.07] text-[#8a8b97] hover:border-white/20 hover:text-white"}`} key={level} onClick={() => chooseDifficulty(level)}>{level}</button>
                      ))}
                    </div>
                    <p className="text-[10px] text-[#777987]">{difficulty === "Easy" ? "Simple words, easy does it." : difficulty === "Hard" ? "Punctuation, tricky words, no mercy." : "Everyday sentences, just right."}</p>
                  </div>
                </div>
              )}

              <div className="relative overflow-hidden rounded-2xl border border-white/[.09] bg-[#101119] shadow-[0_24px_70px_rgba(0,0,0,.24)]">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[.07] px-4 py-3 sm:px-5">
                  <div className="flex items-center gap-2"><span className="grid h-7 w-7 place-items-center rounded-lg bg-[#b7f36b]/10 text-[#b7f36b]"><Zap fill="currentColor" size={14} /></span><span className="text-[11px] font-semibold text-[#dedce5]">{difficulty} sprint</span><span className="hidden rounded-md bg-white/[.05] px-2 py-1 text-[9px] text-[#858692] sm:inline">{formatDuration(duration)}</span></div>
                  <div className="flex items-center gap-2">
                    {phase === "idle" && <button className="flex items-center gap-1.5 rounded-lg border border-white/[.08] px-2.5 py-1.5 text-[10px] text-[#9d9eaa] transition hover:border-white/20 hover:text-white" onClick={newParagraph}><RotateCcw size={12} /> New paragraph</button>}
                    {phase === "racing" && <button className="flex items-center gap-1.5 rounded-lg border border-white/[.08] px-2.5 py-1.5 text-[10px] text-[#9d9eaa] transition hover:border-white/20 hover:text-white" onClick={() => beginRace()}><RotateCcw size={12} /> Restart race</button>}
                    {phase === "racing" && <button aria-label={soundOn ? "Mute" : "Unmute"} className="grid h-8 w-8 place-items-center rounded-lg border border-white/[.08] text-[#9a9ba7] hover:text-white" onClick={() => setSoundOn((previous) => !previous)}>{soundOn ? <Volume2 size={14} /> : <VolumeX size={14} />}</button>}
                  </div>
                </div>

                <div className="relative">
                  <div className="track-lines relative h-[174px] overflow-hidden bg-[#151620] sm:h-[198px]">
                    <div className="absolute inset-x-0 top-1/2 h-px bg-white/[.05]" />
                    <div className="absolute inset-x-0 top-[73%] h-px bg-white/[.05]" />
                    <div className="absolute inset-x-0 top-[27%] h-px bg-white/[.05]" />
                    <div className="absolute bottom-3 left-[5%] text-[8px] font-bold tracking-[.1em] text-white/35 sm:text-[9px]">START</div>
                    <div className="absolute bottom-3 right-[4%] text-[8px] font-bold tracking-[.1em] text-white/45 sm:text-[9px]">FINISH</div>
                    <div aria-hidden className="absolute bottom-8 left-[5.5%] h-[118px] w-2 opacity-50 sm:bottom-9 sm:h-[136px]">
                      <div className="h-full w-full border-x border-white/20 bg-[linear-gradient(45deg,rgba(255,255,255,.55)_25%,transparent_25%,transparent_75%,rgba(255,255,255,.55)_75%),linear-gradient(45deg,rgba(255,255,255,.55)_25%,transparent_25%,transparent_75%,rgba(255,255,255,.55)_75%)] bg-[length:8px_8px] bg-[position:0_0,4px_4px]" />
                    </div>
                    <div aria-hidden className="absolute bottom-8 right-[5%] h-[118px] border-l-2 border-dashed border-[#b7f36b]/55 sm:bottom-9 sm:h-[136px]" />
                    <motion.div
                      animate={{ left: `${7 + progress * 0.86}%` }}
                      className="absolute bottom-[25px] z-10 -translate-x-1/2 sm:bottom-[28px]"
                      initial={false}
                      style={{ transition: "left 240ms cubic-bezier(.2,.8,.2,1)" }}
                    >
                      <RacerAvatar character={character} running={phase === "racing" && wpm > 0} victory={phase === "complete"} size={62} wpm={wpm} />
                    </motion.div>
                    <div className="absolute right-[7%] top-3 hidden rounded-full border border-[#b7f36b]/15 bg-[#b7f36b]/[.06] px-2.5 py-1 text-[9px] font-bold uppercase tracking-[.1em] text-[#b7f36b] sm:block">Finish line</div>
                    {phase === "countdown" && (
                      <div className="absolute inset-0 z-20 grid place-items-center bg-[#0a0b11]/75 backdrop-blur-[2px]">
                        <motion.div animate={{ opacity: 1, scale: 1 }} className="display text-[70px] font-bold tracking-[-.08em] text-[#b7f36b] drop-shadow-[0_0_32px_rgba(183,243,107,.5)] sm:text-[86px]" initial={{ opacity: 0, scale: .7 }} key={countdown} transition={{ duration: .28 }}>{countdown}</motion.div>
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-3 border-y border-white/[.055] bg-[#0d0e14] px-4 py-2.5 sm:px-5">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/[.07]">
                      <motion.div animate={{ width: `${progress}%` }} className="h-full rounded-full bg-gradient-to-r from-[#9d81f3] to-[#b7f36b]" initial={false} transition={{ duration: .25 }} />
                    </div>
                    <span className="mono min-w-[36px] text-right text-[10px] text-[#b7f36b]">{progress}%</span>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-y-4 border-b border-white/[.07] px-4 py-4 sm:grid-cols-6 sm:px-5 sm:py-5">
                  <Metric accent="text-[#b7f36b]" label="WPM" value={wpm} />
                  <Metric label="Accuracy" suffix="%" value={accuracy} />
                  <Metric label="Correct" value={correct} />
                  <Metric accent={incorrect ? "text-[#ff858f]" : "text-white"} label="Incorrect" value={incorrect} />
                  <Metric label="Elapsed" value={formatTime(elapsed)} />
                  <Metric accent={remaining <= 5 && phase === "racing" ? "text-[#ff858f]" : "text-white"} label="Time left" value={formatTime(remaining)} />
                </div>

                <div className="px-4 py-5 sm:px-6 sm:py-6">
                  {phase === "complete" ? (
                    <div className="relative overflow-hidden rounded-xl border border-[#b7f36b]/15 bg-[radial-gradient(ellipse_at_50%_-20%,rgba(183,243,107,.12),transparent_66%),#11121a] px-5 py-7 text-center sm:px-10 sm:py-9">
                      <div aria-hidden className="pointer-events-none absolute inset-x-[10%] top-0 h-full overflow-hidden">
                        {Array.from({ length: 28 }, (_, index) => (
                          <span className="confetti absolute top-0 h-2 w-1.5 rounded-[1px]" key={index} style={{ backgroundColor: CONFETTI_COLORS[index % CONFETTI_COLORS.length], left: `${(index * 37) % 100}%`, "--delay": `${(index % 8) * -.31}s` } as CSSProperties} />
                        ))}
                      </div>
                      <div className="relative z-10">
                        <span className="mx-auto grid h-11 w-11 place-items-center rounded-2xl border border-[#b7f36b]/20 bg-[#b7f36b]/10 text-[#b7f36b]"><Trophy size={21} /></span>
                        <p className="mt-4 text-[10px] font-bold uppercase tracking-[.18em] text-[#b7f36b]">{newRecord ? "NEW PERSONAL BEST!" : paragraphFinished ? "RACE COMPLETE" : "TIME'S UP"}</p>
                        <h2 className="display mt-1 text-[27px] font-bold tracking-[-.04em] text-white">{newRecord ? "Look at you go." : paragraphFinished ? "Nice run, racer." : "Time's up. Good effort."}</h2>
                        <div className="mx-auto mt-6 grid max-w-[610px] grid-cols-2 gap-3 sm:grid-cols-4">
                          {[{ label: "Final WPM", value: wpm, suffix: "" }, { label: "Accuracy", value: accuracy, suffix: "%" }, { label: "Total time", value: formatTime(elapsed), suffix: "" }, { label: "Characters", value: `${correct}/${incorrect}`, suffix: "✓ / ✕" }].map((item) => (
                            <div className="rounded-xl border border-white/[.07] bg-black/20 px-3 py-3" key={item.label}><p className="mono text-xl font-medium text-white">{item.value}<span className="ml-1 text-[10px] text-[#8d8e9a]">{item.suffix}</span></p><p className="mt-1 text-[9px] uppercase tracking-[.1em] text-[#858693]">{item.label}</p></div>
                          ))}
                        </div>
                        <p className="mt-4 flex items-center justify-center gap-1.5 text-[10px] text-[#b5b4c0]"><Medal className="text-[#b7f36b]" size={13} /> {newRecord ? "You just set a new all-time personal best!" : `${stats.totalRaces} race${stats.totalRaces === 1 ? "" : "s"} in the books. Your best: ${stats.bestWpm} WPM.`}</p>
                        <div className="mt-6 flex flex-wrap justify-center gap-2.5">
                          <button className="flex items-center gap-2 rounded-lg bg-[#b7f36b] px-4 py-2.5 text-[11px] font-bold text-[#151811] transition hover:bg-[#c8ff80]" onClick={() => beginRace()}><RotateCcw size={14} /> Race again</button>
                          <button className="flex items-center gap-2 rounded-lg border border-white/[.1] px-4 py-2.5 text-[11px] font-semibold text-[#d0ced8] transition hover:bg-white/[.05]" onClick={() => { resetRace(); setSection("home"); }}><Home size={14} /> Back to home</button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="relative h-[68px] overflow-y-auto scrollbar-hide sm:h-[72px]" onClick={() => { if (phase === "idle") beginRace(); else if (phase === "racing") inputRef.current?.focus(); }} ref={typingViewportRef}>
                        <div aria-label="Typing passage" className={`mono whitespace-pre-wrap text-[15px] leading-[2.25] tracking-[.01em] sm:text-[17px] sm:leading-[2.1] ${phase === "racing" ? "select-none" : ""}`}>
                          {paragraph.split("").map((letter, index) => {
                            const entry = typed[index];
                            const current = index === typed.length && phase === "racing";
                            const className = entry?.correct ? "text-[#b7f36b]" : entry ? "rounded-sm bg-[#ff727e]/15 text-[#ff858f] underline decoration-[#ff727e]/70 underline-offset-4" : "text-[#777987]";
                            return <span aria-current={current ? "true" : undefined} className={`${className} ${current ? "rounded-[2px] border-l-2 border-[#b7f36b] bg-[#b7f36b]/[.09] text-[#d7d4e0] shadow-[-4px_0_16px_rgba(183,243,107,.13)]" : ""}`} key={`${index}-${letter}`} ref={current ? currentCharacterRef : null}>{letter}</span>;
                          })}
                        </div>
                        <textarea
                          aria-label="Type the passage here"
                          autoCapitalize="off"
                          autoComplete="off"
                          autoCorrect="off"
                          className="absolute inset-0 z-10 h-full w-full resize-none overflow-hidden border-0 bg-transparent p-0 text-transparent opacity-0 outline-none"
                          inputMode="text"
                          onChange={(event) => {
                            const value = event.currentTarget.value;
                            const currentValue = typed.map((entry) => entry.character).join("");
                            if (value.startsWith(currentValue)) {
                              processCharacters(value.slice(currentValue.length));
                            } else if (currentValue.startsWith(value)) {
                              setTyped((previous) => previous.slice(0, value.length));
                            } else {
                              event.currentTarget.value = currentValue;
                            }
                          }}
                          onFocus={(event) => event.currentTarget.setSelectionRange(event.currentTarget.value.length, event.currentTarget.value.length)}
                          ref={inputRef}
                          spellCheck={false}
                          value={typed.map((entry) => entry.character).join("")}
                        />
                      </div>
                      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2 text-[10px] text-[#858693]">
                          {phase === "racing" ? <><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#b7f36b]" /> Keep going — your racer is listening.</> : phase === "countdown" ? "Get ready to type..." : "Press start, then type the highlighted text. Tap the text on mobile."}
                        </div>
                        {phase === "idle" && <button className="flex items-center gap-2 rounded-lg bg-[#b7f36b] px-4 py-2.5 text-[11px] font-bold text-[#151811] transition hover:bg-[#c8ff80]" onClick={() => beginRace()}><Play fill="currentColor" size={13} /> Start race</button>}
                        {phase === "racing" && <button className="flex items-center gap-1 text-[10px] text-[#888995] hover:text-white" onClick={resetRace}><X size={12} /> End race</button>}
                      </div>
                    </>
                  )}
                </div>
              </div>
              <p className="mt-4 text-center text-[10px] text-[#696a77]">Tip: accuracy counts. You can press Backspace to fix the last character, or Esc to restart.</p>
            </motion.section>
          )}

          {section === "leaderboard" && (
            <motion.section animate={{ opacity: 1, y: 0 }} className="mx-auto max-w-[900px] py-10 sm:py-14" exit={{ opacity: 0, y: -8 }} initial={{ opacity: 0, y: 8 }} key="leaderboard" transition={{ duration: .22 }}>
              <div className="mb-7 flex items-end justify-between gap-4">
                <div><div className="mb-2 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[.16em] text-[#b7f36b]"><BarChart3 size={13} /> YOUR PERSONAL DASHBOARD</div><h1 className="display text-[34px] font-bold tracking-[-.06em] sm:text-[42px]">The numbers <span className="text-[#b7f36b]">don't lie.</span></h1><p className="mt-2 text-sm text-[#898a97]">Your progress, saved right here on this device.</p></div>
                <button className="hidden items-center gap-2 rounded-lg border border-white/[.09] px-3 py-2 text-[11px] font-medium text-[#b6b5c1] hover:bg-white/[.04] sm:flex" onClick={() => selectSection("practice")}><Play size={13} /> New race</button>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                {[
                  { icon: Zap, label: "Personal best", value: stats.bestWpm || "—", unit: "WPM", tint: "text-[#b7f36b]", bg: "bg-[#b7f36b]/[.08]" },
                  { icon: Target, label: "Best accuracy", value: stats.bestAccuracy ? `${stats.bestAccuracy}%` : "—", unit: "", tint: "text-[#a78bfa]", bg: "bg-[#a78bfa]/[.09]" },
                  { icon: Trophy, label: "Races completed", value: stats.totalRaces, unit: "RACES", tint: "text-[#67d9ff]", bg: "bg-[#67d9ff]/[.08]" },
                ].map(({ icon: Icon, label, value, unit, tint, bg }) => (
                  <div className="rounded-2xl border border-white/[.08] bg-[#101119] p-5" key={label}>
                    <div className={`mb-5 grid h-9 w-9 place-items-center rounded-xl ${bg} ${tint}`}><Icon size={17} /></div>
                    <p className="mono text-[32px] font-medium leading-none text-white">{value}<span className="ml-2 text-[10px] text-[#858693]">{unit}</span></p>
                    <p className="mt-2 text-[11px] text-[#858693]">{label}</p>
                  </div>
                ))}
              </div>
              <div className="mt-6 overflow-hidden rounded-2xl border border-white/[.08] bg-[#101119]">
                <div className="flex items-center justify-between border-b border-white/[.07] px-5 py-4"><h2 className="flex items-center gap-2 text-[13px] font-semibold text-[#e1dfe8]"><History className="text-[#a78bfa]" size={15} /> Recent races</h2><span className="text-[10px] text-[#777987]">Last 10 races</span></div>
                {stats.history.length ? (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[550px] text-left">
                      <thead><tr className="text-[9px] uppercase tracking-[.13em] text-[#757683]"><th className="px-5 py-3 font-semibold">Race</th><th className="px-3 py-3 font-semibold">WPM</th><th className="px-3 py-3 font-semibold">Accuracy</th><th className="px-3 py-3 font-semibold">Duration</th><th className="px-5 py-3 text-right font-semibold">When</th></tr></thead>
                      <tbody>{stats.history.map((race, index) => (
                        <tr className="border-t border-white/[.055] text-[11px] text-[#c4c3ce]" key={`${race.date}-${index}`}>
                          <td className="px-5 py-3.5"><span className="flex items-center gap-2"><span className="grid h-7 w-7 place-items-center rounded-lg bg-white/[.04]"><RacerAvatar character={race.character} size={25} /></span>{race.difficulty} · {race.character}</span></td>
                          <td className="mono px-3 py-3.5 text-[#b7f36b]">{race.wpm}</td><td className="mono px-3 py-3.5">{race.accuracy}%</td><td className="mono px-3 py-3.5">{formatTime(race.seconds)}</td>
                          <td className="px-5 py-3.5 text-right text-[#868793]">{new Date(race.date).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</td>
                        </tr>
                      ))}</tbody>
                    </table>
                  </div>
                ) : (
                  <div className="flex flex-col items-center px-5 py-14 text-center"><div className="grid h-12 w-12 place-items-center rounded-2xl bg-[#a78bfa]/[.09] text-[#b8a2fb]"><History size={21} /></div><h3 className="mt-4 text-sm font-semibold text-[#e2e0e9]">Your next story starts here.</h3><p className="mt-1 max-w-[300px] text-[11px] leading-5 text-[#81828f]">Finish a race and your speed, accuracy, and personal best will show up on this page.</p><button className="mt-4 flex items-center gap-2 rounded-lg bg-[#b7f36b] px-4 py-2.5 text-[11px] font-bold text-[#151811]" onClick={() => selectSection("practice")}><Play fill="currentColor" size={12} /> Start your first race</button></div>
                )}
              </div>
            </motion.section>
          )}

          {section === "about" && (
            <motion.section animate={{ opacity: 1, y: 0 }} className="mx-auto max-w-[830px] py-12 sm:py-16" exit={{ opacity: 0, y: -8 }} initial={{ opacity: 0, y: 8 }} key="about" transition={{ duration: .22 }}>
              <div className="mb-9 inline-flex items-center gap-2 rounded-full border border-[#a78bfa]/20 bg-[#a78bfa]/[.07] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[.12em] text-[#c3b4ff]"><Heart size={12} /> MADE FOR YOUR FLOW</div>
              <h1 className="display max-w-[700px] text-[clamp(2.7rem,7vw,4.6rem)] font-bold leading-[1.04] tracking-[-.07em]">A little more fun in every <span className="text-[#b7f36b]">keystroke.</span></h1>
              <p className="mt-6 max-w-[620px] text-[15px] leading-7 text-[#999aa7]">TypeRush turns a typing test into a tiny race against yourself. Find your rhythm, watch your racer sprint, and see how fast your fingers can really fly.</p>
              <div className="mt-10 grid gap-3 sm:grid-cols-2">
                {[
                  { icon: Shield, title: "Private by design", copy: "No account, no backend, no tracking. Your personal stats stay in your browser." },
                  { icon: Zap, title: "Instant feedback", copy: "Correct keys push you forward. Your runner's stride picks up as your WPM climbs." },
                  { icon: Star, title: "Your kind of challenge", copy: "Pick your racer, choose a difficulty, and set a 15-second sprint or a 2-minute run." },
                  { icon: Heart, title: "Built for everyone", copy: "A friendly place to practice, improve, and celebrate every personal best." },
                ].map(({ icon: Icon, title, copy }) => <article className="rounded-2xl border border-white/[.08] bg-[#101119] p-5" key={title}><span className="grid h-9 w-9 place-items-center rounded-xl bg-[#a78bfa]/[.1] text-[#c1b0ff]"><Icon size={17} /></span><h2 className="mt-4 text-sm font-semibold text-white">{title}</h2><p className="mt-2 text-[11px] leading-5 text-[#858693]">{copy}</p></article>)}
              </div>
              <button className="mt-7 flex items-center gap-2 rounded-lg bg-[#b7f36b] px-4 py-2.5 text-[11px] font-bold text-[#151811]" onClick={() => selectSection("practice")}>Meet your racer <ArrowRight size={14} /></button>
            </motion.section>
          )}
        </AnimatePresence>

        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[.07] py-5 text-[10px] text-[#686976]">
          <span className="flex items-center gap-2"><Logo small /><span className="hidden sm:inline">A better kind of typing test.</span></span>
          <span>Made for the love of the run <span className="text-[#b7f36b]">✳</span> Your stats stay on this device.</span>
        </footer>
      </div>
    </main>
  );
}
