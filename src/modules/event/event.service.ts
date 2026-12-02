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

    if (payLoad.title !== undefined) {
        values.push(payLoad.title);
        updateFields.push(`title = $${values.length}`);
    }

    if (payLoad.description !== undefined) {
        values.push(payLoad.description);
        updateFields.push(`description = $${values.length}`);
    }

    if (payLoad.category !== undefined) {
        values.push(payLoad.category);
        updateFields.push(`category = $${values.length}`);
    }

    if (payLoad.date !== undefined) {
        values.push(payLoad.date);
        updateFields.push(`date = $${values.length}`);
    }

    if (payLoad.location !== undefined) {
        values.push(payLoad.location);
        updateFields.push(`location = $${values.length}`);
    }

    if (payLoad.price !== undefined) {
        values.push(payLoad.price);
        updateFields.push(`price = $${values.length}`);
    }

    if (payLoad.total_seats !== undefined) {
        const soldResult = await pool.query(
            `SELECT COALESCE(SUM(tickets_booked), 0) AS sold
             FROM bookings
             WHERE event_id = $1 AND status = 'confirmed'`,
            [id]
        );

        const sold = Number(soldResult.rows[0].sold);

        if (payLoad.total_seats < sold) {
            const error: any = new Error("Total seats cannot be less than tickets sold");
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

const deleteEventFromDB = async (id: string, user_id: string) => {
    const event = await pool.query(
        `SELECT * FROM events WHERE id = $1`,
        [id]
    );

    if (event.rowCount === 0) {
        const error: any = new Error("Event not found");
        error.statusCode = 404;
        throw error;
    }

    if (String(event.rows[0].organizer_id) !== String(user_id)) {
        const error: any = new Error("You are not allowed to delete this event");
        error.statusCode = 403;
        throw error;
    }

    const bookings = await pool.query(
        `SELECT * FROM bookings
         WHERE event_id = $1
         AND status = 'confirmed'`,
        [id]
    );

    if (bookings.rowCount! > 0) {
        const error: any = new Error(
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
}

export const eventService = {
    createEventIntoDB,
    getAllEventFromDB,
    getOneEventFromDB,
    updateEventIntoDB,
    deleteEventFromDB
}