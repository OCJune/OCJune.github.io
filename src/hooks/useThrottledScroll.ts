import { useEffect, useEffectEvent } from 'react'
import { throttle } from '../lib/timing'

/** 스크롤 이벤트를 wait(ms) 간격으로 줄여서 handler를 불러요. */
export function useThrottledScroll(handler: () => void, wait = 100) {
  const onScroll = useEffectEvent(handler)
  useEffect(() => {
    const throttled = throttle(() => onScroll(), wait)
    onScroll()
    window.addEventListener('scroll', throttled, { passive: true })
    window.addEventListener('resize', throttled, { passive: true })
    return () => {
      throttled.cancel()
      window.removeEventListener('scroll', throttled)
      window.removeEventListener('resize', throttled)
    }
  }, [wait])
}
