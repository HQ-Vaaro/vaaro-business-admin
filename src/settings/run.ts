import { AdminError } from "../admin-client";
import { errors } from "../strings/settings";

export const errorText = (e: unknown): string => errors[e instanceof AdminError ? e.code : "unknown"];
