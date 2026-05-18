import "dotenv/config";
import { createApp } from "./app.js";
import { env } from "./config/env.js";

const app = createApp();

app.listen(env.PORT, () => {
  console.log(`Leave Management API running on http://localhost:${env.PORT}`);
  console.log(`Swagger UI: http://localhost:${env.PORT}/api/docs`);
  console.log(`Health:     http://localhost:${env.PORT}/health`);
});
