
import React, { useState, useEffect } from "react";
import axios from "axios";
import { useLocation, useNavigate } from "react-router-dom";
import { FaShieldAlt, FaRedoAlt } from "react-icons/fa";

function VerifyOtp() {
  const location = useLocation();
  const navigate = useNavigate();

  const email = location.state?.email;
  const role = location.state?.role;

  const [otp, setOtp] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);

  useEffect(() => {
    if (!email || !role) {
      navigate("/register", { replace: true });
    }
  }, [email, role, navigate]);

  const handleVerify = async (e) => {
    e.preventDefault();

    setMessage("");
    setError("");

    if (otp.length !== 6) {
      setError("Please enter the 6-character OTP.");
      return;
    }

    try {
      setLoading(true);

      const res = await axios.post(
        `${import.meta.env.VITE_API_URL || ""}/${role}/otpverify`,
        {
          email: email,
          otp: otp
        },
        {
          withCredentials: true
        }
      );

      setMessage(res.data.message || "OTP verified successfully.");

      setTimeout(() => {
        navigate("/login", {
          state: { role: role }
        });
      }, 1200);

    } catch (err) {
      setError(
        err.response?.data?.message || "OTP verification failed."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setMessage("");
    setError("");

    try {
      setResending(true);

      const res = await axios.post(
        `${import.meta.env.VITE_API_URL || ""}/${role}/resendotp`,
        {
          email: email
        },
        {
          withCredentials: true
        }
      );

      setMessage(res.data.message || "New OTP sent successfully.");
      setOtp("");

    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to resend OTP."
      );
    } finally {
      setResending(false);
    }
  };

  if (!email || !role) {
    return null;
  }

  return (
    <div className="otp-page">
      <div className="otp-card">

        <div className="otp-icon">
          <FaShieldAlt />
        </div>

        <h2>Verify Your Email</h2>

        <p className="otp-description">
          We have sent a verification code to your email address.
        </p>

        <p className="otp-email">{email}</p>

        <form onSubmit={handleVerify}>

          <label>Enter 6-Character OTP</label>

          <input
            type="text"
            value={otp}
            onChange={(e) => {
              const value = e.target.value;

              if (/^[a-zA-Z0-9]{0,6}$/.test(value)) {
                setOtp(value);
              }
            }}
            placeholder="Enter OTP"
            maxLength="6"
            autoComplete="one-time-code"
            required
          />

          {message && (
            <p className="otp-success">{message}</p>
          )}

          {error && (
            <p className="otp-error">{error}</p>
          )}

          <button type="submit" disabled={loading}>
            {loading ? "Verifying..." : "Verify OTP"}
          </button>

        </form>

        <div className="resend-section">
          <span>Didn't receive the OTP?</span>

          <button
            type="button"
            onClick={handleResend}
            disabled={resending}
          >
            <FaRedoAlt /> {resending ? "Sending..." : "Resend OTP"}
          </button>
        </div>

      </div>

      <style>{`
        .otp-page {
          min-height: 85vh;
          display: flex;
          justify-content: center;
          align-items: center;
          padding: 30px 15px;
          background-color: #F2F4F7;
        }

        .otp-card {
          width: 100%;
          max-width: 430px;
          background-color: #FFFFFF;
          padding: 35px;
          border-radius: 10px;
          box-shadow: 0 3px 12px rgba(0, 0, 0, 0.08);
          text-align: center;
        }

        .otp-icon {
          font-size: 42px;
          color: #E69A55;
          margin-bottom: 15px;
        }

        .otp-card h2 {
          color: #3674A5;
          font-size: 27px;
          margin-bottom: 12px;
        }

        .otp-description {
          color: #444444;
          margin-bottom: 8px;
        }

        .otp-email {
          color: #3674A5;
          font-weight: bold;
          margin-bottom: 25px;
          word-break: break-word;
        }

        .otp-card form {
          text-align: left;
        }

        .otp-card label {
          display: block;
          margin-bottom: 8px;
          font-weight: bold;
          color: #444444;
        }

        .otp-card input {
          width: 100%;
          padding: 12px;
          border: 1px solid #CCCCCC;
          border-radius: 5px;
          font-size: 18px;
          letter-spacing: 5px;
          text-align: center;
          outline: none;
          margin-bottom: 18px;
        }

        .otp-card input:focus {
          border-color: #3674A5;
        }

        .otp-card form button {
          width: 100%;
          padding: 12px;
          background-color: #4C9A78;
          color: #FFFFFF;
          border: none;
          border-radius: 5px;
          font-size: 16px;
          font-weight: bold;
        }

        .otp-card form button:disabled,
        .resend-section button:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .otp-success {
          color: #27804D;
          margin-bottom: 12px;
          font-size: 14px;
        }

        .otp-error {
          color: #D93025;
          margin-bottom: 12px;
          font-size: 14px;
        }

        .resend-section {
          margin-top: 22px;
          display: flex;
          flex-direction: column;
          gap: 10px;
          color: #444444;
        }

        .resend-section button {
          background: none;
          border: none;
          color: #3674A5;
          font-weight: bold;
        }

        .resend-section button:hover {
          color: #E69A55;
        }

        @media (max-width: 480px) {
          .otp-card {
            padding: 25px 20px;
          }
        }
      `}</style>
    </div>
  );
}

export default VerifyOtp;
