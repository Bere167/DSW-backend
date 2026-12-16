export interface Repository<T> {
  findAll(page?: number, limit?: number): Promise<T[] | undefined>
  findOne(item: { id: string }): Promise<T | undefined>
  add(item: any): Promise<T | undefined>;
  update(id: string, item: T): Promise<T | undefined>
  delete(item: { id: string }): Promise<T | undefined>
}