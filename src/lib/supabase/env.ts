// The board's own Supabase project. Both values are public by design: every visitor's browser
// sees them, and the database rules are what protect the data. Never put a secret key here.
// The PRACTICE_ values are only for testing on a computer.
export const SUPABASE_URL =
  process.env.NEXT_PUBLIC_PRACTICE_SUPABASE_URL || "https://tbhaumaqnplyzqpojezf.supabase.co";
export const SUPABASE_KEY =
  process.env.NEXT_PUBLIC_PRACTICE_SUPABASE_KEY || "sb_publishable_uTDYI20rfWwoZPtgcvpGNQ_eIUzl8pp";
