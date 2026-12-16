
import React, { useEffect, useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";
import { FaCalendarAlt, FaRupeeSign } from "react-icons/fa";
import CarImage from "../../components/CarImage";
import { formatDateTime } from "../../utils/datetime";

const API_URL = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

function BookingHistory() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const getHistory = async () => {
      try {
        setLoading(true);
        setError("");

        const res = await axios.get(`${API_URL}/user/bookings`, {
          withCredentials: true
        });

        const data = res.data;

        const list = Array.isArray(data)
          ? data
          : data?.bookings ||
            data?.data?.bookings ||
            data?.data ||
            data?.results ||
            [];

        if (!Array.isArray(list)) {
          throw new Error("Invalid booking history response.");
        }

        // Show completed, cancelled, and confirmed
        // bookings with successful payments.
        const historyBookings = list.filter((booking) => {
          const status = String(
            booking.booking_status || ""
          ).toLowerCase().trim();

          const payment = String(
            booking.payment_status || ""
          ).toLowerCase().trim();

          return (
            ["completed", "cancelled"].includes(status) ||
            (
              status === "confirmed" &&
              ["success", "successful", "paid"].includes(payment)
            )
          );
        });

        setBookings(historyBookings);

      } catch (err) {
        console.error("Booking History Error:", err);

        setError(
          err.response?.data?.message ||
          err.message ||
          "Unable to load booking history."
        );
      } finally {
        setLoading(false);
      }
    };

    getHistory();
  }, []);

  // Indian time text from the server, shown exactly as booked.
  const formatDate = (date) => formatDateTime(date);

  return (
    <div className="history-page">

      <div className="history-top-actions">
        <Link to="/user/dashboard">
          ← Back to User Dashboard
        </Link>

        <Link to="/user/bookings">
          My Bookings
        </Link>
      </div>

      <div className="history-heading">
        <h1>Booking History</h1>

        <p>
          View your completed, cancelled and successfully paid bookings.
        </p>
      </div>

      {error && (
        <div className="history-error">
          {error}
        </div>
      )}

      {loading ? (
        <div className="history-empty">
          Loading booking history...
        </div>
      ) : bookings.length === 0 ? (
        <div className="history-empty">
          <h2>No Booking History</h2>

          <p>
            Your completed, cancelled and successfully paid bookings
            will appear here.
          </p>

          <Link to="/user/bookings">
            View My Bookings
          </Link>
        </div>
      ) : (
        <div className="history-list">

          {bookings.map((booking) => {
            const id = booking.bookingid ?? booking.booking_id;

            const status = String(
              booking.booking_status || ""
            ).toLowerCase();

            const paymentStatus = String(
              booking.payment_status || "Not available"
            );

            return (
              <div className="history-card" key={id}>

                <div className="history-card-header">

                  <div className="history-car">

                    <CarImage
                      image={booking.carimage}
                      alt={booking.carname || "Car"}
                      className="history-image"
                    />

                    <div>
                      <h2>
                        {booking.carname || "Car"}
                      </h2>

                      <p>
                        {booking.brand || ""}
                      </p>

                      <small>
                        Booking ID: {id}
                      </small>
                    </div>

                  </div>

                  <span className={`history-status ${status}`}>
                    {status}
                  </span>

                </div>

                <div className="history-details">

                  <div>
                    <FaCalendarAlt />

                    <span>
                      <strong>Pickup Date</strong>
                      {formatDate(booking.pickup_date)}
                    </span>
                  </div>

                  <div>
                    <FaCalendarAlt />

                    <span>
                      <strong>Return Date</strong>
                      {formatDate(booking.return_date)}
                    </span>
                  </div>

                  <div>
                    <span>
                      <strong>Rental Type</strong>

                      {String(booking.rental_type || "").toLowerCase() === "with_driver"
                        ? "With Driver"
                        : "Self-Drive"}
                    </span>
                  </div>

                  <div>
                    <span>
                      <strong>Payment Status</strong>

                      {paymentStatus}
                    </span>
                  </div>

                </div>

                <div className="history-footer">

                  <strong className="history-amount">
                    <FaRupeeSign />

                    {Number(
                      booking.total_amount || 0
                    ).toLocaleString("en-IN")}
                  </strong>

                  <Link
                    to={`/user/booking/${id}`}
                    state={{ from: "/user/booking-history" }}
                  >
                    View Details
                  </Link>

                </div>

              </div>
            );
          })}

        </div>
      )}

      <style>{`
        .history-page {
          min-height: 85vh;
          padding: 35px 6%;
          background: #F2F4F7;
        }

        .history-top-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 20px;
          margin-bottom: 22px;
        }

        .history-top-actions a {
          color: #3674A5;
          font-weight: bold;
          text-decoration: none;
        }

        .history-heading {
          text-align: center;
          margin-bottom: 30px;
        }

        .history-heading h1 {
          color: #3674A5;
        }

        .history-heading p {
          color: #444;
        }

        .history-list {
          max-width: 1000px;
          margin: auto;
          display: flex;
          flex-direction: column;
          gap: 20px;
        }

        .history-card {
          background: white;
          padding: 22px;
          border-radius: 8px;
          box-shadow: 0 2px 8px rgba(0,0,0,.06);
        }

        .history-card-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 15px;
          padding-bottom: 15px;
          border-bottom: 1px solid #eee;
        }

        .history-car {
          display: flex;
          align-items: center;
          gap: 14px;
        }

        .history-image {
          width: 105px;
          height: 75px;
          border-radius: 6px;
          flex-shrink: 0;
        }

        .history-car h2 {
          color: #3674A5;
          font-size: 21px;
          margin-bottom: 4px;
        }

        .history-car p {
          color: #777;
          margin: 0;
        }

        .history-car small {
          display: block;
          margin-top: 5px;
          color: #777;
        }

        .history-status {
          padding: 7px 12px;
          color: white;
          border-radius: 5px;
          text-transform: capitalize;
          font-size: 13px;
        }

        .history-status.completed {
          background: #4C9A78;
        }

        .history-status.cancelled {
          background: #D9534F;
        }

        .history-status.confirmed {
          background: #3674A5;
        }

        .history-details {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 20px;
          padding: 22px 0;
        }

        .history-details > div {
          display: flex;
          align-items: center;
          gap: 10px;
          color: #444;
        }

        .history-details svg {
          color: #E69A55;
        }

        .history-details span {
          display: flex;
          flex-direction: column;
          gap: 5px;
          font-size: 14px;
        }

        .history-details strong {
          color: #3674A5;
        }

        .history-footer {
          border-top: 1px solid #eee;
          padding-top: 18px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 15px;
        }

        .history-amount {
          color: #4C9A78;
          font-size: 20px;
        }

        .history-footer a {
          padding: 10px 16px;
          color: white;
          background: #3674A5;
          border-radius: 5px;
          text-decoration: none;
          font-weight: bold;
        }

        .history-empty {
          max-width: 1000px;
          margin: auto;
          padding: 50px 20px;
          text-align: center;
          background: white;
          border-radius: 8px;
          color: #444;
        }

        .history-empty h2 {
          color: #3674A5;
        }

        .history-empty a {
          display: inline-block;
          margin-top: 12px;
          color: #3674A5;
          font-weight: bold;
        }

        .history-error {
          max-width: 1000px;
          margin: auto;
          padding: 12px;
          background: #FCE8E6;
          color: #B3261E;
          border-radius: 5px;
        }

        @media(max-width: 650px) {
          .history-details {
            grid-template-columns: 1fr;
          }

          .history-card-header {
            align-items: flex-start;
          }
        }

        @media(max-width: 450px) {
          .history-page {
            padding: 25px 4%;
          }

          .history-card {
            padding: 16px;
          }

          .history-image {
            width: 80px;
            height: 65px;
          }

          .history-footer {
            align-items: flex-start;
            flex-direction: column;
          }

          .history-footer a {
            width: 100%;
            text-align: center;
          }
        }
      `}</style>

    </div>
  );
}

export default BookingHistory;
