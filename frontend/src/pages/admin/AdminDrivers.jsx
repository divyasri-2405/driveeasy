
import React, { useEffect, useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";

const API_URL = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

function AdminDrivers() {
  const [drivers, setDrivers] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [selectedDriver, setSelectedDriver] = useState(null);
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    license_no: "",
    experience: "",
    availability: "available",
  });

  const fetchDrivers = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await axios.get(
        `${API_URL}/admin/drivers`,
        { withCredentials: true }
      );

      const data = response.data;
      const driverList = Array.isArray(data)
        ? data
        : data.drivers || [];

      setDrivers(
        driverList.map((driver) => ({
          driverid: driver.driverid ?? "",
          name: driver.name ?? driver.drivername ?? "N/A",
          email: driver.email ?? driver.driveremail ?? "N/A",
          phone: driver.phone ?? driver.driverphone ?? "N/A",
          license_no: driver.license_no ?? "N/A",
          experience: driver.experience ?? "N/A",
          availability: driver.availability ?? "N/A",
        }))
      );
    } catch (err) {
      console.error("Drivers fetch error:", err);
      setError(
        err.response?.data?.message ||
        "Unable to fetch drivers."
      );
      setDrivers([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDrivers();
  }, []);

  const openEditModal = (driver) => {
    setSelectedDriver(driver);

    setFormData({
      license_no: driver.license_no === "N/A" ? "" : driver.license_no,
      experience: driver.experience === "N/A" ? "" : driver.experience,
      availability:
        driver.availability === "N/A"
          ? "available"
          : driver.availability,
    });
  };

  const closeEditModal = () => {
    setSelectedDriver(null);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const updateDriver = async (e) => {
    e.preventDefault();

    if (!selectedDriver?.driverid) {
      setError("Driver information is missing. Cannot update this driver.");
      return;
    }

    setSaving(true);
    setError("");

    try {
      const response = await axios.put(
        `${API_URL}/admin/drivers/${selectedDriver.driverid}`,
        {
          license_no: formData.license_no,
          experience: Number(formData.experience),
          availability: formData.availability,
        },
        { withCredentials: true }
      );

      if (response.data?.status === false) {
        setError(response.data.message || "Unable to update driver.");
        return;
      }

      alert(response.data?.message || "Driver updated successfully!");

      closeEditModal();
      await fetchDrivers();

    } catch (err) {
      console.error("Driver update error:", err);
      setError(
        err.response?.data?.message ||
        "Unable to update driver."
      );
    } finally {
      setSaving(false);
    }
  };

  const filteredDrivers = drivers.filter((driver) => {
    const searchText = search.toLowerCase();

    return (
      driver.name.toLowerCase().includes(searchText) ||
      driver.email.toLowerCase().includes(searchText) ||
      driver.phone.toLowerCase().includes(searchText) ||
      driver.license_no.toLowerCase().includes(searchText) ||
      String(driver.experience).toLowerCase().includes(searchText) ||
      driver.availability.toLowerCase().includes(searchText)
    );
  });

  return (
    <div className="admin-drivers-page">
      <style>{`
        .admin-drivers-page {
          min-height: 100vh;
          background: #f4f7fb;
          padding: 30px;
          box-sizing: border-box;
          font-family: Arial, sans-serif;
        }

        .drivers-container {
          max-width: 1250px;
          margin: 0 auto;
        }

        .back-dashboard {
          display: inline-block;
          margin-bottom: 22px;
          color: #2563a6;
          text-decoration: none;
          font-weight: 600;
          font-size: 15px;
        }

        .back-dashboard:hover {
          text-decoration: underline;
        }

        .drivers-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 15px;
          margin-bottom: 25px;
        }

        .drivers-header h2 {
          color: #172b4d;
          margin: 0;
          font-size: 28px;
        }

        .drivers-search {
          display: flex;
          gap: 10px;
          flex-wrap: wrap;
        }

        .drivers-search input {
          padding: 11px 14px;
          width: 260px;
          max-width: 100%;
          border: 1px solid #cbd5e1;
          border-radius: 7px;
          outline: none;
          font-size: 14px;
        }

        .drivers-search input:focus {
          border-color: #3674a5;
        }

        .refresh-btn {
          padding: 11px 18px;
          background: #2563a6;
          color: white;
          border: none;
          border-radius: 7px;
          cursor: pointer;
          font-weight: 600;
        }

        .refresh-btn:hover {
          background: #194d83;
        }

        .drivers-table-wrapper {
          width: 100%;
          overflow-x: auto;
          background: white;
          border-radius: 10px;
          box-shadow: 0 3px 12px rgba(0,0,0,0.07);
        }

        .drivers-table {
          width: 100%;
          border-collapse: collapse;
          min-width: 900px;
        }

        .drivers-table th {
          background: #e8eef6;
          color: #243b53;
          padding: 15px;
          text-align: left;
          font-size: 14px;
          white-space: nowrap;
        }

        .drivers-table td {
          padding: 14px 15px;
          border-bottom: 1px solid #e5eaf0;
          color: #475569;
          font-size: 14px;
        }

        .drivers-table tr:hover td {
          background: #f8fafc;
        }

        .edit-btn {
          padding: 8px 15px;
          background: #2563a6;
          color: white;
          border: none;
          border-radius: 6px;
          cursor: pointer;
          font-weight: 600;
        }

        .edit-btn:hover {
          background: #194d83;
        }

        .drivers-message {
          text-align: center;
          padding: 25px;
          color: #64748b;
        }

        .drivers-error {
          color: #c62828;
          margin-bottom: 15px;
        }

        .modal-overlay {
          position: fixed;
          inset: 0;
          background: rgba(15, 23, 42, 0.55);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 15px;
          z-index: 1000;
        }

        .driver-modal {
          background: white;
          width: 100%;
          max-width: 450px;
          padding: 28px;
          border-radius: 12px;
          box-shadow: 0 10px 30px rgba(0,0,0,0.2);
        }

        .driver-modal h3 {
          margin: 0 0 22px;
          color: #172b4d;
        }

        .driver-form-group {
          margin-bottom: 17px;
        }

        .driver-form-group label {
          display: block;
          margin-bottom: 7px;
          color: #334155;
          font-weight: 600;
          font-size: 14px;
        }

        .driver-form-group input,
        .driver-form-group select {
          width: 100%;
          padding: 11px;
          box-sizing: border-box;
          border: 1px solid #cbd5e1;
          border-radius: 7px;
          font-size: 14px;
        }

        .driver-modal-actions {
          display: flex;
          justify-content: flex-end;
          gap: 10px;
          margin-top: 22px;
        }

        .save-btn,
        .cancel-btn {
          padding: 10px 18px;
          border: none;
          border-radius: 7px;
          cursor: pointer;
          font-weight: 600;
        }

        .save-btn {
          background: #2563a6;
          color: white;
        }

        .save-btn:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .cancel-btn {
          background: #e2e8f0;
          color: #334155;
        }

        @media (max-width: 600px) {
          .admin-drivers-page {
            padding: 18px 12px;
          }

          .drivers-header h2 {
            font-size: 23px;
          }

          .drivers-search {
            width: 100%;
          }

          .drivers-search input {
            flex: 1;
            width: 100%;
          }

          .driver-modal {
            padding: 20px;
          }
        }
      `}</style>

      <div className="drivers-container">
        <Link to="/admin/dashboard" className="back-dashboard">
          ← Back to Dashboard
        </Link>

        <div className="drivers-header">
          <h2>Manage Drivers</h2>

          <div className="drivers-search">
            <input
              type="text"
              placeholder="Search drivers..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            <button
              className="refresh-btn"
              onClick={fetchDrivers}
              disabled={loading}
            >
              {loading ? "Loading..." : "Refresh"}
            </button>
          </div>
        </div>

        {error && <p className="drivers-error">{error}</p>}

        <div className="drivers-table-wrapper">
          <table className="drivers-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Phone</th>
                <th>License Number</th>
                <th>Experience</th>
                <th>Availability</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7" className="drivers-message">
                    Loading drivers...
                  </td>
                </tr>
              ) : filteredDrivers.length === 0 ? (
                <tr>
                  <td colSpan="7" className="drivers-message">
                    No drivers found.
                  </td>
                </tr>
              ) : (
                filteredDrivers.map((driver, index) => (
                  <tr key={driver.driverid || index}>
                    <td>{driver.name}</td>
                    <td>{driver.email}</td>
                    <td>{driver.phone}</td>
                    <td>{driver.license_no}</td>
                    <td>{driver.experience}</td>
                    <td>{driver.availability}</td>
                    <td>
                      <button
                        className="edit-btn"
                        onClick={() => openEditModal(driver)}
                      >
                        Edit
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {selectedDriver && (
          <div className="modal-overlay">
            <div className="driver-modal">
              <h3>Edit Driver</h3>

              <form onSubmit={updateDriver}>
                <div className="driver-form-group">
                  <label>License Number</label>
                  <input
                    type="text"
                    name="license_no"
                    value={formData.license_no}
                    onChange={handleInputChange}
                    required
                  />
                </div>

                <div className="driver-form-group">
                  <label>Experience (Years)</label>
                  <input
                    type="number"
                    name="experience"
                    min="0"
                    value={formData.experience}
                    onChange={handleInputChange}
                    required
                  />
                </div>

                <div className="driver-form-group">
                  <label>Availability</label>
                  <select
                    name="availability"
                    value={formData.availability}
                    onChange={handleInputChange}
                  >
                    <option value="available">Available</option>
                    <option value="unavailable">Unavailable</option>
                  </select>
                </div>

                <div className="driver-modal-actions">
                  <button
                    type="button"
                    className="cancel-btn"
                    onClick={closeEditModal}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="save-btn"
                    disabled={saving}
                  >
                    {saving ? "Saving..." : "Save Changes"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default AdminDrivers;
