import type { SupabaseClient } from "@supabase/supabase-js";

type Account = {
  id: string;
  email: string;
  full_name: string | null;
  phone_number: string | null;
  created_at: string | null;
  last_login: string | null;
};

type Signup = {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  course_interested: string | null;
  created_at: string | null;
};

export type SignupAccount = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  interests: string | null;
  createdAt: string | null;
  lastLogin: string | null;
};

export function mergeSignupAccounts(accounts: Account[], signups: Signup[]): SignupAccount[] {
  const signupsByEmail = new Map<string, Signup>();
  for (const signup of signups) {
    const email = signup.email.trim().toLowerCase();
    const previous = signupsByEmail.get(email);
    if (!previous || (signup.created_at || "") > (previous.created_at || "")) {
      signupsByEmail.set(email, signup);
    }
  }

  const results: SignupAccount[] = accounts.map((account) => {
    const email = account.email.trim().toLowerCase();
    const signup = signupsByEmail.get(email);
    signupsByEmail.delete(email);
    return {
      id: `account-${account.id}`,
      name: account.full_name || signup?.name || "",
      email: account.email,
      phone: account.phone_number || signup?.phone || null,
      interests: signup?.course_interested || null,
      createdAt: account.created_at,
      lastLogin: account.last_login,
    };
  });
  for (const signup of signupsByEmail.values()) {
    results.push({
      id: `signup-${signup.id}`,
      name: signup.name,
      email: signup.email,
      phone: signup.phone,
      interests: signup.course_interested,
      createdAt: signup.created_at,
      lastLogin: null,
    });
  }
  return results.sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
}

async function readAll<T>(
  readPage: (
    from: number,
    to: number,
  ) => PromiseLike<{
    data: T[] | null;
    error: { message: string } | null;
  }>,
): Promise<T[]> {
  const rows: T[] = [];
  const pageSize = 1000;
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await readPage(from, from + pageSize - 1);
    if (error) throw new Error("Unable to read signup data.", { cause: error });
    if (!data) throw new Error("Database returned no signup data.");
    rows.push(...data);
    if (data.length < pageSize) return rows;
  }
}

export async function listSignupAccounts(db: SupabaseClient): Promise<SignupAccount[]> {
  const [accounts, signups] = await Promise.all([
    readAll<Account>((from, to) =>
      db
        .from("users")
        .select("id,email,full_name,phone_number,created_at,last_login")
        .order("id")
        .range(from, to),
    ),
    readAll<Signup>((from, to) =>
      db
        .from("user_signups")
        .select("id,email,name,phone,course_interested,created_at")
        .order("id")
        .range(from, to),
    ),
  ]);
  return mergeSignupAccounts(accounts, signups);
}
