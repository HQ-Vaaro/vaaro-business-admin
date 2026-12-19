
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "admin_config": {
                  Row: {
                    "key": string,"value": string
                  }
                  ComputedFields: never
                  Insert: {
                    "key": string,"value": string
                  }
                  Update: {
                    "key"?: string,"value"?: string
                  }
                  Relationships: [
                    
                  ]
                },"admin_invites": {
                  Row: {
                    "claimed_at": string | null,"claimed_by": string | null,"created_at": string,"email": string,"invited_by": string | null,"role": string
                  }
                  ComputedFields: never
                  Insert: {
                    "claimed_at"?: string | null,"claimed_by"?: string | null,"created_at"?: string,"email": string,"invited_by"?: string | null,"role": string
                  }
                  Update: {
                    "claimed_at"?: string | null,"claimed_by"?: string | null,"created_at"?: string,"email"?: string,"invited_by"?: string | null,"role"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "admin_invites_invited_by_fkey"
      columns: ["invited_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"admin_permissions": {
                  Row: {
                    "capability": string,"role": string
                  }
                  ComputedFields: never
                  Insert: {
                    "capability": string,"role": string
                  }
                  Update: {
                    "capability"?: string,"role"?: string
                  }
                  Relationships: [
                    
                  ]
                },"admin_recovery_codes": {
                  Row: {
                    "admin_id": string,"code_hash": string,"created_at": string,"id": number,"used_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "admin_id": string,"code_hash": string,"created_at"?: string,"id"?: never,"used_at"?: string | null
                  }
                  Update: {
                    "admin_id"?: string,"code_hash"?: string,"created_at"?: string,"id"?: never,"used_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "admin_recovery_codes_admin_id_fkey"
      columns: ["admin_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"admin_saved_views": {
                  Row: {
                    "admin_id": string,"created_at": string,"filters": NonNullable<Json>,"id": string,"name": string,"page": string
                  }
                  ComputedFields: never
                  Insert: {
                    "admin_id": string,"created_at"?: string,"filters": NonNullable<Json>,"id"?: string,"name": string,"page": string
                  }
                  Update: {
                    "admin_id"?: string,"created_at"?: string,"filters"?: NonNullable<Json>,"id"?: string,"name"?: string,"page"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "admin_saved_views_admin_id_fkey"
      columns: ["admin_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"appeals": {
                  Row: {
                    "blocked_by": string | null,"decided_at": string | null,"decided_by": string | null,"decision_reason": string | null,"id": string,"kind": string,"logged_by": string | null,"note": string,"received_at": string,"status": string,"subject_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "blocked_by"?: string | null,"decided_at"?: string | null,"decided_by"?: string | null,"decision_reason"?: string | null,"id"?: string,"kind": string,"logged_by"?: string | null,"note": string,"received_at"?: string,"status"?: string,"subject_id": string
                  }
                  Update: {
                    "blocked_by"?: string | null,"decided_at"?: string | null,"decided_by"?: string | null,"decision_reason"?: string | null,"id"?: string,"kind"?: string,"logged_by"?: string | null,"note"?: string,"received_at"?: string,"status"?: string,"subject_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "appeals_blocked_by_fkey"
      columns: ["blocked_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "appeals_decided_by_fkey"
      columns: ["decided_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "appeals_logged_by_fkey"
      columns: ["logged_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"areas": {
                  Row: {
                    "active": boolean,"city_id": string | null,"id": string,"name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"city_id"?: string | null,"id"?: string,"name": string
                  }
                  Update: {
                    "active"?: boolean,"city_id"?: string | null,"id"?: string,"name"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "areas_city_id_fkey"
      columns: ["city_id"]
isOneToOne: false
      referencedRelation: "cities"
      referencedColumns: ["id"]
    }
                  ]
                },"audit_log": {
                  Row: {
                    "action": string,"actor_id": string | null,"actor_role": string | null,"after": Json | null,"before": Json | null,"created_at": string,"id": number,"ip_hash": string | null,"prev_hash": string | null,"reason": string | null,"target_id": string | null,"target_table": string | null,"audit_row_hash": string | null
                  }
                  ComputedFields: "audit_row_hash"
                  Insert: {
                    "action": string,"actor_id"?: string | null,"actor_role"?: string | null,"after"?: Json | null,"before"?: Json | null,"created_at"?: string,"id"?: never,"ip_hash"?: string | null,"prev_hash"?: string | null,"reason"?: string | null,"target_id"?: string | null,"target_table"?: string | null
                  }
                  Update: {
                    "action"?: string,"actor_id"?: string | null,"actor_role"?: string | null,"after"?: Json | null,"before"?: Json | null,"created_at"?: string,"id"?: never,"ip_hash"?: string | null,"prev_hash"?: string | null,"reason"?: string | null,"target_id"?: string | null,"target_table"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"booking_events": {
                  Row: {
                    "actor_id": string | null,"booking_id": string,"channel": string,"created_at": string,"from_status": Database["public"]['Enums']["booking_status"] | null,"id": number,"reason": string | null,"suggested_start": string | null,"to_status": Database["public"]['Enums']["booking_status"]
                  }
                  ComputedFields: never
                  Insert: {
                    "actor_id"?: string | null,"booking_id": string,"channel"?: string,"created_at"?: string,"from_status"?: Database["public"]['Enums']["booking_status"] | null,"id"?: never,"reason"?: string | null,"suggested_start"?: string | null,"to_status": Database["public"]['Enums']["booking_status"]
                  }
                  Update: {
                    "actor_id"?: string | null,"booking_id"?: string,"channel"?: string,"created_at"?: string,"from_status"?: Database["public"]['Enums']["booking_status"] | null,"id"?: never,"reason"?: string | null,"suggested_start"?: string | null,"to_status"?: Database["public"]['Enums']["booking_status"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "booking_events_booking_id_fkey"
      columns: ["booking_id"]
isOneToOne: false
      referencedRelation: "bookings"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "booking_events_booking_id_fkey"
      columns: ["booking_id"]
isOneToOne: false
      referencedRelation: "my_bookings_v"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "booking_events_booking_id_fkey"
      columns: ["booking_id"]
isOneToOne: false
      referencedRelation: "salon_bookings_v"
      referencedColumns: ["id"]
    }
                  ]
                },"booking_proposals": {
                  Row: {
                    "answered_at": string | null,"booking_id": string,"created_at": string,"created_by": string | null,"expires_at": string,"from_staff_id": string | null,"from_start": string,"id": string,"proposed_end": string,"proposed_start": string,"reason": string,"staff_id": string | null,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "answered_at"?: string | null,"booking_id": string,"created_at"?: string,"created_by"?: string | null,"expires_at": string,"from_staff_id"?: string | null,"from_start": string,"id"?: string,"proposed_end": string,"proposed_start": string,"reason": string,"staff_id"?: string | null,"status"?: string
                  }
                  Update: {
                    "answered_at"?: string | null,"booking_id"?: string,"created_at"?: string,"created_by"?: string | null,"expires_at"?: string,"from_staff_id"?: string | null,"from_start"?: string,"id"?: string,"proposed_end"?: string,"proposed_start"?: string,"reason"?: string,"staff_id"?: string | null,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "booking_proposals_booking_id_fkey"
      columns: ["booking_id"]
isOneToOne: false
      referencedRelation: "bookings"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "booking_proposals_booking_id_fkey"
      columns: ["booking_id"]
isOneToOne: false
      referencedRelation: "my_bookings_v"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "booking_proposals_booking_id_fkey"
      columns: ["booking_id"]
isOneToOne: false
      referencedRelation: "salon_bookings_v"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "booking_proposals_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "booking_proposals_from_staff_id_fkey"
      columns: ["from_staff_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "booking_proposals_staff_id_fkey"
      columns: ["staff_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"booking_services": {
                  Row: {
                    "booking_id": string,"duration_min": number,"name": string,"price_paise": number,"service_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "booking_id": string,"duration_min": number,"name": string,"price_paise": number,"service_id": string
                  }
                  Update: {
                    "booking_id"?: string,"duration_min"?: number,"name"?: string,"price_paise"?: number,"service_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "booking_services_booking_id_fkey"
      columns: ["booking_id"]
isOneToOne: false
      referencedRelation: "bookings"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "booking_services_booking_id_fkey"
      columns: ["booking_id"]
isOneToOne: false
      referencedRelation: "my_bookings_v"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "booking_services_booking_id_fkey"
      columns: ["booking_id"]
isOneToOne: false
      referencedRelation: "salon_bookings_v"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "booking_services_service_id_fkey"
      columns: ["service_id"]
isOneToOne: false
      referencedRelation: "services"
      referencedColumns: ["id"]
    }
                  ]
                },"bookings": {
                  Row: {
                    "accepted_at": string | null,"code": string,"created_at": string,"customer_id": string | null,"customer_name": string | null,"customer_phone": string | null,"entry": string | null,"id": string,"on_my_way_at": string | null,"price_paise": number | null,"salon_id": string,"service_id": string | null,"slot_end": string | null,"slot_start": string,"source": Database["public"]['Enums']["booking_source"],"staff_id": string | null,"started_at": string | null,"status": Database["public"]['Enums']["booking_status"],"updated_at": string,"visit_code": string | null,"visit_code_attempts": number,"booking_message_vars": Json | null,"booking_needs_attention": boolean | null,"booking_staff_order": {
              "name": string,"staff_id": string
            } | null
                  }
                  ComputedFields: "booking_message_vars" | "booking_needs_attention" | "booking_staff_order"
                  Insert: {
                    "accepted_at"?: string | null,"code"?: string,"created_at"?: string,"customer_id"?: string | null,"customer_name"?: string | null,"customer_phone"?: string | null,"entry"?: string | null,"id"?: string,"on_my_way_at"?: string | null,"price_paise"?: number | null,"salon_id": string,"service_id"?: string | null,"slot_end"?: string | null,"slot_start": string,"source": Database["public"]['Enums']["booking_source"],"staff_id"?: string | null,"started_at"?: string | null,"status"?: Database["public"]['Enums']["booking_status"],"updated_at"?: string,"visit_code"?: string | null,"visit_code_attempts"?: number
                  }
                  Update: {
                    "accepted_at"?: string | null,"code"?: string,"created_at"?: string,"customer_id"?: string | null,"customer_name"?: string | null,"customer_phone"?: string | null,"entry"?: string | null,"id"?: string,"on_my_way_at"?: string | null,"price_paise"?: number | null,"salon_id"?: string,"service_id"?: string | null,"slot_end"?: string | null,"slot_start"?: string,"source"?: Database["public"]['Enums']["booking_source"],"staff_id"?: string | null,"started_at"?: string | null,"status"?: Database["public"]['Enums']["booking_status"],"updated_at"?: string,"visit_code"?: string | null,"visit_code_attempts"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "bookings_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bookings_salon_id_fkey"
      columns: ["salon_id"]
isOneToOne: false
      referencedRelation: "salons"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bookings_service_id_fkey"
      columns: ["service_id"]
isOneToOne: false
      referencedRelation: "services"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bookings_staff_id_fkey"
      columns: ["staff_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"cities": {
                  Row: {
                    "active": boolean,"created_at": string,"id": string,"name": string,"state": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"created_at"?: string,"id"?: string,"name": string,"state": string
                  }
                  Update: {
                    "active"?: boolean,"created_at"?: string,"id"?: string,"name"?: string,"state"?: string
                  }
                  Relationships: [
                    
                  ]
                },"city_settings": {
                  Row: {
                    "city_id": string,"key": string,"value": NonNullable<Json>
                  }
                  ComputedFields: never
                  Insert: {
                    "city_id": string,"key": string,"value": NonNullable<Json>
                  }
                  Update: {
                    "city_id"?: string,"key"?: string,"value"?: NonNullable<Json>
                  }
                  Relationships: [
                    {
      foreignKeyName: "city_settings_city_id_fkey"
      columns: ["city_id"]
isOneToOne: false
      referencedRelation: "cities"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "city_settings_key_fkey"
      columns: ["key"]
isOneToOne: false
      referencedRelation: "settings"
      referencedColumns: ["key"]
    }
                  ]
                },"consents": {
                  Row: {
                    "created_at": string,"granted": boolean,"id": string,"notice_version": string,"purpose": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"granted": boolean,"id"?: string,"notice_version": string,"purpose": string,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"granted"?: boolean,"id"?: string,"notice_version"?: string,"purpose"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "consents_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"customer_blocks": {
                  Row: {
                    "blocked_at": string,"blocked_by": string | null,"customer_id": string,"reason": string
                  }
                  ComputedFields: never
                  Insert: {
                    "blocked_at"?: string,"blocked_by"?: string | null,"customer_id": string,"reason": string
                  }
                  Update: {
                    "blocked_at"?: string,"blocked_by"?: string | null,"customer_id"?: string,"reason"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "customer_blocks_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"customer_favourites": {
                  Row: {
                    "created_at": string,"customer_id": string,"salon_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"customer_id": string,"salon_id": string
                  }
                  Update: {
                    "created_at"?: string,"customer_id"?: string,"salon_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "customer_favourites_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "customer_favourites_salon_id_fkey"
      columns: ["salon_id"]
isOneToOne: false
      referencedRelation: "salons"
      referencedColumns: ["id"]
    }
                  ]
                },"dpdp_requests": {
                  Row: {
                    "closed_at": string | null,"created_at": string,"details": string | null,"erasure_approved_by": string | null,"id": string,"kind": string,"status": string,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "closed_at"?: string | null,"created_at"?: string,"details"?: string | null,"erasure_approved_by"?: string | null,"id"?: string,"kind": string,"status"?: string,"user_id"?: string | null
                  }
                  Update: {
                    "closed_at"?: string | null,"created_at"?: string,"details"?: string | null,"erasure_approved_by"?: string | null,"id"?: string,"kind"?: string,"status"?: string,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "dpdp_requests_erasure_approved_by_fkey"
      columns: ["erasure_approved_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "dpdp_requests_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"fee_charges": {
                  Row: {
                    "amount_paise": number,"booking_id": string,"created_at": string,"gst_paise": number,"id": string,"salon_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount_paise": number,"booking_id": string,"created_at"?: string,"gst_paise": number,"id"?: string,"salon_id": string
                  }
                  Update: {
                    "amount_paise"?: number,"booking_id"?: string,"created_at"?: string,"gst_paise"?: number,"id"?: string,"salon_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "fee_charges_booking_id_fkey"
      columns: ["booking_id"]
isOneToOne: true
      referencedRelation: "bookings"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "fee_charges_booking_id_fkey"
      columns: ["booking_id"]
isOneToOne: true
      referencedRelation: "my_bookings_v"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "fee_charges_booking_id_fkey"
      columns: ["booking_id"]
isOneToOne: true
      referencedRelation: "salon_bookings_v"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "fee_charges_salon_id_fkey"
      columns: ["salon_id"]
isOneToOne: false
      referencedRelation: "salons"
      referencedColumns: ["id"]
    }
                  ]
                },"jobs": {
                  Row: {
                    "created_at": string,"id": number,"name": string,"result": Json | null,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: never,"name": string,"result"?: Json | null,"status": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: never,"name"?: string,"result"?: Json | null,"status"?: string
                  }
                  Relationships: [
                    
                  ]
                },"media_assets": {
                  Row: {
                    "archived_at": string | null,"bucket": string,"bytes": number,"created_at": string,"created_by": string | null,"deleted_at": string | null,"duration_s": number | null,"height": number | null,"id": string,"kind": string,"mime": string,"owner_id": string,"owner_type": string,"path": string,"proof_type": string | null,"purged_at": string | null,"replaced_by": string | null,"sort_order": number,"status": string,"thumb_path": string | null,"width": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "archived_at"?: string | null,"bucket": string,"bytes": number,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"duration_s"?: number | null,"height"?: number | null,"id"?: string,"kind": string,"mime": string,"owner_id": string,"owner_type": string,"path": string,"proof_type"?: string | null,"purged_at"?: string | null,"replaced_by"?: string | null,"sort_order"?: number,"status"?: string,"thumb_path"?: string | null,"width"?: number | null
                  }
                  Update: {
                    "archived_at"?: string | null,"bucket"?: string,"bytes"?: number,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"duration_s"?: number | null,"height"?: number | null,"id"?: string,"kind"?: string,"mime"?: string,"owner_id"?: string,"owner_type"?: string,"path"?: string,"proof_type"?: string | null,"purged_at"?: string | null,"replaced_by"?: string | null,"sort_order"?: number,"status"?: string,"thumb_path"?: string | null,"width"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "media_assets_replaced_by_fkey"
      columns: ["replaced_by"]
isOneToOne: false
      referencedRelation: "media_assets"
      referencedColumns: ["id"]
    }
                  ]
                },"message_log": {
                  Row: {
                    "body": string | null,"created_at": string,"id": string,"provider_message_id": string | null,"recipient_hash": string,"status": string,"template": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body"?: string | null,"created_at"?: string,"id"?: string,"provider_message_id"?: string | null,"recipient_hash": string,"status": string,"template": string
                  }
                  Update: {
                    "body"?: string | null,"created_at"?: string,"id"?: string,"provider_message_id"?: string | null,"recipient_hash"?: string,"status"?: string,"template"?: string
                  }
                  Relationships: [
                    
                  ]
                },"message_outbox": {
                  Row: {
                    "attempts": number,"booking_id": string | null,"claimed_until": string | null,"created_at": string,"id": number,"profile_id": string | null,"salon_id": string | null,"status": string,"template": string,"vars": NonNullable<Json>,"walk_in_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "attempts"?: number,"booking_id"?: string | null,"claimed_until"?: string | null,"created_at"?: string,"id"?: never,"profile_id"?: string | null,"salon_id"?: string | null,"status"?: string,"template": string,"vars"?: NonNullable<Json>,"walk_in_id"?: string | null
                  }
                  Update: {
                    "attempts"?: number,"booking_id"?: string | null,"claimed_until"?: string | null,"created_at"?: string,"id"?: never,"profile_id"?: string | null,"salon_id"?: string | null,"status"?: string,"template"?: string,"vars"?: NonNullable<Json>,"walk_in_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "message_outbox_booking_id_fkey"
      columns: ["booking_id"]
isOneToOne: false
      referencedRelation: "bookings"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "message_outbox_booking_id_fkey"
      columns: ["booking_id"]
isOneToOne: false
      referencedRelation: "my_bookings_v"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "message_outbox_booking_id_fkey"
      columns: ["booking_id"]
isOneToOne: false
      referencedRelation: "salon_bookings_v"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "message_outbox_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "message_outbox_salon_id_fkey"
      columns: ["salon_id"]
isOneToOne: false
      referencedRelation: "salons"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "message_outbox_walk_in_id_fkey"
      columns: ["walk_in_id"]
isOneToOne: false
      referencedRelation: "walk_ins"
      referencedColumns: ["id"]
    }
                  ]
                },"otp_requests": {
                  Row: {
                    "channel": string,"code_hash": string | null,"created_at": string,"id": number,"ip": unknown,"phone": string,"sent_at": string | null,"wrong_tries": number
                  }
                  ComputedFields: never
                  Insert: {
                    "channel"?: string,"code_hash"?: string | null,"created_at"?: string,"id"?: never,"ip"?: unknown,"phone": string,"sent_at"?: string | null,"wrong_tries"?: number
                  }
                  Update: {
                    "channel"?: string,"code_hash"?: string | null,"created_at"?: string,"id"?: never,"ip"?: unknown,"phone"?: string,"sent_at"?: string | null,"wrong_tries"?: number
                  }
                  Relationships: [
                    
                  ]
                },"outbox_template_hold": {
                  Row: {
                    "template": string
                  }
                  ComputedFields: never
                  Insert: {
                    "template": string
                  }
                  Update: {
                    "template"?: string
                  }
                  Relationships: [
                    
                  ]
                },"profiles": {
                  Row: {
                    "admin_disabled_at": string | null,"admin_role": string | null,"created_at": string,"full_name": string | null,"id": string,"language": string,"must_change_password": boolean,"phone": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "admin_disabled_at"?: string | null,"admin_role"?: string | null,"created_at"?: string,"full_name"?: string | null,"id": string,"language"?: string,"must_change_password"?: boolean,"phone"?: string | null
                  }
                  Update: {
                    "admin_disabled_at"?: string | null,"admin_role"?: string | null,"created_at"?: string,"full_name"?: string | null,"id"?: string,"language"?: string,"must_change_password"?: boolean,"phone"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"ratings": {
                  Row: {
                    "booking_id": string,"comment": string | null,"created_at": string,"customer_id": string | null,"hidden": boolean,"id": string,"reply": string | null,"salon_id": string,"stars": number
                  }
                  ComputedFields: never
                  Insert: {
                    "booking_id": string,"comment"?: string | null,"created_at"?: string,"customer_id"?: string | null,"hidden"?: boolean,"id"?: string,"reply"?: string | null,"salon_id": string,"stars": number
                  }
                  Update: {
                    "booking_id"?: string,"comment"?: string | null,"created_at"?: string,"customer_id"?: string | null,"hidden"?: boolean,"id"?: string,"reply"?: string | null,"salon_id"?: string,"stars"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "ratings_booking_id_fkey"
      columns: ["booking_id"]
isOneToOne: true
      referencedRelation: "bookings"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ratings_booking_id_fkey"
      columns: ["booking_id"]
isOneToOne: true
      referencedRelation: "my_bookings_v"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ratings_booking_id_fkey"
      columns: ["booking_id"]
isOneToOne: true
      referencedRelation: "salon_bookings_v"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ratings_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ratings_salon_id_fkey"
      columns: ["salon_id"]
isOneToOne: false
      referencedRelation: "salons"
      referencedColumns: ["id"]
    }
                  ]
                },"reject_reasons": {
                  Row: {
                    "area": string,"code": string,"en": string,"gu": string,"hi": string,"label": string,"sort": number
                  }
                  ComputedFields: never
                  Insert: {
                    "area": string,"code": string,"en": string,"gu": string,"hi": string,"label": string,"sort": number
                  }
                  Update: {
                    "area"?: string,"code"?: string,"en"?: string,"gu"?: string,"hi"?: string,"label"?: string,"sort"?: number
                  }
                  Relationships: [
                    
                  ]
                },"review_locks": {
                  Row: {
                    "admin_id": string,"opened_at": string,"salon_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "admin_id": string,"opened_at"?: string,"salon_id": string
                  }
                  Update: {
                    "admin_id"?: string,"opened_at"?: string,"salon_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "review_locks_admin_id_fkey"
      columns: ["admin_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "review_locks_salon_id_fkey"
      columns: ["salon_id"]
isOneToOne: true
      referencedRelation: "salons"
      referencedColumns: ["id"]
    }
                  ]
                },"review_notes": {
                  Row: {
                    "author_id": string | null,"note": string,"salon_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id"?: string | null,"note": string,"salon_id": string,"updated_at"?: string
                  }
                  Update: {
                    "author_id"?: string | null,"note"?: string,"salon_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "review_notes_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "review_notes_salon_id_fkey"
      columns: ["salon_id"]
isOneToOne: true
      referencedRelation: "salons"
      referencedColumns: ["id"]
    }
                  ]
                },"reviewer_phones": {
                  Row: {
                    "phone": string
                  }
                  ComputedFields: never
                  Insert: {
                    "phone": string
                  }
                  Update: {
                    "phone"?: string
                  }
                  Relationships: [
                    
                  ]
                },"salon_ask_notes": {
                  Row: {
                    "admin_id": string | null,"ask_id": string,"body": string,"created_at": string,"id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "admin_id"?: string | null,"ask_id": string,"body": string,"created_at"?: string,"id"?: string
                  }
                  Update: {
                    "admin_id"?: string | null,"ask_id"?: string,"body"?: string,"created_at"?: string,"id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "salon_ask_notes_admin_id_fkey"
      columns: ["admin_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "salon_ask_notes_ask_id_fkey"
      columns: ["ask_id"]
isOneToOne: false
      referencedRelation: "salon_asks"
      referencedColumns: ["id"]
    }
                  ]
                },"salon_ask_voices": {
                  Row: {
                    "ask_id": string,"created_at": string,"told_at": string | null,"user_id": string | null,"voter_key": string,"whatsapp_ok": boolean,"whatsapp_ok_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "ask_id": string,"created_at"?: string,"told_at"?: string | null,"user_id"?: string | null,"voter_key": string,"whatsapp_ok"?: boolean,"whatsapp_ok_at"?: string | null
                  }
                  Update: {
                    "ask_id"?: string,"created_at"?: string,"told_at"?: string | null,"user_id"?: string | null,"voter_key"?: string,"whatsapp_ok"?: boolean,"whatsapp_ok_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "salon_ask_voices_ask_id_fkey"
      columns: ["ask_id"]
isOneToOne: false
      referencedRelation: "salon_asks"
      referencedColumns: ["id"]
    }
                  ]
                },"salon_asks": {
                  Row: {
                    "area_id": string,"created_at": string,"created_by": string | null,"id": string,"joined_at": string | null,"maps_url": string | null,"merged_into": string | null,"name": string,"name_key": string,"owner_closed_at": string | null,"salon_id": string | null,"slug": string,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "area_id": string,"created_at"?: string,"created_by"?: string | null,"id"?: string,"joined_at"?: string | null,"maps_url"?: string | null,"merged_into"?: string | null,"name": string,"name_key": string,"owner_closed_at"?: string | null,"salon_id"?: string | null,"slug": string,"status"?: string
                  }
                  Update: {
                    "area_id"?: string,"created_at"?: string,"created_by"?: string | null,"id"?: string,"joined_at"?: string | null,"maps_url"?: string | null,"merged_into"?: string | null,"name"?: string,"name_key"?: string,"owner_closed_at"?: string | null,"salon_id"?: string | null,"slug"?: string,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "salon_asks_area_id_fkey"
      columns: ["area_id"]
isOneToOne: false
      referencedRelation: "areas"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "salon_asks_merged_into_fkey"
      columns: ["merged_into"]
isOneToOne: false
      referencedRelation: "salon_asks"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "salon_asks_salon_id_fkey"
      columns: ["salon_id"]
isOneToOne: false
      referencedRelation: "salons"
      referencedColumns: ["id"]
    }
                  ]
                },"salon_blocks": {
                  Row: {
                    "created_by": string | null,"ends_at": string,"id": string,"reason": string | null,"salon_id": string,"staff_id": string | null,"starts_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_by"?: string | null,"ends_at": string,"id"?: string,"reason"?: string | null,"salon_id": string,"staff_id"?: string | null,"starts_at": string
                  }
                  Update: {
                    "created_by"?: string | null,"ends_at"?: string,"id"?: string,"reason"?: string | null,"salon_id"?: string,"staff_id"?: string | null,"starts_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "salon_blocks_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "salon_blocks_salon_id_fkey"
      columns: ["salon_id"]
isOneToOne: false
      referencedRelation: "salons"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "salon_blocks_staff_id_fkey"
      columns: ["staff_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"salon_breaks": {
                  Row: {
                    "ends": string,"id": string,"salon_id": string,"starts": string,"weekday": number
                  }
                  ComputedFields: never
                  Insert: {
                    "ends": string,"id"?: string,"salon_id": string,"starts": string,"weekday": number
                  }
                  Update: {
                    "ends"?: string,"id"?: string,"salon_id"?: string,"starts"?: string,"weekday"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "salon_breaks_salon_id_fkey"
      columns: ["salon_id"]
isOneToOne: false
      referencedRelation: "salons"
      referencedColumns: ["id"]
    }
                  ]
                },"salon_closures": {
                  Row: {
                    "day": string,"id": string,"reason": string | null,"salon_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "day": string,"id"?: string,"reason"?: string | null,"salon_id": string
                  }
                  Update: {
                    "day"?: string,"id"?: string,"reason"?: string | null,"salon_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "salon_closures_salon_id_fkey"
      columns: ["salon_id"]
isOneToOne: false
      referencedRelation: "salons"
      referencedColumns: ["id"]
    }
                  ]
                },"salon_hours": {
                  Row: {
                    "closes": string,"opens": string,"salon_id": string,"weekday": number
                  }
                  ComputedFields: never
                  Insert: {
                    "closes": string,"opens": string,"salon_id": string,"weekday": number
                  }
                  Update: {
                    "closes"?: string,"opens"?: string,"salon_id"?: string,"weekday"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "salon_hours_salon_id_fkey"
      columns: ["salon_id"]
isOneToOne: false
      referencedRelation: "salons"
      referencedColumns: ["id"]
    }
                  ]
                },"salon_staff": {
                  Row: {
                    "can_accept": boolean,"created_at": string,"role": Database["public"]['Enums']["staff_role"],"salon_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "can_accept"?: boolean,"created_at"?: string,"role": Database["public"]['Enums']["staff_role"],"salon_id": string,"user_id": string
                  }
                  Update: {
                    "can_accept"?: boolean,"created_at"?: string,"role"?: Database["public"]['Enums']["staff_role"],"salon_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "salon_staff_salon_id_fkey"
      columns: ["salon_id"]
isOneToOne: false
      referencedRelation: "salons"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "salon_staff_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"salon_staff_invites": {
                  Row: {
                    "can_accept": boolean,"created_at": string,"phone": string,"role": Database["public"]['Enums']["staff_role"],"salon_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "can_accept": boolean,"created_at"?: string,"phone": string,"role": Database["public"]['Enums']["staff_role"],"salon_id": string
                  }
                  Update: {
                    "can_accept"?: boolean,"created_at"?: string,"phone"?: string,"role"?: Database["public"]['Enums']["staff_role"],"salon_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "salon_staff_invites_salon_id_fkey"
      columns: ["salon_id"]
isOneToOne: false
      referencedRelation: "salons"
      referencedColumns: ["id"]
    }
                  ]
                },"salons": {
                  Row: {
                    "accepts_queue_joins": boolean,"address": string | null,"area": string,"auto_accept": boolean,"business_phone": string | null,"chairs": number | null,"created_at": string,"geo": unknown,"home_based": boolean,"id": string,"is_demo": boolean,"left_at": string | null,"name": string,"paused_until": string | null,"purged_at": string | null,"rejection_reason": string | null,"reviewed_at": string | null,"slug": string,"status": Database["public"]['Enums']["salon_status"],"submitted_at": string | null,"suspended_from": Database["public"]['Enums']["salon_status"] | null,"type": Database["public"]['Enums']["salon_type"],"walk_in_hold": number,"whatsapp": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "accepts_queue_joins"?: boolean,"address"?: string | null,"area": string,"auto_accept"?: boolean,"business_phone"?: string | null,"chairs"?: number | null,"created_at"?: string,"geo"?: unknown,"home_based"?: boolean,"id"?: string,"is_demo"?: boolean,"left_at"?: string | null,"name": string,"paused_until"?: string | null,"purged_at"?: string | null,"rejection_reason"?: string | null,"reviewed_at"?: string | null,"slug": string,"status"?: Database["public"]['Enums']["salon_status"],"submitted_at"?: string | null,"suspended_from"?: Database["public"]['Enums']["salon_status"] | null,"type": Database["public"]['Enums']["salon_type"],"walk_in_hold"?: number,"whatsapp"?: string | null
                  }
                  Update: {
                    "accepts_queue_joins"?: boolean,"address"?: string | null,"area"?: string,"auto_accept"?: boolean,"business_phone"?: string | null,"chairs"?: number | null,"created_at"?: string,"geo"?: unknown,"home_based"?: boolean,"id"?: string,"is_demo"?: boolean,"left_at"?: string | null,"name"?: string,"paused_until"?: string | null,"purged_at"?: string | null,"rejection_reason"?: string | null,"reviewed_at"?: string | null,"slug"?: string,"status"?: Database["public"]['Enums']["salon_status"],"submitted_at"?: string | null,"suspended_from"?: Database["public"]['Enums']["salon_status"] | null,"type"?: Database["public"]['Enums']["salon_type"],"walk_in_hold"?: number,"whatsapp"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"service_categories": {
                  Row: {
                    "archived_at": string | null,"created_at": string,"icon": string,"key": string,"name_en": string,"name_gu": string,"name_hi": string,"sort_order": number
                  }
                  ComputedFields: never
                  Insert: {
                    "archived_at"?: string | null,"created_at"?: string,"icon": string,"key": string,"name_en": string,"name_gu": string,"name_hi": string,"sort_order"?: number
                  }
                  Update: {
                    "archived_at"?: string | null,"created_at"?: string,"icon"?: string,"key"?: string,"name_en"?: string,"name_gu"?: string,"name_hi"?: string,"sort_order"?: number
                  }
                  Relationships: [
                    
                  ]
                },"services": {
                  Row: {
                    "active": boolean,"category_key": string | null,"duration_min": number,"id": string,"name": string,"price_paise": number,"salon_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"category_key"?: string | null,"duration_min": number,"id"?: string,"name": string,"price_paise": number,"salon_id": string
                  }
                  Update: {
                    "active"?: boolean,"category_key"?: string | null,"duration_min"?: number,"id"?: string,"name"?: string,"price_paise"?: number,"salon_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "services_category_key_fkey"
      columns: ["category_key"]
isOneToOne: false
      referencedRelation: "service_categories"
      referencedColumns: ["key"]
    },{
      foreignKeyName: "services_salon_id_fkey"
      columns: ["salon_id"]
isOneToOne: false
      referencedRelation: "salons"
      referencedColumns: ["id"]
    }
                  ]
                },"settings": {
                  Row: {
                    "key": string,"updated_at": string,"value": NonNullable<Json>
                  }
                  ComputedFields: never
                  Insert: {
                    "key": string,"updated_at"?: string,"value": NonNullable<Json>
                  }
                  Update: {
                    "key"?: string,"updated_at"?: string,"value"?: NonNullable<Json>
                  }
                  Relationships: [
                    
                  ]
                },"settings_history": {
                  Row: {
                    "changed_at": string,"changed_by": string | null,"id": number,"key": string,"new_value": NonNullable<Json>,"old_value": NonNullable<Json>,"reason": string
                  }
                  ComputedFields: never
                  Insert: {
                    "changed_at"?: string,"changed_by"?: string | null,"id"?: never,"key": string,"new_value": NonNullable<Json>,"old_value": NonNullable<Json>,"reason": string
                  }
                  Update: {
                    "changed_at"?: string,"changed_by"?: string | null,"id"?: never,"key"?: string,"new_value"?: NonNullable<Json>,"old_value"?: NonNullable<Json>,"reason"?: string
                  }
                  Relationships: [
                    
                  ]
                },"settings_meta": {
                  Row: {
                    "allowed": (string)[] | null,"editable_by": (string)[],"key": string,"kind": string,"label": string,"launch_value": Json | null,"max_value": number | null,"min_value": number | null,"restart_note": string | null,"rule_id": string,"unit": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "allowed"?: (string)[] | null,"editable_by": (string)[],"key": string,"kind": string,"label": string,"launch_value"?: Json | null,"max_value"?: number | null,"min_value"?: number | null,"restart_note"?: string | null,"rule_id": string,"unit"?: string | null
                  }
                  Update: {
                    "allowed"?: (string)[] | null,"editable_by"?: (string)[],"key"?: string,"kind"?: string,"label"?: string,"launch_value"?: Json | null,"max_value"?: number | null,"min_value"?: number | null,"restart_note"?: string | null,"rule_id"?: string,"unit"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "settings_meta_key_fkey"
      columns: ["key"]
isOneToOne: true
      referencedRelation: "settings"
      referencedColumns: ["key"]
    }
                  ]
                },"statements": {
                  Row: {
                    "created_at": string,"id": string,"month": string,"salon_id": string,"status": string,"total_paise": number
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"month": string,"salon_id": string,"status"?: string,"total_paise": number
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"month"?: string,"salon_id"?: string,"status"?: string,"total_paise"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "statements_salon_id_fkey"
      columns: ["salon_id"]
isOneToOne: false
      referencedRelation: "salons"
      referencedColumns: ["id"]
    }
                  ]
                },"walk_ins": {
                  Row: {
                    "arrived_at": string | null,"called_at": string | null,"created_at": string,"created_by": string | null,"customer_id": string | null,"customer_name": string | null,"customer_phone": string | null,"id": string,"joined_from_app": boolean,"on_my_way_at": string | null,"removed_at": string | null,"removed_reason": string | null,"salon_id": string,"served_at": string | null,"service_id": string | null,"source": string
                  }
                  ComputedFields: never
                  Insert: {
                    "arrived_at"?: string | null,"called_at"?: string | null,"created_at"?: string,"created_by"?: string | null,"customer_id"?: string | null,"customer_name"?: string | null,"customer_phone"?: string | null,"id"?: string,"joined_from_app"?: boolean,"on_my_way_at"?: string | null,"removed_at"?: string | null,"removed_reason"?: string | null,"salon_id": string,"served_at"?: string | null,"service_id"?: string | null,"source"?: string
                  }
                  Update: {
                    "arrived_at"?: string | null,"called_at"?: string | null,"created_at"?: string,"created_by"?: string | null,"customer_id"?: string | null,"customer_name"?: string | null,"customer_phone"?: string | null,"id"?: string,"joined_from_app"?: boolean,"on_my_way_at"?: string | null,"removed_at"?: string | null,"removed_reason"?: string | null,"salon_id"?: string,"served_at"?: string | null,"service_id"?: string | null,"source"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "walk_ins_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "walk_ins_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "walk_ins_salon_id_fkey"
      columns: ["salon_id"]
isOneToOne: false
      referencedRelation: "salons"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "walk_ins_service_id_fkey"
      columns: ["service_id"]
isOneToOne: false
      referencedRelation: "services"
      referencedColumns: ["id"]
    }
                  ]
                },"whatsapp_templates": {
                  Row: {
                    "checked_at": string | null,"key": string,"language": string,"meta_reason": string | null,"meta_status": string,"updated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "checked_at"?: string | null,"key": string,"language": string,"meta_reason"?: string | null,"meta_status"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "checked_at"?: string | null,"key"?: string,"language"?: string,"meta_reason"?: string | null,"meta_status"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            "my_bookings_v": {
                  Row: {
                    "accepted_at": string | null,"business_phone": string | null,"can_cancel": boolean | null,"can_rate": boolean | null,"created_at": string,"decline_reason": string | null,"id": string,"on_my_way_at": string | null,"price_paise": number | null,"proposal_expires_at": string | null,"proposal_id": string | null,"proposal_reason": string | null,"proposed_end": string | null,"proposed_staff_name": string | null,"proposed_start": string | null,"rating_stars": number | null,"salon_area": string | null,"salon_id": string,"salon_name": string | null,"salon_slug": string | null,"service_names": string | null,"slot_end": string | null,"slot_start": string,"source": Database["public"]['Enums']["booking_source"],"status": Database["public"]['Enums']["booking_status"],"suggested_start": string | null,"visit_code": string | null
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "bookings_salon_id_fkey"
      columns: ["salon_id"]
isOneToOne: false
      referencedRelation: "salons"
      referencedColumns: ["id"]
    }
                  ]
                },"salon_bookings_v": {
                  Row: {
                    "created_at": string,"customer_id": string | null,"customer_name": string | null,"customer_phone": string | null,"first_at_salon": boolean | null,"id": string,"new_to_vaaro": boolean | null,"on_my_way_at": string | null,"price_paise": number | null,"salon_id": string,"service_id": string | null,"slot_end": string | null,"slot_start": string,"source": Database["public"]['Enums']["booking_source"],"staff_id": string | null,"started_at": string | null,"status": Database["public"]['Enums']["booking_status"],"updated_at": string,"visit_code": string | null
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "bookings_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bookings_salon_id_fkey"
      columns: ["salon_id"]
isOneToOne: false
      referencedRelation: "salons"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bookings_service_id_fkey"
      columns: ["service_id"]
isOneToOne: false
      referencedRelation: "services"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bookings_staff_id_fkey"
      columns: ["staff_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"unapproved_templates_in_use": {
                  Row: {
                    "key": string,"not_approved": (string)[] | null,"pending_messages": number
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                }
          }
          Functions: {
            "account_rate_check":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"add_phone_booking":
{ Args: { "name": string,"phone"?: string,"salon": string,"service"?: string }; Returns: string
                           },
"add_staff":
{ Args: { "can_accept": boolean,"phone": string,"role": Database["public"]['Enums']["staff_role"],"salon": string }; Returns: undefined
                           },
"add_walk_in":
{ Args: { "name": string,"phone"?: string,"salon": string,"service"?: string }; Returns: string
                           },
"admin_add_ask_note":
{ Args: { "p_body": string,"p_id": string }; Returns: Json
                           },
"admin_add_city":
{ Args: { "p_name": string,"p_reason": string,"p_state": string }; Returns: string
                           },
"admin_appeal_decide":
{ Args: { "p_appeal": string,"p_lift": boolean,"p_reason": string }; Returns: undefined
                           },
"admin_appeal_log":
{ Args: { "p_kind": string,"p_note": string,"p_subject": string }; Returns: string
                           },
"admin_appeals_list":
{ Args: { "p_status"?: string }; Returns: {
              "blocked_by_name": string,"decided_at": string,"decided_by_name": string,"decision_reason": string,"id": string,"kind": string,"logged_by_name": string,"note": string,"received_at": string,"status": string,"subject_id": string,"subject_name": string
            }[]
                           },
"admin_assign_area_city":
{ Args: { "p_area": string,"p_city": string,"p_reason": string }; Returns: undefined
                           },
"admin_audit_log":
{ Args: { "p_action": string,"p_actor": string,"p_after": number,"p_from": string,"p_limit"?: number,"p_target_id": string,"p_target_table": string,"p_to": string }; Returns: {
              "action": string,"actor_id": string,"actor_name": string,"actor_role": string,"after": Json,"before": Json,"created_at": string,"id": number,"reason": string,"target_id": string,"target_label": string,"target_table": string
            }[]
                           },
"admin_bell":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"admin_booking_timeline":
{ Args: { "p_booking": string }; Returns: Json
                           },
"admin_cancel_booking":
{ Args: { "p_booking": string,"p_note": string,"p_reason_code": string }; Returns: Json
                           },
"admin_category_archive":
{ Args: { "p_archived"?: boolean,"p_key": string,"p_reason"?: string }; Returns: undefined
                           },
"admin_category_list":
{ Args: Record<PropertyKey, never>; Returns: {
              "archived": boolean,"icon": string,"key": string,"name_en": string,"name_gu": string,"name_hi": string,"services_using": number,"sort_order": number
            }[]
                           },
"admin_category_upsert":
{ Args: { "p_icon": string,"p_key": string,"p_name_en": string,"p_name_gu": string,"p_name_hi": string,"p_sort_order"?: number }; Returns: undefined
                           },
"admin_cities_list":
{ Args: Record<PropertyKey, never>; Returns: {
              "active": boolean,"city_id": string,"id": string,"kind": string,"name": string,"salons": number,"state": string
            }[]
                           },
"admin_customer_block":
{ Args: { "p_customer": string,"p_reason": string }; Returns: undefined
                           },
"admin_customer_detail":
{ Args: { "p_customer": string,"p_reason": string }; Returns: Json
                           },
"admin_customer_export":
{ Args: { "p_reason": string }; Returns: {
              "area": string,"created_on": string,"id": string,"last_booking_on": string,"name": string,"phone_masked": string
            }[]
                           },
"admin_customer_unblock":
{ Args: { "p_customer": string,"p_reason": string }; Returns: undefined
                           },
"admin_dashboard_stats":
{ Args: { "p_city"?: string,"p_days"?: number }; Returns: Json
                           },
"admin_dashboard_week":
{ Args: { "p_week_start"?: string }; Returns: Json
                           },
"admin_deactivate":
{ Args: { "reason": string,"target": string }; Returns: undefined
                           },
"admin_dpdp_approve_erasure":
{ Args: { "p_reason": string,"p_request": string }; Returns: undefined
                           },
"admin_dpdp_execute_erasure":
{ Args: { "p_request": string }; Returns: undefined
                           },
"admin_dpdp_export_request":
{ Args: { "p_reason": string,"p_request": string }; Returns: Json
                           },
"admin_dpdp_queue":
{ Args: { "p_after"?: string,"p_limit"?: number,"p_status"?: string }; Returns: {
              "ack_overdue": boolean,"age_hours": number,"created_at_ist": string,"details": string,"due_state": string,"erased": boolean,"erasure_approved": boolean,"id": string,"kind": string,"requester": string,"requester_phone": string,"status": string
            }[]
                           },
"admin_dpdp_update":
{ Args: { "p_note": string,"p_request": string,"p_status": string }; Returns: undefined
                           },
"admin_fee_ledger":
{ Args: { "p_city"?: string,"p_days"?: number,"p_limit"?: number,"p_offset"?: number,"p_salon"?: string }; Returns: {
              "booking_id": string,"fee_every_online_paise": number,"fee_marketplace_only_paise": number,"salon_bookings": number,"salon_id": string,"salon_name": string,"salon_total_every_online_paise": number,"salon_total_marketplace_only_paise": number,"slot_start": string,"source": string,"status": string
            }[]
                           },
"admin_fee_preview":
{ Args: { "p_city"?: string,"p_days"?: number }; Returns: {
              "amount_paise": number,"bookings": number,"model": string,"source": string
            }[]
                           },
"admin_find_bookings":
{ Args: { "p_after": string,"p_area"?: string,"p_attention"?: boolean,"p_from": string,"p_limit"?: number,"p_q": string,"p_salon": string,"p_source"?: Database["public"]['Enums']["booking_source"],"p_status": string,"p_to": string }; Returns: {
              "added_by_salon": boolean,"area": string,"code": string,"created_at": string,"customer": string,"customer_phone_masked": string,"id": string,"needs_attention": boolean,"price_paise": number,"salon_id": string,"salon_name": string,"services": (string)[],"slot_start": string,"source": Database["public"]['Enums']["booking_source"],"status": Database["public"]['Enums']["booking_status"]
            }[]
                           },
"admin_fresh_mfa":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"admin_invite":
{ Args: { "invite_email": string,"invite_role": string,"reason": string }; Returns: undefined
                           },
"admin_list_admins":
{ Args: Record<PropertyKey, never>; Returns: {
              "created_at": string,"email": string,"full_name": string,"id": string,"role": string,"status": string
            }[]
                           },
"admin_me":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"admin_merge_asks":
{ Args: { "p_keep": string,"p_merge": string }; Returns: Json
                           },
"admin_mfa_failed":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"admin_mfa_lock_status":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"admin_password_changed":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"admin_profiles":
{ Args: Record<PropertyKey, never>; Returns: {
              "admin_role": string,"created_at": string,"full_name": string,"id": string,"language": string
            }[]
                           },
"admin_proof_access":
{ Args: { "p_media": string,"p_reason"?: string }; Returns: Json
                           },
"admin_ratings_flagged":
{ Args: Record<PropertyKey, never>; Returns: {
              "avg_stars": number,"rating_count": number,"salon_id": string,"salon_name": string
            }[]
                           },
"admin_ratings_queue":
{ Args: { "p_after"?: string,"p_filter"?: string,"p_limit"?: number,"p_salon"?: string }; Returns: {
              "avg_stars": number,"comment": string,"customer_label": string,"hidden": boolean,"kind": string,"rated_at": string,"rating_count": number,"rating_id": string,"reply": string,"salon_id": string,"salon_name": string,"stars": number
            }[]
                           },
"admin_reactivate":
{ Args: { "reason": string,"target": string }; Returns: undefined
                           },
"admin_recovery_codes_generate":
{ Args: Record<PropertyKey, never>; Returns: (string)[]
                           },
"admin_recovery_codes_left":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"admin_reject_reasons":
{ Args: Record<PropertyKey, never>; Returns: {
              "area": string,"code": string,"en": string,"gu": string,"hi": string,"label": string
            }[]
                           },
"admin_report_by_area":
{ Args: { "p_city"?: string,"p_days"?: number }; Returns: {
              "area": string,"bookings": number,"done": number,"no_show": number
            }[]
                           },
"admin_report_funnel":
{ Args: { "p_city"?: string,"p_days"?: number }; Returns: {
              "bookings": number,"stage": string,"step": number
            }[]
                           },
"admin_report_top_services":
{ Args: { "p_city"?: string,"p_days"?: number,"p_limit"?: number }; Returns: {
              "bookings": number,"done": number,"service": string
            }[]
                           },
"admin_resend_confirmation":
{ Args: { "p_booking": string,"p_reason": string }; Returns: undefined
                           },
"admin_reset_mfa":
{ Args: { "reason": string,"target": string }; Returns: undefined
                           },
"admin_reset_password":
{ Args: { "reason": string,"target": string }; Returns: undefined
                           },
"admin_reveal_owner_phone":
{ Args: { "p_purpose"?: string,"p_salon": string }; Returns: string
                           },
"admin_reveal_phone":
{ Args: { "p_reason": string,"p_target": string }; Returns: string
                           },
"admin_review_next_free":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"admin_review_note":
{ Args: { "p_note": string,"p_salon": string }; Returns: Json
                           },
"admin_review_open":
{ Args: { "p_salon": string }; Returns: Json
                           },
"admin_review_queue":
{ Args: { "p_after"?: string,"p_limit"?: number,"p_status"?: string }; Returns: {
              "area": string,"due_soon": boolean,"has_front_photo": boolean,"home_based": boolean,"locked_by_id": string,"locked_by_name": string,"name": string,"overdue": boolean,"owner_name": string,"proof_types": (string)[],"resubmission": boolean,"salon_id": string,"submitted_at": string,"type": Database["public"]['Enums']["salon_type"],"waiting_hours": number
            }[]
                           },
"admin_review_salon":
{ Args: { "approve": boolean,"reason"?: string,"reason_codes"?: (string)[],"salon": string }; Returns: undefined
                           },
"admin_review_take_over":
{ Args: { "p_reason": string,"p_salon": string }; Returns: undefined
                           },
"admin_revoke_invite":
{ Args: { "invite_email": string,"reason": string }; Returns: undefined
                           },
"admin_rollback_setting":
{ Args: { "p_history_id": number,"p_reason": string }; Returns: Json
                           },
"admin_salon_ask":
{ Args: { "p_id": string }; Returns: Json
                           },
"admin_salon_asks":
{ Args: { "p_limit"?: number,"p_offset"?: number,"p_search"?: string,"p_status"?: string }; Returns: Json
                           },
"admin_salon_detail":
{ Args: { "p_salon": string }; Returns: Json
                           },
"admin_salons_export":
{ Args: { "p_reason": string }; Returns: {
              "area": string,"created_on": string,"id": string,"live_on": string,"name": string,"owner_name": string,"rating": number,"rating_count": number,"status": Database["public"]['Enums']["salon_status"],"type": string
            }[]
                           },
"admin_salons_list":
{ Args: { "p_after_id"?: string,"p_after_name"?: string,"p_area"?: string,"p_limit"?: number,"p_q"?: string,"p_tab"?: string,"p_type"?: string }; Returns: {
              "area": string,"bookings_28d": number,"flagged": boolean,"id": string,"last_active": string,"name": string,"owner_name": string,"rating": number,"rating_count": number,"slug": string,"status": Database["public"]['Enums']["salon_status"],"today": number,"type": string
            }[]
                           },
"admin_saved_view_delete":
{ Args: { "p_id": string }; Returns: undefined
                           },
"admin_saved_view_save":
{ Args: { "p_filters": Json,"p_name": string,"p_page": string }; Returns: string
                           },
"admin_saved_views":
{ Args: { "p_page": string }; Returns: {
              "filters": Json,"id": string,"name": string
            }[]
                           },
"admin_search_customers":
{ Args: { "p_after": string,"p_limit"?: number,"p_q": string }; Returns: {
              "booking_count": number,"created_at": string,"display_name": string,"id": string,"language": string,"last_booking": string,"phone": string
            }[]
                           },
"admin_search_salons":
{ Args: { "p_after": string,"p_limit"?: number,"p_q": string,"p_status": string }; Returns: {
              "area": string,"created_at": string,"id": string,"name": string,"owner_name": string,"owner_phone": string,"slug": string,"status": Database["public"]['Enums']["salon_status"]
            }[]
                           },
"admin_set_ask_status":
{ Args: { "p_id": string,"p_salon"?: string,"p_status": string }; Returns: Json
                           },
"admin_set_city_active":
{ Args: { "p_active": boolean,"p_city": string,"p_reason": string }; Returns: undefined
                           },
"admin_set_rating_hidden":
{ Args: { "p_hidden": boolean,"p_rating": string,"p_reason": string }; Returns: undefined
                           },
"admin_set_role":
{ Args: { "new_role": string,"reason": string,"target": string }; Returns: undefined
                           },
"admin_set_setting":
{ Args: { "p_expected_updated_at"?: string,"p_key": string,"p_reason": string,"p_value": Json }; Returns: Json
                           },
"admin_set_template_status":
{ Args: { "p_key": string,"p_language": string,"p_reason": string,"p_status": string }; Returns: undefined
                           },
"admin_setting_history":
{ Args: { "p_after"?: number,"p_key": string,"p_limit"?: number }; Returns: {
              "changed_at": string,"changed_by": string,"changed_by_name": string,"id": number,"key": string,"new_value": Json,"old_value": Json,"reason": string
            }[]
                           },
"admin_settings_list":
{ Args: Record<PropertyKey, never>; Returns: {
              "allowed": (string)[],"can_edit": boolean,"editable_by": (string)[],"key": string,"kind": string,"label": string,"last_changed_at": string,"last_changed_by": string,"launch_value": Json,"max_value": number,"min_value": number,"restart_note": string,"rule_id": string,"unit": string,"updated_at": string,"value": Json
            }[]
                           },
"admin_suspend_preview":
{ Args: { "p_salon": string }; Returns: Json
                           },
"admin_suspend_salon":
{ Args: { "p_code"?: string,"p_reason": string,"p_salon": string }; Returns: undefined
                           },
"admin_sync_areas":
{ Args: { "p_reason": string }; Returns: number
                           },
"admin_templates_list":
{ Args: Record<PropertyKey, never>; Returns: {
              "blocked_messages": number,"checked_at": string,"key": string,"language": string,"meta_reason": string,"meta_status": string
            }[]
                           },
"admin_unsuspend_salon":
{ Args: { "p_reason": string,"p_salon": string }; Returns: undefined
                           },
"answer_proposal":
{ Args: { "p_accept": boolean,"p_proposal": string }; Returns: string
                           },
"answer_suggestion":
{ Args: { "accept": boolean,"booking": string }; Returns: string
                           },
"archive_media_asset":
{ Args: { "id": string }; Returns: {
              "archived_at": string | null,
"bucket": string,
"bytes": number,
"created_at": string,
"created_by": string | null,
"deleted_at": string | null,
"duration_s": number | null,
"height": number | null,
"id": string,
"kind": string,
"mime": string,
"owner_id": string,
"owner_type": string,
"path": string,
"proof_type": string | null,
"purged_at": string | null,
"replaced_by": string | null,
"sort_order": number,
"status": string,
"thumb_path": string | null,
"width": number | null
            }
                          SetofOptions: {
        from: "*"
        to: "media_assets"
        isOneToOne: true
        isSetofReturn: false
      } },
"area_centres":
{ Args: Record<PropertyKey, never>; Returns: {
              "area": string,"lat": number,"lng": number
            }[]
                           },
"ask_add_voice":
{ Args: { "p_slug": string,"p_whatsapp": boolean }; Returns: Json
                           },
"ask_add_voice_web":
{ Args: { "p_device": string,"p_slug": string }; Returns: Json
                           },
"ask_by_slug":
{ Args: { "p_slug": string }; Returns: {
              "area_id": string,
"created_at": string,
"created_by": string | null,
"id": string,
"joined_at": string | null,
"maps_url": string | null,
"merged_into": string | null,
"name": string,
"name_key": string,
"owner_closed_at": string | null,
"salon_id": string | null,
"slug": string,
"status": string
            }
                          SetofOptions: {
        from: "*"
        to: "salon_asks"
        isOneToOne: true
        isSetofReturn: false
      } },
"ask_count":
{ Args: { "p_ask": string }; Returns: number
                           },
"ask_create":
{ Args: { "p_area": string,"p_maps": string,"p_name": string,"p_new"?: boolean,"p_whatsapp": boolean }; Returns: Json
                           },
"ask_joined_seen":
{ Args: { "p_slug": string }; Returns: undefined
                           },
"ask_name_key":
{ Args: { "p_name": string }; Returns: string
                           },
"ask_owner_opt_out":
{ Args: { "p_slug": string }; Returns: Json
                           },
"ask_public":
{ Args: { "p_slug": string }; Returns: Json
                           },
"ask_tell_joined":
{ Args: { "p_ask": string }; Returns: undefined
                           },
"assign_booking_staff":
{ Args: { "booking": string,"staff": string }; Returns: undefined
                           },
"audit_chain_check":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"audit_genesis_hash":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"audit_log_scan":
{ Args: Record<PropertyKey, never>; Returns: {
              "broken_at": number,"ok": boolean
            }[]
                           },
"audit_log_verify":
{ Args: Record<PropertyKey, never>; Returns: {
              "broken_at": number,"ok": boolean
            }[]
                           },
"audit_row_hash":
{ Args: { "a": Omit<Database["public"]['Tables']["audit_log"]['Row'], Database["public"]['Tables']["audit_log"]['ComputedFields']> }; Returns: string
                           },
"backfill_media_assets":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"block_time":
{ Args: { "ends": string,"reason"?: string,"salon": string,"staff": string,"starts": string }; Returns: string
                           },
"booking_business_phone":
{ Args: { "p_booking": string }; Returns: string
                           },
"booking_customer_label":
{ Args: { "p_name": string }; Returns: string
                           },
"booking_customer_newness":
{ Args: { "booking_id": string }; Returns: Record<string, unknown>
                           },
"booking_customer_phone":
{ Args: { "booking_id": string }; Returns: string
                           },
"booking_message_vars":
{ Args: { "b": Omit<Database["public"]['Tables']["bookings"]['Row'], Database["public"]['Tables']["bookings"]['ComputedFields']> }; Returns: Json
                           },
"booking_needs_attention":
{ Args: { "b": Omit<Database["public"]['Tables']["bookings"]['Row'], Database["public"]['Tables']["bookings"]['ComputedFields']> }; Returns: boolean
                           },
"booking_on_my_way":
{ Args: { "booking": string }; Returns: string
                           },
"booking_pending_proposal":
{ Args: { "p_booking": string }; Returns: Record<string, unknown>
                           },
"booking_salon_address":
{ Args: { "booking": string }; Returns: string
                           },
"booking_salon_info":
{ Args: { "salon": string }; Returns: Json
                           },
"booking_staff_order":
{ Args: { "b": Omit<Database["public"]['Tables']["bookings"]['Row'], Database["public"]['Tables']["bookings"]['ComputedFields']> }; Returns: {
              "name": string,"staff_id": string
            }[]
                           },
"booking_visit_code":
{ Args: { "booking_id": string }; Returns: string
                           },
"busy_notify":
{ Args: { "cancel": boolean,"extra": Json,"from_ts": string,"salon": string,"tmpl": string,"to_ts": string }; Returns: undefined
                           },
"call_queue_entry":
{ Args: { "entry": string }; Returns: string
                           },
"can_change_booking":
{ Args: { "p_salon": string }; Returns: boolean
                           },
"can_run_calendar":
{ Args: { "salon": string }; Returns: boolean
                           },
"cancel_my_booking":
{ Args: { "booking": string }; Returns: string
                           },
"check_otp":
{ Args: { "code_hash": string,"phone": string }; Returns: Json
                           },
"city_setting":
{ Args: { "p_city": string,"p_key": string }; Returns: Json
                           },
"claim_otp":
{ Args: { "channel"?: string,"ip": unknown,"phone": string }; Returns: boolean
                           },
"claim_outbox":
{ Args: { "batch"?: number }; Returns: {
              "attempts": number,"id": number,"locale": string,"phone": string,"template": string,"vars": Json
            }[]
                           },
"close_day":
{ Args: { "day": string,"salon": string,"why": string }; Returns: undefined
                           },
"close_on_dates":
{ Args: { "days": (string)[],"reason"?: string,"salon": string }; Returns: undefined
                           },
"close_today":
{ Args: { "reason"?: string,"salon": string }; Returns: undefined
                           },
"consume_otp":
{ Args: { "code_hash"?: string,"phone": string,"user_id": string }; Returns: Json
                           },
"customer_erase":
{ Args: { "uid": string }; Returns: undefined
                           },
"delete_media_asset":
{ Args: { "id": string }; Returns: {
              "archived_at": string | null,
"bucket": string,
"bytes": number,
"created_at": string,
"created_by": string | null,
"deleted_at": string | null,
"duration_s": number | null,
"height": number | null,
"id": string,
"kind": string,
"mime": string,
"owner_id": string,
"owner_type": string,
"path": string,
"proof_type": string | null,
"purged_at": string | null,
"replaced_by": string | null,
"sort_order": number,
"status": string,
"thumb_path": string | null,
"width": number | null
            }
                          SetofOptions: {
        from: "*"
        to: "media_assets"
        isOneToOne: true
        isSetofReturn: false
      } },
"dpdp_export_data":
{ Args: { "p_user": string }; Returns: Json
                           },
"dpdp_export_data_base":
{ Args: { "p_user": string }; Returns: Json
                           },
"dpdp_export_register":
{ Args: { "p_admin": string,"p_bytes": number,"p_id": string,"p_path": string,"p_request": string }; Returns: string
                           },
"dpdp_exports_expire":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"dpdp_short_name":
{ Args: { "p": string }; Returns: string
                           },
"drop_stale_queue_entries":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"edit_hours":
{ Args: { "p_breaks": Json,"p_chairs": number,"p_hours": Json,"p_salon": string }; Returns: undefined
                           },
"edit_services":
{ Args: { "p_items": Json,"p_salon": string }; Returns: undefined
                           },
"expire_booking_proposals":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"expire_requests":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"finish_outbox":
{ Args: { "ok": boolean,"row_id": number }; Returns: undefined
                           },
"go_live":
{ Args: { "salon": string }; Returns: undefined
                           },
"hide_salon":
{ Args: { "salon": string }; Returns: undefined
                           },
"hook_admin_signup_gate":
{ Args: { "event": Json }; Returns: Json
                           },
"is_admin":
{ Args: { "roles"?: (string)[] }; Returns: boolean
                           },
"is_owner_or_manager":
{ Args: { "salon": string }; Returns: boolean
                           },
"is_salon_staff":
{ Args: { "roles"?: (Database["public"]['Enums']["staff_role"])[],"salon": string }; Returns: boolean
                           },
"ist_day_start":
{ Args: { "d": string }; Returns: string
                           },
"ist_today":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"join_queue":
{ Args: { "salon": string,"service"?: string }; Returns: Json
                           },
"leave_queue":
{ Args: { "entry": string }; Returns: string
                           },
"live_areas":
{ Args: Record<PropertyKey, never>; Returns: {
              "area": string,"lat": number,"lng": number,"salon_count": number
            }[]
                           },
"lock_salon_day":
{ Args: { "day": string,"salon": string }; Returns: undefined
                           },
"masked_phone":
{ Args: { "p": string }; Returns: string
                           },
"media_purge_done":
{ Args: { "ids": (string)[] }; Returns: number
                           },
"media_purge_due":
{ Args: { "max_rows"?: number }; Returns: {
              "bucket": string,"id": string,"path": string,"thumb_path": string
            }[]
                           },
"media_register":
{ Args: { "p_bytes": number,"p_duration": number,"p_height": number,"p_id": string,"p_kind": string,"p_mime": string,"p_path": string,"p_proof_type": string,"p_replacing": string,"p_salon": string,"p_thumb": string,"p_width": number }; Returns: {
              "archived_at": string | null,
"bucket": string,
"bytes": number,
"created_at": string,
"created_by": string | null,
"deleted_at": string | null,
"duration_s": number | null,
"height": number | null,
"id": string,
"kind": string,
"mime": string,
"owner_id": string,
"owner_type": string,
"path": string,
"proof_type": string | null,
"purged_at": string | null,
"replaced_by": string | null,
"sort_order": number,
"status": string,
"thumb_path": string | null,
"width": number | null
            }
                          SetofOptions: {
        from: "*"
        to: "media_assets"
        isOneToOne: true
        isSetofReturn: false
      } },
"media_registered":
{ Args: { "b": string,"n": string }; Returns: boolean
                           },
"mfa_failures":
{ Args: { "p_admin": string }; Returns: {
              "created_at": string
            }[]
                           },
"mfa_locked_at":
{ Args: { "p_admin": string }; Returns: string
                           },
"my_asks":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"my_favourites":
{ Args: Record<PropertyKey, never>; Returns: {
              "ahead": number,"area": string,"cover_thumb_path": string,"from_price_paise": number,"id": string,"name": string,"queue_open": boolean,"rating": number,"rating_count": number,"slug": string,"today": Json,"type": Database["public"]['Enums']["salon_type"],"wait_minutes": number
            }[]
                           },
"my_queue_entry":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"my_queue_entry_base":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"my_rating_stars":
{ Args: { "p_booking": string }; Returns: number
                           },
"my_salon":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"my_salon_manage":
{ Args: { "p_salon": string }; Returns: Json
                           },
"nearby_salons":
{ Args: { "lat": number,"lng": number,"max_km"?: number,"max_rows"?: number,"p_q"?: string }; Returns: {
              "ahead": number,"area": string,"cover_thumb_path": string,"distance_km": number,"from_price_paise": number,"home_based": boolean,"id": string,"name": string,"queue_open": boolean,"rating": number,"rating_count": number,"response_rate": number,"slug": string,"today": Json,"type": Database["public"]['Enums']["salon_type"],"wait_minutes": number
            }[]
                           },
"partner_ask_summary":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"partner_claim_ask":
{ Args: { "p_slug": string }; Returns: Json
                           },
"pause_bookings":
{ Args: { "salon": string,"until": string }; Returns: undefined
                           },
"public_demo_ok":
{ Args: { "demo": boolean }; Returns: boolean
                           },
"purge_left_salons":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"queue_entry_arrived":
{ Args: { "entry": string }; Returns: string
                           },
"queue_on_my_way":
{ Args: { "entry": string }; Returns: string
                           },
"queue_reminders":
{ Args: { "at"?: string }; Returns: number
                           },
"rate_booking":
{ Args: { "p_booking": string,"p_comment"?: string,"p_stars": number }; Returns: string
                           },
"record_consents":
{ Args: { "age_18": boolean,"notice_version": string }; Returns: undefined
                           },
"recovery_code_note":
{ Args: { "p_admin": string,"p_outcome": string }; Returns: undefined
                           },
"recovery_code_use":
{ Args: { "p_admin": string,"p_code": string }; Returns: Json
                           },
"register_media_asset":
{ Args: { "asset_id": string,"bytes": number,"duration_s"?: number,"height"?: number,"kind": string,"mime": string,"path": string,"proof_type"?: string,"salon": string,"thumb_path": string,"width"?: number }; Returns: {
              "archived_at": string | null,
"bucket": string,
"bytes": number,
"created_at": string,
"created_by": string | null,
"deleted_at": string | null,
"duration_s": number | null,
"height": number | null,
"id": string,
"kind": string,
"mime": string,
"owner_id": string,
"owner_type": string,
"path": string,
"proof_type": string | null,
"purged_at": string | null,
"replaced_by": string | null,
"sort_order": number,
"status": string,
"thumb_path": string | null,
"width": number | null
            }
                          SetofOptions: {
        from: "*"
        to: "media_assets"
        isOneToOne: true
        isSetofReturn: false
      } },
"register_salon":
{ Args: { "address": Json,"geo": unknown,"home_based": boolean,"name": string,"p_business_phone"?: string,"type": Database["public"]['Enums']["salon_type"],"whatsapp": string }; Returns: string
                           },
"reject_reason_text":
{ Args: { "p_codes": (string)[],"p_lang": string }; Returns: string
                           },
"remove_queue_entry":
{ Args: { "entry": string }; Returns: string
                           },
"remove_staff":
{ Args: { "p_phone": string,"p_salon": string,"p_user": string }; Returns: undefined
                           },
"reopen_day":
{ Args: { "day": string,"salon": string }; Returns: undefined
                           },
"replace_media_asset":
{ Args: { "asset_id": string,"bytes": number,"duration_s"?: number,"height"?: number,"mime": string,"old": string,"path": string,"thumb_path": string,"width"?: number }; Returns: {
              "archived_at": string | null,
"bucket": string,
"bytes": number,
"created_at": string,
"created_by": string | null,
"deleted_at": string | null,
"duration_s": number | null,
"height": number | null,
"id": string,
"kind": string,
"mime": string,
"owner_id": string,
"owner_type": string,
"path": string,
"proof_type": string | null,
"purged_at": string | null,
"replaced_by": string | null,
"sort_order": number,
"status": string,
"thumb_path": string | null,
"width": number | null
            }
                          SetofOptions: {
        from: "*"
        to: "media_assets"
        isOneToOne: true
        isSetofReturn: false
      } },
"reply_to_rating":
{ Args: { "p_rating": string,"p_reply": string }; Returns: undefined
                           },
"report_in_city":
{ Args: { "p_area": string,"p_city": string }; Returns: boolean
                           },
"request_booking":
{ Args: { "customer_name"?: string,"entry": string,"salon": string,"service_ids": (string)[],"slot_start": string }; Returns: Json
                           },
"request_customer_deletion":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"request_partner_deletion":
{ Args: Record<PropertyKey, never>; Returns: (string)[]
                           },
"require_super_admin":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"reschedule_my_booking":
{ Args: { "booking": string,"slot_start": string }; Returns: Json
                           },
"respond_to_booking":
{ Args: { "action": string,"booking": string,"suggested_start"?: string }; Returns: string
                           },
"resume_bookings":
{ Args: { "salon": string }; Returns: undefined
                           },
"review_lock_holder":
{ Args: { "p_salon": string }; Returns: string
                           },
"rule_int":
{ Args: { "k": string }; Returns: number
                           },
"running_late":
{ Args: { "minutes": number,"salon": string }; Returns: undefined
                           },
"salon_address":
{ Args: { "salon": string }; Returns: string
                           },
"salon_business_phone_for_staff":
{ Args: { "p_salon": string }; Returns: string
                           },
"salon_cancel_booking":
{ Args: { "p_booking": string,"p_reason": string }; Returns: Json
                           },
"salon_customers_told":
{ Args: { "p_salon": string }; Returns: number
                           },
"salon_day":
{ Args: { "ts": string }; Returns: string
                           },
"salon_day_inputs":
{ Args: { "day": string,"p_ignore"?: string,"salon": string }; Returns: Json
                           },
"salon_decline_booking":
{ Args: { "p_booking": string,"p_reason": string }; Returns: string
                           },
"salon_geo":
{ Args: { "salon": string }; Returns: unknown
                           },
"salon_in_onboarding":
{ Args: { "object_name": string }; Returns: boolean
                           },
"salon_manage_summary":
{ Args: { "p_salon": string }; Returns: Json
                           },
"salon_open_now":
{ Args: { "at"?: string,"salon": string }; Returns: boolean
                           },
"salon_proposal_slots":
{ Args: { "p_booking": string,"p_day": string,"p_staff": string }; Returns: Json
                           },
"salon_propose_time":
{ Args: { "p_booking": string,"p_reason": string,"p_staff": string,"p_start": string }; Returns: Json
                           },
"salon_public":
{ Args: { "slug": string }; Returns: Json
                           },
"salon_queue_open":
{ Args: { "salon": string }; Returns: boolean
                           },
"salon_ratings":
{ Args: { "p_after"?: string,"p_limit"?: number,"p_salon": string }; Returns: {
              "avg_stars": number,"comment": string,"customer_first_name": string,"rated_at": string,"rating_count": number,"rating_id": string,"reply": string,"stars": number
            }[]
                           },
"salon_reviews":
{ Args: { "before"?: string,"page_size"?: number,"slug": string }; Returns: Json
                           },
"salon_takes_bookings":
{ Args: { "at"?: string,"salon": string }; Returns: boolean
                           },
"salon_team":
{ Args: { "salon": string }; Returns: {
              "can_accept": boolean,"full_name": string,"role": Database["public"]['Enums']["staff_role"],"user_id": string
            }[]
                           },
"salon_wait":
{ Args: { "salon": string }; Returns: {
              "ahead": number,"wait_minutes": number
            }[]
                           },
"salon_withdraw_proposal":
{ Args: { "p_proposal": string }; Returns: string
                           },
"save_hours":
{ Args: { "breaks": Json,"chairs": number,"hours": Json,"salon": string }; Returns: undefined
                           },
"save_services":
{ Args: { "items": Json,"salon": string }; Returns: undefined
                           },
"search_like_prefix":
{ Args: { "q": string }; Returns: string
                           },
"serve_walk_in":
{ Args: { "walk_in": string }; Returns: undefined
                           },
"service_categories":
{ Args: { "p_include_archived"?: boolean }; Returns: {
              "archived": boolean,"icon": string,"key": string,"name_en": string,"name_gu": string,"name_hi": string,"sort_order": number
            }[]
                           },
"set_accepts_queue_joins":
{ Args: { "enabled": boolean,"salon": string }; Returns: undefined
                           },
"set_auto_accept":
{ Args: { "enabled": boolean,"salon": string }; Returns: undefined
                           },
"set_favourite":
{ Args: { "favourite": boolean,"salon": string }; Returns: boolean
                           },
"set_walk_in_hold":
{ Args: { "chairs": number,"salon": string }; Returns: undefined
                           },
"settings_apply":
{ Args: { "p_action": string,"p_expected": string,"p_key": string,"p_reason": string,"p_value": Json }; Returns: Json
                           },
"settings_readable":
{ Args: { "p_key": string }; Returns: boolean
                           },
"show_salon":
{ Args: { "salon": string }; Returns: undefined
                           },
"slot_fits":
{ Args: { "p_end": string,"p_except"?: string,"p_salon": string,"p_start": string }; Returns: boolean
                           },
"staff_slot_state":
{ Args: { "p_end": string,"p_except": string,"p_staff": string,"p_start": string }; Returns: Record<string, unknown>
                           },
"stepup_until":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"storage_salon_role":
{ Args: { "object_name": string,"roles": (Database["public"]['Enums']["staff_role"])[] }; Returns: boolean
                           },
"submit_for_review":
{ Args: { "salon": string }; Returns: undefined
                           },
"transition_booking":
{ Args: { "id": string,"to_status": Database["public"]['Enums']["booking_status"] }; Returns: undefined
                           },
"unblock_time":
{ Args: { "block": string }; Returns: undefined
                           },
"update_salon_details":
{ Args: { "p_address": string,"p_area": string,"p_business_phone"?: string,"p_home_based": boolean,"p_name": string,"p_salon": string,"p_type": Database["public"]['Enums']["salon_type"] }; Returns: undefined
                           },
"valid_business_phone":
{ Args: { "p": string }; Returns: string
                           },
"verify_visit_code":
{ Args: { "booking_id": string,"code": string }; Returns: boolean
                           },
"walk_in_customer_phone":
{ Args: { "walk_in_id": string }; Returns: string
                           },
"whatsapp_reply":
{ Args: { "booking_id"?: string,"from_phone": string,"provider_message_id": string,"recipient_hash": string,"reply": string }; Returns: Json
                           },
"working_hours_between":
{ Args: { "a": string,"b": string }; Returns: number
                           }
          }
          Enums: {
            "booking_source": "marketplace"|"own_channel"|"walk_in"|"phone","booking_status": "requested"|"accepted"|"declined"|"expired"|"rerouted"|"cancelled"|"arrived"|"done"|"no_show","salon_status": "pending"|"approved"|"rejected"|"live"|"paused"|"suspended","salon_type": "barber"|"parlour"|"unisex","staff_role": "owner"|"manager"|"stylist"|"reception"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "booking_source": ["marketplace", "own_channel", "walk_in", "phone"],"booking_status": ["requested", "accepted", "declined", "expired", "rerouted", "cancelled", "arrived", "done", "no_show"],"salon_status": ["pending", "approved", "rejected", "live", "paused", "suspended"],"salon_type": ["barber", "parlour", "unisex"],"staff_role": ["owner", "manager", "stylist", "reception"]
          }
        }
} as const
