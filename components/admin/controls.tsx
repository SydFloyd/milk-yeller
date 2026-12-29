"use client";

import { useEffect, useRef, useState } from "react";
import type { MediaRow } from "@/lib/media";

export type MediaOption = Pick<MediaRow, "id" | "url" | "filename" | "alt">;

export function useMutation() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function save(url: string, method: string, destination: string, data?: object) {
    setError("");
    setBusy(true);
    try {
      const form = data instanceof FormData;
      const response = await fetch(url, {
        method,
        headers: form ? undefined : { "Content-Type": "application/json" },
        body: form ? data : JSON.stringify(data),
      });
      if (!response.ok) {
        const result = await response.json();
        setError(result.error || "Could not save changes.");
        setBusy(false);
        return;
      }
      window.location.assign(destination);
    } catch {
      setError("Could not reach the server. Try again.");
      setBusy(false);
    }
  }
  return { busy, error, save };
}

export function Dialog({
  title,
  onDismiss,
  children,
}: {
  title: string;
  onDismiss: () => void;
  children: React.ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => element.close();
  }, []);
  return (
    <dialog ref={dialog} onCancel={onDismiss} aria-label={title}>
      <div className="bar">
        <h2>{title}</h2>
        <button type="button" onClick={onDismiss}>
          Close
        </button>
      </div>
      {children}
    </dialog>
  );
}

export function Thumbnail({ image }: { image: MediaOption }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={image.url || undefined} alt={image.alt} loading="lazy" />;
}

export function MediaGrid<T extends MediaOption>({
  media,
  choose,
  action,
}: {
  media: T[];
  choose: (image: T) => void;
  action?: React.ReactNode;
}) {
  const [term, setTerm] = useState("");
  const matches = media.filter((image) =>
    `${image.alt} ${image.filename}`.toLowerCase().includes(term.trim().toLowerCase()),
  );
  return (
    <>
      <div className="bar">
        <input
          type="search"
          placeholder="Search by alt text or filename"
          aria-label="Search media"
          value={term}
          onChange={(event) => setTerm(event.target.value)}
        />
        {action}
      </div>
      {!matches.length && (
        <p>{media.length ? "No matching images." : "Your media library is empty."}</p>
      )}
      <div className="media-grid">
        {matches.map((image) => (
          <button key={image.id} type="button" onClick={() => choose(image)}>
            <Thumbnail image={image} />
            <span>{image.alt || image.filename}</span>
          </button>
        ))}
      </div>
    </>
  );
}
