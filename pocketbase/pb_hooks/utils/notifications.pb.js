/// <reference path="../../pb_data/types.d.ts" />

var QUEUE_RADIUS_METERS = 300
var SPOT_EXPIRY_SECONDS = 120
var RESPONSE_WINDOW_SECONDS = 20

function haversineDistance(lat1, lng1, lat2, lng2) {
  var R = 6371000
  var dLat = (lat2 - lat1) * Math.PI / 180
  var dLng = (lng2 - lng1) * Math.PI / 180
  var a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2)
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

function findNextQueueEntryForSpot(spotLat, spotLng) {
  var candidates = $app.findRecordsByFilter(
    'search_queue',
    'status = "waiting"',
    'created',
    50, 0, {}
  )
  for (var i = 0; i < candidates.length; i++) {
    var entry = candidates[i]
    var dist = haversineDistance(spotLat, spotLng, entry.get('zone_lat'), entry.get('zone_lng'))
    if (dist <= QUEUE_RADIUS_METERS) {
      return entry
    }
  }
  return null
}

function assignSpotToQueueEntry(spot, queueEntry) {
  var deadline = new Date(Date.now() + RESPONSE_WINDOW_SECONDS * 1000)

  queueEntry.set('status', 'matched')
  queueEntry.set('matched_spot_id', spot.id)
  queueEntry.set('response_deadline', deadline.toISOString())
  $app.save(queueEntry)

  spot.set('status', 'assigned')
  spot.set('assigned_to', queueEntry.get('user_id'))
  spot.set('assigned_at', new Date().toISOString())
  $app.save(spot)
}

function findNearbyAvailableSpot(zoneLat, zoneLng) {
  var candidates = $app.findRecordsByFilter(
    'parking_spots',
    'status = "available"',
    '-created',
    20, 0, {}
  )
  for (var i = 0; i < candidates.length; i++) {
    var spot = candidates[i]
    var dist = haversineDistance(zoneLat, zoneLng, spot.get('lat'), spot.get('lng'))
    if (dist <= QUEUE_RADIUS_METERS) {
      return spot
    }
  }
  return null
}
