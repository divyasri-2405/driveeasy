
import React, { useState, useEffect } from "react";
import axios from "axios";
import { useLocation, useNavigate, Link } from "react-router-dom";
import {
  FaCarSide,
  FaLock,
  FaRupeeSign
} from "react-icons/fa";
import CarImage from "../../components/CarImage";

const API_URL = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

function Payment() {
  const location = useLocation();
  const navigate = useNavigate();

  const booking = location.state;

  const bookingId =
    booking?.bookingid ||
    booking?.booking_id ||
    booking?.id;

  const [loading, setLoading] = useState(false);
  const [scriptReady, setScriptReady] = useState(
    typeof window !== "undefined" && !!window.Razorpay
  );

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (window.Razorpay) {
      setScriptReady(true);
      return;
    }

    const existingScript = document.querySelector(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
    );

    if (existingScript) {
      existingScript.addEventListener("load", handleScriptLoad);
      existingScript.addEventListener("error", handleScriptError);

      return () => {
        existingScript.removeEventListener("load", handleScriptLoad);
        existingScript.removeEventListener("error", handleScriptError);
      };
    }

    const script = document.createElement("script");

    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;

    script.onload = handleScriptLoad;
    script.onerror = handleScriptError;

    document.body.appendChild(script);

    return () => {
      script.onload = null;
      script.onerror = null;
    };
  }, []);

  function handleScriptLoad() {
    setScriptReady(!!window.Razorpay);
  }

  function handleScriptError() {
    setError(
      "Unable to load Razorpay. Please check your internet connection and refresh."
    );
    setScriptReady(false);
  }

  function getErrorMessage(err) {
    const data = err.response?.data;

    if (typeof data === "string") {
      return data;
    }

    return (
      data?.message ||
      data?.error ||
      err.message ||
      "Something went wrong. Please try again."
    );
  }

  const handlePayment = async () => {
    if (loading) return;

    setError("");
    setMessage("");

    if (!bookingId) {
      setError(
        "Booking information is missing. Please create your booking again."
      );
      return;
    }

    if (!window.Razorpay || !scriptReady) {
      setError("Razorpay is still loading. Please try again.");
      return;
    }

    try {
      setLoading(true);

      // STEP 1: Create a Razorpay order through Flask.
      const orderResponse = await axios.post(
        `${API_URL}/user/payment/order/${bookingId}`,
        {},
        {
          withCredentials: true,
          headers: {
            "Content-Type": "application/json"
          }
        }
      );

      const orderData = orderResponse.data;

      console.log("Razorpay order response:", orderData);

      if (
        !orderData ||
        !orderData.order_id ||
        !orderData.key_id ||
        !orderData.amount
      ) {
        throw new Error(
          orderData?.message ||
          "The server did not return valid Razorpay order details."
        );
      }

      const amount = Number(orderData.amount);

      if (!Number.isFinite(amount) || amount <= 0) {
        throw new Error("Invalid payment amount received from server.");
      }

      // STEP 2: Get user details for Razorpay checkout.
      let user = null;

      try {
        user = JSON.parse(localStorage.getItem("user") || "null");
      } catch {
        user = null;
      }

      // STEP 3: Configure Razorpay.
      const options = {
        key: orderData.key_id,
        amount: amount,
        currency: orderData.currency || "INR",
        name: "DriveEasy",
        description: "Car Rental Payment",
        order_id: orderData.order_id,

        prefill: {
          name: user?.name || "",
          email: user?.email || ""
        },

        theme: {
          color: "#3674A5"
        },

        // STEP 4: Razorpay returns payment details here.
        handler: async function (response) {
          try {
            setLoading(true);
            setError("");
            setMessage("Verifying your payment. Please wait...");

            const verificationData = {
              bookingid: Number(bookingId),
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature
            };

            console.log("Sending payment verification:", {
              bookingid: verificationData.bookingid,
              razorpay_order_id: verificationData.razorpay_order_id,
              razorpay_payment_id: verificationData.razorpay_payment_id,
              razorpay_signature: "[HIDDEN]"
            });

            // STEP 5: Verify payment with Flask.
            const verifyResponse = await axios.post(
              `${API_URL}/user/payment/verify`,
              verificationData,
              {
                withCredentials: true,
                headers: {
                  "Content-Type": "application/json"
                }
              }
            );

            console.log(
              "Payment verification response:",
              verifyResponse.data
            );

            setError("");
            setMessage(
              verifyResponse.data?.message ||
              "Payment successful. Your booking is confirmed."
            );

            setTimeout(() => {
              navigate("/user/bookings", { replace: true });
            }, 1500);

          } catch (err) {
            console.error(
              "Payment verification failed:",
              err.response?.data || err.message
            );

            setMessage("");
            setError(
              "Payment was submitted, but the server could not confirm it. " +
              getErrorMessage(err) +
              " Please do not pay again until the payment status is checked."
            );
          } finally {
            setLoading(false);
          }
        },

        modal: {
          ondismiss: function () {
            setLoading(false);
            setMessage(
              "Payment window closed. Your booking has not been confirmed."
            );
          }
        }
      };

      // STEP 6: Open Razorpay checkout.
      const paymentObject = new window.Razorpay(options);

      paymentObject.on("payment.failed", function (response) {
        console.error(
          "Razorpay payment failed:",
          response.error
        );

        setLoading(false);
        setMessage("");

        setError(
          response.error?.description ||
          "Payment failed. Please try again."
        );
      });

      paymentObject.open();

    } catch (err) {
      console.error(
        "Unable to create Razorpay order:",
        err.response?.data || err.message
      );

      setMessage("");
      setError(getErrorMessage(err));
      setLoading(false);
    }
  };

  if (!bookingId) {
    return (
      <div className="payment-message">
        <h3>Booking information not found.</h3>
        <p>Please create your booking before making payment.</p>
        <Link to="/user/cars">Browse Cars</Link>
        <Link to="/user/dashboard">Back to User Dashboard</Link>
      </div>
    );
  }

  return (
    <div className="payment-page">

      <div className="payment-top-actions">
        <Link to="/user/dashboard">
          ← Back to User Dashboard
        </Link>

        <Link to="/user/bookings">
          ← My Bookings
        </Link>
      </div>

      <div className="payment-heading">
        <h1>Complete Your Payment</h1>
        <p>
          Review your booking details and continue securely.
        </p>
      </div>

      <div className="payment-container">

        {booking.carimage ? (
          <CarImage
            image={booking.carimage}
            alt={booking.carname || "Selected car"}
            className="payment-car-image"
          />
        ) : (
          <div className="payment-icon">
            <FaCarSide />
          </div>
        )}

        <h2>DriveEasy Booking Payment</h2>

        {booking.carname && (
          <p className="payment-subtitle">
            {booking.carname}
          </p>
        )}

        <p className="payment-subtitle">
          Your selected car rental booking is ready for payment.
        </p>

        <div className="payment-details">

          <div>
            <span>Booking ID</span>
            <strong>{bookingId}</strong>
          </div>

          <div>
            <span>Rental Duration</span>
            <strong>
              {booking.rental_days || 0} Day(s)
            </strong>
          </div>

          <div>
            <span>Car Rental Amount</span>
            <strong>
              ₹{Number(
                booking.car_amount || 0
              ).toLocaleString("en-IN")}
            </strong>
          </div>

          <div>
            <span>Driver Amount</span>
            <strong>
              ₹{Number(
                booking.driver_amount || 0
              ).toLocaleString("en-IN")}
            </strong>
          </div>

          <div className="payment-total">
            <span>Total Amount</span>
            <strong>
              <FaRupeeSign />
              {Number(
                booking.total_amount || 0
              ).toLocaleString("en-IN")}
            </strong>
          </div>

        </div>

        <div className="payment-security">
          <FaLock />
          <span>Secure payment powered by Razorpay</span>
        </div>

        {error && (
          <p className="payment-error">
            {error}
          </p>
        )}

        {message && (
          <p className="payment-success">
            {message}
          </p>
        )}

        <button
          onClick={handlePayment}
          disabled={loading || !scriptReady || !!message}
        >
          {loading
            ? "Please Wait..."
            : !scriptReady
            ? "Loading Payment..."
            : "Pay Now"}
        </button>

        <p className="payment-note">
          Your booking will be confirmed only after successful
          payment verification by the server.
        </p>

      </div>

      <style>{`
        .payment-page {
          min-height: 85vh;
          padding: 35px 5%;
          background-color: #F2F4F7;
        }

        .payment-top-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 20px;
          margin-bottom: 22px;
        }

        .payment-top-actions a {
          color: #3674A5;
          font-weight: bold;
          text-decoration: none;
        }

        .payment-top-actions a:hover {
          text-decoration: underline;
        }

        .payment-heading {
          text-align: center;
          margin-bottom: 30px;
        }

        .payment-heading h1 {
          color: #3674A5;
          margin-bottom: 8px;
        }

        .payment-heading p {
          color: #444444;
        }

        .payment-container {
          max-width: 500px;
          margin: auto;
          padding: 30px;
          background-color: #FFFFFF;
          border-radius: 8px;
          box-shadow: 0 2px 8px rgba(0,0,0,0.07);
          text-align: center;
        }

        .payment-icon {
          font-size: 65px;
          color: #E69A55;
          margin-bottom: 15px;
        }

        .payment-car-image {
          width: 100%;
          height: 190px;
          object-fit: cover;
          border-radius: 7px;
          margin-bottom: 18px;
        }

        .payment-container h2 {
          color: #3674A5;
          margin-bottom: 8px;
        }

        .payment-subtitle {
          color: #777777;
          margin-bottom: 15px;
        }

        .payment-details {
          text-align: left;
          background-color: #F2F4F7;
          padding: 18px;
          border-radius: 6px;
        }

        .payment-details div {
          display: flex;
          justify-content: space-between;
          gap: 12px;
          margin-bottom: 15px;
          color: #444444;
        }

        .payment-total {
          border-top: 1px solid #CCCCCC;
          padding-top: 15px;
          margin-top: 5px;
          font-size: 19px;
        }

        .payment-total strong {
          color: #4C9A78;
        }

        .payment-security {
          display: flex;
          justify-content: center;
          align-items: center;
          gap: 8px;
          margin: 20px 0;
          color: #4C9A78;
          font-size: 14px;
        }

        .payment-container button {
          width: 100%;
          padding: 12px;
          background-color: #4C9A78;
          color: #FFFFFF;
          border: none;
          border-radius: 5px;
          font-size: 16px;
          font-weight: bold;
          cursor: pointer;
        }

        .payment-container button:hover {
          background-color: #3D8062;
        }

        .payment-container button:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .payment-error {
          color: #D93025;
          background: #FDECEC;
          padding: 10px;
          border-radius: 5px;
          margin-bottom: 15px;
          overflow-wrap: anywhere;
        }

        .payment-success {
          color: #4C9A78;
          font-weight: bold;
          margin-bottom: 15px;
        }

        .payment-note {
          color: #777777;
          font-size: 13px;
          margin-top: 15px;
        }

        .payment-message {
          min-height: 70vh;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 12px;
          background-color: #F2F4F7;
          text-align: center;
          padding: 20px;
        }

        .payment-message h3 {
          color: #3674A5;
        }

        .payment-message a {
          color: #4C9A78;
          font-weight: bold;
        }

        @media (max-width: 550px) {
          .payment-container {
            padding: 20px;
          }

          .payment-details div {
            font-size: 14px;
          }

          .payment-page {
            padding: 25px 4%;
          }
        }
      `}</style>

    </div>
  );
}

export default Payment;
