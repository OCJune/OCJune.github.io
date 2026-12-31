# Juniverse

저장소에 마크다운으로 쓴 글을 GitHub Pages(https://ocjune.github.io)로 배포하는 개인 기술 블로그예요.

- **화면**: Vite + React 19, TanStack Router(주소), TanStack Query(데이터), React Compiler(자동 메모이제이션)
- **글**: `content/posts/*.md` → 빌드할 때 HTML로 변환 → `public/data/*.json`
- **이미지**: `content/assets/<주소>/` → 빌드할 때 `/media/<주소>/`로 복사 (가로·세로 크기를 읽어 넣어요)
- **배포**: main에 푸시하면 GitHub Actions가 빌드해서 Pages에 올려요. (약 2분)

## 글 쓰고 올리기

1. `content/posts/_template.md`를 복사해 `content/posts/<주소>.md`로 저장해요. 파일 이름이 주소가 돼요.
   - `react-compiler.md` → `https://ocjune.github.io/posts/react-compiler`
2. 이미지는 `content/assets/<주소>/`에 넣고 본문에 상대 경로로 적어요.
3. `npm run dev`로 미리 봐요. 글·이미지를 고치면 화면이 알아서 새로고침돼요.
4. 머리말의 `draft: true`를 지우고(또는 `false`) 커밋·푸시하면 발행돼요.

```bash
git add content
git commit -m "Add react compiler post"
git push
```

```
content/
  site.yml                    블로그 소개 문구, 태그 색
  posts/
    _template.md              글 양식 (_로 시작하는 파일은 올라가지 않아요)
    react-compiler.md
  assets/
    react-compiler/
      1.jpg
      diagram.png
```

## 글 쓰는 규칙

### 머리말

```yaml
---
title: 글 제목                  # 필수
date: 2026-12-31               # 필수. 목록은 이 날짜 최신순이에요.
description: 한 문장 요약        # 목록·공유 미리보기에 나와요.
tags: [React, 회고]
draft: true                    # true면 발행하지 않아요. (npm run dev에서는 보여요)
slug: my-post                  # 선택: 파일 이름 대신 쓸 주소
updated: 2027-01-05            # 선택: 수정일을 직접 정할 때
---
```

- 머리말이 잘못됐거나 이미지 파일이 없으면 빌드가 멈춰요. 이미 배포된 사이트는 그대로 남아요.
- 발행한 뒤에 파일 이름(주소)을 바꾸면 예전 주소가 404가 돼요.
- 수정일은 `updated`가 없으면 그 파일의 마지막 커밋 날짜예요. 작성일과 처음 커밋한 날보다 늦을 때만 글 위에 `수정 2027.01.05`처럼 같이 나와요. 처음 올린 커밋만 있으면 나오지 않아요.

### 본문

| 쓰고 싶은 것 | 이렇게 써요 |
| --- | --- |
| 제목 | `##`부터 써요. 글 제목(h1)은 머리말의 `title`이에요. `#`을 쓰면 한 단계씩 작아져요. |
| 사진 | `![사진 설명](../assets/<주소>/1.jpg)` → `[사진 n] 사진 설명` |
| 그림 | `![그림: 설명](../assets/<주소>/diagram.png)` → `[그림 n] 설명` |
| 출처 | 이미지 바로 다음 줄에 `출처: [이름](주소)` |
| 콜아웃 | `> [!TIP]` 다음 줄부터 내용. NOTE(회색) · TIP(라임) · IMPORTANT(네이비) · WARNING · CAUTION(마젠타) |
| 목차 | `[[toc]]`만 한 줄에 |
| 북마크 카드 | 주소만 한 줄에. 유튜브 주소면 동영상이 들어가요. |
| 토글 | `<details><summary>제목</summary>` … `</details>` (안쪽 앞뒤에 빈 줄) |
| 코드 | ` ```ts ` 처럼 언어를 적으면 하이라이트와 언어 라벨이 붙어요. |
| 수식 | `$인라인$`, `$$ 블록 $$` (KaTeX) |

- 파일 이름에 공백이 있으면 `![설명](<../assets/my-post/내 사진.jpg>)`처럼 `< >`로 감싸요.
- 이미지는 빌드 때 원본 그대로 복사돼요. 큰 사진은 올리기 전에 가로 1440px 정도로 줄여 주세요.
- 태그 색은 `content/site.yml`의 `tagTones`에서 정해요. 적지 않으면 이름에 따라 자동으로 정해져요.
- 블로그 소개 문구는 `content/site.yml`의 `description` 한 곳에서만 고쳐요. 푸터, `<meta>`, RSS, 기본 OG 이미지에 같이 들어가고, 비워 두면 빌드가 멈춰요.
- 수식이 있는 글에서만 KaTeX 스타일을 불러와요.

## 로컬에서 실행

```bash
npm install
npm run dev        # 초안까지 포함해서 개발 서버 실행
npm run build      # 콘텐츠 생성 → 타입 검사 → 번들 → 글별 HTML·OG 이미지·RSS 생성
npm run preview    # 빌드 결과 확인
npm run check      # 마크다운 변환 규칙 점검
```

## 구조

```
content/               글(posts), 이미지(assets), 블로그 설정(site.yml)
scripts/
  build-content.ts     content/ → public/data/(index·posts/*·search).json, public/media/
  postbuild.ts         dist/posts/<slug>.html, 404.html, og/*.png, rss.xml, sitemap.xml
  lib/                 글 읽기, 마크다운 → HTML(그림·콜아웃·북마크), 이미지 복사, OG 이미지
  __checks__/          변환 규칙 점검 (npm run check)
src/
  router.tsx           라우트: /, /?tag=…&page=…, /posts/$slug
  pages/               홈, 글, 404
  components/          헤더·푸터·검색(열 때 search.json을 받아요)·태그 필터·본문(코드 복사, 이미지 확대)
  hooks/               useDebouncedValue, useThrottledScroll, useTheme
  styles/              Figma 토큰(라이트·다크), 컴포넌트, 본문 스타일
  main.tsx             폰트는 @fontsource로 직접 호스팅해요 (Google Fonts 요청 없음)
```
