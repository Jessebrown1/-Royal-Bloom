// src/App.jsx
import React, { lazy, Suspense, useEffect } from "react";
import AdminLoading from "./admin/AdminLoading";
import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import Navbar from "./Components/Navbar";
import CartDrawer from "./Components/CartDrawer";
import Footer from "./Components/Footer";
import Preloader from "./Components/premium/Preloader";
import PremiumEffects from "./Components/premium/PremiumEffects";
import Home from "./pages/Home";
import NotFound from "./pages/NotFound";
import InstallPrompt from "./Components/InstallPrompt";
import { useAuth } from "./context/contexts";

// Pages load on demand so the first visit only downloads the home page.
const loadShop = () => import("./pages/Shop");
const loadProduct = () => import("./pages/Product");
const Shop = lazy(loadShop);
const Product = lazy(loadProduct);
const Cart = lazy(() => import("./pages/Cart"));
const Checkout = lazy(() => import("./pages/Checkout"));
const OrderSent = lazy(() => import("./pages/OrderSent"));
const Wishlist = lazy(() => import("./pages/Wishlist"));
const About = lazy(() => import("./pages/About"));
const Contact = lazy(() => import("./pages/Contact"));
const Custom = lazy(() => import("./pages/Custom"));
const GoogleReturn = lazy(() => import("./pages/GoogleReturn"));
const Account = lazy(() => import("./pages/Account"));
const Login = lazy(() => import("./pages/AuthPages").then((m) => ({ default: m.Login })));
const Register = lazy(() => import("./pages/AuthPages").then((m) => ({ default: m.Register })));
const ResetPassword = lazy(() => import("./pages/AuthPages").then((m) => ({ default: m.ResetPassword })));

const PageFallback = () => (
  <div className="page-loading" aria-busy="true" aria-label="Loading">
    <span />
  </div>
);

const AdminApp = lazy(() => import("./admin/AdminApp"));

const App = () => {
  const location = useLocation();
  const { recovering } = useAuth();

  // Warm up the most-visited pages once the browser is idle.
  useEffect(() => {
    const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 1500));
    idle(() => {
      loadShop();
      loadProduct();
    });
  }, []);

  // Password-reset links can land the user here to choose a new password.
  if (recovering && location.pathname !== "/account/reset") {
    return <Navigate to="/account/reset" replace />;
  }

  if (location.pathname.startsWith("/admin")) {
    return (
      <Suspense fallback={<AdminLoading />}>
        <Routes>
          <Route path="/admin/*" element={<AdminApp />} />
        </Routes>
      </Suspense>
    );
  }

  return (
    <div className="app">
      <Preloader />
      <PremiumEffects />
      <Navbar />
      <CartDrawer />
      <main className="main">
        <div key={location.pathname} className="page">
          <Suspense fallback={<PageFallback />}>
          <Routes location={location}>
            <Route path="/" element={<Home />} />
            <Route path="/shop" element={<Shop />} />
            <Route path="/product/:id" element={<Product />} />
            <Route path="/cart" element={<Cart />} />
            <Route path="/checkout" element={<Checkout />} />
            <Route path="/order/:id" element={<OrderSent />} />
            <Route path="/wishlist" element={<Wishlist />} />
            <Route path="/about" element={<About />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/custom" element={<Custom />} />
            <Route path="/auth/google" element={<GoogleReturn />} />
            <Route path="/account" element={<Account />} />
            <Route path="/account/login" element={<Login />} />
            <Route path="/account/register" element={<Register />} />
            <Route path="/account/reset" element={<ResetPassword />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
          </Suspense>
        </div>
      </main>
      <Footer />
      <InstallPrompt />
    </div>
  );
};

export default App;
