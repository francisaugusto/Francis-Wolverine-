import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  ArrowRight,
  Heart,
  Instagram,
  Play,
  Plus,
  Smartphone,
} from 'lucide-react';
import {
  BlogPost,
  EventArchive,
  InstagramPostItem,
  POST_CATEGORIES,
  PostCategory,
  SiteSettings,
} from './types';
import {
  CLUB_IMAGES,
  DEFAULT_SITE_SETTINGS,
  SAMPLE_EVENTS,
  SAMPLE_INSTAGRAM_POSTS,
  SAMPLE_POSTS,
} from './data/initialContent';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  googleProvider,
  testConnection,
} from './lib/firebase';
import {
  fetchEvents,
  fetchInstagramPosts,
  fetchPosts,
  fetchSiteSettings,
  removeEvent,
  removeInstagramPost,
  removePost,
} from './lib/firestoreService';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header } from './components/Header';
import { ResilientImage } from './components/ResilientImage';
import { PostDetailModal } from './components/PostDetailModal';
import { EventLightbox } from './components/EventLightbox';
import { InstagramSection } from './components/InstagramSection';
import { MobileAccessModal } from './components/MobileAccessModal';
import { AdminStudioModal, AdminTab } from './components/AdminStudioModal';

const LIKES_STORAGE_KEY = 'insanos_mc_liked_posts';

