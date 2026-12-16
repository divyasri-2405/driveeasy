
import React, { useEffect, useRef, useState } from "react";
import axios from "axios";

import {
  FaCarSide,
  FaCalendarCheck,
  FaUserTie
} from "react-icons/fa";

import CarImage from "../components/CarImage";

function Home() {
  const [cars, setCars] = useState([]);
  const [showCars, setShowCars] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [carsLoaded, setCarsLoaded] = useState(false);

  const carsSectionRef = useRef(null);

  // Fetch cars from backend
  const fetchCars = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await axios.get("/cars", {
        withCredentials: true
      });

      if (
        response.data.status === true &&
        Array.isArray(response.data.cars)
      ) {
        setCars(response.data.cars);
        setCarsLoaded(true);
      } else {
        setCars([]);
        setError("Unable to load car details.");
      }
    } catch (err) {
      console.error("Error fetching cars:", err);
      setError("Unable to load cars. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Explore Cars button
  const handleExploreCars = () => {
    if (showCars) {
      setShowCars(false);
      return;
    }

    setShowCars(true);

    if (!carsLoaded) {
      fetchCars();
    }
  };

  // Scroll to car section
  useEffect(() => {
    if (showCars && carsSectionRef.current) {
      setTimeout(() => {
        carsSectionRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "start"
        });
      }, 150);
    }
  }, [showCars]);

  return (
    <>
      <style>{`
        * {
          box-sizing: border-box;
        }

        .home-page {
          width: 100%;
          min-height: 100vh;
          background: #f5f7fa;
          font-family: Arial, sans-serif;
        }

        /* Welcome Banner */

        .home-banner {
          min-height: 430px;
          background: #E8EDF4;
          display: flex;
          align-items: center;
          justify-content: center;
          text-align: center;
          padding: 50px 20px;
        }

        .home-banner-content {
          max-width: 850px;
          margin: auto;
        }

        .home-banner h1 {
          font-size: 42px;
          color: #17365D;
          margin-bottom: 20px;
          font-weight: 700;
        }

        .home-banner p {
          font-size: 18px;
          line-height: 1.7;
          color: #4b5563;
          margin-bottom: 30px;
        }

        .home-button {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          padding: 14px 30px;
          background: #2563a6;
          color: white;
          border: none;
          border-radius: 7px;
          font-size: 16px;
          font-weight: 600;
          cursor: pointer;
          transition: 0.3s;
        }

        .home-button:hover {
          background: #173f70;
          transform: translateY(-2px);
        }

        /* Cars Section */

        .home-cars-section {
          padding: 55px 6%;
          background: #ffffff;
          scroll-margin-top: 20px;
        }

        .home-cars-heading {
          text-align: center;
          margin-bottom: 35px;
        }

        .home-cars-heading h2 {
          font-size: 32px;
          color: #17365D;
          margin-bottom: 12px;
        }

        .home-cars-heading p {
          color: #64748b;
          font-size: 16px;
        }

        .home-cars-grid {
          max-width: 1200px;
          margin: auto;
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 25px;
        }

        .home-car-card {
          background: #ffffff;
          border: 1px solid #e2e8f0;
          border-radius: 12px;
          overflow: hidden;
          box-shadow: 0 4px 14px rgba(0, 0, 0, 0.07);
          transition: 0.3s;
        }

        .home-car-card:hover {
          transform: translateY(-5px);
          box-shadow: 0 9px 22px rgba(0, 0, 0, 0.12);
        }

        .home-car-image {
          width: 100%;
          height: 230px;
        }

        .home-car-content {
          padding: 20px;
          text-align: center;
        }

        .home-car-content h3 {
          color: #17365D;
          font-size: 22px;
          margin: 0;
        }

        .home-loading,
        .home-error,
        .home-no-cars {
          text-align: center;
          padding: 35px 15px;
          color: #475569;
          font-size: 16px;
        }

        .home-error {
          color: #dc2626;
        }

        .home-retry-button {
          margin-top: 15px;
          padding: 10px 22px;
          border: none;
          border-radius: 6px;
          background: #2563a6;
          color: white;
          cursor: pointer;
          font-size: 14px;
        }

        /* Why Choose Us */

        .home-features {
          padding: 60px 6%;
          text-align: center;
          background: #f5f7fa;
        }

        .home-features h2 {
          font-size: 32px;
          color: #17365D;
          margin-bottom: 40px;
        }

        .home-feature-grid {
          max-width: 1100px;
          margin: auto;
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 25px;
        }

        .home-feature-card {
          background: white;
          padding: 30px 22px;
          border-radius: 10px;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.06);
          transition: 0.3s;
        }

        .home-feature-card:hover {
          transform: translateY(-5px);
        }

        .home-feature-icon {
          font-size: 35px;
          color: #2563a6;
          margin-bottom: 17px;
        }

        .home-feature-card h3 {
          color: #17365D;
          font-size: 19px;
          margin-bottom: 12px;
        }

        .home-feature-card p {
          color: #64748b;
          font-size: 14px;
          line-height: 1.7;
        }

        /* Footer */

        .drive-footer {
          background: #17365D;
          color: white;
          text-align: center;
          padding: 22px 15px;
          font-size: 14px;
        }

        /* Responsive Design */

        @media (max-width: 900px) {
          .home-cars-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .home-feature-grid {
            grid-template-columns: repeat(2, 1fr);
          }
        }

        @media (max-width: 600px) {
          .home-banner {
            min-height: 380px;
          }

          .home-banner h1 {
            font-size: 30px;
          }

          .home-banner p {
            font-size: 15px;
          }

          .home-cars-grid {
            grid-template-columns: 1fr;
          }

          .home-feature-grid {
            grid-template-columns: 1fr;
          }

          .home-cars-heading h2,
          .home-features h2 {
            font-size: 26px;
          }
        }
      `}</style>

      <div className="home-page">

        {/* Welcome Banner */}

        <section className="home-banner">
          <div className="home-banner-content">

            <h1>Welcome to DriveEasy</h1>

            <p>
              Your journey, your choice. Find the perfect car for
              your travel needs with DriveEasy. Enjoy a comfortable
              and convenient car rental experience.
            </p>

            <button
              className="home-button"
              onClick={handleExploreCars}
            >
              <FaCarSide />
              {showCars ? "Hide Cars" : "Explore Cars"}
            </button>

          </div>
        </section>

        {/* Cars Section */}

        {showCars && (
          <section
            className="home-cars-section"
            ref={carsSectionRef}
          >

            <div className="home-cars-heading">
              <h2>Explore Our Cars</h2>

              <p>
                Discover our collection of cars and find
                the perfect vehicle for your journey.
              </p>
            </div>

            {loading && (
              <div className="home-loading">
                Loading cars...
              </div>
            )}

            {error && (
              <div className="home-error">
                {error}

                <br />

                <button
                  className="home-retry-button"
                  onClick={fetchCars}
                >
                  Try Again
                </button>
              </div>
            )}

            {!loading && !error && cars.length === 0 && carsLoaded && (
              <div className="home-no-cars">
                No cars are currently available.
              </div>
            )}

            {!loading && !error && cars.length > 0 && (
              <div className="home-cars-grid">

                {cars.map((car) => (
                  <div
                    className="home-car-card"
                    key={car.carid}
                  >

                    <CarImage
                      image={car.carimage}
                      alt={car.carname || "Car"}
                      className="home-car-image"
                    />

                    <div className="home-car-content">
                      <h3>{car.carname}</h3>
                    </div>

                  </div>
                ))}

              </div>
            )}

          </section>
        )}

        {/* Why Choose DriveEasy */}

        <section className="home-features">

          <h2>Why Choose DriveEasy?</h2>

          <div className="home-feature-grid">

            <div className="home-feature-card">
              <FaCarSide className="home-feature-icon" />

              <h3>Wide Range of Cars</h3>

              <p>
                Choose from a variety of vehicles that suit
                your travel needs and preferences.
              </p>
            </div>

            <div className="home-feature-card">
              <FaCalendarCheck className="home-feature-icon" />

              <h3>Easy Booking</h3>

              <p>
                Enjoy a simple and convenient process
                for planning your journeys.
              </p>
            </div>

            <div className="home-feature-card">
              <FaUserTie className="home-feature-icon" />

              <h3>Reliable Service</h3>

              <p>
                We aim to provide a comfortable,
                dependable, and pleasant experience.
              </p>
            </div>

          </div>

        </section>

        {/* Footer */}

        <footer className="drive-footer">
          © 2026 DriveEasy. All Rights Reserved.
        </footer>

      </div>
    </>
  );
}

export default Home;
