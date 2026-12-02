
      import { createRequire } from 'module';
      const require = createRequire(import.meta.url);
    
"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// src/app.ts
var import_express4 = __toESM(require("express"), 1);
var import_cors = __toESM(require("cors"), 1);
var import_cookie_parser = __toESM(require("cookie-parser"), 1);

// src/modules/auth/auth.route.ts
var import_express = require("express");

// src/modules/auth/auth.service.ts
var import_bcryptjs = __toESM(require("bcryptjs"), 1);

// src/config/db.ts
var import_pg = require("pg");

// src/config/env.ts
var import_dotenv = __toESM(require("dotenv"), 1);
var import_path = __toESM(require("path"), 1);
import_dotenv.default.config({
  path: import_path.default.join(process.cwd(), ".env")
});
var config = {
  port: process.env.PORT,
  connection_string: process.env.DATABASE_URL,
  jwt_token: process.env.JWT_TOKEN,
  jwt_expires_in: process.env.JWT_EXPIRES_IN || "7d"
};
var env_default = config;

// src/config/db.ts
var pool = new import_pg.Pool({
  connectionString: env_default.connection_string
});
var initDB = async () => {
  try {
    await pool.query(`
        CREATE TABLE IF NOT EXISTS users(
           id SERIAL PRIMARY KEY,
           name VARCHAR(255),
           email VARCHAR(255) UNIQUE NOT NULL,
           password VARCHAR(255) NOT NULL,
           role VARCHAR(20) NOT NULL DEFAULT 'attendee'
            CHECK (role IN ('attendee', 'organizer')),

           created_at TIMESTAMP DEFAULT NOW(),
           updated_at TIMESTAMP DEFAULT NOW()
           )
            `);
    await pool.query(`
        CREATE TABLE IF NOT EXISTS events(
            id SERIAL PRIMARY KEY,
            title VARCHAR(255) NOT NULL,
            description TEXT NOT NULL,
            category VARCHAR(255) NOT NULL,
            date TIMESTAMP NOT NULL,
            location VARCHAR(255) NOT NULL,
            total_seats INT NOT NULL CHECK (total_seats > 0),
            available_seats INT NOT NULL
             CHECK (available_seats >= 0 AND available_seats <= total_seats),

            price DECIMAL(10, 2) NOT NULL CHECK (price >= 0),

           organizer_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,

           created_at TIMESTAMP DEFAULT NOW(),
           updated_at TIMESTAMP DEFAULT NOW()
           ) 
            `);
    await pool.query(`
        CREATE TABLE IF NOT EXISTS bookings (
            id SERIAL PRIMARY KEY,
            event_id INT NOT NULL 
                REFERENCES events(id) ON DELETE CASCADE,
            attendee_id INT NOT NULL 
                REFERENCES users(id) ON DELETE CASCADE,
            tickets_booked INT NOT NULL
                CHECK (tickets_booked > 0),
            total_price DECIMAL(10, 2) NOT NULL
                CHECK (total_price >= 0),
            status VARCHAR(20) NOT NULL DEFAULT 'confirmed'
                CHECK (status IN ('confirmed', 'cancelled')),

            created_at TIMESTAMP DEFAULT NOW(),
            updated_at TIMESTAMP DEFAULT NOW()
            ); 
            `);
    console.log("Database connected successfully");
  } catch (error) {
    console.log(error);
  }
};

