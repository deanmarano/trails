const { fetch, URLSearchParams } = globalThis;
const base = process.argv[2];
const jar = new Map();
let html = "";
async function call(method, path, expected, form) {
  const started = Date.now();
  const response = await fetch(new URL(path, base), {
    method,
    redirect: "manual",
    headers: {
      cookie: [...jar].map(([k, v]) => `${k}=${v}`).join("; "),
      "x-forwarded-for": "203.0.113.9",
    },
    body: form && new URLSearchParams(form),
  });
  for (const c of response.headers.getSetCookie()) {
    const [, k, v] = /^([^=]+)=([^;]*)/.exec(c);
    jar.set(k, v);
  }
  const body = await response.text();
  if (response.status !== expected)
    throw new Error(
      `${method} ${path}: ${response.status}, not ${expected}\n${body.slice(0, 2000)}`,
    );
  console.log(`ok ${method} ${path} ${expected} ${Date.now() - started}ms`);
  return body;
}
const forms = () =>
  [...html.matchAll(/<form[^>]*action="([^"]+)"[^>]*>([\s\S]*?)<\/form>/g)].map(
    ([, action, inner]) => ({
      action,
      method: /name="_method"[^>]*value="(\w+)"/.exec(inner)?.[1] ?? "post",
      token: /name="authenticity_token"[^>]*value="([^"]+)"/.exec(inner)?.[1],
      title: /name="post\[title\]"[^>]*value="([^"]*)"|value="([^"]*)"[^>]*name="post\[title\]"/
        .exec(inner)
        ?.slice(1)
        .find(Boolean),
    }),
  );
const read = async () => (html = await call("GET", "/posts", 200));
const assert = (ok, what) => {
  if (!ok) throw new Error(`${what}\n${html}`);
  console.log(`ok ${what}`);
};
const listed = (title) => html.includes(`<li>${title}</li>`);

const title = `live ${Date.now()}`;
await read();
await call("POST", "/posts", 422, { "post[title]": title });
const create = forms().find((f) => f.method === "post");
await call("POST", create.action, 303, { "post[title]": title, authenticity_token: create.token });
await read();
assert(listed(title), "created row is read back");
const update = forms().find((f) => f.method === "patch" && f.title === title);
await call("POST", update.action, 303, {
  _method: "patch",
  "post[title]": `${title} edited`,
  authenticity_token: update.token,
});
await read();
assert(listed(`${title} edited`) && !listed(title), "updated row is read back");
const destroy = forms().find((f) => f.method === "delete" && f.action === update.action);
await call("POST", destroy.action, 303, { _method: "delete", authenticity_token: destroy.token });
await read();
assert(!listed(`${title} edited`), "deleted row is gone");
if (process.argv[3] === "--keep") {
  const again = forms().find((f) => f.method === "post");
  await call("POST", again.action, 303, { "post[title]": "kept", authenticity_token: again.token });
}
