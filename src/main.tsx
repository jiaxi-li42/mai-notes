import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { APIProvider } from '@vis.gl/react-google-maps';
import Guide from './App.tsx';
import { IntlProvider } from './Intl.tsx';
import { googleMapsLanguage, localeFromPath } from './i18n.ts';
import { mapsConfig } from './maps.ts';
import './styles.css';

const config = mapsConfig(import.meta.env);
const locale = localeFromPath(window.location.pathname);
const mapsLang = googleMapsLanguage(locale);
document.documentElement.lang = mapsLang;

// URL-backed form controls must update synchronously to retain every keystroke.
const guide = <BrowserRouter useTransitions={false}><IntlProvider locale={locale}><Guide/></IntlProvider></BrowserRouter>;
createRoot(document.getElementById('root')!).render(config ?
  <APIProvider apiKey={config.apiKey} language={mapsLang} region="TH" version="quarterly" authReferrerPolicy="origin">{guide}</APIProvider> : guide);
