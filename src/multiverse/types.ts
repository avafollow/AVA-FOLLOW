

export interface AppSummary {
  app_name: string;
  app_slogan: string;
  app_type: 'image' | 'content' | 'video' | 'sales' | 'coaching' | 'analytics' | 'website' | 'custom';
  industry: string;
  target_user: string;
  main_goal: string;
}

export interface UiDesign {
  layout_style: string;
  main_sections: string[];
  visual_style: string;
}

export interface Field {
  id: string;
  label: string;
  type: 'text' | 'textarea' | 'select' | 'multiselect' | 'toggle' | 'number' | 'image_upload';
  options?: string[];
  required: boolean;
  placeholder?: string;
  example?: string;
}

export interface Engine {
  system_prompt: string;
  user_prompt_template: string;
  loop_logic: string;
}

export interface Features {
  essential: string[];
  pro: string[];
  god_mode: string[];
}

export interface Security {
  security_rules: string[];
  config_recommendations: string[];
}

// NEW: Hierarchical Structure for Image Apps
export interface AppNiche {
  name: string; // The Niche Topic (e.g., "Portrait", "Product")
  slogan?: string; // NEW: Slogan for the niche
  description: string;
  concepts: string[]; // Specific visual concepts for this niche
  specific_fields?: Field[]; // Unique fields for this specific niche
  deep_dive_suggestions?: string[]; // NEW: 10 deep-dive article suggestions
}

export interface AppBlueprint {
  summary: AppSummary;
  idea_titles: string[]; // Hook titles
  niche_suggestions: string[]; // Legacy flat list (kept for content apps)
  app_niches?: AppNiche[]; // NEW: Structured Niches for Image Apps
  use_cases: string[];
  ui_design: UiDesign;
  fields: Field[]; // Global fields (fallback)
  engine: Engine;
  features: Features;
  security: Security;
  upgrades: string[];
  related_apps: string[];
  generatedContent?: string; // NEW: Store generated content in history
  generatedImage?: string; // NEW: Store generated image in history
  html_body_content?: string; // NEW: For Single-File Website Apps
  index_html_code?: string; // NEW: Full index.html code for 3D Web Apps
}

export const INITIAL_BLUEPRINT: AppBlueprint | null = null;
