"use client";

import { useEffect } from "react";

/** Shown when a page throws while rendering. `retry` renders the segment again. */
const ErrorPage = ({ error, retry }: { error: unknown; retry: () => void }) => {
    useEffect(() => {
        console.error(error);
    }, [error]);

    return (
        <main id="main">
            <h1>Something went wrong</h1>
            <p>
                <button type="button" onClick={() => retry()}>
                    Try again
                </button>
            </p>
        </main>
    );
};

export default ErrorPage;
