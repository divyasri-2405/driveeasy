
import React, { useState } from "react";
import axios from "axios";
import { Link, useNavigate, useParams } from "react-router-dom";
import { FaCarSide, FaEye, FaEyeSlash } from "react-icons/fa";

function NewPassword() {
  const { token } = useParams();
  const navigate = useNavigate();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    setMessage("");
    setError("");

    if (password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    try {
      setLoading(true);

      const res = await axios.post(
        `${import.meta.env.VITE_API_URL || ""}/resetpassword/${token}`,
        {
          password: password
        },
        {
          withCredentials: true
        }
      );

      setMessage(res.data.message || "Password updated successfully.");

      setTimeout(() => {
        navigate("/login");
      }, 1500);

    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to reset password. The link may have expired."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="newpassword-page">

      <div className="newpassword-card">

        <div className="newpassword-icon">
          <FaCarSide />
        </div>

        <h2>Create New Password</h2>

        <p className="newpassword-description">
          Enter your new password and confirm it below.
        </p>

        <form onSubmit={handleSubmit}>

          <label>New Password</label>

          <div className="newpassword-input">

            <input
              type={showPassword ? "text" : "password"}
              placeholder="Enter new password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            <span onClick={() => setShowPassword(!showPassword)}>
              {showPassword ? <FaEyeSlash /> : <FaEye />}
            </span>

          </div>

          <label>Confirm New Password</label>

          <div className="newpassword-input">

            <input
              type={showConfirmPassword ? "text" : "password"}
              placeholder="Confirm new password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />

            <span onClick={() =>
              setShowConfirmPassword(!showConfirmPassword)
            }>
              {showConfirmPassword ? <FaEyeSlash /> : <FaEye />}
            </span>

          </div>

          {message && (
            <p className="newpassword-success">{message}</p>
          )}

          {error && (
            <p className="newpassword-error">{error}</p>
          )}

          <button type="submit" disabled={loading}>
            {loading ? "Updating..." : "Update Password"}
          </button>

        </form>

        <div className="newpassword-back">
          <Link to="/login">Back to Login</Link>
        </div>

      </div>

      <style>{`
        .newpassword-page {
          min-height: 85vh;
          display: flex;
          justify-content: center;
          align-items: center;
          padding: 30px 15px;
          background-color: #F2F4F7;
        }

        .newpassword-card {
          width: 100%;
          max-width: 430px;
          padding: 35px;
          background-color: #FFFFFF;
          border-radius: 10px;
          box-shadow: 0 3px 12px rgba(0, 0, 0, 0.08);
        }

        .newpassword-icon {
          text-align: center;
          color: #E69A55;
          font-size: 42px;
          margin-bottom: 12px;
        }

        .newpassword-card h2 {
          text-align: center;
          color: #3674A5;
          margin-bottom: 10px;
        }

        .newpassword-description {
          text-align: center;
          color: #444444;
          margin-bottom: 25px;
        }

        .newpassword-card label {
          display: block;
          font-weight: bold;
          color: #444444;
          margin-bottom: 7px;
        }

        .newpassword-input {
          display: flex;
          align-items: center;
          border: 1px solid #CCCCCC;
          border-radius: 5px;
          padding: 0 12px;
          margin-bottom: 18px;
        }

        .newpassword-input:focus-within {
          border-color: #3674A5;
        }

        .newpassword-input input {
          width: 100%;
          padding: 12px 0;
          border: none;
          outline: none;
          background: transparent;
          color: #444444;
        }

        .newpassword-input span {
          color: #3674A5;
          cursor: pointer;
        }

        .newpassword-card form button {
          width: 100%;
          padding: 12px;
          border: none;
          border-radius: 5px;
          background-color: #4C9A78;
          color: #FFFFFF;
          font-size: 16px;
          font-weight: bold;
        }

        .newpassword-card form button:hover {
          background-color: #3D8062;
        }

        .newpassword-card form button:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .newpassword-success {
          color: #27804D;
          font-size: 14px;
          margin-bottom: 12px;
        }

        .newpassword-error {
          color: #D93025;
          font-size: 14px;
          margin-bottom: 12px;
        }

        .newpassword-back {
          text-align: center;
          margin-top: 22px;
        }

        .newpassword-back a {
          color: #3674A5;
          font-weight: bold;
        }

        @media (max-width: 480px) {
          .newpassword-card {
            padding: 25px 20px;
          }
        }
      `}</style>

    </div>
  );
}

export default NewPassword;
