import express, { type Application } from 'express';
import cors from 'cors';
import cookie_parser from 'cookie-parser';
import { authRouter } from './modules/auth/auth.route.js';
import { eventRouter } from './modules/event/event.route.js';
import { BookingRouter } from './modules/booking/booking.route.js';
const app: Application = express()
const port = 3000

app.use(cors());
app.use(cookie_parser());
app.use(express.json());
app.use(express.urlencoded({extended: true}));

app.use('/api/v1/auth', authRouter);
app.use('/api/v1/events', eventRouter);
app.use('/api/v1/bookings', BookingRouter);

app.get('/', (req, res) => {
  res.send('Hello World!')
})

export default app;