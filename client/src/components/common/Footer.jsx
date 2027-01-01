import React from 'react';
import { Heart } from 'lucide-react';

export const Footer = () => (
  <footer className="rn-footer">
    <div className="rn-footer-inner">
      <div className="rn-footer-grid">

        {/* Brand */}
        <div>
          <div className="rn-footer-logo-text">Room<span>Nest</span></div>
          <p className="rn-footer-tagline">
            Hyperlocal student housing, PG discovery & relocation infrastructure across India&apos;s major educational and IT hubs.
          </p>
          <div style={{
            marginTop: 20, padding: '14px 16px',
            background: 'rgba(0,168,150,0.1)',
            border: '1px solid rgba(0,168,150,0.2)',
            borderRadius: 10
          }}>
            <span style={{ fontSize: 10, color: 'var(--teal)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1 }}>Mission</span>
            <p style={{ fontSize: 14, color: 'white', fontWeight: 700, fontStyle: 'italic', marginTop: 4 }}>
              &ldquo;Find More Than a Room. Find Your Next Home.&rdquo;
            </p>
          </div>
        </div>

        {/* Explore */}
        <div className="rn-footer-col">
          <h4>Explore</h4>
          <ul>
            <li>PG & Co-Living</li>
            <li>Student Hostels</li>
            <li>Flats & Apartments</li>
            <li>Studio Rooms</li>
            <li>Shared Accommodations</li>
          </ul>
        </div>

        {/* Services */}
        <div className="rn-footer-col">
          <h4>Ecosystem</h4>
          <ul>
            <li>Meal & Tiffin Directory</li>
            <li>Packers & Movers</li>
            <li>Trust & Safety Audit</li>
            <li>Roommate Community</li>
            <li>Living Cost Calculator</li>
          </ul>
        </div>

        {/* National Coverage */}
        <div className="rn-footer-col">
          <h4>Active Cities</h4>
          <ul>
            <li style={{ color: '#4dffd8', fontWeight: 600 }}>● Delhi, Bengaluru, Mumbai</li>
            <li style={{ color: '#4dffd8', fontWeight: 600 }}>● Pune, Hyderabad, Chennai</li>
            <li style={{ color: '#4dffd8', fontWeight: 600 }}>● Bhubaneswar, Kolkata, Jaipur</li>
            <li>● 25+ Capitals & Edu Hubs Live</li>
          </ul>
        </div>

      </div>

      <hr className="rn-footer-divider" />

      <div className="rn-footer-bottom">
        <span>© 2027 RoomNest Technologies. All rights reserved.</span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          Built with <Heart size={12} color="#e53e3e" fill="#e53e3e" /> for Students & Professionals Across India
        </span>
      </div>
    </div>
  </footer>
);
