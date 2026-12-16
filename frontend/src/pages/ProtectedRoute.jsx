
import React from "react";
import { Navigate, Outlet } from "react-router-dom";

function ProtectedRoute({ allowedRole }) {

  const user = JSON.parse(localStorage.getItem("user") || "null");
  const admin = JSON.parse(localStorage.getItem("admin") || "null");
  const driver = JSON.parse(localStorage.getItem("driver") || "null");

  let loggedInUser = null;

  if (user) {
    loggedInUser = user;
  } else if (admin) {
    loggedInUser = admin;
  } else if (driver) {
    loggedInUser = driver;
  }

  if (!loggedInUser) {
    return <Navigate to="/login" replace />;
  }

  if (loggedInUser.role !== allowedRole) {
    if (loggedInUser.role === "admin") {
      return <Navigate to="/admin/dashboard" replace />;
    } else if (loggedInUser.role === "driver") {
      return <Navigate to="/driver/dashboard" replace />;
    } else {
      return <Navigate to="/user/dashboard" replace />;
    }
  }

  return <Outlet />;
}

export default ProtectedRoute;
