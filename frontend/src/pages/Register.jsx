
import React, { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { FaEye, FaEyeSlash, FaUserPlus } from "react-icons/fa";

function Register() {
  const navigate = useNavigate();

  const [role, setRole] = useState("user");
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    address: "",
    password: "",
    license_no: "",
    experience: ""
  });

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setMessage("");
    setError("");

    if (formData.password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (role === "driver" && !formData.license_no.trim()) {
      setError("Please enter your driving license number.");
      return;
    }

    try {
      setLoading(true);

      const res = await axios.post(
        `${import.meta.env.VITE_API_URL || ""}/${role}/register`,
        formData,
        { withCredentials: true }
      );

      setMessage(res.data.message);

      setTimeout(() => {
        navigate("/verify-otp", {
          state: {
            email: formData.email,
            role: role
          }
        });
      }, 1200);

    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Registration failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <style>{`
        .register-page {
          background-color: #F2F4F7;
          min-height: 90vh;
          padding: 45px 20px;
          display: flex;
          justify-content: center;
          align-items: flex-start;
        }

        .register-card {
          background-color: white;
          width: 100%;
          max-width: 650px;
          margin: 0 auto;
          padding: 38px 45px;
          border-radius: 12px;
          box-shadow: 0 4px 15px rgba(0,0,0,0.10);
        }

        .register-header {
          text-align: center;
          margin-bottom: 30px;
        }

        .register-icon {
          color: #4C9A78;
          font-size: 36px;
          margin-bottom: 12px;
        }

        .register-title {
          color: #3674A5;
          font-size: 30px;
          font-weight: bold;
          margin: 0 0 10px;
        }

        .register-subtitle {
          color: #666666;
          margin: 0;
          font-size: 15px;
        }

        .register-message,
        .register-error {
          padding: 12px 15px;
          border-radius: 6px;
          text-align: center;
          margin-bottom: 22px;
        }

        .register-message {
          background-color: #DDF3E5;
          color: #246B42;
        }

        .register-error {
          background-color: #FCE3E3;
          color: #B42318;
        }

        .register-form {
          width: 100%;
        }

        .register-role-section {
          margin-bottom: 28px;
        }

        .register-role-heading {
          display: block;
          font-weight: 600;
          color: #444444;
          margin-bottom: 13px;
          text-align: center;
        }

        .register-role {
          display: flex;
          justify-content: center;
          align-items: center;
          gap: 35px;
          flex-wrap: wrap;
          padding: 14px;
          border: 1px solid #DDDDDD;
          border-radius: 7px;
        }

        .register-role label {
          display: flex;
          align-items: center;
          gap: 8px;
          color: #444444;
          font-weight: 600;
          cursor: pointer;
          margin: 0;
        }

        .register-role input {
          accent-color: #3674A5;
          margin: 0;
          width: 16px;
          height: 16px;
        }

        .register-field {
          width: 100%;
          margin-bottom: 21px;
        }

        .register-label {
          display: block;
          color: #444444;
          font-weight: 600;
          margin-bottom: 9px;
          font-size: 15px;
        }

        .register-input {
          display: block;
          width: 100%;
          min-height: 45px;
          padding: 11px 14px;
          border: 1px solid #CCCCCC;
          border-radius: 6px;
          outline: none;
          font-size: 15px;
          background: white;
          box-sizing: border-box;
        }

        .register-input:focus {
          border-color: #3674A5;
          box-shadow: 0 0 0 2px rgba(54,116,165,0.12);
        }

        textarea.register-input {
          min-height: 85px;
          resize: vertical;
        }

        .password-wrapper {
          position: relative;
          width: 100%;
        }

        .password-wrapper .register-input {
          padding-right: 45px;
        }

        .password-eye {
          position: absolute;
          right: 15px;
          top: 50%;
          transform: translateY(-50%);
          color: #666666;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .register-submit {
          width: 100%;
          background-color: #4C9A78;
          color: white;
          border: none;
          padding: 13px;
          border-radius: 6px;
          font-size: 17px;
          font-weight: bold;
          margin-top: 8px;
          cursor: pointer;
          transition: 0.3s;
        }

        .register-submit:hover {
          background-color: #367D5E;
        }

        .register-submit:disabled {
          background-color: #8EAA9C;
          cursor: not-allowed;
        }

        @media (max-width: 576px) {
          .register-page {
            padding: 25px 12px;
          }

          .register-card {
            padding: 25px 20px;
          }

          .register-title {
            font-size: 25px;
          }

          .register-role {
            gap: 18px;
          }
        }
      `}</style>

      <div className="register-page">
        <div className="register-card">

          <div className="register-header">
            <FaUserPlus className="register-icon" />

            <h2 className="register-title">
              Create Account
            </h2>

            <p className="register-subtitle">
              Join DriveEasy and get started
            </p>
          </div>

          {message && (
            <div className="register-message">
              {message}
            </div>
          )}

          {error && (
            <div className="register-error">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="register-form">

            <div className="register-role-section">
              <label className="register-role-heading">
                Select Account Type
              </label>

              <div className="register-role">
                <label>
                  <input
                    type="radio"
                    name="role"
                    value="user"
                    checked={role === "user"}
                    onChange={(e) => setRole(e.target.value)}
                  />
                  User
                </label>

                <label>
                  <input
                    type="radio"
                    name="role"
                    value="admin"
                    checked={role === "admin"}
                    onChange={(e) => setRole(e.target.value)}
                  />
                  Admin
                </label>

                <label>
                  <input
                    type="radio"
                    name="role"
                    value="driver"
                    checked={role === "driver"}
                    onChange={(e) => setRole(e.target.value)}
                  />
                  Driver
                </label>
              </div>
            </div>

            <div className="register-field">
              <label className="register-label">
                Full Name
              </label>

              <input
                type="text"
                name="name"
                className="register-input"
                placeholder="Enter your full name"
                value={formData.name}
                onChange={handleChange}
                required
              />
            </div>

            <div className="register-field">
              <label className="register-label">
                Email Address
              </label>

              <input
                type="email"
                name="email"
                className="register-input"
                placeholder="Enter your email"
                value={formData.email}
                onChange={handleChange}
                required
              />
            </div>

            <div className="register-field">
              <label className="register-label">
                Phone Number
              </label>

              <input
                type="tel"
                name="phone"
                className="register-input"
                placeholder="Enter your phone number"
                value={formData.phone}
                onChange={handleChange}
              />
            </div>

            <div className="register-field">
              <label className="register-label">
                Address
              </label>

              <textarea
                name="address"
                className="register-input"
                placeholder="Enter your address"
                rows="3"
                value={formData.address}
                onChange={handleChange}
              />
            </div>

            {/* DRIVER DETAILS */}
            {role === "driver" && (
              <>
                <div className="register-field">
                  <label className="register-label">
                    Driving License Number
                  </label>

                  <input
                    type="text"
                    name="license_no"
                    className="register-input"
                    placeholder="Enter license number"
                    value={formData.license_no}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="register-field">
                  <label className="register-label">
                    Driving Experience (Years)
                  </label>

                  <input
                    type="number"
                    name="experience"
                    className="register-input"
                    placeholder="Enter experience in years"
                    min="0"
                    value={formData.experience}
                    onChange={handleChange}
                  />
                </div>
              </>
            )}

            <div className="register-field">
              <label className="register-label">
                Password
              </label>

              <div className="password-wrapper">
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  className="register-input"
                  placeholder="Enter password (minimum 8 characters)"
                  value={formData.password}
                  onChange={handleChange}
                  required
                />

                <span
                  className="password-eye"
                  onClick={() => setShowPassword(!showPassword)}
                  role="button"
                  tabIndex={0}
                  aria-label="Toggle password visibility"
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setShowPassword(!showPassword);
                    }
                  }}
                >
                  {showPassword ? <FaEyeSlash /> : <FaEye />}
                </span>
              </div>
            </div>

            <button
              type="submit"
              className="register-submit"
              disabled={loading}
            >
              {loading ? "Please Wait..." : "Register"}
            </button>

          </form>
        </div>
      </div>
    </>
  );
}

export default Register;
