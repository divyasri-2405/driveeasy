
import React, { useState } from "react";
import axios from "axios";
import { Link, useNavigate } from "react-router-dom";
import {
  FaArrowLeft,
  FaCar,
  FaImage,
  FaInfoCircle,
  FaRupeeSign,
  FaPlus,
  FaSave
} from "react-icons/fa";

const API_URL = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

function AddCar() {
  const navigate = useNavigate();

  const [car, setCar] = useState({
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
  });

  const [carimage, setCarimage] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // HANDLE INPUT CHANGES
  const handleChange = (e) => {
    const { name, value } = e.target;

    setCar((previous) => ({
      ...previous,
      [name]: value
    }));
  };

  // HANDLE IMAGE UPLOAD
  const handleImageChange = (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image file.");
      return;
    }

    setError("");
    setCarimage(file);
    setImagePreview(URL.createObjectURL(file));
  };

  // SUBMIT CAR DETAILS
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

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

    const price = Number(car.price_per_day);
    const driverCharge = Number(car.driver_charge || 0);
    const seats = Number(car.seats);

    if (!Number.isFinite(price) || price <= 0) {
      setError("Enter a valid daily rental price.");
      return;
    }

    if (!Number.isFinite(driverCharge) || driverCharge < 0) {
      setError("Enter a valid driver charge.");
      return;
    }

    if (!Number.isInteger(seats) || seats <= 0) {
      setError("Enter a valid number of seats.");
      return;
    }

    if (
      !["available", "unavailable", "maintenance"].includes(
        car.availability
      )
    ) {
      setError("Please select a valid car availability.");
      return;
    }

    const formData = new FormData();

    Object.entries(car).forEach(([key, value]) => {
      formData.append(
        key,
        key === "driver_charge" ? String(driverCharge) : value
      );
    });

    if (carimage) {
      formData.append("carimage", carimage);
    }

    try {
      setLoading(true);

      const response = await axios.post(
        `${API_URL}/admin/cars`,
        formData,
        { withCredentials: true }
      );

      alert(response.data.message || "Car added successfully!");

      navigate("/admin/cars");

    } catch (err) {
      console.error("Add car error:", err.response?.data || err);

      setError(
        err.response?.data?.message ||
        "Unable to add car. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="add-car-page">

      <style>{`
        .add-car-page {
          min-height: 100vh;
          background: #f4f7fb;
          padding: 30px;
          box-sizing: border-box;
          font-family: Arial, sans-serif;
        }

        .add-car-container {
          max-width: 1050px;
          margin: 0 auto;
        }

        .add-back-link {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          color: #2563a6;
          text-decoration: none;
          font-size: 15px;
          font-weight: 600;
          margin-bottom: 24px;
        }

        .add-back-link:hover {
          text-decoration: underline;
        }

        .add-car-header {
          margin-bottom: 25px;
        }

        .add-car-header h2 {
          color: #172b4d;
          font-size: 29px;
          margin: 0 0 8px;
          font-weight: 700;
        }

        .add-car-header p {
          color: #64748b;
          margin: 0;
          font-size: 14px;
        }

        .add-car-card {
          background: white;
          border-radius: 12px;
          padding: 28px;
          box-shadow: 0 3px 12px rgba(0,0,0,0.06);
          margin-bottom: 22px;
        }

        .add-section-title {
          display: flex;
          align-items: center;
          gap: 10px;
          padding-bottom: 15px;
          margin-bottom: 22px;
          border-bottom: 1px solid #e8edf3;
          color: #243b53;
          font-size: 18px;
          font-weight: 700;
        }

        .add-section-title svg {
          color: #3674a5;
        }

        .add-form-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 20px;
        }

        .add-form-group {
          display: flex;
          flex-direction: column;
          min-width: 0;
        }

        .add-form-group.full-width {
          grid-column: 1 / -1;
        }

        .add-form-group label {
          color: #334155;
          font-size: 14px;
          font-weight: 600;
          margin-bottom: 8px;
        }

        .add-form-group input,
        .add-form-group select,
        .add-form-group textarea {
          width: 100%;
          box-sizing: border-box;
          padding: 12px 13px;
          border: 1px solid #d5dde8;
          border-radius: 7px;
          background: white;
          color: #334155;
          font-size: 14px;
          outline: none;
          transition: 0.2s;
        }

        .add-form-group input:focus,
        .add-form-group select:focus,
        .add-form-group textarea:focus {
          border-color: #3674a5;
          box-shadow: 0 0 0 2px rgba(54,116,165,0.1);
        }

        .add-form-group textarea {
          resize: vertical;
          min-height: 115px;
        }

        .add-form-group small {
          color: #94a3b8;
          font-size: 12px;
          margin-top: 6px;
        }

        .add-image-area {
          display: flex;
          align-items: flex-start;
          gap: 25px;
          flex-wrap: wrap;
        }

        .add-image-preview {
          width: 230px;
          height: 155px;
          object-fit: cover;
          border-radius: 9px;
          border: 1px solid #dce4ee;
          background: #f1f5f9;
        }

        .add-image-placeholder {
          width: 230px;
          height: 155px;
          display: flex;
          justify-content: center;
          align-items: center;
          background: #edf3f9;
          border-radius: 9px;
          color: #3674a5;
          font-size: 45px;
        }

        .add-image-upload {
          flex: 1;
          min-width: 220px;
        }

        .add-image-upload input {
          width: 100%;
          box-sizing: border-box;
          padding: 12px;
          border: 1px dashed #aab9ca;
          border-radius: 8px;
          background: #f8fafc;
        }

        .add-alert {
          padding: 13px 16px;
          border-radius: 7px;
          margin-bottom: 18px;
          font-size: 14px;
          background: #fee2e2;
          color: #991b1b;
        }

        .add-form-actions {
          display: flex;
          justify-content: flex-end;
          align-items: center;
          gap: 12px;
          flex-wrap: wrap;
          padding: 10px 0 25px;
        }

        .add-primary-btn,
        .add-cancel-btn {
          display: inline-flex;
          justify-content: center;
          align-items: center;
          gap: 8px;
          padding: 12px 21px;
          border: none;
          border-radius: 7px;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
          text-decoration: none;
        }

        .add-primary-btn {
          background: #2563a6;
          color: white;
        }

        .add-primary-btn:hover {
          background: #194d83;
        }

        .add-cancel-btn {
          background: #e2e8f0;
          color: #334155;
        }

        .add-cancel-btn:hover {
          background: #cbd5e1;
          color: #1e293b;
        }

        .add-primary-btn:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        @media (max-width: 650px) {
          .add-car-page {
            padding: 18px 12px;
          }

          .add-car-card {
            padding: 19px;
          }

          .add-form-grid {
            grid-template-columns: 1fr;
            gap: 16px;
          }

          .add-form-group.full-width {
            grid-column: auto;
          }

          .add-car-header h2 {
            font-size: 24px;
          }

          .add-image-preview,
          .add-image-placeholder {
            width: 100%;
            height: 190px;
          }

          .add-form-actions {
            flex-direction: column-reverse;
            align-items: stretch;
          }

          .add-primary-btn,
          .add-cancel-btn {
            width: 100%;
            box-sizing: border-box;
          }
        }
      `}</style>

      <div className="add-car-container">

        {/* BACK TO MANAGE CARS */}
        <Link to="/admin/cars" className="add-back-link">
          <FaArrowLeft />
          Back to Manage Cars
        </Link>

        {/* PAGE HEADING */}
        <div className="add-car-header">
          <h2>Add New Car</h2>
          <p>
            Enter the vehicle information, rental pricing and image to add a car to DriveEasy.
          </p>
        </div>

        {error && (
          <div className="add-alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>

          {/* BASIC INFORMATION */}
          <div className="add-car-card">
            <div className="add-section-title">
              <FaCar />
              Basic Car Information
            </div>

            <div className="add-form-grid">

              <div className="add-form-group">
                <label>Car Name *</label>
                <input
                  type="text"
                  name="carname"
                  value={car.carname}
                  onChange={handleChange}
                  placeholder="Enter car name"
                  required
                />
              </div>

              <div className="add-form-group">
                <label>Brand *</label>
                <input
                  type="text"
                  name="brand"
                  value={car.brand}
                  onChange={handleChange}
                  placeholder="Enter brand"
                  required
                />
              </div>

              <div className="add-form-group">
                <label>Model</label>
                <input
                  type="text"
                  name="model"
                  value={car.model}
                  onChange={handleChange}
                  placeholder="Enter model"
                />
              </div>

              <div className="add-form-group">
                <label>Registration Number *</label>
                <input
                  type="text"
                  name="registration_no"
                  value={car.registration_no}
                  onChange={handleChange}
                  placeholder="Enter registration number"
                  required
                />
              </div>

              <div className="add-form-group">
                <label>Category</label>
                <select
                  name="carcategory"
                  value={car.carcategory}
                  onChange={handleChange}
                >
                  <option value="">Select category</option>
                  <option value="Hatchback">Hatchback</option>
                  <option value="Sedan">Sedan</option>
                  <option value="SUV">SUV</option>
                  <option value="Luxury">Luxury</option>
                </select>
              </div>

              <div className="add-form-group">
                <label>Number of Seats *</label>
                <input
                  type="number"
                  name="seats"
                  min="1"
                  step="1"
                  value={car.seats}
                  onChange={handleChange}
                  placeholder="Enter seating capacity"
                  required
                />
              </div>

            </div>
          </div>

          {/* VEHICLE DETAILS */}
          <div className="add-car-card">
            <div className="add-section-title">
              <FaInfoCircle />
              Vehicle Details
            </div>

            <div className="add-form-grid">

              <div className="add-form-group">
                <label>Fuel Type</label>
                <select
                  name="fueltype"
                  value={car.fueltype}
                  onChange={handleChange}
                >
                  <option value="">Select fuel type</option>
                  <option value="Petrol">Petrol</option>
                  <option value="Diesel">Diesel</option>
                  <option value="Electric">Electric</option>
                  <option value="Hybrid">Hybrid</option>
                  <option value="CNG">CNG</option>
                </select>
              </div>

              <div className="add-form-group">
                <label>Transmission</label>
                <select
                  name="transmission"
                  value={car.transmission}
                  onChange={handleChange}
                >
                  <option value="">Select transmission</option>
                  <option value="Manual">Manual</option>
                  <option value="Automatic">Automatic</option>
                </select>
              </div>

              <div className="add-form-group">
                <label>Availability *</label>
                <select
                  name="availability"
                  value={car.availability}
                  onChange={handleChange}
                  required
                >
                  <option value="available">Available</option>
                  <option value="unavailable">Unavailable</option>
                  <option value="maintenance">Maintenance</option>
                </select>
              </div>

            </div>
          </div>

          {/* RENTAL PRICING */}
          <div className="add-car-card">
            <div className="add-section-title">
              <FaRupeeSign />
              Rental Pricing
            </div>

            <div className="add-form-grid">

              <div className="add-form-group">
                <label>Price Per Day (₹) *</label>
                <input
                  type="number"
                  name="price_per_day"
                  min="0.01"
                  step="0.01"
                  value={car.price_per_day}
                  onChange={handleChange}
                  placeholder="Enter daily rental price"
                  required
                />
              </div>

              <div className="add-form-group">
                <label>Driver Charge Per Day (₹)</label>
                <input
                  type="number"
                  name="driver_charge"
                  min="0"
                  step="0.01"
                  value={car.driver_charge}
                  onChange={handleChange}
                  placeholder="Enter driver charge"
                />
              </div>

            </div>
          </div>

          {/* DESCRIPTION */}
          <div className="add-car-card">
            <div className="add-section-title">
              <FaInfoCircle />
              Car Description
            </div>

            <div className="add-form-group">
              <label>Car Location</label>
            <input
              type="text"
              name="location"
              value={car.location}
              onChange={handleChange}
              placeholder="City / service location"
              required
            />

            <label>Description</label>
              <textarea
                name="cardescription"
                value={car.cardescription}
                onChange={handleChange}
                placeholder="Enter details about this car..."
              />
            </div>
          </div>

          {/* CAR IMAGE */}
          <div className="add-car-card">
            <div className="add-section-title">
              <FaImage />
              Car Image
            </div>

            <div className="add-image-area">

              {imagePreview ? (
                <img
                  src={imagePreview}
                  alt="Car preview"
                  className="add-image-preview"
                />
              ) : (
                <div className="add-image-placeholder">
                  <FaCar />
                </div>
              )}

              <div className="add-image-upload">
                <div className="add-form-group">
                  <label>Upload Car Image</label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                  />
                  <small>
                    Choose an image file to display this car in DriveEasy.
                  </small>
                </div>
              </div>

            </div>
          </div>

          {/* ACTION BUTTONS */}
          <div className="add-form-actions">

            <Link to="/admin/cars" className="add-cancel-btn">
              Cancel
            </Link>

            <button
              type="submit"
              className="add-primary-btn"
              disabled={loading}
            >
              {loading ? (
                "Adding Car..."
              ) : (
                <>
                  <FaSave />
                  Add Car
                </>
              )}
            </button>

          </div>

        </form>
      </div>
    </div>
  );
}

export default AddCar;
