// src/pages/NotFound.jsx
import React from "react";
import { Link } from "react-router-dom";

const NotFound = () => (
  <div className="wrap page-pad notfound">
    <p className="eyebrow">404</p>
    <h1 className="h1 h1--page">This piece has <em>wandered off</em></h1>
    <p className="muted">The page you're looking for doesn't exist or is no longer available.</p>
    <Link to="/shop" className="btn btn--sm"><span>Back to the shop</span></Link>
  </div>
);

export default NotFound;
