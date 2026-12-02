import { Router } from "express";
import { bookingController } from "./booking.controller.js";
import auth from "../../middleware/auth.middleware.js";
import { USER_ROLE } from "../../types/index.js";
import { validateRequest } from "../../middleware/validateRequest.js";
import { bookingValidation } from "../../utils/booking.validation.js";

const router = Router();

router.post('/', auth(USER_ROLE.attendee, USER_ROLE.organizer), validateRequest(bookingValidation.createBookingSchema), bookingController.bookTicket);
router.get('/', auth(USER_ROLE.attendee, USER_ROLE.organizer), bookingController.userBooking);
router.patch('/:id/cancel', auth(USER_ROLE.attendee, USER_ROLE.organizer), validateRequest(bookingValidation.cancelBookingSchema), bookingController.cancelBooking);

export const BookingRouter = router;