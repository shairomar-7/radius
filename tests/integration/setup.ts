// Integration tests need a Postgres + PostgREST with supabase/app.sql + seed.sql loaded.
// Locally: RADIUS_TEST_DB=1 SUPABASE_URL=... SUPABASE_SECRET_KEY=... npm test
export const hasDb = process.env.RADIUS_TEST_DB === "1" && !!process.env.SUPABASE_URL;
