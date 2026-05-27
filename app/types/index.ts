export type SpotStatus = 'available' | 'assigned' | 'expired' | 'cancelled'
export type QueueStatus = 'waiting' | 'matched' | 'confirmed' | 'expired' | 'cancelled'

export interface ParkingSpot {
  id: string
  user_id: string
  lat: number
  lng: number
  address: string
  status: SpotStatus
  expires_at: string
  assigned_to: string
  assigned_at: string
  created: string
  updated: string
}

export interface SearchQueueEntry {
  id: string
  user_id: string
  zone_lat: number
  zone_lng: number
  status: QueueStatus
  matched_spot_id: string
  response_deadline: string
  created: string
  updated: string
}

export interface SpotReport {
  id: string
  spot_id: string
  reporter_id: string
  created: string
  updated: string
}

export interface Coords {
  lat: number
  lng: number
}
