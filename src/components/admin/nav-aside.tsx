import { ExternalLink } from "lucide-react";

import { site } from "@/lib/site";

export function EmporiumNavAside() {
  return (
    <div className="em-nav-aside">
      <a
        className="em-nav-aside__link"
        href={site.url}
        rel="noreferrer"
        target="_blank"
      >
        <ExternalLink aria-hidden="true" />
        <span>View website</span>
      </a>
    </div>
  );
}
