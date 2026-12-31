import { ref } from 'vue'

export interface PromptOpts {
  title?: string
  icon?: string
  placeholder?: string
  defaultValue?: string
  okText?: string
  cancelText?: string
  required?: boolean
  validate?: (v: string) => string | null
}

interface PromptState {
  open: boolean
  message: string
  opts: PromptOpts
  resolve: ((v: string | null) => void) | null
}

const state = ref<PromptState>({
  open: false,
  message: '',
  opts: {},
  resolve: null,
})

export function usePromptState() {
  return state
}

export function showPrompt(message: string, opts: PromptOpts = {}): Promise<string | null> {
  return new Promise((resolve) => {
    state.value = { open: true, message, opts, resolve }
  })
}

export function resolvePrompt(value: string | null): void {
  state.value.resolve?.(value)
  state.value = { open: false, message: '', opts: {}, resolve: null }
}
