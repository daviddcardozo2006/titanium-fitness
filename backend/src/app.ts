import cors from 'cors';
import express from 'express';
import { corsOptions } from './config/cors';
import { env } from './config/env';
import { authMockMiddleware } from './middlewares/authMock.middleware';
import { errorHandler } from './middlewares/errorHandler';
import { notFoundHandler } from './middlewares/notFound';
import { apiRouter } from './routes';

const app = express();

app.use(cors(corsOptions));
app.use(express.json());
app.use(authMockMiddleware);

app.use(env.apiPrefix, apiRouter);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
