import { Router } from "express";
import { bookingController } from "./booking.controller.js";

const router = Router();

router.get('/', bookingController.bookTicket)

export const BookingRouter = router;