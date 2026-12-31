---
# 이 파일은 글 양식이에요. 이름이 _로 시작해서 블로그에는 올라가지 않아요.
# 복사해서 content/posts/<주소>.md로 저장하면 /posts/<주소> 글이 돼요. (예: react-compiler.md → /posts/react-compiler)
title: 글 제목
description: 목록과 공유 미리보기에 나오는 한 문장 요약
date: 2026-12-31
tags: [React, 회고]
# 초안은 true로 두세요. 블로그에는 올라가지 않고, npm run dev에서만 보여요.
draft: true
# 선택: 파일 이름 대신 쓸 주소
# slug: my-post
---

본문은 `##` 제목부터 써요. 글 제목(h1)은 위의 title이에요.

[[toc]]

## 이미지

이미지는 `content/assets/<주소>/`에 넣고 상대 경로로 적어요.

![사진 설명은 대괄호 안에 적어요](../assets/my-post/1.jpg)

![그림: "그림:"으로 시작하면 [그림 n]으로 번호가 붙어요](../assets/my-post/diagram.png)
출처: [링크도 쓸 수 있어요](https://example.com)

## 콜아웃

> [!TIP]
> 팁은 라임색이에요. NOTE(회색), IMPORTANT(네이비), WARNING·CAUTION(마젠타)도 있어요.

## 코드

```ts
const answer = 42
```

## 수식

인라인 $e^{i\pi} + 1 = 0$, 블록은 아래처럼 써요.

$$
E = mc^2
$$

## 토글

<details>
<summary>펼쳐 보기</summary>

`<summary>` 다음과 `</details>` 앞에 빈 줄을 두어야 안쪽이 마크다운으로 바뀌어요.

</details>

## 북마크 · 유튜브

주소만 한 줄에 적으면 카드가 돼요. 유튜브 주소면 동영상이 들어가요.

https://github.com/OCJune
