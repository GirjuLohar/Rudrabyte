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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      audit_logs: {
        Row: {
          action: string
          created_at: string
          entity_id: string | null
          entity_type: string
          id: string
          metadata: NonNullable<Json>
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string
          entity_id?: string | null
          entity_type: string
          id?: string
          metadata?: NonNullable<Json>
          user_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string
          entity_id?: string | null
          entity_type?: string
          id?: string
          metadata?: NonNullable<Json>
          user_id?: string | null
        }
        Relationships: []
      }
      client_logos: {
        Row: {
          created_at: string
          id: string
          is_published: boolean
          logo: string | null
          name: string
          sort_order: number
          updated_at: string
          url: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_published?: boolean
          logo?: string | null
          name: string
          sort_order?: number
          updated_at?: string
          url?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          is_published?: boolean
          logo?: string | null
          name?: string
          sort_order?: number
          updated_at?: string
          url?: string | null
        }
        Relationships: []
      }
      faqs: {
        Row: {
          answer: string
          category: string
          created_at: string
          id: string
          is_published: boolean
          question: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          answer?: string
          category?: string
          created_at?: string
          id?: string
          is_published?: boolean
          question: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          answer?: string
          category?: string
          created_at?: string
          id?: string
          is_published?: boolean
          question?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      lead_notes: {
        Row: {
          created_at: string
          id: string
          kind: string
          lead_id: string
          note: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          kind?: string
          lead_id: string
          note: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          kind?: string
          lead_id?: string
          note?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lead_notes_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      leads: {
        Row: {
          assigned_to: string | null
          budget: string | null
          company: string | null
          created_at: string
          email: string
          follow_up_at: string | null
          id: string
          ip_hash: string | null
          message: string
          name: string
          phone: string | null
          preferred_contact_method: string | null
          project_type: string | null
          referral_source: string | null
          service: string
          source: string
          status: Database["public"]["Enums"]["lead_status"]
          timeline: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assigned_to?: string | null
          budget?: string | null
          company?: string | null
          created_at?: string
          email: string
          follow_up_at?: string | null
          id?: string
          ip_hash?: string | null
          message: string
          name: string
          phone?: string | null
          preferred_contact_method?: string | null
          project_type?: string | null
          referral_source?: string | null
          service: string
          source?: string
          status?: Database["public"]["Enums"]["lead_status"]
          timeline?: string | null
          updated_at?: string
        }
        Update: {
          assigned_to?: string | null
          budget?: string | null
          company?: string | null
          created_at?: string
          email?: string
          follow_up_at?: string | null
          id?: string
          ip_hash?: string | null
          message?: string
          name?: string
          phone?: string | null
          preferred_contact_method?: string | null
          project_type?: string | null
          referral_source?: string | null
          service?: string
          source?: string
          status?: Database["public"]["Enums"]["lead_status"]
          timeline?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      login_attempts: {
        Row: {
          created_at: string
          id: string
          identifier: string
          successful: boolean
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          identifier: string
          successful?: boolean
        }
        Update: {
          created_at?: string
          id?: string
          identifier?: string
          successful?: boolean
        }
        Relationships: []
      }
      media: {
        Row: {
          alt: string
          created_at: string
          folder: string
          id: string
          mime_type: string
          name: string
          path: string | null
          size: number
          url: string
        }
        ComputedFields: never
        Insert: {
          alt?: string
          created_at?: string
          folder?: string
          id?: string
          mime_type?: string
          name: string
          path?: string | null
          size?: number
          url: string
        }
        Update: {
          alt?: string
          created_at?: string
          folder?: string
          id?: string
          mime_type?: string
          name?: string
          path?: string | null
          size?: number
          url?: string
        }
        Relationships: []
      }
      pages: {
        Row: {
          created_at: string
          draft: NonNullable<Json>
          id: string
          is_published: boolean
          is_system: boolean
          published: Json | null
          seo_description: string
          seo_title: string
          slug: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          draft?: NonNullable<Json>
          id?: string
          is_published?: boolean
          is_system?: boolean
          published?: Json | null
          seo_description?: string
          seo_title?: string
          slug: string
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          draft?: NonNullable<Json>
          id?: string
          is_published?: boolean
          is_system?: boolean
          published?: Json | null
          seo_description?: string
          seo_title?: string
          slug?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      posts: {
        Row: {
          author: string
          category: string
          content: string
          cover_image: string | null
          created_at: string
          excerpt: string
          id: string
          is_featured: boolean
          is_published: boolean
          published_at: string | null
          seo_description: string
          seo_title: string
          slug: string
          tags: NonNullable<Json>
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author?: string
          category?: string
          content?: string
          cover_image?: string | null
          created_at?: string
          excerpt?: string
          id?: string
          is_featured?: boolean
          is_published?: boolean
          published_at?: string | null
          seo_description?: string
          seo_title?: string
          slug: string
          tags?: NonNullable<Json>
          title: string
          updated_at?: string
        }
        Update: {
          author?: string
          category?: string
          content?: string
          cover_image?: string | null
          created_at?: string
          excerpt?: string
          id?: string
          is_featured?: boolean
          is_published?: boolean
          published_at?: string | null
          seo_description?: string
          seo_title?: string
          slug?: string
          tags?: NonNullable<Json>
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      pricing_plans: {
        Row: {
          created_at: string
          cta_href: string | null
          cta_text: string
          description: string
          features: NonNullable<Json>
          id: string
          is_featured: boolean
          is_published: boolean
          name: string
          period: string
          price: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          cta_href?: string | null
          cta_text?: string
          description?: string
          features?: NonNullable<Json>
          id?: string
          is_featured?: boolean
          is_published?: boolean
          name: string
          period?: string
          price?: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          cta_href?: string | null
          cta_text?: string
          description?: string
          features?: NonNullable<Json>
          id?: string
          is_featured?: boolean
          is_published?: boolean
          name?: string
          period?: string
          price?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      projects: {
        Row: {
          category: string | null
          challenge: string
          client_name: string
          created_at: string
          external_url: string | null
          gallery: NonNullable<Json>
          id: string
          industry: string
          is_case_study: boolean
          is_demo: boolean
          is_featured: boolean
          is_published: boolean
          main_image: string | null
          objectives: string
          outcome: string
          overview: string
          seo_description: string
          seo_title: string
          services: NonNullable<Json>
          slug: string
          solution: string
          sort_order: number
          strategy: string
          technologies: NonNullable<Json>
          title: string
          updated_at: string
          video_url: string | null
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          challenge?: string
          client_name?: string
          created_at?: string
          external_url?: string | null
          gallery?: NonNullable<Json>
          id?: string
          industry?: string
          is_case_study?: boolean
          is_demo?: boolean
          is_featured?: boolean
          is_published?: boolean
          main_image?: string | null
          objectives?: string
          outcome?: string
          overview?: string
          seo_description?: string
          seo_title?: string
          services?: NonNullable<Json>
          slug: string
          solution?: string
          sort_order?: number
          strategy?: string
          technologies?: NonNullable<Json>
          title: string
          updated_at?: string
          video_url?: string | null
        }
        Update: {
          category?: string | null
          challenge?: string
          client_name?: string
          created_at?: string
          external_url?: string | null
          gallery?: NonNullable<Json>
          id?: string
          industry?: string
          is_case_study?: boolean
          is_demo?: boolean
          is_featured?: boolean
          is_published?: boolean
          main_image?: string | null
          objectives?: string
          outcome?: string
          overview?: string
          seo_description?: string
          seo_title?: string
          services?: NonNullable<Json>
          slug?: string
          solution?: string
          sort_order?: number
          strategy?: string
          technologies?: NonNullable<Json>
          title?: string
          updated_at?: string
          video_url?: string | null
        }
        Relationships: []
      }
      saved_sections: {
        Row: {
          created_at: string
          id: string
          name: string
          section: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          section: NonNullable<Json>
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          section?: NonNullable<Json>
        }
        Relationships: []
      }
      services: {
        Row: {
          benefits: NonNullable<Json>
          category: string
          created_at: string
          cta_href: string | null
          cta_text: string
          description: string
          faqs: NonNullable<Json>
          features: NonNullable<Json>
          gallery: NonNullable<Json>
          hero_image: string | null
          id: string
          is_featured: boolean
          is_primary: boolean
          is_published: boolean
          problems: NonNullable<Json>
          process: NonNullable<Json>
          seo_description: string
          seo_title: string
          short_description: string
          show_on_home: boolean
          slug: string
          sort_order: number
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          benefits?: NonNullable<Json>
          category?: string
          created_at?: string
          cta_href?: string | null
          cta_text?: string
          description?: string
          faqs?: NonNullable<Json>
          features?: NonNullable<Json>
          gallery?: NonNullable<Json>
          hero_image?: string | null
          id?: string
          is_featured?: boolean
          is_primary?: boolean
          is_published?: boolean
          problems?: NonNullable<Json>
          process?: NonNullable<Json>
          seo_description?: string
          seo_title?: string
          short_description?: string
          show_on_home?: boolean
          slug: string
          sort_order?: number
          title: string
          updated_at?: string
        }
        Update: {
          benefits?: NonNullable<Json>
          category?: string
          created_at?: string
          cta_href?: string | null
          cta_text?: string
          description?: string
          faqs?: NonNullable<Json>
          features?: NonNullable<Json>
          gallery?: NonNullable<Json>
          hero_image?: string | null
          id?: string
          is_featured?: boolean
          is_primary?: boolean
          is_published?: boolean
          problems?: NonNullable<Json>
          process?: NonNullable<Json>
          seo_description?: string
          seo_title?: string
          short_description?: string
          show_on_home?: boolean
          slug?: string
          sort_order?: number
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      site_settings: {
        Row: {
          is_public: boolean
          key: string
          updated_at: string
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          is_public?: boolean
          key: string
          updated_at?: string
          value?: NonNullable<Json>
        }
        Update: {
          is_public?: boolean
          key?: string
          updated_at?: string
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      team_members: {
        Row: {
          bio: string
          created_at: string
          id: string
          is_published: boolean
          name: string
          photo: string | null
          role: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bio?: string
          created_at?: string
          id?: string
          is_published?: boolean
          name: string
          photo?: string | null
          role?: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          bio?: string
          created_at?: string
          id?: string
          is_published?: boolean
          name?: string
          photo?: string | null
          role?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      testimonials: {
        Row: {
          avatar: string | null
          company: string
          created_at: string
          id: string
          is_published: boolean
          name: string
          quote: string
          role: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar?: string | null
          company?: string
          created_at?: string
          id?: string
          is_published?: boolean
          name: string
          quote?: string
          role?: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          avatar?: string | null
          company?: string
          created_at?: string
          id?: string
          is_published?: boolean
          name?: string
          quote?: string
          role?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_any_role: {
        Args: {
          _roles: Database["public"]["Enums"]["app_role"][]
          _user_id: string
        }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role:
        | "admin"
        | "super_admin"
        | "content_editor"
        | "project_manager"
        | "lead_manager"
      lead_status:
        | "NEW"
        | "CONTACTED"
        | "DISCUSSION"
        | "PROPOSAL"
        | "WON"
        | "LOST"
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
      app_role: [
        "admin",
        "super_admin",
        "content_editor",
        "project_manager",
        "lead_manager",
      ],
      lead_status: [
        "NEW",
        "CONTACTED",
        "DISCUSSION",
        "PROPOSAL",
        "WON",
        "LOST",
      ],
    },
  },
} as const
