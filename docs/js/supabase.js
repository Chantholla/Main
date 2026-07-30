const cfg = window.PLENTY_CONFIG || {};

export const configured = Boolean(cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY);

export const client = configured
  ? window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY)
  : null;

export async function getSession() {
  if (!client) return null;
  const { data } = await client.auth.getSession();
  return data.session;
}

export async function signUp(email, password, name) {
  const { data, error } = await client.auth.signUp({
    email,
    password,
    options: { data: { name } },
  });
  if (error) throw error;
  return data;
}

export async function signIn(email, password) {
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data;
}

export async function signOut() {
  await client.auth.signOut();
}

export async function fetchProfile(userId) {
  const { data, error } = await client
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

// The profile row is created by a DB trigger on signup, but that can race with
// the first fetch right after signUp — retry briefly instead of failing.
export async function fetchProfileWithRetry(userId, attempts = 5) {
  for (let i = 0; i < attempts; i++) {
    const profile = await fetchProfile(userId);
    if (profile) return profile;
    await new Promise((r) => setTimeout(r, 400));
  }
  return null;
}

export async function updateProfile(userId, patch) {
  const { data, error } = await client
    .from("profiles")
    .update(patch)
    .eq("id", userId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function fetchLogs(userId) {
  const { data, error } = await client
    .from("logs")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data;
}

export async function insertLog(row) {
  const { data, error } = await client.from("logs").insert(row).select().single();
  if (error) throw error;
  return data;
}

export async function deleteLog(id) {
  const { error } = await client.from("logs").delete().eq("id", id);
  if (error) throw error;
}

export async function fetchUserBadgeKeys(userId) {
  const { data, error } = await client.from("user_badges").select("badge_key").eq("user_id", userId);
  if (error) throw error;
  return new Set((data || []).map((r) => r.badge_key));
}

export async function insertUserBadge(userId, badgeKey) {
  const { error } = await client.from("user_badges").insert({ user_id: userId, badge_key: badgeKey });
  if (error) throw error;
}
