// The worker's side of pagesFor() in app.js. A message with a job starts it and drops the one before;
// a message with only an id says that somebody is now waiting for that job.
const { search } = require('./search.js');

let latest = 0;
let hurry = 0;
self.onmessage = async ({ data: { id, job } }) => {
  if (!job) {
    hurry = id;
    return;
  }
  latest = id;
  const pages = await search(
    job,
    () => latest === id,
    () => hurry === id,
  );
  self.postMessage({ id, pages });
};
