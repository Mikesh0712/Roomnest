import React, { useState, useEffect, lazy, Suspense } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { useLanguage } from './context/LanguageContext';
import { Navbar } from './components/common/Navbar';
import { Footer } from './components/common/Footer';
import { LandingHome } from './components/home/LandingHome';
import { FilterBar } from './components/listings/FilterBar';
import { ListingCard } from './components/listings/ListingCard';
import { InteractiveMap } from './components/listings/InteractiveMap';
import { SmoothScrollStage } from './components/common/SmoothScrollStage';
import { CostCalculator } from './components/home/CostCalculator';
import { PropertyMediaPlaceholder } from './components/common/PropertyMediaPlaceholder';
import { fetchPropertyByIdApi } from './services/api';
import { Sparkles, MapPin, Shield, Wifi, Truck, Coffee, Home, Layers, Users, CheckSquare, X, ArrowRight } from 'lucide-react';

// Code-split heavy tabs & modals for faster first paint on 4G mobile
const RelocationHub = lazy(() => import('./components/relocation/RelocationHub').then(m => ({ default: m.RelocationHub })));
const TenantForum = lazy(() => import('./components/forum/TenantForum').then(m => ({ default: m.TenantForum })));
const DashboardManager = lazy(() => import('./components/dashboard/DashboardManager').then(m => ({ default: m.DashboardManager })));
const ComparisonModal = lazy(() => import('./components/comparison/ComparisonModal').then(m => ({ default: m.ComparisonModal })));
const PropertyDetailModal = lazy(() => import('./components/property/PropertyDetailModal').then(m => ({ default: m.PropertyDetailModal })));
const VisitBookingModal = lazy(() => import('./components/property/VisitBookingModal').then(m => ({ default: m.VisitBookingModal })));
const AuthModal = lazy(() => import('./components/common/AuthModal').then(m => ({ default: m.AuthModal })));
const RLConciergeWidget = lazy(() => import('./components/common/RLConciergeWidget').then(m => ({ default: m.RLConciergeWidget })));

