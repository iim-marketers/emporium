import Image from "next/image";

import { site } from "@/lib/site";

const LOCKUP = { w: 660, h: 270 };

export function EmporiumIcon() {
  return (
    <>
      <Image
        src="/images/logo-lockup.png"
        alt={site.name}
        width={LOCKUP.w}
        height={LOCKUP.h}
        priority
        className="emporium-icon emporium-icon--on-light"
      />
      <Image
        src="/images/logo-lockup-inverse.png"
        alt={site.name}
        width={LOCKUP.w}
        height={LOCKUP.h}
        priority
        className="emporium-icon emporium-icon--on-dark"
      />
    </>
  );
}
