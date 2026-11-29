export type Locale = 'zh' | 'en';

export function localeFromPath(pathname: string): Locale {
  return pathname === '/en' || pathname.startsWith('/en/') ? 'en' : 'zh';
}

export function stripLocalePath(pathname: string): string {
  if (pathname === '/en' || pathname === '/en/') return '/';
  return pathname.startsWith('/en/') ? pathname.slice(3) : pathname;
}

export function withLocalePath(pathname: string, locale: Locale): string {
  const base = stripLocalePath(pathname);
  if (locale === 'zh') return base;
  return base === '/' ? '/en' : `/en${base}`;
}

export function switchLocaleHref(pathname: string, search: string, target: Locale): string {
  return `${withLocalePath(pathname, target)}${search}`;
}

export function googleMapsLanguage(locale: Locale): string {
  return locale === 'zh' ? 'zh-CN' : 'en';
}

export const areaLabels: Record<Locale, Record<string, string>> = {
  zh: {
    'Old City': '古城',
    'Nimman': '宁曼区',
    'Santitham & North': '桑迪坦与北区',
    'Riverside & Night Bazaar': '河畔与夜市',
    'Wua Lai & South': '瓦莱与南区',
    'Suthep & University': '素贴山与大学区',
    'Day Trips': '周边一日游',
  },
  en: {},
};

export function areaLabel(area: string, locale: Locale): string {
  return areaLabels[locale][area] ?? area;
}

export const dictionaries = {
  zh: {
    metaDescription: '一份与朋友共享的清迈地点清单。',
    skipToPlaces: '跳到地点列表',
    searchLabel: '搜索',
    searchPlaceholder: '名称或地点',
    clearSearch: '清除搜索',
    areaLabel: '区域',
    allAreas: '全部区域',
    reset: '重置',
    placeCount: (count: number) => `共 ${count} 个地点`,
    expand: '展开',
    address: '地址',
    hours: '营业时间',
    links: '链接',
    goodToKnow: '实用贴士',
    notAvailable: '暂无信息',
    closedPermanently: '据报已永久停业',
    closedTemporarily: '据报暂时歇业',
    googleMapsLink: '↗ Google 地图',
    websiteLink: '↗ 官网',
    noPlacesTitle: '未找到相关地点',
    noPlacesBody: '试试切换其他分类、区域或搜索关键词。',
    preparingTitle: '清单正在整理中',
    preparingBody: '核对好信息的新地点将会陆续出现在这里。',
    clearFilters: '清除筛选 ↗',
    notFoundTitle: '未找到该地点',
    notFoundBody: '该地点不在已发布的指南中，可能已搬迁或移除。',
    backToAll: '返回全部地点 ↗',
    loadingMaps: '正在加载 Google 地图…',
    mapsUnavailable: 'Google 地图暂不可用',
    openInGoogleMaps: '在 Google 地图中打开 ↗',
    selectToOpenMaps: '选择一个地点即可在 Google 地图中打开。',
    keepBrowsing: '你仍可继续浏览地点列表。',
    retryPhotos: '重试加载照片',
    tryAgain: '重试',
    dismiss: '关闭',
    locationErrors: {
      denied: '定位权限已被拒绝。请在浏览器设置中开启定位以显示你的位置。',
      timeout: '获取当前位置超时，请重试。',
      unavailable: '暂时无法获取你的位置，请检查设备定位设置后重试。',
      unsupported: '当前浏览器不支持定位功能，你仍可正常浏览所有地点。',
      insecure: '定位功能需要安全连接，请通过 HTTPS 打开本指南。',
    },
    aboutDisclaimer: '这是一份面向朋友的独立清迈指南，与 Lonely Planet 及 Trip Tips 无任何关联。',
    termsOfUse: '使用条款 ↗',
    privacyPolicy: '隐私政策 ↗',
    weekdays: ['周一', '周二', '周三', '周四', '周五', '周六', '周日'],
    hoursClosed: '休息',
    hours24: '24 小时营业',
  },
  en: {
    metaDescription: 'A collection of places in Chiang Mai, shared with friends.',
    skipToPlaces: 'Skip to places',
    searchLabel: 'Search',
    searchPlaceholder: 'Name or place',
    clearSearch: 'Clear search',
    areaLabel: 'Area',
    allAreas: 'All areas',
    reset: 'Reset',
    placeCount: (count: number) => `${count} ${count === 1 ? 'place' : 'places'}`,
    expand: 'EXPAND',
    address: 'Address',
    hours: 'Hours',
    links: 'Links',
    goodToKnow: 'Good to know',
    notAvailable: 'Not available',
    closedPermanently: 'Reported permanently closed',
    closedTemporarily: 'Reported temporarily closed',
    googleMapsLink: '↗ Google Maps',
    websiteLink: '↗ Website',
    noPlacesTitle: 'No places found',
    noPlacesBody: 'Try another category, area or search.',
    preparingTitle: 'The collection is being prepared',
    preparingBody: 'New places will appear here once their details have been checked.',
    clearFilters: 'Clear filters ↗',
    notFoundTitle: 'Place not found',
    notFoundBody: 'This place is not in the published guide. It may have moved or been removed.',
    backToAll: 'Back to all places ↗',
    loadingMaps: 'Loading Google Maps…',
    mapsUnavailable: "Google Maps isn't available",
    openInGoogleMaps: 'Open this place in Google Maps ↗',
    selectToOpenMaps: 'Select a place to open it in Google Maps.',
    keepBrowsing: 'You can keep browsing the place list.',
    retryPhotos: 'Retry photos',
    tryAgain: 'Try again',
    dismiss: 'Dismiss',
    locationErrors: {
      denied: 'Location access was denied. Enable location in your browser settings to show your position.',
      timeout: 'Finding your location took too long. Please try again.',
      unavailable: "Your location couldn't be found. Check your device's location settings and try again.",
      unsupported: "This browser doesn't support location. You can still browse all places.",
      insecure: 'Location requires a secure connection. Open this guide using HTTPS.',
    },
    aboutDisclaimer: 'This is an independent guide for friends, with no affiliation to Lonely Planet or Trip Tips.',
    termsOfUse: 'Terms of use ↗',
    privacyPolicy: 'Privacy policy ↗',
    weekdays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
    hoursClosed: 'Closed',
    hours24: 'Open 24 hours',
  },
};

export type Dictionary = typeof dictionaries.zh;
