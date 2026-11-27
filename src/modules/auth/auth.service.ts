import bcrypt from "bcryptjs";
import type { IUser } from "./auth.interface.js";
import { pool } from "../../config/db.js";

const createUserIntoDB = async (payLoad: IUser) => {
    const { name, email, password, role } = payLoad;

    const hashPassword = await bcrypt.hash(password, 10);

    const result = await pool.query(`
       INSERT INTO users(name, email, password, role) VALUES
       ($1, $2, $3, COALESCE($4, 'attendee')) RETURNING * 
        `, [name, email, hashPassword, role]
    );

    delete result.rows[0].password;
    return result;
}

const loginUserFromDB = async (payLoad: { email: string, password: string }) => {
    const { email, password } = payLoad;

    const user = await pool.query(`
        SELECT * FROM users
        WHERE email = $1
        `, [email])

    if (user.rowCount === 0) {
        throw new Error("Invalid Credentials");
    }

    const matchPassword = await bcrypt.compare(password, user.rows[0].password);
    if (!matchPassword) {
        throw new Error("Invalid Credentials");
    }

    delete user.rows[0].password;
    return user;
}

export const userService = {
    createUserIntoDB,
    loginUserFromDB
}