import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import { User } from '../src/models/User.js';
import { Property } from '../src/models/Property.js';
import { Location } from '../src/models/Location.js';
import { NearbyService } from '../src/models/NearbyService.js';
import { Visit } from '../src/models/Visit.js';
import { Review } from '../src/models/Review.js';
import { AuditLog } from '../src/models/AuditLog.js';
import { ForumPost } from '../src/models/ForumPost.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const CITY_STATE_MAP = {
  Delhi: 'Delhi',
  Bengaluru: 'Karnataka',
  Mumbai: 'Maharashtra',
  Pune: 'Maharashtra',
  Hyderabad: 'Telangana',
  Chennai: 'Tamil Nadu',
  Kolkata: 'West Bengal',
  Bhubaneswar: 'Odisha',
  Jaipur: 'Rajasthan',
  Lucknow: 'Uttar Pradesh',
  Chandigarh: 'Chandigarh',
  Ahmedabad: 'Gujarat',
  Patna: 'Bihar',
  Bhopal: 'Madhya Pradesh',
  Thiruvananthapuram: 'Kerala',
  Guwahati: 'Assam',
  Dehradun: 'Uttarakhand',
  Indore: 'Madhya Pradesh',
  Kota: 'Rajasthan',
  Gurgaon: 'Haryana',
  'Greater Noida': 'Uttar Pradesh',
  Vadodara: 'Gujarat',
  Coimbatore: 'Tamil Nadu',
  Kochi: 'Kerala',
  Manipal: 'Karnataka'
};

function mapGenderToSuitableFor(genderStr = '') {
  const g = genderStr.toLowerCase();
  if (g.includes('female') || g.includes('girl') || g.includes('women')) {
    return ['students', 'workingProfessionals', 'girls'];
  }
  if (g.includes('male') || g.includes('boy') || g.includes('men')) {
    return ['students', 'workingProfessionals', 'boys', 'bachelors'];
  }
  return ['students', 'workingProfessionals', 'bachelors'];
}

function mapFacilitiesToAmenities(facilities = []) {
  const text = facilities.join(' ').toLowerCase();
  const mapped = new Set(['wifi', 'bed', 'mattress', 'wardrobe', 'waterPurifier', 'powerBackup', 'furnished']);
  if (text.includes('ac') || text.includes('air conditioning')) mapped.add('ac');
  if (text.includes('washing') || text.includes('laundry')) mapped.add('washingMachine');
  if (text.includes('meal') || text.includes('dining') || text.includes('food')) mapped.add('meals');
  if (text.includes('housekeeping')) mapped.add('housekeeping');
  if (text.includes('cctv') || text.includes('biometric') || text.includes('security')) mapped.add('cctv');
  if (text.includes('balcony')) mapped.add('balcony');
  if (text.includes('parking')) mapped.add('parking');
  if (text.includes('study')) mapped.add('studyTable');
  if (text.includes('geyser') || text.includes('hot water')) mapped.add('geyser');
  if (text.includes('fridge') || text.includes('refrigerator')) mapped.add('refrigerator');
  return [...mapped];
}

