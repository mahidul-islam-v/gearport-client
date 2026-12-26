"use client";

import Image from "next/image";
import { useState } from "react";

import { isProfilePhoto } from "@/lib/identity";

export function WorkspaceAvatar({
  name,
  image,
}: {
  name: string;
  image?: string | null;
}) {
  const [failed, setFailed] = useState<string>();
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => Array.from(word)[0])
    .join("")
    .toUpperCase();

  return (
    <span aria-hidden="true" className="workspace-avatar">
      {image && image !== failed && isProfilePhoto(image) ? (
        <Image
          alt=""
          src={image}
          width={64}
          height={64}
          unoptimized
          referrerPolicy="no-referrer"
          onError={() => setFailed(image)}
        />
      ) : (
        initials
      )}
    </span>
  );
}
