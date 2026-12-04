import { site } from "@/lib/site";

/** The home page: a placeholder until the project has one. */
const Home = () => (
    <main id="main">
        <h1>{site.name}</h1>
        <p>{site.description}</p>
    </main>
);

export default Home;
