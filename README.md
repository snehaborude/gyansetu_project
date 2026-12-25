# GyanSetu – Book Donation and Management System

> **Connecting Books, Creating Futures**

A full-stack web application built with **React (Vite)**, **Spring Boot 3**, **Spring Security + JWT**, **Spring Data JPA (Hibernate)**, and **MySQL 8** that connects book donors with verified NGOs, schools, and community libraries.

## Features

- Role-based accounts for **Donors**, **NGOs**, and **Admins** with stateless JWT authentication
- Admin verification workflow for NGOs, schools, and libraries before they can request books
- Book listing, image uploads, search/filtering by category and city, and donor request management
- Tracked donation lifecycle (`AVAILABLE` → `REQUESTED` → `ACCEPTED` → `PICKED_UP` → `DELIVERED`) with status history and notifications
- Public catalog, verified NGO directory, live platform stats, and completed donation impact stories

## Folder Structure

```text
gyansetu_project/
├── backend/        # Spring Boot 3 (Maven, Java 21) REST API
├── frontend/       # React (Vite) single-page application
├── docs/           # Database schema and project notes
├── .gitignore      # Ignored files and local secrets
└── README.md       # Overview and local setup
```

## Prerequisites

- Java **21 LTS** (or a compatible JDK targeting Java 21 bytecode)
- Apache Maven **3.9+** (or `./mvnw`)
- Node.js **20+** & npm
- MySQL **8.x**
- Git

## Running Locally

### 1. Backend

```bash
cd backend
mvn spring-boot:run
```

Default port is `8080` (set `SERVER_PORT=8081` if `frontend/.env` points to `8081`). Health check: `GET /api/v1/health`.

### 2. Frontend (`http://localhost:5173`)

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

## Environment Variables

Configure locally without committing real secrets:

- **Backend:** `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET`, `SERVER_PORT`, `CORS_ALLOWED_ORIGINS`, `UPLOAD_DIR`
- **Frontend:** `VITE_API_BASE_URL` (see `frontend/.env.example`)
