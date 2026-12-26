<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { productsApi } from '@/api/products'
import { uploadApi } from '@/api/upload'
import { useCatalogStore } from '@/stores/catalog'
import { useSettingsStore } from '@/stores/settings'
import { toast } from '@/composables/useToast'
import { ART_SVG } from '@/utils/constants'
import { formatPrice, hasPrice } from '@/utils/format'
import type { Product } from '@/types/models'
import QuillEditor from '@/components/QuillEditor.vue'

const catalog = useCatalogStore()
const settings = useSettingsStore()

const products = ref<Product[]>([])
const loading = ref(false)
const query = ref('')

// === Модалка ===
const modalOpen = ref(false)
const editing = ref<Product | null>(null)
const formError = ref('')
const saving = ref(false)

// Поля формы
const form = ref<Record<string, any>>({})

async function refresh(): Promise<void> {
  loading.value = true
  try {
    products.value = await productsApi.list()
    // Обновляем и каталог (для витрины)
    catalog.load(products.value, catalog.categories)
  } catch (e: any) {
    toast.error(e?.message || 'Ошибка загрузки')
  } finally {
    loading.value = false
  }
}

onMounted(refresh)

// === Фильтр ===
const filtered = computed(() => {
  const q = query.value.trim().toLowerCase()
  if (!q) return products.value
  return products.value.filter(p =>
    p.title.toLowerCase().includes(q) ||
    (p.sku || '').toLowerCase().includes(q) ||
    catalog.categoryName(p.category_id).toLowerCase().includes(q)
  )
})

// === CRUD ===
function openCreate(): void {
  editing.value = null
  formError.value = ''
  form.value = {
    title: '',
    category_id: catalog.categories[0]?.id || '',
    price: '',
    unit: 'рулон',
    roll: '',
    density: '',
    width: '',
    badge: 'В наличии',
    specs: '',
    description: '',
    image: '',
    sku: '',
    slug: '',
    status: 'published',
    in_stock: true,
    recommended: false,
    seo_title: '',
    seo_description: '',
    image_alt: '',
  }
  modalOpen.value = true
}

function openEdit(p: Product): void {
  editing.value = p
  formError.value = ''
  form.value = {
    title: p.title,
    category_id: p.category_id,
    price: p.price ?? '',
    unit: p.unit,
    roll: p.roll,
    density: p.density,
    width: p.width,
    badge: p.badge,
    specs: (p.specs || []).join(', '),
    description: p.description,
    image: p.image || '',
    sku: p.sku || '',
    slug: p.slug || '',
    status: p.status,
    in_stock: !!p.in_stock,
    recommended: !!p.recommended,
    seo_title: p.seo_title || '',
    seo_description: p.seo_description || '',
    image_alt: p.image_alt || '',
  }
  modalOpen.value = true
}

function closeModal(): void {
  modalOpen.value = false
}

async function save(): Promise<void> {
  formError.value = ''
  if (!form.value.title?.trim()) {
    formError.value = 'Название обязательно'
    return
  }
  saving.value = true
  try {
    // Парсинг цены
    const priceRaw = String(form.value.price ?? '').trim().replace(',', '.')
    let price: number | null = null
    if (priceRaw !== '') {
      const n = Number(priceRaw)
      if (isNaN(n) || n < 0) {
        formError.value = 'Некорректная цена'
        return
      }
      price = Math.round(n * 100) / 100
    }

    const data: Partial<Product> = {
      title: form.value.title.trim(),
      category_id: form.value.category_id,
      price,
      unit: form.value.unit.trim() || 'шт',
      roll: form.value.roll.trim(),
      density: form.value.density.trim(),
      width: form.value.width.trim(),
      badge: form.value.badge.trim() || (price !== null ? 'В наличии' : 'По запросу'),
      specs: form.value.specs.split(',').map((s: string) => s.trim()).filter(Boolean),
      description: form.value.description,
      image: form.value.image.trim(),
      in_stock: !!form.value.in_stock,
      recommended: !!form.value.recommended,
      status: form.value.status,
      seo_title: form.value.seo_title.trim(),
      seo_description: form.value.seo_description.trim(),
      image_alt: form.value.image_alt.trim(),
    } as any
    if (form.value.slug?.trim()) (data as any).slug = form.value.slug.trim()
    if (form.value.sku?.trim()) (data as any).sku = form.value.sku.trim()

    if (editing.value) {
      await productsApi.update(editing.value.id, data)
      toast.success('Товар сохранён')
    } else {
      await productsApi.create(data)
      toast.success('Товар создан')
    }
    modalOpen.value = false
    await refresh()
  } catch (e: any) {
    formError.value = e?.message || 'Ошибка сохранения'
  } finally {
    saving.value = false
  }
}

