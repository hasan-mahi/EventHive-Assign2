import { pool } from "../../config/db.js";
import type { IEvent } from "./event.interface.js";

const createEventIntoDB = async (payLoad: IEvent) => {
    const { user_id, title, description, category, date, location, total_seats, price } = payLoad;

    const user = await pool.query(`
       SELECT * FROM users
       WHERE id=$1 
        `, [user_id])

    if (user.rowCount === 0) {
        const error: any = new Error("User not found");
        error.statusCode = 404;
        throw error;
    }

    const result = await pool.query(`
        INSERT INTO events(organizer_id, title, description, category, date, location, total_seats, available_seats, price)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $7, $8) RETURNING * 
        `, [user_id, title, description, category, date, location, total_seats, price])

    return result;
}

const getAllEventFromDB = async () => {
    const result = await pool.query(`
       SELECT * FROM events 
       ORDER BY created_at DESC
        `)

    return result;
}

const getOneEventFromDB = async (id: string) => {
    const eventResult = await pool.query(`
        SELECT * FROM events
        WHERE id=$1
        `, [id])

    if (eventResult.rowCount === 0) {
        const error: any = new Error("Event not found");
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
}

const updateEventIntoDB = async (id: string, payLoad: IEvent) => {
    const { user_id, title, description, category, date, location, total_seats, price } = payLoad;

    const event = await pool.query(`
        SELECT * FROM events
        WHERE id = $1
    `, [id]);

    if (event.rowCount === 0) {
        const error: any = new Error("Event not found");
        error.statusCode = 404;
        throw error;
    }

    if (String(event.rows[0].organizer_id) !== String(user_id)) {
        const error: any = new Error("You are not allowed to update this event");
        error.statusCode = 403;
        throw error;
    }

    const updateFields: string[] = [];
    const values: any[] = [];

    // 5. Check title
    if (payLoad.title !== undefined) {
        values.push(payLoad.title);
        updateFields.push(`title = $${values.length}`);
    }

    // 6. Check description
    if (payLoad.description !== undefined) {
        values.push(payLoad.description);
        updateFields.push(`description = $${values.length}`);
    }

    // 7. Check category
    if (payLoad.category !== undefined) {
        values.push(payLoad.category);
        updateFields.push(`category = $${values.length}`);
    }

    // 8. Check date
    if (payLoad.date !== undefined) {
        values.push(payLoad.date);
        updateFields.push(`date = $${values.length}`);
    }

    // 9. Check location
    if (payLoad.location !== undefined) {
        values.push(payLoad.location);
        updateFields.push(`location = $${values.length}`);
    }

    // 10. Check price
    if (payLoad.price !== undefined) {
        values.push(payLoad.price);
        updateFields.push(`price = $${values.length}`);
    }

    // 11. Check total seats
    if (payLoad.total_seats !== undefined) {

        // How many tickets have been sold?
        const soldResult = await pool.query(
            `SELECT COALESCE(SUM(tickets_booked), 0) AS sold
             FROM bookings
             WHERE event_id = $1 AND status = 'confirmed'`,
            [id]
        );

        const sold = Number(soldResult.rows[0].sold);

        // Cannot have fewer seats than tickets sold
        if (payLoad.total_seats < sold) {
            const error: any = new Error("Total seats cannot be less than tickets sold");
            error.statusCode = 400;
            throw error;
        }

        // Calculate remaining seats
        const available = payLoad.total_seats - sold;

        values.push(payLoad.total_seats);
        updateFields.push(`total_seats = $${values.length}`);

        values.push(available);
        updateFields.push(`available_seats = $${values.length}`);
    }

    // 12. Update time
    updateFields.push(`updated_at = NOW()`);

    // 13. Add event ID
    values.push(id);

    // 14. Update the database
    const result = await pool.query(
        `UPDATE events
         SET ${updateFields.join(", ")}
         WHERE id = $${values.length}
         RETURNING *`,
        values
    );

    return result;
};

const deleteEventFromDB = async (id: string, user_id: string) => {
    // STEP 1: Find the event
    const event = await pool.query(
        `SELECT * FROM events WHERE id = $1`,
        [id]
    );

    // STEP 2: Check if event exists
    if (event.rowCount === 0) {
        const error: any = new Error("Event not found");
        error.statusCode = 404;
        throw error;
    }

    // STEP 3: Check if this user owns the event
    if (String(event.rows[0].organizer_id) !== String(user_id)) {
        const error: any = new Error("You are not allowed to delete this event");
        error.statusCode = 403;
        throw error;
    }
    // STEP 4: Check if the event has confirmed bookings
    const bookings = await pool.query(
        `SELECT * FROM bookings
         WHERE event_id = $1
         AND status = 'confirmed'`,
        [id]
    );

    // STEP 5: If confirmed bookings exist, stop
    if (bookings.rowCount! > 0) {
        const error: any = new Error(
            "Cannot delete event because it has confirmed bookings"
        );
        error.statusCode = 400;
        throw error;
    }

    // STEP 6: Delete the event
    const result = await pool.query(
        `DELETE FROM events WHERE id = $1`,
        [id]
    );

    return result;
}

export const eventService = {
    createEventIntoDB,
    getAllEventFromDB,
    getOneEventFromDB,
    updateEventIntoDB,
    deleteEventFromDB
}