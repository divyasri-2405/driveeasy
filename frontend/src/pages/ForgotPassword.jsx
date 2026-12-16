
import React, { useState } from "react";
import axios from "axios";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { FaEnvelope, FaCarSide } from "react-icons/fa";

function ForgotPassword() {
  const location = useLocation();
  const navigate = useNavigate();

  const [role, setRole] = useState(location.state?.role || "user");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    setMessage("");
    setError("");

    try {
      setLoading(true);

      const res = await axios.post(
        `${import.meta.env.VITE_API_URL || ""}/${role}/forgotpassword`,
        {
          email: email
        },
        {
          withCredentials: true
        }
      );

      setMessage(
        res.data.message || "Password reset link sent to your email."
      );

    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to send password reset link."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="forgot-page">

      <div className="forgot-card">

        <div className="forgot-icon">
          <FaCarSide />
        </div>

        <h2>Forgot Password?</h2>

        <p className="forgot-description">
          Enter your registered email address. We will send you a
          password reset link.
        </p>

        <form onSubmit={handleSubmit}>

          <label>Select Account Type</label>

          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
          >
            <option value="user">User</option>
            <option value="admin">Admin</option>
            <option value="driver">Driver</option>
          </select>

          <label>Email Address</label>

          <div className="forgot-input">
            <FaEnvelope />

            <input
              type="email"
              placeholder="Enter your registered email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          {message && (
            <p className="forgot-success">{message}</p>
          )}

          {error && (
            <p className="forgot-error">{error}</p>
          )}

          <button type="submit" disabled={loading}>
            {loading ? "Sending..." : "Send Reset Link"}
          </button>

        </form>

        <div className="forgot-back">
          <Link to="/login" state={{ role: role }}>
            Back to Login
          </Link>
        </div>

      </div>

      <style>{`
        .forgot-page {
          min-height: 85vh;
          display: flex;
          justify-content: center;
          align-items: center;
          padding: 30px 15px;
          background-color: #F2F4F7;
        }

        .forgot-card {
          width: 100%;
          max-width: 430px;
          padding: 35px;
          background-color: #FFFFFF;
          border-radius: 10px;
          box-shadow: 0 3px 12px rgba(0, 0, 0, 0.08);
        }

        .forgot-icon {
          text-align: center;
          color: #E69A55;
          font-size: 42px;
          margin-bottom: 12px;
        }

        .forgot-card h2 {
          text-align: center;
          color: #3674A5;
          margin-bottom: 10px;
        }

        .forgot-description {
          text-align: center;
          color: #444444;
          line-height: 1.6;
          margin-bottom: 25px;
        }

        .forgot-card label {
          display: block;
          font-weight: bold;
          color: #444444;
          margin-bottom: 7px;
        }

        .forgot-card select {
          width: 100%;
          padding: 11px;
          border: 1px solid #CCCCCC;
          border-radius: 5px;
          margin-bottom: 17px;
          background-color: #FFFFFF;
        }

        .forgot-input {
          display: flex;
          align-items: center;
          gap: 10px;
          border: 1px solid #CCCCCC;
          border-radius: 5px;
          padding: 0 12px;
          margin-bottom: 18px;
          color: #3674A5;
        }

        .forgot-input:focus-within {
          border-color: #3674A5;
        }

        .forgot-input input {
          width: 100%;
          border: none;
          outline: none;
          padding: 12px 0;
          background: transparent;
          color: #444444;
        }

        .forgot-card form button {
          width: 100%;
          padding: 12px;
          border: none;
          border-radius: 5px;
          background-color: #4C9A78;
          color: #FFFFFF;
          font-size: 16px;
          font-weight: bold;
        }

        .forgot-card form button:hover {
          background-color: #3D8062;
        }

        .forgot-card form button:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .forgot-success {
          color: #27804D;
          font-size: 14px;
          margin-bottom: 12px;
        }

        .forgot-error {
          color: #D93025;
          font-size: 14px;
          margin-bottom: 12px;
        }

        .forgot-back {
          text-align: center;
          margin-top: 22px;
        }

        .forgot-back a {
          color: #3674A5;
          font-weight: bold;
        }

        @media (max-width: 480px) {
          .forgot-card {
            padding: 25px 20px;
          }
        }
      `}</style>

    </div>
  );
}

export default ForgotPassword;
