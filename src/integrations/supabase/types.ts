export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      ad_center_completions: {
        Row: {
          completion_date: string
          confirmed_at: string | null
          id: string
          material_id: string | null
          partner_contract_id: string
          social_network: string
        }
        ComputedFields: never
        Insert: {
          completion_date: string
          confirmed_at?: string | null
          id?: string
          material_id?: string | null
          partner_contract_id: string
          social_network: string
        }
        Update: {
          completion_date?: string
          confirmed_at?: string | null
          id?: string
          material_id?: string | null
          partner_contract_id?: string
          social_network?: string
        }
        Relationships: [
          {
            foreignKeyName: "ad_center_completions_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "ad_center_materials"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_center_completions_partner_contract_id_fkey"
            columns: ["partner_contract_id"]
            isOneToOne: false
            referencedRelation: "partner_contracts"
            referencedColumns: ["id"]
          },
        ]
      }
      ad_center_materials: {
        Row: {
          created_at: string | null
          created_by: string | null
          description: string | null
          id: string
          image_url: string | null
          is_active: boolean | null
          target_date: string | null
          template_type: string | null
          title: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          target_date?: string | null
          template_type?: string | null
          title: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          target_date?: string | null
          template_type?: string | null
          title?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      admin_audit_log: {
        Row: {
          action_type: string
          admin_name: string
          admin_user_id: string
          created_at: string
          description: string
          id: string
          new_values: Json | null
          old_values: Json | null
          target_id: string
          target_type: string
        }
        ComputedFields: never
        Insert: {
          action_type: string
          admin_name: string
          admin_user_id: string
          created_at?: string
          description: string
          id?: string
          new_values?: Json | null
          old_values?: Json | null
          target_id: string
          target_type: string
        }
        Update: {
          action_type?: string
          admin_name?: string
          admin_user_id?: string
          created_at?: string
          description?: string
          id?: string
          new_values?: Json | null
          old_values?: Json | null
          target_id?: string
          target_type?: string
        }
        Relationships: []
      }
      admin_impersonation_log: {
        Row: {
          admin_user_id: string
          ended_at: string | null
          id: string
          ip_address: string | null
          mode: string
          reason: string
          started_at: string
          target_email: string | null
          target_user_id: string
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          admin_user_id: string
          ended_at?: string | null
          id?: string
          ip_address?: string | null
          mode: string
          reason: string
          started_at?: string
          target_email?: string | null
          target_user_id: string
          user_agent?: string | null
        }
        Update: {
          admin_user_id?: string
          ended_at?: string | null
          id?: string
          ip_address?: string | null
          mode?: string
          reason?: string
          started_at?: string
          target_email?: string | null
          target_user_id?: string
          user_agent?: string | null
        }
        Relationships: []
      }
      affiliate_click_events: {
        Row: {
          access_id: string
          affiliate_id: string
          automation_reason: string | null
          created_at: string
          id: string
          is_automated: boolean
          visitor_id: string | null
        }
        ComputedFields: never
        Insert: {
          access_id: string
          affiliate_id: string
          automation_reason?: string | null
          created_at?: string
          id?: string
          is_automated?: boolean
          visitor_id?: string | null
        }
        Update: {
          access_id?: string
          affiliate_id?: string
          automation_reason?: string | null
          created_at?: string
          id?: string
          is_automated?: boolean
          visitor_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "affiliate_click_events_affiliate_id_fkey"
            columns: ["affiliate_id"]
            isOneToOne: false
            referencedRelation: "affiliates"
            referencedColumns: ["id"]
          },
        ]
      }
      affiliate_click_tracking_config: {
        Row: {
          id: boolean
          started_at: string
        }
        ComputedFields: never
        Insert: {
          id?: boolean
          started_at?: string
        }
        Update: {
          id?: boolean
          started_at?: string
        }
        Relationships: []
      }
      affiliate_commissions: {
        Row: {
          affiliate_id: string
          approved_at: string | null
          commission_amount: number
          commission_rate: number
          created_at: string
          id: string
          is_repurchase: boolean
          paid_at: string | null
          purchase_amount: number
          purchase_id: string
          referred_user_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          affiliate_id: string
          approved_at?: string | null
          commission_amount: number
          commission_rate: number
          created_at?: string
          id?: string
          is_repurchase?: boolean
          paid_at?: string | null
          purchase_amount: number
          purchase_id: string
          referred_user_id: string
          status?: string
        }
        Update: {
          affiliate_id?: string
          approved_at?: string | null
          commission_amount?: number
          commission_rate?: number
          created_at?: string
          id?: string
          is_repurchase?: boolean
          paid_at?: string | null
          purchase_amount?: number
          purchase_id?: string
          referred_user_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "affiliate_commissions_affiliate_id_fkey"
            columns: ["affiliate_id"]
            isOneToOne: false
            referencedRelation: "affiliates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "affiliate_commissions_purchase_id_fkey"
            columns: ["purchase_id"]
            isOneToOne: false
            referencedRelation: "bid_purchases"
            referencedColumns: ["id"]
          },
        ]
      }
      affiliate_cpa_goals: {
        Row: {
          affiliate_id: string
          completed_at: string | null
          conversions_target: number
          created_at: string
          current_conversions: number
          cycle_number: number
          expires_at: string | null
          goal_type: string
          id: string
          started_at: string
          status: string
          total_reward: number | null
          updated_at: string
          value_per_conversion: number
        }
        ComputedFields: never
        Insert: {
          affiliate_id: string
          completed_at?: string | null
          conversions_target: number
          created_at?: string
          current_conversions?: number
          cycle_number?: number
          expires_at?: string | null
          goal_type?: string
          id?: string
          started_at?: string
          status?: string
          total_reward?: never
          updated_at?: string
          value_per_conversion: number
        }
        Update: {
          affiliate_id?: string
          completed_at?: string | null
          conversions_target?: number
          created_at?: string
          current_conversions?: number
          cycle_number?: number
          expires_at?: string | null
          goal_type?: string
          id?: string
          started_at?: string
          status?: string
          total_reward?: never
          updated_at?: string
          value_per_conversion?: number
        }
        Relationships: [
          {
            foreignKeyName: "affiliate_cpa_goals_affiliate_id_fkey"
            columns: ["affiliate_id"]
            isOneToOne: false
            referencedRelation: "affiliates"
            referencedColumns: ["id"]
          },
        ]
      }
      affiliate_manager_audit: {
        Row: {
          action_type: string
          created_at: string
          id: string
          influencer_affiliate_id: string
          manager_affiliate_id: string
          new_value: Json | null
          notes: string | null
          old_value: Json | null
          performed_by: string
        }
        ComputedFields: never
        Insert: {
          action_type: string
          created_at?: string
          id?: string
          influencer_affiliate_id: string
          manager_affiliate_id: string
          new_value?: Json | null
          notes?: string | null
          old_value?: Json | null
          performed_by: string
        }
        Update: {
          action_type?: string
          created_at?: string
          id?: string
          influencer_affiliate_id?: string
          manager_affiliate_id?: string
          new_value?: Json | null
          notes?: string | null
          old_value?: Json | null
          performed_by?: string
        }
        Relationships: []
      }
      affiliate_managers: {
        Row: {
          created_at: string
          id: string
          influencer_affiliate_id: string
          manager_affiliate_id: string
          override_rate: number
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          influencer_affiliate_id: string
          manager_affiliate_id: string
          override_rate?: number
          status?: string
        }
        Update: {
          created_at?: string
          id?: string
          influencer_affiliate_id?: string
          manager_affiliate_id?: string
          override_rate?: number
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "affiliate_managers_influencer_affiliate_id_fkey"
            columns: ["influencer_affiliate_id"]
            isOneToOne: true
            referencedRelation: "affiliates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "affiliate_managers_manager_affiliate_id_fkey"
            columns: ["manager_affiliate_id"]
            isOneToOne: false
            referencedRelation: "affiliates"
            referencedColumns: ["id"]
          },
        ]
      }
      affiliate_manual_credits: {
        Row: {
          affiliate_id: string
          amount: number
          created_at: string
          created_by: string
          id: string
          reason: string
        }
        ComputedFields: never
        Insert: {
          affiliate_id: string
          amount: number
          created_at?: string
          created_by: string
          id?: string
          reason: string
        }
        Update: {
          affiliate_id?: string
          amount?: number
          created_at?: string
          created_by?: string
          id?: string
          reason?: string
        }
        Relationships: [
          {
            foreignKeyName: "affiliate_manual_credits_affiliate_id_fkey"
            columns: ["affiliate_id"]
            isOneToOne: false
            referencedRelation: "affiliates"
            referencedColumns: ["id"]
          },
        ]
      }
      affiliate_materials: {
        Row: {
          copy_text: string | null
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          image_url: string | null
          is_active: boolean
          material_type: string
          sort_order: number
          target_audience: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          copy_text?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          material_type?: string
          sort_order?: number
          target_audience?: string
          title: string
          updated_at?: string
        }
        Update: {
          copy_text?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          material_type?: string
          sort_order?: number
          target_audience?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      affiliate_referrals: {
        Row: {
          affiliate_id: string
          click_source: string | null
          converted: boolean
          created_at: string
          id: string
          ip_address: string | null
          referred_user_id: string | null
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          affiliate_id: string
          click_source?: string | null
          converted?: boolean
          created_at?: string
          id?: string
          ip_address?: string | null
          referred_user_id?: string | null
          user_agent?: string | null
        }
        Update: {
          affiliate_id?: string
          click_source?: string | null
          converted?: boolean
          created_at?: string
          id?: string
          ip_address?: string | null
          referred_user_id?: string | null
          user_agent?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "affiliate_referrals_affiliate_id_fkey"
            columns: ["affiliate_id"]
            isOneToOne: false
            referencedRelation: "affiliates"
            referencedColumns: ["id"]
          },
        ]
      }
      affiliate_signup_visits: {
        Row: {
          affiliate_id: string
          linked_at: string
          referred_user_id: string
          visit_at: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          affiliate_id: string
          linked_at?: string
          referred_user_id: string
          visit_at: string
          visitor_id: string
        }
        Update: {
          affiliate_id?: string
          linked_at?: string
          referred_user_id?: string
          visit_at?: string
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "affiliate_signup_visits_affiliate_id_fkey"
            columns: ["affiliate_id"]
            isOneToOne: false
            referencedRelation: "affiliates"
            referencedColumns: ["id"]
          },
        ]
      }
      affiliate_withdrawals: {
        Row: {
          affiliate_id: string
          amount: number
          created_at: string
          fee_amount: number
          fee_percentage: number
          id: string
          net_amount: number | null
          payment_details: NonNullable<Json>
          payment_method: string
          processed_at: string | null
          processed_by: string | null
          rejection_reason: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          affiliate_id: string
          amount: number
          created_at?: string
          fee_amount?: number
          fee_percentage?: number
          id?: string
          net_amount?: number | null
          payment_details: NonNullable<Json>
          payment_method?: string
          processed_at?: string | null
          processed_by?: string | null
          rejection_reason?: string | null
          status?: string
        }
        Update: {
          affiliate_id?: string
          amount?: number
          created_at?: string
          fee_amount?: number
          fee_percentage?: number
          id?: string
          net_amount?: number | null
          payment_details?: NonNullable<Json>
          payment_method?: string
          processed_at?: string | null
          processed_by?: string | null
          rejection_reason?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "affiliate_withdrawals_affiliate_id_fkey"
            columns: ["affiliate_id"]
            isOneToOne: false
            referencedRelation: "affiliates"
            referencedColumns: ["id"]
          },
        ]
      }
      affiliates: {
        Row: {
          affiliate_code: string
          approved_at: string | null
          approved_by: string | null
          bank_details: Json | null
          commission_balance: number
          commission_rate: number
          commission_type: string
          cpa_conversions_target: number | null
          cpa_value_per_conversion: number | null
          created_at: string
          id: string
          pix_key: string | null
          recruited_at: string | null
          recruited_by_affiliate_id: string | null
          repurchase_commission_rate: number | null
          role: string
          source_manager_affiliate_id: string | null
          status: string
          total_commission_earned: number
          total_commission_paid: number
          total_conversions: number
          total_referrals: number
          total_signups: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          affiliate_code: string
          approved_at?: string | null
          approved_by?: string | null
          bank_details?: Json | null
          commission_balance?: number
          commission_rate?: number
          commission_type?: string
          cpa_conversions_target?: number | null
          cpa_value_per_conversion?: number | null
          created_at?: string
          id?: string
          pix_key?: string | null
          recruited_at?: string | null
          recruited_by_affiliate_id?: string | null
          repurchase_commission_rate?: number | null
          role?: string
          source_manager_affiliate_id?: string | null
          status?: string
          total_commission_earned?: number
          total_commission_paid?: number
          total_conversions?: number
          total_referrals?: number
          total_signups?: number
          user_id: string
        }
        Update: {
          affiliate_code?: string
          approved_at?: string | null
          approved_by?: string | null
          bank_details?: Json | null
          commission_balance?: number
          commission_rate?: number
          commission_type?: string
          cpa_conversions_target?: number | null
          cpa_value_per_conversion?: number | null
          created_at?: string
          id?: string
          pix_key?: string | null
          recruited_at?: string | null
          recruited_by_affiliate_id?: string | null
          repurchase_commission_rate?: number | null
          role?: string
          source_manager_affiliate_id?: string | null
          status?: string
          total_commission_earned?: number
          total_commission_paid?: number
          total_conversions?: number
          total_referrals?: number
          total_signups?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "affiliates_recruited_by_affiliate_id_fkey"
            columns: ["recruited_by_affiliate_id"]
            isOneToOne: false
            referencedRelation: "affiliates"
            referencedColumns: ["id"]
          },
        ]
      }
      anti_fraud_flags: {
        Row: {
          created_at: string
          evidence: NonNullable<Json>
          flag_type: string
          id: string
          partner_user_id: string | null
          related_event_id: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          severity: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          evidence?: NonNullable<Json>
          flag_type: string
          id?: string
          partner_user_id?: string | null
          related_event_id?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          severity?: string
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          evidence?: NonNullable<Json>
          flag_type?: string
          id?: string
          partner_user_id?: string | null
          related_event_id?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          severity?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "anti_fraud_flags_related_event_id_fkey"
            columns: ["related_event_id"]
            isOneToOne: false
            referencedRelation: "tracking_events"
            referencedColumns: ["id"]
          },
        ]
      }
      attribution_events: {
        Row: {
          conversion_id: string
          conversion_type: string
          created_at: string
          id: string
          metadata: NonNullable<Json>
          partner_user_id: string
          points_awarded: number
          referral_code: string | null
          reversed: boolean
          reversed_at: string | null
          reversed_reason: string | null
          source_click_event_id: string | null
        }
        ComputedFields: never
        Insert: {
          conversion_id: string
          conversion_type: string
          created_at?: string
          id?: string
          metadata?: NonNullable<Json>
          partner_user_id: string
          points_awarded?: number
          referral_code?: string | null
          reversed?: boolean
          reversed_at?: string | null
          reversed_reason?: string | null
          source_click_event_id?: string | null
        }
        Update: {
          conversion_id?: string
          conversion_type?: string
          created_at?: string
          id?: string
          metadata?: NonNullable<Json>
          partner_user_id?: string
          points_awarded?: number
          referral_code?: string | null
          reversed?: boolean
          reversed_at?: string | null
          reversed_reason?: string | null
          source_click_event_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "attribution_events_source_click_event_id_fkey"
            columns: ["source_click_event_id"]
            isOneToOne: false
            referencedRelation: "tracking_events"
            referencedColumns: ["id"]
          },
        ]
      }
      auction_points_settlement_items: {
        Row: {
          auction_id: string
          campaign_id: string | null
          carryover_after: number
          carryover_before: number
          created_at: string
          eligible_bids_count: number
          id: string
          ledger_id: string | null
          points_awarded: number
          rule_id: string
          settlement_id: string
          total_eligible_bids: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          auction_id: string
          campaign_id?: string | null
          carryover_after?: number
          carryover_before?: number
          created_at?: string
          eligible_bids_count: number
          id?: string
          ledger_id?: string | null
          points_awarded: number
          rule_id: string
          settlement_id: string
          total_eligible_bids: number
          user_id: string
        }
        Update: {
          auction_id?: string
          campaign_id?: string | null
          carryover_after?: number
          carryover_before?: number
          created_at?: string
          eligible_bids_count?: number
          id?: string
          ledger_id?: string | null
          points_awarded?: number
          rule_id?: string
          settlement_id?: string
          total_eligible_bids?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "auction_points_settlement_items_ledger_id_fkey"
            columns: ["ledger_id"]
            isOneToOne: false
            referencedRelation: "points_ledger"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "auction_points_settlement_items_rule_id_fkey"
            columns: ["rule_id"]
            isOneToOne: false
            referencedRelation: "points_rules"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "auction_points_settlement_items_settlement_id_fkey"
            columns: ["settlement_id"]
            isOneToOne: false
            referencedRelation: "auction_points_settlements"
            referencedColumns: ["id"]
          },
        ]
      }
      auction_points_settlements: {
        Row: {
          auction_id: string
          completed_at: string | null
          created_at: string
          created_by: string | null
          id: string
          idempotency_key: string
          metadata: NonNullable<Json>
          reason: string | null
          reversed_at: string | null
          started_at: string | null
          status: Database["public"]["Enums"]["points_settlement_status"]
          updated_at: string
          version: number
          winner_id: string | null
        }
        ComputedFields: never
        Insert: {
          auction_id: string
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          idempotency_key: string
          metadata?: NonNullable<Json>
          reason?: string | null
          reversed_at?: string | null
          started_at?: string | null
          status?: Database["public"]["Enums"]["points_settlement_status"]
          updated_at?: string
          version?: number
          winner_id?: string | null
        }
        Update: {
          auction_id?: string
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          idempotency_key?: string
          metadata?: NonNullable<Json>
          reason?: string | null
          reversed_at?: string | null
          started_at?: string | null
          status?: Database["public"]["Enums"]["points_settlement_status"]
          updated_at?: string
          version?: number
          winner_id?: string | null
        }
        Relationships: []
      }
      auction_scheduled_finalizations: {
        Row: {
          auction_id: string
          bot_only: boolean
          cancel_reason: string | null
          cancelled_at: string | null
          created_at: string
          finalized_at: string | null
          id: string
          notes: NonNullable<Json>
          queued_at: string
          reason: string
          scheduled_for: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auction_id: string
          bot_only?: boolean
          cancel_reason?: string | null
          cancelled_at?: string | null
          created_at?: string
          finalized_at?: string | null
          id?: string
          notes?: NonNullable<Json>
          queued_at?: string
          reason: string
          scheduled_for: string
          updated_at?: string
        }
        Update: {
          auction_id?: string
          bot_only?: boolean
          cancel_reason?: string | null
          cancelled_at?: string | null
          created_at?: string
          finalized_at?: string | null
          id?: string
          notes?: NonNullable<Json>
          queued_at?: string
          reason?: string
          scheduled_for?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "auction_scheduled_finalizations_auction_id_fkey"
            columns: ["auction_id"]
            isOneToOne: false
            referencedRelation: "auctions"
            referencedColumns: ["id"]
          },
        ]
      }
      auctions: {
        Row: {
          bid_cost: number | null
          bid_increment: number | null
          company_revenue: number
          created_at: string
          current_price: number | null
          description: string | null
          ends_at: string | null
          finish_reason: string | null
          finished_at: string | null
          id: string
          image_key: string | null
          image_url: string | null
          is_hidden: boolean | null
          last_bid_at: string | null
          last_bidders: Json | null
          last_bot_band: string | null
          market_value: number | null
          max_price: number | null
          min_bids_to_qualify: number
          open_win_mode: boolean
          participants_count: number | null
          predefined_winner_id: string | null
          predefined_winner_ids: string[]
          revenue_target: number | null
          scheduled_bot_band: string | null
          scheduled_bot_bid_at: string | null
          starting_price: number | null
          starts_at: string | null
          status: string | null
          time_left: number | null
          title: string
          total_bids: number | null
          updated_at: string
          winner_id: string | null
          winner_name: string | null
        }
        ComputedFields: never
        Insert: {
          bid_cost?: number | null
          bid_increment?: number | null
          company_revenue?: number
          created_at?: string
          current_price?: number | null
          description?: string | null
          ends_at?: string | null
          finish_reason?: string | null
          finished_at?: string | null
          id?: string
          image_key?: string | null
          image_url?: string | null
          is_hidden?: boolean | null
          last_bid_at?: string | null
          last_bidders?: Json | null
          last_bot_band?: string | null
          market_value?: number | null
          max_price?: number | null
          min_bids_to_qualify?: number
          open_win_mode?: boolean
          participants_count?: number | null
          predefined_winner_id?: string | null
          predefined_winner_ids?: string[]
          revenue_target?: number | null
          scheduled_bot_band?: string | null
          scheduled_bot_bid_at?: string | null
          starting_price?: number | null
          starts_at?: string | null
          status?: string | null
          time_left?: number | null
          title: string
          total_bids?: number | null
          updated_at?: string
          winner_id?: string | null
          winner_name?: string | null
        }
        Update: {
          bid_cost?: number | null
          bid_increment?: number | null
          company_revenue?: number
          created_at?: string
          current_price?: number | null
          description?: string | null
          ends_at?: string | null
          finish_reason?: string | null
          finished_at?: string | null
          id?: string
          image_key?: string | null
          image_url?: string | null
          is_hidden?: boolean | null
          last_bid_at?: string | null
          last_bidders?: Json | null
          last_bot_band?: string | null
          market_value?: number | null
          max_price?: number | null
          min_bids_to_qualify?: number
          open_win_mode?: boolean
          participants_count?: number | null
          predefined_winner_id?: string | null
          predefined_winner_ids?: string[]
          revenue_target?: number | null
          scheduled_bot_band?: string | null
          scheduled_bot_bid_at?: string | null
          starting_price?: number | null
          starts_at?: string | null
          status?: string | null
          time_left?: number | null
          title?: string
          total_bids?: number | null
          updated_at?: string
          winner_id?: string | null
          winner_name?: string | null
        }
        Relationships: []
      }
      bid_lot_consumptions: {
        Row: {
          amount_consumed: number
          bid_id: string
          bid_purchase_id: string | null
          created_at: string
          eligible_for_points: boolean
          id: string
          lot_id: string
          source: string | null
        }
        ComputedFields: never
        Insert: {
          amount_consumed: number
          bid_id: string
          bid_purchase_id?: string | null
          created_at?: string
          eligible_for_points: boolean
          id?: string
          lot_id: string
          source?: string | null
        }
        Update: {
          amount_consumed?: number
          bid_id?: string
          bid_purchase_id?: string | null
          created_at?: string
          eligible_for_points?: boolean
          id?: string
          lot_id?: string
          source?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bid_lot_consumptions_bid_id_fkey"
            columns: ["bid_id"]
            isOneToOne: false
            referencedRelation: "bids"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bid_lot_consumptions_lot_id_fkey"
            columns: ["lot_id"]
            isOneToOne: false
            referencedRelation: "bid_lots"
            referencedColumns: ["id"]
          },
        ]
      }
      bid_lots: {
        Row: {
          bid_purchase_id: string | null
          created_at: string
          credited_via_canonical_rpc: boolean
          eligible_for_points: boolean
          expired_amount: number
          expires_at: string | null
          external_payment_id: string | null
          gateway_account_id: string | null
          gateway_event_id: string | null
          gateway_payload_hash: string | null
          id: string
          idempotency_key: string | null
          initial_amount: number
          lot_status: string
          notified_1d_at: string | null
          notified_7d_at: string | null
          payment_confirmed_at: string | null
          payment_created_at: string | null
          payment_eligible_for_points: boolean
          payment_environment: string | null
          payment_gateway: string | null
          processed_at: string | null
          purchased_at: string | null
          remaining_amount: number
          source: string
          source_ref: string | null
          updated_at: string
          user_id: string
          webhook_received_at: string | null
        }
        ComputedFields: never
        Insert: {
          bid_purchase_id?: string | null
          created_at?: string
          credited_via_canonical_rpc?: boolean
          eligible_for_points?: boolean
          expired_amount?: number
          expires_at?: string | null
          external_payment_id?: string | null
          gateway_account_id?: string | null
          gateway_event_id?: string | null
          gateway_payload_hash?: string | null
          id?: string
          idempotency_key?: string | null
          initial_amount: number
          lot_status?: string
          notified_1d_at?: string | null
          notified_7d_at?: string | null
          payment_confirmed_at?: string | null
          payment_created_at?: string | null
          payment_eligible_for_points?: boolean
          payment_environment?: string | null
          payment_gateway?: string | null
          processed_at?: string | null
          purchased_at?: string | null
          remaining_amount: number
          source?: string
          source_ref?: string | null
          updated_at?: string
          user_id: string
          webhook_received_at?: string | null
        }
        Update: {
          bid_purchase_id?: string | null
          created_at?: string
          credited_via_canonical_rpc?: boolean
          eligible_for_points?: boolean
          expired_amount?: number
          expires_at?: string | null
          external_payment_id?: string | null
          gateway_account_id?: string | null
          gateway_event_id?: string | null
          gateway_payload_hash?: string | null
          id?: string
          idempotency_key?: string | null
          initial_amount?: number
          lot_status?: string
          notified_1d_at?: string | null
          notified_7d_at?: string | null
          payment_confirmed_at?: string | null
          payment_created_at?: string | null
          payment_eligible_for_points?: boolean
          payment_environment?: string | null
          payment_gateway?: string | null
          processed_at?: string | null
          purchased_at?: string | null
          remaining_amount?: number
          source?: string
          source_ref?: string | null
          updated_at?: string
          user_id?: string
          webhook_received_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bid_lots_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      bid_packages: {
        Row: {
          bids_count: number
          created_at: string
          features: string[] | null
          icon: string | null
          id: string
          is_popular: boolean | null
          name: string
          original_price: number | null
          price: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bids_count: number
          created_at?: string
          features?: string[] | null
          icon?: string | null
          id?: string
          is_popular?: boolean | null
          name: string
          original_price?: number | null
          price: number
          updated_at?: string
        }
        Update: {
          bids_count?: number
          created_at?: string
          features?: string[] | null
          icon?: string | null
          id?: string
          is_popular?: boolean | null
          name?: string
          original_price?: number | null
          price?: number
          updated_at?: string
        }
        Relationships: []
      }
      bid_purchases: {
        Row: {
          amount_paid: number
          bids_purchased: number
          canonical_lot_id: string | null
          created_at: string
          credited_via_canonical_rpc: boolean
          external_reference: string | null
          gateway_account_id: string | null
          gateway_event_id: string | null
          gateway_payload_hash: string | null
          id: string
          package_id: string
          payment_confirmed_at: string | null
          payment_created_at: string | null
          payment_environment: string | null
          payment_id: string | null
          payment_status: string | null
          processed_at: string | null
          user_id: string
          webhook_received_at: string | null
        }
        ComputedFields: never
        Insert: {
          amount_paid: number
          bids_purchased: number
          canonical_lot_id?: string | null
          created_at?: string
          credited_via_canonical_rpc?: boolean
          external_reference?: string | null
          gateway_account_id?: string | null
          gateway_event_id?: string | null
          gateway_payload_hash?: string | null
          id?: string
          package_id: string
          payment_confirmed_at?: string | null
          payment_created_at?: string | null
          payment_environment?: string | null
          payment_id?: string | null
          payment_status?: string | null
          processed_at?: string | null
          user_id: string
          webhook_received_at?: string | null
        }
        Update: {
          amount_paid?: number
          bids_purchased?: number
          canonical_lot_id?: string | null
          created_at?: string
          credited_via_canonical_rpc?: boolean
          external_reference?: string | null
          gateway_account_id?: string | null
          gateway_event_id?: string | null
          gateway_payload_hash?: string | null
          id?: string
          package_id?: string
          payment_confirmed_at?: string | null
          payment_created_at?: string | null
          payment_environment?: string | null
          payment_id?: string | null
          payment_status?: string | null
          processed_at?: string | null
          user_id?: string
          webhook_received_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bid_purchases_canonical_lot_id_fkey"
            columns: ["canonical_lot_id"]
            isOneToOne: false
            referencedRelation: "bid_lots"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bid_purchases_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "bid_packages"
            referencedColumns: ["id"]
          },
        ]
      }
      bids: {
        Row: {
          accrual_started_at_snapshot: string | null
          auction_id: string
          audience_version_snapshot: number | null
          bid_amount: number
          cost_paid: number
          created_at: string
          eligible_for_points: boolean
          id: string
          is_test: boolean
          lot_id: string | null
          points_accrual_active_at_bid: boolean | null
          points_campaign_id: string | null
          points_multiplier_snapshot: number | null
          points_program_active_at_bid: boolean | null
          points_rule_id: string | null
          source: string | null
          tracking_status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          accrual_started_at_snapshot?: string | null
          auction_id: string
          audience_version_snapshot?: number | null
          bid_amount: number
          cost_paid: number
          created_at?: string
          eligible_for_points?: boolean
          id?: string
          is_test?: boolean
          lot_id?: string | null
          points_accrual_active_at_bid?: boolean | null
          points_campaign_id?: string | null
          points_multiplier_snapshot?: number | null
          points_program_active_at_bid?: boolean | null
          points_rule_id?: string | null
          source?: string | null
          tracking_status?: string
          user_id: string
        }
        Update: {
          accrual_started_at_snapshot?: string | null
          auction_id?: string
          audience_version_snapshot?: number | null
          bid_amount?: number
          cost_paid?: number
          created_at?: string
          eligible_for_points?: boolean
          id?: string
          is_test?: boolean
          lot_id?: string | null
          points_accrual_active_at_bid?: boolean | null
          points_campaign_id?: string | null
          points_multiplier_snapshot?: number | null
          points_program_active_at_bid?: boolean | null
          points_rule_id?: string | null
          source?: string | null
          tracking_status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bids_auction_id_fkey"
            columns: ["auction_id"]
            isOneToOne: false
            referencedRelation: "auctions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bids_lot_id_fkey"
            columns: ["lot_id"]
            isOneToOne: false
            referencedRelation: "bid_lots"
            referencedColumns: ["id"]
          },
        ]
      }
      binary_bonuses: {
        Row: {
          available_at: string | null
          bonus_percentage: number
          bonus_value: number
          created_at: string
          cycle_closure_id: string
          id: string
          left_points_before: number
          left_points_remaining: number
          matched_points: number
          paid_at: string | null
          partner_contract_id: string
          point_value: number
          right_points_before: number
          right_points_remaining: number
          status: string
        }
        ComputedFields: never
        Insert: {
          available_at?: string | null
          bonus_percentage: number
          bonus_value: number
          created_at?: string
          cycle_closure_id: string
          id?: string
          left_points_before: number
          left_points_remaining: number
          matched_points: number
          paid_at?: string | null
          partner_contract_id: string
          point_value: number
          right_points_before: number
          right_points_remaining: number
          status?: string
        }
        Update: {
          available_at?: string | null
          bonus_percentage?: number
          bonus_value?: number
          created_at?: string
          cycle_closure_id?: string
          id?: string
          left_points_before?: number
          left_points_remaining?: number
          matched_points?: number
          paid_at?: string | null
          partner_contract_id?: string
          point_value?: number
          right_points_before?: number
          right_points_remaining?: number
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "binary_bonuses_cycle_closure_id_fkey"
            columns: ["cycle_closure_id"]
            isOneToOne: false
            referencedRelation: "binary_cycle_closures"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "binary_bonuses_partner_contract_id_fkey"
            columns: ["partner_contract_id"]
            isOneToOne: false
            referencedRelation: "partner_contracts"
            referencedColumns: ["id"]
          },
        ]
      }
      binary_cycle_closures: {
        Row: {
          bonus_percentage: number
          closed_by: string
          created_at: string
          cycle_number: number
          id: string
          notes: string | null
          partners_count: number
          point_value: number
          total_bonus_distributed: number
          total_points_matched: number
        }
        ComputedFields: never
        Insert: {
          bonus_percentage: number
          closed_by: string
          created_at?: string
          cycle_number: number
          id?: string
          notes?: string | null
          partners_count?: number
          point_value?: number
          total_bonus_distributed?: number
          total_points_matched?: number
        }
        Update: {
          bonus_percentage?: number
          closed_by?: string
          created_at?: string
          cycle_number?: number
          id?: string
          notes?: string | null
          partners_count?: number
          point_value?: number
          total_bonus_distributed?: number
          total_points_matched?: number
        }
        Relationships: []
      }
      binary_points_log: {
        Row: {
          created_at: string
          id: string
          partner_contract_id: string
          points_added: number
          position: string
          reason: string
          source_contract_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          partner_contract_id: string
          points_added: number
          position: string
          reason: string
          source_contract_id: string
        }
        Update: {
          created_at?: string
          id?: string
          partner_contract_id?: string
          points_added?: number
          position?: string
          reason?: string
          source_contract_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "binary_points_log_partner_contract_id_fkey"
            columns: ["partner_contract_id"]
            isOneToOne: false
            referencedRelation: "partner_contracts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "binary_points_log_source_contract_id_fkey"
            columns: ["source_contract_id"]
            isOneToOne: false
            referencedRelation: "partner_contracts"
            referencedColumns: ["id"]
          },
        ]
      }
      blocked_email_domains: {
        Row: {
          created_at: string
          created_by: string | null
          domain: string
          is_active: boolean
          reason: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          domain: string
          is_active?: boolean
          reason?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          domain?: string
          is_active?: boolean
          reason?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      bonus_maintenance_runs: {
        Row: {
          created_at: string
          errors: NonNullable<Json>
          expired_count: number
          finished_at: string | null
          id: string
          released_count: number
          started_at: string
          status: string
          trigger_source: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          errors?: NonNullable<Json>
          expired_count?: number
          finished_at?: string | null
          id?: string
          released_count?: number
          started_at?: string
          status?: string
          trigger_source?: string
        }
        Update: {
          created_at?: string
          errors?: NonNullable<Json>
          expired_count?: number
          finished_at?: string | null
          id?: string
          released_count?: number
          started_at?: string
          status?: string
          trigger_source?: string
        }
        Relationships: []
      }
      bot_webhook_logs: {
        Row: {
          auction_id: string
          correlation_id: string | null
          created_at: string
          error: string | null
          http_status: number | null
          id: string
          response_body: string | null
          status: string
          triggered_by: string | null
        }
        ComputedFields: never
        Insert: {
          auction_id: string
          correlation_id?: string | null
          created_at?: string
          error?: string | null
          http_status?: number | null
          id?: string
          response_body?: string | null
          status: string
          triggered_by?: string | null
        }
        Update: {
          auction_id?: string
          correlation_id?: string | null
          created_at?: string
          error?: string | null
          http_status?: number | null
          id?: string
          response_body?: string | null
          status?: string
          triggered_by?: string | null
        }
        Relationships: []
      }
      cajupay_charges: {
        Row: {
          amount: number
          attempts: number
          created_at: string
          external_reference: string
          id: string
          last_error: string | null
          lease_until: string | null
          next_retry_at: string
          payer_cpf: string
          pix_copy_paste: string | null
          processed_at: string | null
          retry_until: string
          snapshot: NonNullable<Json>
          status: string
          tx_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          attempts?: number
          created_at?: string
          external_reference: string
          id?: string
          last_error?: string | null
          lease_until?: string | null
          next_retry_at?: string
          payer_cpf: string
          pix_copy_paste?: string | null
          processed_at?: string | null
          retry_until?: string
          snapshot: NonNullable<Json>
          status?: string
          tx_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          attempts?: number
          created_at?: string
          external_reference?: string
          id?: string
          last_error?: string | null
          lease_until?: string | null
          next_retry_at?: string
          payer_cpf?: string
          pix_copy_paste?: string | null
          processed_at?: string | null
          retry_until?: string
          snapshot?: NonNullable<Json>
          status?: string
          tx_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      cajupay_recovery_tickets: {
        Row: {
          created_at: string
          expires_at: string
          id: string
          updated_at: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at?: string
          id?: string
          updated_at?: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          expires_at?: string
          id?: string
          updated_at?: string
          used_at?: string | null
        }
        Relationships: []
      }
      cajupay_webhook_events: {
        Row: {
          event_id: string
          event_type: string
          payment_id: string | null
          received_at: string
        }
        ComputedFields: never
        Insert: {
          event_id: string
          event_type: string
          payment_id?: string | null
          received_at?: string
        }
        Update: {
          event_id?: string
          event_type?: string
          payment_id?: string | null
          received_at?: string
        }
        Relationships: []
      }
      contract_acceptances: {
        Row: {
          accepted_at_client: string | null
          browser: string | null
          content_hash: string
          contract_type: string
          contract_version_id: string
          cpf: string | null
          created_at: string
          declaration_text: string
          device: string | null
          email: string | null
          extra: Json | null
          full_name: string | null
          id: string
          ip_address: unknown
          origin: string
          os: string | null
          partner_contract_id: string | null
          payment_reference: string | null
          phone: string | null
          plan_name: string | null
          plan_value: number | null
          route: string | null
          server_timestamp: string
          user_agent: string | null
          user_id: string
          version_label: string
        }
        ComputedFields: never
        Insert: {
          accepted_at_client?: string | null
          browser?: string | null
          content_hash: string
          contract_type: string
          contract_version_id: string
          cpf?: string | null
          created_at?: string
          declaration_text: string
          device?: string | null
          email?: string | null
          extra?: Json | null
          full_name?: string | null
          id?: string
          ip_address?: unknown
          origin: string
          os?: string | null
          partner_contract_id?: string | null
          payment_reference?: string | null
          phone?: string | null
          plan_name?: string | null
          plan_value?: number | null
          route?: string | null
          server_timestamp?: string
          user_agent?: string | null
          user_id: string
          version_label: string
        }
        Update: {
          accepted_at_client?: string | null
          browser?: string | null
          content_hash?: string
          contract_type?: string
          contract_version_id?: string
          cpf?: string | null
          created_at?: string
          declaration_text?: string
          device?: string | null
          email?: string | null
          extra?: Json | null
          full_name?: string | null
          id?: string
          ip_address?: unknown
          origin?: string
          os?: string | null
          partner_contract_id?: string | null
          payment_reference?: string | null
          phone?: string | null
          plan_name?: string | null
          plan_value?: number | null
          route?: string | null
          server_timestamp?: string
          user_agent?: string | null
          user_id?: string
          version_label?: string
        }
        Relationships: [
          {
            foreignKeyName: "contract_acceptances_contract_version_id_fkey"
            columns: ["contract_version_id"]
            isOneToOne: false
            referencedRelation: "contract_versions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contract_acceptances_partner_contract_id_fkey"
            columns: ["partner_contract_id"]
            isOneToOne: false
            referencedRelation: "partner_contracts"
            referencedColumns: ["id"]
          },
        ]
      }
      contract_balance_anomalies: {
        Row: {
          contract_id: string
          credited: number
          deficit: number
          detected_at: string
          reserved: number
          withdrawn: number
        }
        ComputedFields: never
        Insert: {
          contract_id: string
          credited: number
          deficit: number
          detected_at?: string
          reserved: number
          withdrawn: number
        }
        Update: {
          contract_id?: string
          credited?: number
          deficit?: number
          detected_at?: string
          reserved?: number
          withdrawn?: number
        }
        Relationships: [
          {
            foreignKeyName: "contract_balance_anomalies_contract_id_fkey"
            columns: ["contract_id"]
            isOneToOne: true
            referencedRelation: "partner_contracts"
            referencedColumns: ["id"]
          },
        ]
      }
      contract_evidence_access_log: {
        Row: {
          acceptance_id: string | null
          accessed_at: string
          action: string
          admin_user_id: string
          extra: Json | null
          id: string
          ip_address: unknown
          partner_contract_id: string | null
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          acceptance_id?: string | null
          accessed_at?: string
          action: string
          admin_user_id: string
          extra?: Json | null
          id?: string
          ip_address?: unknown
          partner_contract_id?: string | null
          user_agent?: string | null
        }
        Update: {
          acceptance_id?: string | null
          accessed_at?: string
          action?: string
          admin_user_id?: string
          extra?: Json | null
          id?: string
          ip_address?: unknown
          partner_contract_id?: string | null
          user_agent?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "contract_evidence_access_log_acceptance_id_fkey"
            columns: ["acceptance_id"]
            isOneToOne: false
            referencedRelation: "contract_acceptances"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contract_evidence_access_log_partner_contract_id_fkey"
            columns: ["partner_contract_id"]
            isOneToOne: false
            referencedRelation: "partner_contracts"
            referencedColumns: ["id"]
          },
        ]
      }
      contract_versions: {
        Row: {
          content: string
          content_hash: string
          content_html: string | null
          contract_type: string
          created_at: string
          created_by: string | null
          effective_from: string
          id: string
          is_active: boolean
          title: string
          version: string
        }
        ComputedFields: never
        Insert: {
          content: string
          content_hash: string
          content_html?: string | null
          contract_type: string
          created_at?: string
          created_by?: string | null
          effective_from?: string
          id?: string
          is_active?: boolean
          title: string
          version: string
        }
        Update: {
          content?: string
          content_hash?: string
          content_html?: string | null
          contract_type?: string
          created_at?: string
          created_by?: string | null
          effective_from?: string
          id?: string
          is_active?: boolean
          title?: string
          version?: string
        }
        Relationships: []
      }
      daily_revenue_config: {
        Row: {
          calculation_base: string
          configured_by: string | null
          created_at: string
          date: string
          description: string | null
          id: string
          percentage: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          calculation_base?: string
          configured_by?: string | null
          created_at?: string
          date: string
          description?: string | null
          id?: string
          percentage?: number
          updated_at?: string
        }
        Update: {
          calculation_base?: string
          configured_by?: string | null
          created_at?: string
          date?: string
          description?: string | null
          id?: string
          percentage?: number
          updated_at?: string
        }
        Relationships: []
      }
      email_logs: {
        Row: {
          created_at: string
          email_provider_id: string | null
          email_type: string
          error_message: string | null
          id: string
          recipient_email: string
          recipient_user_id: string | null
          status: string
          subject: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email_provider_id?: string | null
          email_type: string
          error_message?: string | null
          id?: string
          recipient_email: string
          recipient_user_id?: string | null
          status?: string
          subject: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          email_provider_id?: string | null
          email_type?: string
          error_message?: string | null
          id?: string
          recipient_email?: string
          recipient_user_id?: string | null
          status?: string
          subject?: string
          updated_at?: string
        }
        Relationships: []
      }
      expansion_admin_audit: {
        Row: {
          action: string
          admin_id: string | null
          after_value: Json | null
          before_value: Json | null
          created_at: string
          id: string
          metadata: NonNullable<Json>
          reason: string | null
          target_id: string | null
          target_type: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          admin_id?: string | null
          after_value?: Json | null
          before_value?: Json | null
          created_at?: string
          id?: string
          metadata?: NonNullable<Json>
          reason?: string | null
          target_id?: string | null
          target_type?: string | null
        }
        Update: {
          action?: string
          admin_id?: string | null
          after_value?: Json | null
          before_value?: Json | null
          created_at?: string
          id?: string
          metadata?: NonNullable<Json>
          reason?: string | null
          target_id?: string | null
          target_type?: string | null
        }
        Relationships: []
      }
      expansion_bonus_lines: {
        Row: {
          adjustments: number
          cap_applied: number
          created_at: string
          eligible_points: number
          factor_applied: number
          final_value: number
          gross_value: number
          id: string
          meta: NonNullable<Json>
          paid_at: string | null
          payout_ref: string | null
          period_end: string
          period_start: string
          qualified_teams_count: number
          rank_used: string | null
          snapshot_id: string | null
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          adjustments?: number
          cap_applied?: number
          created_at?: string
          eligible_points?: number
          factor_applied?: number
          final_value?: number
          gross_value?: number
          id?: string
          meta?: NonNullable<Json>
          paid_at?: string | null
          payout_ref?: string | null
          period_end: string
          period_start: string
          qualified_teams_count?: number
          rank_used?: string | null
          snapshot_id?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          adjustments?: number
          cap_applied?: number
          created_at?: string
          eligible_points?: number
          factor_applied?: number
          final_value?: number
          gross_value?: number
          id?: string
          meta?: NonNullable<Json>
          paid_at?: string | null
          payout_ref?: string | null
          period_end?: string
          period_start?: string
          qualified_teams_count?: number
          rank_used?: string | null
          snapshot_id?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "expansion_bonus_lines_snapshot_id_fkey"
            columns: ["snapshot_id"]
            isOneToOne: false
            referencedRelation: "expansion_period_snapshots"
            referencedColumns: ["id"]
          },
        ]
      }
      expansion_career_config: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          max_team_concentration_pct: number
          min_active_partners_per_team: number
          min_organizational_points: number
          min_qualified_team_points: number
          min_qualified_teams: number
          rank_key: string
          rank_label: string
          required_leaders: NonNullable<Json>
          reward_notes: string | null
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          max_team_concentration_pct?: number
          min_active_partners_per_team?: number
          min_organizational_points?: number
          min_qualified_team_points?: number
          min_qualified_teams?: number
          rank_key: string
          rank_label: string
          required_leaders?: NonNullable<Json>
          reward_notes?: string | null
          sort_order: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          max_team_concentration_pct?: number
          min_active_partners_per_team?: number
          min_organizational_points?: number
          min_qualified_team_points?: number
          min_qualified_teams?: number
          rank_key?: string
          rank_label?: string
          required_leaders?: NonNullable<Json>
          reward_notes?: string | null
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      expansion_career_config_versions: {
        Row: {
          cancellation_reason: string | null
          cancelled_at: string | null
          cancelled_by: string | null
          change_reason: string
          config_data: NonNullable<Json>
          config_hash: string
          created_at: string | null
          created_by: string | null
          dry_run_impact_snapshot: Json | null
          effective_from: string
          id: string
          published_at: string | null
          published_by: string | null
          status: Database["public"]["Enums"]["expansion_config_status"]
          version_number: number
        }
        ComputedFields: never
        Insert: {
          cancellation_reason?: string | null
          cancelled_at?: string | null
          cancelled_by?: string | null
          change_reason: string
          config_data: NonNullable<Json>
          config_hash: string
          created_at?: string | null
          created_by?: string | null
          dry_run_impact_snapshot?: Json | null
          effective_from: string
          id?: string
          published_at?: string | null
          published_by?: string | null
          status?: Database["public"]["Enums"]["expansion_config_status"]
          version_number: number
        }
        Update: {
          cancellation_reason?: string | null
          cancelled_at?: string | null
          cancelled_by?: string | null
          change_reason?: string
          config_data?: NonNullable<Json>
          config_hash?: string
          created_at?: string | null
          created_by?: string | null
          dry_run_impact_snapshot?: Json | null
          effective_from?: string
          id?: string
          published_at?: string | null
          published_by?: string | null
          status?: Database["public"]["Enums"]["expansion_config_status"]
          version_number?: number
        }
        Relationships: []
      }
      expansion_close_runs: {
        Row: {
          admin_id: string | null
          already_closed_count: number
          closed_count: number
          created_at: string
          details: NonNullable<Json>
          eligible_count: number
          error_count: number
          error_message: string | null
          finished_at: string | null
          id: string
          no_volume_count: number
          origin: string
          period_end: string | null
          period_start: string | null
          processed_count: number
          reason: string | null
          started_at: string
          status: string
        }
        ComputedFields: never
        Insert: {
          admin_id?: string | null
          already_closed_count?: number
          closed_count?: number
          created_at?: string
          details?: NonNullable<Json>
          eligible_count?: number
          error_count?: number
          error_message?: string | null
          finished_at?: string | null
          id?: string
          no_volume_count?: number
          origin?: string
          period_end?: string | null
          period_start?: string | null
          processed_count?: number
          reason?: string | null
          started_at?: string
          status?: string
        }
        Update: {
          admin_id?: string | null
          already_closed_count?: number
          closed_count?: number
          created_at?: string
          details?: NonNullable<Json>
          eligible_count?: number
          error_count?: number
          error_message?: string | null
          finished_at?: string | null
          id?: string
          no_volume_count?: number
          origin?: string
          period_end?: string | null
          period_start?: string | null
          processed_count?: number
          reason?: string | null
          started_at?: string
          status?: string
        }
        Relationships: []
      }
      expansion_communications: {
        Row: {
          audience: string
          created_at: string
          created_by: string | null
          id: string
          link: string | null
          message: string
          recipients_count: number
          title: string
        }
        ComputedFields: never
        Insert: {
          audience?: string
          created_at?: string
          created_by?: string | null
          id?: string
          link?: string | null
          message: string
          recipients_count?: number
          title: string
        }
        Update: {
          audience?: string
          created_at?: string
          created_by?: string | null
          id?: string
          link?: string | null
          message?: string
          recipients_count?: number
          title?: string
        }
        Relationships: []
      }
      expansion_orchestration_runs: {
        Row: {
          career_dry_run_status: string
          career_official_status: string
          career_run_id: string | null
          close_run_id: string | null
          close_status: string
          created_at: string
          current_stage: string | null
          error_summary: string | null
          final_audit_status: string
          financial_audit_status: string
          finished_at: string | null
          id: string
          metadata: NonNullable<Json>
          next_retry_at: string | null
          notification_status: string
          orchestration_reference: string
          period_end: string
          period_start: string
          release_status: string
          retry_count: number
          stages: NonNullable<Json>
          started_at: string
          status: string
          summary: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          career_dry_run_status?: string
          career_official_status?: string
          career_run_id?: string | null
          close_run_id?: string | null
          close_status?: string
          created_at?: string
          current_stage?: string | null
          error_summary?: string | null
          final_audit_status?: string
          financial_audit_status?: string
          finished_at?: string | null
          id?: string
          metadata?: NonNullable<Json>
          next_retry_at?: string | null
          notification_status?: string
          orchestration_reference: string
          period_end: string
          period_start: string
          release_status?: string
          retry_count?: number
          stages?: NonNullable<Json>
          started_at?: string
          status?: string
          summary?: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          career_dry_run_status?: string
          career_official_status?: string
          career_run_id?: string | null
          close_run_id?: string | null
          close_status?: string
          created_at?: string
          current_stage?: string | null
          error_summary?: string | null
          final_audit_status?: string
          financial_audit_status?: string
          finished_at?: string | null
          id?: string
          metadata?: NonNullable<Json>
          next_retry_at?: string | null
          notification_status?: string
          orchestration_reference?: string
          period_end?: string
          period_start?: string
          release_status?: string
          retry_count?: number
          stages?: NonNullable<Json>
          started_at?: string
          status?: string
          summary?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: []
      }
      expansion_partner_ranks: {
        Row: {
          created_at: string
          current_rank: string
          current_rank_since: string | null
          highest_rank_at: string | null
          highest_rank_ever: string
          last_evaluated_at: string | null
          last_evaluation_reference: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          current_rank?: string
          current_rank_since?: string | null
          highest_rank_at?: string | null
          highest_rank_ever?: string
          last_evaluated_at?: string | null
          last_evaluation_reference?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          current_rank?: string
          current_rank_since?: string | null
          highest_rank_at?: string | null
          highest_rank_ever?: string
          last_evaluated_at?: string | null
          last_evaluation_reference?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      expansion_period_snapshots: {
        Row: {
          active_contract_id: string | null
          balances_after: NonNullable<Json>
          balances_before: NonNullable<Json>
          bonus_percent: number
          carryforward_points: number
          closed_at: string | null
          computation_meta: NonNullable<Json>
          concentration_pct: number
          created_at: string
          final_bonus: number
          id: string
          largest_team_points: number
          largest_team_user_id: string | null
          organizational_points: number
          other_teams_points: number
          payable_vqe_points: number
          payout_reference: string | null
          period_end: string
          period_start: string
          personal_points: number
          plan_name: string | null
          points_by_team: NonNullable<Json>
          qualified_teams_count: number
          rank_achieved: string | null
          rank_qualified: string | null
          released_at: string | null
          run_id: string | null
          simulated_bonus_value: number
          status_official: string
          total_points_consumed: number
          user_id: string
          vqe_points: number
          weekly_cap: number
          weekly_cap_value: number
        }
        ComputedFields: never
        Insert: {
          active_contract_id?: string | null
          balances_after?: NonNullable<Json>
          balances_before?: NonNullable<Json>
          bonus_percent?: number
          carryforward_points?: number
          closed_at?: string | null
          computation_meta?: NonNullable<Json>
          concentration_pct?: number
          created_at?: string
          final_bonus?: number
          id?: string
          largest_team_points?: number
          largest_team_user_id?: string | null
          organizational_points?: number
          other_teams_points?: number
          payable_vqe_points?: number
          payout_reference?: string | null
          period_end: string
          period_start: string
          personal_points?: number
          plan_name?: string | null
          points_by_team?: NonNullable<Json>
          qualified_teams_count?: number
          rank_achieved?: string | null
          rank_qualified?: string | null
          released_at?: string | null
          run_id?: string | null
          simulated_bonus_value?: number
          status_official?: string
          total_points_consumed?: number
          user_id: string
          vqe_points?: number
          weekly_cap?: number
          weekly_cap_value?: number
        }
        Update: {
          active_contract_id?: string | null
          balances_after?: NonNullable<Json>
          balances_before?: NonNullable<Json>
          bonus_percent?: number
          carryforward_points?: number
          closed_at?: string | null
          computation_meta?: NonNullable<Json>
          concentration_pct?: number
          created_at?: string
          final_bonus?: number
          id?: string
          largest_team_points?: number
          largest_team_user_id?: string | null
          organizational_points?: number
          other_teams_points?: number
          payable_vqe_points?: number
          payout_reference?: string | null
          period_end?: string
          period_start?: string
          personal_points?: number
          plan_name?: string | null
          points_by_team?: NonNullable<Json>
          qualified_teams_count?: number
          rank_achieved?: string | null
          rank_qualified?: string | null
          released_at?: string | null
          run_id?: string | null
          simulated_bonus_value?: number
          status_official?: string
          total_points_consumed?: number
          user_id?: string
          vqe_points?: number
          weekly_cap?: number
          weekly_cap_value?: number
        }
        Relationships: []
      }
      expansion_points_ledger: {
        Row: {
          admin_id: string | null
          contract_id: string | null
          created_at: string
          id: string
          metadata: NonNullable<Json>
          plan_name: string | null
          points: number
          reason: string | null
          reverses_id: string | null
          source: string
          source_ref: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          admin_id?: string | null
          contract_id?: string | null
          created_at?: string
          id?: string
          metadata?: NonNullable<Json>
          plan_name?: string | null
          points: number
          reason?: string | null
          reverses_id?: string | null
          source: string
          source_ref: string
          status?: string
          user_id: string
        }
        Update: {
          admin_id?: string | null
          contract_id?: string | null
          created_at?: string
          id?: string
          metadata?: NonNullable<Json>
          plan_name?: string | null
          points?: number
          reason?: string | null
          reverses_id?: string | null
          source?: string
          source_ref?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "expansion_points_ledger_contract_id_fkey"
            columns: ["contract_id"]
            isOneToOne: false
            referencedRelation: "partner_contracts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expansion_points_ledger_reverses_id_fkey"
            columns: ["reverses_id"]
            isOneToOne: false
            referencedRelation: "expansion_career_ledger_events"
            referencedColumns: ["ledger_id"]
          },
          {
            foreignKeyName: "expansion_points_ledger_reverses_id_fkey"
            columns: ["reverses_id"]
            isOneToOne: false
            referencedRelation: "expansion_points_ledger"
            referencedColumns: ["id"]
          },
        ]
      }
      expansion_rank_evaluations: {
        Row: {
          config_snapshot: NonNullable<Json>
          created_at: string
          distinct_leader_teams: number
          eligible_leaders: number
          evaluated_as_of: string | null
          evaluated_at: string
          evaluated_by: string | null
          evaluated_rank: string
          evaluation_reference: string
          gross_career_points: number
          highest_rank_after: string
          highest_rank_before: string
          id: string
          largest_team_share_percent: number
          net_career_points: number
          previous_rank: string
          qualified_rank_points: number
          qualified_teams: number
          requirements_met: boolean
          requirements_pending: NonNullable<Json>
          reversed_career_points: number
          run_id: string | null
          source_id: string | null
          source_type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          config_snapshot?: NonNullable<Json>
          created_at?: string
          distinct_leader_teams?: number
          eligible_leaders?: number
          evaluated_as_of?: string | null
          evaluated_at?: string
          evaluated_by?: string | null
          evaluated_rank?: string
          evaluation_reference: string
          gross_career_points?: number
          highest_rank_after?: string
          highest_rank_before?: string
          id?: string
          largest_team_share_percent?: number
          net_career_points?: number
          previous_rank?: string
          qualified_rank_points?: number
          qualified_teams?: number
          requirements_met?: boolean
          requirements_pending?: NonNullable<Json>
          reversed_career_points?: number
          run_id?: string | null
          source_id?: string | null
          source_type?: string
          user_id: string
        }
        Update: {
          config_snapshot?: NonNullable<Json>
          created_at?: string
          distinct_leader_teams?: number
          eligible_leaders?: number
          evaluated_as_of?: string | null
          evaluated_at?: string
          evaluated_by?: string | null
          evaluated_rank?: string
          evaluation_reference?: string
          gross_career_points?: number
          highest_rank_after?: string
          highest_rank_before?: string
          id?: string
          largest_team_share_percent?: number
          net_career_points?: number
          previous_rank?: string
          qualified_rank_points?: number
          qualified_teams?: number
          requirements_met?: boolean
          requirements_pending?: NonNullable<Json>
          reversed_career_points?: number
          run_id?: string | null
          source_id?: string | null
          source_type?: string
          user_id?: string
        }
        Relationships: []
      }
      expansion_rank_runs: {
        Row: {
          config_snapshot: NonNullable<Json>
          created_at: string
          downgraded_partners: number
          error_summary: string | null
          evaluated_as_of: string
          evaluated_partners: number
          failed_partners: number
          finished_at: string | null
          id: string
          metadata: NonNullable<Json>
          mode: string
          pass_count: number
          period_end: string | null
          period_start: string | null
          promoted_partners: number
          run_reference: string
          run_type: string
          started_at: string
          status: string
          total_partners: number
          triggered_by: string | null
          unchanged_partners: number
        }
        ComputedFields: never
        Insert: {
          config_snapshot?: NonNullable<Json>
          created_at?: string
          downgraded_partners?: number
          error_summary?: string | null
          evaluated_as_of: string
          evaluated_partners?: number
          failed_partners?: number
          finished_at?: string | null
          id?: string
          metadata?: NonNullable<Json>
          mode?: string
          pass_count?: number
          period_end?: string | null
          period_start?: string | null
          promoted_partners?: number
          run_reference: string
          run_type?: string
          started_at?: string
          status?: string
          total_partners?: number
          triggered_by?: string | null
          unchanged_partners?: number
        }
        Update: {
          config_snapshot?: NonNullable<Json>
          created_at?: string
          downgraded_partners?: number
          error_summary?: string | null
          evaluated_as_of?: string
          evaluated_partners?: number
          failed_partners?: number
          finished_at?: string | null
          id?: string
          metadata?: NonNullable<Json>
          mode?: string
          pass_count?: number
          period_end?: string | null
          period_start?: string | null
          promoted_partners?: number
          run_reference?: string
          run_type?: string
          started_at?: string
          status?: string
          total_partners?: number
          triggered_by?: string | null
          unchanged_partners?: number
        }
        Relationships: []
      }
      expansion_team_consumptions: {
        Row: {
          balance_after: number
          created_at: string
          id: string
          period_end: string
          period_start: string
          points_available: number
          points_consumed: number
          role: string
          snapshot_id: string
          team_root_user_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          balance_after?: number
          created_at?: string
          id?: string
          period_end: string
          period_start: string
          points_available?: number
          points_consumed?: number
          role: string
          snapshot_id: string
          team_root_user_id: string
          user_id: string
        }
        Update: {
          balance_after?: number
          created_at?: string
          id?: string
          period_end?: string
          period_start?: string
          points_available?: number
          points_consumed?: number
          role?: string
          snapshot_id?: string
          team_root_user_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "expansion_team_consumptions_snapshot_id_fkey"
            columns: ["snapshot_id"]
            isOneToOne: false
            referencedRelation: "expansion_period_snapshots"
            referencedColumns: ["id"]
          },
        ]
      }
      expansion_team_memberships: {
        Row: {
          ancestor_user_id: string
          created_at: string
          depth: number
          descendant_contract_id: string | null
          descendant_user_id: string
          effective_from: string
          effective_to: string | null
          id: string
          team_root_user_id: string
        }
        ComputedFields: never
        Insert: {
          ancestor_user_id: string
          created_at?: string
          depth: number
          descendant_contract_id?: string | null
          descendant_user_id: string
          effective_from?: string
          effective_to?: string | null
          id?: string
          team_root_user_id: string
        }
        Update: {
          ancestor_user_id?: string
          created_at?: string
          depth?: number
          descendant_contract_id?: string | null
          descendant_user_id?: string
          effective_from?: string
          effective_to?: string | null
          id?: string
          team_root_user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "expansion_team_memberships_descendant_contract_id_fkey"
            columns: ["descendant_contract_id"]
            isOneToOne: false
            referencedRelation: "partner_contracts"
            referencedColumns: ["id"]
          },
        ]
      }
      fast_start_achievements: {
        Row: {
          achieved_at: string
          created_at: string
          extra_percentage_applied: number
          id: string
          partner_contract_id: string
          processed: boolean
          referrals_count: number
          tier_id: string
          total_extra_bonus: number
        }
        ComputedFields: never
        Insert: {
          achieved_at?: string
          created_at?: string
          extra_percentage_applied: number
          id?: string
          partner_contract_id: string
          processed?: boolean
          referrals_count: number
          tier_id: string
          total_extra_bonus?: number
        }
        Update: {
          achieved_at?: string
          created_at?: string
          extra_percentage_applied?: number
          id?: string
          partner_contract_id?: string
          processed?: boolean
          referrals_count?: number
          tier_id?: string
          total_extra_bonus?: number
        }
        Relationships: [
          {
            foreignKeyName: "fast_start_achievements_partner_contract_id_fkey"
            columns: ["partner_contract_id"]
            isOneToOne: false
            referencedRelation: "partner_contracts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fast_start_achievements_tier_id_fkey"
            columns: ["tier_id"]
            isOneToOne: false
            referencedRelation: "fast_start_tiers"
            referencedColumns: ["id"]
          },
        ]
      }
      fast_start_tiers: {
        Row: {
          created_at: string
          extra_percentage: number
          id: string
          is_active: boolean
          name: string
          required_referrals: number
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          extra_percentage: number
          id?: string
          is_active?: boolean
          name: string
          required_referrals: number
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          extra_percentage?: number
          id?: string
          is_active?: boolean
          name?: string
          required_referrals?: number
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      fury_vault_config: {
        Row: {
          accumulation_interval: number
          accumulation_type: string
          accumulation_value: number
          created_at: string
          default_initial_value: number
          distribution_mode: string
          fury_mode_enabled: boolean
          fury_mode_multiplier: number
          fury_mode_seconds: number
          hybrid_raffle_percentage: number
          hybrid_top_percentage: number
          id: string
          is_active: boolean
          max_cap_absolute: number
          max_cap_type: string
          max_cap_value: number
          max_monthly_withdrawal_pct: number
          min_bids_to_qualify: number
          min_withdrawal_amount: number
          processing_days: number
          recency_seconds: number
          require_verified_account: boolean
          updated_at: string
          withdrawal_cooldown_days: number
        }
        ComputedFields: never
        Insert: {
          accumulation_interval?: number
          accumulation_type?: string
          accumulation_value?: number
          created_at?: string
          default_initial_value?: number
          distribution_mode?: string
          fury_mode_enabled?: boolean
          fury_mode_multiplier?: number
          fury_mode_seconds?: number
          hybrid_raffle_percentage?: number
          hybrid_top_percentage?: number
          id?: string
          is_active?: boolean
          max_cap_absolute?: number
          max_cap_type?: string
          max_cap_value?: number
          max_monthly_withdrawal_pct?: number
          min_bids_to_qualify?: number
          min_withdrawal_amount?: number
          processing_days?: number
          recency_seconds?: number
          require_verified_account?: boolean
          updated_at?: string
          withdrawal_cooldown_days?: number
        }
        Update: {
          accumulation_interval?: number
          accumulation_type?: string
          accumulation_value?: number
          created_at?: string
          default_initial_value?: number
          distribution_mode?: string
          fury_mode_enabled?: boolean
          fury_mode_multiplier?: number
          fury_mode_seconds?: number
          hybrid_raffle_percentage?: number
          hybrid_top_percentage?: number
          id?: string
          is_active?: boolean
          max_cap_absolute?: number
          max_cap_type?: string
          max_cap_value?: number
          max_monthly_withdrawal_pct?: number
          min_bids_to_qualify?: number
          min_withdrawal_amount?: number
          processing_days?: number
          recency_seconds?: number
          require_verified_account?: boolean
          updated_at?: string
          withdrawal_cooldown_days?: number
        }
        Relationships: []
      }
      fury_vault_instances: {
        Row: {
          auction_id: string
          config_snapshot: Json | null
          created_at: string
          current_value: number
          distributed_at: string | null
          fury_mode_active: boolean
          id: string
          initial_value: number
          last_increment_at_bid: number
          max_cap: number
          qualified_count: number
          raffle_winner_amount: number
          raffle_winner_user_id: string | null
          status: string
          top_bidder_amount: number
          top_bidder_user_id: string | null
          total_increments: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auction_id: string
          config_snapshot?: Json | null
          created_at?: string
          current_value?: number
          distributed_at?: string | null
          fury_mode_active?: boolean
          id?: string
          initial_value?: number
          last_increment_at_bid?: number
          max_cap?: number
          qualified_count?: number
          raffle_winner_amount?: number
          raffle_winner_user_id?: string | null
          status?: string
          top_bidder_amount?: number
          top_bidder_user_id?: string | null
          total_increments?: number
          updated_at?: string
        }
        Update: {
          auction_id?: string
          config_snapshot?: Json | null
          created_at?: string
          current_value?: number
          distributed_at?: string | null
          fury_mode_active?: boolean
          id?: string
          initial_value?: number
          last_increment_at_bid?: number
          max_cap?: number
          qualified_count?: number
          raffle_winner_amount?: number
          raffle_winner_user_id?: string | null
          status?: string
          top_bidder_amount?: number
          top_bidder_user_id?: string | null
          total_increments?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "fury_vault_instances_auction_id_fkey"
            columns: ["auction_id"]
            isOneToOne: true
            referencedRelation: "auctions"
            referencedColumns: ["id"]
          },
        ]
      }
      fury_vault_logs: {
        Row: {
          amount: number
          bid_number: number | null
          created_at: string
          details: Json | null
          event_type: string
          id: string
          vault_instance_id: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          bid_number?: number | null
          created_at?: string
          details?: Json | null
          event_type: string
          id?: string
          vault_instance_id: string
        }
        Update: {
          amount?: number
          bid_number?: number | null
          created_at?: string
          details?: Json | null
          event_type?: string
          id?: string
          vault_instance_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fury_vault_logs_vault_instance_id_fkey"
            columns: ["vault_instance_id"]
            isOneToOne: false
            referencedRelation: "fury_vault_instances"
            referencedColumns: ["id"]
          },
        ]
      }
      fury_vault_qualifications: {
        Row: {
          created_at: string
          id: string
          is_qualified: boolean
          last_bid_at: string | null
          total_bids_in_auction: number
          updated_at: string
          user_id: string
          vault_instance_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_qualified?: boolean
          last_bid_at?: string | null
          total_bids_in_auction?: number
          updated_at?: string
          user_id: string
          vault_instance_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_qualified?: boolean
          last_bid_at?: string | null
          total_bids_in_auction?: number
          updated_at?: string
          user_id?: string
          vault_instance_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fury_vault_qualifications_vault_instance_id_fkey"
            columns: ["vault_instance_id"]
            isOneToOne: false
            referencedRelation: "fury_vault_instances"
            referencedColumns: ["id"]
          },
        ]
      }
      fury_vault_withdrawals: {
        Row: {
          amount: number
          created_at: string
          id: string
          processed_at: string | null
          source_vault_id: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          id?: string
          processed_at?: string | null
          source_vault_id: string
          status?: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          processed_at?: string | null
          source_vault_id?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fury_vault_withdrawals_source_vault_id_fkey"
            columns: ["source_vault_id"]
            isOneToOne: false
            referencedRelation: "fury_vault_instances"
            referencedColumns: ["id"]
          },
        ]
      }
      incident_20261217_admin_audit_log: {
        Row: {
          action_type: string | null
          admin_name: string | null
          admin_user_id: string | null
          archived_at: string | null
          created_at: string | null
          description: string | null
          id: string | null
          new_values: Json | null
          old_values: Json | null
          target_id: string | null
          target_type: string | null
        }
        ComputedFields: never
        Insert: {
          action_type?: string | null
          admin_name?: string | null
          admin_user_id?: string | null
          archived_at?: string | null
          created_at?: string | null
          description?: string | null
          id?: string | null
          new_values?: Json | null
          old_values?: Json | null
          target_id?: string | null
          target_type?: string | null
        }
        Update: {
          action_type?: string | null
          admin_name?: string | null
          admin_user_id?: string | null
          archived_at?: string | null
          created_at?: string | null
          description?: string | null
          id?: string | null
          new_values?: Json | null
          old_values?: Json | null
          target_id?: string | null
          target_type?: string | null
        }
        Relationships: []
      }
      incident_20261217_auth_audit: {
        Row: {
          archived_at: string | null
          created_at: string | null
          id: string | null
          ip_address: string | null
          payload: Json | null
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          created_at?: string | null
          id?: string | null
          ip_address?: string | null
          payload?: Json | null
        }
        Update: {
          archived_at?: string | null
          created_at?: string | null
          id?: string | null
          ip_address?: string | null
          payload?: Json | null
        }
        Relationships: []
      }
      incident_20261217_auth_sessions: {
        Row: {
          archived_at: string | null
          created_at: string | null
          id: string | null
          ip: unknown
          not_after: string | null
          refreshed_at: string | null
          updated_at: string | null
          user_agent: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          created_at?: string | null
          id?: string | null
          ip?: unknown
          not_after?: string | null
          refreshed_at?: string | null
          updated_at?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          archived_at?: string | null
          created_at?: string | null
          id?: string | null
          ip?: unknown
          not_after?: string | null
          refreshed_at?: string | null
          updated_at?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      incident_20261217_bid_lots: {
        Row: {
          archived_at: string | null
          bid_purchase_id: string | null
          created_at: string | null
          credited_via_canonical_rpc: boolean | null
          eligible_for_points: boolean | null
          expired_amount: number | null
          expires_at: string | null
          external_payment_id: string | null
          gateway_account_id: string | null
          gateway_event_id: string | null
          gateway_payload_hash: string | null
          id: string | null
          idempotency_key: string | null
          initial_amount: number | null
          lot_status: string | null
          notified_1d_at: string | null
          notified_7d_at: string | null
          payment_confirmed_at: string | null
          payment_created_at: string | null
          payment_eligible_for_points: boolean | null
          payment_environment: string | null
          payment_gateway: string | null
          processed_at: string | null
          purchased_at: string | null
          remaining_amount: number | null
          source: string | null
          source_ref: string | null
          updated_at: string | null
          user_id: string | null
          webhook_received_at: string | null
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          bid_purchase_id?: string | null
          created_at?: string | null
          credited_via_canonical_rpc?: boolean | null
          eligible_for_points?: boolean | null
          expired_amount?: number | null
          expires_at?: string | null
          external_payment_id?: string | null
          gateway_account_id?: string | null
          gateway_event_id?: string | null
          gateway_payload_hash?: string | null
          id?: string | null
          idempotency_key?: string | null
          initial_amount?: number | null
          lot_status?: string | null
          notified_1d_at?: string | null
          notified_7d_at?: string | null
          payment_confirmed_at?: string | null
          payment_created_at?: string | null
          payment_eligible_for_points?: boolean | null
          payment_environment?: string | null
          payment_gateway?: string | null
          processed_at?: string | null
          purchased_at?: string | null
          remaining_amount?: number | null
          source?: string | null
          source_ref?: string | null
          updated_at?: string | null
          user_id?: string | null
          webhook_received_at?: string | null
        }
        Update: {
          archived_at?: string | null
          bid_purchase_id?: string | null
          created_at?: string | null
          credited_via_canonical_rpc?: boolean | null
          eligible_for_points?: boolean | null
          expired_amount?: number | null
          expires_at?: string | null
          external_payment_id?: string | null
          gateway_account_id?: string | null
          gateway_event_id?: string | null
          gateway_payload_hash?: string | null
          id?: string | null
          idempotency_key?: string | null
          initial_amount?: number | null
          lot_status?: string | null
          notified_1d_at?: string | null
          notified_7d_at?: string | null
          payment_confirmed_at?: string | null
          payment_created_at?: string | null
          payment_eligible_for_points?: boolean | null
          payment_environment?: string | null
          payment_gateway?: string | null
          processed_at?: string | null
          purchased_at?: string | null
          remaining_amount?: number | null
          source?: string | null
          source_ref?: string | null
          updated_at?: string | null
          user_id?: string | null
          webhook_received_at?: string | null
        }
        Relationships: []
      }
      incident_20261217_bid_purchases: {
        Row: {
          amount_paid: number | null
          archived_at: string | null
          bids_purchased: number | null
          canonical_lot_id: string | null
          created_at: string | null
          credited_via_canonical_rpc: boolean | null
          external_reference: string | null
          gateway_account_id: string | null
          gateway_event_id: string | null
          gateway_payload_hash: string | null
          id: string | null
          package_id: string | null
          payment_confirmed_at: string | null
          payment_created_at: string | null
          payment_environment: string | null
          payment_id: string | null
          payment_status: string | null
          processed_at: string | null
          user_id: string | null
          webhook_received_at: string | null
        }
        ComputedFields: never
        Insert: {
          amount_paid?: number | null
          archived_at?: string | null
          bids_purchased?: number | null
          canonical_lot_id?: string | null
          created_at?: string | null
          credited_via_canonical_rpc?: boolean | null
          external_reference?: string | null
          gateway_account_id?: string | null
          gateway_event_id?: string | null
          gateway_payload_hash?: string | null
          id?: string | null
          package_id?: string | null
          payment_confirmed_at?: string | null
          payment_created_at?: string | null
          payment_environment?: string | null
          payment_id?: string | null
          payment_status?: string | null
          processed_at?: string | null
          user_id?: string | null
          webhook_received_at?: string | null
        }
        Update: {
          amount_paid?: number | null
          archived_at?: string | null
          bids_purchased?: number | null
          canonical_lot_id?: string | null
          created_at?: string | null
          credited_via_canonical_rpc?: boolean | null
          external_reference?: string | null
          gateway_account_id?: string | null
          gateway_event_id?: string | null
          gateway_payload_hash?: string | null
          id?: string | null
          package_id?: string | null
          payment_confirmed_at?: string | null
          payment_created_at?: string | null
          payment_environment?: string | null
          payment_id?: string | null
          payment_status?: string | null
          processed_at?: string | null
          user_id?: string | null
          webhook_received_at?: string | null
        }
        Relationships: []
      }
      incident_20261217_impersonation_log: {
        Row: {
          admin_user_id: string | null
          archived_at: string | null
          ended_at: string | null
          id: string | null
          ip_address: string | null
          mode: string | null
          reason: string | null
          started_at: string | null
          target_email: string | null
          target_user_id: string | null
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          admin_user_id?: string | null
          archived_at?: string | null
          ended_at?: string | null
          id?: string | null
          ip_address?: string | null
          mode?: string | null
          reason?: string | null
          started_at?: string | null
          target_email?: string | null
          target_user_id?: string | null
          user_agent?: string | null
        }
        Update: {
          admin_user_id?: string | null
          archived_at?: string | null
          ended_at?: string | null
          id?: string | null
          ip_address?: string | null
          mode?: string | null
          reason?: string | null
          started_at?: string | null
          target_email?: string | null
          target_user_id?: string | null
          user_agent?: string | null
        }
        Relationships: []
      }
      incident_20261217_partner_contracts: {
        Row: {
          aporte_value: number | null
          archived_at: string | null
          available_balance: number | null
          bank_details: Json | null
          bonus_bids_received: number | null
          closed_at: string | null
          closed_reason: string | null
          cotas: number | null
          created_at: string | null
          financial_status: string | null
          financial_status_note: string | null
          financial_status_updated_at: string | null
          id: string | null
          is_demo: boolean | null
          network_bonus_balance: number | null
          network_bonus_total_received: number | null
          payment_id: string | null
          payment_status: string | null
          pix_key: string | null
          pix_key_type: string | null
          plan_name: string | null
          referral_code: string | null
          referred_by_user_id: string | null
          reserved_balance: number | null
          status: string | null
          total_cap: number | null
          total_received: number | null
          total_referral_points: number | null
          total_withdrawn: number | null
          updated_at: string | null
          user_id: string | null
          weekly_cap: number | null
        }
        ComputedFields: never
        Insert: {
          aporte_value?: number | null
          archived_at?: string | null
          available_balance?: number | null
          bank_details?: Json | null
          bonus_bids_received?: number | null
          closed_at?: string | null
          closed_reason?: string | null
          cotas?: number | null
          created_at?: string | null
          financial_status?: string | null
          financial_status_note?: string | null
          financial_status_updated_at?: string | null
          id?: string | null
          is_demo?: boolean | null
          network_bonus_balance?: number | null
          network_bonus_total_received?: number | null
          payment_id?: string | null
          payment_status?: string | null
          pix_key?: string | null
          pix_key_type?: string | null
          plan_name?: string | null
          referral_code?: string | null
          referred_by_user_id?: string | null
          reserved_balance?: number | null
          status?: string | null
          total_cap?: number | null
          total_received?: number | null
          total_referral_points?: number | null
          total_withdrawn?: number | null
          updated_at?: string | null
          user_id?: string | null
          weekly_cap?: number | null
        }
        Update: {
          aporte_value?: number | null
          archived_at?: string | null
          available_balance?: number | null
          bank_details?: Json | null
          bonus_bids_received?: number | null
          closed_at?: string | null
          closed_reason?: string | null
          cotas?: number | null
          created_at?: string | null
          financial_status?: string | null
          financial_status_note?: string | null
          financial_status_updated_at?: string | null
          id?: string | null
          is_demo?: boolean | null
          network_bonus_balance?: number | null
          network_bonus_total_received?: number | null
          payment_id?: string | null
          payment_status?: string | null
          pix_key?: string | null
          pix_key_type?: string | null
          plan_name?: string | null
          referral_code?: string | null
          referred_by_user_id?: string | null
          reserved_balance?: number | null
          status?: string | null
          total_cap?: number | null
          total_received?: number | null
          total_referral_points?: number | null
          total_withdrawn?: number | null
          updated_at?: string | null
          user_id?: string | null
          weekly_cap?: number | null
        }
        Relationships: []
      }
      incident_20261217_partner_payouts: {
        Row: {
          adjustment_amount: number | null
          amount: number | null
          archived_at: string | null
          calculated_amount: number | null
          created_at: string | null
          final_amount: number | null
          gross_amount: number | null
          id: string | null
          paid_at: string | null
          partner_contract_id: string | null
          payout_type: string | null
          period_end: string | null
          period_start: string | null
          referral_bonus_id: string | null
          source: string | null
          source_id: string | null
          source_ref: string | null
          source_type: string | null
          status: string | null
          total_cap_applied: boolean | null
          weekly_cap_applied: boolean | null
        }
        ComputedFields: never
        Insert: {
          adjustment_amount?: number | null
          amount?: number | null
          archived_at?: string | null
          calculated_amount?: number | null
          created_at?: string | null
          final_amount?: number | null
          gross_amount?: number | null
          id?: string | null
          paid_at?: string | null
          partner_contract_id?: string | null
          payout_type?: string | null
          period_end?: string | null
          period_start?: string | null
          referral_bonus_id?: string | null
          source?: string | null
          source_id?: string | null
          source_ref?: string | null
          source_type?: string | null
          status?: string | null
          total_cap_applied?: boolean | null
          weekly_cap_applied?: boolean | null
        }
        Update: {
          adjustment_amount?: number | null
          amount?: number | null
          archived_at?: string | null
          calculated_amount?: number | null
          created_at?: string | null
          final_amount?: number | null
          gross_amount?: number | null
          id?: string | null
          paid_at?: string | null
          partner_contract_id?: string | null
          payout_type?: string | null
          period_end?: string | null
          period_start?: string | null
          referral_bonus_id?: string | null
          source?: string | null
          source_id?: string | null
          source_ref?: string | null
          source_type?: string | null
          status?: string | null
          total_cap_applied?: boolean | null
          weekly_cap_applied?: boolean | null
        }
        Relationships: []
      }
      incident_20261217_partner_referral_bonuses: {
        Row: {
          aporte_value: number | null
          archived_at: string | null
          available_at: string | null
          bonus_percentage: number | null
          bonus_value: number | null
          cancellation_reason: string | null
          cancelled_at: string | null
          created_at: string | null
          id: string | null
          is_fast_start_bonus: boolean | null
          migrated_at: string | null
          migrated_to_network_wallet: boolean | null
          paid_at: string | null
          referral_level: number | null
          referred_contract_id: string | null
          referred_user_id: string | null
          referrer_contract_id: string | null
          source_event: string | null
          status: string | null
          suspended_expires_at: string | null
          wallet_transaction_id: string | null
        }
        ComputedFields: never
        Insert: {
          aporte_value?: number | null
          archived_at?: string | null
          available_at?: string | null
          bonus_percentage?: number | null
          bonus_value?: number | null
          cancellation_reason?: string | null
          cancelled_at?: string | null
          created_at?: string | null
          id?: string | null
          is_fast_start_bonus?: boolean | null
          migrated_at?: string | null
          migrated_to_network_wallet?: boolean | null
          paid_at?: string | null
          referral_level?: number | null
          referred_contract_id?: string | null
          referred_user_id?: string | null
          referrer_contract_id?: string | null
          source_event?: string | null
          status?: string | null
          suspended_expires_at?: string | null
          wallet_transaction_id?: string | null
        }
        Update: {
          aporte_value?: number | null
          archived_at?: string | null
          available_at?: string | null
          bonus_percentage?: number | null
          bonus_value?: number | null
          cancellation_reason?: string | null
          cancelled_at?: string | null
          created_at?: string | null
          id?: string | null
          is_fast_start_bonus?: boolean | null
          migrated_at?: string | null
          migrated_to_network_wallet?: boolean | null
          paid_at?: string | null
          referral_level?: number | null
          referred_contract_id?: string | null
          referred_user_id?: string | null
          referrer_contract_id?: string | null
          source_event?: string | null
          status?: string | null
          suspended_expires_at?: string | null
          wallet_transaction_id?: string | null
        }
        Relationships: []
      }
      incident_20261217_partner_upgrades: {
        Row: {
          archived_at: string | null
          created_at: string | null
          difference_paid: number | null
          id: string | null
          new_aporte_value: number | null
          new_plan_name: string | null
          new_total_cap: number | null
          new_weekly_cap: number | null
          notes: string | null
          partner_contract_id: string | null
          previous_aporte_value: number | null
          previous_plan_name: string | null
          previous_total_cap: number | null
          previous_weekly_cap: number | null
          total_received_at_upgrade: number | null
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          created_at?: string | null
          difference_paid?: number | null
          id?: string | null
          new_aporte_value?: number | null
          new_plan_name?: string | null
          new_total_cap?: number | null
          new_weekly_cap?: number | null
          notes?: string | null
          partner_contract_id?: string | null
          previous_aporte_value?: number | null
          previous_plan_name?: string | null
          previous_total_cap?: number | null
          previous_weekly_cap?: number | null
          total_received_at_upgrade?: number | null
        }
        Update: {
          archived_at?: string | null
          created_at?: string | null
          difference_paid?: number | null
          id?: string | null
          new_aporte_value?: number | null
          new_plan_name?: string | null
          new_total_cap?: number | null
          new_weekly_cap?: number | null
          notes?: string | null
          partner_contract_id?: string | null
          previous_aporte_value?: number | null
          previous_plan_name?: string | null
          previous_total_cap?: number | null
          previous_weekly_cap?: number | null
          total_received_at_upgrade?: number | null
        }
        Relationships: []
      }
      incident_20261217_partner_withdrawals: {
        Row: {
          amount: number | null
          approved_at: string | null
          approved_by: string | null
          archived_at: string | null
          balance_source: string | null
          bonus_amount: number | null
          cancelled_at: string | null
          created_at: string | null
          expected_payment_at: string | null
          fee_amount: number | null
          fee_percentage: number | null
          id: string | null
          net_amount: number | null
          paid_at: string | null
          paid_by: string | null
          partner_contract_id: string | null
          payment_details: Json | null
          payment_method: string | null
          rejection_reason: string | null
          repass_amount: number | null
          request_ref: string | null
          requested_at: string | null
          rules_snapshot: Json | null
          status: string | null
          updated_at: string | null
          uses_allocations: boolean | null
          wallet_user_id: string | null
          withdrawal_flow_version: string | null
        }
        ComputedFields: never
        Insert: {
          amount?: number | null
          approved_at?: string | null
          approved_by?: string | null
          archived_at?: string | null
          balance_source?: string | null
          bonus_amount?: number | null
          cancelled_at?: string | null
          created_at?: string | null
          expected_payment_at?: string | null
          fee_amount?: number | null
          fee_percentage?: number | null
          id?: string | null
          net_amount?: number | null
          paid_at?: string | null
          paid_by?: string | null
          partner_contract_id?: string | null
          payment_details?: Json | null
          payment_method?: string | null
          rejection_reason?: string | null
          repass_amount?: number | null
          request_ref?: string | null
          requested_at?: string | null
          rules_snapshot?: Json | null
          status?: string | null
          updated_at?: string | null
          uses_allocations?: boolean | null
          wallet_user_id?: string | null
          withdrawal_flow_version?: string | null
        }
        Update: {
          amount?: number | null
          approved_at?: string | null
          approved_by?: string | null
          archived_at?: string | null
          balance_source?: string | null
          bonus_amount?: number | null
          cancelled_at?: string | null
          created_at?: string | null
          expected_payment_at?: string | null
          fee_amount?: number | null
          fee_percentage?: number | null
          id?: string | null
          net_amount?: number | null
          paid_at?: string | null
          paid_by?: string | null
          partner_contract_id?: string | null
          payment_details?: Json | null
          payment_method?: string | null
          rejection_reason?: string | null
          repass_amount?: number | null
          request_ref?: string | null
          requested_at?: string | null
          rules_snapshot?: Json | null
          status?: string | null
          updated_at?: string | null
          uses_allocations?: boolean | null
          wallet_user_id?: string | null
          withdrawal_flow_version?: string | null
        }
        Relationships: []
      }
      incident_20261217_profiles: {
        Row: {
          address_city: string | null
          address_complement: string | null
          address_neighborhood: string | null
          address_number: string | null
          address_state: string | null
          address_street: string | null
          address_zip: string | null
          archived_at: string | null
          avatar_url: string | null
          bettor_contract_accepted_at: string | null
          bettor_contract_version: string | null
          bids_balance: number | null
          birth_date: string | null
          block_reason: string | null
          blocked_at: string | null
          blocked_by: string | null
          cep: string | null
          city: string | null
          company_name: string | null
          complement: string | null
          cpf: string | null
          created_at: string | null
          document_type: string | null
          email: string | null
          full_name: string | null
          id: string | null
          is_admin: boolean | null
          is_blocked: boolean | null
          is_bot: boolean | null
          is_test_account: boolean | null
          neighborhood: string | null
          number: string | null
          phone: string | null
          profile_complete: boolean | null
          referred_by_partner_code: string | null
          signup_bonus_amount: number | null
          signup_bonus_date: string | null
          signup_bonus_received: boolean | null
          state: string | null
          street: string | null
          updated_at: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          address_city?: string | null
          address_complement?: string | null
          address_neighborhood?: string | null
          address_number?: string | null
          address_state?: string | null
          address_street?: string | null
          address_zip?: string | null
          archived_at?: string | null
          avatar_url?: string | null
          bettor_contract_accepted_at?: string | null
          bettor_contract_version?: string | null
          bids_balance?: number | null
          birth_date?: string | null
          block_reason?: string | null
          blocked_at?: string | null
          blocked_by?: string | null
          cep?: string | null
          city?: string | null
          company_name?: string | null
          complement?: string | null
          cpf?: string | null
          created_at?: string | null
          document_type?: string | null
          email?: string | null
          full_name?: string | null
          id?: string | null
          is_admin?: boolean | null
          is_blocked?: boolean | null
          is_bot?: boolean | null
          is_test_account?: boolean | null
          neighborhood?: string | null
          number?: string | null
          phone?: string | null
          profile_complete?: boolean | null
          referred_by_partner_code?: string | null
          signup_bonus_amount?: number | null
          signup_bonus_date?: string | null
          signup_bonus_received?: boolean | null
          state?: string | null
          street?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          address_city?: string | null
          address_complement?: string | null
          address_neighborhood?: string | null
          address_number?: string | null
          address_state?: string | null
          address_street?: string | null
          address_zip?: string | null
          archived_at?: string | null
          avatar_url?: string | null
          bettor_contract_accepted_at?: string | null
          bettor_contract_version?: string | null
          bids_balance?: number | null
          birth_date?: string | null
          block_reason?: string | null
          blocked_at?: string | null
          blocked_by?: string | null
          cep?: string | null
          city?: string | null
          company_name?: string | null
          complement?: string | null
          cpf?: string | null
          created_at?: string | null
          document_type?: string | null
          email?: string | null
          full_name?: string | null
          id?: string | null
          is_admin?: boolean | null
          is_blocked?: boolean | null
          is_bot?: boolean | null
          is_test_account?: boolean | null
          neighborhood?: string | null
          number?: string | null
          phone?: string | null
          profile_complete?: boolean | null
          referred_by_partner_code?: string | null
          signup_bonus_amount?: number | null
          signup_bonus_date?: string | null
          signup_bonus_received?: boolean | null
          state?: string | null
          street?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      incident_20261217_settings_audit: {
        Row: {
          archived_at: string | null
          changed_at: string | null
          changed_by: string | null
          id: string | null
          new_value: string | null
          old_value: string | null
          setting_key: string | null
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          changed_at?: string | null
          changed_by?: string | null
          id?: string | null
          new_value?: string | null
          old_value?: string | null
          setting_key?: string | null
        }
        Update: {
          archived_at?: string | null
          changed_at?: string | null
          changed_by?: string | null
          id?: string | null
          new_value?: string | null
          old_value?: string | null
          setting_key?: string | null
        }
        Relationships: []
      }
      incident_20261217_wallet_transactions: {
        Row: {
          amount: number | null
          archived_at: string | null
          balance_after: number | null
          balance_before: number | null
          bonus_type: string | null
          created_at: string | null
          created_by: string | null
          direction: string | null
          id: string | null
          metadata: Json | null
          notes: string | null
          source_id: string | null
          source_ref: string | null
          source_type: string | null
          status: string | null
          transaction_type: string | null
          wallet_user_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount?: number | null
          archived_at?: string | null
          balance_after?: number | null
          balance_before?: number | null
          bonus_type?: string | null
          created_at?: string | null
          created_by?: string | null
          direction?: string | null
          id?: string | null
          metadata?: Json | null
          notes?: string | null
          source_id?: string | null
          source_ref?: string | null
          source_type?: string | null
          status?: string | null
          transaction_type?: string | null
          wallet_user_id?: string | null
        }
        Update: {
          amount?: number | null
          archived_at?: string | null
          balance_after?: number | null
          balance_before?: number | null
          bonus_type?: string | null
          created_at?: string | null
          created_by?: string | null
          direction?: string | null
          id?: string | null
          metadata?: Json | null
          notes?: string | null
          source_id?: string | null
          source_ref?: string | null
          source_type?: string | null
          status?: string | null
          transaction_type?: string | null
          wallet_user_id?: string | null
        }
        Relationships: []
      }
      internal_function_tickets: {
        Row: {
          created_at: string
          expires_at: string
          id: string
          purpose: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at?: string
          id?: string
          purpose: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          expires_at?: string
          id?: string
          purpose?: string
          used_at?: string | null
        }
        Relationships: []
      }
      magenpay_charges: {
        Row: {
          amount: number
          attempts: number
          created_at: string
          external_reference: string
          id: string
          last_error: string | null
          lease_until: string | null
          next_retry_at: string
          payer_cpf: string
          pix_copy_paste: string
          processed_at: string | null
          retry_until: string
          snapshot: NonNullable<Json>
          status: string
          tx_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          attempts?: number
          created_at?: string
          external_reference: string
          id?: string
          last_error?: string | null
          lease_until?: string | null
          next_retry_at?: string
          payer_cpf: string
          pix_copy_paste: string
          processed_at?: string | null
          retry_until?: string
          snapshot: NonNullable<Json>
          status?: string
          tx_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          attempts?: number
          created_at?: string
          external_reference?: string
          id?: string
          last_error?: string | null
          lease_until?: string | null
          next_retry_at?: string
          payer_cpf?: string
          pix_copy_paste?: string
          processed_at?: string | null
          retry_until?: string
          snapshot?: NonNullable<Json>
          status?: string
          tx_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      magenpay_recovery_tickets: {
        Row: {
          created_at: string
          expires_at: string
          id: string
          updated_at: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at?: string
          id?: string
          updated_at?: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          expires_at?: string
          id?: string
          updated_at?: string
          used_at?: string | null
        }
        Relationships: []
      }
      mercadopago_charges: {
        Row: {
          amount: number
          attempts: number
          connection_slot: string
          created_at: string
          external_reference: string
          id: string
          last_error: string | null
          lease_until: string | null
          next_retry_at: string
          payer_cpf: string
          pix_copy_paste: string | null
          processed_at: string | null
          retry_until: string
          snapshot: NonNullable<Json>
          status: string
          tx_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          attempts?: number
          connection_slot?: string
          created_at?: string
          external_reference: string
          id?: string
          last_error?: string | null
          lease_until?: string | null
          next_retry_at?: string
          payer_cpf: string
          pix_copy_paste?: string | null
          processed_at?: string | null
          retry_until?: string
          snapshot: NonNullable<Json>
          status?: string
          tx_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          attempts?: number
          connection_slot?: string
          created_at?: string
          external_reference?: string
          id?: string
          last_error?: string | null
          lease_until?: string | null
          next_retry_at?: string
          payer_cpf?: string
          pix_copy_paste?: string | null
          processed_at?: string | null
          retry_until?: string
          snapshot?: NonNullable<Json>
          status?: string
          tx_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      mercadopago_recovery_tickets: {
        Row: {
          created_at: string
          expires_at: string
          id: string
          updated_at: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at?: string
          id?: string
          updated_at?: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          expires_at?: string
          id?: string
          updated_at?: string
          used_at?: string | null
        }
        Relationships: []
      }
      notifications: {
        Row: {
          created_at: string
          id: string
          link: string | null
          message: string | null
          metadata: Json | null
          read_at: string | null
          title: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          link?: string | null
          message?: string | null
          metadata?: Json | null
          read_at?: string | null
          title: string
          type: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          link?: string | null
          message?: string | null
          metadata?: Json | null
          read_at?: string | null
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      orders: {
        Row: {
          auction_id: string
          created_at: string
          delivery_address: Json | null
          estimated_delivery: string | null
          final_price: number
          id: string
          market_value: number
          notes: string | null
          payment_id: string | null
          payment_method: string | null
          payment_proof_url: string | null
          product_name: string
          status: string
          tracking_code: string | null
          updated_at: string
          winner_id: string
        }
        ComputedFields: never
        Insert: {
          auction_id: string
          created_at?: string
          delivery_address?: Json | null
          estimated_delivery?: string | null
          final_price?: number
          id?: string
          market_value?: number
          notes?: string | null
          payment_id?: string | null
          payment_method?: string | null
          payment_proof_url?: string | null
          product_name: string
          status?: string
          tracking_code?: string | null
          updated_at?: string
          winner_id: string
        }
        Update: {
          auction_id?: string
          created_at?: string
          delivery_address?: Json | null
          estimated_delivery?: string | null
          final_price?: number
          id?: string
          market_value?: number
          notes?: string | null
          payment_id?: string | null
          payment_method?: string | null
          payment_proof_url?: string | null
          product_name?: string
          status?: string
          tracking_code?: string | null
          updated_at?: string
          winner_id?: string
        }
        Relationships: []
      }
      partner_binary_positions: {
        Row: {
          created_at: string
          id: string
          left_child_id: string | null
          left_points: number
          parent_contract_id: string | null
          partner_contract_id: string
          pending_position_expires_at: string | null
          pending_position_for: string | null
          position: string | null
          right_child_id: string | null
          right_points: number
          sponsor_contract_id: string | null
          total_left_points: number
          total_right_points: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          left_child_id?: string | null
          left_points?: number
          parent_contract_id?: string | null
          partner_contract_id: string
          pending_position_expires_at?: string | null
          pending_position_for?: string | null
          position?: string | null
          right_child_id?: string | null
          right_points?: number
          sponsor_contract_id?: string | null
          total_left_points?: number
          total_right_points?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          left_child_id?: string | null
          left_points?: number
          parent_contract_id?: string | null
          partner_contract_id?: string
          pending_position_expires_at?: string | null
          pending_position_for?: string | null
          position?: string | null
          right_child_id?: string | null
          right_points?: number
          sponsor_contract_id?: string | null
          total_left_points?: number
          total_right_points?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "partner_binary_positions_left_child_id_fkey"
            columns: ["left_child_id"]
            isOneToOne: false
            referencedRelation: "partner_contracts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_binary_positions_parent_contract_id_fkey"
            columns: ["parent_contract_id"]
            isOneToOne: false
            referencedRelation: "partner_contracts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_binary_positions_partner_contract_id_fkey"
            columns: ["partner_contract_id"]
            isOneToOne: true
            referencedRelation: "partner_contracts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_binary_positions_pending_position_for_fkey"
            columns: ["pending_position_for"]
            isOneToOne: false
            referencedRelation: "partner_contracts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_binary_positions_right_child_id_fkey"
            columns: ["right_child_id"]
            isOneToOne: false
            referencedRelation: "partner_contracts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_binary_positions_sponsor_contract_id_fkey"
            columns: ["sponsor_contract_id"]
            isOneToOne: false
            referencedRelation: "partner_contracts"
            referencedColumns: ["id"]
          },
        ]
      }
      partner_contracts: {
        Row: {
          additional_aporte: number
          additional_bonus_bids: number
          additional_total_cap: number
          additional_weekly_cap: number
          aporte_value: number
          available_balance: number
          bank_details: Json | null
          bonus_bids_received: number | null
          closed_at: string | null
          closed_reason: string | null
          cotas: number
          created_at: string
          financial_status: string
          financial_status_note: string | null
          financial_status_updated_at: string | null
          id: string
          is_demo: boolean
          network_bonus_balance: number
          network_bonus_total_received: number
          payment_id: string | null
          payment_status: string | null
          pix_key: string | null
          pix_key_type: string | null
          plan_name: string
          referral_code: string | null
          referred_by_user_id: string | null
          reserved_balance: number
          status: string
          total_cap: number
          total_received: number
          total_referral_points: number
          total_withdrawn: number
          updated_at: string
          user_id: string
          weekly_cap: number
        }
        ComputedFields: never
        Insert: {
          additional_aporte?: number
          additional_bonus_bids?: number
          additional_total_cap?: number
          additional_weekly_cap?: number
          aporte_value: number
          available_balance?: number
          bank_details?: Json | null
          bonus_bids_received?: number | null
          closed_at?: string | null
          closed_reason?: string | null
          cotas?: number
          created_at?: string
          financial_status?: string
          financial_status_note?: string | null
          financial_status_updated_at?: string | null
          id?: string
          is_demo?: boolean
          network_bonus_balance?: number
          network_bonus_total_received?: number
          payment_id?: string | null
          payment_status?: string | null
          pix_key?: string | null
          pix_key_type?: string | null
          plan_name: string
          referral_code?: string | null
          referred_by_user_id?: string | null
          reserved_balance?: number
          status?: string
          total_cap: number
          total_received?: number
          total_referral_points?: number
          total_withdrawn?: number
          updated_at?: string
          user_id: string
          weekly_cap: number
        }
        Update: {
          additional_aporte?: number
          additional_bonus_bids?: number
          additional_total_cap?: number
          additional_weekly_cap?: number
          aporte_value?: number
          available_balance?: number
          bank_details?: Json | null
          bonus_bids_received?: number | null
          closed_at?: string | null
          closed_reason?: string | null
          cotas?: number
          created_at?: string
          financial_status?: string
          financial_status_note?: string | null
          financial_status_updated_at?: string | null
          id?: string
          is_demo?: boolean
          network_bonus_balance?: number
          network_bonus_total_received?: number
          payment_id?: string | null
          payment_status?: string | null
          pix_key?: string | null
          pix_key_type?: string | null
          plan_name?: string
          referral_code?: string | null
          referred_by_user_id?: string | null
          reserved_balance?: number
          status?: string
          total_cap?: number
          total_received?: number
          total_referral_points?: number
          total_withdrawn?: number
          updated_at?: string
          user_id?: string
          weekly_cap?: number
        }
        Relationships: []
      }
      partner_credit_debts: {
        Row: {
          amount: number
          contract_id: string | null
          created_at: string
          credit_line_id: string
          due_date: string
          id: string
          notes: string | null
          paid_amount: number
          paid_at: string | null
          payment_transaction_id: string | null
          referred_email: string | null
          status: string
          term_days: number | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          contract_id?: string | null
          created_at?: string
          credit_line_id: string
          due_date: string
          id?: string
          notes?: string | null
          paid_amount?: number
          paid_at?: string | null
          payment_transaction_id?: string | null
          referred_email?: string | null
          status?: string
          term_days?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          contract_id?: string | null
          created_at?: string
          credit_line_id?: string
          due_date?: string
          id?: string
          notes?: string | null
          paid_amount?: number
          paid_at?: string | null
          payment_transaction_id?: string | null
          referred_email?: string | null
          status?: string
          term_days?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "partner_credit_debts_credit_line_id_fkey"
            columns: ["credit_line_id"]
            isOneToOne: false
            referencedRelation: "partner_credit_lines"
            referencedColumns: ["id"]
          },
        ]
      }
      partner_credit_lines: {
        Row: {
          created_at: string
          created_by: string | null
          default_term_days: number
          id: string
          limit_amount: number
          notes: string | null
          status: string
          updated_at: string
          used_amount: number
          user_id: string
          valid_until: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          default_term_days?: number
          id?: string
          limit_amount?: number
          notes?: string | null
          status?: string
          updated_at?: string
          used_amount?: number
          user_id: string
          valid_until?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          default_term_days?: number
          id?: string
          limit_amount?: number
          notes?: string | null
          status?: string
          updated_at?: string
          used_amount?: number
          user_id?: string
          valid_until?: string | null
        }
        Relationships: []
      }
      partner_credit_transactions: {
        Row: {
          amount: number
          created_at: string
          created_by: string | null
          credit_line_id: string
          debt_id: string | null
          description: string | null
          id: string
          tx_type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          created_by?: string | null
          credit_line_id: string
          debt_id?: string | null
          description?: string | null
          id?: string
          tx_type: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          created_by?: string | null
          credit_line_id?: string
          debt_id?: string | null
          description?: string | null
          id?: string
          tx_type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "partner_credit_transactions_credit_line_id_fkey"
            columns: ["credit_line_id"]
            isOneToOne: false
            referencedRelation: "partner_credit_lines"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_credit_transactions_debt_id_fkey"
            columns: ["debt_id"]
            isOneToOne: false
            referencedRelation: "partner_credit_debts"
            referencedColumns: ["id"]
          },
        ]
      }
      partner_demo_reconciliations: {
        Row: {
          batch_key: string
          contract_id: string
          created_at: string
          created_by: string
          debt_withdrawals: NonNullable<Json>
          original_contract: NonNullable<Json>
          outstanding_debt: number
          reversed_manual_amount: number
          reversed_weekly_amount: number
          reversed_weekly_calculated_amount: number
          updated_at: string
          user_id: string
          withdrawn_weekly_debt: number
        }
        ComputedFields: never
        Insert: {
          batch_key: string
          contract_id: string
          created_at?: string
          created_by: string
          debt_withdrawals?: NonNullable<Json>
          original_contract: NonNullable<Json>
          outstanding_debt?: number
          reversed_manual_amount?: number
          reversed_weekly_amount?: number
          reversed_weekly_calculated_amount?: number
          updated_at?: string
          user_id: string
          withdrawn_weekly_debt?: number
        }
        Update: {
          batch_key?: string
          contract_id?: string
          created_at?: string
          created_by?: string
          debt_withdrawals?: NonNullable<Json>
          original_contract?: NonNullable<Json>
          outstanding_debt?: number
          reversed_manual_amount?: number
          reversed_weekly_amount?: number
          reversed_weekly_calculated_amount?: number
          updated_at?: string
          user_id?: string
          withdrawn_weekly_debt?: number
        }
        Relationships: []
      }
      partner_early_terminations: {
        Row: {
          admin_notes: string | null
          aporte_original: number
          approved_at: string | null
          bids_amount: number | null
          created_at: string
          credits_amount: number | null
          discount_percentage: number
          final_value: number | null
          id: string
          liquidation_type: string
          paid_at: string | null
          partner_contract_id: string
          payout_reference: string | null
          processed_at: string | null
          processed_by: string | null
          proposed_value: number
          remaining_cap: number
          requested_at: string
          status: string
          total_received: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          admin_notes?: string | null
          aporte_original: number
          approved_at?: string | null
          bids_amount?: number | null
          created_at?: string
          credits_amount?: number | null
          discount_percentage?: number
          final_value?: number | null
          id?: string
          liquidation_type: string
          paid_at?: string | null
          partner_contract_id: string
          payout_reference?: string | null
          processed_at?: string | null
          processed_by?: string | null
          proposed_value: number
          remaining_cap: number
          requested_at?: string
          status?: string
          total_received: number
          updated_at?: string
        }
        Update: {
          admin_notes?: string | null
          aporte_original?: number
          approved_at?: string | null
          bids_amount?: number | null
          created_at?: string
          credits_amount?: number | null
          discount_percentage?: number
          final_value?: number | null
          id?: string
          liquidation_type?: string
          paid_at?: string | null
          partner_contract_id?: string
          payout_reference?: string | null
          processed_at?: string | null
          processed_by?: string | null
          proposed_value?: number
          remaining_cap?: number
          requested_at?: string
          status?: string
          total_received?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "partner_early_terminations_partner_contract_id_fkey"
            columns: ["partner_contract_id"]
            isOneToOne: false
            referencedRelation: "partner_contracts"
            referencedColumns: ["id"]
          },
        ]
      }
      partner_level_points: {
        Row: {
          created_at: string
          id: string
          plan_name: string
          points: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          plan_name: string
          points?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          plan_name?: string
          points?: number
          updated_at?: string
        }
        Relationships: []
      }
      partner_levels: {
        Row: {
          bonus_percentage_increase: number
          color: string
          created_at: string
          display_name: string
          icon: string
          id: string
          is_active: boolean
          min_points: number
          name: string
          reward_description: string | null
          reward_icon: string | null
          reward_type: string | null
          reward_value: number | null
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bonus_percentage_increase?: number
          color: string
          created_at?: string
          display_name: string
          icon: string
          id?: string
          is_active?: boolean
          min_points?: number
          name: string
          reward_description?: string | null
          reward_icon?: string | null
          reward_type?: string | null
          reward_value?: number | null
          sort_order?: number
          updated_at?: string
        }
        Update: {
          bonus_percentage_increase?: number
          color?: string
          created_at?: string
          display_name?: string
          icon?: string
          id?: string
          is_active?: boolean
          min_points?: number
          name?: string
          reward_description?: string | null
          reward_icon?: string | null
          reward_type?: string | null
          reward_value?: number | null
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      partner_manual_credits: {
        Row: {
          amount: number
          consumes_cap: boolean
          created_at: string
          created_by: string
          credit_type: string
          description: string
          id: string
          partner_contract_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          consumes_cap?: boolean
          created_at?: string
          created_by: string
          credit_type?: string
          description: string
          id?: string
          partner_contract_id: string
        }
        Update: {
          amount?: number
          consumes_cap?: boolean
          created_at?: string
          created_by?: string
          credit_type?: string
          description?: string
          id?: string
          partner_contract_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "partner_manual_credits_contract_fk"
            columns: ["partner_contract_id"]
            isOneToOne: false
            referencedRelation: "partner_contracts"
            referencedColumns: ["id"]
          },
        ]
      }
      partner_network_exits: {
        Row: {
          cancelled_pending_count: number
          cancelled_pending_total: number
          created_at: string
          expires_at: string
          id: string
          ip_address: string | null
          new_sponsor_contract_id: string | null
          new_sponsor_user_id: string | null
          old_binary_parent_contract_id: string | null
          old_binary_position: string | null
          old_sponsor_contract_id: string | null
          old_sponsor_user_id: string | null
          partner_contract_id: string
          partner_user_id: string
          reason: string | null
          reminders_sent: NonNullable<Json>
          resolved_at: string | null
          reversed_available_count: number
          reversed_available_total: number
          status: string
        }
        ComputedFields: never
        Insert: {
          cancelled_pending_count?: number
          cancelled_pending_total?: number
          created_at?: string
          expires_at?: string
          id?: string
          ip_address?: string | null
          new_sponsor_contract_id?: string | null
          new_sponsor_user_id?: string | null
          old_binary_parent_contract_id?: string | null
          old_binary_position?: string | null
          old_sponsor_contract_id?: string | null
          old_sponsor_user_id?: string | null
          partner_contract_id: string
          partner_user_id: string
          reason?: string | null
          reminders_sent?: NonNullable<Json>
          resolved_at?: string | null
          reversed_available_count?: number
          reversed_available_total?: number
          status?: string
        }
        Update: {
          cancelled_pending_count?: number
          cancelled_pending_total?: number
          created_at?: string
          expires_at?: string
          id?: string
          ip_address?: string | null
          new_sponsor_contract_id?: string | null
          new_sponsor_user_id?: string | null
          old_binary_parent_contract_id?: string | null
          old_binary_position?: string | null
          old_sponsor_contract_id?: string | null
          old_sponsor_user_id?: string | null
          partner_contract_id?: string
          partner_user_id?: string
          reason?: string | null
          reminders_sent?: NonNullable<Json>
          resolved_at?: string | null
          reversed_available_count?: number
          reversed_available_total?: number
          status?: string
        }
        Relationships: []
      }
      partner_network_wallet_transactions: {
        Row: {
          amount: number
          balance_after: number
          balance_before: number
          bonus_type: string | null
          created_at: string
          created_by: string | null
          direction: string
          id: string
          metadata: Json | null
          notes: string | null
          source_id: string | null
          source_ref: string
          source_type: string
          status: string
          transaction_type: string
          wallet_user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          balance_after: number
          balance_before: number
          bonus_type?: string | null
          created_at?: string
          created_by?: string | null
          direction: string
          id?: string
          metadata?: Json | null
          notes?: string | null
          source_id?: string | null
          source_ref: string
          source_type: string
          status?: string
          transaction_type: string
          wallet_user_id: string
        }
        Update: {
          amount?: number
          balance_after?: number
          balance_before?: number
          bonus_type?: string | null
          created_at?: string
          created_by?: string | null
          direction?: string
          id?: string
          metadata?: Json | null
          notes?: string | null
          source_id?: string | null
          source_ref?: string
          source_type?: string
          status?: string
          transaction_type?: string
          wallet_user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "partner_network_wallet_transactions_wallet_user_id_fkey"
            columns: ["wallet_user_id"]
            isOneToOne: false
            referencedRelation: "partner_network_wallets"
            referencedColumns: ["user_id"]
          },
        ]
      }
      partner_network_wallets: {
        Row: {
          available_balance: number
          created_at: string
          reserved_balance: number
          total_adjusted: number
          total_credited: number
          total_withdrawn: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          available_balance?: number
          created_at?: string
          reserved_balance?: number
          total_adjusted?: number
          total_credited?: number
          total_withdrawn?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          available_balance?: number
          created_at?: string
          reserved_balance?: number
          total_adjusted?: number
          total_credited?: number
          total_withdrawn?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      partner_payment_details_audit: {
        Row: {
          contract_id: string
          created_at: string
          id: string
          new_bank_details: Json | null
          new_pix_key: string | null
          new_pix_key_type: string | null
          old_bank_details: Json | null
          old_pix_key: string | null
          old_pix_key_type: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          contract_id: string
          created_at?: string
          id?: string
          new_bank_details?: Json | null
          new_pix_key?: string | null
          new_pix_key_type?: string | null
          old_bank_details?: Json | null
          old_pix_key?: string | null
          old_pix_key_type?: string | null
          user_id: string
        }
        Update: {
          contract_id?: string
          created_at?: string
          id?: string
          new_bank_details?: Json | null
          new_pix_key?: string | null
          new_pix_key_type?: string | null
          old_bank_details?: Json | null
          old_pix_key?: string | null
          old_pix_key_type?: string | null
          user_id?: string
        }
        Relationships: []
      }
      partner_payment_intents: {
        Row: {
          aporte_value: number
          bonus_bids: number
          cotas: number
          created_at: string
          expires_at: string | null
          id: string
          payment_id: string | null
          payment_status: string
          plan_id: string
          plan_name: string
          referral_code: string | null
          referred_by_user_id: string | null
          total_cap: number
          user_id: string
          weekly_cap: number
        }
        ComputedFields: never
        Insert: {
          aporte_value: number
          bonus_bids?: number
          cotas?: number
          created_at?: string
          expires_at?: string | null
          id?: string
          payment_id?: string | null
          payment_status?: string
          plan_id: string
          plan_name: string
          referral_code?: string | null
          referred_by_user_id?: string | null
          total_cap: number
          user_id: string
          weekly_cap: number
        }
        Update: {
          aporte_value?: number
          bonus_bids?: number
          cotas?: number
          created_at?: string
          expires_at?: string | null
          id?: string
          payment_id?: string | null
          payment_status?: string
          plan_id?: string
          plan_name?: string
          referral_code?: string | null
          referred_by_user_id?: string | null
          total_cap?: number
          user_id?: string
          weekly_cap?: number
        }
        Relationships: [
          {
            foreignKeyName: "partner_payment_intents_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "partner_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      partner_payouts: {
        Row: {
          adjustment_amount: number
          amount: number
          calculated_amount: number
          created_at: string
          final_amount: number | null
          gross_amount: number | null
          id: string
          paid_at: string | null
          partner_contract_id: string
          payout_type: string
          period_end: string | null
          period_start: string
          referral_bonus_id: string | null
          source: string
          source_id: string | null
          source_ref: string | null
          source_type: string | null
          status: string
          total_cap_applied: boolean
          weekly_cap_applied: boolean
        }
        ComputedFields: never
        Insert: {
          adjustment_amount?: number
          amount: number
          calculated_amount: number
          created_at?: string
          final_amount?: number | null
          gross_amount?: number | null
          id?: string
          paid_at?: string | null
          partner_contract_id: string
          payout_type?: string
          period_end?: string | null
          period_start: string
          referral_bonus_id?: string | null
          source?: string
          source_id?: string | null
          source_ref?: string | null
          source_type?: string | null
          status?: string
          total_cap_applied?: boolean
          weekly_cap_applied?: boolean
        }
        Update: {
          adjustment_amount?: number
          amount?: number
          calculated_amount?: number
          created_at?: string
          final_amount?: number | null
          gross_amount?: number | null
          id?: string
          paid_at?: string | null
          partner_contract_id?: string
          payout_type?: string
          period_end?: string | null
          period_start?: string
          referral_bonus_id?: string | null
          source?: string
          source_id?: string | null
          source_ref?: string | null
          source_type?: string | null
          status?: string
          total_cap_applied?: boolean
          weekly_cap_applied?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "partner_payouts_partner_contract_id_fkey"
            columns: ["partner_contract_id"]
            isOneToOne: false
            referencedRelation: "partner_contracts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_payouts_referral_bonus_id_fkey"
            columns: ["referral_bonus_id"]
            isOneToOne: true
            referencedRelation: "partner_referral_bonuses"
            referencedColumns: ["id"]
          },
        ]
      }
      partner_plan_additions: {
        Row: {
          amount: number
          confirmed_at: string | null
          created_at: string
          current_plan_name: string
          expires_at: string
          id: string
          partner_contract_id: string
          payment_id: string | null
          provider: string | null
          selected_cotas: number
          selected_plan_id: string
          selected_plan_name: string
          snapshot: NonNullable<Json>
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          confirmed_at?: string | null
          created_at?: string
          current_plan_name: string
          expires_at?: string
          id?: string
          partner_contract_id: string
          payment_id?: string | null
          provider?: string | null
          selected_cotas: number
          selected_plan_id: string
          selected_plan_name: string
          snapshot: NonNullable<Json>
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          confirmed_at?: string | null
          created_at?: string
          current_plan_name?: string
          expires_at?: string
          id?: string
          partner_contract_id?: string
          payment_id?: string | null
          provider?: string | null
          selected_cotas?: number
          selected_plan_id?: string
          selected_plan_name?: string
          snapshot?: NonNullable<Json>
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "partner_plan_additions_partner_contract_id_fkey"
            columns: ["partner_contract_id"]
            isOneToOne: false
            referencedRelation: "partner_contracts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_plan_additions_selected_plan_id_fkey"
            columns: ["selected_plan_id"]
            isOneToOne: false
            referencedRelation: "partner_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      partner_plans: {
        Row: {
          aporte_value: number
          bonus_bids: number | null
          created_at: string
          display_name: string
          id: string
          is_active: boolean
          max_cotas: number
          monthly_return_cap: number
          name: string
          referral_bonus_percentage: number | null
          sort_order: number
          total_cap: number
          total_return_cap: number
          updated_at: string
          weekly_cap: number
        }
        ComputedFields: never
        Insert: {
          aporte_value: number
          bonus_bids?: number | null
          created_at?: string
          display_name: string
          id?: string
          is_active?: boolean
          max_cotas?: number
          monthly_return_cap?: number
          name: string
          referral_bonus_percentage?: number | null
          sort_order?: number
          total_cap: number
          total_return_cap?: number
          updated_at?: string
          weekly_cap: number
        }
        Update: {
          aporte_value?: number
          bonus_bids?: number | null
          created_at?: string
          display_name?: string
          id?: string
          is_active?: boolean
          max_cotas?: number
          monthly_return_cap?: number
          name?: string
          referral_bonus_percentage?: number | null
          sort_order?: number
          total_cap?: number
          total_return_cap?: number
          updated_at?: string
          weekly_cap?: number
        }
        Relationships: []
      }
      partner_referral_bonus_override_audit: {
        Row: {
          changed_by: string | null
          created_at: string
          id: string
          new_is_active: boolean | null
          new_percentage: number | null
          old_is_active: boolean | null
          old_percentage: number | null
          reason: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          changed_by?: string | null
          created_at?: string
          id?: string
          new_is_active?: boolean | null
          new_percentage?: number | null
          old_is_active?: boolean | null
          old_percentage?: number | null
          reason?: string | null
          user_id: string
        }
        Update: {
          changed_by?: string | null
          created_at?: string
          id?: string
          new_is_active?: boolean | null
          new_percentage?: number | null
          old_is_active?: boolean | null
          old_percentage?: number | null
          reason?: string | null
          user_id?: string
        }
        Relationships: []
      }
      partner_referral_bonus_overrides: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          percentage: number
          reason: string | null
          set_by: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          percentage: number
          reason?: string | null
          set_by?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          percentage?: number
          reason?: string | null
          set_by?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      partner_referral_bonuses: {
        Row: {
          aporte_value: number
          available_at: string | null
          bonus_percentage: number
          bonus_value: number
          cancellation_reason: string | null
          cancelled_at: string | null
          created_at: string
          id: string
          is_fast_start_bonus: boolean
          migrated_at: string | null
          migrated_to_network_wallet: boolean
          paid_at: string | null
          referral_level: number
          referred_contract_id: string
          referred_user_id: string
          referrer_contract_id: string
          source_event: string
          status: string
          suspended_expires_at: string | null
          wallet_transaction_id: string | null
        }
        ComputedFields: never
        Insert: {
          aporte_value: number
          available_at?: string | null
          bonus_percentage?: number
          bonus_value: number
          cancellation_reason?: string | null
          cancelled_at?: string | null
          created_at?: string
          id?: string
          is_fast_start_bonus?: boolean
          migrated_at?: string | null
          migrated_to_network_wallet?: boolean
          paid_at?: string | null
          referral_level?: number
          referred_contract_id: string
          referred_user_id: string
          referrer_contract_id: string
          source_event?: string
          status?: string
          suspended_expires_at?: string | null
          wallet_transaction_id?: string | null
        }
        Update: {
          aporte_value?: number
          available_at?: string | null
          bonus_percentage?: number
          bonus_value?: number
          cancellation_reason?: string | null
          cancelled_at?: string | null
          created_at?: string
          id?: string
          is_fast_start_bonus?: boolean
          migrated_at?: string | null
          migrated_to_network_wallet?: boolean
          paid_at?: string | null
          referral_level?: number
          referred_contract_id?: string
          referred_user_id?: string
          referrer_contract_id?: string
          source_event?: string
          status?: string
          suspended_expires_at?: string | null
          wallet_transaction_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "partner_referral_bonuses_referred_contract_id_fkey"
            columns: ["referred_contract_id"]
            isOneToOne: false
            referencedRelation: "partner_contracts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_referral_bonuses_referrer_contract_id_fkey"
            columns: ["referrer_contract_id"]
            isOneToOne: false
            referencedRelation: "partner_contracts"
            referencedColumns: ["id"]
          },
        ]
      }
      partner_revenue_override_audit: {
        Row: {
          action: string
          changed_by: string | null
          created_at: string
          id: string
          new_is_active: boolean | null
          new_percentage: number | null
          note: string | null
          old_is_active: boolean | null
          old_percentage: number | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          changed_by?: string | null
          created_at?: string
          id?: string
          new_is_active?: boolean | null
          new_percentage?: number | null
          note?: string | null
          old_is_active?: boolean | null
          old_percentage?: number | null
          user_id: string
        }
        Update: {
          action?: string
          changed_by?: string | null
          created_at?: string
          id?: string
          new_is_active?: boolean | null
          new_percentage?: number | null
          note?: string | null
          old_is_active?: boolean | null
          old_percentage?: number | null
          user_id?: string
        }
        Relationships: []
      }
      partner_revenue_overrides: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          is_active: boolean
          note: string | null
          updated_at: string
          user_id: string
          weekly_percentage: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          is_active?: boolean
          note?: string | null
          updated_at?: string
          user_id: string
          weekly_percentage: number
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          is_active?: boolean
          note?: string | null
          updated_at?: string
          user_id?: string
          weekly_percentage?: number
        }
        Relationships: []
      }
      partner_upgrades: {
        Row: {
          addition_id: string | null
          created_at: string
          difference_paid: number
          id: string
          new_aporte_value: number
          new_plan_name: string
          new_total_cap: number
          new_weekly_cap: number
          notes: string | null
          partner_contract_id: string
          previous_aporte_value: number
          previous_plan_name: string
          previous_total_cap: number
          previous_weekly_cap: number
          total_received_at_upgrade: number
        }
        ComputedFields: never
        Insert: {
          addition_id?: string | null
          created_at?: string
          difference_paid: number
          id?: string
          new_aporte_value: number
          new_plan_name: string
          new_total_cap: number
          new_weekly_cap: number
          notes?: string | null
          partner_contract_id: string
          previous_aporte_value: number
          previous_plan_name: string
          previous_total_cap: number
          previous_weekly_cap: number
          total_received_at_upgrade?: number
        }
        Update: {
          addition_id?: string | null
          created_at?: string
          difference_paid?: number
          id?: string
          new_aporte_value?: number
          new_plan_name?: string
          new_total_cap?: number
          new_weekly_cap?: number
          notes?: string | null
          partner_contract_id?: string
          previous_aporte_value?: number
          previous_plan_name?: string
          previous_total_cap?: number
          previous_weekly_cap?: number
          total_received_at_upgrade?: number
        }
        Relationships: [
          {
            foreignKeyName: "partner_upgrades_addition_id_fkey"
            columns: ["addition_id"]
            isOneToOne: false
            referencedRelation: "partner_plan_additions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_upgrades_partner_contract_id_fkey"
            columns: ["partner_contract_id"]
            isOneToOne: false
            referencedRelation: "partner_contracts"
            referencedColumns: ["id"]
          },
        ]
      }
      partner_weekly_eligibility: {
        Row: {
          calculated_at: string
          created_at: string
          id: string
          metadata: NonNullable<Json>
          partner_user_id: string
          percentage: number
          reason: string | null
          status: string
          updated_at: string
          week_end: string
          week_start: string
        }
        ComputedFields: never
        Insert: {
          calculated_at?: string
          created_at?: string
          id?: string
          metadata?: NonNullable<Json>
          partner_user_id: string
          percentage?: number
          reason?: string | null
          status: string
          updated_at?: string
          week_end: string
          week_start: string
        }
        Update: {
          calculated_at?: string
          created_at?: string
          id?: string
          metadata?: NonNullable<Json>
          partner_user_id?: string
          percentage?: number
          reason?: string | null
          status?: string
          updated_at?: string
          week_end?: string
          week_start?: string
        }
        Relationships: []
      }
      partner_weekly_scores: {
        Row: {
          active_days: number
          breakdown: NonNullable<Json>
          calculated_at: string
          click_points: number
          conversion_points: number
          created_at: string
          id: string
          partner_user_id: string
          total_points: number
          updated_at: string
          week_end: string
          week_start: string
        }
        ComputedFields: never
        Insert: {
          active_days?: number
          breakdown?: NonNullable<Json>
          calculated_at?: string
          click_points?: number
          conversion_points?: number
          created_at?: string
          id?: string
          partner_user_id: string
          total_points?: number
          updated_at?: string
          week_end: string
          week_start: string
        }
        Update: {
          active_days?: number
          breakdown?: NonNullable<Json>
          calculated_at?: string
          click_points?: number
          conversion_points?: number
          created_at?: string
          id?: string
          partner_user_id?: string
          total_points?: number
          updated_at?: string
          week_end?: string
          week_start?: string
        }
        Relationships: []
      }
      partner_withdrawal_receipts: {
        Row: {
          created_at: string
          deleted_at: string | null
          deleted_by: string | null
          file_name: string
          file_path: string
          id: string
          mime_type: string
          size_bytes: number
          uploaded_by: string
          withdrawal_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          file_name: string
          file_path: string
          id?: string
          mime_type: string
          size_bytes: number
          uploaded_by?: string
          withdrawal_id: string
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          file_name?: string
          file_path?: string
          id?: string
          mime_type?: string
          size_bytes?: number
          uploaded_by?: string
          withdrawal_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "partner_withdrawal_receipts_withdrawal_id_fkey"
            columns: ["withdrawal_id"]
            isOneToOne: false
            referencedRelation: "partner_withdrawals"
            referencedColumns: ["id"]
          },
        ]
      }
      partner_withdrawals: {
        Row: {
          amount: number
          approved_at: string | null
          approved_by: string | null
          balance_source: string
          bonus_amount: number
          cancelled_at: string | null
          created_at: string
          expected_payment_at: string | null
          fee_amount: number
          fee_percentage: number
          id: string
          net_amount: number | null
          paid_at: string | null
          paid_by: string | null
          partner_contract_id: string
          payment_details: NonNullable<Json>
          payment_method: string
          rejection_reason: string | null
          repass_amount: number
          request_ref: string | null
          requested_at: string
          rules_snapshot: NonNullable<Json>
          status: string
          updated_at: string
          uses_allocations: boolean
          wallet_user_id: string | null
          withdrawal_flow_version: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          approved_at?: string | null
          approved_by?: string | null
          balance_source?: string
          bonus_amount?: number
          cancelled_at?: string | null
          created_at?: string
          expected_payment_at?: string | null
          fee_amount?: number
          fee_percentage?: number
          id?: string
          net_amount?: number | null
          paid_at?: string | null
          paid_by?: string | null
          partner_contract_id: string
          payment_details: NonNullable<Json>
          payment_method?: string
          rejection_reason?: string | null
          repass_amount?: number
          request_ref?: string | null
          requested_at?: string
          rules_snapshot?: NonNullable<Json>
          status?: string
          updated_at?: string
          uses_allocations?: boolean
          wallet_user_id?: string | null
          withdrawal_flow_version?: string
        }
        Update: {
          amount?: number
          approved_at?: string | null
          approved_by?: string | null
          balance_source?: string
          bonus_amount?: number
          cancelled_at?: string | null
          created_at?: string
          expected_payment_at?: string | null
          fee_amount?: number
          fee_percentage?: number
          id?: string
          net_amount?: number | null
          paid_at?: string | null
          paid_by?: string | null
          partner_contract_id?: string
          payment_details?: NonNullable<Json>
          payment_method?: string
          rejection_reason?: string | null
          repass_amount?: number
          request_ref?: string | null
          requested_at?: string
          rules_snapshot?: NonNullable<Json>
          status?: string
          updated_at?: string
          uses_allocations?: boolean
          wallet_user_id?: string | null
          withdrawal_flow_version?: string
        }
        Relationships: [
          {
            foreignKeyName: "partner_withdrawals_partner_contract_id_fkey"
            columns: ["partner_contract_id"]
            isOneToOne: false
            referencedRelation: "partner_contracts"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_confirmations: {
        Row: {
          amount: number | null
          created_at: string
          entity_type: string
          external_reference: string
          external_transaction_id: string
          id: string
          provider: string
          raw_payload: Json | null
        }
        ComputedFields: never
        Insert: {
          amount?: number | null
          created_at?: string
          entity_type: string
          external_reference: string
          external_transaction_id: string
          id?: string
          provider: string
          raw_payload?: Json | null
        }
        Update: {
          amount?: number | null
          created_at?: string
          entity_type?: string
          external_reference?: string
          external_transaction_id?: string
          id?: string
          provider?: string
          raw_payload?: Json | null
        }
        Relationships: []
      }
      payment_reversal_events: {
        Row: {
          amount: number | null
          applied_at: string | null
          bid_lot_id: string | null
          bid_purchase_id: string | null
          created_at: string
          gateway_event_id: string | null
          id: string
          notes: string | null
          reversal_case_id: string | null
          reversal_type: string
          status: string
        }
        ComputedFields: never
        Insert: {
          amount?: number | null
          applied_at?: string | null
          bid_lot_id?: string | null
          bid_purchase_id?: string | null
          created_at?: string
          gateway_event_id?: string | null
          id?: string
          notes?: string | null
          reversal_case_id?: string | null
          reversal_type: string
          status?: string
        }
        Update: {
          amount?: number | null
          applied_at?: string | null
          bid_lot_id?: string | null
          bid_purchase_id?: string | null
          created_at?: string
          gateway_event_id?: string | null
          id?: string
          notes?: string | null
          reversal_case_id?: string | null
          reversal_type?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_reversal_events_bid_lot_id_fkey"
            columns: ["bid_lot_id"]
            isOneToOne: false
            referencedRelation: "bid_lots"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_reversal_events_bid_purchase_id_fkey"
            columns: ["bid_purchase_id"]
            isOneToOne: false
            referencedRelation: "bid_purchases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_reversal_events_reversal_case_id_fkey"
            columns: ["reversal_case_id"]
            isOneToOne: false
            referencedRelation: "points_reversal_cases"
            referencedColumns: ["id"]
          },
        ]
      }
      performance_audit_logs: {
        Row: {
          action: string
          actor_user_id: string | null
          after_data: Json | null
          before_data: Json | null
          created_at: string
          entity: string | null
          entity_id: string | null
          error_message: string | null
          id: string
          metadata: NonNullable<Json>
          target_partner_user_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_user_id?: string | null
          after_data?: Json | null
          before_data?: Json | null
          created_at?: string
          entity?: string | null
          entity_id?: string | null
          error_message?: string | null
          id?: string
          metadata?: NonNullable<Json>
          target_partner_user_id?: string | null
        }
        Update: {
          action?: string
          actor_user_id?: string | null
          after_data?: Json | null
          before_data?: Json | null
          created_at?: string
          entity?: string | null
          entity_id?: string | null
          error_message?: string | null
          id?: string
          metadata?: NonNullable<Json>
          target_partner_user_id?: string | null
        }
        Relationships: []
      }
      performance_backfill_issues: {
        Row: {
          action_taken: string
          affected_user_ids: string[] | null
          created_at: string
          details: NonNullable<Json>
          id: string
          issue_type: string
          referral_code: string | null
          requires_manual_fix: boolean
          resolved_at: string | null
        }
        ComputedFields: never
        Insert: {
          action_taken: string
          affected_user_ids?: string[] | null
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          issue_type: string
          referral_code?: string | null
          requires_manual_fix?: boolean
          resolved_at?: string | null
        }
        Update: {
          action_taken?: string
          affected_user_ids?: string[] | null
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          issue_type?: string
          referral_code?: string | null
          requires_manual_fix?: boolean
          resolved_at?: string | null
        }
        Relationships: []
      }
      performance_settings: {
        Row: {
          created_at: string
          description: string | null
          id: string
          setting_key: string
          setting_value: string
          updated_at: string
          updated_by: string | null
          value_type: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          setting_key: string
          setting_value: string
          updated_at?: string
          updated_by?: string | null
          value_type?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          setting_key?: string
          setting_value?: string
          updated_at?: string
          updated_by?: string | null
          value_type?: string
        }
        Relationships: []
      }
      platform_downloads: {
        Row: {
          category: Database["public"]["Enums"]["download_category"]
          created_at: string
          created_by: string | null
          description: string | null
          display_order: number
          download_count: number
          file_name: string
          file_size: number
          id: string
          is_active: boolean
          mime_type: string | null
          storage_path: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category?: Database["public"]["Enums"]["download_category"]
          created_at?: string
          created_by?: string | null
          description?: string | null
          display_order?: number
          download_count?: number
          file_name: string
          file_size?: number
          id?: string
          is_active?: boolean
          mime_type?: string | null
          storage_path: string
          title: string
          updated_at?: string
        }
        Update: {
          category?: Database["public"]["Enums"]["download_category"]
          created_at?: string
          created_by?: string | null
          description?: string | null
          display_order?: number
          download_count?: number
          file_name?: string
          file_size?: number
          id?: string
          is_active?: boolean
          mime_type?: string | null
          storage_path?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      points_accrual_buckets: {
        Row: {
          campaign_id: string | null
          eligible_bids_remaining: number
          id: string
          rule_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          campaign_id?: string | null
          eligible_bids_remaining?: number
          id?: string
          rule_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          campaign_id?: string | null
          eligible_bids_remaining?: number
          id?: string
          rule_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "points_accrual_buckets_rule_id_fkey"
            columns: ["rule_id"]
            isOneToOne: false
            referencedRelation: "points_rules"
            referencedColumns: ["id"]
          },
        ]
      }
      points_bid_reconciliation_queue: {
        Row: {
          available_amount: number | null
          bid_id: string | null
          created_at: string
          id: string
          reason: string
          requested_amount: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          available_amount?: number | null
          bid_id?: string | null
          created_at?: string
          id?: string
          reason: string
          requested_amount: number
          user_id: string
        }
        Update: {
          available_amount?: number | null
          bid_id?: string | null
          created_at?: string
          id?: string
          reason?: string
          requested_amount?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "points_bid_reconciliation_queue_bid_id_fkey"
            columns: ["bid_id"]
            isOneToOne: false
            referencedRelation: "bids"
            referencedColumns: ["id"]
          },
        ]
      }
      points_ledger: {
        Row: {
          admin_id: string | null
          auction_id: string | null
          available_after: number
          available_before: number
          campaign_id: string | null
          created_at: string
          expires_at: string | null
          id: string
          idempotency_key: string | null
          metadata: NonNullable<Json>
          payment_id: string | null
          points_delta: number
          reason: string | null
          redemption_id: string | null
          reserved_after: number
          reserved_before: number
          rule_id: string | null
          settlement_id: string | null
          transaction_type: Database["public"]["Enums"]["points_ledger_type"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          admin_id?: string | null
          auction_id?: string | null
          available_after: number
          available_before: number
          campaign_id?: string | null
          created_at?: string
          expires_at?: string | null
          id?: string
          idempotency_key?: string | null
          metadata?: NonNullable<Json>
          payment_id?: string | null
          points_delta: number
          reason?: string | null
          redemption_id?: string | null
          reserved_after: number
          reserved_before: number
          rule_id?: string | null
          settlement_id?: string | null
          transaction_type: Database["public"]["Enums"]["points_ledger_type"]
          user_id: string
        }
        Update: {
          admin_id?: string | null
          auction_id?: string | null
          available_after?: number
          available_before?: number
          campaign_id?: string | null
          created_at?: string
          expires_at?: string | null
          id?: string
          idempotency_key?: string | null
          metadata?: NonNullable<Json>
          payment_id?: string | null
          points_delta?: number
          reason?: string | null
          redemption_id?: string | null
          reserved_after?: number
          reserved_before?: number
          rule_id?: string | null
          settlement_id?: string | null
          transaction_type?: Database["public"]["Enums"]["points_ledger_type"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "points_ledger_rule_id_fkey"
            columns: ["rule_id"]
            isOneToOne: false
            referencedRelation: "points_rules"
            referencedColumns: ["id"]
          },
        ]
      }
      points_program_settings_audit: {
        Row: {
          actor: string | null
          created_at: string
          id: string
          key: string
          new_value: string | null
          old_value: string | null
          table_type: string
        }
        ComputedFields: never
        Insert: {
          actor?: string | null
          created_at?: string
          id?: string
          key: string
          new_value?: string | null
          old_value?: string | null
          table_type: string
        }
        Update: {
          actor?: string | null
          created_at?: string
          id?: string
          key?: string
          new_value?: string | null
          old_value?: string | null
          table_type?: string
        }
        Relationships: []
      }
      points_program_settings_bool: {
        Row: {
          is_admin_only: boolean
          key: string
          updated_at: string
          updated_by: string | null
          value: boolean
        }
        ComputedFields: never
        Insert: {
          is_admin_only?: boolean
          key: string
          updated_at?: string
          updated_by?: string | null
          value: boolean
        }
        Update: {
          is_admin_only?: boolean
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: boolean
        }
        Relationships: []
      }
      points_program_settings_json: {
        Row: {
          is_admin_only: boolean
          key: string
          updated_at: string
          updated_by: string | null
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          is_admin_only?: boolean
          key: string
          updated_at?: string
          updated_by?: string | null
          value: NonNullable<Json>
        }
        Update: {
          is_admin_only?: boolean
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      points_program_settings_num: {
        Row: {
          is_admin_only: boolean
          key: string
          updated_at: string
          updated_by: string | null
          value: number
        }
        ComputedFields: never
        Insert: {
          is_admin_only?: boolean
          key: string
          updated_at?: string
          updated_by?: string | null
          value: number
        }
        Update: {
          is_admin_only?: boolean
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: number
        }
        Relationships: []
      }
      points_program_settings_time: {
        Row: {
          is_admin_only: boolean
          key: string
          updated_at: string
          updated_by: string | null
          value: string | null
        }
        ComputedFields: never
        Insert: {
          is_admin_only?: boolean
          key: string
          updated_at?: string
          updated_by?: string | null
          value?: string | null
        }
        Update: {
          is_admin_only?: boolean
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: string | null
        }
        Relationships: []
      }
      points_redemption_items: {
        Row: {
          created_at: string
          id: string
          internal_cost_snapshot: number | null
          item_id: string
          item_snapshot: NonNullable<Json>
          points_total: number
          points_unit: number
          quantity: number
          redemption_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          internal_cost_snapshot?: number | null
          item_id: string
          item_snapshot: NonNullable<Json>
          points_total: number
          points_unit: number
          quantity: number
          redemption_id: string
        }
        Update: {
          created_at?: string
          id?: string
          internal_cost_snapshot?: number | null
          item_id?: string
          item_snapshot?: NonNullable<Json>
          points_total?: number
          points_unit?: number
          quantity?: number
          redemption_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "points_redemption_items_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "points_store_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "points_redemption_items_redemption_id_fkey"
            columns: ["redemption_id"]
            isOneToOne: false
            referencedRelation: "points_redemptions"
            referencedColumns: ["id"]
          },
        ]
      }
      points_redemption_status_history: {
        Row: {
          actor: string | null
          created_at: string
          id: string
          new_status: Database["public"]["Enums"]["points_redemption_status"]
          old_status:
            | Database["public"]["Enums"]["points_redemption_status"]
            | null
          reason: string | null
          redemption_id: string
        }
        ComputedFields: never
        Insert: {
          actor?: string | null
          created_at?: string
          id?: string
          new_status: Database["public"]["Enums"]["points_redemption_status"]
          old_status?:
            | Database["public"]["Enums"]["points_redemption_status"]
            | null
          reason?: string | null
          redemption_id: string
        }
        Update: {
          actor?: string | null
          created_at?: string
          id?: string
          new_status?: Database["public"]["Enums"]["points_redemption_status"]
          old_status?:
            | Database["public"]["Enums"]["points_redemption_status"]
            | null
          reason?: string | null
          redemption_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "points_redemption_status_history_redemption_id_fkey"
            columns: ["redemption_id"]
            isOneToOne: false
            referencedRelation: "points_redemptions"
            referencedColumns: ["id"]
          },
        ]
      }
      points_redemptions: {
        Row: {
          admin_notes: string | null
          approved_at: string | null
          approved_by: string | null
          cancelled_at: string | null
          carrier: string | null
          created_at: string
          delivered_at: string | null
          id: string
          idempotency_key: string | null
          order_number: string
          rejected_at: string | null
          shipped_at: string | null
          shipping_address_snapshot: Json | null
          shipping_cost: number | null
          shipping_method: string | null
          status: Database["public"]["Enums"]["points_redemption_status"]
          total_points: number
          tracking_code: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          admin_notes?: string | null
          approved_at?: string | null
          approved_by?: string | null
          cancelled_at?: string | null
          carrier?: string | null
          created_at?: string
          delivered_at?: string | null
          id?: string
          idempotency_key?: string | null
          order_number?: string
          rejected_at?: string | null
          shipped_at?: string | null
          shipping_address_snapshot?: Json | null
          shipping_cost?: number | null
          shipping_method?: string | null
          status?: Database["public"]["Enums"]["points_redemption_status"]
          total_points: number
          tracking_code?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          admin_notes?: string | null
          approved_at?: string | null
          approved_by?: string | null
          cancelled_at?: string | null
          carrier?: string | null
          created_at?: string
          delivered_at?: string | null
          id?: string
          idempotency_key?: string | null
          order_number?: string
          rejected_at?: string | null
          shipped_at?: string | null
          shipping_address_snapshot?: Json | null
          shipping_cost?: number | null
          shipping_method?: string | null
          status?: Database["public"]["Enums"]["points_redemption_status"]
          total_points?: number
          tracking_code?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      points_reversal_cases: {
        Row: {
          bid_purchase_id: string | null
          created_at: string
          id: string
          lot_id: string | null
          metadata: NonNullable<Json>
          payment_id: string | null
          points_outstanding: number
          points_recovered: number
          points_to_reverse: number
          reason: string | null
          resolved_at: string | null
          resolved_by: string | null
          settlement_id: string | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          bid_purchase_id?: string | null
          created_at?: string
          id?: string
          lot_id?: string | null
          metadata?: NonNullable<Json>
          payment_id?: string | null
          points_outstanding?: number
          points_recovered?: number
          points_to_reverse?: number
          reason?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          settlement_id?: string | null
          status?: string
          user_id: string
        }
        Update: {
          bid_purchase_id?: string | null
          created_at?: string
          id?: string
          lot_id?: string | null
          metadata?: NonNullable<Json>
          payment_id?: string | null
          points_outstanding?: number
          points_recovered?: number
          points_to_reverse?: number
          reason?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          settlement_id?: string | null
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "points_reversal_cases_bid_purchase_id_fkey"
            columns: ["bid_purchase_id"]
            isOneToOne: false
            referencedRelation: "bid_purchases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "points_reversal_cases_lot_id_fkey"
            columns: ["lot_id"]
            isOneToOne: false
            referencedRelation: "bid_lots"
            referencedColumns: ["id"]
          },
        ]
      }
      points_rules: {
        Row: {
          active_from: string
          active_to: string | null
          bids_per_point: number
          campaign_id: string | null
          created_at: string
          created_by: string | null
          id: string
          is_active: boolean
          metadata: NonNullable<Json>
          multiplier: number
          name: string
          points_per_block: number
          rule_code: string
          updated_at: string
          version: number
        }
        ComputedFields: never
        Insert: {
          active_from?: string
          active_to?: string | null
          bids_per_point: number
          campaign_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          is_active?: boolean
          metadata?: NonNullable<Json>
          multiplier?: number
          name: string
          points_per_block: number
          rule_code: string
          updated_at?: string
          version: number
        }
        Update: {
          active_from?: string
          active_to?: string | null
          bids_per_point?: number
          campaign_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          is_active?: boolean
          metadata?: NonNullable<Json>
          multiplier?: number
          name?: string
          points_per_block?: number
          rule_code?: string
          updated_at?: string
          version?: number
        }
        Relationships: []
      }
      points_store_categories: {
        Row: {
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          name: string
          slug: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name: string
          slug: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name?: string
          slug?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      points_store_inventory_movements: {
        Row: {
          admin_id: string | null
          created_at: string
          id: string
          item_id: string
          movement_type: Database["public"]["Enums"]["points_inventory_movement_type"]
          quantity_delta: number
          reason: string | null
          redemption_id: string | null
          stock_after: number
          stock_before: number
        }
        ComputedFields: never
        Insert: {
          admin_id?: string | null
          created_at?: string
          id?: string
          item_id: string
          movement_type: Database["public"]["Enums"]["points_inventory_movement_type"]
          quantity_delta: number
          reason?: string | null
          redemption_id?: string | null
          stock_after: number
          stock_before: number
        }
        Update: {
          admin_id?: string | null
          created_at?: string
          id?: string
          item_id?: string
          movement_type?: Database["public"]["Enums"]["points_inventory_movement_type"]
          quantity_delta?: number
          reason?: string | null
          redemption_id?: string | null
          stock_after?: number
          stock_before?: number
        }
        Relationships: [
          {
            foreignKeyName: "points_store_inventory_movements_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "points_store_items"
            referencedColumns: ["id"]
          },
        ]
      }
      points_store_item_images: {
        Row: {
          alt: string | null
          created_at: string
          id: string
          item_id: string
          sort_order: number
          url: string
        }
        ComputedFields: never
        Insert: {
          alt?: string | null
          created_at?: string
          id?: string
          item_id: string
          sort_order?: number
          url: string
        }
        Update: {
          alt?: string | null
          created_at?: string
          id?: string
          item_id?: string
          sort_order?: number
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "points_store_item_images_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "points_store_items"
            referencedColumns: ["id"]
          },
        ]
      }
      points_store_item_price_history: {
        Row: {
          admin_id: string | null
          created_at: string
          id: string
          item_id: string
          new_cost_points: number
          old_cost_points: number | null
          reason: string | null
        }
        ComputedFields: never
        Insert: {
          admin_id?: string | null
          created_at?: string
          id?: string
          item_id: string
          new_cost_points: number
          old_cost_points?: number | null
          reason?: string | null
        }
        Update: {
          admin_id?: string | null
          created_at?: string
          id?: string
          item_id?: string
          new_cost_points?: number
          old_cost_points?: number | null
          reason?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "points_store_item_price_history_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "points_store_items"
            referencedColumns: ["id"]
          },
        ]
      }
      points_store_items: {
        Row: {
          brand: string | null
          category_id: string | null
          cost_points: number
          created_at: string
          dimensions: Json | null
          ends_at: string | null
          estimated_days: number | null
          featured: boolean
          free_shipping: boolean
          full_description: string | null
          id: string
          internal_cost_brl: number | null
          item_type: Database["public"]["Enums"]["points_store_item_type"]
          main_image_url: string | null
          model: string | null
          name: string
          on_demand: boolean
          per_user_limit: number | null
          reference_value_brl: number | null
          short_description: string | null
          sku: string | null
          slug: string
          starts_at: string | null
          status: Database["public"]["Enums"]["points_store_item_status"]
          stock_available: number | null
          stock_min: number
          stock_reserved: number
          stock_total: number
          supplier: string | null
          updated_at: string
          weight_g: number | null
        }
        ComputedFields: never
        Insert: {
          brand?: string | null
          category_id?: string | null
          cost_points: number
          created_at?: string
          dimensions?: Json | null
          ends_at?: string | null
          estimated_days?: number | null
          featured?: boolean
          free_shipping?: boolean
          full_description?: string | null
          id?: string
          internal_cost_brl?: number | null
          item_type?: Database["public"]["Enums"]["points_store_item_type"]
          main_image_url?: string | null
          model?: string | null
          name: string
          on_demand?: boolean
          per_user_limit?: number | null
          reference_value_brl?: number | null
          short_description?: string | null
          sku?: string | null
          slug: string
          starts_at?: string | null
          status?: Database["public"]["Enums"]["points_store_item_status"]
          stock_available?: never
          stock_min?: number
          stock_reserved?: number
          stock_total?: number
          supplier?: string | null
          updated_at?: string
          weight_g?: number | null
        }
        Update: {
          brand?: string | null
          category_id?: string | null
          cost_points?: number
          created_at?: string
          dimensions?: Json | null
          ends_at?: string | null
          estimated_days?: number | null
          featured?: boolean
          free_shipping?: boolean
          full_description?: string | null
          id?: string
          internal_cost_brl?: number | null
          item_type?: Database["public"]["Enums"]["points_store_item_type"]
          main_image_url?: string | null
          model?: string | null
          name?: string
          on_demand?: boolean
          per_user_limit?: number | null
          reference_value_brl?: number | null
          short_description?: string | null
          sku?: string | null
          slug?: string
          starts_at?: string | null
          status?: Database["public"]["Enums"]["points_store_item_status"]
          stock_available?: never
          stock_min?: number
          stock_reserved?: number
          stock_total?: number
          supplier?: string | null
          updated_at?: string
          weight_g?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "points_store_items_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "points_store_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      points_wallets: {
        Row: {
          available_points: number
          blocked_points: number
          created_at: string
          expired_points: number
          lifetime_earned: number
          lifetime_redeemed: number
          lifetime_reversed: number
          reserved_points: number
          status: Database["public"]["Enums"]["points_wallet_status"]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          available_points?: number
          blocked_points?: number
          created_at?: string
          expired_points?: number
          lifetime_earned?: number
          lifetime_redeemed?: number
          lifetime_reversed?: number
          reserved_points?: number
          status?: Database["public"]["Enums"]["points_wallet_status"]
          updated_at?: string
          user_id: string
        }
        Update: {
          available_points?: number
          blocked_points?: number
          created_at?: string
          expired_points?: number
          lifetime_earned?: number
          lifetime_redeemed?: number
          lifetime_reversed?: number
          reserved_points?: number
          status?: Database["public"]["Enums"]["points_wallet_status"]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      product_templates: {
        Row: {
          bid_cost: number | null
          bid_increment: number | null
          category: string | null
          created_at: string | null
          description: string | null
          id: string
          image_key: string | null
          image_source: string
          image_url: string | null
          is_active: boolean | null
          market_value: number | null
          min_hours_between_appearances: number
          revenue_target: number | null
          starting_price: number | null
          tier: string
          times_used: number | null
          title: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          bid_cost?: number | null
          bid_increment?: number | null
          category?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          image_key?: string | null
          image_source?: string
          image_url?: string | null
          is_active?: boolean | null
          market_value?: number | null
          min_hours_between_appearances?: number
          revenue_target?: number | null
          starting_price?: number | null
          tier?: string
          times_used?: number | null
          title: string
          updated_at?: string | null
        }
        Update: {
          bid_cost?: number | null
          bid_increment?: number | null
          category?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          image_key?: string | null
          image_source?: string
          image_url?: string | null
          is_active?: boolean | null
          market_value?: number | null
          min_hours_between_appearances?: number
          revenue_target?: number | null
          starting_price?: number | null
          tier?: string
          times_used?: number | null
          title?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          address_city: string | null
          address_complement: string | null
          address_neighborhood: string | null
          address_number: string | null
          address_state: string | null
          address_street: string | null
          address_zip: string | null
          avatar_url: string | null
          bettor_contract_accepted_at: string | null
          bettor_contract_version: string | null
          bids_balance: number | null
          birth_date: string | null
          block_reason: string | null
          blocked_at: string | null
          blocked_by: string | null
          cep: string | null
          city: string | null
          company_name: string | null
          complement: string | null
          cpf: string | null
          created_at: string
          document_type: string
          email: string | null
          full_name: string | null
          id: string
          is_admin: boolean | null
          is_blocked: boolean | null
          is_bot: boolean | null
          is_test_account: boolean
          neighborhood: string | null
          number: string | null
          phone: string | null
          profile_complete: boolean
          referred_by_partner_code: string | null
          signup_bonus_amount: number | null
          signup_bonus_date: string | null
          signup_bonus_received: boolean | null
          state: string | null
          street: string | null
          updated_at: string
          user_id: string
          _profile_data_complete: boolean | null
        }
        ComputedFields: "_profile_data_complete"
        Insert: {
          address_city?: string | null
          address_complement?: string | null
          address_neighborhood?: string | null
          address_number?: string | null
          address_state?: string | null
          address_street?: string | null
          address_zip?: string | null
          avatar_url?: string | null
          bettor_contract_accepted_at?: string | null
          bettor_contract_version?: string | null
          bids_balance?: number | null
          birth_date?: string | null
          block_reason?: string | null
          blocked_at?: string | null
          blocked_by?: string | null
          cep?: string | null
          city?: string | null
          company_name?: string | null
          complement?: string | null
          cpf?: string | null
          created_at?: string
          document_type?: string
          email?: string | null
          full_name?: string | null
          id?: string
          is_admin?: boolean | null
          is_blocked?: boolean | null
          is_bot?: boolean | null
          is_test_account?: boolean
          neighborhood?: string | null
          number?: string | null
          phone?: string | null
          profile_complete?: boolean
          referred_by_partner_code?: string | null
          signup_bonus_amount?: number | null
          signup_bonus_date?: string | null
          signup_bonus_received?: boolean | null
          state?: string | null
          street?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          address_city?: string | null
          address_complement?: string | null
          address_neighborhood?: string | null
          address_number?: string | null
          address_state?: string | null
          address_street?: string | null
          address_zip?: string | null
          avatar_url?: string | null
          bettor_contract_accepted_at?: string | null
          bettor_contract_version?: string | null
          bids_balance?: number | null
          birth_date?: string | null
          block_reason?: string | null
          blocked_at?: string | null
          blocked_by?: string | null
          cep?: string | null
          city?: string | null
          company_name?: string | null
          complement?: string | null
          cpf?: string | null
          created_at?: string
          document_type?: string
          email?: string | null
          full_name?: string | null
          id?: string
          is_admin?: boolean | null
          is_blocked?: boolean | null
          is_bot?: boolean | null
          is_test_account?: boolean
          neighborhood?: string | null
          number?: string | null
          phone?: string | null
          profile_complete?: boolean
          referred_by_partner_code?: string | null
          signup_bonus_amount?: number | null
          signup_bonus_date?: string | null
          signup_bonus_received?: boolean | null
          state?: string | null
          street?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      referral_bonuses: {
        Row: {
          available_at: string | null
          blocked_reason: string | null
          bonus_percentage: number
          bonus_value: number
          created_at: string
          id: string
          package_value: number
          purchase_id: string | null
          referred_user_id: string
          referrer_user_id: string
          status: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          available_at?: string | null
          blocked_reason?: string | null
          bonus_percentage?: number
          bonus_value: number
          created_at?: string
          id?: string
          package_value: number
          purchase_id?: string | null
          referred_user_id: string
          referrer_user_id: string
          status?: string
          used_at?: string | null
        }
        Update: {
          available_at?: string | null
          blocked_reason?: string | null
          bonus_percentage?: number
          bonus_value?: number
          created_at?: string
          id?: string
          package_value?: number
          purchase_id?: string | null
          referred_user_id?: string
          referrer_user_id?: string
          status?: string
          used_at?: string | null
        }
        Relationships: []
      }
      referral_level_config: {
        Row: {
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          level: number
          percentage: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          level: number
          percentage?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          level?: number
          percentage?: number
          updated_at?: string
        }
        Relationships: []
      }
      referral_links: {
        Row: {
          campaign_slug: string | null
          created_at: string
          id: string
          is_active: boolean
          metadata: NonNullable<Json>
          partner_user_id: string
          referral_code: string
          source: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          campaign_slug?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          metadata?: NonNullable<Json>
          partner_user_id: string
          referral_code: string
          source?: string
          updated_at?: string
        }
        Update: {
          campaign_slug?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          metadata?: NonNullable<Json>
          partner_user_id?: string
          referral_code?: string
          source?: string
          updated_at?: string
        }
        Relationships: []
      }
      settlement_acceptances: {
        Row: {
          accepted_at: string
          browser: string | null
          declaration_text: string
          device: string | null
          discounts: number
          gross_amount: number
          id: string
          ip_address: unknown
          liquidation_type: string
          net_amount: number
          os: string | null
          partner_contract_id: string
          penalty: number
          processing_error: string | null
          processing_status: string
          quote_id: string | null
          receipt_html: string | null
          route: string | null
          termination_id: string | null
          terms_hash: string
          terms_text: string
          terms_version: string
          user_agent: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string
          browser?: string | null
          declaration_text: string
          device?: string | null
          discounts: number
          gross_amount: number
          id?: string
          ip_address?: unknown
          liquidation_type: string
          net_amount: number
          os?: string | null
          partner_contract_id: string
          penalty: number
          processing_error?: string | null
          processing_status?: string
          quote_id?: string | null
          receipt_html?: string | null
          route?: string | null
          termination_id?: string | null
          terms_hash: string
          terms_text: string
          terms_version: string
          user_agent?: string | null
          user_id: string
        }
        Update: {
          accepted_at?: string
          browser?: string | null
          declaration_text?: string
          device?: string | null
          discounts?: number
          gross_amount?: number
          id?: string
          ip_address?: unknown
          liquidation_type?: string
          net_amount?: number
          os?: string | null
          partner_contract_id?: string
          penalty?: number
          processing_error?: string | null
          processing_status?: string
          quote_id?: string | null
          receipt_html?: string | null
          route?: string | null
          termination_id?: string | null
          terms_hash?: string
          terms_text?: string
          terms_version?: string
          user_agent?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "settlement_acceptances_quote_id_fkey"
            columns: ["quote_id"]
            isOneToOne: false
            referencedRelation: "settlement_quotes"
            referencedColumns: ["id"]
          },
        ]
      }
      settlement_quotes: {
        Row: {
          consumed_at: string | null
          created_at: string
          discounts: number
          expires_at: string
          gross_amount: number
          id: string
          liquidation_type: string
          net_amount: number
          partner_contract_id: string
          penalty: number
          termination_id: string | null
          terms_hash: string
          terms_text: string
          terms_version: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          consumed_at?: string | null
          created_at?: string
          discounts?: number
          expires_at: string
          gross_amount?: number
          id?: string
          liquidation_type: string
          net_amount?: number
          partner_contract_id: string
          penalty?: number
          termination_id?: string | null
          terms_hash: string
          terms_text: string
          terms_version: string
          user_id: string
        }
        Update: {
          consumed_at?: string | null
          created_at?: string
          discounts?: number
          expires_at?: string
          gross_amount?: number
          id?: string
          liquidation_type?: string
          net_amount?: number
          partner_contract_id?: string
          penalty?: number
          termination_id?: string | null
          terms_hash?: string
          terms_text?: string
          terms_version?: string
          user_id?: string
        }
        Relationships: []
      }
      signup_risk_events: {
        Row: {
          created_at: string
          email_notified_at: string | null
          id: string
          reasons: string[]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email_notified_at?: string | null
          id?: string
          reasons: string[]
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          email_notified_at?: string | null
          id?: string
          reasons?: string[]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      system_settings: {
        Row: {
          created_at: string
          description: string | null
          id: string
          setting_key: string
          setting_type: string
          setting_value: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          setting_key: string
          setting_type?: string
          setting_value: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          setting_key?: string
          setting_type?: string
          setting_value?: string
          updated_at?: string
        }
        Relationships: []
      }
      system_settings_audit: {
        Row: {
          changed_at: string
          changed_by: string | null
          id: string
          new_value: string
          old_value: string | null
          setting_key: string
        }
        ComputedFields: never
        Insert: {
          changed_at?: string
          changed_by?: string | null
          id?: string
          new_value: string
          old_value?: string | null
          setting_key: string
        }
        Update: {
          changed_at?: string
          changed_by?: string | null
          id?: string
          new_value?: string
          old_value?: string | null
          setting_key?: string
        }
        Relationships: []
      }
      tracking_events: {
        Row: {
          created_at: string
          event_type: string
          fraud_flags: NonNullable<Json>
          id: string
          ip_hash: string | null
          is_qualified: boolean
          is_suspicious: boolean
          landing_url: string | null
          metadata: NonNullable<Json>
          partner_user_id: string | null
          referral_code: string | null
          referrer: string | null
          session_id: string | null
          ua_hash: string | null
          utm_campaign: string | null
          utm_content: string | null
          utm_medium: string | null
          utm_source: string | null
          utm_term: string | null
          visitor_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_type: string
          fraud_flags?: NonNullable<Json>
          id?: string
          ip_hash?: string | null
          is_qualified?: boolean
          is_suspicious?: boolean
          landing_url?: string | null
          metadata?: NonNullable<Json>
          partner_user_id?: string | null
          referral_code?: string | null
          referrer?: string | null
          session_id?: string | null
          ua_hash?: string | null
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          utm_term?: string | null
          visitor_id?: string | null
        }
        Update: {
          created_at?: string
          event_type?: string
          fraud_flags?: NonNullable<Json>
          id?: string
          ip_hash?: string | null
          is_qualified?: boolean
          is_suspicious?: boolean
          landing_url?: string | null
          metadata?: NonNullable<Json>
          partner_user_id?: string | null
          referral_code?: string | null
          referrer?: string | null
          session_id?: string | null
          ua_hash?: string | null
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          utm_term?: string | null
          visitor_id?: string | null
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      weekly_revenue_snapshots: {
        Row: {
          closed_at: string | null
          created_at: string
          gross_revenue: number
          id: string
          is_closed: boolean
          is_manual: boolean | null
          manual_base: string | null
          manual_description: string | null
          manual_percentage: number | null
          partner_fund_percentage: number
          partner_fund_value: number
          period_end: string | null
          period_start: string
        }
        ComputedFields: never
        Insert: {
          closed_at?: string | null
          created_at?: string
          gross_revenue: number
          id?: string
          is_closed?: boolean
          is_manual?: boolean | null
          manual_base?: string | null
          manual_description?: string | null
          manual_percentage?: number | null
          partner_fund_percentage?: number
          partner_fund_value: number
          period_end?: string | null
          period_start: string
        }
        Update: {
          closed_at?: string | null
          created_at?: string
          gross_revenue?: number
          id?: string
          is_closed?: boolean
          is_manual?: boolean | null
          manual_base?: string | null
          manual_description?: string | null
          manual_percentage?: number | null
          partner_fund_percentage?: number
          partner_fund_value?: number
          period_end?: string | null
          period_start?: string
        }
        Relationships: []
      }
      withdrawal_allocations: {
        Row: {
          balance_type: string
          confirmed_amount: number
          confirmed_at: string | null
          contract_id: string | null
          created_at: string
          id: string
          released_at: string | null
          reserved_amount: number
          reserved_at: string
          source_ref: string | null
          status: string
          wallet_transaction_id: string | null
          wallet_user_id: string | null
          withdrawal_id: string
        }
        ComputedFields: never
        Insert: {
          balance_type: string
          confirmed_amount?: number
          confirmed_at?: string | null
          contract_id?: string | null
          created_at?: string
          id?: string
          released_at?: string | null
          reserved_amount: number
          reserved_at?: string
          source_ref?: string | null
          status?: string
          wallet_transaction_id?: string | null
          wallet_user_id?: string | null
          withdrawal_id: string
        }
        Update: {
          balance_type?: string
          confirmed_amount?: number
          confirmed_at?: string | null
          contract_id?: string | null
          created_at?: string
          id?: string
          released_at?: string | null
          reserved_amount?: number
          reserved_at?: string
          source_ref?: string | null
          status?: string
          wallet_transaction_id?: string | null
          wallet_user_id?: string | null
          withdrawal_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "withdrawal_allocations_contract_id_fkey"
            columns: ["contract_id"]
            isOneToOne: false
            referencedRelation: "partner_contracts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "withdrawal_allocations_withdrawal_id_fkey"
            columns: ["withdrawal_id"]
            isOneToOne: false
            referencedRelation: "partner_withdrawals"
            referencedColumns: ["id"]
          },
        ]
      }
      withdrawal_integrity_issues: {
        Row: {
          details: NonNullable<Json>
          detected_at: string
          id: string
          issue: string
          withdrawal_id: string
        }
        ComputedFields: never
        Insert: {
          details?: NonNullable<Json>
          detected_at?: string
          id?: string
          issue: string
          withdrawal_id: string
        }
        Update: {
          details?: NonNullable<Json>
          detected_at?: string
          id?: string
          issue?: string
          withdrawal_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "withdrawal_integrity_issues_withdrawal_id_fkey"
            columns: ["withdrawal_id"]
            isOneToOne: false
            referencedRelation: "partner_withdrawals"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      expansion_career_ledger_events: {
        Row: {
          classification: string | null
          contract_id: string | null
          counts_as_career_gross: boolean | null
          created_at: string | null
          cutoff_at: string | null
          has_reversal_line: boolean | null
          ledger_id: string | null
          plan_name_canonical: string | null
          plan_name_original: string | null
          points: number | null
          recommendation: string | null
          reverses_id: string | null
          source: string | null
          source_ref: string | null
          status: string | null
          user_id: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "expansion_points_ledger_contract_id_fkey"
            columns: ["contract_id"]
            isOneToOne: false
            referencedRelation: "partner_contracts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expansion_points_ledger_reverses_id_fkey"
            columns: ["reverses_id"]
            isOneToOne: false
            referencedRelation: "expansion_career_ledger_events"
            referencedColumns: ["ledger_id"]
          },
          {
            foreignKeyName: "expansion_points_ledger_reverses_id_fkey"
            columns: ["reverses_id"]
            isOneToOne: false
            referencedRelation: "expansion_points_ledger"
            referencedColumns: ["id"]
          },
        ]
      }
      expansion_career_ledger_net: {
        Row: {
          classification: string | null
          contract_id: string | null
          event_created_at: string | null
          gross_points: number | null
          has_reversal_anomaly: boolean | null
          is_fully_reversed: boolean | null
          ledger_id: string | null
          net_points: number | null
          plan_name_canonical: string | null
          reversal_count: number | null
          reversed_points: number | null
          source_id: string | null
          source_ref: string | null
          source_type: string | null
          user_id: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      expansion_career_reversal_anomalies: {
        Row: {
          anomaly_type: string | null
          excess_points: number | null
          original_ledger_id: string | null
          original_points: number | null
          recommendation: string | null
          reversal_ledger_ids: string[] | null
          severity: string | null
          total_reversed_points: number | null
          user_id: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      expansion_plan_name_alerts: {
        Row: {
          normalized_value: string | null
          occurrences: number | null
          original_value: string | null
          recommendation: string | null
          sample_record_id: string | null
          severity: string | null
          source_column: string | null
          source_table: string | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      _bot_finalize_auction: {
        Args: {
          p_auction_id: string
          p_current_time: string
          p_finish_reason: string
          p_title: string
        }
        Returns: undefined
      }
      _cajupay_apply_paid_without_additions: {
        Args: {
          p_amount: number
          p_charge_id: string
          p_confirmed_at?: string
          p_cpf: string
          p_tx_id: string
        }
        Returns: Json
      }
      _check_contract_version_status_impl: {
        Args: { p_user_id?: string }
        Returns: Json
      }
      _enqueue_signup_risk_alert: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      _ensure_partner_referral_bonuses_impl: {
        Args: { p_contract_id: string }
        Returns: undefined
      }
      _get_auction_financials_impl: {
        Args: { auction_uuid: string }
        Returns: {
          auction_id: string
          bot_bids_count: number
          bot_bids_percentage: number
          current_price: number
          market_value: number
          profit_margin: number
          real_revenue: number
          revenue_target: number
          roi_percentage: number
          status: string
          target_percentage: number
          title: string
          total_bids_count: number
          user_bids_count: number
          user_bids_percentage: number
        }[]
      }
      _get_auction_participants_impl: {
        Args: { auction_uuid: string }
        Returns: {
          avg_time_between_bids: string
          bid_count: number
          first_bid_at: string
          is_bot: boolean
          last_bid_at: string
          total_spent: number
          user_id: string
          user_name: string
        }[]
      }
      _get_binary_tree_impl: {
        Args: { p_contract_id: string; p_depth?: number }
        Returns: Json
      }
      _get_financial_summary_filtered_impl: {
        Args: { end_date?: string; real_only?: boolean; start_date?: string }
        Returns: {
          active_auctions: number
          auction_revenue: number
          average_auction_revenue: number
          bot_bids: number
          conversion_rate: number
          finished_auctions: number
          package_revenue: number
          paying_users: number
          total_auctions: number
          total_bids: number
          total_revenue: number
          total_users: number
          user_bids: number
        }[]
      }
      _get_hourly_activity_impl: {
        Args: Record<PropertyKey, never>
        Returns: {
          bid_count: number
          day_of_week: number
          hour_of_day: number
          revenue: number
          user_count: number
        }[]
      }
      _get_revenue_trends_filtered_impl: {
        Args: { end_date?: string; real_only?: boolean; start_date?: string }
        Returns: {
          auction_revenue: number
          bids_count: number
          date_period: string
          package_revenue: number
          total_revenue: number
        }[]
      }
      _get_user_analytics_impl: {
        Args: { user_uuid: string }
        Returns: {
          auctions_participated: number
          auctions_won: number
          avg_bid_cost: number
          email: string
          favorite_time_slot: string
          first_activity: string
          full_name: string
          is_bot: boolean
          last_activity: string
          total_bids: number
          total_spent: number
          user_classification: string
          user_id: string
        }[]
      }
      _get_user_orders_impl: {
        Args: { user_uuid: string }
        Returns: {
          auction_id: string
          created_at: string
          estimated_delivery: string
          final_price: number
          id: string
          market_value: number
          payment_method: string
          product_name: string
          savings: number
          status: string
          tracking_code: string
          updated_at: string
        }[]
      }
      _is_active_manager_affiliate: {
        Args: { _affiliate_id: string }
        Returns: boolean
      }
      _is_blocked_email: { Args: { p_email: string }; Returns: boolean }
      _is_finance_reader: { Args: { _uid: string }; Returns: boolean }
      _is_privileged_writer: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      _is_valid_cnpj: { Args: { p: string }; Returns: boolean }
      _is_valid_cpf: { Args: { p: string }; Returns: boolean }
      _magenpay_apply_paid_without_additions: {
        Args: {
          p_amount: number
          p_charge_id: string
          p_confirmed_at?: string
          p_cpf: string
          p_tx_id: string
        }
        Returns: Json
      }
      _mercadopago_apply_paid_without_additions: {
        Args: {
          p_amount: number
          p_charge_id: string
          p_confirmed_at?: string
          p_cpf: string
          p_tx_id: string
        }
        Returns: Json
      }
      _points_ensure_wallet: { Args: { p_user: string }; Returns: undefined }
      _preview_binary_cycle_closure_impl: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      _profile_data_complete: {
        Args: {
          p: Omit<
            Database["public"]["Tables"]["profiles"]["Row"],
            Database["public"]["Tables"]["profiles"]["ComputedFields"]
          >
        }
        Returns: boolean
      }
      _request_role: { Args: Record<PropertyKey, never>; Returns: string }
      _schedule_bot_only_finalization: {
        Args: { p_auction_id: string; p_reason: string; p_title: string }
        Returns: string
      }
      _signup_phone_is_fake: { Args: { p_phone: string }; Returns: boolean }
      _signup_phone_limit_reached: {
        Args: { p_count: number; p_limit: number }
        Returns: boolean
      }
      _signup_suspicion_reasons: {
        Args: {
          p_address_matches: number
          p_email: string
          p_name: string
          p_phone: string
          p_phone_matches: number
          p_recent_signups: number
        }
        Returns: string[]
      }
      _signup_validate_phone: { Args: { p_phone: string }; Returns: undefined }
      add_business_days: {
        Args: { p_days: number; p_ts: string }
        Returns: string
      }
      admin_adjust_affiliate_balance: {
        Args: {
          _admin_name: string
          _affiliate_id: string
          _amount: number
          _reason: string
        }
        Returns: number
      }
      admin_get_cron_jobs_status: {
        Args: Record<PropertyKey, never>
        Returns: {
          active: boolean
          duration_ms: number
          jobid: number
          jobname: string
          last_end: string
          last_return_message: string
          last_start: string
          last_status: string
          schedule: string
        }[]
      }
      admin_get_partner_display_names: {
        Args: { partner_ids: string[] }
        Returns: {
          affiliate_code: string
          display_name: string
          email: string
          full_name: string
          id: string
          referral_code: string
        }[]
      }
      admin_get_signup_risks: {
        Args: { p_limit?: number; p_offset?: number }
        Returns: Json
      }
      admin_preview_partner_sponsor_transfer: {
        Args: { p_contract_id: string }
        Returns: Json
      }
      admin_recalculate_week: { Args: { p_week_start: string }; Returns: Json }
      admin_release_stuck_auctions: {
        Args: { p_ids: string[] }
        Returns: {
          auction_id: string
          new_ends_at: string
        }[]
      }
      admin_set_credit_line:
        | {
            Args: {
              _default_term_days?: number
              _limit_amount: number
              _notes?: string
              _status?: string
              _user_id: string
            }
            Returns: string
          }
        | {
            Args: {
              _clear_valid_until?: boolean
              _default_term_days?: number
              _limit_amount: number
              _notes?: string
              _status?: string
              _user_id: string
              _valid_until?: string
            }
            Returns: string
          }
      admin_set_finance_director: {
        Args: { _enabled: boolean; _user_id: string }
        Returns: undefined
      }
      admin_set_referral_bonus_override: {
        Args: {
          p_is_active: boolean
          p_percentage: number
          p_reason: string
          p_user_id: string
        }
        Returns: undefined
      }
      admin_settle_credit_debt: {
        Args: {
          _amount?: number
          _debt_id: string
          _notes?: string
          _write_off?: boolean
        }
        Returns: boolean
      }
      admin_transfer_partner_sponsor: {
        Args: {
          p_cancel_pending_bonuses?: boolean
          p_contract_id: string
          p_new_sponsor_user_id: string
          p_reason?: string
          p_remove_from_binary?: boolean
          p_reverse_available_bonuses?: boolean
        }
        Returns: Json
      }
      affiliate_click_breakdown: {
        Args: { p_affiliate_ids?: string[] }
        Returns: {
          affiliate_id: string
          automated: number
          inconclusive: number
          inferred: number
          measured_legacy: number
          measured_new: number
          total_clicks: number
        }[]
      }
      archive_old_finished_auctions: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      attribute_conversion: {
        Args: {
          p_conversion_id: string
          p_conversion_type: string
          p_metadata?: Json
          p_user_id: string
          p_visitor_id?: string
        }
        Returns: Json
      }
      bot_protection_loop: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      bot_protection_loop_safe: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      bot_tick: { Args: Record<PropertyKey, never>; Returns: undefined }
      bot_tick_safe: { Args: Record<PropertyKey, never>; Returns: undefined }
      cajupay_apply_paid: {
        Args: {
          p_amount: number
          p_charge_id: string
          p_confirmed_at?: string
          p_cpf: string
          p_tx_id: string
        }
        Returns: Json
      }
      cajupay_claim_pending: {
        Args: Record<PropertyKey, never>
        Returns: {
          amount: number
          attempts: number
          created_at: string
          external_reference: string
          id: string
          last_error: string | null
          lease_until: string | null
          next_retry_at: string
          payer_cpf: string
          pix_copy_paste: string | null
          processed_at: string | null
          retry_until: string
          snapshot: NonNullable<Json>
          status: string
          tx_id: string
          updated_at: string
          user_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "cajupay_charges"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      cajupay_consume_recovery_ticket: {
        Args: { p_ticket: string }
        Returns: boolean
      }
      cajupay_refresh_recovery: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      calculate_all_partner_weekly_scores: {
        Args: { p_week_start: string }
        Returns: Json
      }
      calculate_early_termination: {
        Args: { p_partner_contract_id: string }
        Returns: Json
      }
      calculate_partner_weekly_score: {
        Args: { p_partner_user_id: string; p_week_start: string }
        Returns: Json
      }
      check_affiliate_code_availability: {
        Args: { code_to_check: string }
        Returns: boolean
      }
      check_contract_version_status: {
        Args: { p_user_id?: string }
        Returns: Json
      }
      cleanup_old_bids_batch: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      close_binary_cycle: {
        Args: { p_admin_id: string; p_notes?: string }
        Returns: Json
      }
      commit_bid_lot_consumptions: {
        Args: { p_bid_id: string; p_rows: Json }
        Returns: undefined
      }
      complete_oauth_profile:
        | {
            Args: {
              p_affiliate_referral_code?: string
              p_birth_date: string
              p_cep: string
              p_city: string
              p_complement: string
              p_cpf: string
              p_full_name: string
              p_neighborhood: string
              p_number: string
              p_partner_referral_code?: string
              p_phone: string
              p_state: string
              p_street: string
            }
            Returns: Json
          }
        | {
            Args: {
              p_affiliate_referral_code?: string
              p_birth_date: string
              p_cep: string
              p_city: string
              p_company_name?: string
              p_complement: string
              p_cpf: string
              p_document_type?: string
              p_full_name: string
              p_neighborhood: string
              p_number: string
              p_partner_referral_code?: string
              p_phone: string
              p_state: string
              p_street: string
            }
            Returns: Json
          }
      consume_bid_lots: {
        Args: { p_amount: number; p_user_id: string }
        Returns: undefined
      }
      consume_bid_lots_for_bid: {
        Args: { p_amount: number; p_bid_id: string; p_user_id: string }
        Returns: boolean
      }
      consume_internal_function_ticket: {
        Args: { p_purpose: string; p_ticket: string }
        Returns: boolean
      }
      create_internal_function_ticket: {
        Args: { p_purpose: string }
        Returns: string
      }
      credit_paid_bid_purchase: {
        Args: {
          p_amount_paid: number
          p_bid_purchase_id: string
          p_bids_amount: number
          p_external_payment_id: string
          p_gateway_account_id: string
          p_gateway_event_id: string
          p_gateway_payload_hash: string
          p_payment_confirmed_at: string
          p_payment_created_at: string
          p_payment_environment: string
          p_payment_gateway: string
          p_user_id: string
          p_webhook_received_at?: string
        }
        Returns: Json
      }
      credit_purchase_bids: {
        Args: { p_amount: number; p_purchase_id?: string; p_user_id: string }
        Returns: number
      }
      credit_referral_bonus_to_network_wallet: {
        Args: { _bonus_id: string; _note?: string }
        Returns: Json
      }
      current_server_time: { Args: Record<PropertyKey, never>; Returns: string }
      decrement_auction_timers: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      ensure_affiliate_commission_for_purchase: {
        Args: { p_purchase_id: string }
        Returns: Json
      }
      ensure_partner_referral_bonuses: {
        Args: { p_contract_id: string }
        Returns: undefined
      }
      execute_overdue_bot_bids: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      execute_overdue_bot_bids_safe: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      execute_panic_bids: { Args: Record<PropertyKey, never>; Returns: Json }
      expansion_admin_adjustments: { Args: { _limit?: number }; Returns: Json }
      expansion_admin_alert: {
        Args: { _message: string; _ref: string; _title: string }
        Returns: number
      }
      expansion_admin_audit_log: { Args: { _limit?: number }; Returns: Json }
      expansion_admin_broadcast: {
        Args: {
          _audience?: string
          _link?: string
          _message: string
          _title: string
        }
        Returns: Json
      }
      expansion_admin_cancel_career_config: {
        Args: { _reason: string; _version_id: string }
        Returns: Json
      }
      expansion_admin_career_config_versions: {
        Args: Record<PropertyKey, never>
        Returns: {
          cancellation_reason: string | null
          cancelled_at: string | null
          cancelled_by: string | null
          change_reason: string
          config_data: NonNullable<Json>
          config_hash: string
          created_at: string | null
          created_by: string | null
          dry_run_impact_snapshot: Json | null
          effective_from: string
          id: string
          published_at: string | null
          published_by: string | null
          status: Database["public"]["Enums"]["expansion_config_status"]
          version_number: number
        }[]
        SetofOptions: {
          from: "*"
          to: "expansion_career_config_versions"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      expansion_admin_close_week: {
        Args: { _period_start: string; _reason: string }
        Returns: Json
      }
      expansion_admin_communications: {
        Args: { _limit?: number }
        Returns: Json
      }
      expansion_admin_create_career_config_draft: {
        Args: {
          _change_reason: string
          _config_data: Json
          _effective_from: string
        }
        Returns: string
      }
      expansion_admin_evaluate_career: {
        Args: { _mode?: string; _reason?: string; _user_id?: string }
        Returns: Json
      }
      expansion_admin_get_career_preview: {
        Args: { _as_of?: string; _user_id: string }
        Returns: Json
      }
      expansion_admin_integrity_check: {
        Args: { _limit?: number }
        Returns: {
          code: string
          detail: string
          partner_name: string
          period_start: string
          reference: string
          severity: string
          title: string
          user_id: string
        }[]
      }
      expansion_admin_orchestration: {
        Args: { _limit?: number }
        Returns: {
          career_dry_run_status: string
          career_official_status: string
          career_run_id: string | null
          close_run_id: string | null
          close_status: string
          created_at: string
          current_stage: string | null
          error_summary: string | null
          final_audit_status: string
          financial_audit_status: string
          finished_at: string | null
          id: string
          metadata: NonNullable<Json>
          next_retry_at: string | null
          notification_status: string
          orchestration_reference: string
          period_end: string
          period_start: string
          release_status: string
          retry_count: number
          stages: NonNullable<Json>
          started_at: string
          status: string
          summary: NonNullable<Json>
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "expansion_orchestration_runs"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      expansion_admin_orchestration_action: {
        Args: { _action?: string; _period_start: string }
        Returns: Json
      }
      expansion_admin_overview: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      expansion_admin_partner_points: {
        Args: { _limit?: number; _search?: string }
        Returns: {
          bonus_calculated: number
          bonus_released_wallet: number
          expansion_payout_total: number
          largest_team_points: number
          last_period_start: string
          other_teams_points: number
          partner_name: string
          points_available: number
          points_consumed: number
          points_gross: number
          points_reversed: number
          snapshots_count: number
          teams_count: number
          user_id: string
          vqe_estimate: number
          wallet_credit_total: number
        }[]
      }
      expansion_admin_periods: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      expansion_admin_preview_close: {
        Args: { _period_start?: string }
        Returns: Json
      }
      expansion_admin_preview_config_impact: {
        Args: { _draft_id: string }
        Returns: Json
      }
      expansion_admin_publish_career_config: {
        Args: { _change_reason: string; _draft_id: string }
        Returns: Json
      }
      expansion_admin_runs: {
        Args: { _origin?: string; _period_start?: string; _status?: string }
        Returns: Json
      }
      expansion_admin_snapshots: {
        Args: { _period_start?: string; _search?: string }
        Returns: Json
      }
      expansion_admin_update_settings: {
        Args: { _reason?: string; _settings: Json }
        Returns: Json
      }
      expansion_bahia_today: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      expansion_career_config_at: { Args: { _as_of?: string }; Returns: Json }
      expansion_career_config_snapshot: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      expansion_career_config_validate_json: {
        Args: { _config: Json }
        Returns: Json
      }
      expansion_career_ledger_net_rows: {
        Args: Record<PropertyKey, never>
        Returns: {
          classification: string
          contract_id: string
          event_created_at: string
          gross_points: number
          has_reversal_anomaly: boolean
          is_fully_reversed: boolean
          ledger_id: string
          net_points: number
          plan_name_canonical: string
          reversal_count: number
          reversed_points: number
          source_id: string
          source_ref: string
          source_type: string
          user_id: string
        }[]
      }
      expansion_career_ledger_net_rows_as_of: {
        Args: { _as_of: string }
        Returns: {
          classification: string
          contract_id: string
          event_created_at: string
          gross_points: number
          has_reversal_anomaly: boolean
          is_fully_reversed: boolean
          ledger_id: string
          net_points: number
          plan_name_canonical: string
          reversal_count: number
          reversed_points: number
          source_id: string
          source_ref: string
          source_type: string
          user_id: string
        }[]
      }
      expansion_career_points: {
        Args: { _user_id?: string }
        Returns: {
          authorized_prelaunch_event_count: number
          calculated_at: string
          gross_career_points: number
          largest_team_points: number
          largest_team_share_percent: number
          net_career_points: number
          official_event_count: number
          other_teams_points: number
          qualified_teams: number
          reversal_count: number
          reversed_career_points: number
          teams_with_positive_points: number
          user_id: string
        }[]
      }
      expansion_career_points_as_of: {
        Args: { _as_of: string; _user_id: string }
        Returns: {
          calculated_at: string
          gross_career_points: number
          largest_team_points: number
          largest_team_share_percent: number
          net_career_points: number
          other_teams_points: number
          qualified_teams: number
          reversed_career_points: number
          teams_with_positive_points: number
          user_id: string
        }[]
      }
      expansion_career_points_by_team: {
        Args: { _user_id?: string }
        Returns: {
          ancestor_user_id: string
          first_valid_event_at: string
          gross_career_points: number
          is_qualified_team: boolean
          last_valid_event_at: string
          net_career_points: number
          real_active_partner_count: number
          reversed_career_points: number
          share_of_total_percent: number
          team_public_name: string
          team_root_user_id: string
        }[]
      }
      expansion_career_points_by_team_as_of: {
        Args: { _as_of: string; _user_id: string }
        Returns: {
          ancestor_user_id: string
          first_valid_event_at: string
          gross_career_points: number
          is_qualified_team: boolean
          last_valid_event_at: string
          net_career_points: number
          real_active_partner_count: number
          reversed_career_points: number
          share_of_total_percent: number
          team_public_name: string
          team_root_user_id: string
        }[]
      }
      expansion_close_partner_week: {
        Args: { _period_start: string; _run_id?: string; _user_id: string }
        Returns: Json
      }
      expansion_compute_career_state: {
        Args: {
          _evaluated_as_of?: string
          _rank_context?: Json
          _user_id: string
        }
        Returns: Json
      }
      expansion_compute_career_state_internal: {
        Args: {
          _config_override?: Json
          _evaluated_as_of?: string
          _rank_context?: Json
          _user_id: string
        }
        Returns: Json
      }
      expansion_compute_week: {
        Args: { _period_end: string; _user_id: string }
        Returns: Json
      }
      expansion_credit_contract_activation: {
        Args: { _contract_id: string }
        Returns: number
      }
      expansion_credit_upgrade: {
        Args: { _upgrade_id: string }
        Returns: number
      }
      expansion_current_period: {
        Args: Record<PropertyKey, never>
        Returns: {
          period_end: string
          period_start: string
        }[]
      }
      expansion_effective_cutoff: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      expansion_eligible_leaders: {
        Args: { _min_rank: string; _user_id: string }
        Returns: {
          leader_rank: string
          leader_user_id: string
          team_root_user_id: string
        }[]
      }
      expansion_eligible_leaders_ctx: {
        Args: {
          _as_of: string
          _min_rank: string
          _rank_context?: Json
          _user_id: string
        }
        Returns: {
          leader_rank: string
          leader_user_id: string
          team_root_user_id: string
        }[]
      }
      expansion_estimate_current_period: {
        Args: { _user_id?: string }
        Returns: Json
      }
      expansion_evaluate_career_internal: {
        Args: {
          _calculated_rank_context?: Json
          _config_snapshot?: Json
          _evaluated_as_of: string
          _evaluated_by?: string
          _evaluation_reference: string
          _run_id: string
          _source_id: string
          _source_type: string
          _user_id: string
        }
        Returns: Json
      }
      expansion_fmt_br: {
        Args: { _decimals?: number; _v: number }
        Returns: string
      }
      expansion_get_partner_overview: {
        Args: { _user_id?: string }
        Returns: Json
      }
      expansion_get_partner_snapshots: {
        Args: { _user_id?: string }
        Returns: Json
      }
      expansion_get_partner_teams: {
        Args: { _user_id?: string }
        Returns: Json
      }
      expansion_get_team_network: {
        Args: { _team_root_user_id: string; _user_id?: string }
        Returns: Json
      }
      expansion_integrity_core: {
        Args: { _limit?: number; _period_start?: string }
        Returns: {
          code: string
          detail: string
          partner_name: string
          period_start: string
          reference: string
          severity: string
          title: string
          user_id: string
        }[]
      }
      expansion_integrity_rows: {
        Args: { _limit?: number }
        Returns: {
          code: string
          detail: string
          partner_name: string
          period_start: string
          reference: string
          severity: string
          title: string
          user_id: string
        }[]
      }
      expansion_last_closed_week: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      expansion_normalize_plan_name: {
        Args: { _plan_name: string }
        Returns: string
      }
      expansion_notify_cap_alerts: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      expansion_notify_rank_change: {
        Args: { _evaluation_id: string }
        Returns: undefined
      }
      expansion_notify_snapshot: {
        Args: { _kind: string; _snapshot_id: string }
        Returns: undefined
      }
      expansion_orch_stage_begin: {
        Args: { _run_id: string; _stage: string }
        Returns: number
      }
      expansion_orch_stage_end: {
        Args: {
          _error?: string
          _next_retry?: string
          _result?: Json
          _run_id: string
          _stage: string
          _status: string
        }
        Returns: undefined
      }
      expansion_partner_get_my_career: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      expansion_plan_points_for: {
        Args: { _plan_name: string }
        Returns: number
      }
      expansion_plan_setting_value: {
        Args: { _plan_name: string; _setting_key: string }
        Returns: number
      }
      expansion_position_override_active: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      expansion_preview_career: { Args: { _user_id: string }; Returns: Json }
      expansion_rank_order: { Args: { _rank: string }; Returns: number }
      expansion_recompute_memberships: {
        Args: { _contract_id: string }
        Returns: number
      }
      expansion_recover_weekly_orchestration: {
        Args: { _enforce_window?: boolean }
        Returns: Json
      }
      expansion_release_bonus: {
        Args: { _payout_reference: string; _snapshot_id: string }
        Returns: string
      }
      expansion_release_bonus_internal: {
        Args: { _snapshot_id: string }
        Returns: Json
      }
      expansion_release_closed_period: {
        Args: { _period_start?: string }
        Returns: Json
      }
      expansion_release_recovery: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      expansion_reverse_contract: {
        Args: { _contract_id: string; _reason?: string }
        Returns: number
      }
      expansion_run_career_evaluation: {
        Args: {
          _evaluated_as_of?: string
          _mode?: string
          _period_start?: string
          _reference?: string
          _triggered_by?: string
        }
        Returns: Json
      }
      expansion_run_weekly_close: {
        Args: {
          _admin_id?: string
          _origin?: string
          _period_start?: string
          _reason?: string
        }
        Returns: Json
      }
      expansion_run_weekly_orchestration: {
        Args: { _period_start?: string; _reference?: string }
        Returns: Json
      }
      expansion_structural_lock_active: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      expansion_team_balances: {
        Args: { _period_end: string; _user_id: string }
        Returns: {
          points_available: number
          points_consumed: number
          points_earned: number
          team_root_user_id: string
        }[]
      }
      expansion_upgrade_points_delta: {
        Args: { _upgrade_id: string }
        Returns: number
      }
      expansion_validate_required_leaders: {
        Args: { _payload: Json }
        Returns: boolean
      }
      expansion_weekly_cap_for: {
        Args: { _plan_name: string }
        Returns: number
      }
      expire_bid_lots: {
        Args: Record<PropertyKey, never>
        Returns: {
          expired_lots: number
          expired_total: number
        }[]
      }
      expire_suspended_bonuses: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      finalize_partner_settlement_acceptance: {
        Args: {
          p_browser: string
          p_declaration_text: string
          p_device: string
          p_ip: string
          p_os: string
          p_quote_id: string
          p_route: string
          p_user_agent: string
        }
        Returns: Json
      }
      finance_get_overview: { Args: Record<PropertyKey, never>; Returns: Json }
      finance_list_affiliate_withdrawals: {
        Args: { _limit?: number }
        Returns: Json
      }
      finance_list_contracts: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      finance_list_orders: { Args: { _limit?: number }; Returns: Json }
      finance_list_partner_withdrawals: {
        Args: { _limit?: number }
        Returns: Json
      }
      finance_list_payouts: { Args: { _limit?: number }; Returns: Json }
      finance_list_purchases: { Args: { _limit?: number }; Returns: Json }
      finance_reject_affiliate_withdrawal: {
        Args: { _reason: string; _withdrawal_id: string }
        Returns: undefined
      }
      finance_review_partner_withdrawal: {
        Args: { _action: string; _reason?: string; _withdrawal_id: string }
        Returns: undefined
      }
      find_orphan_binary_points: {
        Args: Record<PropertyKey, never>
        Returns: {
          leg: string
          orphan_points: number
          partner_contract_id: string
          partner_name: string
          plan_name: string
        }[]
      }
      fix_partner_referral: {
        Args: { p_referral_code: string; p_referred_contract_id: string }
        Returns: Json
      }
      fury_vault_distribute: {
        Args: { p_auction_id: string }
        Returns: undefined
      }
      fury_vault_on_bid: {
        Args: { p_auction_id: string; p_bid_number: number }
        Returns: undefined
      }
      generate_partner_evidence_report: {
        Args: { p_partner_contract_id: string }
        Returns: Json
      }
      get_admin_audit_log: {
        Args: { limit_count?: number }
        Returns: {
          action_type: string
          admin_name: string
          admin_user_id: string
          created_at: string
          description: string
          id: string
          target_id: string
          target_type: string
        }[]
      }
      get_affiliate_commission_rates: {
        Args: { _affiliate_id: string }
        Returns: {
          first_purchase_rate: number
          repurchase_rate: number
        }[]
      }
      get_affiliate_eligibility: {
        Args: { _user_id: string }
        Returns: {
          eligible: boolean
          manager_affiliate_id: string
          reason: string
          role: string
        }[]
      }
      get_affiliate_purchase_details: {
        Args: { _affiliate_id: string; _page?: number; _page_size?: number }
        Returns: {
          bids_purchased: number
          commission_amount: number
          commission_rate: number
          created_at: string
          id: string
          is_repurchase: boolean
          package_name: string
          purchase_amount: number
          referred_user_name: string
          status: string
          total_count: number
        }[]
      }
      get_affiliate_referral_contacts: {
        Args: { _affiliate_id: string; _user_ids: string[] }
        Returns: {
          email: string
          full_name: string
          phone: string
          user_id: string
        }[]
      }
      get_auction_financials: {
        Args: { auction_uuid: string }
        Returns: {
          auction_id: string
          bot_bids_count: number
          bot_bids_percentage: number
          current_price: number
          market_value: number
          profit_margin: number
          real_revenue: number
          revenue_target: number
          roi_percentage: number
          status: string
          target_percentage: number
          title: string
          total_bids_count: number
          user_bids_count: number
          user_bids_percentage: number
        }[]
      }
      get_auction_participants: {
        Args: { auction_uuid: string }
        Returns: {
          avg_time_between_bids: string
          bid_count: number
          first_bid_at: string
          is_bot: boolean
          last_bid_at: string
          total_spent: number
          user_id: string
          user_name: string
        }[]
      }
      get_auction_recent_bidders: {
        Args: { p_auction_id: string }
        Returns: {
          created_at: string
          full_name: string
        }[]
      }
      get_auction_revenue: { Args: { auction_uuid: string }; Returns: number }
      get_auction_time_left: { Args: { auction_uuid: string }; Returns: number }
      get_binary_tree: {
        Args: { p_contract_id: string; p_depth?: number }
        Returns: Json
      }
      get_contract_by_referral_code: {
        Args: { code: string }
        Returns: {
          id: string
          plan_name: string
          referral_code: string
          user_id: string
        }[]
      }
      get_conversion_funnel: {
        Args: Record<PropertyKey, never>
        Returns: {
          bid_conversion_rate: number
          purchase_conversion_rate: number
          total_users: number
          users_with_bids: number
          users_with_purchases: number
          users_with_wins: number
          win_conversion_rate: number
        }[]
      }
      get_expansion_dashboard: { Args: { _user_id?: string }; Returns: Json }
      get_expansion_teams: {
        Args: { _user_id?: string }
        Returns: {
          members_count: number
          team_root_name: string
          team_root_plan: string
          team_root_user_id: string
          total_points: number
          week_points: number
        }[]
      }
      get_financial_summary: {
        Args: Record<PropertyKey, never>
        Returns: {
          active_auctions: number
          auction_revenue: number
          average_auction_revenue: number
          bot_bids: number
          conversion_rate: number
          finished_auctions: number
          package_revenue: number
          paying_users: number
          total_auctions: number
          total_bids: number
          total_revenue: number
          total_users: number
          user_bids: number
        }[]
      }
      get_financial_summary_filtered: {
        Args: { end_date?: string; real_only?: boolean; start_date?: string }
        Returns: {
          active_auctions: number
          auction_revenue: number
          average_auction_revenue: number
          bot_bids: number
          conversion_rate: number
          finished_auctions: number
          package_revenue: number
          paying_users: number
          total_auctions: number
          total_bids: number
          total_revenue: number
          total_users: number
          user_bids: number
        }[]
      }
      get_hourly_activity: {
        Args: Record<PropertyKey, never>
        Returns: {
          bid_count: number
          day_of_week: number
          hour_of_day: number
          revenue: number
          user_count: number
        }[]
      }
      get_manager_influencer_metrics: {
        Args: { p_manager_affiliate_id: string }
        Returns: {
          affiliate_code: string
          commission_rate: number
          conversion_rate: number
          email: string
          full_name: string
          influencer_affiliate_id: string
          influencer_user_id: string
          link_id: string
          override_rate: number
          recruited_at: string
          repurchase_commission_rate: number
          status: string
          total_clicks: number
          total_commission: number
          total_override: number
          total_sales: number
          total_signups: number
          unique_buyers: number
        }[]
      }
      get_partner_performance_dashboard: {
        Args: { p_partner_user_id: string }
        Returns: Json
      }
      get_partner_performance_history: {
        Args: { _weeks?: number }
        Returns: {
          click_points: number
          conversion_points: number
          total_points: number
          week_start: string
        }[]
      }
      get_partner_performance_summary: {
        Args: { _week_start: string }
        Returns: {
          active_days: number
          click_points: number
          contracts_approved: number
          conversion_points: number
          purchases_approved: number
          qualified_clicks: number
          referral_code: string
          signups: number
          suspicious_clicks: number
          total_points: number
          week_rank: number
          week_total_partners: number
        }[]
      }
      get_public_profile: {
        Args: { target_user_id: string }
        Returns: {
          avatar_url: string
          full_name: string
        }[]
      }
      get_public_profiles: {
        Args: { user_ids: string[] }
        Returns: {
          avatar_url: string
          full_name: string
          user_id: string
        }[]
      }
      get_random_bot: { Args: Record<PropertyKey, never>; Returns: string }
      get_referred_contracts_info: {
        Args: { contract_ids: string[] }
        Returns: {
          id: string
          plan_name: string
          referred_by_user_id: string
          user_id: string
        }[]
      }
      get_revenue_trends: {
        Args: Record<PropertyKey, never>
        Returns: {
          auction_revenue: number
          bids_count: number
          date_period: string
          package_revenue: number
          total_revenue: number
        }[]
      }
      get_revenue_trends_filtered: {
        Args: { end_date?: string; real_only?: boolean; start_date?: string }
        Returns: {
          auction_revenue: number
          bids_count: number
          date_period: string
          package_revenue: number
          total_revenue: number
        }[]
      }
      get_site_maintenance_status: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_user_affiliate_id: { Args: { _user_id: string }; Returns: string }
      get_user_analytics: {
        Args: { user_uuid: string }
        Returns: {
          auctions_participated: number
          auctions_won: number
          avg_bid_cost: number
          email: string
          favorite_time_slot: string
          first_activity: string
          full_name: string
          is_bot: boolean
          last_activity: string
          total_bids: number
          total_spent: number
          user_classification: string
          user_id: string
        }[]
      }
      get_user_orders: {
        Args: { user_uuid: string }
        Returns: {
          auction_id: string
          created_at: string
          estimated_delivery: string
          final_price: number
          id: string
          market_value: number
          payment_method: string
          product_name: string
          savings: number
          status: string
          tracking_code: string
          updated_at: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      increment_affiliate_conversions: {
        Args: { affiliate_uuid: string }
        Returns: undefined
      }
      increment_platform_download: {
        Args: { p_id: string }
        Returns: undefined
      }
      is_admin_user: { Args: { user_uuid: string }; Returns: boolean }
      is_affiliate_manager: { Args: { _user_id: string }; Returns: boolean }
      is_auction_final_for_points: {
        Args: { p_auction_id: string }
        Returns: boolean
      }
      is_super_admin: { Args: { _user_id: string }; Returns: boolean }
      link_affiliate_signup_visit: {
        Args: { p_visitor_id: string }
        Returns: boolean
      }
      log_admin_action: {
        Args: {
          p_action_type: string
          p_description?: string
          p_new_values?: Json
          p_old_values?: Json
          p_target_id: string
          p_target_type: string
        }
        Returns: undefined
      }
      log_evidence_access: {
        Args: {
          p_acceptance_id: string
          p_action: string
          p_ip?: string
          p_partner_contract_id: string
          p_user_agent?: string
        }
        Returns: string
      }
      magenpay_apply_paid: {
        Args: {
          p_amount: number
          p_charge_id: string
          p_confirmed_at?: string
          p_cpf: string
          p_tx_id: string
        }
        Returns: Json
      }
      magenpay_claim_pending: {
        Args: Record<PropertyKey, never>
        Returns: {
          amount: number
          attempts: number
          created_at: string
          external_reference: string
          id: string
          last_error: string | null
          lease_until: string | null
          next_retry_at: string
          payer_cpf: string
          pix_copy_paste: string
          processed_at: string | null
          retry_until: string
          snapshot: NonNullable<Json>
          status: string
          tx_id: string
          updated_at: string
          user_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "magenpay_charges"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      magenpay_consume_recovery_ticket: {
        Args: { p_ticket: string }
        Returns: boolean
      }
      magenpay_queue_health: { Args: Record<PropertyKey, never>; Returns: Json }
      magenpay_refresh_recovery: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      manager_set_influencer_commission_rates: {
        Args: {
          p_first_rate: number
          p_influencer_affiliate_id: string
          p_repurchase_rate: number
        }
        Returns: Json
      }
      mercadopago_apply_paid: {
        Args: {
          p_amount: number
          p_charge_id: string
          p_confirmed_at?: string
          p_cpf: string
          p_tx_id: string
        }
        Returns: Json
      }
      mercadopago_claim_pending: {
        Args: Record<PropertyKey, never>
        Returns: {
          amount: number
          attempts: number
          connection_slot: string
          created_at: string
          external_reference: string
          id: string
          last_error: string | null
          lease_until: string | null
          next_retry_at: string
          payer_cpf: string
          pix_copy_paste: string | null
          processed_at: string | null
          retry_until: string
          snapshot: NonNullable<Json>
          status: string
          tx_id: string
          updated_at: string
          user_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "mercadopago_charges"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      mercadopago_consume_recovery_ticket: {
        Args: { p_ticket: string }
        Returns: boolean
      }
      mercadopago_refresh_recovery: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      notify_bid_expirations: {
        Args: Record<PropertyKey, never>
        Returns: {
          users_notified: number
          window_label: string
        }[]
      }
      notify_user: {
        Args: {
          p_email_data?: Json
          p_email_type?: string
          p_link?: string
          p_message?: string
          p_metadata?: Json
          p_title: string
          p_type: string
          p_user_id: string
        }
        Returns: string
      }
      panic_tick_loop: { Args: Record<PropertyKey, never>; Returns: undefined }
      partner_apply_plan_addition: {
        Args: {
          p_addition_id: string
          p_amount: number
          p_charge_id?: string
          p_cpf: string
          p_provider: string
          p_tx_id: string
        }
        Returns: Json
      }
      partner_cancel_plan_addition: {
        Args: { p_addition_id: string; p_user_id: string }
        Returns: undefined
      }
      partner_check_leave_eligibility: {
        Args: { p_contract_id: string }
        Returns: Json
      }
      partner_choose_new_sponsor: {
        Args: { p_contract_id: string; p_new_sponsor_user_id: string }
        Returns: Json
      }
      partner_create_plan_addition: {
        Args: {
          p_contract_id: string
          p_cotas: number
          p_plan_id: string
          p_user_id: string
        }
        Returns: {
          amount: number
          confirmed_at: string | null
          created_at: string
          current_plan_name: string
          expires_at: string
          id: string
          partner_contract_id: string
          payment_id: string | null
          provider: string | null
          selected_cotas: number
          selected_plan_id: string
          selected_plan_name: string
          snapshot: NonNullable<Json>
          status: string
          updated_at: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "partner_plan_additions"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      partner_credit_available: { Args: { _user_id: string }; Returns: number }
      partner_credit_is_blocked: {
        Args: { _user_id: string }
        Returns: boolean
      }
      partner_credit_mark_overdue: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      partner_get_binary_downline: {
        Args: { p_contract_id: string }
        Returns: {
          contract_id: string
        }[]
      }
      partner_get_display_payouts: {
        Args: { p_contract_id: string }
        Returns: {
          amount: number
          calculated_amount: number
          created_at: string
          final_amount: number
          id: string
          paid_at: string
          partner_contract_id: string
          period_end: string
          period_start: string
          status: string
          total_cap_applied: boolean
          weekly_cap_applied: boolean
        }[]
      }
      partner_get_referral_level_counts: {
        Args: Record<PropertyKey, never>
        Returns: {
          level: number
          people: number
        }[]
      }
      partner_get_withdrawal_balances: {
        Args: { _user_id?: string }
        Returns: Json
      }
      partner_get_withdrawal_rules: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      partner_leave_sponsor_network: {
        Args: { p_contract_id: string; p_ip?: string; p_reason?: string }
        Returns: Json
      }
      partner_mark_addition_review: {
        Args: {
          p_addition_id: string
          p_amount: number
          p_charge_id: string
          p_provider: string
          p_tx_id: string
        }
        Returns: Json
      }
      partner_preview_leave_network: {
        Args: { p_contract_id: string }
        Returns: Json
      }
      partner_process_expired_network_exits: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      partner_release_my_due_referral_bonuses: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      partner_request_leave_sponsor: {
        Args: { p_contract_id: string; p_ip?: string; p_reason?: string }
        Returns: Json
      }
      partner_request_withdrawal: {
        Args: {
          _amount: number
          _client_request_id?: string
          _contract_id?: string
          _payment_details?: Json
          _source?: string
        }
        Returns: Json
      }
      partner_search_eligible_sponsors: {
        Args: { p_contract_id: string; p_term: string }
        Returns: {
          contract_id: string
          email: string
          full_name: string
          plan_name: string
          user_id: string
        }[]
      }
      partner_send_network_exit_reminders: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      partner_update_payment_details: {
        Args: {
          p_bank_details: Json
          p_contract_id: string
          p_pix_key: string
          p_pix_key_type: string
        }
        Returns: undefined
      }
      place_bid: {
        Args: { p_auction_id: string; p_user_id: string }
        Returns: undefined
      }
      place_bid_as: {
        Args: { p_actor: string; p_auction: string; p_target: string }
        Returns: undefined
      }
      points_admin_activate_pilot: {
        Args: {
          p_audience_mode?: string
          p_cutoff: string
          p_pilot_user_ids: string[]
          p_rule_id: string
        }
        Returns: Json
      }
      points_admin_adjust: {
        Args: {
          p_admin: string
          p_delta: number
          p_idem: string
          p_reason: string
          p_user: string
        }
        Returns: string
      }
      points_admin_set_bool: {
        Args: { p_key: string; p_value: boolean }
        Returns: undefined
      }
      points_admin_set_json: {
        Args: { p_key: string; p_value: Json }
        Returns: undefined
      }
      points_admin_set_num: {
        Args: { p_key: string; p_value: number }
        Returns: undefined
      }
      points_admin_set_time: {
        Args: { p_key: string; p_value: string }
        Returns: undefined
      }
      points_audience_mode: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      points_audience_version: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      points_canonical_credit_active: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      points_confirm_reservation: {
        Args: {
          p_amount: number
          p_idem: string
          p_redemption: string
          p_user: string
        }
        Returns: string
      }
      points_get_bool: {
        Args: { p_default?: boolean; p_key: string }
        Returns: boolean
      }
      points_get_json: { Args: { p_key: string }; Returns: Json }
      points_get_num: {
        Args: { p_default?: number; p_key: string }
        Returns: number
      }
      points_get_time: { Args: { p_key: string }; Returns: string }
      points_is_admin: { Args: { _uid: string }; Returns: boolean }
      points_release_reservation: {
        Args: {
          p_amount: number
          p_idem: string
          p_redemption: string
          p_user: string
        }
        Returns: string
      }
      points_reserve: {
        Args: {
          p_amount: number
          p_idem: string
          p_redemption: string
          p_user: string
        }
        Returns: string
      }
      points_reverse_settlement: {
        Args: { p_reason: string; p_settlement_id: string }
        Returns: string
      }
      points_rule_has_dependencies: {
        Args: { _rule_id: string }
        Returns: boolean
      }
      points_settle_auction: {
        Args: { p_actor?: string; p_auction_id: string; p_reason?: string }
        Returns: string
      }
      points_settle_auction_safe: {
        Args: { p_auction_id: string }
        Returns: undefined
      }
      points_settle_pending_auctions: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      points_user_in_audience: { Args: { _user_id: string }; Returns: boolean }
      position_partner_binary: {
        Args: {
          p_contract_id: string
          p_position: string
          p_sponsor_contract_id: string
        }
        Returns: Json
      }
      preview_binary_cycle_closure: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      preview_consume_bid_lots: {
        Args: { p_amount: number; p_user_id: string }
        Returns: {
          bid_purchase_id: string
          eligible: boolean
          lot_id: string
          source: string
          take: number
        }[]
      }
      process_fast_start_bonus: {
        Args: { p_contract_id: string; p_tier_id: string }
        Returns: undefined
      }
      process_partner_referral_bonus: {
        Args: { p_referred_contract_id: string; p_referrer_user_id: string }
        Returns: Json
      }
      propagate_binary_points:
        | {
            Args: {
              p_points: number
              p_reason?: string
              p_source_contract_id: string
            }
            Returns: number
          }
        | {
            Args: {
              p_points: number
              p_reason?: string
              p_source_contract_id: string
              p_sponsor_contract_id?: string
            }
            Returns: number
          }
      rebuild_auction_last_bidders: {
        Args: { p_auction_id: string }
        Returns: Json
      }
      recalc_partner_contract_totals: {
        Args: { _contract_id: string }
        Returns: undefined
      }
      record_affiliate_click: {
        Args: {
          p_access_id: string
          p_code: string
          p_is_automated: boolean
          p_reason?: string
        }
        Returns: boolean
      }
      record_affiliate_click_v2: {
        Args: {
          p_access_id: string
          p_code: string
          p_is_automated: boolean
          p_reason?: string
          p_visitor_id: string
        }
        Returns: boolean
      }
      redeem_approve: {
        Args: { p_admin: string; p_notes: string; p_redemption: string }
        Returns: undefined
      }
      redeem_cancel: {
        Args: { p_reason: string; p_redemption: string }
        Returns: undefined
      }
      redeem_create: {
        Args: { p_idem: string; p_items: Json; p_shipping: Json }
        Returns: string
      }
      redeem_mark_delivered: {
        Args: { p_admin: string; p_notes?: string; p_redemption: string }
        Returns: undefined
      }
      redeem_mark_shipped: {
        Args: {
          p_admin: string
          p_carrier?: string
          p_redemption: string
          p_tracking?: string
        }
        Returns: undefined
      }
      redeem_reject: {
        Args: { p_admin: string; p_reason: string; p_redemption: string }
        Returns: undefined
      }
      register_contract_acceptance: {
        Args: {
          p_accepted_at_client?: string
          p_browser?: string
          p_contract_type: string
          p_declaration_text: string
          p_device?: string
          p_extra?: Json
          p_ip?: string
          p_origin: string
          p_os?: string
          p_partner_contract_id?: string
          p_payment_reference?: string
          p_plan_name?: string
          p_plan_value?: number
          p_route?: string
          p_user_agent?: string
        }
        Returns: string
      }
      release_pending_referral_bonuses: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      release_protection_lock: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      resolve_manager_by_ref_code: {
        Args: { _ref_code: string }
        Returns: string
      }
      reverse_orphan_binary_points: {
        Args: { p_contract_id: string; p_leg: string; p_reason_note: string }
        Returns: Json
      }
      reverse_paid_bid_purchase: {
        Args: {
          p_amount?: number
          p_bid_purchase_id: string
          p_gateway_event_id: string
          p_notes?: string
          p_reversal_type: string
        }
        Returns: Json
      }
      reverse_performance_points: {
        Args: {
          p_conversion_id: string
          p_conversion_type: string
          p_reason: string
        }
        Returns: Json
      }
      run_bonus_maintenance: { Args: { _source?: string }; Returns: Json }
      run_bonus_maintenance_fallback: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      scan_withdrawal_integrity: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      session_has_mfa: { Args: Record<PropertyKey, never>; Returns: boolean }
      store_visible_for: { Args: { p_user: string }; Returns: boolean }
      system_setting_is_public: { Args: { p_key: string }; Returns: boolean }
      tick_bot_executor: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      track_click: {
        Args: {
          p_ip_hash: string
          p_landing_url: string
          p_metadata?: Json
          p_referral_code: string
          p_referrer: string
          p_session_id: string
          p_ua_hash: string
          p_utm_campaign: string
          p_utm_content: string
          p_utm_medium: string
          p_utm_source: string
          p_utm_term: string
          p_visitor_id: string
        }
        Returns: Json
      }
      try_protection_lock: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      update_performance_setting: {
        Args: { p_key: string; p_value: string }
        Returns: Json
      }
      validate_withdrawal_composition: {
        Args: { _raise?: boolean; _withdrawal_id: string }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "finance_director"
      download_category:
        | "contrato"
        | "apresentacao"
        | "kit_divulgacao"
        | "regulamento"
        | "outros"
      expansion_config_status:
        | "DRAFT"
        | "PUBLISHED"
        | "SUPERSEDED"
        | "CANCELLED"
      points_inventory_movement_type:
        | "ENTRY"
        | "RESERVE"
        | "RELEASE"
        | "REDEMPTION"
        | "ADJUSTMENT"
        | "LOSS"
        | "DAMAGE"
        | "RETURN"
        | "CANCELLATION"
      points_ledger_type:
        | "EARN_AUCTION"
        | "EARN_CAMPAIGN"
        | "RESERVE_REDEMPTION"
        | "CONFIRM_REDEMPTION"
        | "RELEASE_REDEMPTION"
        | "ADMIN_CREDIT"
        | "ADMIN_DEBIT"
        | "ORDER_REVERSAL"
        | "CHARGEBACK_REVERSAL"
        | "FRAUD_REVERSAL"
        | "EXPIRATION"
        | "CORRECTION"
      points_redemption_status:
        | "PENDING"
        | "APPROVED"
        | "REJECTED"
        | "SEPARATING"
        | "SHIPPED"
        | "DELIVERED"
        | "CANCELLED"
        | "REVERSED"
      points_settlement_status:
        | "PENDING"
        | "PROCESSING"
        | "COMPLETED"
        | "FAILED"
        | "REVERSED"
        | "SUPERSEDED"
      points_store_item_status:
        | "DRAFT"
        | "ACTIVE"
        | "PAUSED"
        | "OUT_OF_STOCK"
        | "ARCHIVED"
      points_store_item_type: "PHYSICAL" | "DIGITAL"
      points_wallet_status:
        | "NORMAL"
        | "UNDER_REVIEW"
        | "BLOCKED"
        | "SUSPENDED"
        | "CLOSED"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "finance_director"],
      download_category: [
        "contrato",
        "apresentacao",
        "kit_divulgacao",
        "regulamento",
        "outros",
      ],
      expansion_config_status: [
        "DRAFT",
        "PUBLISHED",
        "SUPERSEDED",
        "CANCELLED",
      ],
      points_inventory_movement_type: [
        "ENTRY",
        "RESERVE",
        "RELEASE",
        "REDEMPTION",
        "ADJUSTMENT",
        "LOSS",
        "DAMAGE",
        "RETURN",
        "CANCELLATION",
      ],
      points_ledger_type: [
        "EARN_AUCTION",
        "EARN_CAMPAIGN",
        "RESERVE_REDEMPTION",
        "CONFIRM_REDEMPTION",
        "RELEASE_REDEMPTION",
        "ADMIN_CREDIT",
        "ADMIN_DEBIT",
        "ORDER_REVERSAL",
        "CHARGEBACK_REVERSAL",
        "FRAUD_REVERSAL",
        "EXPIRATION",
        "CORRECTION",
      ],
      points_redemption_status: [
        "PENDING",
        "APPROVED",
        "REJECTED",
        "SEPARATING",
        "SHIPPED",
        "DELIVERED",
        "CANCELLED",
        "REVERSED",
      ],
      points_settlement_status: [
        "PENDING",
        "PROCESSING",
        "COMPLETED",
        "FAILED",
        "REVERSED",
        "SUPERSEDED",
      ],
      points_store_item_status: [
        "DRAFT",
        "ACTIVE",
        "PAUSED",
        "OUT_OF_STOCK",
        "ARCHIVED",
      ],
      points_store_item_type: ["PHYSICAL", "DIGITAL"],
      points_wallet_status: [
        "NORMAL",
        "UNDER_REVIEW",
        "BLOCKED",
        "SUSPENDED",
        "CLOSED",
      ],
    },
  },
} as const
