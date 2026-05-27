/// <reference path="../pb_data/types.d.ts" />

onRecordCreateRequest((e) => {
  var userId = e.auth ? e.auth.id : ''
  if (!userId) {
    throw new BadRequestError('Authentication required')
  }

  // only 1 active queue entry per user
  var existing = $app.findRecordsByFilter(
    'search_queue',
    'user_id = {:uid} && (status = "waiting" || status = "matched")',
    '', 1, 0,
    { uid: userId }
  )
  if (existing.length > 0) {
    throw new BadRequestError('Ya estás en la fila de búsqueda')
  }

  e.record.set('user_id', userId)
  e.record.set('status', 'waiting')
  e.next()
}, 'search_queue')

onRecordAfterCreateSuccess((e) => {
  var entry = e.record
  var zoneLat = entry.get('zone_lat')
  var zoneLng = entry.get('zone_lng')

  var spot = findNearbyAvailableSpot(zoneLat, zoneLng)
  if (spot) {
    assignSpotToQueueEntry(spot, entry)
  }

  e.next()
}, 'search_queue')

// when queue entry status changes to matched, record response deadline (already set by parking hook)
onRecordUpdateRequest((e) => {
  var newStatus = e.record.get('status')

  if (newStatus === 'confirmed') {
    // spot is confirmed — mark spot as assigned/confirmed
    var spotId = e.record.get('matched_spot_id')
    if (spotId) {
      try {
        var spot = $app.findRecordById('parking_spots', spotId)
        spot.set('status', 'assigned')
        $app.save(spot)
      } catch (_) {}
    }
  }

  e.next()
}, 'search_queue')

// cron: expire queue entries where response_deadline passed without confirmation
cronAdd('expire_queue_matches', '* * * * *', function () {
  var expired = $app.findRecordsByFilter(
    'search_queue',
    'status = "matched" && response_deadline != "" && response_deadline < {:now}',
    '', 0, 0,
    { now: new Date().toISOString() }
  )

  expired.forEach(function (entry) {
    var spotId = entry.get('matched_spot_id')

    // expire this entry
    entry.set('status', 'expired')
    $app.save(entry)

    // free the spot back to available and find next in queue
    if (spotId) {
      try {
        var spot = $app.findRecordById('parking_spots', spotId)
        if (spot.get('status') === 'assigned' && !spot.get('assigned_at')) {
          spot.set('status', 'available')
          spot.set('assigned_to', '')
          spot.set('assigned_at', '')
          $app.save(spot)

          var nextEntry = findNextQueueEntryForSpot(spot.get('lat'), spot.get('lng'))
          if (nextEntry) {
            assignSpotToQueueEntry(spot, nextEntry)
          }
        }
      } catch (_) {}
    }
  })
})
