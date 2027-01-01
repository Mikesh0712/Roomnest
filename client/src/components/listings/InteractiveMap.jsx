import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { useApp } from '../../context/AppContext';

const GOOGLE_MAPS_KEY = import.meta.env.VITE_GOOGLE_MAPS_KEY || '';

export const InteractiveMap = () => {
  const {
    listings,
    cities,
    selectedCity,
    setSelectedProperty,
    setPropertyModalOpen,
    setActiveListing,
    hoveredListingId
  } = useApp();
  const [mapEngine, setMapEngine] = useState('leaflet'); // 'leaflet' | 'google'
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markersRef = useRef({});

  // Leaflet Map Initialization & Markers
  useEffect(() => {
    if (mapEngine !== 'leaflet' || !mapContainerRef.current) {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
      return;
    }

    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current, {
        center: [22.5, 79.0],
        zoom: 5,
        scrollWheelZoom: true
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap'
      }).addTo(map);

      mapInstanceRef.current = map;
    }

    const map = mapInstanceRef.current;

    // Center map dynamically on selected city or pan-India view
    if (selectedCity && selectedCity !== 'All') {
      const cityMeta = cities.find(c => c.city === selectedCity);
      if (cityMeta?.centerLat && cityMeta?.centerLng) {
        map.flyTo([cityMeta.centerLat, cityMeta.centerLng], 12, { duration: 0.5 });
      } else {
        const firstMatch = listings.find(l => l.lat && l.lng);
        if (firstMatch) map.flyTo([firstMatch.lat, firstMatch.lng], 12, { duration: 0.5 });
      }
    } else {
      map.flyTo([22.5, 79.0], 5, { duration: 0.5 });
    }

    // Clear previous markers
    Object.values(markersRef.current).forEach(marker => marker.remove());
    markersRef.current = {};

    // Add markers for properties
    listings.forEach(listing => {
      if (listing.lat && listing.lng) {
        const isHovered = hoveredListingId === listing.id;

        // Custom HTML Price Pin Icon
        const priceLabel = `₹${((listing.rent || 0) / 1000).toFixed(1)}k`;
        const pinHtml = `
          <div class="flex flex-col items-center cursor-pointer group">
            <div class="px-2.5 py-1 rounded-full text-xs font-black shadow-lg border transition-all ${
              isHovered 
                ? 'bg-blue-600 text-white border-white scale-110 z-50' 
                : 'bg-slate-900 text-white border-slate-700 hover:bg-blue-600'
            }">
              ${priceLabel}
            </div>
            <div class="w-2 h-2 bg-blue-600 rotate-45 -mt-1 shadow-md"></div>
          </div>
        `;

        const customIcon = L.divIcon({
          html: pinHtml,
          className: 'custom-map-pin',
          iconSize: [50, 30],
          iconAnchor: [25, 30]
        });

        const marker = L.marker([listing.lat, listing.lng], { icon: customIcon }).addTo(map);
        const imgUrl = (listing.images && listing.images[0]) || listing.thumbnail || '';

        const popupContent = document.createElement('div');
        popupContent.className = 'p-2 max-w-[200px]';

        if (imgUrl) {
          const imgEl = document.createElement('img');
          imgEl.src = imgUrl;
          imgEl.className = 'w-full h-24 object-cover rounded-lg mb-2';
          imgEl.onerror = () => { imgEl.style.display = 'none'; };
          popupContent.appendChild(imgEl);
        }

        const typeEl = document.createElement('div');
        typeEl.className = 'text-[11px] font-bold text-blue-600 uppercase';
        typeEl.textContent = `${listing.propertyType || 'PG'} · ${listing.city || 'India'}`;
        popupContent.appendChild(typeEl);

        const titleEl = document.createElement('h4');
        titleEl.className = 'font-bold text-xs text-slate-900 line-clamp-1 mb-1';
        titleEl.textContent = listing.title || '';
        popupContent.appendChild(titleEl);

        const priceEl = document.createElement('div');
        priceEl.className = 'text-xs font-black text-slate-900 mb-2';
        priceEl.textContent = `₹${Number(listing.rent || 0).toLocaleString('en-IN')}/mo`;
        popupContent.appendChild(priceEl);

        const btnEl = document.createElement('button');
        btnEl.id = `map-btn-${listing.id}`;
        btnEl.className = 'w-full bg-blue-600 text-white text-xs font-bold py-1.5 rounded-lg hover:bg-blue-700';
        btnEl.textContent = 'View Details';
        btnEl.onclick = () => {
          setSelectedProperty(listing);
          setActiveListing(listing);
          setPropertyModalOpen(true);
        };
        popupContent.appendChild(btnEl);

        marker.bindPopup(popupContent);

        markersRef.current[listing.id] = marker;
      }
    });

  }, [listings, cities, selectedCity, hoveredListingId, mapEngine]);

  useEffect(() => {
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  const mapTitle = selectedCity === 'All' ? 'India Map (All Cities)' : `${selectedCity} Map`;
  const googleQuery = encodeURIComponent(selectedCity === 'All' ? 'India' : `${selectedCity}, India`);
  const googleZoom = selectedCity === 'All' ? 5 : 12;

  return (
    <div className="relative w-full h-full min-h-[500px] rounded-3xl overflow-hidden shadow-sm border border-slate-200 bg-slate-100 flex flex-col">
      
      {/* Map Switcher Control Bar */}
      <div className="absolute top-3 left-3 right-3 flex items-center justify-between bg-white/90 backdrop-blur-md px-3 py-2 rounded-2xl border border-slate-200 text-xs font-bold text-slate-700 shadow-md z-20">
        <div className="flex items-center gap-1.5">
          <span className="text-blue-600 font-bold">📍 {mapTitle}</span>
        </div>
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
          <button
            onClick={() => setMapEngine('google')}
            className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
              mapEngine === 'google' 
                ? 'bg-blue-600 text-white shadow-sm' 
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            🗺️ Google Maps
          </button>
          <button
            onClick={() => setMapEngine('leaflet')}
            className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
              mapEngine === 'leaflet' 
                ? 'bg-blue-600 text-white shadow-sm' 
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            🌿 Leaflet OSM
          </button>
        </div>
      </div>

      {/* Map Content View */}
      {mapEngine === 'google' ? (
        GOOGLE_MAPS_KEY ? (
          <iframe
            title={`Google Maps ${mapTitle}`}
            width="100%"
            height="100%"
            style={{ border: 0, minHeight: '500px', flex: 1 }}
            loading="lazy"
            allowFullScreen
            src={`https://www.google.com/maps/embed/v1/place?key=${GOOGLE_MAPS_KEY}&q=${googleQuery}&zoom=${googleZoom}`}
          />
        ) : (
          <div className="w-full h-full min-h-[500px] flex-1 flex flex-col items-center justify-center p-6 text-center bg-slate-50 text-slate-700">
            <p className="text-sm font-bold mb-1">Google Maps Embed key not configured</p>
            <p className="text-xs text-slate-500 max-w-xs mb-4">
              Add a referrer-restricted <code>VITE_GOOGLE_MAPS_KEY</code> in <code>client/.env</code>, or use interactive OpenStreetMap pins directly.
            </p>
            <button
              type="button"
              onClick={() => setMapEngine('leaflet')}
              className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold shadow-sm hover:bg-blue-700"
            >
              Switch to Leaflet OSM Map
            </button>
          </div>
        )
      ) : (
        <div ref={mapContainerRef} className="w-full h-full min-h-[500px] flex-1" />
      )}
    </div>
  );
};
