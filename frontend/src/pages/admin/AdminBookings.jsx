
import React, { useEffect, useState } from "react";
import axios from "axios";
import { formatDateTime } from "../../utils/datetime";
import { Link } from "react-router-dom";

import {
  FaCarSide,
  FaSearch,
  FaUserTie,
  FaPlay,
  FaCheck,
  FaCheckCircle,
  FaArrowLeft,
  FaEnvelope
} from "react-icons/fa";

const API_URL = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

function AdminBookings() {

  const [bookings, setBookings] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // =====================================
  // GET BOOKINGS
  // =====================================

  const getBookings = async () => {
    try {

      setLoading(true);

      const response = await axios.get(
        `${API_URL}/admin/bookings`,
        { withCredentials: true }
      );

      const data = response.data;

      setBookings(
        Array.isArray(data)
          ? data
          : data.bookings || data.data || []
      );

      setError("");

    } catch (err) {

      console.error(err);

      setError(
        err.response?.data?.error ||
        err.response?.data?.message ||
        "Unable to load bookings"
      );

    } finally {

      setLoading(false);

    }
  };

  // =====================================
  // GET DRIVERS
  // =====================================

  const getDrivers = async () => {
    try {

      const response = await axios.get(
        `${API_URL}/admin/drivers`,
        { withCredentials: true }
      );

      const data = response.data;

      setDrivers(
        Array.isArray(data)
          ? data
          : data.drivers || data.data || []
      );

    } catch (err) {

      console.error("Driver loading error:", err);

    }
  };

  useEffect(() => {
    getBookings();
    getDrivers();
  }, []);

  // =====================================
  // SEARCH BOOKINGS
  // =====================================

  const filteredBookings = bookings.filter((booking) => {

    const value = search.toLowerCase();

    return (

      String(booking.customer_name || "")
        .toLowerCase().includes(value) ||

      String(booking.customer_email || booking.useremail || "")
        .toLowerCase().includes(value) ||

      String(booking.carname || "")
        .toLowerCase().includes(value) ||

      String(booking.bookingid || "")
        .toLowerCase().includes(value) ||

      String(booking.booking_status || "")
        .toLowerCase().includes(value) ||

      String(booking.rental_type || "")
        .toLowerCase().includes(value) ||

      String(booking.driver_name || "")
        .toLowerCase().includes(value)

    );

  });

  // =====================================
  // ASSIGN DRIVER
  // =====================================

  const assignDriver = async (bookingid, driverid) => {

    if (!driverid) {
      alert("Please select a driver");
      return;
    }

    if (!window.confirm("Assign this driver to the booking?")) {
      return;
    }

    try {

      const response = await axios.put(
        `${API_URL}/admin/booking/${bookingid}/assign-driver`,
        { driverid },
        { withCredentials: true }
      );

      setMessage(
        response.data.message ||
        "Driver assigned successfully"
      );

      await getBookings();
      await getDrivers();

    } catch (err) {

      console.error(err);

      alert(
        err.response?.data?.error ||
        err.response?.data?.message ||
        "Unable to assign driver"
      );

    }

  };

  // =====================================
  // CANCEL ASSIGNED DRIVER
  // =====================================

  const cancelDriver = async (bookingid) => {

    if (!window.confirm(
      "Are you sure you want to remove this driver from the booking?"
    )) {
      return;
    }

    try {

      const response = await axios.put(
        `${API_URL}/admin/booking/${bookingid}/cancel-driver`,
        {},
        { withCredentials: true }
      );

      setMessage(
        response.data.message || "Driver removed successfully"
      );

      await getBookings();
      await getDrivers();

    } catch (err) {

      console.error("Cancel driver error:", err);

      alert(
        err.response?.data?.error ||
        err.response?.data?.message ||
        "Unable to remove driver"
      );

    }

  };

  // =====================================
  // UPDATE BOOKING STATUS
  // =====================================

  const updateBookingStatus = async (bookingid, status) => {

    const confirmation =
      status === "ongoing"
        ? "Are you sure you want to start this rental?"
        : "Are you sure you want to complete this rental?";

    if (!window.confirm(confirmation)) {
      return;
    }

    try {

      const response = await axios.put(
        `${API_URL}/admin/booking/${bookingid}/status`,
        { booking_status: status },
        { withCredentials: true }
      );

      setMessage(
        response.data.message ||
        "Booking status updated successfully"
      );

      await getBookings();

    } catch (err) {

      console.error(err);

      alert(
        err.response?.data?.error ||
        err.response?.data?.message ||
        "Unable to update booking status"
      );

    }

  };

  // =====================================
  // STATUS COLORS
  // =====================================

  const getStatusStyle = (status) => {

    const colors = {

      pending: {
        background: "#fef3c7",
        color: "#92400e"
      },

      confirmed: {
        background: "#dbeafe",
        color: "#1d4ed8"
      },

      ongoing: {
        background: "#ede9fe",
        color: "#6d28d9"
      },

      completed: {
        background: "#dcfce7",
        color: "#166534"
      },

      cancelled: {
        background: "#fee2e2",
        color: "#991b1b"
      }

    };

    return colors[status] || {
      background: "#e2e8f0",
      color: "#334155"
    };

  };

  // =====================================
  // LOADING
  // =====================================

  if (loading) {
    return (
      <div style={styles.center}>
        Loading bookings...
      </div>
    );
  }

  // =====================================
  // MAIN PAGE
  // =====================================

  return (

    <div style={styles.container}>

      {/* HEADER */}

      <div style={styles.header}>

        <div>

          <h2 style={styles.heading}>
            <FaCarSide /> Manage Bookings
          </h2>

          <p style={styles.subtitle}>
            Manage Self-Drive and With-Driver bookings
          </p>

        </div>

        <div style={styles.headerRight}>

          <div style={styles.countBox}>
            Total Bookings: {bookings.length}
          </div>

          <Link
            to="/admin/dashboard"
            style={styles.backButton}
          >
            <FaArrowLeft /> Back to Dashboard
          </Link>

        </div>

      </div>

      {/* SEARCH */}

      <div style={styles.searchBox}>

        <FaSearch />

        <input
          type="text"
          placeholder="Search customer, email, car, driver..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={styles.searchInput}
        />

      </div>

      {message && (
        <div style={styles.successMessage}>
          {message}
        </div>
      )}

      {error && (
        <div style={styles.errorMessage}>
          {error}
        </div>
      )}

      {/* BOOKINGS TABLE */}

      {filteredBookings.length === 0 ? (

        <div style={styles.empty}>
          <FaCarSide size={45} />
          <h3>No bookings found</h3>
        </div>

      ) : (

        <div style={styles.tableWrapper}>

          <table style={styles.table}>

            <thead>

              <tr>
                <th style={styles.th}>Customer Name</th>
                <th style={styles.th}>Customer Email</th>
                <th style={styles.th}>Car Name</th>
                <th style={styles.th}>Pickup Date</th>
                <th style={styles.th}>Return Date</th>
                <th style={styles.th}>Rental Type</th>
                <th style={styles.th}>Amount</th>
                <th style={styles.th}>Payment Status</th>
                <th style={styles.th}>Booking Status</th>
                <th style={styles.th}>Driver Name</th>
                <th style={styles.th}>Driver Email</th>
                <th style={styles.th}>Action</th>
              </tr>

            </thead>

            <tbody>

              {filteredBookings.map((booking) => (

                <tr key={booking.bookingid}>

                  {/* CUSTOMER NAME */}

                  <td style={styles.td}>
                    {booking.customer_name || "N/A"}
                  </td>

                  {/* CUSTOMER EMAIL */}

                  <td style={styles.td}>
                    <span style={styles.email}>
                      <FaEnvelope />
                      {booking.customer_email || "N/A"}
                    </span>
                  </td>

                  {/* CAR */}

                  <td style={styles.td}>
                    {booking.carname || "Car unavailable"}
                    {booking.car_deleted ? " (deleted car)" : ""}
                  </td>

                  {/* PICKUP */}

                  <td style={styles.td}>
                    {formatDateTime(booking.pickup_date, "N/A")}
                  </td>

                  {/* RETURN */}

                  <td style={styles.td}>
                    {formatDateTime(booking.return_date, "N/A")}
                  </td>

                  {/* RENTAL TYPE */}

                  <td style={styles.td}>
                    {booking.rental_type === "with_driver"
                      ? "With Driver"
                      : "Self Drive"}
                  </td>

                  {/* AMOUNT */}

                  <td style={styles.td}>
                    ₹{booking.total_amount || 0}

                    {Number(booking.late_penalty || 0) > 0 && (
                      <div style={{ color: "#b3261e", fontSize: 12 }}>
                        + ₹{booking.late_penalty} late penalty
                      </div>
                    )}

                    {booking.rental_type === "self_drive" && (
                      <div style={{ fontSize: 12, color: "#555" }}>
                        DL: {booking.self_drive_license_no || "N/A"}
                      </div>
                    )}
                  </td>

                  {/* PAYMENT STATUS */}

                  <td style={styles.td}>
                    {booking.payment_status || "N/A"}
                  </td>

                  {/* BOOKING STATUS */}

                  <td style={styles.td}>
                    <span
                      style={{
                        ...styles.statusBadge,
                        ...getStatusStyle(booking.booking_status)
                      }}
                    >
                      {booking.booking_status}
                    </span>
                  </td>

                  {/* DRIVER NAME */}

                  <td style={styles.td}>
                    {booking.rental_type === "with_driver"
                      ? booking.driver_name || "Not assigned"
                      : "Not required"}
                  </td>

                  {/* DRIVER EMAIL */}

                  <td style={styles.td}>
                    {booking.rental_type === "with_driver"
                      ? booking.driver_email || "Not assigned"
                      : "Not required"}
                  </td>

                  {/* ACTIONS */}

                  <td style={styles.td}>

                    {booking.rental_type === "with_driver" &&
                      !booking.driver_name &&
                      booking.booking_status === "confirmed" && (

                        <select
                          style={styles.select}
                          defaultValue=""
                          onChange={(e) =>
                            assignDriver(
                              booking.bookingid,
                              e.target.value
                            )
                          }
                        >

                          <option value="" disabled>
                            Select Driver
                          </option>

                          {drivers
                            .filter(
                              (driver) =>
                                driver.availability === "available" &&
                                driver.status === "active"
                            )
                            .map((driver) => (

                              <option
                                key={driver.driverid}
                                value={driver.driverid}
                              >
                                {driver.drivername || driver.name}
                              </option>

                            ))}

                        </select>

                    )}

                    {booking.rental_type === "self_drive" &&
                      booking.booking_status === "confirmed" && (
                        <span style={styles.waitingText}>
                          Customer will mark Completed
                        </span>
                    )}

                    {booking.booking_status === "completed" && (
                      <span style={styles.completedText}>
                        <FaCheckCircle /> Completed
                      </span>
                    )}

                    {booking.booking_status === "cancelled" && (
                      <span style={styles.cancelledText}>
                        Cancelled
                      </span>
                    )}

                    {booking.booking_status === "pending" && (
                      <span style={styles.waitingText}>
                        Pending
                      </span>
                    )}

                    {/* DRIVER ASSIGNED AND CANCEL DRIVER BUTTON */}

                    {booking.rental_type === "with_driver" &&
                      booking.driver_name &&
                      ["pending", "confirmed"].includes(booking.booking_status) && (

                        <div style={{
                          display: "flex",
                          flexDirection: "column",
                          gap: "8px",
                          alignItems: "center"
                        }}>

                          <span style={styles.assignedText}>
                            Driver Assigned
                          </span>

                          <button
                            type="button"
                            style={styles.cancelDriverButton}
                            onClick={() => cancelDriver(booking.bookingid)}
                          >
                            Cancel Driver
                          </button>

                        </div>
                    )}

                  </td>

                </tr>

              ))}

            </tbody>

          </table>

        </div>

      )}

    </div>

  );

}

