-- 1. quiz_scores (퀴즈 점수) 테이블 생성
CREATE TABLE IF NOT EXISTS public.quiz_scores (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nickname TEXT NOT NULL,
    score INTEGER NOT NULL,
    time_taken INTEGER NOT NULL, -- 풀이 소요 시간 (초 단위)
    school_class TEXT DEFAULT '일반', -- 학급/그룹 정보 (예: "3학년 1반", "A조")
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. 성능 최적화를 위한 랭킹 인덱스 생성
-- 점수 내림차순(DESC), 소요 시간 오름차순(ASC)으로 정렬할 때 빠른 조회를 보장합니다.
CREATE INDEX IF NOT EXISTS idx_quiz_scores_ranking 
ON public.quiz_scores (score DESC, time_taken ASC);

-- 3. RLS (Row Level Security) 설정
-- 학생들이 자유롭게 점수를 등록하고, 실시간으로 랭킹 보드를 볼 수 있도록 설정합니다.
ALTER TABLE public.quiz_scores ENABLE ROW LEVEL SECURITY;

-- 기존에 동일한 정책이 존재할 경우 에러가 나지 않도록 먼저 삭제합니다.
DROP POLICY IF EXISTS "전체 랭킹 조회 허용" ON public.quiz_scores;
DROP POLICY IF EXISTS "퀴즈 결과 등록 허용" ON public.quiz_scores;

-- 누구나 랭킹 정보를 조회(Select)할 수 있도록 허용
CREATE POLICY "전체 랭킹 조회 허용" 
ON public.quiz_scores 
FOR SELECT 
USING (true);

-- 누구나 자신의 퀴즈 결과를 등록(Insert)할 수 있도록 허용
CREATE POLICY "퀴즈 결과 등록 허용" 
ON public.quiz_scores 
FOR INSERT 
WITH CHECK (true);

-- 4. Supabase Realtime (실시간 기능) 활성화
-- 이 설정을 통해 다른 학생이 점수를 등록했을 때 실시간으로 순위표가 갱신됩니다.
-- 이미 테이블이 publication에 등록되어 있는 경우 에러가 나지 않도록 조건부로 추가합니다.
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 
        FROM pg_publication_rel pr
        JOIN pg_publication p ON p.oid = pr.prpubid
        JOIN pg_class c ON c.oid = pr.prrelid
        WHERE p.pubname = 'supabase_realtime' 
          AND c.relname = 'quiz_scores'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.quiz_scores;
    END IF;
END $$;
