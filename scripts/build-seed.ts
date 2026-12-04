import { writeFileSync } from "fs";
import { seedSql } from "../src/lib/seed/seed-sql";

writeFileSync(new URL("../supabase/seed.sql", import.meta.url), seedSql());
console.log("wrote supabase/seed.sql");
