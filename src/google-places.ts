/// <reference types="google.maps" />
import { googleMapsLanguage } from './i18n.ts';
import type { Locale } from './i18n.ts';
import type { Photo } from './types.ts';

const requests = new Map<string, Promise<Photo[]>>();

export function googlePhotos(library: google.maps.PlacesLibrary, id: string, name: string, locale: Locale = 'zh', refresh = false) {
  const key = `${locale}:${id}`;
  if (refresh) requests.delete(key);
  let request = requests.get(key);
  if (!request) {
    const requestedLanguage = googleMapsLanguage(locale);
    const current = (async () => {
      const place = new library.Place({id, requestedLanguage, requestedRegion: 'TH'});
      await place.fetchFields({fields: ['photos']});
      return (place.photos || []).slice(0, 3).map(photo => ({
        src: photo.getURI({maxWidth: 800, maxHeight: 500}),
        alt: locale === 'zh' ? `${name} — 来自 Google 地图的照片` : `${name} — photo from Google Maps`,
      }));
    })();
    request = current;
    requests.set(key, current);
    current.catch(() => { if (requests.get(key) === current) requests.delete(key); });
  }
  return request;
}
