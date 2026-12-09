"use client";

import Link from "next/link";
import Image from "next/image";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import {
  createSupabaseClient,
  hasSupabaseConfig,
  initialProfile,
  type Profile,
  type Project,
} from "@/lib/portfolio";

type Phase = "loading" | "signed-out" | "not-admin" | "ready" | "setup";

const emptyProject = {
  title: "",
  description: "",
  tags: "",
  live_url: "",
  source_url: "",
  image_url: "",
  featured: false,
  is_published: true,
};

export default function AdminPanel() {
  const supabase = useMemo(
    () => (hasSupabaseConfig() ? createSupabaseClient() : null),
    [],
  );
  const [phase, setPhase] = useState<Phase>(() =>
    hasSupabaseConfig() ? "loading" : "setup",
  );
  const [profile, setProfile] = useState<Profile>(initialProfile);
  const [projects, setProjects] = useState<Project[]>([]);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [projectForm, setProjectForm] = useState(emptyProject);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async (userId: string) => {
    if (!supabase) return;

    const adminResult = await supabase
      .from("admin_users")
      .select("user_id")
      .eq("user_id", userId)
      .maybeSingle();

    if (adminResult.error) {
      setError(adminResult.error.message);
      setPhase("signed-out");
      return;
    }
    if (!adminResult.data) {
      setPhase("not-admin");
      return;
    }

    const [profileResult, projectsResult] = await Promise.all([
      supabase.from("profile").select("*").eq("id", 1).maybeSingle(),
      supabase
        .from("projects")
        .select("*")
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: false }),
    ]);

    if (profileResult.error || projectsResult.error) {
      setError(
        profileResult.error?.message ??
          projectsResult.error?.message ??
          "Could not load portfolio content.",
      );
      setPhase("signed-out");
      return;
    }

    setProfile(profileResult.data ?? initialProfile);
    setProjects((projectsResult.data ?? []) as Project[]);
    setPhase("ready");
  }, [supabase]);

  useEffect(() => {
    if (!supabase) return;

    let active = true;
    async function checkSession() {
      const { data, error: sessionError } = await supabase!.auth.getUser();
      if (!active) return;
      if (sessionError && sessionError.name !== "AuthSessionMissingError") {
        setError(sessionError.message);
        setPhase("signed-out");
      } else if (data.user) {
        setError("");
        await loadDashboard(data.user.id);
      } else {
        setError("");
        setPhase("signed-out");
      }
    }
    void checkSession();

    return () => {
      active = false;
    };
  }, [loadDashboard, supabase]);

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setBusy(true);
    setError("");
    setMessage("");
    const { data, error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    setBusy(false);
    if (signInError) {
      setError(signInError.message);
      return;
    }
    if (data.user) await loadDashboard(data.user.id);
  }

  async function signOut() {
    if (!supabase) return;
    const { error: signOutError } = await supabase.auth.signOut();
    if (signOutError) {
      setError(signOutError.message);
      return;
    }
    setPhase("signed-out");
    setMessage("");
  }

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setBusy(true);
    setError("");
    setMessage("");
    const { error: saveError } = await supabase.from("profile").upsert({
      ...profile,
      skills: profile.skills.map((skill) => skill.trim()).filter(Boolean),
    });
    setBusy(false);
    if (saveError) {
      setError(saveError.message);
      return;
    }
    setMessage("Profile saved.");
  }

  async function uploadPhoto(file?: File) {
    if (!supabase || !file) return;
    setError("");
    setMessage("");
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Choose a JPG, PNG, or WebP image.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Choose an image smaller than 5 MB.");
      return;
    }

    setBusy(true);
    const extension = file.type.split("/")[1].replace("jpeg", "jpg");
    const { data: uploaded, error: uploadError } = await supabase.storage
      .from("portfolio-media")
      .upload(`profile/${crypto.randomUUID()}.${extension}`, file, {
        contentType: file.type,
        cacheControl: "3600",
      });

    if (uploadError) {
      setBusy(false);
      setError(uploadError.message);
      return;
    }

    const { data } = supabase.storage.from("portfolio-media").getPublicUrl(uploaded.path);
    const { error: updateError } = await supabase
      .from("profile")
      .update({ avatar_url: data.publicUrl })
      .eq("id", 1);
    setBusy(false);
    if (updateError) {
      setError(updateError.message);
      return;
    }
    setProfile((current) => ({ ...current, avatar_url: data.publicUrl }));
    setMessage("Profile photo updated.");
  }

  async function removePhoto() {
    if (!supabase) return;
    setBusy(true);
    setError("");
    const { error: updateError } = await supabase
      .from("profile")
      .update({ avatar_url: null })
      .eq("id", 1);
    setBusy(false);
    if (updateError) {
      setError(updateError.message);
      return;
    }
    setProfile((current) => ({ ...current, avatar_url: null }));
    setMessage("Profile photo removed.");
  }

  async function saveProject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setBusy(true);
    setError("");
    setMessage("");
    const projectData = {
      title: projectForm.title.trim(),
      description: projectForm.description.trim(),
      tags: projectForm.tags.split(",").map((tag) => tag.trim()).filter(Boolean),
      live_url: projectForm.live_url.trim(),
      source_url: projectForm.source_url.trim(),
      image_url: projectForm.image_url.trim() || null,
      featured: projectForm.featured,
      is_published: projectForm.is_published,
    };

    const result = editingId
      ? await supabase.from("projects").update(projectData).eq("id", editingId).select().single()
      : await supabase
          .from("projects")
          .insert({ ...projectData, sort_order: projects.length })
          .select()
          .single();

    setBusy(false);
    if (result.error) {
      setError(result.error.message);
      return;
    }
    const savedProject = result.data as Project;
    setProjects((current) => {
      const updated = editingId
        ? current.map((project) => project.id === editingId ? savedProject : project)
        : [...current, savedProject];
      return updated.sort((first, second) => first.sort_order - second.sort_order);
    });
    setProjectForm(emptyProject);
    setEditingId(null);
    setMessage(editingId ? "Project updated." : "Project added.");
  }

  function editProject(project: Project) {
    setEditingId(project.id);
    setProjectForm({
      title: project.title,
      description: project.description,
      tags: project.tags.join(", "),
      live_url: project.live_url ?? "",
      source_url: project.source_url ?? "",
      image_url: project.image_url ?? "",
      featured: project.featured,
      is_published: project.is_published,
    });
    setError("");
    setMessage("");
    document.getElementById("project-editor")?.scrollIntoView({ behavior: "smooth" });
  }

  async function deleteProject(projectId: string) {
    if (!supabase || !window.confirm("Delete this project? This cannot be undone.")) return;
    setBusy(true);
    setError("");
    const { error: deleteError } = await supabase.from("projects").delete().eq("id", projectId);
    setBusy(false);
    if (deleteError) {
      setError(deleteError.message);
      return;
    }
    setProjects((current) => current.filter((project) => project.id !== projectId));
    setMessage("Project deleted.");
  }

  return (
    <main className="admin-shell">
      <header className="admin-topbar">
        <Link className="brand" href="/">
          <span className="brand-mark">V</span>
          <span>VIREN PATIDAR <small>/ ADMIN</small></span>
        </Link>
        <Link className="text-link" href="/">View portfolio <span aria-hidden="true">↗</span></Link>
      </header>

      {phase === "setup" && (
        <section className="admin-auth-card">
          <div className="eyebrow section-eyebrow">PORTFOLIO SETUP</div>
          <h1>One quick setup<br /><span className="accent-heading">before we begin.</span></h1>
          <p>Connect a Supabase project to enable private sign-in, save portfolio content, and upload your profile photo.</p>
          <ol className="setup-list">
            <li>Create a Supabase project and run <code>supabase/schema.sql</code> in its SQL Editor.</li>
            <li>Add the project URL and anon key to <code>.env.local</code> (and Vercel Environment Variables).</li>
            <li>Create your admin user in Supabase Auth, then add its email to the admin insert statement in the SQL setup.</li>
          </ol>
          <p className="setup-footnote">The setup guide in README.md has the exact steps. Keep service-role keys private; this site only uses the public anon key with row-level security.</p>
        </section>
      )}

      {phase === "loading" && <div className="admin-loading">Opening your dashboard…</div>}

      {phase === "signed-out" && (
        <section className="admin-auth-card">
          <div className="eyebrow section-eyebrow">PRIVATE WORKSPACE</div>
          <h1>Good to have<br /><span className="accent-heading">you back.</span></h1>
          <p>Sign in with the admin account you created in Supabase.</p>
          <form className="admin-form" onSubmit={signIn}>
            <label>Email<input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
            <label>Password<input type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required /></label>
            {error && <p className="form-message form-error" role="alert">{error}</p>}
            <button className="button button-primary" disabled={busy}>{busy ? "Signing in…" : "Sign in"} <span aria-hidden="true">↗</span></button>
          </form>
        </section>
      )}

      {phase === "not-admin" && (
        <section className="admin-auth-card">
          <div className="eyebrow section-eyebrow">ACCESS NOT GRANTED</div>
          <h1>This account isn&apos;t<br /><span className="accent-heading">an admin yet.</span></h1>
          <p>Add this user to <code>public.admin_users</code> in Supabase, then sign in again.</p>
          <button className="button button-secondary" onClick={signOut}>Sign out</button>
        </section>
      )}

      {phase === "ready" && (
        <div className="admin-content">
          <div className="admin-heading-row">
            <div>
              <div className="eyebrow section-eyebrow">YOUR LITTLE CORNER OF THE INTERNET</div>
              <h1>Make it <span className="accent-heading">yours.</span></h1>
            </div>
            <button className="button button-secondary signout-button" onClick={signOut}>Sign out</button>
          </div>
          {error && <p className="form-message form-error" role="alert">{error}</p>}
          {message && <p className="form-message form-success" role="status">{message}</p>}

          <div className="admin-grid">
            <section className="admin-card">
              <div className="admin-card-heading">
                <div><span className="admin-step">01</span><h2>Your profile</h2></div>
                <span>ABOUT YOU</span>
              </div>
              <form className="admin-form" onSubmit={saveProfile}>
                <label>Full name<input value={profile.full_name} onChange={(event) => setProfile({ ...profile, full_name: event.target.value })} required /></label>
                <label>Role / headline<input value={profile.role} onChange={(event) => setProfile({ ...profile, role: event.target.value })} required /></label>
                <label>About you<textarea rows={5} value={profile.bio} onChange={(event) => setProfile({ ...profile, bio: event.target.value })} required /></label>
                <label>Skills <span className="input-hint">Separate with commas</span><input value={profile.skills.join(", ")} onChange={(event) => setProfile({ ...profile, skills: event.target.value.split(",") })} /></label>
                <label>Email<input type="email" value={profile.email} onChange={(event) => setProfile({ ...profile, email: event.target.value })} /></label>
                <label>GitHub URL<input type="url" placeholder="https://github.com/…" value={profile.github_url} onChange={(event) => setProfile({ ...profile, github_url: event.target.value })} /></label>
                <label>LinkedIn URL<input type="url" placeholder="https://linkedin.com/in/…" value={profile.linkedin_url} onChange={(event) => setProfile({ ...profile, linkedin_url: event.target.value })} /></label>
                <button className="button button-primary" disabled={busy}>{busy ? "Saving…" : "Save profile"} <span aria-hidden="true">↗</span></button>
              </form>
              <div className="photo-upload">
                <div className="photo-preview">
                  {profile.avatar_url
                    ? <Image src={profile.avatar_url} alt="Current profile" width={56} height={56} unoptimized />
                    : <span>{profile.full_name.split(" ").map((part) => part[0]).join("").slice(0, 2)}</span>}
                </div>
                <div className="photo-controls">
                  <strong>Profile photo</strong>
                  <span>JPG, PNG, or WebP · up to 5 MB</span>
                  <label className="upload-button">
                    Choose photo
                    <input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={(event) => void uploadPhoto(event.target.files?.[0])} />
                  </label>
                  {profile.avatar_url && <button className="subtle-button" type="button" disabled={busy} onClick={() => void removePhoto()}>Remove photo</button>}
                </div>
              </div>
            </section>

            <section className="admin-card project-admin-card">
              <div className="admin-card-heading">
                <div><span className="admin-step">02</span><h2>Your projects</h2></div>
                <span>{projects.length} TOTAL</span>
              </div>
              <p className="admin-card-intro">Add projects when you&apos;re ready. Unpublished projects stay private until you choose to show them.</p>
              <div className="admin-project-list">
                {projects.length ? projects.map((project) => (
                  <article className="admin-project-row" key={project.id}>
                    <div className="admin-project-copy">
                      <strong>{project.title}</strong>
                      <span>{project.is_published ? "Published" : "Draft"}{project.featured ? " · Featured" : ""}</span>
                    </div>
                    <div className="row-actions">
                      <button className="subtle-button" onClick={() => editProject(project)}>Edit</button>
                      <button className="subtle-button danger-button" disabled={busy} onClick={() => void deleteProject(project.id)}>Delete</button>
                    </div>
                  </article>
                )) : <p className="admin-empty">Nothing here yet. Your first project can be anything you&apos;re proud of.</p>}
              </div>

              <form className="admin-form project-editor" id="project-editor" onSubmit={saveProject}>
                <h3>{editingId ? "Edit project" : "Add a project"}</h3>
                <label>Project name<input value={projectForm.title} onChange={(event) => setProjectForm({ ...projectForm, title: event.target.value })} required /></label>
                <label>Description<textarea rows={3} value={projectForm.description} onChange={(event) => setProjectForm({ ...projectForm, description: event.target.value })} required /></label>
                <label>Technologies <span className="input-hint">Separate with commas</span><input placeholder="Next.js, TypeScript" value={projectForm.tags} onChange={(event) => setProjectForm({ ...projectForm, tags: event.target.value })} /></label>
                <label>Live site URL<input type="url" placeholder="https://…" value={projectForm.live_url} onChange={(event) => setProjectForm({ ...projectForm, live_url: event.target.value })} /></label>
                <label>Source code URL<input type="url" placeholder="https://github.com/…" value={projectForm.source_url} onChange={(event) => setProjectForm({ ...projectForm, source_url: event.target.value })} /></label>
                <label>Project image URL <span className="input-hint">Optional public image URL</span><input type="url" placeholder="https://…" value={projectForm.image_url} onChange={(event) => setProjectForm({ ...projectForm, image_url: event.target.value })} /></label>
                <label className="checkbox-label"><input type="checkbox" checked={projectForm.featured} onChange={(event) => setProjectForm({ ...projectForm, featured: event.target.checked })} /> Mark as featured</label>
                <label className="checkbox-label"><input type="checkbox" checked={projectForm.is_published} onChange={(event) => setProjectForm({ ...projectForm, is_published: event.target.checked })} /> Show on public portfolio</label>
                <div className="editor-actions">
                  <button className="button button-primary" disabled={busy}>{busy ? "Saving…" : editingId ? "Save changes" : "Add project"} <span aria-hidden="true">↗</span></button>
                  {editingId && <button className="subtle-button" type="button" onClick={() => { setEditingId(null); setProjectForm(emptyProject); }}>Cancel edit</button>}
                </div>
              </form>
            </section>
          </div>
        </div>
      )}

      <footer className="site-footer admin-footer">
        <Link className="brand footer-brand" href="/"><span className="brand-mark">V</span><span>VIREN PATIDAR</span></Link>
        <span>YOUR WORKSPACE · PRIVATE</span>
        <Link href="/">BACK TO SITE ↗</Link>
      </footer>
    </main>
  );
}
