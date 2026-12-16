
import React from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";

// Common Pages
import Home from "./pages/Home";
import Navbar from "./pages/Navbar";
import Register from "./pages/Register";
import VerifyOtp from "./pages/VerifyOtp";
import Login from "./pages/Login";
import ForgotPassword from "./pages/ForgotPassword";
import NewPassword from "./pages/NewPassword";
import ProtectedRoute from "./pages/ProtectedRoute";
import PageNotFound from "./pages/PageNotFound";

// User Pages
import UserDashboard from "./pages/user/UserDashboard";
import Cars from "./pages/user/Cars";
import CarDetails from "./pages/user/CarDetails";
import Booking from "./pages/user/Booking";
import Payment from "./pages/user/Payment";
import MyBookings from "./pages/user/MyBookings";
import BookingDetails from "./pages/user/BookingDetails";
import BookingHistory from "./pages/user/BookingHistory";
import EditBooking from "./pages/user/EditBooking";
import Profile from "./pages/user/Profile";

// Admin Pages
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminCars from "./pages/admin/AdminCars";
import AddCar from "./pages/admin/AddCar";
import EditCar from "./pages/admin/EditCar";
import AdminBookings from "./pages/admin/AdminBookings";
import AdminUsers from "./pages/admin/AdminUsers";
import AdminDrivers from "./pages/admin/AdminDrivers";
import AdminPayments from "./pages/admin/AdminPayments";

// Driver Pages
import DriverDashboard from "./pages/driver/DriverDashboard";
import AssignedBookings from "./pages/driver/AssignedBookings";

function App() {
  return (
    <BrowserRouter>
      <Navbar />

      <Routes>
        {/* PUBLIC ROUTES */}
        <Route path="/" element={<Home />} />
        <Route path="/register" element={<Register />} />
        <Route path="/verify-otp" element={<VerifyOtp />} />
        <Route path="/login" element={<Login />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/resetpassword/:token" element={<NewPassword />} />

        {/* USER ROUTES */}
        <Route element={<ProtectedRoute allowedRole="user" />}>
          <Route path="/user/dashboard" element={<UserDashboard />} />
          <Route path="/user/cars" element={<Cars />} />
          <Route path="/user/cars/:carid" element={<CarDetails />} />
          <Route path="/user/booking" element={<Booking />} />
          <Route path="/user/payment" element={<Payment />} />
          <Route path="/user/bookings" element={<MyBookings />} />
          <Route path="/user/booking-history" element={<BookingHistory />} />
          <Route path="/user/booking/:bookingid" element={<BookingDetails />} />
          <Route path="/user/booking/:bookingid/edit" element={<EditBooking />} />
          <Route path="/user/profile" element={<Profile />} />
        </Route>

        {/* ADMIN ROUTES */}
        <Route element={<ProtectedRoute allowedRole="admin" />}>
          <Route path="/admin/dashboard" element={<AdminDashboard />} />
          <Route path="/admin/cars" element={<AdminCars />} />
          <Route path="/admin/add-car" element={<AddCar />} />
          <Route path="/admin/edit-car/:carid" element={<EditCar />} />
          <Route path="/admin/bookings" element={<AdminBookings />} />
          <Route path="/admin/users" element={<AdminUsers />} />
          <Route path="/admin/drivers" element={<AdminDrivers />} />
          <Route path="/admin/payments" element={<AdminPayments />} />
        </Route>

        {/* DRIVER ROUTES */}
        <Route element={<ProtectedRoute allowedRole="driver" />}>
          <Route path="/driver/dashboard" element={<DriverDashboard />} />
          <Route path="/driver/bookings" element={<AssignedBookings />} />
        </Route>

        {/* PAGE NOT FOUND */}
        <Route path="*" element={<PageNotFound />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
