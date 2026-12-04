export const SERVICE_PREFIXES = {
  identity: [
    '/auth',
    '/sso',
    '/users',
    '/profiles',
    '/roles',
    '/permissions',
    '/school-units',
    '/religions',
    '/blood-types',
    '/regions',
  ],

  finance: [
    '/finance-accounts',
    '/finance-cash-accounts',
    '/finance-cash-transfers',
    '/finance-dashboard',
    '/finance-fund-transfers',
    '/finance-funds',
    '/finance-journals',
    '/finance-periods',
    '/finance-references',
    '/finance-reports',
    '/finance-transactions',
  ],
} as const satisfies Record<string, readonly string[]>

export type RoutedService = keyof typeof SERVICE_PREFIXES

export const UNROUTED_PREFIXES: readonly string[] = []

export const HEALTH_ROUTES = [
  { path: '/health/identity', service: 'identity' },
  { path: '/health/finance', service: 'finance' },
] as const
