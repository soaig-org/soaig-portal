interface ProviderButtonProps {
  label: string;
  begin(): void;
}

/** Leaves the portal for the identity provider, to sign in or to sign up. */
export function ProviderButton({ label, begin }: ProviderButtonProps) {
  return (
    <button type="button" className="button primary" onClick={begin}>
      {label}
    </button>
  );
}
