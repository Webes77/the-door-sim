import { useEffect, useState } from "react";

/** True on a phone-width screen. The phone layouts are their own markup, so this picks which one renders. */
export function usePhone() {
  const q = "(max-width: 639px)";
  const [is, setIs] = useState(() => typeof window !== "undefined" && window.matchMedia(q).matches);
  useEffect(() => { const m = window.matchMedia(q), f = () => setIs(m.matches); m.addEventListener("change", f); return () => m.removeEventListener("change", f); }, []);
  return is;
}
