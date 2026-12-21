import { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Heart,
  Pencil,
  Trash2,
  X,
} from 'lucide-react';
import { BlogPost } from '../types';
import { extractYouTubeId, getInstagramEmbedUrl } from '../lib/mediaUtils';
import { ResilientImage } from './ResilientImage';

interface PostDetailModalProps {
  post: BlogPost | null;
  isAdmin: boolean;
  liked: boolean;
  onToggleLike: (id: string) => void;
  onClose: () => void;
  onEdit: (post: BlogPost) => void;
  onDelete: (id: string) => void;
}

export function PostDetailModal({
  post,
  isAdmin,
  liked,
  onToggleLike,
  onClose,
  onEdit,
  onDelete,
}: PostDetailModalProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!post) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [post, onClose]);

  if (!post) return null;

  const shareUrl = `${window.location.origin}/#diario`;
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(`${post.title} — ${shareUrl}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const whatsappShare = `https://wa.me/?text=${encodeURIComponent(
    `${post.title} — ${post.summary}\n${shareUrl}`,
  )}`;

  const paragraphs = post.content
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-black/90 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="post-modal-title"
      onClick={onClose}
    >
      <div className="min-h-full px-4 py-8 sm:px-6 lg:px-8 flex items-start justify-center">
        <article
          className="w-full max-w-4xl border border-zinc-800 bg-[#0c0c10]"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Sticky modal header */}
          <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-zinc-800 bg-[#0c0c10]/95 px-6 py-4 backdrop-blur-sm">
            <div className="flex items-center gap-2 text-xs text-zinc-400 truncate">
              <span>{post.category}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{post.eventDate}</span>
              {post.location && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="truncate">{post.location}</span>
                </>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar leitura"
              className="h-10 w-10 inline-flex items-center justify-center border border-zinc-800 text-zinc-300 hover:text-white hover:border-red-600 transition-colors shrink-0 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Cover image */}
          <div className="relative aspect-[16/9] w-full overflow-hidden bg-zinc-950">
            <ResilientImage
              src={post.coverUrl}
              alt={post.title}
              fallbackTitle={post.title}
              loading="eager"
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0c0c10] via-black/25 to-transparent" />
          </div>

          <div className="px-6 pb-10 sm:px-10 -mt-12 relative">
            <h2
              id="post-modal-title"
              className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-white leading-[1.08] mb-4"
              style={{ textWrap: 'balance' }}
            >
              {post.title}
            </h2>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-400 pb-6 border-b border-zinc-800/80 mb-8">
              <span>Por {post.authorName}</span>
              {typeof post.distanceKm === 'number' && post.distanceKm > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{post.distanceKm} km</span>
                </>
              )}
              {post.mediaItems.length > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{post.mediaItems.length} mídias anexas</span>
                </>
              )}
            </div>

            <p className="text-lg text-zinc-200 leading-relaxed mb-6 font-medium max-w-2xl">
              {post.summary}
            </p>

            <div className="space-y-5 text-base text-zinc-300 leading-relaxed max-w-[70ch] mb-10">
              {paragraphs.map((paragraph, idx) => (
                <p key={idx}>{paragraph}</p>
              ))}
            </div>

            {/* Attached photos / videos / YouTube / Instagram */}
            {post.mediaItems.length > 0 && (
              <div className="border-t border-zinc-800/80 pt-8 mb-10">
                <h3 className="font-display text-2xl font-semibold text-white mb-6">
                  Fotos e vídeos do registro
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  {post.mediaItems.map((item, idx) => {
                    const ytId = item.type === 'youtube' ? extractYouTubeId(item.url) : null;
                    const igEmbed = item.type === 'instagram' ? getInstagramEmbedUrl(item.url) : null;

                    return (
                      <figure
                        key={`${item.url}-${idx}`}
                        className={`border border-zinc-800 bg-[#070709] overflow-hidden ${
                          ytId || igEmbed || post.mediaItems.length === 1 ? 'sm:col-span-2' : ''
                        }`}
                      >
                        {ytId ? (
                          <div className="aspect-video w-full">
                            <iframe
                              src={`https://www.youtube.com/embed/${ytId}`}
                              title={item.caption || `Vídeo ${idx + 1}`}
                              className="w-full h-full border-0"
                              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                              allowFullScreen
                            />
                          </div>
                        ) : igEmbed ? (
                          <div className="w-full flex justify-center bg-zinc-950 p-2">
                            <iframe
                              src={igEmbed}
                              title={item.caption || `Post do Instagram ${idx + 1}`}
                              className="w-full max-w-[460px] h-[540px] border-0 bg-white"
                              loading="lazy"
                            />
                          </div>
                        ) : item.type === 'video' ? (
                          <video
                            src={item.url}
                            controls
                            playsInline
                            preload="metadata"
                            className="w-full max-h-[520px] bg-black"
                          />
                        ) : (
                          <div className="aspect-[4/3] w-full overflow-hidden">
                            <ResilientImage
                              src={item.url}
                              alt={item.caption || post.title}
                              fallbackTitle={item.caption}
                              className="w-full h-full object-cover"
                            />
                          </div>
                        )}
                        {item.caption && (
                          <figcaption className="px-4 py-3 text-xs text-zinc-400 border-t border-zinc-800/70">
                            {item.caption}
                          </figcaption>
                        )}
                      </figure>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Action bar */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-zinc-800 pt-6">
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onToggleLike(post.id)}
                  className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                    liked
                      ? 'border-red-600 bg-red-600/15 text-red-400'
                      : 'border-zinc-700 text-zinc-200 hover:border-red-600'
                  }`}
                >
                  <Heart className={`w-4 h-4 ${liked ? 'fill-red-500 text-red-500' : ''}`} />
                  <span>{liked ? 'Curtido' : 'Curtir'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold border border-zinc-700 text-zinc-200 hover:border-zinc-500 transition-colors cursor-pointer whitespace-nowrap"
                >
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  <span>{copied ? 'Link copiado' : 'Copiar link'}</span>
                </button>
                <a
                  href={whatsappShare}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold border border-zinc-700 text-zinc-200 hover:border-zinc-500 transition-colors whitespace-nowrap"
                >
                  <span>WhatsApp</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>

              {isAdmin && !post.isSample && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onEdit(post)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border border-zinc-700 text-zinc-200 hover:border-white transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>Editar</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(post.id)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border border-red-900/70 text-red-400 hover:bg-red-950/60 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Excluir</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </article>
      </div>
    </div>
  );
}
