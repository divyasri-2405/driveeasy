
import React, { useState } from "react";
import axios from "axios";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { FaCalendarAlt } from "react-icons/fa";
import CarImage from "../../components/CarImage";
import { nowISTInput, rentalDays, formatDateTime } from "../../utils/datetime";

const API_URL = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

function Booking() {
  const location = useLocation();
  const navigate = useNavigate();

  const car = location.state?.car;
  const selectedRentalType = location.state?.rental_type;

  const [pickupDate, setPickupDate] = useState("");
  const [returnDate, setReturnDate] = useState("");
  const [pickupLocation, setPickupLocation] = useState(car?.location || "");
  const [licenseNo, setLicenseNo] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const rentalType =
    selectedRentalType === "with_driver" ||
    selectedRentalType === "with-driver"
      ? "with_driver"
      : "self_drive";

  // Every started 24 hours counts as one day (same rule as the server).
  const getRentalDays = () => {
    if (!pickupDate || !returnDate) return 0;
    if (returnDate <= pickupDate) return 0;
    return rentalDays(pickupDate, returnDate);
  };

  const days = getRentalDays();

  const carPrice = Number(car?.price_per_day || 0);

  const driverCharge =
    rentalType === "with_driver"
      ? Number(car?.driver_charge || 0)
      : 0;

  const carAmount = carPrice * days;
  const driverAmount = driverCharge * days;
  const totalAmount = carAmount + driverAmount;

  const handleBooking = async (e) => {
    e.preventDefault();
    setError("");

    if (loading) return;

    if (!car || !car.carid) {
      setError("Car information is missing. Please select a car again.");
      return;
    }

    if (!pickupDate || !returnDate) {
      setError("Please select pickup and return dates and times.");
      return;
    }

    if (!pickupLocation.trim()) {
      setError("Pickup location is missing for this car.");
      return;
    }

    // datetime-local values are fixed-format strings, so they can be compared
    // directly. "Now" is always taken in Indian time.
    if (returnDate <= pickupDate) {
      setError("Return date and time must be after pickup date and time.");
      return;
    }

    if (pickupDate < nowISTInput()) {
      setError("Pickup date and time cannot be in the past (Indian time).");
      return;
    }

    const cleanLicense = licenseNo.trim().replace(/\s+/g, " ");

    if (rentalType === "self_drive") {
      if (!cleanLicense) {
        setError("Please enter your driving license number.");
        return;
      }

      if (!/^[A-Za-z0-9][A-Za-z0-9 \-/]{6,24}$/.test(cleanLicense)) {
        setError(
          "Please enter a valid driving license number (7-25 letters, numbers, spaces or hyphens)."
        );
        return;
      }
    }

    const bookingData = {
      carid: car.carid,
      rental_type: rentalType,
      pickup_datetime: pickupDate,
      return_datetime: returnDate,
      pickup_location: pickupLocation.trim(),
      self_drive_license_no:
        rentalType === "self_drive" ? cleanLicense : null
    };

    try {
      setLoading(true);

      const res = await axios.post(
        `${API_URL}/user/bookcar`,
        bookingData,
        {
          withCredentials: true,
          headers: {
            "Content-Type": "application/json"
          }
        }
      );

      if (
        res.data?.status !== "success" ||
        !res.data?.bookingid
      ) {
        throw new Error(
          res.data?.message || "Booking could not be created."
        );
      }

      navigate("/user/payment", {
        state: {
          bookingid: res.data.bookingid,
          rental_days: res.data.total_days || days,
          car_amount: carAmount,
          driver_amount: driverAmount,
          total_amount: res.data.total_amount,
          carname: car.carname,
          carimage: car.carimage
        }
      });

    } catch (err) {
      console.error(
        "Booking creation error:",
        err.response?.data || err.message
      );

      setError(
        err.response?.data?.message ||
        err.message ||
        "Unable to create booking. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  if (!car) {
    return (
      <div className="booking-message">
        <h3>Car information not found.</h3>
        <p>Please select a car before proceeding.</p>
        <Link to="/user/cars">Browse Cars</Link>
        <Link to="/user/dashboard">Back to User Dashboard</Link>
      </div>
    );
  }

  return (
    <div className="booking-page">
      <div className="booking-top-actions">
        <Link to="/user/dashboard">← Back to User Dashboard</Link>
        <Link to="/user/cars">← Back to Available Cars</Link>
      </div>

      <div className="booking-heading">
        <h1>Complete Your Booking</h1>
        <p>Choose your travel dates and review your rental amount.</p>
      </div>

      <div className="booking-container">
        <div className="booking-car">
          <CarImage
            image={car.carimage}
            alt={car.carname || "Car"}
            className="booking-car-image"
          />

          <h2>{car.carname}</h2>
          <p>{car.brand} {car.model || ""}</p>

          <div className="booking-car-info">
            <p>
              <strong>Rental Option:</strong>{" "}
              {rentalType === "with_driver" ? "With Driver" : "Self-Drive"}
            </p>

            <p>
              <strong>Car Price:</strong>{" "}
              ₹{carPrice.toLocaleString("en-IN")} / day
            </p>

            {rentalType === "with_driver" && (
              <p>
                <strong>Driver Charge:</strong>{" "}
                ₹{driverCharge.toLocaleString("en-IN")} / day
              </p>
            )}
          </div>
        </div>

        <div className="booking-form-container">
          <h2>Rental Details</h2>

          <form onSubmit={handleBooking}>
            <label>Pickup Location</label>
            <input
              type="text"
              value={pickupLocation}
              readOnly
              title="This car is available for pickup only at this location"
            />
            <small className="booking-hint">
              This car can be picked up only at its available location.
            </small>

            {rentalType === "self_drive" && (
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
                  Required for Self-Drive. You must also press "Completed"
                  after you return the car.
                </small>
              </>
            )}

            <label>
              <FaCalendarAlt /> Pickup Date and Time (IST)
            </label>

            <input
              type="datetime-local"
              value={pickupDate}
              min={nowISTInput()}
              onChange={(e) => setPickupDate(e.target.value)}
              required
            />

            <label>
              <FaCalendarAlt /> Return Date and Time (IST)
            </label>

            <input
              type="datetime-local"
              value={returnDate}
              min={pickupDate || undefined}
              onChange={(e) => setReturnDate(e.target.value)}
              required
            />

            <div className="booking-rules">
              <strong>Booking rules</strong>
              <ul>
                <li>Up to 2 cars per calendar month; the same car only once a month.</li>
                <li>Returning on or before the return time has no penalty. Late returns are charged a penalty.</li>
                <li>All times are Indian Standard Time (IST).</li>
              </ul>
            </div>

            <div className="booking-summary">
              <h3>Rental Cost Summary</h3>
              {pickupDate && returnDate && returnDate > pickupDate && (
                <div>
                  <span>Pickup → Return</span>
                  <strong>
                    {formatDateTime(pickupDate)} → {formatDateTime(returnDate)}
                  </strong>
                </div>
              )}

              <div>
                <span>Rental Duration</span>
                <strong>{days} Day(s)</strong>
              </div>

              <div>
                <span>Car Rental Amount</span>
                <strong>
                  ₹{carAmount.toLocaleString("en-IN")}
                </strong>
              </div>

              {rentalType === "with_driver" && (
                <div>
                  <span>Driver Amount</span>
                  <strong>
                    ₹{driverAmount.toLocaleString("en-IN")}
                  </strong>
                </div>
              )}

              <div className="booking-total">
                <span>Total Amount</span>
                <strong>
                  ₹{totalAmount.toLocaleString("en-IN")}
                </strong>
              </div>
            </div>

            {error && <p className="booking-error">{error}</p>}

            <button type="submit" disabled={loading}>
              {loading ? "Creating Booking..." : "Confirm Booking"}
            </button>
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
      `}</style>
    </div>
  );
}

export default Booking;
