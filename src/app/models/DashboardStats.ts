interface DashboardStats {
  totalMembers: {
    count: number;
    label: string;
    icon: string;
    color: string;
  };
  todayAttendance: {
    count: number;
    label: string;
    icon: string;
    color: string;
  };
  monthlyRevenue: {
    amount: number;
    label: string;
    icon: string;
    color: string;
  };
  expiredSubscriptions: {
    count: number;
    label: string;
    icon: string;
    color: string;
  };
  activeMembers: {
    count: number;
    label: string;
    icon: string;
    color: string;
  };
}