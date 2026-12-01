import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  doc,
  onSnapshot,
  query,
  where,
  type DocumentData,
} from 'firebase/firestore';
import { motion } from 'motion/react';
import {
  ArrowRight,
  ArrowUpRight,
  Instagram,
  Search,
} from 'lucide-react';
import { AdminLoginModal } from './components/AdminLoginModal';
import { AdminStudioModal } from './components/admin/AdminStudioModal';
import { ChronicleCard } from './components/ChronicleCard';
import { ChronicleReaderModal } from './components/ChronicleReaderModal';
import { RacingTimelineView } from './components/RacingTimelineView';
import { SmartIllustration } from './components/SmartIllustration';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  PATTERNS,
} from './lib/firebase';
import {
  checkIsAuthorizedAdmin,
  sortChronicles,
  sortSections,
} from './lib/portalService';
import {
  DEFAULT_PORTAL_CONFIG,
  STARTER_CHRONICLES,
  STARTER_SECTIONS,
} from './lib/starterData';
import { buildThemeStyleVars } from './lib/themes';
import type {
  AdminMember,
  Chronicle,
  PortalConfig,
  PortalSection,
  ReaderViewMode,
} from './types/portal';

function mapSection(id: string, data: DocumentData): PortalSection {
  return {
    id,
    name: String(data.name ?? ''),
    timeframeLabel: String(data.timeframeLabel ?? ''),
    description: String(data.description ?? ''),
    orderIndex: Number(data.orderIndex ?? 0),
    visible: Boolean(data.visible),
    authorUid: String(data.authorUid ?? ''),
    createdAt: data.createdAt,
    updatedAt: data.updatedAt,
  };
}

