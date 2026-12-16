
import React, { useEffect, useState } from "react";
import axios from "axios";
import { formatDateTime } from "../../utils/datetime";
import { Link } from "react-router-dom";

const API_URL = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

function AssignedBookings() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updating, setUpdating] = useState({});

  // Fetch assigned bookings
  const getBookings = async () => {
    try {
      setError("");

      const res = await axios.get(`${API_URL}/driver/bookings`, {
        withCredentials: true
      });

      console.log("Assigned bookings:", res.data);

      const data = Array.isArray(res.data)
        ? res.data
        : Array.isArray(res.data.bookings)
        ? res.data.bookings
        : Array.isArray(res.data?.data?.bookings)
        ? res.data.data.bookings
        : [];

      const formattedBookings = data.map((booking) => ({
        ...booking,
        trip_status: booking.trip_status || "not_started"
      }));

      setBookings(formattedBookings);

    } catch (err) {
      console.error("Assigned bookings error:", err.response?.data || err);
      setBookings([]);
      setError(
        err.response?.data?.message ||
        "Unable to load assigned trips."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    getBookings();
  }, []);

  // Start or complete trip
  const updateTripStatus = async (bookingid, trip_status) => {
    const confirmationMessage =
      trip_status === "ongoing"
        ? "Are you sure you want to start this trip?"
        : "Confirm that the customer has returned the car. Do you want to complete this trip?";

    if (!window.confirm(confirmationMessage)) return;

    try {
      setUpdating((prev) => ({
        ...prev,
        [bookingid]: true
      }));

      const res = await axios.put(
        `${API_URL}/driver/booking/${bookingid}/status`,
        {
          trip_status,
          remarks:
            trip_status === "completed"
              ? "Trip completed by assigned driver"
              : "Trip started by assigned driver"
        },
        {
          withCredentials: true
        }
      );

      alert(
        res.data.message ||
        (trip_status === "completed"
          ? "Trip completed successfully!"
          : "Trip started successfully!")
      );

      await getBookings();

    } catch (err) {
      console.error("Trip update error:", err.response?.data || err);

      alert(
        err.response?.data?.message ||
        "Unable to update trip status."
      );

    } finally {
      setUpdating((prev) => ({
        ...prev,
        [bookingid]: false
      }));
    }
  };

  // Format date
  const formatDate = (date) => formatDateTime(date, "Not available");


  // Format amount
  const formatAmount = (amount) => {
    return Number(amount || 0).toLocaleString("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2
    });
  };

  // Summary counts
  const totalTrips = bookings.length;

  const ongoingTrips = bookings.filter(
    (booking) => booking.trip_status === "ongoing"
  ).length;

  const completedTrips = bookings.filter(
    (booking) => booking.trip_status === "completed"
  ).length;

  const pendingTrips = bookings.filter(
    (booking) => booking.trip_status === "not_started"
  ).length;

  // Status styling
  const getStatusClass = (status) => {
    switch ((status || "").toLowerCase()) {
      case "confirmed":
        return "status-confirmed";
      case "ongoing":
        return "status-ongoing";
      case "completed":
        return "status-completed";
      case "cancelled":
        return "status-cancelled";
      case "pending":
        return "status-pending";
      case "not_started":
        return "status-pending";
      default:
        return "status-default";
    }
  };

  if (loading) {
    return (
      <div className="assigned-loading">
        <div className="loading-spinner"></div>
        <p>Loading your assigned trips...</p>
      </div>
    );
  }

  return (
    <>
      <style>{`
        .assigned-page {
          min-height: 100vh;
          background: #f3f6fa;
          padding: 30px 20px 60px;
          color: #263445;
        }

        .assigned-container {
          max-width: 1200px;
          margin: 0 auto;
        }

        .back-dashboard {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          color: #3674a5;
          text-decoration: none;
          font-size: 15px;
          font-weight: 650;
          margin-bottom: 25px;
          padding: 10px 15px;
          border: 1px solid #d7e1eb;
          border-radius: 8px;
          background: #ffffff;
          transition: 0.2s ease;
        }

        .back-dashboard:hover {
          color: #ffffff;
          background: #3674a5;
          border-color: #3674a5;
        }

        .assigned-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 20px;
          flex-wrap: wrap;
          margin-bottom: 28px;
        }

        .assigned-title {
          color: #285f8f;
          font-size: 30px;
          font-weight: 750;
          margin: 0 0 8px;
        }

        .assigned-subtitle {
          color: #718096;
          margin: 0;
          font-size: 15px;
        }

        .refresh-button {
          background: #ffffff;
          color: #3674a5;
          border: 1px solid #d7e1eb;
          padding: 10px 18px;
          border-radius: 8px;
          font-weight: 600;
          cursor: pointer;
        }

        .refresh-button:hover {
          background: #eaf2f9;
        }

        .summary-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 18px;
          margin-bottom: 30px;
        }

        .summary-card {
          background: #ffffff;
          padding: 20px;
          border-radius: 12px;
          border: 1px solid #e7edf3;
          box-shadow: 0 3px 12px rgba(30, 55, 80, 0.04);
        }

        .summary-label {
          font-size: 13px;
          color: #718096;
          margin-bottom: 10px;
        }

        .summary-number {
          font-size: 27px;
          font-weight: 750;
          color: #285f8f;
        }

        .section-heading {
          font-size: 21px;
          color: #293d52;
          font-weight: 700;
          margin: 0 0 18px;
        }

        .trip-card {
          background: #ffffff;
          border: 1px solid #e3eaf1;
          border-radius: 14px;
          margin-bottom: 22px;
          overflow: hidden;
          box-shadow: 0 4px 15px rgba(30, 55, 80, 0.05);
        }

        .trip-card-header {
          padding: 18px 24px;
          background: #f9fbfd;
          border-bottom: 1px solid #e8edf3;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          flex-wrap: wrap;
        }

        .trip-number {
          font-size: 17px;
          font-weight: 750;
          color: #285f8f;
        }

        .trip-card-body {
          padding: 24px;
        }

        .trip-section {
          margin-bottom: 23px;
        }

        .trip-section:last-child {
          margin-bottom: 0;
        }

        .trip-section-title {
          font-size: 15px;
          font-weight: 750;
          color: #3674a5;
          padding-bottom: 11px;
          margin-bottom: 14px;
          border-bottom: 1px solid #edf1f5;
        }

        .trip-details-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 18px 25px;
        }

        .detail-label {
          display: block;
          font-size: 12px;
          color: #8492a3;
          margin-bottom: 6px;
        }

        .detail-value {
          display: block;
          color: #34465a;
          font-size: 14px;
          font-weight: 650;
          overflow-wrap: anywhere;
        }

        .amount-value {
          color: #27815c;
          font-size: 18px;
          font-weight: 750;
        }

        .status-badge {
          display: inline-block;
          padding: 7px 12px;
          border-radius: 20px;
          font-size: 12px;
          font-weight: 750;
          text-transform: capitalize;
        }

        .status-confirmed {
          background: #e0f3e8;
          color: #24764c;
        }

        .status-ongoing {
          background: #e1efff;
          color: #2563a5;
        }

        .status-completed {
          background: #e5f4eb;
          color: #23754a;
        }

        .status-cancelled {
          background: #fde7e7;
          color: #b52d2d;
        }

        .status-pending {
          background: #fff1d8;
          color: #9c6819;
        }

        .status-default {
          background: #edf0f4;
          color: #566273;
        }

        .trip-action-area {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 15px;
          flex-wrap: wrap;
          padding: 18px 24px;
          background: #f8fafc;
          border-top: 1px solid #e8edf3;
        }

        .trip-action-description {
          font-size: 13px;
          color: #718096;
          margin: 0;
        }

        .start-trip-button,
        .complete-trip-button {
          border: none;
          padding: 11px 20px;
          border-radius: 8px;
          color: #ffffff;
          font-weight: 700;
          cursor: pointer;
          min-width: 165px;
        }

        .start-trip-button {
          background: #3674a5;
        }

        .start-trip-button:hover {
          background: #285d89;
        }

        .complete-trip-button {
          background: #29936b;
        }

        .complete-trip-button:hover {
          background: #207b59;
        }

        .start-trip-button:disabled,
        .complete-trip-button:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .empty-state {
          background: #ffffff;
          padding: 55px 20px;
          text-align: center;
          border-radius: 14px;
          border: 1px solid #e5ebf2;
        }

        .empty-icon {
          font-size: 45px;
          margin-bottom: 12px;
        }

        .empty-title {
          color: #34465a;
          font-size: 20px;
          font-weight: 700;
          margin-bottom: 8px;
        }

        .empty-description {
          color: #8290a0;
          font-size: 14px;
        }

        .assigned-error {
          background: #fff0f0;
          border: 1px solid #f2caca;
          color: #a52a2a;
          padding: 14px 18px;
          border-radius: 8px;
          margin-bottom: 20px;
        }

        .assigned-loading {
          min-height: 70vh;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-direction: column;
          color: #3674a5;
          gap: 12px;
        }

        .loading-spinner {
          width: 35px;
          height: 35px;
          border: 4px solid #dce8f2;
          border-top-color: #3674a5;
          border-radius: 50%;
          animation: assigned-spin 0.8s linear infinite;
        }

        @keyframes assigned-spin {
          to {
            transform: rotate(360deg);
          }
        }

        @media (max-width: 850px) {
          .summary-grid {
            grid-template-columns: repeat(2, 1fr);
          }

          .trip-details-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 550px) {
          .assigned-page {
            padding: 22px 12px 40px;
          }

          .assigned-title {
            font-size: 25px;
          }

          .summary-grid {
            gap: 10px;
          }

          .summary-card {
            padding: 15px;
          }

          .summary-number {
            font-size: 23px;
          }

          .trip-card-body {
            padding: 18px;
          }

          .trip-details-grid {
            grid-template-columns: 1fr;
            gap: 15px;
          }

          .trip-card-header,
          .trip-action-area {
            padding: 16px;
          }

          .start-trip-button,
          .complete-trip-button {
            width: 100%;
          }
        }
      `}</style>

      <div className="assigned-page">
        <div className="assigned-container">

          <Link
            to="/driver/dashboard"
            className="back-dashboard"
          >
            ← Back to Driver Dashboard
          </Link>

          <div className="assigned-header">
            <div>
              <h2 className="assigned-title">
                My Assigned Trips
              </h2>

              <p className="assigned-subtitle">
                View your assigned bookings and manage your trips.
              </p>
            </div>

            <button
              type="button"
              className="refresh-button"
              onClick={() => {
                setLoading(true);
                getBookings();
              }}
            >
              ↻ Refresh Trips
            </button>
          </div>

          <div className="summary-grid">
            <div className="summary-card">
              <div className="summary-label">
                Total Assigned Trips
              </div>
              <div className="summary-number">
                {totalTrips}
              </div>
            </div>

            <div className="summary-card">
              <div className="summary-label">
                Not Started
              </div>
              <div className="summary-number">
                {pendingTrips}
              </div>
            </div>

            <div className="summary-card">
              <div className="summary-label">
                Ongoing
              </div>
              <div className="summary-number">
                {ongoingTrips}
              </div>
            </div>

            <div className="summary-card">
              <div className="summary-label">
                Completed
              </div>
              <div className="summary-number">
                {completedTrips}
              </div>
            </div>
          </div>

          {error && (
            <div className="assigned-error">
              {error}
            </div>
          )}

          <h3 className="section-heading">
            Assigned Booking Details
          </h3>

          {bookings.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">🚘</div>

              <div className="empty-title">
                No Assigned Trips
              </div>

              <p className="empty-description">
                You don't have any bookings assigned to you yet.
                Please check again later.
              </p>
            </div>
          ) : (
            bookings.map((booking) => {
              const status = String(
                booking.trip_status || "not_started"
              ).toLowerCase();

              const rentalType = String(
                booking.rental_type || booking.booking_type || ""
              ).toLowerCase().replace(/[\s-]/g, "_");

              const isWithDriver = rentalType === "with_driver";

              const canStart =
                isWithDriver &&
                booking.booking_status === "confirmed" &&
                status === "not_started";

              const canComplete =
                isWithDriver &&
                status === "ongoing";

              return (
                <div
                  className="trip-card"
                  key={booking.bookingid}
                >
                  <div className="trip-card-header">
                    <div className="trip-number">
                      Booking #{booking.bookingid}
                    </div>

                    <span
                      className={`status-badge ${getStatusClass(status)}`}
                    >
                      {status.replace("_", " ")}
                    </span>
                  </div>

                  <div className="trip-card-body">

                    <div className="trip-section">
                      <div className="trip-section-title">
                        👤 Customer Information
                      </div>

                      <div className="trip-details-grid">
                        <div>
                          <span className="detail-label">Customer Name</span>
                          <span className="detail-value">
                            {booking.customer_name || "-"}
                          </span>
                        </div>

                        <div>
                          <span className="detail-label">Email Address</span>
                          <span className="detail-value">
                            {booking.customer_email || "-"}
                          </span>
                        </div>

                        <div>
                          <span className="detail-label">Phone Number</span>
                          <span className="detail-value">
                            {booking.customer_phone || "-"}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="trip-section">
                      <div className="trip-section-title">
                        🚘 Vehicle Information
                      </div>

                      <div className="trip-details-grid">
                        <div>
                          <span className="detail-label">Car Name</span>
                          <span className="detail-value">
                            {booking.carname || "-"}
                          </span>
                        </div>

                        <div>
                          <span className="detail-label">Brand</span>
                          <span className="detail-value">
                            {booking.brand || "-"}
                          </span>
                        </div>

                        <div>
                          <span className="detail-label">Registration Number</span>
                          <span className="detail-value">
                            {booking.registration_no || "-"}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="trip-section">
                      <div className="trip-section-title">
                        📅 Booking Information
                      </div>

                      <div className="trip-details-grid">
                        <div>
                          <span className="detail-label">Pickup Date</span>
                          <span className="detail-value">
                            {formatDate(booking.pickup_date)}
                          </span>
                        </div>

                        <div>
                          <span className="detail-label">Return Date</span>
                          <span className="detail-value">
                            {formatDate(booking.return_date)}
                          </span>
                        </div>

                        <div>
                          <span className="detail-label">Rental Type</span>
                          <span className="detail-value">
                            {isWithDriver ? "With Driver" : "Self Drive"}
                          </span>
                        </div>

                        <div>
                          <span className="detail-label">Rental Duration</span>
                          <span className="detail-value">
                            {booking.rental_days
                              ? `${booking.rental_days} days`
                              : "-"}
                          </span>
                        </div>

                        <div>
                          <span className="detail-label">Total Amount</span>
                          <span className="amount-value">
                            {formatAmount(booking.total_amount)}
                          </span>
                        </div>

                        <div>
                          <span className="detail-label">Booking Status</span>
                          <span
                            className={`status-badge ${getStatusClass(
                              booking.booking_status
                            )}`}
                          >
                            {booking.booking_status || "-"}
                          </span>
                        </div>
                      </div>
                    </div>

                    {(booking.actual_pickup || booking.actual_return) && (
                      <div className="trip-section">
                        <div className="trip-section-title">
                          🕒 Trip Activity
                        </div>

                        <div className="trip-details-grid">
                          {booking.actual_pickup && (
                            <div>
                              <span className="detail-label">Actual Pickup</span>
                              <span className="detail-value">
                                {formatDate(booking.actual_pickup)}
                              </span>
                            </div>
                          )}

                          {booking.actual_return && (
                            <div>
                              <span className="detail-label">Actual Return</span>
                              <span className="detail-value">
                                {formatDate(booking.actual_return)}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                  </div>

                  <div className="trip-action-area">
                    <p className="trip-action-description">
                      {canStart
                        ? "Your booking is confirmed. You can start this trip."
                        : canComplete
                        ? "The trip is ongoing. Complete it after the customer returns the car."
                        : status === "completed"
                        ? "This trip has been completed."
                        : !isWithDriver
                        ? "This is a Self Drive booking. The customer completes this trip."
                        : booking.booking_status !== "confirmed"
                        ? "Waiting for booking confirmation."
                        : "No action is currently required."}
                    </p>

                    {canStart && (
                      <button
                        type="button"
                        className="start-trip-button"
                        disabled={updating[booking.bookingid]}
                        onClick={() =>
                          updateTripStatus(booking.bookingid, "ongoing")
                        }
                      >
                        {updating[booking.bookingid]
                          ? "Updating..."
                          : "▶ Start Trip"}
                      </button>
                    )}

                    {canComplete && (
                      <button
                        type="button"
                        className="complete-trip-button"
                        disabled={updating[booking.bookingid]}
                        onClick={() =>
                          updateTripStatus(booking.bookingid, "completed")
                        }
                      >
                        {updating[booking.bookingid]
                          ? "Updating..."
                          : "✓ Trip Completed"}
                      </button>
                    )}

                    {status === "completed" && (
                      <span className="status-badge status-completed">
                        ✓ Trip Completed
                      </span>
                    )}
                  </div>
                </div>
              );
            })
          )}

        </div>
      </div>
    </>
  );
}

export default AssignedBookings;