// =====================================
// STYLES
// =====================================

const styles = {

  container: {
    padding: "25px",
    minHeight: "100vh",
    background: "#f8fafc"
  },

  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "15px",
    marginBottom: "25px"
  },

  headerRight: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
    flexWrap: "wrap"
  },

  heading: {
    fontSize: "27px",
    color: "#1e293b",
    margin: 0
  },

  subtitle: {
    color: "#64748b"
  },

  countBox: {
    padding: "12px 18px",
    background: "#dbeafe",
    color: "#1d4ed8",
    borderRadius: "8px",
    fontWeight: "bold"
  },

  backButton: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    padding: "11px 16px",
    background: "#334155",
    color: "white",
    borderRadius: "7px",
    textDecoration: "none",
    fontWeight: "600"
  },

  searchBox: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    padding: "12px",
    background: "white",
    border: "1px solid #cbd5e1",
    borderRadius: "8px",
    maxWidth: "450px",
    marginBottom: "20px"
  },

  searchInput: {
    border: "none",
    outline: "none",
    width: "100%",
    fontSize: "14px"
  },

  successMessage: {
    padding: "12px",
    background: "#dcfce7",
    color: "#166534",
    borderRadius: "7px",
    marginBottom: "15px"
  },

  errorMessage: {
    padding: "12px",
    background: "#fee2e2",
    color: "#991b1b",
    borderRadius: "7px",
    marginBottom: "15px"
  },

  tableWrapper: {
    overflowX: "auto",
    background: "white",
    borderRadius: "10px",
    boxShadow: "0 2px 10px rgba(0,0,0,0.06)"
  },

  table: {
    width: "100%",
    minWidth: "1500px",
    borderCollapse: "collapse"
  },

  th: {
    padding: "14px",
    background: "#1e293b",
    color: "white",
    textAlign: "center",
    whiteSpace: "nowrap"
  },

  td: {
    padding: "13px",
    borderBottom: "1px solid #e2e8f0",
    textAlign: "center",
    fontSize: "13px"
  },

  email: {
    display: "inline-flex",
    alignItems: "center",
    gap: "6px",
    color: "#2563eb",
    whiteSpace: "nowrap"
  },

  statusBadge: {
    padding: "6px 10px",
    borderRadius: "5px",
    fontWeight: "bold",
    textTransform: "capitalize"
  },

  select: {
    padding: "8px",
    border: "1px solid #cbd5e1",
    borderRadius: "5px",
    maxWidth: "150px"
  },

  startButton: {
    padding: "9px 12px",
    background: "#2563eb",
    color: "white",
    border: "none",
    borderRadius: "6px",
    cursor: "pointer",
    whiteSpace: "nowrap"
  },

  completeButton: {
    padding: "9px 12px",
    background: "#16a34a",
    color: "white",
    border: "none",
    borderRadius: "6px",
    cursor: "pointer",
    whiteSpace: "nowrap"
  },

  completedText: {
    color: "#16a34a",
    fontWeight: "bold",
    whiteSpace: "nowrap"
  },

  assignedText: {
    color: "#166534",
    fontWeight: "bold"
  },

  cancelDriverButton: {
    padding: "8px 12px",
    background: "#dc2626",
    color: "white",
    border: "none",
    borderRadius: "6px",
    cursor: "pointer",
    whiteSpace: "nowrap"
  },

  waitingText: {
    color: "#92400e"
  },

  cancelledText: {
    color: "#dc2626"
  },

  empty: {
    textAlign: "center",
    padding: "60px",
    color: "#64748b"
  },

  center: {
    textAlign: "center",
    padding: "50px",
    fontSize: "18px"
  }

};

export default AdminBookings;
