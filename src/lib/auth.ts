import { ensureSupabaseConfigured, supabase } from "./supabase";

export async function signUp(
  email: string,
  password: string,
  displayName?: string
) {
  ensureSupabaseConfigured();

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        display_name: displayName,
      },
    },
  });

  if (error) throw error;

  return data;
}

export async function verifyEmailOtp(email: string, token: string) {
  ensureSupabaseConfigured();

  const { data, error } = await supabase.auth.verifyOtp({
    email,
    token,
    type: "signup",
  });

  if (error) throw error;

  if (data.user) {
    await supabase.from("profiles").upsert(
      {
        id: data.user.id,
        display_name:
          data.user.user_metadata?.display_name ||
          data.user.email ||
          "Student Researcher",
      },
      { onConflict: "id" }
    );
  }

  return data;
}

export async function signIn(email: string, password: string) {
  ensureSupabaseConfigured();

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) throw error;

  if (data.user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("id")
      .eq("id", data.user.id)
      .maybeSingle();

    if (!profile) {
      await supabase.from("profiles").upsert(
        {
          id: data.user.id,
          display_name:
            data.user.user_metadata?.display_name ||
            data.user.email ||
            "Student Researcher",
        },
        { onConflict: "id" }
      );
    }
  }

  return data;
}

export async function signOut() {
  ensureSupabaseConfigured();

  const { error } = await supabase.auth.signOut();

  if (error) throw error;
}

export async function getCurrentUser() {
  ensureSupabaseConfigured();

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error) throw error;

  return user;
}

export async function signInWithGoogle() {
  ensureSupabaseConfigured();

  const { error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: window.location.origin,
      queryParams: {
        prompt: "select_account",
      },
    },
  });

  if (error) throw error;
}
