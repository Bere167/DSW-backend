import { BaseEntity } from '@mikro-orm/core';

export abstract class OrmEntity extends BaseEntity {
  toJSON(): Record<string, unknown> {
    return Object.fromEntries(Object.entries(this.toObject()));
  }
}
