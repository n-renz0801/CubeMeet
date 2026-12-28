import { Note } from "@/components/ui/note";

// What went wrong with a form, above its button.
export function FormError({ message }: { message: string }) {
  return <Note kind="problem" text={message} />;
}
