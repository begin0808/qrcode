// The worker entry of vendor/doodle-qr.js: the engine's worker.js, plus the icon theme of each job.
const { search } = require('./search.js');
const { useTheme } = require('./icon-art.js');

let latest = 0;
let hurry = 0;
self.onmessage = async ({ data: { id, job } }) => {
    if (!job) {
        hurry = id;
        return;
    }
    latest = id;
    useTheme(job.theme);
    const pages = await search(
        job,
        () => latest === id,
        () => hurry === id,
    );
    self.postMessage({ id, pages });
};
