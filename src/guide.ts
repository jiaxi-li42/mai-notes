import { areaLabels } from './i18n.ts';
import type { Category, Place } from './types.ts';
import areaGroups from '../content/areas.json' with {type:'json'};

export const categories: Category[] = ['Eat','Drink','Shop','See','Do'];
export {areaGroups};
export const areas = areaGroups.map(group => group.name);
const slugToArea = new Map<string, string>();
const areaToGroup = new Map<string, string>();
for (const group of areaGroups) {
  areaToGroup.set(group.name, group.name);
  for (const area of group.areas) areaToGroup.set(area, group.name);
  for (const slug of group.slugs) slugToArea.set(slug, group.name);
}
const searchTextCache = new WeakMap<Place, string>();

export function areaFor(place: Pick<Place, 'slug' | 'area'>) {
  return slugToArea.get(place.slug) ?? areaToGroup.get(place.area) ?? '';
}
export function normalizeArea(value: string) {
  return areaToGroup.get(value) ?? '';
}
export function cleanQuery(value: string) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('en').trim();
}
function searchText(place: Place) {
  let cached = searchTextCache.get(place);
  if (cached === undefined) {
    const group = areaFor(place);
    const zhGroup = areaLabels.zh[group] ?? '';
    cached = cleanQuery(`${place.name} ${place.area} ${group} ${zhGroup} ${place.description} ${place.descriptionZh} ${place.goodToKnow ?? ''} ${place.goodToKnowZh ?? ''}`);
    searchTextCache.set(place, cached);
  }
  return cached;
}
export function filterPlaces(places: Place[], filters: {category: Category | ''; area: string; query: string}) {
  const query = cleanQuery(filters.query);
  const area = normalizeArea(filters.area);
  return places.filter(place =>
    (!filters.category || filters.category === place.category) &&
    (!area || area === areaFor(place)) &&
    (!query || searchText(place).includes(query))
  );
}
export function setQuery(params: URLSearchParams, key: string, value: string) {
  const next = new URLSearchParams(params);
  if (value) next.set(key, value); else next.delete(key);
  return next;
}
export function readCategory(params: URLSearchParams): Category | '' {
  // Older shared URLs may contain several categories; keep the first valid choice.
  return (params.get('category') || '').split(',').find((value): value is Category => categories.includes(value as Category)) || '';
}
export function setCategory(params: URLSearchParams, category: string) {
  return setQuery(params, 'category', categories.includes(category as Category) ? category : '');
}
export function cleanParams(params: URLSearchParams) {
  let next = setCategory(params, readCategory(params));
  return setQuery(next, 'area', normalizeArea(next.get('area') || ''));
}
export function queryForPlace(params: URLSearchParams, place: Place) {
  const category = readCategory(params);
  let next = setCategory(params, category === place.category ? category : '');
  const area = normalizeArea(next.get('area') || '');
  next = setQuery(next, 'area', area && area === areaFor(place) ? area : '');
  if (!filterPlaces([place], {category: '', area: '', query: next.get('q') || ''}).length) next = setQuery(next, 'q', '');
  return next;
}
