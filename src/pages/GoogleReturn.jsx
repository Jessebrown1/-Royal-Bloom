// src/pages/GoogleReturn.jsx — finishes "Continue with Google" after a full-page trip to Google.
import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { backend } from "../lib/backend";
import { readGoogleRedirect } from "../lib/googleIdentity";

// Runs once even under React's double-invoked effects in development.
let finishing = null;
const finish = () => {
  if (!finishing) {
    finishing = (async () => {
      const r = readGoogleRedirect();
      if (r.error) return r;
      try {
        await backend.signInWithGoogleToken(r.token);
        return { next: r.next };
      } catch (e) {
        return { next: r.next, error: e.message };
      }
    })();
  }
  return finishing;
};

const GoogleReturn = () => {
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [back, setBack] = useState("/account/login");

  useEffect(() => {
    let alive = true;
    finish().then((r) => {
      if (!alive) return;
      if (r.error) {
        setBack(r.next?.startsWith("/admin") ? "/admin" : `/account/login?next=${encodeURIComponent(r.next || "/account")}`);
        setError(r.error);
      } else {
        navigate(r.next || "/account", { replace: true });
      }
    });
    return () => {
      alive = false;
    };
  }, [navigate]);

  return (
    <div className="wrap page-pad g-return">
      {error ? (
        <>
          <h1 className="h2">Sign-in didn't <em>finish</em></h1>
          <p className="muted">{error}</p>
          <Link to={back} className="btn"><span>Try again</span></Link>
        </>
      ) : (
        <>
          <span className="admin-spinner g-return-spin" aria-hidden="true" />
          <p className="muted">Signing you in with Google…</p>
        </>
      )}
    </div>
  );
};

export default GoogleReturn;
