
import React, { useState, useEffect } from "react";
import axios from "axios";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { FaBars, FaTimes } from "react-icons/fa";

function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();

  const [session, setSession] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);

  const getSession = () => {
    const roles = ["admin", "driver", "user"];

    for (const role of roles) {
      try {
        const account = JSON.parse(
          localStorage.getItem(role) || "null"
        );

        if (account) {
          return { account, role };
        }
      } catch (error) {
        console.error("Session error:", error);
      }
    }

    return null;
  };

  useEffect(() => {
    setSession(getSession());
    setMenuOpen(false);
  }, [location.pathname]);

  const getDashboardLink = () => {
    if (!session) return "/";
    return `/${session.role}/dashboard`;
  };

  const getDashboardName = () => {
    if (!session) return "";

    if (session.role === "admin") return "Admin Dashboard";
    if (session.role === "driver") return "Driver Dashboard";
    if (session.role === "user") return "User Dashboard";

    return "Dashboard";
  };

  const handleLogout = async () => {
    try {
      await axios.post(
        "/logout",
        {},
        { withCredentials: true }
      );
    } catch (error) {
      console.error("Logout error:", error);
    } finally {
      localStorage.removeItem("user");
      localStorage.removeItem("admin");
      localStorage.removeItem("driver");

      setSession(null);
      setMenuOpen(false);
      navigate("/");
    }
  };

  const closeMenu = () => {
    setMenuOpen(false);
  };

  return (
    <>
      <style>{`
        * {
          box-sizing: border-box;
        }

        .drive-navbar {
          width: 100%;
          background: #3674A5;
          padding: 14px 0;
          box-shadow: 0 3px 8px rgba(0,0,0,0.15);
          position: sticky;
          top: 0;
          z-index: 1000;
        }

        /* Full width navbar layout */
        .drive-navbar-inner {
          width: 100%;
          max-width: 100%;
          padding-left: 55px;
          padding-right: 55px;
          margin: 0 auto;

          display: flex;
          align-items: center;
          justify-content: space-between;
        }

        /* Logo stays at LEFT */
        .drive-brand {
          display: flex;
          align-items: center;
          gap: 10px;

          color: white !important;
          font-size: 27px;
          font-weight: 700;
          text-decoration: none;

          white-space: nowrap;
          margin-right: auto;
        }

        .drive-logo {
          width: 154px;
          height: 52px;
          object-fit: contain;
          transition: transform 220ms ease, filter 220ms ease;
        }

        .drive-brand:hover .drive-logo {
          transform: translateY(-2px) scale(1.025);
          filter: drop-shadow(0 4px 8px rgba(15, 118, 110, 0.22));
        }

        /* Navigation stays at RIGHT */
        .drive-nav-links {
          display: flex;
          align-items: center;
          justify-content: flex-end;
          gap: 18px;

          list-style: none;
          margin: 0 0 0 auto;
          padding: 0;
        }

        .drive-nav-links li {
          margin: 0;
          padding: 0;
        }

        .drive-link {
          display: block;
          color: white !important;
          text-decoration: none;

          font-size: 16px;
          font-weight: 600;

          padding: 10px 14px;
          border-radius: 6px;
          white-space: nowrap;
          transition: 0.3s;
        }

        .drive-link:hover {
          color: #FFD19B !important;
          background: rgba(255,255,255,0.12);
        }

        .drive-link.active {
          color: #FFD19B !important;
          background: rgba(255,255,255,0.15);
        }

        .login-btn,
        .register-btn {
          display: block;
          text-decoration: none;
          font-size: 15px;
          font-weight: 600;
          padding: 10px 22px;
          border-radius: 6px;
          white-space: nowrap;
          transition: 0.3s;
        }

        .login-btn {
          background: #4C9A78;
          color: white !important;
        }

        .register-btn {
          background: #E69A55;
          color: #222 !important;
        }

        .login-btn:hover {
          background: #397E60;
        }

        .register-btn:hover {
          background: #D98742;
        }

        .logout-btn {
          border: none;
          background: #E69A55;
          color: #222;

          padding: 10px 22px;
          border-radius: 6px;

          font-size: 15px;
          font-weight: 600;
          cursor: pointer;
        }

        .logout-btn:hover {
          background: #D98742;
        }

        .drive-menu-toggle {
          display: none;
          background: transparent;
          border: none;
          color: white;
          font-size: 25px;
          cursor: pointer;
        }

        /* Tablet and mobile */
        @media (max-width: 768px) {
          .drive-navbar-inner {
            padding-left: 20px;
            padding-right: 20px;
          }

          .drive-menu-toggle {
            display: block;
          }

          .drive-nav-links {
            display: none;

            position: absolute;
            top: 100%;
            left: 0;
            right: 0;

            width: 100%;
            padding: 18px 20px;

            background: #3674A5;

            flex-direction: column;
            align-items: stretch;
            gap: 10px;

            box-shadow: 0 5px 8px rgba(0,0,0,0.15);
          }

          .drive-nav-links.open {
            display: flex;
          }

          .drive-link,
          .login-btn,
          .register-btn,
          .logout-btn {
            width: 100%;
            text-align: center;
          }
        }

        @media (max-width: 400px) {
          .drive-brand {
            font-size: 23px;
          }

          .drive-logo {
            font-size: 27px;
          }
        }
      `}</style>

      <nav className="drive-navbar">
        <div className="drive-navbar-inner">

          {/* LEFT SIDE LOGO */}
          <Link
            to="/"
            className="drive-brand"
            onClick={closeMenu}
          >
            <img src="/driveeasy-logo.svg" alt="DriveEasy" className="drive-logo" />
          </Link>

          {/* MOBILE MENU BUTTON */}
          <button
            className="drive-menu-toggle"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Toggle navigation"
          >
            {menuOpen ? <FaTimes /> : <FaBars />}
          </button>

          {/* RIGHT SIDE NAVIGATION */}
          <ul
            className={`drive-nav-links ${menuOpen ? "open" : ""}`}
          >
            <li>
              <Link
                to="/"
                className={`drive-link ${
                  location.pathname === "/" ? "active" : ""
                }`}
                onClick={closeMenu}
              >
                Home
              </Link>
            </li>

            {session && (
              <li>
                <Link
                  to={getDashboardLink()}
                  className="drive-link"
                  onClick={closeMenu}
                >
                  {getDashboardName()}
                </Link>
              </li>
            )}

            {!session ? (
              <>
                <li>
                  <Link
                    to="/login"
                    className="login-btn"
                    onClick={closeMenu}
                  >
                    Login
                  </Link>
                </li>

                <li>
                  <Link
                    to="/register"
                    className="register-btn"
                    onClick={closeMenu}
                  >
                    Register
                  </Link>
                </li>
              </>
            ) : (
              <li>
                <button
                  className="logout-btn"
                  onClick={handleLogout}
                >
                  Logout
                </button>
              </li>
            )}
          </ul>

        </div>
      </nav>
    </>
  );
}

export default Navbar;
