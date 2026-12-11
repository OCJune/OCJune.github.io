/** 마지막 호출 후 wait(ms) 동안 다시 불리지 않으면 실행해요. */
export function debounce<A extends unknown[]>(fn: (...args: A) => void, wait: number) {
  let timer: ReturnType<typeof setTimeout> | undefined
  const debounced = (...args: A) => {
    clearTimeout(timer)
    timer = setTimeout(() => fn(...args), wait)
  }
  debounced.cancel = () => clearTimeout(timer)
  return debounced
}

/** wait(ms)마다 최대 한 번 실행해요. 마지막 호출은 놓치지 않도록 끝에 한 번 더 실행해요. */
export function throttle<A extends unknown[]>(fn: (...args: A) => void, wait: number) {
  let last = 0
  let timer: ReturnType<typeof setTimeout> | undefined
  let pending: A | undefined
  const run = (args: A) => {
    last = Date.now()
    pending = undefined
    fn(...args)
  }
  const throttled = (...args: A) => {
    const remaining = wait - (Date.now() - last)
    if (remaining <= 0) {
      clearTimeout(timer)
      timer = undefined
      run(args)
    } else {
      pending = args
      timer ??= setTimeout(() => {
        timer = undefined
        if (pending) run(pending)
      }, remaining)
    }
  }
  throttled.cancel = () => {
    clearTimeout(timer)
    timer = undefined
    pending = undefined
  }
  return throttled
}
