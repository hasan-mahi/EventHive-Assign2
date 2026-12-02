import bcrypt from "bcryptjs";
import type { IUser } from "./auth.interface.js";
import { pool } from "../../config/db.js";
import jwt, { type SignOptions } from 'jsonwebtoken';
import config from "../../config/env.js";

const createUserIntoDB = async (payLoad: IUser) => {
    const { name, email, password, role } = payLoad;

    // if (!name || !email || !password) {
    //     const error: any = new Error("Name, email and password are required");
    //     error.statusCode = 400;
    //     throw error;
    // }

    const existingUser = await pool.query(`
        SELECT * FROM users
        WHERE email = $1
    `, [email]);

    if (existingUser.rows.length > 0) {
        const error: any = new Error("Email already registered");
        error.statusCode = 409;
        throw error;
    }

    // const userRole = role || "attendee";

    // if (userRole !== "attendee" && userRole !== "organizer") {
    //     const error: any = new Error("Invalid user role");
    //     error.statusCode = 400;
    //     throw error;
    // }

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

    // if (!email || !password) {
    //     const error: any = new Error("Email and password are required");
    //     error.statusCode = 400;
    //     throw error;
    // }

    const user = await pool.query(`
        SELECT * FROM users
        WHERE email = $1
        `, [email])

    if (user.rows.length === 0) {
        const error: any = new Error("Invalid email or password");
        error.statusCode = 401;
        throw error;
    }

    const matchPassword = await bcrypt.compare(password, user.rows[0].password);
    if (!matchPassword) {
        const error: any = new Error("Invalid email or password");
        error.statusCode = 401;
        throw error;
    }

    const jwtPayload = {
        id: user.rows[0].id,
        role: user.rows[0].role
    }

    const options: SignOptions = {
        expiresIn: config.jwt_expires_in as NonNullable<SignOptions["expiresIn"]>
    }

    const token = jwt.sign(jwtPayload, config.jwt_token as string, options);

    delete user.rows[0].password;
    delete user.rows[0].created_at;
    delete user.rows[0].updated_at;
    return { token, user: user.rows[0] };
}

export const authService = {
    createUserIntoDB,
    loginUserFromDB
}