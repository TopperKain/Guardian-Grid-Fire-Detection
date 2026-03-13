import app from "./app";
import { startAutoScan } from "./lib/auto-scan";

const rawPort = process.env["PORT"];

if (!rawPort) {
  throw new Error(
    "PORT environment variable is required but was not provided.",
  );
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

app.listen(port, () => {
  console.log(`Server listening on port ${port}`);
  console.log("Starting Guardian Grid — 30mi radius monitoring from Doral Academy of Northern Nevada...");
  startAutoScan();
});
