type ScrubbableEvent = {
  request?: {
    data?: unknown;
    cookies?: unknown;
    headers?: Record<string, string | undefined>;
  };
  user?: {
    email?: string;
    ip_address?: string;
    username?: string;
  };
  extra?: unknown;
};

/** Drop booking bodies, cookies and contact details before an error leaves the service. */
export function scrubSentryEvent<T>(event: T): T {
  const scrubbable = event as T & ScrubbableEvent;
  if (scrubbable.request) {
    delete scrubbable.request.data;
    delete scrubbable.request.cookies;
    const headers = scrubbable.request.headers;
    if (headers) {
      for (const key of Object.keys(headers)) {
        if (/cookie|authorization|token|signature/i.test(key)) delete headers[key];
      }
    }
  }
  if (scrubbable.user) {
    delete scrubbable.user.email;
    delete scrubbable.user.ip_address;
    delete scrubbable.user.username;
  }
  delete scrubbable.extra;
  return event;
}
