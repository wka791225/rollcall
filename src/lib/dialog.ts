
export const dialog = reactive({ open: false, message: '', resolve: null as ((answer: boolean) => void) | null })

export function confirmDialog(message: string) {
  return new Promise<boolean>((resolve) => Object.assign(dialog, { open: true, message, resolve }))
}

export function closeDialog(answer: boolean) {
  dialog.open = false
  dialog.resolve?.(answer)
}
