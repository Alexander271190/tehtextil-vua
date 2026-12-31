export interface ErrorHint {
  title: string
  hint?: string
}

export const ERROR_HINTS: Record<string, ErrorHint> = {
  // Files
 'file_too_large':               { title: 'Файл слишком большой',        hint: 'Уменьшите размер или сожмите изображение.' },

// API
 'api_not_found':                { title: 'API-метод не найден',         hint: 'Проверьте URL или обратитесь к разработчику.' },
  // Auth / session
  'unauthorized':                { title: 'Требуется вход',              hint: 'Войдите в систему заново.' },
  'invalid_token':               { title: 'Сессия недействительна',      hint: 'Войдите заново.' },
  'session_expired':             { title: 'Сессия истекла',              hint: 'Войдите заново.' },
  'forbidden':                   { title: 'Доступ запрещён',             hint: 'У вас нет прав на это действие.' },
  'user_inactive':               { title: 'Пользователь отключён',       hint: 'Обратитесь к администратору.' },
  'password_changed':            { title: 'Пароль был изменён',          hint: 'Войдите заново с новым паролем.' },
  'password_change_required':    { title: 'Нужно сменить пароль',        hint: 'Смените пароль, чтобы продолжить.' },
  'rate_limit_login':            { title: 'Слишком много попыток входа', hint: 'Подождите 15 минут и попробуйте снова.' },

  // Users
  'duplicate_login':             { title: 'Логин уже занят',             hint: 'Выберите другой логин.' },
  'cannot_delete_self':          { title: 'Нельзя удалить себя',         hint: 'Удаление своего аккаунта запрещено.' },
  'cannot_disable_self':         { title: 'Нельзя отключить себя',       hint: 'Отключение своего аккаунта запрещено.' },
  'last_superadmin':             { title: 'Последний суперадмин',        hint: 'Нельзя удалить/отключить последнего суперадмина.' },
  'password_policy':             { title: 'Пароль не подходит',          hint: 'Исправьте пароль по требованиям.' },
  'login_name_required':         { title: 'Логин и имя обязательны',     hint: 'Оба поля обязательны для создания пользователя.' },
  'role_not_found':              { title: 'Роль не найдена',             hint: 'Возможно, роль была удалена. Обновите страницу.' },
  'cannot_reset_self':           { title: 'Нельзя сбросить свой пароль', hint: 'Свой пароль меняйте через «Сменить пароль».' },
  
  // Products / categories
  'slug_conflict':               { title: 'URL уже занят',               hint: 'Такой slug уже используется — выберите другой.' },
  'title_required':              { title: 'Название обязательно',       hint: 'Заполните поле «Наименование».' },
  'name_required':               { title: 'Название обязательно',       hint: 'Заполните название.' },
  'category_has_products':       { title: 'Категория не пуста',          hint: 'Сначала перенесите или удалите товары.' },
  'category_has_children':       { title: 'Есть подкатегории',           hint: 'Удалите или перенесите дочерние категории.' },
  'import_empty':                { title: 'Нет данных для импорта',      hint: 'Проверьте файл — в нём нет записей.' },
  'ids_required':                { title: 'Не выбрано ни одного товара',  hint: 'Отметьте товары перед массовым действием.' },
  'no_fields':                   { title: 'Нечего сохранять',             hint: 'Измените хотя бы одно поле.' },
  'not_found':                   { title: 'Не найдено',                   hint: '' },
  
  // Pages
  'reserved_slug':               { title: 'Slug зарезервирован',         hint: 'Этот URL занят системой — выберите другой.' },

  // Notices
  'text_required':               { title: 'Текст обязателен',            hint: 'Заполните поле «Текст».' },
  'invalid_date':                { title: 'Неверная дата',               hint: 'Проверьте формат даты.' },
  'invalid_color':               { title: 'Неверный цвет',               hint: 'Используйте hex-формат, например #ffcc00.' },
  'invalid_url':                 { title: 'Неверный URL',                hint: 'Допустимо: /путь, https://…, mailto:, tel:.' },
  'invalid_slot':                { title: 'Неверное расположение',       hint: 'Выберите один из допустимых слотов.' },
  'invalid_pages':               { title: 'Неверная страница',            hint: 'Плашка не может отображаться на этой странице.' },
  'invalid_font':                { title: 'Неверный шрифт',               hint: 'Допустимо: 400, 500, 600, 700.' },
  'invalid_size':                { title: 'Неверный размер шрифта',      hint: 'Допустимо: 12, 13, 14, 15.' },
  
  // Orders
  'orders_disabled':             { title: 'Приём заявок отключён',       hint: 'Позвоните нам по телефону — оформим заявку вручную.' },
  'empty_cart':                  { title: 'Корзина пуста',               hint: 'Добавьте товары перед отправкой.' },
  'contact_required':            { title: 'Укажите контакт',             hint: 'Без контакта мы не сможем связаться.' },
  'items_not_found':             { title: 'Товары не найдены',           hint: 'Возможно, они были удалены. Обновите страницу.' },
  'rate_limit_orders':           { title: 'Слишком много заявок',         hint: 'Повторите через 10 минут.' },
  'invalid_status':              { title: 'Недопустимый статус',          hint: 'Выберите статус из списка.' },
  
    // Roles
  'duplicate_role':              { title: 'Роль уже существует',         hint: 'Выберите другой slug.' },
  'system_role':                 { title: 'Системная роль',              hint: 'Её нельзя удалить.' },
  'role_in_use':                 { title: 'Роль используется',           hint: 'Сначала снимите её с пользователей.' },
  'slug_name_required':          { title: 'Заполните slug и название',   hint: 'Оба поля обязательны.' },
  'superadmin_immutable':        { title: 'Суперадмин неприкосновенен',  hint: 'У него всегда все права — изменить нельзя.' },
  
  // Generic HTTP
  'http_400': { title: 'Ошибка запроса' },
  'http_403': { title: 'Доступ запрещён' },
  'http_404': { title: 'Не найдено' },
  'http_409': { title: 'Конфликт данных' },
  'http_429': { title: 'Слишком много запросов', hint: 'Подождите и повторите.' },
  'http_500': { title: 'Ошибка сервера',         hint: 'Мы уже получили уведомление.' },
  'http_503': { title: 'Сервис недоступен',      hint: 'Попробуйте чуть позже.' },

    // Export (Excel / PDF)
  'invalid_export_mode':  { title: 'Неверный тип отчёта',       hint: 'Допустимо: заявки или товары.' },
  'invalid_headers':      { title: 'Неверные заголовки таблицы', hint: 'Проверьте состав колонок.' },
  'invalid_rows':         { title: 'Некорректные строки',        hint: 'Максимум 10 000 строк.' },
}

