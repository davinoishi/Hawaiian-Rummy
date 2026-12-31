// node --import ./tests/register.mjs --test tests/*.test.mts   (no packages needed; Node 24)
import { register } from "node:module";
register("./ts-loader.mjs", import.meta.url);
