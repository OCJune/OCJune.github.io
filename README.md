# mylog tech

노션에 쓴 글을 가져와 GitHub Pages(https://ocjune.github.io)로 배포하는 개인 기술 블로그예요.

- **화면**: Vite + React 19, TanStack Router(주소), TanStack Query(데이터), React Compiler(자동 메모이제이션)
- **글**: 노션 Posts 데이터베이스 → 빌드할 때 HTML로 변환 → `public/data/*.json`
- **이미지**: Cloudinary(키가 있을 때) 또는 사이트 안(`public/notion-images`)
- **배포**: GitHub Actions가 push할 때, 3시간마다, 수동 실행할 때 빌드해서 Pages에 올려요.

## 로컬에서 실행

```bash
npm install
npm run dev        # .env.local의 노션 글로 개발 서버 실행 (키가 없으면 빈 상태 화면)
npm run build      # 콘텐츠 생성 → 타입 검사 → 번들 → 글별 HTML·OG 이미지·RSS 생성
npm run preview    # 빌드 결과 확인
```

노션 글로 실행하려면 `.env.example`을 `.env.local`로 복사하고 `NOTION_TOKEN`을 채워요.
`.env*` 파일은 `.gitignore`에 들어 있어 GitHub에 올라가지 않아요.

## 배포 설정 (한 번만)

1. 노션에서 [내부 통합](https://www.notion.so/profile/integrations)을 만들고 토큰을 복사해요.
2. 노션 "mylog tech 블로그" 페이지 → `···` → **연결** → 만든 통합을 추가해요.
3. GitHub 저장소 **Settings → Secrets and variables → Actions**에 아래 값을 등록해요.

| 이름 | 값 | 필수 |
| --- | --- | --- |
| `NOTION_TOKEN` | 노션 통합 토큰 | ✓ |
| `NOTION_DATA_SOURCE_ID` | `43383929-9dc0-81ab-a099-000bb7a67c4a` | ✓ |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary Cloud name | |
| `CLOUDINARY_API_KEY` | Cloudinary API key | |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret | |

4. **Actions → Deploy to GitHub Pages → Run workflow**로 바로 배포해요.

시크릿이 없으면 글 없이 빌드돼서 "아직 발행된 글이 없어요" 화면이 보여요.
노션 요청이 실패하면 빌드가 멈추고, 이미 배포된 사이트는 그대로 남아요.

## 글 쓰는 규칙

노션 "mylog tech 블로그" 페이지에 자세히 적어 두었어요. 요약하면:

- 푸터·공유 미리보기의 소개 문구는 **Posts 데이터베이스 설명**을 고치면 바뀌어요.
- **Status**가 `발행`인 글만 올라가요. **Slug**가 주소(`/posts/<slug>`)가 돼요.
- 이미지 캡션 첫 줄은 설명(`[사진 n]`), `그림:`으로 시작하면 `[그림 n]`, `출처:`로 시작하는 줄은 출처예요.
- 노션 제목 1·2·3은 블로그에서 한 단계 작은 제목(h2·h3·h4)이 돼요.
- 태그 색은 노션 선택지 색을 따라가요: 분홍·빨강·주황 → 마젠타, 파랑·보라 → 네이비, 노랑·초록·갈색 → 라임, 그 밖 → 회색.

## 구조

```
scripts/
  build-content.ts     노션 → public/data/*.json (블로그 소개 문구는 Posts DB 설명)
  postbuild.ts         dist/posts/<slug>.html, 404.html, og/*.png, rss.xml, sitemap.xml
  lib/                 노션 조회, 블록 변환, 마크다운 → HTML, 이미지 저장, OG 이미지
  __checks__/          노션 토큰 없이 변환기를 점검하는 스크립트 (npm run check)
src/
  router.tsx           라우트: /, /?tag=…&page=…, /posts/$slug
  pages/               홈, 글, 404
  components/          헤더·푸터·검색(디바운스)·태그 필터·본문(코드 복사, 이미지 확대)
  hooks/               useDebouncedValue, useThrottledScroll, useTheme
  styles/              Figma 토큰(라이트·다크), 컴포넌트, 본문 스타일
```
