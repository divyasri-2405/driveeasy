
import React, { useState, useEffect } from "react";
import { FaCarSide } from "react-icons/fa";

export const getCarImageUrl = (image) => {
  if (!image) return "";

  const value = String(image)
    .trim()
    .replace(/\\/g, "/");

  if (!value) return "";

  // Already a complete image URL
  if (/^(https?:\/\/|data:)/i.test(value)) {
    return value;
  }

  const base = (
    import.meta.env.VITE_API_URL || ""
  ).replace(/\/+$/, "");

  const clean = value.replace(/^\/+/, "");

  let path = "";

  if (clean.startsWith("static/")) {
    path = `/${clean}`;
  } else if (clean.startsWith("uploads/")) {
    path = `/static/${clean}`;
  } else {
    path = `/static/uploads/${clean}`;
  }

  return `${base}${path}`;
};

function CarImage({
  image,
  alt = "Car",
  className = ""
}) {
  const [failed, setFailed] = useState(false);

  const imageUrl = getCarImageUrl(image);

  // Reset image error when a different image is supplied
  useEffect(() => {
    setFailed(false);
  }, [image]);

  return (
    <div className={`car-image-wrapper ${className}`}>

      {imageUrl && !failed ? (
        <img
          src={imageUrl}
          alt={alt}
          onError={() => setFailed(true)}
        />
      ) : (
        <FaCarSide className="car-image-fallback" />
      )}

      <style>{`

        .car-image-wrapper {
          display: flex;
          justify-content: center;
          align-items: center;
          overflow: hidden;
          background: #E8EDF4;
          color: #3674A5;
        }

        .car-image-wrapper img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
        }

        .car-image-fallback {
          font-size: 65px;
        }

      `}</style>

    </div>
  );
}

export default CarImage;