const TabFallback = () => (
  <div style={{ padding: '56px 24px', textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
    Loading module...
  </div>
);

const MainContent = () => {
  const {
    listings,
    loadingListings,
    listingsError,
    reloadListings,
    selectedCity,
    filters,
    activeTab,
    setActiveTab,
    setSelectedProperty,
    setActiveListing,
    setPropertyModalOpen,
    toastMessage,
    theme,
    compareList,
    setIsCompareModalOpen,
    clearCompare
  } = useApp();

  const { t } = useLanguage();
  const [viewMode, setViewMode] = useState('split');
  const [visibleCount, setVisibleCount] = useState(24);

  // Preload heavy secondary tab chunks on idle so switching to Forum / Relocation feels instant
  useEffect(() => {
    const preload = () => {
      import('./components/forum/TenantForum');
      import('./components/relocation/RelocationHub');
      import('./components/dashboard/DashboardManager');
    };
    const timer = setTimeout(preload, 900);
    return () => clearTimeout(timer);
  }, []);

  // Reset visible card window when city or filters change
  useEffect(() => {
    setVisibleCount(24);
  }, [selectedCity, filters.propertyType, filters.tenantType, filters.maxRent, filters.search, filters.searchQuery, filters.commuteHub, filters.verifiedOnly, filters.availableOnly]);

  const PERKS = [
    { icon: <Shield size={20} />, title: t('perk1Title'), sub: t('perk1Sub') },
    { icon: <Sparkles size={20} />, title: t('perk2Title'), sub: t('perk2Sub') },
    { icon: <Users size={20} />, title: t('perk3Title'), sub: t('perk3Sub') },
    { icon: <Coffee size={20} />, title: t('perk4Title'), sub: t('perk4Sub') },
  ];

  // Filter listings based on user filter options
  const filteredListings = listings.filter(item => {
    // 1. Max Rent Filter
    if (filters.maxRent && Number(item.rent || 0) > filters.maxRent) return false;

    // 2. Property Type Filter
    if (filters.propertyType && filters.propertyType !== 'All') {
      const target = filters.propertyType.toLowerCase();
      const pType = (item.propertyType || '').toLowerCase();
      const pTitle = (item.title || '').toLowerCase();
      const full = `${pType} ${pTitle}`;

      if (target === 'pg') {
        if (!full.includes('pg') && !full.includes('hostel') && !full.includes('paying guest') && !full.includes('studio')) return false;
      } else if (target === 'flat' || target === '1bhk') {
        if (!full.includes('flat') && !full.includes('bhk') && !full.includes('apartment')) return false;
      } else if (target === 'room') {
        if (!full.includes('room') && !full.includes('sharing') && !full.includes('hostel')) return false;
      } else if (target === 'studio') {
        if (!full.includes('studio') && !full.includes('1bhk')) return false;
      } else {
        if (!full.includes(target)) return false;
      }
    }

    // 3. Tenant / Gender Preference Filter
    if (filters.tenantType && filters.tenantType !== 'All') {
      const target = filters.tenantType.toLowerCase();
      const suitable = Array.isArray(item.suitableFor) ? item.suitableFor.join(' ').toLowerCase() : '';
      const text = `${item.tenantType || ''} ${item.genderPreference || ''} ${item.title || ''} ${suitable}`.toLowerCase();
      
      if (target === 'boys') {
        if (!text.includes('boy') && !text.includes('bachelor') && !text.includes('unisex') && !text.includes('male')) return false;
      } else if (target === 'girls') {
        if (!text.includes('girl') && !text.includes('female') && !text.includes('unisex') && !text.includes('women')) return false;
      } else if (target === 'family') {
        if (!text.includes('family') && !text.includes('couple') && !text.includes('2bhk') && !text.includes('3bhk')) return false;
      } else if (target === 'unisex') {
        if (!text.includes('unisex')) return false;
      } else {
        if (!text.includes(target)) return false;
      }
    }

    // 4. Verified Only Filter
    if (filters.verifiedOnly) {
      if (!item.verifiedOwner && !item.verificationStatus?.toLowerCase().includes('verified')) return false;
    }

    // 5. Available Only Filter
    if (filters.availableOnly) {
      if (item.isAvailable === false) return false;
    }

    // 6. Search Query Filter
    if (filters.search || filters.searchQuery) {
      const q = (filters.search || filters.searchQuery).toLowerCase();
      const searchable = `${item.title || ''} ${item.locality || ''} ${item.address || ''} ${item.propertyType || ''}`.toLowerCase();
      if (!searchable.includes(q)) return false;
    }

    // 7. Commute / Hub Filter
    if (filters.commuteHub && filters.commuteHub !== 'All') {
      const hubText = `${item.title || ''} ${item.description || ''} ${item.locality || ''} ${item.landmark || ''} ${typeof item.nearbyHub === 'string' ? item.nearbyHub : item.nearbyHub?.name || ''}`.toLowerCase();
      if (filters.commuteHub === 'college' && !/college|univ|campus|kiit|du\b|iit|nit|vit|manipal|allen|coaching|student|hostel/.test(hubText)) return false;
      if (filters.commuteHub === 'metro' && !/metro|station|railway|marg|junction|cross|road|nagar|sector/.test(hubText)) return false;
      if (filters.commuteHub === 'office' && !/it\b|tech|park|cyber|hitec|hinjewadi|koramangala|whitefield|infopark|dlf|electronic|software|sez|phase/.test(hubText)) return false;
    }
    return true;
  });

  // Auto-open shared property link (?property=<id>) on load
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sharedId = params.get('property');
    if (!sharedId) return;

    const match = listings.find(l => l.id === sharedId || l._id === sharedId);
    if (match) {
      setSelectedProperty(match);
      setActiveListing(match);
      setPropertyModalOpen(true);
      return;
    }

    if (!loadingListings) {
      fetchPropertyByIdApi(sharedId)
        .then(res => {
          if (res?.data) {
            setSelectedProperty(res.data);
            setActiveListing(res.data);
            setPropertyModalOpen(true);
          }
        })
        .catch(() => {});
    }
  }, [listings.length, loadingListings]);

  // Apply theme to document
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  return (
    <div className={`rn-main-mobile-pad`} style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--surface-2)' }}>

      {/* Toast */}
      {toastMessage && (
        <div className="rn-toast">
          <Sparkles size={15} color="#4dffd8" />
          {toastMessage}
        </div>
      )}

      {/* Navbar */}
      <Navbar />

      {/* Main Content */}
      <SmoothScrollStage activeTab={activeTab}>
      <main className="rn-main-mobile-pad" style={{ flex: 1 }}>

        {activeTab === 'listings' && (
          <>
            <LandingHome />

            {/* Stacking Glass Pane wrapping Perks + Filters + Listings */}
            <div className="rn-stack-pane" id="properties-results">
            {/* Perks Strip */}
            <div className="rn-perks-strip">
              <div className="rn-perks-inner">
                {PERKS.map(p => (
                  <div className="rn-perk rn-rack-focus" key={p.title}>
                    <div className="rn-perk-icon">{p.icon}</div>
                    <div>
                      <div className="rn-perk-title">{p.title}</div>
                      <div className="rn-perk-sub">{p.sub}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Filter Bar */}
            <FilterBar viewMode={viewMode} setViewMode={setViewMode} />

            {/* Listings + Map */}
            <div className="rn-listings-area">
              <div className="rn-listings-header">
                <p className="rn-listings-count rn-kinetic-heading">
                  {t('showing')} <strong>{filteredListings.length}</strong> {t('of')} {listings.length} {t('propertiesInBBSR')} · {selectedCity === 'All' ? 'Across India' : selectedCity}
                </p>
              </div>

              {loadingListings ? (
                <div className="rn-empty" style={{ margin: '24px 0' }}>
                  <div className="rn-empty-icon">⏳</div>
                  <div className="rn-empty-title">Loading verified properties from MongoDB...</div>
                  <div className="rn-empty-sub">Fetching live availability, rents & coordinates.</div>
                </div>
              ) : listingsError ? (
                <div className="rn-empty" style={{ margin: '24px 0' }}>
                  <div className="rn-empty-icon">⚠️</div>
                  <div className="rn-empty-title">Could not load properties</div>
                  <div className="rn-empty-sub">{listingsError}</div>
                  <button
                    onClick={reloadListings}
                    style={{ marginTop: 12, padding: '8px 18px', borderRadius: 10, border: 'none', background: 'var(--teal)', color: 'white', fontWeight: 700, cursor: 'pointer' }}
                  >
                    Retry Database Fetch
                  </button>
                </div>
              ) : viewMode === 'split' ? (
                <div className="rn-listings-grid-split">
                  <div className="rn-listings-cards-col">
                    {filteredListings.length > 0 ? (
                      <>
                        {filteredListings.slice(0, visibleCount).map(item => (
                          <ListingCard key={item.id} listing={item} />
                        ))}
                        {filteredListings.length > visibleCount && (
                          <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: '12px 0 24px' }}>
                            <button
                              type="button"
                              onClick={() => setVisibleCount(c => c + 24)}
                              style={{ padding: '11px 24px', borderRadius: 12, border: '1px solid var(--border-col)', background: 'var(--surface)', color: 'var(--teal)', fontWeight: 700, fontSize: 13, cursor: 'pointer', boxShadow: 'var(--card-shadow)' }}
                            >
                              Show More Properties ({filteredListings.length - visibleCount} remaining)
                            </button>
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="rn-empty" style={{ gridColumn: '1/-1' }}>
                        <div className="rn-empty-icon">🏠</div>
                        <div className="rn-empty-title">No matching properties found</div>
                        <div className="rn-empty-sub">Try adjusting your filters or budget slider.</div>
                      </div>
                    )}
                  </div>
                  <div className="rn-listings-map-col">
                    <div className="rn-map-panel" style={{ height: '100%' }}>
                      <InteractiveMap />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="rn-listings-cards-col">
                  {filteredListings.length > 0 ? (
                    <>
                      {filteredListings.slice(0, visibleCount).map(item => (
                        <ListingCard key={item.id} listing={item} />
                      ))}
                      {filteredListings.length > visibleCount && (
                        <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: '12px 0 24px' }}>
                          <button
                            type="button"
                            onClick={() => setVisibleCount(c => c + 24)}
                            style={{ padding: '11px 24px', borderRadius: 12, border: '1px solid var(--border-col)', background: 'var(--surface)', color: 'var(--teal)', fontWeight: 700, fontSize: 13, cursor: 'pointer', boxShadow: 'var(--card-shadow)' }}
                          >
                            Show More Properties ({filteredListings.length - visibleCount} remaining)
                          </button>
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="rn-empty" style={{ gridColumn: '1/-1' }}>
                      <div className="rn-empty-icon">🏠</div>
                      <div className="rn-empty-title">No matching properties found</div>
                      <div className="rn-empty-sub">Try adjusting your filters or budget slider.</div>
                    </div>
                  )}
                </div>
              )}
            </div>
            </div>

            {/* Cost Calculator Section */}
            <div className="rn-calc-pane" id="cost-calculator-section">
              <div style={{ maxWidth: 1280, margin: '0 auto', padding: '0 24px' }}>
                <div style={{ marginBottom: 24 }}>
                  <div className="rn-section-label">💰 Financial Planning</div>
                  <h2 className="rn-section-title rn-kinetic-heading rn-velocity-type">{t('calculatorTitle')}</h2>
                  <p className="rn-section-sub rn-rack-focus">{t('calculatorSub')}</p>
                </div>
                <CostCalculator />
              </div>
            </div>
          </>
        )}

        <Suspense fallback={<TabFallback />}>
          {activeTab === 'community' && <TenantForum />}
          {activeTab === 'relocation' && <RelocationHub />}
          {activeTab === 'dashboard' && <DashboardManager />}
        </Suspense>

      </main>
      </SmoothScrollStage>

      {/* Floating Property Comparison Bar */}
      {compareList.length > 0 && (
        <div className="rn-compare-tray animate-slide-up">
          <div className="rn-compare-tray-inner">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-teal-500 text-white rounded-xl flex items-center justify-center font-bold text-sm shadow-sm">
                {compareList.length}
              </div>
              <div>
                <h4 className="font-extrabold text-slate-900 text-xs">
                  {compareList.length === 1 ? '1 Property Selected' : `${compareList.length} Properties in Comparison`}
                </h4>
                <p className="text-[11px] text-slate-500">
                  {compareList.length < 2 ? 'Select 1 more to unlock radar & service comparison' : 'Ready for side-by-side radar & services comparison'}
                </p>
              </div>
            </div>

            {/* Selected Thumbnails */}
            <div className="hidden sm:flex items-center gap-2">
              {compareList.map(item => (
                <div key={item.id} className="relative group">
                  {item.images && item.images[0] ? (
                    <img
                      src={item.images[0]}
                      alt={item.title}
                      className="w-10 h-10 rounded-xl object-cover border-2 border-teal-500 shadow-sm"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-xl overflow-hidden border-2 border-teal-500 shadow-sm">
                      <PropertyMediaPlaceholder city={item.city} locality={item.locality} propertyType={item.propertyType} compact />
                    </div>
                  )}
                  <button
                    onClick={() => clearCompare()}
                    className="absolute -top-1.5 -right-1.5 bg-slate-800 text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <X size={10} />
                  </button>
                </div>
              ))}
            </div>

            {/* Actions */}
            <div className="flex items-center gap-2">
              <button
                onClick={clearCompare}
                className="text-xs font-semibold text-slate-500 hover:text-slate-700 px-3 py-2"
              >
                {t('clearCompare')}
              </button>
              <button
                onClick={() => setIsCompareModalOpen(true)}
                disabled={compareList.length < 2}
                className={`flex items-center gap-2 font-bold px-5 py-2.5 rounded-xl text-xs shadow-md transition-all ${
                  compareList.length >= 2
                    ? 'bg-teal-600 hover:bg-teal-700 text-white shadow-teal-600/20'
                    : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                }`}
                id="open-compare-btn"
              >
                <span>{t('compareNow')}</span>
                <ArrowRight size={14} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Lazy-Loaded Modals & Concierge */}
      <Suspense fallback={null}>
        <PropertyDetailModal />
        <VisitBookingModal />
        <ComparisonModal />
        <AuthModal />
        <RLConciergeWidget />
      </Suspense>

      {/* Footer */}
      <Footer />

      {/* Mobile Bottom Nav */}
      <nav className="rn-mobile-nav">
        <button className={`rn-mobile-nav-btn ${activeTab === 'listings' ? 'active' : ''}`} onClick={() => setActiveTab('listings')}>
          <Home size={20} />
          <span>Find</span>
        </button>
        <button className={`rn-mobile-nav-btn ${activeTab === 'community' ? 'active' : ''}`} onClick={() => setActiveTab('community')}>
          <Users size={20} />
          <span>Forum</span>
        </button>
        <button className={`rn-mobile-nav-btn ${activeTab === 'relocation' ? 'active' : ''}`} onClick={() => setActiveTab('relocation')}>
          <Truck size={20} />
          <span>Services</span>
        </button>
        <button className={`rn-mobile-nav-btn ${activeTab === 'dashboard' ? 'active' : ''}`} onClick={() => setActiveTab('dashboard')}>
          <Layers size={20} />
          <span>Dashboard</span>
        </button>
      </nav>

    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <MainContent />
    </AppProvider>
  );
}

