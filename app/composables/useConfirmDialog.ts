// A confirmation keeps its subject while it closes, so its text does not blink during the leave animation.
export const useConfirmDialog = <T>(): {
  target: ShallowRef<T | undefined>
  isOpen: ShallowRef<boolean>
  open: (value: T) => void
} => {
  const target = shallowRef<T | undefined>()
  const isOpen = shallowRef(false)
  const open = (value: T): void => {
    target.value = value
    isOpen.value = true
  }
  return { target, isOpen, open }
}
