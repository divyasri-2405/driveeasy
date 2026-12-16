
import React from "react";
import { Link } from "react-router-dom";
import {
  FaCarSide,
  FaCalendarCheck,
  FaHistory,
  FaUser
} from "react-icons/fa";

function UserDashboard() {

  const user = JSON.parse(localStorage.getItem("user") || "null");

  return (
    <div className="user-dashboard">

      <div className="dashboard-welcome">
        <div>
          <h1>
            Welcome, {user?.name || "User"}!
          </h1>

          <p>
            Manage your car rentals easily with DriveEasy.
            Find your preferred car and plan your next journey.
          </p>

          <Link to="/user/cars" className="browse-button">
            Browse Cars
          </Link>
        </div>

        <div className="welcome-icon">
          <FaCarSide />
        </div>
      </div>

      <div className="dashboard-heading">
        <h2>Your Dashboard</h2>
        <p>Choose an option to continue.</p>
      </div>

      <div className="dashboard-cards">

        <div className="dashboard-card">
          <div className="card-icon">
            <FaCarSide />
          </div>

          <h3>Browse Cars</h3>

          <p>
            Explore available cars and view their details,
            rental prices and features.
          </p>

          <Link to="/user/cars">
            View Cars
          </Link>
        </div>

        <div className="dashboard-card">
          <div className="card-icon">
            <FaCalendarCheck />
          </div>

          <h3>My Bookings</h3>

          <p>
            View your bookings and check their current status.
          </p>

          <Link to="/user/bookings">
            View Bookings
          </Link>
        </div>

        <div className="dashboard-card">
          <div className="card-icon">
            <FaHistory />
          </div>

          <h3>Booking History</h3>

          <p>
            Check your previous rental details and payment records.
          </p>

         <Link to="/user/booking-history">
  Booking History
</Link>
        </div>

      </div>

      <div className="dashboard-profile">
        <div className="profile-icon">
          <FaUser />
        </div>

        <div>
          <h3>Account Information</h3>

          <p>
            <strong>Name:</strong> {user?.name || "Not available"}
          </p>
          <p>
            <Link to="/user/profile">Edit name, phone and address</Link>
          </p>

          <p>
            <strong>Email:</strong> {user?.email || "Not available"}
          </p>

          <p>
            <strong>Account Type:</strong> User
          </p>
        </div>
      </div>

      <style>{`
        .user-dashboard {
          min-height: 85vh;
          padding: 35px 6%;
          background-color: #F2F4F7;
        }

        .dashboard-welcome {
          background-color: #E8EDF4;
          padding: 40px;
          border-radius: 10px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 25px;
        }

        .dashboard-welcome h1 {
          color: #3674A5;
          font-size: 32px;
          margin-bottom: 12px;
        }

        .dashboard-welcome p {
          color: #444444;
          line-height: 1.7;
          max-width: 600px;
          margin-bottom: 22px;
        }

        .browse-button {
          display: inline-block;
          padding: 11px 22px;
          background-color: #4C9A78;
          color: #FFFFFF;
          border-radius: 5px;
          font-weight: bold;
        }

        .browse-button:hover {
          background-color: #3D8062;
          color: #FFFFFF;
        }

        .welcome-icon {
          font-size: 100px;
          color: #E69A55;
          padding: 20px;
        }

        .dashboard-heading {
          margin-top: 35px;
          margin-bottom: 20px;
        }

        .dashboard-heading h2 {
          color: #3674A5;
          margin-bottom: 8px;
        }

        .dashboard-heading p {
          color: #444444;
        }

        .dashboard-cards {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 22px;
        }

        .dashboard-card {
          background-color: #FFFFFF;
          padding: 25px;
          border-radius: 8px;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
        }

        .card-icon {
          font-size: 35px;
          color: #E69A55;
          margin-bottom: 15px;
        }

        .dashboard-card h3 {
          color: #3674A5;
          margin-bottom: 12px;
        }

        .dashboard-card p {
          color: #444444;
          line-height: 1.6;
          min-height: 75px;
        }

        .dashboard-card a {
          display: inline-block;
          margin-top: 10px;
          color: #4C9A78;
          font-weight: bold;
        }

        .dashboard-profile {
          display: flex;
          align-items: center;
          gap: 22px;
          background-color: #FFFFFF;
          padding: 25px;
          margin-top: 30px;
          border-radius: 8px;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
        }

        .profile-icon {
          font-size: 40px;
          color: #3674A5;
        }

        .dashboard-profile h3 {
          color: #3674A5;
          margin-bottom: 12px;
        }

        .dashboard-profile p {
          color: #444444;
          margin-bottom: 6px;
        }

        @media (max-width: 850px) {
          .dashboard-cards {
            grid-template-columns: repeat(2, 1fr);
          }
        }

        @media (max-width: 600px) {
          .dashboard-welcome {
            padding: 25px;
          }

          .dashboard-welcome h1 {
            font-size: 25px;
          }

          .welcome-icon {
            display: none;
          }

          .dashboard-cards {
            grid-template-columns: 1fr;
          }

          .dashboard-profile {
            align-items: flex-start;
          }
        }
      `}</style>

    </div>
  );
}

export default UserDashboard;
