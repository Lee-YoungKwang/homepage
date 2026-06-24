import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "에듀빌더 | 나만의 교육용 웹앱 만들기",
  description: "가장 쉽고 빠르게 교육용 웹 서비스의 뼈대를 구성하고 배포해 보세요.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <body className={`${inter.className} min-h-screen flex flex-col justify-between`}>
        {/* 상단 헤더 */}
        <header className="sticky top-0 z-50 w-full border-b border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
            {/* 로고 영역 */}
            <div className="flex items-center space-x-2">
              <span className="text-xl font-bold tracking-tight bg-gradient-to-r from-blue-600 to-indigo-600 dark:from-blue-400 dark:to-indigo-400 bg-clip-text text-transparent">
                EduBuilder 🎓
              </span>
            </div>
            
            {/* 네비게이션 메뉴 (반응형 대비 공간) */}
            <nav className="hidden md:flex items-center space-x-6 text-sm font-medium text-slate-600 dark:text-slate-300">
              <a href="#" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">서비스 소개</a>
              <a href="#" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">학습 가이드</a>
              <a href="#" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">커뮤니티</a>
              {/* // 여기에 새로운 상단 네비게이션 메뉴나 로그인 버튼 컴포넌트를 추가하세요 */}
            </nav>

            {/* 모바일 햄버거 버튼 또는 간단한 우측 메뉴 버튼 공간 */}
            <div className="flex items-center space-x-4">
              <button className="px-4 py-2 text-xs font-semibold bg-slate-900 dark:bg-slate-50 text-white dark:text-slate-900 rounded-full hover:bg-slate-800 dark:hover:bg-slate-200 transition-colors">
                시작하기
              </button>
            </div>
          </div>
        </header>

        {/* 메인 콘텐츠 영역 */}
        <main className="flex-grow">
          {children}
        </main>

        {/* 하단 푸터 */}
        <footer className="w-full border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 py-8">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="text-sm text-slate-500 dark:text-slate-400">
              © {new Date().getFullYear()} EduBuilder. All rights reserved.
            </div>
            {/* // 여기에 푸터 추가 링크(개인정보처리방침, 이용약관 등) 컴포넌트를 추가하세요 */}
            <div className="flex space-x-6 text-xs text-slate-400 dark:text-slate-500">
              <a href="#" className="hover:underline">이용약관</a>
              <a href="#" className="hover:underline">개인정보처리방침</a>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
