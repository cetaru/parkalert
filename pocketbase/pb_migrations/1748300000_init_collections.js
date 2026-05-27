/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const usersCol = app.findCollectionByNameOrId('users')

  app.save(new Collection({
    id: 'parkalert_spots01',
    name: 'parking_spots',
    type: 'base',
    listRule: '@request.auth.id != ""',
    viewRule: '@request.auth.id != ""',
    createRule: '@request.auth.id != ""',
    updateRule: '@request.auth.id = user_id',
    deleteRule: null,
    fields: [
      {
        id: 'rel_spot_user', name: 'user_id', type: 'relation',
        required: true, collectionId: usersCol.id, maxSelect: 1, cascadeDelete: false,
        system: false, hidden: false, presentable: false
      },
      {
        id: 'num_spot_lat', name: 'lat', type: 'number',
        required: true, system: false, hidden: false, presentable: false
      },
      {
        id: 'num_spot_lng', name: 'lng', type: 'number',
        required: true, system: false, hidden: false, presentable: false
      },
      {
        id: 'txt_spot_addr', name: 'address', type: 'text',
        required: false, system: false, hidden: false, presentable: false
      },
      {
        id: 'sel_spot_status', name: 'status', type: 'select',
        required: true, system: false, hidden: false, presentable: false,
        values: ['available', 'assigned', 'expired', 'cancelled'], maxSelect: 1
      },
      {
        id: 'rel_spot_assigned', name: 'assigned_to', type: 'relation',
        required: false, collectionId: usersCol.id, maxSelect: 1, cascadeDelete: false,
        system: false, hidden: false, presentable: false
      },
      {
        id: 'dat_spot_expires', name: 'expires_at', type: 'date',
        required: false, system: false, hidden: false, presentable: false
      },
      {
        id: 'dat_spot_assigned', name: 'assigned_at', type: 'date',
        required: false, system: false, hidden: false, presentable: false
      },
      {
        id: 'autodate_created', name: 'created', type: 'autodate',
        onCreate: true, onUpdate: false, system: false, hidden: false, presentable: false
      },
      {
        id: 'autodate_updated', name: 'updated', type: 'autodate',
        onCreate: true, onUpdate: true, system: false, hidden: false, presentable: false
      }
    ]
  }))

  app.save(new Collection({
    id: 'parkalert_queue01',
    name: 'search_queue',
    type: 'base',
    listRule: '@request.auth.id = user_id',
    viewRule: '@request.auth.id = user_id',
    createRule: '@request.auth.id != ""',
    updateRule: '@request.auth.id = user_id',
    deleteRule: null,
    fields: [
      {
        id: 'rel_queue_user', name: 'user_id', type: 'relation',
        required: true, collectionId: usersCol.id, maxSelect: 1, cascadeDelete: false,
        system: false, hidden: false, presentable: false
      },
      {
        id: 'num_queue_lat', name: 'zone_lat', type: 'number',
        required: true, system: false, hidden: false, presentable: false
      },
      {
        id: 'num_queue_lng', name: 'zone_lng', type: 'number',
        required: true, system: false, hidden: false, presentable: false
      },
      {
        id: 'sel_queue_status', name: 'status', type: 'select',
        required: true, system: false, hidden: false, presentable: false,
        values: ['waiting', 'matched', 'confirmed', 'expired', 'cancelled'], maxSelect: 1
      },
      {
        id: 'rel_queue_spot', name: 'matched_spot_id', type: 'relation',
        required: false, collectionId: 'parkalert_spots01', maxSelect: 1, cascadeDelete: false,
        system: false, hidden: false, presentable: false
      },
      {
        id: 'dat_queue_deadline', name: 'response_deadline', type: 'date',
        required: false, system: false, hidden: false, presentable: false
      },
      {
        id: 'autodate_created', name: 'created', type: 'autodate',
        onCreate: true, onUpdate: false, system: false, hidden: false, presentable: false
      },
      {
        id: 'autodate_updated', name: 'updated', type: 'autodate',
        onCreate: true, onUpdate: true, system: false, hidden: false, presentable: false
      }
    ]
  }))

  app.save(new Collection({
    id: 'parkalert_reports1',
    name: 'spot_reports',
    type: 'base',
    listRule: null,
    viewRule: null,
    createRule: '@request.auth.id != ""',
    updateRule: null,
    deleteRule: null,
    fields: [
      {
        id: 'rel_report_spot', name: 'spot_id', type: 'relation',
        required: true, collectionId: 'parkalert_spots01', maxSelect: 1, cascadeDelete: true,
        system: false, hidden: false, presentable: false
      },
      {
        id: 'rel_report_user', name: 'reporter_id', type: 'relation',
        required: true, collectionId: usersCol.id, maxSelect: 1, cascadeDelete: false,
        system: false, hidden: false, presentable: false
      },
      {
        id: 'autodate_created', name: 'created', type: 'autodate',
        onCreate: true, onUpdate: false, system: false, hidden: false, presentable: false
      },
      {
        id: 'autodate_updated', name: 'updated', type: 'autodate',
        onCreate: true, onUpdate: true, system: false, hidden: false, presentable: false
      }
    ]
  }))

}, (app) => {
  ['spot_reports', 'search_queue', 'parking_spots'].forEach(function (name) {
    try { app.delete(app.findCollectionByNameOrId(name)) } catch (_) {}
  })
})
