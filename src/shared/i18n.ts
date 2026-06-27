// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vova Orig

import { browser } from '../lib/polyfill';

export type UiLanguage = 'auto' | 'en' | 'ru';
export type Locale = 'en' | 'ru';

const EN = {
  // overlay
  ov_title: 'Summary',
  ov_loading: 'Summarizing…',
  ov_working: 'Still working…',
  ov_copy: 'Copy',
  ov_copied: 'Copied',
  ov_regenerate: 'Regenerate',
  ov_close: 'Close',
  ov_reasoning: 'Reasoning',
  ov_source: 'Source',
  ov_retry: 'Retry',
  ov_open_settings: 'Open settings',
  ov_copy_logs: 'Copy debug logs',
  ov_logs_copied: 'Logs copied',
  ov_select_hint: 'Select some text first.',
  // errors
  err_no_key: 'No API key set. Open settings and add a key.',
  err_no_permission: 'Permission to reach this provider was not granted. Open settings to grant it.',
  err_auth: 'Invalid API key.',
  err_cors_blocked: 'Could not reach the provider (blocked or no permission).',
  err_rate_limit: 'Rate limit or quota exceeded. Try again later.',
  err_network: 'Network error. Try again.',
  err_bad_request: 'Request rejected by the provider.',
  err_empty: 'Empty response from the model.',
  err_aborted: 'Cancelled.',
  err_unknown: 'Something went wrong.',
  // popup
  cm_summarize: 'Summarize selection',
  pp_settings: 'Settings',
  pp_shortcuts: 'Keyboard shortcuts',
  pp_hint: 'Select text and press',
  // options
  op_title: 'Summarize On Select — Settings',
  op_provider: 'Provider',
  op_model: 'Model',
  op_custom_model: 'Custom model…',
  op_api_key: 'API key',
  op_base_url: 'Base URL',
  op_connect: 'Save & connect',
  op_saved: 'Saved',
  op_save_error: 'Save failed',
  op_summary_language: 'Summary language',
  op_lang_auto: 'Same as the text',
  op_lang_en: 'English',
  op_lang_ru: 'Russian',
  op_compression: 'Compression',
  op_comp_weak: 'Weak',
  op_comp_medium: 'Medium',
  op_comp_strong: 'Strong',
  op_theme: 'Theme',
  op_theme_auto: 'Auto',
  op_theme_light: 'Light',
  op_theme_dark: 'Dark',
  op_ui_language: 'Interface language',
  op_ui_auto: 'Auto',
  op_triggers: 'Triggers',
  op_trigger_hotkey: 'Keyboard shortcut',
  op_trigger_button: 'Floating button on selection',
  op_trigger_menu: 'Right-click context menu',
  op_advanced: 'Advanced',
  op_temperature: 'Temperature',
  op_max_tokens: 'Max output tokens',
  op_reasoning_effort: 'Reasoning effort',
  op_is_reasoning: 'Reasoning model (no temperature)',
  op_emits_reasoning: 'Streams reasoning separately',
  op_extra_body: 'Extra request fields (JSON)',
  op_edit_shortcut: 'Edit shortcut',
  op_key_local_warning: 'Keys are stored locally in this browser and sent only to the selected provider.',
  op_per_1m: 'per 1M tokens',
} as const;

export type StringKey = keyof typeof EN;

const RU: Record<StringKey, string> = {
  ov_title: 'Сводка',
  ov_loading: 'Суммирую…',
  ov_working: 'Всё ещё работаю…',
  ov_copy: 'Копировать',
  ov_copied: 'Скопировано',
  ov_regenerate: 'Заново',
  ov_close: 'Закрыть',
  ov_reasoning: 'Рассуждение',
  ov_source: 'Исходный текст',
  ov_retry: 'Повторить',
  ov_open_settings: 'Открыть настройки',
  ov_copy_logs: 'Скопировать логи',
  ov_logs_copied: 'Логи скопированы',
  ov_select_hint: 'Сначала выделите текст.',
  err_no_key: 'API-ключ не задан. Откройте настройки и добавьте ключ.',
  err_no_permission: 'Доступ к провайдеру не выдан. Откройте настройки, чтобы выдать его.',
  err_auth: 'Неверный API-ключ.',
  err_cors_blocked: 'Не удалось обратиться к провайдеру (заблокировано или нет доступа).',
  err_rate_limit: 'Превышен лимит или квота. Попробуйте позже.',
  err_network: 'Ошибка сети. Попробуйте ещё раз.',
  err_bad_request: 'Запрос отклонён провайдером.',
  err_empty: 'Пустой ответ модели.',
  err_aborted: 'Отменено.',
  err_unknown: 'Что-то пошло не так.',
  cm_summarize: 'Суммировать выделение',
  pp_settings: 'Настройки',
  pp_shortcuts: 'Горячие клавиши',
  pp_hint: 'Выделите текст и нажмите',
  op_title: 'Summarize On Select — настройки',
  op_provider: 'Провайдер',
  op_model: 'Модель',
  op_custom_model: 'Своя модель…',
  op_api_key: 'API-ключ',
  op_base_url: 'Базовый URL',
  op_connect: 'Сохранить и подключить',
  op_saved: 'Сохранено',
  op_save_error: 'Ошибка сохранения',
  op_summary_language: 'Язык сводки',
  op_lang_auto: 'Как в тексте',
  op_lang_en: 'Английский',
  op_lang_ru: 'Русский',
  op_compression: 'Сжатие',
  op_comp_weak: 'Слабое',
  op_comp_medium: 'Среднее',
  op_comp_strong: 'Сильное',
  op_theme: 'Тема',
  op_theme_auto: 'Авто',
  op_theme_light: 'Светлая',
  op_theme_dark: 'Тёмная',
  op_ui_language: 'Язык интерфейса',
  op_ui_auto: 'Авто',
  op_triggers: 'Триггеры',
  op_trigger_hotkey: 'Горячая клавиша',
  op_trigger_button: 'Кнопка у выделения',
  op_trigger_menu: 'Контекстное меню (ПКМ)',
  op_advanced: 'Дополнительно',
  op_temperature: 'Температура',
  op_max_tokens: 'Макс. токенов ответа',
  op_reasoning_effort: 'Усилие рассуждения',
  op_is_reasoning: 'Reasoning-модель (без температуры)',
  op_emits_reasoning: 'Отдаёт рассуждение отдельно',
  op_extra_body: 'Доп. поля запроса (JSON)',
  op_edit_shortcut: 'Изменить клавишу',
  op_key_local_warning: 'Ключи хранятся локально в браузере и отправляются только выбранному провайдеру.',
  op_per_1m: 'за 1М токенов',
};

const DICTS: Record<Locale, Record<StringKey, string>> = { en: EN, ru: RU };

let current: Locale = 'en';

export function resolveLocale(ui: UiLanguage): Locale {
  if (ui === 'en' || ui === 'ru') return ui;
  const lang = (browser.i18n?.getUILanguage?.() ?? 'en').toLowerCase();
  return lang.startsWith('ru') ? 'ru' : 'en';
}

export function setLocale(ui: UiLanguage): Locale {
  current = resolveLocale(ui);
  return current;
}

export function t(key: StringKey): string {
  return DICTS[current][key] ?? EN[key] ?? key;
}
