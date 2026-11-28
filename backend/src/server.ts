import app from './app';
import { env } from './config/env';

app.listen(env.port, () => {
  console.log(
    `[Titanium Fitness API] Corriendo en http://localhost:${env.port}${env.apiPrefix} (${env.nodeEnv})`,
  );
});
