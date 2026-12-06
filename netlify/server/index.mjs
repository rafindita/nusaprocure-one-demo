// Netlify Server entry point for the NusaProcure Express application.
// Import dependencies explicitly so Netlify's server bundler includes them.
import "express";
import "pg";
import "helmet";
import "express-rate-limit";
import app from "../../server.js";

// Netlify assigns PORT at runtime and waits for this server to start.
app.listen(Number(process.env.PORT) || 3000, () => {
  console.log("NusaProcure public demo berjalan pada port Netlify.");
});

// Runtime files read or served by server.js must be included in the server bundle.
export const config = {
  includedFiles: [
    "../../certs/prod-ca-2021.crt",
    "../../seed.sql",
    "../../*.html",
    "../../*.js",
    "../../*.css"
  ]
};