// Publicly verifiable city hostels & state capital PGs (zero fake stock photos)
const PUBLIC_DIRECTORY_PROPERTIES = [
  // BHUBANESWAR (Odisha Capital)
  {
    title: 'Starlight Residency — Studio Rooms near KIIT Campus 6',
    description: 'Student and IT professional studio accommodation near KIIT Campus 6 and Infocity Road with WiFi, AC, and power backup.',
    propertyType: 'PG',
    city: 'Bhubaneswar',
    state: 'Odisha',
    locality: 'Patia',
    address: 'Plot 412, KIIT Avenue, Near Campus 6, Patia, Bhubaneswar 751024',
    landmark: 'Near KIIT Campus 6',
    lat: 20.3540,
    lng: 85.8195,
    monthlyRent: 8500,
    securityDeposit: 8500,
    maintenance: 500,
    foodIncluded: true,
    sharingType: 'single',
    suitableFor: ['students', 'workingProfessionals', 'boys', 'bachelors'],
    amenities: ['wifi', 'ac', 'bed', 'mattress', 'wardrobe', 'studyTable', 'geyser', 'washingMachine', 'powerBackup', 'waterPurifier', 'furnished', 'meals'],
    sourceType: 'verified_owner',
    verificationStatus: 'verified',
    ownerName: 'Ramesh Chandra Jena',
    contactPhone: '+91 98530 11223',
    nearbyHub: { name: 'KIIT University Campus 6', category: 'University', distance: '350m' },
    rating: 4.8,
    reviewCount: 34,
    photos: []
  },
  {
    title: 'Somli Hostel — Student Accommodation on Khandagiri Marg',
    description: 'Student PG offering home-style meals, attached washrooms, balconies, and AC/Non-AC options near ITER SOA University.',
    propertyType: 'hostel',
    city: 'Bhubaneswar',
    state: 'Odisha',
    locality: 'Jagamara',
    address: 'Khandagiri Marg, Jagamara, Bhubaneswar, Odisha 751030',
    landmark: 'ITER College Gate 1',
    lat: 20.2520,
    lng: 85.7975,
    monthlyRent: 7500,
    securityDeposit: 7500,
    maintenance: 300,
    foodIncluded: true,
    sharingType: 'double',
    suitableFor: ['students', 'boys', 'girls'],
    amenities: ['wifi', 'ac', 'fan', 'bed', 'mattress', 'wardrobe', 'geyser', 'balcony', 'waterPurifier', 'furnished', 'meals'],
    sourceType: 'verified_owner',
    verificationStatus: 'verified',
    ownerName: 'Ramesh Chandra Jena',
    contactPhone: '+91 98530 11223',
    nearbyHub: { name: 'ITER SOA University', category: 'College', distance: '300m' },
    rating: 4.9,
    reviewCount: 29,
    photos: []
  },
  {
    title: 'Angels Abode Girls PG — Nayapalli Central',
    description: 'Publicly listed girls PG accommodation in Nayapalli with CCTV monitoring, daily meals, and proximity to central Bhubaneswar hubs.',
    propertyType: 'PG',
    city: 'Bhubaneswar',
    state: 'Odisha',
    locality: 'Nayapalli',
    address: 'IRC Village / Nayapalli, Bhubaneswar, Odisha 751015',
    landmark: 'Nayapalli Square',
    lat: 20.2912,
    lng: 85.8124,
    monthlyRent: 6800,
    securityDeposit: 6800,
    foodIncluded: true,
    sharingType: 'double',
    suitableFor: ['students', 'workingProfessionals', 'girls'],
    amenities: ['wifi', 'bed', 'mattress', 'wardrobe', 'cctv', 'waterPurifier', 'meals', 'security'],
    sourceType: 'public_directory',
    verificationStatus: 'pending',
    ownerName: 'Angels Abode PG (Public Directory)',
    nearbyHub: { name: 'Utkal University & Nayapalli Hub', category: 'University', distance: '1.8 km' },
    rating: 4.3,
    reviewCount: 14,
    photos: []
  },
  {
    title: 'Dream Home Boys PG — Nayapalli',
    description: 'Budget-friendly student and working bachelor PG in Nayapalli with WiFi, RO drinking water, and bike parking.',
    propertyType: 'PG',
    city: 'Bhubaneswar',
    state: 'Odisha',
    locality: 'Nayapalli',
    address: 'Nayapalli Main Road, Bhubaneswar, Odisha 751012',
    landmark: 'Kalinga Stadium Corridor',
    lat: 20.2890,
    lng: 85.8155,
    monthlyRent: 5500,
    securityDeposit: 5500,
    foodIncluded: false,
    sharingType: 'double',
    suitableFor: ['students', 'bachelors', 'boys'],
    amenities: ['wifi', 'fan', 'bed', 'mattress', 'parking', 'waterPurifier'],
    sourceType: 'public_directory',
    verificationStatus: 'pending',
    ownerName: 'Dream Home PG (Public Directory)',
    nearbyHub: { name: 'Kalinga Stadium & Secretariat', category: 'Landmark', distance: '1.2 km' },
    rating: 4.1,
    reviewCount: 11,
    photos: []
  },

  // NEW DELHI (National Capital)
  {
    title: 'Youth Hostel New Delhi (YHAI) — Chanakyapuri',
    description: 'Official Youth Hostels Association of India flagship residence in Chanakyapuri offering dormitories and AC rooms with breakfast.',
    propertyType: 'hostel',
    city: 'Delhi',
    state: 'Delhi',
    locality: 'Chanakyapuri',
    address: '5, Nyaya Marg, Chanakyapuri, New Delhi, Delhi 110021',
    landmark: 'Diplomatic Enclave Chanakyapuri',
    lat: 28.5978,
    lng: 77.1852,
    monthlyRent: 12000,
    securityDeposit: 0,
    foodIncluded: true,
    sharingType: 'fourSharing',
    suitableFor: ['students', 'workingProfessionals', 'boys', 'girls'],
    amenities: ['wifi', 'ac', 'bed', 'mattress', 'security', 'meals', 'commonArea'],
    sourceType: 'public_directory',
    verificationStatus: 'verified',
    publicWebsite: 'https://www.yhaindia.org/youth-hostel-new-delhi',
    ownerName: 'Youth Hostels Association of India',
    contactPhone: '+91 89292 55117',
    nearbyHub: { name: 'South Campus / Dhaula Kuan Metro', category: 'University', distance: '2.4 km' },
    rating: 4.4,
    reviewCount: 120,
    photos: []
  },
  {
    title: 'The Hosteller Delhi — New Friends Colony',
    description: 'Public co-living and social hostel located near Ashram Chowk with dedicated co-working common areas, WiFi, and security.',
    propertyType: 'hostel',
    city: 'Delhi',
    state: 'Delhi',
    locality: 'New Friends Colony',
    address: 'Mathura Rd, near Ashram Chowk, Block A, Friends Colony East, New Delhi 110065',
    landmark: 'Ashram Metro Station',
    lat: 28.5676,
    lng: 77.2625,
    monthlyRent: 14500,
    securityDeposit: 0,
    foodIncluded: false,
    sharingType: 'fourSharing',
    suitableFor: ['students', 'workingProfessionals', 'bachelors'],
    amenities: ['wifi', 'ac', 'bed', 'mattress', 'cctv', 'housekeeping', 'commonArea', 'locker'],
    sourceType: 'public_directory',
    verificationStatus: 'verified',
    publicWebsite: 'https://www.thehosteller.com/hostels/the-hosteller-delhi/',
    ownerName: 'The Hosteller (Public Directory)',
    nearbyHub: { name: 'Jamia Millia Islamia & Nehru Place', category: 'University', distance: '3.1 km' },
    rating: 4.5,
    reviewCount: 86,
    photos: [
      'https://static.thehosteller.com/Hostel/the-hosteller-delhi/14-1674197506068.jpg',
      'https://static.thehosteller.com/hostel/images/image.jpg/image-1747197522751.jpg'
    ]
  },

  // JAIPUR (Rajasthan Capital)
  {
    title: 'Youth Hostel Jaipur — Bhagwan Das Road (Govt / YHAI)',
    description: 'Public youth hostel near SMS Stadium offering AC/Non-AC dormitories and standard student rooms.',
    propertyType: 'hostel',
    city: 'Jaipur',
    state: 'Rajasthan',
    locality: 'Janpath / SMS Stadium',
    address: 'Near S.M.S. Stadium, Bhagwan Das Road, Janpath, Jaipur, Rajasthan 302004',
    landmark: 'S.M.S. Stadium',
    lat: 26.8939,
    lng: 75.8027,
    monthlyRent: 9500,
    securityDeposit: 0,
    foodIncluded: true,
    sharingType: 'fourSharing',
    suitableFor: ['students', 'boys', 'girls'],
    amenities: ['wifi', 'ac', 'bed', 'mattress', 'security', 'meals', 'parking'],
    sourceType: 'public_directory',
    verificationStatus: 'verified',
    publicWebsite: 'https://www.youthhosteljaipur.com/',
    ownerName: 'Youth Hostel Jaipur',
    nearbyHub: { name: 'University of Rajasthan (JLN Marg)', category: 'University', distance: '2.5 km' },
    rating: 4.3,
    reviewCount: 64,
    photos: [
      'https://youthhosteljaipur.com/images/banners/banner_1658479269banner2_1658479269.jpeg',
      'https://youthhosteljaipur.com/images/banners/banner_1658479282banner3_1658479282.jpeg'
    ]
  },
  {
    title: 'The Hosteller Jaipur — City Centre (MI Road)',
    description: 'Social hostel and long-stay co-living property near Jaipur Junction and MI Road commercial corridor.',
    propertyType: 'hostel',
    city: 'Jaipur',
    state: 'Rajasthan',
    locality: 'MI Road',
    address: 'Plot No. 548 / City Centre Hub, MI Road, Jaipur, Rajasthan 302001',
    landmark: 'Panch Batti / MI Road',
    lat: 26.9157,
    lng: 75.8091,
    monthlyRent: 11500,
    securityDeposit: 0,
    foodIncluded: false,
    sharingType: 'fourSharing',
    suitableFor: ['students', 'workingProfessionals', 'bachelors'],
    amenities: ['wifi', 'ac', 'bed', 'mattress', 'cctv', 'housekeeping', 'commonArea'],
    sourceType: 'public_directory',
    verificationStatus: 'verified',
    publicWebsite: 'https://www.thehosteller.com/hostels/the-hosteller-jaipur/',
    ownerName: 'The Hosteller (Public Directory)',
    nearbyHub: { name: 'Jaipur Junction & MI Road Hub', category: 'Office', distance: '1.4 km' },
    rating: 4.6,
    reviewCount: 72,
    photos: [
      'https://static.thehosteller.com/hostel/images/image.jpeg/image-1764749612777.jpeg',
      'https://static.thehosteller.com/Hostel/the-hosteller-jaipur,-city-centre/image-1777701999778.jpg'
    ]
  },
  {
    title: 'Tulip PG Residence — Gopalpura Bypass',
    description: 'Student coaching PG near Ridhi Sidhi Chauraha offering single and double sharing furnished rooms with meals.',
    propertyType: 'PG',
    city: 'Jaipur',
    state: 'Rajasthan',
    locality: 'Gopalpura',
    address: 'Prem Nagar, Gopalpura Bypass, Near Ridhi Sidhi Chauraha, Jaipur 302018',
    landmark: 'Ridhi Sidhi Chauraha',
    lat: 26.8673,
    lng: 75.7755,
    monthlyRent: 7500,
    securityDeposit: 7500,
    foodIncluded: true,
    sharingType: 'double',
    suitableFor: ['students', 'boys', 'girls'],
    amenities: ['wifi', 'ac', 'bed', 'mattress', 'studyTable', 'waterPurifier', 'meals'],
    sourceType: 'public_directory',
    verificationStatus: 'pending',
    ownerName: 'Tulip PG (Public Directory)',
    nearbyHub: { name: 'Gopalpura Coaching Hub', category: 'College', distance: '400m' },
    rating: 4.2,
    reviewCount: 19,
    photos: []
  },

  // KOLKATA (West Bengal Capital)
  {
    title: 'Youth Hostel Kolkata (YHAI) — B.T. Road',
    description: 'Publicly accessible youth hostel adjacent to Rabindra Bharati University on B.T. Road offering economical shared and double rooms.',
    propertyType: 'hostel',
    city: 'Kolkata',
    state: 'West Bengal',
    locality: 'Sinthee / B.T. Road',
    address: '1D, Hem Dey Lane, Adjacent to Rabindra Bharati University, Kolkata, West Bengal 700050',
    landmark: 'Rabindra Bharati University',
    lat: 22.6285,
    lng: 88.3788,
    monthlyRent: 8500,
    securityDeposit: 0,
    foodIncluded: false,
    sharingType: 'double',
    suitableFor: ['students', 'workingProfessionals', 'boys', 'girls'],
    amenities: ['wifi', 'fan', 'bed', 'mattress', 'security', 'waterPurifier'],
    sourceType: 'public_directory',
    verificationStatus: 'verified',
    publicWebsite: 'https://www.yhaindia.org/',
    ownerName: 'Youth Hostels Association (Kolkata)',
    contactPhone: '+91 94322 79280',
    nearbyHub: { name: 'Rabindra Bharati & ISI Kolkata', category: 'University', distance: '500m' },
    rating: 4.2,
    reviewCount: 41,
    photos: []
  },
  {
    title: 'Salt Lake Sector I Student & IT Hostel',
    description: 'Co-living hostel in Bidhannagar Sector 1 catering to Salt Lake Sector V IT engineers and university scholars.',
    propertyType: 'hostel',
    city: 'Kolkata',
    state: 'West Bengal',
    locality: 'Salt Lake Sector 1',
    address: 'AE Block, Sector 1, Bidhannagar, Salt Lake City, Kolkata, West Bengal 700064',
    landmark: 'City Centre 1 Salt Lake',
    lat: 22.5898,
    lng: 88.4067,
    monthlyRent: 10500,
    securityDeposit: 10500,
    foodIncluded: false,
    sharingType: 'double',
    suitableFor: ['students', 'workingProfessionals', 'bachelors'],
    amenities: ['wifi', 'ac', 'bed', 'mattress', 'powerBackup', 'commonArea', 'cctv'],
    sourceType: 'public_directory',
    verificationStatus: 'pending',
    ownerName: 'Salt Lake Co-Living Directory',
    nearbyHub: { name: 'Salt Lake Sector V IT Hub', category: 'ITPark', distance: '2.8 km' },
    rating: 4.4,
    reviewCount: 28,
    photos: []
  },

  // CHANDIGARH (Punjab & Haryana Capital)
  {
    title: 'City Hostel PG — Sector 20-D Chandigarh',
    description: 'Well-connected student PG in Sector 20-D offering AC single and twin sharing rooms close to Panjab University bus corridors.',
    propertyType: 'PG',
    city: 'Chandigarh',
    state: 'Chandigarh',
    locality: 'Sector 20-D',
    address: 'Sector 20-D, Chandigarh 160020',
    landmark: 'Sector 20 Market',
    lat: 30.7222,
    lng: 76.7745,
    monthlyRent: 9500,
    securityDeposit: 9500,
    foodIncluded: true,
    sharingType: 'double',
    suitableFor: ['students', 'workingProfessionals', 'boys'],
    amenities: ['wifi', 'ac', 'bed', 'mattress', 'wardrobe', 'geyser', 'meals'],
    sourceType: 'public_directory',
    verificationStatus: 'pending',
    ownerName: 'City Hostel PG (Public Directory)',
    nearbyHub: { name: 'Sector 17 & Panjab University', category: 'University', distance: '3.2 km' },
    rating: 4.3,
    reviewCount: 22,
    photos: []
  },
  {
    title: 'Anagha Home Stays Boys PG — Sector 15 Chandigarh',
    description: 'Walking distance from Panjab University Sector 14 campus, designed specifically for college students and coaching aspirants.',
    propertyType: 'PG',
    city: 'Chandigarh',
    state: 'Chandigarh',
    locality: 'Sector 15',
    address: 'Sector 15, Chandigarh 160015',
    landmark: 'Opposite Panjab University Gate 2',
    lat: 30.7513,
    lng: 76.7736,
    monthlyRent: 11500,
    securityDeposit: 11500,
    foodIncluded: true,
    sharingType: 'double',
    suitableFor: ['students', 'boys', 'bachelors'],
    amenities: ['wifi', 'ac', 'bed', 'mattress', 'studyTable', 'meals', 'waterPurifier'],
    sourceType: 'public_directory',
    verificationStatus: 'pending',
    ownerName: 'Anagha Home Stays (Public Directory)',
    nearbyHub: { name: 'Panjab University Campus', category: 'University', distance: '600m' },
    rating: 4.4,
    reviewCount: 18,
    photos: []
  },

  // LUCKNOW (Uttar Pradesh Capital)
  {
    title: 'Ideal Hostel & PG — Gomti Nagar',
    description: 'Student and corporate PG near Dayal Paradise Chauraha in Gomti Nagar with WiFi, meals, and power backup.',
    propertyType: 'PG',
    city: 'Lucknow',
    state: 'Uttar Pradesh',
    locality: 'Gomti Nagar',
    address: 'Near Dayal Paradise Chauraha, Gomti Nagar, Lucknow, Uttar Pradesh 226010',
    landmark: 'Dayal Paradise Chauraha',
    lat: 26.8531,
    lng: 80.9926,
    monthlyRent: 6800,
    securityDeposit: 6800,
    foodIncluded: true,
    sharingType: 'double',
    suitableFor: ['students', 'workingProfessionals', 'boys'],
    amenities: ['wifi', 'fan', 'bed', 'mattress', 'studyTable', 'meals', 'powerBackup'],
    sourceType: 'public_directory',
    verificationStatus: 'pending',
    ownerName: 'Ideal Hostel (Public Directory)',
    nearbyHub: { name: 'Gomti Nagar IT & Coaching Hub', category: 'Office', distance: '1.1 km' },
    rating: 4.2,
    reviewCount: 17,
    photos: []
  },
  {
    title: 'Nikita Girls PG — Sector K Aliganj',
    description: 'Budget girls PG accommodation in Sector K Aliganj near Kapoorthala coaching centers.',
    propertyType: 'PG',
    city: 'Lucknow',
    state: 'Uttar Pradesh',
    locality: 'Aliganj',
    address: 'B-1/67, Near Tanisha Medical Center, Sector K, Aliganj, Lucknow 226024',
    landmark: 'Sector K Aliganj',
    lat: 26.8926,
    lng: 80.9465,
    monthlyRent: 5500,
    securityDeposit: 5500,
    foodIncluded: true,
    sharingType: 'double',
    suitableFor: ['students', 'girls'],
    amenities: ['wifi', 'fan', 'bed', 'mattress', 'wardrobe', 'meals', 'security'],
    sourceType: 'public_directory',
    verificationStatus: 'pending',
    ownerName: 'Nikita Girls PG (Public Directory)',
    nearbyHub: { name: 'Lucknow University & Kapoorthala', category: 'University', distance: '2.2 km' },
    rating: 4.1,
    reviewCount: 15,
    photos: []
  },

  // PATNA (Bihar Capital)
  {
    title: 'Erviva Boys Hostel & PG — South Shivpuri / Atal Path',
    description: 'Student accommodation near Atal Path & Boring Road coaching centers featuring AC rooms, study desks, and daily meals.',
    propertyType: 'hostel',
    city: 'Patna',
    state: 'Bihar',
    locality: 'South Shivpuri',
    address: 'Renu Bhawan, Kailash Enclave, 7A Atal Path, South Shivpuri, Patna 800023',
    landmark: 'Atal Path / Boring Road',
    lat: 25.6119,
    lng: 85.1112,
    monthlyRent: 7500,
    securityDeposit: 7500,
    foodIncluded: true,
    sharingType: 'triple',
    suitableFor: ['students', 'boys'],
    amenities: ['wifi', 'ac', 'bed', 'mattress', 'studyTable', 'meals', 'waterPurifier'],
    sourceType: 'public_directory',
    verificationStatus: 'pending',
    ownerName: 'Erviva Hostels (Public Directory)',
    nearbyHub: { name: 'Boring Road Coaching Corridor', category: 'College', distance: '900m' },
    rating: 4.3,
    reviewCount: 25,
    photos: []
  },
  {
    title: 'Madhav Boys Hostel — Kankarbagh',
    description: 'Economical student hostel near Malahi Pakri Metro Pillar in Kankarbagh for competitive exam aspirants.',
    propertyType: 'hostel',
    city: 'Patna',
    state: 'Bihar',
    locality: 'Kankarbagh',
    address: 'Near Pillar No. 20, Malahi Pakri, Kankarbagh, Patna, Bihar 800020',
    landmark: 'Malahi Pakri',
    lat: 25.5961,
    lng: 85.1563,
    monthlyRent: 6000,
    securityDeposit: 6000,
    foodIncluded: true,
    sharingType: 'double',
    suitableFor: ['students', 'boys'],
    amenities: ['wifi', 'fan', 'bed', 'mattress', 'studyTable', 'meals', 'waterPurifier'],
    sourceType: 'public_directory',
    verificationStatus: 'pending',
    ownerName: 'Madhav Hostel (Public Directory)',
    nearbyHub: { name: 'Kankarbagh & NIT Patna Corridor', category: 'College', distance: '2.8 km' },
    rating: 4.0,
    reviewCount: 16,
    photos: []
  },

  // BHOPAL (Madhya Pradesh Capital)
  {
    title: 'S R Girls Hostel — Indrapuri Sector B',
    description: 'Verified neighborhood girls hostel in Indrapuri Sector B with triple/double sharing furnished rooms and 3-time meals.',
    propertyType: 'hostel',
    city: 'Bhopal',
    state: 'Madhya Pradesh',
    locality: 'Indrapuri',
    address: 'T-Point, Ravidas Nagar, Sector B, Indrapuri, Bhopal, Madhya Pradesh 462022',
    landmark: 'BHEL Indrapuri',
    lat: 23.2512,
    lng: 77.4631,
    monthlyRent: 6500,
    securityDeposit: 6500,
    foodIncluded: true,
    sharingType: 'triple',
    suitableFor: ['students', 'girls'],
    amenities: ['wifi', 'fan', 'bed', 'mattress', 'wardrobe', 'meals', 'cctv'],
    sourceType: 'public_directory',
    verificationStatus: 'pending',
    ownerName: 'S R Girls Hostel (Public Directory)',
    nearbyHub: { name: 'MP Nagar & LNCT Corridor', category: 'College', distance: '2.6 km' },
    rating: 4.2,
    reviewCount: 19,
    photos: []
  },
  {
    title: 'Youth Hostel Malviya Nagar — Bhopal',
    description: 'Central Bhopal student and youth accommodation in Malviya Nagar close to MP Nagar coaching hubs.',
    propertyType: 'hostel',
    city: 'Bhopal',
    state: 'Madhya Pradesh',
    locality: 'Malviya Nagar',
    address: '106, Malviya Nagar, Bhopal, Madhya Pradesh 462003',
    landmark: 'TT Nagar / New Market',
    lat: 23.2355,
    lng: 77.4022,
    monthlyRent: 7200,
    securityDeposit: 0,
    foodIncluded: false,
    sharingType: 'double',
    suitableFor: ['students', 'workingProfessionals', 'boys', 'girls'],
    amenities: ['wifi', 'fan', 'bed', 'mattress', 'security', 'waterPurifier'],
    sourceType: 'public_directory',
    verificationStatus: 'verified',
    publicWebsite: 'https://www.yhaindia.org/',
    ownerName: 'YHAI Bhopal Network',
    contactPhone: '+91 98260 17187',
    nearbyHub: { name: 'MANIT & MP Nagar', category: 'University', distance: '3.0 km' },
    rating: 4.1,
    reviewCount: 21,
    photos: []
  },

  // GUWAHATI (Assam / North-East Capital Gateway)
  {
    title: 'Priyadarshini Girls Hostel — Lachit Nagar',
    description: 'Safe girls student hostel in Lachit Nagar near Cotton University and Guwahati coaching centers with meals.',
    propertyType: 'hostel',
    city: 'Guwahati',
    state: 'Assam',
    locality: 'Lachit Nagar',
    address: 'Lachit Nagar, Guwahati, Assam 781007',
    landmark: 'GS Road / Ulubari',
    lat: 26.1765,
    lng: 91.7582,
    monthlyRent: 6800,
    securityDeposit: 6800,
    foodIncluded: true,
    sharingType: 'double',
    suitableFor: ['students', 'girls'],
    amenities: ['wifi', 'fan', 'bed', 'mattress', 'wardrobe', 'meals', 'security'],
    sourceType: 'public_directory',
    verificationStatus: 'pending',
    ownerName: 'Priyadarshini Hostel (Public Directory)',
    nearbyHub: { name: 'Cotton University & GS Road', category: 'University', distance: '2.1 km' },
    rating: 4.2,
    reviewCount: 14,
    photos: []
  },
  {
    title: 'Bhavisha Luxury Hostel — Beltola Guwahati',
    description: 'Clean furnished student and young professional hostel on Jatiya Swahid Road in Beltola.',
    propertyType: 'hostel',
    city: 'Guwahati',
    state: 'Assam',
    locality: 'Beltola',
    address: 'Jatiya Swahid Road, Beltola, Guwahati, Assam 781028',
    landmark: 'Beltola Tiniali',
    lat: 26.1257,
    lng: 91.8012,
    monthlyRent: 6200,
    securityDeposit: 6200,
    foodIncluded: true,
    sharingType: 'double',
    suitableFor: ['students', 'workingProfessionals', 'boys'],
    amenities: ['wifi', 'fan', 'bed', 'mattress', 'powerBackup', 'meals', 'waterPurifier'],
    sourceType: 'public_directory',
    verificationStatus: 'pending',
    ownerName: 'Bhavisha Hostel (Public Directory)',
    nearbyHub: { name: 'Dispur Capital Complex', category: 'Office', distance: '2.5 km' },
    rating: 4.1,
    reviewCount: 12,
    photos: []
  },

  // THIRUVANANTHAPURAM (Kerala Capital)
  {
    title: 'Youth Hostel Kazhakuttom (YHAI) — Near Technopark',
    description: 'Publicly listed youth hostel in Kazhakuttom near Technopark IT Hub offering AC/Non-AC rooms and dormitory beds.',
    propertyType: 'hostel',
    city: 'Thiruvananthapuram',
    state: 'Kerala',
    locality: 'Kazhakuttom',
    address: 'S.A Tower, Kazhakuttom Post, Near KSEB Sub Station, Thiruvananthapuram, Kerala 695582',
    landmark: 'Technopark Phase 1 Gate',
    lat: 8.5679,
    lng: 76.8732,
    monthlyRent: 6500,
    securityDeposit: 0,
    foodIncluded: false,
    sharingType: 'fourSharing',
    suitableFor: ['students', 'workingProfessionals', 'boys', 'girls'],
    amenities: ['wifi', 'ac', 'bed', 'mattress', 'security', 'parking'],
    sourceType: 'public_directory',
    verificationStatus: 'verified',
    publicWebsite: 'https://www.yhaindia.org/',
    ownerName: 'Youth Hostel Thiruvananthapuram',
    contactPhone: '+91 94969 19000',
    nearbyHub: { name: 'Technopark IT Park & CET', category: 'ITPark', distance: '1.2 km' },
    rating: 4.3,
    reviewCount: 38,
    photos: []
  },
  {
    title: 'Nice PG Gents — Kumarapuram',
    description: 'Economical student and working men PG accommodation on Murinjapalam-Kumarapuram Road with homestyle Kerala meals.',
    propertyType: 'PG',
    city: 'Thiruvananthapuram',
    state: 'Kerala',
    locality: 'Kumarapuram',
    address: 'Murinjapalam-Kumarapuram Road, Thiruvananthapuram, Kerala 695011',
    landmark: 'Medical College Junction',
    lat: 8.5163,
    lng: 76.9317,
    monthlyRent: 5500,
    securityDeposit: 5500,
    foodIncluded: true,
    sharingType: 'triple',
    suitableFor: ['students', 'workingProfessionals', 'boys'],
    amenities: ['wifi', 'fan', 'bed', 'mattress', 'meals', 'waterPurifier'],
    sourceType: 'public_directory',
    verificationStatus: 'pending',
    ownerName: 'Nice PG (Public Directory)',
    nearbyHub: { name: 'Trivandrum Medical College', category: 'College', distance: '800m' },
    rating: 4.2,
    reviewCount: 18,
    photos: []
  },

  // KOTA (Major Student Coaching Hub)
  {
    title: 'Ramanuj Mansion Girls Hostel — Kunadi (Opposite Allen Sangyan)',
    description: 'Purpose-built coaching student girls hostel in Landmark City Kunadi directly opposite Allen Career Institute.',
    propertyType: 'hostel',
    city: 'Kota',
    state: 'Rajasthan',
    locality: 'Kunadi',
    address: 'Landmark City, Opposite Allen Sangyan Building, Kunadi, Kota, Rajasthan 324008',
    landmark: 'Allen Sangyan Kunadi',
    lat: 25.1992,
    lng: 75.8331,
    monthlyRent: 13500,
    securityDeposit: 13500,
    foodIncluded: true,
    sharingType: 'single',
    suitableFor: ['students', 'girls'],
    amenities: ['wifi', 'ac', 'bed', 'mattress', 'studyTable', 'chair', 'meals', 'cctv', 'biometric', 'housekeeping'],
    sourceType: 'public_directory',
    verificationStatus: 'pending',
    ownerName: 'Ramanuj Mansion (Public Directory)',
    nearbyHub: { name: 'Allen Career Institute Kunadi', category: 'College', distance: '150m' },
    rating: 4.5,
    reviewCount: 31,
    photos: []
  },
  {
    title: 'Oxyzone Prime Boys Hostel — New Rajeev Gandhi Nagar',
    description: 'Modern student hostel near City Park & Coaching complexes in Rajeev Gandhi Nagar with mess, gym, and 24/7 security.',
    propertyType: 'hostel',
    city: 'Kota',
    state: 'Rajasthan',
    locality: 'Rajeev Gandhi Nagar',
    address: 'New Rajeev Gandhi Nagar, Near City Park, Kota, Rajasthan 324005',
    landmark: 'City Park Kota',
    lat: 25.1436,
    lng: 75.8505,
    monthlyRent: 10500,
    securityDeposit: 10500,
    foodIncluded: true,
    sharingType: 'single',
    suitableFor: ['students', 'boys'],
    amenities: ['wifi', 'ac', 'bed', 'mattress', 'studyTable', 'meals', 'cctv', 'powerBackup'],
    sourceType: 'public_directory',
    verificationStatus: 'pending',
    ownerName: 'Oxyzone Prime (Public Directory)',
    nearbyHub: { name: 'Rajeev Gandhi Nagar Coaching Belt', category: 'College', distance: '400m' },
    rating: 4.4,
    reviewCount: 27,
    photos: []
  },

  // ADDITIONAL OFFICIAL HOSTELLER PROPERTIES WITH VERIFIED PHOTOS
  {
    title: 'The Hosteller Pune — Viman Nagar',
    description: 'Furnished co-living hostel rooms and dormitories near Symbiosis Campus & Phoenix Marketcity in Viman Nagar.',
    propertyType: 'hostel',
    city: 'Pune',
    state: 'Maharashtra',
    locality: 'Viman Nagar',
    address: 'Plot No. 20, Sr. No. 232 1/2, Sakore Nagar, Viman Nagar, Pune, Maharashtra 411014',
    landmark: 'Symbiosis Viman Nagar',
    lat: 18.5679,
    lng: 73.9143,
    monthlyRent: 12900,
    securityDeposit: 0,
    foodIncluded: false,
    sharingType: 'fourSharing',
    suitableFor: ['students', 'workingProfessionals', 'bachelors'],
    amenities: ['wifi', 'ac', 'bed', 'mattress', 'cctv', 'housekeeping', 'commonArea'],
    sourceType: 'public_directory',
    verificationStatus: 'verified',
    publicWebsite: 'https://www.thehosteller.com/hostels/the-hosteller-pune-viman-nagar/',
    ownerName: 'The Hosteller (Public Directory)',
    nearbyHub: { name: 'Symbiosis Viman Nagar & EON IT Park', category: 'College', distance: '1.1 km' },
    rating: 4.6,
    reviewCount: 54,
    photos: [
      'https://static.thehosteller.com/hostel/images/image.jpg/image-1798444120100.jpg',
      'https://static.thehosteller.com/Hostel/the-hosteller-pune,-viman-nagar/image-1798443683265.jpg'
    ]
  },
  {
    title: 'The Hosteller Hyderabad — HITEC City',
    description: 'Co-living hostel in Madhapur Jubilee Enclave minutes away from Cyber Towers, Mindspace, and HITEC City IT offices.',
    propertyType: 'hostel',
    city: 'Hyderabad',
    state: 'Telangana',
    locality: 'Madhapur / HITEC City',
    address: 'Plot No. 48, Jubilee Enclave, Madhapur, Hyderabad, Telangana 500081',
    landmark: 'HITEC City Metro',
    lat: 17.4486,
    lng: 78.3812,
    monthlyRent: 12500,
    securityDeposit: 0,
    foodIncluded: false,
    sharingType: 'fourSharing',
    suitableFor: ['workingProfessionals', 'students', 'bachelors'],
    amenities: ['wifi', 'ac', 'bed', 'mattress', 'cctv', 'housekeeping', 'commonArea'],
    sourceType: 'public_directory',
    verificationStatus: 'verified',
    publicWebsite: 'https://www.thehosteller.com/hostels/the-hosteller-hyderabad-hitec-city/',
    ownerName: 'The Hosteller (Public Directory)',
    nearbyHub: { name: 'HITEC City & Mindspace IT Park', category: 'ITPark', distance: '900m' },
    rating: 4.5,
    reviewCount: 49,
    photos: [
      'https://static.thehosteller.com/hostel/images/image.jpg/image-1768574730183.jpg',
      'https://static.thehosteller.com/hostel/images/image.jpg/image-1763094783034.jpg'
    ]
  }
];

