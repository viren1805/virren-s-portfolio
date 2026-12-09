import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let supabaseClient: SupabaseClient | null = null;

export type Profile = {
  id: number;
  full_name: string;
  role: string;
  bio: string;
  skills: string[];
  email: string;
  github_url: string;
  linkedin_url: string;
  avatar_url: string | null;
};

export type Project = {
  id: string;
  title: string;
  description: string;
  tags: string[];
  live_url: string;
  source_url: string;
  image_url: string | null;
  featured: boolean;
  is_published: boolean;
  sort_order: number;
};

export const initialProfile: Profile = {
  id: 1,
  full_name: "Viren Patidar",
  role: "Web Developer & CS Student",
  bio: "I’m a web developer and computer science student who enjoys turning thoughtful ideas into useful digital experiences. I’m building in public and learning something new with every project.",
  skills: [],
  email: "",
  github_url: "",
  linkedin_url: "",
  avatar_url: null,
};

export function hasSupabaseConfig() {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}

export function createSupabaseClient() {
  if (supabaseClient) return supabaseClient;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    throw new Error("Supabase is not configured. Add the public project URL and anon key.");
  }

  supabaseClient = createClient(url, anonKey);
  return supabaseClient;
}

export async function getPortfolioData() {
  if (!hasSupabaseConfig()) {
    return { profile: initialProfile, projects: [] as Project[] };
  }

  const supabase = createSupabaseClient();
  const [profileResult, projectsResult] = await Promise.all([
    supabase.from("profile").select("*").eq("id", 1).maybeSingle(),
    supabase
      .from("projects")
      .select("*")
      .eq("is_published", true)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false }),
  ]);

  if (profileResult.error) {
    throw new Error(`Could not load portfolio profile: ${profileResult.error.message}`);
  }
  if (projectsResult.error) {
    throw new Error(`Could not load portfolio projects: ${projectsResult.error.message}`);
  }

  const profile = (profileResult.data as Profile | null) ?? initialProfile;
  const projects = (projectsResult.data ?? []) as Project[];

  return { profile, projects };
}