function InsanosBlogApp() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);

  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [events, setEvents] = useState<EventArchive[]>([]);
  const [linkedIgPosts, setLinkedIgPosts] = useState<InstagramPostItem[]>([]);
  const [apiIgPosts, setApiIgPosts] = useState<InstagramPostItem[]>([]);
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [loadingContent, setLoadingContent] = useState(true);

  const [apiConfigured, setApiConfigured] = useState(false);
  const [igSyncing, setIgSyncing] = useState(false);
  const [igSyncMessage, setIgSyncMessage] = useState('');

  const [activeCategory, setActiveCategory] = useState<'Todos' | PostCategory>('Todos');
  const [selectedPost, setSelectedPost] = useState<BlogPost | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<EventArchive | null>(null);
  const [mobileModalOpen, setMobileModalOpen] = useState(false);

  const [adminOpen, setAdminOpen] = useState(false);
  const [adminTab, setAdminTab] = useState<AdminTab>('post');
  const [editingPost, setEditingPost] = useState<BlogPost | null>(null);

  const [toast, setToast] = useState('');
  const [likedIds, setLikedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(LIKES_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  const isAdmin = Boolean(
    user &&
      user.emailVerified &&
      user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase(),
  );

  const showToast = useCallback((message: string) => {
    setToast(message);
    setTimeout(() => {
      setToast((prev) => (prev === message ? '' : prev));
    }, 3200);
  }, []);

  const loadAllContent = useCallback(async () => {
    setLoadingContent(true);
    try {
      const [dbPosts, dbEvents, dbIg, dbSettings] = await Promise.allSettled([
        fetchPosts(),
        fetchEvents(),
        fetchInstagramPosts(),
        fetchSiteSettings(),
      ]);
      if (dbPosts.status === 'fulfilled') setPosts(dbPosts.value);
      else console.error('Posts load error:', dbPosts.reason);

      if (dbEvents.status === 'fulfilled') setEvents(dbEvents.value);
      else console.error('Events load error:', dbEvents.reason);

      if (dbIg.status === 'fulfilled') setLinkedIgPosts(dbIg.value);
      else console.error('Instagram load error:', dbIg.reason);

      if (dbSettings.status === 'fulfilled' && dbSettings.value) {
        setSettings(dbSettings.value);
      } else if (dbSettings.status === 'rejected') {
        console.error('Settings load error:', dbSettings.reason);
      }
    } finally {
      setLoadingContent(false);
    }
  }, []);

  const fetchInstagramFromApi = useCallback(async (manual = false) => {
    if (manual) {
      setIgSyncing(true);
      setIgSyncMessage('');
    }
    try {
      const res = await fetch('/api/instagram/feed');
      const data = (await res.json()) as {
        connected?: boolean;
        reason?: string;
        posts?: InstagramPostItem[];
      };

      if (data.connected && Array.isArray(data.posts)) {
        setApiConfigured(true);
        setApiIgPosts(data.posts.map((p) => ({ ...p, source: 'api' as const })));
        if (manual) {
          setIgSyncMessage(
            data.posts.length > 0
              ? `${data.posts.length} postagens recentes sincronizadas do Instagram.`
              : 'Conectado ao Instagram, mas nenhuma postagem foi retornada.',
          );
        }
      } else {
        setApiConfigured(false);
        if (manual) {
          setIgSyncMessage(
            data.reason === 'missing_token'
              ? 'Adicione INSTAGRAM_ACCESS_TOKEN em Settings > Secrets para sincronizar automaticamente, ou vincule posts manualmente pelo painel.'
              : 'Não foi possível consultar a API do Instagram agora. Verifique o token configurado.',
          );
        }
      }
    } catch {
      if (manual) {
        setIgSyncMessage('Erro de conexão ao consultar o feed do Instagram.');
      }
    } finally {
      if (manual) setIgSyncing(false);
    }
  }, []);

  useEffect(() => {
    void testConnection();
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (!authReady) return;
    void loadAllContent();
    void fetchInstagramFromApi(false);
  }, [authReady, loadAllContent, fetchInstagramFromApi]);

  useEffect(() => {
    if (!apiConfigured) return;
    const onFocus = () => void fetchInstagramFromApi(false);
    window.addEventListener('focus', onFocus);
    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void fetchInstagramFromApi(false);
      }
    }, 120000);
    return () => {
      window.removeEventListener('focus', onFocus);
      window.clearInterval(interval);
    };
  }, [apiConfigured, fetchInstagramFromApi]);

  const displayedPosts = posts.length > 0 ? posts : SAMPLE_POSTS;
  const displayedEvents = events.length > 0 ? events : SAMPLE_EVENTS;
  const displayedInstagram = useMemo(() => {
    const merged = [...apiIgPosts, ...linkedIgPosts];
    return merged.length > 0 ? merged : SAMPLE_INSTAGRAM_POSTS;
  }, [apiIgPosts, linkedIgPosts]);

  const hasRealData = posts.length > 0 || events.length > 0;

  const filteredPosts = useMemo(() => {
    if (activeCategory === 'Todos') return displayedPosts;
    return displayedPosts.filter((p) => p.category === activeCategory);
  }, [displayedPosts, activeCategory]);

  const totalKm = useMemo(() => {
    const fromEvents = displayedEvents.reduce((acc, e) => acc + (e.distanceKm || 0), 0);
    return fromEvents || displayedPosts.reduce((acc, p) => acc + (p.distanceKm || 0), 0);
  }, [displayedEvents, displayedPosts]);

  const handleSignIn = async () => {
    setAuthLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
      showToast('Sessão iniciada com sucesso.');
    } catch {
      showToast('Login cancelado ou bloqueado pelo navegador.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setAdminOpen(false);
    showToast('Você saiu da sua conta.');
  };

  const handleToggleLike = (id: string) => {
    setLikedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      try {
        localStorage.setItem(LIKES_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
  };

  const handleDeletePost = async (id: string) => {
    try {
      await removePost(id);
      setSelectedPost(null);
      await loadAllContent();
      showToast('Publicação removida.');
    } catch {
      showToast('Não foi possível excluir esta publicação.');
    }
  };

  const handleDeleteEvent = async (id: string) => {
    try {
      await removeEvent(id);
      setSelectedEvent(null);
      await loadAllContent();
      showToast('Evento removido da galeria.');
    } catch {
      showToast('Não foi possível excluir este evento.');
    }
  };

  const handleDeleteLinkedIg = async (id: string) => {
    try {
      await removeInstagramPost(id);
      await loadAllContent();
      showToast('Postagem do Instagram removida.');
    } catch {
      showToast('Não foi possível remover a postagem.');
    }
  };

  const openAdminWithTab = (nextTab: AdminTab) => {
    setEditingPost(null);
    setAdminTab(nextTab);
    setAdminOpen(true);
  };

  return (
    <div id="topo" className="min-h-screen bg-[#070709] text-zinc-100 flex flex-col">
      <Header
        brandTitle={settings.blogTitle}
        user={user}
        isAdmin={isAdmin}
        authLoading={authLoading}
        onSignIn={handleSignIn}
        onOpenAdmin={() => openAdminWithTab('post')}
        onOpenMobileModal={() => setMobileModalOpen(true)}
      />

      <main className="flex-1">
        {/* Hero Split */}
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-10 pb-12 lg:pt-14 lg:pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            {/* Left typographic column */}
            <div className="lg:col-span-5 flex flex-col justify-between py-2">
              <div>
                <p className="text-xs text-zinc-400 tracking-wide mb-5">
                  {settings.commandName} · Irmandade · Respeito · Honra
                </p>
                <h1
                  className="font-display text-5xl sm:text-6xl font-bold tracking-tight text-white leading-[0.98] mb-6"
                  style={{ textWrap: 'balance' }}
                >
                  A estrada escrita em preto, vermelho e lealdade.
                </h1>
                <p className="text-base text-zinc-300 leading-relaxed max-w-md mb-8">
                  {settings.bio}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-5">
                <a
                  href="#diario"
                  className="inline-flex items-center gap-2 px-6 py-3 bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition-colors whitespace-nowrap"
                >
                  <span>Explorar o diário</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
                <a
                  href="#instagram"
                  className="inline-flex items-center gap-2 text-sm font-medium text-zinc-300 hover:text-white underline underline-offset-8 decoration-zinc-700 hover:decoration-red-600 transition-colors whitespace-nowrap"
                >
                  <Instagram className="w-4 h-4 text-red-500" />
                  <span>Ver Instagram</span>
                </a>
              </div>
            </div>

            {/* Right full-height documentary photograph */}
            <div className="lg:col-span-7 relative min-h-[300px] sm:min-h-[420px] overflow-hidden border border-zinc-800/80 bg-zinc-950">
              <ResilientImage
                src={CLUB_IMAGES.heroPack}
                alt="Comboio de motocicletas custom rodando na rodovia ao entardecer"
                fallbackTitle={settings.blogTitle}
                loading="eager"
                className="w-full h-full lg:h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/15" />
              <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between gap-4 text-xs text-zinc-200">
                <span>Registro destacado · {settings.memberName}</span>
                <span className="font-mono tabular-nums text-zinc-300">Estrada · 2026</span>
              </div>
            </div>
          </div>

          {/* 4-Column full-width KPI strip below hero split */}
          <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 border-t border-b border-zinc-800/90">
            <div className="py-6 pr-4 border-b lg:border-b-0 border-r border-zinc-800/80">
              <p className="font-display text-3xl sm:text-4xl font-bold text-white tabular-nums">
                {totalKm.toLocaleString('pt-BR')} km
              </p>
              <p className="text-xs text-zinc-400 mt-1">Estrada registrada</p>
            </div>
            <div className="py-6 pl-4 lg:pl-6 pr-4 border-b lg:border-b-0 lg:border-r border-zinc-800/80">
              <p className="font-display text-3xl sm:text-4xl font-bold text-white tabular-nums">
                {displayedPosts.length}
              </p>
              <p className="text-xs text-zinc-400 mt-1">Publicações no diário</p>
            </div>
            <div className="py-6 pr-4 border-r border-zinc-800/80 lg:pl-6">
              <p className="font-display text-3xl sm:text-4xl font-bold text-white tabular-nums">
                {displayedEvents.length}
              </p>
              <p className="text-xs text-zinc-400 mt-1">Eventos passados</p>
            </div>
            <div className="py-6 pl-4 lg:pl-6">
              <p className="font-display text-3xl sm:text-4xl font-bold text-white tabular-nums">
                {displayedInstagram.length}
              </p>
              <p className="text-xs text-zinc-400 mt-1">Destaques no Instagram</p>
            </div>
          </div>
        </section>

        {/* Subtle editorial marquee divider */}
        <div
          aria-hidden="true"
          className="overflow-hidden border-y border-zinc-800/70 bg-[#0b0b0e] py-3 select-none"
        >
          <div className="animate-marquee text-xs tracking-[0.22em] text-zinc-500">
            {Array.from({ length: 2 }).map((_, dup) => (
              <span key={dup} className="whitespace-nowrap pr-8">
                Irmandade · Respeito · Honra · Igualdade · Diário de estrada · Fotos e vídeos · Garagem · Ação social · {settings.blogTitle} ·{' '}
              </span>
            ))}
          </div>
        </div>

        {/* Blog / Diário de Estrada Bento Grid */}
        <section id="diario" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-20 sm:py-24">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
            <div>
              <p className="text-xs text-zinc-400 mb-2">Fotos, vídeos e relatos</p>
              <h2
                className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-white"
                style={{ textWrap: 'balance' }}
              >
                Diário de estrada
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {/* Interactive category filter controls */}
              <div className="flex items-center gap-1 p-1 bg-[#101014] border border-zinc-800 overflow-x-auto max-w-full">
                {(['Todos', ...POST_CATEGORIES] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setActiveCategory(cat)}
                    className={`px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      activeCategory === cat
                        ? 'bg-red-600 text-white'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              {isAdmin && (
                <button
                  type="button"
                  onClick={() => openAdminWithTab('post')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 border border-zinc-700 hover:border-red-600 text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Nova postagem</span>
                </button>
              )}
            </div>
          </div>

          {loadingContent && posts.length === 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="aspect-[4/3] border border-zinc-800 bg-zinc-900/60 animate-pulse"
                />
              ))}
            </div>
          ) : filteredPosts.length === 0 ? (
            <div className="border border-zinc-800 bg-[#0d0d11] p-12 text-center">
              <p className="text-sm text-zinc-400 mb-4">
                Nenhuma publicação encontrada na categoria {activeCategory}.
              </p>
              <button
                type="button"
                onClick={() => setActiveCategory('Todos')}
                className="px-4 py-2 border border-zinc-700 text-xs font-semibold text-white hover:border-red-600 cursor-pointer"
              >
                Ver todas as publicações
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredPosts.map((post, idx) => {
                const isHeroCard = idx === 0 && filteredPosts.length > 2;
                const hasVideo = post.mediaItems.some(
                  (m) => m.type === 'video' || m.type === 'youtube',
                );
                const isLiked = likedIds.includes(post.id);

                return (
                  <article
                    key={post.id}
                    className={`group flex flex-col border border-zinc-800 bg-[#0d0d11] overflow-hidden cursor-pointer transition-colors hover:border-zinc-600 ${
                      isHeroCard ? 'md:col-span-2 lg:row-span-2' : ''
                    }`}
                    onClick={() => setSelectedPost(post)}
                  >
                    <div
                      className={`relative w-full overflow-hidden bg-zinc-950 ${
                        isHeroCard ? 'aspect-[16/10] lg:aspect-auto lg:flex-1 lg:min-h-[380px]' : 'aspect-[4/3]'
                      }`}
                    >
                      <ResilientImage
                        src={post.coverUrl}
                        alt={post.title}
                        fallbackTitle={post.title}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />
                      {hasVideo && (
                        <div className="absolute top-3 right-3 h-9 w-9 inline-flex items-center justify-center bg-black/75 border border-white/20 text-white">
                          <Play className="w-4 h-4 fill-white" />
                        </div>
                      )}
                    </div>

                    <div className="p-5 sm:p-6 flex flex-col justify-between gap-4">
                      <div>
                        <p className="text-xs text-zinc-400 mb-2">
                          <span>{post.category}</span>
                          <span aria-hidden="true"> · </span>
                          <span className="tabular-nums">{post.eventDate}</span>
                          {post.distanceKm ? (
                            <>
                              <span aria-hidden="true"> · </span>
                              <span className="font-mono tabular-nums">{post.distanceKm} km</span>
                            </>
                          ) : null}
                        </p>
                        <h3
                          className={`font-display font-bold tracking-tight text-white group-hover:text-red-500 transition-colors leading-tight mb-2 ${
                            isHeroCard ? 'text-3xl sm:text-4xl' : 'text-2xl'
                          }`}
                          style={{ textWrap: 'balance' }}
                        >
                          {post.title}
                        </h3>
                        <p className="text-sm text-zinc-400 leading-relaxed line-clamp-2">
                          {post.summary}
                        </p>
                      </div>

                      <div className="flex items-center justify-between gap-4 pt-3 border-t border-zinc-800/80 text-xs text-zinc-400">
                        <span className="truncate">{post.location}</span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggleLike(post.id);
                          }}
                          aria-label={isLiked ? 'Descurtir publicação' : 'Curtir publicação'}
                          className="inline-flex items-center gap-1.5 text-zinc-300 hover:text-red-500 transition-colors cursor-pointer shrink-0"
                        >
                          <Heart
                            className={`w-4 h-4 ${isLiked ? 'fill-red-500 text-red-500' : ''}`}
                          />
                          <span>{isLiked ? 'Curtido' : 'Curtir'}</span>
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Galeria de Eventos Passados */}
        <section
          id="eventos"
          className="border-t border-zinc-800/80 bg-[#070709] py-20 sm:py-24"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-10">
              <div>
                <p className="text-xs text-zinc-400 mb-2">Memória do motoclube</p>
                <h2
                  className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-white"
                  style={{ textWrap: 'balance' }}
                >
                  Galeria de eventos passados
                </h2>
              </div>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => openAdminWithTab('event')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 border border-zinc-700 hover:border-red-600 text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Adicionar evento</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {displayedEvents.map((evt) => {
                const count = Array.from(
                  new Set([evt.coverUrl, ...evt.galleryUrls].filter(Boolean)),
                ).length;

                return (
                  <button
                    key={evt.id}
                    type="button"
                    onClick={() => setSelectedEvent(evt)}
                    className="group relative aspect-[16/10] w-full overflow-hidden border border-zinc-800 bg-zinc-950 text-left cursor-pointer focus-visible:outline-red-600"
                  >
                    <ResilientImage
                      src={evt.coverUrl}
                      alt={evt.title}
                      fallbackTitle={evt.title}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-transparent" />
                    <div className="absolute bottom-0 inset-x-0 p-6">
                      <p className="text-xs text-zinc-300 mb-1.5 tabular-nums">
                        {evt.dateLabel} · {evt.location} · {evt.participants} motos
                      </p>
                      <h3 className="font-display text-2xl sm:text-3xl font-bold text-white group-hover:text-red-500 transition-colors leading-tight mb-2">
                        {evt.title}
                      </h3>
                      <p className="text-xs text-zinc-300 flex items-center gap-3 tabular-nums">
                        <span>{count} {count === 1 ? 'registro' : 'registros'}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono">{evt.distanceKm} km</span>
                        {evt.videoUrl && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>Inclui vídeo</span>
                          </>
                        )}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Instagram Integration Section */}
        <InstagramSection
          settings={settings}
          posts={displayedInstagram}
          apiConfigured={apiConfigured}
          syncing={igSyncing}
          syncMessage={igSyncMessage}
          isAdmin={isAdmin}
          onSyncApi={() => void fetchInstagramFromApi(true)}
          onOpenInstagramManager={() => openAdminWithTab('instagram')}
          onDeleteLinkedPost={(id) => void handleDeleteLinkedIg(id)}
        />

        {/* Mobile & Web Direct Access Band */}
        <section className="border-t border-zinc-800/80 bg-[#070709] py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center border border-zinc-800 bg-[#0e0e12] p-8 sm:p-12">
              <div className="lg:col-span-8">
                <p className="text-xs text-zinc-400 mb-2 flex items-center gap-2">
                  <Smartphone className="w-3.5 h-3.5 text-red-500" aria-hidden="true" />
                  <span>Web e mobile</span>
                </p>
                <h2
                  className="font-display text-3xl sm:text-4xl font-bold text-white mb-3"
                  style={{ textWrap: 'balance' }}
                >
                  Leve o diário no bolso e compartilhe com os irmãos
                </h2>
                <p className="text-sm sm:text-base text-zinc-400 max-w-2xl leading-relaxed">
                  Abra o link direto no navegador do celular ou escaneie o QR Code para publicar fotos e vídeos logo depois da viagem.
                </p>
              </div>
              <div className="lg:col-span-4 flex lg:justify-end">
                <button
                  type="button"
                  onClick={() => setMobileModalOpen(true)}
                  className="inline-flex items-center gap-2 px-6 py-3.5 bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
                >
                  <span>Abrir link e QR Code</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-zinc-800/80 bg-[#050507] py-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-zinc-500">
          <div className="flex items-center gap-3">
            <span className="font-display text-base font-bold tracking-wider text-zinc-200">
              {settings.blogTitle}
            </span>
            <span aria-hidden="true">·</span>
            <span>{settings.memberName}</span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <a href="#diario" className="hover:text-zinc-200 transition-colors">
              Diário
            </a>
            <a href="#eventos" className="hover:text-zinc-200 transition-colors">
              Eventos
            </a>
            <a
              href={settings.instagramProfileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-zinc-200 transition-colors"
            >
              Instagram
            </a>
            <button
              type="button"
              onClick={() => setMobileModalOpen(true)}
              className="hover:text-zinc-200 transition-colors cursor-pointer"
            >
              Acesso mobile
            </button>
          </div>
        </div>
      </footer>

      {/* Modals */}
      <PostDetailModal
        post={selectedPost}
        isAdmin={isAdmin}
        liked={selectedPost ? likedIds.includes(selectedPost.id) : false}
        onToggleLike={handleToggleLike}
        onClose={() => setSelectedPost(null)}
        onEdit={(post) => {
          setSelectedPost(null);
          setEditingPost(post);
          setAdminTab('post');
          setAdminOpen(true);
        }}
        onDelete={(id) => void handleDeletePost(id)}
      />

      <EventLightbox
        event={selectedEvent}
        isAdmin={isAdmin}
        onClose={() => setSelectedEvent(null)}
        onDelete={(id) => void handleDeleteEvent(id)}
      />

      <MobileAccessModal
        open={mobileModalOpen}
        blogTitle={settings.blogTitle}
        onClose={() => setMobileModalOpen(false)}
      />

      <AdminStudioModal
        open={adminOpen}
        initialTab={adminTab}
        editingPost={editingPost}
        user={user}
        isAdmin={isAdmin}
        settings={settings}
        hasRealData={hasRealData}
        onClose={() => {
          setAdminOpen(false);
          setEditingPost(null);
        }}
        onSignOut={() => void handleSignOut()}
        onSuccess={async (msg, focusCategory) => {
          await loadAllContent();
          if (focusCategory) {
            setActiveCategory(focusCategory);
            document.getElementById('diario')?.scrollIntoView({ behavior: 'smooth' });
          }
          showToast(msg);
        }}
      />

      {/* Toast notification */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 border border-zinc-700 bg-[#101015] px-5 py-3 text-xs font-medium text-zinc-100 shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <InsanosBlogApp />
    </ErrorBoundary>
  );
}
