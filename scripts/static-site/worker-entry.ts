import { api } from "./lib/api";
import { createWorker } from "./worker.mjs";

export default createWorker(api);
