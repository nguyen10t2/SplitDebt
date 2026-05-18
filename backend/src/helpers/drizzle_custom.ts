import { customType, timestamp, uuid } from "drizzle-orm/pg-core";
import { v7 as uuidv7 } from "uuid";

export const uuidV7 = (name: string) => uuid(name).$defaultFn(() => uuidv7());

export const lower = customType<{
  data: string;
  config: { length: number };
}>({
  dataType(config) {
    return `varchar(${config?.length})`;
  },

  toDriver(value: string) {
    return value.toLowerCase();
  },
});

export const created = (name: string) =>
  timestamp(name, { withTimezone: true }).defaultNow().notNull();

export const updated = (name: string) =>
  timestamp(name, { withTimezone: true })
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull();

export interface Pageable {
  cursor?: string;
  size: number;
}

export interface Page<T> {
  content: T[];
  cursor?: string;
  size: number;
}
