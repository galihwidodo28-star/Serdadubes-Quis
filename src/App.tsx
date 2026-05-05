/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Trophy, RefreshCw, ChevronLeft, Award, Clock, Users, Play, Star, BookOpen, GraduationCap, Coins } from "lucide-react";
import { generateQuizQuestions, Question } from "./services/geminiService";

// --- Types ---
interface QuizSettings {
  kelas: string;
  mataPelajaran: string;
  materi: string;
  bobot: string;
  waktu: number;
  jumlahSoal: number;
}

interface PlayerState {
  score: number;
  answeredCount: number;
  isFinished: boolean;
  completionTime: number;
  answers: Record<number, string>;
  questions: Question[];
}

// --- Components ---

const LuxuryLogo = () => (
  <motion.div 
    initial={{ opacity: 0, y: -20 }}
    animate={{ opacity: 1, y: 0 }}
    className="flex flex-col items-center mb-8"
  >
    <div className="relative group">
      <div className="absolute -inset-2 bg-gradient-to-r from-gold via-gold-light to-gold rounded-full blur opacity-40 group-hover:opacity-75 transition duration-1000 animate-pulse"></div>
      <div className="relative flex items-center justify-center w-28 h-28 bg-midnight rounded-full border-2 border-gold shadow-[0_0_30px_rgba(212,175,55,0.3)]">
        <Trophy className="w-14 h-14 text-gold drop-shadow-[0_0_10px_rgba(212,175,55,0.8)]" />
      </div>
    </div>
    <div className="mt-6 text-center">
      <h1 className="text-5xl font-serif font-black tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-gold-light via-gold to-gold-light drop-shadow-2xl">
        SDN 2 BESUKI
      </h1>
      <h2 className="text-3xl font-bold tracking-[0.4em] text-gold/80 font-sans mt-2 drop-shadow-md uppercase">
        SERDADUBES QUIS
      </h2>
      <div className="flex items-center gap-4 mt-6">
        <div className="h-[1px] w-12 bg-gradient-to-r from-transparent to-gold opacity-50"></div>
        <p className="text-[10px] text-gold-light/40 font-mono uppercase tracking-[0.3em]">
          Design by : Galih Puji Widodo, M.Pd.
        </p>
        <div className="h-[1px] w-12 bg-gradient-to-l from-transparent to-gold opacity-50"></div>
      </div>
    </div>
  </motion.div>
);

interface TreasureChestProps {
  id: number;
  onClick: () => void;
  isAnswered: boolean;
  isCorrect?: boolean;
  key?: number | string;
}

