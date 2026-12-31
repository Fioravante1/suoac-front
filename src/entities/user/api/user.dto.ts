import type { ApiSchemas, DtoFor } from "@/shared/api";

import type { UserProfile } from "../model/user";

/** `GET` e `PATCH /users/me`, e o usuario que acompanha a sessao. */
export type UserDto = DtoFor<UserProfile, ApiSchemas["UserResponse"]>;
