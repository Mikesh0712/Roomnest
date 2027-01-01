import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { fetchNearbyServicesApi, bookServiceApi } from '../../services/api';
import {
  Truck,
  Utensils,
  Shirt,
  Wifi,
  Wrench,
  CheckCircle2,
  Phone,
  Calculator,
  ShieldCheck,
  MapPin,
  X,
  Star,
  Clock
} from 'lucide-react';

const TIER1_CITIES = new Set(['Mumbai', 'Delhi', 'Bengaluru', 'Gurgaon', 'Hyderabad', 'Pune', 'Chennai']);

const parseNumericPrice = (priceRange = '') => {
  const m = String(priceRange).replace(/,/g, '').match(/\d{3,5}/);
  return m ? Number(m[0]) : 1500;
};

export const RelocationHub = () => {
  const { selectedCity, currentUser, showToast } = useApp();
  const [activeTab, setActiveTab] = useState('tiffin'); // 'tiffin' | 'movers' | 'homeservices'
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);

  // Packers & Movers Calculator State (city-tier aware)
  const [bhkSize, setBhkSize] = useState('single');
  const [distanceKm, setDistanceKm] = useState(6);

  // Service Booking Modal State
  const [bookingTarget, setBookingTarget] = useState(null);
  const [customerName, setCustomerName] = useState(currentUser?.name || '');
  const [customerPhone, setCustomerPhone] = useState(currentUser?.phone || '');
  const [preferredDate, setPreferredDate] = useState(() => new Date(Date.now() + 86400000).toISOString().split('T')[0]);
  const [notes, setNotes] = useState('');
  const [submittingBooking, setSubmittingBooking] = useState(false);

  const activeCityLabel = selectedCity === 'All' ? 'Major Indian Cities' : selectedCity;
  const isMetro = TIER1_CITIES.has(selectedCity);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetchNearbyServicesApi(selectedCity)
      .then((res) => {
        if (!cancelled && Array.isArray(res?.data)) {
          setServices(res.data);
        }
      })
      .catch(() => {
        if (!cancelled) setServices([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [selectedCity]);

  useEffect(() => {
    if (currentUser) {
      setCustomerName(prev => prev || currentUser.name || '');
      setCustomerPhone(prev => prev || currentUser.phone || '');
    }
  }, [currentUser]);

  const calculateMovingCost = () => {
    const metroMultiplier = isMetro ? 1.25 : 1.0;
    let base = 1500;
    if (bhkSize === '1bhk') base = 2800;
    if (bhkSize === '2bhk') base = 4500;
    if (bhkSize === '3bhk') base = 6500;
    return Math.round((base + distanceKm * 45) * metroMultiplier);
  };

  const tiffinServices = services.filter(s => ['mess', 'tiffin', 'meal'].includes(s.category));
  const moverServices = services.filter(s => s.category === 'packersMovers');
  const homeServices = services.filter(s => ['laundry', 'wifi', 'electrician', 'plumber', 'cleaning'].includes(s.category));

  const openBookingModal = (serviceObj) => {
    setBookingTarget(serviceObj);
  };

  const handleConfirmBooking = async (e) => {
    e.preventDefault();
    if (!bookingTarget) return;
    if (!customerName.trim() || customerPhone.replace(/\D/g, '').length < 10) {
      showToast('⚠️ Please enter your name and 10-digit mobile number.');
      return;
    }
    setSubmittingBooking(true);
    try {
      const res = await bookServiceApi({
        serviceId: bookingTarget._id || bookingTarget.id,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        serviceName: bookingTarget.name,
        category: bookingTarget.category,
        city: bookingTarget.city && bookingTarget.city !== 'All'
          ? bookingTarget.city
          : (selectedCity !== 'All' ? selectedCity : 'India'),
        locality: bookingTarget.locality || '',
        quotedAmountInr: bookingTarget.quotedAmountInr ?? parseNumericPrice(bookingTarget.priceRange),
        preferredDate,
        notes: notes.trim()
      });
      const bookingId = res?.data?._id ? `#${String(res.data._id).slice(-5).toUpperCase()}` : '';
      showToast(`Booking ${bookingId} saved to MongoDB for ${bookingTarget.name}!`);
      setBookingTarget(null);
      setNotes('');
    } catch (err) {
      showToast(`⚠️ ${err.message}`);
    } finally {
      setSubmittingBooking(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-fade-in">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-teal-700 via-emerald-800 to-slate-900 dark:from-emerald-950 dark:via-slate-900 dark:to-blue-950 text-white p-8 rounded-3xl relative overflow-hidden shadow-xl border border-teal-400/30 dark:border-emerald-800/40">
        <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-400/20 rounded-full filter blur-3xl pointer-events-none"></div>

        <div className="max-w-2xl relative z-10 space-y-3">
          <div className="inline-flex items-center gap-2 bg-white/20 dark:bg-emerald-500/25 border border-white/30 dark:border-emerald-400/30 px-3.5 py-1 rounded-full text-white dark:text-emerald-200 text-xs font-bold uppercase tracking-wider backdrop-blur-sm shadow-sm">
            <Truck className="w-3.5 h-3.5 text-white dark:text-emerald-300" />
            Verified City Relocation Network · {services.length} Partners Loaded
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold font-heading tracking-tight text-white drop-shadow-sm">
            Relocate with Ease in <span className="text-teal-200 dark:text-emerald-400 font-extrabold">{activeCityLabel}</span>
          </h1>
          <p className="text-teal-50/95 dark:text-slate-300 text-sm font-normal leading-relaxed">
            Live verified tiffin kitchens, local packers & movers, doorstep student laundry, fiber broadband & repair technicians scoped to your selected city.
          </p>
        </div>
      </div>

      {/* Category Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3 overflow-x-auto">
        <button
          onClick={() => setActiveTab('tiffin')}
          className={`flex items-center gap-2 px-5 py-3 rounded-2xl text-xs sm:text-sm font-bold transition-all shrink-0 ${
            activeTab === 'tiffin'
              ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/20'
              : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700'
          }`}
        >
          <Utensils className="w-4 h-4" />
          Meal & Tiffin Services ({tiffinServices.length})
        </button>

        <button
          onClick={() => setActiveTab('movers')}
          className={`flex items-center gap-2 px-5 py-3 rounded-2xl text-xs sm:text-sm font-bold transition-all shrink-0 ${
            activeTab === 'movers'
              ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20'
              : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700'
          }`}
        >
          <Truck className="w-4 h-4" />
          Packers & Movers ({moverServices.length + 1})
        </button>

        <button
          onClick={() => setActiveTab('homeservices')}
          className={`flex items-center gap-2 px-5 py-3 rounded-2xl text-xs sm:text-sm font-bold transition-all shrink-0 ${
            activeTab === 'homeservices'
              ? 'bg-purple-600 text-white shadow-lg shadow-purple-600/20'
              : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700'
          }`}
          id="tab-homeservices"
        >
          <Wrench className="w-4 h-4" />
          Home Services ({homeServices.length})
        </button>
      </div>

      {loading && (
        <div className="p-8 text-center text-sm text-slate-500">Loading verified city partners from MongoDB...</div>
      )}

      {/* CATEGORY 1: MEAL & TIFFIN SERVICES */}
      {!loading && activeTab === 'tiffin' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-fade-in">
          {(tiffinServices.length > 0 ? tiffinServices : [
            {
              id: 'default-tiffin',
              name: `${activeCityLabel} Homestyle Meal Kitchen`,
              category: 'mess',
              city: selectedCity,
              locality: 'Central Hub Zone',
              description: `Daily hygienic home-cooked lunch & dinner delivered across ${activeCityLabel}.`,
              priceRange: isMetro ? '₹3,200 / month' : '₹2,400 / month',
              serviceArea: activeCityLabel,
              operatingHours: '07:30 AM - 10:00 PM',
              rating: 4.6,
              verified: true
            }
          ]).map((svc) => (
            <div key={svc.id || svc._id} className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4 hover:border-emerald-500 transition-all">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span className="bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/40 text-[10px] font-extrabold px-2.5 py-1 rounded-full uppercase tracking-wider">
                    {svc.locality} · {svc.city}
                  </span>
                  <h3 className="text-xl font-bold text-slate-900 dark:text-white font-heading mt-2">{svc.name}</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">{svc.description}</p>
                </div>
                <span className="text-base font-black text-emerald-600 dark:text-emerald-400 font-heading shrink-0">{svc.priceRange}</span>
              </div>

              <div className="bg-slate-50 dark:bg-slate-800/60 p-3.5 rounded-2xl border border-slate-200/80 dark:border-slate-700/60 text-xs text-slate-700 dark:text-slate-300 flex flex-wrap gap-4">
                <span className="flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5 text-emerald-500" /> {svc.serviceArea || svc.city}</span>
                <span className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5 text-emerald-500" /> {svc.operatingHours || '08:00 AM - 10:00 PM'}</span>
                <span className="flex items-center gap-1 font-bold text-amber-500"><Star className="w-3.5 h-3.5 fill-amber-400" /> {svc.rating || 4.6}</span>
              </div>

              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800">
                <span className="font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                  <ShieldCheck className="w-4 h-4" /> Kitchen Hygiene Verified
                </span>
                <button
                  onClick={() => openBookingModal(svc)}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-4 py-2.5 rounded-xl text-xs transition-colors shadow-sm"
                >
                  Book Tiffin / Trial Meal
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* CATEGORY 2: PACKERS & MOVERS */}
      {!loading && activeTab === 'movers' && (
        <div className="space-y-6 animate-fade-in">
          <div className="bg-slate-900 text-white p-8 rounded-3xl space-y-6 shadow-xl border border-slate-800">
            <div className="flex items-center gap-3 border-b border-slate-800 pb-4">
              <div className="w-10 h-10 rounded-2xl bg-blue-500/20 text-blue-400 flex items-center justify-center">
                <Calculator className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold font-heading text-white">{activeCityLabel} Moving Cost Estimator</h3>
                <p className="text-xs text-slate-300">
                  Instant rate benchmark calibrated for {isMetro ? 'Tier-1 Metro' : 'City'} shifting within {activeCityLabel}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-2">1. Select Inventory Volume</label>
                  <div className="grid grid-cols-2 gap-2 text-xs font-bold">
                    {[
                      { id: 'single', label: 'Single Room / PG' },
                      { id: '1bhk', label: '1BHK Apartment' },
                      { id: '2bhk', label: '2BHK Apartment' },
                      { id: '3bhk', label: '3BHK Villa / Flat' }
                    ].map(item => (
                      <button
                        key={item.id}
                        onClick={() => setBhkSize(item.id)}
                        className={`p-3 rounded-xl border transition-all text-left ${
                          bhkSize === item.id
                            ? 'bg-blue-600 border-blue-500 text-white shadow-md'
                            : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs font-bold mb-2 text-slate-200">
                    <span>2. Shifting Distance ({distanceKm} km):</span>
                    <span className="text-blue-400">{distanceKm} km</span>
                  </div>
                  <input
                    type="range"
                    min="2"
                    max="40"
                    value={distanceKm}
                    onChange={(e) => setDistanceKm(parseInt(e.target.value, 10))}
                    className="w-full accent-blue-500"
                  />
                </div>
              </div>

              <div className="bg-slate-800 p-6 rounded-2xl border border-slate-700 flex flex-col justify-between text-center">
                <div>
                  <span className="text-xs text-slate-300 uppercase font-bold tracking-wider">Estimated Shifting Rate</span>
                  <div className="text-4xl font-black text-blue-400 font-heading my-4">
                    ₹{calculateMovingCost().toLocaleString('en-IN')}
                  </div>
                  <ul className="text-[11px] text-slate-300 text-left space-y-1.5 bg-slate-900/60 p-3 rounded-xl border border-slate-800">
                    <li className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Dedicated Pickup Van / Tempo + Fuel</li>
                    <li className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> 2 Trained Relocation Helpers Included</li>
                    <li className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Electronics & Mattress Wrapping</li>
                  </ul>
                </div>

                <button
                  onClick={() => openBookingModal({
                    id: moverServices[0]?._id,
                    name: moverServices[0]?.name || `${activeCityLabel} Swift Packers & Movers`,
                    category: 'packersMovers',
                    city: selectedCity === 'All' ? 'Delhi' : selectedCity,
                    locality: moverServices[0]?.locality || 'Citywide',
                    quotedAmountInr: calculateMovingCost(),
                    priceRange: `₹${calculateMovingCost().toLocaleString('en-IN')}`
                  })}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3.5 rounded-xl text-xs uppercase tracking-wider transition-all mt-4 shadow-md"
                >
                  Book Mover Truck ({activeCityLabel})
                </button>
              </div>
            </div>
          </div>

          {moverServices.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {moverServices.map(svc => (
                <div key={svc.id || svc._id} className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-[11px] font-bold text-blue-600 uppercase">{svc.city} · {svc.locality}</div>
                    <h4 className="font-bold text-slate-900 dark:text-white text-base">{svc.name}</h4>
                    <p className="text-xs text-slate-500">{svc.description}</p>
                  </div>
                  <button
                    onClick={() => openBookingModal(svc)}
                    className="px-4 py-2 bg-blue-600 text-white font-bold rounded-xl text-xs shrink-0"
                  >
                    Book ({svc.priceRange})
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* CATEGORY 3: HOME SERVICES */}
      {!loading && activeTab === 'homeservices' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-fade-in">
          {(homeServices.length > 0 ? homeServices : [
            {
              name: `${activeCityLabel} Doorstep Laundry`,
              category: 'laundry',
              city: selectedCity,
              locality: 'Citywide',
              description: '24-hour wash, dry & steam press package for students & professionals.',
              priceRange: isMetro ? '₹799 / month' : '₹599 / month'
            },
            {
              name: `${activeCityLabel} High-Speed Fiber Setup`,
              category: 'wifi',
              city: selectedCity,
              locality: 'Metro & Hubs',
              description: 'Same-day 200+ Mbps router installation for PGs & rental rooms.',
              priceRange: '₹549 / month'
            },
            {
              name: 'Verified Electrician & Plumber Dispatch',
              category: 'electrician',
              city: selectedCity,
              locality: 'Pan-India Hubs',
              description: 'On-demand doorstep repair for geysers, AC units, sub-meters & taps.',
              priceRange: '₹199 Visit Fee'
            }
          ]).map((svc, idx) => {
            const IconComp = svc.category === 'laundry' ? Shirt : svc.category === 'wifi' ? Wifi : Wrench;
            return (
              <div key={svc.id || svc._id || idx} className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-3 flex flex-col justify-between">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="w-10 h-10 rounded-2xl bg-purple-100 dark:bg-purple-950/60 text-purple-600 dark:text-purple-300 flex items-center justify-center">
                      <IconComp className="w-5 h-5" />
                    </div>
                    <span className="text-[11px] font-bold text-slate-500">{svc.city === 'All' ? activeCityLabel : svc.city}</span>
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white font-heading">{svc.name}</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">{svc.description}</p>
                  <span className="block text-xl font-extrabold text-slate-900 dark:text-white font-heading">{svc.priceRange}</span>
                </div>
                <button
                  onClick={() => openBookingModal(svc)}
                  className="w-full bg-slate-900 hover:bg-slate-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white font-bold py-2.5 rounded-xl text-xs transition-colors shadow-sm"
                >
                  Book Service Partner
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* MongoDB Persisted Service Booking Modal */}
      {bookingTarget && (
        <div
          className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm"
          onClick={() => setBookingTarget(null)}
        >
          <div
            className="bg-white dark:bg-slate-900 w-full max-w-md rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white font-heading">Book {bookingTarget.name}</h3>
                <p className="text-xs text-slate-500">{bookingTarget.city === 'All' ? activeCityLabel : bookingTarget.city} · {bookingTarget.priceRange}</p>
              </div>
              <button onClick={() => setBookingTarget(null)} className="p-1.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmBooking} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Your Full Name"
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Mobile Number *</label>
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    placeholder="10-digit number"
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Start Date</label>
                  <input
                    type="date"
                    min={new Date().toISOString().split('T')[0]}
                    value={preferredDate}
                    onChange={(e) => setPreferredDate(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Address / Notes</label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="PG name, hostel wing, preferred slot..."
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                />
              </div>
              <button
                type="submit"
                disabled={submittingBooking}
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 rounded-xl text-xs uppercase tracking-wider"
              >
                {submittingBooking ? 'Saving Booking...' : 'Confirm Service Request'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