// src/modules/auth/auth.service.ts
var import_jsonwebtoken = __toESM(require("jsonwebtoken"), 1);
var createUserIntoDB = async (payLoad) => {
  const { name, email: email2, password, role } = payLoad;
  const existingUser = await pool.query(`
        SELECT * FROM users
        WHERE email = $1
    `, [email2]);
  if (existingUser.rows.length > 0) {
    const error = new Error("Email already registered");
    error.statusCode = 409;
    throw error;
  }
  const hashPassword = await import_bcryptjs.default.hash(password, 10);
  const result = await pool.query(
    `
       INSERT INTO users(name, email, password, role) VALUES
       ($1, $2, $3, COALESCE($4, 'attendee')) RETURNING * 
        `,
    [name, email2, hashPassword, role]
  );
  delete result.rows[0].password;
  return result;
};
var loginUserFromDB = async (payLoad) => {
  const { email: email2, password } = payLoad;
  const user = await pool.query(`
        SELECT * FROM users
        WHERE email = $1
        `, [email2]);
  if (user.rows.length === 0) {
    const error = new Error("Invalid email or password");
    error.statusCode = 401;
    throw error;
  }
  const matchPassword = await import_bcryptjs.default.compare(password, user.rows[0].password);
  if (!matchPassword) {
    const error = new Error("Invalid email or password");
    error.statusCode = 401;
    throw error;
  }
  const jwtPayload = {
    id: user.rows[0].id,
    role: user.rows[0].role
  };
  const options = {
    expiresIn: env_default.jwt_expires_in
  };
  const token = import_jsonwebtoken.default.sign(jwtPayload, env_default.jwt_token, options);
  delete user.rows[0].password;
  delete user.rows[0].created_at;
  delete user.rows[0].updated_at;
  return { token, user: user.rows[0] };
};
var authService = {
  createUserIntoDB,
  loginUserFromDB
};

// src/modules/auth/auth.controller.ts
var createUser = async (req, res, next) => {
  try {
    const result = await authService.createUserIntoDB(req.body);
    res.status(201).json({
      success: true,
      message: "User registered successfully",
      data: result.rows[0]
    });
  } catch (error) {
    next(error);
  }
};
var loginUser = async (req, res, next) => {
  try {
    const result = await authService.loginUserFromDB(req.body);
    res.status(200).json({
      success: true,
      message: "Login successful",
      data: result
    });
  } catch (error) {
    next(error);
  }
};
var authController = {
  createUser,
  loginUser
};

// src/middleware/validateRequest.ts
var z = require("zod");
var validateRequest = (schema) => {
  return (req, res, next) => {
    const result = schema.safeParse({ ...req.body, ...req.params });
    if (!result.success) {
      return res.status(400).json({
        message: result.error.issues[0]?.message
      });
    }
    next();
  };
};

// src/utils/auth.validation.ts
var z2 = __toESM(require("zod"), 1);
var registerSchema = z2.object({
  name: z2.string().min(1, "Name is required"),
  email: z2.email("Invalid email"),
  password: z2.string().min(4, "Password must be at least 4 characters long"),
  role: z2.enum(["attendee", "organizer"]).default("attendee")
});
var loginSchema = z2.object({
  email: z2.email("Invalid email"),
  password: z2.string().min(1, "Password is required")
});
var authValidation = {
  registerSchema,
  loginSchema
};

// src/modules/auth/auth.route.ts
var router = (0, import_express.Router)();
router.post("/signup", validateRequest(authValidation.registerSchema), authController.createUser);
router.post("/login", validateRequest(authValidation.loginSchema), authController.loginUser);
var authRouter = router;

// src/modules/event/event.route.ts
var import_express2 = require("express");

