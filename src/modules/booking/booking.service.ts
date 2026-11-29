import { pool } from "../../config/db.js";
import type { IBooking } from "./booking.interface.js";

const bookTicketIntoDB = async (user_id: string, payload: IBooking) => {
    const { event_id, tickets_booked } = payload;

    if (!Number.isInteger(tickets_booked) || tickets_booked <= 0) {
        throw new Error("Please provide a valid number of tickets")
    }

    const eventResult = await pool.query(`
        SELECT * FROM events 
        WHERE id = $1
        `, [event_id])

    if (eventResult.rowCount === 0) {
        throw new Error("Event not Found");
    }

    const event = eventResult.rows[0];

    if (String(event.organizer_id) === String(user_id)) {
        throw new Error("Organizer cannot book their own events")
    }

    const eventDate = new Date(event.date);

    if (eventDate.getTime() <= Date.now()) {
        throw new Error("This event has already passed")
    }

    if (event.available_seats < tickets_booked) {
        throw new Error("Sold out or insufficient seats")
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
        SELECT * FROM bookings
        WHERE attendee_id = $1
        `, [user_id])

    return result;
}

const cancelBookingIntoDB = async (id: string, user_id: string) => {
    const bookingResult = await pool.query(`
       SELECT * FROM bookings
       WHERE id = $1 
        `, [id]);

    if (bookingResult.rowCount === 0) {
        throw new Error("Booking not found")
    }

    const booking = bookingResult.rows[0]

    if (booking.attendee_id !== user_id) {
        throw new Error("Forbidden")
    }

    if (booking.status === 'cancelled') {
        throw new Error("Conflict")
    }

    const eventResult = await pool.query(`
        SELECT * FROM events
        WHERE id = $1
        `, [booking.event_id])

    const eventDate = new Date(eventResult.rows[0].date)

    if (eventDate.getTime() <= Date.now()) {
        throw new Error("Booking cannot be cancelled after the event has started")
    }

    const result = await pool.query(`
       UPDATE bookings
       SET status = $2 
       WHERE id = $1 
        `, [id, 'cancelled'])

    await pool.query(`
       UPDATE events
       SET available_seats = available_seats + $1 
        `, [booking.tickets_booked])

    return result;
}

export const bookingService = {
    bookTicketIntoDB,
    userBookingFromDB,
    cancelBookingIntoDB
}