export interface Detection {
  id: number;
  object: string;
  confidence: number;
  timestamp: string;
  image_url: string;
  status: 'resolved' | 'unresolved';
  severity?: 'high' | 'medium' | 'low';
  bounding_box?: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
}

export interface Alert {
  id: number;
  detection_id: number;
  object_detected: string;
  timestamp: string;
  severity: 'high' | 'medium' | 'low';
  status: 'active' | 'acknowledged' | 'resolved';
  email_sent: boolean;
  web_notification_sent: boolean;
}

export interface Statistics {
  total_today: number;
  alerts_today: number;
  most_detected: string;
  trends: Array<{
    date: string;
    object: string;
    count: number;
  }>;
}