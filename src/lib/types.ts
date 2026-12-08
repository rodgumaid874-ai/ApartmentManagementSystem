export type RoomStatus = "available" | "occupied" | "maintenance";

export type ContractStatus = "active" | "ended";

export type PaymentMethod = "cash" | "gcash" | "bank_transfer" | "other";

/** Calculated, never stored as the source of truth. */
export type PaymentStatus = "paid" | "partial" | "unpaid" | "overdue";

export interface AdminUser {
  id: string;
  full_name: string;
  email: string;
  created_at: string;
}

export interface Room {
  id: string;
  room_number: string;
  description: string;
  monthly_rent: number;
  status: RoomStatus;
  created_at: string;
  updated_at: string;
}

export interface Tenant {
  id: string;
  full_name: string;
  contact_number: string;
  address: string;
  emergency_contact: string;
  created_at: string;
  updated_at: string;
}

export interface RentalContract {
  id: string;
  tenant_id: string;
  room_id: string;
  start_date: string;
  end_date: string | null;
  monthly_rent: number;
  due_day: number;
  security_deposit: number;
  advance_payment: number;
  status: ContractStatus;
  created_at: string;
}

export interface RentalPeriod {
  id: string;
  rental_contract_id: string;
  period_month: number;
  period_year: number;
  amount_due: number;
  due_date: string;
  created_at: string;
}

export interface Payment {
  id: string;
  rental_period_id: string;
  amount_paid: number;
  payment_date: string;
  payment_method: PaymentMethod;
  reference_number: string | null;
  notes: string | null;
  created_at: string;
  /** Who entered the payment. Present once authentication is in use. */
  recorded_by: string | null;
}

export interface Database {
  users: AdminUser[];
  rooms: Room[];
  tenants: Tenant[];
  contracts: RentalContract[];
  periods: RentalPeriod[];
  payments: Payment[];
}

export interface RoomInput {
  room_number: string;
  description: string;
  monthly_rent: number;
  status: RoomStatus;
}

export interface TenantInput {
  full_name: string;
  contact_number: string;
  address: string;
  emergency_contact: string;
}

export interface AssignTenantInput {
  tenant_id: string;
  room_id: string;
  start_date: string;
  monthly_rent: number;
  due_day: number;
  security_deposit: number;
  advance_payment: number;
}

export interface PaymentInput {
  rental_period_id: string;
  amount_paid: number;
  payment_date: string;
  payment_method: PaymentMethod;
  reference_number: string | null;
  notes: string | null;
}
