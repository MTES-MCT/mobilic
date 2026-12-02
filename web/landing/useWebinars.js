import { useApi } from "common/utils/api";
import { HTTP_QUERIES } from "common/utils/apiQueries/httpQueries";
import { captureSentryException } from "common/utils/sentry";
import React from "react";

// Shared across all components so that the landing page, the signup page and
// the admin side menu only trigger one request.
let cachedWebinars = null;
let webinarsPromise = null;

const fetchWebinars = api => {
  if (!webinarsPromise) {
    webinarsPromise = api
      .jsonHttpQuery(HTTP_QUERIES.webinars, {}, true)
      .then(webinars => {
        cachedWebinars = Array.isArray(webinars) ? webinars : [];
        return cachedWebinars;
      })
      .catch(err => {
        // Reset so that a later mount can retry.
        webinarsPromise = null;
        captureSentryException(err);
        return [];
      });
  }
  return webinarsPromise;
};

export const webinarsEnabled = () => !!process.env.REACT_APP_FETCH_WEBINARS;

/**
 * Returns the upcoming webinars.
 * `hasWebinars` is only true once webinars are loaded and the list is not
 * empty, so callers can hide webinar-related blocks while loading, on error,
 * or when no webinar is scheduled.
 */
export const useWebinars = () => {
  const api = useApi();

  const [webinars, setWebinars] = React.useState(cachedWebinars ?? []);
  const [webinarsLoaded, setWebinarsLoaded] = React.useState(
    !webinarsEnabled() || cachedWebinars !== null
  );

  React.useEffect(() => {
    if (!webinarsEnabled()) return;
    let cancelled = false;
    fetchWebinars(api).then(newWebinars => {
      if (cancelled) return;
      setWebinars(newWebinars);
      setWebinarsLoaded(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return {
    webinars,
    webinarsLoaded,
    hasWebinars: webinarsLoaded && webinars.length > 0
  };
};
