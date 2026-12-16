
import React, { useEffect, useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";

import {
  FaCar,
  FaUsers,
  FaUserTie,
  FaCalendarCheck,
  FaCheckCircle,
  FaMoneyBillWave
} from "react-icons/fa";

function AdminDashboard() {
  const [admin, setAdmin] = useState(null);

  const [dashboard, setDashboard] = useState({
    total_cars: 0,
    total_customers: 0,
    total_drivers: 0,
    total_bookings: 0,
    confirmed_bookings: 0,
    successful_payments: 0
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Check Flask login session and load dashboard
  const getDashboard = async () => {
    try {
      setLoading(true);
      setError("");

      // First check whether admin is actually logged in
      const sessionResponse = await axios.get("/checksession");

      const loggedInUser = sessionResponse.data.user;

      if (!loggedInUser) {
        setError("Your login session has expired. Please login again.");
        return;
      }

      if (loggedInUser.role !== "admin") {
        setError("You are not authorized to access the admin dashboard.");
        return;
      }

      setAdmin(loggedInUser);

      // Now fetch admin dashboard statistics
      const response = await axios.get("/admin/dashboard");

      setDashboard({
        total_cars: response.data.total_cars ?? 0,
        total_customers: response.data.total_customers ?? 0,
        total_drivers: response.data.total_drivers ?? 0,
        total_bookings: response.data.total_bookings ?? 0,
        confirmed_bookings: response.data.confirmed_bookings ?? 0,
        successful_payments: response.data.successful_payments ?? 0
      });

    } catch (err) {
      console.error(
        "Admin dashboard error:",
        err.response?.data || err
      );

      setError(
        err.response?.data?.message ||
        "Unable to connect to the backend. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    getDashboard();
  }, []);

  const cards = [
    {
      title: "Total Cars",
      value: dashboard.total_cars,
      icon: <FaCar />,
      link: "/admin/cars"
    },
    {
      title: "Total Customers",
      value: dashboard.total_customers,
      icon: <FaUsers />,
      link: "/admin/users"
    },
    {
      title: "Total Drivers",
      value: dashboard.total_drivers,
      icon: <FaUserTie />,
      link: "/admin/drivers"
    },
    {
      title: "Total Bookings",
      value: dashboard.total_bookings,
      icon: <FaCalendarCheck />,
      link: "/admin/bookings"
    },
    {
      title: "Confirmed Bookings",
      value: dashboard.confirmed_bookings,
      icon: <FaCheckCircle />,
      link: "/admin/bookings"
    },
    {
      title: "Successful Payments",
      value: dashboard.successful_payments,
      icon: <FaMoneyBillWave />,
      link: "/admin/payments"
    }
  ];

  const styles = {
    container: {
      minHeight: "90vh",
      padding: "35px",
      backgroundColor: "#F2F4F7"
    },
    heading: {
      color: "#3674A5",
      fontSize: "30px",
      fontWeight: "bold",
      marginBottom: "8px"
    },
    subtitle: {
      color: "#666",
      marginBottom: "30px"
    },
    grid: {
      display: "grid",
      gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))",
      gap: "22px"
    },
    card: {
      backgroundColor: "#fff",
      padding: "25px",
      borderRadius: "10px",
      boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      textDecoration: "none",
      color: "#444"
    },
    icon: {
      fontSize: "32px",
      color: "#4C9A78"
    },
    number: {
      fontSize: "28px",
      fontWeight: "bold",
      color: "#3674A5",
      marginTop: "10px"
    },
    cardTitle: {
      fontSize: "15px",
      color: "#666"
    },
    section: {
      marginTop: "40px",
      backgroundColor: "#fff",
      padding: "25px",
      borderRadius: "10px"
    },
    button: {
      display: "inline-block",
      backgroundColor: "#4C9A78",
      color: "#fff",
      padding: "11px 20px",
      borderRadius: "6px",
      margin: "8px",
      textDecoration: "none"
    }
  };

  if (loading) {
    return (
      <div style={{ textAlign: "center", padding: "60px" }}>
        <h4>Checking admin login...</h4>
        <p>Please wait.</p>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <h2 style={styles.heading}>
        Admin Dashboard
      </h2>

      <p style={styles.subtitle}>
        Welcome, {admin?.name || "Admin"}!
        Manage your DriveEasy rental system here.
      </p>

      {error && (
        <div className="alert alert-danger">
          {error}

          <div className="mt-3">
            <Link to="/login" className="btn btn-danger">
              Login Again
            </Link>
          </div>
        </div>
      )}

      {!error && (
        <>
          <div style={styles.grid}>
            {cards.map((card, index) => (
              <Link
                to={card.link}
                key={index}
                style={styles.card}
              >
                <div>
                  <p style={styles.cardTitle}>
                    {card.title}
                  </p>

                  <h3 style={styles.number}>
                    {card.value}
                  </h3>
                </div>

                <div style={styles.icon}>
                  {card.icon}
                </div>
              </Link>
            ))}
          </div>

          <div style={styles.section}>
            <h4 style={{
              color: "#3674A5",
              marginBottom: "15px"
            }}>
              Quick Management
            </h4>

            <Link to="/admin/cars" style={styles.button}>
              Manage Cars
            </Link>

            <Link to="/admin/bookings" style={styles.button}>
              Manage Bookings
            </Link>

            <Link to="/admin/users" style={styles.button}>
              View Customers
            </Link>

            <Link to="/admin/drivers" style={styles.button}>
              Manage Drivers
            </Link>

            <Link to="/admin/payments" style={styles.button}>
              View Payments
            </Link>
          </div>
        </>
      )}
    </div>
  );
}

export default AdminDashboard;
