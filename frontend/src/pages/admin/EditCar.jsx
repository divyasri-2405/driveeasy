
import React, { useEffect, useState } from "react";
import axios from "axios";
import { Link, useNavigate, useParams } from "react-router-dom";

import {
  FaArrowLeft,
  FaCar,
  FaEdit,
  FaGasPump,
  FaUsers,
  FaCog,
  FaRupeeSign,
  FaImage,
  FaTrash,
  FaSave,
  FaInfoCircle,
  FaIdCard,
  FaCheckCircle
} from "react-icons/fa";

const API_URL = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

const emptyCar = {
  carname: "",
  brand: "",
  model: "",
  registration_no: "",
  carcategory: "",
  fueltype: "",
  transmission: "",
  seats: "",
  price_per_day: "",
  driver_charge: "0",
  cardescription: "",
  location: "",
  availability: "available"
};

function EditCar() {

  const { carid } = useParams();
  const navigate = useNavigate();

  const [car, setCar] = useState(emptyCar);
  const [currentImage, setCurrentImage] = useState("");
  const [newImage, setNewImage] = useState(null);
  const [previewImage, setPreviewImage] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // =====================================
  // IMAGE URL
  // =====================================

  const getImageUrl = (image) => {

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
  // LOAD CAR DETAILS
  // =====================================

  const loadCar = async () => {

    try {

      setLoading(true);
      setError("");

      const response = await axios.get(
        `${API_URL}/cars/${carid}`,
        { withCredentials: true }
      );

      const existingCar = response.data.car;

      if (!existingCar) {
        throw new Error("Car details were not returned by the server.");
      }

      setCar({

        carname: existingCar.carname ?? "",
        brand: existingCar.brand ?? "",
        model: existingCar.model ?? "",
        registration_no: existingCar.registration_no ?? "",

        carcategory: existingCar.carcategory ?? "",
        fueltype: existingCar.fueltype ?? "",
        transmission: existingCar.transmission ?? "",

        seats: existingCar.seats ?? "",

        price_per_day: existingCar.price_per_day ?? "",
        driver_charge: existingCar.driver_charge ?? 0,

        cardescription: existingCar.cardescription ?? "",
        location: existingCar.location ?? "",

        availability: existingCar.availability ?? "available"

      });

      const image = getImageUrl(existingCar.carimage || "");

      setCurrentImage(image);
      setPreviewImage(image);

    } catch (err) {

      console.error("Load car error:", err.response?.data || err);

      setError(
        err.response?.data?.message ||
        err.response?.data?.error ||
        err.message ||
        "Unable to load car details."
      );

    } finally {

      setLoading(false);

    }

  };

  useEffect(() => {
    loadCar();
  }, [carid]);

  // =====================================
  // HANDLE INPUT CHANGE
  // =====================================

  const handleChange = (e) => {

    const { name, value } = e.target;

    setCar((previous) => ({
      ...previous,
      [name]: value
    }));

  };

  // =====================================
  // HANDLE IMAGE CHANGE
  // =====================================

  const handleImageChange = (e) => {

    const file = e.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image file.");
      e.target.value = "";
      return;
    }

    setError("");

    setNewImage(file);

    const imagePreview = URL.createObjectURL(file);

    setPreviewImage(imagePreview);

  };

  // =====================================
  // UPDATE CAR
  // =====================================

  const handleUpdate = async (e) => {

    e.preventDefault();

    setError("");
    setMessage("");

    if (
      !car.carname.trim() ||
      !car.brand.trim() ||
      !car.registration_no.trim() ||
      !car.seats ||
      !car.price_per_day
    ) {

      setError("Please fill all required fields.");
      return;

    }

    const seats = Number(car.seats);
    const price = Number(car.price_per_day);
    const driverCharge = Number(car.driver_charge || 0);

    if (!Number.isInteger(seats) || seats <= 0) {
      setError("Enter a valid number of seats.");
      return;
    }

    if (!Number.isFinite(price) || price <= 0) {
      setError("Enter a valid daily rental price.");
      return;
    }

    if (!Number.isFinite(driverCharge) || driverCharge < 0) {
      setError("Driver charge cannot be negative.");
      return;
    }

    const formData = new FormData();

    Object.entries(car).forEach(([key, value]) => {

      formData.append(
        key,
        key === "driver_charge"
          ? String(driverCharge)
          : String(value)
      );

    });

    if (newImage) {
      formData.append("carimage", newImage);
    }

    try {

      setSaving(true);

      const response = await axios.put(
        `${API_URL}/admin/cars/${carid}`,
        formData,
        {
          withCredentials: true
        }
      );

      alert(
        response.data.message ||
        "Car updated successfully!"
      );

      navigate("/admin/cars");

    } catch (err) {

      console.error("Update car error:", err.response?.data || err);

      setError(
        err.response?.data?.message ||
        err.response?.data?.error ||
        "Unable to update car details."
      );

    } finally {

      setSaving(false);

    }

  };

  // =====================================
  // DELETE CAR
  // =====================================

  const handleDelete = async () => {

    const confirmed = window.confirm(

      `DELETE CAR CONFIRMATION

Car Name: ${car.carname}
Brand: ${car.brand}
Model: ${car.model || "Not specified"}
Registration Number: ${car.registration_no}

This will mark the car as deleted.
Previous booking and payment history will be preserved.

Are you sure you want to continue?`

    );

    if (!confirmed) return;

    try {

      setDeleting(true);
      setError("");

      const response = await axios.delete(
        `${API_URL}/admin/cars/delete/${carid}`,
        { withCredentials: true }
      );

      alert(
        response.data.message ||
        "Car deleted successfully."
      );

      navigate("/admin/cars");

    } catch (err) {

      console.error("Delete car error:", err.response?.data || err);

      setError(
        err.response?.data?.error ||
        err.response?.data?.message ||
        "Unable to delete this car."
      );

    } finally {

      setDeleting(false);

    }

  };

  // =====================================
  // LOADING
  // =====================================

  if (loading) {

    return (
      <div style={styles.loading}>
        Loading existing car details...
      </div>
    );

  }

  // =====================================
  // ERROR PAGE
  // =====================================

  if (error && !car.carname) {

    return (

      <div style={styles.errorPage}>

        <div style={styles.errorBox}>

          <h3>Unable to load car</h3>

          <p>{error}</p>

          <button
            onClick={loadCar}
            style={styles.updateButton}
          >
            Try Again
          </button>

          <Link
            to="/admin/cars"
            style={styles.cancelButton}
          >
            Back to Manage Cars
          </Link>

        </div>

      </div>

    );

  }

  // =====================================
  // MAIN PAGE
  // =====================================

  return (

    <div style={styles.container}>

      <div style={styles.wrapper}>

        {/* TOP HEADER */}

        <div style={styles.topHeader}>

          <Link
            to="/admin/cars"
            style={styles.backButton}
          >
            <FaArrowLeft />
            Back to Manage Cars
          </Link>

          <span style={styles.adminLabel}>
            DriveEasy Admin
          </span>

        </div>

        {/* PAGE TITLE */}

        <div style={styles.pageHeader}>

          <div style={styles.titleIcon}>
            <FaEdit />
          </div>

          <div>

            <h1 style={styles.heading}>
              Edit Car Details
            </h1>

            <p style={styles.subtitle}>
              Update your vehicle information, specifications and pricing.
            </p>

          </div>

        </div>

        {/* ERROR MESSAGE */}

        {error && (

          <div style={styles.errorMessage}>
            {error}
          </div>

        )}

        {/* SUCCESS MESSAGE */}

        {message && (

          <div style={styles.successMessage}>
            <FaCheckCircle />
            {message}
          </div>

        )}

        <form onSubmit={handleUpdate}>

          {/* BASIC INFORMATION */}

          <div style={styles.section}>

            <div style={styles.sectionHeader}>

              <div style={styles.sectionIcon}>
                <FaCar />
              </div>

              <div>

                <h3 style={styles.sectionHeading}>
                  Basic Information
                </h3>

                <p style={styles.sectionSubtitle}>
                  Enter the main details of your vehicle.
                </p>

              </div>

            </div>

            <div style={styles.grid}>

              <div>
                <label style={styles.label}>Car Name *</label>

                <input
                  type="text"
                  name="carname"
                  value={car.carname}
                  onChange={handleChange}
                  style={styles.input}
                  placeholder="Enter car name"
                  required
                />
              </div>

              <div>
                <label style={styles.label}>Brand *</label>

                <input
                  type="text"
                  name="brand"
                  value={car.brand}
                  onChange={handleChange}
                  style={styles.input}
                  placeholder="Enter brand"
                  required
                />
              </div>

              <div>
                <label style={styles.label}>Model</label>

                <input
                  type="text"
                  name="model"
                  value={car.model}
                  onChange={handleChange}
                  style={styles.input}
                  placeholder="Enter model"
                />
              </div>

              <div>
                <label style={styles.label}>
                  Registration Number *
                </label>

                <input
                  type="text"
                  name="registration_no"
                  value={car.registration_no}
                  onChange={handleChange}
                  style={styles.input}
                  placeholder="Enter registration number"
                  required
                />
              </div>

              <div>
                <label style={styles.label}>Car Category</label>

                <select
                  name="carcategory"
                  value={car.carcategory}
                  onChange={handleChange}
                  style={styles.input}
                >
                  <option value="">Select category</option>
                  <option value="Hatchback">Hatchback</option>
                  <option value="Sedan">Sedan</option>
                  <option value="SUV">SUV</option>
                  <option value="Luxury">Luxury</option>
                  <option value="MUV">MUV</option>
                </select>
              </div>

              <div>
                <label style={styles.label}>Availability</label>

                <select
                  name="availability"
                  value={car.availability}
                  onChange={handleChange}
                  style={styles.input}
                >
                  <option value="available">Available</option>
                  <option value="unavailable">Unavailable</option>
                  <option value="maintenance">Maintenance</option>
                </select>
              </div>

            </div>

          </div>

          {/* SPECIFICATIONS */}

          <div style={styles.section}>

            <div style={styles.sectionHeader}>

              <div style={styles.sectionIcon}>
                <FaCog />
              </div>

              <div>

                <h3 style={styles.sectionHeading}>
                  Car Specifications
                </h3>

                <p style={styles.sectionSubtitle}>
                  Update fuel, transmission and seating details.
                </p>

              </div>

            </div>

            <div style={styles.grid}>

              <div>

                <label style={styles.label}>
                  <FaGasPump /> Fuel Type
                </label>

                <select
                  name="fueltype"
                  value={car.fueltype}
                  onChange={handleChange}
                  style={styles.input}
                >
                  <option value="">Select fuel type</option>
                  <option value="Petrol">Petrol</option>
                  <option value="Diesel">Diesel</option>
                  <option value="Electric">Electric</option>
                  <option value="Hybrid">Hybrid</option>
                  <option value="CNG">CNG</option>
                </select>

              </div>

              <div>

                <label style={styles.label}>
                  <FaCog /> Transmission
                </label>

                <select
                  name="transmission"
                  value={car.transmission}
                  onChange={handleChange}
                  style={styles.input}
                >
                  <option value="">Select transmission</option>
                  <option value="Manual">Manual</option>
                  <option value="Automatic">Automatic</option>
                </select>

              </div>

              <div>

                <label style={styles.label}>
                  <FaUsers /> Seating Capacity *
                </label>

                <input
                  type="number"
                  name="seats"
                  value={car.seats}
                  onChange={handleChange}
                  style={styles.input}
                  min="1"
                  step="1"
                  placeholder="Enter number of seats"
                  required
                />

              </div>

            </div>

          </div>

          {/* PRICING */}

          <div style={styles.section}>

            <div style={styles.sectionHeader}>

              <div style={styles.sectionIcon}>
                <FaRupeeSign />
              </div>

              <div>

                <h3 style={styles.sectionHeading}>
                  Pricing Details
                </h3>

                <p style={styles.sectionSubtitle}>
                  Set rental prices for your vehicle.
                </p>

              </div>

            </div>

            <div style={styles.grid}>

              <div>

                <label style={styles.label}>
                  Price Per Day (₹) *
                </label>

                <input
                  type="number"
                  name="price_per_day"
                  value={car.price_per_day}
                  onChange={handleChange}
                  style={styles.input}
                  min="1"
                  step="0.01"
                  placeholder="Enter daily rental price"
                  required
                />

              </div>

              <div>

                <label style={styles.label}>
                  Driver Charge Per Day (₹)
                </label>

                <input
                  type="number"
                  name="driver_charge"
                  value={car.driver_charge}
                  onChange={handleChange}
                  style={styles.input}
                  min="0"
                  step="0.01"
                  placeholder="Enter driver charge"
                />

              </div>

            </div>

          </div>

          {/* DESCRIPTION */}

          <div style={styles.section}>

            <div style={styles.sectionHeader}>

              <div style={styles.sectionIcon}>
                <FaInfoCircle />
              </div>

              <div>

                <h3 style={styles.sectionHeading}>
                  Car Description
                </h3>

                <p style={styles.sectionSubtitle}>
                  Describe the features and condition of the car.
                </p>

              </div>

            </div>

            <label>Car Location</label>
            <input
              type="text"
              name="location"
              value={car.location}
              onChange={handleChange}
              placeholder="City / service location"
              required
            />

            <label style={styles.label}>
              Description
            </label>

            <textarea
              name="cardescription"
              value={car.cardescription}
              onChange={handleChange}
              style={styles.textarea}
              placeholder="Enter complete car description..."
              rows="5"
            />

          </div>

          {/* CAR IMAGE */}

          <div style={styles.section}>

            <div style={styles.sectionHeader}>

              <div style={styles.sectionIcon}>
                <FaImage />
              </div>

              <div>

                <h3 style={styles.sectionHeading}>
                  Car Image
                </h3>

                <p style={styles.sectionSubtitle}>
                  View your current image or upload a replacement.
                </p>

              </div>

            </div>

            <div style={styles.imageArea}>

              <div style={styles.imagePreview}>

                {previewImage ? (

                  <img
                    src={previewImage}
                    alt={car.carname}
                    style={styles.carImage}
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
                  />

                ) : (

                  <div style={styles.noImage}>
                    <FaCar size={45} />
                    <p>No car image available</p>
                  </div>

                )}

              </div>

              <div style={styles.uploadArea}>

                <label style={styles.label}>
                  Choose New Car Image
                </label>

                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  style={styles.fileInput}
                />

                <p style={styles.uploadHint}>
                  Upload a JPG, JPEG, PNG or WebP image.
                  Leave this empty to keep the current image.
                </p>

                {newImage && (
                  <p style={styles.selectedFile}>
                    Selected: {newImage.name}
                  </p>
                )}

              </div>

            </div>

          </div>

          {/* ACTION BUTTONS */}

          <div style={styles.footer}>

            <button
              type="submit"
              disabled={saving || deleting}
              style={{
                ...styles.updateButton,
                opacity: saving || deleting ? 0.6 : 1
              }}
            >
              <FaSave />
              {saving ? "Updating Car..." : "Update Car"}
            </button>

            <button
              type="button"
              disabled={saving || deleting}
              onClick={handleDelete}
              style={{
                ...styles.deleteButton,
                opacity: saving || deleting ? 0.6 : 1
              }}
            >
              <FaTrash />
              {deleting ? "Deleting..." : "Delete Car"}
            </button>

            <Link
              to="/admin/cars"
              style={styles.cancelButton}
            >
              Cancel
            </Link>

          </div>

        </form>

      </div>

    </div>

  );

}