function mapChronicle(id: string, data: DocumentData): Chronicle {
  return {
    id,
    title: String(data.title ?? ''),
    description: String(data.description ?? ''),
    fictionalDate: String(data.fictionalDate ?? ''),
    illustrationUrl: String(data.illustrationUrl ?? ''),
    illustrationDriveFileId: String(data.illustrationDriveFileId ?? ''),
    illustrationCaption: String(data.illustrationCaption ?? ''),
    content: String(data.content ?? ''),
    sectionId: String(data.sectionId ?? ''),
    featured: Boolean(data.featured),
    published: Boolean(data.published),
    orderIndex: Number(data.orderIndex ?? 0),
    authorUid: String(data.authorUid ?? ''),
    createdAt: data.createdAt,
    updatedAt: data.updatedAt,
  };
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isBootstrappedAdmin, setIsBootstrappedAdmin] = useState(false);
  const [isDeactivated, setIsDeactivated] = useState(false);
  const [mustChangePassword, setMustChangePassword] = useState(false);

  const [portalConfig, setPortalConfig] = useState<PortalConfig>(DEFAULT_PORTAL_CONFIG);
  const [publicSections, setPublicSections] = useState<PortalSection[]>([]);
  const [adminExtraSections, setAdminExtraSections] = useState<PortalSection[]>([]);
  const [publicChronicles, setPublicChronicles] = useState<Chronicle[]>([]);
  const [adminExtraChronicles, setAdminExtraChronicles] = useState<Chronicle[]>([]);
  const [adminMembers, setAdminMembers] = useState<AdminMember[]>([]);
  const [loadingArchive, setLoadingArchive] = useState(true);

  // Reader navigation state (4 real pages: Início, Crônicas, Linha do Tempo, Galeria)
  const [activePage, setActivePage] = useState<ReaderViewMode>('home');
  const [selectedSectionId, setSelectedSectionId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeChronicleId, setActiveChronicleId] = useState<string | null>(null);

  // Admin modals
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [studioOpen, setStudioOpen] = useState(false);

  // 1. Auth listener & admin role verification
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      if (!currentUser) {
        setIsAdmin(false);
        setIsBootstrappedAdmin(false);
        setIsDeactivated(false);
        setMustChangePassword(false);
        setStudioOpen(false);
        setAuthReady(true);
        return;
      }
      void checkIsAuthorizedAdmin({
        uid: currentUser.uid,
        email: currentUser.email,
        emailVerified: currentUser.emailVerified,
      })
        .then((status) => {
          setIsAdmin(status.isAdmin);
          setIsBootstrappedAdmin(status.isBootstrapped);
          setIsDeactivated(status.isDeactivated);
          setMustChangePassword(status.mustChangePassword);
          if (!status.isAdmin) {
            setStudioOpen(false);
          } else if (status.mustChangePassword) {
            setStudioOpen(false);
            setLoginModalOpen(true);
          }
        })
        .catch(() => {
          setIsAdmin(false);
          setIsBootstrappedAdmin(false);
          setIsDeactivated(false);
          setMustChangePassword(false);
          setStudioOpen(false);
        })
        .finally(() => {
          setAuthReady(true);
        });
    });
    return () => unsub();
  }, []);

  // 1b. Real-time revocation/reactivation listener for signed-in co-admins
  useEffect(() => {
    if (!authReady || !user || isBootstrappedAdmin || !PATTERNS.docId.test(user.uid)) {
      return;
    }
    const unsubSelfAdmin = onSnapshot(
      doc(db, 'admins', user.uid),
      (snap) => {
        if (!snap.exists()) {
          setIsAdmin(false);
          setIsDeactivated(false);
          setStudioOpen(false);
          return;
        }
        const isActive = snap.data().active !== false;
        setIsAdmin(isActive);
        setIsDeactivated(!isActive);
        if (!isActive) {
          setStudioOpen(false);
        }
      },
      () => {
        setIsAdmin(false);
        setStudioOpen(false);
      }
    );
    return () => unsubSelfAdmin();
  }, [authReady, user, isBootstrappedAdmin]);

  // 2. Public Firestore listeners (portalConfig/main, visible sections, published chronicles)
  useEffect(() => {
    const unsubConfig = onSnapshot(
      doc(db, 'portalConfig', 'main'),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          const rawHandle = String(data.instagramHandle ?? '').trim();
          const rawUrl = String(data.instagramUrl ?? '').trim();
          const isLegacyPlaceholderHandle =
            rawHandle === '@lunnabalduino' || rawHandle === '@alemdalinha.livro';
          const isLegacyPlaceholderUrl =
            rawUrl === '' ||
            rawUrl === 'https://instagram.com' ||
            rawUrl === 'https://instagram.com/';
          setPortalConfig({
            siteTitle: String(data.siteTitle || DEFAULT_PORTAL_CONFIG.siteTitle),
            siteSubtitle: String(data.siteSubtitle ?? ''),
            authorName: String(data.authorName ?? ''),
            instagramHandle: isLegacyPlaceholderHandle ? '@autoralunna' : rawHandle,
            instagramUrl: isLegacyPlaceholderUrl
              ? 'https://www.instagram.com/autoralunna/'
              : rawUrl,
            partOneTitle: String(data.partOneTitle ?? ''),
            partTwoTitle: String(data.partTwoTitle ?? ''),
            heroNote: String(data.heroNote ?? ''),
            heroImageUrl: String(data.heroImageUrl || DEFAULT_PORTAL_CONFIG.heroImageUrl),
            groupingLabel: String(data.groupingLabel || 'Épocas'),
            themePreset: (data.themePreset as PortalConfig['themePreset']) || 'asfalto-carmesim',
            customAccentHex: String(data.customAccentHex ?? ''),
          });
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, 'portalConfig/main');
      }
    );

    const sectionsQuery = query(
      collection(db, 'sections'),
      where('visible', '==', true)
    );
    const unsubSections = onSnapshot(
      sectionsQuery,
      (snap) => {
        setPublicSections(sortSections(snap.docs.map((d) => mapSection(d.id, d.data()))));
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'sections');
      }
    );

    const chroniclesQuery = query(
      collection(db, 'chronicles'),
      where('published', '==', true)
    );
    const unsubChronicles = onSnapshot(
      chroniclesQuery,
      (snap) => {
        setPublicChronicles(sortChronicles(snap.docs.map((d) => mapChronicle(d.id, d.data()))));
        setLoadingArchive(false);
      },
      (error) => {
        setLoadingArchive(false);
        handleFirestoreError(error, OperationType.LIST, 'chronicles');
      }
    );

    return () => {
      unsubConfig();
      unsubSections();
      unsubChronicles();
    };
  }, []);

  // 3. Admin-only Firestore listeners (drafts, hidden sections, co-admins)
  useEffect(() => {
    if (!authReady || !user || !isAdmin) {
      setAdminExtraSections([]);
      setAdminExtraChronicles([]);
      setAdminMembers([]);
      return;
    }

    const secRef = isBootstrappedAdmin
      ? collection(db, 'sections')
      : query(collection(db, 'sections'), where('authorUid', '==', user.uid));

    const chrRef = isBootstrappedAdmin
      ? collection(db, 'chronicles')
      : query(collection(db, 'chronicles'), where('authorUid', '==', user.uid));

    const unsubAdminSections = onSnapshot(
      secRef,
      (snap) => {
        setAdminExtraSections(sortSections(snap.docs.map((d) => mapSection(d.id, d.data()))));
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'sections (admin)');
      }
    );

    const unsubAdminChronicles = onSnapshot(
      chrRef,
      (snap) => {
        setAdminExtraChronicles(
          sortChronicles(snap.docs.map((d) => mapChronicle(d.id, d.data())))
        );
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'chronicles (admin)');
      }
    );

    let unsubAdmins: (() => void) | null = null;
    if (isBootstrappedAdmin) {
      unsubAdmins = onSnapshot(
        collection(db, 'admins'),
        (snap) => {
          setAdminMembers(
            snap.docs.map((d) => ({
              uid: String(d.data().uid ?? d.id),
              email: String(d.data().email ?? d.id),
              label: String(d.data().label ?? 'Autora'),
              addedByUid: String(d.data().addedByUid ?? ''),
              active: d.data().active !== false,
              mustChangePassword: Boolean(d.data().mustChangePassword),
              createdAt: d.data().createdAt,
              updatedAt: d.data().updatedAt,
            }))
          );
        },
        (error) => {
          handleFirestoreError(error, OperationType.LIST, 'admins');
        }
      );
    }

    return () => {
      unsubAdminSections();
      unsubAdminChronicles();
      if (unsubAdmins) unsubAdmins();
    };
  }, [authReady, user, isAdmin, isBootstrappedAdmin]);

  // Merge admin & public records for the Admin Studio
  const allAdminSections = useMemo(() => {
    const map = new Map<string, PortalSection>();
    for (const s of publicSections) map.set(s.id, s);
    for (const s of adminExtraSections) map.set(s.id, s);
    return sortSections(Array.from(map.values()));
  }, [publicSections, adminExtraSections]);

  const allAdminChronicles = useMemo(() => {
    const map = new Map<string, Chronicle>();
    for (const c of publicChronicles) map.set(c.id, c);
    for (const c of adminExtraChronicles) map.set(c.id, c);
    return sortChronicles(Array.from(map.values()));
  }, [publicChronicles, adminExtraChronicles]);

  const hasFirestoreData =
    allAdminChronicles.length > 0 || allAdminSections.length > 0;

  // Public display data (uses live Firestore data once published; falls back to curated starter showcase while empty)
  const displaySections: PortalSection[] = useMemo(() => {
    if (publicSections.length > 0 || publicChronicles.length > 0) {
      return publicSections;
    }
    return STARTER_SECTIONS.map((s) => ({ ...s, authorUid: 'starter' }));
  }, [publicSections, publicChronicles]);

  const displayChronicles: Chronicle[] = useMemo(() => {
    if (publicChronicles.length > 0 || publicSections.length > 0) {
      return publicChronicles;
    }
    return STARTER_CHRONICLES.map((c) => ({ ...c, authorUid: 'starter' }));
  }, [publicChronicles, publicSections]);

  const sectionMap = useMemo(() => {
    const map: Record<string, PortalSection> = {};
    for (const s of displaySections) map[s.id] = s;
    return map;
  }, [displaySections]);

  const hasUncategorized = useMemo(
    () => displayChronicles.some((c) => !c.sectionId || !sectionMap[c.sectionId]),
    [displayChronicles, sectionMap]
  );

  // Timeline always displays ALL chronicles together in registration order
  const timelineChronicles = displayChronicles;

  // Filtered chronicles for Crônicas / Galeria pages
  const filteredChronicles = useMemo(() => {
    if (activePage === 'timeline') {
      return timelineChronicles;
    }

    const q = searchQuery.trim().toLowerCase();
    return displayChronicles.filter((item) => {
      if (selectedSectionId === 'uncategorized') {
        if (item.sectionId && sectionMap[item.sectionId]) return false;
      } else if (selectedSectionId !== 'all') {
        if (item.sectionId !== selectedSectionId) return false;
      }

      if (activePage === 'gallery' && !item.illustrationUrl) {
        return false;
      }

      if (!q) return true;
      const secName = item.sectionId ? sectionMap[item.sectionId]?.name ?? '' : '';
      return (
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.fictionalDate.toLowerCase().includes(q) ||
        item.content.toLowerCase().includes(q) ||
        secName.toLowerCase().includes(q)
      );
    });
  }, [displayChronicles, timelineChronicles, selectedSectionId, searchQuery, activePage, sectionMap]);

  const readerPool =
    activePage === 'home' || activePage === 'timeline'
      ? displayChronicles
      : filteredChronicles;

  const activeIndex = useMemo(() => {
    if (!activeChronicleId) return -1;
    return readerPool.findIndex((c) => c.id === activeChronicleId);
  }, [readerPool, activeChronicleId]);

  const activeChronicle =
    activeIndex >= 0 ? readerPool[activeIndex] : null;

  const themeVars = useMemo(
    () => buildThemeStyleVars(portalConfig.themePreset, portalConfig.customAccentHex),
    [portalConfig.themePreset, portalConfig.customAccentHex]
  );

  // Keep document title synchronized with portalConfig.siteTitle
  useEffect(() => {
    document.title = `${portalConfig.siteTitle} — Portal de Crônicas`;
  }, [portalConfig.siteTitle]);

  const navigateTo = (page: ReaderViewMode, sectionId?: string) => {
    setActivePage(page);
    setSelectedSectionId(sectionId ?? 'all');
    if (sectionId === undefined) {
      setSearchQuery('');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenAdmin = () => {
    if (user && isAdmin && !mustChangePassword) {
      setStudioOpen(true);
    } else {
      setLoginModalOpen(true);
    }
  };

  const illustrationCount = useMemo(
    () => displayChronicles.filter((c) => Boolean(c.illustrationUrl)).length,
    [displayChronicles]
  );

  return (
    <div
      id="top"
      style={{
        ...themeVars,
        backgroundColor: 'var(--portal-bg)',
        color: 'var(--portal-text)',
      }}
      className="min-h-screen asphalt-canvas transition-colors duration-300"
    >
      {/* STRICT 3-ZONE TOP BAR CONTRACT */}
      <header
        className="sticky top-0 z-40 backdrop-blur-md border-b"
        style={{
          backgroundColor: 'color-mix(in srgb, var(--portal-bg) 90%, transparent)',
          borderColor: 'var(--portal-border)',
        }}
      >
        <div className="max-w-[1320px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => navigateTo('home')}
            className="font-serif text-2xl sm:text-[26px] font-bold tracking-tight whitespace-nowrap shrink-0 cursor-pointer"
          >
            {portalConfig.siteTitle}
          </button>

          {/* Zone 2: 4 concise single-line real navigation pages */}
          <nav
            aria-label="Navegação principal"
            className="hidden md:flex items-center gap-7 text-sm"
            style={{ color: 'var(--portal-muted)' }}
          >
            {(
              [
                { id: 'home', label: 'Início' },
                { id: 'chronicles', label: 'Crônicas' },
                { id: 'timeline', label: 'Linha do Tempo' },
                { id: 'gallery', label: 'Galeria' },
              ] as const
            ).map((navItem) => {
              const isActive = activePage === navItem.id;
              return (
                <button
                  key={navItem.id}
                  type="button"
                  onClick={() => navigateTo(navItem.id)}
                  className="taillight-link hover:text-[var(--portal-text)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  style={{ color: isActive ? 'var(--portal-text)' : undefined }}
                  data-active={isActive}
                  aria-current={isActive ? 'page' : undefined}
                >
                  {navItem.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={handleOpenAdmin}
              className="px-4 py-2 text-xs font-medium transition-opacity hover:opacity-90 cursor-pointer whitespace-nowrap shrink-0"
              style={{
                backgroundColor: 'var(--portal-accent)',
                color: 'var(--portal-accent-fg)',
              }}
            >
              {user && isAdmin ? 'Painel ADM' : 'Área da Autora'}
            </button>
          </div>
        </div>

        {/* Compact mobile page switcher */}
        <nav
          aria-label="Navegação mobile"
          className="md:hidden border-t px-5 flex items-center gap-6 overflow-x-auto h-10 text-xs"
          style={{ borderColor: 'var(--portal-border)', color: 'var(--portal-muted)' }}
        >
          {(
            [
              { id: 'home', label: 'Início' },
              { id: 'chronicles', label: 'Crônicas' },
              { id: 'timeline', label: 'Linha do Tempo' },
              { id: 'gallery', label: 'Galeria' },
            ] as const
          ).map((navItem) => {
            const isActive = activePage === navItem.id;
            return (
              <button
                key={navItem.id}
                type="button"
                onClick={() => navigateTo(navItem.id)}
                className="taillight-link whitespace-nowrap shrink-0 cursor-pointer"
                style={{ color: isActive ? 'var(--portal-text)' : undefined }}
                data-active={isActive}
                aria-current={isActive ? 'page' : undefined}
              >
                {navItem.label}
              </button>
            );
          })}
        </nav>
      </header>

      <main className="min-h-[calc(100vh-140px)]">
        {/* ================================================================
            PAGE 1: INÍCIO (Hero + Bridge + Divisões + Destaques)
           ================================================================ */}
        {activePage === 'home' && (
          <motion.div
            key="page-home"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
          >
            {/* HERO SPLIT-SCREEN EDITORIAL MONOGRAPH */}
            <section className="max-w-[1320px] mx-auto px-5 sm:px-8 pt-10 sm:pt-14 pb-12">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
                {/* Left Typographic Column */}
                <div className="lg:col-span-6 flex flex-col justify-between py-2 sm:py-4">
                  <div>
                    <div className="flex items-center gap-3 mb-5">
                      <span className="crimson-slash-bar" aria-hidden="true" />
                      <p
                        className="text-xs font-mono tracking-wide"
                        style={{ color: 'var(--portal-accent)' }}
                      >
                        Entre a Parte 1 e a Parte 2
                      </p>
                    </div>

                    <h1
                      className="font-serif font-bold leading-[0.98] tracking-tight text-balance mb-5"
                      style={{ fontSize: 'clamp(3rem, 5.4vw, 4.85rem)' }}
                    >
                      {portalConfig.siteTitle}
                    </h1>

                    {portalConfig.siteSubtitle && (
                      <p
                        className="text-lg sm:text-xl font-medium leading-snug mb-6 max-w-xl"
                        style={{ color: 'var(--portal-text)', opacity: 0.92 }}
                      >
                        {portalConfig.siteSubtitle}
                      </p>
                    )}

                    {portalConfig.heroNote && (
                      <p
                        className="text-sm sm:text-[15px] leading-[1.78] max-w-xl mb-9"
                        style={{ color: 'var(--portal-muted)' }}
                      >
                        {portalConfig.heroNote}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-6 pt-2">
                    <button
                      type="button"
                      onClick={() => navigateTo('chronicles', 'all')}
                      className="inline-flex items-center gap-2.5 px-6 py-3 text-sm font-medium transition-opacity hover:opacity-90 cursor-pointer whitespace-nowrap"
                      style={{
                        backgroundColor: 'var(--portal-accent)',
                        color: 'var(--portal-accent-fg)',
                      }}
                    >
                      <span>Ler crônicas</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>

                    {portalConfig.instagramHandle && (
                      <a
                        href={portalConfig.instagramUrl || 'https://www.instagram.com/autoralunna/'}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-2 text-sm taillight-link whitespace-nowrap"
                        style={{ color: 'var(--portal-muted)' }}
                      >
                        <Instagram className="w-4 h-4" />
                        <span>{portalConfig.instagramHandle}</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                </div>

                {/* Right Framed Artwork Column */}
                <div className="lg:col-span-6">
                  <div
                    className="relative aspect-[16/10] lg:aspect-auto lg:h-full min-h-[280px] sm:min-h-[380px] border overflow-hidden"
                    style={{
                      borderColor: 'var(--portal-border)',
                      backgroundColor: 'var(--portal-surface)',
                    }}
                  >
                    <SmartIllustration
                      src={portalConfig.heroImageUrl}
                      alt={portalConfig.siteTitle}
                      fallbackTitle={portalConfig.siteTitle}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent pointer-events-none" />
                    {portalConfig.authorName && (
                      <div className="absolute bottom-4 left-5 right-5 flex items-center justify-between text-xs text-[#E5DFD5]">
                        <span>{portalConfig.authorName}</span>
                        <span className="font-mono tabular-nums opacity-80">Manhattan</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Full-Width Narrative Bridge Strip (Book 1 -> Interval -> Book 2) */}
              <div className="mt-10">
                <div className="checkered-trim mb-6" aria-hidden="true" />
                <div className="pt-2 pb-2 grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div>
                    <p className="text-xs font-mono mb-1" style={{ color: 'var(--portal-muted)' }}>
                      01 · Já lançado
                    </p>
                    <p className="font-serif text-xl font-semibold tracking-tight">
                      {portalConfig.partOneTitle || 'Parte 1'}
                    </p>
                  </div>

                  <div
                    className="md:border-x md:px-6"
                    style={{ borderColor: 'var(--portal-border)' }}
                  >
                    <p className="text-xs font-mono mb-1" style={{ color: 'var(--portal-accent)' }}>
                      Intervalo registrado
                    </p>
                    <p className="font-serif text-xl font-semibold tracking-tight tabular-nums">
                      {displayChronicles.length}{' '}
                      {displayChronicles.length === 1 ? 'crônica' : 'crônicas'} ·{' '}
                      {illustrationCount}{' '}
                      {illustrationCount === 1 ? 'ilustração' : 'ilustrações'}
                    </p>
                  </div>

                  <div className="md:text-right">
                    <p className="text-xs font-mono mb-1" style={{ color: 'var(--portal-muted)' }}>
                      02 · Lançamento
                    </p>
                    <p className="font-serif text-xl font-semibold tracking-tight">
                      {portalConfig.partTwoTitle || 'Parte 2'}
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* FLEXIBLE ORGANIZATION INDEX (Épocas / Períodos / Acontecimentos / Categorias) */}
            {displaySections.length > 0 && (
              <section
                id="divisoes"
                className="border-t"
                style={{ borderColor: 'var(--portal-border)' }}
              >
                <div className="max-w-[1320px] mx-auto px-5 sm:px-8 py-14 sm:py-16">
                  <div className="flex flex-wrap items-end justify-between gap-4 mb-9">
                    <div>
                      <p
                        className="text-xs font-mono mb-2"
                        style={{ color: 'var(--portal-accent)' }}
                      >
                        Mapa do intervalo
                      </p>
                      <h2 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight">
                        Explorar por {portalConfig.groupingLabel}
                      </h2>
                    </div>
                    <p
                      className="text-xs max-w-md leading-relaxed"
                      style={{ color: 'var(--portal-muted)' }}
                    >
                      Escolha uma divisão para abrir diretamente as crônicas daquele momento.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {displaySections.map((sec, idx) => {
                      const count = displayChronicles.filter((c) => c.sectionId === sec.id).length;
                      return (
                        <button
                          key={sec.id}
                          type="button"
                          onClick={() => navigateTo('chronicles', sec.id)}
                          className="aquiles-card group text-left p-6 border transition-colors cursor-pointer flex flex-col justify-between gap-5"
                          style={{
                            backgroundColor: 'var(--portal-surface)',
                            borderColor: 'var(--portal-border)',
                          }}
                        >
                          <div>
                            <div
                              className="flex items-center justify-between text-xs font-mono tabular-nums mb-3"
                              style={{ color: 'var(--portal-muted)' }}
                            >
                              <span style={{ color: 'var(--portal-accent)' }}>
                                {String(idx + 1).padStart(2, '0')}
                              </span>
                              <span>
                                {count} {count === 1 ? 'registro' : 'registros'}
                              </span>
                            </div>

                            <h3 className="font-serif text-2xl font-semibold tracking-tight mb-1.5">
                              {sec.name}
                            </h3>
                            {sec.timeframeLabel && (
                              <p
                                className="text-xs font-mono mb-3"
                                style={{ color: 'var(--portal-muted)' }}
                              >
                                {sec.timeframeLabel}
                              </p>
                            )}
                            {sec.description && (
                              <p
                                className="text-sm leading-relaxed line-clamp-3"
                                style={{ color: 'var(--portal-muted)' }}
                              >
                                {sec.description}
                              </p>
                            )}
                          </div>

                          <div
                            className="flex items-center justify-between text-xs font-medium pt-3 border-t"
                            style={{ borderColor: 'var(--portal-border)' }}
                          >
                            <span className="taillight-link">Abrir crônicas</span>
                            <ArrowUpRight
                              className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                              style={{ color: 'var(--portal-accent)' }}
                            />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </section>
            )}

            {/* CURATED HIGHLIGHTS PREVIEW ON HOME */}
            {displayChronicles.length > 0 && (
              <section
                className="border-t"
                style={{ borderColor: 'var(--portal-border)' }}
              >
                <div className="max-w-[1320px] mx-auto px-5 sm:px-8 py-14 sm:py-16">
                  <div className="flex flex-wrap items-end justify-between gap-4 mb-9">
                    <div>
                      <p
                        className="text-xs font-mono mb-2"
                        style={{ color: 'var(--portal-accent)' }}
                      >
                        Em destaque
                      </p>
                      <h2 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight">
                        Primeiros registros do arquivo
                      </h2>
                    </div>

                    <button
                      type="button"
                      onClick={() => navigateTo('chronicles', 'all')}
                      className="inline-flex items-center gap-2 text-sm font-medium taillight-link cursor-pointer whitespace-nowrap"
                    >
                      <span>Ver todas as crônicas ({displayChronicles.length})</span>
                      <ArrowRight className="w-4 h-4" style={{ color: 'var(--portal-accent)' }} />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {displayChronicles.slice(0, 2).map((item, idx) => (
                      <ChronicleCard
                        key={item.id}
                        chronicle={item}
                        section={item.sectionId ? sectionMap[item.sectionId] : undefined}
                        index={idx}
                        featuredSpan={idx === 0 && Boolean(item.illustrationUrl)}
                        onOpen={(c) => setActiveChronicleId(c.id)}
                      />
                    ))}
                  </div>
                </div>
              </section>
            )}
          </motion.div>
        )}

        {/* ================================================================
            PAGES 2, 3, 4: CRÔNICAS / LINHA DO TEMPO / GALERIA
           ================================================================ */}
        {activePage !== 'home' && (
          <motion.section
            key={`page-${activePage}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-[1320px] mx-auto px-5 sm:px-8 py-10 sm:py-14"
          >
            {/* Dedicated Page Header (zero duplicated view buttons!) */}
            <div className="pb-8 border-b mb-8" style={{ borderColor: 'var(--portal-border)' }}>
              <div className="flex items-center gap-3 mb-3">
                <span className="crimson-slash-bar" aria-hidden="true" />
                <p
                  className="text-xs font-mono tracking-wide"
                  style={{ color: 'var(--portal-accent)' }}
                >
                  {activePage === 'chronicles'
                    ? `Arquivo · ${portalConfig.groupingLabel}`
                    : activePage === 'timeline'
                    ? 'Cronologia entre a Parte 1 e a Parte 2'
                    : 'Exposição visual'}
                </p>
              </div>

              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h1 className="font-serif text-4xl sm:text-5xl font-bold tracking-tight">
                    {activePage === 'chronicles'
                      ? 'Crônicas'
                      : activePage === 'timeline'
                      ? 'Linha do Tempo'
                      : 'Galeria de Ilustrações'}
                  </h1>
                  <p className="text-sm mt-2 max-w-2xl leading-relaxed" style={{ color: 'var(--portal-muted)' }}>
                    {activePage === 'chronicles'
                      ? `Leia todas as crônicas e fragmentos publicados no intervalo de ${portalConfig.siteTitle}, filtrando por ${portalConfig.groupingLabel.toLowerCase()}.`
                      : activePage === 'timeline'
                      ? 'Todos os acontecimentos reunidos na ordem em que foram registrados — role pela pista ou ative o percurso automático da largada até a Parte 2.'
                      : 'Todas as ilustrações e peças visuais reunidas — clique em qualquer imagem para ampliar e ler os detalhes.'}
                  </p>
                </div>

                <p className="text-xs font-mono tabular-nums" style={{ color: 'var(--portal-muted)' }}>
                  {filteredChronicles.length}{' '}
                  {filteredChronicles.length === 1 ? 'registro exibido' : 'registros exibidos'}
                </p>
              </div>
            </div>

            {/* Clean Section Filter Bar + Search (for Crônicas & Galeria; Linha do Tempo shows all events together) */}
            {activePage !== 'timeline' && (
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-10">
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                <button
                  type="button"
                  onClick={() => setSelectedSectionId('all')}
                  className="px-3.5 py-1.5 text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  style={{
                    backgroundColor:
                      selectedSectionId === 'all' ? 'var(--portal-text)' : 'transparent',
                    color:
                      selectedSectionId === 'all' ? 'var(--portal-bg)' : 'var(--portal-muted)',
                    borderColor:
                      selectedSectionId === 'all' ? 'var(--portal-text)' : 'var(--portal-border)',
                  }}
                >
                  Todas
                </button>

                {displaySections.map((sec) => {
                  const active = selectedSectionId === sec.id;
                  return (
                    <button
                      key={sec.id}
                      type="button"
                      onClick={() => setSelectedSectionId(sec.id)}
                      className="px-3.5 py-1.5 text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      style={{
                        backgroundColor: active ? 'var(--portal-text)' : 'transparent',
                        color: active ? 'var(--portal-bg)' : 'var(--portal-muted)',
                        borderColor: active ? 'var(--portal-text)' : 'var(--portal-border)',
                      }}
                    >
                      {sec.name}
                    </button>
                  );
                })}

                {hasUncategorized && (
                  <button
                    type="button"
                    onClick={() => setSelectedSectionId('uncategorized')}
                    className="px-3.5 py-1.5 text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    style={{
                      backgroundColor:
                        selectedSectionId === 'uncategorized'
                          ? 'var(--portal-text)'
                          : 'transparent',
                      color:
                        selectedSectionId === 'uncategorized'
                          ? 'var(--portal-bg)'
                          : 'var(--portal-muted)',
                      borderColor:
                        selectedSectionId === 'uncategorized'
                          ? 'var(--portal-text)'
                          : 'var(--portal-border)',
                    }}
                  >
                    Avulsos
                  </button>
                )}
              </div>

              <div className="relative w-full md:w-72 shrink-0">
                <Search
                  className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  style={{ color: 'var(--portal-muted)' }}
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar por título, data ou trecho..."
                  className="w-full pl-9 pr-3 py-2 text-xs border bg-transparent focus:outline-none"
                  style={{
                    borderColor: 'var(--portal-border)',
                    color: 'var(--portal-text)',
                  }}
                />
              </div>
            </div>
            )}

            {/* Page Content */}
            {loadingArchive && displayChronicles.length === 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="h-80 border animate-pulse"
                    style={{
                      borderColor: 'var(--portal-border)',
                      backgroundColor: 'var(--portal-surface)',
                    }}
                  />
                ))}
              </div>
            ) : filteredChronicles.length === 0 ? (
              <div
                className="p-14 border text-center"
                style={{
                  borderColor: 'var(--portal-border)',
                  backgroundColor: 'var(--portal-surface)',
                }}
              >
                <h2 className="font-serif text-3xl mb-2">Nenhum registro encontrado</h2>
                <p className="text-sm mb-6" style={{ color: 'var(--portal-muted)' }}>
                  Tente limpar o filtro atual ou buscar por outra palavra-chave.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedSectionId('all');
                    setSearchQuery('');
                  }}
                  className="px-4 py-2 text-xs font-medium border cursor-pointer"
                  style={{ borderColor: 'var(--portal-border-strong)' }}
                >
                  Limpar filtros
                </button>
              </div>
            ) : activePage === 'chronicles' ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredChronicles.map((item, idx) => (
                  <ChronicleCard
                    key={item.id}
                    chronicle={item}
                    section={item.sectionId ? sectionMap[item.sectionId] : undefined}
                    index={idx}
                    featuredSpan={item.featured || (idx === 0 && Boolean(item.illustrationUrl))}
                    onOpen={(c) => setActiveChronicleId(c.id)}
                  />
                ))}
              </div>
            ) : activePage === 'timeline' ? (
              <RacingTimelineView
                chronicles={timelineChronicles}
                sectionMap={sectionMap}
                partOneTitle={portalConfig.partOneTitle || 'Parte 1'}
                partTwoTitle={portalConfig.partTwoTitle || 'Parte 2'}
                onOpenChronicle={(c) => setActiveChronicleId(c.id)}
                onOpenGallery={() => navigateTo('gallery')}
              />
            ) : (
              /* GALLERY PAGE */
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredChronicles.map((item, idx) => {
                  const sec = item.sectionId ? sectionMap[item.sectionId] : undefined;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveChronicleId(item.id)}
                      className="aquiles-card group relative aspect-[4/3] border overflow-hidden text-left cursor-pointer"
                      style={{
                        borderColor: 'var(--portal-border)',
                        backgroundColor: 'var(--portal-surface)',
                      }}
                    >
                      <SmartIllustration
                        src={item.illustrationUrl}
                        driveFileId={item.illustrationDriveFileId}
                        alt={item.illustrationCaption || item.title || 'Ilustração da galeria'}
                        fallbackTitle={item.title || `Prancha ${idx + 1}`}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
                      <div className="absolute inset-x-0 bottom-0 p-5 text-[#F4EFE6]">
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#D6CFC4] mb-1">
                          {item.fictionalDate && (
                            <span className="font-mono tabular-nums">{item.fictionalDate}</span>
                          )}
                          {item.fictionalDate && sec && <span aria-hidden="true">·</span>}
                          {sec && <span>{sec.name}</span>}
                        </div>
                        {(item.title || item.illustrationCaption) && (
                          <p className="font-serif text-xl font-semibold leading-snug line-clamp-2">
                            {item.title || item.illustrationCaption}
                          </p>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </motion.section>
        )}
      </main>

      {/* QUIET EDITORIAL FOOTER */}
      <footer
        className="border-t"
        style={{ borderColor: 'var(--portal-border)' }}
      >
        <div className="max-w-[1320px] mx-auto px-5 sm:px-8 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs" style={{ color: 'var(--portal-muted)' }}>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-serif text-base" style={{ color: 'var(--portal-text)' }}>
              {portalConfig.siteTitle}
            </span>
            {portalConfig.authorName && (
              <>
                <span aria-hidden="true">·</span>
                <span>{portalConfig.authorName}</span>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-6">
            {portalConfig.instagramHandle && (
              <a
                href={portalConfig.instagramUrl || 'https://www.instagram.com/autoralunna/'}
                target="_blank"
                rel="noreferrer"
                className="hover:text-[var(--portal-text)] transition-colors"
              >
                Instagram ({portalConfig.instagramHandle})
              </a>
            )}
            <button
              type="button"
              onClick={handleOpenAdmin}
              className="hover:text-[var(--portal-text)] transition-colors cursor-pointer"
            >
              {user && isAdmin ? 'Abrir Painel ADM' : 'Acesso da Autora'}
            </button>
          </div>
        </div>
      </footer>

      {/* FULLSCREEN CHRONICLE READER / LIGHTBOX */}
      <ChronicleReaderModal
        chronicle={activeChronicle}
        section={activeChronicle?.sectionId ? sectionMap[activeChronicle.sectionId] : undefined}
        hasPrev={activeIndex > 0}
        hasNext={activeIndex >= 0 && activeIndex < readerPool.length - 1}
        onPrev={() => {
          if (activeIndex > 0) {
            setActiveChronicleId(readerPool[activeIndex - 1].id);
          }
        }}
        onNext={() => {
          if (activeIndex >= 0 && activeIndex < readerPool.length - 1) {
            setActiveChronicleId(readerPool[activeIndex + 1].id);
          }
        }}
        onClose={() => setActiveChronicleId(null)}
      />

      {/* ADMIN LOGIN MODAL */}
      <AdminLoginModal
        open={loginModalOpen}
        user={user}
        isAdmin={isAdmin}
        isDeactivated={isDeactivated}
        mustChangePassword={mustChangePassword}
        onClose={() => setLoginModalOpen(false)}
        onAdminReady={() => {
          setLoginModalOpen(false);
          setStudioOpen(true);
        }}
        onPasswordSetupComplete={() => {
          setMustChangePassword(false);
          setLoginModalOpen(false);
          setStudioOpen(true);
        }}
      />

      {/* ADMIN STUDIO WORKSPACE */}
      {user && isAdmin && !mustChangePassword && (
        <AdminStudioModal
          open={studioOpen}
          user={user}
          isBootstrappedAdmin={isBootstrappedAdmin}
          config={portalConfig}
          sections={allAdminSections}
          chronicles={allAdminChronicles}
          adminMembers={adminMembers}
          hasFirestoreData={hasFirestoreData}
          onClose={() => setStudioOpen(false)}
        />
      )}
    </div>
  );
}