// src/modules/event/event.service.ts
var createEventIntoDB = async (payLoad) => {
  const { user_id, title, description, category, date, location, total_seats, price } = payLoad;
  const user = await pool.query(`
       SELECT * FROM users
       WHERE id=$1 
        `, [user_id]);
  if (user.rowCount === 0) {
    const error = new Error("User not found");
    error.statusCode = 404;
    throw error;
  }
  const result = await pool.query(`
        INSERT INTO events(organizer_id, title, description, category, date, location, total_seats, available_seats, price)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $7, $8) RETURNING * 
        `, [user_id, title, description, category, date, location, total_seats, price]);
  return result;
};
var getAllEventFromDB = async () => {
  const result = await pool.query(`
       SELECT * FROM events 
       ORDER BY created_at DESC
        `);
  return result;
};
var getOneEventFromDB = async (id) => {
  const eventResult = await pool.query(`
        SELECT * FROM events
        WHERE id=$1
        `, [id]);
  if (eventResult.rowCount === 0) {
    const error = new Error("Event not found");
    error.statusCode = 404;
    throw error;
  }
  const event = eventResult.rows[0];
  const organizerResult = await pool.query(`
        SELECT id, name, email FROM users
        WHERE id = $1
    `, [event.organizer_id]);
  event.organizer = organizerResult.rows[0];
  return event;
};
var updateEventIntoDB = async (id, payLoad) => {
  const { user_id, title, description, category, date, location, total_seats, price } = payLoad;
  const event = await pool.query(`
        SELECT * FROM events
        WHERE id = $1
    `, [id]);
  if (event.rowCount === 0) {
    const error = new Error("Event not found");
    error.statusCode = 404;
    throw error;
  }
  if (String(event.rows[0].organizer_id) !== String(user_id)) {
    const error = new Error("You are not allowed to update this event");
    error.statusCode = 403;
    throw error;
  }
  const updateFields = [];
  const values = [];
  if (payLoad.title !== void 0) {
    values.push(payLoad.title);
    updateFields.push(`title = $${values.length}`);
  }
  if (payLoad.description !== void 0) {
    values.push(payLoad.description);
    updateFields.push(`description = $${values.length}`);
  }
  if (payLoad.category !== void 0) {
    values.push(payLoad.category);
    updateFields.push(`category = $${values.length}`);
  }
  if (payLoad.date !== void 0) {
    values.push(payLoad.date);
    updateFields.push(`date = $${values.length}`);
  }
  if (payLoad.location !== void 0) {
    values.push(payLoad.location);
    updateFields.push(`location = $${values.length}`);
  }
  if (payLoad.price !== void 0) {
    values.push(payLoad.price);
    updateFields.push(`price = $${values.length}`);
  }
  if (payLoad.total_seats !== void 0) {
    const soldResult = await pool.query(
      `SELECT COALESCE(SUM(tickets_booked), 0) AS sold
             FROM bookings
             WHERE event_id = $1 AND status = 'confirmed'`,
      [id]
    );
    const sold = Number(soldResult.rows[0].sold);
    if (payLoad.total_seats < sold) {
      const error = new Error("Total seats cannot be less than tickets sold");
      error.statusCode = 400;
      throw error;
    }
    const available = payLoad.total_seats - sold;
    values.push(payLoad.total_seats);
    updateFields.push(`total_seats = $${values.length}`);
    values.push(available);
    updateFields.push(`available_seats = $${values.length}`);
  }
  updateFields.push(`updated_at = NOW()`);
  values.push(id);
  const result = await pool.query(
    `UPDATE events
         SET ${updateFields.join(", ")}
         WHERE id = $${values.length}
         RETURNING *`,
    values
  );
  return result;
};
var deleteEventFromDB = async (id, user_id) => {
  const event = await pool.query(
    `SELECT * FROM events WHERE id = $1`,
    [id]
  );
  if (event.rowCount === 0) {
    const error = new Error("Event not found");
    error.statusCode = 404;
    throw error;
  }
  if (String(event.rows[0].organizer_id) !== String(user_id)) {
    const error = new Error("You are not allowed to delete this event");
    error.statusCode = 403;
    throw error;
  }
  const bookings = await pool.query(
    `SELECT * FROM bookings
         WHERE event_id = $1
         AND status = 'confirmed'`,
    [id]
  );
  if (bookings.rowCount > 0) {
    const error = new Error(
      "Cannot delete event because it has confirmed bookings"
    );
    error.statusCode = 400;
    throw error;
  }
  const result = await pool.query(
    `DELETE FROM events WHERE id = $1`,
    [id]
  );
  return result;
};
var eventService = {
  createEventIntoDB,
  getAllEventFromDB,
  getOneEventFromDB,
  updateEventIntoDB,
  deleteEventFromDB
};

