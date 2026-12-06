// Netlify Server entry point. Importing Express explicitly ensures the
// dependency is part of the server bundle; server.js exports the configured app.
import "express";
import app from "../../server.js";

app.listen(Number(process.env.PORT) || 3000, () => {
  console.log("NusaProcure public demo server started.");
});
