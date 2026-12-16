-- DriveEasy schema.sql
-- Safe combined setup for a fresh OR existing DriveEasy database.
-- MySQL 8.x. Back up an existing database before running.

CREATE DATABASE IF NOT EXISTS driveeasy037
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE driveeasy037;

CREATE TABLE IF NOT EXISTS users (
    userid BINARY(16) PRIMARY KEY,
    username VARCHAR(50) NOT NULL,
    useremail VARCHAR(100) NOT NULL UNIQUE,
    userphone VARCHAR(15) UNIQUE,
    useraddress VARCHAR(255),
    userpassword VARCHAR(255) NOT NULL,
    otp VARCHAR(10),
    expiry DATETIME,
    status ENUM('active','inactive') DEFAULT 'inactive',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS admins (
    adminid BINARY(16) PRIMARY KEY,
    adminname VARCHAR(50) NOT NULL,
    adminemail VARCHAR(100) NOT NULL UNIQUE,
    adminphone VARCHAR(15) UNIQUE,
    adminaddress VARCHAR(255),
    adminpassword VARCHAR(255) NOT NULL,
    otp VARCHAR(10),
    expiry DATETIME,
    status ENUM('active','inactive') DEFAULT 'inactive',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS drivers (
    driverid BINARY(16) PRIMARY KEY,
    drivername VARCHAR(50) NOT NULL,
    driveremail VARCHAR(100) NOT NULL UNIQUE,
    driverphone VARCHAR(15) UNIQUE,
    driveraddress VARCHAR(255),
    driverpassword VARCHAR(255) NOT NULL,
    license_no VARCHAR(50) NOT NULL UNIQUE,
    experience INT,
    otp VARCHAR(10),
    expiry DATETIME,
    status ENUM('active','inactive') DEFAULT 'inactive',
    availability ENUM('available','assigned','inactive') DEFAULT 'available',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS cars (
    carid BINARY(16) PRIMARY KEY,
    carname VARCHAR(100) NOT NULL,
    brand VARCHAR(50) NOT NULL,
    model VARCHAR(50),
    registration_no VARCHAR(30) NOT NULL UNIQUE,
    carcategory VARCHAR(50),
    fueltype VARCHAR(30),
    transmission VARCHAR(30),
    seats INT,
    price_per_day DECIMAL(10,2) NOT NULL,
    driver_charge DECIMAL(10,2) DEFAULT 0,
    carimage VARCHAR(255),
    cardescription LONGTEXT,
    availability ENUM('available','unavailable','maintenance') DEFAULT 'available',
    location VARCHAR(150) NOT NULL DEFAULT 'Vijayawada',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS bookings (
    bookingid INT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
    userid BINARY(16) NOT NULL,
    carid BINARY(16) NOT NULL,
    driverid BINARY(16) NULL,
    pickup_date DATETIME NOT NULL,
    return_date DATETIME NOT NULL,
    rental_days INT NOT NULL,
    rental_type ENUM('self_drive','with_driver') NOT NULL,
    car_amount DECIMAL(10,2) NOT NULL,
    driver_amount DECIMAL(10,2) DEFAULT 0,
    total_amount DECIMAL(10,2) NOT NULL,
    pickup_location VARCHAR(150) NOT NULL DEFAULT 'Vijayawada',
    self_drive_license_no VARCHAR(50) NULL,
    late_days INT NOT NULL DEFAULT 0,
    late_penalty DECIMAL(10,2) NOT NULL DEFAULT 0,
    booking_status ENUM('pending','confirmed','cancelled','completed') DEFAULT 'pending',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    KEY idx_booking_car_dates (carid, pickup_date, return_date, booking_status),
    KEY idx_booking_user (userid),
    KEY idx_booking_driver_status (driverid, booking_status),
    CONSTRAINT fk_bookings_user FOREIGN KEY (userid) REFERENCES users(userid),
    CONSTRAINT fk_bookings_car FOREIGN KEY (carid) REFERENCES cars(carid),
    CONSTRAINT fk_bookings_driver FOREIGN KEY (driverid) REFERENCES drivers(driverid)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS payments (
    paymentid INT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
    bookingid INT UNSIGNED NOT NULL,
    razorpay_order_id VARCHAR(100),
    razorpay_payment_id VARCHAR(100),
    payment_amount DECIMAL(10,2) NOT NULL,
    payment_status ENUM('pending','success','failed','refunded') DEFAULT 'pending',
    payment_date DATETIME DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_payments_booking FOREIGN KEY (bookingid) REFERENCES bookings(bookingid),
    UNIQUE KEY unique_payment_booking (bookingid)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS rental_records (
    recordid INT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
    bookingid INT UNSIGNED NOT NULL,
    actual_pickup DATETIME NULL,
    actual_return DATETIME NULL,
    trip_status ENUM('not_started','ongoing','completed') DEFAULT 'not_started',
    remarks VARCHAR(255),
    CONSTRAINT fk_rental_booking FOREIGN KEY (bookingid) REFERENCES bookings(bookingid),
    UNIQUE KEY unique_rental_booking (bookingid)
) ENGINE=InnoDB;

-- No test SELECTs, UPDATEs, or DELETEs belong in this installation script.
SHOW TABLES;

-- Compatibility updates: safe to run after CREATE TABLE IF NOT EXISTS.
-- Existing records are preserved; only legacy admin-code data is removed.

USE driveeasy037;

DELIMITER $$

DROP PROCEDURE IF EXISTS driveeasy_add_column_if_missing $$
CREATE PROCEDURE driveeasy_add_column_if_missing(
    IN p_table_name VARCHAR(64),
    IN p_column_name VARCHAR(64),
    IN p_column_definition TEXT
)
BEGIN
    IF EXISTS (
        SELECT 1
        FROM information_schema.tables
        WHERE table_schema = DATABASE()
          AND table_name = p_table_name
    ) AND NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = DATABASE()
          AND table_name = p_table_name
          AND column_name = p_column_name
    ) THEN
        SET @driveeasy_ddl = CONCAT(
            'ALTER TABLE `', REPLACE(p_table_name, '`', '``'),
            '` ADD COLUMN `', REPLACE(p_column_name, '`', '``'),
            '` ', p_column_definition
        );
        PREPARE driveeasy_stmt FROM @driveeasy_ddl;
        EXECUTE driveeasy_stmt;
        DEALLOCATE PREPARE driveeasy_stmt;
    END IF;
END $$

DROP PROCEDURE IF EXISTS driveeasy_drop_column_if_exists $$
CREATE PROCEDURE driveeasy_drop_column_if_exists(
    IN p_table_name VARCHAR(64),
    IN p_column_name VARCHAR(64)
)
BEGIN
    IF EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = DATABASE()
          AND table_name = p_table_name
          AND column_name = p_column_name
    ) THEN
        SET @driveeasy_ddl = CONCAT(
            'ALTER TABLE `', REPLACE(p_table_name, '`', '``'),
            '` DROP COLUMN `', REPLACE(p_column_name, '`', '``'), '`'
        );
        PREPARE driveeasy_stmt FROM @driveeasy_ddl;
        EXECUTE driveeasy_stmt;
        DEALLOCATE PREPARE driveeasy_stmt;
    END IF;
END $$

DELIMITER ;

-- The updated app reads cars.location when checking pickup availability.
CALL driveeasy_add_column_if_missing(
    'cars',
    'location',
    'VARCHAR(150) NOT NULL DEFAULT ''Vijayawada'''
);

-- The updated app inserts/reads these booking fields.
CALL driveeasy_add_column_if_missing(
    'bookings',
    'pickup_location',
    'VARCHAR(150) NOT NULL DEFAULT ''Vijayawada'''
);
CALL driveeasy_add_column_if_missing(
    'bookings',
    'self_drive_license_no',
    'VARCHAR(50) NULL'
);
CALL driveeasy_add_column_if_missing(
    'bookings',
    'late_days',
    'INT NOT NULL DEFAULT 0'
);
CALL driveeasy_add_column_if_missing(
    'bookings',
    'late_penalty',
    'DECIMAL(10,2) NOT NULL DEFAULT 0'
);

-- The updated app no longer uses the old admin registration-code mechanism.
CALL driveeasy_drop_column_if_exists('admins', 'admin_code');
DROP TABLE IF EXISTS admin_registration_codes;

DROP PROCEDURE IF EXISTS driveeasy_add_column_if_missing;
DROP PROCEDURE IF EXISTS driveeasy_drop_column_if_exists;

-- Verify required columns after migration.
SHOW COLUMNS FROM cars;
SHOW COLUMNS FROM bookings;
SHOW COLUMNS FROM admins;
SHOW TABLES;
ALTER TABLE bookings
ADD COLUMN booking_type ENUM('self_drive', 'with_driver')
DEFAULT 'self_drive';
SHOW COLUMNS FROM bookings LIKE 'self_drive_license_no';
SHOW COLUMNS FROM bookings LIKE 'pickup_time';
SHOW COLUMNS FROM bookings LIKE 'return_time';
ALTER TABLE bookings
ADD COLUMN pickup_time TIME NULL,
ADD COLUMN return_time TIME NULL;
DESCRIBE bookings;
USE driveeasy037;

SHOW COLUMNS FROM bookings LIKE 'total_days';
ALTER TABLE bookings
ADD COLUMN total_days INT NOT NULL DEFAULT 1;
SHOW COLUMNS FROM bookings LIKE 'bookingid';
SHOW COLUMNS FROM rental_records LIKE 'bookingid';
SHOW COLUMNS FROM payments LIKE 'bookingid';

USE driveeasy037;

DESCRIBE bookings;

DESCRIBE rental_records;

DESCRIBE payments;


DESCRIBE bookings;
DESCRIBE rental_records;

SELECT
    bookingid,
    BIN_TO_UUID(userid) AS userid,
    BIN_TO_UUID(carid) AS carid,
    rental_type,
    booking_status,
    pickup_date,
    return_date,
    total_amount
FROM bookings
ORDER BY bookingid DESC;


DESCRIBE rental_records;
select * from users;
show tables;
select* from rental_records;
DESCRIBE cars;
DESCRIBE payments;
ALTER TABLE cars
ADD COLUMN is_deleted TINYINT(1) DEFAULT 0;
SELECT
    BIN_TO_UUID(carid) AS carid,
    carname,
    registration_no,
    is_deleted
FROM cars;
use driveeasy037;
SELECT
    bookingid,
    BIN_TO_UUID(userid) AS user_id,
    BIN_TO_UUID(carid) AS car_id,
    pickup_date,
    booking_status
FROM bookings
WHERE MONTH(pickup_date) = 12
  AND YEAR(pickup_date) = 2026
ORDER BY userid, pickup_date;

SELECT COUNT(*) AS total_bookings
FROM bookings
WHERE userid = UUID_TO_BIN('YOUR_USER_UUID')
  AND MONTH(pickup_date) = 12
  AND YEAR(pickup_date) = 2026
  AND booking_status IN ('pending', 'confirmed', 'completed');
  
SELECT
    BIN_TO_UUID(userid) AS user_id
FROM users;

SELECT
    bookingid,
    BIN_TO_UUID(carid) AS car_id,
    pickup_date,
    booking_status
FROM bookings
WHERE userid = UUID_TO_BIN('940d520c-72ec-455c-b9b5-cba41124921a')
  AND MONTH(pickup_date) = 12
  AND YEAR(pickup_date) = 2026
ORDER BY pickup_date;

SELECT COUNT(*) AS total_bookings
FROM bookings
WHERE userid = UUID_TO_BIN('940d520c-72ec-455c-b9b5-cba41124921a')
  AND MONTH(pickup_date) = 12
  AND YEAR(pickup_date) = 2026
  AND booking_status IN ('pending', 'confirmed', 'completed');