// src/modules/event/event.controller.ts
var createEvent = async (req, res, next) => {
  try {
    const user_id = req.user?.id;
    const result = await eventService.createEventIntoDB({ ...req.body, user_id });
    res.status(201).json({
      success: true,
      message: "Event Created Successfully",
      data: result.rows[0]
    });
  } catch (error) {
    next(error);
  }
};
var getAllEvent = async (req, res, next) => {
  try {
    const result = await eventService.getAllEventFromDB();
    res.status(200).json({
      success: true,
      message: "Events Retrieved Successfully",
      data: result.rows
    });
  } catch (error) {
    next(error);
  }
};
var getOneEvent = async (req, res, next) => {
  try {
    const { id } = req.params;
    const result = await eventService.getOneEventFromDB(id);
    res.status(200).json({
      success: true,
      message: "Event Retrieved Successfully",
      data: result
    });
  } catch (error) {
    next(error);
  }
};
var updateEvent = async (req, res, next) => {
  try {
    const { id } = req.params;
    const user_id = req.user?.id;
    const result = await eventService.updateEventIntoDB(id, { ...req.body, user_id });
    res.status(200).json({
      success: true,
      message: "Event Updated Successfully",
      data: result.rows[0]
    });
  } catch (error) {
    next(error);
  }
};
var deleteEvent = async (req, res) => {
  try {
    const { id } = req.params;
    const user_id = req.user?.id;
    const result = await eventService.deleteEventFromDB(id, user_id);
    res.status(200).json({
      success: true,
      message: "Event Deleted Successfully",
      data: result.rows[0]
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
      error
    });
  }
};
var eventController = {
  createEvent,
  getAllEvent,
  getOneEvent,
  updateEvent,
  deleteEvent
};

// src/middleware/auth.middleware.ts
var import_jsonwebtoken2 = __toESM(require("jsonwebtoken"), 1);
var auth = (...roles) => {
  return async (req, res, next) => {
    try {
      const token = req.headers.authorization;
      if (!token) {
        return res.status(401).json({
          success: false,
          message: "Unauthorized Access"
        });
      }
      const decode = import_jsonwebtoken2.default.verify(token, env_default.jwt_token);
      const user = await pool.query(`
               SELECT * FROM users
               WHERE id = $1 
                `, [decode.id]);
      if (user.rowCount === 0) {
        return res.status(404).json({
          success: false,
          message: "User not found"
        });
      }
      if (roles.length && !roles.includes(user.rows[0].role)) {
        return res.status(401).json({
          success: false,
          message: "Unauthorized Access"
        });
      }
      req.user = decode;
      next();
    } catch (error) {
      next(error);
    }
  };
};
var auth_middleware_default = auth;

// src/types/index.ts
var USER_ROLE = {
  organizer: "organizer",
  attendee: "attendee"
};

// src/utils/event.validation.ts
var z3 = __toESM(require("zod"), 1);
var createEventSchema = z3.object({
  title: z3.string().min(1, "Title is required"),
  description: z3.string().min(1, "Description is required"),
  category: z3.string().min(1, "Category is required"),
  date: z3.string().min(1, "Date is required"),
  location: z3.string().min(1, "Location is required"),
  total_seats: z3.number().int().positive(),
  price: z3.number().nonnegative()
});
var updateEventSchema = z3.object({
  title: z3.string().min(1).optional(),
  description: z3.string().min(1).optional(),
  category: z3.string().min(1).optional(),
  date: z3.string().min(1).optional(),
  location: z3.string().min(1).optional(),
  total_seats: z3.number().int().positive().optional(),
  price: z3.number().nonnegative().optional()
}).refine(
  (data) => Object.values(data).some((value) => value !== void 0),
  "At least one field is required"
);
var getSingleEventSchema = z3.object({
  id: z3.coerce.string().regex(/^[1-9]\d*$/, "Invalid event ID")
});
var eventValidation = {
  createEventSchema,
  updateEventSchema,
  getSingleEventSchema
};

