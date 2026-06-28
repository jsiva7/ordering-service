import { randomUUID } from "node:crypto";

const uuid = (): string => randomUUID();

export const generatorUtil = { uuid };
