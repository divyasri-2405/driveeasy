
import React, { useEffect, useState } from "react";
import axios from "axios";
import { Link, useNavigate } from "react-router-dom";

import {
  FaCar,
  FaEdit,
  FaTrash,
  FaPlus,
  FaArrowLeft,
  FaSearch,
  FaGasPump,
  FaUsers,
  FaRupeeSign,
  FaCog,
  FaCalendarAlt,
  FaInfoCircle,
  FaIdCard,
  FaCheckCircle
} from "react-icons/fa";

const API_URL = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

function AdminCars() {

  const navigate = useNavigate();

  const [cars, setCars] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // =====================================
  // GET ALL CARS
  // =====================================

  const getCars = async () => {

    try {

      setLoading(true);
      setError("");

      const res = await axios.get(
        `${API_URL}/admin/cars`,
        { withCredentials: true }
      );

      let carData = [];

      if (Array.isArray(res.data)) {
        carData = res.data;
      } else if (Array.isArray(res.data.cars)) {
        carData = res.data.cars;
      } else if (Array.isArray(res.data.data)) {
        carData = res.data.data;
      } else {
        throw new Error(
          res.data.message || "Invalid cars data received."
        );
      }

      setCars(carData);

    } catch (err) {

      console.error("Get Cars Error:", err);

      setCars([]);

      setError(
        err.response?.data?.error ||
        err.response?.data?.message ||
        err.message ||
        "Unable to load cars."
      );

    } finally {

      setLoading(false);

    }

  };

  useEffect(() => {
    getCars();
  }, []);

  // =====================================
  // DELETE CAR
  // =====================================

  const deleteCar = async (carid) => {

    const confirmDelete = window.confirm(
      "Are you sure you want to delete this car? Previous bookings and payment history will be preserved."
    );

    if (!confirmDelete) return;

    try {

      const res = await axios.delete(
        `${API_URL}/admin/cars/delete/${carid}`,
        { withCredentials: true }
      );

      setMessage(
        res.data.message || "Car deleted successfully."
      );

      setError("");

      await getCars();

    } catch (err) {

      console.error("Delete Car Error:", err);

      setError(
        err.response?.data?.error ||
        err.response?.data?.message ||
        "Unable to delete car."
      );

      setMessage("");

    }

  };

  // =====================================
  // SEARCH CARS
  // =====================================

  const filteredCars = cars.filter((car) => {

    const value = search.toLowerCase();

    return (

      String(car.carname || "").toLowerCase().includes(value) ||

      String(car.brand || "").toLowerCase().includes(value) ||

      String(car.model || "").toLowerCase().includes(value) ||

      String(car.registration_no || "").toLowerCase().includes(value) ||

      String(car.carcategory || "").toLowerCase().includes(value) ||

      String(car.fuel_type || car.fueltype || car.fuel || "")
        .toLowerCase().includes(value) ||

      String(car.transmission || "").toLowerCase().includes(value)

    );

  });

  // =====================================
  // CAR IMAGE URL
  // =====================================

  const getImage = (car) => {

    const image =
      car.carimage ||
      car.image_url ||
      car.image ||
      "";

    if (!image) return "";

    if (
      image.startsWith("http://") ||
      image.startsWith("https://") ||
      image.startsWith("data:")
    ) {
      return image;
    }

    if (image.startsWith("/")) {
      return `${API_URL}${image}`;
    }

    if (image.startsWith("static/")) {
      return `${API_URL}/${image}`;
    }

    return `${API_URL}/static/uploads/${image}`;

  };

  // =====================================
  // GET FUEL TYPE
  // =====================================

  const getFuel = (car) => {

    return (
      car.fuel_type ||
      car.fueltype ||
      car.fuel ||
      "Not specified"
    );

  };

  // =====================================
  // GET SEATING CAPACITY
  // =====================================

  const getSeats = (car) => {

    return (
      car.seating_capacity ??
      car.seats ??
      car.no_of_seats ??
      car.capacity ??
      "Not specified"
    );

  };

  // =====================================
  // GET DESCRIPTION
  // =====================================

  const getDescription = (car) => {

    return (
      car.description ||
      car.car_description ||
      car.cardescription ||
      "No description available."
    );

  };

  // =====================================
  // AVAILABILITY STYLE
  // =====================================

  const getAvailabilityStyle = (availability) => {

    const status = String(availability || "").toLowerCase();

    if (status === "available") {
      return {
        background: "#dcfce7",
        color: "#166534"
      };
    }

    if (status === "maintenance") {
      return {
        background: "#fef3c7",
        color: "#92400e"
      };
    }

    return {
      background: "#fee2e2",
      color: "#991b1b"
    };

  };

  // =====================================
  // LOADING
  // =====================================

  if (loading) {

    return (

      <div style={styles.loading}>
        <div style={styles.loader}></div>
        <h3>Loading cars...</h3>
      </div>

    );

  }

  // =====================================
  // MAIN PAGE
  // =====================================

  return (

    <div style={styles.container}>

      {/* TOP NAVIGATION */}

      <div style={styles.navigation}>

        <button
          type="button"
          onClick={() => navigate("/admin/dashboard")}
          style={styles.backButton}
        >
          <FaArrowLeft />
          Back to Dashboard
        </button>

        <div style={styles.totalBox}>
          <FaCar />
          Total Cars: {cars.length}
        </div>

      </div>

      {/* HEADER */}

      <div style={styles.header}>

        <div>

          <h1 style={styles.heading}>
            Manage Cars
          </h1>

          <p style={styles.subtitle}>
            View and manage all vehicles in your DriveEasy fleet.
          </p>

        </div>

        <Link
          to="/admin/add-car"
          style={styles.addButton}
        >
          <FaPlus />
          Add New Car
        </Link>

      </div>

      {/* SUCCESS MESSAGE */}

      {message && (
        <div style={styles.successMessage}>
          <FaCheckCircle />
          {message}
        </div>
      )}

      {/* ERROR MESSAGE */}

      {error && (
        <div style={styles.errorMessage}>
          {error}
        </div>
      )}

      {/* SEARCH */}

      <div style={styles.searchContainer}>

        <FaSearch color="#64748b" />

        <input
          type="text"
          placeholder="Search by car name, brand, model, fuel or registration..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={styles.searchInput}
        />

      </div>

      <div style={styles.resultText}>
        Showing {filteredCars.length} of {cars.length} cars
      </div>

      {/* CAR CARDS */}

      {filteredCars.length > 0 ? (

        <div style={styles.grid}>

          {filteredCars.map((car) => (

            <div key={car.carid} style={styles.card}>

              {/* CAR IMAGE */}

              <div style={styles.imageContainer}>

                {getImage(car) ? (

                  <img
                    src={getImage(car)}
                    alt={car.carname || "Car"}
                    style={styles.carImage}
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                      e.currentTarget.nextSibling.style.display = "flex";
                    }}
                  />

                ) : null}

                <div
                  style={{
                    ...styles.imageFallback,
                    display: getImage(car) ? "none" : "flex"
                  }}
                >
                  <FaCar size={55} color="#94a3b8" />
                  <span>Car image unavailable</span>
                </div>

                <span
                  style={{
                    ...styles.availability,
                    ...getAvailabilityStyle(car.availability)
                  }}
                >
                  {car.availability || "Unknown"}
                </span>

              </div>

              {/* CAR DETAILS */}

              <div style={styles.cardContent}>

                {/* NAME */}

                <h3 style={styles.carName}>
                  {car.carname || "Unnamed Car"}
                </h3>

                <p style={styles.brand}>
                  {car.brand || "Brand not specified"}
                  {car.model ? ` • ${car.model}` : ""}
                </p>

                {/* REGISTRATION */}

                <div style={styles.registration}>
                  <FaIdCard color="#2563eb" />
                  <span>
                    Registration Number: {car.registration_no || "N/A"}
                  </span>
                </div>

                {/* CATEGORY */}

                <div style={styles.category}>
                  {car.carcategory || car.category || "Category not specified"}
                </div>

                {/* DESCRIPTION */}

                <div style={styles.descriptionBox}>

                  <h4 style={styles.sectionTitle}>
                    <FaInfoCircle />
                    Description
                  </h4>

                  <p style={styles.description}>
                    {getDescription(car)}
                  </p>

                </div>

                {/* SPECIFICATIONS */}

                <h4 style={styles.sectionTitle}>
                  Car Specifications
                </h4>

                <div style={styles.detailsGrid}>

                  <div style={styles.detailItem}>
                    <FaGasPump color="#2563eb" />
                    <div>
                      <span style={styles.detailLabel}>Fuel Type</span>
                      <strong style={styles.detailValue}>
                        {getFuel(car)}
                      </strong>
                    </div>
                  </div>

                  <div style={styles.detailItem}>
                    <FaCog color="#2563eb" />
                    <div>
                      <span style={styles.detailLabel}>Transmission</span>
                      <strong style={styles.detailValue}>
                        {car.transmission || "Not specified"}
                      </strong>
                    </div>
                  </div>

                  <div style={styles.detailItem}>
                    <FaUsers color="#2563eb" />
                    <div>
                      <span style={styles.detailLabel}>Seating Capacity</span>
                      <strong style={styles.detailValue}>
                        {getSeats(car)}
                        {getSeats(car) !== "Not specified" ? " Seats" : ""}
                      </strong>
                    </div>
                  </div>

                  <div style={styles.detailItem}>
                    <FaCar color="#2563eb" />
                    <div>
                      <span style={styles.detailLabel}>Category</span>
                      <strong style={styles.detailValue}>
                        {car.carcategory || car.category || "N/A"}
                      </strong>
                    </div>
                  </div>

                </div>

                {/* PRICE */}

                <div style={styles.priceSection}>

                  <div>
                    <span style={styles.priceLabel}>
                      Rental Price / Day
                    </span>

                    <h2 style={styles.price}>
                      <FaRupeeSign size={17} />
                      {car.price_per_day ?? "N/A"}
                    </h2>
                  </div>

                  <span style={styles.priceUnit}>
                    Per Day
                  </span>

                </div>

                {/* ACTION BUTTONS */}

                <div style={styles.actions}>

                  <Link
                    to={`/admin/edit-car/${car.carid}`}
                    style={styles.editButton}
                  >
                    <FaEdit />
                    Edit Car
                  </Link>

                  <button
                    type="button"
                    onClick={() => deleteCar(car.carid)}
                    style={styles.deleteButton}
                  >
                    <FaTrash />
                    Delete
                  </button>

                </div>

              </div>

            </div>

          ))}

        </div>

      ) : (

        <div style={styles.emptyState}>

          <FaCar size={55} color="#94a3b8" />

          <h3>
            {search ? "No matching cars found" : "No cars available"}
          </h3>

          <p>
            {search
              ? "Try searching with a different keyword."
              : "Add your first car to the DriveEasy collection."}
          </p>

          {!search && (
            <Link to="/admin/add-car" style={styles.addButton}>
              <FaPlus /> Add New Car
            </Link>
          )}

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
    minHeight: "100vh",
    padding: "30px",
    background: "#f1f5f9",
    fontFamily: "Arial, sans-serif"
  },

  navigation: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "12px",
    marginBottom: "30px"
  },

  backButton: {
    display: "inline-flex",
    alignItems: "center",
    gap: "9px",
    background: "#334155",
    color: "white",
    border: "none",
    borderRadius: "8px",
    padding: "11px 17px",
    cursor: "pointer",
    fontSize: "14px",
    fontWeight: "600"
  },

  totalBox: {
    display: "flex",
    alignItems: "center",
    gap: "9px",
    background: "white",
    color: "#1e40af",
    padding: "12px 18px",
    borderRadius: "8px",
    fontWeight: "bold"
  },

  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "20px",
    marginBottom: "25px"
  },

  heading: {
    color: "#0f172a",
    fontSize: "32px",
    fontWeight: "bold",
    margin: "0 0 8px"
  },

  subtitle: {
    color: "#64748b",
    fontSize: "15px",
    margin: 0
  },

  addButton: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "9px",
    background: "#2563eb",
    color: "white",
    padding: "13px 20px",
    borderRadius: "8px",
    textDecoration: "none",
    fontWeight: "bold",
    fontSize: "14px"
  },

  searchContainer: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
    background: "white",
    padding: "13px 17px",
    borderRadius: "10px",
    border: "1px solid #e2e8f0",
    maxWidth: "650px",
    marginBottom: "15px"
  },

  searchInput: {
    border: "none",
    outline: "none",
    width: "100%",
    fontSize: "14px",
    color: "#334155"
  },

  resultText: {
    color: "#64748b",
    fontSize: "13px",
    marginBottom: "20px"
  },

  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))",
    gap: "24px",
    alignItems: "stretch"
  },

  card: {
    background: "white",
    borderRadius: "14px",
    overflow: "hidden",
    boxShadow: "0 4px 15px rgba(15,23,42,0.07)",
    border: "1px solid #e2e8f0",
    display: "flex",
    flexDirection: "column"
  },

  imageContainer: {
    width: "100%",
    height: "205px",
    position: "relative",
    background: "#e2e8f0",
    overflow: "hidden",
    flexShrink: 0
  },

  carImage: {
    width: "100%",
    height: "100%",
    objectFit: "cover",
    display: "block"
  },

  imageFallback: {
    width: "100%",
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "column",
    gap: "10px",
    color: "#64748b",
    fontSize: "13px"
  },

  availability: {
    position: "absolute",
    top: "13px",
    right: "13px",
    padding: "7px 12px",
    borderRadius: "20px",
    fontSize: "11px",
    fontWeight: "bold",
    textTransform: "capitalize"
  },

  cardContent: {
    padding: "19px",
    display: "flex",
    flexDirection: "column",
    flex: 1
  },

  carName: {
    fontSize: "21px",
    color: "#0f172a",
    fontWeight: "bold",
    margin: "0 0 5px"
  },

  brand: {
    color: "#64748b",
    fontSize: "14px",
    margin: "0 0 13px"
  },

  registration: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    background: "#f1f5f9",
    color: "#475569",
    padding: "10px",
    borderRadius: "6px",
    fontSize: "12px",
    marginBottom: "12px"
  },

  category: {
    display: "inline-block",
    alignSelf: "flex-start",
    background: "#dbeafe",
    color: "#1d4ed8",
    padding: "6px 11px",
    borderRadius: "5px",
    fontSize: "12px",
    fontWeight: "bold",
    marginBottom: "16px"
  },

  descriptionBox: {
    background: "#f8fafc",
    border: "1px solid #e2e8f0",
    padding: "12px",
    borderRadius: "8px",
    marginBottom: "17px"
  },

  sectionTitle: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    fontSize: "14px",
    color: "#334155",
    margin: "0 0 12px",
    fontWeight: "bold"
  },

  description: {
    color: "#64748b",
    fontSize: "13px",
    lineHeight: "1.6",
    margin: 0,
    overflowWrap: "anywhere"
  },

  detailsGrid: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: "15px",
    marginBottom: "18px"
  },

  detailItem: {
    display: "flex",
    alignItems: "center",
    gap: "9px",
    minWidth: 0
  },

  detailLabel: {
    display: "block",
    color: "#94a3b8",
    fontSize: "11px",
    marginBottom: "4px"
  },

  detailValue: {
    display: "block",
    color: "#334155",
    fontSize: "12px",
    overflowWrap: "anywhere"
  },

  priceSection: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    borderTop: "1px solid #e2e8f0",
    paddingTop: "14px",
    marginTop: "auto",
    marginBottom: "16px"
  },

  priceLabel: {
    color: "#64748b",
    fontSize: "12px"
  },

  price: {
    display: "flex",
    alignItems: "center",
    gap: "3px",
    color: "#15803d",
    fontSize: "24px",
    margin: "5px 0 0"
  },

  priceUnit: {
    color: "#64748b",
    fontSize: "12px"
  },

  actions: {
    display: "flex",
    gap: "10px"
  },

  editButton: {
    flex: 1,
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    gap: "7px",
    background: "#2563eb",
    color: "white",
    padding: "11px",
    borderRadius: "7px",
    textDecoration: "none",
    fontSize: "13px",
    fontWeight: "bold"
  },

  deleteButton: {
    flex: 1,
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    gap: "7px",
    background: "#dc2626",
    color: "white",
    padding: "11px",
    border: "none",
    borderRadius: "7px",
    cursor: "pointer",
    fontSize: "13px",
    fontWeight: "bold"
  },

  emptyState: {
    background: "white",
    borderRadius: "12px",
    padding: "60px 20px",
    textAlign: "center",
    color: "#64748b"
  },

  successMessage: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    padding: "13px",
    background: "#dcfce7",
    color: "#166534",
    borderRadius: "8px",
    marginBottom: "18px"
  },

  errorMessage: {
    padding: "13px",
    background: "#fee2e2",
    color: "#991b1b",
    borderRadius: "8px",
    marginBottom: "18px"
  },

  loading: {
    minHeight: "70vh",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    color: "#334155"
  },

  loader: {
    width: "35px",
    height: "35px",
    border: "4px solid #cbd5e1",
    borderTop: "4px solid #2563eb",
    borderRadius: "50%",
    marginBottom: "15px"
  }

};

export default AdminCars;
