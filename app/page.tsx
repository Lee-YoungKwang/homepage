"use client";

import React, { useState, useEffect, useRef } from "react";
import { 
  Trophy, 
  Play, 
  User, 
  School, 
  Timer, 
  Zap, 
  CheckCircle2, 
  XCircle, 
  RotateCcw, 
  ArrowRight, 
  Sparkles,
  Volume2,
  VolumeX,
  Database,
  Radio,
  Flame,
  Award
} from "lucide-react";
import { dbService, QuizScore, isSupabaseConfigured } from "../lib/supabase";
import { QUIZ_QUESTIONS, QuizQuestion } from "../lib/quiz-data";

// Confetti 효과를 안전하게 불러오기 위한 헬퍼
const triggerConfetti = async () => {
  if (typeof window !== "undefined") {
    try {
      const confetti = (await import("canvas-confetti")).default;
      confetti({
        particleCount: 150,
        spread: 80,
        origin: { y: 0.6 },
        colors: ["#6366f1", "#3b82f6", "#10b981", "#f59e0b", "#ec4899"]
      });
    } catch (err) {
      console.error("Confetti 로드 실패:", err);
    }
  }
};

type GameState = "LOBBY" | "PLAYING" | "SHOW_FEEDBACK" | "RESULT";

export default function QuizApp() {
  // --- 게임 상태 관리 ---
  const [gameState, setGameState] = useState<GameState>("LOBBY");
  const [nickname, setNickname] = useState("");
  const [schoolClass, setSchoolClass] = useState("");
  
  // 퀴즈 진행 상태
  const [currentQuestionIdx, setCurrentQuestionIdx] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [isTimeOut, setIsTimeOut] = useState(false);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [totalScore, setTotalScore] = useState(0);
  
  // 시간 상태
  const [timeLeft, setTimeLeft] = useState(15); // 문제당 15초
  const [totalTimeTaken, setTotalTimeTaken] = useState(0);
  
  // 피드백 메시지용 (정답/오답 확인 단계)
  const [isAnswerCorrect, setIsAnswerCorrect] = useState(false);
  const [addedScore, setAddedScore] = useState(0);
  const [addedCombo, setAddedCombo] = useState(0);
  
  // 랭킹 리스트 및 실시간 알림
  const [rankings, setRankings] = useState<QuizScore[]>([]);
  const [realtimeNotification, setRealtimeNotification] = useState<string | null>(null);
  
  // 부가 기능 (효과음 활성화 여부 등)
  const [soundEnabled, setSoundEnabled] = useState(true);

  // 타이머 작동을 위한 Ref
  const timerIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const gameplayTimerRef = useRef<NodeJS.Timeout | null>(null);

  // --- 오디오 효과음 재생 함수 (웹 오디오 API 이용, 추가 파일 불필요) ---
  const playSound = (type: "correct" | "wrong" | "combo" | "click" | "clear") => {
    if (!soundEnabled || typeof window === "undefined") return;
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);

      if (type === "correct") {
        osc.frequency.setValueAtTime(523.25, ctx.currentTime); // C5
        osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.1); // E5
        osc.frequency.setValueAtTime(783.99, ctx.currentTime + 0.2); // G5
        gain.gain.setValueAtTime(0.1, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.4);
        osc.start();
        osc.stop(ctx.currentTime + 0.4);
      } else if (type === "wrong") {
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(220, ctx.currentTime); // A3
        osc.frequency.setValueAtTime(147, ctx.currentTime + 0.15); // D3
        gain.gain.setValueAtTime(0.15, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.45);
        osc.start();
        osc.stop(ctx.currentTime + 0.45);
      } else if (type === "combo") {
        osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
        osc.frequency.setValueAtTime(880.00, ctx.currentTime + 0.08); // A5
        osc.frequency.setValueAtTime(1174.66, ctx.currentTime + 0.16); // D6
        gain.gain.setValueAtTime(0.15, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.35);
        osc.start();
        osc.stop(ctx.currentTime + 0.35);
      } else if (type === "click") {
        osc.frequency.setValueAtTime(600, ctx.currentTime);
        gain.gain.setValueAtTime(0.05, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.08);
        osc.start();
        osc.stop(ctx.currentTime + 0.08);
      } else if (type === "clear") {
        osc.frequency.setValueAtTime(261.63, ctx.currentTime); // C4
        osc.frequency.setValueAtTime(329.63, ctx.currentTime + 0.1); // E4
        osc.frequency.setValueAtTime(392.00, ctx.currentTime + 0.2); // G4
        osc.frequency.setValueAtTime(523.25, ctx.currentTime + 0.3); // C5
        osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.4); // E5
        osc.frequency.setValueAtTime(1046.50, ctx.currentTime + 0.55); // C6
        gain.gain.setValueAtTime(0.15, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.9);
        osc.start();
        osc.stop(ctx.currentTime + 0.9);
      }
    } catch (e) {
      console.warn("오디오 재생 실패:", e);
    }
  };

  // --- 데이터 불러오기 및 실시간 구독 설정 ---
  useEffect(() => {
    // 1. 랭킹 데이터 로드
    const fetchRankings = async () => {
      const data = await dbService.getScores();
      setRankings(data);
    };
    fetchRankings();

    // 2. 실시간 데이터베이스 이벤트 구독
    const unsubscribe = dbService.subscribeToRanking((newScore) => {
      // 신규 점수를 반영하고 다시 정렬
      setRankings((prev) => {
        const index = prev.findIndex(item => item.id === newScore.id);
        if (index !== -1) return prev; // 이미 있는 항목 중복 방지
        const updated = [...prev, newScore];
        return updated.sort((a, b) => b.score - a.score || a.time_taken - b.time_taken);
      });

      // 랭킹 등록 실시간 토스트 알림 띄우기
      setRealtimeNotification(`⚡ ${newScore.nickname}님이 ${newScore.score}점으로 순위표에 등극했습니다!`);
      setTimeout(() => {
        setRealtimeNotification(null);
      }, 4000);
    });

    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, []);

  // --- 플레이 모드 시 타이머 시작 ---
  useEffect(() => {
    if (gameState === "PLAYING") {
      // 1. 문제당 제한 시간 타이머 (15초)
      timerIntervalRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(timerIntervalRef.current!);
            handleAnswerSubmit(-1, true); // 시간 초과로 오답 처리
            return 0;
          }
          return prev - 1;
        });
      }, 1000);

      // 2. 누적 풀이 시간 기록용 타이머
      gameplayTimerRef.current = setInterval(() => {
        setTotalTimeTaken((prev) => prev + 1);
      }, 1000);
    }

    return () => {
      clearAllTimers();
    };
  }, [gameState, currentQuestionIdx]);

  const clearAllTimers = () => {
    if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    if (gameplayTimerRef.current) clearInterval(gameplayTimerRef.current);
  };

  // --- 로비에서 게임 시작 ---
  const handleStartGame = () => {
    if (!nickname.trim()) {
      alert("닉네임을 입력해 주세요!");
      return;
    }
    playSound("click");
    setGameState("PLAYING");
    setCurrentQuestionIdx(0);
    setSelectedOption(null);
    setCombo(0);
    setMaxCombo(0);
    setTotalScore(0);
    setTimeLeft(15);
    setTotalTimeTaken(0);
  };

  // --- 답안 선택 제출 ---
  const handleAnswerSubmit = (optionIdx: number, isTimeout: boolean = false) => {
    clearAllTimers();
    setSelectedOption(optionIdx);
    setIsTimeOut(isTimeout);

    const currentQuestion = QUIZ_QUESTIONS[currentQuestionIdx];
    const isCorrect = !isTimeout && optionIdx === currentQuestion.correctAnswer;
    setIsAnswerCorrect(isCorrect);

    // 점수 계산 공식
    let scoreGained = 0;
    let nextCombo = 0;

    if (isCorrect) {
      // 1) 기본 점수
      scoreGained += 100;
      // 2) 시간 보너스 (빨리 풀수록 높음, 최대 15초 * 5점 = 75점)
      scoreGained += timeLeft * 5;
      // 3) 콤보 보너스 (연속 정답 수 * 20점)
      nextCombo = combo + 1;
      scoreGained += nextCombo * 20;

      setCombo(nextCombo);
      if (nextCombo > maxCombo) setMaxCombo(nextCombo);
      setTotalScore((prev) => prev + scoreGained);
      setAddedScore(scoreGained);
      setAddedCombo(nextCombo);

      // 효과음
      if (nextCombo >= 3) {
        playSound("combo");
      } else {
        playSound("correct");
      }
    } else {
      // 오답 또는 시간초과 시 콤보 깨짐
      setCombo(0);
      setAddedScore(0);
      setAddedCombo(0);
      playSound("wrong");
    }

    setGameState("SHOW_FEEDBACK");
  };

  // --- 피드백 창에서 다음 문제 또는 결과 화면으로 이동 ---
  const handleNextStep = async () => {
    playSound("click");
    if (currentQuestionIdx < QUIZ_QUESTIONS.length - 1) {
      // 다음 문제로 진행
      setCurrentQuestionIdx((prev) => prev + 1);
      setSelectedOption(null);
      setTimeLeft(15);
      setGameState("PLAYING");
    } else {
      // 게임 완료 및 결과 전송
      setGameState("RESULT");
      playSound("clear");
      triggerConfetti();

      // Supabase / Mock DB에 최종 점수 등록
      const scorePayload = {
        nickname: nickname.trim(),
        score: totalScore,
        time_taken: totalTimeTaken,
        school_class: schoolClass.trim() || "기본 클래스"
      };

      await dbService.insertScore(scorePayload);
      
      // 즉시 로컬 랭킹 상태를 한 번 갱신하기 위해 조회
      const freshRankings = await dbService.getScores();
      setRankings(freshRankings);
    }
  };

  // --- 재도전 ---
  const handleRetry = () => {
    playSound("click");
    setGameState("LOBBY");
    setSelectedOption(null);
  };

  // --- 랭킹 아이템 디자인 헬퍼 ---
  const getRankStyle = (index: number) => {
    switch (index) {
      case 0: // 1등
        return {
          bg: "bg-gradient-to-r from-amber-500/20 to-yellow-500/10 border-yellow-500/40 hover:border-yellow-400/80 shadow-yellow-500/5",
          badgeBg: "bg-yellow-500 text-slate-950 font-bold",
          crown: "👑"
        };
      case 1: // 2등
        return {
          bg: "bg-gradient-to-r from-slate-400/20 to-slate-300/10 border-slate-400/40 hover:border-slate-300/80",
          badgeBg: "bg-slate-300 text-slate-900 font-bold",
          crown: "🥈"
        };
      case 2: // 3등
        return {
          bg: "bg-gradient-to-r from-amber-700/20 to-amber-600/10 border-amber-700/40 hover:border-amber-600/80",
          badgeBg: "bg-amber-600 text-white font-bold",
          crown: "🥉"
        };
      default:
        return {
          bg: "bg-slate-900/40 border-slate-800 hover:border-slate-700",
          badgeBg: "bg-slate-800 text-slate-300",
          crown: null
        };
    }
  };

  const currentQuestion: QuizQuestion = QUIZ_QUESTIONS[currentQuestionIdx];

  return (
    <div className="min-h-screen relative w-full bg-slate-950 text-slate-100 overflow-x-hidden flex flex-col">
      {/* 🌌 배경 네온 오라 효과 */}
      <div className="absolute top-0 left-1/4 -translate-y-1/2 w-96 h-96 bg-indigo-600/20 blur-[150px] rounded-full pointer-events-none" />
      <div className="absolute bottom-0 right-1/4 translate-y-1/2 w-[500px] h-[500px] bg-blue-600/15 blur-[180px] rounded-full pointer-events-none" />
      
      {/* 📢 실시간 랭킹 등록 알림 (토스트) */}
      {realtimeNotification && (
        <div className="fixed top-20 right-4 z-50 animate-bounce bg-slate-900/90 border border-indigo-500/50 backdrop-blur-md px-4 py-3 rounded-2xl shadow-2xl flex items-center space-x-3 text-sm text-indigo-200">
          <Radio className="w-4 h-4 text-indigo-400 animate-pulse" />
          <span>{realtimeNotification}</span>
        </div>
      )}

      {/* 🎮 상단 게임 정보 바 */}
      <div className="w-full border-b border-slate-900 bg-slate-950/80 backdrop-blur-sm sticky top-16 z-40">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <span className="inline-flex h-3.5 w-3.5 items-center justify-center rounded-full bg-indigo-500/20">
              <span className="h-1.5 w-1.5 rounded-full bg-indigo-400 animate-ping" />
            </span>
            <span className="text-xs font-semibold text-indigo-300 tracking-wider uppercase">실시간 서바이벌 모드</span>
          </div>

          <div className="flex items-center space-x-4">
            {/* DB 연결 상태 배지 */}
            <div className="flex items-center space-x-1.5 px-2.5 py-1 rounded-full bg-slate-900 border border-slate-800 text-xs">
              <Database className={`w-3.5 h-3.5 ${isSupabaseConfigured ? "text-emerald-400" : "text-amber-400 animate-pulse"}`} />
              <span className={isSupabaseConfigured ? "text-emerald-400" : "text-amber-400 font-medium"}>
                {isSupabaseConfigured ? "Supabase 연동 완료" : "로컬 Mock 모드 실행 중"}
              </span>
            </div>

            {/* 효과음 토글 */}
            <button 
              onClick={() => setSoundEnabled(!soundEnabled)} 
              className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 hover:bg-slate-800 transition-colors"
              title="효과음 켜기/끄기"
            >
              {soundEnabled ? <Volume2 className="w-4 h-4 text-slate-300" /> : <VolumeX className="w-4 h-4 text-slate-500" />}
            </button>
          </div>
        </div>
      </div>

      <div className="flex-grow max-w-6xl w-full mx-auto px-4 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* ================= 좌측: 메인 게임 컨트롤 타워 (7/12) ================= */}
        <div className="lg:col-span-7 flex flex-col space-y-6">
          
          {/* 1. 로비 단계 */}
          {gameState === "LOBBY" && (
            <div className="relative overflow-hidden p-8 rounded-3xl border border-slate-800 bg-slate-900/30 backdrop-blur-xl shadow-2xl space-y-8">
              <div className="absolute inset-0 bg-gradient-to-tr from-indigo-500/5 via-transparent to-blue-500/5 pointer-events-none" />
              
              <div className="space-y-3 text-center sm:text-left">
                <div className="inline-flex items-center gap-1 bg-indigo-500/10 text-indigo-300 px-3 py-1 rounded-full text-xs font-semibold">
                  <Sparkles className="w-3.5 h-3.5 text-indigo-400" /> 교과 배틀 아레나
                </div>
                <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl text-transparent bg-clip-text bg-gradient-to-r from-indigo-200 via-blue-100 to-indigo-200">
                  실시간 교과 퀴즈 서바이벌
                </h2>
                <p className="text-slate-400 text-sm leading-relaxed max-w-lg">
                  역사, 과학, 수학 등 다양한 교과 문제를 한자리에서 풀어보세요! 연속 정답(Combo)을 기록하거나 빠르게 제출하면 보너스 포인트를 획득합니다.
                </p>
              </div>

              {/* 닉네임 입력 창 */}
              <div className="space-y-4 max-w-md bg-slate-950/40 p-6 rounded-2xl border border-slate-800/80">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-400 flex items-center gap-1.5 uppercase tracking-wider">
                    <User className="w-3.5 h-3.5 text-indigo-400" /> 캐릭터 닉네임 <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    maxLength={10}
                    placeholder="참여할 이름을 적어주세요 (예: 퀴즈천재)"
                    value={nickname}
                    onChange={(e) => setNickname(e.target.value)}
                    className="w-full bg-slate-900/60 border border-slate-800 rounded-xl px-4 py-3 text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500 transition-all text-sm"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-400 flex items-center gap-1.5 uppercase tracking-wider">
                    <School className="w-3.5 h-3.5 text-indigo-400" /> 학급 또는 그룹 정보 <span className="text-slate-500">(선택)</span>
                  </label>
                  <input
                    type="text"
                    maxLength={12}
                    placeholder="예: 3학년 1반, A팀"
                    value={schoolClass}
                    onChange={(e) => setSchoolClass(e.target.value)}
                    className="w-full bg-slate-900/60 border border-slate-800 rounded-xl px-4 py-3 text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500 transition-all text-sm"
                  />
                </div>
              </div>

              {/* 플레이 시작 버튼 */}
              <div>
                <button
                  onClick={handleStartGame}
                  className="w-full sm:w-auto inline-flex items-center justify-center space-x-2.5 bg-gradient-to-r from-indigo-500 to-blue-600 hover:from-indigo-400 hover:to-blue-500 active:scale-95 transition-all text-white font-bold py-4 px-8 rounded-2xl shadow-xl shadow-indigo-600/20 hover:shadow-indigo-600/30"
                >
                  <Play className="w-5 h-5 fill-current" />
                  <span>배틀 아레나 입장하기</span>
                </button>
              </div>

              {/* 게임 보너스 룰 팁 */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-900 text-xs text-slate-400">
                <div className="flex items-start space-x-2 bg-slate-900/20 p-3 rounded-xl border border-slate-900">
                  <Timer className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="block font-semibold text-slate-200">초고속 풀이 가산점</span>
                    <span>1초씩 남길 때마다 추가 보너스 점수 +5점</span>
                  </div>
                </div>
                <div className="flex items-start space-x-2 bg-slate-900/20 p-3 rounded-xl border border-slate-900">
                  <Flame className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                  <div>
                    <span className="block font-semibold text-slate-200">정답 콤보 보너스</span>
                    <span>연속 정답 성공 시 콤보 1회당 +20점 폭증</span>
                  </div>
                </div>
                <div className="flex items-start space-x-2 bg-slate-900/20 p-3 rounded-xl border border-slate-900">
                  <Trophy className="w-4 h-4 text-yellow-500 shrink-0 mt-0.5" />
                  <div>
                    <span className="block font-semibold text-slate-200">실시간 순위 반영</span>
                    <span>결과가 데이터베이스에 저장되며 순위표 즉시 연동</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 2. 문제 풀이 단계 */}
          {gameState === "PLAYING" && (
            <div className="p-6 sm:p-8 rounded-3xl border border-slate-800 bg-slate-900/30 backdrop-blur-xl shadow-2xl space-y-6">
              
              {/* 상단 스테이지 바 */}
              <div className="flex items-center justify-between text-xs font-semibold">
                <div className="bg-indigo-500/10 text-indigo-300 px-3 py-1.5 rounded-full border border-indigo-500/20">
                  문제 {currentQuestionIdx + 1} / {QUIZ_QUESTIONS.length}
                </div>
                
                {/* 콤보 애니메이션 */}
                {combo > 0 && (
                  <div className="flex items-center space-x-1.5 text-amber-400 bg-amber-500/10 px-3 py-1.5 rounded-full border border-amber-500/20 animate-bounce">
                    <Flame className="w-4 h-4 fill-current text-amber-500" />
                    <span>{combo} COMBO</span>
                  </div>
                )}
                
                <div className="text-slate-400">
                  현재 점수: <span className="text-indigo-400 font-bold text-sm">{totalScore}</span>
                </div>
              </div>

              {/* 타이머 게이지 */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs text-slate-400 font-medium">
                  <span className="flex items-center gap-1"><Timer className="w-3.5 h-3.5 text-indigo-400" /> 남은 시간</span>
                  <span className={`${timeLeft <= 5 ? "text-rose-500 font-bold animate-pulse" : "text-slate-300"}`}>
                    {timeLeft}초
                  </span>
                </div>
                <div className="w-full h-2.5 bg-slate-950 rounded-full overflow-hidden border border-slate-900">
                  <div 
                    className={`h-full transition-all duration-1000 rounded-full ${
                      timeLeft <= 5 ? "bg-gradient-to-r from-rose-500 to-red-600 animate-pulse" : "bg-gradient-to-r from-indigo-500 to-blue-500"
                    }`}
                    style={{ width: `${(timeLeft / 15) * 100}%` }}
                  />
                </div>
              </div>

              {/* 퀴즈 문제 텍스트 */}
              <div className="bg-slate-950/60 p-6 rounded-2xl border border-slate-900 text-left space-y-3 min-h-[140px] flex flex-col justify-center">
                <span className="text-xs font-bold text-indigo-400 uppercase tracking-wider block">
                  [{currentQuestion.subject}]
                </span>
                <p className="text-base sm:text-lg font-bold text-slate-100 whitespace-pre-line leading-relaxed">
                  {currentQuestion.question}
                </p>
              </div>

              {/* 4지선다 보기 */}
              <div className="grid grid-cols-1 gap-3.5">
                {currentQuestion.options.map((option, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleAnswerSubmit(idx)}
                    className="w-full group relative text-left p-4.5 pl-6 rounded-2xl border border-slate-800 bg-slate-900/50 hover:bg-slate-800/80 active:scale-[0.99] transition-all flex items-center space-x-4 cursor-pointer"
                  >
                    <div className="w-7 h-7 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-center font-bold text-xs text-slate-400 group-hover:bg-indigo-600 group-hover:text-white group-hover:border-indigo-500 transition-colors">
                      {idx + 1}
                    </div>
                    <span className="text-sm font-medium text-slate-200 group-hover:text-white transition-colors">
                      {option}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 3. 정답/오답 확인 단계 (SHOW_FEEDBACK) */}
          {gameState === "SHOW_FEEDBACK" && (
            <div className="p-6 sm:p-8 rounded-3xl border border-slate-800 bg-slate-900/30 backdrop-blur-xl shadow-2xl space-y-6">
              
              {/* 상단 정오답 배너 */}
              <div className={`p-8 rounded-2xl border flex flex-col items-center text-center space-y-3 ${
                isAnswerCorrect 
                  ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
                  : "bg-rose-500/10 border-rose-500/30 text-rose-400"
              }`}>
                {isAnswerCorrect ? (
                  <>
                    <CheckCircle2 className="w-16 h-16 text-emerald-400 animate-bounce" />
                    <h3 className="text-2xl font-black tracking-tight">정답입니다! 🎉</h3>
                    
                    <div className="flex gap-3 text-xs font-semibold mt-2">
                      <span className="bg-emerald-500/20 text-emerald-300 px-3 py-1 rounded-full border border-emerald-500/30">
                        기본점수 +100
                      </span>
                      <span className="bg-blue-500/20 text-blue-300 px-3 py-1 rounded-full border border-blue-500/30">
                        남은시간 보너스 +{timeLeft * 5}
                      </span>
                      {addedCombo > 0 && (
                        <span className="bg-amber-500/20 text-amber-300 px-3 py-1 rounded-full border border-amber-500/30 flex items-center gap-1">
                          <Flame className="w-3.5 h-3.5 fill-current text-amber-500" /> 콤보 +{addedCombo * 20}
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-emerald-300 font-bold mt-2 animate-pulse">
                      총 +{addedScore}점 획득!
                    </p>
                  </>
                ) : (
                  <>
                    <XCircle className="w-16 h-16 text-rose-400 animate-pulse" />
                    <h3 className="text-2xl font-black tracking-tight">
                      {isTimeOut ? "시간이 초과되었습니다! ⏰" : "아쉬운 오답입니다."}
                    </h3>
                    <p className="text-xs text-rose-300/80">
                      연속 정답 콤보가 리셋되었습니다.
                    </p>
                  </>
                )}
              </div>

              {/* 해설 카드 */}
              <div className="bg-slate-950/60 p-6 rounded-2xl border border-slate-900 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">교과 해설 및 핵심 정보</span>
                  <span className="text-xs font-semibold text-indigo-400">
                    정답: <span className="underline font-bold text-indigo-300">{currentQuestion.correctAnswer + 1}번. {currentQuestion.options[currentQuestion.correctAnswer]}</span>
                  </span>
                </div>
                <p className="text-sm text-slate-300 leading-relaxed whitespace-pre-line">
                  {currentQuestion.explanation}
                </p>
              </div>

              {/* 다음으로 진행 버튼 */}
              <button
                onClick={handleNextStep}
                className="w-full inline-flex items-center justify-center space-x-2 bg-indigo-600 hover:bg-indigo-500 active:scale-95 transition-all text-white font-bold py-4 px-8 rounded-2xl shadow-xl shadow-indigo-600/10 cursor-pointer"
              >
                <span>{currentQuestionIdx === QUIZ_QUESTIONS.length - 1 ? "최종 결과 및 순위표 확인" : "다음 문제 풀기"}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* 4. 최종 결과 화면 */}
          {gameState === "RESULT" && (
            <div className="p-8 rounded-3xl border border-slate-800 bg-slate-900/30 backdrop-blur-xl shadow-2xl space-y-6 text-center">
              
              <div className="inline-flex p-4 bg-indigo-500/10 rounded-full border border-indigo-500/25 mb-2">
                <Award className="w-12 h-12 text-indigo-400 animate-pulse" />
              </div>
              
              <h2 className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-indigo-300 to-purple-300">
                미션 완료! 수고하셨습니다
              </h2>
              
              <p className="text-slate-400 text-sm max-w-sm mx-auto">
                {nickname}님의 점수가 Supabase 서버에 저장되었습니다. 우측 실시간 랭킹 보드에서 나의 활약을 찾아보세요!
              </p>

              {/* 최종 스코어 보드 */}
              <div className="grid grid-cols-2 gap-4 max-w-md mx-auto bg-slate-950/50 p-6 rounded-2xl border border-slate-900">
                <div className="space-y-1">
                  <span className="block text-xs text-slate-500 font-semibold uppercase">최종 획득 점수</span>
                  <span className="text-3xl font-black text-indigo-400 tracking-tight">{totalScore}점</span>
                </div>
                <div className="space-y-1 border-l border-slate-900">
                  <span className="block text-xs text-slate-500 font-semibold uppercase">총 풀이 소요시간</span>
                  <span className="text-3xl font-black text-slate-300 tracking-tight">{totalTimeTaken}초</span>
                </div>
              </div>

              {/* 뱃지 획득 연출 */}
              <div className="bg-slate-900/20 border border-slate-900 p-4 rounded-xl max-w-md mx-auto space-y-2">
                <span className="text-xs font-semibold text-slate-400 block">획득한 업적 뱃지</span>
                <div className="flex flex-wrap gap-2 justify-center">
                  {totalScore >= 500 && (
                    <span className="bg-yellow-500/15 border border-yellow-500/30 text-yellow-300 text-xs px-2.5 py-1 rounded-full font-bold flex items-center gap-1">
                      🥇 만점 달성자
                    </span>
                  )}
                  {maxCombo >= 4 && (
                    <span className="bg-amber-500/15 border border-amber-500/30 text-amber-400 text-xs px-2.5 py-1 rounded-full font-bold flex items-center gap-1">
                      🔥 콤보 마스터
                    </span>
                  )}
                  {totalTimeTaken <= 35 && (
                    <span className="bg-cyan-500/15 border border-cyan-500/30 text-cyan-400 text-xs px-2.5 py-1 rounded-full font-bold flex items-center gap-1">
                      ⚡ 빛의 속도
                    </span>
                  )}
                  <span className="bg-indigo-500/15 border border-indigo-500/30 text-indigo-400 text-xs px-2.5 py-1 rounded-full font-bold">
                    🎓 학구열 만렙
                  </span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-4 justify-center pt-4">
                <button
                  onClick={handleRetry}
                  className="inline-flex items-center justify-center space-x-2 bg-slate-900 border border-slate-800 hover:bg-slate-800 active:scale-95 transition-all text-slate-200 font-bold py-4 px-6 rounded-2xl cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>처음으로 돌아가기</span>
                </button>
              </div>
            </div>
          )}

        </div>

        {/* ================= 우측: 실시간 랭킹 보드 (5/12) ================= */}
        <div className="lg:col-span-5 w-full flex flex-col">
          <div className="bg-slate-900/30 backdrop-blur-xl border border-slate-800 rounded-3xl p-6 shadow-2xl flex flex-col h-[600px]">
            
            {/* 랭킹 헤더 */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-900 mb-4 shrink-0">
              <div className="flex items-center space-x-2">
                <Trophy className="w-5 h-5 text-yellow-500" />
                <h3 className="font-extrabold text-slate-100 tracking-tight">명예의 전당 (실시간)</h3>
              </div>
              <span className="text-xs bg-slate-900 px-2.5 py-1 rounded-full border border-slate-800 text-slate-400 flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-ping" />
                Live
              </span>
            </div>

            {/* 랭킹 리스트 스크롤 영역 */}
            <div className="flex-grow overflow-y-auto space-y-2.5 pr-1.5 scrollbar-thin scrollbar-thumb-slate-800">
              {rankings.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-500 space-y-2">
                  <Trophy className="w-8 h-8 opacity-25" />
                  <p className="text-xs">아직 등재된 랭킹 정보가 없습니다.</p>
                  <p className="text-[10px] opacity-75">가장 먼저 퀴즈를 완료하여 주인공이 되어 보세요!</p>
                </div>
              ) : (
                rankings.slice(0, 10).map((rank, idx) => {
                  const style = getRankStyle(idx);
                  return (
                    <div
                      key={rank.id}
                      className={`p-3.5 rounded-2xl border transition-all flex items-center justify-between ${style.bg}`}
                    >
                      <div className="flex items-center space-x-3">
                        {/* 랭크 번호/메달 */}
                        <div className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-black shrink-0 ${style.badgeBg}`}>
                          {style.crown ? style.crown : idx + 1}
                        </div>
                        
                        <div>
                          <div className="flex items-center space-x-1.5">
                            <span className="text-xs font-bold text-slate-200">{rank.nickname}</span>
                            {idx === 0 && (
                              <span className="text-[9px] bg-yellow-500/10 text-yellow-500 border border-yellow-500/20 px-1.5 py-0.5 rounded font-black">
                                CHAMP
                              </span>
                            )}
                          </div>
                          <span className="text-[10px] text-slate-500 block">{rank.school_class}</span>
                        </div>
                      </div>

                      {/* 점수 & 풀이 속도 */}
                      <div className="text-right">
                        <span className="text-sm font-black text-slate-200 block">{rank.score}점</span>
                        <span className="text-[10px] text-slate-500 flex items-center gap-1 justify-end">
                          <Timer className="w-3 h-3 text-slate-600" /> {rank.time_taken}초
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* 랭킹 하단 정보 */}
            <div className="pt-4 border-t border-slate-900 mt-4 shrink-0 text-center text-[10px] text-slate-600">
              최근 10개의 명예의 전당 점수만 실시간으로 출력됩니다.
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
