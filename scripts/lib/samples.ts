import type { Tag } from '../../src/content-types.ts'

// NOTION_TOKEN이 없을 때(로컬 첫 실행, 시크릿 등록 전 배포) 쓰는 예시 글이에요.

const T = {
  next: { name: 'Next.js', tone: 'magenta' },
  perf: { name: '성능', tone: 'gray' },
  ds: { name: '디자인 시스템', tone: 'navy' },
  dark: { name: '다크모드', tone: 'navy' },
  ts: { name: 'TypeScript', tone: 'magenta' },
  collab: { name: '협업', tone: 'lime' },
  retro: { name: '회고', tone: 'lime' },
  git: { name: 'Git', tone: 'magenta' },
} satisfies Record<string, Tag>

const fig = (src: string, desc: string, opts: { kind?: 'photo' | 'figure'; source?: string; w?: number; h?: number } = {}) =>
  `<figure class="figure" data-kind="${opts.kind ?? 'photo'}" data-numbered=""><img src="${src}" width="${opts.w ?? 1440}" height="${opts.h ?? 810}" alt="${desc}" loading="lazy" decoding="async" data-zoomable=""><figcaption class="figure__caption"><span class="figure__row"><span class="figure__label" data-figure-label=""></span><span class="figure__text">${desc}</span></span>${opts.source ? `<span class="figure__source">출처: ${opts.source}</span>` : ''}</figcaption></figure>`

export interface SamplePost {
  slug: string
  title: string
  description: string
  date: string
  tags: Tag[]
  markdown: string
}

