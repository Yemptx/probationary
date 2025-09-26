import { getAuth } from "firebase/auth";

const API_ORIGIN = process.env.NEXT_PUBLIC_API_ORIGIN ?? ""; // "" => same origin

export async function authFetcher<T = any>(path: string): Promise<T> {
  const user = getAuth().currentUser;
  if (!user) {
    throw new Error("No authenticated user");
  }

  const idToken = await user.getIdToken(true);

  const url = API_ORIGIN ? `${API_ORIGIN}${path}` : path;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${idToken}` },
    credentials: "include",
  });

  if (!res.ok) {
    let msg = res.statusText;
    try { 
      msg = (await res.json()).error || msg; 
    } catch {}
    throw new Error(msg);
  }
  return res.json();
}
