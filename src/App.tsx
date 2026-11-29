import React, { lazy, memo, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link, matchPath, useLocation, useNavigate, useNavigationType, useSearchParams } from 'react-router';
import useEmblaCarousel from 'embla-carousel-react';
import records from './generated/places.json';
import site from './generated/site.json';
import type { Category, Place } from './types.ts';
import { areas, categories, cleanParams, filterPlaces, normalizeArea, queryForPlace, readCategory, setCategory, setQuery } from './guide.ts';
import { areaLabel, googleMapsLanguage, stripLocalePath, withLocalePath } from './i18n.ts';
import { IntlSwitcher, useIntl } from './Intl.tsx';
import { mapsConfig } from './maps.ts';
import { usePlacePhotos } from './usePlacePhotos.ts';
import { useCurrentLocation } from './useCurrentLocation.ts';
import { formatHours } from './hours.ts';
import { Icon } from './Icon.tsx';

const places = records as Place[];
const placeIndex = new Map(places.map((place, index) => [place.slug, index]));
const GuideMap = lazy(() => import('./GuideMap.tsx'));
const mapConfig = mapsConfig(import.meta.env);

class MapBoundary extends React.Component<{children: React.ReactNode; fallback: React.ReactNode; onError: () => void}, {failed: boolean}> {
  state = {failed: false};
  static getDerivedStateFromError() { return {failed: true}; }
  componentDidCatch() { this.props.onError(); }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

function Wordmark() {
  return <span className="wordmark" aria-label="Chiang Mai">
    <span>Chiang</span><span>Mai<svg className="wordmark-check" viewBox="184 69 68 59" aria-hidden="true"><path d="M184.952 99.4691C186.317 96.7429 189.032 93.3165 193.794 94.6871C197.874 96.0576 200.603 100.154 202.636 105.622C202.562 105.398 204.387 103.64 204.609 103.402C205.277 102.642 205.959 101.897 206.642 101.152C207.962 99.6926 209.297 98.2624 210.632 96.8323C213.154 94.1508 215.736 91.514 218.406 88.9814C223.124 84.4824 228.138 80.2516 233.657 76.7806C236.075 75.261 238.597 73.8905 241.208 72.7434C242.47 72.1922 243.745 71.6857 245.051 71.2388C245.986 70.9259 246.965 70.5535 247.959 70.33C248.493 70.2109 250.555 69.6894 250.911 70.33C251.297 71.0302 249.338 72.0879 248.953 72.3859C243.597 76.3038 238.479 80.4751 233.672 85.0336C228.732 89.7412 224.088 94.7616 219.771 100.05C215.142 105.696 210.885 111.64 206.968 117.793C205.217 120.534 203.556 123.32 201.939 126.135C201.256 126.82 200.574 126.82 199.891 126.135C197.162 119.297 195.129 112.46 191.717 105.637C190.352 102.225 188.32 99.484 184.907 99.484" fill="currentColor"/></svg></span>
  </span>;
}

function Categories({selected, onChange}: {selected: Category | ''; onChange: (category: string) => void}) {
  return <nav className="categories" aria-label="Place categories">
    {['All', ...categories].map((category, index, all) => <React.Fragment key={category}>
      <button type="button" aria-pressed={category === 'All' ? !selected : selected === category}
        onClick={() => onChange(category)}>
        {category}{(category === 'All' ? !selected : selected === category) && <svg className="check" viewBox="0 0 16 14" aria-hidden="true"><path d="M.35 7.26c.31-.63.95-1.42 2.05-1.1.95.32 1.58 1.26 2.05 2.52 3.78-4.26 6.94-7.25 10.72-8.2.47 0 .63 0 .32.31-4.1 2.84-8.04 7.1-11.2 12.62-.16.16-.32.16-.47 0-.63-1.58-1.1-3.15-1.89-4.73-.32-.79-.79-1.42-1.58-1.42" fill="currentColor"/></svg>}
      </button>{index !== all.length - 1 && <span aria-hidden="true">,</span>}
    </React.Fragment>)}
  </nav>;
}

function Filters({query, area, change, count, reset}: {query: string; area: string; change: (key: string, value: string) => void; count: number; reset: () => void}) {
  const {locale, dict} = useIntl();
  const searchInput = useRef<HTMLInputElement>(null);
  const clearSearch = () => {
    searchInput.current?.focus();
    change('q', '');
  };
  return <form className="filters" role="search" onSubmit={event => event.preventDefault()}>
    <div className="search-field">
      <label><span>{dict.searchLabel}</span><input ref={searchInput} aria-label={dict.searchLabel} type="search" value={query}
        onChange={event => change('q', event.target.value)} placeholder={dict.searchPlaceholder}
        onKeyDown={event => {
          if (event.key === 'Escape' && query && !event.nativeEvent.isComposing) {
            event.preventDefault();
            clearSearch();
          }
        }} /></label>
      {query && <button type="button" className="search-clear" aria-label={dict.clearSearch} onClick={clearSearch}><Icon name="close"/></button>}
    </div>
    <label><span>{dict.areaLabel}</span><div className="area-select"><select aria-label={dict.areaLabel} value={area} onChange={e => change('area', e.target.value)}><option value="">{dict.allAreas}</option>{areas.map(value => <option key={value} value={value}>{areaLabel(value, locale)}</option>)}</select><Icon name="keyboard_arrow_down"/></div></label>
    <div className="filter-status"><output className="sr-only" aria-live="polite">{dict.placeCount(count)}</output><button type="button" onClick={reset}>{dict.reset}</button></div>
  </form>;
}

function AboutCopy() {
  const {locale, dict} = useIntl();
  return <section className="about-copy">
    <p>{locale === 'zh' ? site.descriptionZh : site.description}</p>
    <p>{dict.aboutDisclaimer}</p>
    <p className="about-links"><a href="/legal.html#terms" target="_blank" rel="noreferrer">{dict.termsOfUse}</a> · <a href="/legal.html#privacy" target="_blank" rel="noreferrer">{dict.privacyPolicy}</a></p>
  </section>;
}

function PhotoStrip({place, href, observe, onOpen}: {place: Place; href: string; observe: boolean; onOpen: (trigger: HTMLAnchorElement) => void}) {
  const {locale, dict} = useIntl();
  const loaded = usePlacePhotos(place, locale, observe);
  const [active, setActive] = useState(0);
  const [allLoaded, setAllLoaded] = useState(false);
  const [failed, setFailed] = useState<string[]>([]);
  const photos = loaded.photos.filter(photo => !failed.includes(photo.src));
  const [viewport, carousel] = useEmblaCarousel({loop: true});
  useEffect(() => {
    if (!carousel) return;
    const sync = () => {
      const index = carousel.selectedScrollSnap();
      setActive(index);
      if (index > 0) setAllLoaded(true);
    };
    const reveal = () => setAllLoaded(true);
    sync();
    carousel.on('select', sync);
    carousel.on('reInit', sync);
    carousel.on('scroll', reveal);
    return () => {
      carousel.off('select', sync);
      carousel.off('reInit', sync);
      carousel.off('scroll', reveal);
    };
  }, [carousel]);
  const canRetry = Boolean((place.googlePlaceId && loaded.hasLibrary && (loaded.error || failed.length)) || (failed.length && place.photos?.length));
  if (!photos.length) return <div ref={loaded.ref} className="photo-empty" role={canRetry ? 'group' : 'img'} aria-label={`No photograph available for ${place.name}`}><span>{place.category}</span><span className="empty-photo-name">{place.name}</span>{canRetry && <button type="button" className="photo-retry" disabled={loaded.loading} onClick={() => { setFailed([]); loaded.retry(); }}>{dict.retryPhotos}</button>}<span>Chiang Mai</span></div>;
  return <div ref={loaded.ref} className="photo-strip" role="region" aria-label={`Photos of ${place.name}`} onKeyDown={event => {
    if (event.key === 'ArrowRight') { event.preventDefault(); setAllLoaded(true); carousel?.scrollNext(window.matchMedia('(prefers-reduced-motion: reduce)').matches); }
    if (event.key === 'ArrowLeft') { event.preventDefault(); setAllLoaded(true); carousel?.scrollPrev(window.matchMedia('(prefers-reduced-motion: reduce)').matches); }
  }}>
    <div className="photo-carousel"><div className="photo-track" ref={viewport}><div className="photo-slides">
      {photos.map((photo, i) => <figure key={photo.src} aria-hidden={i !== active}><Link to={href} state={{mapSelectionSource: 'list'}} onClick={event => onOpen(event.currentTarget)} tabIndex={i === active ? 0 : -1}>{(i === 0 || allLoaded) && <img src={photo.src} alt={photo.alt} loading="lazy" decoding="async" width="800" height="500" onError={() => setFailed(old => old.includes(photo.src) ? old : [...old, photo.src])}/>}</Link></figure>)}
    </div></div>
    {photos.length > 1 && <div className="photo-controls" aria-label={`Photos of ${place.name}`}>{photos.map((photo, i) => <button type="button" key={photo.src} aria-label={`Photo ${i + 1} of ${photos.length}`} aria-pressed={i === active} onClick={() => { setAllLoaded(true); carousel?.scrollTo(i, window.matchMedia('(prefers-reduced-motion: reduce)').matches); }}/>)}</div>}
    </div>
  </div>;
}

function PlaceFacts({place}: {place: Place}) {
  const {locale, dict} = useIntl();
  const closure = place.googleBusinessStatus === 'CLOSED_PERMANENTLY' ? dict.closedPermanently : place.googleBusinessStatus === 'CLOSED_TEMPORARILY' ? dict.closedTemporarily : '';
  const goodToKnow = locale === 'zh' ? (place.goodToKnowZh || place.goodToKnow) : place.goodToKnow;
  return <div className="place-facts">
    <div className="fact-address"><h3>{dict.address}</h3><p>{place.address}</p></div>
    <div className="fact-hours"><h3>{dict.hours}</h3><p>{closure || formatHours(place.hours || '', locale) || dict.notAvailable}</p></div>
    <div className="fact-links"><h3>{dict.links}</h3><a href={place.googleMapsUrl} target="_blank" rel="noreferrer">{dict.googleMapsLink}</a>{place.websiteUrl && <a href={place.websiteUrl} target="_blank" rel="noreferrer">{dict.websiteLink}</a>}</div>
    {goodToKnow && <div className="fact-address"><h3>{dict.goodToKnow}</h3><p>{goodToKnow}</p></div>}
  </div>;
}

const PlaceCard = memo(function PlaceCard({place, index, selected, query, observe, onSelect}: {place: Place; index: number; selected: boolean; query: string; observe: boolean; onSelect: (trigger: HTMLAnchorElement) => void}) {
  const {locale, dict} = useIntl();
  const pathname = withLocalePath(selected ? '/' : `/places/${place.slug}`, locale);
  return <article id={`place-${place.slug}`} className={`place-card ${selected ? 'is-selected' : ''}`}>
    <div className="card-inner"><div className="card-index"><span>{index + 1}</span><span className="vertical-category" aria-hidden="true">{place.category.split('').map((letter, i) => <span key={i}>{letter}</span>)}</span></div><div className="card-body">
      <div className="card-heading"><PhotoStrip place={place} href={`${pathname}${query}`} observe={observe} onOpen={onSelect}/>
      <div className="card-title"><h2><Link to={{pathname, search: query}} state={{mapSelectionSource: 'list'}} onClick={event => onSelect(event.currentTarget)} aria-current={selected ? 'page' : undefined}>{place.name}</Link></h2><p className="card-area"><span className="sr-only">{place.category} · </span>{place.area}</p></div></div>
      <div className="card-details"><div className="place-facts"><div className="fact-address"><h3>{dict.address}</h3><p>{place.address}</p></div></div></div>
    </div></div>
  </article>;
});

function Detail({place: selectedPlace, index: selectedIndex, invalid, anchored = false, onClose}: {place?: Place; index: number; invalid: boolean; anchored?: boolean; onClose: () => void}) {
  const {locale, dict} = useIntl();
  const [content, setContent] = useState({place: selectedPlace, index: selectedIndex, invalid});
  // Keep the last open content while the native dialog finishes its exit transition.
  if ((selectedPlace || invalid) && (content.place !== selectedPlace || content.index !== selectedIndex || content.invalid !== invalid))
    setContent({place: selectedPlace, index: selectedIndex, invalid});
  const {place, index} = content;
  const dialog = useRef<HTMLDialogElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const desktopClose = useRef<HTMLButtonElement>(null);
  const titleId = 'detail-title';
  useLayoutEffect(() => {
    if (anchored) {
      const frame = requestAnimationFrame(() => desktopClose.current?.focus({preventScroll: true}));
      return () => cancelAnimationFrame(frame);
    }
    const node = dialog.current;
    if (!node) return;
    const open = Boolean(selectedPlace || invalid);
    const update = () => {
      if (node.open) node.close();
      if (open) {
        const mobile = window.matchMedia('(max-width: 1023px)').matches;
        if (mobile) node.showModal(); else node.show();
        (mobile ? closeButton : desktopClose).current?.focus({preventScroll: true});
      }
    };
    const screen = window.matchMedia('(max-width: 1023px)');
    update(); screen.addEventListener('change', update);
    return () => { screen.removeEventListener('change', update); if (node.open) node.close(); };
  }, [selectedPlace?.slug, invalid, anchored]);
  const startY = useRef<number | null>(null);
  const contents = <>
    {place && <span className="detail-marker" aria-hidden="true">{index}</span>}
    <button ref={desktopClose} type="button" className="desktop-detail-close" onClick={onClose} aria-label="Close place details"><Icon name="close"/></button>
    <div className="detail-scroll">
    <header className="detail-header" onTouchStart={e => { startY.current = e.touches[0].clientY; }} onTouchEnd={e => { if (startY.current !== null && e.changedTouches[0].clientY - startY.current > 80) onClose(); startY.current = null; }}>
      <h2 id={titleId}>{place && <span className="detail-mobile-index">{index}. </span>}{place?.name || dict.notFoundTitle}</h2><button ref={closeButton} type="button" onClick={onClose} aria-label="Close place details"><Icon name="close"/></button>
    </header>
    {place ? <div className="detail-content"><p>{locale === 'zh' ? place.descriptionZh : place.description}</p><PlaceFacts place={place}/></div> : <div className="detail-content"><p>{dict.notFoundBody}</p><button type="button" className="text-link" onClick={onClose}>{dict.backToAll}</button></div>}
    </div></>;
  if (anchored) return <section className="detail-panel anchored-detail" aria-labelledby={titleId}>{contents}</section>;
  return <dialog ref={dialog} className="detail-panel" aria-labelledby={titleId}
    onKeyDown={event => { if (event.key === 'Escape') { event.preventDefault(); onClose(); } }}
    onCancel={event => { event.preventDefault(); onClose(); }}
    onClick={event => { if (event.target === dialog.current) { const rect = dialog.current.getBoundingClientRect(); if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) onClose(); } }}>{contents}</dialog>;
}

