// Standard return shape for Server Actions: either { data } or { error }.
export type ActionResult<T = void> = { data?: T; error?: string };
