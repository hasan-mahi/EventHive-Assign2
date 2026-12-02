import * as z from 'zod';

const registerSchema = z.object({
    name: z.string().min(1, "Name is required"),
    email: z.email("Invalid email"),
    password: z.string().min(4, "Password must be at least 4 characters long"),
    role: z.enum(["attendee", "organizer"]).default("attendee")
})

const loginSchema = z.object({
     email: z.email("Invalid email"),
     password: z.string().min(1, "Password is required")
})

export const authValidation = {
    registerSchema,
    loginSchema
}