import { useEffect, useRef, useState, type ImgHTMLAttributes } from "react";
import { loadProtectedMedia, isLocalObjectUrl } from "@/lib/protectedMedia";
import { getRealtimeSocket } from "@/lib/realtime";

interface AuthenticatedImageProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, "src"> {
  src?: string | null;
  refreshResources?: string[];
}

export default function AuthenticatedImage({
  src,
  refreshResources = [],
  alt = "",
  ...props
}: AuthenticatedImageProps) {
  const [resolvedSrc, setResolvedSrc] = useState<string>("");
  const objectUrlRef = useRef<string>("");
  const requestIdRef = useRef(0);

  useEffect(() => {
    const value = String(src || "").trim();
    const requestId = ++requestIdRef.current;

    if (!value) {
      setResolvedSrc("");
      return;
    }

    if (isLocalObjectUrl(value)) {
      setResolvedSrc(value);
      return;
    }

    let cancelled = false;

    void loadProtectedMedia(value)
      .then((nextUrl) => {
        if (cancelled || requestId !== requestIdRef.current) {
          if (nextUrl.startsWith("blob:")) URL.revokeObjectURL(nextUrl);
          return;
        }

        if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = nextUrl.startsWith("blob:") ? nextUrl : "";
        setResolvedSrc(nextUrl);
      })
      .catch(() => {
        if (!cancelled && requestId === requestIdRef.current) setResolvedSrc("");
      });

    return () => {
      cancelled = true;
    };
  }, [src]);

  useEffect(() => {
    const socket = getRealtimeSocket();
    if (!socket || refreshResources.length === 0) return;

    const onResourceChanged = (event: { resource?: string }) => {
      if (!event.resource || !refreshResources.includes(event.resource)) return;

      setResolvedSrc("");
      const current = String(src || "").trim();
      if (!current || isLocalObjectUrl(current)) return;

      const requestId = ++requestIdRef.current;
      void loadProtectedMedia(current)
        .then((nextUrl) => {
          if (requestId !== requestIdRef.current) {
            if (nextUrl.startsWith("blob:")) URL.revokeObjectURL(nextUrl);
            return;
          }
          if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
          objectUrlRef.current = nextUrl.startsWith("blob:") ? nextUrl : "";
          setResolvedSrc(nextUrl);
        })
        .catch(() => setResolvedSrc(""));
    };

    socket.on("resource:changed", onResourceChanged);
    return () => socket.off("resource:changed", onResourceChanged);
  }, [src, refreshResources]);

  useEffect(() => () => {
    if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
  }, []);

  if (!resolvedSrc) return null;

  return <img {...props} src={resolvedSrc} alt={alt} />;
}
