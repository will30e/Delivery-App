import { useState, useRef, useEffect, useCallback } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { API_BASE } from '../config';
import './DashTopBar.css';

export default function DashTopBar({ children }) {
  const { user, logout, updateUser } = useAuth();
  const navigate = useNavigate();
  const profileRef = useRef(null);
  const fileInputRef = useRef(null);

  const [profileOpen, setProfileOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [showPersonalInfoPanel, setShowPersonalInfoPanel] = useState(false);

  const [nameInput, setNameInput] = useState(user?.name || '');
  const [displayName, setDisplayName] = useState(user?.name || user?.email || '');
  const [avatarPreview, setAvatarPreview] = useState('');
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [avatarError, setAvatarError] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState('');

  const normalizeAvatarUrl = useCallback((url) => {
    if (!url) return '';

    if (
      url.startsWith('http://') ||
      url.startsWith('https://') ||
      url.startsWith('blob:') ||
      url.startsWith('data:')
    ) {
      return url;
    }

    if (url.startsWith('/')) {
      return `${window.location.origin}${url}`;
    }

    return `${API_BASE}/${url.replace(/^\/+/, '')}`;
  }, []);

  useEffect(() => {
    const handleClick = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    };

    document.addEventListener('click', handleClick);
    return () => document.removeEventListener('click', handleClick);
  }, []);

  useEffect(() => {
    setNameInput(user?.name || '');
    setDisplayName(user?.name || user?.email || '');
  }, [user?.name, user?.email]);

  useEffect(() => {
    setAvatarPreview(normalizeAvatarUrl(user?.profile_picture_url || ''));
  }, [user?.profile_picture_url, normalizeAvatarUrl]);

  useEffect(() => {
    if (!user?.email) return;

    const shouldFetchProfile = !user?.name || !user?.profile_picture_url;
    if (!shouldFetchProfile) return;

    let cancelled = false;

    const fetchProfile = async () => {
      try {
        const res = await fetch(
          `${API_BASE}/api/profile.php?email=${encodeURIComponent(user.email)}`,
          { cache: 'no-store' }
        );

        const data = await res.json();

        if (!res.ok || !data.success || !data.user || cancelled) {
          return;
        }

        updateUser({
          name: data.user.name || '',
          profile_picture_url: data.user.profile_picture_url || '',
        });
      } catch (err) {
        console.error(err);
      }
    };

    fetchProfile();

    return () => {
      cancelled = true;
    };
  }, [user?.email, user?.name, user?.profile_picture_url, updateUser]);

  const handleLogout = useCallback(() => {
    logout();
    navigate('/', { replace: true });
  }, [logout, navigate]);

  const profileLabel = displayName?.charAt(0).toUpperCase() || 'U';
  const topbarDisplayName =
    displayName?.trim() ||
    user?.name?.trim() ||
    user?.email?.trim() ||
    'Shallow Seek';

  const openFilePicker = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const handleSaveProfile = async () => {
    const nextName = nameInput.trim();

    if (!nextName) {
      setProfileError('Name cannot be empty.');
      return;
    }

    try {
      setSavingProfile(true);
      setProfileError('');

      const res = await fetch(`${API_BASE}/api/profile.php`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: user?.email || '',
          name: nextName,
        }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to update profile.');
      }

      const savedName = data.user?.name || data.name || nextName;

      setDisplayName(savedName);
      setNameInput(savedName);
      updateUser({ name: savedName });
      setShowPersonalInfoPanel(false);
    } catch (err) {
      setProfileError(err.message || 'Failed to update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setAvatarError('');

    const allowedTypes = ['image/png', 'image/jpeg'];
    if (!allowedTypes.includes(file.type)) {
      setAvatarError('Please choose a PNG or JPG image.');
      e.target.value = '';
      return;
    }

    const formData = new FormData();
    formData.append('image', file);
    formData.append('email', user?.email || '');

    try {
      setAvatarUploading(true);

      const res = await fetch(`${API_BASE}/api/upload_profile_picture.php`, {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to update profile picture.');
      }

      const rawAvatarUrl =
        data.profile_picture_url ||
        data.user?.profile_picture_url ||
        '';

      if (!rawAvatarUrl) {
        throw new Error('Profile picture URL was not returned.');
      }

      setAvatarPreview(normalizeAvatarUrl(rawAvatarUrl));
      updateUser({ profile_picture_url: rawAvatarUrl });
    } catch (err) {
      setAvatarError(err.message || 'Failed to update profile picture.');
    } finally {
      setAvatarUploading(false);
      e.target.value = '';
    }
  };

  const renderAvatarContent = (sizeClass = '') => {
    if (avatarPreview) {
      return (
        <img
          src={avatarPreview}
          alt="Profile"
          className={`dtb__avatar-image ${sizeClass}`.trim()}
        />
      );
    }

    return <span>{profileLabel}</span>;
  };

  return (
    <>
      <header className="dtb">
        <div className="dtb__bar">
          <button
            type="button"
            className="dtb__hamburger"
            onClick={() => setMobileNavOpen((v) => !v)}
            aria-label={mobileNavOpen ? 'Close navigation' : 'Open navigation'}
            aria-expanded={mobileNavOpen}
          >
            <span
              className={`dtb__hamburger-icon ${
                mobileNavOpen ? 'dtb__hamburger-icon--open' : ''
              }`}
            />
          </button>

          <div className="dtb__slot">{children}</div>

          <div className="dtb__profile" ref={profileRef}>
            <span className="dtb__brand">{topbarDisplayName}</span>

            <button
              type="button"
              className="dtb__avatar"
              onClick={(e) => {
                e.stopPropagation();
                setProfileOpen((prev) => !prev);
              }}
              aria-label="Open profile menu"
            >
              {renderAvatarContent()}
            </button>

            <svg
              className="dtb__chevron"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polyline points="6 9 12 15 18 9" />
            </svg>

            {profileOpen && (
              <div className="dtb__menu" role="menu">
                <button
                  type="button"
                  className="dtb__menu-item"
                  role="menuitem"
                  onClick={() => {
                    setProfileOpen(false);
                    setShowPersonalInfoPanel(true);
                  }}
                >
                  Personal Information
                </button>

                <button
                  type="button"
                  className="dtb__menu-item"
                  role="menuitem"
                  onClick={() => {
                    setProfileOpen(false);
                    handleLogout();
                  }}
                >
                  Logout
                </button>
              </div>
            )}
          </div>
        </div>

        {mobileNavOpen && (
          <nav className="dtb__mobile-nav" aria-label="Mobile navigation">
            <NavLink
              to="/dashboard"
              className={({ isActive }) =>
                `dtb__mobile-link ${isActive ? 'dtb__mobile-link--active' : ''}`
              }
              onClick={() => setMobileNavOpen(false)}
            >
              Dashboard
            </NavLink>

            <NavLink
              to="/orders"
              className={({ isActive }) =>
                `dtb__mobile-link ${isActive ? 'dtb__mobile-link--active' : ''}`
              }
              onClick={() => setMobileNavOpen(false)}
            >
              Orders
            </NavLink>

            <NavLink
              to="/management"
              className={({ isActive }) =>
                `dtb__mobile-link ${isActive ? 'dtb__mobile-link--active' : ''}`
              }
              onClick={() => setMobileNavOpen(false)}
            >
              Management
            </NavLink>
          </nav>
        )}
      </header>

      <input
        ref={fileInputRef}
        type="file"
        accept=".png,.jpg,.jpeg,image/png,image/jpeg"
        className="dtb__file-input"
        onChange={handleAvatarChange}
      />

      {showPersonalInfoPanel && (
        <div
          className="dtb__panel-overlay"
          onClick={() => setShowPersonalInfoPanel(false)}
        >
          <div
            className="dtb__panel"
            role="dialog"
            aria-modal="true"
            aria-label="Modify Personal Information panel"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="dtb__panel-title">Modify Personal Information</h2>

            <div className="dtb__panel-avatar-wrap">
              <button
                type="button"
                className="dtb__panel-avatar"
                onClick={openFilePicker}
                aria-label="Change profile picture"
                disabled={avatarUploading}
              >
                {renderAvatarContent('dtb__avatar-image--panel')}
              </button>

              <button
                type="button"
                className="dtb__panel-camera"
                onClick={openFilePicker}
                aria-label="Upload new profile picture"
                disabled={avatarUploading}
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M4 7h3l2-2h6l2 2h3a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2z" />
                  <circle cx="12" cy="13" r="4" />
                </svg>
              </button>
            </div>

            <div className="dtb__panel-current">
              {displayName || 'Current User'}
            </div>

            {avatarUploading && (
              <div className="dtb__panel-message">Uploading profile picture...</div>
            )}

            {avatarError && (
              <div className="dtb__panel-error">{avatarError}</div>
            )}

            <label className="dtb__panel-label" htmlFor="name-input">
              Modify personal information
            </label>

            <input
              id="name-input"
              type="text"
              className="dtb__panel-input"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="Enter your name"
            />

            {profileError && (
              <div className="dtb__panel-error">{profileError}</div>
            )}

            <div className="dtb__panel-actions">
              <button
                type="button"
                className="dtb__panel-btn dtb__panel-btn--secondary"
                onClick={() => {
                  setShowPersonalInfoPanel(false);
                  setNameInput(user?.name || '');
                  setDisplayName(user?.name || user?.email || '');
                  setAvatarPreview(normalizeAvatarUrl(user?.profile_picture_url || ''));
                  setAvatarError('');
                  setProfileError('');
                }}
              >
                Cancel
              </button>

              <button
                type="button"
                className="dtb__panel-btn dtb__panel-btn--primary"
                onClick={handleSaveProfile}
                disabled={savingProfile}
              >
                {savingProfile ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}