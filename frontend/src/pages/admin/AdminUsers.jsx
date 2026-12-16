
import React, { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { formatDateTime } from "../../utils/datetime";
import { Link } from "react-router-dom";
import {
  FaUsers,
  FaSearch,
  FaEnvelope,
  FaPhone,
  FaMapMarkerAlt,
  FaSyncAlt,
  FaArrowLeft,
  FaUser
} from "react-icons/fa";

const API_URL = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

function AdminUsers() {
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState(null);
  const [selectedBookings, setSelectedBookings] = useState([]);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState("");

  const openCustomer = async (customer) => {
    setSelected(customer);
    setSelectedBookings([]);
    setDetailsError("");

    try {
      setDetailsLoading(true);

      const res = await axios.get(
        `${API_URL}/admin/customers/${customer.customer_id}`,
        { withCredentials: true }
      );

      setSelected(res.data.customer || customer);
      setSelectedBookings(res.data.bookings || []);
    } catch (err) {
      setDetailsError(
        err.response?.data?.message || "Unable to load customer details."
      );
    } finally {
      setDetailsLoading(false);
    }
  };

  const fetchCustomers = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await axios.get(
        `${API_URL}/admin/customers`,
        { withCredentials: true }
      );

      const data = response.data;

      const list = Array.isArray(data)
        ? data
        : data?.customers ||
          data?.data?.customers ||
          data?.data ||
          data?.results ||
          [];

      if (!Array.isArray(list)) {
        throw new Error("Invalid customers response.");
      }

      setCustomers(list);

    } catch (err) {
      console.error("CUSTOMERS ERROR:", err);

      setError(
        err.response?.data?.message ||
        err.message ||
        "Unable to load customers."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, []);

  const filteredCustomers = useMemo(() => {
    const value = search.toLowerCase().trim();

    if (!value) return customers;

    return customers.filter((customer) =>
      [
        customer.name,
        customer.email,
        customer.phone,
        customer.address
      ]
        .filter(Boolean)
        .some((item) =>
          String(item).toLowerCase().includes(value)
        )
    );
  }, [customers, search]);

  return (
    <div className="customers-page">

      <style>{`
        .customers-page {
          min-height: 100vh;
          padding: 35px;
          background: #f4f6fb;
          font-family: Arial, sans-serif;
          color: #1e293b;
        }

        .customers-container {
          max-width: 1250px;
          margin: auto;
        }

        .customers-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 15px;
          margin-bottom: 25px;
        }

        .customers-title h2 {
          margin: 0;
          font-size: 27px;
          font-weight: 700;
        }

        .customers-title p {
          margin: 6px 0 0;
          color: #64748b;
          font-size: 14px;
        }

        .back-button {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          text-decoration: none;
          background: white;
          color: #334155;
          padding: 11px 16px;
          border-radius: 8px;
          border: 1px solid #e2e8f0;
          font-weight: 600;
        }

        .customer-summary {
          background: white;
          padding: 22px;
          border-radius: 12px;
          margin-bottom: 22px;
          box-shadow: 0 3px 12px rgba(0,0,0,.04);
          display: flex;
          align-items: center;
          gap: 18px;
        }

        .summary-icon {
          width: 55px;
          height: 55px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: #e8efff;
          color: #3158bd;
          border-radius: 12px;
          font-size: 23px;
        }

        .summary-number {
          font-size: 25px;
          font-weight: 700;
        }

        .summary-label {
          color: #64748b;
          font-size: 14px;
          margin-top: 4px;
        }

        .view-bookings-btn {
          background: #e8efff;
          color: #3158bd;
          border: 0;
          border-radius: 6px;
          padding: 7px 12px;
          font-weight: 600;
          cursor: pointer;
        }
        .cust-modal-backdrop {
          position: fixed; inset: 0; background: rgba(15,23,42,.45);
          display: flex; align-items: center; justify-content: center;
          padding: 20px; z-index: 1000;
        }
        .cust-modal {
          background: #fff; border-radius: 12px; padding: 22px;
          width: min(1100px, 100%); max-height: 85vh; overflow: auto;
        }
        .cust-modal-head { display: flex; justify-content: space-between; align-items: center; }
        .cust-modal-head h3 { margin: 0; }
        .cust-modal-head button { border: 0; background: transparent; font-size: 20px; cursor: pointer; }
        .customers-card {
          background: white;
          border-radius: 12px;
          padding: 22px;
          box-shadow: 0 3px 12px rgba(0,0,0,.04);
        }

        .customers-toolbar {
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 14px;
          margin-bottom: 20px;
        }

        .customers-toolbar h3 {
          margin: 0;
          font-size: 19px;
        }

        .search-box {
          display: flex;
          align-items: center;
          gap: 10px;
          border: 1px solid #dbe2ea;
          border-radius: 8px;
          padding: 10px 13px;
          min-width: 260px;
        }

        .search-box input {
          border: none;
          outline: none;
          width: 100%;
          font-size: 14px;
        }

        .refresh-button {
          border: none;
          background: #3158bd;
          color: white;
          border-radius: 8px;
          padding: 11px 15px;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          gap: 8px;
          font-weight: 600;
        }

        .refresh-button:disabled {
          opacity: .6;
          cursor: not-allowed;
        }

        .table-wrapper {
          overflow-x: auto;
        }

        .customers-table {
          width: 100%;
          border-collapse: collapse;
          min-width: 750px;
        }

        .customers-table th {
          text-align: left;
          background: #f8fafc;
          color: #475569;
          font-size: 13px;
          padding: 15px 12px;
          border-bottom: 1px solid #e2e8f0;
        }

        .customers-table td {
          padding: 16px 12px;
          border-bottom: 1px solid #edf0f4;
          font-size: 14px;
          color: #334155;
        }

        .customer-name {
          display: flex;
          align-items: center;
          gap: 10px;
          font-weight: 600;
          color: #1e293b;
        }

        .avatar {
          width: 36px;
          height: 36px;
          background: #e8efff;
          color: #3158bd;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .contact-item {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .contact-item svg {
          color: #64748b;
          flex-shrink: 0;
        }

        .empty-message {
          text-align: center;
          padding: 35px;
          color: #64748b;
        }

        .error-message {
          padding: 15px;
          background: #fff1f2;
          color: #be123c;
          border-radius: 8px;
          margin-bottom: 15px;
        }

        @media(max-width: 600px) {
          .customers-page {
            padding: 18px;
          }

          .customers-title h2 {
            font-size: 22px;
          }

          .search-box {
            min-width: 100%;
          }

          .customers-card {
            padding: 14px;
          }
        }
      `}</style>

      <div className="customers-container">

        <div className="customers-header">
          <div className="customers-title">
            <div>
              <h2>View Customers</h2>
              <p>Manage and view registered DriveEasy customers.</p>
            </div>
          </div>

          <Link to="/admin/dashboard" className="back-button">
            <FaArrowLeft /> Back to Dashboard
          </Link>
        </div>

        <div className="customer-summary">
          <div className="summary-icon">
            <FaUsers />
          </div>

          <div>
            <div className="summary-number">
              {customers.length}
            </div>

            <div className="summary-label">
              Total Registered Customers
            </div>
          </div>
        </div>

        <div className="customers-card">

          <div className="customers-toolbar">
            <h3>Customer Details</h3>

            <div style={{
              display: "flex",
              gap: "10px",
              flexWrap: "wrap"
            }}>
              <div className="search-box">
                <FaSearch />

                <input
                  type="text"
                  placeholder="Search customers..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>

              <button
                className="refresh-button"
                onClick={fetchCustomers}
                disabled={loading}
              >
                <FaSyncAlt /> Refresh
              </button>
            </div>
          </div>

          {error && (
            <div className="error-message">
              {error}
            </div>
          )}

          {loading ? (
            <div className="empty-message">
              Loading customers...
            </div>
          ) : (
            <div className="table-wrapper">

              <table className="customers-table">
                <thead>
                  <tr>
                    <th>Customer</th>
                    <th>Email Address</th>
                    <th>Phone Number</th>
                    <th>Address</th>
                    <th>Bookings</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredCustomers.length > 0 ? (
                    filteredCustomers.map((customer) => (
                      <tr key={customer.customer_id}>
                        <td>
                          <div className="customer-name">
                            <div className="avatar">
                              <FaUser />
                            </div>

                            {customer.name || "N/A"}
                          </div>
                        </td>

                        <td>
                          <div className="contact-item">
                            <FaEnvelope />
                            {customer.email || "N/A"}
                          </div>
                        </td>

                        <td>
                          <div className="contact-item">
                            <FaPhone />
                            {customer.phone || "N/A"}
                          </div>
                        </td>

                        <td>
                          <div className="contact-item">
                            <FaMapMarkerAlt />
                            {customer.address || "N/A"}
                          </div>
                        </td>

                        <td>
                          <button
                            className="view-bookings-btn"
                            onClick={() => openCustomer(customer)}
                          >
                            View ({customer.total_bookings ?? 0})
                          </button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="5" className="empty-message">
                        No customers found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>

            </div>
          )}

        </div>
      </div>

      {selected && (
        <div className="cust-modal-backdrop" onClick={() => setSelected(null)}>
          <div className="cust-modal" onClick={(e) => e.stopPropagation()}>
            <div className="cust-modal-head">
              <h3>{selected.name}</h3>
              <button onClick={() => setSelected(null)}>✕</button>
            </div>

            <p>
              {selected.email} &nbsp;|&nbsp; {selected.phone || "No phone"}
              &nbsp;|&nbsp; {selected.address || "No address"}
            </p>

            {detailsLoading && <p>Loading bookings...</p>}
            {detailsError && <p style={{ color: "#b3261e" }}>{detailsError}</p>}

            {!detailsLoading && !detailsError && selectedBookings.length === 0 && (
              <p>This customer has no bookings yet.</p>
            )}

            {selectedBookings.length > 0 && (
              <div style={{ overflowX: "auto" }}>
                <table className="customers-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Car</th>
                      <th>Pickup (IST)</th>
                      <th>Return (IST)</th>
                      <th>Type</th>
                      <th>License</th>
                      <th>Amount</th>
                      <th>Penalty</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedBookings.map((b) => (
                      <tr key={b.bookingid}>
                        <td>#{b.bookingid}</td>
                        <td>
                          {[b.brand, b.carname, b.model].filter(Boolean).join(" ") || "N/A"}
                          <div style={{ fontSize: 12, color: "#64748b" }}>
                            {b.registration_no || ""}
                            {b.car_deleted ? " (car deleted by admin)" : ""}
                          </div>
                        </td>
                        <td>{formatDateTime(b.pickup_date)}</td>
                        <td>{formatDateTime(b.return_date)}</td>
                        <td>
                          {b.rental_type === "with_driver"
                            ? `With Driver${b.driver_name ? " (" + b.driver_name + ")" : ""}`
                            : "Self-Drive"}
                        </td>
                        <td>{b.self_drive_license_no || "-"}</td>
                        <td>₹{Number(b.total_amount || 0).toLocaleString("en-IN")}</td>
                        <td>
                          {Number(b.late_penalty || 0) > 0
                            ? `₹${Number(b.late_penalty).toLocaleString("en-IN")}`
                            : "None"}
                        </td>
                        <td style={{ textTransform: "capitalize" }}>{b.booking_status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminUsers;
