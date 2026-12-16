
import React, { useEffect, useState } from "react";
import axios from "axios";
import { formatDateTime } from "../../utils/datetime";
import { Link } from "react-router-dom";

const API_URL = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

function AdminPayments() {

  const [payments, setPayments] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    getPayments();
  }, []);

  // FETCH PAYMENTS
  const getPayments = async () => {
    try {
      setLoading(true);
      setError("");

      const res = await axios.get(`${API_URL}/admin/payments`, {
        withCredentials: true
      });

      console.log("PAYMENT API RESPONSE:", res.data);

      const paymentData = Array.isArray(res.data.payments)
        ? res.data.payments
        : Array.isArray(res.data.data)
        ? res.data.data
        : Array.isArray(res.data)
        ? res.data
        : [];

      setPayments(paymentData);

    } catch (err) {
      console.error("PAYMENT ERROR:", err);

      setPayments([]);

      setError(
        err.response?.data?.message ||
        "Unable to load payment details."
      );

    } finally {
      setLoading(false);
    }
  };

  // SEARCH
  const filteredPayments = payments.filter((payment) => {
    const value = search.toLowerCase();

    return (
      String(payment.paymentid || "").toLowerCase().includes(value) ||
      String(payment.bookingid || "").toLowerCase().includes(value) ||
      String(payment.username || "").toLowerCase().includes(value) ||
      String(payment.razorpay_payment_id || "").toLowerCase().includes(value) ||
      String(payment.carname || "").toLowerCase().includes(value)
    );
  });

  // SUCCESSFUL PAYMENTS
  const successfulPayments = payments.filter(
    (payment) =>
      String(payment.payment_status || "").toLowerCase() === "success"
  );

  // AMOUNT
  const getAmount = (payment) => {
    const amount = Number(payment.payment_amount);

    return Number.isFinite(amount) ? amount : 0;
  };

  const totalAmount = successfulPayments.reduce(
    (total, payment) => total + getAmount(payment),
    0
  );

  // PAYMENT DATE
  const formatDate = (date) => formatDateTime(date, "N/A");


  // STATUS STYLE
  const getStatusStyle = (status) => {
    const value = String(status || "").toLowerCase();

    if (value === "success") {
      return {
        backgroundColor: "#D9F0E3",
        color: "#28734F"
      };
    }

    if (value === "failed") {
      return {
        backgroundColor: "#F8DADA",
        color: "#B52D2D"
      };
    }

    return {
      backgroundColor: "#FFF0D9",
      color: "#A66A19"
    };
  };

  // PAGE STYLES
  const style = {
    container: {
      minHeight: "90vh",
      padding: "30px",
      backgroundColor: "#F2F4F7"
    },

    heading: {
      color: "#3674A5",
      fontSize: "28px",
      fontWeight: "bold",
      marginBottom: "8px"
    },

    subtitle: {
      color: "#666",
      marginBottom: "25px"
    },

    card: {
      backgroundColor: "#FFF",
      padding: "20px",
      borderRadius: "10px",
      boxShadow: "0 2px 8px rgba(0,0,0,0.08)"
    },

    summaryCard: {
      backgroundColor: "#FFF",
      padding: "20px",
      borderRadius: "10px",
      boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
      height: "100%"
    },

    summaryTitle: {
      color: "#666",
      fontSize: "14px",
      marginBottom: "8px"
    },

    summaryValue: {
      color: "#3674A5",
      fontSize: "25px",
      fontWeight: "bold"
    },

    search: {
      width: "100%",
      maxWidth: "450px",
      padding: "11px",
      border: "1px solid #CCC",
      borderRadius: "6px",
      marginBottom: "20px"
    },

    table: {
      minWidth: "1250px",
      width: "100%",
      borderCollapse: "collapse"
    },

    th: {
      backgroundColor: "#3674A5",
      color: "#FFF",
      padding: "13px",
      textAlign: "left",
      whiteSpace: "nowrap"
    },

    td: {
      padding: "13px",
      borderBottom: "1px solid #E5E5E5",
      verticalAlign: "middle",
      whiteSpace: "nowrap"
    },

    back: {
      color: "#3674A5",
      textDecoration: "none",
      display: "inline-block",
      marginBottom: "20px"
    }
  };

  if (loading) {
    return (
      <div className="text-center p-5">
        Loading payment records...
      </div>
    );
  }

  return (
    <div style={style.container}>

      <Link to="/admin/dashboard" style={style.back}>
        ← Back to Dashboard
      </Link>

      <h2 style={style.heading}>
        Manage Payments
      </h2>

      <p style={style.subtitle}>
        View customer payment records and transaction information.
      </p>

      {error && (
        <div className="alert alert-danger">
          {error}
        </div>
      )}

      {/* SUMMARY CARDS */}

      <div className="row mb-4">

        <div className="col-md-4 mb-3">
          <div style={style.summaryCard}>
            <p style={style.summaryTitle}>
              Total Payment Records
            </p>

            <h3 style={style.summaryValue}>
              {payments.length}
            </h3>
          </div>
        </div>

        <div className="col-md-4 mb-3">
          <div style={style.summaryCard}>
            <p style={style.summaryTitle}>
              Successful Payments
            </p>

            <h3 style={style.summaryValue}>
              {successfulPayments.length}
            </h3>
          </div>
        </div>

        <div className="col-md-4 mb-3">
          <div style={style.summaryCard}>
            <p style={style.summaryTitle}>
              Total Successful Amount
            </p>

            <h3 style={style.summaryValue}>
              ₹{totalAmount.toFixed(2)}
            </h3>
          </div>
        </div>

      </div>

      {/* PAYMENT TABLE */}

      <div style={style.card}>

        <h5 className="mb-3">
          Payment History
        </h5>

        <input
          type="text"
          placeholder="Search by booking ID, customer or payment ID..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={style.search}
        />

        {filteredPayments.length === 0 ? (

          <p className="text-center p-4">
            No payment records found.
          </p>

        ) : (

          <div style={{ overflowX: "auto" }}>

            <table style={style.table}>

              <thead>
                <tr>
                  <th style={style.th}>Payment ID</th>
                  <th style={style.th}>Booking ID</th>
                  <th style={style.th}>Customer</th>
                  <th style={style.th}>Car Name</th>
                  <th style={style.th}>Amount</th>
                  <th style={style.th}>Payment Status</th>
                  <th style={style.th}>Razorpay Payment ID</th>
                  <th style={style.th}>Payment Date</th>
                </tr>
              </thead>

              <tbody>

                {filteredPayments.map((payment, index) => (

                  <tr key={payment.paymentid || index}>

                    <td style={style.td}>
                      {payment.paymentid || "-"}
                    </td>

                    <td style={style.td}>
                      {payment.bookingid || "-"}
                    </td>

                    <td style={style.td}>
                      {payment.username || "-"}
                    </td>

                    <td style={style.td}>
                      {payment.carname || "-"}
                    </td>

                    {/* AMOUNT */}

                    <td style={style.td}>
                      <strong>
                        ₹{getAmount(payment).toFixed(2)}
                      </strong>
                    </td>

                    <td style={style.td}>
                      <span
                        style={{
                          ...getStatusStyle(payment.payment_status),
                          padding: "6px 10px",
                          borderRadius: "5px",
                          display: "inline-block"
                        }}
                      >
                        {payment.payment_status || "pending"}
                      </span>
                    </td>

                    <td style={style.td}>
                      {payment.razorpay_payment_id || "-"}
                    </td>

                    {/* PAYMENT DATE */}

                    <td style={style.td}>
                      {formatDate(payment.payment_date)}
                    </td>

                  </tr>

                ))}

              </tbody>

            </table>

          </div>

        )}

      </div>

    </div>
  );
}

export default AdminPayments;
