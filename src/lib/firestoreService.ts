import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import {
  BlogPost,
  EventArchive,
  InstagramPostItem,
  MediaItem,
  PostCategory,
  SCHEMA_LIMITS,
  SiteSettings,
} from '../types';
import { SAMPLE_EVENTS, SAMPLE_POSTS } from '../data/initialContent';
import { db, handleFirestoreError, OperationType } from './firebase';

function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

function toMillis(ts: unknown): number | undefined {
  if (ts instanceof Timestamp) return ts.toMillis();
  return undefined;
}

export async function fetchPosts(): Promise<BlogPost[]> {
  try {
    const q = query(
      collection(db, 'posts'),
      orderBy('createdAt', 'desc'),
      limit(30),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        title: String(data.title || ''),
        slug: String(data.slug || ''),
        category: (data.category as PostCategory) || 'Irmandade',
        summary: String(data.summary || ''),
        content: String(data.content || ''),
        coverUrl: String(data.coverUrl || ''),
        mediaItems: Array.isArray(data.mediaItems) ? (data.mediaItems as MediaItem[]) : [],
        location: String(data.location || ''),
        distanceKm: typeof data.distanceKm === 'number' ? data.distanceKm : undefined,
        eventDate: String(data.eventDate || ''),
        authorId: String(data.authorId || ''),
        authorName: String(data.authorName || ''),
        featured: Boolean(data.featured),
        createdAtMs: toMillis(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'posts');
  }
}

export async function createPost(
  input: {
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
    featured: boolean;
  },
  authorId: string,
  authorName: string,
): Promise<string> {
  const id = makeSafeId('post');
  const cleanMedia = input.mediaItems.slice(0, SCHEMA_LIMITS.MEDIA_ITEMS_MAX).map((m) => ({
    type: m.type,
    url: m.url.trim().slice(0, SCHEMA_LIMITS.URL_MAX),
    caption: (m.caption || '').trim().slice(0, 200),
  }));

  const payload: Record<string, unknown> = {
    title: input.title.trim().slice(0, SCHEMA_LIMITS.TITLE_MAX),
    slug: input.slug.trim().slice(0, SCHEMA_LIMITS.SLUG_MAX),
    category: input.category,
    summary: input.summary.trim().slice(0, SCHEMA_LIMITS.SUMMARY_MAX),
    content: input.content.trim().slice(0, SCHEMA_LIMITS.CONTENT_MAX),
    coverUrl: input.coverUrl.trim().slice(0, SCHEMA_LIMITS.URL_MAX),
    mediaItems: cleanMedia,
    location: input.location.trim().slice(0, SCHEMA_LIMITS.LOCATION_MAX),
    eventDate: input.eventDate.trim().slice(0, SCHEMA_LIMITS.EVENT_DATE_MAX),
    authorId,
    authorName: authorName.trim().slice(0, 80) || 'Integrante',
    featured: Boolean(input.featured),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (typeof input.distanceKm === 'number' && Number.isFinite(input.distanceKm) && input.distanceKm >= 0) {
    payload.distanceKm = Math.min(50000, Math.round(input.distanceKm));
  }

  try {
    await setDoc(doc(db, 'posts', id), payload);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `posts/${id}`);
  }
}

export async function updatePost(
  id: string,
  input: {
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
    featured: boolean;
  },
): Promise<void> {
  const cleanMedia = input.mediaItems.slice(0, SCHEMA_LIMITS.MEDIA_ITEMS_MAX).map((m) => ({
    type: m.type,
    url: m.url.trim().slice(0, SCHEMA_LIMITS.URL_MAX),
    caption: (m.caption || '').trim().slice(0, 200),
  }));

  const payload: Record<string, unknown> = {
    title: input.title.trim().slice(0, SCHEMA_LIMITS.TITLE_MAX),
    slug: input.slug.trim().slice(0, SCHEMA_LIMITS.SLUG_MAX),
    category: input.category,
    summary: input.summary.trim().slice(0, SCHEMA_LIMITS.SUMMARY_MAX),
    content: input.content.trim().slice(0, SCHEMA_LIMITS.CONTENT_MAX),
    coverUrl: input.coverUrl.trim().slice(0, SCHEMA_LIMITS.URL_MAX),
    mediaItems: cleanMedia,
    location: input.location.trim().slice(0, SCHEMA_LIMITS.LOCATION_MAX),
    eventDate: input.eventDate.trim().slice(0, SCHEMA_LIMITS.EVENT_DATE_MAX),
    featured: Boolean(input.featured),
    updatedAt: serverTimestamp(),
  };

  if (typeof input.distanceKm === 'number' && Number.isFinite(input.distanceKm) && input.distanceKm >= 0) {
    payload.distanceKm = Math.min(50000, Math.round(input.distanceKm));
  }

  try {
    await updateDoc(doc(db, 'posts', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `posts/${id}`);
  }
}

export async function removePost(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'posts', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `posts/${id}`);
  }
}

