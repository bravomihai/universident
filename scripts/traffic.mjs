import "dotenv/config";
import { Client } from "pg";

if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required.");
const client = new Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
try {
  const { rows } = await client.query(`
    SELECT day::text AS day,
      SUM(CASE WHEN metric = 'home' THEN count ELSE 0 END)::int AS home,
      SUM(CASE WHEN metric = 'directory' THEN count ELSE 0 END)::int AS directory,
      SUM(CASE WHEN metric = 'patientForm' THEN count ELSE 0 END)::int AS patient_form,
      SUM(CASE WHEN metric = 'patientSignup' THEN count ELSE 0 END)::int AS patient_signups
    FROM daily_count
    WHERE day >= (now() AT TIME ZONE 'Europe/Bucharest')::date - 29
    GROUP BY day ORDER BY day DESC
  `);
  console.log("Last 30 days in Bucharest. Page requests can repeat. Signups include unverified accounts.");
  console.table(rows);
} finally {
  await client.end();
}