// =====================================
// STYLES
// =====================================

const styles = {

  container: {
    minHeight: "100vh",
    background: "#f1f5f9",
    padding: "30px 18px",
    fontFamily: "Arial, sans-serif"
  },

  wrapper: {
    maxWidth: "1050px",
    margin: "auto"
  },

  topHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "15px",
    marginBottom: "25px"
  },

  backButton: {
    display: "inline-flex",
    alignItems: "center",
    gap: "9px",
    background: "#334155",
    color: "white",
    padding: "11px 17px",
    borderRadius: "7px",
    textDecoration: "none",
    fontSize: "14px",
    fontWeight: "bold"
  },

  adminLabel: {
    color: "#64748b",
    fontSize: "13px",
    fontWeight: "bold"
  },

  pageHeader: {
    display: "flex",
    alignItems: "center",
    gap: "17px",
    marginBottom: "28px"
  },

  titleIcon: {
    width: "55px",
    height: "55px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background: "#dbeafe",
    color: "#2563eb",
    borderRadius: "12px",
    fontSize: "23px"
  },

  heading: {
    color: "#0f172a",
    fontSize: "29px",
    margin: "0 0 6px",
    fontWeight: "bold"
  },

  subtitle: {
    color: "#64748b",
    fontSize: "14px",
    margin: 0
  },

  section: {
    background: "white",
    borderRadius: "12px",
    padding: "25px",
    marginBottom: "20px",
    boxShadow: "0 3px 12px rgba(15,23,42,0.05)",
    border: "1px solid #e2e8f0"
  },

  sectionHeader: {
    display: "flex",
    alignItems: "center",
    gap: "13px",
    marginBottom: "23px",
    paddingBottom: "16px",
    borderBottom: "1px solid #e2e8f0"
  },

  sectionIcon: {
    width: "42px",
    height: "42px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background: "#eff6ff",
    color: "#2563eb",
    borderRadius: "9px",
    fontSize: "17px"
  },

  sectionHeading: {
    color: "#1e293b",
    fontSize: "18px",
    fontWeight: "bold",
    margin: "0 0 5px"
  },

  sectionSubtitle: {
    color: "#94a3b8",
    fontSize: "12px",
    margin: 0
  },

  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))",
    gap: "20px"
  },

  label: {
    display: "block",
    color: "#334155",
    fontSize: "13px",
    fontWeight: "bold",
    marginBottom: "8px"
  },

  input: {
    width: "100%",
    boxSizing: "border-box",
    padding: "12px 13px",
    border: "1px solid #cbd5e1",
    borderRadius: "7px",
    outline: "none",
    fontSize: "14px",
    color: "#334155",
    background: "white"
  },

  textarea: {
    width: "100%",
    boxSizing: "border-box",
    padding: "13px",
    border: "1px solid #cbd5e1",
    borderRadius: "7px",
    outline: "none",
    fontSize: "14px",
    color: "#334155",
    resize: "vertical",
    lineHeight: "1.6"
  },

  imageArea: {
    display: "grid",
    gridTemplateColumns: "minmax(220px, 300px) 1fr",
    gap: "25px",
    alignItems: "center"
  },

  imagePreview: {
    height: "190px",
    borderRadius: "10px",
    background: "#f1f5f9",
    border: "1px solid #e2e8f0",
    overflow: "hidden"
  },

  carImage: {
    width: "100%",
    height: "100%",
    objectFit: "cover"
  },

  noImage: {
    height: "100%",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "column",
    color: "#94a3b8",
    fontSize: "13px"
  },

  uploadArea: {
    minWidth: 0
  },

  fileInput: {
    display: "block",
    width: "100%",
    boxSizing: "border-box",
    padding: "11px",
    border: "1px solid #cbd5e1",
    borderRadius: "7px",
    background: "#f8fafc"
  },

  uploadHint: {
    color: "#94a3b8",
    fontSize: "12px",
    lineHeight: "1.6",
    marginTop: "10px"
  },

  selectedFile: {
    color: "#15803d",
    fontSize: "12px",
    fontWeight: "bold"
  },

  footer: {
    display: "flex",
    justifyContent: "flex-end",
    flexWrap: "wrap",
    gap: "12px",
    background: "white",
    padding: "20px",
    borderRadius: "10px",
    border: "1px solid #e2e8f0"
  },

  updateButton: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "9px",
    background: "#16a34a",
    color: "white",
    border: "none",
    padding: "12px 20px",
    borderRadius: "7px",
    fontWeight: "bold",
    cursor: "pointer"
  },

  deleteButton: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "9px",
    background: "#dc2626",
    color: "white",
    border: "none",
    padding: "12px 20px",
    borderRadius: "7px",
    fontWeight: "bold",
    cursor: "pointer"
  },

  cancelButton: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    background: "#64748b",
    color: "white",
    padding: "12px 20px",
    borderRadius: "7px",
    textDecoration: "none",
    fontWeight: "bold"
  },

  errorMessage: {
    background: "#fee2e2",
    color: "#991b1b",
    border: "1px solid #fecaca",
    padding: "13px",
    borderRadius: "7px",
    marginBottom: "18px"
  },

  successMessage: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    background: "#dcfce7",
    color: "#166534",
    padding: "13px",
    borderRadius: "7px",
    marginBottom: "18px"
  },

  loading: {
    minHeight: "70vh",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    color: "#334155",
    fontSize: "18px"
  },

  errorPage: {
    minHeight: "70vh",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    padding: "20px",
    background: "#f1f5f9"
  },

  errorBox: {
    background: "white",
    padding: "30px",
    borderRadius: "10px",
    maxWidth: "500px",
    width: "100%"
  }

};

export default EditCar;
