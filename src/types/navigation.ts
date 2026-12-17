
import type { AdminLocker, User } from './models';

export type RootStackParamList = {
  Welcome: undefined;
  Login: { notice?: string } | undefined;
  Register: undefined;
  ForgotPassword: undefined;
  Terms: undefined;
  Faq: undefined;

  StudentTabs: undefined;
  ReservationDetail: {
    id: number;
    justReserved?: boolean;
  };
  Report: undefined;

  AdminTabs: undefined;
  AdminLockerForm: { locker?: AdminLocker } | undefined;
  AdminReports: undefined;
  AdminTeam: undefined;
  AdminExport: undefined;
  AdminQr: undefined;
  AdminStudent: { student: User };
  AdminActivity: undefined;

  Profile: undefined;
};

export type StudentTabParamList = {
  Home: undefined;
  Reserve: undefined;
  MyQR: undefined;
  History: undefined;
};

export type AdminTabParamList = {
  Overview: undefined;
  Lockers: undefined;
  Reservations: undefined;
  Students: undefined;
  More: undefined;
};
