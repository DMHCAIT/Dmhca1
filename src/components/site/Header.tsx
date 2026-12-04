import { Link, useNavigate, useSearch, useLocation } from "@tanstack/react-router";
import { lazy, Suspense, useState, useEffect } from "react";
import { Menu, X, ShoppingBag } from "lucide-react";
import { AuthModalLoading, OTPLoginModal, SignupFlow } from "@/components/AuthModals";
import { ChatbotLauncher } from "@/components/ChatbotLauncher";
import { syncLocalCartToServer, loadServerCartToLocal } from "@/lib/cart-sync";

import { BrandLogo } from "@/components/site/BrandLogo";
import { HeaderSearch } from "@/components/site/HeaderSearch";

const ChatbotWidget = lazy(() =>
  import("@/components/ChatbotWidget").then(({ ChatbotWidget }) => ({ default: ChatbotWidget })),
);

function DeferredChatbot() {
  const [requested, setRequested] = useState(false);
  const launcher = (
    <div className="fixed right-4 sm:right-6 z-50 bottom-8 sm:bottom-10 w-14 sm:w-16 h-14 sm:h-16">
      <ChatbotLauncher onClick={() => setRequested(true)} loading={requested} />
    </div>
  );

  if (!requested) return launcher;
  return (
    <Suspense fallback={launcher}>
      <ChatbotWidget initialOpen />
    </Suspense>
  );
}

const nav = [
  { to: "/", label: "Home" },
  { to: "/about-dmhca", label: "About" },
  { to: "/top-medical-courses", label: "Courses" },
  { to: "/contact-us", label: "Contact" },
] as const;

