export function Testata({ children }: { children?: React.ReactNode }) {
  return (
    <header className="testata">
      <h1>CruciMati</h1>
      {children}
    </header>
  );
}
