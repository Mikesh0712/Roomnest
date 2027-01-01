import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  fetchCitiesApi,
  fetchPropertiesApi,
  fetchLocationsApi,
  fetchCurrentUserApi,
  createPropertyApi,
  updatePropertyStatusApi,
  deletePropertyApi,
  scheduleVisitApi,
  fetchMyVisitsApi,
  updateVisitStatusApi,
  verifyPropertyAdminApi,
  fetchForumPostsApi,
  createForumPostApi,
  deleteForumPostApi,
  getAuthToken,
  setAuthToken
} from '../services/api';

const AppContext = createContext();

const initialForumPosts = [
  {
    id: 'fp-001',
    type: 'looking',
    userName: 'Ananya Mohanty',
    avatar: '',
    role: 'B.Tech Student',
    locality: 'Patia, Bhubaneswar',
    budget: 4500,
    sharingType: 'Double Sharing',
    genderPref: 'Girls Only',
    description: 'Looking for a clean, vegetarian female roommate for a double-sharing room near KIIT Road. Peaceful study environment preferred.',
    amenitiesWanted: ['WiFi', 'AC', 'Home Food'],
    postedAt: '2 hours ago',
    contactPhone: '+91 94370 11223',
    contactWhatsapp: '919437011223',
    verified: true
  },
  {
    id: 'fp-002',
    type: 'offering',
    userName: 'Rohan Kulkarni',
    avatar: '',
    role: 'Software Engineer',
    locality: 'Hinjewadi, Pune',
    budget: 7500,
    sharingType: '2BHK Flatmate',
    genderPref: 'Boys Only',
    description: 'Have 1 furnished room available in a 2BHK near Hinjewadi Phase 1 IT Park. High-speed broadband and cook already arranged.',
    amenitiesWanted: ['WiFi', 'Parking', 'Washing Machine'],
    postedAt: '5 hours ago',
    contactPhone: '+91 98230 77889',
    contactWhatsapp: '919823077889',
    verified: true
  },
  {
    id: 'fp-003',
    type: 'looking',
    userName: 'Siddharth Verma',
    avatar: '',
    role: 'DU North Campus Student',
    locality: 'Kamla Nagar, Delhi',
    budget: 8500,
    sharingType: 'Twin Sharing PG/Flat',
    genderPref: 'Boys Only',
    description: 'Searching for 1 flatmate to split rent on a 2BHK or twin-sharing PG within walking distance of North Campus.',
    amenitiesWanted: ['200 Mbps Fiber', 'RO Water', 'Metro Access'],
    postedAt: '1 day ago',
    contactPhone: '+91 98110 44552',
    contactWhatsapp: '919811044552',
    verified: true
  }
];

