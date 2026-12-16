
import React, { useEffect, useState } from "react";
import axios from "axios";
import { Link, useLocation, useParams } from "react-router-dom";
import { formatDateTime, nowISTInput, toInputValue } from "../../utils/datetime";
import { FaDownload, FaRupeeSign } from "react-icons/fa";
import CarImage from "../../components/CarImage";

const API_URL = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

function BookingDetails() {
  const { bookingid } = useParams();
  const location = useLocation();

  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [downloading, setDownloading] = useState(false);

  const backPath =
    location.state?.from === "/user/booking-history"
      ? "/user/booking-history"
      : "/user/bookings";

  const [actionMessage, setActionMessage] = useState("");
  const [acting, setActing] = useState(false);

  useEffect(() => {
    const getBookingDetails = async () => {
      try {
        setLoading(true);
        setError("");

        const res = await axios.get(
          `${API_URL}/user/booking/${bookingid}`,
          { withCredentials: true }
        );

        // Supports both a direct object and common wrapped responses.
        const data =
          res.data?.booking ||
          res.data?.data?.booking ||
          res.data?.data ||
          res.data;

        if (!data || typeof data !== "object") {
          throw new Error("Invalid booking details received.");
        }

        setBooking(data);
      } catch (err) {
        setError(
          err.response?.data?.message ||
          err.message ||
          "Unable to load booking details."
        );
      } finally {
        setLoading(false);
      }
    };

    getBookingDetails();
  }, [bookingid]);

  // Server times are Indian time text - show them exactly as stored.
  const formatDate = (value) => formatDateTime(value);

  const money = (value) =>
    `₹${Number(value || 0).toLocaleString("en-IN")}`;

  const display = (value) =>
    value === null || value === undefined || value === ""
      ? "Not available"
      : value;

  const titleCase = (value) =>
    String(value || "Not available")
      .replaceAll("_", " ")
      .replace(/\b\w/g, (letter) => letter.toUpperCase());

  const reloadBooking = async () => {
    const res = await axios.get(`${API_URL}/user/booking/${bookingid}`, {
      withCredentials: true
    });
    setBooking(res.data?.booking || null);
  };

  const runAction = async (request, confirmText) => {
    if (confirmText && !window.confirm(confirmText)) return;

    try {
      setActing(true);
      setError("");
      setActionMessage("");

      const res = await request();
      setActionMessage(res.data?.message || "Done.");
      await reloadBooking();
    } catch (err) {
      setError(err.response?.data?.message || "Action failed. Please try again.");
    } finally {
      setActing(false);
    }
  };

  const downloadInvoice = async () => {
    try {
      setDownloading(true);
      setError("");

      const res = await axios.get(
        `${API_URL}/user/invoice/${bookingid}`,
        {
          withCredentials: true,
          responseType: "blob"
        }
      );

      const fileURL = window.URL.createObjectURL(
        new Blob([res.data], { type: "application/pdf" })
      );

      const link = document.createElement("a");
      link.href = fileURL;
      link.download = `DriveEasy_Invoice_${bookingid}.pdf`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(fileURL);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to download invoice. Please try again."
      );
    } finally {
      setDownloading(false);
    }
  };

  if (loading) {
    return (
      <div className="details-message">
        Loading booking details...
      </div>
    );
  }

  if (error && !booking) {
    return (
      <div className="details-message">
        <h3>{error}</h3>
        <Link to={backPath}>Back</Link>
        <Link to="/user/dashboard">Back to User Dashboard</Link>
      </div>
    );
  }

  if (!booking) return null;

  const payment = booking.payment || {};
  const driver = booking.driver || {};
  const customer = booking.customer || booking.user || {};

  const paymentStatus =
    booking.payment_status ||
    payment.payment_status ||
    payment.status ||
    "Not Paid";

  const paymentId =
    booking.razorpay_payment_id ||
    payment.razorpay_payment_id;

  const paid = String(paymentStatus).toLowerCase() === "success";

  const carName =
    booking.carname ||
    booking.car_name ||
    booking.car?.carname ||
    booking.car?.name;

  const carImage =
    booking.carimage ||
    booking.car_image ||
    booking.car?.carimage ||
    booking.car?.image;

  const driverName =
    booking.driver_name ||
    driver.driver_name ||
    driver.name;

  const hasDriver =
    booking.rental_type === "with_driver" ||
    booking.driverid ||
    driverName;

  return (
    <div className="details-page">
      <div className="details-top-actions">
        <Link to="/user/dashboard">← Back to User Dashboard</Link>
        <Link to={backPath}>
          {backPath === "/user/booking-history"
            ? "← Back to Booking History"
            : "← Back to My Bookings"}
        </Link>
      </div>

      <div className="details-heading">
        <h1>Complete Booking Details</h1>
        <p>All information about your DriveEasy car rental.</p>
      </div>

      <div className="details-container">
        <div className="details-header">
          <div>
            <h2>{display(carName)}</h2>
            <p>{display(booking.brand || booking.car?.brand)}</p>
            <p>Booking ID: {display(booking.bookingid || booking.booking_id)}</p>
          </div>

          <span className={`status ${String(booking.booking_status || "").toLowerCase()}`}>
            {titleCase(booking.booking_status)}
          </span>
        </div>

        {carImage ? (
          <CarImage
            image={carImage}
            alt={carName || "Booked car"}
            className="details-car-image"
          />
        ) : (
          <div className="no-car-image">Car image not available</div>
        )}

        <section className="details-section">
          <h3>Customer Information</h3>
          <div className="details-grid">
            <div>
              <strong>Customer Name</strong>
              <span>{display(
                booking.customer_name ||
                customer.name ||
                customer.customer_name ||
                booking.username
              )}</span>
            </div>
            <div>
              <strong>Email</strong>
              <span>{display(
                booking.customer_email ||
                customer.email ||
                customer.customer_email
              )}</span>
            </div>
            <div>
              <strong>Phone</strong>
              <span>{display(
                booking.customer_phone ||
                customer.phone ||
                customer.customer_phone
              )}</span>
            </div>
          </div>
        </section>

        <section className="details-section">
          <h3>Car Information</h3>
          <div className="details-grid">
            <div>
              <strong>Car Name</strong>
              <span>{display(carName)}</span>
            </div>
            <div>
              <strong>Brand</strong>
              <span>{display(booking.brand || booking.car?.brand)}</span>
            </div>
            <div>
              <strong>Model</strong>
              <span>{display(booking.model || booking.car?.model)}</span>
            </div>
            <div>
              <strong>Car ID</strong>
              <span>{display(booking.carid || booking.car_id)}</span>
            </div>
          </div>
        </section>

        <section className="details-section">
          <h3>Rental Information</h3>
          <div className="details-grid">
            <div>
              <strong>Booking ID</strong>
              <span>{display(booking.bookingid || booking.booking_id)}</span>
            </div>
            <div>
              <strong>Rental Type</strong>
              <span>{booking.rental_type === "with_driver"
                ? "With Driver"
                : "Self-Drive"}</span>
            </div>
            <div>
              <strong>Pickup Location</strong>
              <span>{display(booking.pickup_location)}</span>
            </div>
            {booking.rental_type === "self_drive" && (
              <div>
                <strong>Self-Drive License Number</strong>
                <span>{display(booking.self_drive_license_no)}</span>
              </div>
            )}
            <div>
              <strong>Pickup Date</strong>
              <span>{formatDate(booking.pickup_date)}</span>
            </div>
            <div>
              <strong>Return Date</strong>
              <span>{formatDate(booking.return_date)}</span>
            </div>
            <div>
              <strong>Rental Duration</strong>
              <span>{display(booking.rental_days)} Day(s)</span>
            </div>
            <div>
              <strong>Booking Status</strong>
              <span>{titleCase(booking.booking_status)}</span>
            </div>
            {booking.actual_pickup && (
              <div>
                <strong>Trip Started</strong>
                <span>{formatDate(booking.actual_pickup)}</span>
              </div>
            )}
            {booking.actual_return && (
              <div>
                <strong>Actual Return</strong>
                <span>{formatDate(booking.actual_return)}</span>
              </div>
            )}
            {booking.booking_status === "completed" &&
              Number(booking.late_penalty || 0) === 0 && (
                <div>
                  <strong>Late Return Penalty</strong>
                  <span>None - returned on time</span>
                </div>
            )}
            {Number(booking.late_penalty || 0) > 0 && (
              <div>
                <strong>Late Return Penalty ({booking.late_days} day(s))</strong>
                <span>₹{Number(booking.late_penalty).toLocaleString("en-IN")}</span>
              </div>
            )}
          </div>
        </section>

        {hasDriver && (
          <section className="details-section">
            <h3>Driver Information</h3>
            <div className="details-grid">
              <div>
                <strong>Driver Name</strong>
                <span>{display(driverName)}</span>
              </div>
              <div>
                <strong>Driver Phone</strong>
                <span>{display(
                  booking.driver_phone ||
                  driver.phone ||
                  driver.driver_phone
                )}</span>
              </div>
              <div>
                <strong>Driver Email</strong>
                <span>{display(
                  booking.driver_email ||
                  driver.email ||
                  driver.driver_email
                )}</span>
              </div>
              <div>
                <strong>Driver ID</strong>
                <span>{display(booking.driverid || driver.driverid)}</span>
              </div>
            </div>
          </section>
        )}

        <section className="details-section">
          <h3>Payment Information</h3>
          <div className="details-grid">
            <div>
              <strong>Car Rental Amount</strong>
              <span>{money(booking.car_amount)}</span>
            </div>
            <div>
              <strong>Driver Amount</strong>
              <span>{money(booking.driver_amount)}</span>
            </div>
            <div>
              <strong>Total Amount</strong>
              <span className="total">{money(booking.total_amount)}</span>
            </div>
            <div>
              <strong>Payment Status</strong>
              <span className={paid ? "paid" : "unpaid"}>
                {titleCase(paymentStatus)}
              </span>
            </div>
            <div>
              <strong>Payment Method</strong>
              <span>{display(
                booking.payment_method ||
                payment.payment_method ||
                "Razorpay"
              )}</span>
            </div>
            <div>
              <strong>Payment ID</strong>
              <span>{display(paymentId)}</span>
            </div>
            <div>
              <strong>Razorpay Order ID</strong>
              <span>{display(
                booking.razorpay_order_id ||
                payment.razorpay_order_id
              )}</span>
            </div>
          </div>
        </section>

        {error && <p className="details-error">{error}</p>}
        {actionMessage && (
          <p style={{ color: "#2e7d5b", fontWeight: "bold" }}>{actionMessage}</p>
        )}

        <div className="details-actions">
          {["pending", "confirmed"].includes(booking.booking_status) &&
            !["ongoing", "completed"].includes(booking.trip_status) &&
            (booking.booking_status === "pending" ||
              toInputValue(booking.pickup_date) > nowISTInput()) && (
              <Link to={`/user/booking/${bookingid}/edit`} className="back-button">
                Update Booking
              </Link>
          )}

          {booking.rental_type === "self_drive" &&
            booking.booking_status === "confirmed" && (
              <button
                className="invoice-button"
                disabled={
                  acting || toInputValue(booking.pickup_date) > nowISTInput()
                }
                title="Press after you have returned the car"
                onClick={() =>
                  runAction(
                    () =>
                      axios.put(
                        `${API_URL}/user/booking/${bookingid}/complete`,
                        {},
                        { withCredentials: true }
                      ),
                    "Mark this Self-Drive booking as completed? Do this only after returning the car."
                  )
                }
              >
                Completed
              </button>
          )}

          {["pending", "confirmed"].includes(booking.booking_status) && !paid && (
            <button
              className="back-button"
              disabled={acting}
              onClick={() =>
                runAction(
                  () =>
                    axios.put(
                      `${API_URL}/user/booking/cancel/${bookingid}`,
                      {},
                      { withCredentials: true }
                    ),
                  "Cancel this booking?"
                )
              }
            >
              Cancel Booking
            </button>
          )}

          {paid && (
            <button
              onClick={downloadInvoice}
              disabled={downloading}
              className="invoice-button"
            >
              <FaDownload />
              {downloading ? "Downloading..." : "Download Invoice"}
            </button>
          )}

          <Link to={backPath} className="back-button">
            Back
          </Link>

          <Link to="/user/dashboard" className="dashboard-button">
            Back to User Dashboard
          </Link>
        </div>
      </div>

      <style>{`
        .details-page {
          min-height: 85vh;
          padding: 35px 6%;
          background: #F2F4F7;
        }
        .details-top-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 20px;
          margin-bottom: 22px;
        }
        .details-top-actions a {
          color: #3674A5;
          font-weight: bold;
          text-decoration: none;
        }
        .details-heading {
          text-align: center;
          margin-bottom: 30px;
        }
        .details-heading h1 { color: #3674A5; }
        .details-heading p { color: #444; }
        .details-container {
          max-width: 950px;
          margin: auto;
          padding: 28px;
          background: white;
          border-radius: 8px;
          box-shadow: 0 2px 8px rgba(0,0,0,.06);
        }
        .details-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 15px;
          padding-bottom: 20px;
          border-bottom: 1px solid #eee;
        }
        .details-header h2 { color: #3674A5; margin-bottom: 6px; }
        .details-header p { color: #777; margin: 4px 0; }
        .status {
          padding: 7px 13px;
          border-radius: 5px;
          color: white;
          text-transform: capitalize;
          white-space: nowrap;
          background: #777;
        }
        .status.confirmed, .status.completed { background: #4C9A78; }
        .status.pending { background: #E69A55; }
        .status.cancelled { background: #D9534F; }
        .details-car-image {
          width: 100%;
          height: 280px;
          margin-top: 20px;
          border-radius: 6px;
          object-fit: cover;
        }
        .no-car-image {
          margin-top: 20px;
          padding: 55px;
          text-align: center;
          background: #F2F4F7;
          color: #777;
          border-radius: 6px;
        }
        .details-section {
          margin-top: 25px;
          padding-bottom: 22px;
          border-bottom: 1px solid #eee;
        }
        .details-section h3 {
          color: #3674A5;
          margin-bottom: 18px;
        }
        .details-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 20px;
        }
        .details-grid > div {
          display: flex;
          flex-direction: column;
          gap: 7px;
          overflow-wrap: anywhere;
          color: #444;
        }
        .details-grid strong { color: #777; font-size: 14px; }
        .details-grid span { font-size: 15px; }
        .total, .paid { color: #4C9A78; font-weight: bold; }
        .unpaid { color: #E69A55; font-weight: bold; }
        .details-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 12px;
          margin-top: 25px;
        }
        .details-actions button, .details-actions a {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          padding: 11px 17px;
          border: none;
          border-radius: 5px;
          color: white;
          text-decoration: none;
          font-size: 14px;
          cursor: pointer;
        }
        .invoice-button, .dashboard-button { background: #4C9A78; }
        .back-button { background: #3674A5; }
        .details-actions button:disabled { opacity: .6; cursor: not-allowed; }
        .details-error { color: #D93025; margin-top: 18px; }
        .details-message {
          min-height: 70vh;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 12px;
          background: #F2F4F7;
          color: #444;
        }
        .details-message a { color: #3674A5; font-weight: bold; }
        @media(max-width: 600px) {
          .details-page { padding: 25px 4%; }
          .details-container { padding: 18px; }
          .details-grid { grid-template-columns: 1fr; gap: 15px; }
          .details-header { align-items: flex-start; }
          .details-actions { flex-direction: column; }
          .details-actions button, .details-actions a { width: 100%; }
        }
      `}</style>
    </div>
  );
}

export default BookingDetails;