const TECHNICAL_RE = /^(ER_|SQL|TypeError|Cannot |Undefined |ReferenceError|Fatal |Uncaught)/

export function isTechnicalMessage(msg: string): boolean {
  if (!msg) return false
  if (TECHNICAL_RE.test(msg)) return true
  // стек-трейс
  if (/\bat\s+\S+\s+\(.+:\d+:\d+\)/.test(msg)) return true
  // SQL-ошибка с "on key"
  if (/on key ['`]/.test(msg)) return true
  return false
}

export interface BuildErrorOpts {
  status?: number
  code?: string
  fallback?: string
}

/**
 * Собрать человекочитаемое сообщение об ошибке.
 * Возвращает: { message, hint }
 *   - message — заголовок (для toast/alert)
 *   - hint    — уточнение (опционально)
 */
export function buildErrorMessage(
  body: any,
  status?: number,
  fallback: string = 'Что-то пошло не так'
): { message: string; hint: string } {
  const code: string | undefined = body && typeof body === 'object' ? body.code : undefined
  const rawErr: string = (body && typeof body === 'object' && body.error)
    || (typeof body === 'string' ? body : '')
    || ''

  // 1) По коду
  if (code && ERROR_HINTS[code]) {
    const h = ERROR_HINTS[code]
    return { message: h.title, hint: h.hint || '' }
  }

  // 2) По HTTP-статусу
  if (status && ERROR_HINTS['http_' + status]) {
    const h = ERROR_HINTS['http_' + status]
    return { message: h.title, hint: h.hint || '' }
  }

  // 3) Если сообщение бэка — «человеческое» (не техническое) — используем его
  if (rawErr && !isTechnicalMessage(rawErr)) {
    return { message: rawErr, hint: '' }
  }

  // 4) Техническое / пустое — не показываем как есть
  return { message: fallback, hint: '' }
}
