import { ChangeEvent, FormEvent, useEffect, useState } from 'react';
import {
  Database,
  Instagram,
  LogOut,
  Play,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { User } from 'firebase/auth';
import {
  BlogPost,
  MediaItem,
  POST_CATEGORIES,
  PostCategory,
  SCHEMA_LIMITS,
  SiteSettings,
} from '../types';
import {
  detectMediaType,
  extractInstagramShortcode,
  slugify,
  uploadMediaFile,
} from '../lib/mediaUtils';
import {
  addInstagramPost,
  createEvent,
  createPost,
  saveSiteSettings,
  seedInitialContent,
  updatePost,
} from '../lib/firestoreService';

export type AdminTab = 'post' | 'event' | 'instagram';

interface AdminStudioModalProps {
  open: boolean;
  initialTab: AdminTab;
  editingPost: BlogPost | null;
  user: User | null;
  isAdmin: boolean;
  settings: SiteSettings;
  hasRealData: boolean;
  onClose: () => void;
  onSignOut: () => void;
  onSuccess: (message: string, focusCategory?: 'Todos' | PostCategory) => Promise<void> | void;
}

export function AdminStudioModal({
  open,
  initialTab,
  editingPost,
  user,
  isAdmin,
  settings,
  hasRealData,
  onClose,
  onSignOut,
  onSuccess,
}: AdminStudioModalProps) {
  const [tab, setTab] = useState<AdminTab>(initialTab);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState('');
  const [feedback, setFeedback] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Post form state
  const [postTitle, setPostTitle] = useState('');
  const [postCategory, setPostCategory] = useState<PostCategory>('Bate e Volta');
  const [postLocation, setPostLocation] = useState('');
  const [postDistance, setPostDistance] = useState('');
  const [postDate, setPostDate] = useState(
    new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' }),
  );
  const [postSummary, setPostSummary] = useState('');
  const [postContent, setPostContent] = useState('');
  const [postCoverUrl, setPostCoverUrl] = useState('');
  const [postFeatured, setPostFeatured] = useState(false);
  const [mediaItems, setMediaItems] = useState<MediaItem[]>([]);
  const [newMediaUrl, setNewMediaUrl] = useState('');
  const [newMediaCaption, setNewMediaCaption] = useState('');

  // Event form state
  const [evtTitle, setEvtTitle] = useState('');
  const [evtDate, setEvtDate] = useState('');
  const [evtLocation, setEvtLocation] = useState('');
  const [evtCommand, setEvtCommand] = useState('Comando Regional');
  const [evtDistance, setEvtDistance] = useState('');
  const [evtParticipants, setEvtParticipants] = useState('');
  const [evtDescription, setEvtDescription] = useState('');
  const [evtCoverUrl, setEvtCoverUrl] = useState('');
  const [evtVideoUrl, setEvtVideoUrl] = useState('');
  const [evtGalleryUrls, setEvtGalleryUrls] = useState<string[]>([]);
  const [newGalleryUrl, setNewGalleryUrl] = useState('');

  // Instagram & Settings state
  const [igUrl, setIgUrl] = useState('');
  const [igCaption, setIgCaption] = useState('');
  const [igThumb, setIgThumb] = useState('');
  const [igType, setIgType] = useState<'IMAGE' | 'REEL' | 'CAROUSEL_ALBUM'>('IMAGE');
  const [formSettings, setFormSettings] = useState<SiteSettings>(settings);

  useEffect(() => {
    if (!open) return;
    setTab(editingPost ? 'post' : initialTab);
    setFeedback('');
    setErrorMsg('');
    setUploadProgress('');
    setFormSettings(settings);

    if (editingPost) {
      setPostTitle(editingPost.title);
      setPostCategory(editingPost.category);
      setPostLocation(editingPost.location);
      setPostDistance(editingPost.distanceKm ? String(editingPost.distanceKm) : '');
      setPostDate(editingPost.eventDate);
      setPostSummary(editingPost.summary);
      setPostContent(editingPost.content);
      setPostCoverUrl(editingPost.coverUrl);
      setPostFeatured(editingPost.featured);
      setMediaItems(editingPost.mediaItems || []);
    } else {
      setPostTitle('');
      setPostCategory('Bate e Volta');
      setPostLocation('');
      setPostDistance('');
      setPostSummary('');
      setPostContent('');
      setPostCoverUrl('');
      setPostFeatured(false);
      setMediaItems([]);
    }
  }, [open, initialTab, editingPost, settings]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open || !user) return null;

  const handleMultiUpload = async (
    e: ChangeEvent<HTMLInputElement>,
    maxRemaining: number,
    onBatchUploaded: (results: Array<{ url: string; isVideo: boolean }>) => void,
  ) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;
    const selected = Array.from(fileList).slice(0, Math.max(1, maxRemaining));
    const skipped = fileList.length - selected.length;

    setErrorMsg('');
    setFeedback('');
    setUploading(true);

    const results: Array<{ url: string; isVideo: boolean }> = [];
    const failures: string[] = [];

    try {
      for (let i = 0; i < selected.length; i += 1) {
        const file = selected[i];
        setUploadProgress(`Enviando ${i + 1} de ${selected.length}...`);
        try {
          const url = await uploadMediaFile(file);
          results.push({ url, isVideo: file.type.startsWith('video/') });
        } catch (err) {
          failures.push(
            `${file.name}: ${err instanceof Error ? err.message : 'erro no envio'}`,
          );
        }
      }

      if (results.length > 0) {
        onBatchUploaded(results);
        setFeedback(
          results.length === 1
            ? '1 arquivo enviado com sucesso.'
            : `${results.length} arquivos enviados com sucesso.${skipped > 0 ? ` (${skipped} excederam o limite.)` : ''}`,
        );
      }

      if (failures.length > 0) {
        setErrorMsg(`Alguns arquivos falharam: ${failures.join(' · ')}`);
      }
    } finally {
      setUploading(false);
      setUploadProgress('');
      e.target.value = '';
    }
  };

  const handleAddMediaUrl = () => {
    const trimmed = newMediaUrl.trim();
    if (!trimmed) return;
    if (mediaItems.length >= SCHEMA_LIMITS.MEDIA_ITEMS_MAX) {
      setErrorMsg(`Limite máximo de ${SCHEMA_LIMITS.MEDIA_ITEMS_MAX} mídias por publicação.`);
      return;
    }
    const detected = detectMediaType(trimmed);
    setMediaItems((prev) => [
      ...prev,
      { type: detected, url: trimmed, caption: newMediaCaption.trim() },
    ]);
    if (!postCoverUrl.trim() && detected === 'image') {
      setPostCoverUrl(trimmed);
    }
    setNewMediaUrl('');
    setNewMediaCaption('');
    setErrorMsg('');
  };

  const handlePostSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;
    setErrorMsg('');
    setFeedback('');

    const cleanTitle = postTitle.trim();
    const cleanContent = postContent.trim();
    const firstImage = mediaItems.find((m) => m.type === 'image')?.url || '';
    const resolvedCover = postCoverUrl.trim() || firstImage;
    const cleanSummary =
      postSummary.trim() ||
      cleanContent.replace(/\s+/g, ' ').slice(0, 180) ||
      cleanTitle;

    if (cleanTitle.length < 2) {
      setErrorMsg('Digite um título com pelo menos 2 caracteres.');
      return;
    }
    if (cleanContent.length < 2) {
      setErrorMsg('Escreva o texto/relato da publicação.');
      return;
    }
    if (!resolvedCover) {
      setErrorMsg('Envie pelo menos uma foto ou cole o link da foto de capa.');
      return;
    }

    setBusy(true);
    try {
      const payload = {
        title: cleanTitle,
        slug: editingPost ? editingPost.slug : slugify(cleanTitle),
        category: postCategory,
        summary: cleanSummary,
        content: cleanContent,
        coverUrl: resolvedCover,
        mediaItems,
        location: postLocation.trim() || 'Brasil',
        distanceKm: postDistance ? Number(postDistance) : undefined,
        eventDate: postDate.trim() || new Date().toLocaleDateString('pt-BR'),
        featured: postFeatured,
      };

      if (editingPost && !editingPost.isSample) {
        await updatePost(editingPost.id, payload);
        await onSuccess(`Publicação atualizada em "${postCategory}".`, postCategory);
      } else {
        await createPost(payload, user.uid, settings.memberName || user.displayName || 'Integrante');
        await onSuccess(`Publicado em "${postCategory}".`, postCategory);
      }
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Não foi possível salvar a publicação.');
    } finally {
      setBusy(false);
    }
  };

  const handleEventSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;
    setErrorMsg('');
    const resolvedCover = evtCoverUrl.trim() || evtGalleryUrls[0] || '';
    if (!evtTitle.trim() || !evtDate.trim() || !evtLocation.trim() || !resolvedCover) {
      setErrorMsg('Preencha título, data, local e envie pelo menos uma foto do evento.');
      return;
    }

    setBusy(true);
    try {
      await createEvent(
        {
          title: evtTitle,
          dateLabel: evtDate,
          location: evtLocation,
          command: evtCommand || 'Regional',
          description: evtDescription || evtTitle,
          coverUrl: resolvedCover,
          distanceKm: Number(evtDistance) || 0,
          participants: Number(evtParticipants) || 0,
          galleryUrls: evtGalleryUrls,
          videoUrl: evtVideoUrl,
        },
        user.uid,
      );
      setEvtTitle('');
      setEvtDate('');
      setEvtLocation('');
      setEvtDistance('');
      setEvtParticipants('');
      setEvtDescription('');
      setEvtCoverUrl('');
      setEvtVideoUrl('');
      setEvtGalleryUrls([]);
      await onSuccess('Evento adicionado à galeria.');
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Não foi possível salvar o evento.');
    } finally {
      setBusy(false);
    }
  };

  const handleAddIgLink = async (e: FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;
    setErrorMsg('');
    const parsed = extractInstagramShortcode(igUrl);
    if (!parsed) {
      setErrorMsg('Cole um link válido de post ou reel (ex: https://www.instagram.com/p/...).');
      return;
    }

    setBusy(true);
    try {
      await addInstagramPost(
        {
          permalink: parsed.permalink,
          shortcode: parsed.shortcode,
          mediaType: parsed.mediaKind === 'reel' ? 'REEL' : igType,
          caption: igCaption,
          thumbnailUrl: igThumb,
          postedAt: new Date().toLocaleDateString('pt-BR'),
        },
        user.uid,
      );
      setIgUrl('');
      setIgCaption('');
      setIgThumb('');
      setFeedback('Publicação do Instagram vinculada ao feed.');
      await onSuccess('Publicação do Instagram adicionada.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Não foi possível vincular a postagem.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;
    setErrorMsg('');
    setBusy(true);
    try {
      await saveSiteSettings(formSettings, user.uid);
      setFeedback('Perfil e Instagram atualizados.');
      await onSuccess('Configurações salvas.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Não foi possível salvar o perfil.');
    } finally {
      setBusy(false);
    }
  };

  const handleSeed = async () => {
    if (!isAdmin) return;
    setBusy(true);
    setErrorMsg('');
    try {
      await seedInitialContent(user.uid, settings.memberName || user.displayName || 'Integrante');
      await onSuccess('Publicações e eventos iniciais gravados no banco de dados.', 'Todos');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Falha ao importar registros iniciais.');
    } finally {
      setBusy(false);
    }
  };

  const remainingPostMedia = Math.max(0, SCHEMA_LIMITS.MEDIA_ITEMS_MAX - mediaItems.length);
  const remainingEventGallery = Math.max(0, SCHEMA_LIMITS.GALLERY_MAX - evtGalleryUrls.length);

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-black/85 backdrop-blur-sm p-4 sm:p-6 flex items-start justify-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="studio-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl border border-zinc-800 bg-[#0d0d11] my-6"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar */}
        <div className="flex items-center justify-between gap-4 border-b border-zinc-800 px-6 py-4">
          <div className="min-w-0">
            <h2
              id="studio-modal-title"
              className="font-display text-2xl font-semibold text-white truncate"
            >
              {isAdmin ? 'Painel de publicação' : 'Conta conectada'}
            </h2>
            <p className="text-xs text-zinc-400 truncate mt-0.5">{user.email}</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-1.5 px-3 py-2 border border-zinc-700 hover:border-zinc-500 text-xs font-medium text-zinc-300 transition-colors cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sair</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar painel"
              className="h-9 w-9 inline-flex items-center justify-center border border-zinc-800 text-zinc-300 hover:text-white hover:border-red-600 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {!isAdmin ? (
          <div className="p-8 text-center">
            <p className="text-base text-zinc-200 mb-2">
              Você está conectado como visitante ({user.email}).
            </p>
            <p className="text-sm text-zinc-400 max-w-md mx-auto">
              Apenas o administrador autorizado pode criar, editar ou remover publicações, eventos e vínculos do Instagram.
            </p>
          </div>
        ) : (
          <div className="p-6">
            {/* Segmented tabs */}
            <div className="flex items-center gap-1 p-1 bg-[#070709] border border-zinc-800 mb-6 overflow-x-auto">
              <button
                type="button"
                onClick={() => setTab('post')}
                className={`px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  tab === 'post' ? 'bg-red-600 text-white' : 'text-zinc-400 hover:text-white'
                }`}
              >
                {editingPost ? 'Editar postagem' : 'Nova postagem'}
              </button>
              <button
                type="button"
                onClick={() => setTab('event')}
                className={`px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  tab === 'event' ? 'bg-red-600 text-white' : 'text-zinc-400 hover:text-white'
                }`}
              >
                Novo evento
              </button>
              <button
                type="button"
                onClick={() => setTab('instagram')}
                className={`px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  tab === 'instagram' ? 'bg-red-600 text-white' : 'text-zinc-400 hover:text-white'
                }`}
              >
                Instagram e perfil
              </button>
            </div>

            {!hasRealData && (
              <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-zinc-800 bg-[#070709] p-4">
                <div className="text-xs text-zinc-300 leading-relaxed">
                  <span className="font-semibold text-white">Banco de dados pronto.</span>{' '}
                  Os exemplos exibidos na página podem ser importados para sua conta com um clique para você editar ou apagar quando quiser.
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleSeed}
                  className="inline-flex items-center gap-2 px-4 py-2 border border-red-600/80 text-red-400 hover:bg-red-600 hover:text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Database className="w-3.5 h-3.5" />
                  <span>Importar exemplos</span>
                </button>
              </div>
            )}

            {errorMsg && (
              <div className="mb-5 border border-red-900 bg-red-950/40 px-4 py-3 text-xs text-red-200">
                {errorMsg}
              </div>
            )}
            {(uploadProgress || feedback) && (
              <div className="mb-5 border border-zinc-700 bg-zinc-900 px-4 py-3 text-xs text-zinc-200">
                {uploadProgress || feedback}
              </div>
            )}

            {/* Tab 1: Post */}
            {tab === 'post' && (
              <form onSubmit={handlePostSubmit} className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="block sm:col-span-2">
                    <span className="text-xs text-zinc-400 block mb-1.5">Título</span>
                    <input
                      type="text"
                      required
                      maxLength={SCHEMA_LIMITS.TITLE_MAX}
                      value={postTitle}
                      onChange={(e) => setPostTitle(e.target.value)}
                      placeholder="Ex: Bate e volta de domingo pela serra"
                      className="w-full bg-[#070709] border border-zinc-800 px-3.5 py-2.5 text-sm text-white focus:border-red-600 focus:outline-none"
                    />
                  </label>

                  <label className="block">
                    <span className="text-xs text-zinc-400 block mb-1.5">Categoria</span>
                    <select
                      value={postCategory}
                      onChange={(e) => setPostCategory(e.target.value as PostCategory)}
                      className="w-full bg-[#070709] border border-zinc-800 px-3.5 py-2.5 text-sm text-white focus:border-red-600 focus:outline-none"
                    >
                      {POST_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block">
                    <span className="text-xs text-zinc-400 block mb-1.5">Data do rolê</span>
                    <input
                      type="text"
                      maxLength={SCHEMA_LIMITS.EVENT_DATE_MAX}
                      value={postDate}
                      onChange={(e) => setPostDate(e.target.value)}
                      placeholder="Ex: 20 Dez 2026"
                      className="w-full bg-[#070709] border border-zinc-800 px-3.5 py-2.5 text-sm text-white focus:border-red-600 focus:outline-none"
                    />
                  </label>

                  <label className="block">
                    <span className="text-xs text-zinc-400 block mb-1.5">Local / Rota</span>
                    <input
                      type="text"
                      maxLength={SCHEMA_LIMITS.LOCATION_MAX}
                      value={postLocation}
                      onChange={(e) => setPostLocation(e.target.value)}
                      placeholder="Ex: Campos do Jordão, SP"
                      className="w-full bg-[#070709] border border-zinc-800 px-3.5 py-2.5 text-sm text-white focus:border-red-600 focus:outline-none"
                    />
                  </label>

                  <label className="block">
                    <span className="text-xs text-zinc-400 block mb-1.5">Distância (km)</span>
                    <input
                      type="number"
                      min={0}
                      max={50000}
                      value={postDistance}
                      onChange={(e) => setPostDistance(e.target.value)}
                      placeholder="Ex: 340"
                      className="w-full bg-[#070709] border border-zinc-800 px-3.5 py-2.5 text-sm text-white tabular-nums focus:border-red-600 focus:outline-none"
                    />
                  </label>
                </div>

                {/* Multi-photo / video uploader right up front */}
                <div className="border border-zinc-800 bg-[#070709] p-4 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <span className="text-xs font-semibold text-zinc-100 block">
                        Fotos e vídeos ({mediaItems.length}/{SCHEMA_LIMITS.MEDIA_ITEMS_MAX})
                      </span>
                      <span className="text-[11px] text-zinc-400">
                        Selecione várias fotos ou vídeos de uma vez. A primeira imagem vira capa automaticamente se você não escolher outra.
                      </span>
                    </div>
                    <label className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-red-600 hover:bg-red-700 text-xs font-semibold text-white cursor-pointer whitespace-nowrap shrink-0 transition-colors">
                      <Upload className="w-4 h-4" />
                      <span>{uploading ? uploadProgress || 'Enviando...' : 'Selecionar várias'}</span>
                      <input
                        type="file"
                        multiple
                        accept="image/*,video/mp4,video/webm,video/quicktime"
                        className="hidden"
                        disabled={uploading || remainingPostMedia === 0}
                        onChange={(e) =>
                          void handleMultiUpload(e, remainingPostMedia, (results) => {
                            const additions: MediaItem[] = results.map((r) => ({
                              type: r.isVideo ? 'video' : 'image',
                              url: r.url,
                              caption: '',
                            }));
                            setMediaItems((prev) => [...prev, ...additions]);
                            const firstImg = results.find((r) => !r.isVideo)?.url;
                            if (firstImg) {
                              setPostCoverUrl((prev) => prev.trim() || firstImg);
                            }
                          })
                        }
                      />
                    </label>
                  </div>

                  {/* Thumbnail preview grid */}
                  {mediaItems.length > 0 && (
                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                      {mediaItems.map((m, idx) => {
                        const isCover = postCoverUrl === m.url;
                        return (
                          <div
                            key={`${m.url}-${idx}`}
                            className={`relative aspect-square overflow-hidden border bg-zinc-950 ${
                              isCover ? 'border-red-600' : 'border-zinc-800'
                            }`}
                          >
                            {m.type === 'video' ? (
                              <div className="w-full h-full flex flex-col items-center justify-center text-zinc-300 bg-zinc-900">
                                <Play className="w-6 h-6 text-red-500 mb-1" />
                                <span className="text-[10px]">Vídeo</span>
                              </div>
                            ) : m.type === 'image' ? (
                              <img
                                src={m.url}
                                alt={m.caption || `Foto ${idx + 1}`}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center px-2 text-center text-[10px] text-zinc-300 bg-zinc-900 break-all">
                                {m.type.toUpperCase()}
                              </div>
                            )}

                            <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-1 bg-black/80 px-1.5 py-1">
                              {m.type === 'image' ? (
                                <button
                                  type="button"
                                  onClick={() => setPostCoverUrl(m.url)}
                                  className={`text-[10px] font-semibold cursor-pointer ${
                                    isCover ? 'text-red-400' : 'text-zinc-200 hover:text-white'
                                  }`}
                                >
                                  {isCover ? 'Capa' : 'Usar capa'}
                                </button>
                              ) : (
                                <span className="text-[10px] text-zinc-400">{m.type}</span>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  setMediaItems((prev) => prev.filter((_, i) => i !== idx));
                                  if (postCoverUrl === m.url) {
                                    const nextImg = mediaItems.find(
                                      (it, i) => i !== idx && it.type === 'image',
                                    );
                                    setPostCoverUrl(nextImg?.url || '');
                                  }
                                }}
                                aria-label="Remover mídia"
                                className="text-zinc-400 hover:text-red-400 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Optional manual link */}
                  <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-zinc-800/80">
                    <input
                      type="text"
                      value={newMediaUrl}
                      onChange={(e) => setNewMediaUrl(e.target.value)}
                      placeholder="Ou cole link de foto, MP4, YouTube ou Instagram"
                      className="flex-1 bg-[#0d0d11] border border-zinc-800 px-3 py-2 text-xs text-white focus:border-red-600 focus:outline-none"
                    />
                    <input
                      type="text"
                      value={newMediaCaption}
                      onChange={(e) => setNewMediaCaption(e.target.value)}
                      placeholder="Legenda (opcional)"
                      className="sm:w-44 bg-[#0d0d11] border border-zinc-800 px-3 py-2 text-xs text-white focus:border-red-600 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleAddMediaUrl}
                      className="inline-flex items-center justify-center gap-1 px-3 py-2 border border-zinc-700 hover:border-white text-xs text-white cursor-pointer whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Anexar</span>
                    </button>
                  </div>
                </div>

                {/* Cover URL override (optional if photo already uploaded above) */}
                <label className="block">
                  <span className="text-xs text-zinc-400 block mb-1.5">
                    Link da foto de capa (preenchido automaticamente ao enviar fotos)
                  </span>
                  <input
                    type="text"
                    maxLength={SCHEMA_LIMITS.URL_MAX}
                    value={postCoverUrl}
                    onChange={(e) => setPostCoverUrl(e.target.value)}
                    placeholder="Opcional se você já selecionou fotos acima"
                    className="w-full bg-[#070709] border border-zinc-800 px-3.5 py-2.5 text-sm text-white focus:border-red-600 focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="text-xs text-zinc-400 block mb-1.5">
                    Resumo curto (opcional — gerado do texto se ficar em branco)
                  </span>
                  <textarea
                    rows={2}
                    maxLength={SCHEMA_LIMITS.SUMMARY_MAX}
                    value={postSummary}
                    onChange={(e) => setPostSummary(e.target.value)}
                    placeholder="Uma ou duas frases apresentando a história."
                    className="w-full bg-[#070709] border border-zinc-800 px-3.5 py-2.5 text-sm text-white focus:border-red-600 focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="text-xs text-zinc-400 block mb-1.5">Relato completo</span>
                  <textarea
                    required
                    rows={5}
                    maxLength={SCHEMA_LIMITS.CONTENT_MAX}
                    value={postContent}
                    onChange={(e) => setPostContent(e.target.value)}
                    placeholder="Conte os detalhes da estrada, da garagem ou do encontro..."
                    className="w-full bg-[#070709] border border-zinc-800 px-3.5 py-2.5 text-sm text-white focus:border-red-600 focus:outline-none"
                  />
                </label>

                <label className="inline-flex items-center gap-2.5 text-sm text-zinc-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={postFeatured}
                    onChange={(e) => setPostFeatured(e.target.checked)}
                    className="h-4 w-4 accent-red-600"
                  />
                  <span>Destacar na grade principal do blog</span>
                </label>

                <div className="flex justify-end gap-3 pt-2 border-t border-zinc-800">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-5 py-2.5 border border-zinc-700 text-sm text-zinc-300 hover:text-white cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={busy || uploading}
                    className="px-6 py-2.5 bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
                  >
                    {busy ? 'Salvando...' : editingPost ? 'Atualizar postagem' : 'Publicar no blog'}
                  </button>
                </div>
              </form>
            )}

            {/* Tab 2: Event */}
            {tab === 'event' && (
              <form onSubmit={handleEventSubmit} className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="block sm:col-span-2">
                    <span className="text-xs text-zinc-400 block mb-1.5">Nome do evento</span>
                    <input
                      type="text"
                      required
                      maxLength={SCHEMA_LIMITS.TITLE_MAX}
                      value={evtTitle}
                      onChange={(e) => setEvtTitle(e.target.value)}
                      placeholder="Ex: Encontro Regional de Aniversário"
                      className="w-full bg-[#070709] border border-zinc-800 px-3.5 py-2.5 text-sm text-white focus:border-red-600 focus:outline-none"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs text-zinc-400 block mb-1.5">Data / Mês</span>
                    <input
                      type="text"
                      required
                      maxLength={SCHEMA_LIMITS.EVENT_DATE_MAX}
                      value={evtDate}
                      onChange={(e) => setEvtDate(e.target.value)}
                      placeholder="Ex: Dezembro 2026"
                      className="w-full bg-[#070709] border border-zinc-800 px-3.5 py-2.5 text-sm text-white focus:border-red-600 focus:outline-none"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs text-zinc-400 block mb-1.5">Local</span>
                    <input
                      type="text"
                      required
                      maxLength={SCHEMA_LIMITS.LOCATION_MAX}
                      value={evtLocation}
                      onChange={(e) => setEvtLocation(e.target.value)}
                      placeholder="Ex: Osasco, SP"
                      className="w-full bg-[#070709] border border-zinc-800 px-3.5 py-2.5 text-sm text-white focus:border-red-600 focus:outline-none"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs text-zinc-400 block mb-1.5">Comando / Divisão</span>
                    <input
                      type="text"
                      maxLength={SCHEMA_LIMITS.COMMAND_MAX}
                      value={evtCommand}
                      onChange={(e) => setEvtCommand(e.target.value)}
                      className="w-full bg-[#070709] border border-zinc-800 px-3.5 py-2.5 text-sm text-white focus:border-red-600 focus:outline-none"
                    />
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <label className="block">
                      <span className="text-xs text-zinc-400 block mb-1.5">Km</span>
                      <input
                        type="number"
                        min={0}
                        max={50000}
                        value={evtDistance}
                        onChange={(e) => setEvtDistance(e.target.value)}
                        placeholder="220"
                        className="w-full bg-[#070709] border border-zinc-800 px-3 py-2.5 text-sm text-white tabular-nums focus:border-red-600 focus:outline-none"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs text-zinc-400 block mb-1.5">Participantes</span>
                      <input
                        type="number"
                        min={0}
                        max={50000}
                        value={evtParticipants}
                        onChange={(e) => setEvtParticipants(e.target.value)}
                        placeholder="120"
                        className="w-full bg-[#070709] border border-zinc-800 px-3 py-2.5 text-sm text-white tabular-nums focus:border-red-600 focus:outline-none"
                      />
                    </label>
                  </div>
                </div>

                {/* Event multi-photo uploader */}
                <div className="border border-zinc-800 bg-[#070709] p-4 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <span className="text-xs font-semibold text-zinc-100 block">
                        Fotos do evento ({evtGalleryUrls.length}/{SCHEMA_LIMITS.GALLERY_MAX})
                      </span>
                      <span className="text-[11px] text-zinc-400">
                        Selecione várias fotos de uma só vez. A primeira vira capa automaticamente.
                      </span>
                    </div>
                    <label className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-red-600 hover:bg-red-700 text-xs font-semibold text-white cursor-pointer whitespace-nowrap shrink-0 transition-colors">
                      <Upload className="w-4 h-4" />
                      <span>{uploading ? uploadProgress || 'Enviando...' : 'Selecionar várias'}</span>
                      <input
                        type="file"
                        multiple
                        accept="image/*"
                        className="hidden"
                        disabled={uploading || remainingEventGallery === 0}
                        onChange={(e) =>
                          void handleMultiUpload(e, remainingEventGallery, (results) => {
                            const urls = results.map((r) => r.url);
                            setEvtGalleryUrls((prev) => [...prev, ...urls]);
                            if (urls[0]) setEvtCoverUrl((prev) => prev.trim() || urls[0]);
                          })
                        }
                      />
                    </label>
                  </div>

                  {evtGalleryUrls.length > 0 && (
                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                      {evtGalleryUrls.map((url, idx) => {
                        const isCover = evtCoverUrl === url;
                        return (
                          <div
                            key={`${url}-${idx}`}
                            className={`relative aspect-square overflow-hidden border bg-zinc-950 ${
                              isCover ? 'border-red-600' : 'border-zinc-800'
                            }`}
                          >
                            <img src={url} alt="" className="w-full h-full object-cover" />
                            <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-1 bg-black/80 px-1.5 py-1">
                              <button
                                type="button"
                                onClick={() => setEvtCoverUrl(url)}
                                className={`text-[10px] font-semibold cursor-pointer ${
                                  isCover ? 'text-red-400' : 'text-zinc-200 hover:text-white'
                                }`}
                              >
                                {isCover ? 'Capa' : 'Usar capa'}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setEvtGalleryUrls((prev) => prev.filter((_, i) => i !== idx))
                                }
                                className="text-zinc-400 hover:text-red-400 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <div className="flex gap-2 pt-2 border-t border-zinc-800/80">
                    <input
                      type="text"
                      value={newGalleryUrl}
                      onChange={(e) => setNewGalleryUrl(e.target.value)}
                      placeholder="Ou cole a URL de outra foto"
                      className="flex-1 bg-[#0d0d11] border border-zinc-800 px-3 py-2 text-xs text-white focus:border-red-600 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const u = newGalleryUrl.trim();
                        if (!u) return;
                        setEvtGalleryUrls((prev) =>
                          prev.length < SCHEMA_LIMITS.GALLERY_MAX ? [...prev, u] : prev,
                        );
                        setEvtCoverUrl((prev) => prev.trim() || u);
                        setNewGalleryUrl('');
                      }}
                      className="px-3 py-2 border border-zinc-700 text-xs text-white hover:border-white cursor-pointer"
                    >
                      Incluir
                    </button>
                  </div>
                </div>

                <label className="block">
                  <span className="text-xs text-zinc-400 block mb-1.5">Descrição</span>
                  <textarea
                    rows={3}
                    maxLength={SCHEMA_LIMITS.DESCRIPTION_MAX}
                    value={evtDescription}
                    onChange={(e) => setEvtDescription(e.target.value)}
                    placeholder="Resumo do que rolou no evento."
                    className="w-full bg-[#070709] border border-zinc-800 px-3.5 py-2.5 text-sm text-white focus:border-red-600 focus:outline-none"
                  />
                </label>

                <div>
                  <span className="text-xs text-zinc-400 block mb-1.5">
                    Vídeo do evento (link do YouTube ou MP4, opcional)
                  </span>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={evtVideoUrl}
                      onChange={(e) => setEvtVideoUrl(e.target.value)}
                      placeholder="https://youtube.com/watch?v=... ou envie MP4"
                      className="flex-1 bg-[#070709] border border-zinc-800 px-3.5 py-2.5 text-sm text-white focus:border-red-600 focus:outline-none"
                    />
                    <label className="inline-flex items-center justify-center gap-2 px-4 py-2.5 border border-zinc-700 hover:border-red-600 text-xs font-semibold text-zinc-200 cursor-pointer whitespace-nowrap shrink-0">
                      <Upload className="w-4 h-4" />
                      <span>Enviar vídeo</span>
                      <input
                        type="file"
                        accept="video/mp4,video/webm,video/quicktime"
                        className="hidden"
                        disabled={uploading}
                        onChange={(e) =>
                          void handleMultiUpload(e, 1, (results) => {
                            if (results[0]) setEvtVideoUrl(results[0].url);
                          })
                        }
                      />
                    </label>
                  </div>
                </div>

                <div className="flex justify-end gap-3 pt-2 border-t border-zinc-800">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-5 py-2.5 border border-zinc-700 text-sm text-zinc-300 hover:text-white cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={busy || uploading}
                    className="px-6 py-2.5 bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
                  >
                    {busy ? 'Salvando...' : 'Salvar evento'}
                  </button>
                </div>
              </form>
            )}

            {/* Tab 3: Instagram & Profile Settings */}
            {tab === 'instagram' && (
              <div className="space-y-8">
                <form
                  onSubmit={handleAddIgLink}
                  className="space-y-4 border border-zinc-800 bg-[#070709] p-5"
                >
                  <div className="flex items-center gap-2 text-white font-semibold text-sm">
                    <Instagram className="w-4 h-4 text-red-500" />
                    <span>Vincular postagem ou Reel do Instagram</span>
                  </div>
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    Cole a URL pública de qualquer foto ou Reel do seu Instagram para exibir diretamente no site com embed oficial interativo.
                  </p>
                  <input
                    type="url"
                    required
                    value={igUrl}
                    onChange={(e) => setIgUrl(e.target.value)}
                    placeholder="https://www.instagram.com/p/XXXXXXXXX/"
                    className="w-full bg-[#0d0d11] border border-zinc-800 px-3.5 py-2.5 text-sm text-white focus:border-red-600 focus:outline-none"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <select
                      value={igType}
                      onChange={(e) =>
                        setIgType(e.target.value as 'IMAGE' | 'REEL' | 'CAROUSEL_ALBUM')
                      }
                      className="bg-[#0d0d11] border border-zinc-800 px-3.5 py-2.5 text-sm text-white focus:border-red-600 focus:outline-none"
                    >
                      <option value="IMAGE">Foto</option>
                      <option value="REEL">Reel / Vídeo</option>
                      <option value="CAROUSEL_ALBUM">Carrossel</option>
                    </select>
                    <input
                      type="text"
                      value={igThumb}
                      onChange={(e) => setIgThumb(e.target.value)}
                      placeholder="URL da capa (opcional)"
                      className="bg-[#0d0d11] border border-zinc-800 px-3.5 py-2.5 text-sm text-white focus:border-red-600 focus:outline-none"
                    />
                  </div>
                  <input
                    type="text"
                    maxLength={SCHEMA_LIMITS.IG_CAPTION_MAX}
                    value={igCaption}
                    onChange={(e) => setIgCaption(e.target.value)}
                    placeholder="Legenda curta (opcional)"
                    className="w-full bg-[#0d0d11] border border-zinc-800 px-3.5 py-2.5 text-sm text-white focus:border-red-600 focus:outline-none"
                  />
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={busy}
                      className="px-5 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold cursor-pointer"
                    >
                      Adicionar ao feed
                    </button>
                  </div>
                </form>

                <form onSubmit={handleSaveSettings} className="space-y-4">
                  <h3 className="font-display text-xl font-semibold text-white">
                    Perfil e identidade do blog
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <label className="block">
                      <span className="text-xs text-zinc-400 block mb-1.5">Título no topo</span>
                      <input
                        type="text"
                        maxLength={80}
                        value={formSettings.blogTitle}
                        onChange={(e) =>
                          setFormSettings((s) => ({ ...s, blogTitle: e.target.value }))
                        }
                        className="w-full bg-[#070709] border border-zinc-800 px-3.5 py-2.5 text-sm text-white focus:border-red-600 focus:outline-none"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs text-zinc-400 block mb-1.5">Nome do integrante</span>
                      <input
                        type="text"
                        maxLength={80}
                        value={formSettings.memberName}
                        onChange={(e) =>
                          setFormSettings((s) => ({ ...s, memberName: e.target.value }))
                        }
                        className="w-full bg-[#070709] border border-zinc-800 px-3.5 py-2.5 text-sm text-white focus:border-red-600 focus:outline-none"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs text-zinc-400 block mb-1.5">Comando / Subtítulo</span>
                      <input
                        type="text"
                        maxLength={80}
                        value={formSettings.commandName}
                        onChange={(e) =>
                          setFormSettings((s) => ({ ...s, commandName: e.target.value }))
                        }
                        className="w-full bg-[#070709] border border-zinc-800 px-3.5 py-2.5 text-sm text-white focus:border-red-600 focus:outline-none"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs text-zinc-400 block mb-1.5">@ do Instagram</span>
                      <input
                        type="text"
                        maxLength={60}
                        value={formSettings.instagramHandle}
                        onChange={(e) =>
                          setFormSettings((s) => ({ ...s, instagramHandle: e.target.value }))
                        }
                        placeholder="@seuperfil"
                        className="w-full bg-[#070709] border border-zinc-800 px-3.5 py-2.5 text-sm text-white focus:border-red-600 focus:outline-none"
                      />
                    </label>
                    <label className="block sm:col-span-2">
                      <span className="text-xs text-zinc-400 block mb-1.5">
                        URL do perfil no Instagram
                      </span>
                      <input
                        type="url"
                        maxLength={300}
                        value={formSettings.instagramProfileUrl}
                        onChange={(e) =>
                          setFormSettings((s) => ({ ...s, instagramProfileUrl: e.target.value }))
                        }
                        placeholder="https://www.instagram.com/seuperfil/"
                        className="w-full bg-[#070709] border border-zinc-800 px-3.5 py-2.5 text-sm text-white focus:border-red-600 focus:outline-none"
                      />
                    </label>
                    <label className="block sm:col-span-2">
                      <span className="text-xs text-zinc-400 block mb-1.5">Biografia curta</span>
                      <textarea
                        rows={2}
                        maxLength={SCHEMA_LIMITS.BIO_MAX}
                        value={formSettings.bio}
                        onChange={(e) => setFormSettings((s) => ({ ...s, bio: e.target.value }))}
                        className="w-full bg-[#070709] border border-zinc-800 px-3.5 py-2.5 text-sm text-white focus:border-red-600 focus:outline-none"
                      />
                    </label>
                  </div>
                  <p className="text-xs text-zinc-500">
                    Para sincronização automática em tempo real pela API oficial, configure as variáveis{' '}
                    <span className="font-mono text-zinc-300">INSTAGRAM_ACCESS_TOKEN</span> e{' '}
                    <span className="font-mono text-zinc-300">INSTAGRAM_USER_ID</span> em Settings
                    &gt; Secrets.
                  </p>
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={busy}
                      className="px-6 py-2.5 bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
                    >
                      Salvar perfil
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
