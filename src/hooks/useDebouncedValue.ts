import { useEffect, useState } from 'react'

/** 값이 delay(ms) 동안 바뀌지 않을 때만 갱신된 값을 돌려줘요. (검색 입력용) */
export function useDebouncedValue<T>(value: T, delay = 200): T {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(timer)
  }, [value, delay])
  return debounced
}
