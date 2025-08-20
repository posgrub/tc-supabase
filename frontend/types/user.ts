export interface User {
  id: bigint;
  user_email: string;
  password?: string;
  address: string;
  phone: string;
  is_super_admin: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface DbUser {
  id: bigint;
  user_id: string | null;
  user_email: string;
  address: string;
  phone: string;
  is_super_admin: boolean | null;
  created_at: Date;
  updated_at: Date;
} 