const TreasureChest = ({ id, onClick, isAnswered, isCorrect }: TreasureChestProps) => {
  return (
    <motion.button
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      onClick={onClick}
      disabled={isAnswered}
      className={`relative w-20 h-20 md:w-24 md:h-24 flex items-center justify-center rounded-xl transition-all duration-300 group
        ${isAnswered 
          ? isCorrect ? 'bg-green-500/20 shadow-[0_0_15px_rgba(34,197,94,0.3)] border border-green-500/30' : 'bg-red-500/20 shadow-[0_0_15px_rgba(239,68,68,0.3)] border border-red-500/30'
          : 'bg-navy border border-gold/30 shadow-xl overflow-hidden'
        }`}
    >
      <div className="absolute top-1 left-1 z-10">
        <span className="text-[9px] font-bold text-gold/60 uppercase">{id < 10 ? `0${id}` : id}</span>
      </div>
      
      {isAnswered ? (
        <div className="flex flex-col items-center">
          {isCorrect ? (
             <Star className="w-8 h-8 md:w-10 md:h-10 text-yellow-400 fill-yellow-400 animate-bounce" />
          ) : (
             <div className="text-red-500 text-3xl font-black">X</div>
          )}
        </div>
      ) : (
        <div className="flex flex-col items-center gap-1 group-hover:scale-110 transition-transform">
           <div className="w-14 h-10 md:w-16 md:h-12 bg-[#5d4037] border-2 border-gold rounded-t-lg relative overflow-hidden shadow-lg">
             <div className="absolute top-1/2 left-0 w-full h-[2px] bg-gold opacity-50"></div>
             <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-3 h-3 bg-gold rounded-full ring-2 ring-[#5d4037] flex items-center justify-center">
               <div className="w-1 h-1 bg-black rounded-full" />
             </div>
           </div>
           <span className="text-xl font-serif font-black text-gold-light tracking-widest mt-1">
             {id < 10 ? `0${id}` : id}
           </span>
        </div>
      )}
    </motion.button>
  );
};

export default function App() {
  const [view, setView] = useState<"home" | "quiz">("home");
  const [isLoading, setIsLoading] = useState(false);
  const [settings, setSettings] = useState<QuizSettings>({
    kelas: "1",
    mataPelajaran: "Pendidikan Agama Islam",
    materi: "",
    bobot: "sedang",
    waktu: 60,
    jumlahSoal: 10,
  });

  const [gameState, setGameState] = useState<{
    p1: PlayerState;
    p2: PlayerState;
    timeLeft: number;
    isRunning: boolean;
  }>({
    p1: createInitialPlayerState(),
    p2: createInitialPlayerState(),
    timeLeft: 60,
    isRunning: false,
  });

  const [activeQuestion, setActiveQuestion] = useState<{player: 'p1' | 'p2', qIndex: number} | null>(null);

  const [p1ActiveQ, setP1ActiveQ] = useState<number | null>(null);
  const [p2ActiveQ, setP2ActiveQ] = useState<number | null>(null);

  function createInitialPlayerState(): PlayerState {
    return {
      score: 0,
      answeredCount: 0,
      isFinished: false,
      completionTime: 0,
      answers: {},
      questions: [],
    };
  }

  const startQuiz = async () => {
    setIsLoading(true);
    try {
      // Generate questions for both sides
      const q1 = await generateQuizQuestions(settings.kelas, settings.mataPelajaran, settings.materi, settings.bobot, settings.jumlahSoal);
      const q2 = await generateQuizQuestions(settings.kelas, settings.mataPelajaran, settings.materi, settings.bobot, settings.jumlahSoal);

      setGameState({
        p1: { ...createInitialPlayerState(), questions: q1 },
        p2: { ...createInitialPlayerState(), questions: q2 },
        timeLeft: settings.waktu,
        isRunning: true,
      });
      setP1ActiveQ(null);
      setP2ActiveQ(null);
      setView("quiz");
    } finally {
      setIsLoading(false);
    }
  };

  const restartQuiz = () => {
    setGameState(prev => ({
      ...prev,
      isRunning: false
    }));
    startQuiz();
  };

  useEffect(() => {
    let timer: any;
    if (gameState.isRunning && gameState.timeLeft > 0) {
      timer = setInterval(() => {
        setGameState((prev) => {
          const newTime = prev.timeLeft - 1;
          if (newTime <= 0) {
            // Auto finish
            return {
              ...prev,
              timeLeft: 0,
              isRunning: false,
              p1: { ...prev.p1, isFinished: true, completionTime: settings.waktu },
              p2: { ...prev.p2, isFinished: true, completionTime: settings.waktu }
            };
          }
          return { ...prev, timeLeft: newTime };
        });
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [gameState.isRunning, gameState.timeLeft, settings.waktu]);

  const handleAnswer = (playerKey: 'p1' | 'p2', questionIndex: number, selectedAnswer: string) => {
    const player = gameState[playerKey];
    const question = player.questions[questionIndex];
    
    // Logic to determine if correct
    const actualIsCorrect = selectedAnswer === question.answer.charAt(0);

    const pointsPerQuestion = 100 / settings.jumlahSoal;
    const newAnswers = { ...player.answers, [questionIndex]: selectedAnswer };
    const newAnsweredCount = player.answeredCount + 1;
    const newScore = actualIsCorrect ? player.score + pointsPerQuestion : player.score;
    
    const isNowFinished = newAnsweredCount === settings.jumlahSoal;
    const currentTimeUsed = settings.waktu - gameState.timeLeft;

    setGameState(prev => ({
      ...prev,
      [playerKey]: {
        ...player,
        answers: newAnswers,
        answeredCount: newAnsweredCount,
        score: Math.round(newScore * 10) / 10, // Keep 1 decimal if needed, usually round
        isFinished: isNowFinished,
        completionTime: isNowFinished ? currentTimeUsed : 0
      }
    }));
    
    // Delay closing to show feedback
    setTimeout(() => {
      if (playerKey === 'p1') setP1ActiveQ(null);
      else setP2ActiveQ(null);
    }, 3000);
  };

  return (
    <div className="min-h-screen bg-midnight text-white font-sans selection:bg-gold/30 overflow-x-hidden relative flex flex-col">
      {/* Background Decor */}
      <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none opacity-40">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-500/10 blur-[120px] rounded-full"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-red-500/10 blur-[120px] rounded-full"></div>
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/dark-wood.png')] opacity-20"></div>
      </div>

      <div className="relative z-10 w-full flex-1 flex flex-col">
        {view === "home" ? (
          <div className="flex flex-col items-center justify-center min-h-[80vh] px-4">
            <LuxuryLogo />
            
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="w-full max-w-2xl bg-navy/80 backdrop-blur-xl border-t-2 border-gold rounded-3xl p-8 shadow-2xl relative overflow-hidden"
            >
              <div className="absolute -bottom-1 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-gold to-transparent opacity-50"></div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <label className="text-xs uppercase tracking-widest text-gold mb-1 flex items-center gap-2 font-bold">
                      <GraduationCap className="w-3 h-3" /> Kelas
                    </label>
                    <select 
                      value={settings.kelas}
                      onChange={e => setSettings({...settings, kelas: e.target.value})}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-gold/50 appearance-none text-white lg:hover:bg-white/10 transition-colors"
                    >
                      {[1,2,3,4,5,6].map(k => <option key={k} value={k} className="bg-midnight">{k}</option>)}
                    </select>
                  </div>

                  <div>
                    <label className="text-xs uppercase tracking-widest text-gold mb-1 flex items-center gap-2 font-bold">
                       <BookOpen className="w-3 h-3" /> Mata Pelajaran
                    </label>
                    <select 
                       value={settings.mataPelajaran}
                       onChange={e => setSettings({...settings, mataPelajaran: e.target.value})}
                       className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-gold/50 text-white lg:hover:bg-white/10 transition-colors"
                    >
                      {["Pendidikan Agama Islam", "Pendidikan Pancasila", "Bahasa Indonesia", "Matematika", "IPAS", "PJOK", "Seni Budaya", "Bahasa Inggris"].map(m => (
                        <option key={m} value={m} className="bg-midnight">{m}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-xs uppercase tracking-widest text-gold mb-1 font-bold">Materi</label>
                    <input 
                      type="text"
                      placeholder="Contoh: Pecahan, Hewan, dll"
                      value={settings.materi}
                      onChange={e => setSettings({...settings, materi: e.target.value})}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-gold/50 placeholder:text-white/20"
                    />
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="text-xs uppercase tracking-widest text-gold mb-1 font-bold">Bobot Soal</label>
                    <select 
                       value={settings.bobot}
                       onChange={e => setSettings({...settings, bobot: e.target.value})}
                       className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-gold/50 text-white lg:hover:bg-white/10 transition-colors"
                    >
                      {["mudah", "sedang", "sulit", "campuran"].map(b => <option key={b} value={b} className="bg-midnight">{b}</option>)}
                    </select>
                  </div>

                  <div>
                    <label className="text-xs uppercase tracking-widest text-gold mb-1 flex items-center gap-2 font-bold">
                      <Clock className="w-3 h-3" /> Waktu (Detik)
                    </label>
                    <select 
                       value={settings.waktu}
                       onChange={e => setSettings({...settings, waktu: parseInt(e.target.value)})}
                       className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-gold/50 text-white lg:hover:bg-white/10 transition-colors"
                    >
                      {[30, 60, 90, 120, 150, 180].map(w => <option key={w} value={w} className="bg-midnight">{w}</option>)}
                    </select>
                  </div>

                  <div>
                    <label className="text-xs uppercase tracking-widest text-gold mb-1 font-bold">Jumlah Soal</label>
                    <select 
                       value={settings.jumlahSoal}
                       onChange={e => setSettings({...settings, jumlahSoal: parseInt(e.target.value)})}
                       className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-gold/50 text-white lg:hover:bg-white/10 transition-colors"
                    >
                      {[5, 10, 15, 20].map(j => <option key={j} value={j} className="bg-midnight">{j}</option>)}
                    </select>
                  </div>
                </div>
              </div>

              <motion.button
                whileHover={{ scale: 1.02, boxShadow: "0 0 30px rgba(212,175,55,0.4)" }}
                whileTap={{ scale: 0.98 }}
                onClick={startQuiz}
                className="w-full mt-10 bg-gold text-midnight py-4 rounded-2xl font-black flex items-center justify-center gap-3 text-lg uppercase tracking-widest"
              >
                <Play className="w-6 h-6 fill-midnight" /> Mulai Bertanding
              </motion.button>
            </motion.div>
          </div>
        ) : (
          <div className="flex flex-col h-screen overflow-hidden">
            {/* Immersive Header */}
            <header className="h-24 bg-gradient-to-b from-navy to-midnight border-b-2 border-gold flex items-center justify-between px-8 shrink-0 z-20">
              <div className="flex flex-col">
                <span className="text-gold text-[10px] font-bold tracking-[0.3em] uppercase">SDN 2 BESUKI</span>
                <h1 className="text-3xl lg:text-4xl font-serif font-black tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-gold-light via-gold to-gold-light drop-shadow-lg leading-none">
                  SERDADUBES QUIS
                </h1>
              </div>
              
              <div className="flex flex-col items-center">
                <div className="bg-gold text-midnight px-8 py-1 rounded-full font-bold text-3xl shadow-[0_0_20px_rgba(212,175,55,0.4)] font-mono">
                  {Math.floor(gameState.timeLeft / 60)}:{(gameState.timeLeft % 60).toString().padStart(2, '0')}
                </div>
                <span className="text-[10px] uppercase tracking-[0.2em] mt-2 font-bold text-gold/60">WAKTU TERSISA</span>
              </div>

              <div className="flex flex-col items-end gap-1">
                <button 
                  onClick={restartQuiz}
                  className="bg-red-600 hover:bg-red-700 text-white px-6 py-2 rounded-lg border border-white/20 text-xs font-black transition-all uppercase tracking-widest shadow-lg"
                >
                  Mulai Lagi
                </button>
                <span className="text-[9px] italic opacity-40 font-mono">Design by: Galih Puji Widodo, M.Pd.</span>
              </div>
            </header>

            {/* Sub-header Info Bar */}
            <div className="h-10 bg-navy/50 backdrop-blur-md flex items-center justify-center gap-8 text-[11px] font-bold tracking-widest border-b border-white/10 shrink-0 z-10">
              <div className="flex gap-2"><span className="text-gold">KELAS:</span> {settings.kelas}</div>
              <div className="flex gap-2"><span className="text-gold">MAPEL:</span> {settings.mataPelajaran}</div>
              <div className="flex gap-2"><span className="text-gold uppercase">Materi:</span> {settings.materi || 'UMUM'}</div>
              <div className="flex gap-2"><span className="text-gold uppercase">Bobot:</span> {settings.bobot}</div>
              <div className="flex gap-2 uppercase"><span className="text-gold">Jumlah:</span> {settings.jumlahSoal} Soal</div>
            </div>

            {/* Split Screen Battle Field */}
            <div className="flex-1 flex overflow-hidden">
              {/* Player 1 Side */}
              <BattleLane 
                 id="1"
                 name="BIRU"
                 player={gameState.p1}
                 otherPlayerScore={gameState.p2.score}
                 activeQ={p1ActiveQ}
                 onSelectBox={setP1ActiveQ}
                 onAnswer={(idx, ans) => handleAnswer('p1', idx, ans)}
                 onCloseQ={() => setP1ActiveQ(null)}
                 isBattleOver={!gameState.isRunning}
                 themeColor="blue"
              />

              {/* Player 2 Side */}
              <BattleLane 
                 id="2"
                 name="MERAH"
                 player={gameState.p2}
                 otherPlayerScore={gameState.p1.score}
                 activeQ={p2ActiveQ}
                 onSelectBox={setP2ActiveQ}
                 onAnswer={(idx, ans) => handleAnswer('p2', idx, ans)}
                 onCloseQ={() => setP2ActiveQ(null)}
                 isBattleOver={!gameState.isRunning}
                 themeColor="red"
              />
            </div>

            {/* Decoration Footer */}
            <footer className="h-2 bg-gradient-to-r from-gold via-gold-light to-gold shrink-0"></footer>
          </div>
        )}

        {/* AI Loading Overlay */}
        <AnimatePresence>
          {isLoading && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[100] bg-midnight/90 backdrop-blur-xl flex flex-col items-center justify-center"
            >
              <div className="relative">
                <motion.div 
                  animate={{ scale: [1, 1.2, 1], rotate: 360 }}
                  transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
                  className="w-32 h-32 border-4 border-gold border-t-transparent rounded-full"
                />
                <Trophy className="w-12 h-12 text-gold absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
              </div>
              <h3 className="mt-8 text-2xl font-serif font-black text-gold animate-pulse tracking-widest">
                Team Serdadubes Quis sedang Menyiapkan Soal...
              </h3>
              <p className="text-white/40 text-[10px] mt-2 uppercase tracking-[0.5em]">Mohon Tunggu Sebentar</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

const BattleLane = ({ 
  id, 
  name, 
  player, 
  otherPlayerScore,
  activeQ, 
  onSelectBox, 
  onAnswer, 
  onCloseQ, 
  isBattleOver, 
  themeColor 
}: { 
  id: string, 
  name: string, 
  player: PlayerState, 
  otherPlayerScore: number,
  activeQ: number | null,
  onSelectBox: (idx: number) => void, 
  onAnswer: (idx: number, ans: string) => void,
  onCloseQ: () => void,
  isBattleOver: boolean, 
  themeColor: 'blue' | 'red' 
}) => {
  const isBlue = themeColor === 'blue';
  
  const isWinner = player.score > otherPlayerScore;
  const isTie = player.score === otherPlayerScore;
  const resultMessage = isWinner ? "Selamat Sebagai Pemenang" : (isTie ? "SERI! Ayo Belajar Lagi" : "Ayo Belajar Lagi");

  return (
    <div className={`flex-1 flex flex-col border-r border-gold/20 overflow-hidden relative ${isBlue ? 'bg-blue-900/10' : 'bg-red-900/10'}`}>
      <div className={`p-4 backdrop-blur-md flex justify-between items-center border-b border-gold/10 ${isBlue ? 'bg-blue-900/40' : 'bg-red-900/40'}`}>
        <div className="flex items-center gap-3">
          <div className={`w-3 h-3 rounded-full ${isBlue ? 'bg-blue-500' : 'bg-red-500'} ${!isBattleOver && !player.isFinished ? 'animate-pulse' : ''}`}></div>
          <h2 className="text-xl font-black italic tracking-tighter text-gold-light uppercase">
            KELOMPOK {name}
          </h2>
        </div>
        <div className="text-right">
          <div className="text-[10px] uppercase font-bold text-white/50">Skor</div>
          <div className={`text-2xl font-mono font-black ${isBlue ? 'text-blue-400' : 'text-red-400'}`}>{player.score}</div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-6 scrollbar-hide">
        {!player.isFinished && !isBattleOver ? (
          <>
            {activeQ === null ? (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-6 justify-items-center">
                {player.questions.map((_, idx) => (
                  <TreasureChest 
                     key={idx} 
                     id={idx + 1} 
                     onClick={() => onSelectBox(idx)}
                     isAnswered={!!player.answers[idx]}
                     isCorrect={player.answers[idx] === player.questions[idx].answer.charAt(0)}
                  />
                ))}
              </div>
            ) : (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className={`w-full bg-navy border-2 border-gold/40 rounded-3xl p-6 shadow-2xl relative overflow-hidden`}
              >
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-gold text-midnight flex items-center justify-center font-black text-lg">
                      {activeQ + 1}
                    </div>
                    <span className="text-sm font-bold text-gold-light uppercase">Pilih Jawaban</span>
                  </div>
                  <button onClick={onCloseQ} className="text-white/30 hover:text-white text-xs uppercase font-bold">Batal ×</button>
                </div>

                <p className="text-xl font-serif font-bold mb-8 text-white leading-snug">
                  {player.questions[activeQ].question}
                </p>

                <div className="grid grid-cols-1 gap-3">
                  {player.questions[activeQ].options.map((opt, i) => {
                    const letter = String.fromCharCode(65 + i);
                    const isSelected = player.answers[activeQ] === letter;
                    const isCorrectAnswer = player.questions[activeQ].answer.charAt(0) === letter;
                    const hasAnswered = !!player.answers[activeQ];
                    
                    let bgClass = "bg-white/5 border-white/10 hover:bg-gold";
                    let textClass = "group-hover:text-midnight";
                    let iconClass = "bg-white/10 group-hover:bg-midnight group-hover:text-gold";

                    if (hasAnswered) {
                      if (isCorrectAnswer) {
                        // All correct answers turn green
                        bgClass = "bg-green-500 border-green-400";
                        textClass = "text-white";
                        iconClass = "bg-white/20 text-white";
                      } else if (isSelected) {
                        // Selected wrong answer turns red
                        bgClass = "bg-red-500 border-red-400";
                        textClass = "text-white";
                        iconClass = "bg-white/20 text-white";
                      }
                    }

                    return (
                      <button
                        key={i}
                        disabled={hasAnswered}
                        onClick={() => onAnswer(activeQ, letter)}
                        className={`group flex items-center gap-4 w-full text-left p-4 rounded-xl border transition-all ${bgClass}`}
                      >
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-black transition-colors ${iconClass}`}>
                          {letter}
                        </div>
                        <span className={`font-bold text-sm transition-colors ${textClass}`}>
                          {opt.replace(/^[A-D]\.\s*/, '')}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            )}
          </>
        ) : (
          <div className="h-full w-full flex items-center justify-center p-4">
             <motion.div 
               initial={{ opacity: 0, y: 30 }}
               animate={{ opacity: 1, y: 0 }}
               className="bg-navy/95 border-2 border-gold w-full max-w-sm p-8 rounded-2xl backdrop-blur-md shadow-[0_0_50px_rgba(0,0,0,0.8)] text-center relative overflow-hidden"
             >
                <div className="absolute top-0 left-0 w-full h-[2px] bg-gold" />
                <div className="text-gold text-4xl font-serif font-black mb-2 tracking-widest uppercase">SELESAI!</div>
                <div className="h-px w-24 bg-gold mx-auto mb-6"></div>
                
                <div className="flex justify-around items-center mb-8">
                  <div className="flex flex-col">
                    <span className="text-[10px] text-white/50 uppercase font-black">Nilai Akhir</span>
                    <span className="text-5xl font-black text-white">{player.score}</span>
                  </div>
                  <div className="w-[1px] h-12 bg-white/10" />
                  <div className="flex flex-col">
                    <span className="text-[10px] text-white/50 uppercase font-black">Waktu</span>
                    <span className="text-5xl font-black text-gold">{player.completionTime}s</span>
                  </div>
                </div>

                <div className="bg-gold/10 p-3 rounded-lg border border-gold/20 text-xs text-gold font-bold uppercase tracking-widest">
                  {resultMessage}
                </div>
             </motion.div>
          </div>
        )}
      </div>
    </div>
  );
};
