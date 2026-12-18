// src/admin/AdminLoading.jsx — loading screen that explains itself if it takes too long.
import React, { useEffect, useState } from "react";

const AdminLoading = ({ blocked = false }) => {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setSlow(true), 8000);
    return () => clearTimeout(t);
  }, []);

  return (
    <div className="admin-loading" role="status">
      <div className="admin-loading-box">
        <span className="admin-spinner" aria-hidden="true" />
        <p>Loading dashboard…</p>
        {blocked ? (
          <div className="admin-loading-slow">
            <p><strong>Signed in, but the store's database can't be reached.</strong></p>
            <p>
              A browser extension (ad, privacy or tracker blocker) is probably blocking
              <code> firestore.googleapis.com</code>. Allow this site in that extension, or turn it off
              for this site, then reload. It works in an Incognito window because extensions are off there.
            </p>
            <button className="btn btn--sm" onClick={() => window.location.reload()}><span>Reload</span></button>
          </div>
        ) : slow && (
          <div className="admin-loading-slow">
            <p>This is taking longer than usual. Check your internet connection, and if you use an ad or tracker blocker, allow this site (it blocks the secure sign-in).</p>
            <button className="btn btn--sm" onClick={() => window.location.reload()}><span>Reload</span></button>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminLoading;