async function remove(p: Product): Promise<void> {
  if (!confirm(`Удалить «${p.title}»?`)) return
  try {
    await productsApi.delete(p.id)
    toast.success('Удалён')
    await refresh()
  } catch (e: any) {
    toast.error(e?.message || 'Ошибка удаления')
  }
}

async function toggleRecommended(p: Product): Promise<void> {
  try {
    await productsApi.recommended(p.id)
    await refresh()
  } catch (e: any) {
    toast.error(e?.message || 'Ошибка')
  }
}

async function move(idx: number, dir: number): Promise<void> {
  const newIdx = idx + dir
  if (newIdx < 0 || newIdx >= products.value.length) return
  const ids = products.value.map(p => p.id)
  const [m] = ids.splice(idx, 1)
  ids.splice(newIdx, 0, m)
  try {
    await productsApi.reorder(ids)
    await refresh()
  } catch (e: any) {
    toast.error(e?.message || 'Ошибка')
  }
}

async function uploadImage(e: Event): Promise<void> {
  const f = (e.target as HTMLInputElement).files?.[0]
  if (!f) return
  try {
    const r = await uploadApi.upload(f)
    form.value.image = r.url
    toast.success('Фото загружено')
  } catch (e: any) {
    toast.error(e?.message || 'Ошибка загрузки')
  }
}

function productArt(p: Product): string {
  return p.image
    ? `<img src="${p.image}" alt="">`
    : (ART_SVG[p.art] || ART_SVG.whiteFold)
}
</script>

