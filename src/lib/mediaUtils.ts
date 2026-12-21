export function slugify(text: string): string {
  const normalized = text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 100);
  return normalized || `post-${Date.now().toString(36)}`;
}

export function extractYouTubeId(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes('youtu.be')) {
      const id = parsed.pathname.replace('/', '').trim();
      return /^[A-Za-z0-9_-]{6,15}$/.test(id) ? id : null;
    }
    if (parsed.hostname.includes('youtube.com')) {
      if (parsed.pathname.startsWith('/shorts/')) {
        const id = parsed.pathname.split('/')[2];
        return /^[A-Za-z0-9_-]{6,15}$/.test(id || '') ? id : null;
      }
      if (parsed.pathname.startsWith('/embed/')) {
        const id = parsed.pathname.split('/')[2];
        return /^[A-Za-z0-9_-]{6,15}$/.test(id || '') ? id : null;
      }
      const v = parsed.searchParams.get('v');
      return v && /^[A-Za-z0-9_-]{6,15}$/.test(v) ? v : null;
    }
  } catch {
    return null;
  }
  return null;
}

export function extractInstagramShortcode(url: string): {
  shortcode: string;
  mediaKind: 'p' | 'reel' | 'tv';
  permalink: string;
} | null {
  const match = url.trim().match(/^https?:\/\/(?:www\.)?instagram\.com\/(p|reel|tv)\/([A-Za-z0-9_-]+)/i);
  if (!match) return null;
  const mediaKind = match[1].toLowerCase() as 'p' | 'reel' | 'tv';
  const shortcode = match[2];
  return {
    shortcode,
    mediaKind,
    permalink: `https://www.instagram.com/${mediaKind}/${shortcode}/`,
  };
}

export function detectMediaType(url: string): 'image' | 'video' | 'youtube' | 'instagram' {
  if (extractYouTubeId(url)) return 'youtube';
  if (extractInstagramShortcode(url)) return 'instagram';
  if (/\.(mp4|webm|mov)(\?.*)?$/i.test(url)) return 'video';
  return 'image';
}

export function getInstagramEmbedUrl(permalink: string): string | null {
  const parsed = extractInstagramShortcode(permalink);
  if (!parsed) return null;
  return `https://www.instagram.com/${parsed.mediaKind}/${parsed.shortcode}/embed/captioned/`;
}

async function compressImageIfNeeded(file: File): Promise<{ mimeType: string; dataBase64: string }> {
  const isCompressible =
    file.type === 'image/jpeg' ||
    file.type === 'image/jpg' ||
    file.type === 'image/png' ||
    file.type === 'image/webp';

  if (isCompressible && file.size > 900 * 1024 && typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file);
      const maxDim = 1920;
      const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
      const width = Math.max(1, Math.round(bitmap.width * scale));
      const height = Math.max(1, Math.round(bitmap.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(bitmap, 0, 0, width, height);
        bitmap.close();
        const dataBase64 = canvas.toDataURL('image/jpeg', 0.84);
        return { mimeType: 'image/jpeg', dataBase64 };
      }
      bitmap.close();
    } catch {
      // Fallback to raw file reading
    }
  }

  const dataBase64 = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Falha ao ler arquivo.'));
      }
    };
    reader.onerror = () => reject(new Error('Erro ao ler o arquivo selecionado.'));
    reader.readAsDataURL(file);
  });

  return { mimeType: file.type, dataBase64 };
}

export async function uploadMediaFile(file: File): Promise<string> {
  const isImage = file.type.startsWith('image/');
  if (!isImage && file.size > 12 * 1024 * 1024) {
    throw new Error(`O vídeo "${file.name}" ultrapassa o limite de 12 MB.`);
  }

  const { mimeType, dataBase64 } = await compressImageIfNeeded(file);

  const response = await fetch('/api/upload', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      mimeType,
      dataBase64,
    }),
  });

  if (!response.ok) {
    const err = (await response.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error || 'Não foi possível enviar a mídia.');
  }

  const payload = (await response.json()) as { url: string };
  return payload.url;
}
