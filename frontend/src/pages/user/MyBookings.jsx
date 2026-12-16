import React, { useCallback, useEffect, useState } from "react";
import axios from "axios";
import { Link, useNavigate } from "react-router-dom";
import { FaCalendarAlt, FaDownload } from "react-icons/fa";
import CarImage from "../../components/CarImage";
import {
  formatDateTime,
  nowISTInput,
  toInputValue,
  money
} from "../../utils/datetime";

const API_URL = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

function MyBookings() {
  const navigate = useNavigate();

  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busyId, setBusyId] = useState(null);

  const fetchBookings = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const res = await axios.get(`${API_URL}/user/bookings`, {
        withCredentials: true
      });

      const list = Array.isArray(res.data?.bookings) ? res.data.bookings : [];

      // Active bookings only; finished ones are in Booking History.
      setBookings(
        list.filter((b) => ["pending", "confirmed"].includes(b.booking_status))
      );
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load your bookings.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  const run = async (bookingid, request, successFallback) => {
    try {
      setBusyId(bookingid);
      setError("");
      setMessage("");

      const res = await request();

      setMessage(res.data?.message || successFallback);
      await fetchBookings();
    } catch (err) {
      setError(err.response?.data?.message || "Action failed. Please try again.");
    } finally {
      setBusyId(null);
    }
  };

  const handleComplete = (booking) => {
    if (
      !window.confirm(
        "Mark this Self-Drive booking as completed? Do this only after you have returned the car."
      )
    ) {
      return;
    }

    run(
      booking.bookingid,
      () =>
        axios.put(
          `${API_URL}/user/booking/${booking.bookingid}/complete`,
          {},
          { withCredentials: true }
        ),
      "Booking completed."
    );
  };

  const handleCancel = (booking) => {
    if (!window.confirm("Cancel this booking?")) return;

    run(
      booking.bookingid,
      () =>
        axios.put(
          `${API_URL}/user/booking/cancel/${booking.bookingid}`,
          {},
          { withCredentials: true }
        ),
      "Booking cancelled."
    );
  };

  const handlePay = (booking) => {
    navigate("/user/payment", {
      state: {
        bookingid: booking.bookingid,
        rental_days: booking.rental_days,
        car_amount: booking.car_amount,
        driver_amount: booking.driver_amount,
        total_amount: booking.total_amount,
        carname: booking.carname,
        carimage: booking.carimage
      }
    });
  };

  const downloadInvoice = async (booking) => {
    try {
      setBusyId(booking.bookingid);

      const res = await axios.get(
        `${API_URL}/user/invoice/${booking.bookingid}`,
        { withCredentials: true, responseType: "blob" }
      );

      const url = window.URL.createObjectURL(
        new Blob([res.data], { type: "application/pdf" })
      );
      const link = document.createElement("a");
      link.href = url;
      link.download = `DriveEasy_Invoice_${booking.bookingid}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      setError("Unable to download the invoice. Please try again.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="mb-page">
      <div className="mb-top">
        <Link to="/user/dashboard">← Back to User Dashboard</Link>
        <Link to="/user/booking-history">Booking History</Link>
      </div>

      <div className="mb-heading">
        <h1>My Bookings</h1>
        <p>Your current bookings. All times are Indian Standard Time (IST).</p>
      </div>

      {message && <div className="mb-alert ok">{message}</div>}
      {error && <div className="mb-alert bad">{error}</div>}

      {loading ? (
        <div className="mb-empty">Loading your bookings...</div>
      ) : bookings.length === 0 ? (
        <div className="mb-empty">
          <h2>No active bookings</h2>
          <p>Book a car and it will appear here.</p>
          <Link to="/user/cars">Browse Cars</Link>
        </div>
      ) : (
        <div className="mb-list">
          {bookings.map((b) => {
            const paid = b.payment_status === "success";
            const started =
              b.trip_status === "ongoing" || b.trip_status === "completed";
            const pickupReached = toInputValue(b.pickup_date) <= nowISTInput();
            const canUpdate =
              !started &&
              (b.booking_status === "pending" || !pickupReached);
            const busy = busyId === b.bookingid;

            return (
              <div className="mb-card" key={b.bookingid}>
                <div className="mb-card-head">
                  <div className="mb-car">
                    <CarImage image={b.carimage} alt={b.carname} className="mb-img" />
                    <div>
                      <h2>{b.carname}</h2>
                      <p>{b.brand} {b.model || ""}</p>
                      <small>Booking ID: {b.bookingid}</small>
                    </div>
                  </div>
                  <span className={`mb-status ${b.booking_status}`}>
                    {b.booking_status}
                  </span>
                </div>

                <div className="mb-grid">
                  <div>
                    <FaCalendarAlt />
                    <span><strong>Pickup</strong>{formatDateTime(b.pickup_date)}</span>
                  </div>
                  <div>
                    <FaCalendarAlt />
                    <span><strong>Return</strong>{formatDateTime(b.return_date)}</span>
                  </div>
                  <div>
                    <span>
                      <strong>Rental Type</strong>
                      {b.rental_type === "with_driver" ? "With Driver" : "Self-Drive"}
                    </span>
                  </div>
                  <div>
                    <span><strong>Pickup Location</strong>{b.pickup_location}</span>
                  </div>
                  {b.rental_type === "self_drive" && (
                    <div>
                      <span>
                        <strong>License Number</strong>
                        {b.self_drive_license_no || "Not provided"}
                      </span>
                    </div>
                  )}
                  <div>
                    <span>
                      <strong>Payment</strong>
                      {paid ? "Paid" : b.payment_status || "Not paid"}
                    </span>
                  </div>
                </div>

                <div className="mb-foot">
                  <strong className="mb-amount">{money(b.total_amount)}</strong>

                  <div className="mb-actions">
                    <Link to={`/user/booking/${b.bookingid}`} className="mb-btn light">
                      View Details
                    </Link>

                    {b.booking_status === "pending" && (
                      <button className="mb-btn green" disabled={busy} onClick={() => handlePay(b)}>
                        Pay Now
                      </button>
                    )}

                    {canUpdate && (
                      <Link to={`/user/booking/${b.bookingid}/edit`} className="mb-btn blue">
                        Update
                      </Link>
                    )}

                    {!paid && (
                      <button className="mb-btn red" disabled={busy} onClick={() => handleCancel(b)}>
                        Cancel
                      </button>
                    )}

                    {b.rental_type === "self_drive" && b.booking_status === "confirmed" && (
                      <button
                        className="mb-btn orange"
                        disabled={busy || !pickupReached}
                        title={
                          pickupReached
                            ? "Press after you have returned the car"
                            : "Available after the pickup time"
                        }
                        onClick={() => handleComplete(b)}
                      >
                        Completed
                      </button>
                    )}

                    {paid && (
                      <button className="mb-btn light" disabled={busy} onClick={() => downloadInvoice(b)}>
                        <FaDownload /> Invoice
                      </button>
                    )}
                  </div>
                </div>

                {b.rental_type === "with_driver" && (
                  <p className="mb-note">
                    Driver: {b.driver_name || "will be assigned by the administrator after payment"}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}

      <style>{`
        .mb-page { min-height: 85vh; padding: 35px 6%; background: #F2F4F7; }
        .mb-top { display: flex; flex-wrap: wrap; gap: 20px; margin-bottom: 22px; }
        .mb-top a { color: #3674A5; font-weight: bold; text-decoration: none; }
        .mb-heading { text-align: center; margin-bottom: 26px; }
        .mb-heading h1 { color: #3674A5; margin-bottom: 6px; }
        .mb-heading p { color: #444; }
        .mb-alert { max-width: 1000px; margin: 0 auto 16px; padding: 12px 16px; border-radius: 6px; }
        .mb-alert.ok { background: #E6F4EC; color: #1d6b45; }
        .mb-alert.bad { background: #FDECEA; color: #b3261e; }
        .mb-empty { max-width: 600px; margin: 40px auto; text-align: center; background: #fff; padding: 35px; border-radius: 8px; }
        .mb-empty a { color: #4C9A78; font-weight: bold; }
        .mb-list { max-width: 1000px; margin: auto; display: flex; flex-direction: column; gap: 20px; }
        .mb-card { background: #fff; padding: 22px; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,.06); }
        .mb-card-head { display: flex; justify-content: space-between; align-items: center; gap: 15px; padding-bottom: 15px; border-bottom: 1px solid #eee; }
        .mb-car { display: flex; align-items: center; gap: 15px; }
        .mb-img { width: 120px; height: 80px; object-fit: cover; border-radius: 6px; }
        .mb-car h2 { color: #3674A5; margin: 0 0 4px; font-size: 20px; }
        .mb-car p { margin: 0 0 4px; color: #666; }
        .mb-car small { color: #888; }
        .mb-status { text-transform: capitalize; padding: 6px 14px; border-radius: 20px; font-size: 13px; font-weight: bold; }
        .mb-status.pending { background: #FEF3C7; color: #92400E; }
        .mb-status.confirmed { background: #DBEAFE; color: #1D4ED8; }
        .mb-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 16px; padding: 18px 0; }
        .mb-grid > div { display: flex; gap: 10px; align-items: flex-start; color: #E69A55; }
        .mb-grid span { color: #444; display: flex; flex-direction: column; font-size: 14px; }
        .mb-grid strong { color: #777; font-size: 12px; margin-bottom: 3px; }
        .mb-foot { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 14px; border-top: 1px solid #eee; padding-top: 16px; }
        .mb-amount { color: #4C9A78; font-size: 22px; }
        .mb-actions { display: flex; flex-wrap: wrap; gap: 8px; }
        .mb-btn { display: inline-flex; align-items: center; gap: 6px; padding: 9px 15px; border: none; border-radius: 5px; font-weight: bold; font-size: 14px; cursor: pointer; text-decoration: none; color: #fff; }
        .mb-btn:disabled { opacity: .5; cursor: not-allowed; }
        .mb-btn.light { background: #EAF0F6; color: #3674A5; }
        .mb-btn.green { background: #4C9A78; }
        .mb-btn.blue { background: #3674A5; }
        .mb-btn.red { background: #D93025; }
        .mb-btn.orange { background: #E69A55; }
        .mb-note { margin: 12px 0 0; color: #666; font-size: 13px; }
        @media (max-width: 600px) { .mb-card-head { flex-direction: column; align-items: flex-start; } }
      `}</style>
    </div>
  );
}

export default MyBookings;