export function Header() {
  const [open, setOpen] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [hasSignedUp, setHasSignedUp] = useState(false);
  const [showSignupModal, setShowSignupModal] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [signupMounted, setSignupMounted] = useState(false);
  const [loginMounted, setLoginMounted] = useState(false);
  const [fullName, setFullName] = useState("");
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith("/admin");

  useEffect(() => {
    if (showSignupModal) setSignupMounted(true);
    if (showLoginModal) setLoginMounted(true);
  }, [showSignupModal, showLoginModal]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      // Load auth state from localStorage
      const loggedIn = localStorage.getItem("isLoggedIn") === "true";
      const signedUp = localStorage.getItem("hasSignedUp") === "true";
      const name = localStorage.getItem("full_name") || "";
      setIsLoggedIn(loggedIn);
      setHasSignedUp(signedUp);
      setFullName(name);
      console.log(
        "Header mount - isLoggedIn:",
        loggedIn,
        "hasSignedUp:",
        signedUp,
        "fullName:",
        name,
      );

      // Check URL for auth param
      try {
        const params = new URLSearchParams(window.location.search);
        const auth = params.get("auth");
        console.log("[Header] Auth param found on mount:", auth);
        if (auth === "signup") {
          console.log("[Header] Setting showSignupModal to true");
          setShowSignupModal(true);
          setShowLoginModal(false);
        } else if (auth === "login") {
          console.log("[Header] Setting showLoginModal to true");
          setShowLoginModal(true);
          setShowSignupModal(false);
        }
      } catch (e) {
        console.error("[Header] Error parsing auth param:", e);
      }

      // Listen for localStorage changes
      const handleStorageChange = () => {
        const updatedName = localStorage.getItem("full_name") || "";
        const updatedSignedUp = localStorage.getItem("hasSignedUp") === "true";
        if (updatedName) {
          setFullName(updatedName);
        }
        if (updatedSignedUp) {
          setHasSignedUp(updatedSignedUp);
        }
      };

      window.addEventListener("storage", handleStorageChange);
      return () => window.removeEventListener("storage", handleStorageChange);
    }
  }, []);

  // Debug log whenever modal state changes
  useEffect(() => {
    console.log(
      "[Header] Modal state changed - showSignupModal:",
      showSignupModal,
      "showLoginModal:",
      showLoginModal,
    );
  }, [showSignupModal, showLoginModal]);

  // Listen for requests to open auth modals via localStorage (popin trigger)
  useEffect(() => {
    const handler = (e: StorageEvent) => {
      if (e.key === "dmhca_show_auth" && e.newValue) {
        const auth = e.newValue;
        if (auth === "signup") {
          setShowSignupModal(true);
          setShowLoginModal(false);
        } else if (auth === "login") {
          setShowLoginModal(true);
          setShowSignupModal(false);
        }
        try {
          localStorage.removeItem("dmhca_show_auth");
        } catch (err) {}
      }
    };
    window.addEventListener("storage", handler);
    return () => window.removeEventListener("storage", handler);
  }, []);

  const handleSignupSuccess = () => {
    // Mark that user has signed up
    localStorage.setItem("hasSignedUp", "true");
    setHasSignedUp(true);
    // Update fullName from localStorage
    const name = localStorage.getItem("full_name") || "";
    setFullName(name);
    console.log("Signup successful - hasSignedUp flag set, fullName:", name);
    setShowSignupModal(false);
    setShowLoginModal(true);
  };

  const handleLoginSuccess = (data?: any) => {
    // Get full_name from the verification response data, or fallback to localStorage
    const name = data?.fullName || localStorage.getItem("full_name") || "";
    localStorage.setItem("full_name", name);
    setFullName(name);
    setShowLoginModal(false);
    setIsLoggedIn(true);
    console.log("Login successful - fullName from DB:", name);
    // Sync cart: load server cart then push local to server
    (async () => {
      try {
        const userId = localStorage.getItem("userId");
        if (userId) {
          await loadServerCartToLocal(userId);
          await syncLocalCartToServer(userId);
        }
      } catch (e) {}
    })();
    try {
      const redirect = localStorage.getItem("post_login_redirect");
      if (redirect) {
        localStorage.removeItem("post_login_redirect");
        if (typeof window !== "undefined") window.location.href = redirect;
        return;
      }
    } catch (e) {}
    navigate({ to: "/dashboard" });
  };

  const handleLogout = () => {
    // attempt to sync cart before clearing
    (async () => {
      try {
        const userId = localStorage.getItem("userId");
        if (userId) await syncLocalCartToServer(userId);
      } catch (e) {}
    })();
    localStorage.removeItem("token");
    localStorage.removeItem("userId");
    localStorage.removeItem("email");
    localStorage.removeItem("full_name");
    localStorage.removeItem("interests");
    localStorage.removeItem("isLoggedIn");
    localStorage.removeItem("hasSignedUp"); // Clear signup flag on logout
    sessionStorage.removeItem("signupData");
    setIsLoggedIn(false);
    setHasSignedUp(false);
    setFullName("");
    navigate({ to: "/" });
  };

  return (
    <>
      <header className="site-header sticky top-0 z-40 bg-background/95 dark:bg-slate-950/95 backdrop-blur-xl shadow-[0_4px_24px_-20px_rgba(128,0,32,0.25)]">
        <div className="container-x group/header relative flex items-center justify-between gap-1 sm:gap-3 h-[72px]">
          {/* Mobile Menu Button - Left */}
          <button
            className="lg:hidden flex h-10 w-10 max-[359px]:w-9 shrink-0 items-center justify-center rounded-xl bg-gold/5 order-first"
            onClick={() => setOpen(!open)}
            aria-label="Menu"
            aria-expanded={open}
          >
            {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          {/* Logo */}
          <Link to="/" className="flex shrink-0 items-center transition-opacity hover:opacity-75">
            <BrandLogo />
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:absolute lg:left-1/2 lg:-translate-x-1/2 lg:flex shrink-0 items-center gap-1 rounded-full bg-gold/5 p-1 text-sm font-semibold">
            {nav.map((n) => (
              <Link
                key={n.to}
                to={n.to}
                className="header-nav-link rounded-full px-3 xl:px-5 py-2.5 text-foreground/75 transition-colors hover:bg-card hover:text-gold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
                activeProps={{ className: "header-nav-active" }}
                activeOptions={{ exact: n.to === "/" }}
              >
                {n.label}
              </Link>
            ))}
          </nav>

          {/* Desktop Right-Side Elements */}
          <div className="hidden lg:flex items-center gap-3">
            <HeaderSearch />
            {isLoggedIn ? (
              <>
                <button
                  onClick={() => {
                    if (typeof window !== "undefined") window.location.href = "/cart";
                  }}
                  className="header-cart"
                  title="Shopping Cart"
                >
                  <ShoppingBag className="w-5 h-5" strokeWidth={1.8} />
                </button>
                <div className="relative">
                  <button
                    onClick={() => setShowProfileMenu(!showProfileMenu)}
                    className="w-10 h-10 rounded-full bg-navy-deep dark:bg-gold dark:text-slate-900 text-white flex items-center justify-center font-bold text-lg hover:bg-navy dark:hover:bg-yellow-500 transition"
                    title="User Profile Menu"
                  >
                    {fullName ? fullName.charAt(0).toUpperCase() : "U"}
                  </button>
                  {showProfileMenu && (
                    <div className="absolute right-0 mt-2 bg-white dark:bg-slate-900 border border-border dark:border-slate-700 rounded-lg shadow-lg z-50">
                      <button
                        onClick={() => {
                          navigate({ to: "/dashboard" });
                          setShowProfileMenu(false);
                        }}
                        className="w-full text-left px-4 py-2 text-sm text-navy-deep dark:text-gold hover:bg-gray-100 dark:hover:bg-slate-800 transition"
                      >
                        Dashboard
                      </button>
                      <button
                        onClick={handleLogout}
                        className="w-full text-left px-4 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-gray-100 dark:hover:bg-slate-800 transition border-t border-border dark:border-slate-700"
                      >
                        Logout
                      </button>
                    </div>
                  )}
                </div>
              </>
            ) : hasSignedUp ? (
              <>
                <button
                  onClick={() => {
                    if (typeof window !== "undefined") window.location.href = "/cart";
                  }}
                  className="header-cart"
                  title="Shopping Cart"
                >
                  <ShoppingBag className="w-5 h-5" strokeWidth={1.8} />
                </button>
                <button
                  onClick={() => {
                    setShowLoginModal(true);
                    setShowSignupModal(false);
                  }}
                  className="header-account"
                >
                  Login
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => {
                    if (typeof window !== "undefined") window.location.href = "/cart";
                  }}
                  className="header-cart"
                  title="Shopping Cart"
                >
                  <ShoppingBag className="w-5 h-5" strokeWidth={1.8} />
                </button>
                <button
                  onClick={() => {
                    setShowSignupModal(true);
                    setShowLoginModal(false);
                  }}
                  className="header-account"
                >
                  Sign Up
                </button>
              </>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1 order-last lg:hidden">
            <HeaderSearch />
            <Link to="/cart" className="header-cart" aria-label="Shopping Cart">
              <ShoppingBag className="w-5 h-5" strokeWidth={1.8} />
            </Link>
          </div>
        </div>

        {open && (
          <div className="lg:hidden border-t border-border bg-background overflow-y-auto max-h-screen">
            <div className="container-x py-3 flex flex-col gap-2 text-sm md:text-base">
              {nav.map((n) => (
                <Link
                  key={n.to}
                  to={n.to}
                  onClick={() => setOpen(false)}
                  className="py-2 px-2 text-foreground dark:text-slate-300 hover:text-navy-deep dark:hover:text-gold hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg transition"
                >
                  {n.label}
                </Link>
              ))}
              <div className="mt-3 pt-3 border-t border-border dark:border-slate-700 flex gap-2 flex-col sm:flex-row">
                <button
                  onClick={() => {
                    if (typeof window !== "undefined") window.location.href = "/cart";
                    setOpen(false);
                  }}
                  className="flex-1 px-3 py-2 text-sm md:text-base bg-gray-100 dark:bg-slate-800 text-navy-deep dark:text-gold rounded-lg hover:bg-gray-200 dark:hover:bg-slate-700 transition flex items-center justify-center gap-2"
                  title="Shopping Cart"
                >
                  <ShoppingBag className="w-4 md:w-5 h-4 md:h-5" />
                  Cart
                </button>
                {isLoggedIn ? (
                  <>
                    <button
                      onClick={() => {
                        navigate({ to: "/dashboard" });
                        setOpen(false);
                      }}
                      className="flex-1 px-3 py-2 text-sm md:text-base bg-navy-deep dark:bg-gold dark:text-slate-900 text-white rounded-lg hover:bg-navy dark:hover:bg-yellow-500 transition flex items-center justify-center gap-2 font-semibold"
                    >
                      <span className="w-6 md:w-8 h-6 md:h-8 rounded-full bg-white dark:bg-slate-900 dark:text-gold text-navy-deep flex items-center justify-center font-bold text-xs md:text-sm">
                        {fullName ? fullName.charAt(0).toUpperCase() : "U"}
                      </span>
                      Dashboard
                    </button>
                    <button
                      onClick={() => {
                        handleLogout();
                        setOpen(false);
                      }}
                      className="flex-1 px-3 py-2 text-sm md:text-base bg-red-100 dark:bg-red-950 text-red-600 dark:text-red-400 rounded-lg hover:bg-red-200 dark:hover:bg-red-900 transition font-semibold"
                    >
                      Logout
                    </button>
                  </>
                ) : hasSignedUp ? (
                  <button
                    onClick={() => {
                      setShowLoginModal(true);
                      setShowSignupModal(false);
                      setOpen(false);
                    }}
                    className="header-account flex-1"
                  >
                    Login
                  </button>
                ) : (
                  <button
                    onClick={() => {
                      setShowSignupModal(true);
                      setShowLoginModal(false);
                      setOpen(false);
                    }}
                    className="header-account flex-1"
                  >
                    Sign Up
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {(showSignupModal || signupMounted) && (
          <Suspense fallback={showSignupModal ? <AuthModalLoading onClose={() => setShowSignupModal(false)} /> : null}>
            <SignupFlow
              isOpen={showSignupModal}
              onClose={() => setShowSignupModal(false)}
              onSuccess={handleSignupSuccess}
              onSwitchToLogin={() => {
                setShowSignupModal(false);
                setShowLoginModal(true);
              }}
            />
          </Suspense>
        )}
        {(showLoginModal || loginMounted) && (
          <Suspense fallback={showLoginModal ? <AuthModalLoading onClose={() => setShowLoginModal(false)} /> : null}>
            <OTPLoginModal
              isOpen={showLoginModal}
              onClose={() => setShowLoginModal(false)}
              onSuccess={handleLoginSuccess}
              onSwitchToSignup={() => {
                setShowLoginModal(false);
                setShowSignupModal(true);
              }}
            />
          </Suspense>
        )}
      </header>

      {!isAdminRoute && <DeferredChatbot />}
    </>
  );
}
