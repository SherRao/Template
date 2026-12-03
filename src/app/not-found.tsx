import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Not found" };

const NotFound = () => (
    <main id="main">
        <h1>Page not found</h1>
        <p>
            This page doesn’t exist. <Link href="/">Go home</Link>.
        </p>
    </main>
);

export default NotFound;
