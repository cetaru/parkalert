/// <reference path="../pb_data/types.d.ts" />

onRecordCreateRequest((e) => {
  var userId = e.auth ? e.auth.id : ''
  if (!userId) {
    throw new BadRequestError('Authentication required')
  }

  // rate limit: 1 active spot per user
  var existing = $app.findRecordsByFilter(
    'parking_spots',
    'user_id = {:uid} && status = "available"',
    '', 1, 0,
    { uid: userId }
  )
  if (existing.length > 0) {
    throw new BadRequestError('Ya tenés un lugar activo publicado')
  }

  e.record.set('user_id', userId)
  e.record.set('status', 'available')

  var expiresAt = new Date(Date.now() + 120 * 1000)
  e.record.set('expires_at', expiresAt.toISOString())

  e.next()
}, 'parking_spots')

onRecordAfterCreateSuccess((e) => {
  var spot = e.record
  var lat = spot.get('lat')
  var lng = spot.get('lng')

  var queueEntry = findNextQueueEntryForSpot(lat, lng)
  if (queueEntry) {
    assignSpotToQueueEntry(spot, queueEntry)
  }

  e.next()
}, 'parking_spots')

// report spot as false — if 3+ reports, expire it
onRecordCreateRequest((e) => {
  var spotId = e.record.get('spot_id')
  if (!spotId) {
    throw new BadRequestError('spot_id required')
  }

  var reporterId = e.auth ? e.auth.id : ''
  if (!reporterId) {
    throw new BadRequestError('Authentication required')
  }

  e.record.set('reporter_id', reporterId)
  e.next()
}, 'spot_reports')

onRecordAfterCreateSuccess((e) => {
  var spotId = e.record.get('spot_id')

  var reports = $app.findRecordsByFilter(
    'spot_reports',
    'spot_id = {:sid}',
    '', 0, 0,
    { sid: spotId }
  )

  if (reports.length >= 3) {
    try {
      var spot = $app.findRecordById('parking_spots', spotId)
      if (spot.get('status') === 'available') {
        spot.set('status', 'expired')
        $app.save(spot)
      }
    } catch (_) {}
  }

  e.next()
}, 'spot_reports')

// cron: expire spots past their expiry time
cronAdd('expire_spots', '* * * * *', function () {
  var expired = $app.findRecordsByFilter(
    'parking_spots',
    'status = "available" && expires_at != "" && expires_at < {:now}',
    '', 0, 0,
    { now: new Date().toISOString() }
  )
  expired.forEach(function (spot) {
    spot.set('status', 'expired')
    $app.save(spot)
  })
})
