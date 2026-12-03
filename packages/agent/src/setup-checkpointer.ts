import { stdout } from "node:process";

import { setupCheckpointerTables } from "./checkpointer";

await setupCheckpointerTables();

stdout.write("LangGraph PostgresSaver checkpoint tables are set up on Neon.\n");
