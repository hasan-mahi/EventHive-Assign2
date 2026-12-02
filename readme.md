# 🎉 EventHive – Event & Ticket Booking Platform

## 1. Project Overview

EventHive is a platform where users can create events, view events, and book tickets. It has two types of users: attendees and organizers. Attendees can book tickets, while organizers can create and manage their events.

## 2. Live Deployment URL

Live Project: [(https://eventhive-fawn.vercel.app/)]

## 3. Installation and Setup

Follow these steps to run the project on your computer.

**Step 1: Clone the project**

```bash
git clone https://github.com/hasan-mahi/EventHive-Assign2
```

**Step 2: Open the project folder**

```bash
cd eventhive
```

**Step 3: Install the required packages**

```bash
npm install
```

**Step 4: Create a `.env` file**

Create a `.env` file in the main project folder and add your environment variables.

Example (`.env.example`):

```env
PORT=5000
DATABASE_URL=your_database_url
JWT_SECRET=your_jwt_secret
JWT_EXPIRES_IN=7d
```

**Step 5: Run the project**

```bash
npm run dev
```

Now the server should start on your local computer.

## 4. Interview Video

Interview Video Link: [(https://drive.google.com/file/d/1I_eGc5m8ZcuC3TKWexhxjecJGUtxaBhV/view?usp=drive_link)]

## 5. API Endpoint Documentation

All API endpoints start with:

`/api/v1`

### Authentication

| Method | Endpoint | Description |
|---|---|---|
| POST | `/auth/register` | Create a new account |
| POST | `/auth/login` | Login to an account |

### Events

| Method | Endpoint | Description |
|---|---|---|
| GET | `/events` | Get all events |
| GET | `/events/:id` | Get details of one event |
| POST | `/events` | Create a new event |
| PATCH | `/events/:id` | Update an event |

### Bookings

| Method | Endpoint | Description |
|---|---|---|
| POST | `/bookings` | Book tickets for an event |
| GET | `/bookings` | View your bookings |
| PATCH | `/bookings/:id/cancel` | Cancel a booking |