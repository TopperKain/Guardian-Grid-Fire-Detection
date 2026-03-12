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
  console.log("Starting 24/7 auto-scan for Reno, NV monitoring zone...");
  startAutoScan();
});
