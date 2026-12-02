import { pool } from "../../config/db.js";
import type { IBooking } from "./booking.interface.js";

const bookTicketIntoDB = async (user_id: string, payload: IBooking) => {
    const { event_id, tickets_booked } = payload;

    if (!Number.isInteger(tickets_booked) || tickets_booked <= 0) {
             const error: any = new Error("Please provide a valid number of tickets");
        error.statusCode = 400;
        throw error;
    }

    const eventResult = await pool.query(`
        SELECT * FROM events 
        WHERE id = $1
        `, [event_id])

    if (eventResult.rowCount === 0) {
        const error: any = new Error("Event not found");
        error.statusCode = 404;
        throw error;
    }

    const event = eventResult.rows[0];

    if (String(event.organizer_id) === String(user_id)) {
        const error: any = new Error("Organizer cannot book their own events");
        error.statusCode = 403;
        throw error;
    }

    const eventDate = new Date(event.date);

    if (eventDate.getTime() <= Date.now()) {
        const error: any = new Error("This event has already passed");
        error.statusCode = 400;
        throw error;
    }

    if (event.available_seats < tickets_booked) {
        const error: any = new Error("Sold out or insufficient seats");
        error.statusCode = 400;
        throw error;
    }

    const total_price = event.price * tickets_booked;

    const result = await pool.query(`
       INSERT INTO Bookings (event_id, attendee_id, tickets_booked, total_price, status)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING * 
        `, [event_id, user_id, tickets_booked, total_price, "confirmed"])

    await pool.query(`
       UPDATE events
       SET available_seats = available_seats - $1 
       WHERE id = $2
        `, [tickets_booked, event_id])

    return result
}

const userBookingFromDB = async (user_id: string) => {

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
}

const cancelBookingIntoDB = async (id: string, user_id: string) => {
    const bookingResult = await pool.query(`
       SELECT * FROM bookings
       WHERE id = $1 
        `, [id]);

    if (bookingResult.rowCount === 0) {
        const error: any = new Error("Booking not found");
        error.statusCode = 404;
        throw error;
    }

    const booking = bookingResult.rows[0]

    if (booking.attendee_id !== user_id) {
        const error: any = new Error("Forbidden")
        error.statusCode = 403;
        throw error;
    }

    if (booking.status === 'cancelled') {
        const error: any = new Error("Booking is already cancelled")
        error.statusCode = 409;
        throw error;
    }

    const eventResult = await pool.query(`
        SELECT * FROM events
        WHERE id = $1
        `, [booking.event_id])

    if (eventResult.rowCount === 0) {
        const error: any = new Error("Event not found");
        error.statusCode = 404;
        throw error;
    }

    const eventDate = new Date(eventResult.rows[0].date)

    if (eventDate.getTime() <= Date.now()) {
        const error: any = new Error("Booking cannot be cancelled after the event has started")
        error.statusCode = 400;
        throw error;
    }

    const result = await pool.query(`
       UPDATE bookings
       SET status = $2,
         updated_at = NOW()
       WHERE id = $1 
       RETURNING *
        `, [id, 'cancelled'])

    await pool.query(`
       UPDATE events
       SET available_seats = available_seats + $1,
       updated_at = NOW()
       WHERE id = $2
        `, [booking.tickets_booked, booking.event_id])

    return result;
}

export const bookingService = {
    bookTicketIntoDB,
    userBookingFromDB,
    cancelBookingIntoDB
}