// src/modules/event/event.route.ts
var router2 = (0, import_express2.Router)();
router2.post("/", auth_middleware_default(USER_ROLE.organizer), validateRequest(eventValidation.createEventSchema), eventController.createEvent);
router2.get("/", eventController.getAllEvent);
router2.get("/:id", validateRequest(eventValidation.getSingleEventSchema), eventController.getOneEvent);
router2.put("/:id", auth_middleware_default(USER_ROLE.organizer), validateRequest(eventValidation.updateEventSchema), eventController.updateEvent);
router2.delete("/:id", auth_middleware_default(USER_ROLE.organizer), validateRequest(eventValidation.getSingleEventSchema), eventController.deleteEvent);
var eventRouter = router2;

// src/modules/booking/booking.route.ts
var import_express3 = require("express");

// src/modules/booking/booking.service.ts
var bookTicketIntoDB = async (user_id, payload) => {
  const { event_id, tickets_booked } = payload;
  if (!Number.isInteger(tickets_booked) || tickets_booked <= 0) {
    const error = new Error("Please provide a valid number of tickets");
    error.statusCode = 400;
    throw error;
  }
  const eventResult = await pool.query(`
        SELECT * FROM events 
        WHERE id = $1
        `, [event_id]);
  if (eventResult.rowCount === 0) {
    const error = new Error("Event not found");
    error.statusCode = 404;
    throw error;
  }
  const event = eventResult.rows[0];
  if (String(event.organizer_id) === String(user_id)) {
    const error = new Error("Organizer cannot book their own events");
    error.statusCode = 403;
    throw error;
  }
  const eventDate = new Date(event.date);
  if (eventDate.getTime() <= Date.now()) {
    const error = new Error("This event has already passed");
    error.statusCode = 400;
    throw error;
  }
  if (event.available_seats < tickets_booked) {
    const error = new Error("Sold out or insufficient seats");
    error.statusCode = 400;
    throw error;
  }
  const total_price = event.price * tickets_booked;
  const result = await pool.query(`
       INSERT INTO Bookings (event_id, attendee_id, tickets_booked, total_price, status)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING * 
        `, [event_id, user_id, tickets_booked, total_price, "confirmed"]);
  await pool.query(`
       UPDATE events
       SET available_seats = available_seats - $1 
       WHERE id = $2
        `, [tickets_booked, event_id]);
  return result;
};
var userBookingFromDB = async (user_id) => {
  const result = await pool.query(`
        SELECT
            bookings.id,
            bookings.tickets_booked,
            bookings.total_price,
            bookings.status,
            bookings.created_at,

            json_build_object(
                'id', events.id,
                'title', events.title,
                'date', events.date,
                'location', events.location
            ) AS event
        FROM bookings

        JOIN events
        ON bookings.event_id = events.id
        WHERE bookings.attendee_id = $1
        ORDER BY bookings.created_at DESC
    `, [user_id]);
  return result;
};
var cancelBookingIntoDB = async (id, user_id) => {
  const bookingResult = await pool.query(`
       SELECT * FROM bookings
       WHERE id = $1 
        `, [id]);
  if (bookingResult.rowCount === 0) {
    const error = new Error("Booking not found");
    error.statusCode = 404;
    throw error;
  }
  const booking = bookingResult.rows[0];
  if (booking.attendee_id !== user_id) {
    const error = new Error("Forbidden");
    error.statusCode = 403;
    throw error;
  }
  if (booking.status === "cancelled") {
    const error = new Error("Booking is already cancelled");
    error.statusCode = 409;
    throw error;
  }
  const eventResult = await pool.query(`
        SELECT * FROM events
        WHERE id = $1
        `, [booking.event_id]);
  if (eventResult.rowCount === 0) {
    const error = new Error("Event not found");
    error.statusCode = 404;
    throw error;
  }
  const eventDate = new Date(eventResult.rows[0].date);
  if (eventDate.getTime() <= Date.now()) {
    const error = new Error("Booking cannot be cancelled after the event has started");
    error.statusCode = 400;
    throw error;
  }
  const result = await pool.query(`
       UPDATE bookings
       SET status = $2,
         updated_at = NOW()
       WHERE id = $1 
       RETURNING *
        `, [id, "cancelled"]);
  await pool.query(`
       UPDATE events
       SET available_seats = available_seats + $1,
       updated_at = NOW()
       WHERE id = $2
        `, [booking.tickets_booked, booking.event_id]);
  return result;
};
var bookingService = {
  bookTicketIntoDB,
  userBookingFromDB,
  cancelBookingIntoDB
};

