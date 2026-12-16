import { env } from "~/env.config";
import { prepareDatabase } from "../globalSetup";

void prepareDatabase(env.DATABASE_URL);
