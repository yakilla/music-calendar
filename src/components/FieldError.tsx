export function FieldError({ text }: { text: string | undefined }) {
  return text ? (
    <span className="error" role="alert">
      {text}
    </span>
  ) : null
}
