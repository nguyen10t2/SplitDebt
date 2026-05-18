import { t, type TSchema } from "elysia";

export namespace SharedDto {
  export const PaginationQuery = t.Object({
    limit: t.Optional(t.Numeric({ default: 20, maximum: 100, minimum: 1 })),
    page: t.Optional(t.Numeric({ default: 1, minimum: 1 })),
  });

  export type PaginationRequest = typeof PaginationQuery.static;

  export const PaginatedResponse = <T extends TSchema>(schema: T) =>
    t.Object({
      items: t.Array(schema),
      meta: t.Object({
        limit: t.Number(),
        page: t.Number(),
        total: t.Number(),
        totalPages: t.Number(),
      }),
    });

  export interface Paginated<T> {
    items: T[];
    meta: {
      limit: number;
      page: number;
      total: number;
      totalPages: number;
    };
  }
}
