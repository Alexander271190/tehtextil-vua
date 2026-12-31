import { ref } from 'vue'

export interface ConfirmOpts {
  title?: string
  icon?: string
  okText?: string
  cancelText?: string
  okClass?: 'btn-danger' | 'btn-warning' | 'btn-admin-primary' | string
}

interface ConfirmState {
  open: boolean
  message: string
  opts: ConfirmOpts
  resolve: ((v: boolean) => void) | null
}

const state = ref<ConfirmState>({
  open: false,
  message: '',
  opts: {},
  resolve: null,
})

export function useConfirmState() {
  return state
}

export function showConfirm(message: string, opts: ConfirmOpts = {}): Promise<boolean> {
  return new Promise((resolve) => {
    state.value = { open: true, message, opts, resolve }
  })
}

export function resolveConfirm(value: boolean): void {
  state.value.resolve?.(value)
  state.value = { open: false, message: '', opts: {}, resolve: null }
}
