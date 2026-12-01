import { useApi } from "common/utils/api";
import { HTTP_QUERIES } from "common/utils/apiQueries/httpQueries";
import { captureSentryException } from "common/utils/sentry";
import React from "react";

const CACHE_TTL_MS = 60 * 60 * 1000;

// Shared across all components so that the landing page, the signup page and
// the admin side menu only trigger one request.
let cachedWebinars = null;
let cachedAt = 0;
let pendingRequest = null;

const isCacheFresh = () =>
  cachedWebinars !== null && Date.now() - cachedAt < CACHE_TTL_MS;

const fetchWebinars = api => {
  if (isCacheFresh()) return Promise.resolve(cachedWebinars);
  if (!pendingRequest) {
    pendingRequest = api
      .jsonHttpQuery(HTTP_QUERIES.webinars, {}, true)
      .then(webinars => {
        cachedWebinars = Array.isArray(webinars) ? webinars : [];
        cachedAt = Date.now();
        return cachedWebinars;
      })
      .finally(() => {
        pendingRequest = null;
      });
  }
  return pendingRequest;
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

  const [webinars, setWebinars] = React.useState(
    isCacheFresh() ? cachedWebinars : []
  );
  const [webinarsLoaded, setWebinarsLoaded] = React.useState(
    !webinarsEnabled() || isCacheFresh()
  );

  React.useEffect(() => {
    if (!webinarsEnabled()) return;
    let cancelled = false;
    fetchWebinars(api)
      .then(newWebinars => {
        if (cancelled) return;
        setWebinars(newWebinars);
        setWebinarsLoaded(true);
      })
      .catch(err => {
        if (cancelled) return;
        setWebinars([]);
        setWebinarsLoaded(true);
        captureSentryException(err);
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
