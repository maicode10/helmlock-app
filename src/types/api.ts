
import type {
  User,
  Locker,
  AdminLocker,
  Reservation,
  QRCode,
  Report,
  ActivityLog,
} from './models';

export interface AuthResponse {
  token: string;
  user: User;
}

export interface UserResponse {
  user: User;
}

export interface LockersResponse {
  lockers: Locker[];
}

export interface AdminLockersResponse {
  lockers: AdminLocker[];
}

export interface ReservationResponse {
  reservation: Reservation;
}

export interface HistoryResponse {
  reservations: Reservation[];
}

export interface QRResponse {
  qr: QRCode | null;
}

export interface ReportsResponse {
  reports: Report[];
}

export interface AdminReservationsResponse {
  reservations: Reservation[];
}

export interface AdminActivityResponse {
  logs: ActivityLog[];
}

export interface ApiErrorResponse {
  message: string;
  errors?: Record<string, string[]>;
}
