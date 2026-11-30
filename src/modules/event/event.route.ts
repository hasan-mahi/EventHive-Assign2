import { Router } from "express";
import { eventController } from "./event.controller.js";
import auth from "../../middleware/auth.middleware.js";
import { USER_ROLE } from "../../types/index.js";

const router = Router();

router.post('/', auth(USER_ROLE.organizer), eventController.createEvent)
router.get('/', eventController.getAllEvent)
router.get('/:id', eventController.getOneEvent)
router.put('/:id',auth(USER_ROLE.organizer), eventController.updateEvent)
router.delete('/:id', auth(USER_ROLE.organizer), eventController.deleteEvent)

export const eventRouter = router;