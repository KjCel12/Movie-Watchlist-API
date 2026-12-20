export default function Alert({ notice, error }) {
  return (
    <>
      {notice && <p className="alert success">{notice}</p>}
      {error && <p className="alert error">{error}</p>}
    </>
  );
}