"use client";

import { useState } from "react";

export default function ShareButtons({ url, text }: { url: string; text: string }) {
  const [copied, setCopied] = useState(false);
  const linkedIn = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`;
  const x = `https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`;
  const wa = `https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`;

  return (
    <div className="flex flex-wrap gap-2">
      <a href={linkedIn} target="_blank" rel="noopener noreferrer" className="toon-btn bg-[#0a66c2] text-white">
        LinkedIn
      </a>
      <a href={x} target="_blank" rel="noopener noreferrer" className="toon-btn bg-black text-white">
        X
      </a>
      <a href={wa} target="_blank" rel="noopener noreferrer" className="toon-btn bg-[#25d366]">
        WhatsApp
      </a>
      <button
        onClick={async () => {
          await navigator.clipboard.writeText(url);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        }}
        className="toon-btn bg-white"
      >
        {copied ? "Copied!" : "🔗 Copy link"}
      </button>
    </div>
  );
}
