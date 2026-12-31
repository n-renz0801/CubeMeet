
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
            "account_email_sends": {
                  Row: {
                    "email_hash": string,"kind": string,"sent_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "email_hash": string,"kind": string,"sent_at"?: string
                  }
                  Update: {
                    "email_hash"?: string,"kind"?: string,"sent_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"communities": {
                  Row: {
                    "avatar_path": string | null,"created_at": string,"description": string | null,"id": string,"membership_type": string,"name": string,"owner_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "avatar_path"?: string | null,"created_at"?: string,"description"?: string | null,"id"?: string,"membership_type"?: string,"name": string,"owner_id": string,"updated_at"?: string
                  }
                  Update: {
                    "avatar_path"?: string | null,"created_at"?: string,"description"?: string | null,"id"?: string,"membership_type"?: string,"name"?: string,"owner_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "communities_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"community_invitations": {
                  Row: {
                    "community_id": string,"created_at": string,"id": string,"invitee_id": string,"inviter_id": string,"responded_at": string | null,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "community_id": string,"created_at"?: string,"id"?: string,"invitee_id": string,"inviter_id": string,"responded_at"?: string | null,"status"?: string
                  }
                  Update: {
                    "community_id"?: string,"created_at"?: string,"id"?: string,"invitee_id"?: string,"inviter_id"?: string,"responded_at"?: string | null,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "community_invitations_community_id_fkey"
      columns: ["community_id"]
isOneToOne: false
      referencedRelation: "communities"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "community_invitations_invitee_id_fkey"
      columns: ["invitee_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "community_invitations_inviter_id_fkey"
      columns: ["inviter_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"community_members": {
                  Row: {
                    "community_id": string,"created_at": string,"status": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "community_id": string,"created_at"?: string,"status": string,"user_id": string
                  }
                  Update: {
                    "community_id"?: string,"created_at"?: string,"status"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "community_members_community_id_fkey"
      columns: ["community_id"]
isOneToOne: false
      referencedRelation: "communities"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "community_members_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"community_ownership_transfers": {
                  Row: {
                    "community_id": string,"created_at": string,"from_user_id": string,"id": string,"leave_after": boolean,"responded_at": string | null,"status": string,"to_user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "community_id": string,"created_at"?: string,"from_user_id": string,"id"?: string,"leave_after": boolean,"responded_at"?: string | null,"status"?: string,"to_user_id": string
                  }
                  Update: {
                    "community_id"?: string,"created_at"?: string,"from_user_id"?: string,"id"?: string,"leave_after"?: boolean,"responded_at"?: string | null,"status"?: string,"to_user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "community_ownership_transfers_community_id_fkey"
      columns: ["community_id"]
isOneToOne: false
      referencedRelation: "communities"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "community_ownership_transfers_from_user_id_fkey"
      columns: ["from_user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "community_ownership_transfers_to_user_id_fkey"
      columns: ["to_user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"cubemeet_event_registrations": {
                  Row: {
                    "cubemeet_id": string,"event_code": string,"profile_id": string,"registered_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cubemeet_id": string,"event_code": string,"profile_id": string,"registered_at"?: string
                  }
                  Update: {
                    "cubemeet_id"?: string,"event_code"?: string,"profile_id"?: string,"registered_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "cubemeet_event_registrations_cubemeet_id_event_code_fkey"
      columns: ["cubemeet_id","event_code"]
isOneToOne: false
      referencedRelation: "cubemeet_events"
      referencedColumns: ["cubemeet_id","event_code"]
    },{
      foreignKeyName: "cubemeet_event_registrations_cubemeet_id_profile_id_fkey"
      columns: ["cubemeet_id","profile_id"]
isOneToOne: false
      referencedRelation: "cubemeet_participants"
      referencedColumns: ["cubemeet_id","profile_id"]
    }
                  ]
                },"cubemeet_events": {
                  Row: {
                    "added_at": string,"cubemeet_id": string,"ended_at": string | null,"event_code": string
                  }
                  ComputedFields: never
                  Insert: {
                    "added_at"?: string,"cubemeet_id": string,"ended_at"?: string | null,"event_code": string
                  }
                  Update: {
                    "added_at"?: string,"cubemeet_id"?: string,"ended_at"?: string | null,"event_code"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "cubemeet_events_cubemeet_id_fkey"
      columns: ["cubemeet_id"]
isOneToOne: false
      referencedRelation: "cubemeets"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "cubemeet_events_event_code_fkey"
      columns: ["event_code"]
isOneToOne: false
      referencedRelation: "event_catalog"
      referencedColumns: ["code"]
    }
                  ]
                },"cubemeet_invitations": {
                  Row: {
                    "created_at": string,"cubemeet_id": string,"event_code": string | null,"id": string,"invitee_id": string,"inviter_id": string,"responded_at": string | null,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"cubemeet_id": string,"event_code"?: string | null,"id"?: string,"invitee_id": string,"inviter_id": string,"responded_at"?: string | null,"status"?: string
                  }
                  Update: {
                    "created_at"?: string,"cubemeet_id"?: string,"event_code"?: string | null,"id"?: string,"invitee_id"?: string,"inviter_id"?: string,"responded_at"?: string | null,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "cubemeet_invitations_cubemeet_id_fkey"
      columns: ["cubemeet_id"]
isOneToOne: false
      referencedRelation: "cubemeets"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "cubemeet_invitations_event_fkey"
      columns: ["cubemeet_id","event_code"]
isOneToOne: false
      referencedRelation: "cubemeet_events"
      referencedColumns: ["cubemeet_id","event_code"]
    },{
      foreignKeyName: "cubemeet_invitations_invitee_id_fkey"
      columns: ["invitee_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "cubemeet_invitations_inviter_id_fkey"
      columns: ["inviter_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"cubemeet_organizers": {
                  Row: {
                    "appointed_by": string,"created_at": string,"cubemeet_id": string,"profile_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "appointed_by": string,"created_at"?: string,"cubemeet_id": string,"profile_id": string
                  }
                  Update: {
                    "appointed_by"?: string,"created_at"?: string,"cubemeet_id"?: string,"profile_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "cubemeet_organizers_appointed_by_fkey"
      columns: ["appointed_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "cubemeet_organizers_cubemeet_id_fkey"
      columns: ["cubemeet_id"]
isOneToOne: false
      referencedRelation: "cubemeets"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "cubemeet_organizers_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"cubemeet_ownership_offers": {
                  Row: {
                    "created_at": string,"cubemeet_id": string,"from_user_id": string,"id": string,"responded_at": string | null,"status": string,"to_user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"cubemeet_id": string,"from_user_id": string,"id"?: string,"responded_at"?: string | null,"status"?: string,"to_user_id": string
                  }
                  Update: {
                    "created_at"?: string,"cubemeet_id"?: string,"from_user_id"?: string,"id"?: string,"responded_at"?: string | null,"status"?: string,"to_user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "cubemeet_ownership_offers_cubemeet_id_fkey"
      columns: ["cubemeet_id"]
isOneToOne: false
      referencedRelation: "cubemeets"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "cubemeet_ownership_offers_from_user_id_fkey"
      columns: ["from_user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "cubemeet_ownership_offers_to_user_id_fkey"
      columns: ["to_user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"cubemeet_participants": {
                  Row: {
                    "cubemeet_id": string,"profile_id": string,"registered_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cubemeet_id": string,"profile_id": string,"registered_at"?: string
                  }
                  Update: {
                    "cubemeet_id"?: string,"profile_id"?: string,"registered_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "cubemeet_participants_cubemeet_id_fkey"
      columns: ["cubemeet_id"]
isOneToOne: false
      referencedRelation: "cubemeets"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "cubemeet_participants_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"cubemeet_round_entries": {
                  Row: {
                    "created_at": string,"cubemeet_id": string,"event_code": string,"profile_id": string,"round_id": string,"source": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"cubemeet_id": string,"event_code": string,"profile_id": string,"round_id": string,"source"?: string
                  }
                  Update: {
                    "created_at"?: string,"cubemeet_id"?: string,"event_code"?: string,"profile_id"?: string,"round_id"?: string,"source"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "cubemeet_round_entries_cubemeet_id_profile_id_event_code_fkey"
      columns: ["cubemeet_id","profile_id","event_code"]
isOneToOne: false
      referencedRelation: "cubemeet_event_registrations"
      referencedColumns: ["cubemeet_id","profile_id","event_code"]
    },{
      foreignKeyName: "cubemeet_round_entries_round_id_cubemeet_id_event_code_fkey"
      columns: ["round_id","cubemeet_id","event_code"]
isOneToOne: false
      referencedRelation: "cubemeet_rounds"
      referencedColumns: ["id","cubemeet_id","event_code"]
    }
                  ]
                },"cubemeet_round_overrides": {
                  Row: {
                    "created_at": string,"kind": string,"profile_id": string,"round_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"kind": string,"profile_id": string,"round_id": string
                  }
                  Update: {
                    "created_at"?: string,"kind"?: string,"profile_id"?: string,"round_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "cubemeet_round_overrides_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "cubemeet_round_overrides_round_id_fkey"
      columns: ["round_id"]
isOneToOne: false
      referencedRelation: "cubemeet_rounds"
      referencedColumns: ["id"]
    }
                  ]
                },"cubemeet_rounds": {
                  Row: {
                    "advancement_confirmed_at": string | null,"advancement_qualified": (string)[] | null,"created_at": string,"cubemeet_id": string,"event_code": string,"id": string,"qualify_method": string,"qualify_value": number | null,"round_number": number,"solve_format": string,"spare_count": number,"start_undone_at": string | null,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "advancement_confirmed_at"?: string | null,"advancement_qualified"?: (string)[] | null,"created_at"?: string,"cubemeet_id": string,"event_code": string,"id"?: string,"qualify_method"?: string,"qualify_value"?: number | null,"round_number": number,"solve_format": string,"spare_count"?: number,"start_undone_at"?: string | null,"status"?: string
                  }
                  Update: {
                    "advancement_confirmed_at"?: string | null,"advancement_qualified"?: (string)[] | null,"created_at"?: string,"cubemeet_id"?: string,"event_code"?: string,"id"?: string,"qualify_method"?: string,"qualify_value"?: number | null,"round_number"?: number,"solve_format"?: string,"spare_count"?: number,"start_undone_at"?: string | null,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "cubemeet_rounds_event_fk"
      columns: ["cubemeet_id","event_code"]
isOneToOne: false
      referencedRelation: "cubemeet_events"
      referencedColumns: ["cubemeet_id","event_code"]
    }
                  ]
                },"cubemeet_solves": {
                  Row: {
                    "attempt_number": number,"centiseconds": number | null,"created_at": string,"penalty": string,"profile_id": string,"result_kind": string,"round_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "attempt_number": number,"centiseconds"?: number | null,"created_at"?: string,"penalty"?: string,"profile_id": string,"result_kind": string,"round_id": string,"updated_at"?: string
                  }
                  Update: {
                    "attempt_number"?: number,"centiseconds"?: number | null,"created_at"?: string,"penalty"?: string,"profile_id"?: string,"result_kind"?: string,"round_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "cubemeet_solves_round_id_profile_id_fkey"
      columns: ["round_id","profile_id"]
isOneToOne: false
      referencedRelation: "cubemeet_round_entries"
      referencedColumns: ["round_id","profile_id"]
    }
                  ]
                },"cubemeets": {
                  Row: {
                    "address": string | null,"announced_at": string | null,"community_id": string | null,"created_at": string,"creator_id": string,"description": string | null,"draft_step": number,"end_date": string | null,"end_time": string | null,"ends_at": string | null,"finished_at": string | null,"id": string,"instructions": string | null,"is_private": boolean,"kind": string,"link": string | null,"location_type": string,"name": string,"platform": string | null,"published_at": string | null,"registration_capacity": number | null,"registration_deadline": string | null,"registration_override": string | null,"start_date": string | null,"start_time": string | null,"starts_at": string | null,"status": string,"time_zone": string,"updated_at": string,"venue": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "address"?: string | null,"announced_at"?: string | null,"community_id"?: string | null,"created_at"?: string,"creator_id": string,"description"?: string | null,"draft_step"?: number,"end_date"?: string | null,"end_time"?: string | null,"ends_at"?: string | null,"finished_at"?: string | null,"id"?: string,"instructions"?: string | null,"is_private"?: boolean,"kind"?: string,"link"?: string | null,"location_type"?: string,"name"?: string,"platform"?: string | null,"published_at"?: string | null,"registration_capacity"?: number | null,"registration_deadline"?: string | null,"registration_override"?: string | null,"start_date"?: string | null,"start_time"?: string | null,"starts_at"?: string | null,"status"?: string,"time_zone"?: string,"updated_at"?: string,"venue"?: string | null
                  }
                  Update: {
                    "address"?: string | null,"announced_at"?: string | null,"community_id"?: string | null,"created_at"?: string,"creator_id"?: string,"description"?: string | null,"draft_step"?: number,"end_date"?: string | null,"end_time"?: string | null,"ends_at"?: string | null,"finished_at"?: string | null,"id"?: string,"instructions"?: string | null,"is_private"?: boolean,"kind"?: string,"link"?: string | null,"location_type"?: string,"name"?: string,"platform"?: string | null,"published_at"?: string | null,"registration_capacity"?: number | null,"registration_deadline"?: string | null,"registration_override"?: string | null,"start_date"?: string | null,"start_time"?: string | null,"starts_at"?: string | null,"status"?: string,"time_zone"?: string,"updated_at"?: string,"venue"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "cubemeets_community_id_fkey"
      columns: ["community_id"]
isOneToOne: false
      referencedRelation: "communities"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "cubemeets_creator_id_fkey"
      columns: ["creator_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"event_catalog": {
                  Row: {
                    "code": string,"is_active": boolean,"name": string,"sort_order": number
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"is_active"?: boolean,"name": string,"sort_order": number
                  }
                  Update: {
                    "code"?: string,"is_active"?: boolean,"name"?: string,"sort_order"?: number
                  }
                  Relationships: [
                    
                  ]
                },"feedback": {
                  Row: {
                    "category": string,"created_at": string,"description": string,"extra_info": string | null,"id": string,"profile_id": string,"reference_number": number,"screenshot_paths": (string)[],"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "category": string,"created_at"?: string,"description": string,"extra_info"?: string | null,"id"?: string,"profile_id": string,"reference_number"?: never,"screenshot_paths"?: (string)[],"title": string
                  }
                  Update: {
                    "category"?: string,"created_at"?: string,"description"?: string,"extra_info"?: string | null,"id"?: string,"profile_id"?: string,"reference_number"?: never,"screenshot_paths"?: (string)[],"title"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "feedback_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"friendships": {
                  Row: {
                    "accepted_at": string | null,"addressee_id": string,"created_at": string,"id": string,"requester_id": string,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "accepted_at"?: string | null,"addressee_id": string,"created_at"?: string,"id"?: string,"requester_id": string,"status"?: string
                  }
                  Update: {
                    "accepted_at"?: string | null,"addressee_id"?: string,"created_at"?: string,"id"?: string,"requester_id"?: string,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "friendships_addressee_id_fkey"
      columns: ["addressee_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "friendships_requester_id_fkey"
      columns: ["requester_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"link_access": {
                  Row: {
                    "community_id": string | null,"created_at": string,"cubemeet_id": string | null,"profile_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "community_id"?: string | null,"created_at"?: string,"cubemeet_id"?: string | null,"profile_id": string
                  }
                  Update: {
                    "community_id"?: string | null,"created_at"?: string,"cubemeet_id"?: string | null,"profile_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "link_access_community_id_fkey"
      columns: ["community_id"]
isOneToOne: false
      referencedRelation: "communities"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "link_access_cubemeet_id_fkey"
      columns: ["cubemeet_id"]
isOneToOne: false
      referencedRelation: "cubemeets"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "link_access_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"notifications": {
                  Row: {
                    "actor_id": string | null,"category": string,"community_id": string | null,"created_at": string,"cubemeet_id": string | null,"event_code": string | null,"id": string,"read_at": string | null,"round_number": number | null,"type": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "actor_id"?: string | null,"category": string,"community_id"?: string | null,"created_at"?: string,"cubemeet_id"?: string | null,"event_code"?: string | null,"id"?: string,"read_at"?: string | null,"round_number"?: number | null,"type": string,"user_id": string
                  }
                  Update: {
                    "actor_id"?: string | null,"category"?: string,"community_id"?: string | null,"created_at"?: string,"cubemeet_id"?: string | null,"event_code"?: string | null,"id"?: string,"read_at"?: string | null,"round_number"?: number | null,"type"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "notifications_actor_id_fkey"
      columns: ["actor_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notifications_community_id_fkey"
      columns: ["community_id"]
isOneToOne: false
      referencedRelation: "communities"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notifications_cubemeet_id_fkey"
      columns: ["cubemeet_id"]
isOneToOne: false
      referencedRelation: "cubemeets"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notifications_event_code_fkey"
      columns: ["event_code"]
isOneToOne: false
      referencedRelation: "event_catalog"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "notifications_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "avatar_path": string | null,"bio": string | null,"created_at": string,"deleted_at": string | null,"display_name": string,"id": string,"terms_accepted_at": string,"terms_accepted_version": string,"username": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "avatar_path"?: string | null,"bio"?: string | null,"created_at"?: string,"deleted_at"?: string | null,"display_name": string,"id": string,"terms_accepted_at"?: string,"terms_accepted_version": string,"username"?: string | null
                  }
                  Update: {
                    "avatar_path"?: string | null,"bio"?: string | null,"created_at"?: string,"deleted_at"?: string | null,"display_name"?: string,"id"?: string,"terms_accepted_at"?: string,"terms_accepted_version"?: string,"username"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"push_devices": {
                  Row: {
                    "created_at": string,"new_count": number,"new_since": string | null,"profile_id": string,"ticket_at": string | null,"ticket_id": string | null,"token": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"new_count"?: number,"new_since"?: string | null,"profile_id": string,"ticket_at"?: string | null,"ticket_id"?: string | null,"token": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"new_count"?: number,"new_since"?: string | null,"profile_id"?: string,"ticket_at"?: string | null,"ticket_id"?: string | null,"token"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "push_devices_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"scrambles": {
                  Row: {
                    "attempt_number": number | null,"body": string,"created_at": string,"event_code": string,"id": string,"profile_id": string | null,"retired_at": string | null,"round_id": string | null,"seq": number
                  }
                  ComputedFields: never
                  Insert: {
                    "attempt_number"?: number | null,"body": string,"created_at"?: string,"event_code": string,"id"?: string,"profile_id"?: string | null,"retired_at"?: string | null,"round_id"?: string | null,"seq"?: never
                  }
                  Update: {
                    "attempt_number"?: number | null,"body"?: string,"created_at"?: string,"event_code"?: string,"id"?: string,"profile_id"?: string | null,"retired_at"?: string | null,"round_id"?: string | null,"seq"?: never
                  }
                  Relationships: [
                    {
      foreignKeyName: "scrambles_event_code_fkey"
      columns: ["event_code"]
isOneToOne: false
      referencedRelation: "event_catalog"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "scrambles_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "scrambles_round_id_fkey"
      columns: ["round_id"]
isOneToOne: false
      referencedRelation: "cubemeet_rounds"
      referencedColumns: ["id"]
    }
                  ]
                },"share_links": {
                  Row: {
                    "code": string,"community_id": string | null,"created_at": string,"cubemeet_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"community_id"?: string | null,"created_at"?: string,"cubemeet_id"?: string | null
                  }
                  Update: {
                    "code"?: string,"community_id"?: string | null,"created_at"?: string,"cubemeet_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "share_links_community_id_fkey"
      columns: ["community_id"]
isOneToOne: true
      referencedRelation: "communities"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "share_links_cubemeet_id_fkey"
      columns: ["cubemeet_id"]
isOneToOne: true
      referencedRelation: "cubemeets"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "account_for_email":
{ Args: { "p_email": string }; Returns: string
                           },
"add_cubemeet_events":
{ Args: { "p_codes": (string)[],"p_cubemeet_id": string }; Returns: undefined
                           },
"add_round":
{ Args: { "p_cubemeet_id": string,"p_event_code": string,"p_solve_format": string }; Returns: string
                           },
"add_round_entry":
{ Args: { "p_profile_id": string,"p_round_id": string }; Returns: undefined
                           },
"add_round_scrambles":
{ Args: { "p_lines": (string)[],"p_round_id": string }; Returns: undefined
                           },
"announce_cubemeet":
{ Args: { "p_cubemeet_id": string }; Returns: undefined
                           },
"appoint_organizer":
{ Args: { "p_cubemeet_id": string,"p_user_id": string }; Returns: undefined
                           },
"can_open_community":
{ Args: { "p_community_id": string }; Returns: boolean
                           },
"can_open_cubemeet":
{ Args: { "p_cubemeet_id": string }; Returns: boolean
                           },
"cancel_friend_request":
{ Args: { "p_user_id": string }; Returns: undefined
                           },
"cancel_join_request":
{ Args: { "p_community_id": string }; Returns: undefined
                           },
"change_round_format":
{ Args: { "p_round_id": string,"p_solve_format": string }; Returns: undefined
                           },
"check_can_share":
{ Args: { "p_community_id": string,"p_cubemeet_id": string }; Returns: undefined
                           },
"claim_account_email":
{ Args: { "p_email_hash": string,"p_kind": string }; Returns: boolean
                           },
"claim_push_messages":
{ Args: { "p_ids": (string)[] }; Returns: {
              "actor_name": string,"cubemeet_id": string,"cubemeet_name": string,"event_code": string,"event_name": string,"notification_id": string,"place": string,"start_date": string,"token": string,"type": string
            }[]
                           },
"clear_notifications":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"community_record_holders":
{ Args: { "p_community_id": string }; Returns: {
              "achieved_at": string,"avatar_path": string,"cubemeet_id": string,"cubemeet_name": string,"display_name": string,"event_code": string,"profile_id": string,"record_type": string,"round_id": string,"round_number": number,"username": string,"value_cs": number
            }[]
                           },
"conclude_cubemeet":
{ Args: { "p_id": string }; Returns: string
                           },
"confirm_advancement":
{ Args: { "p_profile_ids": (string)[],"p_round_id": string }; Returns: undefined
                           },
"create_community":
{ Args: { "p_description": string,"p_membership_type"?: string,"p_name": string }; Returns: string
                           },
"cubemeet_finish_event":
{ Args: { "p_code": string,"p_cubemeet_id": string }; Returns: undefined
                           },
"cubemeet_finish_round":
{ Args: { "p_round_id": string }; Returns: undefined
                           },
"cubemeet_format_attempts":
{ Args: { "p_format": string }; Returns: number
                           },
"cubemeet_going_count":
{ Args: { "p_cubemeet_id": string }; Returns: number
                           },
"cubemeet_private":
{ Args: { "p_community_id": string,"p_is_private": boolean }; Returns: boolean
                           },
"cubemeet_record_override":
{ Args: { "p_kind": string,"p_profile_id": string,"p_round_id": string }; Returns: undefined
                           },
"cubemeet_registration_state":
{ Args: { "p_capacity": number,"p_count": number,"p_deadline": string,"p_override": string,"p_status": string }; Returns: string
                           },
"cubemeet_revive_round":
{ Args: { "p_round_id": string }; Returns: undefined
                           },
"cubemeet_round_done":
{ Args: { "p_round_id": string }; Returns: boolean
                           },
"cubemeet_save_advancement":
{ Args: { "p_profile_ids": (string)[],"p_round_id": string }; Returns: string
                           },
"cubemeet_scramble_access":
{ Args: { "p_round_id": string }; Returns: undefined
                           },
"cubemeet_solve_access":
{ Args: { "p_profile_id": string,"p_round_id": string }; Returns: boolean
                           },
"delete_account_data":
{ Args: { "p_user_id": string }; Returns: string
                           },
"delete_community":
{ Args: { "p_community_id": string }; Returns: undefined
                           },
"delete_cubemeet":
{ Args: { "p_id": string }; Returns: string
                           },
"delete_cubemeet_draft":
{ Args: { "p_id": string }; Returns: undefined
                           },
"delete_notification":
{ Args: { "p_notification_id": string }; Returns: undefined
                           },
"delete_solve":
{ Args: { "p_attempt": number,"p_profile_id": string,"p_round_id": string }; Returns: undefined
                           },
"end_event":
{ Args: { "p_code": string,"p_cubemeet_id": string }; Returns: undefined
                           },
"forget_push_devices":
{ Args: { "p_tokens": (string)[] }; Returns: undefined
                           },
"get_private_community":
{ Args: { "p_community_id": string }; Returns: {
              "avatar_path": string,"id": string,"name": string,"owner_avatar": string,"owner_id": string,"owner_name": string,"owner_username": string
            }[]
                           },
"get_private_cubemeet":
{ Args: { "p_cubemeet_id": string }; Returns: {
              "end_date": string,"end_time": string,"id": string,"kind": string,"name": string,"organizer_avatar": string,"organizer_id": string,"organizer_name": string,"organizer_username": string,"start_date": string,"start_time": string,"status": string,"time_zone": string
            }[]
                           },
"get_profile_statistics":
{ Args: { "p_profile_id": string }; Returns: {
              "community_records": number,"completed_solves": number,"cubemeets": number,"events": number,"rounds": number
            }[]
                           },
"get_public_community":
{ Args: { "p_community_id": string }; Returns: {
              "avatar_path": string,"description": string,"id": string,"membership_type": string,"name": string
            }[]
                           },
"get_public_cubemeet":
{ Args: { "p_cubemeet_id": string }; Returns: {
              "address": string,"description": string,"end_date": string,"end_time": string,"event_codes": (string)[],"event_names": (string)[],"id": string,"joining_open": boolean,"kind": string,"live_rounds": Json,"location_type": string,"name": string,"start_date": string,"start_time": string,"status": string,"time_zone": string,"venue": string
            }[]
                           },
"get_registration":
{ Args: { "p_cubemeet_id": string }; Returns: {
              "can_manage": boolean,"capacity": number,"deadline": string,"is_registered": boolean,"manual_override": string,"my_registered_at": string,"participant_count": number,"state": string
            }[]
                           },
"get_share_link":
{ Args: { "p_community_id"?: string,"p_cubemeet_id"?: string }; Returns: string
                           },
"give_redo_scramble":
{ Args: { "p_attempt": number,"p_profile_id": string,"p_round_id": string }; Returns: undefined
                           },
"invite_to_community":
{ Args: { "p_community_id": string,"p_user_id": string }; Returns: undefined
                           },
"invite_to_cubemeet":
{ Args: { "p_cubemeet_id": string,"p_event_code"?: string,"p_user_id": string }; Returns: undefined
                           },
"join_community":
{ Args: { "p_community_id": string }; Returns: string
                           },
"keep_advancement":
{ Args: { "p_round_id": string }; Returns: undefined
                           },
"leave_community":
{ Args: { "p_community_id": string }; Returns: undefined
                           },
"list_advancement_changes":
{ Args: { "p_round_id": string }; Returns: {
              "change": string,"next_solves": number,"profile_id": string
            }[]
                           },
"list_attempt_scrambles":
{ Args: { "p_profile_id": string,"p_round_id": string }; Returns: {
              "attempt_number": number,"body": string
            }[]
                           },
"list_communities":
{ Args: { "p_search"?: string }; Returns: {
              "first_member_avatars": (string)[],"first_members": (string)[],"id": string,"member_count": number,"membership_type": string,"name": string
            }[]
                           },
"list_community_records":
{ Args: { "p_community_id": string }; Returns: {
              "achieved_at": string,"avatar_path": string,"cubemeet_id": string,"cubemeet_name": string,"display_name": string,"event_code": string,"profile_id": string,"record_type": string,"round_id": string,"round_number": number,"username": string,"value_cs": number
            }[]
                           },
"list_concluded_results":
{ Args: { "p_community_id"?: string,"p_profile_id"?: string }; Returns: {
              "achieved_at": string,"attempts": Json,"avatar_path": string,"average_cs": number,"community_id": string,"cubemeet_id": string,"cubemeet_name": string,"display_name": string,"event_code": string,"profile_id": string,"round_id": string,"round_number": number,"single_cs": number,"username": string
            }[]
                           },
"list_cubed_with":
{ Args: { "p_limit"?: number }; Returns: {
              "avatar_path": string,"display_name": string,"profile_id": string,"username": string
            }[]
                           },
"list_cubemeet_events":
{ Args: { "p_cubemeet_id": string }; Returns: {
              "code": string,"is_active": boolean,"is_ended": boolean,"name": string,"sort_order": number
            }[]
                           },
"list_cubemeet_participants":
{ Args: { "p_cubemeet_id": string,"p_limit"?: number,"p_offset"?: number,"p_search"?: string }; Returns: {
              "avatar_path": string,"display_name": string,"event_codes": (string)[],"event_names": (string)[],"profile_id": string,"registered_at": string,"role": string,"total_count": number,"username": string
            }[]
                           },
"list_cubemeet_rounds":
{ Args: { "p_cubemeet_id": string }; Returns: {
              "advancement_confirmed_at": string,"event_code": string,"event_status": string,"qualify_method": string,"qualify_value": number,"round_id": string,"round_number": number,"solve_format": string,"start_undone": boolean,"status": string
            }[]
                           },
"list_cubemeets":
{ Args: { "p_community_id"?: string,"p_limit"?: number,"p_mine"?: boolean,"p_offset"?: number,"p_search"?: string,"p_status"?: string }; Returns: {
              "address": string,"capacity": number,"community_id": string,"community_name": string,"end_date": string,"end_time": string,"event_codes": (string)[],"event_count": number,"event_names": (string)[],"going_count": number,"id": string,"is_organizer": boolean,"is_private": boolean,"is_registered": boolean,"joining": string,"kind": string,"location_type": string,"name": string,"start_date": string,"start_time": string,"status": string,"time_zone": string,"venue": string
            }[]
                           },
"list_home_cubemeets":
{ Args: { "p_faces"?: number,"p_live"?: number }; Returns: {
              "address": string,"capacity": number,"end_date": string,"end_time": string,"event_codes": (string)[],"event_names": (string)[],"faces": Json,"finished_at": string,"friend_count": number,"going_count": number,"id": string,"is_organizer": boolean,"is_private": boolean,"is_registered": boolean,"joining": string,"kind": string,"live_rounds": Json,"location_type": string,"my_place": Json,"my_round": Json,"name": string,"place": number,"registration_deadline": string,"start_date": string,"start_time": string,"status": string,"time_zone": string,"venue": string
            }[]
                           },
"list_home_lately":
{ Args: { "p_limit"?: number }; Returns: {
              "address": string,"community_name": string,"cubemeet_id": string,"cubemeet_name": string,"end_date": string,"end_time": string,"event_code": string,"event_name": string,"happened_at": string,"kind": string,"location_type": string,"people": Json,"people_count": number,"record_type": string,"start_date": string,"start_time": string,"time_zone": string,"value_cs": number,"venue": string
            }[]
                           },
"list_home_waiting":
{ Args: Record<PropertyKey, never>; Returns: {
              "cubemeet_id": string,"cubemeet_name": string,"event_code": string,"event_name": string,"finished_count": number,"next_round": number,"round_id": string,"rounds": number
            }[]
                           },
"list_personal_records":
{ Args: { "p_profile_id": string }; Returns: {
              "achieved_at": string,"cubemeet_id": string,"cubemeet_name": string,"event_code": string,"record_type": string,"round_id": string,"round_number": number,"value_cs": number
            }[]
                           },
"list_profile_community_records":
{ Args: { "p_profile_id": string }; Returns: {
              "achieved_at": string,"community_id": string,"community_name": string,"cubemeet_id": string,"cubemeet_name": string,"event_code": string,"record_type": string,"round_id": string,"round_number": number,"value_cs": number
            }[]
                           },
"list_profile_cubemeets":
{ Args: { "p_profile_id": string }; Returns: {
              "address": string,"end_date": string,"end_time": string,"event_codes": (string)[],"finished_at": string,"id": string,"is_private": boolean,"kind": string,"location_type": string,"name": string,"start_date": string,"start_time": string,"time_zone": string,"venue": string
            }[]
                           },
"list_profile_results":
{ Args: { "p_profile_id": string }; Returns: {
              "attempts": Json,"average_cs": number,"average_kind": string,"average_pr": boolean,"cubemeet_id": string,"cubemeet_name": string,"event_code": string,"event_name": string,"held_at": string,"is_last_round": boolean,"place": number,"round_id": string,"round_number": number,"single_cs": number,"single_pr_attempt": number,"solve_format": string,"start_date": string
            }[]
                           },
"list_public_cubemeets":
{ Args: { "p_limit"?: number,"p_offset"?: number,"p_search"?: string,"p_status"?: string }; Returns: {
              "address": string,"end_date": string,"end_time": string,"event_codes": (string)[],"event_names": (string)[],"id": string,"joining_open": boolean,"kind": string,"location_type": string,"name": string,"start_date": string,"start_time": string,"status": string,"time_zone": string,"venue": string
            }[]
                           },
"list_round_advancement":
{ Args: { "p_round_id": string }; Returns: {
              "has_next": boolean,"in_next": boolean,"next_solves": number,"override_kind": string,"profile_id": string,"qualifies": boolean,"suggested": boolean
            }[]
                           },
"list_round_records":
{ Args: { "p_round_id": string }; Returns: {
              "attempt_number": number,"mark": string,"profile_id": string,"record_type": string,"value_cs": number
            }[]
                           },
"list_round_results":
{ Args: { "p_round_id": string }; Returns: {
              "attempts": Json,"avatar_path": string,"average_cs": number,"average_kind": string,"display_name": string,"profile_id": string,"required": number,"result_rank": number,"single_cs": number,"submitted": number,"username": string
            }[]
                           },
"list_round_scrambles":
{ Args: { "p_round_id": string }; Returns: {
              "attempt_number": number,"body": string,"profile_id": string,"scramble_id": string
            }[]
                           },
"list_round_standing":
{ Args: { "p_round_id": string }; Returns: {
              "live_qualifies": boolean,"live_rank": number,"profile_id": string
            }[]
                           },
"mark_all_notifications_read":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"mark_notification_read":
{ Args: { "p_notification_id": string }; Returns: undefined
                           },
"my_cubemeet_ids":
{ Args: Record<PropertyKey, never>; Returns: string[]
                           },
"my_private_community_ids":
{ Args: Record<PropertyKey, never>; Returns: string[]
                           },
"new_share_code":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"offer_cubemeet_ownership":
{ Args: { "p_cubemeet_id": string,"p_user_id": string }; Returns: undefined
                           },
"open_share_link":
{ Args: { "p_code": string }; Returns: {
              "community_id": string,"cubemeet_id": string
            }[]
                           },
"preview_share_link":
{ Args: { "p_code": string }; Returns: {
              "address": string,"avatar_path": string,"community_id": string,"cubemeet_id": string,"description": string,"end_date": string,"end_time": string,"event_codes": (string)[],"event_names": (string)[],"is_private": boolean,"joining_open": boolean,"kind": string,"live_rounds": Json,"location_type": string,"name": string,"start_date": string,"start_time": string,"status": string,"time_zone": string,"venue": string
            }[]
                           },
"register_for_cubemeet":
{ Args: { "p_cubemeet_id": string,"p_event_codes"?: (string)[] }; Returns: undefined
                           },
"release_user_communities":
{ Args: { "p_user_id": string }; Returns: undefined
                           },
"release_user_social":
{ Args: { "p_user_id": string }; Returns: undefined
                           },
"remove_community_member":
{ Args: { "p_community_id": string,"p_user_id": string }; Returns: undefined
                           },
"remove_cubemeet_event":
{ Args: { "p_code": string,"p_cubemeet_id": string }; Returns: undefined
                           },
"remove_friend":
{ Args: { "p_user_id": string }; Returns: undefined
                           },
"remove_organizer":
{ Args: { "p_cubemeet_id": string,"p_user_id": string }; Returns: undefined
                           },
"remove_participant":
{ Args: { "p_cubemeet_id": string,"p_profile_id": string }; Returns: undefined
                           },
"remove_participant_event":
{ Args: { "p_code": string,"p_cubemeet_id": string,"p_profile_id": string }; Returns: undefined
                           },
"remove_push_device":
{ Args: { "p_token": string }; Returns: undefined
                           },
"remove_round":
{ Args: { "p_round_id": string }; Returns: undefined
                           },
"remove_round_entry":
{ Args: { "p_profile_id": string,"p_round_id": string }; Returns: undefined
                           },
"renew_share_link":
{ Args: { "p_community_id"?: string,"p_cubemeet_id"?: string }; Returns: string
                           },
"reopen_event":
{ Args: { "p_code": string,"p_cubemeet_id": string }; Returns: undefined
                           },
"replace_round_scramble":
{ Args: { "p_attempt": number,"p_round_id": string }; Returns: undefined
                           },
"reset_person_solves":
{ Args: { "p_profile_id": string,"p_round_id": string }; Returns: undefined
                           },
"reset_round_solves":
{ Args: { "p_round_id": string }; Returns: undefined
                           },
"respond_to_community_invitation":
{ Args: { "p_accept": boolean,"p_community_id": string }; Returns: undefined
                           },
"respond_to_cubemeet_invitation":
{ Args: { "p_accept": boolean,"p_cubemeet_id": string,"p_event_code"?: string,"p_event_codes"?: (string)[] }; Returns: undefined
                           },
"respond_to_cubemeet_offer":
{ Args: { "p_accept": boolean,"p_cubemeet_id": string }; Returns: undefined
                           },
"respond_to_friend_request":
{ Args: { "p_accept": boolean,"p_requester_id": string }; Returns: undefined
                           },
"respond_to_join_request":
{ Args: { "p_approve": boolean,"p_community_id": string,"p_user_id": string }; Returns: undefined
                           },
"respond_to_ownership_transfer":
{ Args: { "p_accept": boolean,"p_community_id": string }; Returns: undefined
                           },
"save_cubemeet":
{ Args: { "p_address": string,"p_community_id": string,"p_description": string,"p_draft_step": number,"p_end_date": string,"p_end_time": string,"p_id": string,"p_instructions": string,"p_link": string,"p_location_type": string,"p_name": string,"p_platform": string,"p_publish": boolean,"p_start_date": string,"p_start_time": string,"p_time_zone": string,"p_venue": string }; Returns: string
                           },
"save_cubemeet_plan":
{ Args: { "p_address": string,"p_community_id": string,"p_description": string,"p_draft_step": number,"p_end_date": string,"p_end_time": string,"p_events": Json,"p_id": string,"p_instructions": string,"p_kind"?: string,"p_link": string,"p_location_type": string,"p_name": string,"p_platform": string,"p_private"?: boolean,"p_publish": boolean,"p_start_date": string,"p_start_time": string,"p_time_zone": string,"p_venue": string }; Returns: string
                           },
"save_push_device":
{ Args: { "p_token": string }; Returns: undefined
                           },
"save_push_tickets":
{ Args: { "p_tickets": (string)[],"p_tokens": (string)[] }; Returns: undefined
                           },
"save_solve":
{ Args: { "p_attempt": number,"p_centiseconds"?: number,"p_kind": string,"p_penalty"?: string,"p_profile_id": string,"p_round_id": string }; Returns: undefined
                           },
"scramble_is_valid":
{ Args: { "p_body": string,"p_event": string }; Returns: boolean
                           },
"scramble_normalize":
{ Args: { "p_body": string,"p_event": string }; Returns: string
                           },
"search_users":
{ Args: { "p_limit"?: number,"p_search": string }; Returns: {
              "avatar_path": string,"display_name": string,"id": string,"relationship": string,"username": string
            }[]
                           },
"send_friend_request":
{ Args: { "p_user_id": string }; Returns: undefined
                           },
"set_my_events":
{ Args: { "p_cubemeet_id": string,"p_event_codes": (string)[] }; Returns: undefined
                           },
"set_round_qualification":
{ Args: { "p_method": string,"p_round_id": string,"p_value"?: number }; Returns: undefined
                           },
"set_round_status":
{ Args: { "p_round_id": string,"p_status": string }; Returns: undefined
                           },
"start_cubemeet":
{ Args: { "p_id": string }; Returns: string
                           },
"start_next_round":
{ Args: { "p_left_out"?: (string)[],"p_profile_ids": (string)[],"p_round_id": string }; Returns: undefined
                           },
"start_ownership_transfer":
{ Args: { "p_community_id": string,"p_leave_after": boolean,"p_user_id": string }; Returns: undefined
                           },
"submit_feedback":
{ Args: { "p_category": string,"p_description": string,"p_extra_info"?: string,"p_screenshot_paths"?: (string)[],"p_title": string }; Returns: string
                           },
"take_push_tickets":
{ Args: Record<PropertyKey, never>; Returns: {
              "ticket_id": string,"token": string
            }[]
                           },
"undo_round_start":
{ Args: { "p_round_id": string }; Returns: undefined
                           },
"update_community":
{ Args: { "p_community_id": string,"p_description": string,"p_membership_type": string,"p_name": string }; Returns: undefined
                           },
"update_cubemeet":
{ Args: { "p_address": string,"p_community_id": string,"p_description": string,"p_end_date": string,"p_end_time": string,"p_id": string,"p_instructions": string,"p_kind"?: string,"p_link": string,"p_location_type": string,"p_name": string,"p_platform": string,"p_private"?: boolean,"p_start_date": string,"p_start_time": string,"p_time_zone": string,"p_venue": string }; Returns: string
                           },
"update_registration_settings":
{ Args: { "p_capacity": number,"p_cubemeet_id": string,"p_deadline": string,"p_override": string }; Returns: undefined
                           },
"username_available":
{ Args: { "candidate": string }; Returns: boolean
                           },
"withdraw_community_invitation":
{ Args: { "p_community_id": string,"p_user_id": string }; Returns: undefined
                           },
"withdraw_cubemeet_invitation":
{ Args: { "p_cubemeet_id": string,"p_event_code"?: string,"p_user_id": string }; Returns: undefined
                           },
"withdraw_cubemeet_offer":
{ Args: { "p_cubemeet_id": string }; Returns: undefined
                           },
"withdraw_from_cubemeet":
{ Args: { "p_cubemeet_id": string }; Returns: undefined
                           },
"withdraw_ownership_transfer":
{ Args: { "p_community_id": string }; Returns: undefined
                           }
          }
          Enums: {
            [_ in never]: never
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
            
          }
        }
} as const
