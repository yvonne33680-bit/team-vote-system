export interface User {
  id: string;
  name: string;
  avatar: string | null;
  wechat_id: string | null;
  password_hash: string | null;
  is_admin: boolean;
  created_at: string;
}

export interface Activity {
  id: string;
  title: string;
  description: string | null;
  creator_id: string;
  created_at: string;
}

export interface Vote {
  id: string;
  user_id: string;
  activity_id: string;
  created_at: string;
}

export interface Comment {
  id: string;
  user_id: string;
  activity_id: string;
  content: string;
  created_at: string;
}

export interface Setting {
  id: string;
  vote_deadline: string | null;
  key: string | null;
  value: unknown;
}

export interface ActivityWithVotes extends Activity {
  vote_count: number;
  creator?: { name: string; avatar: string | null };
}
