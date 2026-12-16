
import React, { useEffect, useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";
import CarImage from "../../components/CarImage";

function Cars() {
  const [cars, setCars] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [locationFilter, setLocationFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    getCars();
  }, []);

  const getCars = async () => {
    try {
      setLoading(true);
      setError("");

      const res = await axios.get("/cars", {
        withCredentials: true
      });

      if (res.data.status === true && Array.isArray(res.data.cars)) {
        setCars(res.data.cars);
      } else {
        setCars([]);
        setError(res.data.message || "Unable to load available cars.");
      }
    } catch (err) {
      setCars([]);
      setError(
        err.response?.data?.message || "Unable to load available cars."
      );
    } finally {
      setLoading(false);
    }
  };

  const filteredCars = cars.filter((car) => {
    const searchValue = search.toLowerCase();

    const matchesSearch =
      car.carname?.toLowerCase().includes(searchValue) ||
      car.brand?.toLowerCase().includes(searchValue) ||
      car.model?.toLowerCase().includes(searchValue);

    const matchesCategory =
      category === "" || car.carcategory === category;

    const matchesLocation =
      locationFilter === "" || car.location === locationFilter;

    return matchesSearch && matchesCategory && matchesLocation;
  });

  const locations = [
    ...new Set(cars.map((car) => car.location).filter(Boolean))
  ].sort();

  return (
    <>
      <div className="cars-page">

        <div className="cars-container">

          {/* BACK BUTTON */}
          <div className="cars-top-actions">
            <Link to="/user/dashboard" className="dashboard-back">
              ← Back to User Dashboard
            </Link>
          </div>

          {/* PAGE HEADING */}
          <div className="cars-heading">
            <h1>Explore Our Cars</h1>
            <p>
              Choose your preferred car and enjoy a comfortable journey
              with DriveEasy.
            </p>
          </div>

          {/* SEARCH AND FILTER */}
          <div className="cars-filter-box">

            <div className="filter-field search-field">
              <label>Search Cars</label>
              <input
                type="text"
                placeholder="Search by car name, brand or model"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <div className="filter-field category-field">
              <label>Car Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                <option value="">All Categories</option>
                <option value="Hatchback">Hatchback</option>
                <option value="Sedan">Sedan</option>
                <option value="SUV">SUV</option>
                <option value="Luxury">Luxury</option>
              </select>
            </div>

            <div className="filter-field category-field">
              <label>Car Location</label>
              <select
                value={locationFilter}
                onChange={(e) => setLocationFilter(e.target.value)}
              >
                <option value="">All Locations</option>
                {locations.map((place) => (
                  <option key={place} value={place}>
                    {place}
                  </option>
                ))}
              </select>
            </div>

          </div>

          {/* RESULTS COUNT */}
          {!loading && !error && (
            <div className="cars-results">
              <h3>Available Cars</h3>
              <span>{filteredCars.length} Cars Found</span>
            </div>
          )}

          {/* LOADING */}
          {loading && (
            <div className="cars-message">
              <div className="loader"></div>
              <p>Loading available cars...</p>
            </div>
          )}

          {/* ERROR */}
          {error && !loading && (
            <div className="cars-message cars-error">
              <p>{error}</p>
              <button onClick={getCars}>Try Again</button>
            </div>
          )}

          {/* NO CARS */}
          {!loading && !error && filteredCars.length === 0 && (
            <div className="cars-message">
              <h3>No Cars Found</h3>
              <p>Please try another search or category.</p>
            </div>
          )}

          {/* CAR CARDS */}
          {!loading && !error && filteredCars.length > 0 && (
            <div className="cars-grid">

              {filteredCars.map((car) => (
                <div className="car-card" key={car.carid}>

                  <Link
                    to={`/user/cars/${car.carid}`}
                    className="car-image-link"
                  >
                    <div className="car-image-container">
                      <CarImage
                        image={car.carimage}
                        alt={car.carname || "Car"}
                        className="car-image"
                      />
                    </div>
                  </Link>

                  <div className="car-card-body">
                    <h3>{car.carname}</h3>
                              <p className="car-location">Available at: {car.location || "Location not set"}</p>

                    <Link
                      to={`/user/cars/${car.carid}`}
                      className="view-details-btn"
                    >
                      View Details →
                    </Link>
                  </div>

                </div>
              ))}

            </div>
          )}

        </div>
      </div>

      <style>{`
        .cars-page {
          min-height: 85vh;
          padding: 38px 25px 55px;
          background: #F2F4F7;
        }

        .cars-container {
          max-width: 1150px;
          margin: 0 auto;
        }

        .cars-top-actions {
          margin-bottom: 30px;
        }

        .dashboard-back {
          display: inline-block;
          color: #3674A5;
          font-size: 15px;
          font-weight: 600;
          text-decoration: none;
          transition: 0.2s;
        }

        .dashboard-back:hover {
          color: #24577F;
          text-decoration: underline;
        }

        .cars-heading {
          text-align: center;
          margin: 0 auto 35px;
        }

        .cars-heading h1 {
          color: #3674A5;
          font-size: 34px;
          font-weight: 700;
          margin-bottom: 12px;
        }

        .cars-heading p {
          color: #555;
          font-size: 16px;
          line-height: 1.7;
          margin: 0;
        }

        .cars-filter-box {
          display: flex;
          align-items: flex-end;
          gap: 22px;
          padding: 25px;
          background: #FFFFFF;
          border-radius: 12px;
          box-shadow: 0 3px 12px rgba(0,0,0,0.06);
          margin-bottom: 35px;
        }

        .filter-field {
          display: flex;
          flex-direction: column;
          gap: 10px;
        }

        .search-field {
          flex: 1;
        }

        .category-field {
          width: 240px;
        }

        .filter-field label {
          color: #333;
          font-size: 14px;
          font-weight: 600;
        }

        .filter-field input,
        .filter-field select {
          width: 100%;
          height: 46px;
          padding: 0 14px;
          border: 1px solid #D5D9DE;
          border-radius: 7px;
          background: #FFFFFF;
          color: #333;
          font-size: 14px;
          outline: none;
          transition: 0.2s;
        }

        .filter-field input:focus,
        .filter-field select:focus {
          border-color: #3674A5;
          box-shadow: 0 0 0 3px rgba(54,116,165,0.10);
        }

        .cars-results {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 15px;
          margin-bottom: 22px;
        }

        .cars-results h3 {
          color: #3674A5;
          font-size: 21px;
          font-weight: 700;
          margin: 0;
        }

        .cars-results span {
          color: #4C9A78;
          font-size: 14px;
          font-weight: 600;
        }

        .cars-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 26px;
        }

        .car-card {
          background: #FFFFFF;
          border-radius: 12px;
          overflow: hidden;
          box-shadow: 0 3px 12px rgba(0,0,0,0.07);
          transition: transform 0.25s ease, box-shadow 0.25s ease;
        }

        .car-card:hover {
          transform: translateY(-5px);
          box-shadow: 0 8px 20px rgba(0,0,0,0.12);
        }

        .car-image-link {
          display: block;
          text-decoration: none;
        }

        .car-image-container {
          width: 100%;
          height: 215px;
          overflow: hidden;
          background: #FFFFFF;
        }

        .car-image {
          display: block;
          width: 100%;
          height: 100%;
          object-fit: cover;
          transition: transform 0.35s ease;
        }

        .car-card:hover .car-image {
          transform: scale(1.04);
        }

        .car-card-body {
          padding: 19px 18px 21px;
          text-align: center;
        }

        .car-card-body h3 {
          color: #3674A5;
          font-size: 19px;
          font-weight: 700;
          margin: 0 0 17px;
        }

        .view-details-btn {
          display: inline-block;
          padding: 11px 24px;
          background: #4C9A78;
          color: #FFFFFF;
          border-radius: 6px;
          font-size: 14px;
          font-weight: 600;
          text-decoration: none;
          transition: 0.2s;
        }

        .view-details-btn:hover {
          background: #397D60;
          color: #FFFFFF;
          transform: translateY(-2px);
        }

        .cars-message {
          padding: 45px 20px;
          background: #FFFFFF;
          border-radius: 10px;
          text-align: center;
          color: #555;
          box-shadow: 0 3px 12px rgba(0,0,0,0.05);
        }

        .cars-message h3 {
          color: #3674A5;
          margin-bottom: 10px;
        }

        .cars-message p {
          margin-bottom: 0;
        }

        .cars-error {
          color: #D93025;
        }

        .cars-error button {
          margin-top: 18px;
          padding: 10px 25px;
          border: none;
          border-radius: 6px;
          background: #4C9A78;
          color: #FFFFFF;
          font-weight: 600;
          cursor: pointer;
        }

        .loader {
          width: 35px;
          height: 35px;
          border: 4px solid #E2E8EF;
          border-top-color: #3674A5;
          border-radius: 50%;
          animation: cars-spin 0.8s linear infinite;
          margin: 0 auto 15px;
        }

        @keyframes cars-spin {
          to {
            transform: rotate(360deg);
          }
        }

        @media (max-width: 900px) {
          .cars-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 600px) {
          .cars-page {
            padding: 25px 16px 40px;
          }

          .cars-heading h1 {
            font-size: 27px;
          }

          .cars-heading p {
            font-size: 14px;
          }

          .cars-filter-box {
            flex-direction: column;
            align-items: stretch;
            gap: 18px;
            padding: 20px;
          }

          .category-field {
            width: 100%;
          }

          .cars-grid {
            grid-template-columns: 1fr;
            gap: 20px;
          }

          .car-image-container {
            height: 220px;
          }

          .cars-results h3 {
            font-size: 18px;
          }
        }
      `}</style>
    </>
  );
}

export default Cars;
