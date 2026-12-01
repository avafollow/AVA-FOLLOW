// Danh sách người dùng tham gia mới thực tế (Đã xóa toàn bộ dữ liệu mẫu/demo)
export interface RecentJoinedUser {
  id: string;
  name: string;
  handle: string;
  location: string;
  action: string;
  timeAgo: string;
  initial: string;
  colorClass: string;
}

export const RECENT_JOINED_USERS_100: RecentJoinedUser[] = [];
