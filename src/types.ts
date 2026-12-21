export const POST_CATEGORIES = [
  'Bate e Volta',
  'Viagens',
  'Irmandade',
  'Garagem',
  'Ação Social',
  'Eventos',
] as const;

export type PostCategory = (typeof POST_CATEGORIES)[number];

export type MediaType = 'image' | 'video' | 'youtube' | 'instagram';

export interface MediaItem {
  type: MediaType;
  url: string;
  caption?: string;
}

export interface BlogPost {
  id: string;
  title: string;
  slug: string;
  category: PostCategory;
  summary: string;
  content: string;
  coverUrl: string;
  mediaItems: MediaItem[];
  location: string;
  distanceKm?: number;
  eventDate: string;
  authorId: string;
  authorName: string;
  featured: boolean;
  createdAtMs?: number;
  isSample?: boolean;
}

export interface EventArchive {
  id: string;
  title: string;
  dateLabel: string;
  location: string;
  command: string;
  description: string;
  coverUrl: string;
  distanceKm: number;
  participants: number;
  galleryUrls: string[];
  videoUrl: string;
  authorId: string;
  createdAtMs?: number;
  isSample?: boolean;
}

export interface InstagramPostItem {
  id: string;
  permalink: string;
  shortcode: string;
  mediaType: 'IMAGE' | 'VIDEO' | 'CAROUSEL_ALBUM' | 'REEL';
  caption: string;
  thumbnailUrl: string;
  postedAt: string;
  mediaUrl?: string;
  authorId?: string;
  source?: 'api' | 'linked' | 'sample';
}

export interface SiteSettings {
  blogTitle: string;
  memberName: string;
  commandName: string;
  instagramHandle: string;
  instagramProfileUrl: string;
  bio: string;
}

export const SCHEMA_LIMITS = {
  TITLE_MAX: 140,
  SLUG_MAX: 120,
  SLUG_REGEX: /^[a-z0-9-]+$/,
  SUMMARY_MAX: 400,
  CONTENT_MAX: 15000,
  URL_MAX: 600,
  LOCATION_MAX: 120,
  COMMAND_MAX: 80,
  EVENT_DATE_MAX: 40,
  DESCRIPTION_MAX: 2000,
  GALLERY_MAX: 30,
  MEDIA_ITEMS_MAX: 24,
  IG_PERMALINK_REGEX: /^https:\/\/(www\.)?instagram\.com\/(p|reel|tv)\/[A-Za-z0-9_-]+\/?.*$/,
  IG_SHORTCODE_REGEX: /^[A-Za-z0-9_-]+$/,
  IG_CAPTION_MAX: 1000,
  IG_HANDLE_REGEX: /^@?[a-zA-Z0-9._]+$/,
  BIO_MAX: 500,
  ID_REGEX: /^[a-zA-Z0-9_-]+$/,
} as const;