export const AppProvider = ({ children }) => {
  const [currentRole, setCurrentRole] = useState('tenant');
  const [selectedCity, setSelectedCity] = useState('All');
  const [cities, setCities] = useState([]);
  const [listings, setListings] = useState([]);
  const [loadingListings, setLoadingListings] = useState(true);
  const [listingsError, setListingsError] = useState(null);
  const [hubs, setHubs] = useState([]);
  const [wishlist, setWishlist] = useState([]);
  const [theme, setTheme] = useState('light');
  const [selectedProperty, setSelectedProperty] = useState(null);
  const [propertyModalOpen, setPropertyModalOpen] = useState(false);
  const [activeListing, setActiveListing] = useState(null);
  const [bookingModalListing, setBookingModalListing] = useState(null);
  const [hoveredListingId, setHoveredListingId] = useState(null);
  const [activeTab, setActiveTab] = useState('listings');

  // Comparison State
  const [compareList, setCompareList] = useState([]);
  const [isCompareModalOpen, setIsCompareModalOpen] = useState(false);

  // Forum State
  const [forumPosts, setForumPosts] = useState(initialForumPosts);
  const [forumFilter, setForumFilter] = useState({
    locality: 'All',
    type: 'All',
    genderPref: 'All',
    maxBudget: 25000
  });

  const [visitBookings, setVisitBookings] = useState([]);

  const [filters, setFilters] = useState({
    search: '',
    searchQuery: '',
    hubType: 'all',
    locality: 'all',
    maxRent: 35000,
    genderPreference: 'All',
    tenantType: 'All',
    propertyType: 'All',
    verifiedOnly: false,
    availableOnly: false
  });

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [toastMessage, setToastMessage] = useState(null);

  const showToast = useCallback((msg) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3500);
  }, []);

  // Load city summary aggregations from MongoDB
  const loadCities = useCallback(async () => {
    try {
      const res = await fetchCitiesApi();
      if (Array.isArray(res?.data)) {
        setCities(res.data);
      }
    } catch (err) {
      console.error('Failed to fetch cities from database:', err.message);
    }
  }, []);

  // Load properties dynamically from MongoDB whenever selectedCity changes
  const loadProperties = useCallback(async (cityFilter) => {
    setLoadingListings(true);
    setListingsError(null);
    try {
      const [propsRes, hubsRes] = await Promise.all([
        fetchPropertiesApi({
          city: cityFilter && cityFilter !== 'All' ? cityFilter : undefined,
          limit: 150
        }),
        fetchLocationsApi(cityFilter).catch(() => ({ data: [] }))
      ]);

      setListings(Array.isArray(propsRes?.data) ? propsRes.data : []);
      setHubs(Array.isArray(hubsRes?.data) ? hubsRes.data : []);
    } catch (err) {
      setListingsError(err.message || 'Unable to fetch listings from database');
      setListings([]);
    } finally {
      setLoadingListings(false);
    }
  }, []);

  // Restore authenticated session from stored JWT token (AAA)
  useEffect(() => {
    const token = getAuthToken();
    if (!token) return;
    fetchCurrentUserApi()
      .then((res) => {
        if (res?.data) {
          setCurrentUser(res.data);
          if (res.data.role) setCurrentRole(res.data.role);
        }
      })
      .catch(() => {
        setAuthToken('');
      });
  }, []);

  // Fetch forum posts from MongoDB
  const loadForumPosts = useCallback(async (cityFilter) => {
    try {
      const res = await fetchForumPostsApi({
        city: cityFilter && cityFilter !== 'All' ? cityFilter : undefined
      });
      if (Array.isArray(res?.data) && res.data.length > 0) {
        setForumPosts(res.data);
      } else if (!cityFilter || cityFilter === 'All') {
        setForumPosts([]);
      } else {
        // Check all cities fallback if current city has no roommate posts yet
        const allRes = await fetchForumPostsApi({});
        if (Array.isArray(allRes?.data)) setForumPosts(allRes.data);
      }
    } catch {}
  }, []);

  // Fetch cities on mount
  useEffect(() => {
    loadCities();
  }, [loadCities]);

  // Fetch properties & forum posts whenever selectedCity changes
  useEffect(() => {
    loadProperties(selectedCity);
    loadForumPosts(selectedCity);
  }, [selectedCity, loadProperties, loadForumPosts]);

  // Fetch user's scheduled visits when logged in
  useEffect(() => {
    if (!currentUser || !getAuthToken()) return;
    fetchMyVisitsApi()
      .then((res) => {
        if (Array.isArray(res?.data)) {
          const mapped = res.data.map(v => ({
            id: v._id,
            propertyId: v.property?._id || v.property,
            propertyTitle: v.property?.title || 'Scheduled Property',
            visitDate: v.requestedDate ? new Date(v.requestedDate).toISOString().split('T')[0] : '',
            visitTime: v.requestedTime || '',
            visitType: 'Physical In-Person Visit',
            status: v.status || 'Requested'
          }));
          setVisitBookings(mapped);
        }
      })
      .catch(() => {});
  }, [currentUser]);

  const signOutUser = () => {
    setAuthToken('');
    setCurrentUser(null);
    setCurrentRole('tenant');
    setVisitBookings([]);
    showToast('Signed out securely');
  };

  // Toggle wishlist
  const toggleWishlist = (listing) => {
    const exists = wishlist.some(w => w.id === listing.id);
    if (exists) {
      setWishlist(wishlist.filter(w => w.id !== listing.id));
      showToast('Removed from your Wishlist');
    } else {
      setWishlist([...wishlist, listing]);
      showToast('Saved to your Wishlist');
    }
  };

  // Toggle theme
  const toggleTheme = () => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light');
  };

  // Schedule visit handler (writes to MongoDB when authenticated)
  const scheduleVisit = async (visitData) => {
    if (currentUser && getAuthToken() && visitData.propertyId) {
      try {
        const res = await scheduleVisitApi({
          propertyId: visitData.propertyId,
          requestedDate: visitData.visitDate,
          requestedTime: visitData.visitTime,
          notes: visitData.notes || visitData.visitType || ''
        });
        const saved = res?.data;
        const newVisit = {
          id: saved?._id || `visit-${Date.now().toString().slice(-4)}`,
          status: saved?.status || 'requested',
          ...visitData
        };
        setVisitBookings(prev => [newVisit, ...prev]);
        showToast('Visit request saved to MongoDB!');
        return true;
      } catch (err) {
        showToast(`⚠️ ${err.message}`);
        return false;
      }
    }

    const newVisit = {
      id: `visit-${Date.now().toString().slice(-4)}`,
      status: 'Saved Locally (Sign in to sync)',
      ...visitData
    };
    setVisitBookings(prev => [newVisit, ...prev]);
    showToast('Visit slot saved locally. Sign in to sync with owners.');
    return true;
  };

  const deleteVisitBooking = async (id) => {
    if (currentUser && getAuthToken() && !String(id).startsWith('visit-')) {
      try {
        await updateVisitStatusApi(id, { status: 'cancelled', cancellationReason: 'Cancelled by user' });
      } catch (err) {
        showToast(`⚠️ ${err.message}`);
        return;
      }
    }
    setVisitBookings(prev => prev.filter(v => v.id !== id && v._id !== id));
    showToast('Visit booking cancelled');
  };

  const rescheduleVisitBooking = async (id, newDate, newTime) => {
    if (currentUser && getAuthToken() && !String(id).startsWith('visit-')) {
      try {
        await updateVisitStatusApi(id, { status: 'rescheduled', requestedDate: newDate, requestedTime: newTime });
      } catch (err) {
        showToast(`⚠️ ${err.message}`);
        return;
      }
    }
    setVisitBookings(prev => prev.map(v => (v.id === id || v._id === id) ? { ...v, visitDate: newDate, visitTime: newTime, status: 'rescheduled' } : v));
    showToast('Visit rescheduled in database');
  };

  // Add new property listing (writes directly to MongoDB when signed in as Owner/Broker/Admin)
  const addPropertyListing = async (newProp) => {
    if (!currentUser || !getAuthToken()) {
      showToast('Please Sign In as Owner or Broker to publish listings to the database');
      setAuthModalOpen(true);
      return;
    }

    try {
      const res = await createPropertyApi({
        title: newProp.title,
        description: newProp.description || `${newProp.propertyType} in ${newProp.locality}, ${newProp.city}`,
        propertyType: ['PG', 'room', '1BHK', '2BHK', '3BHK', 'apartment', 'independentHouse', 'hostel'].includes(newProp.propertyType)
          ? newProp.propertyType
          : 'PG',
        city: newProp.city || (selectedCity !== 'All' ? selectedCity : 'India'),
        state: newProp.state || 'India',
        locality: newProp.locality,
        address: newProp.address || `${newProp.locality}, ${newProp.city || 'India'}`,
        longitude: Number(newProp.lng || 85.81),
        latitude: Number(newProp.lat || 20.30),
        monthlyRent: Number(newProp.rent || 7000),
        securityDeposit: Number(newProp.deposit || newProp.rent || 7000),
        suitableFor: newProp.suitableFor || ['students'],
        photos: Array.isArray(newProp.images) ? newProp.images : []
      });

      if (res?.data) {
        setListings(prev => [res.data, ...prev]);
        loadCities();
        showToast('Property published to MongoDB and queued for verification!');
      }
    } catch (err) {
      showToast(`⚠️ ${err.message}`);
    }
  };

  const deletePropertyListing = async (id) => {
    if (currentUser && getAuthToken()) {
      try {
        await deletePropertyApi(id);
      } catch (err) {
        showToast(`⚠️ ${err.message}`);
        return;
      }
    }
    setListings(prev => prev.filter(item => item.id !== id && item._id !== id));
    loadCities();
    showToast('Property deleted from MongoDB');
  };

  const verifyListing = async (id, approved = true) => {
    if (!currentUser || !getAuthToken()) {
      showToast('Please Sign In as Admin to update verification status');
      return;
    }
    try {
      await verifyPropertyAdminApi(id, approved, approved ? 'Verified via Admin Console' : 'Flagged via Admin Console');
      const statusLabel = approved ? 'verified' : 'rejected';
      setListings(prev => prev.map(item => (item.id === id || item._id === id) ? {
        ...item,
        verificationStatus: statusLabel,
        verifiedOwner: approved
      } : item));
      showToast(`Property verification updated to "${statusLabel}" in MongoDB`);
    } catch (err) {
      showToast(`⚠️ ${err.message}`);
    }
  };

  const togglePropertyAvailability = async (id) => {
    const target = listings.find(item => item.id === id || item._id === id);
    const nextAvailable = target ? !target.isAvailable : true;

    if (currentUser && getAuthToken()) {
      try {
        await updatePropertyStatusApi(id, { status: nextAvailable ? 'available' : 'occupied' });
      } catch {}
    }

    setListings(prev => prev.map(item => {
      if (item.id === id || item._id === id) {
        showToast(nextAvailable ? 'Listing marked as Available' : 'Listing marked as Occupied');
        return { ...item, isAvailable: nextAvailable, status: nextAvailable ? 'available' : 'occupied' };
      }
      return item;
    }));
  };

  const toggleCompare = (listing) => {
    const exists = compareList.some(item => item.id === listing.id);
    if (exists) {
      setCompareList(compareList.filter(item => item.id !== listing.id));
      showToast('Removed from property comparison');
    } else {
      if (compareList.length >= 3) {
        showToast('Maximum 3 properties can be compared at once.');
        return;
      }
      setCompareList([...compareList, listing]);
      showToast(`Added "${listing.title.slice(0, 24)}..." to comparison`);
    }
  };

  const clearCompare = () => {
    setCompareList([]);
    showToast('Comparison list cleared');
  };

  const addForumPost = async (postData) => {
    try {
      const res = await createForumPostApi(postData);
      if (res?.data) {
        setForumPosts(prev => [res.data, ...prev]);
        showToast('Roommate sharing request saved to MongoDB!');
        return true;
      }
    } catch (err) {
      showToast(`⚠️ ${err.message}`);
      return false;
    }
  };

  const deleteForumPost = async (id) => {
    if (currentUser && getAuthToken()) {
      try {
        await deleteForumPostApi(id);
      } catch (err) {
        showToast(`⚠️ ${err.message}`);
        return;
      }
    }
    setForumPosts(prev => prev.filter(p => p.id !== id && p._id !== id));
    showToast('Forum post deleted');
  };

  return (
    <AppContext.Provider value={{
      currentRole,
      setCurrentRole,
      selectedCity,
      setSelectedCity,
      cities,
      listings,
      loadingListings,
      listingsError,
      reloadListings: () => loadProperties(selectedCity),
      hubs,
      setListings,
      wishlist,
      toggleWishlist,
      activeListing,
      setActiveListing,
      bookingModalListing,
      setBookingModalListing,
      hoveredListingId,
      setHoveredListingId,
      activeTab,
      setActiveTab,
      visitBookings,
      scheduleVisit,
      deleteVisitBooking,
      rescheduleVisitBooking,
      filters,
      setFilters,
      authModalOpen,
      setAuthModalOpen,
      currentUser,
      setCurrentUser,
      signOutUser,
      toastMessage,
      showToast,
      addPropertyListing,
      deletePropertyListing,
      togglePropertyAvailability,
      verifyListing,
      theme,
      toggleTheme,
      selectedProperty,
      setSelectedProperty,
      propertyModalOpen,
      setPropertyModalOpen,
      compareList,
      setCompareList,
      toggleCompare,
      clearCompare,
      isCompareModalOpen,
      setIsCompareModalOpen,
      forumPosts,
      setForumPosts,
      forumFilter,
      setForumFilter,
      addForumPost,
      deleteForumPost
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => useContext(AppContext);
