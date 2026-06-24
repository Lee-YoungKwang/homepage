# 🎓 교육용 웹앱 보일러플레이트 (Next.js + Tailwind CSS)

이 프로젝트는 Vercel을 통해 즉시 배포할 수 있는 가장 단순하고 깔끔한 교육용 웹 서비스의 기본 뼈대(Boilerplate)입니다.

## 🛠️ 기술 스택
- **Framework**: Next.js 15 (App Router)
- **Styling**: Tailwind CSS v3
- **Language**: TypeScript

## 📂 폴더 구조
```
├── app/
│   ├── globals.css  # Tailwind CSS 지시어 및 기본 스타일
│   ├── layout.tsx   # 공통 레이아웃 (헤더, 푸터 포함)
│   └── page.tsx     # 메인 Hero 영역 및 컴포넌트 추가 주석
├── package.json     # 프로젝트 의존성 및 빌드 스크립트
├── tailwind.config.ts # Tailwind CSS 설정
└── tsconfig.json    # TypeScript 설정
```

## 🚀 배포 방법 (Vercel)
이 저장소는 어떠한 서버/DB 연동 없이 브라우저 단독으로 렌더링되므로, Vercel 연동 시 별도의 환경 설정 없이 즉시 빌드 및 배포가 완료됩니다.

1. 이 프로젝트를 GitHub 저장소(Repository)에 업로드(Push)합니다.
2. [Vercel](https://vercel.com/)에 로그인한 뒤, **Add New Project**를 선택합니다.
3. 방금 생성한 GitHub 저장소를 가져온(Import) 뒤 **Deploy**를 클릭합니다.

## 💻 로컬 개발 시작
로컬 환경에 Node.js가 설치되어 있다면 아래 명령어로 개발 서버를 실행할 수 있습니다.
```bash
npm install
npm run dev
```
