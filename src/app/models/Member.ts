export interface Member {
  id: number;
  name: string;
  phone: string;
  email?: string;
  gender: string;
  birthDate?: string;
  address?: string;
  weight?: number;
  height?: number;
  bodyFat?: number;
  healthNotes?: string;
  package: string;
  startDate: string;
  endDate: string;
  amount: number;
  paymentMethod: string;
  profileImageUrl?: string;
  status: string;
  endDateRaw?: string;
  createdAt?: string;
  updatedAt?: string;
  daysRemaining?: number;
  isExpired?: boolean;
}

export interface DashboardStats {
  totalMembers: { count: number; label: string; icon: string; color: string };
  todayAttendance: { count: number; label: string; icon: string; color: string };
  monthlyRevenue: { amount: number; label: string; icon: string; color: string };
  expiredSubscriptions: { count: number; label: string; icon: string; color: string };
  activeMembers: { count: number; label: string; icon: string; color: string };
}

export interface MemberResponse {
  id: number;
  name: string;
  phone: string;
  email?: string;
  gender: string;
  birthDate?: string;
  address?: string;
  weight?: number;
  height?: number;
  bodyFat?: number;
  healthNotes?: string;
  package: string;
  startDate: string;
  endDate: string;
  amount: number;
  paymentMethod: string;
  profileImageUrl?: string;
  status: string;
  createdAt?: string;
  updatedAt?: string;
  daysRemaining?: number;
  isExpired?: boolean;
}