
import React, { useState } from "react";
import axios from "axios";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { FaEye, FaEyeSlash, FaCarSide } from "react-icons/fa";

function Login() {
  const navigate = useNavigate();
  const location = useLocation();

  const [role, setRole] = useState(location.state?.role || "user");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();

    setMessage("");
    setError("");

    try {
      setLoading(true);

      const res = await axios.post(
        `${import.meta.env.VITE_API_URL || ""}/${role}/login`,
        {
          email: email,
          password: password
        },
        {
          withCredentials: true
        }
      );

      const user = res.data.user;

      if (!user) {
        setError("Login response did not contain user details.");
        return;
      }

      // Clear previous login details
      localStorage.removeItem("user");
      localStorage.removeItem("admin");
      localStorage.removeItem("driver");

      // Store the logged-in account
      localStorage.setItem(role, JSON.stringify(user));

      setMessage(res.data.message || "Login successful!");

      // Navigate according to the selected role
      setTimeout(() => {
        if (role === "admin") {
          navigate("/admin/dashboard");
        } else if (role === "driver") {
          navigate("/driver/dashboard");
        } else {
          navigate("/user/dashboard");
        }
      }, 800);

    } catch (err) {
      setError(
        err.response?.data?.message || "Invalid email or password."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">

      <div className="login-card">

        <div className="login-icon">
          <FaCarSide />
        </div>

        <h2>Welcome Back!</h2>

        <p className="login-description">
          Login to continue your journey with DriveEasy.
        </p>

        <form onSubmit={handleLogin}>

          <label>Select Login Type</label>

          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
          >
            <option value="user">User</option>
            <option value="admin">Admin</option>
            <option value="driver">Driver</option>
          </select>

          <label>Email Address</label>

          <input
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <label>Password</label>

          <div className="login-password">

            <input
              type={showPassword ? "text" : "password"}
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            <span onClick={() => setShowPassword(!showPassword)}>
              {showPassword ? <FaEyeSlash /> : <FaEye />}
            </span>

          </div>

          <div className="forgot-link">
            <Link to="/forgot-password" state={{ role: role }}>
              Forgot Password?
            </Link>
          </div>

          {message && (
            <p className="login-success">{message}</p>
          )}

          {error && (
            <p className="login-error">{error}</p>
          )}

          <button type="submit" disabled={loading}>
            {loading ? "Logging in..." : "Login"}
          </button>

        </form>

        <p className="register-link">
          Don't have an account? <Link to="/register">Register</Link>
        </p>

      </div>

      <style>{`
        .login-page {
          min-height: 85vh;
          display: flex;
          justify-content: center;
          align-items: center;
          padding: 30px 15px;
          background-color: #F2F4F7;
        }

        .login-card {
          width: 100%;
          max-width: 430px;
          padding: 35px;
          background-color: #FFFFFF;
          border-radius: 10px;
          box-shadow: 0 3px 12px rgba(0, 0, 0, 0.08);
        }

        .login-icon {
          text-align: center;
          font-size: 42px;
          color: #E69A55;
          margin-bottom: 12px;
        }

        .login-card h2 {
          text-align: center;
          color: #3674A5;
          font-size: 28px;
          margin-bottom: 8px;
        }

        .login-description {
          text-align: center;
          color: #444444;
          margin-bottom: 25px;
        }

        .login-card form label {
          display: block;
          font-weight: bold;
          color: #444444;
          margin-bottom: 7px;
        }

        .login-card form input,
        .login-card form select {
          width: 100%;
          padding: 11px;
          border: 1px solid #CCCCCC;
          border-radius: 5px;
          margin-bottom: 17px;
          outline: none;
          background-color: #FFFFFF;
        }

        .login-card form input:focus,
        .login-card form select:focus {
          border-color: #3674A5;
        }

        .login-password {
          position: relative;
        }

        .login-password input {
          padding-right: 42px !important;
        }

        .login-password span {
          position: absolute;
          right: 13px;
          top: 12px;
          color: #3674A5;
          cursor: pointer;
        }

        .forgot-link {
          text-align: right;
          margin-top: -8px;
          margin-bottom: 17px;
        }

        .forgot-link a,
        .register-link a {
          color: #3674A5;
          font-weight: bold;
        }

        .login-card form button {
          width: 100%;
          padding: 12px;
          background-color: #4C9A78;
          color: #FFFFFF;
          border: none;
          border-radius: 5px;
          font-size: 16px;
          font-weight: bold;
        }

        .login-card form button:hover {
          background-color: #3D8062;
        }

        .login-card form button:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .login-success {
          color: #27804D;
          font-size: 14px;
          margin-bottom: 12px;
        }

        .login-error {
          color: #D93025;
          font-size: 14px;
          margin-bottom: 12px;
        }

        .register-link {
          text-align: center;
          margin-top: 22px;
          margin-bottom: 0;
        }

        @media (max-width: 480px) {
          .login-card {
            padding: 25px 20px;
          }
        }
      `}</style>

    </div>
  );
}

export default Login;
