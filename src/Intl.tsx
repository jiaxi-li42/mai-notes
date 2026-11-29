import { createContext, use, useMemo } from 'react';
import type { ReactNode } from 'react';
import { useLocation } from 'react-router';
import { dictionaries, switchLocaleHref } from './i18n.ts';
import type { Dictionary, Locale } from './i18n.ts';

const IntlContext = createContext<{locale: Locale; dict: Dictionary}>({locale: 'zh', dict: dictionaries.zh});

export function IntlProvider({locale, children}: {locale: Locale; children: ReactNode}) {
  const value = useMemo(() => ({locale, dict: dictionaries[locale]}), [locale]);
  return <IntlContext value={value}>{children}</IntlContext>;
}

export function useIntl() {
  return use(IntlContext);
}

export function IntlSwitcher() {
  const {locale} = useIntl();
  const location = useLocation();
  return <div className="intl-switcher">
    <a className={locale === 'zh' ? 'is-active' : ''} href={switchLocaleHref(location.pathname, location.search, 'zh')} hrefLang="zh-CN">ZH</a>
    <span>/</span>
    <a className={locale === 'en' ? 'is-active' : ''} href={switchLocaleHref(location.pathname, location.search, 'en')} hrefLang="en">EN</a>
  </div>;
}
