export type Category = 'Eat' | 'Drink' | 'Shop' | 'See' | 'Do';
export interface Photo { src: string; alt: string }
export interface Place {
  slug: string; name: string; category: Category; area: string;
  address: string; lat: number; lng: number; description: string; descriptionZh: string;
  googleMapsUrl: string; websiteUrl?: string;
  photos?: Photo[];
  hours?: string; goodToKnow?: string; goodToKnowZh?: string;
  googlePlaceId?: string;
  googleBusinessStatus?: 'OPERATIONAL' | 'CLOSED_TEMPORARILY' | 'CLOSED_PERMANENTLY';
}
