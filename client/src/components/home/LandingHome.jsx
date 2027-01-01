import React, { useState, useMemo, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import {
  MapPin,
  Search,
  ShieldCheck,
  Calculator,
  Truck,
  Users,
  ArrowRight,
  Building2,
  CheckCircle2,
  SlidersHorizontal,
  Compass,
  Lock,
  ChevronDown
} from 'lucide-react';

const FALLBACK_CITIES = [
  'Delhi', 'Bengaluru', 'Pune', 'Hyderabad', 'Mumbai', 'Chennai',
  'Kolkata', 'Bhubaneswar', 'Jaipur', 'Ahmedabad', 'Chandigarh',
  'Indore', 'Kota', 'Gurgaon', 'Greater Noida', 'Dehradun',
  'Kochi', 'Coimbatore', 'Vadodara', 'Lucknow', 'Patna',
  'Bhopal', 'Guwahati', 'Thiruvananthapuram', 'Manipal'
];

const FEATURED_HUBS = [
  { city: 'Delhi', tag: 'DU North & South Campus · UPSC' },
  { city: 'Bengaluru', tag: 'Koramangala · Whitefield · HSR' },
  { city: 'Pune', tag: 'Hinjewadi · Viman Nagar · Wakad' },
  { city: 'Hyderabad', tag: 'HITEC City · Gachibowli · Madhapur' },
  { city: 'Mumbai', tag: 'Andheri West · Powai · Suburbs' },
  { city: 'Bhubaneswar', tag: 'Patia · KIIT · Infocity' },
  { city: 'Chennai', tag: 'Guindy · OMR · Adyar' },
  { city: 'Jaipur', tag: 'MI Road · Malviya Nagar' }
];

export const LandingHome = ({ onExplore }) => {
  const { cities, selectedCity, setSelectedCity, filters, setFilters, setActiveTab } = useApp();

  const [cityChoice, setCityChoice] = useState(selectedCity || 'All');
  const [rentalType, setRentalType] = useState(filters.propertyType || 'All');
  const [tenantPref, setTenantPref] = useState(filters.tenantType || 'All');
  const [maxBudget, setMaxBudget] = useState(filters.maxRent || 35000);
  const [keyword, setKeyword] = useState(filters.search || '');

  // Keep Hero Finder synced when Navbar city or filters change
  useEffect(() => {
    setCityChoice(selectedCity || 'All');
  }, [selectedCity]);

  useEffect(() => {
    setRentalType(filters.propertyType || 'All');
    setTenantPref(filters.tenantType || 'All');
    setMaxBudget(filters.maxRent || 35000);
    setKeyword(filters.search || filters.searchQuery || '');
  }, [filters.propertyType, filters.tenantType, filters.maxRent, filters.search, filters.searchQuery]);

  const cityOptions = useMemo(() => {
    if (cities.length > 0) return cities.map(c => ({ city: c.city, count: c.count }));
    return FALLBACK_CITIES.map(city => ({ city, count: null }));
  }, [cities]);

  const totalProps = useMemo(
    () => cities.reduce((sum, c) => sum + (c.count || 0), 0) || 145,
    [cities]
  );

  const scrollToResults = () => {
    const target = document.getElementById('properties-results');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleShowProperties = (e) => {
    if (e) e.preventDefault();
    setSelectedCity(cityChoice);
    setFilters(prev => ({
      ...prev,
      propertyType: rentalType,
      tenantType: tenantPref,
      maxRent: Number(maxBudget),
      search: keyword.trim(),
      searchQuery: keyword.trim()
    }));
    if (onExplore) onExplore();
    else scrollToResults();
  };

  const handleQuickCity = (cityName) => {
    setSelectedCity(cityName);
    setCityChoice(cityName);
    setFilters(prev => ({
      ...prev,
      propertyType: 'All',
      tenantType: 'All',
      maxRent: 35000,
      search: '',
      searchQuery: ''
    }));
    if (onExplore) onExplore();
    else scrollToResults();
  };

  return (
    <div className="rn-landing">
      {/* 1. Architectural Sticky Hero with Multi-Need Finder */}
      <section className="rn-hero rn-stack-hero" style={{ minHeight: 'calc(100vh - 68px)' }}>
        <div className="rn-hero-bg" />
        <div className="rn-hero-overlay" />

        <div className="rn-hero-content" style={{ paddingTop: 56, paddingBottom: 64 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.1fr) minmax(0, 0.9fr)', gap: 40, alignItems: 'center' }} className="rn-landing-hero-grid">
            {/* Left Copy */}
            <div>
              <div className="rn-hero-badge">
                <ShieldCheck size={12} />
                Pan-India Verified Living · {cityOptions.length} Cities & Capitals
              </div>

              <h1 className="rn-hero-title rn-velocity-type" style={{ fontSize: 'clamp(34px, 4.4vw, 56px)', maxWidth: 640 }}>
                Zero Brokers. True Costs. <span>Verified Stays</span> Across India.
              </h1>

              <p className="rn-hero-sub" style={{ maxWidth: 520, marginBottom: 28 }}>
                Tell us your city, budget, and rental style once. RoomNest filters audited PGs, hostels, and flats with live maps, total monthly cost calculators, relocation services, and ₹499 refundable room-hold escrow.
              </p>

              <div className="rn-hero-stats" style={{ marginTop: 8, flexWrap: 'wrap', gap: 28 }}>
                <div>
                  <div style={{ fontSize: 28, fontWeight: 800, color: '#fff', fontFamily: 'var(--font-h)' }}>{totalProps}+</div>
                  <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.68)', textTransform: 'uppercase', letterSpacing: 0.6 }}>Seeded Listings</div>
                </div>
                <div>
                  <div style={{ fontSize: 28, fontWeight: 800, color: '#4dffd8', fontFamily: 'var(--font-h)' }}>{cityOptions.length}</div>
                  <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.68)', textTransform: 'uppercase', letterSpacing: 0.6 }}>Major Cities</div>
                </div>
                <div>
                  <div style={{ fontSize: 28, fontWeight: 800, color: '#fff', fontFamily: 'var(--font-h)' }}>5</div>
                  <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.68)', textTransform: 'uppercase', letterSpacing: 0.6 }}>City Services</div>
                </div>
              </div>
            </div>

            {/* Right Interactive Needs Configurator Card */}
            <form
              onSubmit={handleShowProperties}
              style={{
                background: 'var(--surface)',
                color: 'var(--text-primary)',
                borderRadius: 20,
                padding: 24,
                border: '1px solid var(--border-col)',
                boxShadow: '0 24px 60px rgba(15, 23, 42, 0.35)',
                display: 'flex',
                flexDirection: 'column',
                gap: 14
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--border-col)', paddingBottom: 12 }}>
                <div>
                  <div style={{ fontSize: 16, fontWeight: 800, fontFamily: 'var(--font-h)' }}>Plan Your Stay</div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>Pick your preferences to jump straight to matching rooms</div>
                </div>
                <SlidersHorizontal size={18} color="var(--teal)" />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sec)', display: 'block', marginBottom: 5 }}>City</label>
                  <div className="rn-select-wrap full">
                    <select
                      value={cityChoice}
                      onChange={e => setCityChoice(e.target.value)}
                      id="home-city-select"
                      className="rn-custom-select"
                      style={{ width: '100%', padding: '10px 12px', borderRadius: 10, border: '1px solid var(--border-col)', background: 'var(--surface-2)', color: 'var(--text-primary)', fontSize: 13, fontWeight: 600, outline: 'none' }}
                    >
                      <option value="All">All India</option>
                      {cityOptions.map(c => (
                        <option key={c.city} value={c.city}>
                          {c.city}
                        </option>
                      ))}
                    </select>
                    <ChevronDown size={14} className="rn-select-chevron" />
                  </div>
                </div>

                <div>
                  <label style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sec)', display: 'block', marginBottom: 5 }}>Rental Type</label>
                  <div className="rn-select-wrap full">
                    <select
                      value={rentalType}
                      onChange={e => setRentalType(e.target.value)}
                      id="home-type-select"
                      className="rn-custom-select"
                      style={{ width: '100%', padding: '10px 12px', borderRadius: 10, border: '1px solid var(--border-col)', background: 'var(--surface-2)', color: 'var(--text-primary)', fontSize: 13, fontWeight: 600, outline: 'none' }}
                    >
                      <option value="All">All Types</option>
                      <option value="PG">PG / Co-Living</option>
                      <option value="Room">Private / Shared Room</option>
                      <option value="Flat">Flat / Apartment</option>
                      <option value="1BHK">1BHK</option>
                      <option value="Studio">Studio</option>
                    </select>
                    <ChevronDown size={14} className="rn-select-chevron" />
                  </div>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sec)', display: 'block', marginBottom: 5 }}>Who Is Staying?</label>
                  <div className="rn-select-wrap full">
                    <select
                      value={tenantPref}
                      onChange={e => setTenantPref(e.target.value)}
                      id="home-tenant-select"
                      className="rn-custom-select"
                      style={{ width: '100%', padding: '10px 12px', borderRadius: 10, border: '1px solid var(--border-col)', background: 'var(--surface-2)', color: 'var(--text-primary)', fontSize: 13, fontWeight: 600, outline: 'none' }}
                    >
                      <option value="All">Anyone</option>
                      <option value="Boys">Boys / Bachelors</option>
                      <option value="Girls">Girls / Women</option>
                      <option value="Unisex">Unisex Co-Living</option>
                      <option value="Family">Family</option>
                    </select>
                    <ChevronDown size={14} className="rn-select-chevron" />
                  </div>
                </div>

                <div>
                  <label style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sec)', display: 'block', marginBottom: 5 }}>Locality / Landmark</label>
                  <input
                    type="text"
                    placeholder="e.g. Koramangala, DU"
                    value={keyword}
                    onChange={e => setKeyword(e.target.value)}
                    style={{ width: '100%', padding: '10px 12px', borderRadius: 10, border: '1px solid var(--border-col)', background: 'var(--surface-2)', color: 'var(--text-primary)', fontSize: 13 }}
                  />
                </div>
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 700, color: 'var(--text-sec)', marginBottom: 6 }}>
                  <span>Monthly Budget Cap</span>
                  <span style={{ color: 'var(--teal)' }}>Up to ₹{Number(maxBudget).toLocaleString('en-IN')}/mo</span>
                </div>
                <input
                  type="range"
                  className="rn-rent-slider"
                  min={3500}
                  max={35000}
                  step={500}
                  value={maxBudget}
                  onChange={e => setMaxBudget(Number(e.target.value))}
                />
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10.5, color: 'var(--text-muted)', marginTop: 4 }}>
                  <span>₹3,500</span>
                  <span>₹35,000</span>
                </div>
              </div>

              <button
                type="submit"
                id="home-show-properties-btn"
                style={{
                  width: '100%',
                  padding: '13px 18px',
                  borderRadius: 12,
                  border: 'none',
                  background: 'var(--teal)',
                  color: '#fff',
                  fontSize: 14,
                  fontWeight: 800,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  boxShadow: '0 10px 24px rgba(0, 168, 150, 0.28)'
                }}
              >
                <Search size={16} />
                <span>Show Properties</span>
                <ArrowRight size={16} />
              </button>
            </form>
          </div>
          {/* 3. City Exploration Hub Strip */}
        </div>
      </section>

      {/* 2. Architectural Glass Pane: Explore Major Cities */}
      <section className="rn-stack-pane" style={{ padding: '64px 24px' }}>
        <div style={{ maxWidth: 1280, margin: '0 auto' }}>
          <div style={{ marginBottom: 28 }}>
            <div className="rn-section-label"><Compass size={12} /> Pan-India Network</div>
            <h2 className="rn-section-title rn-kinetic-heading rn-velocity-type">Explore Major Student & IT Hubs</h2>
            <p className="rn-section-sub rn-rack-focus">
              Select a city to view verified stays, live OpenStreetMap pins, total cost calculators, and local tiffin/mover partners.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {FEATURED_HUBS.map(hub => {
              const meta = cities.find(c => c.city === hub.city);
              return (
                <button
                  key={hub.city}
                  type="button"
                  onClick={() => handleQuickCity(hub.city)}
                  style={{
                    textAlign: 'left',
                    padding: '20px',
                    borderRadius: 16,
                    border: '1px solid var(--border-col)',
                    background: 'var(--surface)',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                    boxShadow: 'var(--card-shadow)',
                    transition: 'transform 0.2s ease, border-color 0.2s ease'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                    <span style={{ fontSize: 17, fontWeight: 800, color: 'var(--text-primary)', fontFamily: 'var(--font-h)' }}>{hub.city}</span>
                    <MapPin size={15} color="var(--teal)" />
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{hub.tag}</div>
                  <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--teal)', display: 'flex', alignItems: 'center', gap: 5, marginTop: 4 }}>
                    <span>{meta ? `${meta.count} properties` : 'Explore stays'}</span>
                    <ArrowRight size={12} />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. Why RoomNest Beats Legacy PG Apps */}
      <section className="rn-calc-pane" style={{ padding: '56px 24px' }}>
        <div style={{ maxWidth: 1280, margin: '0 auto' }}>
          <div style={{ marginBottom: 28 }}>
            <div className="rn-section-label"><CheckCircle2 size={12} /> Built For Transparency</div>
            <h2 className="rn-section-title rn-kinetic-heading rn-velocity-type">Everything After You Find The Room</h2>
            <p className="rn-section-sub rn-rack-focus">
              Most portals stop at a phone number. RoomNest covers discovery, true monthly budgeting, safe escrow holds, and day-one move-in services.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                icon: <Calculator size={22} color="var(--teal)" />,
                title: 'True Monthly Cost Calculator',
                desc: 'Combine rent, electricity units, tiffin meals, laundry, and fiber WiFi before you visit — zero surprise bills on move-in day.',
                action: 'Open Calculator & Map',
                onClick: () => document.getElementById('cost-calculator-section')?.scrollIntoView({ behavior: 'smooth' })
              },
              {
                icon: <Lock size={22} color="var(--teal)" />,
                title: '₹499 Refundable Room Escrow',
                desc: 'Lock a preferred bed safely with HMAC-verified escrow holds instead of transferring cash advances to unverified strangers.',
                action: 'Browse Audited Stays',
                onClick: scrollToResults
              },
              {
                icon: <Truck size={22} color="var(--teal)" />,
                title: 'City-Matched Relocation Partners',
                desc: 'Switch cities and instantly view local tiffin kitchens, packers & movers, doorstep laundry, and broadband installers.',
                action: 'Explore City Services',
                onClick: () => setActiveTab('relocation')
              }
            ].map(card => (
              <div
                key={card.title}
                style={{
                  background: 'var(--surface)',
                  border: '1px solid var(--border-col)',
                  borderRadius: 18,
                  padding: 24,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 16,
                  boxShadow: 'var(--card-shadow)'
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div style={{ width: 44, height: 44, borderRadius: 12, background: 'var(--teal-light)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {card.icon}
                  </div>
                  <h3 style={{ fontSize: 18, fontWeight: 800, color: 'var(--text-primary)' }}>{card.title}</h3>
                  <p style={{ fontSize: 13.5, color: 'var(--text-sec)', lineHeight: 1.6 }}>{card.desc}</p>
                </div>
                <button
                  type="button"
                  onClick={card.onClick}
                  style={{
                    alignSelf: 'flex-start',
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--teal)',
                    fontSize: 13,
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 5,
                    padding: 0
                  }}
                >
                  <span>{card.action}</span>
                  <ArrowRight size={14} />
                </button>
              </div>
            ))}
          </div>

          {/* Roommate & Owner Callout Band */}
          <div
            style={{
              marginTop: 40,
              padding: '28px 32px',
              borderRadius: 20,
              background: 'var(--navy)',
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 20
            }}
          >
            <div>
              <div style={{ fontSize: 20, fontWeight: 800, fontFamily: 'var(--font-h)' }}>
                Looking to split rent with a verified roommate?
              </div>
              <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.72)', marginTop: 4 }}>
                Browse or post roommate requests across 25 cities on the MongoDB-backed Community Forum.
              </div>
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => setActiveTab('community')}
                style={{ padding: '11px 18px', borderRadius: 10, border: 'none', background: 'var(--teal)', color: '#fff', fontSize: 13, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}
              >
                <Users size={15} /> Open Roommate Forum
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('dashboard')}
                style={{ padding: '11px 18px', borderRadius: 10, border: '1px solid rgba(255,255,255,0.28)', background: 'transparent', color: '#fff', fontSize: 13, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}
              >
                <Building2 size={15} /> List Your Property
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
