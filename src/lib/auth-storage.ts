import type { SupportedStorage } from "@supabase/supabase-js";

// Web session storage. Left undefined on purpose: supabase-js then uses the browser's
// localStorage. Browsers have no secure storage, so this is the standard web behaviour.
// Android and iOS use auth-storage.native.ts instead.
export const authStorage: SupportedStorage | undefined = undefined;