const HUB_LOCATIONS = [
  { name: 'KIIT University Campus 6', type: 'university', city: 'Bhubaneswar', state: 'Odisha', address: 'Patia, Bhubaneswar 751024', location: { type: 'Point', coordinates: [85.8190, 20.3533] } },
  { name: 'ITER SOA University', type: 'college', city: 'Bhubaneswar', state: 'Odisha', address: 'Jagamara, Bhubaneswar 751030', location: { type: 'Point', coordinates: [85.7981, 20.2505] } },
  { name: 'Delhi University North Campus', type: 'university', city: 'Delhi', state: 'Delhi', address: 'University Enclave, Delhi 110007', location: { type: 'Point', coordinates: [77.2116, 28.6892] } },
  { name: 'Delhi University South Campus', type: 'university', city: 'Delhi', state: 'Delhi', address: 'Benito Juarez Marg, New Delhi 110021', location: { type: 'Point', coordinates: [77.1636, 28.5844] } },
  { name: 'Koramangala & Electronic City Hub', type: 'ITPark', city: 'Bengaluru', state: 'Karnataka', address: 'Koramangala, Bengaluru 560034', location: { type: 'Point', coordinates: [77.6245, 12.9352] } },
  { name: 'Hinjewadi IT Park Phase 1', type: 'ITPark', city: 'Pune', state: 'Maharashtra', address: 'Hinjewadi, Pune 411057', location: { type: 'Point', coordinates: [73.7389, 18.5913] } },
  { name: 'HITEC City & Madhapur', type: 'ITPark', city: 'Hyderabad', state: 'Telangana', address: 'HITEC City, Hyderabad 500081', location: { type: 'Point', coordinates: [78.3808, 17.4435] } },
  { name: 'OMR Tidel Park & IIT Madras', type: 'ITPark', city: 'Chennai', state: 'Tamil Nadu', address: 'Taramani, Chennai 600113', location: { type: 'Point', coordinates: [80.2433, 12.9901] } },
  { name: 'Powai / IIT Bombay Tech Corridor', type: 'university', city: 'Mumbai', state: 'Maharashtra', address: 'Powai, Mumbai 400076', location: { type: 'Point', coordinates: [72.9133, 19.1334] } },
  { name: 'Salt Lake Sector V IT Hub', type: 'ITPark', city: 'Kolkata', state: 'West Bengal', address: 'Bidhannagar, Kolkata 700091', location: { type: 'Point', coordinates: [88.4328, 22.5726] } },
  { name: 'University of Rajasthan & Gopalpura', type: 'university', city: 'Jaipur', state: 'Rajasthan', address: 'JLN Marg, Jaipur 302004', location: { type: 'Point', coordinates: [75.8154, 26.8891] } },
  { name: 'Panjab University Sector 14', type: 'university', city: 'Chandigarh', state: 'Chandigarh', address: 'Sector 14, Chandigarh 160014', location: { type: 'Point', coordinates: [76.7685, 30.7604] } },
  { name: 'Gomti Nagar & Lucknow University', type: 'office', city: 'Lucknow', state: 'Uttar Pradesh', address: 'Gomti Nagar, Lucknow 226010', location: { type: 'Point', coordinates: [80.9926, 26.8531] } },
  { name: 'Navrangpura & Gujarat University', type: 'university', city: 'Ahmedabad', state: 'Gujarat', address: 'Navrangpura, Ahmedabad 380009', location: { type: 'Point', coordinates: [72.5467, 23.0374] } },
  { name: 'Boring Road & NIT Patna Hub', type: 'college', city: 'Patna', state: 'Bihar', address: 'Boring Road, Patna 800001', location: { type: 'Point', coordinates: [85.1157, 25.6143] } },
  { name: 'MANIT & MP Nagar Bhopal', type: 'university', city: 'Bhopal', state: 'Madhya Pradesh', address: 'Link Road 3, Bhopal 462003', location: { type: 'Point', coordinates: [77.4084, 23.2143] } },
  { name: 'Cotton University & Dispur Hub', type: 'university', city: 'Guwahati', state: 'Assam', address: 'Panbazar, Guwahati 781001', location: { type: 'Point', coordinates: [91.7458, 26.1879] } },
  { name: 'Technopark Kazhakuttom', type: 'ITPark', city: 'Thiruvananthapuram', state: 'Kerala', address: 'Kazhakuttom, Thiruvananthapuram 695581', location: { type: 'Point', coordinates: [76.8812, 8.5581] } },
  { name: 'Rajpur Road & Graphic Era Dehradun', type: 'college', city: 'Dehradun', state: 'Uttarakhand', address: 'Dehradun 248001', location: { type: 'Point', coordinates: [78.0322, 30.3165] } },
  { name: 'Allen & Resonance Coaching Hub', type: 'college', city: 'Kota', state: 'Rajasthan', address: 'Rajeev Gandhi Nagar, Kota 324005', location: { type: 'Point', coordinates: [75.8505, 25.1436] } }
];

