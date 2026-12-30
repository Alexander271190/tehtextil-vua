export interface User {
  id: number
  login: string
  name: string
  role: 'admin' | 'superadmin' | string
  role_id: number | null
  active: number
  token_version: number
  must_change_password?: number
  email?: string | null
  last_login?: string | null
  last_ip?: string | null
  created_at?: string
  password_changed_at?: string | null
}

export interface Category {
  id: string
  name: string
  slug: string | null
  seo_title?: string | null
  seo_description?: string | null
  description?: string | null
  parent_id?: string | null
  icon?: string | null
  enabled: number
  sort_order: number
}

export interface Product {
  id: string
  title: string
  category_id: string
  price: number | null
  unit: string
  roll: string
  density: string
  width: string
  badge: string
  specs: string[] | string
  description: string
  image: string | null
  image_alt?: string | null
  art: string
  in_stock: number
  recommended: number
  sort_order: number
  slug: string | null
  sku: string | null
  status: 'draft' | 'published'
  seo_title?: string | null
  seo_description?: string | null
  gallery?: string[] | string | null
  created_at?: string
  updated_at?: string
}

export interface Slide {
  id: string
  title: string
  caption: string
  link: string
  image: string | null
  art: string
  active: number
  sort_order: number
  badge?: string | null
  cta1_text?: string | null
  cta1_link?: string | null
  cta2_text?: string | null
  cta2_action?: string | null
  image_alt?: string | null
  start_at?: string | null
  end_at?: string | null
}

export interface Page {
  id: string
  slug: string
  title: string
  content: string
  seo_title?: string | null
  seo_description?: string | null
  active: number
  sort_order: number
  created_at?: string
  updated_at?: string
}

export interface Notice {
  id: string
  title: string | null
  text: string
  right_text: string | null
  slot: string
  pages: string
  bg_color: string
  text_color: string
  border_color: string | null
  font_weight: string
  font_size: number
  link_text: string | null
  link_url: string | null
  enabled: number
  sort_order: number
  starts_at: string | null
  ends_at: string | null
  created_at?: string
  updated_at?: string
}

export interface OrderItem {
  id: string
  title: string
  unit?: string
  qty: number
  price: number | null
}

export interface Order {
  id: number
  order_num: string
  company: string | null
  contact: string
  phone: string | null
  email: string | null
  delivery: string | null
  items: OrderItem[] | string
  total: number
  status: 'new' | 'processing' | 'invoice' | 'shipped' | 'cancelled'
  admin_comment?: string | null
  manager_id?: number | null
  created_at: string
  updated_at?: string
}

export interface Role {
  id: number
  slug: string
  name: string
  is_system: number
  sort_order: number
}

export interface Permission {
  perm_key: string
  label: string
  group_name: string
  sort_order: number
}

export interface MediaItem {
  id: string
  filename: string
  url: string
  original_name: string
  mime: string
  size: number
  width: number
  height: number
  alt: string | null
  uploaded_by: number | null
  created_at: string
}

export type Settings = Record<string, any>

export interface JwtPayload {
  id: number
  login: string
  role: string
  name: string
  tv: number
  iat?: number
  exp?: number
  impersonatedBy?: number
  impersonatedByName?: string
}