// src/modules/booking/booking.controller.ts
var bookTicket = async (req, res, next) => {
  try {
    const user_id = req.user?.id;
    const result = await bookingService.bookTicketIntoDB(user_id, req.body);
    res.status(201).json({
      success: true,
      message: "Tickets booked successfully",
      data: result.rows[0]
    });
  } catch (error) {
    next(error);
  }
};
var userBooking = async (req, res, next) => {
  try {
    const user_id = req.user?.id;
    const result = await bookingService.userBookingFromDB(user_id);
    res.status(200).json({
      success: true,
      message: "Booking retrieved successfully",
      data: result.rows[0]
    });
  } catch (error) {
    next(error);
  }
};
var cancelBooking = async (req, res, next) => {
  try {
    const { id } = req.params;
    const user_id = req.user?.id;
    const result = await bookingService.cancelBookingIntoDB(id, user_id);
    res.status(200).json({
      success: true,
      message: "Booking cancelled successfully",
      data: result.rows[0]
    });
  } catch (error) {
    next(error);
  }
};
var bookingController = {
  bookTicket,
  userBooking,
  cancelBooking
};

// src/utils/booking.validation.ts
var z4 = __toESM(require("zod"), 1);
var createBookingSchema = z4.object({
  event_id: z4.number().int().positive(),
  tickets_booked: z4.number().int().positive()
});
var cancelBookingSchema = z4.object({
  id: z4.string().regex(/^[1-9]\d*$/, "Invalid booking ID")
});
var bookingValidation = {
  createBookingSchema,
  cancelBookingSchema
};

// src/modules/booking/booking.route.ts
var router3 = (0, import_express3.Router)();
router3.post("/", auth_middleware_default(USER_ROLE.attendee, USER_ROLE.organizer), validateRequest(bookingValidation.createBookingSchema), bookingController.bookTicket);
router3.get("/", auth_middleware_default(USER_ROLE.attendee, USER_ROLE.organizer), bookingController.userBooking);
router3.patch("/:id/cancel", auth_middleware_default(USER_ROLE.attendee, USER_ROLE.organizer), validateRequest(bookingValidation.cancelBookingSchema), bookingController.cancelBooking);
var BookingRouter = router3;

// src/middleware/error.middleware.ts
var globalErrorHandler = (err, req, res, next) => {
  console.log(err.stack);
  res.status(err.statusCode || 500).json({
    success: false,
    message: err.message || "Internal Server Error"
  });
};
var error_middleware_default = globalErrorHandler;

// src/app.ts
var app = (0, import_express4.default)();
app.use((0, import_cors.default)());
app.use((0, import_cookie_parser.default)());
app.use(import_express4.default.json());
app.use(import_express4.default.urlencoded({ extended: true }));
app.use("/api/v1/auth", authRouter);
app.use("/api/v1/events", eventRouter);
app.use("/api/v1/bookings", BookingRouter);
app.get("/", (req, res) => {
  res.send("Hello World!");
});
app.use(error_middleware_default);
var app_default = app;

// src/server.ts
var main = async () => {
  initDB();
  app_default.listen(env_default.port, () => {
    console.log(`Example app listening on port ${env_default.port}`);
  });
};
main();
//# sourceMappingURL=server.cjs.map