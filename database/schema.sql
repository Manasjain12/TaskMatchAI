CREATE DATABASE IF NOT EXISTS kaamconnect;
USE kaamconnect;

DROP TABLE IF EXISTS reviews;
DROP TABLE IF EXISTS job_requests;
DROP TABLE IF EXISTS jobs;
DROP TABLE IF EXISTS worker_skills;
DROP TABLE IF EXISTS workers;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS skills;

CREATE TABLE users (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    email VARCHAR(180) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role VARCHAR(30) NOT NULL DEFAULT 'USER',
    latitude DOUBLE DEFAULT 22.7196,
    longitude DOUBLE DEFAULT 75.8577,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE workers (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    category VARCHAR(80) NOT NULL,
    bio VARCHAR(500),
    experience_years INT DEFAULT 0,
    rating DOUBLE DEFAULT 4.0,
    completed_jobs INT DEFAULT 0,
    available BOOLEAN DEFAULT TRUE,
    service_radius_km DOUBLE DEFAULT 15,
    latitude DOUBLE DEFAULT 22.7196,
    longitude DOUBLE DEFAULT 75.8577,
    verified BOOLEAN DEFAULT TRUE,
    FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE skills (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(120) UNIQUE NOT NULL
);

CREATE TABLE worker_skills (
    worker_id BIGINT NOT NULL,
    skill_id BIGINT NOT NULL,
    PRIMARY KEY(worker_id, skill_id),
    FOREIGN KEY(worker_id) REFERENCES workers(id),
    FOREIGN KEY(skill_id) REFERENCES skills(id)
);

CREATE TABLE jobs (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    worker_id BIGINT,
    description VARCHAR(1000) NOT NULL,
    category VARCHAR(80),
    problem VARCHAR(255),
    urgency VARCHAR(30),
    required_skills VARCHAR(1000),
    latitude DOUBLE,
    longitude DOUBLE,
    preferred_time VARCHAR(100),
    status VARCHAR(40) DEFAULT 'OPEN',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id),
    FOREIGN KEY(worker_id) REFERENCES workers(id)
);

CREATE TABLE job_requests (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    job_id BIGINT NOT NULL,
    worker_id BIGINT NOT NULL,
    status VARCHAR(30) DEFAULT 'PENDING',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(job_id) REFERENCES jobs(id),
    FOREIGN KEY(worker_id) REFERENCES workers(id)
);

CREATE TABLE reviews (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    job_id BIGINT NOT NULL,
    worker_id BIGINT NOT NULL,
    user_id BIGINT NOT NULL,
    rating INT NOT NULL,
    comment VARCHAR(500),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(job_id) REFERENCES jobs(id),
    FOREIGN KEY(worker_id) REFERENCES workers(id),
    FOREIGN KEY(user_id) REFERENCES users(id)
);

INSERT INTO users(name,email,password,role,latitude,longitude) VALUES
('Manas Demo','user@kaamconnect.local','password','USER',22.7196,75.8577),
('Ravi Sharma','plumber@kaamconnect.local','password','WORKER',22.7250,75.8500),
('Amit Verma','electrician@kaamconnect.local','password','WORKER',22.7050,75.8700),
('KaamConnect Admin','admin@kaamconnect.local','password','ADMIN',22.7196,75.8577);

INSERT INTO skills(name) VALUES
('plumbing'),('pipe repair'),('sink repair'),('tap repair'),('bathroom plumbing'),
('electrical repair'),('fan repair'),('wiring'),('switch repair'),
('ac servicing'),('cooling repair'),('appliance repair'),
('carpentry'),('furniture repair'),('painting'),('wall painting'),
('cleaning'),('masonry'),('welding'),('mobile repair'),('computer repair');

INSERT INTO workers(user_id,category,bio,experience_years,rating,completed_jobs,available,service_radius_km,latitude,longitude,verified) VALUES
(2,'Plumber','Kitchen, bathroom and pipeline specialist',6,4.7,128,true,20,22.7250,75.8500,true),
(3,'Electrician','Residential electrical repair specialist',5,4.5,96,true,18,22.7050,75.8700,true);

INSERT INTO worker_skills(worker_id,skill_id)
SELECT 1,id FROM skills WHERE name IN ('plumbing','pipe repair','sink repair','tap repair','bathroom plumbing');

INSERT INTO worker_skills(worker_id,skill_id)
SELECT 2,id FROM skills WHERE name IN ('electrical repair','fan repair','wiring','switch repair');