export async function fetchEvents(): Promise<EventArchive[]> {
  try {
    const q = query(
      collection(db, 'events'),
      orderBy('createdAt', 'desc'),
      limit(30),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        title: String(data.title || ''),
        dateLabel: String(data.dateLabel || ''),
        location: String(data.location || ''),
        command: String(data.command || ''),
        description: String(data.description || ''),
        coverUrl: String(data.coverUrl || ''),
        distanceKm: typeof data.distanceKm === 'number' ? data.distanceKm : 0,
        participants: typeof data.participants === 'number' ? data.participants : 0,
        galleryUrls: Array.isArray(data.galleryUrls) ? (data.galleryUrls as string[]) : [],
        videoUrl: String(data.videoUrl || ''),
        authorId: String(data.authorId || ''),
        createdAtMs: toMillis(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'events');
  }
}

export async function createEvent(
  input: {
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
  },
  authorId: string,
): Promise<string> {
  const id = makeSafeId('evt');
  const cleanGallery = input.galleryUrls
    .map((u) => u.trim().slice(0, SCHEMA_LIMITS.URL_MAX))
    .filter(Boolean)
    .slice(0, SCHEMA_LIMITS.GALLERY_MAX);

  try {
    await setDoc(doc(db, 'events', id), {
      title: input.title.trim().slice(0, SCHEMA_LIMITS.TITLE_MAX),
      dateLabel: input.dateLabel.trim().slice(0, SCHEMA_LIMITS.EVENT_DATE_MAX),
      location: input.location.trim().slice(0, SCHEMA_LIMITS.LOCATION_MAX),
      command: input.command.trim().slice(0, SCHEMA_LIMITS.COMMAND_MAX),
      description: input.description.trim().slice(0, SCHEMA_LIMITS.DESCRIPTION_MAX),
      coverUrl: input.coverUrl.trim().slice(0, SCHEMA_LIMITS.URL_MAX),
      distanceKm: Math.max(0, Math.min(50000, Math.round(Number(input.distanceKm) || 0))),
      participants: Math.max(0, Math.min(50000, Math.round(Number(input.participants) || 0))),
      galleryUrls: cleanGallery,
      videoUrl: input.videoUrl.trim().slice(0, SCHEMA_LIMITS.URL_MAX),
      authorId,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `events/${id}`);
  }
}

export async function removeEvent(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'events', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `events/${id}`);
  }
}

export async function fetchInstagramPosts(): Promise<InstagramPostItem[]> {
  try {
    const q = query(
      collection(db, 'instagramPosts'),
      orderBy('createdAt', 'desc'),
      limit(18),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        permalink: String(data.permalink || ''),
        shortcode: String(data.shortcode || ''),
        mediaType: (data.mediaType as InstagramPostItem['mediaType']) || 'IMAGE',
        caption: String(data.caption || ''),
        thumbnailUrl: String(data.thumbnailUrl || ''),
        postedAt: String(data.postedAt || ''),
        authorId: String(data.authorId || ''),
        source: 'linked',
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'instagramPosts');
  }
}