export const seedIndiaDatabase = async () => {
  const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/roomnest';
  await mongoose.connect(mongoUri, {
    maxPoolSize: 20,
    serverSelectionTimeoutMS: 10000
  });
  console.log(`[Seeder] Connected to MongoDB: ${mongoose.connection.host}/${mongoose.connection.name}`);

  // Reset collections cleanly so there are zero stale/duplicate records
  await Promise.all([
    User.deleteMany({}),
    Property.deleteMany({}),
    Location.deleteMany({}),
    NearbyService.deleteMany({}),
    Visit.deleteMany({}),
    Review.deleteMany({}),
    AuditLog.deleteMany({}),
    ForumPost.deleteMany({})
  ]);

  const passwordHash = await bcrypt.hash('Password@123', 12);

  const admin = await User.create({
    name: 'RoomNest System Admin',
    email: 'admin@roomnest.in',
    phone: '9999900000',
    passwordHash,
    role: 'admin',
    isEmailVerified: true,
    isPhoneVerified: true,
    verificationStatus: 'verified'
  });

  const ownerBbsr = await User.create({
    name: 'Ramesh Chandra Jena',
    email: 'owner.bbsr@roomnest.in',
    phone: '9853011223',
    passwordHash,
    role: 'owner',
    isEmailVerified: true,
    isPhoneVerified: true,
    verificationStatus: 'verified',
    verifiedAt: new Date(),
    verifiedBy: admin._id
  });

  const brokerPartner = await User.create({
    name: 'Kalinga & Metro Realty Partners',
    email: 'broker@roomnest.in',
    phone: '9437099881',
    passwordHash,
    role: 'broker',
    isEmailVerified: true,
    isPhoneVerified: true,
    verificationStatus: 'verified',
    verifiedAt: new Date(),
    verifiedBy: admin._id
  });

  const tenantStudent = await User.create({
    name: 'Ankita Tripathy',
    email: 'student.ankita@gmail.com',
    phone: '9876543210',
    passwordHash,
    role: 'tenant',
    isEmailVerified: true,
    isPhoneVerified: true,
    verificationStatus: 'verified'
  });

  // Load curated Stanza dataset
  const stanzaPath = path.join(__dirname, 'stanzaVerifiedData.json');
  const stanzaRaw = fs.existsSync(stanzaPath)
    ? JSON.parse(fs.readFileSync(stanzaPath, 'utf8'))
    : [];

  const stanzaDocs = stanzaRaw
    .filter(item => item.name && item.cityName && Number.isFinite(item.lat) && Number.isFinite(item.lng) && item.price > 0)
    .map(item => {
      const city = item.cityName.trim();
      const state = CITY_STATE_MAP[city] || 'India';
      const photos = Array.isArray(item.images) ? item.images.filter(Boolean) : [];
      const sharing = item.occupancies?.some(o => /single/i.test(o))
        ? 'single'
        : item.occupancies?.some(o => /triple/i.test(o))
          ? 'triple'
          : 'double';

      return {
        title: String(item.title || item.name).replace(/\bStanza\s+Living\s+/gi, '').trim(),
        description: String(item.description || '').replace(/\bStanza\s+Living\s+/gi, '').trim(),
        propertyType: 'PG',
        city,
        state,
        locality: item.locality || city,
        address: item.address || `${item.locality}, ${city}`,
        landmark: item.landmark || item.locality || '',
        location: { type: 'Point', coordinates: [item.lng, item.lat] },
        monthlyRent: item.price,
        securityDeposit: item.price,
        maintenance: 0,
        electricityIncluded: false,
        waterIncluded: true,
        foodIncluded: item.facilities?.some(f => /meal/i.test(f)) || false,
        sharingType: sharing,
        suitableFor: mapGenderToSuitableFor(item.gender),
        amenities: mapFacilitiesToAmenities(item.facilities),
        status: 'available',
        verificationStatus: 'verified',
        verifiedAt: new Date(),
        verifiedBy: admin._id,
        sourceType: 'public_directory',
        publicWebsite: '',
        ownerName: 'RoomNest Partner Residence',
        nearbyHub: { name: item.locality || city, category: 'Hub', distance: 'Walking distance' },
        rating: item.rating > 0 ? Math.min(item.rating, 5) : 4.2,
        reviewCount: 18,
        photos,
        thumbnail: photos[0] || ''
      };
    });

  const directoryDocs = PUBLIC_DIRECTORY_PROPERTIES.map(item => ({
    title: item.title,
    description: item.description,
    propertyType: item.propertyType,
    owner: item.sourceType === 'verified_owner' ? ownerBbsr._id : undefined,
    broker: item.sourceType === 'verified_broker' ? brokerPartner._id : undefined,
    city: item.city,
    state: item.state,
    locality: item.locality,
    address: item.address,
    landmark: item.landmark || item.locality,
    location: { type: 'Point', coordinates: [item.lng, item.lat] },
    monthlyRent: item.monthlyRent,
    securityDeposit: item.securityDeposit ?? item.monthlyRent,
    maintenance: item.maintenance || 0,
    electricityIncluded: item.electricityIncluded || false,
    waterIncluded: true,
    foodIncluded: item.foodIncluded || false,
    sharingType: item.sharingType || 'double',
    suitableFor: item.suitableFor || ['students', 'workingProfessionals'],
    amenities: item.amenities || ['wifi', 'bed', 'mattress', 'waterPurifier'],
    status: 'available',
    verificationStatus: item.verificationStatus || 'pending',
    verifiedAt: item.verificationStatus === 'verified' ? new Date() : undefined,
    verifiedBy: item.verificationStatus === 'verified' ? admin._id : undefined,
    sourceType: item.sourceType || 'public_directory',
    publicWebsite: '',
    ownerName: item.ownerName || 'RoomNest Partner Residence',
    contactPhone: item.contactPhone || '',
    nearbyHub: item.nearbyHub || { name: item.locality, category: 'Hub', distance: 'Nearby' },
    rating: item.rating || 4.2,
    reviewCount: item.reviewCount || 12,
    photos: item.photos || [],
    thumbnail: (item.photos && item.photos[0]) || ''
  }));

  const allDocs = [...directoryDocs, ...stanzaDocs];
  const insertedProps = await Property.insertMany(allDocs, { ordered: false });
  const insertedLocs = await Location.insertMany(HUB_LOCATIONS);

  await NearbyService.insertMany([
    // Bhubaneswar
    { name: 'Patia Home Tiffin Express', category: 'mess', city: 'Bhubaneswar', locality: 'Patia', description: 'Balanced Odia & North Indian daily student meals near KIIT & Infocity.', phone: '+91 98530 99887', location: { type: 'Point', coordinates: [85.8192, 20.3538] }, priceRange: '₹2,400 / month', operatingHours: '07:30 AM - 10:00 PM', serviceArea: 'Patia, Jagamara, Infocity', verified: true, rating: 4.6 },
    { name: 'Kalinga Swift Packers & Movers', category: 'packersMovers', city: 'Bhubaneswar', locality: 'Khandagiri', description: 'Dedicated Chhota Hathi / Tata Ace + 2 helpers across Bhubaneswar.', phone: '+91 94371 22011', location: { type: 'Point', coordinates: [85.7850, 20.2560] }, priceRange: 'From ₹1,600', operatingHours: '07:00 AM - 09:00 PM', serviceArea: 'Patia, Khandagiri, Saheed Nagar', verified: true, rating: 4.5 },
    { name: 'Bhubaneswar QuickWash & Iron', category: 'laundry', city: 'Bhubaneswar', locality: 'Jagamara', description: '24-hr wash, dry & fold package for hostel & PG residents.', phone: '+91 98531 11400', location: { type: 'Point', coordinates: [85.7980, 20.2640] }, priceRange: '₹549 / month', operatingHours: '08:00 AM - 09:00 PM', serviceArea: 'Jagamara, ITER, Dumduma', verified: true, rating: 4.4 },
    { name: 'Patia FiberNet Express', category: 'wifi', city: 'Bhubaneswar', locality: 'Patia', description: '200 Mbps broadband router setup in 4 hours.', phone: '+91 98532 77001', location: { type: 'Point', coordinates: [85.8210, 20.3510] }, priceRange: '₹499 / month', operatingHours: '09:00 AM - 08:00 PM', serviceArea: 'All Bhubaneswar', verified: true, rating: 4.7 },

    // Delhi
    { name: 'North Campus Homely Thali Tiffin', category: 'mess', city: 'Delhi', locality: 'North Campus', description: 'Hygienic North & South Indian tiffins delivered to Kamla Nagar & Hudson Lane.', phone: '+91 98110 44221', location: { type: 'Point', coordinates: [77.2116, 28.6892] }, priceRange: '₹3,200 / month', operatingHours: '08:00 AM - 10:00 PM', serviceArea: 'Kamla Nagar, Hudson Lane, Satya Niketan', verified: true, rating: 4.7 },
    { name: 'Capital Campus Movers & Shifting', category: 'packersMovers', city: 'Delhi', locality: 'South Campus', description: 'Insured PG luggage & 1BHK shifting across Delhi NCR & Metro corridors.', phone: '+91 98112 66300', location: { type: 'Point', coordinates: [77.1705, 28.5869] }, priceRange: 'From ₹2,200', operatingHours: '07:00 AM - 10:00 PM', serviceArea: 'North Campus, South Campus, Laxmi Nagar', verified: true, rating: 4.6 },
    { name: 'Delhi SpinDry Student Laundry', category: 'laundry', city: 'Delhi', locality: 'Laxmi Nagar', description: 'Doorstep pickup & steam press tailored for students & UPSC aspirants.', phone: '+91 98114 55809', location: { type: 'Point', coordinates: [77.2773, 28.6304] }, priceRange: '₹799 / month', operatingHours: '08:00 AM - 09:30 PM', serviceArea: 'Mukherjee Nagar, Old Rajinder Nagar, Laxmi Nagar', verified: true, rating: 4.5 },
    { name: 'NCR Fiber 300Mbps Connect', category: 'wifi', city: 'Delhi', locality: 'Hauz Khas', description: 'Same-day dual-band fiber Wi-Fi installation for rooms & PGs.', phone: '+91 98115 20200', location: { type: 'Point', coordinates: [77.2066, 28.5494] }, priceRange: '₹599 / month', operatingHours: '09:00 AM - 09:00 PM', serviceArea: 'Delhi NCR', verified: true, rating: 4.8 },

    // Bengaluru
    { name: 'Koramangala Cloud Kitchen Mess', category: 'mess', city: 'Bengaluru', locality: 'Koramangala', description: 'High-protein tech-park tiffin & South/North daily lunch + dinner.', phone: '+91 98451 11900', location: { type: 'Point', coordinates: [77.6245, 12.9352] }, priceRange: '₹3,600 / month', operatingHours: '07:30 AM - 10:30 PM', serviceArea: 'Koramangala, HSR Layout, BTM', verified: true, rating: 4.7 },
    { name: 'Koramangala QuickWash Laundry', category: 'laundry', city: 'Bengaluru', locality: 'Koramangala', description: 'Per-kg & monthly subscription doorstep wash + fold.', phone: '+91 98450 33112', location: { type: 'Point', coordinates: [77.6245, 12.9352] }, priceRange: '₹799 / month', operatingHours: '08:00 AM - 09:00 PM', serviceArea: 'Koramangala, HSR, Indiranagar', verified: true, rating: 4.6 },
    { name: 'Silicon Valley Swift Packers', category: 'packersMovers', city: 'Bengaluru', locality: 'Whitefield', description: 'Weekend IT corridor apartment & PG relocation with packing crew.', phone: '+91 98452 99011', location: { type: 'Point', coordinates: [77.7499, 12.9698] }, priceRange: 'From ₹2,400', operatingHours: '07:00 AM - 09:00 PM', serviceArea: 'Whitefield, Electronic City, Marathahalli', verified: true, rating: 4.5 },
    { name: 'BLR ACT / Airtel FastFiber', category: 'wifi', city: 'Bengaluru', locality: 'HSR Layout', description: 'Zero-throttling 300 Mbps WFH fiber setup within 3 hours.', phone: '+91 98453 40404', location: { type: 'Point', coordinates: [77.6387, 12.9121] }, priceRange: '₹699 / month', operatingHours: '09:00 AM - 08:30 PM', serviceArea: 'All Bengaluru', verified: true, rating: 4.8 },

    // Pune
    { name: 'Hinjewadi Maharashtrian & Home Tiffin', category: 'mess', city: 'Pune', locality: 'Hinjewadi', description: 'Fresh chapati, sabzi, dal, rice & weekend special delivered to IT PGs.', phone: '+91 98231 55200', location: { type: 'Point', coordinates: [73.7389, 18.5913] }, priceRange: '₹2,800 / month', operatingHours: '07:30 AM - 10:00 PM', serviceArea: 'Hinjewadi Phase 1-3, Wakad, Baner', verified: true, rating: 4.6 },
    { name: 'Deccan Student Movers & Shifting', category: 'packersMovers', city: 'Pune', locality: 'Viman Nagar', description: 'Affordable hostel & 1BHK shifting across Viman Nagar, Kothrud & Wakad.', phone: '+91 98232 10800', location: { type: 'Point', coordinates: [73.9143, 18.5679] }, priceRange: 'From ₹1,900', operatingHours: '07:30 AM - 09:00 PM', serviceArea: 'Pune Metro Area', verified: true, rating: 4.5 },
    { name: 'Pune FreshFold Laundry', category: 'laundry', city: 'Pune', locality: 'Viman Nagar', description: 'Student & IT professional doorstep laundry with 24hr delivery.', phone: '+91 98233 77119', location: { type: 'Point', coordinates: [73.9150, 18.5685] }, priceRange: '₹649 / month', operatingHours: '08:00 AM - 09:00 PM', serviceArea: 'Viman Nagar, Kharadi, Hinjewadi', verified: true, rating: 4.5 },

    // Mumbai
    { name: 'Andheri West Daily Dabba Express', category: 'mess', city: 'Mumbai', locality: 'Andheri West', description: 'Mumbai-style homely lunch & dinner dabba service near Metro lines.', phone: '+91 98201 44110', location: { type: 'Point', coordinates: [72.8362, 19.1364] }, priceRange: '₹3,800 / month', operatingHours: '07:30 AM - 10:00 PM', serviceArea: 'Andheri, Bandra, Powai', verified: true, rating: 4.7 },
    { name: 'Mumbai Harbour Swift Movers', category: 'packersMovers', city: 'Mumbai', locality: 'Powai', description: 'Elevator-ready apartment & PG shifting with waterproofing wrap.', phone: '+91 98202 88300', location: { type: 'Point', coordinates: [72.9051, 19.1176] }, priceRange: 'From ₹2,800', operatingHours: '07:00 AM - 09:00 PM', serviceArea: 'Andheri, Powai, Navi Mumbai', verified: true, rating: 4.6 },
    { name: 'Western Suburbs Express Laundry', category: 'laundry', city: 'Mumbai', locality: 'Andheri West', description: 'Rain-proof heated dry & steam press laundry service.', phone: '+91 98203 19001', location: { type: 'Point', coordinates: [72.8380, 19.1350] }, priceRange: '₹899 / month', operatingHours: '08:00 AM - 09:30 PM', serviceArea: 'Western Line & Powai', verified: true, rating: 4.6 },

    // Hyderabad
    { name: 'HITEC City Andhra & North Tiffin', category: 'mess', city: 'Hyderabad', locality: 'Madhapur', description: 'Fresh regional curries, sambar, millet options & rotis near Cyber Towers.', phone: '+91 98490 66112', location: { type: 'Point', coordinates: [78.3915, 17.4486] }, priceRange: '₹2,900 / month', operatingHours: '07:30 AM - 10:00 PM', serviceArea: 'Madhapur, Gachibowli, Kondapur', verified: true, rating: 4.7 },
    { name: 'Cyberabad Relocation & Movers', category: 'packersMovers', city: 'Hyderabad', locality: 'Gachibowli', description: 'Insured room & flat shifting across IT corridors.', phone: '+91 98491 77220', location: { type: 'Point', coordinates: [78.3489, 17.4401] }, priceRange: 'From ₹1,950', operatingHours: '07:30 AM - 09:00 PM', serviceArea: 'Gachibowli, HITEC, Kukatpally', verified: true, rating: 4.5 },

    // Chennai, Kolkata, Jaipur, Kota, Gurgaon, Indore, Chandigarh, Ahmedabad, Lucknow
    { name: 'Guindy & Taramani Home Tiffin', category: 'mess', city: 'Chennai', locality: 'Guindy', description: 'South & North Indian daily meals for IIT Madras & IT corridor residents.', phone: '+91 98401 33221', location: { type: 'Point', coordinates: [80.2206, 13.0067] }, priceRange: '₹2,700 / month', operatingHours: '07:30 AM - 09:30 PM', serviceArea: 'Guindy, Adyar, Velachery', verified: true, rating: 4.6 },
    { name: 'Salt Lake Sector V Meal & Laundry Hub', category: 'mess', city: 'Kolkata', locality: 'Salt Lake', description: 'Bengali & North Indian home-style meals near Sector V IT parks.', phone: '+91 98301 55443', location: { type: 'Point', coordinates: [88.4321, 22.5735] }, priceRange: '₹2,400 / month', operatingHours: '08:00 AM - 10:00 PM', serviceArea: 'Salt Lake, New Town, Jadavpur', verified: true, rating: 4.6 },
    { name: 'Jaipur MI Road Royal Tiffin', category: 'mess', city: 'Jaipur', locality: 'MI Road', description: 'Rajasthani & homestyle vegetarian meals for students & interns.', phone: '+91 98290 11224', location: { type: 'Point', coordinates: [75.8051, 26.9157] }, priceRange: '₹2,300 / month', operatingHours: '08:00 AM - 09:30 PM', serviceArea: 'MI Road, Malviya Nagar, Tonk Road', verified: true, rating: 4.5 },
    { name: 'Kota Coaching Zone Nutritious Mess', category: 'mess', city: 'Kota', locality: 'Rajeev Gandhi Nagar', description: 'Parent-verified low-oil meals near Allen & Resonance campuses.', phone: '+91 98291 88776', location: { type: 'Point', coordinates: [75.8505, 25.1436] }, priceRange: '₹2,500 / month', operatingHours: '07:00 AM - 10:00 PM', serviceArea: 'Rajeev Gandhi Nagar, Jawahar Nagar', verified: true, rating: 4.7 },
    { name: 'CyberHub & DLF Tiffin & Laundry', category: 'mess', city: 'Gurgaon', locality: 'DLF Phase 3', description: 'Daily executive meal boxes + doorstep laundry near Cyber City.', phone: '+91 98180 66554', location: { type: 'Point', coordinates: [77.0942, 28.4936] }, priceRange: '₹3,500 / month', operatingHours: '08:00 AM - 10:00 PM', serviceArea: 'DLF Phase 1-4, Sector 14, Sohna Road', verified: true, rating: 4.6 },
    { name: 'Vijay Nagar Indore Homestyle Tiffin', category: 'mess', city: 'Indore', locality: 'Vijay Nagar', description: 'Clean daily student meals in Indore education & IT zone.', phone: '+91 98260 44332', location: { type: 'Point', coordinates: [75.8937, 22.7533] }, priceRange: '₹2,200 / month', operatingHours: '08:00 AM - 09:30 PM', serviceArea: 'Vijay Nagar, Bhawarkuan', verified: true, rating: 4.6 },
    { name: 'Sector 15 Chandigarh Meals & WiFi', category: 'mess', city: 'Chandigarh', locality: 'Sector 15', description: 'Fresh Punjabi & North Indian tiffins near Panjab University.', phone: '+91 98140 77889', location: { type: 'Point', coordinates: [76.7684, 30.7578] }, priceRange: '₹2,600 / month', operatingHours: '08:00 AM - 09:30 PM', serviceArea: 'Sector 14, Sector 15, Sector 34', verified: true, rating: 4.6 },
    { name: 'Navrangpura Ahmedabad Student Mess', category: 'mess', city: 'Ahmedabad', locality: 'Navrangpura', description: 'Pure veg Gujarati & North Indian tiffin service.', phone: '+91 98250 99110', location: { type: 'Point', coordinates: [72.5594, 23.0365] }, priceRange: '₹2,500 / month', operatingHours: '08:00 AM - 09:30 PM', serviceArea: 'Navrangpura, Vastrapur, SG Highway', verified: true, rating: 4.5 },
    { name: 'Gomti Nagar Lucknow Homely Tiffin', category: 'mess', city: 'Lucknow', locality: 'Gomti Nagar', description: 'Homestyle tiffin & evening snacks delivered across Gomti Nagar.', phone: '+91 98390 22334', location: { type: 'Point', coordinates: [80.9964, 26.8500] }, priceRange: '₹2,300 / month', operatingHours: '08:00 AM - 09:30 PM', serviceArea: 'Gomti Nagar, Hazratganj', verified: true, rating: 4.5 },

    // Remaining 10 cities: Coimbatore, Dehradun, Greater Noida, Kochi, Vadodara, Manipal, Patna, Guwahati, Bhopal, Thiruvananthapuram
    { name: 'Peelamedu Coimbatore Homestyle Mess', category: 'mess', city: 'Coimbatore', locality: 'Peelamedu', description: 'Nutritious South & North Indian daily meals near PSG & Avinashi Road.', phone: '+91 98422 11044', location: { type: 'Point', coordinates: [77.0028, 11.0283] }, priceRange: '₹2,400 / month', operatingHours: '07:30 AM - 09:30 PM', serviceArea: 'Peelamedu, Gandhipuram, Saravanampatti', verified: true, rating: 4.6 },
    { name: 'Rajpur Road Dehradun Student Tiffin', category: 'mess', city: 'Dehradun', locality: 'Rajpur Road', description: 'Warm homestyle meals for Graphic Era, DIT & UPES residents.', phone: '+91 98370 55112', location: { type: 'Point', coordinates: [78.0322, 30.3165] }, priceRange: '₹2,600 / month', operatingHours: '07:30 AM - 09:30 PM', serviceArea: 'Rajpur Road, Clement Town, Jakhan', verified: true, rating: 4.6 },
    { name: 'Knowledge Park Greater Noida Tiffin', category: 'mess', city: 'Greater Noida', locality: 'Knowledge Park', description: 'Hostel & PG lunch/dinner plans near Sharda, Galgotias & Pari Chowk.', phone: '+91 98119 33201', location: { type: 'Point', coordinates: [77.5030, 28.4744] }, priceRange: '₹2,700 / month', operatingHours: '07:30 AM - 10:00 PM', serviceArea: 'Knowledge Park I-III, Alpha, Pari Chowk', verified: true, rating: 4.5 },
    { name: 'Kakkanad Infopark Kerala & Veg Mess', category: 'mess', city: 'Kochi', locality: 'Kakkanad', description: 'Daily Kerala meals & chapati combos near Infopark & CUSAT.', phone: '+91 98470 44881', location: { type: 'Point', coordinates: [76.3419, 10.0159] }, priceRange: '₹2,800 / month', operatingHours: '07:30 AM - 09:30 PM', serviceArea: 'Kakkanad, Edappally, Kalamassery', verified: true, rating: 4.7 },
    { name: 'Fatehgunj Vadodara Student Tiffin', category: 'mess', city: 'Vadodara', locality: 'Fatehgunj', description: 'Fresh pure-veg Gujarati & North Indian meals near MSU Baroda.', phone: '+91 98240 66211', location: { type: 'Point', coordinates: [73.1812, 22.3238] }, priceRange: '₹2,300 / month', operatingHours: '08:00 AM - 09:30 PM', serviceArea: 'Fatehgunj, Sayajigunj, Alkapuri', verified: true, rating: 4.5 },
    { name: 'Manipal Tiger Circle Homely Meals', category: 'mess', city: 'Manipal', locality: 'Tiger Circle', description: 'Student meal subscriptions for MIT, KMC & End Point PGs.', phone: '+91 98459 77312', location: { type: 'Point', coordinates: [74.7928, 13.3525] }, priceRange: '₹2,900 / month', operatingHours: '07:30 AM - 10:00 PM', serviceArea: 'Tiger Circle, Kamath Circle, End Point', verified: true, rating: 4.6 },
    { name: 'Boring Road Patna Daily Tiffin', category: 'mess', city: 'Patna', locality: 'Boring Road', description: 'Clean homestyle dal-roti-sabzi tiffins for coaching & college students.', phone: '+91 98350 88211', location: { type: 'Point', coordinates: [85.1180, 25.6150] }, priceRange: '₹2,200 / month', operatingHours: '07:30 AM - 09:30 PM', serviceArea: 'Boring Road, Kankarbagh, Fraser Road', verified: true, rating: 4.5 },
    { name: 'Panbazar & Dispur Guwahati Tiffin', category: 'mess', city: 'Guwahati', locality: 'Panbazar', description: 'Assamese & North Indian daily meals near Cotton Univ & GS Road.', phone: '+91 98640 22190', location: { type: 'Point', coordinates: [91.7458, 26.1879] }, priceRange: '₹2,400 / month', operatingHours: '08:00 AM - 09:30 PM', serviceArea: 'Panbazar, GS Road, Dispur', verified: true, rating: 4.5 },
    { name: 'MP Nagar Bhopal Student Tiffin', category: 'mess', city: 'Bhopal', locality: 'MP Nagar', description: 'Nutritious vegetarian & North Indian meals near MANIT & MP Nagar.', phone: '+91 98262 33900', location: { type: 'Point', coordinates: [77.4344, 23.2313] }, priceRange: '₹2,200 / month', operatingHours: '07:30 AM - 09:30 PM', serviceArea: 'MP Nagar, Arera Colony, Link Road', verified: true, rating: 4.6 },
    { name: 'Technopark Kazhakuttom Meal Express', category: 'mess', city: 'Thiruvananthapuram', locality: 'Kazhakuttom', description: 'Daily Kerala & North Indian lunch/dinner boxes near Technopark.', phone: '+91 98471 55200', location: { type: 'Point', coordinates: [76.8812, 8.5581] }, priceRange: '₹2,600 / month', operatingHours: '07:30 AM - 09:30 PM', serviceArea: 'Kazhakuttom, Karyavattom, Pattom', verified: true, rating: 4.6 },

    // Complete packersMovers, laundry, wifi across every remaining seeded city
    ...[
      ['Chennai', 'Guindy', [80.2206, 13.0067], 'OMR & Guindy', 1900, 699, 599],
      ['Kolkata', 'Salt Lake', [88.4321, 22.5735], 'Salt Lake & New Town', 1750, 549, 499],
      ['Jaipur', 'MI Road', [75.8051, 26.9157], 'Malviya Nagar & MI Road', 1650, 549, 499],
      ['Kota', 'Rajeev Gandhi Nagar', [75.8505, 25.1436], 'Rajeev Gandhi & Jawahar Nagar', 1450, 499, 499],
      ['Gurgaon', 'DLF Phase 3', [77.0942, 28.4936], 'Cyber City & Sohna Road', 2350, 799, 649],
      ['Indore', 'Vijay Nagar', [75.8937, 22.7533], 'Vijay Nagar & Bhawarkuan', 1550, 499, 499],
      ['Chandigarh', 'Sector 15', [76.7684, 30.7578], 'Sectors 14, 15 & 34', 1700, 599, 549],
      ['Ahmedabad', 'Navrangpura', [72.5594, 23.0365], 'Navrangpura & SG Highway', 1750, 599, 499],
      ['Lucknow', 'Gomti Nagar', [80.9964, 26.8500], 'Gomti Nagar & Hazratganj', 1600, 549, 499],
      ['Coimbatore', 'Peelamedu', [77.0028, 11.0283], 'Peelamedu & Saravanampatti', 1650, 549, 499],
      ['Dehradun', 'Rajpur Road', [78.0322, 30.3165], 'Rajpur & Clement Town', 1700, 549, 499],
      ['Greater Noida', 'Knowledge Park', [77.5030, 28.4744], 'Knowledge Park & Pari Chowk', 1800, 599, 549],
      ['Kochi', 'Kakkanad', [76.3419, 10.0159], 'Kakkanad & Edappally', 1850, 599, 549],
      ['Vadodara', 'Fatehgunj', [73.1812, 22.3238], 'Fatehgunj & Alkapuri', 1550, 499, 499],
      ['Manipal', 'Tiger Circle', [74.7928, 13.3525], 'Tiger Circle & End Point', 1650, 549, 549],
      ['Patna', 'Boring Road', [85.1180, 25.6150], 'Boring Road & Kankarbagh', 1500, 499, 499],
      ['Guwahati', 'Panbazar', [91.7458, 26.1879], 'Panbazar & GS Road', 1650, 549, 499],
      ['Bhopal', 'MP Nagar', [77.4344, 23.2313], 'MP Nagar & Arera Colony', 1550, 499, 499],
      ['Thiruvananthapuram', 'Kazhakuttom', [76.8812, 8.5581], 'Kazhakuttom & Pattom', 1750, 549, 499],
      ['Hyderabad', 'Madhapur', [78.3915, 17.4486], 'HITEC & Gachibowli', 1950, 699, 599],
      ['Pune', 'Viman Nagar', [73.9143, 18.5679], 'Viman Nagar & Hinjewadi', 1900, 649, 599],
      ['Mumbai', 'Andheri West', [72.8362, 19.1364], 'Andheri & Powai', 2800, 899, 699]
    ].flatMap(([city, locality, coords, area, movePrice, laundryPrice, wifiPrice]) => {
      const items = [
        {
          name: `${city} FreshWash & Steam Laundry`,
          category: 'laundry',
          city,
          locality,
          description: `24-hour doorstep wash, dry & iron subscription for PG residents in ${area}.`,
          phone: '+91 98000 11220',
          location: { type: 'Point', coordinates: coords },
          priceRange: `₹${laundryPrice} / month`,
          operatingHours: '08:00 AM - 09:00 PM',
          serviceArea: area,
          verified: true,
          rating: 4.5
        },
        {
          name: `${city} FastFiber 200Mbps Broadband`,
          category: 'wifi',
          city,
          locality,
          description: `Same-day dual-band Wi-Fi installation for rooms, hostels & WFH flats in ${city}.`,
          phone: '+91 98000 33440',
          location: { type: 'Point', coordinates: coords },
          priceRange: `₹${wifiPrice} / month`,
          operatingHours: '09:00 AM - 08:30 PM',
          serviceArea: area,
          verified: true,
          rating: 4.7
        }
      ];
      if (!['Hyderabad', 'Pune', 'Mumbai'].includes(city)) {
        items.push({
          name: `${city} Swift Packers & Movers`,
          category: 'packersMovers',
          city,
          locality,
          description: `Dedicated pickup tempo & 2 helpers for student/1BHK shifting across ${area}.`,
          phone: '+91 98000 55660',
          location: { type: 'Point', coordinates: coords },
          priceRange: `From ₹${movePrice.toLocaleString('en-IN')}`,
          operatingHours: '07:00 AM - 09:00 PM',
          serviceArea: area,
          verified: true,
          rating: 4.5
        });
      }
      return items;
    }),

    { name: 'Pan-India Verified Technician Dispatch', category: 'electrician', city: 'All', locality: 'Metro & Tier-2 Hubs', description: 'On-demand geyser, AC, sub-meter electrician & plumbing support.', phone: '+91 98530 10101', location: { type: 'Point', coordinates: [77.2090, 28.6139] }, priceRange: '₹199 Visit Fee', operatingHours: '08:00 AM - 09:00 PM', serviceArea: '25 Seeded Cities', verified: true, rating: 4.6 }
  ]);

  await ForumPost.insertMany([
    {
      author: tenantStudent._id,
      userName: 'Ananya Mohanty',
      role: 'B.Tech Student',
      city: 'Bhubaneswar',
      locality: 'Patia, Bhubaneswar',
      type: 'looking',
      budget: 4500,
      sharingType: 'Double Sharing',
      genderPref: 'Girls Only',
      description: 'Looking for a clean, vegetarian female roommate for a double-sharing room near KIIT Campus. Peaceful study environment preferred.',
      amenitiesWanted: ['WiFi', 'AC', 'Home Food'],
      contactPhone: '+91 94370 11223',
      contactWhatsapp: '919437011223',
      verified: true
    },
    {
      userName: 'Rohan Kulkarni',
      role: 'Software Engineer',
      city: 'Pune',
      locality: 'Hinjewadi, Pune',
      type: 'offering',
      budget: 7500,
      sharingType: '2BHK Flatmate',
      genderPref: 'Boys Only',
      description: 'Have 1 furnished room available in a 2BHK near Hinjewadi Phase 1 IT Park. High-speed broadband and cook already arranged.',
      amenitiesWanted: ['WiFi', 'Parking', 'Washing Machine'],
      contactPhone: '+91 98230 77889',
      contactWhatsapp: '919823077889',
      verified: true
    },
    {
      userName: 'Siddharth Verma',
      role: 'DU North Campus Student',
      city: 'Delhi',
      locality: 'Kamla Nagar, Delhi',
      type: 'looking',
      budget: 8500,
      sharingType: 'Twin Sharing PG/Flat',
      genderPref: 'Boys Only',
      description: 'Searching for 1 flatmate to split rent on a 2BHK or twin-sharing PG within walking distance of North Campus.',
      amenitiesWanted: ['200 Mbps Fiber', 'RO Water', 'Metro Access'],
      contactPhone: '+91 98110 44552',
      contactWhatsapp: '919811044552',
      verified: true
    },
    {
      userName: 'Neha Nair',
      role: 'Product Analyst',
      city: 'Bengaluru',
      locality: 'Koramangala, Bengaluru',
      type: 'offering',
      budget: 11500,
      sharingType: 'Master Room in 2BHK',
      genderPref: 'Girls Only',
      description: 'Fully furnished sunny bedroom in Koramangala 4th Block gated society. Zero brokerage, shared cook & 300 Mbps fiber.',
      amenitiesWanted: ['Fiber WiFi', 'Washing Machine', '24x7 Security'],
      contactPhone: '+91 98450 88210',
      contactWhatsapp: '919845088210',
      verified: true
    },
    {
      userName: 'Karthik Reddy',
      role: 'Cloud Engineer',
      city: 'Hyderabad',
      locality: 'Madhapur, Hyderabad',
      type: 'looking',
      budget: 9000,
      sharingType: 'Single Room in 3BHK',
      genderPref: 'Boys Only',
      description: 'Looking for 1 room in a shared flat near Mindspace / HITEC Metro station. Quiet non-smoker.',
      amenitiesWanted: ['AC', 'Parking', 'Power Backup'],
      contactPhone: '+91 98492 33411',
      contactWhatsapp: '919849233411',
      verified: true
    }
  ]);

  await Visit.create({
    tenant: tenantStudent._id,
    property: insertedProps[0]._id,
    owner: ownerBbsr._id,
    requestedDate: new Date(Date.now() + 86400000 * 2),
    requestedTime: '04:00 PM',
    status: 'confirmed',
    notes: 'Scheduled physical room inspection.'
  });

  await Review.create({
    tenant: tenantStudent._id,
    property: insertedProps[0]._id,
    rating: 5,
    cleanliness: 5,
    location: 5,
    ownerBehaviour: 5,
    internet: 5,
    water: 5,
    safety: 5,
    food: 4,
    noise: 4,
    comment: 'Clean accommodation, transparent utility billing, and responsive management.'
  });

  await AuditLog.create({
    actor: admin._id,
    action: 'DATABASE_SEEDED',
    entityType: 'System',
    entityId: 'pan-india-seed',
    newValue: { propertiesCount: insertedProps.length, hubsCount: insertedLocs.length },
    ipAddress: '127.0.0.1'
  });

  const citySummary = await Property.aggregate([
    { $group: { _id: '$city', count: { $sum: 1 } } },
    { $sort: { count: -1 } }
  ]);

  console.log(`\n✅ SEEDED ${insertedProps.length} PROPERTIES ACROSS ${citySummary.length} INDIAN CITIES!`);
  console.log(citySummary.map(c => `   • ${c._id}: ${c.count}`).join('\n'));
  await mongoose.disconnect();
};

seedIndiaDatabase().catch((err) => {
  console.error('❌ Seeding failed:', err);
  process.exit(1);
});
