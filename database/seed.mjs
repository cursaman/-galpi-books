// Only the public demo books are seeded. Never overwrite edits or republish an existing record.
import { books } from "../app/data.ts";
const json = JSON.stringify(books);
if (json.includes("$galpi$")) throw Error("Invalid SQL delimiter in book text");
console.log(`insert into public.books (slug,cover,title,author,category,line,intro,chapter,pages,is_published)
select slug,cover,title,author,category,line,intro,chapter,pages,true
from jsonb_to_recordset($galpi$${json}$galpi$::jsonb)
as s(slug text,cover smallint,title text,author text,category text,line text,intro text,chapter text,pages text[])
on conflict (slug) do nothing;`);
