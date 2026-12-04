import type { Metadata } from "next";
import Link from "next/link";

/** Titles the 404 page "Not found · <site name>". */
export const metadata: Metadata = { title: "Not found" };

/** Shown for unknown URLs and wherever code calls `notFound()`. */
const NotFound = () => (
    <main id="main">
        <h1>Page not found</h1>
        <p>
            This page doesn’t exist. <Link href="/">Go home</Link>.
        </p>
    </main>
);

export default NotFound;
