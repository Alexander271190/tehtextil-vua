<script setup lang="ts">
import { onMounted, onBeforeUnmount, ref, watch } from 'vue'
import Quill from 'quill'
import 'quill/dist/quill.snow.css'

const props = defineProps<{
  modelValue: string
  placeholder?: string
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void
}>()

const el = ref<HTMLDivElement | null>(null)
let quill: Quill | null = null

const toolbar = [
  [{ header: [2, 3, false] }],
  ['bold', 'italic', 'underline', 'strike'],
  [{ color: [] }, { background: [] }],
  [{ size: ['small', false, 'large', 'huge'] }],
  [{ list: 'ordered' }, { list: 'bullet' }],
  [{ align: [] }],
  ['link', 'image'],
  ['blockquote', 'code-block'],
  ['clean'],
]

function normalizeHtml(html: string): string {
  // Quill отдаёт "<p><br></p>" для пустого редактора — нормализуем к ''
  return (!html || html === '<p><br></p>' || html === '<p></p>') ? '' : html
}

onMounted(() => {
  if (!el.value) return

  quill = new Quill(el.value, {
    theme: 'snow',
    placeholder: props.placeholder || '',
    modules: { toolbar },
  })

  // Начальное содержимое
  if (props.modelValue) {
    quill.clipboard.dangerouslyPasteHTML(props.modelValue)
  }

  // Слушаем изменения
  quill.on('text-change', () => {
    if (!quill) return
    emit('update:modelValue', normalizeHtml(quill.root.innerHTML))
  })

  // Кастомная загрузка картинок (через /api/upload)
  const tb = quill.getModule('toolbar') as { addHandler: (name: string, fn: () => void) => void }
  tb.addHandler('image', () => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = 'image/*'
    input.onchange = async () => {
      const file = input.files && input.files[0]
      if (!file) return
      const fd = new FormData()
      fd.append('file', file)
      try {
        const token = localStorage.getItem('tt_token') || ''
        const res = await fetch('/api/upload', {
          method: 'POST',
          headers: token ? { Authorization: 'Bearer ' + token } : {},
          body: fd,
        })
        if (!res.ok) throw new Error('HTTP ' + res.status)
        const data = await res.json()
        const range = quill!.getSelection(true) || { index: quill!.getLength() }
        quill!.insertEmbed(range.index, 'image', data.url)
        quill!.setSelection(range.index + 1, 0)
      } catch (e: any) {
        console.error('quill upload failed', e)
        alert('Ошибка загрузки: ' + (e?.message || 'неизвестная'))
      }
    }
    input.click()
  })
})

// Обновление извне (при открытии другого товара/страницы)
watch(() => props.modelValue, (val) => {
  if (!quill) return
  const current = normalizeHtml(quill.root.innerHTML)
  if (val === current) return
  quill.clipboard.dangerouslyPasteHTML(val || '')
})

onBeforeUnmount(() => {
  quill = null
})
</script>

<template>
  <div class="quill-wrap">
    <div ref="el"></div>
  </div>
</template>

<style>
.quill-wrap .ql-toolbar.ql-snow {
  border-color: var(--border);
  border-top-left-radius: 8px;
  border-top-right-radius: 8px;
  background: #fff;
  position: sticky;
  top: 0;
  z-index: 5;
}
.quill-wrap .ql-container.ql-snow {
  border-color: var(--border);
  border-bottom-left-radius: 8px;
  border-bottom-right-radius: 8px;
  font-size: 14px;
  font-family: inherit;
  background: #fff;
}
.quill-wrap .ql-editor {
  min-height: 200px;
  line-height: 1.55;
}
.quill-wrap .ql-editor.ql-blank::before {
  color: var(--text-muted);
  font-style: normal;
}
</style>
