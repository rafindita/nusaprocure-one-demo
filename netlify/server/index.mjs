// Netlify Server entry point.
// Explicit imports make every external runtime dependency visible to the bundler.
import "express";
import "pg";
import "helmet";
import "express-rate-limit";
import app from "../../server.js";

app.listen(Number(process.env.PORT) || 3000, () => {
  console.log("NusaProcure public demo server is listening.");
});
