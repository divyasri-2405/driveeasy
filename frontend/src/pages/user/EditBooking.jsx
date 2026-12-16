import React, { useEffect, useState } from "react";
import axios from "axios";
import { Link, useNavigate, useParams } from "react-router-dom";
import { FaCalendarAlt } from "react-icons/fa";
import CarImage from "../../components/CarImage";
import {
  nowISTInput,
  rentalDays,
  toInputValue,
  formatDateTime,
  money
} from "../../utils/datetime";

const API_URL = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

function EditBooking() {
  const { bookingid } = useParams();
  const navigate = useNavigate();

  const [booking, setBooking] = useState(null);
  const [profile, setProfile] = useState({ name: "", phone: "", address: "" });

  const [customerName, setCustomerName] = useState("");
  const [rentalType, setRentalType] = useState("self_drive");
  const [licenseNo, setLicenseNo] = useState("");
  const [pickupDate, setPickupDate] = useState("");
  const [returnDate, setReturnDate] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);

        const [bookingRes, profileRes] = await Promise.all([
          axios.get(`${API_URL}/user/booking/${bookingid}`, { withCredentials: true }),
          axios.get(`${API_URL}/user/profile`, { withCredentials: true })
        ]);

        const data = bookingRes.data.booking;
        setBooking(data);
        setRentalType(data.rental_type);
        setLicenseNo(data.self_drive_license_no || "");
        setPickupDate(toInputValue(data.pickup_date));
        setReturnDate(toInputValue(data.return_date));

        const me = profileRes.data.profile || {};
        setProfile({ name: me.name || "", phone: me.phone || "", address: me.address || "" });
        setCustomerName(me.name || data.customer_name || "");
      } catch (err) {
        setError(err.response?.data?.message || "Unable to load this booking.");
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [bookingid]);

  const days =
    pickupDate && returnDate && returnDate > pickupDate
      ? rentalDays(pickupDate, returnDate)
      : 0;

  const carPrice = Number(booking?.price_per_day || 0);
  const driverCharge =
    rentalType === "with_driver" ? Number(booking?.driver_charge || 0) : 0;
  const carAmount = carPrice * days;
  const driverAmount = driverCharge * days;
  const totalAmount = carAmount + driverAmount;

  const paid = booking?.payment_status === "success";

  const handleSave = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (saving) return;

    if (!pickupDate || !returnDate) {
      setError("Please select pickup and return dates and times.");
      return;
    }

    if (returnDate <= pickupDate) {
      setError("Return date and time must be after pickup date and time.");
      return;
    }

    if (
      pickupDate !== toInputValue(booking.pickup_date) &&
      pickupDate < nowISTInput()
    ) {
      setError("Pickup date and time cannot be in the past (Indian time).");
      return;
    }

    const cleanLicense = licenseNo.trim().replace(/\s+/g, " ");

    if (rentalType === "self_drive") {
      if (!cleanLicense) {
        setError("Please enter your driving license number for Self-Drive.");
        return;
      }

      if (!/^[A-Za-z0-9][A-Za-z0-9 \-/]{6,24}$/.test(cleanLicense)) {
        setError(
          "Please enter a valid driving license number (7-25 letters, numbers, spaces or hyphens)."
        );
        return;
      }
    }

    if (!customerName.trim()) {
      setError("Customer name cannot be empty.");
      return;
    }

    try {
      setSaving(true);

      if (customerName.trim() !== profile.name) {
        await axios.put(
          `${API_URL}/user/profile`,
          { ...profile, name: customerName.trim() },
          { withCredentials: true }
        );

        const stored = JSON.parse(localStorage.getItem("user") || "null");
        if (stored) {
          localStorage.setItem(
            "user",
            JSON.stringify({ ...stored, name: customerName.trim() })
          );
        }
      }

      const res = await axios.put(
        `${API_URL}/user/booking/${bookingid}/update`,
        {
          rental_type: rentalType,
          pickup_datetime: pickupDate,
          return_datetime: returnDate,
          pickup_location: booking.pickup_location,
          self_drive_license_no: rentalType === "self_drive" ? cleanLicense : null
        },
        { withCredentials: true }
      );

      setSuccess(res.data.message || "Booking updated successfully.");

      setTimeout(() => {
        if (res.data.needs_payment) {
          navigate("/user/payment", {
            state: {
              bookingid: Number(bookingid),
              rental_days: res.data.rental_days,
              car_amount: res.data.car_amount,
              driver_amount: res.data.driver_amount,
              total_amount: res.data.total_amount,
              carname: booking.carname,
              carimage: booking.carimage
            }
          });
        } else {
          navigate(`/user/booking/${bookingid}`);
        }
      }, 1200);
    } catch (err) {
      setError(
        err.response?.data?.message || err.message || "Unable to update booking."
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="booking-message">Loading booking...</div>;
  }

  if (!booking) {
    return (
      <div className="booking-message">
        <h3>{error || "Booking not found."}</h3>
        <Link to="/user/bookings">Back to My Bookings</Link>
      </div>
    );
  }

  const editable = ["pending", "confirmed"].includes(booking.booking_status) &&
    !["ongoing", "completed"].includes(booking.trip_status);

  return (
    <div className="booking-page">
      <div className="booking-top-actions">
        <Link to="/user/bookings">← Back to My Bookings</Link>
        <Link to={`/user/booking/${bookingid}`}>View Details</Link>
      </div>

      <div className="booking-heading">
        <h1>Update Booking #{booking.bookingid}</h1>
        <p>Change your dates, rental type, license number or name.</p>
      </div>

      <div className="booking-container">
        <div className="booking-car">
          <CarImage image={booking.carimage} alt={booking.carname} className="booking-car-image" />
          <h2>{booking.carname}</h2>
          <p>{booking.brand} {booking.model || ""}</p>

          <div className="booking-car-info">
            <p><strong>Status:</strong> {booking.booking_status}</p>
            <p><strong>Payment:</strong> {paid ? "Paid" : "Not paid"}</p>
            <p><strong>Current pickup:</strong> {formatDateTime(booking.pickup_date)}</p>
            <p><strong>Current return:</strong> {formatDateTime(booking.return_date)}</p>
          </div>
        </div>

        <div className="booking-form-container">
          <h2>Edit Details</h2>

          {!editable && (
            <p className="booking-error">
              This booking can no longer be updated ({booking.booking_status}).
            </p>
          )}

          <form onSubmit={handleSave}>
            <fieldset disabled={!editable} style={{ border: 0, padding: 0, margin: 0 }}>
              <label>Customer Name</label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                maxLength={50}
                required
              />

              <label>Rental Type</label>
              <select
                value={rentalType}
                onChange={(e) => setRentalType(e.target.value)}
                className="edit-select"
              >
                <option value="self_drive">Self-Drive</option>
                <option value="with_driver">With Driver</option>
              </select>

              {rentalType === "self_drive" ? (
                <>
                  <label>Your Driving License Number</label>
                  <input
                    type="text"
                    value={licenseNo}
                    onChange={(e) => setLicenseNo(e.target.value)}
                    placeholder="e.g. AP37 20190012345"
                    required
                  />
                  <small className="booking-hint">
                    Required for Self-Drive. You can change it any time before pickup.
                  </small>
                </>
              ) : (
                <small className="booking-hint" style={{ margin: "-6px 0 18px" }}>
                  With Driver: the license number is not needed and will be removed
                  {booking.self_drive_license_no ? ` (currently ${booking.self_drive_license_no})` : ""}.
                  The administrator assigns the driver.
                </small>
              )}

              <label>Pickup Location</label>
              <input type="text" value={booking.pickup_location || ""} readOnly />

              <label><FaCalendarAlt /> Pickup Date and Time (IST)</label>
              <input
                type="datetime-local"
                value={pickupDate}
                onChange={(e) => setPickupDate(e.target.value)}
                required
              />

              <label><FaCalendarAlt /> Return Date and Time (IST)</label>
              <input
                type="datetime-local"
                value={returnDate}
                min={pickupDate || undefined}
                onChange={(e) => setReturnDate(e.target.value)}
                required
              />

              <div className="booking-summary">
                <h3>Updated Cost Summary</h3>
                <div><span>Pickup → Return</span>
                  <strong>
                    {pickupDate && returnDate && returnDate > pickupDate
                      ? `${formatDateTime(pickupDate)} → ${formatDateTime(returnDate)}`
                      : "-"}
                  </strong>
                </div>
                <div><span>Rental Duration</span><strong>{days} Day(s)</strong></div>
                <div><span>Car Rental Amount</span><strong>{money(carAmount)}</strong></div>
                {rentalType === "with_driver" && (
                  <div><span>Driver Amount</span><strong>{money(driverAmount)}</strong></div>
                )}
                <div className="booking-total">
                  <span>Total Amount</span><strong>{money(totalAmount)}</strong>
                </div>
                {paid && (
                  <p style={{ fontSize: 12, color: "#8a5a00", marginTop: 8 }}>
                    This booking is already paid ({money(booking.total_amount)}). Changes
                    that alter the price are not allowed.
                  </p>
                )}
              </div>

              {error && <p className="booking-error">{error}</p>}
              {success && <p style={{ color: "#2e7d5b", fontWeight: "bold" }}>{success}</p>}

              <button type="submit" disabled={saving || !editable}>
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </fieldset>
          </form>
        </div>
      </div>

      <style>{`
        .booking-page {
          min-height: 85vh;
          padding: 35px 6%;
          background-color: #F2F4F7;
        }

        .booking-top-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 20px;
          margin-bottom: 22px;
        }

        .booking-top-actions a {
          color: #3674A5;
          font-weight: bold;
          text-decoration: none;
        }

        .booking-top-actions a:hover {
          text-decoration: underline;
        }

        .booking-heading {
          text-align: center;
          margin-bottom: 30px;
        }

        .booking-heading h1 {
          color: #3674A5;
          margin-bottom: 8px;
        }

        .booking-heading p {
          color: #444444;
        }

        .booking-container {
          display: grid;
          grid-template-columns: 0.8fr 1.2fr;
          gap: 25px;
          max-width: 1050px;
          margin: auto;
        }

        .booking-car,
        .booking-form-container {
          background-color: #FFFFFF;
          padding: 28px;
          border-radius: 8px;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
        }

        .booking-car {
          text-align: center;
          height: fit-content;
        }

        .booking-car-image {
          width: 100%;
          height: 190px;
          border-radius: 7px;
          margin-bottom: 18px;
          object-fit: cover;
        }

        .booking-car h2 {
          color: #3674A5;
        }

        .booking-car > p {
          color: #777777;
          margin-bottom: 22px;
        }

        .booking-car-info {
          text-align: left;
          border-top: 1px solid #EEEEEE;
          padding-top: 15px;
        }

        .booking-car-info p {
          margin-bottom: 12px;
          color: #444444;
        }

        .booking-form-container h2 {
          color: #3674A5;
          margin-bottom: 22px;
        }

        .booking-form-container label {
          display: block;
          color: #444444;
          font-weight: bold;
          margin-bottom: 8px;
        }

        .booking-form-container label svg {
          color: #E69A55;
          margin-right: 6px;
        }

        .booking-form-container input {
          width: 100%;
          padding: 11px;
          border: 1px solid #CCCCCC;
          border-radius: 5px;
          margin-bottom: 20px;
          outline: none;
          box-sizing: border-box;
        }

        .booking-form-container input:focus {
          border-color: #3674A5;
        }

        .booking-summary {
          background-color: #F2F4F7;
          padding: 18px;
          border-radius: 6px;
          margin: 5px 0 20px;
        }

        .booking-summary h3 {
          color: #3674A5;
          font-size: 19px;
          margin-bottom: 15px;
        }

        .booking-summary div {
          display: flex;
          justify-content: space-between;
          gap: 10px;
          margin-bottom: 12px;
          color: #444444;
        }

        .booking-total {
          border-top: 1px solid #CCCCCC;
          padding-top: 14px;
          margin-top: 12px;
          font-size: 18px;
        }

        .booking-total strong {
          color: #4C9A78;
        }

        .booking-form-container form button {
          width: 100%;
          padding: 12px;
          background-color: #4C9A78;
          color: #FFFFFF;
          border: none;
          border-radius: 5px;
          font-weight: bold;
          font-size: 16px;
          cursor: pointer;
        }

        .booking-form-container form button:hover {
          background-color: #3D8062;
        }

        .booking-form-container form button:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .booking-hint {
          display: block;
          margin: -14px 0 18px;
          color: #777777;
          font-size: 12px;
        }

        .booking-form-container input[readonly] {
          background: #F2F4F7;
          color: #555555;
        }

        .booking-rules {
          background: #FFF8EC;
          border: 1px solid #F2D9AE;
          border-radius: 6px;
          padding: 12px 16px;
          margin-bottom: 16px;
          font-size: 13px;
          color: #6b4a14;
        }

        .booking-rules ul {
          margin: 6px 0 0;
          padding-left: 18px;
        }

        .booking-error {
          color: #D93025;
          margin-bottom: 12px;
        }

        .booking-message {
          min-height: 70vh;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 12px;
          background-color: #F2F4F7;
        }

        .booking-message h3 {
          color: #3674A5;
        }

        .booking-message a {
          color: #4C9A78;
          font-weight: bold;
        }

        @media (max-width: 750px) {
          .booking-container {
            grid-template-columns: 1fr;
          }
        }

        @media (max-width: 500px) {
          .booking-page {
            padding: 25px 4%;
          }

          .booking-car,
          .booking-form-container {
            padding: 20px;
          }
        }
      
        .edit-select {
          width: 100%;
          padding: 11px;
          border: 1px solid #CCCCCC;
          border-radius: 5px;
          margin-bottom: 20px;
          box-sizing: border-box;
          background: #fff;
        }
      `}</style>
    </div>
  );
}

export default EditBooking;
