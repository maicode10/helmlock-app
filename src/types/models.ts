
export type UserRole = 'admin' | 'student';

export type LockerStatus =
  | 'available'
  | 'reserved'
  | 'occupied'
  | 'out_of_service';

export type ReservationStatus =
  | 'reserved'
  | 'stored'
  | 'completed'
  | 'expired'
  | 'cancelled';

export type ReportStatus = 'open' | 'resolved';

export type QRType = 'in' | 'out';

export interface User {
  id: number;
  name: string;
  mobile: string | null;
  email: string;
  role: UserRole;
  no_show_count: number;
  blocked_until: string | null;
  created_at: string;
}

export interface Locker {
  id: number;
  number: string;
  location: string;
  status: LockerStatus;
  is_physical?: boolean;
}

export interface AdminLocker extends Locker {
  current: Reservation | null;
  history_count: number;
}

export interface ReservationLocker {
  id: number | null;
  number: string;
  location: string;
}

export interface ReservationFees {
  hours: number;
  late_hours: number;
  overnight: boolean;
  drop_off: number;
  retrieval: number;
  late_fee: number;
  due_at_retrieval: number;
  total: number;
}

export interface Reservation {
  id: number;
  user_id?: number;
  locker_id?: number;
  start_time: string;
  end_time: string;
  arrive_by: string;
  status: ReservationStatus;
  stored_at: string | null;
  retrieved_at: string | null;
  locker: ReservationLocker;
  is_late: boolean;
  fees: ReservationFees;
  created_at: string;
  user?: {
    id: number | null;
    name: string;
    email: string;
    mobile: string | null;
  };
}

export interface QRCode {
  type: QRType;
  token: string;
  used_at: string | null;
  usable: boolean;
}

export interface Report {
  id: number;
  user_id: number;
  locker_id: number | null;
  message: string;
  status: ReportStatus;
  created_at: string;
  user?: {
    name: string;
    email: string;
  } | null;
  locker?: string | null;
}

export interface ActivityLog {
  id: number;
  action: string;
  details: string | null;
  amount: number;
  created_at: string;
  user: string | null;
  admin: string | null;
  locker: string | null;
}