export const samplePosts: SamplePost[] = [
  {
    slug: 'app-router-review',
    title: 'App Router의 장점은 우리에게도 장점일까요?',
    description: '서버 컴포넌트로 옮기며 직접 측정한 수치와, 도입 여부를 판단한 기준을 공유해요.',
    date: '2026-09-12',
    tags: [T.next, T.perf],
    markdown: `이 블로그는 오랫동안 Pages Router로 운영해 왔어요. App Router가 좋다는 이야기는 많이 들었지만, 제 프로젝트에서도 정말 좋은 선택인지는 직접 재 보기 전까지 알 수 없었어요.

그래서 두 달 동안 같은 화면을 두 가지 방식으로 만들고, 실제 사용자 환경에서 지표를 측정했어요. 이 글은 그 결과와 판단 기준에 대한 기록이에요.

<nav data-toc=""></nav>

# 무엇을 측정했나요?

측정 지표는 세 가지로 좁혔어요. 초기 로딩 시간, 라우팅 전환 시간, 그리고 번들 크기예요. 세 가지 모두 \`app\` 디렉터리로 옮긴 뒤 유의미하게 바뀌었어요.

- 초기 로딩(LCP)은 서버 컴포넌트 도입 후 평균 **18%** 빨라졌어요
- 라우팅 전환은 캐시 전략에 따라 오히려 느려지는 구간이 있었어요
- 클라이언트 번들은 약 32% 줄었어요

| 지표 | Pages Router | App Router |
| --- | --- | --- |
| LCP | 2.4s | 1.97s |
| 번들 | 312KB | 212KB |

# 서버 컴포넌트로 옮기기

가장 먼저 한 일은 데이터 패칭을 서버로 내리는 일이었어요. \`generateStaticParams\`로 목록을 정적으로 만들고, 상세는 요청 시점에 렌더링했어요.

\`\`\`ts
// app/articles/[slug]/page.tsx
export async function generateStaticParams() {
  const articles = await getArticles();
  return articles.map((a) => ({ slug: a.slug }));
}

export default async function Page({ params }) {
  const article = await getArticle(params.slug);
  return <Article {...article} />;
}
\`\`\`

<aside class="callout" data-tone="magenta">
<span class="callout__icon" aria-hidden="true">💡</span>
<div class="callout__body">

캐시 전략을 정하지 않은 채 옮기면 라우팅이 오히려 느려질 수 있어요. 전환 속도부터 먼저 측정해 보세요.

</div>
</aside>

## 캐시는 어디에 두었나요?

정적인 목록은 빌드 시점에, 자주 바뀌는 상세는 \`revalidate\`로 60초마다 갱신했어요. 전환 속도는 다음 식으로 비교했어요.

$$
\\Delta t = \\frac{1}{n}\\sum_{i=1}^{n} (t^{app}_i - t^{pages}_i)
$$

# 다크모드도 같이 정리했어요

화면을 옮기는 김에 색상 체계도 손봤어요. 값을 직접 쓰는 대신 토큰을 모드별로 나눠 두니, 다크모드 대응이 색 하나 바꾸는 일로 줄었어요.

${fig('/samples/sunset.svg', '해 질 녘 한강에서 찍은 사진. 캡션은 이미지 바로 아래에 왼쪽 정렬로 둬요.')}

${fig('/samples/diagram.svg', 'Transformer 모델 구조. 인코더의 출력이 디코더의 Cross Attention으로 전달돼요.', { kind: 'figure', source: '<a href="https://arxiv.org/abs/1706.03762">Vaswani, A. et al. (2017). Attention Is All You Need. NeurIPS 30.</a>', h: 640 })}

> 좋은 선택인지 아닌지는, 내 프로젝트의 숫자로만 답할 수 있어요.

<details>
<summary>측정 환경이 궁금하다면</summary>

모바일은 Moto G Power 기준 4G 속도로, 데스크톱은 M2 맥북 기준으로 측정했어요.

</details>

# 그래서 도입했나요?

절반만 도입했어요. 목록과 정적인 화면은 App Router로 옮겼고, 인터랙션이 많은 화면은 당분간 그대로 두기로 했어요. 측정 결과가 확실히 좋았던 곳부터 옮기는 것이 가장 안전한 순서였어요.

- [x] 목록 화면 이전
- [x] 상세 화면 이전
- [ ] 에디터 화면 이전
`,
  },
  {
    slug: 'design-tokens-dark-mode',
    title: '다크모드를 색이 아니라 토큰으로 설계하기',
    description: '색상값을 모드로 분리하고 CSS 변수로 옮기며 배운 것들을 정리했어요.',
    date: '2026-09-03',
    tags: [T.ds, T.dark],
    markdown: `다크모드를 "색을 반전하는 일"로 생각하면 금방 한계에 부딪혀요. 이 글에서는 역할 이름으로 토큰을 만들고, 모드마다 값을 다르게 주는 방법을 정리했어요.

# 역할로 이름 짓기

\`gray-900\` 대신 \`text/primary\`처럼 쓰임새로 이름을 지으면, 다크모드에서 값만 바꾸면 돼요.

\`\`\`css
:root { --text-primary: #2a2a2e; }
[data-theme='dark'] { --text-primary: #e8e7e3; }
\`\`\`
`,
  },
  {
    slug: 'type-narrowing',
    title: '타입 좁히기, 어디까지 해야 할까요?',
    description: '판별 유니온과 타입 가드를 실무 코드 기준으로 다시 정리했어요.',
    date: '2026-08-31',
    tags: [T.ts],
    markdown: `타입 가드를 남발하면 코드가 읽기 어려워져요. 판별 유니온으로 시작하는 편이 대부분 더 깔끔했어요.

\`\`\`ts
type Result = { ok: true; data: string } | { ok: false; error: Error }

function handle(r: Result) {
  if (r.ok) return r.data
  throw r.error
}
\`\`\`
`,
  },
  {
    slug: 'writing-team',
    title: '문서를 쓰는 팀이 더 빨리 움직이는 이유',
    description: '기록이 의사결정 속도를 어떻게 바꿨는지 6개월치 데이터로 확인했어요.',
    date: '2026-08-20',
    tags: [T.collab, T.retro],
    markdown: `회의를 줄이고 문서를 늘렸더니 결정이 빨라졌어요. 무엇이 달라졌는지 정리했어요.

# 결정 기록 남기기

결정마다 배경, 선택지, 결론을 한 페이지로 남겼어요.
`,
  },
  {
    slug: 'commit-message-review',
    title: '커밋 메시지가 코드 리뷰를 바꾼다',
    description: '리뷰 소요 시간을 30% 줄인 커밋 컨벤션 실험기를 공유해요.',
    date: '2026-08-11',
    tags: [T.git, T.collab],
    markdown: `커밋을 작게 나누고 메시지에 "왜"를 적기 시작했더니 리뷰가 빨라졌어요.

\`\`\`bash
git commit -m "fix: 목록 정렬이 날짜 역순이 되도록 수정"
\`\`\`
`,
  },
]
