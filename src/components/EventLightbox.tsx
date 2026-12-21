import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Trash2, X } from 'lucide-react';
import { EventArchive } from '../types';
import { extractYouTubeId } from '../lib/mediaUtils';
import { ResilientImage } from './ResilientImage';

interface EventLightboxProps {
  event: EventArchive | null;
  isAdmin: boolean;
  onClose: () => void;
  onDelete: (id: string) => void;
}

export function EventLightbox({ event, isAdmin, onClose, onDelete }: EventLightboxProps) {
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    setActiveIndex(0);
  }, [event?.id]);

  const mediaList = event
    ? Array.from(new Set([event.coverUrl, ...event.galleryUrls].filter(Boolean)))
    : [];

  useEffect(() => {
    if (!event) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight' && mediaList.length > 1) {
        setActiveIndex((prev) => (prev + 1) % mediaList.length);
      }
      if (e.key === 'ArrowLeft' && mediaList.length > 1) {
        setActiveIndex((prev) => (prev - 1 + mediaList.length) % mediaList.length);
      }
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [event, mediaList.length, onClose]);

  if (!event) return null;

  const activeUrl = mediaList[activeIndex] || event.coverUrl;
  const ytId = event.videoUrl ? extractYouTubeId(event.videoUrl) : null;

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-black/95 backdrop-blur-sm flex items-center justify-center p-4 sm:p-8"
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-lightbox-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl border border-zinc-800 bg-[#0b0b0e]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 border-b border-zinc-800 px-5 py-4">
          <div className="min-w-0">
            <h2
              id="event-lightbox-title"
              className="font-display text-2xl font-semibold text-white truncate"
            >
              {event.title}
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5 truncate">
              {event.dateLabel} · {event.location} · {event.command}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {isAdmin && !event.isSample && (
              <button
                type="button"
                onClick={() => onDelete(event.id)}
                aria-label="Excluir evento"
                className="h-10 w-10 inline-flex items-center justify-center border border-red-900/70 text-red-400 hover:bg-red-950/60 transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar galeria"
              className="h-10 w-10 inline-flex items-center justify-center border border-zinc-800 text-zinc-300 hover:text-white hover:border-red-600 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Main stage */}
        <div className="relative bg-black aspect-[16/10] w-full overflow-hidden">
          {/\.(mp4|webm|mov)(\?.*)?$/i.test(activeUrl) ? (
            <video src={activeUrl} controls playsInline className="w-full h-full object-contain" />
          ) : (
            <ResilientImage
              src={activeUrl}
              alt={`${event.title} — foto ${activeIndex + 1}`}
              fallbackTitle={event.title}
              loading="eager"
              className="w-full h-full object-contain bg-black"
            />
          )}

          {mediaList.length > 1 && (
            <>
              <button
                type="button"
                aria-label="Foto anterior"
                onClick={() =>
                  setActiveIndex((prev) => (prev - 1 + mediaList.length) % mediaList.length)
                }
                className="absolute left-3 top-1/2 -translate-y-1/2 h-11 w-11 inline-flex items-center justify-center bg-black/75 border border-zinc-700 text-white hover:border-red-600 transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                aria-label="Próxima foto"
                onClick={() => setActiveIndex((prev) => (prev + 1) % mediaList.length)}
                className="absolute right-3 top-1/2 -translate-y-1/2 h-11 w-11 inline-flex items-center justify-center bg-black/75 border border-zinc-700 text-white hover:border-red-600 transition-colors cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
              <span className="absolute bottom-3 right-3 bg-black/80 px-2.5 py-1 font-mono text-xs text-zinc-200 tabular-nums">
                {activeIndex + 1} / {mediaList.length}
              </span>
            </>
          )}
        </div>

        {/* Details & thumbnail strip */}
        <div className="p-5 sm:p-6 space-y-5">
          {mediaList.length > 1 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {mediaList.map((url, idx) => (
                <button
                  key={`${url}-${idx}`}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-label={`Ver imagem ${idx + 1}`}
                  className={`relative h-16 w-24 shrink-0 overflow-hidden border transition-all cursor-pointer ${
                    idx === activeIndex
                      ? 'border-red-600 opacity-100'
                      : 'border-zinc-800 opacity-60 hover:opacity-100'
                  }`}
                >
                  <ResilientImage src={url} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <p className="md:col-span-2 text-sm text-zinc-300 leading-relaxed">
              {event.description}
            </p>
            <div className="flex flex-col gap-2 text-xs text-zinc-400 border-t md:border-t-0 md:border-l border-zinc-800 pt-4 md:pt-0 md:pl-6">
              <div className="flex items-center justify-between">
                <span>Distância percorrida</span>
                <span className="font-mono text-zinc-100 tabular-nums">{event.distanceKm} km</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Participantes</span>
                <span className="font-mono text-zinc-100 tabular-nums">{event.participants}</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Registros</span>
                <span className="font-mono text-zinc-100 tabular-nums">{mediaList.length}</span>
              </div>
            </div>
          </div>

          {event.videoUrl && (
            <div className="border-t border-zinc-800 pt-5">
              <p className="text-xs text-zinc-400 mb-3">Vídeo do evento</p>
              {ytId ? (
                <div className="aspect-video w-full max-w-2xl">
                  <iframe
                    src={`https://www.youtube.com/embed/${ytId}`}
                    title={`Vídeo de ${event.title}`}
                    className="w-full h-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              ) : (
                <video
                  src={event.videoUrl}
                  controls
                  playsInline
                  className="w-full max-w-2xl bg-black"
                />
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
