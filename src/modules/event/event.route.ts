import { Router } from "express";
import { eventController } from "./event.controller.js";
import auth from "../../middleware/auth.middleware.js";
import { USER_ROLE } from "../../types/index.js";
import { validateRequest } from "../../middleware/validateRequest.js";
import { eventValidation } from "../../utils/event.validation.js";

const router = Router();

router.post('/', auth(USER_ROLE.organizer), validateRequest(eventValidation.createEventSchema), eventController.createEvent)
router.get('/', eventController.getAllEvent)
router.get('/:id', validateRequest(eventValidation.getSingleEventSchema), eventController.getOneEvent)
router.put('/:id', auth(USER_ROLE.organizer), validateRequest(eventValidation.updateEventSchema), eventController.updateEvent)
router.delete('/:id', auth(USER_ROLE.organizer), validateRequest(eventValidation.getSingleEventSchema), eventController.deleteEvent)

export const eventRouter = router;