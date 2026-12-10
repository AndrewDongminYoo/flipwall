import type { Metadata } from "next";

// Cards can show phone numbers and emails, like /wall: keep them out of search.
export const metadata: Metadata = { robots: { index: false, follow: false } };

// The live wall is the front door: visitors see cards first, then add theirs at /new.
export { default } from "./wall/page";
