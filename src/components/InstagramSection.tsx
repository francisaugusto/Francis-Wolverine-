import { useState } from 'react';
import {
  ExternalLink,
  Instagram,
  Play,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { InstagramPostItem, SiteSettings } from '../types';
import { getInstagramEmbedUrl } from '../lib/mediaUtils';
import { ResilientImage } from './ResilientImage';

interface InstagramSectionProps {
  settings: SiteSettings;
  posts: InstagramPostItem[];
  apiConfigured: boolean;
  syncing: boolean;
  syncMessage: string;
  isAdmin: boolean;
  onSyncApi: () => void;
  onOpenInstagramManager: () => void;
  onDeleteLinkedPost: (id: string) => void;
}

export function InstagramSection({
  settings,
  posts,
  apiConfigured,
  syncing,
  syncMessage,
  isAdmin,
  onSyncApi,
  onOpenInstagramManager,
  onDeleteLinkedPost,
}: InstagramSectionProps) {
  const [expandedEmbedId, setExpandedEmbedId] = useState<string | null>(null);

  const handleDisplay = settings.instagramHandle.startsWith('@')
    ? settings.instagramHandle
    : `@${settings.instagramHandle}`;

  return (
    <section
      id="instagram"
      className="border-t border-zinc-800/80 bg-[#0a0a0d] py-20 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Profile Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 pb-10 border-b border-zinc-800/80 mb-10">
          <div className="max-w-2xl">
            <p className="text-xs text-zinc-400 mb-2 flex items-center gap-2">
              <Instagram className="w-3.5 h-3.5 text-red-500" aria-hidden="true" />
              <span>Integração Instagram · {handleDisplay}</span>
            </p>
            <h2
              className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-white mb-3"
              style={{ textWrap: 'balance' }}
            >
              Últimas postagens direto do feed
            </h2>
            <p className="text-sm sm:text-base text-zinc-400 leading-relaxed">
              {apiConfigured
                ? 'Sincronização automática ativa pela API oficial do Instagram. Atualize a qualquer momento para buscar as fotos e Reels mais recentes.'
                : 'Acompanhe as postagens vinculadas do perfil ou clique em Vincular post para incorporar publicações e Reels diretamente do Instagram.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onSyncApi}
              disabled={syncing}
              className="inline-flex items-center gap-2 px-4 py-2.5 border border-zinc-700 hover:border-red-600 text-zinc-200 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
            >
              <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
              <span>{syncing ? 'Sincronizando' : 'Atualizar feed'}</span>
            </button>
            {isAdmin && (
              <button
                type="button"
                onClick={onOpenInstagramManager}
                className="inline-flex items-center gap-2 px-4 py-2.5 border border-zinc-700 hover:border-white text-zinc-200 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>Vincular post</span>
              </button>
            )}
            <a
              href={settings.instagramProfileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition-colors whitespace-nowrap"
            >
              <span>Seguir {handleDisplay}</span>
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>
        </div>

        {syncMessage && (
          <div className="mb-8 border border-zinc-800 bg-[#101014] px-4 py-3 text-xs text-zinc-300">
            {syncMessage}
          </div>
        )}

        {/* Feed grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {posts.map((item) => {
            const isLinkedOfficial = item.source === 'linked';
            const embedUrl = isLinkedOfficial ? getInstagramEmbedUrl(item.permalink) : null;
            const showIframe = Boolean(embedUrl && (expandedEmbedId === item.id || !item.thumbnailUrl));

            return (
              <article
                key={item.id}
                className="flex flex-col border border-zinc-800 bg-[#0d0d11] overflow-hidden"
              >
                {showIframe && embedUrl ? (
                  <div className="w-full bg-white flex-1 min-h-[460px]">
                    <iframe
                      src={embedUrl}
                      title={`Instagram ${item.shortcode}`}
                      className="w-full h-[500px] border-0"
                      loading="lazy"
                    />
                  </div>
                ) : (
                  <div className="relative aspect-[4/5] w-full overflow-hidden bg-zinc-950 group">
                    <ResilientImage
                      src={item.thumbnailUrl}
                      alt={item.caption || 'Publicação do Instagram'}
                      fallbackTitle={handleDisplay}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />

                    {(item.mediaType === 'REEL' || item.mediaType === 'VIDEO') && (
                      <div className="absolute top-3 right-3 h-9 w-9 inline-flex items-center justify-center bg-black/75 border border-white/20 text-white">
                        <Play className="w-4 h-4 fill-white" />
                      </div>
                    )}

                    <div className="absolute bottom-0 inset-x-0 p-4">
                      <p className="text-xs text-zinc-300 mb-1.5 tabular-nums">
                        {item.mediaType === 'REEL'
                          ? 'Reel'
                          : item.mediaType === 'CAROUSEL_ALBUM'
                            ? 'Carrossel'
                            : 'Foto'}
                        {item.postedAt ? ` · ${item.postedAt}` : ''}
                      </p>
                      <p className="text-sm text-zinc-100 line-clamp-3 leading-snug">
                        {item.caption || `Confira no Instagram ${handleDisplay}`}
                      </p>
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between gap-2 px-4 py-3 border-t border-zinc-800/80 bg-[#0a0a0e]">
                  <div className="flex items-center gap-3 min-w-0">
                    <a
                      href={item.permalink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-200 hover:text-red-500 transition-colors whitespace-nowrap"
                    >
                      <span>Abrir no Instagram</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                    {embedUrl && item.thumbnailUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedEmbedId((prev) => (prev === item.id ? null : item.id))
                        }
                        className="text-xs text-zinc-400 hover:text-white transition-colors whitespace-nowrap cursor-pointer"
                      >
                        {showIframe ? 'Ver capa' : 'Interagir'}
                      </button>
                    )}
                  </div>
                  {isAdmin && item.source === 'linked' && (
                    <button
                      type="button"
                      onClick={() => onDeleteLinkedPost(item.id)}
                      aria-label="Remover postagem vinculada"
                      className="p-1.5 text-zinc-500 hover:text-red-400 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