export default function Guide() {
  const {locale, dict} = useIntl();
  const homePath = withLocalePath('/', locale);
  const userLocation = useCurrentLocation();
  const navigate = useNavigate(), location = useLocation(), navigationType = useNavigationType();
  const [params, setParams] = useSearchParams();
  const selectedCategory = readCategory(params);
  const area = normalizeArea(params.get('area') || '');
  const query = params.get('q') || '';
  const shown = useMemo(() => filterPlaces(places, {category: selectedCategory, area, query}), [selectedCategory, area, query]);
  const activeSlugs = useMemo(() => new Set(shown.map(place => place.slug)), [shown]);
  const routePath = stripLocalePath(location.pathname);
  const match = matchPath('/places/:slug', routePath);
  const selected = places.find(place => place.slug === match?.params.slug);
  const selectionSource = navigationType === 'POP' ? 'route' : location.state?.mapSelectionSource === 'marker' ? 'marker' : location.state?.mapSelectionSource === 'list' ? 'list' : 'route';
  const invalid = routePath !== '/' && !selected;
  const [showMap, setShowMap] = useState(false), [listExpanded, setListExpanded] = useState(true);
  const [desktop, setDesktop] = useState(() => window.matchMedia('(min-width: 1024px)').matches);
  const [mapRequested, setMapRequested] = useState(() => window.matchMedia('(min-width: 1024px)').matches);
  const [mapReady, setMapReady] = useState(false);
  const [tabletScrolled, setTabletScrolled] = useState(false);
  const list = useRef<HTMLDivElement>(null), listRegion = useRef<HTMLElement>(null);
  const tabletBrand = useRef<HTMLDivElement>(null), tabletBrandHeight = useRef(0);
  const lastTrigger = useRef<HTMLElement | null>(null);
  const hadDetail = useRef(false), expandingList = useRef(false);
  const selectedIsShown = Boolean(selected && activeSlugs.has(selected.slug));
  const syncTabletBrand = useCallback((scrollTop: number) => {
    const opacity = Math.max(0, 1 - Math.max(0, scrollTop - 100) / Math.max(1, tabletBrandHeight.current - 68));
    tabletBrand.current?.style.setProperty('--tablet-brand-opacity', String(opacity));
    setTabletScrolled(scrollTop > 100);
  }, []);
  useLayoutEffect(() => {
    list.current?.scrollTo({top: 0, behavior: 'instant'});
    syncTabletBrand(0);
  }, [selectedCategory, area, query, syncTabletBrand]);
  useLayoutEffect(() => {
    if (selected && !desktop) {
      setMapRequested(true);
      setShowMap(true);
    }
  }, [selected?.slug, selectionSource, desktop]);
  useEffect(() => {
    if (location.pathname !== window.location.pathname || location.search !== window.location.search) return;
    const current = new URLSearchParams(location.search);
    const next = selected ? queryForPlace(current, selected) : cleanParams(current);
    if (next.toString() !== current.toString()) navigate({pathname: location.pathname, search: next.toString()}, {replace: true, preventScrollReset: true});
  }, [location.pathname, location.search, selected, navigate]);
  useEffect(() => {
    if (!selected || !selectedIsShown || selectionSource === 'list') { expandingList.current = false; return; }
    const scroll = () => document.getElementById(`place-${selected.slug}`)?.scrollIntoView({block: desktop ? 'start' : 'center', behavior: 'instant'});
    const region = listRegion.current;
    if (!expandingList.current || !region || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      expandingList.current = false;
      scroll();
      return;
    }
    expandingList.current = false;
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      region.removeEventListener('transitionend', onEnd);
      window.clearTimeout(timer);
      scroll();
    };
    const onEnd = (event: TransitionEvent) => { if (event.target === region && event.propertyName === 'width') finish(); };
    region.addEventListener('transitionend', onEnd);
    const timer = window.setTimeout(finish, 600);
    return () => { done = true; region.removeEventListener('transitionend', onEnd); window.clearTimeout(timer); };
  }, [selected?.slug, selectedIsShown, desktop, selectionSource]);
  useEffect(() => {
    const screen = window.matchMedia('(min-width: 1024px)');
    const sync = () => { setDesktop(screen.matches); if (screen.matches) setMapRequested(true); };
    screen.addEventListener('change', sync);
    return () => screen.removeEventListener('change', sync);
  }, []);
  useEffect(() => {
    document.documentElement.lang = googleMapsLanguage(locale);
    document.querySelector('meta[name="description"]')?.setAttribute('content', dict.metaDescription);
    document.title = selected ? `${selected.name} - ${site.name}` : invalid ? `${dict.notFoundTitle} - ${site.name}` : site.name;
  }, [locale, dict, selected?.slug, invalid]);
  useEffect(() => {
    const tablet = window.matchMedia('(min-width: 768px) and (max-width: 1023px)');
    const node = tabletBrand.current;
    const sync = () => {
      if (node) tabletBrandHeight.current = node.offsetHeight;
      syncTabletBrand(tablet.matches ? list.current?.scrollTop || 0 : 0);
    };
    sync();
    tablet.addEventListener('change', sync);
    const observer = node ? new ResizeObserver(sync) : null;
    if (node && observer) observer.observe(node);
    return () => { tablet.removeEventListener('change', sync); observer?.disconnect(); };
  }, [syncTabletBrand]);
  useEffect(() => {
    if (selected || invalid) { hadDetail.current = true; return; }
    if (!hadDetail.current) return;
    hadDetail.current = false;
    (lastTrigger.current?.isConnected ? lastTrigger.current : list.current)?.focus({preventScroll: true});
  }, [selected?.slug, invalid]);
  const close = useCallback(() => navigate({pathname: homePath, search: location.search}, {preventScrollReset: true}), [navigate, homePath, location.search]);
  useEffect(() => {
    if (!desktop || (!selected && !invalid)) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      event.preventDefault();
      close();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [desktop, selected, invalid, close]);
  const updateFilters = (next: URLSearchParams) => {
    if (selected || invalid) {
      hadDetail.current = false;
      navigate({pathname: homePath, search: next.toString()}, {replace: true, preventScrollReset: true});
    } else setParams(next, {replace: true, preventScrollReset: true});
  };
  const change = (key: string, value: string) => updateFilters(setQuery(new URLSearchParams(window.location.search), key, value));
  const changeCategories = (category: string) => updateFilters(setCategory(new URLSearchParams(window.location.search), category));
  const reset = () => updateFilters(new URLSearchParams());
  const onCardSelect = useCallback((trigger: HTMLAnchorElement) => { lastTrigger.current = trigger; }, []);
  const onMapSelect = useCallback((place: Place, trigger?: HTMLElement) => {
    if (selected?.slug === place.slug) { close(); return; }
    lastTrigger.current = trigger || null;
    if (desktop && !listExpanded) expandingList.current = true;
    setListExpanded(true);
    navigate({pathname: withLocalePath(`/places/${place.slug}`, locale), search: queryForPlace(new URLSearchParams(window.location.search), place).toString()}, {preventScrollReset: true, state: {mapSelectionSource: 'marker'}});
  }, [selected?.slug, close, desktop, listExpanded, navigate, locale]);
  const filterProps = {query, area, change, count: shown.length, reset};
  const mapToggle = <button type="button" className="map-toggle" onClick={() => { setMapRequested(true); setShowMap(value => !value); }} aria-label={showMap ? 'Show list' : 'Show map'} aria-controls="guide-map" aria-expanded={showMap}><span className="map-label" aria-hidden="true">Map</span><span className="list-label" aria-hidden="true">List</span></button>;
  const anchored = Boolean(desktop && mapReady && selected);
  const observePhotos = !desktop || listExpanded;
  const detail = <Detail place={selected} index={selected ? (placeIndex.get(selected.slug) ?? 0) + 1 : 0} invalid={invalid} anchored={anchored} onClose={close}/>;
  const mapFallback = <div className="map-unavailable" role="status"><span>{dict.mapsUnavailable}</span><span className="map-external">{selected ? <a href={selected.googleMapsUrl} target="_blank" rel="noreferrer">{dict.openInGoogleMaps}</a> : <span>{dict.selectToOpenMaps}</span>}</span></div>;
  const guideFooter = <footer className="guide-footer"><div><span className="label">Location</span><span>{site.city}</span></div><IntlSwitcher/></footer>;
  return <>
    <a className="skip-link" href="#places" onClick={event => { event.preventDefault(); setListExpanded(true); requestAnimationFrame(() => list.current?.focus({preventScroll: true})); }}>{dict.skipToPlaces}</a>
    {userLocation.error && <div className="location-notice" role="status">
      <p>{dict.locationErrors[userLocation.error]}</p>
      <div>{userLocation.error !== 'unsupported' && userLocation.error !== 'insecure' && <button type="button" onClick={userLocation.locate}>{dict.tryAgain}</button>}
        <button type="button" onClick={userLocation.dismissError} aria-label="Dismiss location message">{dict.dismiss}</button></div>
    </div>}
    <main className={`guide ${showMap ? 'mobile-map-open' : ''} ${!listExpanded ? 'list-collapsed' : ''} ${tabletScrolled ? 'tablet-scrolled' : ''}`}>
      <h1 className="sr-only">{site.name}</h1>
      <header className="mobile-header"><Categories selected={selectedCategory} onChange={changeCategories}/><IntlSwitcher/>{mapToggle}</header>
      <div className="tablet-map-toggle">{mapToggle}</div>
      <section id="guide-map" className="map-region" aria-label="Map">{mapConfig && mapRequested ? <MapBoundary fallback={mapFallback} onError={() => setMapReady(false)}><Suspense fallback={<div className="map-unavailable" role="status">{dict.loadingMaps}</div>}><GuideMap config={mapConfig} places={places} activeSlugs={activeSlugs} selected={selected} selectionSource={selectionSource}
        desktop={desktop} visible={desktop || showMap} detail={anchored ? detail : null} onReady={setMapReady} onClose={close}
        userPosition={userLocation.position} userLocationRequestId={userLocation.requestId} locating={userLocation.locating} onLocate={userLocation.locate}
        onSelect={onMapSelect}/></Suspense></MapBoundary> : mapFallback}<button type="button" className="expand-list" onClick={() => setListExpanded(value => !value)} aria-label={listExpanded ? 'Hide place list' : 'Show place list'} aria-controls="places" aria-expanded={listExpanded}><Icon name={listExpanded ? 'arrow_forward' : 'arrow_back'}/></button></section>
      <section ref={listRegion} className="list-region" aria-label="Places">{!listExpanded && <button type="button" className="collapsed-expand" aria-controls="places" aria-expanded={false} onClick={() => setListExpanded(true)}>{dict.expand}</button>}<div ref={list} className="list-scroll" id="places" tabIndex={-1} onScroll={event => { if (window.matchMedia('(min-width: 768px) and (max-width: 1023px)').matches) syncTabletBrand(event.currentTarget.scrollTop); }}>
        <div className="list-cap"/>
        <div className="mobile-brand"><div className="brand-collapse" inert={showMap}><div ref={tabletBrand} className="responsive-brand"><div className="tablet-categories"><Categories selected={selectedCategory} onChange={changeCategories}/></div><div className="mobile-wordmark" aria-hidden="true"><Wordmark/></div><AboutCopy/>{guideFooter}</div></div><Filters {...filterProps}/></div>
        <div className="place-grid">{shown.length ? shown.map(place => <PlaceCard key={place.slug} place={place} index={placeIndex.get(place.slug) ?? 0} query={location.search} selected={selected?.slug === place.slug} observe={observePhotos} onSelect={onCardSelect}/>) : <div className="empty-state"><h2>{places.length ? dict.noPlacesTitle : dict.preparingTitle}</h2><p>{places.length ? dict.noPlacesBody : dict.preparingBody}</p>{places.length > 0 && <button type="button" onClick={reset}>{dict.clearFilters}</button>}</div>}</div>
      </div></section>
      <aside className="brand-region" aria-label="About the guide"><Categories selected={selectedCategory} onChange={changeCategories}/><Filters {...filterProps}/><div className="brand-center" aria-hidden="true"><Wordmark/></div><AboutCopy/>{guideFooter}</aside>
    </main>
    {!anchored && detail}
  </>;
}
