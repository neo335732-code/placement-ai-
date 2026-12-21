import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

const RouterContext = createContext({
  pathname: "/",
  search: "",
  hash: "",
  params: {},
  navigate: () => {},
});

const ParamsContext = createContext({});

function matchPathPattern(pattern, pathname) {
  if (pattern === "*") return {};
  const patParts = pattern.split("/").filter(Boolean);
  const pathParts = pathname.split("/").filter(Boolean);
  if (patParts.length !== pathParts.length) return null;

  const params = {};
  for (let i = 0; i < patParts.length; i += 1) {
    const p = patParts[i];
    const actual = pathParts[i];
    if (p.startsWith(":")) {
      params[p.slice(1)] = decodeURIComponent(actual);
    } else if (p !== actual) {
      return null;
    }
  }
  return params;
}

export function BrowserRouter({ children }) {
  const [locationState, setLocationState] = useState(() => ({
    pathname: window.location.pathname || "/",
    search: window.location.search || "",
    hash: window.location.hash || "",
  }));

  useEffect(() => {
    const onPopState = () => {
      setLocationState({
        pathname: window.location.pathname || "/",
        search: window.location.search || "",
        hash: window.location.hash || "",
      });
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const navigate = useCallback((to, options = {}) => {
    if (typeof to === "number") {
      window.history.go(to);
      return;
    }
    const url = new URL(to, window.location.origin);
    if (options.replace) {
      window.history.replaceState({}, "", url.pathname + url.search + url.hash);
    } else {
      window.history.pushState({}, "", url.pathname + url.search + url.hash);
    }
    setLocationState({
      pathname: url.pathname || "/",
      search: url.search || "",
      hash: url.hash || "",
    });
    if (!url.hash) {
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  }, []);

  const value = useMemo(
    () => ({ ...locationState, navigate }),
    [locationState, navigate]
  );

  return <RouterContext.Provider value={value}>{children}</RouterContext.Provider>;
}

export function Routes({ children }) {
  const { pathname } = useContext(RouterContext);
  const childArray = React.Children.toArray(children);

  for (const child of childArray) {
    if (!React.isValidElement(child)) continue;
    const { path = "*", element } = child.props;
    const matched = matchPathPattern(path, pathname);
    if (matched !== null) {
      return <ParamsContext.Provider value={matched}>{element}</ParamsContext.Provider>;
    }
  }
  return null;
}

export function Route() {
  return null;
}

export function Navigate({ to, replace = true }) {
  const { navigate } = useContext(RouterContext);
  useEffect(() => {
    navigate(to, { replace });
  }, [to, replace, navigate]);
  return null;
}

export function Link({ to, className = "", children, onClick, ...rest }) {
  const { navigate } = useContext(RouterContext);
  const handleClick = (e) => {
    if (onClick) onClick(e);
    if (
      e.defaultPrevented ||
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      e.altKey ||
      (typeof to === "string" && (to.startsWith("http") || to.startsWith("mailto:")))
    ) {
      return;
    }
    e.preventDefault();
    navigate(to);
  };

  return (
    <a href={to} onClick={handleClick} className={className} {...rest}>
      {children}
    </a>
  );
}

export function useNavigate() {
  return useContext(RouterContext).navigate;
}

export function useLocation() {
  const { pathname, search, hash } = useContext(RouterContext);
  return { pathname, search, hash };
}

export function useParams() {
  return useContext(ParamsContext);
}
