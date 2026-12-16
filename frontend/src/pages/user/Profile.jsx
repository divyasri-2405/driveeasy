import React, { useEffect, useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";

const API_URL = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

function Profile() {
  const [form, setForm] = useState({ name: "", email: "", phone: "", address: "" });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        const res = await axios.get(`${API_URL}/user/profile`, { withCredentials: true });
        const p = res.data.profile || {};
        setForm({
          name: p.name || "",
          email: p.email || "",
          phone: p.phone || "",
          address: p.address || ""
        });
      } catch (err) {
        setError(err.response?.data?.message || "Unable to load your profile.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const save = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");

    if (!form.name.trim()) {
      setError("Name cannot be empty.");
      return;
    }

    if (form.phone && !/^\d{10,15}$/.test(form.phone.trim())) {
      setError("Phone number must contain 10 to 15 digits.");
      return;
    }

    try {
      setSaving(true);
      const res = await axios.put(
        `${API_URL}/user/profile`,
        { name: form.name.trim(), phone: form.phone.trim(), address: form.address.trim() },
        { withCredentials: true }
      );

      const stored = JSON.parse(localStorage.getItem("user") || "null");
      if (stored) {
        localStorage.setItem("user", JSON.stringify({ ...stored, name: form.name.trim() }));
      }

      setMessage(res.data.message || "Profile updated.");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to update profile.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="pf-page">
      <div className="pf-card">
        <Link to="/user/dashboard" className="pf-back">← Back to User Dashboard</Link>
        <h1>My Profile</h1>

        {loading ? (
          <p>Loading...</p>
        ) : (
          <form onSubmit={save}>
            <label>Name</label>
            <input name="name" value={form.name} onChange={change} maxLength={50} required />

            <label>Email (cannot be changed)</label>
            <input value={form.email} readOnly />

            <label>Phone</label>
            <input name="phone" value={form.phone} onChange={change} inputMode="numeric" />

            <label>Address</label>
            <input name="address" value={form.address} onChange={change} maxLength={255} />

            {error && <p className="pf-error">{error}</p>}
            {message && <p className="pf-ok">{message}</p>}

            <button type="submit" disabled={saving}>
              {saving ? "Saving..." : "Save Profile"}
            </button>
          </form>
        )}
      </div>

      <style>{`
        .pf-page { min-height: 85vh; padding: 35px 6%; background: #F2F4F7; }
        .pf-card { max-width: 520px; margin: auto; background: #fff; padding: 28px; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,.06); }
        .pf-card h1 { color: #3674A5; margin: 14px 0 20px; }
        .pf-back { color: #3674A5; font-weight: bold; text-decoration: none; }
        .pf-card label { display: block; font-weight: bold; color: #444; margin-bottom: 6px; }
        .pf-card input { width: 100%; box-sizing: border-box; padding: 11px; border: 1px solid #ccc; border-radius: 5px; margin-bottom: 18px; }
        .pf-card input[readonly] { background: #F2F4F7; color: #666; }
        .pf-card button { width: 100%; padding: 12px; background: #4C9A78; color: #fff; border: 0; border-radius: 5px; font-weight: bold; font-size: 16px; cursor: pointer; }
        .pf-card button:disabled { opacity: .6; }
        .pf-error { color: #D93025; }
        .pf-ok { color: #2e7d5b; font-weight: bold; }
      `}</style>
    </div>
  );
}

export default Profile;
