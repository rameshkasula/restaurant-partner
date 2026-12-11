export const env = {
  API_URL: import.meta.env.VITE_API_URL || "http://localhost:9001/api/v1",
  PARTNER_APP_URL:
    import.meta.env.VITE_PARTNER_APP_URL || "https://partner.thesmartbills.com",
  CUSTOMER_APP_URL:
    import.meta.env.VITE_CUSTOMER_APP_URL ||
    "https://customer.thesmartbills.com",
  APP_VERSION: import.meta.env.VITE_APP_VERSION || "1.0.0",
  MODE: import.meta.env.MODE,
  DEV: import.meta.env.DEV,
  PROD: import.meta.env.PROD,
}
