
export const toast = reactive({ text: '', error: false })
let timer: ReturnType<typeof setTimeout> | undefined

export function notify(text: string, error = false) {
  Object.assign(toast, { text, error })
  clearTimeout(timer)
  timer = setTimeout(() => (toast.text = ''), 3000)
}

// 執行並顯示結果
export async function run(action: () => unknown, success?: string) {
  try {
    await action()
    if (success) notify(success)
    return true
  } catch (e) {
    notify(e instanceof Error ? e.message : String(e), true)
    return false
  }
}
