
import React from "react";
import { Link } from "react-router-dom";

function PageNotFound() {
  return (
    <div className="container text-center py-5">
      <h1 style={{ color: "#426B83" }}>
        404 - Page Not Found
      </h1>

      <p style={{ color: "#52616A" }}>
        The page you are looking for does not exist.
      </p>

      <Link
        to="/"
        className="btn text-white"
        style={{ backgroundColor: "#65A69B" }}
      >
        Go to Home
      </Link>
    </div>
  );
}

export default PageNotFound;
