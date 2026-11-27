import express, { type Application } from 'express';
import cors from 'cors';
import cookie_parser from 'cookie-parser';
import { userRouter } from './modules/users/user.route.js';
const app: Application = express()
const port = 3000

app.use(cors());
app.use(cookie_parser());
app.use(express.json());
app.use(express.urlencoded({extended: true}));

app.use('/api/v1/auth', userRouter);

app.get('/', (req, res) => {
  res.send('Hello World!')
})

export default app;