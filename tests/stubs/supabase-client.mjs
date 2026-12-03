export function createClient() {
  return {
    auth: {
      getSession: async () => ({ data: { session: { access_token: "test-token" } }, error: null }),
    },
    functions: {
      invoke: async () => ({ data: {}, error: null }),
    },
  };
}
