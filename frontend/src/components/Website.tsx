/** A link to the website, which only ever opens a web address. */
export function Website({ url }: { url: string }) {
  if (!url) return null;
  const address = /^https?:\/\//i.test(url) ? url : `https://${url}`;
  return (
    <a className="link" href={address} target="_blank" rel="noreferrer">
      {url.replace(/^https?:\/\//i, "")}
    </a>
  );
}
