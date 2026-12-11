export interface PurchaseStats {
  orders: number;
  reviews: number;
  wishlist: number;
}

export interface UserProfile {
  id: string;
  displayName: string;
  username: string;
  avatarUrl?: string;
  bio?: string;
  email?: string;
  location?: string;
  websiteUrl?: string;
  /** ISO 8601 */
  joinedAt: string;
  stats: PurchaseStats;
}
