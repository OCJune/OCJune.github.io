import { useNavigate } from '@tanstack/react-router'
import { useEffect, useState, type MouseEvent } from 'react'
import { CloseIcon } from './Icons'

interface LightboxImage {
  src: string
  alt: string
  caption: string
}

function Lightbox({ image, onClose }: { image: LightboxImage; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [onClose])

  return (
    <div className="lightbox" role="dialog" aria-modal="true" aria-label="이미지 크게 보기" onClick={onClose}>
      <button type="button" className="lightbox__close" aria-label="닫기" autoFocus>
        <CloseIcon />
      </button>
      <figure style={{ margin: 0, display: 'grid', justifyItems: 'center' }}>
        <img src={image.src} alt={image.alt} />
        {image.caption && <figcaption className="lightbox__caption">{image.caption}</figcaption>}
      </figure>
    </div>
  )
}

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    // 권한이 없거나 http 환경이면 예전 방식으로 복사해요.
    const area = document.createElement('textarea')
    area.value = text
    area.setAttribute('readonly', '')
    area.style.cssText = 'position:fixed;opacity:0;pointer-events:none'
    document.body.append(area)
    area.select()
    const ok = document.execCommand('copy')
    area.remove()
    return ok
  }
}

/**
 * 빌드 때 만든 본문 HTML을 그대로 넣고, 필요한 동작만 이벤트 위임으로 붙여요.
 * - 코드 복사 버튼, 이미지 확대(라이트박스), 내부 링크는 라우터로 이동
 */
export function PostBody({ html }: { html: string }) {
  const navigate = useNavigate()
  const [zoomed, setZoomed] = useState<LightboxImage | null>(null)

  const onClick = async (e: MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement

    const copyButton = target.closest<HTMLButtonElement>('[data-copy]')
    if (copyButton) {
      const code = copyButton.closest('.code-block')?.querySelector('pre')?.textContent ?? ''
      const ok = await copyText(code)
      copyButton.textContent = ok ? '복사됨' : '복사 실패'
      copyButton.dataset.copied = String(ok)
      setTimeout(() => {
        copyButton.textContent = '복사'
        delete copyButton.dataset.copied
      }, 1600)
      return
    }

    const img = target.closest<HTMLImageElement>('img[data-zoomable]')
    if (img) {
      const figure = img.closest('figure')
      const caption = [figure?.querySelector('.figure__label')?.textContent, figure?.querySelector('.figure__text')?.textContent]
        .filter(Boolean)
        .join(' ')
      setZoomed({ src: img.currentSrc || img.src, alt: img.alt, caption })
      return
    }

    const link = target.closest<HTMLAnchorElement>('a[href^="/"]')
    if (link && !e.metaKey && !e.ctrlKey && !e.shiftKey && e.button === 0) {
      e.preventDefault()
      void navigate({ href: link.getAttribute('href')! })
    }
  }

  return (
    <>
      {/* 본문은 빌드 때 저장소의 마크다운 → HTML로 변환된 신뢰할 수 있는 내용이에요. */}
      <div className="prose" dangerouslySetInnerHTML={{ __html: html }} onClick={onClick} />
      {zoomed && <Lightbox image={zoomed} onClose={() => setZoomed(null)} />}
    </>
  )
}
