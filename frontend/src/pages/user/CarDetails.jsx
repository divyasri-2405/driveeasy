
import React, { useEffect, useState } from "react";
import axios from "axios";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  FaCarSide,
  FaUsers,
  FaGasPump,
  FaCog,
  FaUserTie,
  FaCheckCircle
} from "react-icons/fa";
import CarImage from "../../components/CarImage";

function CarDetails() {
  const { carid } = useParams();
  const navigate = useNavigate();

  const [car, setCar] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    loadCar();
  }, [carid]);

  const loadCar = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await axios.get(`/cars/${carid}`);
      setCar(response.data.car);
    } catch (err) {
      console.error("Car details error:", err.response?.data || err);
      setError(
        err.response?.data?.message || "Unable to load car details."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleBooking = (rentalType) => {
    if (!car) return;

    navigate("/user/booking", {
      state: {
        car,
        rental_type: rentalType
      }
    });
  };

  if (loading) {
    return <div className="text-center p-5">Loading car details...</div>;
  }

  if (error || !car) {
    return (
      <div className="text-center p-5">
        <div className="alert alert-danger">
          {error || "Car not found."}
        </div>

        <button
          className="btn btn-primary"
          onClick={() => navigate("/user/cars")}
        >
          Back to Cars
        </button>

        <Link className="dashboard-link-error" to="/user/dashboard">
          Back to User Dashboard
        </Link>
      </div>
    );
  }

  const carPrice = Number(car.price_per_day || 0);
  const driverCharge = Number(car.driver_charge || 0);
  const withDriverPrice = carPrice + driverCharge;

  return (
    <div className="car-details-page">
      <div className="details-top-actions">
        <Link to="/user/dashboard">← Back to User Dashboard</Link>
        <Link to="/user/cars">← Back to Available Cars</Link>
      </div>

      <div className="details-heading">
        <h1>Car Details</h1>
        <p>
          Check the car information and choose your preferred rental option.
        </p>
      </div>

      <div className="details-container">
        <CarImage
          image={car.carimage}
          alt={car.carname || "Car"}
          className="details-image"
        />

        <div className="details-information">
          <h2>{car.carname}</h2>

          <p className="details-brand">
            {car.brand} {car.model || ""}
                       <p><strong>Service Location:</strong> {car.location || "Not specified"}</p>
          </p>

          <p>
            {car.cardescription ||
              "No description available for this car."}
          </p>

          <div className="details-specifications">
            <div><FaUsers /> {car.seats || "N/A"} Seats</div>
            <div><FaGasPump /> {car.fueltype || "N/A"}</div>
            <div><FaCog /> {car.transmission || "N/A"}</div>
            <div><FaCarSide /> {car.carcategory || "N/A"}</div>
          </div>

          <div className="details-price">
            <div>
              <span>Self-Drive Price</span>
              <h3>
                ₹{carPrice.toLocaleString("en-IN")}
                <small> / day</small>
              </h3>
            </div>

            <div>
              <span>Driver Charge</span>
              <h3>
                ₹{driverCharge.toLocaleString("en-IN")}
                <small> / day</small>
              </h3>
            </div>
          </div>
        </div>
      </div>

      <section className="rental-options">
        <h2>Choose Your Rental Option</h2>

        <p>
          You can book the same car with or without a driver.
        </p>

        <div className="rental-option-cards">
          <div className="rental-option-card">
            <FaCarSide className="option-icon" />

            <h3>Self-Drive</h3>

            <p>
              Drive the car yourself. No driver charge will be added
              to your booking.
            </p>

            <h2 className="option-price">
              ₹{carPrice.toLocaleString("en-IN")}
              <small> / day</small>
            </h2>

            <button onClick={() => handleBooking("self_drive")}>
              Choose Self-Drive
            </button>
          </div>

          <div className="rental-option-card">
            <FaUserTie className="option-icon" />

            <h3>With Driver</h3>

            <p>
              Book the same car with a professional driver.
              Driver charges are added per day.
            </p>

            <h2 className="option-price">
              ₹{withDriverPrice.toLocaleString("en-IN")}
              <small> / day</small>
            </h2>

            <p className="price-breakdown">
              Car ₹{carPrice.toLocaleString("en-IN")}
              {" + "}
              Driver ₹{driverCharge.toLocaleString("en-IN")}
            </p>

            <button onClick={() => handleBooking("with_driver")}>
              Choose With Driver
            </button>
          </div>
        </div>

        <div className="details-note">
          <FaCheckCircle />
          <span>
            Your final amount depends on the rental dates and
            the selected rental option.
          </span>
        </div>
      </section>

      <style>{`
        .car-details-page {
          min-height: 85vh;
          padding: 35px 6%;
          background: #F2F4F7;
        }

        .details-top-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 20px;
          margin-bottom: 22px;
        }

        .details-top-actions a,
        .dashboard-link-error {
          color: #3674A5;
          font-weight: bold;
          text-decoration: none;
        }

        .details-top-actions a:hover,
        .dashboard-link-error:hover {
          text-decoration: underline;
        }

        .details-heading {
          text-align: center;
          margin-bottom: 30px;
        }

        .details-heading h1 {
          color: #3674A5;
          font-size: 32px;
        }

        .details-container {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 30px;
          background: white;
          padding: 25px;
          border-radius: 10px;
          box-shadow: 0 2px 8px #00000010;
        }

        .details-image {
          min-height: 300px;
          width: 100%;
          border-radius: 8px;
          font-size: 90px;
        }

        .details-image img {
          min-height: 300px;
        }

        .details-information h2 {
          color: #3674A5;
        }

        .details-brand {
          color: #777;
        }

        .details-specifications {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 18px;
          margin: 25px 0;
        }

        .details-specifications div {
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .details-specifications svg {
          color: #E69A55;
        }

        .details-price {
          display: flex;
          flex-wrap: wrap;
          gap: 35px;
          border-top: 1px solid #eee;
          padding-top: 20px;
        }

        .details-price span {
          color: #666;
        }

        .details-price h3 {
          color: #4C9A78;
        }

        .details-price small,
        .option-price small {
          font-size: 13px;
          font-weight: normal;
          color: #666;
        }

        .rental-options {
          margin-top: 35px;
          text-align: center;
        }

        .rental-options h2 {
          color: #3674A5;
        }

        .rental-option-cards {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 25px;
          max-width: 850px;
          margin: 25px auto;
        }

        .rental-option-card {
          padding: 30px;
          background: white;
          border-radius: 10px;
          box-shadow: 0 2px 8px #00000010;
        }

        .option-icon {
          color: #E69A55;
          font-size: 42px;
          margin-bottom: 15px;
        }

        .rental-option-card h3 {
          color: #3674A5;
        }

        .rental-option-card p {
          color: #555;
          line-height: 1.6;
        }

        .option-price {
          color: #4C9A78;
          margin: 20px 0;
        }

        .price-breakdown {
          font-size: 13px;
        }

        .rental-option-card button {
          padding: 12px 22px;
          border: none;
          border-radius: 6px;
          background: #4C9A78;
          color: white;
          font-weight: bold;
          cursor: pointer;
        }

        .rental-option-card button:hover {
          background: #3D8062;
        }

        .details-note {
          display: flex;
          justify-content: center;
          gap: 10px;
          margin: 25px 0;
        }

        .details-note svg {
          color: #4C9A78;
        }

        @media(max-width: 750px) {
          .details-container,
          .rental-option-cards {
            grid-template-columns: 1fr;
          }
        }

        @media(max-width: 500px) {
          .car-details-page {
            padding: 25px 4%;
          }

          .details-container {
            padding: 15px;
          }

          .details-specifications {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  );
}

export default CarDetails;
