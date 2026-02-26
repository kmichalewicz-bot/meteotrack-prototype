import type { User } from '../../entities/User';

export interface UserRepository {
  findById(uid: string): Promise<User | null>;
  findByEmail(email: string): Promise<User | null>;
  save(user: User): Promise<void>;
  findPartnerDomains(): Promise<string[]>;
}
