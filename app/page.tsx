import React from "react";

export default function Home() {
  return (
    <div className="flex flex-col items-center justify-center w-full">
      {/* 1. Hero Section (환영 영역) */}
      <section className="relative w-full py-20 lg:py-32 flex flex-col items-center justify-center text-center px-4 bg-gradient-to-b from-blue-50/50 via-white to-transparent dark:from-slate-900/50 dark:via-slate-950 dark:to-transparent">
        {/* 장식용 배경 요소 (추후 커스터마이징 가능) */}
        <div className="absolute inset-0 -z-10 h-full w-full bg-[linear-gradient(to_right,#e2e8f0_1px,transparent_1px),linear-gradient(to_bottom,#e2e8f0_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] dark:bg-[linear-gradient(to_right,#334155_1px,transparent_1px),linear-gradient(to_bottom,#334155_1px,transparent_1px)] opacity-40" />

        <div className="max-w-3xl mx-auto space-y-6">
          {/* 배지 형태의 데코레이션 */}
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300 ring-1 ring-inset ring-blue-700/10 dark:ring-blue-400/20">
            <span>✨ 10분 만에 완성하는 나만의 웹 서비스</span>
          </div>

          {/* 메인 타이틀 (반응형 폰트 및 그라데이션 텍스트) */}
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-900 dark:text-slate-50">
            나만의{" "}
            <span className="bg-gradient-to-r from-blue-600 to-indigo-600 dark:from-blue-400 dark:to-indigo-400 bg-clip-text text-transparent">
              교육용 웹앱
            </span>{" "}
            만들기
          </h1>

          {/* 설명 문구 */}
          <p className="text-base sm:text-lg lg:text-xl text-slate-600 dark:text-slate-300 max-w-2xl mx-auto leading-relaxed">
            EduBuilder 기본 템플릿에 오신 것을 환영합니다! 이 보일러플레이트는 복잡한 설정 없이 브라우저에 즉시 렌더링되며, 
            Vercel에 즉시 배포할 수 있도록 구성되었습니다. 이제 여러분만의 교육 기능을 추가해 보세요.
          </p>

          {/* CTA / 가짜(Placeholder) 버튼 */}
          <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-4">
            <button 
              type="button"
              className="w-full sm:w-auto px-8 py-4 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-500 active:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-400 rounded-xl shadow-lg shadow-blue-500/20 hover:shadow-blue-500/30 transition-all duration-200"
            >
              새로운 기능 학습하기
            </button>
            <button 
              type="button"
              className="w-full sm:w-auto px-8 py-4 text-sm font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-xl transition-colors duration-200"
            >
              문서 보기
            </button>
          </div>
        </div>
      </section>

      {/* 2. Features / Content Section (미래 컴포넌트 추가를 위한 그리드 공간) */}
      <section className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center mb-12">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-50">
            학습 서비스 구성 요소
          </h2>
          <p className="text-sm sm:text-base text-slate-500 dark:text-slate-400 mt-2">
            아래 그리드 구조를 활용하여 원하는 교육 콘텐츠 카드를 추가해 보세요.
          </p>
        </div>

        {/* 3단 반응형 그리드 (모바일 1열 -> 태블릿 2열 -> 데스크톱 3열) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {/* Card 1: 퀴즈 만들기 */}
          <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm hover:shadow-md transition-shadow">
            <div className="text-3xl mb-4">📝</div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-slate-50 mb-2">실시간 퀴즈 컴포넌트</h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
              학생들이 실시간으로 문제를 풀고 오답 노트를 작성할 수 있는 모듈입니다.
            </p>
            {/* // 여기에 퀴즈 컴포넌트 (예: <QuizContainer />)를 임포트하여 배치하세요 */}
            <span className="text-xs font-semibold text-blue-600 dark:text-blue-400">컴포넌트 추가 대기 중 →</span>
          </div>

          {/* Card 2: 진도율 트래커 */}
          <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm hover:shadow-md transition-shadow">
            <div className="text-3xl mb-4">📈</div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-slate-50 mb-2">학습 진도율 그래프</h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
              학생 개인별 학습 진행 상황과 성취도를 대시보드로 시각화해 줍니다.
            </p>
            {/* // 여기에 차트나 프로그레스 바 컴포넌트 (예: <ProgressBar />)를 임포트하여 배치하세요 */}
            <span className="text-xs font-semibold text-blue-600 dark:text-blue-400">컴포넌트 추가 대기 중 →</span>
          </div>

          {/* Card 3: 화상 강의실 */}
          <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm hover:shadow-md transition-shadow">
            <div className="text-3xl mb-4">🎥</div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-slate-50 mb-2">화상 라이브 미팅룸</h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
              선생님과 학생이 상호작용할 수 있는 실시간 비디오 스트리밍 영역입니다.
            </p>
            {/* // 여기에 WebRTC 또는 화상 API 컴포넌트 (예: <VideoRoom />)를 임포트하여 배치하세요 */}
            <span className="text-xs font-semibold text-blue-600 dark:text-blue-400">컴포넌트 추가 대기 중 →</span>
          </div>
        </div>

        {/* // 여기에 추가적인 섹션 (예: 강사 소개, 후기, 자주 묻는 질문 등)을 자유롭게 구성하세요 */}
      </section>
    </div>
  );
}
