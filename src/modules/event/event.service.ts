import { pool } from "../../config/db.js";
import type { IEvent } from "./event.interface.js";

const createEventIntoDB = async (payLoad: IEvent) => {
    const { user_id, title, description, category, date, location, total_seats, price } = payLoad;

    const user = await pool.query(`
       SELECT * FROM users
       WHERE id=$1 
        `, [user_id])

    if (user.rowCount === 0) {
        throw new Error("User not exists");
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
        `)

    return result;
}

const getOneEventFromDB = async (id: string) => {

    if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
        const error: any = new Error("Invalid event ID");
        error.statusCode = 400;
        throw error;
    }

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

    const organizer = await pool.query(`
       SELECT * FROM events
       WHERE id=$1 AND organizer_id=$2 
        `, [id, user_id])


    if (organizer.rowCount === 0) {
        throw new Error("Access Denied")
    }

    const result = await pool.query(`
        UPDATE events
        SET
        title = COALESCE($1, title),
        description = COALESCE($2, description),
        category = COALESCE($3, category),
        date = COALESCE($4, date),
        location = COALESCE($5, location),
        total_seats = COALESCE($6, total_seats),
        price = COALESCE($7, price),

        updated_at = NOW()

        WHERE id=$8 RETURNING *
        `, [title ?? null, description ?? null, category ?? null, date ?? null, location ?? null, total_seats ?? null, price ?? null, id])

    return result
}

const deleteEventFromDB = async (id: string, user_id: string) => {
    const organizer = await pool.query(`
       SELECT * FROM events
       WHERE id=$1 AND organizer_id=$2 
        `, [id, user_id])


    if (organizer.rowCount === 0) {
        throw new Error("Access Denied")
    }

    const result = await pool.query(`
        DELETE FROM events
        WHERE id=$1 
        `, [id])

    return result;
}

export const eventService = {
    createEventIntoDB,
    getAllEventFromDB,
    getOneEventFromDB,
    updateEventIntoDB,
    deleteEventFromDB
}