<template>
  <div>
    <!-- Заголовок + поиск -->
    <div class="admin-toolbar">
      <div>
        <h2>Товары</h2>
        <div class="sec-desc">Всего: {{ products.length }}. Порядок карточек — как в списке.</div>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <input class="admin-search" v-model="query" placeholder="Поиск..." />
        <button class="btn-admin-primary" @click="openCreate">+ Добавить товар</button>
      </div>
    </div>

    <!-- Таблица -->
    <div class="admin-card" style="padding:0;overflow-x:auto;">
      <table class="admin-table">
        <thead>
          <tr>
            <th>Фото</th>
            <th>Наименование</th>
            <th>Категория</th>
            <th>Цена</th>
            <th>Наличие</th>
            <th>Порядок</th>
            <th>Действия</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="loading">
            <td colspan="7" style="text-align:center;padding:24px;color:var(--text-muted);">Загрузка…</td>
          </tr>
          <tr v-else-if="!filtered.length">
            <td colspan="7" style="text-align:center;padding:24px;color:var(--text-muted);">
              Не найдено
            </td>
          </tr>
          <tr v-for="(p, idx) in filtered" :key="p.id">
            <td>
              <div class="admin-thumb" v-html="productArt(p)"></div>
            </td>
            <td>
              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                <button
                  class="btn-admin-outline"
                  style="padding:2px 7px;font-size:12px;"
                  :title="p.recommended ? 'Убрать из рекомендуемых' : 'В рекомендуемые'"
                  @click="toggleRecommended(p)"
                >{{ p.recommended ? '★' : '☆' }}</button>
                <strong>{{ p.title }}</strong>
              </div>
              <div style="font-size:12px;color:var(--text-muted);">
                {{ p.roll }} {{ p.density ? '• ' + p.density : '' }}
              </div>
            </td>
            <td>{{ catalog.categoryName(p.category_id) }}</td>
            <td>
              <template v-if="hasPrice(p)">{{ formatPrice(p.price!) }} ₽</template>
              <span v-else class="tag-badge tag-amber">По запросу</span>
            </td>
            <td>
              <span v-if="p.in_stock" class="tag-badge tag-green">В наличии</span>
              <span v-else class="tag-badge tag-gray">Под заказ</span>
            </td>
            <td>
              <button
                class="btn-admin-outline"
                style="padding:3px 8px;"
                :disabled="idx === 0"
                @click="move(products.indexOf(p), -1)"
              >↑</button>
              <button
                class="btn-admin-outline"
                style="padding:3px 8px;"
                :disabled="idx === filtered.length - 1"
                @click="move(products.indexOf(p), 1)"
              >↓</button>
            </td>
            <td style="white-space:nowrap;">
              <button class="btn-admin-outline" @click="openEdit(p)">Изменить</button>
              <button class="btn-admin-danger" @click="remove(p)">Удалить</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Модалка редактора -->
    <div v-if="modalOpen" class="admin-modal-overlay open" @click.self="closeModal">
      <div class="admin-modal">
        <button
          @click="closeModal"
          style="position:absolute;top:12px;right:12px;width:32px;height:32px;border-radius:50%;border:1px solid var(--border);background:#fff;font-size:18px;color:var(--text-muted);cursor:pointer;"
        >×</button>

        <h3>{{ editing ? 'Редактирование товара' : 'Новый товар' }}</h3>
        <div class="modal-sub">Пустая цена = на сайте кнопка «Запросить цену».</div>

        <form @submit.prevent="save">
          <div class="form-grid">
            <label class="form-field full">
              Наименование *
              <input v-model="form.title" type="text" required />
            </label>
            <label class="form-field">
              Категория *
              <select v-model="form.category_id" required>
                <option v-for="c in catalog.categories" :key="c.id" :value="c.id">{{ c.name }}</option>
              </select>
            </label>
            <label class="form-field">
              Цена с НДС, ₽ (пусто = по запросу)
              <input v-model="form.price" type="text" inputmode="decimal" />
            </label>
            <label class="form-field">
              Единица / фасовка
              <input v-model="form.unit" type="text" />
            </label>
            <label class="form-field">
              В рулоне
              <input v-model="form.roll" type="text" />
            </label>
            <label class="form-field">
              Плотность
              <input v-model="form.density" type="text" />
            </label>
            <label class="form-field">
              Ширина / размер
              <input v-model="form.width" type="text" />
            </label>
            <label class="form-field">
              Метка
              <input v-model="form.badge" type="text" />
            </label>
            <label class="form-field full">
              Характеристики (через запятую)
              <input v-model="form.specs" type="text" />
            </label>
            <div class="form-field full">
              Описание
            <QuillEditor v-model="form.description" placeholder="Описание товара…" />
            </div>
            <label class="form-field">
              Slug (URL)
              <input v-model="form.slug" type="text" placeholder="пусто — сгенерируется" />
            </label>
            <label class="form-field">
              Артикул (SKU)
              <input v-model="form.sku" type="text" />
            </label>
            <label class="form-field">
              Статус
              <select v-model="form.status">
                <option value="published">Опубликован</option>
                <option value="draft">Черновик (скрыт)</option>
              </select>
            </label>
            <label class="form-field full">
              SEO Title
              <input v-model="form.seo_title" type="text" />
            </label>
            <label class="form-field full">
              SEO Description
              <input v-model="form.seo_description" type="text" />
            </label>

            <div class="form-field full">
              Фото товара
              <input type="file" accept="image/*" @change="uploadImage" />
              <input v-model="form.image" type="text" placeholder="URL или загруженный файл" style="margin-top:6px;" />
              <div class="img-preview">
                <img v-if="form.image" :src="form.image" alt="" />
                <span v-else style="font-size:12px;color:var(--text-muted);">Нет фото</span>
              </div>
            </div>

            <label class="form-field full" style="flex-direction:row;align-items:center;gap:8px;color:var(--text-main);font-size:13.5px;">
              <input v-model="form.in_stock" type="checkbox" style="accent-color:var(--green-700);width:16px;height:16px;" />
              Есть в наличии
            </label>
            <label class="form-field full" style="flex-direction:row;align-items:center;gap:8px;color:var(--text-main);font-size:13.5px;">
              <input v-model="form.recommended" type="checkbox" style="accent-color:var(--green-700);width:16px;height:16px;" />
              Показывать в «Рекомендуем»
            </label>
          </div>

          <div v-if="formError" class="form-error">{{ formError }}</div>

          <div class="modal-actions">
            <button type="button" class="btn-admin-outline" @click="closeModal">Отмена</button>
            <button type="submit" class="btn-admin-primary" :disabled="saving">
              {{ saving ? 'Сохранение…' : 'Сохранить' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>