export async function addInstagramPost(
  input: {
    permalink: string;
    shortcode: string;
    mediaType: InstagramPostItem['mediaType'];
    caption: string;
    thumbnailUrl: string;
    postedAt: string;
  },
  authorId: string,
): Promise<string> {
  const id = makeSafeId('ig');
  try {
    await setDoc(doc(db, 'instagramPosts', id), {
      permalink: input.permalink.trim().slice(0, 500),
      shortcode: input.shortcode.trim().slice(0, 64),
      mediaType: input.mediaType,
      caption: input.caption.trim().slice(0, SCHEMA_LIMITS.IG_CAPTION_MAX),
      thumbnailUrl: input.thumbnailUrl.trim().slice(0, SCHEMA_LIMITS.URL_MAX),
      postedAt: input.postedAt.trim().slice(0, 40) || new Date().toLocaleDateString('pt-BR'),
      authorId,
      createdAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `instagramPosts/${id}`);
  }
}

export async function removeInstagramPost(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'instagramPosts', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `instagramPosts/${id}`);
  }
}

export async function fetchSiteSettings(): Promise<SiteSettings | null> {
  try {
    const snap = await getDoc(doc(db, 'siteSettings', 'main'));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      blogTitle: String(data.blogTitle || 'Francis Wolverine_.i.s.s.i'),
      memberName: String(data.memberName || ''),
      commandName: String(data.commandName || 'Diário de Estrada'),
      instagramHandle: String(data.instagramHandle || '@insanosmc'),
      instagramProfileUrl: String(data.instagramProfileUrl || 'https://www.instagram.com/insanosmc/'),
      bio: String(data.bio || ''),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'siteSettings/main');
  }
}

export async function saveSiteSettings(settings: SiteSettings, uid: string): Promise<void> {
  const cleanHandle = settings.instagramHandle.trim().replace(/^@+/, '');
  const normalizedHandle = `@${cleanHandle}`;
  const profileUrl = settings.instagramProfileUrl.trim().startsWith('https://')
    ? settings.instagramProfileUrl.trim()
    : `https://www.instagram.com/${cleanHandle}/`;

  try {
    await setDoc(doc(db, 'siteSettings', 'main'), {
      blogTitle: settings.blogTitle.trim().slice(0, 80) || 'Francis Wolverine_.i.s.s.i',
      memberName: settings.memberName.trim().slice(0, 80) || 'Integrante',
      commandName: settings.commandName.trim().slice(0, 80) || 'Diário de Estrada',
      instagramHandle: normalizedHandle.slice(0, 60),
      instagramProfileUrl: profileUrl.slice(0, 300),
      bio: settings.bio.trim().slice(0, SCHEMA_LIMITS.BIO_MAX),
      updatedBy: uid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'siteSettings/main');
  }
}

export async function seedInitialContent(authorId: string, authorName: string): Promise<void> {
  for (const post of SAMPLE_POSTS) {
    await createPost(
      {
        title: post.title,
        slug: post.slug,
        category: post.category,
        summary: post.summary,
        content: post.content,
        coverUrl: post.coverUrl,
        mediaItems: post.mediaItems,
        location: post.location,
        distanceKm: post.distanceKm,
        eventDate: post.eventDate,
        featured: post.featured,
      },
      authorId,
      authorName,
    );
  }
  for (const evt of SAMPLE_EVENTS) {
    await createEvent(
      {
        title: evt.title,
        dateLabel: evt.dateLabel,
        location: evt.location,
        command: evt.command,
        description: evt.description,
        coverUrl: evt.coverUrl,
        distanceKm: evt.distanceKm,
        participants: evt.participants,
        galleryUrls: evt.galleryUrls,
        videoUrl: evt.videoUrl,
      },
      authorId,
    );
  }
}
