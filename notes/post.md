# Post

A post is its own record. The list of posts is these records. A record whose path has zero views stays on the list.

The page beacon (`POST /api/hit`) is the writer. It already counts a person. The same body may also carry:

- `label`: `post`, `product` or `offer`
- `publishedAt`: the publish time the page sends
- `title`: kept when the page sends it

A beacon that sends a `label` or a `publishedAt` upserts one row for that request's path. A beacon that sends neither stays a page: no post row is written. The path is not a label and not a publish time. An empty or unrecognised value is ignored. The time the hit arrived is not used as `publishedAt`. A field a later beacon omits is left as stored.

```ts
type PostLabel = "post" | "product" | "offer"

type Post = {
  path: string
  title: string | null
  publishedAt: string | null
  label: PostLabel | null
}
```

This row holds one label. A page is a path. The same path can carry more than one of these labels later, as another row or as a set of the same cases.

Counts stay on views, visits and hits. The post row is none of those. Day 1, day 7 and day 30 are a join from `path` onto `beacon_by_day`. Day 1 is the Vancouver day of `publishedAt`. Day 7 is that day plus 6. Day 30 is that day plus 29. The number is beacon people that day, against the site median of full days. A day outside the counts payload is outside. Zero people means the day is in the payload.

There is no sitemap and no pagebook here, and no second writer. `dashboard/fixtures/posts.json` is a stand-in for the beacon fields, read beside `counts14.json`, so the dashboard can show the join. One path in that file has no rows in the counts. The fixture rows are filled in; the beacon may leave `title`, `publishedAt` or `label` unset.
