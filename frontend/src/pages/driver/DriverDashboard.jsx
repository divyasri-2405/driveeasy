
import React, { useEffect, useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";

function DriverDashboard() {
  const [profile, setProfile] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    drivername: "",
    driveremail: "",
    driverphone: "",
    driveraddress: "",
    license_no: "",
    experience: ""
  });

  useEffect(() => {
    getDriverDetails();
    getAssignedBookings();
  }, []);

  // Get driver profile
  const getDriverDetails = async () => {
    try {
      const res = await axios.get("/driver/profile", {
        withCredentials: true
      });

      const driver =
        res.data?.driver ||
        res.data?.data?.driver ||
        res.data?.profile ||
        res.data?.data ||
        null;

      if (!driver) {
        setProfile(null);
        setError("Driver profile information is unavailable.");
        return;
      }

      setProfile(driver);

      setFormData({
        drivername: driver.drivername || "",
        driveremail: driver.driveremail || "",
        driverphone: driver.driverphone || "",
        driveraddress: driver.driveraddress || "",
        license_no: driver.license_no || "",
        experience: driver.experience ?? ""
      });
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to load driver profile."
      );
    }
  };

  // Get assigned bookings
  const getAssignedBookings = async () => {
    try {
      const res = await axios.get("/driver/bookings", {
        withCredentials: true
      });

      const data = res.data;
      let bookingList = [];

      if (Array.isArray(data)) {
        bookingList = data;
      } else if (Array.isArray(data?.bookings)) {
        bookingList = data.bookings;
      } else if (Array.isArray(data?.data)) {
        bookingList = data.data;
      } else if (Array.isArray(data?.results)) {
        bookingList = data.results;
      } else if (Array.isArray(data?.data?.bookings)) {
        bookingList = data.data.bookings;
      }

      setBookings(bookingList);
    } catch (err) {
      setBookings([]);
      setError(
        err.response?.data?.message ||
        "Unable to load assigned bookings."
      );
    } finally {
      setLoading(false);
    }
  };

  // Handle form changes
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value
    }));
  };

  // Open edit form
  const handleEdit = () => {
    setSuccessMessage("");
    setError("");

    setFormData({
      drivername: profile?.drivername || "",
      driveremail: profile?.driveremail || "",
      driverphone: profile?.driverphone || "",
      driveraddress: profile?.driveraddress || "",
      license_no: profile?.license_no || "",
      experience: profile?.experience ?? ""
    });

    setEditing(true);
  };

  // Update driver profile
  const handleUpdate = async (e) => {
    e.preventDefault();

    setError("");
    setSuccessMessage("");

    if (
      !formData.drivername.trim() ||
      !formData.driveremail.trim() ||
      !formData.driverphone.trim() ||
      !formData.driveraddress.trim() ||
      !formData.license_no.trim()
    ) {
      setError("Please fill in all required fields.");
      return;
    }

    const experience = Number(formData.experience);

    if (
      formData.experience === "" ||
      !Number.isInteger(experience) ||
      experience < 0
    ) {
      setError("Please enter a valid driving experience.");
      return;
    }

    try {
      setSaving(true);

      const res = await axios.put(
        "/driver/profile",
        {
          drivername: formData.drivername.trim(),
          driveremail: formData.driveremail.trim(),
          driverphone: formData.driverphone.trim(),
          driveraddress: formData.driveraddress.trim(),
          license_no: formData.license_no.trim(),
          experience
        },
        {
          withCredentials: true
        }
      );

      const updatedDriver =
        res.data?.driver ||
        res.data?.data?.driver ||
        null;

      if (updatedDriver) {
        setProfile(updatedDriver);

        setFormData({
          drivername: updatedDriver.drivername || "",
          driveremail: updatedDriver.driveremail || "",
          driverphone: updatedDriver.driverphone || "",
          driveraddress: updatedDriver.driveraddress || "",
          license_no: updatedDriver.license_no || "",
          experience: updatedDriver.experience ?? ""
        });
      } else {
        await getDriverDetails();
      }

      setEditing(false);

      setSuccessMessage(
        res.data?.message || "Profile updated successfully."
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to update profile. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  const ongoingBookings = bookings.filter(
    (booking) =>
      booking?.trip_status?.toLowerCase() === "ongoing"
  );

  const completedBookings = bookings.filter(
    (booking) =>
      booking?.trip_status?.toLowerCase() === "completed"
  );

  if (loading) {
    return (
      <div className="driver-loading">
        Loading driver dashboard...
      </div>
    );
  }

  return (
    <>
      <style>{`
        .driver-dashboard {
          min-height: 90vh;
          background-color: #F2F4F7;
          padding: 40px 20px;
        }

        .driver-dashboard-inner {
          width: 100%;
          max-width: 1150px;
          margin: 0 auto;
        }

        .driver-header {
          margin-bottom: 30px;
        }

        .driver-heading {
          color: #3674A5;
          font-size: 30px;
          font-weight: 700;
          margin-bottom: 10px;
        }

        .driver-subtitle {
          color: #666;
          font-size: 16px;
          margin: 0;
        }

        .driver-message {
          padding: 13px 16px;
          border-radius: 7px;
          margin-bottom: 22px;
        }

        .driver-error {
          background: #FCE3E3;
          color: #B42318;
        }

        .driver-success {
          background: #DDF3E5;
          color: #246B42;
        }

        .driver-card {
          background: white;
          padding: 30px;
          border-radius: 12px;
          box-shadow: 0 3px 12px rgba(0,0,0,0.08);
          margin-bottom: 28px;
        }

        .driver-card-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 15px;
          flex-wrap: wrap;
          margin-bottom: 25px;
        }

        .driver-card-title {
          color: #3674A5;
          font-size: 22px;
          font-weight: 700;
          margin: 0;
        }

        .driver-details-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 22px 30px;
        }

        .driver-detail {
          min-width: 0;
          padding-bottom: 14px;
          border-bottom: 1px solid #EEEEEE;
        }

        .driver-detail-label {
          display: block;
          color: #777;
          font-size: 14px;
          font-weight: 600;
          margin-bottom: 8px;
        }

        .driver-detail-value {
          color: #333;
          font-size: 16px;
          margin: 0;
          overflow-wrap: anywhere;
        }

        .driver-full-width {
          grid-column: 1 / -1;
        }

        .driver-button {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          background: #4C9A78;
          color: white;
          border: none;
          padding: 11px 22px;
          border-radius: 6px;
          font-size: 15px;
          font-weight: 600;
          text-decoration: none;
          cursor: pointer;
          transition: 0.3s;
        }

        .driver-button:hover {
          background: #367D5E;
          color: white;
        }

        .driver-button:disabled {
          opacity: 0.7;
          cursor: not-allowed;
        }

        .driver-cancel-button {
          background: #6c757d;
        }

        .driver-cancel-button:hover {
          background: #565e64;
        }

        .driver-form-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 22px 25px;
        }

        .driver-form-field {
          min-width: 0;
        }

        .driver-form-field.full {
          grid-column: 1 / -1;
        }

        .driver-form-label {
          display: block;
          color: #444;
          font-weight: 600;
          margin-bottom: 9px;
          font-size: 15px;
        }

        .driver-form-input {
          width: 100%;
          min-height: 45px;
          padding: 11px 14px;
          border: 1px solid #ccc;
          border-radius: 6px;
          outline: none;
          font-size: 15px;
          box-sizing: border-box;
        }

        .driver-form-input:focus {
          border-color: #3674A5;
          box-shadow: 0 0 0 2px rgba(54,116,165,0.12);
        }

        textarea.driver-form-input {
          min-height: 90px;
          resize: vertical;
        }

        .driver-form-actions {
          display: flex;
          gap: 12px;
          flex-wrap: wrap;
          margin-top: 25px;
        }

        .driver-summary-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 22px;
          margin-bottom: 28px;
        }

        .driver-summary-card {
          background: white;
          padding: 25px;
          border-radius: 12px;
          box-shadow: 0 3px 12px rgba(0,0,0,0.08);
          min-height: 130px;
        }

        .driver-summary-title {
          color: #666;
          font-size: 14px;
          font-weight: 600;
          margin-bottom: 14px;
        }

        .driver-summary-value {
          color: #3674A5;
          font-size: 30px;
          font-weight: 700;
          margin: 0;
        }

        .driver-booking-description {
          color: #666;
          margin: 12px 0 20px;
          line-height: 1.6;
        }

        .driver-loading {
          min-height: 70vh;
          display: flex;
          justify-content: center;
          align-items: center;
          font-size: 18px;
          color: #3674A5;
        }

        @media (max-width: 768px) {
          .driver-dashboard {
            padding: 25px 15px;
          }

          .driver-card {
            padding: 23px;
          }

          .driver-summary-grid {
            grid-template-columns: 1fr;
            gap: 15px;
          }
        }

        @media (max-width: 576px) {
          .driver-heading {
            font-size: 25px;
          }

          .driver-card-title {
            font-size: 20px;
          }

          .driver-details-grid,
          .driver-form-grid {
            grid-template-columns: 1fr;
            gap: 18px;
          }

          .driver-full-width,
          .driver-form-field.full {
            grid-column: auto;
          }

          .driver-card {
            padding: 20px;
          }

          .driver-form-actions {
            flex-direction: column;
          }

          .driver-form-actions button {
            width: 100%;
          }
        }
      `}</style>

      <div className="driver-dashboard">
        <div className="driver-dashboard-inner">

          {/* DASHBOARD HEADER */}
          <div className="driver-header">
            <h2 className="driver-heading">
              Driver Dashboard
            </h2>

            <p className="driver-subtitle">
              Welcome to your DriveEasy driver account.
            </p>
          </div>

          {/* MESSAGES */}
          {error && (
            <div className="driver-message driver-error">
              {error}
            </div>
          )}

          {successMessage && (
            <div className="driver-message driver-success">
              {successMessage}
            </div>
          )}

          {/* DRIVER PROFILE */}
          <div className="driver-card">

            <div className="driver-card-header">
              <h4 className="driver-card-title">
                Driver Information
              </h4>

              {!editing && profile && (
                <button
                  type="button"
                  className="driver-button"
                  onClick={handleEdit}
                >
                  Edit Profile
                </button>
              )}
            </div>

            {editing ? (
              <form onSubmit={handleUpdate}>

                <div className="driver-form-grid">

                  <div className="driver-form-field">
                    <label className="driver-form-label">
                      Full Name *
                    </label>

                    <input
                      type="text"
                      name="drivername"
                      value={formData.drivername}
                      onChange={handleChange}
                      className="driver-form-input"
                      required
                    />
                  </div>

                  <div className="driver-form-field">
                    <label className="driver-form-label">
                      Email *
                    </label>

                    <input
                      type="email"
                      name="driveremail"
                      value={formData.driveremail}
                      onChange={handleChange}
                      className="driver-form-input"
                      required
                    />
                  </div>

                  <div className="driver-form-field">
                    <label className="driver-form-label">
                      Phone *
                    </label>

                    <input
                      type="text"
                      name="driverphone"
                      value={formData.driverphone}
                      onChange={handleChange}
                      className="driver-form-input"
                      required
                    />
                  </div>

                  <div className="driver-form-field">
                    <label className="driver-form-label">
                      License Number *
                    </label>

                    <input
                      type="text"
                      name="license_no"
                      value={formData.license_no}
                      onChange={handleChange}
                      className="driver-form-input"
                      required
                    />
                  </div>

                  <div className="driver-form-field">
                    <label className="driver-form-label">
                      Driving Experience (Years) *
                    </label>

                    <input
                      type="number"
                      name="experience"
                      min="0"
                      step="1"
                      value={formData.experience}
                      onChange={handleChange}
                      className="driver-form-input"
                      required
                    />
                  </div>

                  <div className="driver-form-field full">
                    <label className="driver-form-label">
                      Address *
                    </label>

                    <textarea
                      name="driveraddress"
                      value={formData.driveraddress}
                      onChange={handleChange}
                      className="driver-form-input"
                      required
                    />
                  </div>

                </div>

                <div className="driver-form-actions">
                  <button
                    type="submit"
                    className="driver-button"
                    disabled={saving}
                  >
                    {saving ? "Updating..." : "Update Profile"}
                  </button>

                  <button
                    type="button"
                    className="driver-button driver-cancel-button"
                    onClick={() => {
                      setEditing(false);
                      setError("");
                    }}
                    disabled={saving}
                  >
                    Cancel
                  </button>
                </div>

              </form>
            ) : profile ? (

              <div className="driver-details-grid">

                <div className="driver-detail">
                  <span className="driver-detail-label">
                    Name
                  </span>
                  <p className="driver-detail-value">
                    {profile.drivername || "-"}
                  </p>
                </div>

                <div className="driver-detail">
                  <span className="driver-detail-label">
                    Email
                  </span>
                  <p className="driver-detail-value">
                    {profile.driveremail || "-"}
                  </p>
                </div>

                <div className="driver-detail">
                  <span className="driver-detail-label">
                    Phone
                  </span>
                  <p className="driver-detail-value">
                    {profile.driverphone || "-"}
                  </p>
                </div>

                <div className="driver-detail">
                  <span className="driver-detail-label">
                    License Number
                  </span>
                  <p className="driver-detail-value">
                    {profile.license_no || "-"}
                  </p>
                </div>

                <div className="driver-detail">
                  <span className="driver-detail-label">
                    Driving Experience
                  </span>
                  <p className="driver-detail-value">
                    {profile.experience ?? 0} years
                  </p>
                </div>

                <div className="driver-detail">
                  <span className="driver-detail-label">
                    Availability
                  </span>
                  <p className="driver-detail-value">
                    {profile.availability || "-"}
                  </p>
                </div>

                <div className="driver-detail driver-full-width">
                  <span className="driver-detail-label">
                    Address
                  </span>
                  <p className="driver-detail-value">
                    {profile.driveraddress || "-"}
                  </p>
                </div>

                <div className="driver-detail">
                  <span className="driver-detail-label">
                    Account Status
                  </span>
                  <p className="driver-detail-value">
                    {profile.status || "-"}
                  </p>
                </div>

              </div>

            ) : (
              <p>Driver profile information is unavailable.</p>
            )}

          </div>

          {/* BOOKING SUMMARY */}
          <div className="driver-summary-grid">

            <div className="driver-summary-card">
              <p className="driver-summary-title">
                Total Assigned Bookings
              </p>

              <h3 className="driver-summary-value">
                {bookings.length}
              </h3>
            </div>

            <div className="driver-summary-card">
              <p className="driver-summary-title">
                Ongoing Trips
              </p>

              <h3 className="driver-summary-value">
                {ongoingBookings.length}
              </h3>
            </div>

            <div className="driver-summary-card">
              <p className="driver-summary-title">
                Completed Trips
              </p>

              <h3 className="driver-summary-value">
                {completedBookings.length}
              </h3>
            </div>

          </div>

          {/* ASSIGNED TRIPS */}
          <div className="driver-card">

            <h4 className="driver-card-title">
              My Assigned Trips
            </h4>

            <p className="driver-booking-description">
              View your assigned bookings and update trip status.
            </p>

            <Link
              to="/driver/bookings"
              className="driver-button"
            >
              View Assigned Bookings
            </Link>

          </div>

        </div>
      </div>
    </>
  );
}

export default DriverDashboard;
