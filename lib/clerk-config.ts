/**
 * Clerk es completamente opcional. Si no se configuran las claves, la app
 * sigue funcionando con el plan "sin registro" para todo el mundo (igual
 * que antes de añadir autenticación), en vez de romperse.
 *
 * IMPORTANTE: este valor debe ser estático en build-time (no depende de
 * cookies ni de la petición) para poder usarse tanto en Server Components
 * como para decidir, en el cliente, si renderizar los componentes de Clerk.
 */
export const isClerkConfigured = Boolean(
  process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY && process.env.CLERK_SECRET_KEY
);
