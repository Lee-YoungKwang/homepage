import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

// Supabase가 제대로 설정되어 있는지 확인합니다.
export const isSupabaseConfigured = Boolean(
  supabaseUrl && 
  supabaseUrl !== 'your-supabase-url' && 
  supabaseAnonKey && 
  supabaseAnonKey !== 'your-supabase-anon-key'
);

// 설정이 올바르지 않으면 null을 리턴하여 에러를 방지합니다.
export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

/**
 * [개발 편의용 Mock Database 클라이언트]
 * Supabase가 연결되지 않았을 때 LocalStorage를 활용하여 실시간 랭킹 동작을 흉내 냅니다.
 */
export interface QuizScore {
  id: string;
  nickname: string;
  score: number;
  time_taken: number;
  school_class: string;
  created_at: string;
}

const LOCAL_STORAGE_KEY = 'edu-quiz-mock-scores';

const getMockScores = (): QuizScore[] => {
  if (typeof window === 'undefined') return [];
  const data = localStorage.getItem(LOCAL_STORAGE_KEY);
  if (!data) {
    // 기본 초기 데이터
    const defaultScores: QuizScore[] = [
      { id: '1', nickname: '척척박사', score: 100, time_taken: 24, school_class: '3학년 1반', created_at: new Date(Date.now() - 3600000).toISOString() },
      { id: '2', nickname: '수학천재', score: 90, time_taken: 30, school_class: '3학년 1반', created_at: new Date(Date.now() - 7200000).toISOString() },
      { id: '3', nickname: '퀴즈킹', score: 85, time_taken: 45, school_class: '3학년 2반', created_at: new Date(Date.now() - 10800000).toISOString() },
      { id: '4', nickname: '아인슈타인', score: 80, time_taken: 35, school_class: '3학년 1반', created_at: new Date(Date.now() - 14400000).toISOString() },
      { id: '5', nickname: '스피드러너', score: 70, time_taken: 18, school_class: '3학년 3반', created_at: new Date(Date.now() - 18000000).toISOString() },
    ];
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(defaultScores));
    return defaultScores;
  }
  return JSON.parse(data);
};

export const dbService = {
  // 전체 랭킹 리스트 조회
  async getScores(): Promise<QuizScore[]> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('quiz_scores')
        .select('*')
        .order('score', { ascending: false })
        .order('time_taken', { ascending: true })
        .limit(100);
      
      if (error) {
        console.error('Supabase 랭킹 조회 실패, Mock 데이터를 사용합니다:', error);
        return getMockScores().sort((a, b) => b.score - a.score || a.time_taken - b.time_taken);
      }
      return data as QuizScore[];
    } else {
      // Mock 모드 작동
      return getMockScores().sort((a, b) => b.score - a.score || a.time_taken - b.time_taken);
    }
  },

  // 점수 등록
  async insertScore(scoreData: Omit<QuizScore, 'id' | 'created_at'>): Promise<QuizScore | null> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('quiz_scores')
        .insert([scoreData])
        .select()
        .single();
      
      if (error) {
        console.error('Supabase 점수 등록 실패, Mock 데이터에 임시 저장합니다:', error);
        return this.insertMockScore(scoreData);
      }
      return data as QuizScore;
    } else {
      // Mock 모드 작동
      return this.insertMockScore(scoreData);
    }
  },

  // Mock 데이터에 등록
  insertMockScore(scoreData: Omit<QuizScore, 'id' | 'created_at'>): QuizScore {
    const newScore: QuizScore = {
      ...scoreData,
      id: Math.random().toString(36).substr(2, 9),
      created_at: new Date().toISOString()
    };
    const current = getMockScores();
    const updated = [...current, newScore];
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updated));
    
    // Mock 모드용 커스텀 이벤트 전송 (동일 창 내 실시간 업데이트 감지용)
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('mock-score-added', { detail: newScore }));
    }
    
    return newScore;
  },

  // 실시간 점수 추가 감지 (Realtime Subscription Helper)
  subscribeToRanking(onNewScore: (score: QuizScore) => void) {
    if (isSupabaseConfigured && supabase) {
      const channel = supabase
        .channel('schema-db-changes')
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'quiz_scores'
          },
          (payload) => {
            onNewScore(payload.new as QuizScore);
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    } else {
      // Mock 모드 실시간 구독 (커스텀 이벤트로 동일 브라우저 내 탭/컴포넌트 간 반응)
      const handleMockUpdate = (e: Event) => {
        const customEvent = e as CustomEvent<QuizScore>;
        onNewScore(customEvent.detail);
      };
      
      if (typeof window !== 'undefined') {
        window.addEventListener('mock-score-added', handleMockUpdate);
      }
      return () => {
        if (typeof window !== 'undefined') {
          window.removeEventListener('mock-score-added', handleMockUpdate);
        }
      };
    }
  }
};
