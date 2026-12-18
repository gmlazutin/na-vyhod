import { readFile } from "node:fs/promises";
import { pool } from "./db";

const connection = await pool.connect();
try {
  const [schema, seed] = await Promise.all([
    readFile(new URL("./schema.sql", import.meta.url), "utf8"),
    readFile(new URL("./seed.sql", import.meta.url), "utf8"),
  ]);
  await connection.query("BEGIN");
  await connection.query("SELECT pg_advisory_xact_lock(325626)");
  await connection.query(schema);
  await connection.query(seed);
  await connection.query("COMMIT");
  console.log("Таблицы и демо-данные готовы.");
} catch (error) {
  await connection.query("ROLLBACK");
  throw error;
} finally {
  connection.release();
  await pool.end();
}
