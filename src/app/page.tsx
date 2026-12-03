import { site } from "@/lib/site";

const Home = () => (
    <main id="main">
        <h1>{site.name}</h1>
        <p>{site.description}</p>
    </main>
);

export default Home;
