import React, { useState, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { useLanguage } from '../../context/LanguageContext';
import { Search, GraduationCap, Briefcase, MapPin, Shield } from 'lucide-react';

const TABS = [
  { key: 'college', label: 'By College', icon: <GraduationCap size={14} /> },
  { key: 'office', label: 'By Office Hub', icon: <Briefcase size={14} /> },
  { key: 'locality', label: 'By Locality', icon: <MapPin size={14} /> }
];

export const HeroSearch = () => {
  const { setFilters, selectedCity, cities, listings } = useApp();
  const { t } = useLanguage();
  const [query, setQuery] = useState('');
  const [activeHub, setActiveHub] = useState('college');

  const popularTags = useMemo(() => {
    if (selectedCity === 'All') {
      return [
        { label: 'Delhi', hub: 'locality', switchCity: 'Delhi' },
        { label: 'Bengaluru', hub: 'office', switchCity: 'Bengaluru' },
        { label: 'Pune', hub: 'office', switchCity: 'Pune' },
        { label: 'Hyderabad', hub: 'office', switchCity: 'Hyderabad' },
        { label: 'Bhubaneswar', hub: 'college', switchCity: 'Bhubaneswar' },
        { label: 'Jaipur', hub: 'college', switchCity: 'Jaipur' }
      ];
    }
    const cityObj = cities.find(c => c.city === selectedCity);
    const locs = (cityObj?.localities || []).filter(Boolean).slice(0, 4);
    if (locs.length > 0) {
      return locs.map(loc => ({ label: loc, hub: 'locality' }));
    }
    return [{ label: selectedCity, hub: 'locality' }];
  }, [selectedCity, cities]);

  const totalPanIndia = useMemo(
    () => cities.reduce((sum, c) => sum + (c.count || 0), 0) || listings.length,
    [cities, listings.length]
  );

  const handleSearch = () => {
    setFilters(prev => ({ ...prev, searchQuery: query, search: query, hubType: activeHub }));
  };

  const cityDisplay = selectedCity === 'All' ? 'India' : selectedCity;

  return (
    <section className="rn-hero rn-stack-hero">
      <div className="rn-hero-bg" />
      <div className="rn-hero-overlay" />

      <div className="rn-hero-content">

        <div className="rn-hero-badge">
          <Shield size={11} />
          {t('perk1Title')} · {selectedCity === 'All' ? `${cities.length || 25} Major Cities & Capitals` : selectedCity}
        </div>

        <h1 className="rn-hero-title rn-velocity-type">
          {selectedCity === 'All'
            ? 'Find Verified Hostels, PGs & Rooms Across India'
            : `Find Safe, Verified Rooms & PGs in ${cityDisplay}`}
        </h1>
        <p className="rn-hero-sub">
          {t('heroSub')}
        </p>

        <div className="rn-search-box">
          <div className="rn-search-tabs">
            {TABS.map(tTab => (
              <button
                key={tTab.key}
                className={`rn-search-tab ${activeHub === tTab.key ? 'active' : ''}`}
                onClick={() => setActiveHub(tTab.key)}
                id={`search-tab-${tTab.key}`}
              >
                {tTab.icon} {tTab.label}
              </button>
            ))}
          </div>

          <div className="rn-search-row">
            <Search size={18} color="#b0bac5" style={{ flexShrink: 0 }} />
            <input
              className="rn-search-input"
              placeholder={`Search locality, hostel, college or landmark in ${cityDisplay}...`}
              value={query}
              onChange={e => setQuery(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSearch()}
              id="hero-search-input"
            />
            <button className="rn-search-btn" onClick={handleSearch} id="hero-search-btn">
              <Search size={15} />
              {t('searchBtn')}
            </button>
          </div>
        </div>

        <div className="rn-popular-tags">
          <span className="rn-popular-label">{t('popularSearches')}</span>
          {popularTags.map(p => (
            <button
              key={p.label}
              className="rn-popular-tag"
              onClick={() => {
                setActiveHub(p.hub);
                setQuery(p.label);
                setFilters(prev => ({ ...prev, searchQuery: p.label, search: p.label, hubType: p.hub }));
              }}
              id={`popular-tag-${p.label.replace(/\s+/g, '-').toLowerCase()}`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="rn-hero-stats">
          <div className="rn-stat">
            <div className="rn-stat-num">{totalPanIndia}+</div>
            <div className="rn-stat-label">Live DB Properties</div>
          </div>
          <div className="rn-stat">
            <div className="rn-stat-num">{cities.length || 25}</div>
            <div className="rn-stat-label">Cities & Capitals</div>
          </div>
          <div className="rn-stat">
            <div className="rn-stat-num">4.5★</div>
            <div className="rn-stat-label">Verified Rating</div>
          </div>
        </div>

      </div>
    </section>
  );
};
